const express = require('express');
const { pool } = require('../../config/db');
const { verifyToken } = require('../../middleware/auth');

const router = express.Router();

function parseCompleted(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

// GET /api/enrollments (FR_C_043)
router.get('/', verifyToken, async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT e.*,
              COALESCE((
                SELECT MAX(tx.confirmations)
                FROM hd_wallets hw
                JOIN onchain_transactions tx ON tx.wallet_id = hw.wallet_id
                WHERE hw.order_id = e.order_id AND tx.tx_status != 'Exception'
              ), CASE WHEN e.access_status = 'Active' THEN 40 ELSE 2 END) AS confirmations
       FROM enrollments e
       WHERE e.user_id = ?
       ORDER BY e.enrolled_at DESC`,
      [req.user.user_id]
    );

    const enrollments = rows.map((r) => ({
      ...r,
      completed_lectures: parseCompleted(r.completed_lectures),
      progress_percent: Number(r.progress_percent),
      confirmations: Number(r.confirmations || 0),
    }));

    return res.json({ enrollments });
  } catch (err) {
    console.error('Get enrollments error:', err);
    return res.status(500).json({ message: 'Failed to load enrollments.' });
  }
});

// PATCH /api/enrollments/:courseId/progress (FR_C_045)
router.patch('/:courseId/progress', verifyToken, async (req, res) => {
  try {
    const courseId = Number(req.params.courseId);
    const { lesson_id, total_lessons = 4 } = req.body || {};
    if (!lesson_id) return res.status(400).json({ message: 'lesson_id is required.' });

    const [rows] = await pool.query(
      'SELECT * FROM enrollments WHERE user_id = ? AND course_id = ? LIMIT 1',
      [req.user.user_id, courseId]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Enrollment not found for this course.' });
    }
    const enr = rows[0];
    if (enr.access_status === 'Revoked') {
      return res.status(403).json({ message: 'Course access has been revoked.' });
    }

    const current = parseCompleted(enr.completed_lectures);
    const nextCompleted = current.includes(lesson_id)
      ? current.filter((l) => l !== lesson_id)
      : [...current, lesson_id];
    const progressPercent = Math.min(
      100,
      Number(((nextCompleted.length / Math.max(1, Number(total_lessons))) * 100).toFixed(2))
    );

    await pool.query(
      `UPDATE enrollments
       SET completed_lectures = ?, progress_percent = ?, last_accessed_at = NOW()
       WHERE enrollment_id = ?`,
      [JSON.stringify(nextCompleted), progressPercent, enr.enrollment_id]
    );

    return res.json({
      enrollment_id: enr.enrollment_id,
      course_id: courseId,
      completed_lectures: nextCompleted,
      progress_percent: progressPercent,
    });
  } catch (err) {
    console.error('Update progress error:', err);
    return res.status(500).json({ message: 'Failed to update learning progress.' });
  }
});

module.exports = router;
