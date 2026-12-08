require('dotenv').config();
const { HDNodeWallet } = require('ethers');
const {
  deriveDepositAddressFromXpub,
  deriveSweepSignerInMemory,
} = require('../services/hdWalletService');

const xpubNode = HDNodeWallet.fromExtendedKey(process.env.MASTER_XPUB.trim());
console.log('MASTER_XPUB depth:', xpubNode.depth);

for (let i = 0; i < 3; i++) {
  const fromXpub = deriveDepositAddressFromXpub(i);
  const fromMnemonic = deriveSweepSignerInMemory(i).address;
  const match = fromXpub.toLowerCase() === fromMnemonic.toLowerCase();
  console.log(`Index ${i}: xPub=${fromXpub} | Mnemonic=${fromMnemonic} | MATCH=${match}`);
  if (!match) {
    console.error('MISMATCH detected! Check MASTER_XPUB depth vs MASTER_MNEMONIC.');
    process.exit(1);
  }
}
console.log('All BIP44 HD Wallet derivation checks PASSED!');
