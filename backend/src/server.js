require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const { testDbConnection } = require('./config/db');
const { getActiveNetworkKey, getNetworkConfig } = require('./config/blockchain');
const { startBlockchainWorkers } = require('./workers/eventWatcher');
const {
  ensureHardhatLocalRunning,
  stopHardhatLocalIfSpawned,
} = require('./workers/hardhatBootstrap');

// Shared routes (used by Customer, Sales, and Technician portals)
const authRoutes = require('./routes/shared/auth.routes');
const notificationsRoutes = require('./routes/shared/notifications.routes');
const chatRoutes = require('./routes/shared/chat.routes');

// Customer portal routes
const coursesRoutes = require('./routes/customer/courses.routes');
const cartRoutes = require('./routes/customer/cart.routes');
const ordersRoutes = require('./routes/customer/orders.routes');
const learningRoutes = require('./routes/customer/learning.routes');

// Dedicated role routers for zero-conflict merging with Sales & Technician branches
const salesRoutes = require('./routes/sales');
const technicianRoutes = require('./routes/technician');

const app = express();
const PORT = Number(process.env.PORT || 4000);

app.use(
  cors({
    origin: process.env.FRONTEND_ORIGIN || 'http://localhost:5173',
    credentials: true,
  })
);
app.use(express.json({ limit: '5mb' }));
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

// Health check
app.get('/api/health', async (_req, res) => {
  try {
    await testDbConnection();
    const netCfg = getNetworkConfig(getActiveNetworkKey());
    return res.json({
      status: 'ok',
      database: process.env.DB_NAME || 'g6_stablecoin',
      blockchain: {
        network: netCfg.label,
        chainId: netCfg.chainId,
        rpcUrl: netCfg.rpcUrl,
      },
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    return res.status(500).json({
      status: 'error',
      message: `MySQL XAMPP connection failed: ${err.message}`,
    });
  }
});

// Mount Shared APIs (All 3 Roles)
app.use('/api/auth', authRoutes);
app.use('/api/notifications', notificationsRoutes);
app.use('/api/chat', chatRoutes);

// Mount Customer APIs
app.use('/api', coursesRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', ordersRoutes);
app.use('/api/enrollments', learningRoutes);

// Mount Sales & Technician Role Prefixes (isolated for clean Git merges)
app.use('/api/sales', salesRoutes);
app.use('/api/tech', technicianRoutes);

// 404 fallback
app.use((_req, res) => {
  res.status(404).json({ message: 'API endpoint not found.' });
});

async function bootstrap() {
  try {
    await testDbConnection();
    console.log(
      `[MySQL] Connected to XAMPP database "${process.env.DB_NAME || 'g6_stablecoin'}" on ${
        process.env.DB_HOST || '127.0.0.1'
      }:${process.env.DB_PORT || 3306}`
    );
  } catch (err) {
    console.error('[MySQL] Could not connect to XAMPP MySQL:', err.message);
    console.error('[MySQL] Make sure XAMPP MySQL is started and g6_stablecoin.sql is imported.');
  }

  app.listen(PORT, async () => {
    console.log(`[API] Group 6 Backend running at http://localhost:${PORT}`);
    await ensureHardhatLocalRunning();
    startBlockchainWorkers();
  });

  const gracefulShutdown = () => {
    stopHardhatLocalIfSpawned();
    process.exit(0);
  };
  process.on('SIGINT', gracefulShutdown);
  process.on('SIGTERM', gracefulShutdown);
}

bootstrap();
