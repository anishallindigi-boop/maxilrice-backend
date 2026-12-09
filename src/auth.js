'use strict';

const jwt = require('jsonwebtoken');

const TOKEN_NAME = 'adminToken';
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

function getSecret() {
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is not configured');
  return process.env.JWT_SECRET;
}

/** HS256 token with the exact payload consumed by the Next.js middleware. */
function generateAdminToken({ adminId, email, role }) {
  return jwt.sign({ adminId, email, role }, getSecret(), {
    algorithm: 'HS256',
    expiresIn: '7d',
  });
}

function verifyAdminToken(token) {
  if (!token) return null;
  try {
    return jwt.verify(token, getSecret(), { algorithms: ['HS256'] });
  } catch (_error) {
    return null;
  }
}

function getTokenFromRequest(req) {
  const header = req.headers.cookie || '';
  for (const part of header.split(';')) {
    const [name, ...rest] = part.trim().split('=');
    if (name === TOKEN_NAME) {
      try {
        return decodeURIComponent(rest.join('='));
      } catch (_error) {
        return rest.join('=');
      }
    }
  }
  return null;
}

function getAdminFromRequest(req) {
  return verifyAdminToken(getTokenFromRequest(req));
}

function requireAdmin(req, res, next) {
  const admin = getAdminFromRequest(req);
  if (!admin) return res.status(401).json({ error: 'Authentication required' });
  req.admin = admin;
  return next();
}

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  path: '/',
};

function setAdminCookie(res, token) {
  res.cookie(TOKEN_NAME, token, {
    ...COOKIE_OPTIONS,
    maxAge: SEVEN_DAYS_MS,
  });
}

function clearAdminCookie(res) {
  // Same attributes as when setting, warna browser cookie clear nahi karta.
  res.clearCookie(TOKEN_NAME, COOKIE_OPTIONS);
}

module.exports = {
  TOKEN_NAME,
  generateAdminToken,
  verifyAdminToken,
  getTokenFromRequest,
  getAdminFromRequest,
  requireAdmin,
  setAdminCookie,
  clearAdminCookie,
};
