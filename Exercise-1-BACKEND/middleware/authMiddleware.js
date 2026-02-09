import Student from '../models/Student.js';
import asyncHandler from 'express-async-handler';

import jwtUtils from '../utils/jwt.js';
const { getTokenFromReq, verifyToken } = jwtUtils;

const protect = asyncHandler(async (req, res, next) => {
  const token = getTokenFromReq(req);
  if (!token) {
    res.status(401);
    throw new Error('Not authorized, token missing');
  }

  let payload;
  try {
    payload = verifyToken(token);
  } catch (err) {
    res.status(401);
    throw new Error('Not authorized, token invalid or expired');
  }

  const user = await Student.findById(payload.id).select('-password');
  if (!user) {
    res.status(401);
    throw new Error('Not authorized, user not found');
  }

  req.user = {
    id: user._id,
    role: user.role,
    studentNumber: user.studentNumber,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName
  };

  next();
});

export default protect;
