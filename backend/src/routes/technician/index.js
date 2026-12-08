const express = require('express');
const { verifyToken, requireRole } = require('../../middleware/auth');

const router = express.Router();

// All routes inside this folder are dedicated to the Technicians branch teammate
// Mounted at /api/tech in src/server.js
router.use(verifyToken, requireRole('Technician'));

router.get('/health', (req, res) => {
  res.json({
    portal: 'Technician',
    user: req.user.email,
    status: 'ready_for_technician_routes',
  });
});

module.exports = router;
