const { HDNodeWallet, Mnemonic } = require('ethers');

/**
 * FR_W_001 & FR_W_002:
 * Derive a unique 42-char Ethereum deposit address (m/44'/60'/0'/0/i)
 * using ONLY the account-level MASTER_XPUB (never touches private keys or DB secrets).
 *
 * Notice:
 * - If MASTER_XPUB is at depth 3 (m/44'/60'/0'), derivePath("0/i") yields m/44'/60'/0'/0/i.
 * - If MASTER_XPUB is at depth 4 (m/44'/60'/0'/0), deriveChild(i) yields m/44'/60'/0'/0/i.
 */
function deriveDepositAddressFromXpub(derivationIndex) {
  const xpub = (process.env.MASTER_XPUB || '').trim();
  if (!xpub) {
    throw new Error('MASTER_XPUB is not configured in backend/.env');
  }

  const index = Number(derivationIndex);
  if (!Number.isInteger(index) || index < 0) {
    throw new Error(`Invalid BIP44 derivation_index: ${derivationIndex}`);
  }

  const node = HDNodeWallet.fromExtendedKey(xpub);
  const child = node.depth === 4 ? node.deriveChild(index) : node.derivePath(`0/${index}`);
  return child.address;
}

/**
 * FR_W_009 / FR_W_010:
 * Derive the signing HDNodeWallet ONLY IN RAM for Auto-Sweeping from MASTER_MNEMONIC.
 * Never persist privateKey or mnemonic in MySQL or logs.
 */
function deriveSweepSignerInMemory(derivationIndex, provider) {
  const phrase = (process.env.MASTER_MNEMONIC || '').trim();
  if (!phrase) {
    throw new Error('MASTER_MNEMONIC is not configured in backend/.env');
  }

  const index = Number(derivationIndex);
  const mnemonic = Mnemonic.fromPhrase(phrase);
  const wallet = HDNodeWallet.fromMnemonic(mnemonic, `m/44'/60'/0'/0/${index}`);
  return provider ? wallet.connect(provider) : wallet;
}

module.exports = {
  deriveDepositAddressFromXpub,
  deriveSweepSignerInMemory,
};
