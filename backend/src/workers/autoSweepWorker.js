const { Contract, Wallet, formatEther, formatUnits } = require('ethers');
const { pool } = require('../config/db');
const { ERC20_ABI, getNetworkConfig, getProvider } = require('../config/blockchain');
const { deriveSweepSignerInMemory } = require('../services/hdWalletService');

async function getActiveTreasuryConfig() {
  const [rows] = await pool.query(
    'SELECT * FROM treasury_configs ORDER BY config_id DESC LIMIT 1'
  );
  return {
    treasury_address: rows[0]?.treasury_address || process.env.TREASURY_ADDRESS,
    gas_station_address: rows[0]?.gas_station_address || process.env.GAS_STATION_ADDRESS,
    low_gas_threshold_eth: Number(rows[0]?.low_gas_threshold_eth || 0.05),
  };
}

async function updateWorkerHeartbeat(serviceName, status, blockNumber = null, errorMessage = null) {
  try {
    await pool.query(
      `INSERT INTO worker_monitors (service_name, status, last_heartbeat, last_processed_block, error_message)
       VALUES (?, ?, NOW(), ?, ?)
       ON DUPLICATE KEY UPDATE
         status = VALUES(status),
         last_heartbeat = NOW(),
         last_processed_block = COALESCE(VALUES(last_processed_block), last_processed_block),
         error_message = VALUES(error_message)`,
      [serviceName, status, blockNumber, errorMessage]
    );
  } catch {
    // ignore heartbeat write issues
  }
}

/**
 * FR_W_008..011:
 * Step 1: Estimate ERC-20 transfer gas & fund ETH from Gas Station to order HD wallet (Pending_Gas)
 * Step 2: Derive order wallet signer in RAM -> sweep 100% Stablecoin to Enterprise Treasury (Sweeping -> Completed)
 */
async function triggerAutoSweepForWallet(walletId, triggeredBy = null) {
  const [wRows] = await pool.query('SELECT * FROM hd_wallets WHERE wallet_id = ? LIMIT 1', [
    walletId,
  ]);
  if (wRows.length === 0) return { skipped: true, reason: 'Wallet not found' };

  const walletRow = wRows[0];
  if (walletRow.wallet_status === 'Swept') {
    return { skipped: true, reason: 'Wallet already swept' };
  }

  const treasuryCfg = await getActiveTreasuryConfig();
  const netCfg = getNetworkConfig(walletRow.network);
  const provider = getProvider(netCfg.key);
  const tokenAddress = netCfg.tokens[walletRow.token_symbol] || netCfg.tokens.USDC;

  // Insert initial sweep log
  const [logRes] = await pool.query(
    `INSERT INTO sweep_logs (wallet_id, triggered_by, sweep_type, destination_address, sweep_status)
     VALUES (?, ?, ?, ?, 'Pending_Gas')`,
    [
      walletRow.wallet_id,
      triggeredBy,
      triggeredBy ? 'Manual' : 'Auto',
      treasuryCfg.treasury_address,
    ]
  );
  const sweepId = logRes.insertId;

  try {
    const gasKey = (process.env.GAS_STATION_PRIVATE_KEY || '').trim();
    if (!gasKey) throw new Error('GAS_STATION_PRIVATE_KEY not configured.');

    const gasStationSigner = new Wallet(gasKey, provider);
    const gasBalanceWei = await provider.getBalance(gasStationSigner.address);
    const gasBalanceEth = Number(formatEther(gasBalanceWei));

    // FR_W_013: Alert Technicians if Gas Station ETH is below threshold
    if (gasBalanceEth < treasuryCfg.low_gas_threshold_eth) {
      const [techUsers] = await pool.query(
        "SELECT user_id FROM users WHERE role = 'Technician' AND is_active = 1"
      );
      for (const t of techUsers) {
        await pool.query(
          `INSERT INTO notifications (user_id, title, content, type, is_read)
           VALUES (?, 'Low Gas Station ETH', ?, 'System_Alert', 0)`,
          [
            t.user_id,
            `Gas Station balance (${gasBalanceEth.toFixed(4)} ETH) dropped below threshold (${treasuryCfg.low_gas_threshold_eth} ETH).`,
          ]
        );
      }
      throw new Error(`Gas Station ETH below threshold (${gasBalanceEth.toFixed(4)} ETH).`);
    }

    // Derive child signer strictly in memory
    const orderSigner = deriveSweepSignerInMemory(walletRow.derivation_index, provider);
    const contractCode = await provider.getCode(tokenAddress);
    if (!contractCode || contractCode === '0x') {
      await pool.query('DELETE FROM sweep_logs WHERE sweep_id = ?', [sweepId]);
      await updateWorkerHeartbeat('Auto_Sweep_Worker', 'Online', null, null);
      return {
        ok: false,
        skipped: true,
        error: `Token contract ${tokenAddress} is not deployed on ${netCfg.label} (Hardhat node restarted or wrong network).`,
      };
    }

    const tokenContract = new Contract(tokenAddress, ERC20_ABI, orderSigner);

    const tokenBalance = await tokenContract.balanceOf(orderSigner.address);
    if (tokenBalance <= 0n) {
      // No on-chain balance (dummy seed wallet or Hardhat restarted after simulation):
      // Do not mark the whole Auto_Sweep_Worker as Error; clean up pending log & report clearly.
      await pool.query('DELETE FROM sweep_logs WHERE sweep_id = ?', [sweepId]);
      await updateWorkerHeartbeat('Auto_Sweep_Worker', 'Online', null, null);
      return {
        ok: false,
        skipped: true,
        error: 'No on-chain ERC-20 token balance found on this order wallet (seed or pre-restart local order).',
      };
    }

    // Step 1: Estimate gas and fund ETH from Gas Station
    const feeData = await provider.getFeeData();
    const gasPrice = feeData.maxFeePerGas || feeData.gasPrice || 20000000000n;
    const estimatedGasLimit = 100000n;
    const requiredEthWei = (estimatedGasLimit * gasPrice * 200n) / 100n; // 2x buffer for Sepolia fee fluctuations

    const currentOrderEth = await provider.getBalance(orderSigner.address);
    let gasTxHash = null;
    let gasFundedEth = 0;

    if (currentOrderEth < requiredEthWei) {
      const topUpWei = requiredEthWei - currentOrderEth;
      const gasTx = await gasStationSigner.sendTransaction({
        to: orderSigner.address,
        value: topUpWei,
      });
      await gasTx.wait(1);
      gasTxHash = gasTx.hash;
      gasFundedEth = Number(formatEther(topUpWei));
    }

    await pool.query(
      `UPDATE sweep_logs
       SET gas_tx_hash = ?, gas_funded_eth = ?, sweep_status = 'Sweeping'
       WHERE sweep_id = ?`,
      [gasTxHash, gasFundedEth, sweepId]
    );

    // Step 2: Sweep 100% ERC-20 balance to Enterprise Treasury
    const sweepTx = await tokenContract.transfer(treasuryCfg.treasury_address, tokenBalance);
    await sweepTx.wait(1);

    const amountSwept = Number(formatUnits(tokenBalance, netCfg.decimals));
    await pool.query(
      `UPDATE sweep_logs
       SET sweep_tx_hash = ?, amount_swept = ?, sweep_status = 'Completed', completed_at = NOW()
       WHERE sweep_id = ?`,
      [sweepTx.hash, amountSwept, sweepId]
    );
    await pool.query("UPDATE hd_wallets SET wallet_status = 'Swept' WHERE wallet_id = ?", [
      walletRow.wallet_id,
    ]);

    await updateWorkerHeartbeat('Auto_Sweep_Worker', 'Online');
    return { ok: true, sweepId, gasTxHash, sweepTxHash: sweepTx.hash, amountSwept };
  } catch (err) {
    await pool.query(
      "UPDATE sweep_logs SET sweep_status = 'Failed', error_message = ? WHERE sweep_id = ?",
      [err.message?.slice(0, 500) || 'Auto-sweep error', sweepId]
    );
    await updateWorkerHeartbeat('Auto_Sweep_Worker', 'Error', null, err.message);
    return { ok: false, sweepId, error: err.message };
  }
}

async function runAutoSweepCycle() {
  try {
    // Only auto-sweep real BIP44 wallets derived from MASTER_XPUB (skip dummy SQL seed indices < 10)
    const [paidWallets] = await pool.query(
      `SELECT hw.wallet_id
       FROM hd_wallets hw
       JOIN orders o ON o.order_id = hw.order_id
       WHERE hw.wallet_status = 'Paid'
         AND o.order_status = 'Paid'
         AND hw.derivation_index >= 10
       LIMIT 5`
    );
    if (paidWallets.length === 0) {
      await updateWorkerHeartbeat('Auto_Sweep_Worker', 'Online', null, null);
      return;
    }
    for (const w of paidWallets) {
      await triggerAutoSweepForWallet(w.wallet_id);
    }
  } catch (err) {
    console.warn('[Auto-Sweep Worker] Cycle warning:', err.message);
  }
}

module.exports = {
  getActiveTreasuryConfig,
  triggerAutoSweepForWallet,
  runAutoSweepCycle,
};
