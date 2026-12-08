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
    query += ' ORDER BY updated_at DESC, conversation_id DESC';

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

// POST /api/chat/conversations — explicitly start a new Customer Support ticket
router.post('/conversations', verifyToken, async (req, res) => {
  try {
    if (req.user.role !== 'Customer') {
      return res.status(403).json({ message: 'Only customers can open support tickets here.' });
    }

    const [salesRows] = await pool.query(
      "SELECT user_id FROM users WHERE role = 'Sales' AND is_active = 1 ORDER BY user_id ASC LIMIT 1"
    );
    const salesId = salesRows[0]?.user_id || null;

    const [created] = await pool.query(
      `INSERT INTO conversations (conversation_type, customer_id, sales_id, status)
       VALUES ('Customer_Support', ?, ?, 'Open')`,
      [req.user.user_id, salesId]
    );

    const [rows] = await pool.query(
      `SELECT conversation_id, conversation_type, customer_id, sales_id, technician_id, status, created_at, updated_at
       FROM conversations
       WHERE conversation_id = ? LIMIT 1`,
      [created.insertId]
    );

    return res.status(201).json({
      conversation: { ...rows[0], messages: [] },
    });
  } catch (err) {
    console.error('Create conversation error:', err);
    return res.status(500).json({ message: 'Failed to create new support chat.' });
  }
});

// POST /api/chat/messages (Kiểu A: Closed tickets are strictly read-only!)
router.post('/messages', verifyToken, async (req, res) => {
  try {
    const {
      conversation_id,
      content = '',
      image_url = null,
      create_new = false,
    } = req.body || {};

    if (!content.trim() && !image_url) {
      return res.status(400).json({ message: 'Message content or image is required.' });
    }

    let convId = !create_new && conversation_id ? Number(conversation_id) : null;

    if (convId) {
      const [checkRows] = await pool.query(
        'SELECT conversation_id, status, customer_id FROM conversations WHERE conversation_id = ? AND is_deleted = 0 LIMIT 1',
        [convId]
      );
      if (checkRows.length === 0) {
        return res.status(404).json({ message: 'Conversation not found.' });
      }
      if (req.user.role === 'Customer' && checkRows[0].customer_id !== req.user.user_id) {
        return res.status(403).json({ message: 'Access denied to this conversation.' });
      }
      // Strict Kiểu A enforcement: Closed conversations are permanently read-only
      if (checkRows[0].status === 'Closed') {
        return res.status(400).json({
          message: 'This support chat has been closed. Please start a new support chat.',
        });
      }
    }

    if (!convId && req.user.role === 'Customer') {
      if (!create_new) {
        // Reuse latest OPEN or ESCALATED conversation if available
        const [existing] = await pool.query(
          `SELECT conversation_id FROM conversations
           WHERE customer_id = ? AND is_deleted = 0 AND status <> 'Closed'
           ORDER BY updated_at DESC, conversation_id DESC LIMIT 1`,
          [req.user.user_id]
        );
        if (existing.length > 0) {
          convId = existing[0].conversation_id;
        }
      }

      if (!convId) {
        const [salesRows] = await pool.query(
          "SELECT user_id FROM users WHERE role = 'Sales' AND is_active = 1 ORDER BY user_id ASC LIMIT 1"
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
