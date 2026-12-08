const { JsonRpcProvider } = require('ethers');

const ERC20_ABI = [
  'event Transfer(address indexed from, address indexed to, uint256 value)',
  'function transfer(address to, uint256 value) returns (bool)',
  'function balanceOf(address owner) view returns (uint256)',
  'function decimals() view returns (uint8)',
  'function symbol() view returns (string)',
];

const NETWORKS = {
  hardhat: {
    key: 'hardhat',
    label: 'Hardhat Local',
    chainId: 31337,
    rpcUrl: process.env.HARDHAT_RPC_URL || 'http://127.0.0.1:8545',
    tokens: {
      USDC: process.env.HARDHAT_USDC_ADDRESS || '0x5FbDB2315678afecb367f032d93F642f64180aa3',
      USDT: process.env.HARDHAT_USDT_ADDRESS || '0x5FbDB2315678afecb367f032d93F642f64180aa3',
    },
    decimals: 6,
  },
  sepolia: {
    key: 'sepolia',
    label: 'Ethereum Sepolia',
    chainId: 11155111,
    rpcUrl: process.env.SEPOLIA_RPC_URL || 'https://rpc.sepolia.org',
    tokens: {
      USDC: process.env.SEPOLIA_USDC_ADDRESS || '0x88A4834b08A77acB3e94b180a01b7a19f575bd10',
      USDT: process.env.SEPOLIA_USDT_ADDRESS || '0xaA8E23Fb1079EA71e0a56F48a2aA51851D8433D0',
    },
    decimals: 6,
  },
};

function getActiveNetworkKey() {
  const envNet = (process.env.BLOCKCHAIN_NETWORK || 'hardhat').toLowerCase();
  return envNet === 'sepolia' ? 'sepolia' : 'hardhat';
}

function getNetworkConfig(networkKey) {
  const key = (networkKey || getActiveNetworkKey()).toLowerCase();
  return key.includes('sepolia') ? NETWORKS.sepolia : NETWORKS.hardhat;
}

const providerCache = {};

function getProvider(networkKey) {
  const cfg = getNetworkConfig(networkKey);
  if (!providerCache[cfg.key]) {
    providerCache[cfg.key] = new JsonRpcProvider(cfg.rpcUrl, cfg.chainId, {
      staticNetwork: true,
    });
  }
  return providerCache[cfg.key];
}

const RULES = {
  PROVISIONAL_CONFIRMATIONS: Number(process.env.PROVISIONAL_CONFIRMATIONS || 2),
  FINALITY_CONFIRMATIONS: Number(process.env.FINALITY_CONFIRMATIONS || 40),
  PAYMENT_WINDOW_MINUTES: Number(process.env.PAYMENT_WINDOW_MINUTES || 15),
};

module.exports = {
  ERC20_ABI,
  NETWORKS,
  RULES,
  getActiveNetworkKey,
  getNetworkConfig,
  getProvider,
};
