const { expect } = require("chai");

async function registerWallets(token, accounts) {
  for (const signer of accounts) {
    await token.connect(signer).registerWallet();
  }
}

describe("CTFToken - Integration", function () {
  it("processes multiple mempool transactions across blocks", async function () {
    const [miner, alice, bob, carol] = await ethers.getSigners();
    const Token = await ethers.getContractFactory("CTFToken");
    const initialSupply = ethers.parseUnits("1000", 18);
    const faucetAmount = ethers.parseUnits("100", 18);
    const baseFee = ethers.parseUnits("0.01", 18);
    const feeBps = 200; // 2%

    const token = await Token.deploy(initialSupply, faucetAmount, baseFee, feeBps, miner.address);
    await token.waitForDeployment();

    await registerWallets(token, [alice, bob, carol]);

    const amount1 = ethers.parseUnits("10", 18);
    const amount2 = ethers.parseUnits("15", 18);
    const fee1 = await token.calculateFee(amount1);
    const fee2 = await token.calculateFee(amount2);

  await token.connect(alice).queueTransfer(bob.address, amount1, 0);
  const priorityFee = ethers.parseUnits("0.05", 18);
  await token.connect(carol).queueTransfer(bob.address, amount2, priorityFee);

    let mempool = await token.getMempool();
    expect(mempool.length).to.equal(2);
  expect(mempool[0].from).to.equal(carol.address);
  expect(mempool[1].from).to.equal(alice.address);

    await token.connect(miner).mineMempool(1);

    mempool = await token.getMempool();
    expect(mempool.length).to.equal(1);
  expect(mempool[0].from).to.equal(alice.address);

    const bobBalanceAfterFirstBlock = await token.balanceOf(bob.address);
  expect(bobBalanceAfterFirstBlock).to.equal(faucetAmount + amount2);

    const minerBalanceAfterFirstBlock = await token.balanceOf(miner.address);
    expect(minerBalanceAfterFirstBlock).to.equal(initialSupply + fee2 + priorityFee);

    await token.connect(miner).mineMempool(2);

    mempool = await token.getMempool();
    expect(mempool.length).to.equal(0);

    const bobBalanceFinal = await token.balanceOf(bob.address);
  expect(bobBalanceFinal).to.equal(faucetAmount + amount1 + amount2);

    const minerBalanceFinal = await token.balanceOf(miner.address);
  expect(minerBalanceFinal).to.equal(initialSupply + fee1 + fee2 + priorityFee);

    const blockCount = await token.getBlockCount();
    expect(blockCount).to.equal(3n); // genesis + 2 mined blocks

  const ledger = await token.getLedger();
  expect(ledger.length).to.equal(3);
  expect(ledger[1].txCount).to.equal(1n);
  expect(ledger[2].txCount).to.equal(1n);

  const block1Txs = await token.getBlockTransactions(1);
  expect(block1Txs.length).to.equal(1);
  expect(block1Txs[0].from).to.equal(carol.address);
  expect(block1Txs[0].id).to.be.gt(0);

  const block2Txs = await token.getBlockTransactions(2);
  expect(block2Txs.length).to.equal(1);
  expect(block2Txs[0].from).to.equal(alice.address);
  expect(block2Txs[0].id).to.be.gt(0);
  });

  it("prevents unregistered wallets from queueing transfers", async function () {
    const [miner, alice, bob] = await ethers.getSigners();
    const Token = await ethers.getContractFactory("CTFToken");
    const token = await Token.deploy(
      ethers.parseUnits("1000", 18),
      ethers.parseUnits("100", 18),
      ethers.parseUnits("0.01", 18),
      100,
      miner.address
    );
    await token.waitForDeployment();

    await token.connect(bob).registerWallet();

  await expect(token.connect(alice).queueTransfer(bob.address, 1, 0)).to.be.revertedWith("Sender unregistered");
  });
});
