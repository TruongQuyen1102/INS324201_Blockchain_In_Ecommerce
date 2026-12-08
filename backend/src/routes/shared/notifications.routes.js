const express = require('express');
const { pool } = require('../../config/db');
const { verifyToken } = require('../../middleware/auth');

const router = express.Router();

// GET /api/notifications (FR_C_009)
router.get('/', verifyToken, async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT notification_id, user_id, title, content, type, is_read, created_at
       FROM notifications
       WHERE user_id = ?
       ORDER BY created_at DESC, notification_id DESC`,
      [req.user.user_id]
    );

    const notifications = rows.map((n) => ({
      ...n,
      is_read: Boolean(n.is_read),
    }));
    const unreadCount = notifications.filter((n) => !n.is_read).length;

    return res.json({ notifications, unreadCount });
  } catch (err) {
    console.error('Get notifications error:', err);
    return res.status(500).json({ message: 'Failed to fetch notifications.' });
  }
});

// PATCH /api/notifications/read-all
router.patch('/read-all', verifyToken, async (req, res) => {
  try {
    await pool.query('UPDATE notifications SET is_read = 1 WHERE user_id = ? AND is_read = 0', [
      req.user.user_id,
    ]);
    return res.json({ message: 'All notifications marked as read.' });
  } catch (err) {
    console.error('Read all notifications error:', err);
    return res.status(500).json({ message: 'Failed to mark all notifications as read.' });
  }
});

// PATCH /api/notifications/:id/read (FR_C_010 — toggle or set is_read)
router.patch('/:id/read', verifyToken, async (req, res) => {
  try {
    const notificationId = Number(req.params.id);
    const [existing] = await pool.query(
      'SELECT is_read FROM notifications WHERE notification_id = ? AND user_id = ? LIMIT 1',
      [notificationId, req.user.user_id]
    );
    if (existing.length === 0) {
      return res.status(404).json({ message: 'Notification not found.' });
    }

    const nextIsRead =
      req.body?.is_read !== undefined ? (req.body.is_read ? 1 : 0) : existing[0].is_read ? 0 : 1;

    await pool.query('UPDATE notifications SET is_read = ? WHERE notification_id = ?', [
      nextIsRead,
      notificationId,
    ]);

    return res.json({ notification_id: notificationId, is_read: Boolean(nextIsRead) });
  } catch (err) {
    console.error('Toggle notification read error:', err);
    return res.status(500).json({ message: 'Failed to update notification status.' });
  }
});

module.exports = router;
