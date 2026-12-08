const express = require('express');
const { verifyToken, requireRole } = require('../../middleware/auth');

const router = express.Router();

// All routes inside this folder are dedicated to the Sales branch teammate
// Mounted at /api/sales in src/server.js
router.use(verifyToken, requireRole('Sales'));

router.get('/health', (req, res) => {
  res.json({
    portal: 'Sales',
    user: req.user.email,
    status: 'ready_for_sales_routes',
  });
});

module.exports = router;
