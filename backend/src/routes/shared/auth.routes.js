const express = require('express');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { pool } = require('../../config/db');
const { signToken, verifyToken } = require('../../middleware/auth');

const router = express.Router();

// Demo fallback for placeholder hashes ($2b$10$hash01...) in g6_stablecoin.sql seed data
const SEED_PLACEHOLDER_PASSWORDS = {
  'anh.nguyen@gmail.com': 'anh12345',
  'bao.tran@gmail.com': 'bao12345',
  'thuy.le@gmail.com': 'thuy12345',
  'huy.pham@gmail.com': 'huy12345',
  'trang.sales@g6.edu': 'trang123',
  'maianh.sales@g6.edu': 'maianh123',
  'quyen.tech@g6.edu': 'quyen123',
  'kiet.tech@g6.edu': 'kiet123',
};

function sanitizeUser(row) {
  return {
    user_id: row.user_id,
    full_name: row.full_name,
    email: row.email,
    phone_number: row.phone_number,
    oauth_provider: row.oauth_provider,
    oauth_id: row.oauth_id,
    avatar_url: row.avatar_url,
    role: row.role,
    is_active: Boolean(row.is_active),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

// POST /api/auth/register (Customer self-registration — FR_C_001)
router.post('/register', async (req, res) => {
  try {
    const { full_name, email, password, phone_number = null } = req.body || {};
    const normalizedEmail = (email || '').trim().toLowerCase();

    if (!full_name || !full_name.trim()) {
      return res.status(400).json({ message: 'Full name is required.' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return res.status(400).json({ message: 'Please enter a valid email address.' });
    }
    if (!password || password.length < 8 || !/[a-zA-Z]/.test(password) || !/\d/.test(password)) {
      return res.status(400).json({
        message: 'Password must contain at least 8 characters, including letters and digits.',
      });
    }

    const [existing] = await pool.query('SELECT user_id FROM users WHERE email = ? LIMIT 1', [
      normalizedEmail,
    ]);
    if (existing.length > 0) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const [result] = await pool.query(
      `INSERT INTO users (full_name, email, phone_number, password_hash, oauth_provider, role, is_active)
       VALUES (?, ?, ?, ?, 'Local', 'Customer', 1)`,
      [full_name.trim(), normalizedEmail, phone_number, passwordHash]
    );

    const newUserId = result.insertId;
    // Initialize empty cart and welcome notification
    await pool.query('INSERT IGNORE INTO carts (user_id) VALUES (?)', [newUserId]);
    await pool.query(
      `INSERT INTO notifications (user_id, title, content, type, is_read)
       VALUES (?, ?, ?, 'Order', 0)`,
      [
        newUserId,
        'Welcome to Course! Enjoy 10% Off Your First Enrollment',
        'Use promo code WELCOME10 at checkout on any Web3, programming, or UI/UX course.',
      ]
    );

    const [rows] = await pool.query('SELECT * FROM users WHERE user_id = ? LIMIT 1', [newUserId]);
    const user = sanitizeUser(rows[0]);
    const token = signToken(user);

    return res.status(201).json({ token, user });
  } catch (err) {
    console.error('Register error:', err);
    return res.status(500).json({ message: 'Registration failed.' });
  }
});

// POST /api/auth/login (Shared by Customer, Sales, Technician)
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    const normalizedEmail = (email || '').trim().toLowerCase();

    if (!normalizedEmail || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const [rows] = await pool.query('SELECT * FROM users WHERE LOWER(email) = ? LIMIT 1', [
      normalizedEmail,
    ]);
    if (rows.length === 0) {
      return res.status(401).json({ message: 'Invalid email address or password.' });
    }

    const userRow = rows[0];
    if (!userRow.is_active) {
      return res
        .status(403)
        .json({ message: 'Your account has been deactivated. Please contact support.' });
    }

    let validPassword = false;
    if (userRow.password_hash && userRow.password_hash.length >= 50) {
      validPassword = await bcrypt.compare(password, userRow.password_hash);
    } else if (SEED_PLACEHOLDER_PASSWORDS[normalizedEmail]) {
      validPassword = password === SEED_PLACEHOLDER_PASSWORDS[normalizedEmail];
    }

    if (!validPassword) {
      return res.status(401).json({ message: 'Invalid email address or password.' });
    }

    const user = sanitizeUser(userRow);
    const token = signToken(user);
    return res.json({ token, user });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ message: 'Login failed.' });
  }
});

// POST /api/auth/oauth (Simulated OAuth 2.0 Google / Facebook sign-in — FR_C_003)
router.post('/oauth', async (req, res) => {
  try {
    const { provider } = req.body || {};
    const safeProvider = provider === 'Facebook' ? 'Facebook' : 'Google';
    const [rows] = await pool.query(
      'SELECT * FROM users WHERE oauth_provider = ? AND is_active = 1 LIMIT 1',
      [safeProvider]
    );
    const userRow =
      rows[0] ||
      (await pool.query("SELECT * FROM users WHERE role = 'Customer' AND is_active = 1 LIMIT 1"))[0][0];

    if (!userRow) {
      return res.status(404).json({ message: 'No active customer account found for OAuth.' });
    }

    const user = sanitizeUser(userRow);
    const token = signToken(user);
    return res.json({ token, user });
  } catch (err) {
    console.error('OAuth error:', err);
    return res.status(500).json({ message: 'OAuth sign-in failed.' });
  }
});

// POST /api/auth/forgot-password (FR_C_005)
router.post('/forgot-password', async (req, res) => {
  try {
    const normalizedEmail = (req.body?.email || '').trim().toLowerCase();
    const [rows] = await pool.query('SELECT user_id FROM users WHERE LOWER(email) = ? LIMIT 1', [
      normalizedEmail,
    ]);
    if (rows.length > 0) {
      const rawToken = crypto.randomBytes(24).toString('hex');
      const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
      const expiresAt = new Date(Date.now() + 30 * 60 * 1000);
      await pool.query(
        'INSERT INTO password_reset_tokens (user_id, token_hash, expires_at) VALUES (?, ?, ?)',
        [rows[0].user_id, tokenHash, expiresAt]
      );
    }
    return res.json({
      message: 'If an account matches that email, a password reset link has been generated.',
    });
  } catch (err) {
    console.error('Forgot password error:', err);
    return res.status(500).json({ message: 'Failed to initiate password reset.' });
  }
});

// GET /api/auth/me
router.get('/me', verifyToken, (req, res) => {
  return res.json({ user: req.user });
});

// PATCH /api/auth/profile (FR_C_006 & FR_C_007)
router.patch('/profile', verifyToken, async (req, res) => {
  try {
    const { full_name, phone_number, avatar_url } = req.body || {};
    const nextName = (full_name || req.user.full_name).trim();
    const nextPhone = phone_number !== undefined ? phone_number : req.user.phone_number;
    const nextAvatar = avatar_url !== undefined ? avatar_url : req.user.avatar_url;

    await pool.query(
      'UPDATE users SET full_name = ?, phone_number = ?, avatar_url = ? WHERE user_id = ?',
      [nextName, nextPhone, nextAvatar, req.user.user_id]
    );

    const [rows] = await pool.query('SELECT * FROM users WHERE user_id = ? LIMIT 1', [
      req.user.user_id,
    ]);
    return res.json({ user: sanitizeUser(rows[0]) });
  } catch (err) {
    console.error('Profile update error:', err);
    return res.status(500).json({ message: 'Failed to update profile.' });
  }
});

// POST /api/auth/change-password (FR_C_008)
router.post('/change-password', verifyToken, async (req, res) => {
  try {
    const { current_password, new_password } = req.body || {};
    if (
      !new_password ||
      new_password.length < 8 ||
      !/[a-zA-Z]/.test(new_password) ||
      !/\d/.test(new_password)
    ) {
      return res.status(400).json({
        message: 'New password must be at least 8 characters, including letters and digits.',
      });
    }

    const [rows] = await pool.query('SELECT email, password_hash FROM users WHERE user_id = ?', [
      req.user.user_id,
    ]);
    const row = rows[0];
    let currentOk = false;
    if (row.password_hash && row.password_hash.length >= 50) {
      currentOk = await bcrypt.compare(current_password || '', row.password_hash);
    } else {
      const seedPwd = SEED_PLACEHOLDER_PASSWORDS[row.email.toLowerCase()];
      currentOk = !seedPwd || current_password === seedPwd;
    }

    if (!currentOk) {
      return res.status(400).json({ message: 'Current password is incorrect.' });
    }

    const nextHash = await bcrypt.hash(new_password, 10);
    await pool.query('UPDATE users SET password_hash = ? WHERE user_id = ?', [
      nextHash,
      req.user.user_id,
    ]);
    return res.json({ message: 'Password changed successfully.' });
  } catch (err) {
    console.error('Change password error:', err);
    return res.status(500).json({ message: 'Failed to change password.' });
  }
});

module.exports = router;
