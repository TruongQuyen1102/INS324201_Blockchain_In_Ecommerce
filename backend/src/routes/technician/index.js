const express = require('express');
const bcrypt = require('bcryptjs');
const { Contract, Wallet, formatEther, formatUnits, parseUnits } = require('ethers');
const { pool } = require('../../config/db');
const { verifyToken, requireRole } = require('../../middleware/auth');
const {
  ERC20_ABI,
  getActiveNetworkKey,
  getNetworkConfig,
  getProvider,
} = require('../../config/blockchain');
const { deriveSweepSignerInMemory } = require('../../services/hdWalletService');
const {
  getActiveTreasuryConfig,
  triggerAutoSweepForWallet,
} = require('../../workers/autoSweepWorker');

const router = express.Router();

// All /api/tech/* routes strictly require authenticated Technician role (FR_T_001..019)
router.use(verifyToken, requireRole('Technician'));

function parseJsonSafe(raw, fallback = {}) {
  if (!raw) return fallback;
  if (typeof raw !== 'string') return raw;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function formatMsgTime(dt) {
  if (!dt) return '';
  const d = new Date(dt);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

function formatRelative(dt) {
  if (!dt) return 'Recently';
  const diffMs = Date.now() - new Date(dt).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins} mins ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} hours ago`;
  return new Date(dt).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

router.get('/health', (req, res) => {
  res.json({
    portal: 'Technician',
    user: req.user.email,
    status: 'ok',
  });
});

// 1. GET /api/tech/overview — Workers, Gas Station ETH, Treasury USDC & KPIs (FR_T_007, FR_T_008)
router.get('/overview', async (_req, res) => {
  try {
    const [monitors] = await pool.query('SELECT * FROM worker_monitors ORDER BY monitor_id ASC');
    const config = await getActiveTreasuryConfig();
    const netCfg = getNetworkConfig(getActiveNetworkKey());

    let gasStationAddress = config.gas_station_address || process.env.GAS_STATION_ADDRESS || '';
    if (!gasStationAddress && process.env.GAS_STATION_PRIVATE_KEY) {
      try {
        gasStationAddress = new Wallet(process.env.GAS_STATION_PRIVATE_KEY.trim()).address;
      } catch {
        // ignore
      }
    }

    let gasStationEth = 0;
    let treasuryUsdc = 0;
    let latestBlock = 0;
    let rpcOnline = false;
    let rpcLatencyMs = 0;

    const start = Date.now();
    try {
      const provider = getProvider(netCfg.key);
      const tokenAddr = netCfg.tokens.USDC;
      const usdcContract = new Contract(tokenAddr, ERC20_ABI, provider);

      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('RPC timeout')), 3000)
      );

      const [blk, balWei, tokWei] = await Promise.race([
        Promise.all([
          provider.getBlockNumber(),
          gasStationAddress ? provider.getBalance(gasStationAddress) : Promise.resolve(0n),
          config.treasury_address
            ? usdcContract.balanceOf(config.treasury_address).catch(() => 0n)
            : Promise.resolve(0n),
        ]),
        timeoutPromise,
      ]);

      latestBlock = Number(blk);
      gasStationEth = Number(formatEther(balWei));
      treasuryUsdc = Number(formatUnits(tokWei, netCfg.decimals));
      rpcOnline = true;
      rpcLatencyMs = Date.now() - start;
    } catch {
      rpcOnline = false;
      rpcLatencyMs = 0;
    }

    const [[orderStats]] = await pool.query(
      `SELECT
         COUNT(*) AS total_orders,
         SUM(CASE WHEN order_status = 'Paid' THEN 1 ELSE 0 END) AS paid_orders,
         SUM(CASE WHEN order_status = 'Confirming' THEN 1 ELSE 0 END) AS confirming_orders,
         SUM(CASE WHEN order_status = 'Payment Exception' THEN 1 ELSE 0 END) AS exception_orders,
         COALESCE(SUM(CASE WHEN order_status = 'Paid' THEN final_amount ELSE 0 END), 0) AS settled_volume_usd
       FROM orders`
    );

    const [[walletStats]] = await pool.query(
      `SELECT
         COUNT(*) AS total_wallets,
         SUM(CASE WHEN wallet_status = 'Paid' THEN 1 ELSE 0 END) AS ready_to_sweep,
         SUM(CASE WHEN wallet_status = 'Swept' THEN 1 ELSE 0 END) AS swept_wallets
       FROM hd_wallets`
    );

    const [[sweepStats]] = await pool.query(
      `SELECT COALESCE(SUM(CASE WHEN sweep_status = 'Completed' THEN amount_swept ELSE 0 END), 0) AS total_swept_usdc
       FROM sweep_logs`
    );

    return res.json({
      network: netCfg.label,
      chainId: netCfg.chainId,
      rpcUrl: netCfg.rpcUrl,
      rpcOnline,
      rpcLatencyMs,
      latestBlock,
      gasStation: {
        address: gasStationAddress || '0x0000000000000000000000000000000000000000',
        balanceEth: gasStationEth,
        lowThresholdEth: Number(config.low_gas_threshold_eth || 0.05),
        isLow: rpcOnline && gasStationEth < Number(config.low_gas_threshold_eth || 0.05),
      },
      treasury: {
        address: config.treasury_address || '0x0000000000000000000000000000000000000000',
        balanceUsdc: treasuryUsdc,
        totalSweptUsdc: Number(sweepStats.total_swept_usdc || 0),
      },
      monitors,
      stats: {
        total_orders: Number(orderStats.total_orders || 0),
        paid_orders: Number(orderStats.paid_orders || 0),
        confirming_orders: Number(orderStats.confirming_orders || 0),
        exception_orders: Number(orderStats.exception_orders || 0),
        settled_volume_usd: Number(orderStats.settled_volume_usd || 0),
        total_wallets: Number(walletStats.total_wallets || 0),
        ready_to_sweep: Number(walletStats.ready_to_sweep || 0),
        swept_wallets: Number(walletStats.swept_wallets || 0),
      },
    });
  } catch (err) {
    console.error('Tech overview error:', err);
    return res.status(500).json({ message: 'Failed to load Technician overview.' });
  }
});

// 2. GET /api/tech/logs — On-Chain Transactions & Auto-Sweep Logs (FR_T_009, FR_T_010)
router.get('/logs', async (req, res) => {
  try {
    const { q = '', status = '' } = req.query;
    const like = `%${String(q).trim()}%`;

    let sql = `
      SELECT
        w.wallet_id, w.order_id, o.order_code, o.order_status, o.final_amount,
        w.derivation_index, w.wallet_address, w.network, w.token_symbol,
        w.expected_amount, w.wallet_status, w.created_at AS wallet_created_at,
        t.tx_id, t.tx_hash AS deposit_tx_hash, t.from_address, t.amount_received,
        t.block_number, t.confirmations, t.tx_status, t.exception_reason, t.detected_at,
        s.sweep_id, s.sweep_type, s.gas_tx_hash, s.gas_funded_eth,
        s.sweep_tx_hash, s.amount_swept, s.destination_address, s.sweep_status,
        s.error_message AS sweep_error, s.completed_at AS sweep_completed_at
      FROM hd_wallets w
      JOIN orders o ON o.order_id = w.order_id
      LEFT JOIN onchain_transactions t ON t.tx_id = (
        SELECT MAX(t2.tx_id) FROM onchain_transactions t2 WHERE t2.wallet_id = w.wallet_id
      )
      LEFT JOIN sweep_logs s ON s.sweep_id = (
        SELECT MAX(s2.sweep_id) FROM sweep_logs s2 WHERE s2.wallet_id = w.wallet_id
      )
      WHERE 1=1
    `;
    const params = [];

    if (String(q).trim()) {
      sql += ` AND (o.order_code LIKE ? OR CAST(w.order_id AS CHAR) LIKE ? OR w.wallet_address LIKE ? OR t.tx_hash LIKE ? OR s.sweep_tx_hash LIKE ?)`;
      params.push(like, like, like, like, like);
    }
    if (status && status !== 'All') {
      sql += ` AND (w.wallet_status = ? OR o.order_status = ? OR t.tx_status = ? OR s.sweep_status = ?)`;
      params.push(status, status, status, status);
    }

    sql += ' ORDER BY w.wallet_id DESC LIMIT 100';
    const [rows] = await pool.query(sql, params);

    const logs = rows.map((r) => ({
      ...r,
      final_amount: Number(r.final_amount || 0),
      expected_amount: Number(r.expected_amount || 0),
      amount_received: r.amount_received != null ? Number(r.amount_received) : null,
      amount_swept: r.amount_swept != null ? Number(r.amount_swept) : null,
      gas_funded_eth: r.gas_funded_eth != null ? Number(r.gas_funded_eth) : null,
      confirmations: r.confirmations != null ? Number(r.confirmations) : 0,
    }));

    return res.json({ logs });
  } catch (err) {
    console.error('Tech logs error:', err);
    return res.status(500).json({ message: 'Failed to load blockchain & sweep logs.' });
  }
});

// 3. POST /api/tech/sweep/:walletId — Trigger Manual Sweep (FR_T_011)
router.post('/sweep/:walletId', async (req, res) => {
  try {
    const walletId = Number(req.params.walletId);
    const [wallets] = await pool.query('SELECT * FROM hd_wallets WHERE wallet_id = ? LIMIT 1', [
      walletId,
    ]);
    if (wallets.length === 0) {
      return res.status(404).json({ message: 'Order HD wallet not found.' });
    }
    const wallet = wallets[0];
    if (wallet.wallet_status === 'Swept') {
      return res.status(400).json({ message: 'This wallet has already been swept to Treasury.' });
    }

    const result = await triggerAutoSweepForWallet(walletId, req.user.user_id);
    if (!result.ok) {
      return res.status(400).json({
        message: result.error || result.reason || 'Manual sweep failed.',
        result,
      });
    }
    return res.json({ message: 'Manual sweep completed successfully.', result });
  } catch (err) {
    console.error('Manual sweep error:', err);
    return res.status(500).json({ message: err.message || 'Manual sweep failed.' });
  }
});

// 4. GET & PUT /api/tech/treasury — Treasury Config & Audit Logs (FR_T_003, FR_T_004)
router.get('/treasury', async (_req, res) => {
  try {
    const config = await getActiveTreasuryConfig();
    const [auditLogs] = await pool.query(
      `SELECT a.*, u.full_name AS changed_by_name, u.email AS changed_by_email
       FROM treasury_audit_logs a
       JOIN users u ON u.user_id = a.changed_by
       ORDER BY a.audit_id DESC
       LIMIT 30`
    );
    return res.json({ config, auditLogs });
  } catch (err) {
    console.error('Get treasury error:', err);
    return res.status(500).json({ message: 'Failed to load treasury configuration.' });
  }
});

router.put('/treasury', async (req, res) => {
  try {
    const { new_address, low_gas_threshold_eth, reason } = req.body || {};
    const cleanAddr = (new_address || '').trim();
    const cleanReason = (reason || '').trim();

    if (!/^0x[a-fA-F0-9]{40}$/.test(cleanAddr)) {
      return res.status(400).json({
        message: 'Invalid Ethereum address format (must be 0x followed by 40 hex characters).',
      });
    }
    if (cleanReason.length < 5) {
      return res.status(400).json({
        message: 'Please enter a valid audit reason (minimum 5 characters).',
      });
    }

    const current = await getActiveTreasuryConfig();
    const nextThreshold =
      low_gas_threshold_eth !== undefined && !Number.isNaN(Number(low_gas_threshold_eth))
        ? Number(low_gas_threshold_eth)
        : Number(current.low_gas_threshold_eth || 0.05);

    const [ins] = await pool.query(
      `INSERT INTO treasury_configs (treasury_address, gas_station_address, low_gas_threshold_eth, config_source, updated_by)
       VALUES (?, ?, ?, 'Database Override', ?)`,
      [cleanAddr, current.gas_station_address, nextThreshold, req.user.user_id]
    );

    await pool.query(
      `INSERT INTO treasury_audit_logs (config_id, changed_by, old_address, new_address, reason)
       VALUES (?, ?, ?, ?, ?)`,
      [ins.insertId, req.user.user_id, current.treasury_address, cleanAddr, cleanReason]
    );

    return res.json({
      message: 'Treasury wallet updated and recorded in audit log.',
      config: {
        treasury_address: cleanAddr,
        gas_station_address: current.gas_station_address,
        low_gas_threshold_eth: nextThreshold,
      },
    });
  } catch (err) {
    console.error('Update treasury error:', err);
    return res.status(500).json({ message: 'Failed to update treasury configuration.' });
  }
});

// 5. Payment Methods (FR_T_005, FR_T_006 — synced immediately with Customer Checkout)
router.get('/payment-methods', async (_req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT pm.*, u.full_name AS updated_by_name
       FROM payment_methods pm
       LEFT JOIN users u ON u.user_id = pm.updated_by
       ORDER BY pm.payment_method_id ASC`
    );
    const methods = rows.map((m) => ({
      ...m,
      is_enabled: Boolean(m.is_enabled),
      config_details: parseJsonSafe(m.config_details, {}),
    }));
    return res.json({ methods });
  } catch (err) {
    console.error('Get payment methods error:', err);
    return res.status(500).json({ message: 'Failed to load payment methods.' });
  }
});

router.patch('/payment-methods/:id/toggle', async (req, res) => {
  try {
    const { is_enabled } = req.body || {};
    await pool.query(
      'UPDATE payment_methods SET is_enabled = ?, updated_by = ? WHERE payment_method_id = ?',
      [is_enabled ? 1 : 0, req.user.user_id, Number(req.params.id)]
    );
    return res.json({ message: 'Payment method status updated.', is_enabled: Boolean(is_enabled) });
  } catch (err) {
    console.error('Toggle payment method error:', err);
    return res.status(500).json({ message: 'Failed to toggle payment method.' });
  }
});

router.put('/payment-methods/:id/config', async (req, res) => {
  try {
    const body = req.body || {};
    const configObj =
      typeof body.config_details === 'string'
        ? parseJsonSafe(body.config_details, null)
        : body.config_details;

    if (!configObj || typeof configObj !== 'object') {
      return res.status(400).json({ message: 'config_details must be a valid JSON object.' });
    }

    await pool.query(
      'UPDATE payment_methods SET config_details = ?, updated_by = ? WHERE payment_method_id = ?',
      [JSON.stringify(configObj), req.user.user_id, Number(req.params.id)]
    );
    return res.json({
      message: 'Payment gateway configuration saved.',
      config_details: configObj,
    });
  } catch (err) {
    console.error('Update payment method config error:', err);
    return res.status(500).json({ message: 'Failed to save payment gateway configuration.' });
  }
});

// 6. User Management CRUD (FR_T_012 - FR_T_015)
router.get('/users', async (req, res) => {
  try {
    const { q = '', role = '' } = req.query;
    const like = `%${String(q).trim()}%`;
    let sql = `
      SELECT user_id, full_name, email, phone_number, oauth_provider, avatar_url,
             role, is_active, created_at, updated_at
      FROM users
      WHERE 1=1
    `;
    const params = [];

    if (String(q).trim()) {
      sql += ' AND (CAST(user_id AS CHAR) LIKE ? OR full_name LIKE ? OR email LIKE ?)';
      params.push(like, like, like);
    }
    if (role && role !== 'All') {
      sql += ' AND role = ?';
      params.push(role);
    }
    sql += ' ORDER BY user_id ASC';

    const [rows] = await pool.query(sql, params);
    const users = rows.map((u) => ({ ...u, is_active: Boolean(u.is_active) }));
    return res.json({ users });
  } catch (err) {
    console.error('Tech get users error:', err);
    return res.status(500).json({ message: 'Failed to load user accounts.' });
  }
});

router.post('/users', async (req, res) => {
  try {
    const { full_name, email, phone_number = null, password, role = 'Customer' } = req.body || {};
    const cleanEmail = (email || '').trim().toLowerCase();

    if (!full_name?.trim() || !cleanEmail || !password || !['Customer', 'Sales', 'Technician'].includes(role)) {
      return res.status(400).json({
        message: 'Full name, valid email, password, and role are required.',
      });
    }
    if (password.length < 8) {
      return res.status(400).json({ message: 'Password must be at least 8 characters.' });
    }

    const [dup] = await pool.query('SELECT user_id FROM users WHERE LOWER(email) = ? LIMIT 1', [
      cleanEmail,
    ]);
    if (dup.length > 0) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    const hash = await bcrypt.hash(password, 10);
    const [result] = await pool.query(
      `INSERT INTO users (full_name, email, phone_number, password_hash, oauth_provider, role, is_active)
       VALUES (?, ?, ?, ?, 'Local', ?, 1)`,
      [full_name.trim(), cleanEmail, phone_number || null, hash, role]
    );

    const [rows] = await pool.query(
      'SELECT user_id, full_name, email, phone_number, oauth_provider, avatar_url, role, is_active, created_at FROM users WHERE user_id = ?',
      [result.insertId]
    );
    return res.status(201).json({
      message: 'User account created successfully.',
      user: { ...rows[0], is_active: Boolean(rows[0].is_active) },
    });
  } catch (err) {
    console.error('Tech create user error:', err);
    return res.status(500).json({ message: 'Failed to create user account.' });
  }
});

router.put('/users/:id', async (req, res) => {
  try {
    const targetId = Number(req.params.id);
    const { full_name, email, phone_number, role, is_active, password } = req.body || {};

    if (!full_name?.trim() || !email?.trim()) {
      return res.status(400).json({ message: 'Full name and email are required.' });
    }

    if (password && String(password).trim()) {
      const hash = await bcrypt.hash(String(password).trim(), 10);
      await pool.query(
        `UPDATE users
         SET full_name = ?, email = ?, phone_number = ?, role = ?, is_active = ?, password_hash = ?
         WHERE user_id = ?`,
        [
          full_name.trim(),
          email.trim().toLowerCase(),
          phone_number || null,
          role,
          is_active ? 1 : 0,
          hash,
          targetId,
        ]
      );
    } else {
      await pool.query(
        `UPDATE users
         SET full_name = ?, email = ?, phone_number = ?, role = ?, is_active = ?
         WHERE user_id = ?`,
        [
          full_name.trim(),
          email.trim().toLowerCase(),
          phone_number || null,
          role,
          is_active ? 1 : 0,
          targetId,
        ]
      );
    }

    const [rows] = await pool.query(
      'SELECT user_id, full_name, email, phone_number, oauth_provider, avatar_url, role, is_active, created_at FROM users WHERE user_id = ?',
      [targetId]
    );
    return res.json({
      message: 'User account updated.',
      user: rows[0] ? { ...rows[0], is_active: Boolean(rows[0].is_active) } : null,
    });
  } catch (err) {
    console.error('Tech update user error:', err);
    return res.status(500).json({ message: 'Failed to update user account.' });
  }
});

router.patch('/users/:id/status', async (req, res) => {
  try {
    const targetId = Number(req.params.id);
    if (targetId === req.user.user_id && !req.body?.is_active) {
      return res.status(400).json({ message: 'You cannot deactivate your own active session.' });
    }
    await pool.query('UPDATE users SET is_active = ? WHERE user_id = ?', [
      req.body?.is_active ? 1 : 0,
      targetId,
    ]);
    return res.json({ message: 'Account status updated.' });
  } catch (err) {
    console.error('Tech toggle user status error:', err);
    return res.status(500).json({ message: 'Failed to update account status.' });
  }
});

router.delete('/users/:id', async (req, res) => {
  try {
    const targetId = Number(req.params.id);
    if (targetId === req.user.user_id) {
      return res.status(400).json({ message: 'Cannot delete the currently logged-in account.' });
    }
    await pool.query('DELETE FROM users WHERE user_id = ?', [targetId]);
    return res.json({ message: 'User account deleted.' });
  } catch {
    return res.status(400).json({
      message:
        'Cannot delete an account linked to existing orders or audit logs. Deactivate it instead.',
    });
  }
});

// 7. Technician Chat & Messaging (FR_T_018, FR_T_019 — 3-way real-time sync with Customer & Sales)
router.get('/conversations', async (_req, res) => {
  try {
    const [convRows] = await pool.query(
      `SELECT c.*,
              cu.full_name AS customer_name, cu.email AS customer_email,
              sa.full_name AS sales_name, sa.email AS sales_email,
              te.full_name AS tech_name, te.email AS tech_email
       FROM conversations c
       LEFT JOIN users cu ON cu.user_id = c.customer_id
       LEFT JOIN users sa ON sa.user_id = c.sales_id
       LEFT JOIN users te ON te.user_id = c.technician_id
       WHERE c.is_deleted = 0
         AND (c.conversation_type = 'Internal' OR c.status = 'Escalated' OR c.technician_id IS NOT NULL)
       ORDER BY c.updated_at DESC, c.conversation_id DESC`
    );

    if (convRows.length === 0) return res.json({ conversations: [] });

    const convIds = convRows.map((c) => c.conversation_id);
    const [msgRows] = await pool.query(
      `SELECT m.message_id, m.conversation_id, m.sender_id, m.content, m.image_url, m.sent_at,
              u.full_name AS sender_name, u.role AS sender_role
       FROM messages m
       JOIN users u ON u.user_id = m.sender_id
       WHERE m.conversation_id IN (?)
       ORDER BY m.sent_at ASC, m.message_id ASC`,
      [convIds]
    );

    const conversations = convRows.map((c) => {
      const isInternal = c.conversation_type === 'Internal';
      const msgs = msgRows
        .filter((m) => m.conversation_id === c.conversation_id)
        .map((m) => ({
          id: m.message_id,
          sender_name:
            m.sender_role === 'Sales'
              ? `${m.sender_name} (Sales)`
              : m.sender_role === 'Technician'
              ? `${m.sender_name} (Tech)`
              : m.sender_name,
          sender_role: m.sender_role,
          content: m.content || '',
          attachment: m.image_url || null,
          sent_at: formatMsgTime(m.sent_at),
        }));

      let linkedOrderCode = null;
      for (let i = msgs.length - 1; i >= 0; i -= 1) {
        const m = msgs[i].content.match(/ORD-\d{8}-\d{3}/i);
        if (m) {
          linkedOrderCode = m[0].toUpperCase();
          break;
        }
      }

      const lastMsg = msgs[msgs.length - 1];
      return {
        conversation_id: c.conversation_id,
        conversation_type: isInternal ? 'Internal' : 'Escalated',
        title: isInternal
          ? `${c.sales_name || 'Sales Team'} (Sales)`
          : c.customer_name || 'Customer Support',
        subtitle: isInternal
          ? c.sales_email || 'Internal Staff Thread'
          : `${c.customer_email || ''}${c.sales_name ? ` • Sales: ${c.sales_name}` : ''}`,
        assigned_tech_name: c.tech_name || null,
        status: c.status,
        unread: Boolean(lastMsg && lastMsg.sender_role !== 'Technician' && c.status !== 'Closed'),
        linked_order_code: linkedOrderCode,
        updated_label: lastMsg ? lastMsg.sent_at : formatMsgTime(c.updated_at),
        messages: msgs,
      };
    });

    return res.json({ conversations });
  } catch (err) {
    console.error('Tech get conversations error:', err);
    return res.status(500).json({ message: 'Failed to load conversations.' });
  }
});

router.post('/conversations', async (req, res) => {
  try {
    const { sales_id, initial_message = '' } = req.body || {};
    let targetSalesId = sales_id ? Number(sales_id) : null;
    if (!targetSalesId) {
      const [sRows] = await pool.query(
        "SELECT user_id FROM users WHERE role = 'Sales' AND is_active = 1 ORDER BY user_id ASC LIMIT 1"
      );
      targetSalesId = sRows[0]?.user_id || null;
    }

    const [created] = await pool.query(
      `INSERT INTO conversations (conversation_type, customer_id, sales_id, technician_id, status)
       VALUES ('Internal', NULL, ?, ?, 'Open')`,
      [targetSalesId, req.user.user_id]
    );
    const convId = created.insertId;

    if (initial_message.trim()) {
      await pool.query(
        'INSERT INTO messages (conversation_id, sender_id, content) VALUES (?, ?, ?)',
        [convId, req.user.user_id, initial_message.trim()]
      );
    }
    return res.status(201).json({ conversation_id: convId });
  } catch (err) {
    console.error('Tech create internal chat error:', err);
    return res.status(500).json({ message: 'Failed to start internal chat.' });
  }
});

router.post('/conversations/:id/messages', async (req, res) => {
  try {
    const convId = Number(req.params.id);
    const { content = '', attachment = null } = req.body || {};
    if (!content.trim() && !attachment) {
      return res.status(400).json({ message: 'Message content or attachment is required.' });
    }

    const [convRows] = await pool.query(
      'SELECT status FROM conversations WHERE conversation_id = ? AND is_deleted = 0 LIMIT 1',
      [convId]
    );
    if (convRows.length === 0) {
      return res.status(404).json({ message: 'Conversation not found.' });
    }
    if (convRows[0].status === 'Closed') {
      return res.status(400).json({ message: 'This ticket is closed (read-only).' });
    }

    const [ins] = await pool.query(
      'INSERT INTO messages (conversation_id, sender_id, content, image_url) VALUES (?, ?, ?, ?)',
      [convId, req.user.user_id, content.trim(), attachment]
    );
    await pool.query(
      'UPDATE conversations SET technician_id = COALESCE(technician_id, ?), updated_at = NOW() WHERE conversation_id = ?',
      [req.user.user_id, convId]
    );
    return res.status(201).json({ message_id: ins.insertId });
  } catch (err) {
    console.error('Tech send message error:', err);
    return res.status(500).json({ message: 'Failed to send message.' });
  }
});

router.delete('/conversations/:id', async (req, res) => {
  try {
    await pool.query('UPDATE conversations SET is_deleted = 1 WHERE conversation_id = ?', [
      Number(req.params.id),
    ]);
    return res.json({ message: 'Conversation archived.' });
  } catch (err) {
    console.error('Tech delete conversation error:', err);
    return res.status(500).json({ message: 'Failed to delete conversation.' });
  }
});

// 8. Notifications (FR_T_016, FR_T_017 — includes System_Alert + Chat alerts)
router.get('/notifications', async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT notification_id, user_id, title, content, type, is_read, created_at
       FROM notifications
       WHERE user_id = ? OR type = 'System_Alert'
       ORDER BY created_at DESC, notification_id DESC
       LIMIT 60`,
      [req.user.user_id]
    );

    const notifications = rows.map((n) => {
      const lower = `${n.title} ${n.content}`.toLowerCase();
      let action_label = 'Open System Dashboard';
      let action_link = '/tech/dashboard';
      if (n.type === 'Chat' || lower.includes('escalated') || lower.includes('conversation')) {
        action_label = 'Open Chat Thread';
        action_link = '/tech/chat';
      } else if (lower.includes('treasury') || lower.includes('vietqr') || lower.includes('gateway')) {
        action_label = 'Inspect Payment Gateway';
        action_link = '/tech/payment-gateway';
      }
      return {
        notification_id: n.notification_id,
        title: n.title,
        content: n.content,
        type: n.type,
        is_read: Boolean(n.is_read),
        created_label: formatRelative(n.created_at),
        action_label,
        action_link,
      };
    });

    return res.json({
      notifications,
      unreadCount: notifications.filter((n) => !n.is_read).length,
    });
  } catch (err) {
    console.error('Tech notifications error:', err);
    return res.status(500).json({ message: 'Failed to load notifications.' });
  }
});

router.patch('/notifications/read-all', async (req, res) => {
  try {
    await pool.query(
      "UPDATE notifications SET is_read = 1 WHERE (user_id = ? OR type = 'System_Alert') AND is_read = 0",
      [req.user.user_id]
    );
    return res.json({ message: 'All Technician notifications marked as read.' });
  } catch (err) {
    console.error('Tech read-all notifications error:', err);
    return res.status(500).json({ message: 'Failed to update notifications.' });
  }
});

router.patch('/notifications/:id/read', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const [rows] = await pool.query(
      'SELECT is_read FROM notifications WHERE notification_id = ? LIMIT 1',
      [id]
    );
    if (rows.length === 0) return res.status(404).json({ message: 'Notification not found.' });

    const next =
      req.body?.is_read !== undefined ? (req.body.is_read ? 1 : 0) : rows[0].is_read ? 0 : 1;
    await pool.query('UPDATE notifications SET is_read = ? WHERE notification_id = ?', [next, id]);
    return res.json({ notification_id: id, is_read: Boolean(next) });
  } catch (err) {
    console.error('Tech toggle notification error:', err);
    return res.status(500).json({ message: 'Failed to update notification.' });
  }
});

// 9. Refund Payout Queue & Execution (HD Deposit Wallet + Gas Station OR Enterprise Treasury Vault)
router.get('/refunds', async (_req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT r.*,
              o.order_code, o.order_status, o.final_amount,
              u.full_name AS customer_name, u.email AS customer_email,
              pm.method_code, pm.method_name,
              w.wallet_id, w.derivation_index, w.wallet_address, w.network, w.token_symbol, w.wallet_status,
              t.from_address AS onchain_from_address, t.amount_received, t.exception_reason,
              rev.full_name AS reviewed_by_name
       FROM refund_requests r
       JOIN orders o ON o.order_id = r.order_id
       JOIN users u ON u.user_id = r.user_id
       JOIN payment_methods pm ON pm.payment_method_id = o.payment_method_id
       LEFT JOIN hd_wallets w ON w.order_id = o.order_id
       LEFT JOIN onchain_transactions t ON t.tx_id = (
         SELECT MAX(t2.tx_id) FROM onchain_transactions t2 WHERE t2.wallet_id = w.wallet_id
       )
       LEFT JOIN users rev ON rev.user_id = r.reviewed_by
       ORDER BY FIELD(r.refund_status, 'Approved', 'Pending', 'Under_Review', 'Refunded', 'Rejected'),
                r.refund_id DESC`
    );

    const refunds = rows.map((r) => {
      let refundSource = 'Enterprise Treasury Vault';
      if (r.method_code === 'VIETQR') {
        refundSource = 'VietQR Bank Transfer';
      } else if (r.wallet_id && r.wallet_status !== 'Swept') {
        refundSource = 'HD Deposit Wallet (Gas Station Funded)';
      }

      return {
        refund_id: r.refund_id,
        order_id: r.order_id,
        order_code: r.order_code,
        order_status: r.order_status,
        exception_reason: r.exception_reason || null,
        customer_name: r.customer_name,
        customer_email: r.customer_email,
        method_code: r.method_code,
        method_name: r.method_name,
        refund_amount: Number(r.refund_amount),
        destination_address: r.destination_address || r.onchain_from_address || '',
        onchain_from_address: r.onchain_from_address || null,
        reason: r.reason,
        refund_status: r.refund_status,
        refund_tx_hash: r.refund_tx_hash || null,
        admin_note: r.admin_note || null,
        reviewed_by_name: r.reviewed_by_name || null,
        wallet_id: r.wallet_id || null,
        derivation_index: r.derivation_index ?? null,
        wallet_address: r.wallet_address || null,
        wallet_status: r.wallet_status || null,
        network: r.network || null,
        token_symbol: r.token_symbol || 'USDC',
        refund_source: refundSource,
        created_at: r.created_at,
        resolved_at: r.resolved_at,
      };
    });

    return res.json({ refunds });
  } catch (err) {
    console.error('Tech get refunds error:', err);
    return res.status(500).json({ message: 'Failed to load refund queue.' });
  }
});

router.post('/refunds/:refundId/execute', async (req, res) => {
  try {
    const refundId = Number(req.params.refundId);
    const { mode = 'manual', refund_tx_hash = '', admin_note = '' } = req.body || {};

    const [rows] = await pool.query(
      `SELECT r.*, o.order_code, o.user_id AS customer_id, pm.method_code,
              w.wallet_id, w.derivation_index, w.wallet_address, w.network, w.token_symbol, w.wallet_status,
              t.from_address AS onchain_from_address
       FROM refund_requests r
       JOIN orders o ON o.order_id = r.order_id
       JOIN payment_methods pm ON pm.payment_method_id = o.payment_method_id
       LEFT JOIN hd_wallets w ON w.order_id = o.order_id
       LEFT JOIN onchain_transactions t ON t.tx_id = (
         SELECT MAX(t2.tx_id) FROM onchain_transactions t2 WHERE t2.wallet_id = w.wallet_id
       )
       WHERE r.refund_id = ? LIMIT 1`,
      [refundId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Refund request not found.' });
    }
    const ref = rows[0];
    if (ref.refund_status === 'Refunded') {
      return res.status(400).json({ message: 'This refund has already been executed.' });
    }
    if (ref.refund_status !== 'Approved') {
      return res.status(400).json({
        message: 'Only Sales-Approved refund requests can be executed by Technician.',
      });
    }

    const destination = (ref.destination_address || ref.onchain_from_address || '').trim();
    const isFromHdWallet =
      ref.method_code === 'STABLECOIN_ERC20' && ref.wallet_id && ref.wallet_status !== 'Swept';

    let finalTxHash = (refund_tx_hash || '').trim();
    let executionDetail = '';

    if (mode === 'onchain') {
      if (ref.method_code !== 'STABLECOIN_ERC20') {
        return res.status(400).json({
          message: 'On-chain auto-refund is only available for Stablecoin (ERC-20) orders. Use Manual mode for VietQR.',
        });
      }
      if (!/^0x[a-fA-F0-9]{40}$/.test(destination)) {
        return res.status(400).json({
          message: `Invalid ERC-20 destination address: "${destination}".`,
        });
      }

      const netCfg = getNetworkConfig(ref.network || getActiveNetworkKey());
      const provider = getProvider(netCfg.key);
      const tokenAddress = netCfg.tokens[ref.token_symbol] || netCfg.tokens.USDC;
      const amountRaw = parseUnits(Number(ref.refund_amount).toFixed(netCfg.decimals), netCfg.decimals);

      if (isFromHdWallet) {
        // Source 1: Refund directly from Order HD Deposit Wallet (Gas Station funds ETH gas)
        const orderSigner = deriveSweepSignerInMemory(ref.derivation_index, provider);
        const tokenContract = new Contract(tokenAddress, ERC20_ABI, orderSigner);
        const hdBal = await tokenContract.balanceOf(orderSigner.address);

        if (hdBal < amountRaw) {
          return res.status(400).json({
            message: `HD Wallet #${ref.derivation_index} holds ${formatUnits(
              hdBal,
              netCfg.decimals
            )} ${ref.token_symbol}, which is less than required ${ref.refund_amount} ${
              ref.token_symbol
            }. If using seed data, confirm via Manual Tx Hash.`,
          });
        }

        const gasKey = (process.env.GAS_STATION_PRIVATE_KEY || '').trim();
        if (!gasKey) throw new Error('GAS_STATION_PRIVATE_KEY not configured.');
        const gasSigner = new Wallet(gasKey, provider);

        const feeData = await provider.getFeeData();
        const gasPrice = feeData.maxFeePerGas || feeData.gasPrice || 20000000000n;
        const requiredEth = (85000n * gasPrice * 130n) / 100n;
        const currentEth = await provider.getBalance(orderSigner.address);

        if (currentEth < requiredEth) {
          const gasTx = await gasSigner.sendTransaction({
            to: orderSigner.address,
            value: requiredEth - currentEth,
          });
          await gasTx.wait(1);
        }

        const refundTx = await tokenContract.transfer(destination, amountRaw);
        await refundTx.wait(1);
        finalTxHash = refundTx.hash;
        executionDetail = `Refunded ${ref.refund_amount} ${ref.token_symbol} directly from HD Deposit Wallet (Index #${ref.derivation_index}, Gas Station funded).`;

        // Mark HD wallet as Swept so Auto-Sweep Worker never touches it again
        await pool.query("UPDATE hd_wallets SET wallet_status = 'Swept' WHERE wallet_id = ?", [
          ref.wallet_id,
        ]);
      } else {
        // Source 2: Refund from Enterprise Treasury / Payout Wallet (funds were already swept)
        const payoutKey = (process.env.TREASURY_PRIVATE_KEY || '').trim();

        if (!payoutKey) {
          return res.status(400).json({
            message:
              'Enterprise Treasury is a non-custodial vault (no Treasury Private Key on server). Please switch to Manual / MetaMask mode to transfer from your Treasury wallet.',
          });
        }

        const treasurySigner = new Wallet(payoutKey, provider);
        const tokenContract = new Contract(tokenAddress, ERC20_ABI, treasurySigner);
        const treBal = await tokenContract.balanceOf(treasurySigner.address);
        if (treBal < amountRaw) {
          return res.status(400).json({
            message: `Payout wallet holds ${formatUnits(treBal, netCfg.decimals)} ${
              ref.token_symbol
            } (need ${ref.refund_amount}). Transfer manually from Cold Treasury and enter Tx Hash.`,
          });
        }

        const refundTx = await tokenContract.transfer(destination, amountRaw);
        await refundTx.wait(1);
        finalTxHash = refundTx.hash;
        executionDetail = `Refunded ${ref.refund_amount} ${ref.token_symbol} on-chain from Enterprise Treasury Payout Wallet.`;
      }
    } else {
      // Manual mode (MetaMask / Sepolia Treasury / VietQR Bank Transfer)
      if (!finalTxHash || finalTxHash.length < 6) {
        return res.status(400).json({
          message: 'Please provide a valid Refund Tx Hash (0x...) or VietQR bank reference.',
        });
      }
      executionDetail = isFromHdWallet
        ? `Manual refund confirmed from HD Deposit Wallet (Ref: ${finalTxHash}).`
        : ref.method_code === 'VIETQR'
        ? `VietQR bank refund confirmed (Ref: ${finalTxHash}).`
        : `Manual refund confirmed from Enterprise Treasury Vault (Tx: ${finalTxHash}).`;

      if (isFromHdWallet && ref.wallet_id) {
        await pool.query("UPDATE hd_wallets SET wallet_status = 'Swept' WHERE wallet_id = ?", [
          ref.wallet_id,
        ]);
      }
    }

    const finalNote = admin_note.trim() ? `${executionDetail} ${admin_note.trim()}` : executionDetail;

    await pool.query(
      `UPDATE refund_requests
       SET refund_status = 'Refunded',
           refund_tx_hash = ?,
           reviewed_by = ?,
           admin_note = ?,
           resolved_at = NOW()
       WHERE refund_id = ?`,
      [finalTxHash, req.user.user_id, finalNote, refundId]
    );

    // Automatically revoke course enrollment access upon refund completion
    await pool.query("UPDATE enrollments SET access_status = 'Revoked' WHERE order_id = ?", [
      ref.order_id,
    ]);

    // Notify Customer with Tx Hash proof
    await pool.query(
      `INSERT INTO notifications (user_id, title, content, type, is_read)
       VALUES (?, ?, ?, 'Order', 0)`,
      [
        ref.customer_id,
        `Refund Completed — #${ref.order_code}`,
        `Your refund of $${Number(ref.refund_amount).toFixed(
          2
        )} has been sent to ${destination}. Reference / Tx Hash: ${finalTxHash}`,
      ]
    );

    return res.json({
      message: 'Refund executed successfully and course access revoked.',
      refund_tx_hash: finalTxHash,
      refund_source: isFromHdWallet
        ? 'HD Deposit Wallet (Gas Station Funded)'
        : ref.method_code === 'VIETQR'
        ? 'VietQR Bank Transfer'
        : 'Enterprise Treasury Vault',
    });
  } catch (err) {
    console.error('Tech execute refund error:', err);
    return res.status(500).json({ message: err.message || 'Failed to execute refund.' });
  }
});

module.exports = router;
