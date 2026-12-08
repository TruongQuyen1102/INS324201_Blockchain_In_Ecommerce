/**
 * ============================================================================
 * BLOCKCHAIN & BIP44 HD WALLET MODULE (Sepolia Testnet / Hardhat Local)
 * ============================================================================
 * - Kết nối RPC (mặc định Sepolia Testnet qua Alchemy).
 * - Khởi tạo Contract MockUSDC (ERC-20, 6 decimals).
 * - Hàm deriveAddressFromXpub(index): Chỉ dùng MASTER_XPUB để sinh địa chỉ
 *   nhận tiền công khai cho từng đơn hàng (không chạm vào Private Key).
 * - Hàm deriveWalletFromMnemonic(index): Chỉ dùng trong RAM của Auto-Sweep
 *   Worker để ký giao dịch gom tiền về Treasury Wallet.
 */
const { ethers } = require("ethers");

const RPC_URL = process.env.RPC_URL;
const provider = new ethers.JsonRpcProvider(RPC_URL);

// ABI tối thiểu cho chuẩn ERC-20 (balanceOf, transfer, decimals, Transfer event)
const ERC20_ABI = [
  "function balanceOf(address owner) view returns (uint256)",
  "function transfer(address to, uint256 amount) returns (bool)",
  "function decimals() view returns (uint8)",
  "function symbol() view returns (string)",
  "event Transfer(address indexed from, address indexed to, uint256 value)",
];

const ERC20_CONTRACT_ADDRESS = process.env.ERC20_CONTRACT_ADDRESS;
const TOKEN_DECIMALS = Number(process.env.TOKEN_DECIMALS || 6);

const usdcContract = new ethers.Contract(ERC20_CONTRACT_ADDRESS, ERC20_ABI, provider);

// Ví Gas Station dùng để bơm ETH phí gas vào các ví đơn hàng trước khi Sweep
const gasStationWallet = new ethers.Wallet(process.env.GAS_STATION_PRIVATE_KEY, provider);

/**
 * Suy diễn địa chỉ ví nhận tiền duy nhất cho đơn hàng từ MASTER_XPUB.
 * Path chuẩn BIP44 Ethereum: m/44'/60'/0'/0/{index}
 */
function deriveAddressFromXpub(derivationIndex) {
  const accountNode = ethers.HDNodeWallet.fromExtendedKey(process.env.MASTER_XPUB);
  const childNode = accountNode.deriveChild(Number(derivationIndex));
  return childNode.address;
}

/**
 * Tái tạo Wallet (có Private Key) CHỈ TRONG RAM khi Auto-Sweep Worker cần ký giao dịch.
 * Tuyệt đối không lưu Private Key này vào Database.
 */
function deriveWalletFromMnemonic(derivationIndex) {
  const path = `m/44'/60'/0'/0/${Number(derivationIndex)}`;
  const hdWallet = ethers.HDNodeWallet.fromPhrase(process.env.MASTER_MNEMONIC, "", path);
  return hdWallet.connect(provider);
}

module.exports = {
  provider,
  usdcContract,
  ERC20_ABI,
  ERC20_CONTRACT_ADDRESS,
  TOKEN_DECIMALS,
  gasStationWallet,
  deriveAddressFromXpub,
  deriveWalletFromMnemonic,
};
