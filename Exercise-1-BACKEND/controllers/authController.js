import Student from '../models/Student.js';
import asyncHandler from 'express-async-handler';

import jwtUtils from '../utils/jwt.js';
const { signToken, setTokenCookie, verifyToken, clearTokenCookie } = jwtUtils;
/**
 * POST /api/auth/register
 * Admin-only endpoint to create a new student account (or self-register if you choose to allow it).
 * Body: { studentNumber, password, firstName, lastName, email, ...optionalFields }
 */
const register = asyncHandler(async (req, res) => {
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

  if ((!studentNumber && role == 'student') || !password || !firstName || !lastName || !email) {
    res.status(400);
    throw new Error('Missing required registration fields');
  }

  const existing = await Student.findOne({ $or: [{ studentNumber }, { email }] });
  if (existing) {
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

  res.status(201).json({ message: 'Student created', student: { id: student._id, studentNumber: student.studentNumber, firstName: student.firstName, lastName: student.lastName, email: student.email, role: student.role } });
});

/**
 * POST /api/auth/login
 * Body: { studentNumberOrEmail, password }
 * Sets HTTPOnly cookie with JWT on success.
 */
const login = asyncHandler(async (req, res) => {
  const { studentNumberOrEmail, password } = req.body;
  if (!studentNumberOrEmail || !password) {
    res.status(400);
    throw new Error('studentNumberOrEmail and password required');
  }

  const user = await Student.findOne({
    $or: [{ studentNumber: studentNumberOrEmail }, { email: studentNumberOrEmail }]
  });

  if (!user) {
    res.status(401);
    throw new Error('Invalid credentials');
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    res.status(401);
    throw new Error('Invalid credentials');
  }

  const token = signToken({ id: user._id, role: user.role });
  setTokenCookie(res, token);

  res.json({
    message: 'Logged in',
    user: {
      id: user._id,
      studentNumber: user.studentNumber,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      role: user.role
    }
  });
});

/**
 * POST /api/auth/logout
 * Clears the auth cookie.
 */
const logout = asyncHandler(async (req, res) => {
  clearTokenCookie(res);
  res.json({ message: 'Logged out' });
});

/**
 * GET /api/auth/me
 * Protected route. Returns current user profile (req.user populated by auth middleware).
 */
const me = asyncHandler(async (req, res) => {
  // req.user is set by auth middleware
  if (!req.user) {
    res.status(401);
    throw new Error('Not authenticated');
  }
  const user = await Student.findById(req.user.id).select('-password');
  if (!user) {
    res.status(404);
    throw new Error('User not found');
  }
  res.json(user);
});

/**
 * POST /api/auth/refresh
 * Optional: verify existing token and re-issue a fresh token (keeps user logged in).
 * Uses cookie or Authorization header.
 */
const refresh = asyncHandler(async (req, res) => {
  const token = req.cookies && req.cookies[process.env.COOKIE_NAME || 'token'] || (req.headers.authorization && req.headers.authorization.startsWith('Bearer ') ? req.headers.authorization.slice(7) : null);
  if (!token) {
    res.status(401);
    throw new Error('No token provided');
  }

  let payload;
  try {
    payload = verifyToken(token);
  } catch (err) {
    res.status(401);
    throw new Error('Invalid token');
  }

  const user = await Student.findById(payload.id).select('-password');
  if (!user) {
    res.status(401);
    throw new Error('User not found');
  }

  const newToken = signToken({ id: user._id, role: user.role });
  setTokenCookie(res, newToken);

  res.json({ message: 'Token refreshed' });
});

export default {
  register,
  login,
  logout,
  me,
  refresh
};
