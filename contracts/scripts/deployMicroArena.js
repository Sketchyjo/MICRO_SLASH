const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
    console.log("Deploying MicroArena contract to Alfajores testnet...");

    // Get deployer account
    const [deployer] = await hre.ethers.getSigners();
    console.log("Deploying with account:", deployer.address);

    const balance = await hre.ethers.provider.getBalance(deployer.address);
    console.log("Account balance:", hre.ethers.formatEther(balance), "CELO");

    // Deploy MicroArena contract
    const MicroArena = await hre.ethers.getContractFactory("MicroArena");
    const microArena = await MicroArena.deploy();

    await microArena.waitForDeployment();
    const contractAddress = await microArena.getAddress();

    console.log("MicroArena deployed to:", contractAddress);

    // Export ABI
    const artifactPath = path.join(__dirname, "../artifacts/contracts/MicroArena.sol/MicroArena.json");
    const artifact = JSON.parse(fs.readFileSync(artifactPath, "utf8"));

    const abiDir = path.join(__dirname, "../abis");
    if (!fs.existsSync(abiDir)) {
        fs.mkdirSync(abiDir, { recursive: true });
    }

    const abiExport = {
        contractName: "MicroArena",
        abi: artifact.abi,
        address: contractAddress,
        network: hre.network.name,
        deployedAt: new Date().toISOString()
    };

    fs.writeFileSync(
        path.join(abiDir, "MicroArena.json"),
        JSON.stringify(abiExport, null, 2)
    );

    console.log("ABI exported to contracts/abis/MicroArena.json");

    // Save deployment info
    const deploymentInfo = {
        network: hre.network.name,
        contractAddress: contractAddress,
        deployer: deployer.address,
        deployedAt: new Date().toISOString(),
        blockNumber: await hre.ethers.provider.getBlockNumber()
    };

    fs.writeFileSync(
        path.join(__dirname, "../micro-arena-deployment.json"),
        JSON.stringify(deploymentInfo, null, 2)
    );

    console.log("\n=== Deployment Summary ===");
    console.log("Network:", hre.network.name);
    console.log("Contract Address:", contractAddress);
    console.log("Deployer:", deployer.address);
    console.log("Block Number:", deploymentInfo.blockNumber);
    console.log("\nVerify on explorer:");
    console.log(`https://alfajores.celoscan.io/address/${contractAddress}`);

    // Wait for a few blocks before verification
    if (hre.network.name === "alfajores") {
        console.log("\nWaiting for block confirmations...");
        await microArena.deploymentTransaction().wait(5);

        console.log("Verifying contract on Celoscan...");
        try {
            await hre.run("verify:verify", {
                address: contractAddress,
                constructorArguments: [],
            });
            console.log("Contract verified successfully!");
        } catch (error) {
            console.log("Verification error:", error.message);
            console.log("You can verify manually later with:");
            console.log(`npx hardhat verify --network alfajores ${contractAddress}`);
        }
    }
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
