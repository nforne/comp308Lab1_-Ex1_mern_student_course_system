import { Router } from 'express';
import courseCRUD from '../controllers/courseController.js';
import protect from '../middleware/authMiddleware.js';
import roleGuard from '../middleware/roleMiddleware.js';
import validationFn from '../middleware/validateMiddleware.js';

const router = Router();

const { validate } = validationFn;
const { createCourse, listCourses, getCourseById, updateCourse, deleteCourse, enrollStudent, dropStudent, changeSection, listStudentsInCourse } = courseCRUD

// Admin: create a new course
router.post(
  '/',
  protect,
  roleGuard('admin'),
  validate({
    courseCode: { required: true, type: 'string' },
    courseName: { required: true, type: 'string' },
    section: { required: true, type: 'string' },
    semester: { required: true, type: 'string' }
  }),
  createCourse
);

// List courses (public read allowed but protected here to require auth)
router.get('/', protect, listCourses);

// Get course by id, optional populate students with ?populate=true
router.get('/:id', protect, getCourseById);

// Admin: update course
router.put(
  '/:id',
  protect,
  roleGuard('admin'),
  validate({
    courseCode: { type: 'string' },
    courseName: { type: 'string' },
    section: { type: 'string' },
    semester: { type: 'string' }
  }),
  updateCourse
);

// Admin: delete course
router.delete('/:id', protect, roleGuard('admin'), deleteCourse);

// Enroll in course (student self or admin on behalf)
router.post('/:id/enroll', protect, enrollStudent);

// Drop course (student self or admin on behalf)
router.post('/:id/drop', protect, dropStudent);

// Change section between courses
router.post('/:id/change-section', protect, changeSection);

// Admin: list students in a course
router.get('/:id/students', protect, roleGuard('admin'), listStudentsInCourse);

export default router;
