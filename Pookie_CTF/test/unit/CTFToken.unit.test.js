const { expect } = require("chai");
const { loadFixture } = require("@nomicfoundation/hardhat-network-helpers");

async function deployFixture() {
  const [miner, alice, bob, carol] = await ethers.getSigners();
  const Token = await ethers.getContractFactory("CTFToken");
  const initialSupply = ethers.parseUnits("1000", 18);
  const faucetAmount = ethers.parseUnits("100", 18);
  const baseFee = ethers.parseUnits("0.01", 18);
  const feeBps = 100; // 1%

  const token = await Token.deploy(initialSupply, faucetAmount, baseFee, feeBps, miner.address);
  await token.waitForDeployment();

  return { token, miner, alice, bob, carol, initialSupply, faucetAmount, baseFee, feeBps };
}

describe("CTFToken - Unit", function () {
  it("creates wallets with zero balance and allocates faucet funds on claim", async function () {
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

  it("calculates gas fee deterministically", async function () {
    const { token, baseFee, feeBps } = await loadFixture(deployFixture);
    const amount = ethers.parseUnits("10", 18);
    const expected = baseFee + (amount * BigInt(feeBps)) / BigInt(10_000);
    const actual = await token.calculateFee(amount);
    expect(actual).to.equal(expected);
  });

  it("queues transfers and debits sender up front", async function () {
    const { token, alice, bob, baseFee, feeBps } = await loadFixture(deployFixture);

    await token.connect(alice).registerWallet();
    await token.connect(bob).registerWallet();

    const amount = ethers.parseUnits("10", 18);
    const expectedFee = baseFee + (amount * BigInt(feeBps)) / BigInt(10_000);

    const priorityFee = ethers.parseUnits("0.02", 18);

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

  it("updates gas parameters from miner account", async function () {
    const { token, miner, alice } = await loadFixture(deployFixture);

    await expect(token.connect(alice).setGasParams(1, 1)).to.be.revertedWith("Only miner");

    await expect(token.connect(miner).setGasParams(2, 50))
      .to.emit(token, "GasConfigUpdated")
      .withArgs(2, 50);

    expect(await token.baseGasFee()).to.equal(2n);
    expect(await token.feeBasisPoints()).to.equal(50n);
  });

  it("supports single-use contract offers with answer requirements", async function () {
    const { token, miner, alice, bob, faucetAmount, baseFee, feeBps, initialSupply } = await loadFixture(deployFixture);

    await token.connect(alice).registerWallet();
    await token.connect(bob).registerWallet();

    const price = ethers.parseUnits("5", 18);

    await expect(
  token.connect(alice).createContractOffer("Flag Alpha", "Provide exploit summary", price, 1, true, "")
    ).to.emit(token, "ContractOfferCreated");

    const contractBalanceAfterCreate = await token.balanceOf(token.target);
    expect(contractBalanceAfterCreate).to.equal(price);

    const alicePostCreate = await token.balanceOf(alice.address);
    expect(alicePostCreate).to.equal(faucetAmount - price);

    const offers = await token.getContractOffers();
    expect(offers.length).to.equal(1);
    const offer = offers[0];
    expect(offer.creator).to.equal(alice.address);
    expect(offer.active).to.equal(true);
    expect(offer.requiresAnswer).to.equal(true);

    const fee = baseFee + (price * BigInt(feeBps)) / BigInt(10_000);

    await expect(token.connect(bob).purchaseContractOffer(offer.id, ""))
      .to.be.revertedWith("Answer required");

    await expect(token.connect(bob).purchaseContractOffer(offer.id, "flag{alpha}"))
      .to.emit(token, "ContractOfferPurchased")
      .withArgs(offer.id, bob.address, price, "flag{alpha}");

    const updated = await token.getContractOffer(offer.id);
    expect(updated.active).to.equal(false);
    expect(updated.uses).to.equal(1n);

    const bobBalance = await token.balanceOf(bob.address);
    expect(bobBalance).to.equal(faucetAmount + price - fee);

    const aliceBalance = await token.balanceOf(alice.address);
    expect(aliceBalance).to.equal(faucetAmount - price);

    const minerBalance = await token.balanceOf(miner.address);
    expect(minerBalance).to.equal(initialSupply + fee);

    const contractBalanceAfterPurchase = await token.balanceOf(token.target);
    expect(contractBalanceAfterPurchase).to.equal(0n);

    const responses = await token.getContractResponses(offer.id);
    expect(responses.length).to.equal(1);
    expect(responses[0].responder).to.equal(bob.address);
    expect(responses[0].answer).to.equal("flag{alpha}");
  });

  it("allows multiple buyers until contract uses are exhausted", async function () {
    const { token, alice, bob, carol, faucetAmount, baseFee, feeBps } = await loadFixture(deployFixture);

    await token.connect(alice).registerWallet();
    await token.connect(bob).registerWallet();
    await token.connect(carol).registerWallet();

    const price = ethers.parseUnits("2", 18);
  await token.connect(alice).createContractOffer("Hint Pack", "", price, 2, false, "Try port 31337");

    const offers = await token.getContractOffers();
    const offerId = offers[0].id;
    const fee = baseFee + (price * BigInt(feeBps)) / BigInt(10_000);

    await expect(token.connect(bob).purchaseContractOffer(offerId, ""))
      .to.emit(token, "ContractOfferPurchased");

    await expect(token.connect(carol).purchaseContractOffer(offerId, ""))
      .to.emit(token, "ContractOfferPurchased");

    const updated = await token.getContractOffer(offerId);
    expect(updated.uses).to.equal(2n);
    expect(updated.active).to.equal(false);

    const bobBalance = await token.balanceOf(bob.address);
    expect(bobBalance).to.equal(faucetAmount - price - fee);

    const carolBalance = await token.balanceOf(carol.address);
    expect(carolBalance).to.equal(faucetAmount - price - fee);

    await expect(token.connect(bob).purchaseContractOffer(offerId, ""))
      .to.be.revertedWith("Contract inactive");
  });

  it("restricts contract closure to creator or miner", async function () {
    const { token, miner, alice, bob } = await loadFixture(deployFixture);

    await token.connect(alice).registerWallet();
    await token.connect(bob).registerWallet();

  await token.connect(alice).createContractOffer("Bonus Flag", "Only once", 1, 1, false, "flag{bonus}");
    const offer = await token.getContractOffer(1);

    await expect(token.connect(bob).closeContractOffer(offer.id))
      .to.be.revertedWith("Not authorized");

    await expect(token.connect(alice).closeContractOffer(offer.id))
      .to.emit(token, "ContractOfferClosed")
      .withArgs(offer.id, alice.address);

  await token.connect(alice).createContractOffer("Miner Review", "", 1, 1, false, "review");
    const second = await token.getContractOffer(2);

    await expect(token.connect(miner).closeContractOffer(second.id))
      .to.emit(token, "ContractOfferClosed")
      .withArgs(second.id, miner.address);
  });

  it("refunds unused bounty rewards when closing early", async function () {
    const { token, alice, bob, faucetAmount } = await loadFixture(deployFixture);

    await token.connect(alice).registerWallet();
    await token.connect(bob).registerWallet();

    const price = ethers.parseUnits("3", 18);
  await token.connect(alice).createContractOffer("Need answer", "", price, 2, true, "");

    const aliceBalanceAfterCreate = await token.balanceOf(alice.address);
    expect(aliceBalanceAfterCreate).to.equal(faucetAmount - price * 2n);

    await token.connect(bob).purchaseContractOffer(1, "solution");

    const aliceBalanceBeforeClose = await token.balanceOf(alice.address);
    expect(aliceBalanceBeforeClose).to.equal(faucetAmount - price * 2n);

    await expect(token.connect(alice).closeContractOffer(1))
      .to.emit(token, "ContractOfferClosed")
      .withArgs(1, alice.address);

    const aliceBalanceAfterClose = await token.balanceOf(alice.address);
    expect(aliceBalanceAfterClose).to.equal(faucetAmount - price);

    const contractBalanceAfterClose = await token.balanceOf(token.target);
    expect(contractBalanceAfterClose).to.equal(0n);
  });

  it("unlocks stored answers for paying buyers", async function () {
    const { token, alice, bob, carol } = await loadFixture(deployFixture);

    await token.connect(alice).registerWallet();
    await token.connect(bob).registerWallet();
    await token.connect(carol).registerWallet();

    const price = ethers.parseUnits("3", 18);
    await token.connect(alice).createContractOffer("Secret Walkthrough", "Full exploit", price, 2, false, "flag{super-secret}");

    await expect(token.connect(bob).getUnlockedAnswer(1)).to.be.revertedWith("Answer locked");

    await expect(token.connect(bob).purchaseContractOffer(1, ""))
      .to.emit(token, "ContractOfferPurchased");

    const unlocked = await token.connect(bob).getUnlockedAnswer(1);
    expect(unlocked).to.equal("flag{super-secret}");

    expect(await token.hasPurchasedContract(1, bob.address)).to.equal(true);

    await expect(token.connect(carol).getUnlockedAnswer(1)).to.be.revertedWith("Answer locked");
  });

  it("records contract purchases on the ledger with contract type metadata", async function () {
    const { token, miner, alice, bob, baseFee, feeBps } = await loadFixture(deployFixture);

    await token.connect(alice).registerWallet();
    await token.connect(bob).registerWallet();

    const price = ethers.parseUnits("4", 18);
    await token.connect(alice).createContractOffer("Direct Guide", "", price, 1, false, "flag{guide}");

    const minerBalanceBefore = await token.balanceOf(miner.address);
    const blockCountBefore = await token.getBlockCount();

    await expect(token.connect(bob).purchaseContractOffer(1, ""))
      .to.emit(token, "ContractOfferPurchased")
      .withArgs(1, bob.address, price, "");

    const blockCountAfter = await token.getBlockCount();
    expect(blockCountAfter).to.equal(blockCountBefore + 1n);

    const latestIndex = Number(blockCountAfter - 1n);
    const header = await token.getBlockHeader(latestIndex);
    expect(header.txCount).to.equal(1n);

    const txs = await token.getBlockTransactions(latestIndex);
    expect(txs.length).to.equal(1);
    const recorded = txs[0];

    expect(recorded.from).to.equal(bob.address);
    expect(recorded.to).to.equal(alice.address);
    expect(recorded.amount).to.equal(price);
    const expectedFee = baseFee + (price * BigInt(feeBps)) / 10_000n;
    expect(recorded.gasFee).to.equal(expectedFee);
    expect(Number(recorded.txType)).to.equal(1);

    const minerBalanceAfter = await token.balanceOf(miner.address);
    expect(minerBalanceAfter - minerBalanceBefore).to.equal(expectedFee);
  });

});
