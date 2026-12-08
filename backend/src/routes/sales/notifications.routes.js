const express = require('express');
const { pool } = require('../../config/db');

const router = express.Router();

function formatRelative(dt) {
  if (!dt) return 'Recently';
  const diffMs = Date.now() - new Date(dt).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins} mins ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} hours ago`;
  return new Date(dt).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function classifySalesNotification(n) {
  const haystack = `${n.title} ${n.content}`.toLowerCase();
  const orderMatch = `${n.title} ${n.content}`.match(/ORD-\d{8}-\d{3}/i);
  const shortOrderMatch = `${n.title} ${n.content}`.match(/ORD-(\d{3})/i);

  let orderLink = '/sales/orders';
  if (orderMatch) {
    orderLink = `/sales/orders/${orderMatch[0].toUpperCase()}`;
  } else if (shortOrderMatch) {
    orderLink = `/sales/orders/ORD-20261204-${shortOrderMatch[1]}`;
  }

  if (haystack.includes('exception') || haystack.includes('underpayment') || haystack.includes('wrong_token')) {
    return { kind: 'exception', action_label: 'Inspect Exception', action_link: orderLink };
  }
  if (haystack.includes('refund')) {
    return { kind: 'refund', action_label: 'Review Order', action_link: orderLink };
  }
  if (haystack.includes('revenue') || haystack.includes('daily')) {
    return { kind: 'revenue', action_label: 'Open Sales Dashboard', action_link: '/sales/dashboard' };
  }
  return { kind: 'order', action_label: 'View Order Details', action_link: orderLink };
}

// GET /api/sales/notifications (Sales-only alerts — strictly excludes Technician System_Alert!)
router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT notification_id, user_id, title, content, type, is_read, created_at
       FROM notifications
       WHERE user_id = ? AND type <> 'System_Alert'
       ORDER BY created_at DESC, notification_id DESC`,
      [req.user.user_id]
    );

    const notifications = rows.map((n) => {
      const meta = classifySalesNotification(n);
      return {
        notification_id: n.notification_id,
        title: n.title,
        content: n.content,
        kind: meta.kind,
        is_read: Boolean(n.is_read),
        created_label: formatRelative(n.created_at),
        action_label: meta.action_label,
        action_link: meta.action_link,
      };
    });

    return res.json({
      notifications,
      unreadCount: notifications.filter((n) => !n.is_read).length,
    });
  } catch (err) {
    console.error('Sales get notifications error:', err);
    return res.status(500).json({ message: 'Failed to load Sales notifications.' });
  }
});

// PATCH /api/sales/notifications/read-all
router.patch('/read-all', async (req, res) => {
  try {
    await pool.query(
      "UPDATE notifications SET is_read = 1 WHERE user_id = ? AND type <> 'System_Alert' AND is_read = 0",
      [req.user.user_id]
    );
    return res.json({ message: 'All Sales notifications marked as read.' });
  } catch (err) {
    console.error('Sales read-all notifications error:', err);
    return res.status(500).json({ message: 'Failed to mark all notifications as read.' });
  }
});

// PATCH /api/sales/notifications/:id/read
router.patch('/:id/read', async (req, res) => {
  try {
    const notificationId = Number(req.params.id);
    const [rows] = await pool.query(
      "SELECT is_read FROM notifications WHERE notification_id = ? AND user_id = ? AND type <> 'System_Alert' LIMIT 1",
      [notificationId, req.user.user_id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Notification not found.' });
    }

    const nextIsRead =
      req.body?.is_read !== undefined ? (req.body.is_read ? 1 : 0) : rows[0].is_read ? 0 : 1;

    await pool.query('UPDATE notifications SET is_read = ? WHERE notification_id = ?', [
      nextIsRead,
      notificationId,
    ]);
    return res.json({ notification_id: notificationId, is_read: Boolean(nextIsRead) });
  } catch (err) {
    console.error('Sales toggle notification error:', err);
    return res.status(500).json({ message: 'Failed to update notification.' });
  }
});

module.exports = router;
