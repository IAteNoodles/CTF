const hre = require("hardhat");

async function main() {
  const [deployer, user, recipient] = await hre.ethers.getSigners();

  console.log("Deploying with deployer:", deployer.address);

  const Token = await hre.ethers.getContractFactory("CTFToken");

  const decimals = 18;
  const initialSupply = hre.ethers.parseUnits("1000", decimals);
  const faucetAmount = hre.ethers.parseUnits("100", decimals);
  const baseFee = hre.ethers.parseUnits("0.01", decimals);
  const feeBps = 100;

  const token = await Token.deploy(initialSupply, faucetAmount, baseFee, feeBps, deployer.address);
  await token.waitForDeployment();

  console.log("Contract deployed at", await token.getAddress());

  // Provision user and recipient with faucet
  console.log("Creating wallets and registering for user and recipient");
  await token.connect(user).createWallet();
  await token.connect(user).registerWallet();
  await token.connect(recipient).createWallet();
  await token.connect(recipient).registerWallet();

  const userBalance = await token.balanceOf(user.address);
  console.log("User balance:", userBalance.toString());

  const amount = hre.ethers.parseUnits("40", decimals);
  const priorityFee = 0n;

  console.log("Attempting first queueTransfer (amount 40)");
  try {
    const tx1 = await token.connect(user).queueTransfer(recipient.address, amount, priorityFee);
    await tx1.wait();
    console.log("First queueTransfer succeeded");
  } catch (err) {
    console.error("First queueTransfer failed", err);
    process.exit(1);
  }

  const afterFirst = await token.balanceOf(user.address);
  console.log("Balance after first queue:", afterFirst.toString());

  console.log("Attempting second queueTransfer (amount 40)");
  try {
    const tx2 = await token.connect(user).queueTransfer(recipient.address, amount, priorityFee);
    await tx2.wait();
    console.log("Second queueTransfer succeeded");
  } catch (err) {
    console.error("Second queueTransfer failed — raw error: ", err);
    if (err.reason) console.error("Reason:", err.reason);
    if (err.shortMessage) console.error("Short message:", err.shortMessage);
    process.exit(2);
  }

  const finalBalance = await token.balanceOf(user.address);
  console.log("Final balance:", finalBalance.toString());

  // show mempool length
  const mempool = await token.getMempool();
  console.log("Mempool length:", mempool.length);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
