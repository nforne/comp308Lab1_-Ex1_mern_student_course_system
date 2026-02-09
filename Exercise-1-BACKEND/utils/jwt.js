import pkg from 'jsonwebtoken';
const { sign, verify } = pkg;

const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '1d';
const COOKIE_NAME = process.env.COOKIE_NAME || 'token';

if (!JWT_SECRET) {
  throw new Error('JWT_SECRET must be set in environment');
}

function signToken(payload, options = {}) {
  const signOptions = { expiresIn: JWT_EXPIRES_IN, ...options };
  return sign(payload, JWT_SECRET, signOptions);
}

function verifyToken(token) {
  return verify(token, JWT_SECRET);
}

function getTokenFromReq(req) {
  // Prefer HTTPOnly cookie, fallback to Authorization header Bearer token
  if (req.cookies && req.cookies[COOKIE_NAME]) return req.cookies[COOKIE_NAME];
  const auth = req.headers.authorization || '';
  if (auth.startsWith('Bearer ')) return auth.slice(7);
  return null;
}

function setTokenCookie(res, token) {
  const isProd = process.env.NODE_ENV === 'production';
  const cookieOptions = {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    maxAge: parseCookieMaxAge(JWT_EXPIRES_IN)
  };
  res.cookie(COOKIE_NAME, token, cookieOptions);
}

function clearTokenCookie(res) {
  res.clearCookie(COOKIE_NAME, { httpOnly: true, sameSite: 'lax' });
}

/* Helper to convert JWT_EXPIRES_IN like "1d", "12h", "3600s" into milliseconds for cookie maxAge.
   Supports numeric seconds or strings ending with s, m, h, d. */
function parseCookieMaxAge(exp) {
  if (!exp) return 24 * 60 * 60 * 1000;
  if (typeof exp === 'number') return exp * 1000;
  const match = String(exp).match(/^(\d+)([smhd])?$/);
  if (!match) return 24 * 60 * 60 * 1000;
  const value = Number(match[1]);
  const unit = match[2] || 's';
  switch (unit) {
    case 's':
      return value * 1000;
    case 'm':
      return value * 60 * 1000;
    case 'h':
      return value * 60 * 60 * 1000;
    case 'd':
      return value * 24 * 60 * 60 * 1000;
    default:
      return value * 1000;
  }
}

export default {
  signToken,
  verifyToken,
  getTokenFromReq,
  setTokenCookie,
  clearTokenCookie
};
