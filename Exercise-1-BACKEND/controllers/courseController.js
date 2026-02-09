import asyncHandler from 'express-async-handler';
import Course from '../models/Course.js';
import Student from '../models/Student.js';


/**
 * Admin: create a new course
 * POST /api/courses
 * Body: { courseCode, courseName, section, semester }
 */
const createCourse = asyncHandler(async (req, res) => {
  const { courseCode, courseName, section, semester } = req.body;
  if (!courseCode || !courseName || !section || !semester) {
    res.status(400);
    throw new Error('Missing required course fields');
  }

  const exists = await Course.findOne({ courseCode: courseCode.toUpperCase(), section, semester });
  if (exists) {
    res.status(409);
    throw new Error('Course with same code/section/semester already exists');
  }

  const course = await Course.create({
    courseCode: courseCode.toUpperCase(),
    courseName,
    section,
    semester
  });

  res.status(201).json({ message: 'Course created', course });
});

/**
 * List all courses
 * GET /api/courses
 * Optional query: ?semester=... &courseCode=...
 */
const listCourses = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.semester) filter.semester = req.query.semester;
  if (req.query.courseCode) filter.courseCode = req.query.courseCode.toUpperCase();

  const courses = await Course.find(filter).select('-__v').sort({ courseCode: 1, section: 1 });
  res.json({ count: courses.length, courses });
});

/**
 * Get course by id (with optional students populated)
 * GET /api/courses/:id?populate=true
 */
const getCourseById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const populate = req.query.populate === 'true';

  const query = Course.findById(id).select('-__v');
  if (populate) query.populate({ path: 'students', select: '-password -__v' });

  const course = await query;
  if (!course) {
    res.status(404);
    throw new Error('Course not found');
  }

  res.json(course);
});

/**
 * Admin: update course metadata (e.g., change section, name)
 * PUT /api/courses/:id
 */
const updateCourse = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const updates = {};
  const allowed = ['courseCode', 'courseName', 'section', 'semester'];

  allowed.forEach((f) => {
    if (req.body[f] !== undefined) updates[f] = req.body[f];
  });

  if (updates.courseCode) updates.courseCode = updates.courseCode.toUpperCase();

  const course = await Course.findById(id);
  if (!course) {
    res.status(404);
    throw new Error('Course not found');
  }

  // If changing to a combination that would violate unique index, check first
  if ((updates.courseCode || updates.section || updates.semester) && (updates.courseCode !== course.courseCode || updates.section !== course.section || updates.semester !== course.semester)) {
    const check = {
      courseCode: updates.courseCode || course.courseCode,
      section: updates.section || course.section,
      semester: updates.semester || course.semester
    };
    const conflict = await Course.findOne({ courseCode: check.courseCode, section: check.section, semester: check.semester, _id: { $ne: course._id } });
    if (conflict) {
      res.status(409);
      throw new Error('Another course with the same code/section/semester exists');
    }
  }

  Object.assign(course, updates);
  await course.save();

  res.json({ message: 'Course updated', course });
});

/**
 * Admin: delete a course
 * DELETE /api/courses/:id
 * Also removes references from students (not strictly necessary since students are referenced on course side)
 */
const deleteCourse = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const course = await Course.findById(id);
  if (!course) {
    res.status(404);
    throw new Error('Course not found');
  }

  await course.remove();
  res.json({ message: 'Course deleted' });
});

/**
 * Student: enroll in a course
 * POST /api/courses/:id/enroll
 * Protected: student must be authenticated; admin may enroll any student by providing studentId in body
 * Body (optional for admin): { studentId }
 */
const enrollStudent = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const targetStudentId = req.body.studentId || req.user.id;

  // Only admin can enroll other students
  if (req.body.studentId && req.user.role !== 'admin') {
    res.status(403);
    throw new Error('Forbidden: cannot enroll other students');
  }

  const course = await Course.findById(id);
  if (!course) {
    res.status(404);
    throw new Error('Course not found');
  }

  const student = await Student.findById(targetStudentId);
  if (!student) {
    res.status(404);
    throw new Error('Student not found');
  }

  // Prevent duplicate enrollment
  if (course.students.map((s) => String(s)).includes(String(student._id))) {
    res.status(409);
    throw new Error('Student already enrolled in this course');
  }

  course.students.push(student._id);
  await course.save();

  res.json({ message: 'Enrolled successfully', courseId: course._id, studentId: student._id });
});

/**
 * Student: drop a course
 * POST /api/courses/:id/drop
 * Protected: student can drop themselves; admin can drop any student by providing studentId in body
 * Body (optional for admin): { studentId }
 */
const dropStudent = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const targetStudentId = req.body.studentId || req.user.id;

  if (req.body.studentId && req.user.role !== 'admin') {
    res.status(403);
    throw new Error('Forbidden: cannot drop other students');
  }

  const course = await Course.findById(id);
  if (!course) {
    res.status(404);
    throw new Error('Course not found');
  }

  const student = await Student.findById(targetStudentId);
  if (!student) {
    res.status(404);
    throw new Error('Student not found');
  }

  const wasEnrolled = course.students.map((s) => String(s)).includes(String(student._id));
  if (!wasEnrolled) {
    res.status(400);
    throw new Error('Student is not enrolled in this course');
  }

  course.students = course.students.filter((s) => String(s) !== String(student._id));
  await course.save();

  res.json({ message: 'Dropped successfully', courseId: course._id, studentId: student._id });
});

/**
 * Student: change enrollment to a different section of the same course code/semester
 * POST /api/courses/:id/change-section
 * Body: { targetCourseId }
 * Behavior: removes student from current course (id) and enrolls them in targetCourseId
 * Only the student themself can perform this; admin may provide studentId in body to act on behalf
 */
const changeSection = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { targetCourseId, studentId } = req.body;
  const actingStudentId = studentId || req.user.id;

  if (studentId && req.user.role !== 'admin') {
    res.status(403);
    throw new Error('Forbidden: cannot change section for other students');
  }

  if (!targetCourseId) {
    res.status(400);
    throw new Error('targetCourseId is required');
  }

  const fromCourse = await Course.findById(id);
  const toCourse = await Course.findById(targetCourseId);
  if (!fromCourse || !toCourse) {
    res.status(404);
    throw new Error('Source or target course not found');
  }

  // Ensure same courseCode and semester for a valid section change
  if (fromCourse.courseCode !== toCourse.courseCode || fromCourse.semester !== toCourse.semester) {
    res.status(400);
    throw new Error('Target course must have the same courseCode and semester to change section');
  }

  const student = await Student.findById(actingStudentId);
  if (!student) {
    res.status(404);
    throw new Error('Student not found');
  }

  // Remove from source if enrolled
  const enrolledInFrom = fromCourse.students.map((s) => String(s)).includes(String(student._id));
  if (enrolledInFrom) {
    fromCourse.students = fromCourse.students.filter((s) => String(s) !== String(student._id));
    await fromCourse.save();
  }

  // Add to target if not already enrolled
  const enrolledInTo = toCourse.students.map((s) => String(s)).includes(String(student._id));
  if (!enrolledInTo) {
    toCourse.students.push(student._id);
    await toCourse.save();
  }

  res.json({ message: 'Section changed', fromCourseId: fromCourse._id, toCourseId: toCourse._id, studentId: student._id });
});

/**
 * Admin: list students in a course (populated)
 * GET /api/courses/:id/students
 */
const listStudentsInCourse = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const course = await Course.findById(id).populate({ path: 'students', select: '-password -__v' });
  if (!course) {
    res.status(404);
    throw new Error('Course not found');
  }
  res.json({ course: { id: course._id, courseCode: course.courseCode, courseName: course.courseName, section: course.section, semester: course.semester }, students: course.students });
});

export default {
  createCourse,
  listCourses,
  getCourseById,
  updateCourse,
  deleteCourse,
  enrollStudent,
  dropStudent,
  changeSection,
  listStudentsInCourse
};
