const express = require('express');
const { pool } = require('../../config/db');
const { deriveDepositAddressFromXpub } = require('../../services/hdWalletService');
const { getNetworkConfig, RULES } = require('../../config/blockchain');

const router = express.Router();

function formatDateTime(dt, sep = ' at ') {
  if (!dt) return null;
  const d = new Date(dt);
  if (Number.isNaN(d.getTime())) return null;
  const datePart = d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  const timePart = d.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
  return `${datePart}${sep}${timePart}`;
}

/**
 * Hydrates Sales-safe order DTOs (FR_S_007 strict boundary):
 * NEVER exposes hd_wallets.derivation_index, hd_wallets.wallet_address,
 * treasury_configs, sweep_logs, or worker_monitors.
 */
async function hydrateSalesOrders(orderRows) {
  if (orderRows.length === 0) return [];
  const orderIds = orderRows.map((o) => o.order_id);
  const userIds = [...new Set(orderRows.map((o) => o.user_id))];

  const [itemRows] = await pool.query(
    `SELECT oi.order_id, oi.course_id, oi.unit_price,
            cr.course_code, cr.title AS course_title, cr.instructor_name,
            cat.category_name AS course_category
     FROM order_items oi
     JOIN courses cr ON cr.course_id = oi.course_id
     JOIN categories cat ON cat.category_id = cr.category_id
     WHERE oi.order_id IN (?)`,
    [orderIds]
  );

  // Only select non-sensitive payment metadata (network, token_symbol) — NO derivation_index or wallet_address
  const [walletRows] = await pool.query(
    'SELECT wallet_id, order_id, network, token_symbol FROM hd_wallets WHERE order_id IN (?)',
    [orderIds]
  );

  const walletIds = walletRows.map((w) => w.wallet_id);
  let txRows = [];
  if (walletIds.length > 0) {
    const [txs] = await pool.query(
      `SELECT wallet_id, from_address, amount_received, confirmations, tx_status, exception_reason
       FROM onchain_transactions
       WHERE wallet_id IN (?)
       ORDER BY detected_at DESC, tx_id DESC`,
      [walletIds]
    );
    txRows = txs;
  }

  const [enrollRows] = await pool.query(
    'SELECT order_id, access_status FROM enrollments WHERE order_id IN (?)',
    [orderIds]
  );

  const [refundRows] = await pool.query(
    `SELECT refund_id, order_id, refund_amount, destination_address, reason, refund_status, refund_tx_hash, admin_note
     FROM refund_requests
     WHERE order_id IN (?)
     ORDER BY created_at DESC, refund_id DESC`,
    [orderIds]
  );

  const [customerOrderCounts] = await pool.query(
    `SELECT user_id, COUNT(*) AS total_orders
     FROM orders
     WHERE user_id IN (?)
     GROUP BY user_id`,
    [userIds]
  );
  const orderCountMap = Object.fromEntries(
    customerOrderCounts.map((r) => [r.user_id, Number(r.total_orders)])
  );

  const [customerEnrollCounts] = await pool.query(
    `SELECT user_id, COUNT(*) AS active_enrollments
     FROM enrollments
     WHERE user_id IN (?) AND access_status IN ('Active', 'Provisional')
     GROUP BY user_id`,
    [userIds]
  );
  const enrollCountMap = Object.fromEntries(
    customerEnrollCounts.map((r) => [r.user_id, Number(r.active_enrollments)])
  );

  // Map regenerated_from / regenerated_into relationships
  const [regenRows] = await pool.query(
    'SELECT order_id, order_code, regenerated_from_order_id FROM orders'
  );
  const codeById = Object.fromEntries(regenRows.map((r) => [r.order_id, r.order_code]));
  const regeneratedIntoById = {};
  for (const r of regenRows) {
    if (r.regenerated_from_order_id) {
      regeneratedIntoById[r.regenerated_from_order_id] = r.order_code;
    }
  }

  return orderRows.map((o) => {
    const primaryItem = itemRows.find((i) => i.order_id === o.order_id) || null;
    const wallet = walletRows.find((w) => w.order_id === o.order_id) || null;
    const latestTx = wallet ? txRows.find((t) => t.wallet_id === wallet.wallet_id) || null : null;
    const enrollment = enrollRows.find((e) => e.order_id === o.order_id) || null;
    const refund = refundRows.find((r) => r.order_id === o.order_id) || null;

    const methodLabel =
      o.method_code === 'VIETQR' ? 'VietQR Bank Transfer' : 'Stablecoin (ERC-20)';

    return {
      order_id: o.order_id,
      order_code: o.order_code,
      customer_id: o.user_id,
      customer_name: o.customer_name,
      customer_email: o.customer_email,
      customer_phone: o.customer_phone || 'N/A',
      customer_active: Boolean(o.customer_active),
      customer_total_orders: orderCountMap[o.user_id] || 1,
      customer_active_enrollments: enrollCountMap[o.user_id] || 0,
      course_id: primaryItem ? primaryItem.course_id : 0,
      course_code: primaryItem ? primaryItem.course_code : 'N/A',
      course_title: primaryItem ? primaryItem.course_title : 'Course Bundle',
      course_category: primaryItem ? primaryItem.course_category : 'General',
      instructor_name: primaryItem ? primaryItem.instructor_name : 'Instructor',
      enrollment_status: enrollment ? enrollment.access_status : 'Not Granted',
      original_amount: Number(o.total_amount_usd),
      promo_code: o.promo_code || null,
      discount_amount: Number(o.discount_amount || 0),
      final_amount: Number(o.final_amount),
      payment_method: methodLabel,
      network: wallet ? wallet.network : null,
      token_symbol: wallet ? wallet.token_symbol : null,
      order_status: o.order_status,
      confirmations: latestTx ? Number(latestTx.confirmations || 0) : undefined,
      exception_reason: latestTx ? latestTx.exception_reason || null : null,
      received_amount: latestTx ? Number(latestTx.amount_received || 0) : undefined,
      sender_address: latestTx ? latestTx.from_address || null : null,
      regenerated_from_order_code: o.regenerated_from_order_id
        ? codeById[o.regenerated_from_order_id] || null
        : null,
      regenerated_into_order_code: regeneratedIntoById[o.order_id] || null,
      created_at: formatDateTime(o.created_at, ' at '),
      created_at_iso: o.created_at,
      expires_at: formatDateTime(o.expires_at, ' • '),
      paid_at: formatDateTime(o.paid_at, ' • '),
      refund_request: refund
        ? {
            refund_id: refund.refund_id,
            amount: Number(refund.refund_amount),
            destination_address: refund.destination_address || null,
            reason: refund.reason,
            status: refund.refund_status,
            refund_tx_hash: refund.refund_tx_hash || null,
            staff_note: refund.admin_note || 'Pending initial review by Sales',
          }
        : null,
    };
  });
}

const ORDER_BASE_SQL = `
  SELECT o.*,
         u.full_name AS customer_name,
         u.email AS customer_email,
         u.phone_number AS customer_phone,
         u.is_active AS customer_active,
         pm.method_code,
         pm.method_name,
         pc.code AS promo_code
  FROM orders o
  JOIN users u ON u.user_id = o.user_id
  JOIN payment_methods pm ON pm.payment_method_id = o.payment_method_id
  LEFT JOIN promo_codes pc ON pc.promo_code_id = o.promo_code_id
`;

// GET /api/sales/orders (FR_S_007, FR_S_008)
router.get('/', async (req, res) => {
  try {
    const { q = '', status = '', method = '' } = req.query;
    const [orderRows] = await pool.query(`${ORDER_BASE_SQL} ORDER BY o.created_at DESC, o.order_id DESC`);
    let orders = await hydrateSalesOrders(orderRows);

    if (q && String(q).trim()) {
      const needle = String(q).trim().toLowerCase();
      orders = orders.filter(
        (o) =>
          o.order_code.toLowerCase().includes(needle) ||
          o.customer_name.toLowerCase().includes(needle) ||
          o.customer_email.toLowerCase().includes(needle) ||
          o.course_title.toLowerCase().includes(needle)
      );
    }
    if (status && status !== 'All') {
      orders = orders.filter((o) => o.order_status === status);
    }
    if (method && method !== 'All') {
      orders = orders.filter((o) => o.payment_method === method);
    }

    return res.json({ orders });
  } catch (err) {
    console.error('Sales get orders error:', err);
    return res.status(500).json({ message: 'Failed to load orders.' });
  }
});

// GET /api/sales/orders/export (FR_S_014 — export CSV directly from MySQL)
router.get('/export', async (req, res) => {
  try {
    const { q = '', status = '', method = '' } = req.query;
    const [orderRows] = await pool.query(`${ORDER_BASE_SQL} ORDER BY o.created_at DESC, o.order_id DESC`);
    let orders = await hydrateSalesOrders(orderRows);

    if (q && String(q).trim()) {
      const needle = String(q).trim().toLowerCase();
      orders = orders.filter(
        (o) =>
          o.order_code.toLowerCase().includes(needle) ||
          o.customer_name.toLowerCase().includes(needle) ||
          o.customer_email.toLowerCase().includes(needle)
      );
    }
    if (status && status !== 'All') {
      orders = orders.filter((o) => o.order_status === status);
    }
    if (method && method !== 'All') {
      orders = orders.filter((o) => o.payment_method === method);
    }

    const headers = [
      'Order ID',
      'Customer',
      'Email',
      'Course Code',
      'Course Title',
      'Original USD',
      'Discount USD',
      'Final Payable USD',
      'Payment Channel',
      'Status',
      'Exception Reason',
      'Created Date',
    ];
    const escapeCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const csv = [
      headers.map(escapeCell).join(','),
      ...orders.map((o) =>
        [
          o.order_code,
          o.customer_name,
          o.customer_email,
          o.course_code,
          o.course_title,
          o.original_amount.toFixed(2),
          o.discount_amount.toFixed(2),
          o.final_amount.toFixed(2),
          o.payment_method,
          o.order_status,
          o.exception_reason || '',
          o.created_at,
        ]
          .map(escapeCell)
          .join(',')
      ),
    ].join('\n');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="course-sales-orders-${new Date().toISOString().slice(0, 10)}.csv"`
    );
    return res.send(csv);
  } catch (err) {
    console.error('Sales export orders CSV error:', err);
    return res.status(500).json({ message: 'Failed to export CSV.' });
  }
});

// GET /api/sales/orders/:orderCode (FR_S_007, FR_S_009)
router.get('/:orderCode', async (req, res) => {
  try {
    const [rows] = await pool.query(
      `${ORDER_BASE_SQL} WHERE UPPER(o.order_code) = UPPER(?) LIMIT 1`,
      [req.params.orderCode]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Order not found.' });
    }
    const [order] = await hydrateSalesOrders(rows);
    return res.json({ order });
  } catch (err) {
    console.error('Sales get order detail error:', err);
    return res.status(500).json({ message: 'Failed to load order details.' });
  }
});

// POST /api/sales/orders/:orderCode/regenerate (FR_S_010 & FR_S_011)
router.post('/:orderCode/regenerate', async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [oldRows] = await conn.query(
      `SELECT o.*, pm.method_code
       FROM orders o
       JOIN payment_methods pm ON pm.payment_method_id = o.payment_method_id
       WHERE UPPER(o.order_code) = UPPER(?)
       LIMIT 1`,
      [req.params.orderCode]
    );
    if (oldRows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ message: 'Original order not found.' });
    }

    const oldOrder = oldRows[0];
    if (!['Expired', 'Payment Exception'].includes(oldOrder.order_status)) {
      await conn.rollback();
      return res.status(400).json({
        message: 'Only Expired or Payment Exception orders can be regenerated.',
      });
    }

    const [oldItems] = await conn.query(
      'SELECT course_id, unit_price FROM order_items WHERE order_id = ?',
      [oldOrder.order_id]
    );
    const [oldWalletRows] = await conn.query(
      'SELECT network, token_symbol FROM hd_wallets WHERE order_id = ? LIMIT 1',
      [oldOrder.order_id]
    );

    const now = new Date();
    const expiresAt = new Date(now.getTime() + RULES.PAYMENT_WINDOW_MINUTES * 60 * 1000);
    const dateStamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(
      now.getDate()
    ).padStart(2, '0')}`;

    const [[maxRow]] = await conn.query('SELECT COALESCE(MAX(order_id), 0) AS maxId FROM orders');
    const nextNum = Number(maxRow.maxId) + 1;
    const newOrderCode = `ORD-${dateStamp}-${String(nextNum).padStart(3, '0')}`;

    const [insertedOrder] = await conn.query(
      `INSERT INTO orders
        (order_code, user_id, payment_method_id, promo_code_id, regenerated_from_order_id,
         total_amount_usd, discount_amount, final_amount, order_status, created_at, expires_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Pending Payment', ?, ?)`,
      [
        newOrderCode,
        oldOrder.user_id,
        oldOrder.payment_method_id,
        oldOrder.promo_code_id,
        oldOrder.order_id,
        oldOrder.total_amount_usd,
        oldOrder.discount_amount,
        oldOrder.final_amount,
        now,
        expiresAt,
      ]
    );
    const newOrderId = insertedOrder.insertId;

    for (const item of oldItems) {
      await conn.query(
        'INSERT INTO order_items (order_id, course_id, unit_price) VALUES (?, ?, ?)',
        [newOrderId, item.course_id, item.unit_price]
      );
    }

    // Derive a brand-new BIP44 HD wallet address for Stablecoin orders
    if (oldOrder.method_code === 'STABLECOIN_ERC20') {
      const [[idxRow]] = await conn.query(
        'SELECT COALESCE(MAX(derivation_index), -1) AS maxIdx FROM hd_wallets FOR UPDATE'
      );
      const nextIndex = Number(idxRow.maxIdx) + 1;
      const derived = deriveDepositAddressFromXpub(nextIndex);
      const netCfg = getNetworkConfig('sepolia');
      const networkLabel = oldWalletRows[0]?.network || netCfg.label;
      const tokenSymbol = oldWalletRows[0]?.token_symbol || 'USDC';

      await conn.query(
        `INSERT INTO hd_wallets
          (order_id, derivation_index, wallet_address, network, token_symbol, expected_amount, wallet_status)
         VALUES (?, ?, ?, ?, ?, ?, 'Active')`,
        [
          newOrderId,
          nextIndex,
          derived.address,
          networkLabel,
          tokenSymbol,
          oldOrder.final_amount,
        ]
      );
    }

    // Notify both Customer and Sales staff
    await conn.query(
      `INSERT INTO notifications (user_id, title, content, type, is_read)
       VALUES (?, ?, ?, 'Order', 0), (?, ?, ?, 'Order', 0)`,
      [
        oldOrder.user_id,
        `Replacement Order Ready — #${newOrderCode}`,
        `Sales has regenerated your order #${oldOrder.order_code} into #${newOrderCode} with a fresh 15-minute checkout window.`,
        req.user.user_id,
        `Order Regenerated — #${newOrderCode}`,
        `Generated replacement order #${newOrderCode} linked to #${oldOrder.order_code}.`,
      ]
    );

    await conn.commit();

    const [createdRows] = await pool.query(`${ORDER_BASE_SQL} WHERE o.order_id = ? LIMIT 1`, [
      newOrderId,
    ]);
    const [order] = await hydrateSalesOrders(createdRows);
    return res.status(201).json({ order });
  } catch (err) {
    await conn.rollback();
    console.error('Sales regenerate order error:', err);
    return res.status(500).json({ message: 'Failed to regenerate order.' });
  } finally {
    conn.release();
  }
});

// POST /api/sales/orders/:orderCode/refund — Sales initiates & approves an Exception Refund
router.post('/:orderCode/refund', async (req, res) => {
  try {
    const [orderRows] = await pool.query(
      `${ORDER_BASE_SQL} WHERE UPPER(o.order_code) = UPPER(?) LIMIT 1`,
      [req.params.orderCode]
    );
    if (orderRows.length === 0) {
      return res.status(404).json({ message: 'Order not found.' });
    }
    const [order] = await hydrateSalesOrders(orderRows);

    const {
      refund_amount,
      destination_address,
      reason = 'Payment exception refund initiated by Sales',
      staff_note = 'Verified on-chain receipt and approved by Sales for Technician payout',
    } = req.body || {};

    const computedDefaultAmount =
      order.exception_reason === 'OVERPAYMENT' && order.received_amount
        ? Math.max(0, Number((order.received_amount - order.final_amount).toFixed(2)))
        : order.received_amount || order.final_amount;

    const finalRefundAmount =
      refund_amount !== undefined && !Number.isNaN(Number(refund_amount))
        ? Number(refund_amount)
        : computedDefaultAmount;

    const cleanDest = (destination_address || order.sender_address || '').trim();
    if (!cleanDest) {
      return res.status(400).json({
        message: 'Destination wallet address or bank account is required for refund payout.',
      });
    }
    if (finalRefundAmount <= 0) {
      return res.status(400).json({ message: 'Refund amount must be greater than 0.' });
    }

    const [ins] = await pool.query(
      `INSERT INTO refund_requests
        (order_id, user_id, reason, refund_amount, destination_address, refund_status, reviewed_by, admin_note)
       VALUES (?, ?, ?, ?, ?, 'Approved', ?, ?)`,
      [
        order.order_id,
        order.customer_id,
        reason.trim(),
        finalRefundAmount,
        cleanDest,
        req.user.user_id,
        staff_note.trim(),
      ]
    );

    // Notify all active Technicians to execute payout + notify Customer
    const [techRows] = await pool.query(
      "SELECT user_id FROM users WHERE role = 'Technician' AND is_active = 1"
    );
    for (const tech of techRows) {
      await pool.query(
        `INSERT INTO notifications (user_id, title, content, type, is_read)
         VALUES (?, ?, ?, 'System_Alert', 0)`,
        [
          tech.user_id,
          `Refund Approved for Payout — #${order.order_code}`,
          `Sales (${req.user.full_name}) approved refund #${ins.insertId} ($${finalRefundAmount.toFixed(
            2
          )}) to ${cleanDest}. Open Payment Gateway -> Refund Queue to execute.`,
        ]
      );
    }

    await pool.query(
      `INSERT INTO notifications (user_id, title, content, type, is_read)
       VALUES (?, ?, ?, 'Order', 0)`,
      [
        order.customer_id,
        `Refund Approved — #${order.order_code}`,
        `Sales has approved your refund of $${finalRefundAmount.toFixed(
          2
        )} to ${cleanDest}. Technician is processing your payout.`,
      ]
    );

    const [refreshedRows] = await pool.query(`${ORDER_BASE_SQL} WHERE o.order_id = ? LIMIT 1`, [
      order.order_id,
    ]);
    const [updatedOrder] = await hydrateSalesOrders(refreshedRows);
    return res.status(201).json({ order: updatedOrder, refund_id: ins.insertId });
  } catch (err) {
    console.error('Sales initiate refund error:', err);
    return res.status(500).json({ message: 'Failed to initiate refund request.' });
  }
});

// PATCH /api/sales/orders/refunds/:refundId/review — Sales approves / rejects Customer refund request
router.patch('/refunds/:refundId/review', async (req, res) => {
  try {
    const refundId = Number(req.params.refundId);
    const { status, staff_note = '' } = req.body || {};

    if (!['Under_Review', 'Approved', 'Rejected'].includes(status)) {
      return res.status(400).json({
        message: 'Status must be Under_Review, Approved, or Rejected.',
      });
    }

    const [rows] = await pool.query(
      `SELECT r.*, o.order_code
       FROM refund_requests r
       JOIN orders o ON o.order_id = r.order_id
       WHERE r.refund_id = ? LIMIT 1`,
      [refundId]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Refund request not found.' });
    }
    const ref = rows[0];
    if (ref.refund_status === 'Refunded') {
      return res.status(400).json({ message: 'This refund has already been completed.' });
    }

    const noteText =
      staff_note.trim() ||
      (status === 'Approved'
        ? `Approved by ${req.user.full_name} (Sales) — forwarded to Technician for payout.`
        : status === 'Rejected'
        ? `Rejected by ${req.user.full_name} (Sales).`
        : `Under review by ${req.user.full_name} (Sales).`);

    await pool.query(
      `UPDATE refund_requests
       SET refund_status = ?, reviewed_by = ?, admin_note = ?,
           resolved_at = CASE WHEN ? = 'Rejected' THEN NOW() ELSE resolved_at END
       WHERE refund_id = ?`,
      [status, req.user.user_id, noteText, status, refundId]
    );

    if (status === 'Approved') {
      const [techRows] = await pool.query(
        "SELECT user_id FROM users WHERE role = 'Technician' AND is_active = 1"
      );
      for (const tech of techRows) {
        await pool.query(
          `INSERT INTO notifications (user_id, title, content, type, is_read)
           VALUES (?, ?, ?, 'System_Alert', 0)`,
          [
            tech.user_id,
            `Refund Approved for Payout — #${ref.order_code}`,
            `Sales approved refund #${refundId} ($${Number(ref.refund_amount).toFixed(2)}) to ${
              ref.destination_address || 'customer wallet'
            }. Execute payout in Payment Gateway.`,
          ]
        );
      }
      await pool.query(
        `INSERT INTO notifications (user_id, title, content, type, is_read)
         VALUES (?, ?, ?, 'Order', 0)`,
        [
          ref.user_id,
          `Refund Approved — #${ref.order_code}`,
          `Your refund request for $${Number(ref.refund_amount).toFixed(
            2
          )} was approved by Sales and queued for payout.`,
        ]
      );
    } else if (status === 'Rejected') {
      await pool.query(
        `INSERT INTO notifications (user_id, title, content, type, is_read)
         VALUES (?, ?, ?, 'Order', 0)`,
        [
          ref.user_id,
          `Refund Request Declined — #${ref.order_code}`,
          `Your refund request for #${ref.order_code} was declined. Note: ${noteText}`,
        ]
      );
    }

    const [updatedRows] = await pool.query(`${ORDER_BASE_SQL} WHERE o.order_id = ? LIMIT 1`, [
      ref.order_id,
    ]);
    const [order] = await hydrateSalesOrders(updatedRows);
    return res.json({ order, message: `Refund request marked as ${status}.` });
  } catch (err) {
    console.error('Sales review refund error:', err);
    return res.status(500).json({ message: 'Failed to review refund request.' });
  }
});

module.exports = router;
