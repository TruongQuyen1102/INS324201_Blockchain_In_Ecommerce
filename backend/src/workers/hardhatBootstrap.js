const path = require('path');
const { spawn } = require('child_process');
const { getNetworkConfig, getProvider } = require('../config/blockchain');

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
