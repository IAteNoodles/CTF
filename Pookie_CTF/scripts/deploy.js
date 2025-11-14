const path = require("path");
const fs = require("fs-extra");
const { ethers } = require("hardhat");
require("dotenv").config();

async function main() {
  const [miner] = await ethers.getSigners();

  const decimals = Number(process.env.TOKEN_DECIMALS || 18);
  const initialSupplyRaw = process.env.INITIAL_SUPPLY || "1000000";
  const faucetAmountRaw = process.env.FAUCET_AMOUNT || "100";
  const baseGasFeeRaw = process.env.BASE_GAS_FEE || "0.01";
  const feeBasisPoints = Number(process.env.FEE_BPS || 100);

  const initialSupply = ethers.parseUnits(initialSupplyRaw, decimals);
  const faucetAmount = ethers.parseUnits(faucetAmountRaw, decimals);
  const baseGasFee = ethers.parseUnits(baseGasFeeRaw, decimals);

  const Token = await ethers.getContractFactory("CTFToken");
  const contract = await Token.deploy(initialSupply, faucetAmount, baseGasFee, feeBasisPoints, miner.address);
  await contract.waitForDeployment();

  const address = await contract.getAddress();
  const network = await ethers.provider.getNetwork();

  console.log(`CTFToken deployed by ${miner.address}`);
  console.log(`Contract address: ${address}`);
  console.log(`Chain ID: ${network.chainId}`);

  await persistDeployment({
    address,
    chainId: Number(network.chainId),
    miner: miner.address,
    decimals,
    params: {
      initialSupply: initialSupply.toString(),
      faucetAmount: faucetAmount.toString(),
      baseGasFee: baseGasFee.toString(),
      feeBasisPoints
    }
  });
}

async function persistDeployment(deployment) {
  const root = path.join(__dirname, "..");
  const timestamp = new Date().toISOString();
  const payload = { ...deployment, timestamp };

  const deploymentsDir = path.join(root, "deployments");
  await fs.ensureDir(deploymentsDir);

  await fs.writeJSON(path.join(deploymentsDir, `deployment-${deployment.chainId}.json`), payload, { spaces: 2 });
  await fs.writeJSON(path.join(deploymentsDir, "latest.json"), payload, { spaces: 2 });

  const artifactPath = path.join(root, "artifacts", "contracts", "CTFToken.sol", "CTFToken.json");
  if (!fs.existsSync(artifactPath)) {
    console.warn("Artifact not found, skipping frontend sync");
    return;
  }

  const artifact = await fs.readJSON(artifactPath);
  const frontendDir = path.join(root, "frontend", "src", "config");
  await fs.ensureDir(frontendDir);

  const frontendPayload = {
    address: deployment.address,
    chainId: deployment.chainId,
    decimals: deployment.decimals,
    abi: artifact.abi,
    deployedAt: timestamp
  };

  await fs.writeJSON(path.join(frontendDir, "contract.json"), frontendPayload, { spaces: 2 });

  console.log("Frontend contract metadata updated.");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
