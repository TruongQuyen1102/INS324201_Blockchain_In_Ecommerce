const express = require('express');
const { pool } = require('../../config/db');
const { verifyToken } = require('../../middleware/auth');

const router = express.Router();

// GET /api/chat/conversations (FR_C_011 & FR_C_012)
router.get('/conversations', verifyToken, async (req, res) => {
  try {
    let query = `
      SELECT conversation_id, conversation_type, customer_id, sales_id, technician_id, status, created_at, updated_at
      FROM conversations
      WHERE is_deleted = 0
    `;
    const params = [];

    if (req.user.role === 'Customer') {
      query += ' AND customer_id = ?';
      params.push(req.user.user_id);
    } else if (req.user.role === 'Sales') {
      query += ' AND (sales_id = ? OR sales_id IS NULL)';
      params.push(req.user.user_id);
    }
    query += ' ORDER BY updated_at DESC';

    const [convRows] = await pool.query(query, params);
    if (convRows.length === 0) {
      return res.json({ conversations: [] });
    }

    const convIds = convRows.map((c) => c.conversation_id);
    const [msgRows] = await pool.query(
      `SELECT m.message_id, m.conversation_id, m.sender_id, m.content, m.image_url, m.sent_at,
              u.full_name AS sender_name, u.role AS sender_role
       FROM messages m
       JOIN users u ON u.user_id = m.sender_id
       WHERE m.conversation_id IN (?)
       ORDER BY m.sent_at ASC, m.message_id ASC`,
      [convIds]
    );

    const messagesByConv = {};
    for (const m of msgRows) {
      if (!messagesByConv[m.conversation_id]) messagesByConv[m.conversation_id] = [];
      messagesByConv[m.conversation_id].push(m);
    }

    const conversations = convRows.map((c) => ({
      ...c,
      messages: messagesByConv[c.conversation_id] || [],
    }));

    return res.json({ conversations });
  } catch (err) {
    console.error('Get conversations error:', err);
    return res.status(500).json({ message: 'Failed to fetch chat conversations.' });
  }
});

// POST /api/chat/messages
router.post('/messages', verifyToken, async (req, res) => {
  try {
    const { conversation_id, content = '', image_url = null } = req.body || {};
    if (!content.trim() && !image_url) {
      return res.status(400).json({ message: 'Message content or image is required.' });
    }

    let convId = conversation_id ? Number(conversation_id) : null;

    if (!convId && req.user.role === 'Customer') {
      const [existing] = await pool.query(
        `SELECT conversation_id FROM conversations
         WHERE customer_id = ? AND is_deleted = 0
         ORDER BY updated_at DESC LIMIT 1`,
        [req.user.user_id]
      );
      if (existing.length > 0) {
        convId = existing[0].conversation_id;
      } else {
        // Assign default active Sales representative
        const [salesRows] = await pool.query(
          "SELECT user_id FROM users WHERE role = 'Sales' AND is_active = 1 LIMIT 1"
        );
        const salesId = salesRows[0]?.user_id || null;
        const [created] = await pool.query(
          `INSERT INTO conversations (conversation_type, customer_id, sales_id, status)
           VALUES ('Customer_Support', ?, ?, 'Open')`,
          [req.user.user_id, salesId]
        );
        convId = created.insertId;
      }
    }

    if (!convId) {
      return res.status(400).json({ message: 'conversation_id is required.' });
    }

    const [inserted] = await pool.query(
      `INSERT INTO messages (conversation_id, sender_id, content, image_url)
       VALUES (?, ?, ?, ?)`,
      [convId, req.user.user_id, content.trim(), image_url]
    );
    await pool.query('UPDATE conversations SET updated_at = NOW() WHERE conversation_id = ?', [
      convId,
    ]);

    const [rows] = await pool.query(
      `SELECT m.message_id, m.conversation_id, m.sender_id, m.content, m.image_url, m.sent_at,
              u.full_name AS sender_name, u.role AS sender_role
       FROM messages m
       JOIN users u ON u.user_id = m.sender_id
       WHERE m.message_id = ? LIMIT 1`,
      [inserted.insertId]
    );

    return res.status(201).json({ message: rows[0], conversation_id: convId });
  } catch (err) {
    console.error('Send message error:', err);
    return res.status(500).json({ message: 'Failed to send message.' });
  }
});

module.exports = router;
