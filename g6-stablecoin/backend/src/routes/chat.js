/**
 * ============================================================================
 * CHAT SUPPORT ROUTES (FR_T_018 - FR_T_019) — Sẵn sàng cho Merge Customer & Sales
 * ============================================================================
 * - Technician xem toàn bộ hội thoại có liên quan (Customer_Support Escalated hoặc Internal).
 * - [MERGE HOOK]: Khi ghép code của Customer và Sales, chỉ cần gọi đúng các API này
 *   (POST /api/chat/conversations và POST /api/chat/conversations/:id/messages)
 *   thì tin nhắn từ Customer/Sales sẽ tự động hiện real-time trên trang Chat của Technician!
 */
const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const pool = require("../config/db");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

const uploadDir = path.join(__dirname, "../../public/uploads/chat");
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, uploadDir),
    filename: (_req, file, cb) => cb(null, `${Date.now()}-${file.originalname.replace(/\s+/g, "_")}`),
  }),
});

router.use(requireAuth);

// GET /api/chat/conversations — Danh sách hội thoại chưa bị xóa mềm
router.get("/conversations", async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT c.*,
              cu.full_name AS customer_name, cu.email AS customer_email,
              sa.full_name AS sales_name,
              te.full_name AS technician_name,
              (SELECT m.content FROM messages m WHERE m.conversation_id = c.conversation_id ORDER BY m.message_id DESC LIMIT 1) AS last_message
       FROM conversations c
       LEFT JOIN users cu ON cu.user_id = c.customer_id
       LEFT JOIN users sa ON sa.user_id = c.sales_id
       LEFT JOIN users te ON te.user_id = c.technician_id
       WHERE c.is_deleted = FALSE
       ORDER BY c.updated_at DESC`
    );
    res.json({ conversations: rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/chat/conversations — Tạo hội thoại mới (Customer / Sales / Technician đều dùng được)
router.post("/conversations", async (req, res) => {
  try {
    const { conversation_type = "Customer_Support", customer_id = null, sales_id = null, technician_id = null, initial_message } = req.body;
    const [resConv] = await pool.query(
      `INSERT INTO conversations (conversation_type, customer_id, sales_id, technician_id, status)
       VALUES (?, ?, ?, ?, 'Open')`,
      [conversation_type, customer_id || (req.user.role === "Customer" ? req.user.user_id : null), sales_id, technician_id || (req.user.role === "Technician" ? req.user.user_id : null)]
    );
    const convId = resConv.insertId;
    if (initial_message && initial_message.trim()) {
      await pool.query(
        "INSERT INTO messages (conversation_id, sender_id, content) VALUES (?, ?, ?)",
        [convId, req.user.user_id, initial_message.trim()]
      );
    }
    res.status(201).json({ conversation_id: convId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/chat/conversations/:id/messages — Lấy lịch sử tin nhắn trong 1 hội thoại
router.get("/conversations/:id/messages", async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT m.*, u.full_name AS sender_name, u.role AS sender_role, u.avatar_url AS sender_avatar
       FROM messages m
       JOIN users u ON u.user_id = m.sender_id
       WHERE m.conversation_id = ?
       ORDER BY m.message_id ASC`,
      [req.params.id]
    );
    res.json({ messages: rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/chat/conversations/:id/messages — Gửi tin nhắn chữ hoặc kèm ảnh (FR_T_018, FR_T_019)
router.post("/conversations/:id/messages", upload.single("image"), async (req, res) => {
  try {
    const content = (req.body.content || "").trim();
    const imageUrl = req.file ? `/uploads/chat/${req.file.filename}` : req.body.image_url || null;
    if (!content && !imageUrl) {
      return res.status(400).json({ error: "Nội dung tin nhắn hoặc ảnh không được để trống." });
    }

    const [ins] = await pool.query(
      "INSERT INTO messages (conversation_id, sender_id, content, image_url) VALUES (?, ?, ?, ?)",
      [req.params.id, req.user.user_id, content || "[Image]", imageUrl]
    );
    await pool.query("UPDATE conversations SET updated_at = NOW() WHERE conversation_id = ?", [req.params.id]);
    res.status(201).json({ message_id: ins.insertId, image_url: imageUrl });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/chat/conversations/:id — Xóa mềm hội thoại cũ (FR_T_019)
router.delete("/conversations/:id", async (req, res) => {
  try {
    await pool.query("UPDATE conversations SET is_deleted = TRUE WHERE conversation_id = ?", [req.params.id]);
    res.json({ message: "Đã xóa hội thoại." });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
