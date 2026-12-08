const path = require('path');
const { spawn } = require('child_process');
const { Wallet, parseEther } = require('ethers');
const { pool } = require('../config/db');
const { getNetworkConfig, getProvider } = require('../config/blockchain');

// Hardhat Local default Account #0 key (publicly known deterministic dev key only)
const HARDHAT_DEV_FUNDER_KEY =
  '0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80';

async function ensureTreasuryGasOnHardhat(provider) {
  try {
    const [rows] = await pool.query(
      'SELECT treasury_address FROM treasury_configs ORDER BY config_id DESC LIMIT 1'
    );
    const treasuryAddress =
      rows[0]?.treasury_address ||
      process.env.TREASURY_ADDRESS ||
      '0x86E0788724Ba9a28787f695cab68d8137DA427DD';
    if (!treasuryAddress) return;

    const bal = await provider.getBalance(treasuryAddress);
    if (bal < parseEther('0.2')) {
      const funder = new Wallet(HARDHAT_DEV_FUNDER_KEY, provider);
      const tx = await funder.sendTransaction({
        to: treasuryAddress,
        value: parseEther('1.0'),
      });
      await tx.wait(1);
      console.log('[Hardhat] Topped up 1.0 ETH gas to active Treasury:', treasuryAddress);
    }
  } catch (err) {
    console.warn('[Hardhat] Could not top up Treasury ETH:', err.message);
  }
}

let hardhatChild = null;

async function isRpcOnline(rpcUrl) {
  try {
    const res = await fetch(rpcUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', method: 'eth_blockNumber', params: [], id: 1 }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

async function waitForRpc(rpcUrl, timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (await isRpcOnline(rpcUrl)) return true;
    await new Promise((r) => setTimeout(r, 700));
  }
  return false;
}

function runDeployScript(contractsDir) {
  return new Promise((resolve) => {
    const cmd = process.platform === 'win32' ? 'npx.cmd' : 'npx';
    const deploy = spawn(cmd, ['hardhat', 'run', 'scripts/deploy.js', '--network', 'localhost'], {
      cwd: contractsDir,
      shell: true,
      stdio: 'pipe',
    });

    deploy.stdout.on('data', (d) => {
      const line = d.toString().trim();
      if (line) console.log(`[Hardhat Deploy] ${line}`);
    });
    deploy.stderr.on('data', (d) => {
      const line = d.toString().trim();
      if (line) console.warn(`[Hardhat Deploy] ${line}`);
    });
    deploy.on('close', (code) => {
      resolve(code === 0);
    });
  });
}

async function ensureHardhatLocalRunning() {
  if (process.env.AUTO_START_HARDHAT === 'false') {
    return;
  }

  const netCfg = getNetworkConfig('hardhat');
  const contractsDir = path.resolve(__dirname, '../../../contracts');

  let online = await isRpcOnline(netCfg.rpcUrl);
  if (!online) {
    console.log('[Hardhat] Local node not detected on :8545. Auto-starting npx hardhat node...');
    const cmd = process.platform === 'win32' ? 'npx.cmd' : 'npx';
    hardhatChild = spawn(cmd, ['hardhat', 'node'], {
      cwd: contractsDir,
      shell: true,
      stdio: 'ignore',
    });

    hardhatChild.on('exit', () => {
      hardhatChild = null;
    });

    online = await waitForRpc(netCfg.rpcUrl, 25000);
    if (!online) {
      console.warn('[Hardhat] Timed out waiting for Hardhat Local node on :8545.');
      return;
    }
    console.log('[Hardhat] Hardhat Local node is ONLINE at http://127.0.0.1:8545');
  } else {
    console.log('[Hardhat] Hardhat Local node already running at http://127.0.0.1:8545');
  }

  // Check if MockUSDC is already deployed; if not, auto-deploy + fund Gas Station 2.0 ETH
  try {
    const provider = getProvider('hardhat');
    const code = await provider.getCode(netCfg.tokens.USDC);
    if (!code || code === '0x') {
      console.log('[Hardhat] MockUSDC not deployed yet. Auto-running scripts/deploy.js...');
      const ok = await runDeployScript(contractsDir);
      if (ok) {
        console.log('[Hardhat] MockUSDC deployed & Gas Station funded with 2.0 ETH.');
      }
    } else {
      console.log('[Hardhat] MockUSDC already deployed at', netCfg.tokens.USDC);
    }
    await ensureTreasuryGasOnHardhat(provider);
  } catch (err) {
    console.warn('[Hardhat] Could not verify MockUSDC deployment:', err.message);
  }
}

function stopHardhatLocalIfSpawned() {
  if (hardhatChild) {
    try {
      hardhatChild.kill();
    } catch {
      // ignore
    }
    hardhatChild = null;
  }
}

module.exports = {
  ensureHardhatLocalRunning,
  stopHardhatLocalIfSpawned,
};
