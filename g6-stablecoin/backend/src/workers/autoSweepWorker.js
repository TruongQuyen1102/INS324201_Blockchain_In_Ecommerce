/**
 * ============================================================================
 * AUTO-SWEEP WORKER (FR_W_008 - FR_W_013, FR_T_011)
 * ============================================================================
 * Nhiệm vụ gom quỹ tự động mỗi 15 giây:
 * 1. Kiểm tra số dư ETH của Gas Station Wallet so với low_gas_threshold_eth;
 *    nếu thấp hơn -> tạo System_Alert cho Technician (FR_W_013).
 * 2. Tìm các ví đơn hàng có wallet_status = 'Paid' (đã đủ 40 blocks).
 * 3. Bước 1 (Pending_Gas): Ước lượng phí Gas cho lệnh ERC-20 transfer + 20% buffer,
 *    bơm ETH từ Gas Station vào ví đơn hàng và ghi gas_tx_hash vào sweep_logs.
 * 4. Bước 2 (Sweeping -> Completed): Suy diễn Private Key ví đơn hàng TRONG RAM
 *    từ MASTER_MNEMONIC + derivation_index, chuyển 100% số dư MockUSDC về
 *    treasury_address đang cấu hình, ghi sweep_tx_hash và cập nhật wallet = 'Swept'.
 */
const { ethers } = require("ethers");
const pool = require("../config/db");
const {
  provider,
  usdcContract,
  ERC20_CONTRACT_ADDRESS,
  ERC20_ABI,
  TOKEN_DECIMALS,
  gasStationWallet,
  deriveWalletFromMnemonic,
} = require("../config/blockchain");

let isSweeping = false;

async function getActiveTreasuryConfig() {
  const [rows] = await pool.query(
    "SELECT * FROM treasury_configs ORDER BY config_id DESC LIMIT 1"
  );
  if (rows.length) return rows[0];
  return {
    treasury_address: process.env.TREASURY_ADDRESS,
    gas_station_address: process.env.GAS_STATION_ADDRESS,
    low_gas_threshold_eth: 0.05,
  };
}

async function checkGasStationBalance(config) {
  const balanceWei = await provider.getBalance(gasStationWallet.address);
  const balanceEth = Number(ethers.formatEther(balanceWei));
  const threshold = Number(config.low_gas_threshold_eth || 0.05);

  if (balanceEth < threshold) {
    // Gửi cảnh báo cho Technician nếu chưa có cảnh báo chưa đọc gần đây
    const [techs] = await pool.query("SELECT user_id FROM users WHERE role = 'Technician' AND is_active = TRUE");
    for (const tech of techs) {
      const [recent] = await pool.query(
        `SELECT notification_id FROM notifications
         WHERE user_id = ? AND type = 'System_Alert' AND title = 'Low Gas Station ETH' AND is_read = FALSE`,
        [tech.user_id]
      );
      if (!recent.length) {
        await pool.query(
          "INSERT INTO notifications (user_id, title, content, type) VALUES (?, 'Low Gas Station ETH', ?, 'System_Alert')",
          [tech.user_id, `Gas Station (${gasStationWallet.address}) balance is ${balanceEth.toFixed(5)} ETH (< ${threshold} ETH).`]
        );
      }
    }
  }
  return balanceEth;
}

/**
 * Thực thi gom quỹ 2 bước cho 1 ví đơn hàng cụ thể (dùng cho cả Auto & Manual Sweep).
 */
async function sweepSingleWallet(wallet, sweepType = "Auto", triggeredBy = null) {
  const config = await getActiveTreasuryConfig();
  const destination = config.treasury_address;

  const [insertRes] = await pool.query(
    `INSERT INTO sweep_logs (wallet_id, triggered_by, sweep_type, destination_address, sweep_status)
     VALUES (?, ?, ?, ?, 'Pending_Gas')`,
    [wallet.wallet_id, triggeredBy, sweepType, destination]
  );
  const sweepId = insertRes.insertId;

  try {
    // Kiểm tra số dư Stablecoin thực tế trên ví đơn hàng
    const tokenBalance = await usdcContract.balanceOf(wallet.wallet_address);
    if (tokenBalance <= 0n) {
      await pool.query("UPDATE hd_wallets SET wallet_status = 'Swept' WHERE wallet_id = ?", [wallet.wallet_id]);
      await pool.query(
        "UPDATE sweep_logs SET sweep_status = 'Completed', amount_swept = 0, completed_at = NOW() WHERE sweep_id = ?",
        [sweepId]
      );
      return { sweepId, status: "Completed", note: "Zero balance" };
    }

    // Bước 1: Ước lượng phí Gas & Bơm ETH từ Gas Station
    const feeData = await provider.getFeeData();
    const gasPrice = feeData.gasPrice || ethers.parseUnits("20", "gwei");
    const estimatedGasLimit = 70000n; // Chuẩn an toàn cho ERC-20 transfer
    const requiredEthWei = (estimatedGasLimit * gasPrice * 120n) / 100n; // +20% buffer

    const currentEthWei = await provider.getBalance(wallet.wallet_address);
    let gasTxHash = null;
    let gasFundedEth = 0;

    if (currentEthWei < requiredEthWei) {
      const topUpWei = requiredEthWei - currentEthWei;
      gasFundedEth = Number(ethers.formatEther(topUpWei));
      const gasTx = await gasStationWallet.sendTransaction({
        to: wallet.wallet_address,
        value: topUpWei,
      });
      gasTxHash = gasTx.hash;
      await pool.query(
        "UPDATE sweep_logs SET gas_tx_hash = ?, gas_funded_eth = ? WHERE sweep_id = ?",
        [gasTxHash, gasFundedEth, sweepId]
      );
      await gasTx.wait(1);
    }

    // Bước 2: Tái tạo Private Key trong RAM -> Chuyển 100% Stablecoin về Treasury Wallet
    await pool.query("UPDATE sweep_logs SET sweep_status = 'Sweeping' WHERE sweep_id = ?", [sweepId]);

    const orderSigner = deriveWalletFromMnemonic(wallet.derivation_index);
    const tokenWithSigner = new ethers.Contract(ERC20_CONTRACT_ADDRESS, ERC20_ABI, orderSigner);
    const sweepTx = await tokenWithSigner.transfer(destination, tokenBalance);
    await pool.query("UPDATE sweep_logs SET sweep_tx_hash = ? WHERE sweep_id = ?", [sweepTx.hash, sweepId]);
    await sweepTx.wait(1);

    const amountSwept = Number(ethers.formatUnits(tokenBalance, TOKEN_DECIMALS));
    await pool.query(
      "UPDATE sweep_logs SET sweep_status = 'Completed', amount_swept = ?, completed_at = NOW() WHERE sweep_id = ?",
      [amountSwept, sweepId]
    );
    await pool.query("UPDATE hd_wallets SET wallet_status = 'Swept' WHERE wallet_id = ?", [wallet.wallet_id]);

    console.log(`[AutoSweep] Swept ${amountSwept} mUSDC from wallet #${wallet.wallet_id} -> ${destination} (${sweepTx.hash})`);
    return { sweepId, status: "Completed", gasTxHash, sweepTxHash: sweepTx.hash, amountSwept };
  } catch (err) {
    console.error(`[AutoSweep] Failed on wallet #${wallet.wallet_id}:`, err.message);
    await pool.query(
      "UPDATE sweep_logs SET sweep_status = 'Failed', error_message = ?, completed_at = NOW() WHERE sweep_id = ?",
      [err.message, sweepId]
    );
    throw err;
  }
}

async function runAutoSweepTick() {
  if (isSweeping) return;
  isSweeping = true;
  try {
    const config = await getActiveTreasuryConfig();
    await checkGasStationBalance(config);

    // Chỉ gom các ví thực sự sinh ra từ hệ thống (index >= 10 hoặc có số dư thật trên chain)
    const [paidWallets] = await pool.query(
      `SELECT * FROM hd_wallets WHERE wallet_status = 'Paid' AND derivation_index >= 10`
    );

    for (const w of paidWallets) {
      await sweepSingleWallet(w, "Auto", null);
    }

    await pool.query(
      `INSERT INTO worker_monitors (service_name, status, last_heartbeat, error_message)
       VALUES ('Auto_Sweep_Worker', 'Online', NOW(), NULL)
       ON DUPLICATE KEY UPDATE status = 'Online', last_heartbeat = NOW(), error_message = NULL`
    );
  } catch (err) {
    console.error("[AutoSweep] Tick error:", err.message);
    try {
      await pool.query(
        `INSERT INTO worker_monitors (service_name, status, last_heartbeat, error_message)
         VALUES ('Auto_Sweep_Worker', 'Error', NOW(), ?)
         ON DUPLICATE KEY UPDATE status = 'Error', last_heartbeat = NOW(), error_message = ?`,
        [err.message, err.message]
      );
    } catch (_) {
      // Ignore DB logging error if MySQL is temporarily unavailable
    }
  } finally {
    isSweeping = false;
  }
}

function startAutoSweepWorker(intervalMs = 15000) {
  console.log(`[AutoSweep] Started (checking every ${intervalMs / 1000}s)`);
  setTimeout(runAutoSweepTick, 3000);
  setInterval(runAutoSweepTick, intervalMs);
}

module.exports = { startAutoSweepWorker, sweepSingleWallet, getActiveTreasuryConfig };
