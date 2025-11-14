const path = require("path");
const fs = require("fs-extra");

async function main() {
  const root = path.join(__dirname, "..");
  const latestPath = path.join(root, "deployments", "latest.json");

  if (!fs.existsSync(latestPath)) {
    throw new Error("No deployments/latest.json found. Deploy the contract first.");
  }

  const deployment = await fs.readJSON(latestPath);
  const artifactPath = path.join(root, "artifacts", "contracts", "CTFToken.sol", "CTFToken.json");

  if (!fs.existsSync(artifactPath)) {
    throw new Error("Contract artifact missing. Run `npx hardhat compile`.");
  }

  const artifact = await fs.readJSON(artifactPath);
  const frontendDir = path.join(root, "frontend", "src", "config");
  await fs.ensureDir(frontendDir);

  const payload = {
    address: deployment.address,
    chainId: deployment.chainId,
    decimals: deployment.decimals,
    abi: artifact.abi,
    deployedAt: deployment.timestamp
  };

  await fs.writeJSON(path.join(frontendDir, "contract.json"), payload, { spaces: 2 });
  console.log("Frontend contract metadata refreshed.");
}

main().catch((error) => {
  console.error(error.message || error);
  process.exit(1);
});
