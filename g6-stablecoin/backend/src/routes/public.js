/**
 * ============================================================================
 * PUBLIC & MERGE-READY ROUTES (Dành cho nhóm ghép code Customer & Sales)
 * ============================================================================
 * 1. GET /api/public/payment-methods
 *    -> Trang Checkout của Customer gọi API này để biết cổng nào đang bật (is_enabled)
 *       và lấy ảnh QR VietQR mới nhất mà Technician vừa cập nhật!
 * 2. POST /api/public/orders/stablecoin
 *    -> Khi Customer bấm đặt hàng bằng Stablecoin (ERC-20), Backend dùng
 *       MASTER_XPUB tự động sinh ví HD BIP44 mới + tạo đơn 15 phút để Event Watcher theo dõi.
 * 3. GET /api/public/orders/:id/status
 *    -> Trang Checkout của Customer poll mỗi 3-5s để xem tiến độ 0/40 -> 2/40 (mở khóa học) -> 40/40 (Paid).
 */
const express = require("express");
const pool = require("../config/db");
const { deriveAddressFromXpub, ERC20_CONTRACT_ADDRESS } = require("../config/blockchain");

const router = express.Router();

// 1. Lấy danh sách phương thức thanh toán đang bật + cấu hình VietQR động
router.get("/payment-methods", async (_req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT payment_method_id, method_code, method_name, is_enabled, config_details FROM payment_methods WHERE is_enabled = TRUE ORDER BY payment_method_id ASC"
    );
    const formatted = rows.map((r) => {
      let parsed = {};
      try {
        parsed = r.config_details ? JSON.parse(r.config_details) : {};
      } catch {
        parsed = { raw: r.config_details };
      }
      return { ...r, config: parsed };
    });
    res.json({ payment_methods: formatted });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 2. Tạo đơn hàng Stablecoin mẫu / cho Customer Checkout sau khi merge
router.post("/orders/stablecoin", async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const { user_id = 5, course_ids = [1], amount_usd = 49.0 } = req.body;
    await conn.beginTransaction();

    // Khóa bảng hd_wallets lấy derivation_index tiếp theo (tối thiểu >= 10 để tách biệt 10 dòng mẫu)
    const [[maxRow]] = await conn.query(
      "SELECT COALESCE(MAX(derivation_index), 9) AS max_idx FROM hd_wallets FOR UPDATE"
    );
    const nextIndex = Math.max(10, Number(maxRow.max_idx) + 1);
    const depositAddress = deriveAddressFromXpub(nextIndex);

    const orderCode = `ORD-${Date.now()}`;
    const [orderRes] = await conn.query(
      `INSERT INTO orders (order_code, user_id, payment_method_id, total_amount_usd, discount_amount, final_amount, order_status, expires_at)
       VALUES (?, ?, 1, ?, 0.00, ?, 'Pending Payment', DATE_ADD(NOW(), INTERVAL 15 MINUTE))`,
      [orderCode, user_id, amount_usd, amount_usd]
    );
    const orderId = orderRes.insertId;

    for (const cid of course_ids) {
      await conn.query("INSERT INTO order_items (order_id, course_id, unit_price) VALUES (?, ?, ?)", [
        orderId,
        cid,
        amount_usd / course_ids.length,
      ]);
    }

    await conn.query(
      `INSERT INTO hd_wallets (order_id, derivation_index, wallet_address, network, token_symbol, expected_amount, wallet_status)
       VALUES (?, ?, ?, ?, ?, ?, 'Active')`,
      [
        orderId,
        nextIndex,
        depositAddress,
        process.env.NETWORK_NAME || "Ethereum Sepolia",
        process.env.TOKEN_SYMBOL || "mUSDC",
        amount_usd,
      ]
    );

    await conn.commit();
    res.status(201).json({
      order_id: orderId,
      order_code: orderCode,
      derivation_index: nextIndex,
      deposit_address: depositAddress,
      expected_amount: amount_usd,
      token_symbol: process.env.TOKEN_SYMBOL || "mUSDC",
      token_contract: ERC20_CONTRACT_ADDRESS,
      network: process.env.NETWORK_NAME || "Ethereum Sepolia",
    });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ error: err.message });
  } finally {
    conn.release();
  }
});

// 3. Lấy trạng thái xác nhận đơn hàng real-time cho trang Checkout của Customer
router.get("/orders/:id/status", async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT o.order_id, o.order_code, o.order_status, o.final_amount, o.expires_at,
              w.wallet_address, w.wallet_status, w.expected_amount, w.token_symbol,
              t.tx_hash, t.amount_received, t.confirmations, t.tx_status, t.exception_reason
       FROM orders o
       LEFT JOIN hd_wallets w ON w.order_id = o.order_id
       LEFT JOIN onchain_transactions t ON t.wallet_id = w.wallet_id
       WHERE o.order_id = ?
       ORDER BY t.tx_id DESC LIMIT 1`,
      [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: "Không tìm thấy đơn hàng." });
    res.json({ order: rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
