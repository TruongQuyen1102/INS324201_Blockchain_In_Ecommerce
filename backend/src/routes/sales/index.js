const express = require('express');
const { verifyToken, requireRole } = require('../../middleware/auth');
const coursesRoutes = require('./courses.routes');
const ordersRoutes = require('./orders.routes');
const chatRoutes = require('./chat.routes');
const notificationsRoutes = require('./notifications.routes');

const router = express.Router();

// All /api/sales/* routes strictly require authenticated Sales role (FR_S_001 & RBAC)
router.use(verifyToken, requireRole('Sales'));

router.get('/health', (req, res) => {
  res.json({
    portal: 'Sales',
    user: req.user.email,
    status: 'ok',
  });
});

// Mount Sales domain routers
router.use('/courses', coursesRoutes);
router.use('/orders', ordersRoutes);
router.use('/', chatRoutes); // /technicians & /conversations/*
router.use('/notifications', notificationsRoutes);

module.exports = router;
