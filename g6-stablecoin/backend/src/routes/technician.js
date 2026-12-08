/**
 * ============================================================================
 * TECHNICIAN PORTAL ROUTES (FR_T_003 - FR_T_017)
 * ============================================================================
 * Chỉ tài khoản role = 'Technician' mới được phép gọi các API này.
 * Bao gồm:
 * - Blockchain Monitoring (Worker status, Gas Station ETH, Onchain/Sweep Logs, Manual Sweep)
 * - Payment Gateway Management (Treasury View & Emergency Edit + Audit Log, Toggle & Config Payment Methods / VietQR)
 * - User Management (CRUD Customer/Sales + Active/Inactive status)
 * - Notifications (List & Read/Unread)
 */
const express = require("express");
const bcrypt = require("bcryptjs");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const { ethers } = require("ethers");
const pool = require("../config/db");
const { requireAuth, requireRole } = require("../middleware/auth");
const {
  provider,
  usdcContract,
  gasStationWallet,
  TOKEN_DECIMALS,
} = require("../config/blockchain");
const { sweepSingleWallet, getActiveTreasuryConfig } = require("../workers/autoSweepWorker");

const router = express.Router();

// Multer lưu ảnh VietQR hoặc ảnh đính kèm vào public/uploads/
const uploadDir = path.join(__dirname, "../../public/uploads");
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, uploadDir),
    filename: (_req, file, cb) => cb(null, `${Date.now()}-${file.originalname.replace(/\s+/g, "_")}`),
  }),
});

router.use(requireAuth, requireRole(["Technician"]));

// 1. GET /api/technician/overview — Giám sát Worker, số dư Gas Station & Treasury (FR_T_007, FR_T_008)
router.get("/overview", async (req, res) => {
  try {
    const [monitors] = await pool.query("SELECT * FROM worker_monitors ORDER BY monitor_id ASC");
    const config = await getActiveTreasuryConfig();

    let gasStationEth = "0";
    let treasuryUsdc = "0";
    let latestBlock = 0;
    let rpcOnline = true;

    try {
      const [balWei, tokWei, blk] = await Promise.all([
        provider.getBalance(gasStationWallet.address),
        usdcContract.balanceOf(config.treasury_address),
        provider.getBlockNumber(),
      ]);
      gasStationEth = ethers.formatEther(balWei);
      treasuryUsdc = ethers.formatUnits(tokWei, TOKEN_DECIMALS);
      latestBlock = blk;
    } catch (rpcErr) {
      rpcOnline = false;
    }

    const [[orderStats]] = await pool.query(
      `SELECT
         COUNT(*) AS total_orders,
         SUM(CASE WHEN order_status = 'Paid' THEN 1 ELSE 0 END) AS paid_orders,
         SUM(CASE WHEN order_status = 'Confirming' THEN 1 ELSE 0 END) AS confirming_orders,
         SUM(CASE WHEN order_status = 'Payment Exception' THEN 1 ELSE 0 END) AS exception_orders
       FROM orders`
    );

    const [[walletStats]] = await pool.query(
      `SELECT
         SUM(CASE WHEN wallet_status = 'Paid' THEN 1 ELSE 0 END) AS ready_to_sweep,
         SUM(CASE WHEN wallet_status = 'Swept' THEN 1 ELSE 0 END) AS swept_wallets
       FROM hd_wallets`
    );

    res.json({
      network: process.env.NETWORK_NAME || "Ethereum Sepolia",
      etherscanBaseUrl: process.env.ETHERSCAN_BASE_URL || "https://sepolia.etherscan.io",
      rpcOnline,
      latestBlock,
      gasStation: {
        address: gasStationWallet.address,
        balanceEth: Number(gasStationEth),
        lowThresholdEth: Number(config.low_gas_threshold_eth || 0.05),
        isLow: Number(gasStationEth) < Number(config.low_gas_threshold_eth || 0.05),
      },
      treasury: {
        address: config.treasury_address,
        balanceUsdc: Number(treasuryUsdc),
      },
      monitors,
      stats: { ...orderStats, ...walletStats },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 2. GET /api/technician/logs — Tra cứu Onchain & Sweep Logs (FR_T_009, FR_T_010)
router.get("/logs", async (req, res) => {
  try {
    const { q = "", status = "" } = req.query;
    const like = `%${q.trim()}%`;

    let sql = `
      SELECT
        w.wallet_id, w.order_id, o.order_code, w.derivation_index, w.wallet_address,
        w.network, w.token_symbol, w.expected_amount, w.wallet_status,
        t.tx_id, t.tx_hash AS deposit_tx_hash, t.from_address, t.amount_received,
        t.block_number, t.confirmations, t.tx_status, t.exception_reason, t.detected_at,
        s.sweep_id, s.sweep_type, s.gas_tx_hash, s.gas_funded_eth,
        s.sweep_tx_hash, s.amount_swept, s.destination_address, s.sweep_status, s.error_message AS sweep_error
      FROM hd_wallets w
      JOIN orders o ON o.order_id = w.order_id
      LEFT JOIN onchain_transactions t ON t.wallet_id = w.wallet_id
      LEFT JOIN sweep_logs s ON s.sweep_id = (
        SELECT MAX(s2.sweep_id) FROM sweep_logs s2 WHERE s2.wallet_id = w.wallet_id
      )
      WHERE 1=1
    `;
    const params = [];

    if (q.trim()) {
      sql += ` AND (o.order_code LIKE ? OR CAST(w.order_id AS CHAR) LIKE ? OR w.wallet_address LIKE ? OR t.tx_hash LIKE ? OR s.sweep_tx_hash LIKE ?)`;
      params.push(like, like, like, like, like);
    }
    if (status) {
      sql += ` AND (w.wallet_status = ? OR t.tx_status = ? OR s.sweep_status = ?)`;
      params.push(status, status, status);
    }

    sql += ` ORDER BY w.wallet_id DESC LIMIT 100`;
    const [rows] = await pool.query(sql, params);
    res.json({ logs: rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 3. POST /api/technician/sweep/:walletId — Kích hoạt Manual Sweep (FR_T_011)
router.post("/sweep/:walletId", async (req, res) => {
  try {
    const [wallets] = await pool.query("SELECT * FROM hd_wallets WHERE wallet_id = ?", [req.params.walletId]);
    if (!wallets.length) return res.status(404).json({ error: "Không tìm thấy ví đơn hàng." });

    const wallet = wallets[0];
    if (wallet.derivation_index < 10) {
      return res.status(400).json({
        error: "Ví này là dữ liệu mẫu (dummy address). Chỉ có thể Manual Sweep các ví sinh ra từ MASTER_XPUB (derivation_index >= 10).",
      });
    }

    const result = await sweepSingleWallet(wallet, "Manual", req.user.user_id);
    res.json({ message: "Manual Sweep hoàn tất.", result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 4. GET & PUT /api/technician/treasury — Xem & Đổi Treasury Wallet có Audit Log (FR_T_003, FR_T_004)
router.get("/treasury", async (req, res) => {
  try {
    const config = await getActiveTreasuryConfig();
    const [auditLogs] = await pool.query(
      `SELECT a.*, u.full_name AS changed_by_name, u.email AS changed_by_email
       FROM treasury_audit_logs a
       JOIN users u ON u.user_id = a.changed_by
       ORDER BY a.audit_id DESC LIMIT 20`
    );
    res.json({ config, auditLogs });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put("/treasury", async (req, res) => {
  try {
    const { new_address, reason } = req.body;
    if (!new_address || !/^0x[a-fA-F0-9]{40}$/.test(new_address.trim())) {
      return res.status(400).json({ error: "Địa chỉ Ethereum không hợp lệ (bắt buộc đúng định dạng 0x... gồm 42 ký tự)." });
    }
    if (!reason || reason.trim().length < 5) {
      return res.status(400).json({ error: "Vui lòng nhập lý do thay đổi ví tổng (tối thiểu 5 ký tự) để ghi Audit Log." });
    }

    const current = await getActiveTreasuryConfig();
    const cleanAddr = new_address.trim();

    const [ins] = await pool.query(
      `INSERT INTO treasury_configs (treasury_address, gas_station_address, low_gas_threshold_eth, config_source, updated_by)
       VALUES (?, ?, ?, 'Database Override', ?)`,
      [cleanAddr, current.gas_station_address || gasStationWallet.address, current.low_gas_threshold_eth || 0.05, req.user.user_id]
    );

    await pool.query(
      `INSERT INTO treasury_audit_logs (config_id, changed_by, old_address, new_address, reason)
       VALUES (?, ?, ?, ?, ?)`,
      [ins.insertId, req.user.user_id, current.treasury_address, cleanAddr, reason.trim()]
    );

    res.json({ message: "Đã cập nhật Treasury Wallet và ghi Audit Log thành công." });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 5. Payment Methods (FR_T_005, FR_T_006 + Cập nhật ảnh VietQR đồng bộ sang Customer)
router.get("/payment-methods", async (_req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT pm.*, u.full_name AS updated_by_name
       FROM payment_methods pm
       LEFT JOIN users u ON u.user_id = pm.updated_by
       ORDER BY pm.payment_method_id ASC`
    );
    res.json({ methods: rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.patch("/payment-methods/:id/toggle", async (req, res) => {
  try {
    const { is_enabled } = req.body;
    await pool.query(
      "UPDATE payment_methods SET is_enabled = ?, updated_by = ? WHERE payment_method_id = ?",
      [Boolean(is_enabled), req.user.user_id, req.params.id]
    );
    res.json({ message: "Đã cập nhật trạng thái phương thức thanh toán." });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Upload ảnh VietQR hoặc cập nhật JSON config_details (khi Technician đổi ảnh QR, Customer gọi /api/public/payment-methods sẽ thấy ngay!)
router.put("/payment-methods/:id/config", upload.single("qr_image"), async (req, res) => {
  try {
    let configObj = {};
    if (req.body.config_details) {
      try {
        configObj = JSON.parse(req.body.config_details);
      } catch {
        return res.status(400).json({ error: "config_details phải là JSON hợp lệ." });
      }
    }
    if (req.file) {
      configObj.qr_image_url = `/uploads/${req.file.filename}`;
    } else if (req.body.qr_image_url) {
      configObj.qr_image_url = req.body.qr_image_url;
    }

    await pool.query(
      "UPDATE payment_methods SET config_details = ?, updated_by = ? WHERE payment_method_id = ?",
      [JSON.stringify(configObj), req.user.user_id, req.params.id]
    );
    res.json({ message: "Đã lưu cấu hình phương thức thanh toán.", config_details: configObj });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 6. User Management CRUD (FR_T_012 - FR_T_015)
router.get("/users", async (req, res) => {
  try {
    const { q = "", role = "" } = req.query;
    const like = `%${q.trim()}%`;
    let sql = "SELECT user_id, full_name, email, phone_number, oauth_provider, avatar_url, role, is_active, created_at FROM users WHERE 1=1";
    const params = [];
    if (q.trim()) {
      sql += " AND (CAST(user_id AS CHAR) LIKE ? OR full_name LIKE ? OR email LIKE ?)";
      params.push(like, like, like);
    }
    if (role) {
      sql += " AND role = ?";
      params.push(role);
    }
    sql += " ORDER BY user_id ASC";
    const [rows] = await pool.query(sql, params);
    res.json({ users: rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/users", async (req, res) => {
  try {
    const { full_name, email, phone_number, password, role } = req.body;
    if (!full_name || !email || !password || !role) {
      return res.status(400).json({ error: "Vui lòng nhập đầy đủ họ tên, email, mật khẩu và role." });
    }
    const hash = await bcrypt.hash(password, 10);
    const [result] = await pool.query(
      "INSERT INTO users (full_name, email, phone_number, password_hash, role, is_active) VALUES (?, ?, ?, ?, ?, TRUE)",
      [full_name.trim(), email.trim(), phone_number || null, hash, role]
    );
    res.status(201).json({ message: "Tạo tài khoản thành công.", user_id: result.insertId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put("/users/:id", async (req, res) => {
  try {
    const { full_name, email, phone_number, role, is_active, password } = req.body;
    if (password && password.trim()) {
      const hash = await bcrypt.hash(password.trim(), 10);
      await pool.query(
        "UPDATE users SET full_name = ?, email = ?, phone_number = ?, role = ?, is_active = ?, password_hash = ? WHERE user_id = ?",
        [full_name, email, phone_number || null, role, Boolean(is_active), hash, req.params.id]
      );
    } else {
      await pool.query(
        "UPDATE users SET full_name = ?, email = ?, phone_number = ?, role = ?, is_active = ? WHERE user_id = ?",
        [full_name, email, phone_number || null, role, Boolean(is_active), req.params.id]
      );
    }
    res.json({ message: "Cập nhật tài khoản thành công." });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.patch("/users/:id/status", async (req, res) => {
  try {
    const { is_active } = req.body;
    await pool.query("UPDATE users SET is_active = ? WHERE user_id = ?", [Boolean(is_active), req.params.id]);
    res.json({ message: "Đã cập nhật trạng thái tài khoản." });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete("/users/:id", async (req, res) => {
  try {
    if (Number(req.params.id) === req.user.user_id) {
      return res.status(400).json({ error: "Không thể tự xóa tài khoản đang đăng nhập." });
    }
    await pool.query("DELETE FROM users WHERE user_id = ?", [req.params.id]);
    res.json({ message: "Đã xóa tài khoản." });
  } catch (err) {
    res.status(400).json({ error: "Không thể xóa tài khoản đã có dữ liệu đơn hàng/log liên quan (hãy tắt Active thay thế)." });
  }
});

// 7. Notifications (FR_T_016, FR_T_017)
router.get("/notifications", async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT * FROM notifications
       WHERE user_id = ? OR type = 'System_Alert'
       ORDER BY notification_id DESC LIMIT 50`,
      [req.user.user_id]
    );
    res.json({ notifications: rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.patch("/notifications/:id/read", async (req, res) => {
  try {
    const { is_read } = req.body;
    await pool.query("UPDATE notifications SET is_read = ? WHERE notification_id = ?", [
      Boolean(is_read),
      req.params.id,
    ]);
    res.json({ message: "Đã cập nhật trạng thái thông báo." });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
