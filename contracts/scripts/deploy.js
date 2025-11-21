const hre = require("hardhat");

async function main() {
  console.log("Deploying Survey Clash contracts to Celo...");

  // cUSD token address on Celo mainnet and Alfajores testnet
  const CUSD_MAINNET = "0x765DE816845861e75A25fCA122bb6898B8B1282a";
  const CUSD_ALFAJORES = "0x874069Fa1Eb16D44d622F2e0Ca25eeA172369bC1";
  
  const network = hre.network.name;
  const cUSDAddress = network === "celo" ? CUSD_MAINNET : CUSD_ALFAJORES;
  
  console.log(`Network: ${network}`);
  console.log(`cUSD Address: ${cUSDAddress}`);

  // Get deployer
  const [deployer] = await hre.ethers.getSigners();
  console.log(`Deploying with account: ${deployer.address}`);
  
  const balance = await hre.ethers.provider.getBalance(deployer.address);
  console.log(`Account balance: ${hre.ethers.formatEther(balance)} CELO`);

  // Deploy MatchManager
  const MatchManager = await hre.ethers.getContractFactory("MatchManager");
  const matchManager = await MatchManager.deploy(cUSDAddress, deployer.address);
  await matchManager.waitForDeployment();
  
  const matchManagerAddress = await matchManager.getAddress();
  console.log(`MatchManager deployed to: ${matchManagerAddress}`);

  // Save deployment info
  const deploymentInfo = {
    network: network,
    matchManager: matchManagerAddress,
    cUSD: cUSDAddress,
    oracle: deployer.address,
    deployedAt: new Date().toISOString(),
  };

  console.log("\n=== Deployment Complete ===");
  console.log(JSON.stringify(deploymentInfo, null, 2));
  console.log("\nSave this information to your .env file:");
  console.log(`MATCH_MANAGER_ADDRESS=${matchManagerAddress}`);
  console.log(`CUSD_ADDRESS=${cUSDAddress}`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
