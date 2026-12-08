/**
 * ============================================================================
 * AUTHENTICATION & RBAC MIDDLEWARE
 * ============================================================================
 * - Xác thực JWT từ header Authorization: Bearer <token>.
 * - Kiểm tra lại is_active trong DB (FR_T_015: nếu Technician vô hiệu hóa
 *   tài khoản, user lập tức mất quyền truy cập kể cả khi token chưa hết hạn).
 */
const jwt = require("jsonwebtoken");
const pool = require("../config/db");

const JWT_SECRET = process.env.JWT_SECRET || "g6_stablecoin_super_secret_jwt_key_2026";

async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;
    if (!token) {
      return res.status(401).json({ error: "Vui lòng đăng nhập để tiếp tục." });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    const [rows] = await pool.query(
      "SELECT user_id, full_name, email, phone_number, avatar_url, role, is_active FROM users WHERE user_id = ?",
      [decoded.user_id]
    );

    if (!rows.length) {
      return res.status(401).json({ error: "Tài khoản không tồn tại." });
    }
    if (!rows[0].is_active) {
      return res.status(403).json({ error: "Tài khoản đã bị vô hiệu hóa (is_active = FALSE)." });
    }

    req.user = rows[0];
    next();
  } catch (err) {
    return res.status(401).json({ error: "Phiên đăng nhập không hợp lệ hoặc đã hết hạn." });
  }
}

function requireRole(allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: "Bạn không có quyền truy cập chức năng này." });
    }
    next();
  };
}

module.exports = { requireAuth, requireRole, JWT_SECRET };
