const { Contract, formatUnits } = require('ethers');
const { pool } = require('../config/db');
const { ERC20_ABI, RULES, getNetworkConfig, getProvider } = require('../config/blockchain');
const { triggerAutoSweepForWallet, runAutoSweepCycle } = require('./autoSweepWorker');

const lastScannedBlockByNet = {
  hardhat: null,
  sepolia: null,
};

const rpcErrorLoggedByNet = {
  hardhat: false,
  sepolia: false,
};

function normalizeNetworkKey(networkLabel) {
  return (networkLabel || '').toLowerCase().includes('sepolia') ? 'sepolia' : 'hardhat';
}

async function updateMonitor(serviceName, status, lastBlock = null, errorMessage = null) {
  try {
    await pool.query(
      `INSERT INTO worker_monitors (service_name, status, last_heartbeat, last_processed_block, error_message)
       VALUES (?, ?, NOW(), ?, ?)
       ON DUPLICATE KEY UPDATE
         status = VALUES(status),
         last_heartbeat = NOW(),
         last_processed_block = COALESCE(VALUES(last_processed_block), last_processed_block),
         error_message = VALUES(error_message)`,
      [serviceName, status, lastBlock, errorMessage]
    );
  } catch {
    // ignore monitor update failure
  }
}

async function grantEnrollments(orderId, userId, status) {
  const [items] = await pool.query('SELECT course_id FROM order_items WHERE order_id = ?', [
    orderId,
  ]);
  for (const item of items) {
    await pool.query(
      `INSERT INTO enrollments (user_id, course_id, order_id, access_status, completed_lectures, progress_percent)
       VALUES (?, ?, ?, ?, '[]', 0.00)
       ON DUPLICATE KEY UPDATE order_id = VALUES(order_id), access_status = VALUES(access_status)`,
      [userId, item.course_id, orderId, status]
    );
  }
}

// FR_W_004: Expire unpaid orders past their 15-minute window
async function expireOverdueOrders() {
  try {
    const [overdue] = await pool.query(
      `SELECT order_id
       FROM orders
       WHERE order_status = 'Pending Payment' AND expires_at < NOW()`
    );
    for (const o of overdue) {
      await pool.query("UPDATE orders SET order_status = 'Expired' WHERE order_id = ?", [
        o.order_id,
      ]);
      await pool.query("UPDATE hd_wallets SET wallet_status = 'Expired' WHERE order_id = ?", [
        o.order_id,
      ]);
    }
    await updateMonitor('Order_Expiry_Cron', 'Online');
  } catch (err) {
    console.warn('[Order Expiry Cron] Error:', err.message);
  }
}

// Scan a single network (hardhat or sepolia) independently based on DB rows
async function scanNetwork(netKey, activeWallets, confirmingTxs) {
  const netCfg = getNetworkConfig(netKey);
  const provider = getProvider(netCfg.key);

  let latestBlock;
  try {
    latestBlock = await provider.getBlockNumber();
    rpcErrorLoggedByNet[netKey] = false;
  } catch {
    if (!rpcErrorLoggedByNet[netKey]) {
      console.warn(
        `[Event Watcher][${netCfg.label}] RPC (${netCfg.rpcUrl}) currently unreachable. Will retry automatically.`
      );
      rpcErrorLoggedByNet[netKey] = true;
    }
    return null;
  }

  // 1. Scan new ERC-20 Transfer events for active HD wallets on this network
  if (activeWallets.length > 0) {
    const prevBlock = lastScannedBlockByNet[netKey];
    const fromBlock =
      prevBlock !== null ? Math.max(0, prevBlock - 2) : Math.max(0, latestBlock - 50);
    const tokenContracts = [...new Set(Object.values(netCfg.tokens).filter(Boolean))];
    const walletByAddr = Object.fromEntries(
      activeWallets.map((w) => [w.wallet_address.toLowerCase(), w])
    );

    for (const tokenAddr of tokenContracts) {
      try {
        const contract = new Contract(tokenAddr, ERC20_ABI, provider);
        const logs = await contract.queryFilter(
          contract.filters.Transfer(),
          fromBlock,
          latestBlock
        );

        for (const log of logs) {
          const toAddr = (log.args?.to || '').toLowerCase();
          const targetWallet = walletByAddr[toAddr];
          if (!targetWallet) continue;

          const txHash = log.transactionHash;
          const fromAddr = log.args.from;
          const amountReceived = Number(formatUnits(log.args.value, netCfg.decimals));
          const blockNumber = log.blockNumber;
          const confirmations = Math.max(1, latestBlock - blockNumber + 1);

          const expected = Number(targetWallet.expected_amount);
          let exceptionReason = null;
          if (Math.abs(amountReceived - expected) > 0.001) {
            exceptionReason = amountReceived < expected ? 'UNDERPAYMENT' : 'OVERPAYMENT';
          } else if (
            new Date(targetWallet.expires_at).getTime() < Date.now() &&
            targetWallet.order_status === 'Pending Payment'
          ) {
            exceptionReason = 'LATE_PAYMENT';
          }

          const txStatus = exceptionReason
            ? 'Exception'
            : confirmations >= RULES.FINALITY_CONFIRMATIONS
            ? 'Confirmed'
            : 'Confirming';

          await pool.query(
            `INSERT IGNORE INTO onchain_transactions
              (wallet_id, tx_hash, from_address, to_address, token_contract, amount_received, block_number, confirmations, tx_status, exception_reason)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              targetWallet.wallet_id,
              txHash,
              fromAddr,
              targetWallet.wallet_address,
              tokenAddr,
              amountReceived,
              blockNumber,
              confirmations,
              txStatus,
              exceptionReason,
            ]
          );

          if (exceptionReason) {
            await pool.query(
              "UPDATE orders SET order_status = 'Payment Exception' WHERE order_id = ?",
              [targetWallet.order_id]
            );
          } else if (confirmations >= RULES.FINALITY_CONFIRMATIONS) {
            await pool.query(
              "UPDATE orders SET order_status = 'Paid', paid_at = NOW() WHERE order_id = ?",
              [targetWallet.order_id]
            );
            await pool.query("UPDATE hd_wallets SET wallet_status = 'Paid' WHERE wallet_id = ?", [
              targetWallet.wallet_id,
            ]);
            await grantEnrollments(targetWallet.order_id, targetWallet.user_id, 'Active');
            await triggerAutoSweepForWallet(targetWallet.wallet_id);
          } else {
            await pool.query(
              "UPDATE orders SET order_status = 'Confirming' WHERE order_id = ?",
              [targetWallet.order_id]
            );
            if (confirmations >= RULES.PROVISIONAL_CONFIRMATIONS) {
              await grantEnrollments(targetWallet.order_id, targetWallet.user_id, 'Provisional');
            }
          }
        }
      } catch {
        // ignore queryFilter errors on un-deployed contracts
      }
    }
  }

  // 2. Update confirmations for existing Confirming on-chain transactions on this network
  for (const tx of confirmingTxs) {
    try {
      const receipt = await provider.getTransactionReceipt(tx.tx_hash);
      if (!receipt) {
        // FR_W_007: Reorg detected
        await pool.query(
          "UPDATE onchain_transactions SET tx_status = 'Exception', exception_reason = 'CHAIN_REORG' WHERE tx_id = ?",
          [tx.tx_id]
        );
        await pool.query(
          "UPDATE orders SET order_status = 'Payment Exception' WHERE order_id = ?",
          [tx.order_id]
        );
        await grantEnrollments(tx.order_id, tx.user_id, 'Revoked');
        continue;
      }

      const confs = Math.max(1, latestBlock - Number(receipt.blockNumber) + 1);
      if (confs >= RULES.FINALITY_CONFIRMATIONS) {
        await pool.query(
          "UPDATE onchain_transactions SET confirmations = ?, tx_status = 'Confirmed' WHERE tx_id = ?",
          [confs, tx.tx_id]
        );
        await pool.query(
          "UPDATE orders SET order_status = 'Paid', paid_at = NOW() WHERE order_id = ?",
          [tx.order_id]
        );
        await pool.query("UPDATE hd_wallets SET wallet_status = 'Paid' WHERE wallet_id = ?", [
          tx.wallet_id,
        ]);
        await grantEnrollments(tx.order_id, tx.user_id, 'Active');
        await triggerAutoSweepForWallet(tx.wallet_id);
      } else {
        await pool.query('UPDATE onchain_transactions SET confirmations = ? WHERE tx_id = ?', [
          confs,
          tx.tx_id,
        ]);
        if (confs >= RULES.PROVISIONAL_CONFIRMATIONS) {
          await grantEnrollments(tx.order_id, tx.user_id, 'Provisional');
        }
      }
    } catch {
      // ignore transient RPC errors
    }
  }

  lastScannedBlockByNet[netKey] = latestBlock;
  return latestBlock;
}

// Dual-Network Event Watcher Cycle: reads hd_wallets.network and watches Hardhat Local & Sepolia simultaneously
async function runEventWatcherCycle() {
  await expireOverdueOrders();

  try {
    const [activeWallets] = await pool.query(
      `SELECT hw.*, o.user_id, o.order_code, o.expires_at, o.order_status
       FROM hd_wallets hw
       JOIN orders o ON o.order_id = hw.order_id
       WHERE hw.wallet_status = 'Active' AND o.order_status IN ('Pending Payment', 'Confirming')`
    );

    const [confirmingTxs] = await pool.query(
      `SELECT tx.*, hw.order_id, hw.network, o.user_id, o.order_code
       FROM onchain_transactions tx
       JOIN hd_wallets hw ON hw.wallet_id = tx.wallet_id
       JOIN orders o ON o.order_id = hw.order_id
       WHERE tx.tx_status = 'Confirming' AND tx.tx_hash NOT LIKE '0xaaaa%' AND tx.tx_hash NOT LIKE '0xsim%'`
    );

    const walletsByNet = { hardhat: [], sepolia: [] };
    for (const w of activeWallets) {
      walletsByNet[normalizeNetworkKey(w.network)].push(w);
    }

    const txsByNet = { hardhat: [], sepolia: [] };
    for (const tx of confirmingTxs) {
      txsByNet[normalizeNetworkKey(tx.network)].push(tx);
    }

    // Always scan Hardhat if running; scan Sepolia whenever there are active/confirming Sepolia orders
    const networksToScan = ['hardhat'];
    if (walletsByNet.sepolia.length > 0 || txsByNet.sepolia.length > 0) {
      networksToScan.push('sepolia');
    }

    let latestOnlineBlock = null;
    for (const netKey of networksToScan) {
      const blk = await scanNetwork(netKey, walletsByNet[netKey], txsByNet[netKey]);
      if (blk !== null) latestOnlineBlock = blk;
    }

    if (latestOnlineBlock !== null) {
      await updateMonitor('Event_Watcher', 'Online', latestOnlineBlock, null);
    } else {
      await updateMonitor('Event_Watcher', 'Offline', null, 'No blockchain RPC currently reachable');
    }

    await runAutoSweepCycle();
  } catch (err) {
    console.warn('[Event Watcher] Cycle error:', err.message);
    await updateMonitor('Event_Watcher', 'Error', null, err.message);
  }
}

function startBlockchainWorkers() {
  if (process.env.ENABLE_WORKERS === 'false') {
    console.log('[Workers] Disabled via ENABLE_WORKERS=false');
    return;
  }
  console.log(
    '[Workers] Dual-Network Event Watcher (Hardhat Local + Ethereum Sepolia) & Auto-Sweep Worker started (10s interval).'
  );
  runEventWatcherCycle();
  setInterval(runEventWatcherCycle, 10000);
}

module.exports = {
  startBlockchainWorkers,
  runEventWatcherCycle,
};
