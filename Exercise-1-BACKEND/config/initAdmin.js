// Creates a default admin user at startup if one does not already exist.
// Reads credentials from environment variables:
//   ADMIN_EMAIL, ADMIN_STUDENT_NUMBER, ADMIN_PASSWORD, ADMIN_FIRST_NAME, ADMIN_LAST_NAME
// If any are missing, sensible defaults are used but a warning is logged.
import Student from '../models/Student.js';

import pwHashFns from '../utils/hash.js';
const { hashPassword } = pwHashFns; 

import logFns from './logger.js';
const { info, warn, error } = logFns;

async function createDefaultAdmin() {
  try {
    // Prefer explicit admin identifier if provided, otherwise look for any admin account
    const adminEmail = process.env.ADMIN_EMAIL || 'admin@example.com';
    const adminStudentNumber = process.env.ADMIN_STUDENT_NUMBER || 'ADMIN000';
    const adminPassword = process.env.ADMIN_PASSWORD || 'ChangeMe123!';
    const adminFirstName = process.env.ADMIN_FIRST_NAME || 'System';
    const adminLastName = process.env.ADMIN_LAST_NAME || 'Administrator';

    // If an admin with the configured studentNumber or email exists, do nothing
    const existing = await Student.findOne({
      $or: [{ email: adminEmail }, { studentNumber: adminStudentNumber }, { role: 'admin' }]
    });

    if (existing) {
      info('Admin account already exists; skipping default admin creation.');
      return;
    }

    // Hash the password and create the admin user
    const hashed = await hashPassword(adminPassword);

    const admin = new Student({
      studentNumber: adminStudentNumber,
      password: hashed,
      firstName: adminFirstName,
      lastName: adminLastName,
      email: adminEmail,
      role: 'admin'
    });

    await admin.save();

    info(`Default admin created: email=${adminEmail} studentNumber=${adminStudentNumber}`);
    if (!process.env.ADMIN_PASSWORD) {
      warn('Default admin password was used. Set ADMIN_PASSWORD in environment to a secure value.');
    }
  } catch (err) {
    error('Failed to create default admin user', err);
    // Do not throw here to avoid crashing the whole app on non-critical init failure
  }
}

export default { createDefaultAdmin };


/*

signin with :

{
  "studentNumberOrEmail": "admin@example.com",
  "password": "ChangeMe123!"
}

or

{
  "studentNumberOrEmail": "ADMIN000",
  "password": "ChangeMe123!"
}


*/