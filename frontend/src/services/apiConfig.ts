// ============================================================================
// Centralized API & Blockchain Configuration
// Switch USE_MOCK_API to false once the Node.js + MySQL backend is live
// ============================================================================

export const API_CONFIG = {
  USE_MOCK_API: import.meta.env.VITE_USE_MOCK_API === 'true',
  BASE_URL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000/api',
};

export interface SupportedNetworkConfig {
  id: 'sepolia' | 'hardhat';
  name: string;
  shortName: string;
  chainId: number;
  chainIdHex: string;
  rpcUrl: string;
  explorerUrl: string;
  contracts: {
    USDC: string;
    USDT: string;
  };
  decimals: number;
}

// Contract addresses directly from Group6_Huong_Dan_Deploy_va_Demo.docx
export const BLOCKCHAIN_NETWORKS: Record<'sepolia' | 'hardhat', SupportedNetworkConfig> = {
  sepolia: {
    id: 'sepolia',
    name: 'Ethereum Sepolia (Testnet)',
    shortName: 'Ethereum Sepolia',
    chainId: 11155111,
    chainIdHex: '0xaa36a7',
    rpcUrl: 'https://rpc.sepolia.org',
    explorerUrl: 'https://sepolia.etherscan.io',
    contracts: {
      // Group 6 deployed MockUSDC on Sepolia
      USDC: '0x88A4834b08A77acB3e94b180a01b7a19f575bd10',
      // Sepolia test USDT (or same MockERC20 for demo)
      USDT: '0xaA8E23Fb1079EA71e0a56F48a2aA51851D8433D0',
    },
    decimals: 6,
  },
  hardhat: {
    id: 'hardhat',
    name: 'Hardhat Local (Chain 31337)',
    shortName: 'Hardhat Local',
    chainId: 31337,
    chainIdHex: '0x7a69',
    rpcUrl: 'http://127.0.0.1:8545',
    explorerUrl: 'https://sepolia.etherscan.io',
    contracts: {
      // Group 6 deployed MockUSDC on Hardhat Local
      USDC: '0x5FbDB2315678afecb367f032d93F642f64180aa3',
      USDT: '0x5FbDB2315678afecb367f032d93F642f64180aa3',
    },
    decimals: 6,
  },
};

export const CONFIRMATION_THRESHOLDS = {
  PROVISIONAL: 2,
  FINALITY: 40,
  PAYMENT_WINDOW_MINUTES: 15,
};
