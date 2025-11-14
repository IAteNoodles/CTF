const { expect } = require("chai");
const { loadFixture } = require("@nomicfoundation/hardhat-network-helpers");

async function deployFixture() {
  const [miner, alice, bob] = await ethers.getSigners();
  const Token = await ethers.getContractFactory("CTFToken");
  const initialSupply = ethers.parseUnits("1000", 18);
  const faucetAmount = ethers.parseUnits("100", 18);
  const baseFee = ethers.parseUnits("1", 16); // 0.01 tokens
  const feeBps = 100; // 1%

  const token = await Token.deploy(initialSupply, faucetAmount, baseFee, feeBps, miner.address);
  await token.waitForDeployment();

  return { token, miner, alice, bob, initialSupply, faucetAmount, baseFee, feeBps };
}

describe("CTFToken", function () {
  it("registers wallets with faucet funds or zero balance", async function () {
    const { token, alice, faucetAmount } = await loadFixture(deployFixture);

    await expect(token.connect(alice).createWallet())
      .to.emit(token, "WalletRegistered")
      .withArgs(alice.address, 0n);
    expect(await token.balanceOf(alice.address)).to.equal(0n);

    await expect(token.connect(alice).registerWallet())
      .to.emit(token, "WalletRegistered")
      .withArgs(alice.address, faucetAmount);

    const balance = await token.balanceOf(alice.address);
    expect(balance).to.equal(faucetAmount);
  });

  it("queues transfers and debits sender up front", async function () {
    const { token, alice, bob, baseFee, feeBps } = await loadFixture(deployFixture);

    await token.connect(alice).registerWallet();
    await token.connect(bob).registerWallet();

    const amount = ethers.parseUnits("10", 18);
    const expectedFee = baseFee + (amount * BigInt(feeBps)) / BigInt(10_000);
    const priorityFee = ethers.parseUnits("0.05", 18);

    await expect(token.connect(alice).queueTransfer(bob.address, amount, priorityFee))
      .to.emit(token, "TransferQueued");

    const mempool = await token.getMempool();
    expect(mempool.length).to.equal(1);
    expect(mempool[0].from).to.equal(alice.address);
    expect(mempool[0].gasFee).to.equal(expectedFee);
    expect(mempool[0].priorityFee).to.equal(priorityFee);
    expect(mempool[0].id).to.be.gt(0);
    expect(mempool[0].txHash).to.not.equal(ethers.ZeroHash);

    const aliceBalance = await token.balanceOf(alice.address);
    expect(aliceBalance).to.equal((await token.faucetAmount()) - amount - expectedFee - priorityFee);
  });

  it("allows cancellation of transfers and restores balance", async function () {
    const { token, alice, bob } = await loadFixture(deployFixture);

  await token.connect(alice).registerWallet();
    await token.connect(bob).registerWallet();

    const amount = ethers.parseUnits("5", 18);
  await token.connect(alice).queueTransfer(bob.address, amount, 0);

    await expect(token.connect(alice).cancelTransfer(0)).to.emit(token, "TransferCancelled");

    const mempool = await token.getMempool();
    expect(mempool.length).to.equal(0);

    const aliceBalance = await token.balanceOf(alice.address);
    expect(aliceBalance).to.equal(await token.faucetAmount());
  });

  it("allows the miner to abort transactions and records history", async function () {
    const { token, miner, alice, bob } = await loadFixture(deployFixture);

    await token.connect(alice).registerWallet();
    await token.connect(bob).registerWallet();

    const amount = ethers.parseUnits("8", 18);
    await token.connect(alice).queueTransfer(bob.address, amount, 0);

    const beforeBalance = await token.balanceOf(alice.address);

    await expect(token.connect(miner).abortTransfer(0)).to.emit(token, "TransferAborted");

    const mempool = await token.getMempool();
    expect(mempool.length).to.equal(0);

    const aborted = await token.getAbortedTransactions();
    expect(aborted.length).to.equal(1);
    expect(aborted[0].txData.from).to.equal(alice.address);
    expect(aborted[0].miner).to.equal(miner.address);
    expect(aborted[0].txData.id).to.be.gt(0);

    const afterBalance = await token.balanceOf(alice.address);
    expect(afterBalance).to.be.gt(beforeBalance);
  });

  it("mines transactions, rewards miner, and records blocks", async function () {
    const { token, miner, alice, bob, baseFee, feeBps, faucetAmount, initialSupply } = await loadFixture(deployFixture);

  await token.connect(alice).registerWallet();
    await token.connect(bob).registerWallet();

    const amount = ethers.parseUnits("20", 18);
    const expectedFee = baseFee + (amount * BigInt(feeBps)) / BigInt(10_000);
  const priorityFee = ethers.parseUnits("0.03", 18);

  await token.connect(alice).queueTransfer(bob.address, amount, priorityFee);

    const mineTx = await token.connect(miner).mineMempool(1);
    await mineTx.wait();

    const bobBalance = await token.balanceOf(bob.address);
    expect(bobBalance).to.equal(faucetAmount + amount);

  const minerBalance = await token.balanceOf(miner.address);
  expect(minerBalance).to.equal(initialSupply + expectedFee + priorityFee);

    const mempool = await token.getMempool();
    expect(mempool.length).to.equal(0);

    const blockCount = await token.getBlockCount();
    expect(blockCount).to.equal(2n); // genesis + mined block

    const header = await token.getBlockHeader(1);
    expect(header.txCount).to.equal(1n);
    const txs = await token.getBlockTransactions(1);
    expect(txs.length).to.equal(1);
    expect(txs[0].to).to.equal(bob.address);
    expect(txs[0].id).to.be.gt(0);
    expect(txs[0].txHash).to.not.equal(ethers.ZeroHash);
  });

  it("updates gas parameters from miner account", async function () {
    const { token, miner, alice } = await loadFixture(deployFixture);

    await expect(token.connect(alice).setGasParams(1, 1)).to.be.revertedWith("Only miner");

    await expect(token.connect(miner).setGasParams(2, 50))
      .to.emit(token, "GasConfigUpdated")
      .withArgs(2, 50);

    expect(await token.baseGasFee()).to.equal(2n);
    expect(await token.feeBasisPoints()).to.equal(50n);
  });
});
