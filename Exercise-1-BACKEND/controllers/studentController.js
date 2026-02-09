import Course from '../models/Course.js';
import Student from '../models/Student.js';
import asyncHandler from 'express-async-handler';


/**
 * Admin: create a new student
 * POST /api/students
 * Body: { studentNumber, password, firstName, lastName, email, ... }
 */
const createStudent = asyncHandler(async (req, res) => {
  const {
    studentNumber,
    password,
    firstName,
    lastName,
    email,
    address,
    city,
    phone,
    program,
    favoriteTopic,
    strongestSkill,
    role
  } = req.body;

  if (!studentNumber || !password || !firstName || !lastName || !email) {
    res.status(400);
    throw new Error('Missing required fields');
  }

  const exists = await Student.findOne({ $or: [{ studentNumber }, { email }] });
  if (exists) {
    res.status(409);
    throw new Error('Student with that studentNumber or email already exists');
  }

  const student = await Student.create({
    studentNumber,
    password,
    firstName,
    lastName,
    email,
    address,
    city,
    phone,
    program,
    favoriteTopic,
    strongestSkill,
    role: role || 'student'
  });

  res.status(201).json({
    message: 'Student created',
    student: {
      id: student._id,
      studentNumber: student.studentNumber,
      firstName: student.firstName,
      lastName: student.lastName,
      email: student.email,
      role: student.role
    }
  });
});

/**
 * Admin: list all students
 * GET /api/students
 * Optional query: ?program=... &city=...
 */
const listStudents = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.program) filter.program = req.query.program;
  if (req.query.city) filter.city = req.query.city;

  const students = await Student.find(filter).select('-password -__v').sort({ lastName: 1, firstName: 1 });
  res.json({ count: students.length, students });
});

/**
 * Admin or self: get a single student by id
 * GET /api/students/:id
 */
const getStudentById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  // allow students to fetch their own record or admins to fetch any
  if (req.user.role !== 'admin' && String(req.user.id) !== String(id)) {
    res.status(403);
    throw new Error('Forbidden');
  }

  const student = await Student.findById(id).select('-password -__v');
  if (!student) {
    res.status(404);
    throw new Error('Student not found');
  }

  res.json(student);
});

/**
 * Admin or self: update student
 * PUT /api/students/:id
 * Body: fields to update (password handled if present)
 */
const updateStudent = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (req.user.role !== 'admin' && String(req.user.id) !== String(id)) {
    res.status(403);
    throw new Error('Forbidden');
  }

  const student = await Student.findById(id);
  if (!student) {
    res.status(404);
    throw new Error('Student not found');
  }

  const updatable = [
    'studentNumber',
    'password',
    'firstName',
    'lastName',
    'address',
    'city',
    'phone',
    'email',
    'program',
    'favoriteTopic',
    'strongestSkill',
    'role'
  ];

  updatable.forEach((field) => {
    if (req.body[field] !== undefined) student[field] = req.body[field];
  });

  await student.save();

  const out = student.toObject();
  delete out.password;
  delete out.__v;

  res.json({ message: 'Student updated', student: out });
});

/**
 * Admin: delete student
 * DELETE /api/students/:id
 * Also removes student from any courses they were enrolled in
 */
const deleteStudent = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (req.user.role !== 'admin') {
    res.status(403);
    throw new Error('Forbidden');
  }

  const student = await Student.findById(id);
  if (!student) {
    res.status(404);
    throw new Error('Student not found');
  }

  // Remove student from courses
  await Course.updateMany({ students: student._id }, { $pull: { students: student._id } });

  await student.remove();

  res.json({ message: 'Student deleted' });
});

/**
 * List all courses taken by a student
 * GET /api/students/:id/courses
 * Accessible by admin or the student themself
 */
const listStudentCourses = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (req.user.role !== 'admin' && String(req.user.id) !== String(id)) {
    res.status(403);
    throw new Error('Forbidden');
  }

  const courses = await Course.find({ students: id }).select('-__v').sort({ courseCode: 1, section: 1 });
  res.json({ count: courses.length, courses });
});

/**
 * Admin: list students enrolled in a specific course
 * GET /api/students/by-course/:courseId
 */
const listStudentsByCourse = asyncHandler(async (req, res) => {
  const { courseId } = req.params;

  const course = await Course.findById(courseId).populate({ path: 'students', select: '-password -__v' });
  if (!course) {
    res.status(404);
    throw new Error('Course not found');
  }

  res.json({ course: { id: course._id, courseCode: course.courseCode, courseName: course.courseName }, students: course.students });
});

export default {
  createStudent,
  listStudents,
  getStudentById,
  updateStudent,
  deleteStudent,
  listStudentCourses,
  listStudentsByCourse
};
