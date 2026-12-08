const jwt = require('jsonwebtoken');
const { pool } = require('../config/db');

const JWT_SECRET = process.env.JWT_SECRET || 'g6_course_stablecoin_jwt_secret_2026';

function signToken(user) {
  return jwt.sign(
    {
      user_id: user.user_id,
      email: user.email,
      role: user.role,
    },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

async function verifyToken(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
    if (!token) {
      return res.status(401).json({ message: 'Authentication required. Missing Bearer token.' });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    const [rows] = await pool.query(
      'SELECT user_id, full_name, email, phone_number, oauth_provider, oauth_id, avatar_url, role, is_active, created_at, updated_at FROM users WHERE user_id = ? LIMIT 1',
      [decoded.user_id]
    );

    if (rows.length === 0) {
      return res.status(401).json({ message: 'User account not found.' });
    }
    const user = rows[0];
    if (!user.is_active) {
      return res.status(403).json({ message: 'Account has been deactivated.' });
    }

    req.user = { ...user, is_active: Boolean(user.is_active) };
    return next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired session token.' });
  }
}

async function optionalAuth(req, _res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
    if (!token) return next();

    const decoded = jwt.verify(token, JWT_SECRET);
    const [rows] = await pool.query(
      'SELECT user_id, full_name, email, phone_number, oauth_provider, oauth_id, avatar_url, role, is_active, created_at, updated_at FROM users WHERE user_id = ? AND is_active = 1 LIMIT 1',
      [decoded.user_id]
    );
    if (rows.length > 0) {
      req.user = { ...rows[0], is_active: Boolean(rows[0].is_active) };
    }
  } catch {
    // ignore invalid optional token
  }
  return next();
}

// Reusable RBAC guard for Customer, Sales, and Technician routes
function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Authentication required.' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        message: `Access denied. Required role: ${allowedRoles.join(' or ')}.`,
      });
    }
    return next();
  };
}

module.exports = {
  signToken,
  verifyToken,
  optionalAuth,
  requireRole,
};
