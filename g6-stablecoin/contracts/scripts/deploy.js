const hre = require("hardhat");

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log("Deploying MockUSDC with account:", deployer.address);

  const MockUSDC = await hre.ethers.getContractFactory("MockUSDC");
  const usdc = await MockUSDC.deploy();
  await usdc.waitForDeployment();

  const contractAddress = await usdc.getAddress();
  console.log("MockUSDC deployed to:", contractAddress);

  // On Hardhat Local, automatically fund Gas Station with 2.0 test ETH
  if (hre.network.name === "localhost" || hre.network.name === "hardhat") {
    const gasStation = "0xD6bc035e668549baE8DB440745Ec8b170B74DE08";
    const tx = await deployer.sendTransaction({
      to: gasStation,
      value: hre.ethers.parseEther("2.0"),
    });
    await tx.wait();
    console.log("Funded 2.0 ETH to Gas Station:", gasStation);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
