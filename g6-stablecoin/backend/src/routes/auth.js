/**
 * ============================================================================
 * AUTHENTICATION & PROFILE ROUTES (FR_T_001 - FR_T_002, Profile Settings)
 * ============================================================================
 */
const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const pool = require("../config/db");
const { requireAuth, JWT_SECRET } = require("../middleware/auth");

const router = express.Router();

// POST /api/auth/login
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: "Vui lòng nhập đầy đủ Email và Mật khẩu." });
    }

    const [rows] = await pool.query("SELECT * FROM users WHERE email = ?", [email.trim()]);
    if (!rows.length) {
      return res.status(401).json({ error: "Email hoặc mật khẩu không chính xác." });
    }

    const user = rows[0];
    if (!user.is_active) {
      return res.status(403).json({ error: "Tài khoản của bạn đã bị vô hiệu hóa." });
    }

    const isMatch = user.password_hash ? await bcrypt.compare(password, user.password_hash) : false;
    if (!isMatch) {
      return res.status(401).json({ error: "Email hoặc mật khẩu không chính xác." });
    }

    const token = jwt.sign({ user_id: user.user_id, role: user.role }, JWT_SECRET, {
      expiresIn: "12h",
    });

    res.json({
      token,
      user: {
        user_id: user.user_id,
        full_name: user.full_name,
        email: user.email,
        phone_number: user.phone_number,
        avatar_url: user.avatar_url,
        role: user.role,
      },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/auth/me
router.get("/me", requireAuth, (req, res) => {
  res.json({ user: req.user });
});

// PUT /api/auth/profile
router.put("/profile", requireAuth, async (req, res) => {
  try {
    const { full_name, phone_number, avatar_url } = req.body;
    await pool.query(
      "UPDATE users SET full_name = ?, phone_number = ?, avatar_url = ? WHERE user_id = ?",
      [full_name || req.user.full_name, phone_number || req.user.phone_number, avatar_url || req.user.avatar_url, req.user.user_id]
    );
    const [rows] = await pool.query(
      "SELECT user_id, full_name, email, phone_number, avatar_url, role, is_active FROM users WHERE user_id = ?",
      [req.user.user_id]
    );
    res.json({ message: "Cập nhật hồ sơ thành công.", user: rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/auth/change-password
router.put("/change-password", requireAuth, async (req, res) => {
  try {
    const { current_password, new_password } = req.body;
    if (!current_password || !new_password || new_password.length < 6) {
      return res.status(400).json({ error: "Mật khẩu mới phải có ít nhất 6 ký tự." });
    }

    const [rows] = await pool.query("SELECT password_hash FROM users WHERE user_id = ?", [req.user.user_id]);
    const isMatch = await bcrypt.compare(current_password, rows[0].password_hash || "");
    if (!isMatch) {
      return res.status(400).json({ error: "Mật khẩu hiện tại không đúng." });
    }

    const newHash = await bcrypt.hash(new_password, 10);
    await pool.query("UPDATE users SET password_hash = ? WHERE user_id = ?", [newHash, req.user.user_id]);
    res.json({ message: "Đổi mật khẩu thành công." });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
