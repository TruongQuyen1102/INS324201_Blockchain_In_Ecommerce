const express = require('express');
const { pool } = require('../../config/db');

const router = express.Router();

function formatMsgTime(dt) {
  if (!dt) return '';
  const d = new Date(dt);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

// GET /api/sales/technicians — live Technician accounts from MySQL for Escalate / Reassign picker
router.get('/technicians', async (_req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT user_id, full_name, email, phone_number
       FROM users
       WHERE role = 'Technician' AND is_active = 1
       ORDER BY user_id ASC`
    );

    const specialties = [
      'ERC-20 Settlement & On-Chain Reconciliation',
      'Smart Contract & Wrong-Token Recovery',
      'Event Watcher & Finality Verification',
    ];

    const technicians = rows.map((u, idx) => ({
      user_id: u.user_id,
      full_name: u.full_name,
      label: `${u.full_name} (Tech)`,
      email: u.email,
      specialty: specialties[idx % specialties.length],
      availability: 'Online',
    }));

    return res.json({ technicians });
  } catch (err) {
    console.error('Sales get technicians error:', err);
    return res.status(500).json({ message: 'Failed to load technicians.' });
  }
});

async function hydrateSalesConversations(convRows) {
  if (convRows.length === 0) return [];
  const convIds = convRows.map((c) => c.conversation_id);
  const customerIds = convRows.map((c) => c.customer_id).filter(Boolean);

  const [msgRows] = await pool.query(
    `SELECT m.message_id, m.conversation_id, m.sender_id, m.content, m.image_url, m.sent_at,
            u.full_name AS sender_name, u.role AS sender_role
     FROM messages m
     JOIN users u ON u.user_id = m.sender_id
     WHERE m.conversation_id IN (?)
     ORDER BY m.sent_at ASC, m.message_id ASC`,
    [convIds]
  );

  // Lookup orders for all relevant customers (keyed both by order_code AND fallback by customer_id)
  let orderByCode = {};
  let orderByCustomer = {};
  if (customerIds.length > 0) {
    const [ordRows] = await pool.query(
      `SELECT o.order_id, o.user_id, o.order_code, o.order_status, o.final_amount,
              cr.course_code, tx.exception_reason, tx.amount_received, hw.token_symbol
       FROM orders o
       LEFT JOIN order_items oi ON oi.order_id = o.order_id
       LEFT JOIN courses cr ON cr.course_id = oi.course_id
       LEFT JOIN hd_wallets hw ON hw.order_id = o.order_id
       LEFT JOIN onchain_transactions tx ON tx.wallet_id = hw.wallet_id
       WHERE o.user_id IN (?)
       ORDER BY FIELD(o.order_status, 'Payment Exception', 'Expired', 'Confirming', 'Pending Payment', 'Paid', 'Cancelled'),
                o.created_at DESC`,
      [customerIds]
    );
    for (const r of ordRows) {
      if (r.order_code && !orderByCode[r.order_code.toUpperCase()]) {
        orderByCode[r.order_code.toUpperCase()] = r;
      }
      if (!orderByCustomer[r.user_id]) {
        orderByCustomer[r.user_id] = r;
      }
    }
  }

  return convRows.map((c) => {
    const isInternal = c.conversation_type === 'Internal';
    const msgs = msgRows
      .filter((m) => m.conversation_id === c.conversation_id)
      .map((m) => ({
        id: m.message_id,
        sender_name:
          m.sender_role === 'Sales'
            ? `${m.sender_name} (Sales)`
            : m.sender_role === 'Technician'
            ? `${m.sender_name} (Tech)`
            : m.sender_name,
        sender_role: m.sender_role,
        content: m.content || '',
        attachment: m.image_url || null,
        sent_at: formatMsgTime(m.sent_at),
      }));

    // Priority 1: exact order code tagged or mentioned in this conversation's messages (newest first)
    let taggedOrderCode = null;
    for (let i = msgs.length - 1; i >= 0; i -= 1) {
      const match = msgs[i].content.match(/ORD-\d{8}-\d{3}/i);
      if (match) {
        taggedOrderCode = match[0].toUpperCase();
        break;
      }
    }

    const linkedOrd = !isInternal
      ? (taggedOrderCode && orderByCode[taggedOrderCode]) ||
        (c.customer_id ? orderByCustomer[c.customer_id] : null)
      : null;
    let linkedSummary = null;
    if (linkedOrd) {
      if (linkedOrd.order_status === 'Payment Exception' && linkedOrd.exception_reason) {
        const received =
          linkedOrd.amount_received != null ? Number(linkedOrd.amount_received).toFixed(2) : '0.00';
        const expected = Number(linkedOrd.final_amount).toFixed(2);
        const sym = linkedOrd.token_symbol || 'USDC';
        linkedSummary =
          linkedOrd.exception_reason === 'UNDERPAYMENT'
            ? `${linkedOrd.course_code || ''} • UNDERPAYMENT: ${received} / ${expected} ${sym}`
            : `${linkedOrd.course_code || ''} • ${linkedOrd.exception_reason} detected`;
      } else {
        linkedSummary = `${linkedOrd.course_code || ''} • ${linkedOrd.order_status}`;
      }
    }

    const techLabel = c.tech_name ? `${c.tech_name} (Tech)` : null;
    const lastMsg = msgs[msgs.length - 1];

    return {
      conversation_id: c.conversation_id,
      conversation_type: isInternal ? 'Internal' : 'Customer',
      participant_name: isInternal
        ? techLabel || 'Technician Support'
        : c.customer_name || 'Customer',
      participant_email: isInternal
        ? c.tech_email || 'tech@g6.edu'
        : c.customer_email || '',
      participant_role: isInternal ? 'Technician' : 'Customer',
      status: c.status,
      unread: Boolean(lastMsg && lastMsg.sender_role !== 'Sales' && c.status !== 'Closed'),
      technician_id: c.technician_id || null,
      technician_assigned: techLabel,
      assigned_technicians: techLabel ? [techLabel] : [],
      linked_order_code: linkedOrd ? linkedOrd.order_code : null,
      linked_order_summary: linkedSummary,
      updated_label: lastMsg ? lastMsg.sent_at : formatMsgTime(c.updated_at),
      messages: msgs,
    };
  });
}

const CONV_BASE_SQL = `
  SELECT c.*,
         cu.full_name AS customer_name,
         cu.email AS customer_email,
         tu.full_name AS tech_name,
         tu.email AS tech_email
  FROM conversations c
  LEFT JOIN users cu ON cu.user_id = c.customer_id
  LEFT JOIN users tu ON tu.user_id = c.technician_id
  WHERE c.is_deleted = 0
`;

// GET /api/sales/conversations (FR_S_017)
router.get('/conversations', async (_req, res) => {
  try {
    const [rows] = await pool.query(
      `${CONV_BASE_SQL} ORDER BY c.updated_at DESC, c.conversation_id DESC`
    );
    const conversations = await hydrateSalesConversations(rows);
    return res.json({ conversations });
  } catch (err) {
    console.error('Sales get conversations error:', err);
    return res.status(500).json({ message: 'Failed to load conversations.' });
  }
});

// POST /api/sales/conversations/open — open or create Customer_Support thread from Order Details
router.post('/conversations/open', async (req, res) => {
  try {
    const { customer_email, customer_id } = req.body || {};
    let targetCustomerId = customer_id ? Number(customer_id) : null;

    if (!targetCustomerId && customer_email) {
      const [uRows] = await pool.query(
        'SELECT user_id FROM users WHERE LOWER(email) = LOWER(?) LIMIT 1',
        [customer_email]
      );
      targetCustomerId = uRows[0]?.user_id || null;
    }

    if (!targetCustomerId) {
      return res.status(400).json({ message: 'Valid customer_id or customer_email is required.' });
    }

    const [existing] = await pool.query(
      `${CONV_BASE_SQL} AND c.customer_id = ? AND c.conversation_type = 'Customer_Support'
       ORDER BY c.updated_at DESC LIMIT 1`,
      [targetCustomerId]
    );

    if (existing.length > 0) {
      const [conv] = await hydrateSalesConversations(existing);
      return res.json({ conversation: conv });
    }

    const [created] = await pool.query(
      `INSERT INTO conversations (conversation_type, customer_id, sales_id, status)
       VALUES ('Customer_Support', ?, ?, 'Open')`,
      [targetCustomerId, req.user.user_id]
    );

    const [rows] = await pool.query(`${CONV_BASE_SQL} AND c.conversation_id = ? LIMIT 1`, [
      created.insertId,
    ]);
    const [conv] = await hydrateSalesConversations(rows);
    return res.status(201).json({ conversation: conv });
  } catch (err) {
    console.error('Sales open conversation error:', err);
    return res.status(500).json({ message: 'Failed to open customer conversation.' });
  }
});

// POST /api/sales/conversations/:id/messages
router.post('/conversations/:id/messages', async (req, res) => {
  try {
    const convId = Number(req.params.id);
    const { content = '', attachment = null } = req.body || {};
    if (!content.trim() && !attachment) {
      return res.status(400).json({ message: 'Message content or attachment is required.' });
    }

    const [convRows] = await pool.query(
      'SELECT conversation_id, status FROM conversations WHERE conversation_id = ? AND is_deleted = 0 LIMIT 1',
      [convId]
    );
    if (convRows.length === 0) {
      return res.status(404).json({ message: 'Conversation not found.' });
    }
    if (convRows[0].status === 'Closed') {
      return res.status(400).json({ message: 'Cannot send messages to a closed conversation.' });
    }

    const [inserted] = await pool.query(
      `INSERT INTO messages (conversation_id, sender_id, content, image_url)
       VALUES (?, ?, ?, ?)`,
      [convId, req.user.user_id, content.trim(), attachment]
    );
    await pool.query(
      'UPDATE conversations SET sales_id = COALESCE(sales_id, ?), updated_at = NOW() WHERE conversation_id = ?',
      [req.user.user_id, convId]
    );

    const [rows] = await pool.query(`${CONV_BASE_SQL} AND c.conversation_id = ? LIMIT 1`, [convId]);
    const [conversation] = await hydrateSalesConversations(rows);
    return res.status(201).json({ message_id: inserted.insertId, conversation });
  } catch (err) {
    console.error('Sales send message error:', err);
    return res.status(500).json({ message: 'Failed to send message.' });
  }
});

// PATCH /api/sales/conversations/:id/escalate (FR_S_018 — assign/reassign SINGLE Technician)
router.patch('/conversations/:id/escalate', async (req, res) => {
  try {
    const convId = Number(req.params.id);
    const { technician_id, technician_label, note = '' } = req.body || {};

    let techRow = null;
    if (technician_id) {
      const [tRows] = await pool.query(
        "SELECT user_id, full_name FROM users WHERE user_id = ? AND role = 'Technician' AND is_active = 1 LIMIT 1",
        [Number(technician_id)]
      );
      techRow = tRows[0] || null;
    } else if (technician_label) {
      const cleanName = String(technician_label).replace(/\s*\(Tech\)\s*$/i, '').trim();
      const [tRows] = await pool.query(
        "SELECT user_id, full_name FROM users WHERE LOWER(full_name) = LOWER(?) AND role = 'Technician' AND is_active = 1 LIMIT 1",
        [cleanName]
      );
      techRow = tRows[0] || null;
    }

    if (!techRow) {
      const [fallback] = await pool.query(
        "SELECT user_id, full_name FROM users WHERE role = 'Technician' AND is_active = 1 ORDER BY user_id ASC LIMIT 1"
      );
      techRow = fallback[0] || null;
    }

    if (!techRow) {
      return res.status(404).json({ message: 'No active Technician found.' });
    }

    const [convRows] = await pool.query(
      'SELECT conversation_id, technician_id FROM conversations WHERE conversation_id = ? AND is_deleted = 0 LIMIT 1',
      [convId]
    );
    if (convRows.length === 0) {
      return res.status(404).json({ message: 'Conversation not found.' });
    }

    const wasReassign = Boolean(
      convRows[0].technician_id && convRows[0].technician_id !== techRow.user_id
    );

    await pool.query(
      `UPDATE conversations
       SET technician_id = ?, sales_id = COALESCE(sales_id, ?), status = 'Escalated', updated_at = NOW()
       WHERE conversation_id = ?`,
      [techRow.user_id, req.user.user_id, convId]
    );

    const techLabel = `${techRow.full_name} (Tech)`;
    const handoffText =
      note.trim() ||
      (wasReassign
        ? `Reassigned this thread to ${techLabel} to continue on-chain inspection.`
        : `Escalated this thread and assigned ${techLabel} to inspect the on-chain settlement.`);

    await pool.query(
      `INSERT INTO messages (conversation_id, sender_id, content)
       VALUES (?, ?, ?)`,
      [convId, req.user.user_id, handoffText]
    );

    // Notify the assigned Technician
    await pool.query(
      `INSERT INTO notifications (user_id, title, content, type, is_read)
       VALUES (?, ?, ?, 'Chat', 0)`,
      [
        techRow.user_id,
        `Escalated Support Thread #${convId}`,
        `${req.user.full_name} (Sales) assigned you to conversation #${convId}: ${handoffText}`,
      ]
    );

    const [updatedRows] = await pool.query(`${CONV_BASE_SQL} AND c.conversation_id = ? LIMIT 1`, [
      convId,
    ]);
    const [conversation] = await hydrateSalesConversations(updatedRows);
    return res.json({ conversation, reassigned: wasReassign });
  } catch (err) {
    console.error('Sales escalate conversation error:', err);
    return res.status(500).json({ message: 'Failed to escalate conversation to Technician.' });
  }
});

// PATCH /api/sales/conversations/:id/status (Kiểu A: Close permanently locks thread as read-only)
router.patch('/conversations/:id/status', async (req, res) => {
  try {
    const convId = Number(req.params.id);
    const { status } = req.body || {};
    if (status !== 'Closed') {
      return res.status(400).json({
        message: 'Closed conversations are read-only and cannot be reopened.',
      });
    }

    await pool.query(
      "UPDATE conversations SET status = 'Closed', updated_at = NOW() WHERE conversation_id = ? AND is_deleted = 0",
      [convId]
    );

    const [rows] = await pool.query(`${CONV_BASE_SQL} AND c.conversation_id = ? LIMIT 1`, [convId]);
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Conversation not found.' });
    }
    const [conversation] = await hydrateSalesConversations(rows);
    return res.json({ conversation });
  } catch (err) {
    console.error('Sales update conversation status error:', err);
    return res.status(500).json({ message: 'Failed to close conversation.' });
  }
});

module.exports = router;
