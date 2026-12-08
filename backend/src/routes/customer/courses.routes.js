const express = require('express');
const { pool } = require('../../config/db');

const router = express.Router();

function parseJsonSafe(raw, fallback) {
  if (!raw) return fallback;
  if (typeof raw !== 'string') return raw;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

// GET /api/categories
router.get('/categories', async (_req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT c.category_id, c.category_code, c.category_name, c.status,
              COUNT(CASE WHEN cr.visibility_status = 'Published' THEN 1 END) AS course_count
       FROM categories c
       LEFT JOIN courses cr ON cr.category_id = c.category_id
       WHERE c.status = 'Active'
       GROUP BY c.category_id
       ORDER BY c.category_id ASC`
    );
    return res.json({ categories: rows });
  } catch (err) {
    console.error('Get categories error:', err);
    return res.status(500).json({ message: 'Failed to load categories.' });
  }
});

// GET /api/payment-methods
router.get('/payment-methods', async (_req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT payment_method_id, method_code, method_name, is_enabled, config_details FROM payment_methods ORDER BY payment_method_id ASC'
    );
    const paymentMethods = rows.map((m) => ({
      ...m,
      is_enabled: Boolean(m.is_enabled),
      config_details: parseJsonSafe(m.config_details, {}),
    }));
    return res.json({ paymentMethods });
  } catch (err) {
    console.error('Get payment methods error:', err);
    return res.status(500).json({ message: 'Failed to load payment methods.' });
  }
});

// GET /api/courses (Published only for Customer storefront — FR_C_013, 014, 017, 018)
router.get('/courses', async (req, res) => {
  try {
    const { q = '', category = '', level = '', minPrice = '', maxPrice = '', sort = 'rating' } =
      req.query;

    let sql = `
      SELECT cr.*, cat.category_code, cat.category_name
      FROM courses cr
      JOIN categories cat ON cat.category_id = cr.category_id
      WHERE cr.visibility_status = 'Published'
    `;
    const params = [];

    if (q && String(q).trim()) {
      const like = `%${String(q).trim()}%`;
      sql += ' AND (cr.title LIKE ? OR cr.description LIKE ? OR cr.instructor_name LIKE ?)';
      params.push(like, like, like);
    }
    if (category && category !== 'ALL') {
      sql += ' AND cat.category_code = ?';
      params.push(category);
    }
    if (level && level !== 'all') {
      sql += ' AND cr.difficulty_level = ?';
      params.push(level);
    }
    if (minPrice !== '' && !Number.isNaN(Number(minPrice))) {
      sql += ' AND cr.price_usd >= ?';
      params.push(Number(minPrice));
    }
    if (maxPrice !== '' && !Number.isNaN(Number(maxPrice))) {
      sql += ' AND cr.price_usd <= ?';
      params.push(Number(maxPrice));
    }

    const orderMap = {
      rating: 'cr.rating DESC',
      price_asc: 'cr.price_usd ASC',
      price_desc: 'cr.price_usd DESC',
      newest: 'cr.published_at DESC',
    };
    sql += ` ORDER BY ${orderMap[sort] || 'cr.rating DESC'}`;

    const [rows] = await pool.query(sql, params);
    const courses = rows.map((r) => ({
      ...r,
      price_usd: Number(r.price_usd),
      price_stablecoin: Number(r.price_stablecoin),
      rating: Number(r.rating),
      syllabus: parseJsonSafe(r.syllabus, []),
    }));

    return res.json({ courses });
  } catch (err) {
    console.error('Get courses error:', err);
    return res.status(500).json({ message: 'Failed to load courses.' });
  }
});

// GET /api/courses/:courseCode (FR_C_015 & FR_C_016)
router.get('/courses/:courseCode', async (req, res) => {
  try {
    const code = req.params.courseCode;
    const [rows] = await pool.query(
      `SELECT cr.*, cat.category_code, cat.category_name
       FROM courses cr
       JOIN categories cat ON cat.category_id = cr.category_id
       WHERE UPPER(cr.course_code) = UPPER(?) LIMIT 1`,
      [code]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Course not found.' });
    }

    const course = {
      ...rows[0],
      price_usd: Number(rows[0].price_usd),
      price_stablecoin: Number(rows[0].price_stablecoin),
      rating: Number(rows[0].rating),
      syllabus: parseJsonSafe(rows[0].syllabus, []),
    };

    const [relatedRows] = await pool.query(
      `SELECT * FROM courses
       WHERE visibility_status = 'Published' AND course_id != ?
       ORDER BY (category_id = ?) DESC, rating DESC
       LIMIT 4`,
      [course.course_id, course.category_id]
    );

    const relatedCourses = relatedRows.map((r) => ({
      ...r,
      price_usd: Number(r.price_usd),
      price_stablecoin: Number(r.price_stablecoin),
      rating: Number(r.rating),
      syllabus: parseJsonSafe(r.syllabus, []),
    }));

    return res.json({ course, relatedCourses });
  } catch (err) {
    console.error('Get course detail error:', err);
    return res.status(500).json({ message: 'Failed to load course detail.' });
  }
});

module.exports = router;
