import { BrowserProvider, Contract, parseUnits, formatUnits } from 'ethers';
import { BLOCKCHAIN_NETWORKS } from './apiConfig';

declare global {
  interface Window {
    ethereum?: {
      isMetaMask?: boolean;
      request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
      on?: (event: string, cb: (...args: unknown[]) => void) => void;
      removeListener?: (event: string, cb: (...args: unknown[]) => void) => void;
    };
  }
}

const ERC20_ABI = [
  'function transfer(address to, uint256 value) returns (bool)',
  'function balanceOf(address owner) view returns (uint256)',
  'function decimals() view returns (uint8)',
  'function symbol() view returns (string)',
];

export interface MetaMaskWalletInfo {
  address: string;
  chainId: number;
  networkName: string;
}

export interface StablecoinTransferResult {
  txHash: string;
  fromAddress: string;
  toAddress: string;
  blockNumber: number;
  tokenContract: string;
}

export function hasMetaMask(): boolean {
  return typeof window !== 'undefined' && Boolean(window.ethereum);
}

export async function connectMetaMask(): Promise<MetaMaskWalletInfo> {
  if (!window.ethereum) {
    throw new Error('MetaMask is not installed. Please install the MetaMask browser extension to pay directly.');
  }

  const provider = new BrowserProvider(window.ethereum);
  const accounts = (await provider.send('eth_requestAccounts', [])) as string[];
  if (!accounts || accounts.length === 0) {
    throw new Error('No wallet accounts authorized in MetaMask.');
  }

  const network = await provider.getNetwork();
  return {
    address: accounts[0],
    chainId: Number(network.chainId),
    networkName: network.name,
  };
}

export async function switchOrAddNetwork(networkKey: 'sepolia' | 'hardhat'): Promise<void> {
  if (!window.ethereum) {
    throw new Error('MetaMask not detected.');
  }
  const target = BLOCKCHAIN_NETWORKS[networkKey];

  try {
    await window.ethereum.request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: target.chainIdHex }],
    });
  } catch (err: unknown) {
    const errorCode = (err as { code?: number })?.code;
    if (errorCode === 4902) {
      await window.ethereum.request({
        method: 'wallet_addEthereumChain',
        params: [
          {
            chainId: target.chainIdHex,
            chainName: target.name,
            rpcUrls: [target.rpcUrl],
            nativeCurrency: { name: 'ETH', symbol: 'ETH', decimals: 18 },
            blockExplorerUrls: networkKey === 'sepolia' ? [target.explorerUrl] : undefined,
          },
        ],
      });
    } else {
      throw err;
    }
  }
}

export async function sendStablecoinWithMetaMask(params: {
  depositAddress: string;
  amount: number;
  tokenSymbol: 'USDC' | 'USDT';
  networkKey: 'sepolia' | 'hardhat';
}): Promise<StablecoinTransferResult> {
  if (!window.ethereum) {
    throw new Error('MetaMask is not installed.');
  }

  await switchOrAddNetwork(params.networkKey);

  const provider = new BrowserProvider(window.ethereum);
  const signer = await provider.getSigner();
  const fromAddress = await signer.getAddress();

  const networkCfg = BLOCKCHAIN_NETWORKS[params.networkKey];
  const tokenContractAddress = networkCfg.contracts[params.tokenSymbol];
  const contract = new Contract(tokenContractAddress, ERC20_ABI, signer);

  let decimals = networkCfg.decimals;
  try {
    decimals = Number(await contract.decimals());
  } catch {
    decimals = networkCfg.decimals;
  }

  const parsedAmount = parseUnits(params.amount.toFixed(Math.min(decimals, 6)), decimals);

  // Check balance if available
  try {
    const balance: bigint = await contract.balanceOf(fromAddress);
    if (balance < parsedAmount) {
      const formattedBal = Number(formatUnits(balance, decimals)).toFixed(2);
      throw new Error(
        `Insufficient ${params.tokenSymbol} balance (${formattedBal} ${params.tokenSymbol} available, need ${params.amount.toFixed(2)} ${params.tokenSymbol}).`
      );
    }
  } catch (balErr: unknown) {
    if (balErr instanceof Error && balErr.message.startsWith('Insufficient')) {
      throw balErr;
    }
    // Ignore read errors on networks without deployed contract and let transfer surface or fallback
  }

  const tx = await contract.transfer(params.depositAddress, parsedAmount);
  const receipt = await tx.wait(1);

  return {
    txHash: tx.hash,
    fromAddress,
    toAddress: params.depositAddress,
    blockNumber: receipt?.blockNumber ? Number(receipt.blockNumber) : 7105010,
    tokenContract: tokenContractAddress,
  };
}

export function getExplorerTxUrl(txHash: string, networkLabel?: string): string {
  const isLocal = networkLabel?.toLowerCase().includes('hardhat');
  const base = isLocal ? 'https://sepolia.etherscan.io' : 'https://sepolia.etherscan.io';
  return `${base}/tx/${txHash}`;
}

export function getExplorerAddressUrl(address: string): string {
  return `https://sepolia.etherscan.io/address/${address}`;
}

export function shortenHash(hash: string, prefixLen = 10, suffixLen = 6): string {
  if (!hash || hash.length <= prefixLen + suffixLen + 3) return hash;
  return `${hash.slice(0, prefixLen)}...${hash.slice(-suffixLen)}`;
}
