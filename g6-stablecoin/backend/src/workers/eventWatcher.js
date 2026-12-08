/**
 * ============================================================================
 * NODE.JS EVENT WATCHER WORKER (FR_W_003 - FR_W_007, FR_W_014)
 * ============================================================================
 * Nhiệm vụ chạy ngầm mỗi 10 giây:
 * 1. Ghi heartbeat & last_processed_block vào bảng worker_monitors (FR_W_014).
 * 2. Quét sự kiện Transfer(from, to, value) của MockUSDC trong các block mới.
 * 3. Đối chiếu địa chỉ nhận (to) với các ví HD đang Active trong bảng hd_wallets.
 * 4. Kiểm tra điều kiện: đúng hạn 15 phút (LATE_PAYMENT), đủ tiền (UNDERPAYMENT/OVERPAYMENT),
 *    trùng thanh toán (DUPLICATE_PAYMENT).
 * 5. Xác nhận 2 tầng (FR_W_006):
 *    - Đạt >= 2 confirmations: Mở khóa học tạm thời (access_status = 'Provisional', order = 'Confirming').
 *    - Đạt >= 40 confirmations: Chốt đơn (order = 'Paid', access_status = 'Active', wallet = 'Paid')
 *      để Auto-Sweep Worker tiến hành gom quỹ về Treasury Wallet.
 * 6. Chuyển các đơn quá hạn 15 phút chưa thanh toán sang Expired (FR_W_004).
 */
const { ethers } = require("ethers");
const pool = require("../config/db");
const {
  provider,
  usdcContract,
  ERC20_CONTRACT_ADDRESS,
  TOKEN_DECIMALS,
} = require("../config/blockchain");

const CONFIRMATIONS_PROVISIONAL = Number(process.env.CONFIRMATIONS_PROVISIONAL || 2);
const CONFIRMATIONS_FINAL = Number(process.env.CONFIRMATIONS_FINAL || 40);

let isRunning = false;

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
  } catch (err) {
    console.error("[EventWatcher] Failed to update monitor:", err.message);
  }
}

async function expireOverdueOrders() {
  // Chuyển các đơn Pending Payment quá hạn 15 phút sang Expired (FR_W_004)
  await pool.query(
    `UPDATE orders o
     JOIN hd_wallets w ON w.order_id = o.order_id
     SET o.order_status = 'Expired', w.wallet_status = 'Expired'
     WHERE o.order_status = 'Pending Payment'
       AND o.expires_at < NOW()
       AND w.wallet_status = 'Active'`
  );
}

async function processTransferLogs(fromBlock, toBlock) {
  if (fromBlock > toBlock) return;

  // Alchemy Free Tier giới hạn tối đa 10 blocks mỗi lần gọi eth_getLogs (queryFilter)
  // Nếu khoảng cách quá lớn (ví dụ dữ liệu mẫu cũ), chỉ quét tối đa 50 blocks gần nhất
  const startBlock = Math.max(fromBlock, toBlock - 49);
  for (let cur = startBlock; cur <= toBlock; cur += 10) {
    const chunkEnd = Math.min(cur + 9, toBlock);
    const logs = await usdcContract.queryFilter("Transfer", cur, chunkEnd);

    for (const log of logs) {
      const txHash = log.transactionHash;
      const fromAddr = log.args[0];
      const toAddr = log.args[1];
      const rawValue = log.args[2];
      const amountReceived = Number(ethers.formatUnits(rawValue, TOKEN_DECIMALS));
      const blockNumber = log.blockNumber;

      // Kiểm tra địa chỉ nhận có nằm trong bảng hd_wallets không
      const [wallets] = await pool.query(
        `SELECT w.*, o.order_status, o.expires_at, o.user_id
         FROM hd_wallets w
         JOIN orders o ON o.order_id = w.order_id
         WHERE LOWER(w.wallet_address) = LOWER(?)`,
        [toAddr]
      );
      if (!wallets.length) continue;

      const wallet = wallets[0];

      // Tránh ghi trùng cùng 1 tx_hash (UNIQUE(tx_hash))
      const [existingTx] = await pool.query(
        "SELECT tx_id FROM onchain_transactions WHERE tx_hash = ?",
        [txHash]
      );
      if (existingTx.length) continue;

      // Kiểm tra các điều kiện ngoại lệ (FR_W_005)
      let exceptionReason = null;
      if (wallet.wallet_status === "Paid" || wallet.wallet_status === "Swept") {
        exceptionReason = "DUPLICATE_PAYMENT";
      } else if (new Date() > new Date(wallet.expires_at) || wallet.order_status === "Expired") {
        exceptionReason = "LATE_PAYMENT";
      } else if (amountReceived + 1e-6 < Number(wallet.expected_amount)) {
        exceptionReason = "UNDERPAYMENT";
      } else if (amountReceived - 1e-6 > Number(wallet.expected_amount)) {
        exceptionReason = "OVERPAYMENT";
      }

      const txStatus = exceptionReason ? "Exception" : "Detected";

      await pool.query(
        `INSERT INTO onchain_transactions
         (wallet_id, tx_hash, from_address, to_address, token_contract, amount_received, block_number, confirmations, tx_status, exception_reason)
         VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
        [wallet.wallet_id, txHash, fromAddr, toAddr, ERC20_CONTRACT_ADDRESS, amountReceived, blockNumber, txStatus, exceptionReason]
      );

      if (exceptionReason) {
        await pool.query("UPDATE orders SET order_status = 'Payment Exception' WHERE order_id = ?", [wallet.order_id]);
        await pool.query(
          "INSERT INTO notifications (user_id, title, content, type) VALUES (?, ?, ?, 'Payment')",
          [wallet.user_id, "Payment Exception Detected", `Order #${wallet.order_id} flagged: ${exceptionReason} (${amountReceived} mUSDC).`]
        );
        console.log(`[EventWatcher] Exception ${exceptionReason} on wallet #${wallet.wallet_id} (${txHash})`);
      } else {
        console.log(`[EventWatcher] Detected valid payment ${amountReceived} mUSDC for order #${wallet.order_id} (${txHash})`);
      }
    }
  }
}

async function updateConfirmations(latestBlock) {
  // Cập nhật số block xác nhận cho các giao dịch đang Detected hoặc Confirming
  const [pendingTxs] = await pool.query(
    `SELECT t.*, w.order_id, o.user_id
     FROM onchain_transactions t
     JOIN hd_wallets w ON w.wallet_id = t.wallet_id
     JOIN orders o ON o.order_id = w.order_id
     WHERE t.tx_status IN ('Detected', 'Confirming')`
  );

  for (const tx of pendingTxs) {
    const confirmations = Math.max(0, latestBlock - Number(tx.block_number) + 1);

    // Tầng 2: Đạt >= 40 block xác nhận -> Finalized (Paid) -> Mở khóa Auto-Sweep
    if (confirmations >= CONFIRMATIONS_FINAL) {
      await pool.query(
        "UPDATE onchain_transactions SET confirmations = ?, tx_status = 'Confirmed' WHERE tx_id = ?",
        [confirmations, tx.tx_id]
      );
      await pool.query(
        "UPDATE orders SET order_status = 'Paid', paid_at = COALESCE(paid_at, NOW()) WHERE order_id = ?",
        [tx.order_id]
      );
      await pool.query(
        "UPDATE hd_wallets SET wallet_status = 'Paid' WHERE wallet_id = ?",
        [tx.wallet_id]
      );
      await pool.query(
        "UPDATE enrollments SET access_status = 'Active' WHERE order_id = ?",
        [tx.order_id]
      );
      await pool.query(
        "INSERT INTO notifications (user_id, title, content, type) VALUES (?, ?, ?, 'Payment')",
        [tx.user_id, "Payment Finalized (40 Blocks)", `Order #${tx.order_id} reached ${confirmations} confirmations. Certificate & full access enabled.`]
      );
      console.log(`[EventWatcher] Order #${tx.order_id} FINALIZED (${confirmations} blocks). Ready for Auto-Sweep.`);
    }
    // Tầng 1: Đạt >= 2 block xác nhận -> Mở khóa học ngay (Provisional)
    else if (confirmations >= CONFIRMATIONS_PROVISIONAL) {
      await pool.query(
        "UPDATE onchain_transactions SET confirmations = ?, tx_status = 'Confirming' WHERE tx_id = ?",
        [confirmations, tx.tx_id]
      );
      await pool.query(
        "UPDATE orders SET order_status = 'Confirming' WHERE order_id = ? AND order_status = 'Pending Payment'",
        [tx.order_id]
      );
      // Mở khóa học ngay lập tức cho các khóa trong đơn hàng
      const [items] = await pool.query("SELECT course_id FROM order_items WHERE order_id = ?", [tx.order_id]);
      for (const item of items) {
        await pool.query(
          `INSERT IGNORE INTO enrollments (user_id, course_id, order_id, access_status)
           VALUES (?, ?, ?, 'Provisional')`,
          [tx.user_id, item.course_id, tx.order_id]
        );
      }
    } else {
      await pool.query("UPDATE onchain_transactions SET confirmations = ? WHERE tx_id = ?", [confirmations, tx.tx_id]);
    }
  }
}

async function runWatcherTick() {
  if (isRunning) return;
  isRunning = true;
  try {
    const latestBlock = await provider.getBlockNumber();
    await updateMonitor("RPC_Node_Primary", "Online", latestBlock, null);

    const [monRows] = await pool.query(
      "SELECT last_processed_block FROM worker_monitors WHERE service_name = 'Event_Watcher'"
    );
    const lastBlock =
      monRows.length && monRows[0].last_processed_block
        ? Number(monRows[0].last_processed_block) + 1
        : Math.max(0, latestBlock - 20);

    await processTransferLogs(lastBlock, latestBlock);
    await updateConfirmations(latestBlock);
    await expireOverdueOrders();

    await updateMonitor("Event_Watcher", "Online", latestBlock, null);
  } catch (err) {
    console.error("[EventWatcher] Error:", err.message);
    await updateMonitor("Event_Watcher", "Error", null, err.message);
  } finally {
    isRunning = false;
  }
}

function startEventWatcher(intervalMs = 10000) {
  console.log(`[EventWatcher] Started (polling every ${intervalMs / 1000}s on ${process.env.NETWORK_NAME})`);
  runWatcherTick();
  setInterval(runWatcherTick, intervalMs);
}

module.exports = { startEventWatcher, runWatcherTick };
