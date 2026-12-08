const express = require('express');
const { pool } = require('../../config/db');
const { verifyToken } = require('../../middleware/auth');

const router = express.Router();

async function ensureUserCart(userId) {
  const [rows] = await pool.query('SELECT * FROM carts WHERE user_id = ? LIMIT 1', [userId]);
  if (rows.length > 0) return rows[0];
  const [created] = await pool.query('INSERT INTO carts (user_id) VALUES (?)', [userId]);
  return { cart_id: created.insertId, user_id: userId, promo_code_id: null };
}

async function loadCartSummary(userId) {
  const cart = await ensureUserCart(userId);
  const [items] = await pool.query(
    `SELECT ci.cart_item_id, ci.course_id, ci.added_at,
            c.course_code, c.title, c.instructor_name, c.difficulty_level, c.price_usd, c.price_stablecoin, c.rating, c.category_id
     FROM cart_items ci
     JOIN courses c ON c.course_id = ci.course_id
     WHERE ci.cart_id = ?
     ORDER BY ci.added_at DESC`,
    [cart.cart_id]
  );

  let promoCode = null;
  if (cart.promo_code_id) {
    const [pRows] = await pool.query('SELECT * FROM promo_codes WHERE promo_code_id = ? LIMIT 1', [
      cart.promo_code_id,
    ]);
    if (pRows.length > 0 && pRows[0].status === 'Active') {
      promoCode = {
        ...pRows[0],
        discount_value: Number(pRows[0].discount_value),
      };
    }
  }

  const subtotal = Number(items.reduce((sum, i) => sum + Number(i.price_usd), 0).toFixed(2));
  let discount = 0;
  if (promoCode && subtotal > 0) {
    discount =
      promoCode.discount_type === 'Percentage'
        ? Number(((subtotal * promoCode.discount_value) / 100).toFixed(2))
        : Math.min(subtotal, promoCode.discount_value);
  }
  const total = Number(Math.max(0, subtotal - discount).toFixed(2));

  return {
    cart_id: cart.cart_id,
    courseIds: items.map((i) => i.course_id),
    items: items.map((i) => ({
      ...i,
      price_usd: Number(i.price_usd),
      price_stablecoin: Number(i.price_stablecoin),
      rating: Number(i.rating),
    })),
    promoCode,
    subtotal,
    discount,
    total,
  };
}

// GET /api/cart (FR_C_020)
router.get('/', verifyToken, async (req, res) => {
  try {
    const summary = await loadCartSummary(req.user.user_id);
    return res.json(summary);
  } catch (err) {
    console.error('Get cart error:', err);
    return res.status(500).json({ message: 'Failed to load shopping cart.' });
  }
});

// POST /api/cart/items (FR_C_019 — prevent duplicate or already-owned courses)
router.post('/items', verifyToken, async (req, res) => {
  try {
    const courseId = Number(req.body?.course_id);
    if (!courseId) return res.status(400).json({ message: 'course_id is required.' });

    const [courseRows] = await pool.query(
      "SELECT course_id, title FROM courses WHERE course_id = ? AND visibility_status = 'Published' LIMIT 1",
      [courseId]
    );
    if (courseRows.length === 0) {
      return res.status(404).json({ message: 'Course not available.' });
    }

    const [ownedRows] = await pool.query(
      "SELECT enrollment_id FROM enrollments WHERE user_id = ? AND course_id = ? AND access_status != 'Revoked' LIMIT 1",
      [req.user.user_id, courseId]
    );
    if (ownedRows.length > 0) {
      return res.status(409).json({ message: 'You already own this course.' });
    }

    const cart = await ensureUserCart(req.user.user_id);
    const [existing] = await pool.query(
      'SELECT cart_item_id FROM cart_items WHERE cart_id = ? AND course_id = ? LIMIT 1',
      [cart.cart_id, courseId]
    );
    if (existing.length > 0) {
      return res.status(409).json({ message: 'This course is already in your shopping cart.' });
    }

    await pool.query('INSERT INTO cart_items (cart_id, course_id) VALUES (?, ?)', [
      cart.cart_id,
      courseId,
    ]);

    const summary = await loadCartSummary(req.user.user_id);
    return res.status(201).json(summary);
  } catch (err) {
    console.error('Add cart item error:', err);
    return res.status(500).json({ message: 'Failed to add course to cart.' });
  }
});

// DELETE /api/cart/items/:courseId (FR_C_021)
router.delete('/items/:courseId', verifyToken, async (req, res) => {
  try {
    const courseId = Number(req.params.courseId);
    const cart = await ensureUserCart(req.user.user_id);
    await pool.query('DELETE FROM cart_items WHERE cart_id = ? AND course_id = ?', [
      cart.cart_id,
      courseId,
    ]);
    const summary = await loadCartSummary(req.user.user_id);
    return res.json(summary);
  } catch (err) {
    console.error('Remove cart item error:', err);
    return res.status(500).json({ message: 'Failed to remove item from cart.' });
  }
});

// POST /api/cart/promo (FR_C_022)
router.post('/promo', verifyToken, async (req, res) => {
  try {
    const code = (req.body?.code || '').trim().toUpperCase();
    if (!code) return res.status(400).json({ message: 'Promotional code is required.' });

    const [rows] = await pool.query('SELECT * FROM promo_codes WHERE UPPER(code) = ? LIMIT 1', [
      code,
    ]);
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Promotional code not found.' });
    }
    const promo = rows[0];
    if (promo.status === 'Expired') {
      return res.status(400).json({ message: `Promo code ${promo.code} has expired.` });
    }
    if (promo.status !== 'Active') {
      return res.status(400).json({ message: `Promo code ${promo.code} is not active.` });
    }

    const cart = await ensureUserCart(req.user.user_id);
    await pool.query('UPDATE carts SET promo_code_id = ? WHERE cart_id = ?', [
      promo.promo_code_id,
      cart.cart_id,
    ]);

    const summary = await loadCartSummary(req.user.user_id);
    return res.json(summary);
  } catch (err) {
    console.error('Apply promo error:', err);
    return res.status(500).json({ message: 'Failed to apply promotional code.' });
  }
});

// DELETE /api/cart/promo
router.delete('/promo', verifyToken, async (req, res) => {
  try {
    const cart = await ensureUserCart(req.user.user_id);
    await pool.query('UPDATE carts SET promo_code_id = NULL WHERE cart_id = ?', [cart.cart_id]);
    const summary = await loadCartSummary(req.user.user_id);
    return res.json(summary);
  } catch (err) {
    console.error('Remove promo error:', err);
    return res.status(500).json({ message: 'Failed to remove promotional code.' });
  }
});

module.exports = router;
