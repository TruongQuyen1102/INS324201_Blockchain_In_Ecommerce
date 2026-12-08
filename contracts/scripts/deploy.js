const hre = require('hardhat');

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log('Deploying MockUSDC with Account #0:', deployer.address);

  const MockUSDC = await hre.ethers.getContractFactory('MockUSDC');
  const usdc = await MockUSDC.deploy();
  await usdc.waitForDeployment();

  const usdcAddress = await usdc.getAddress();
  console.log('MockUSDC deployed to:', usdcAddress);

  // Fund 2.0 ETH into Group 6 Gas Station Wallet for Auto-Sweeping
  const gasStationAddress = '0xD6bc035e668549baE8DB440745Ec8b170B74DE08';
  const tx = await deployer.sendTransaction({
    to: gasStationAddress,
    value: hre.ethers.parseEther('2.0'),
  });
  await tx.wait(1);
  console.log('Funded 2.0 ETH to Gas Station:', gasStationAddress);

  // Also fund 1.0 ETH to Enterprise Treasury for local MetaMask Refund tests
  const treasuryAddress =
    process.env.TREASURY_ADDRESS || '0x86E0788724Ba9a28787f695cab68d8137DA427DD';
  if (treasuryAddress && treasuryAddress.toLowerCase() !== gasStationAddress.toLowerCase()) {
    const treasuryTx = await deployer.sendTransaction({
      to: treasuryAddress,
      value: hre.ethers.parseEther('1.0'),
    });
    await treasuryTx.wait(1);
    console.log('Funded 1.0 ETH to Treasury:', treasuryAddress);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
