import { genSalt, hash as _hash, compare } from 'bcryptjs';
import { randomBytes } from 'crypto';

const SALT_ROUNDS = Number(process.env.SALT_ROUNDS) || 10;

/**
 * Hash a plain text password.
 * @param {string} password
 * @returns {Promise<string>} bcrypt hash
 */
async function hashPassword(password) {
  if (typeof password !== 'string' || password.length === 0) {
    throw new Error('Password must be a non-empty string');
  }
  const salt = await genSalt(SALT_ROUNDS);
  return _hash(password, salt);
}

/**
 * Compare a plain text password against a bcrypt hash.
 * @param {string} password
 * @param {string} hash
 * @returns {Promise<boolean>}
 */
function comparePassword(password, hash) {
  if (typeof password !== 'string' || typeof hash !== 'string') {
    return Promise.resolve(false);
  }
  return compare(password, hash);
}

/**
 * Generate a secure random token (hex string).
 * Useful for password resets or API tokens.
 * @param {number} bytes
 * @returns {string}
 */
function generateToken(bytes = 32) {
  return randomBytes(bytes).toString('hex');
}

export default {
  hashPassword,
  comparePassword,
  generateToken,
  SALT_ROUNDS
};
