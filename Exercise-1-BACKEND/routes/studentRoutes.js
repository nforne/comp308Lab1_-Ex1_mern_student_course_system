import { Router } from 'express';
import studentCRUD from '../controllers/studentController.js';
const { createStudent, listStudents, getStudentById, updateStudent, deleteStudent, listStudentCourses, listStudentsByCourse } = studentCRUD;
import protect from '../middleware/authMiddleware.js';
import roleGuard from '../middleware/roleMiddleware.js';
import validationFn from '../middleware/validateMiddleware.js';
const { validate } = validationFn;

const router = Router();

// Admin: create a new student
router.post(
  '/',
  protect,
  roleGuard('admin'),
  validate({
    studentNumber: { required: true, type: 'string' },
    email: { required: true, type: 'email' },
    password: { required: true, type: 'string', min: 8 },
    firstName: { required: true, type: 'string' },
    lastName: { required: true, type: 'string' }
  }),
  createStudent
);

// Admin: list all students
router.get('/', protect, roleGuard('admin'), listStudents);

// Get a single student (admin or the student themself)
router.get('/:id', protect, getStudentById);

// Update a student (admin or the student themself)
router.put(
  '/:id',
  protect,
  validate({
    email: { type: 'email' },
    password: { type: 'string', min: 8 }
  }),
  updateStudent
);

// Admin: delete a student
router.delete('/:id', protect, roleGuard('admin'), deleteStudent);

// List all courses taken by a student (admin or the student themself)
router.get('/:id/courses', protect, listStudentCourses);

// Admin: list students enrolled in a specific course
router.get('/by-course/:courseId', protect, roleGuard('admin'), listStudentsByCourse);

export default router;
