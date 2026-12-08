const express = require('express');
const { pool } = require('../../config/db');
const { verifyToken } = require('../../middleware/auth');
const { deriveDepositAddressFromXpub } = require('../../services/hdWalletService');
const { getNetworkConfig, RULES } = require('../../config/blockchain');
const { triggerAutoSweepForWallet } = require('../../workers/autoSweepWorker');

const router = express.Router();

async function hydrateOrders(orderRows) {
  if (orderRows.length === 0) return [];
  const orderIds = orderRows.map((o) => o.order_id);

  const [itemRows] = await pool.query(
    'SELECT order_item_id, order_id, course_id, unit_price FROM order_items WHERE order_id IN (?)',
    [orderIds]
  );
  const [walletRows] = await pool.query(
    'SELECT * FROM hd_wallets WHERE order_id IN (?)',
    [orderIds]
  );
  const [promoRows] = await pool.query('SELECT promo_code_id, code FROM promo_codes');
  const promoMap = Object.fromEntries(promoRows.map((p) => [p.promo_code_id, p.code]));

  const walletIds = walletRows.map((w) => w.wallet_id);
  let txRows = [];
  if (walletIds.length > 0) {
    const [txs] = await pool.query(
      'SELECT * FROM onchain_transactions WHERE wallet_id IN (?) ORDER BY detected_at DESC, tx_id DESC',
      [walletIds]
    );
    txRows = txs;
  }

  return orderRows.map((o) => {
    const wallet = walletRows.find((w) => w.order_id === o.order_id) || null;
    const txs = wallet
      ? txRows
          .filter((t) => t.wallet_id === wallet.wallet_id)
          .map((t) => ({ ...t, amount_received: Number(t.amount_received) }))
      : [];
    return {
      ...o,
      total_amount_usd: Number(o.total_amount_usd),
      discount_amount: Number(o.discount_amount),
      final_amount: Number(o.final_amount),
      promo_code_label: o.promo_code_id ? promoMap[o.promo_code_id] || null : null,
      items: itemRows
        .filter((i) => i.order_id === o.order_id)
        .map((i) => ({ ...i, unit_price: Number(i.unit_price) })),
      hd_wallet: wallet ? { ...wallet, expected_amount: Number(wallet.expected_amount) } : null,
      transactions: txs,
    };
  });
}

async function grantEnrollmentsForOrder(conn, orderId, userId, accessStatus) {
  const [items] = await conn.query('SELECT course_id FROM order_items WHERE order_id = ?', [
    orderId,
  ]);
  for (const item of items) {
    await conn.query(
      `INSERT INTO enrollments (user_id, course_id, order_id, access_status, completed_lectures, progress_percent)
       VALUES (?, ?, ?, ?, '[]', 0.00)
       ON DUPLICATE KEY UPDATE
         order_id = VALUES(order_id),
         access_status = VALUES(access_status)`,
      [userId, item.course_id, orderId, accessStatus]
    );
  }
}

// GET /api/orders (FR_C_040)
router.get('/', verifyToken, async (req, res) => {
  try {
    const [orderRows] = await pool.query(
      'SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC, order_id DESC',
      [req.user.user_id]
    );
    const orders = await hydrateOrders(orderRows);

    const [refundRows] = await pool.query(
      'SELECT * FROM refund_requests WHERE user_id = ? ORDER BY created_at DESC',
      [req.user.user_id]
    );
    const refundRequests = refundRows.map((r) => ({
      ...r,
      refund_amount: Number(r.refund_amount),
    }));

    return res.json({ orders, refundRequests });
  } catch (err) {
    console.error('Get orders error:', err);
    return res.status(500).json({ message: 'Failed to load orders.' });
  }
});

// GET /api/orders/:orderCode
router.get('/:orderCode', verifyToken, async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM orders WHERE UPPER(order_code) = UPPER(?) AND user_id = ? LIMIT 1',
      [req.params.orderCode, req.user.user_id]
    );
    if (rows.length === 0) return res.status(404).json({ message: 'Order not found.' });

    const [order] = await hydrateOrders(rows);
    const [refundRows] = await pool.query(
      'SELECT * FROM refund_requests WHERE order_id = ? ORDER BY created_at DESC',
      [order.order_id]
    );
    return res.json({
      order,
      refundRequests: refundRows.map((r) => ({ ...r, refund_amount: Number(r.refund_amount) })),
    });
  } catch (err) {
    console.error('Get order detail error:', err);
    return res.status(500).json({ message: 'Failed to load order detail.' });
  }
});

// POST /api/orders (FR_C_023..027, FR_W_001..002 — BIP44 HD address generation)
router.post('/', verifyToken, async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const {
      course_ids = [],
      payment_method_code = 'STABLECOIN_ERC20',
      token_symbol = 'USDC',
      network_key = 'hardhat',
      promo_code = null,
      regenerated_from_order_id = null,
    } = req.body || {};

    if (!Array.isArray(course_ids) || course_ids.length === 0) {
      return res.status(400).json({ message: 'At least one course must be selected.' });
    }

    await conn.beginTransaction();

    const [methodRows] = await conn.query(
      'SELECT * FROM payment_methods WHERE method_code = ? AND is_enabled = 1 LIMIT 1',
      [payment_method_code]
    );
    if (methodRows.length === 0) {
      await conn.rollback();
      return res.status(400).json({ message: 'Selected payment method is currently disabled.' });
    }
    const method = methodRows[0];

    const [courseRows] = await conn.query(
      "SELECT course_id, price_usd FROM courses WHERE course_id IN (?) AND visibility_status = 'Published'",
      [course_ids]
    );
    if (courseRows.length === 0) {
      await conn.rollback();
      return res.status(400).json({ message: 'No eligible courses found.' });
    }

    const subtotal = Number(courseRows.reduce((s, c) => s + Number(c.price_usd), 0).toFixed(2));
    let promoId = null;
    let discountAmount = 0;

    if (promo_code) {
      const [pRows] = await conn.query(
        "SELECT * FROM promo_codes WHERE UPPER(code) = UPPER(?) AND status = 'Active' LIMIT 1",
        [promo_code]
      );
      if (pRows.length > 0) {
        const promo = pRows[0];
        promoId = promo.promo_code_id;
        discountAmount =
          promo.discount_type === 'Percentage'
            ? Number(((subtotal * Number(promo.discount_value)) / 100).toFixed(2))
            : Math.min(subtotal, Number(promo.discount_value));
      }
    }

    const finalAmount = Number(Math.max(0, subtotal - discountAmount).toFixed(2));
    const now = new Date();
    const expiresAt = new Date(now.getTime() + RULES.PAYMENT_WINDOW_MINUTES * 60 * 1000);
    const dateStamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(
      now.getDate()
    ).padStart(2, '0')}`;

    const [[maxRow]] = await conn.query('SELECT COALESCE(MAX(order_id), 0) AS maxId FROM orders');
    const nextNum = Number(maxRow.maxId) + 1;
    const orderCode = `ORD-${dateStamp}-${String(nextNum).padStart(3, '0')}`;

    const [orderRes] = await conn.query(
      `INSERT INTO orders
        (order_code, user_id, payment_method_id, promo_code_id, regenerated_from_order_id,
         total_amount_usd, discount_amount, final_amount, order_status, created_at, expires_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Pending Payment', ?, ?)`,
      [
        orderCode,
        req.user.user_id,
        method.payment_method_id,
        promoId,
        regenerated_from_order_id,
        subtotal,
        discountAmount,
        finalAmount,
        now,
        expiresAt,
      ]
    );
    const newOrderId = orderRes.insertId;

    for (const c of courseRows) {
      await conn.query(
        'INSERT INTO order_items (order_id, course_id, unit_price) VALUES (?, ?, ?)',
        [newOrderId, c.course_id, Number(c.price_usd)]
      );
    }

    // Generate unique BIP44 HD deposit address strictly from MASTER_XPUB
    if (method.method_code === 'STABLECOIN_ERC20') {
      const [[idxRow]] = await conn.query(
        'SELECT COALESCE(MAX(derivation_index), -1) AS maxIdx FROM hd_wallets FOR UPDATE'
      );
      const nextIndex = Number(idxRow.maxIdx) + 1;
      const depositAddress = deriveDepositAddressFromXpub(nextIndex);
      const netCfg = getNetworkConfig(network_key);
      const safeToken = token_symbol === 'USDT' ? 'USDT' : 'USDC';

      await conn.query(
        `INSERT INTO hd_wallets
          (order_id, derivation_index, wallet_address, network, token_symbol, expected_amount, wallet_status)
         VALUES (?, ?, ?, ?, ?, ?, 'Active')`,
        [newOrderId, nextIndex, depositAddress, netCfg.label, safeToken, finalAmount]
      );
    }

    // Remove checked-out courses from customer's cart
    const [cartRows] = await conn.query('SELECT cart_id FROM carts WHERE user_id = ? LIMIT 1', [
      req.user.user_id,
    ]);
    if (cartRows.length > 0) {
      const cartId = cartRows[0].cart_id;
      await conn.query('DELETE FROM cart_items WHERE cart_id = ? AND course_id IN (?)', [
        cartId,
        courseRows.map((c) => c.course_id),
      ]);
      const [[rem]] = await conn.query(
        'SELECT COUNT(*) AS cnt FROM cart_items WHERE cart_id = ?',
        [cartId]
      );
      if (Number(rem.cnt) === 0) {
        await conn.query('UPDATE carts SET promo_code_id = NULL WHERE cart_id = ?', [cartId]);
      }
    }

    // Notification
    await conn.query(
      `INSERT INTO notifications (user_id, title, content, type, is_read)
       VALUES (?, ?, ?, 'Order', 0)`,
      [
        req.user.user_id,
        `Order #${orderCode} Created — Awaiting Payment`,
        method.method_code === 'STABLECOIN_ERC20'
          ? `Send exactly ${finalAmount.toFixed(2)} ${token_symbol} within 15 minutes to unlock your courses.`
          : `Complete your VietQR bank transfer ($${finalAmount.toFixed(2)}) with memo ${orderCode}.`,
      ]
    );

    await conn.commit();

    const [freshRows] = await pool.query('SELECT * FROM orders WHERE order_id = ? LIMIT 1', [
      newOrderId,
    ]);
    const [order] = await hydrateOrders(freshRows);
    return res.status(201).json({ order });
  } catch (err) {
    await conn.rollback();
    console.error('Create order error:', err);
    return res.status(500).json({ message: err.message || 'Failed to create order.' });
  } finally {
    conn.release();
  }
});

// POST /api/orders/:orderCode/cancel (FR_C_028)
router.post('/:orderCode/cancel', verifyToken, async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM orders WHERE UPPER(order_code) = UPPER(?) AND user_id = ? LIMIT 1',
      [req.params.orderCode, req.user.user_id]
    );
    if (rows.length === 0) return res.status(404).json({ message: 'Order not found.' });
    const order = rows[0];
    if (order.order_status !== 'Pending Payment') {
      return res
        .status(400)
        .json({ message: 'Only unpaid orders without detected deposits can be cancelled.' });
    }

    await pool.query("UPDATE orders SET order_status = 'Cancelled' WHERE order_id = ?", [
      order.order_id,
    ]);
    await pool.query("UPDATE hd_wallets SET wallet_status = 'Expired' WHERE order_id = ?", [
      order.order_id,
    ]);

    return res.json({ message: `Order #${order.order_code} cancelled.` });
  } catch (err) {
    console.error('Cancel order error:', err);
    return res.status(500).json({ message: 'Failed to cancel order.' });
  }
});

// POST /api/orders/:orderCode/regenerate
router.post('/:orderCode/regenerate', verifyToken, async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM orders WHERE UPPER(order_code) = UPPER(?) AND user_id = ? LIMIT 1',
      [req.params.orderCode, req.user.user_id]
    );
    if (rows.length === 0) return res.status(404).json({ message: 'Order not found.' });

    const [oldOrder] = await hydrateOrders(rows);
    const [mRows] = await pool.query(
      'SELECT method_code FROM payment_methods WHERE payment_method_id = ? LIMIT 1',
      [oldOrder.payment_method_id]
    );

    // Delegate to the same creation logic by forwarding internally
    req.body = {
      course_ids: oldOrder.items.map((i) => i.course_id),
      payment_method_code: mRows[0]?.method_code || 'STABLECOIN_ERC20',
      token_symbol: oldOrder.hd_wallet?.token_symbol || 'USDC',
      network_key: oldOrder.hd_wallet?.network?.toLowerCase().includes('sepolia')
        ? 'sepolia'
        : 'hardhat',
      promo_code: null,
      regenerated_from_order_id: oldOrder.order_id,
    };

    // Reuse POST / handler
    return router.handle(Object.assign(req, { url: '/', method: 'POST' }), res, () => {});
  } catch (err) {
    console.error('Regenerate order error:', err);
    return res.status(500).json({ message: 'Failed to regenerate order.' });
  }
});

// POST /api/orders/:orderCode/report-tx (Called right after MetaMask broadcasts a real tx)
router.post('/:orderCode/report-tx', verifyToken, async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const { tx_hash, from_address, amount_received, block_number, token_contract, confirmations = 2 } =
      req.body || {};

    const [rows] = await conn.query(
      'SELECT * FROM orders WHERE UPPER(order_code) = UPPER(?) AND user_id = ? LIMIT 1',
      [req.params.orderCode, req.user.user_id]
    );
    if (rows.length === 0) return res.status(404).json({ message: 'Order not found.' });

    const order = rows[0];
    const [wRows] = await conn.query('SELECT * FROM hd_wallets WHERE order_id = ? LIMIT 1', [
      order.order_id,
    ]);
    if (wRows.length === 0) return res.status(400).json({ message: 'No HD wallet assigned.' });
    const wallet = wRows[0];

    await conn.beginTransaction();

    const confs = Number(confirmations);
    const isFinal = confs >= RULES.FINALITY_CONFIRMATIONS;
    const isProvisional = confs >= RULES.PROVISIONAL_CONFIRMATIONS;

    await conn.query(
      `INSERT INTO onchain_transactions
        (wallet_id, tx_hash, from_address, to_address, token_contract, amount_received, block_number, confirmations, tx_status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE confirmations = VALUES(confirmations), tx_status = VALUES(tx_status)`,
      [
        wallet.wallet_id,
        tx_hash,
        from_address,
        wallet.wallet_address,
        token_contract,
        Number(amount_received),
        Number(block_number || 7105000),
        confs,
        isFinal ? 'Confirmed' : 'Confirming',
      ]
    );

    await conn.query(
      'UPDATE orders SET order_status = ?, paid_at = CASE WHEN ? THEN NOW() ELSE paid_at END WHERE order_id = ?',
      [isFinal ? 'Paid' : 'Confirming', isFinal ? 1 : 0, order.order_id]
    );

    if (isFinal) {
      await conn.query("UPDATE hd_wallets SET wallet_status = 'Paid' WHERE wallet_id = ?", [
        wallet.wallet_id,
      ]);
      await grantEnrollmentsForOrder(conn, order.order_id, order.user_id, 'Active');
    } else if (isProvisional) {
      await grantEnrollmentsForOrder(conn, order.order_id, order.user_id, 'Provisional');
    }

    await conn.query(
      `INSERT INTO notifications (user_id, title, content, type, is_read)
       VALUES (?, ?, ?, 'Payment', 0)`,
      [
        order.user_id,
        isFinal
          ? `40-Block Finality Reached — Order #${order.order_code} Paid`
          : `Provisional Access Unlocked (${confs}/40 Blocks)`,
        isFinal
          ? `Payment confirmed on-chain (${Number(amount_received).toFixed(2)} ${wallet.token_symbol}). Certificate unlocked.`
          : `Deposit detected on-chain for #${order.order_code}. Full course lectures are unlocked in My Learning.`,
      ]
    );

    await conn.commit();

    if (isFinal) {
      triggerAutoSweepForWallet(wallet.wallet_id).catch((e) =>
        console.warn('Auto-sweep deferred:', e.message)
      );
    }

    const [freshRows] = await pool.query('SELECT * FROM orders WHERE order_id = ? LIMIT 1', [
      order.order_id,
    ]);
    const [hydrated] = await hydrateOrders(freshRows);
    return res.json({ order: hydrated });
  } catch (err) {
    await conn.rollback();
    console.error('Report tx error:', err);
    return res.status(500).json({ message: 'Failed to record on-chain transaction.' });
  } finally {
    conn.release();
  }
});

// POST /api/orders/:orderCode/vietqr-confirm
router.post('/:orderCode/vietqr-confirm', verifyToken, async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.query(
      'SELECT * FROM orders WHERE UPPER(order_code) = UPPER(?) AND user_id = ? LIMIT 1',
      [req.params.orderCode, req.user.user_id]
    );
    if (rows.length === 0) return res.status(404).json({ message: 'Order not found.' });
    const order = rows[0];

    await conn.beginTransaction();
    await conn.query(
      "UPDATE orders SET order_status = 'Paid', paid_at = NOW() WHERE order_id = ?",
      [order.order_id]
    );
    await grantEnrollmentsForOrder(conn, order.order_id, order.user_id, 'Active');
    await conn.query(
      `INSERT INTO notifications (user_id, title, content, type, is_read)
       VALUES (?, ?, ?, 'Payment', 0)`,
      [
        order.user_id,
        `VietQR Payment Confirmed — Order #${order.order_code}`,
        `Your VietQR payment of $${Number(order.final_amount).toFixed(2)} USD is confirmed. Courses are Active in My Learning.`,
      ]
    );
    await conn.commit();

    const [freshRows] = await pool.query('SELECT * FROM orders WHERE order_id = ? LIMIT 1', [
      order.order_id,
    ]);
    const [hydrated] = await hydrateOrders(freshRows);
    return res.json({ order: hydrated });
  } catch (err) {
    await conn.rollback();
    console.error('VietQR confirm error:', err);
    return res.status(500).json({ message: 'Failed to confirm VietQR payment.' });
  } finally {
    conn.release();
  }
});

// POST /api/orders/:orderCode/refund (FR_C_031 — Paid orders only)
router.post('/:orderCode/refund', verifyToken, async (req, res) => {
  try {
    const { reason = '', destination_address = '' } = req.body || {};
    const [rows] = await pool.query(
      'SELECT * FROM orders WHERE UPPER(order_code) = UPPER(?) AND user_id = ? LIMIT 1',
      [req.params.orderCode, req.user.user_id]
    );
    if (rows.length === 0) return res.status(404).json({ message: 'Order not found.' });
    const order = rows[0];

    if (order.order_status !== 'Paid') {
      return res.status(400).json({
        message: 'Refund requests are only permitted for finalized Paid orders (≥ 40 confirmations).',
      });
    }
    if (!reason.trim() || !destination_address.trim()) {
      return res.status(400).json({ message: 'Reason and payout destination address are required.' });
    }

    const [ins] = await pool.query(
      `INSERT INTO refund_requests (order_id, user_id, reason, refund_amount, destination_address, refund_status)
       VALUES (?, ?, ?, ?, ?, 'Pending')`,
      [
        order.order_id,
        req.user.user_id,
        reason.trim(),
        Number(order.final_amount),
        destination_address.trim(),
      ]
    );

    await pool.query(
      `INSERT INTO notifications (user_id, title, content, type, is_read)
       VALUES (?, ?, ?, 'Order', 0)`,
      [
        req.user.user_id,
        `Refund Request Submitted — #${order.order_code}`,
        `Your refund request for $${Number(order.final_amount).toFixed(2)} is Pending review.`,
      ]
    );

    const [refRows] = await pool.query('SELECT * FROM refund_requests WHERE refund_id = ?', [
      ins.insertId,
    ]);
    return res.status(201).json({
      refund: { ...refRows[0], refund_amount: Number(refRows[0].refund_amount) },
    });
  } catch (err) {
    console.error('Submit refund error:', err);
    return res.status(500).json({ message: 'Failed to submit refund request.' });
  }
});

// POST /api/orders/:orderCode/simulate (Demo Simulator writing real SQL rows!)
router.post('/:orderCode/simulate', verifyToken, async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const { action } = req.body || {};
    const [rows] = await conn.query(
      'SELECT * FROM orders WHERE UPPER(order_code) = UPPER(?) AND user_id = ? LIMIT 1',
      [req.params.orderCode, req.user.user_id]
    );
    if (rows.length === 0) return res.status(404).json({ message: 'Order not found.' });
    const order = rows[0];
    const [wRows] = await conn.query('SELECT * FROM hd_wallets WHERE order_id = ? LIMIT 1', [
      order.order_id,
    ]);
    const wallet = wRows[0];
    if (!wallet) return res.status(400).json({ message: 'Order has no HD wallet.' });

    const netCfg = getNetworkConfig(wallet.network);
    const tokenContract = netCfg.tokens[wallet.token_symbol] || netCfg.tokens.USDC;
    const mockHash = `0xsim${String(order.order_id).padStart(4, '0')}${Date.now().toString(16).padStart(53, '0')}`;

    await conn.beginTransaction();

    if (action === 'advance_2' || action === 'advance_40') {
      const targetConf = action === 'advance_40' ? 40 : 2;
      const isFinal = targetConf >= 40;
      const [existingTx] = await conn.query(
        'SELECT tx_id FROM onchain_transactions WHERE wallet_id = ? ORDER BY tx_id DESC LIMIT 1',
        [wallet.wallet_id]
      );

      if (existingTx.length > 0) {
        await conn.query(
          'UPDATE onchain_transactions SET confirmations = ?, tx_status = ? WHERE tx_id = ?',
          [targetConf, isFinal ? 'Confirmed' : 'Confirming', existingTx[0].tx_id]
        );
      } else {
        await conn.query(
          `INSERT INTO onchain_transactions
            (wallet_id, tx_hash, from_address, to_address, token_contract, amount_received, block_number, confirmations, tx_status)
           VALUES (?, ?, '0xc5ca37E3876aa7e73b3473De556c724F670c9F92', ?, ?, ?, ?, ?, ?)`,
          [
            wallet.wallet_id,
            mockHash,
            wallet.wallet_address,
            tokenContract,
            Number(wallet.expected_amount),
            7105100 + order.order_id,
            targetConf,
            isFinal ? 'Confirmed' : 'Confirming',
          ]
        );
      }

      await conn.query(
        'UPDATE orders SET order_status = ?, paid_at = CASE WHEN ? THEN NOW() ELSE paid_at END WHERE order_id = ?',
        [isFinal ? 'Paid' : 'Confirming', isFinal ? 1 : 0, order.order_id]
      );
      if (isFinal) {
        await conn.query("UPDATE hd_wallets SET wallet_status = 'Paid' WHERE wallet_id = ?", [
          wallet.wallet_id,
        ]);
      }
      await grantEnrollmentsForOrder(
        conn,
        order.order_id,
        order.user_id,
        isFinal ? 'Active' : 'Provisional'
      );
      await conn.query(
        `INSERT INTO notifications (user_id, title, content, type, is_read)
         VALUES (?, ?, ?, 'Payment', 0)`,
        [
          order.user_id,
          isFinal
            ? `40-Block Finality Reached — Order #${order.order_code} Paid`
            : `Provisional Access Unlocked (2/40 Blocks)`,
          isFinal
            ? `Order #${order.order_code} reached 40/40 confirmations. Full Active access & certificate unlocked.`
            : `Order #${order.order_code} reached 2/40 confirmations. Start watching lectures immediately in My Learning.`,
        ]
      );
    } else if (action === 'underpayment' || action === 'chain_reorg') {
      const reason = action === 'underpayment' ? 'UNDERPAYMENT' : 'CHAIN_REORG';
      const amt =
        action === 'underpayment'
          ? Number((Number(wallet.expected_amount) * 0.7).toFixed(2))
          : Number(wallet.expected_amount);

      await conn.query(
        `INSERT INTO onchain_transactions
          (wallet_id, tx_hash, from_address, to_address, token_contract, amount_received, block_number, confirmations, tx_status, exception_reason)
         VALUES (?, ?, '0xc5ca37E3876aa7e73b3473De556c724F670c9F92', ?, ?, ?, 7105200, 2, 'Exception', ?)`,
        [wallet.wallet_id, mockHash, wallet.wallet_address, tokenContract, amt, reason]
      );
      await conn.query(
        "UPDATE orders SET order_status = 'Payment Exception' WHERE order_id = ?",
        [order.order_id]
      );
      if (reason === 'CHAIN_REORG') {
        await grantEnrollmentsForOrder(conn, order.order_id, order.user_id, 'Revoked');
      }
      await conn.query(
        `INSERT INTO notifications (user_id, title, content, type, is_read)
         VALUES (?, ?, ?, 'System_Alert', 0)`,
        [
          order.user_id,
          `Payment Exception Detected — ${reason} on #${order.order_code}`,
          reason === 'UNDERPAYMENT'
            ? `Received ${amt.toFixed(2)} ${wallet.token_symbol} instead of ${Number(wallet.expected_amount).toFixed(2)}. Please contact Live Support.`
            : `Transaction reverted before 40-block finality (CHAIN_REORG). Provisional access revoked.`,
        ]
      );
    } else if (action === 'expire') {
      await conn.query(
        "UPDATE orders SET order_status = 'Expired', expires_at = NOW() WHERE order_id = ?",
        [order.order_id]
      );
      await conn.query("UPDATE hd_wallets SET wallet_status = 'Expired' WHERE wallet_id = ?", [
        wallet.wallet_id,
      ]);
    }

    await conn.commit();

    if (action === 'advance_40') {
      triggerAutoSweepForWallet(wallet.wallet_id).catch(() => {});
    }

    const [freshRows] = await pool.query('SELECT * FROM orders WHERE order_id = ? LIMIT 1', [
      order.order_id,
    ]);
    const [hydrated] = await hydrateOrders(freshRows);
    return res.json({ order: hydrated });
  } catch (err) {
    await conn.rollback();
    console.error('Simulate order action error:', err);
    return res.status(500).json({ message: 'Failed to simulate order event.' });
  } finally {
    conn.release();
  }
});

module.exports = router;
