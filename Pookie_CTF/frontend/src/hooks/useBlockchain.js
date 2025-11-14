import { useCallback, useEffect, useMemo, useState } from "react";
import { Contract, JsonRpcProvider, Wallet, formatUnits, isAddress, parseEther, parseUnits } from "ethers";
import contractConfig from "../config/contract.json";

const DEFAULT_RPC_PORT = String(contractConfig.rpcPort || import.meta.env.VITE_RPC_PORT || 7545);

function normaliseProtocol(value) {
  if (!value) {
    return "http:";
  }
  return value.endsWith(":") ? value : `${value}:`;
}

function computeRpcUrl() {
  const explicitUrl = contractConfig.rpcUrl?.trim();
  if (explicitUrl) {
    return explicitUrl;
  }

  const envUrl = import.meta.env.VITE_RPC_URL?.trim();
  if (envUrl) {
    return envUrl;
  }

  const envHost = import.meta.env.VITE_RPC_HOST?.trim();
  const envPort = import.meta.env.VITE_RPC_PORT?.trim();
  const envProtocol = import.meta.env.VITE_RPC_PROTOCOL?.trim();

  if (typeof window !== "undefined") {
    const protocol = normaliseProtocol(envProtocol || window.location.protocol || "http:");
    const host = envHost || window.location.hostname || "127.0.0.1";
    const port = envPort || DEFAULT_RPC_PORT;
    return `${protocol}//${host}:${port}`;
  }

  const protocol = normaliseProtocol(envProtocol || "http:");
  const host = envHost || "127.0.0.1";
  const port = envPort || DEFAULT_RPC_PORT;
  return `${protocol}//${host}:${port}`;
}

const toNumberSafe = (value) => {
  if (typeof value === "number") {
    return value;
  }
  if (typeof value === "bigint") {
    return Number(value);
  }
  if (typeof value === "string") {
    const parsed = Number(value);
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  if (value && typeof value.toString === "function") {
    const parsed = Number(value.toString());
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  return 0;
};

const toStringSafe = (value) => {
  if (value === null || value === undefined) {
    return "0";
  }
  if (typeof value === "string") {
    return value;
  }
  if (typeof value === "bigint" || typeof value === "number") {
    return value.toString();
  }
  if (value && typeof value.toString === "function") {
    return value.toString();
  }
  return String(value);
};

function useBlockchain() {
  const [provider, setProvider] = useState(null);
  const [contract, setContract] = useState(null);
  const [account, setAccount] = useState("");
  const [decimals, setDecimals] = useState(18);
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState("");
  const [rpcProvider, setRpcProvider] = useState(null);
  const [connectionType, setConnectionType] = useState("readonly");

  useEffect(() => {
    setDecimals(contractConfig.decimals || 18);
  }, []);

  const resolvedRpcUrl = useMemo(() => computeRpcUrl(), []);

  useEffect(() => {
    if (!contractConfig.address || !contractConfig.abi?.length) {
      return;
    }

    const baseProvider = new JsonRpcProvider(resolvedRpcUrl);
    const readContract = new Contract(contractConfig.address, contractConfig.abi, baseProvider);

    setRpcProvider(baseProvider);
    setProvider((prev) => prev ?? baseProvider);
    setContract((prev) => prev ?? readContract);
  }, [resolvedRpcUrl]);

  const connect = useCallback(async (maybeAccount, options = {}) => {
    if (!contractConfig.address) {
      setError("Contract not deployed yet. Run the setup script to deploy to Ganache.");
      return;
    }

    const resolvedInput = typeof maybeAccount === "string" ? maybeAccount : options.address;
    const preferredAccount = resolvedInput && typeof resolvedInput === "string" ? resolvedInput : undefined;

    try {
      setStatus("connecting");

      if (!rpcProvider) {
        setError("No Ethereum provider available. Start Ganache and try again.");
        setAccount("");
        setConnectionType("readonly");
        return;
      }

      const network = await rpcProvider.getNetwork();
      if (Number(network.chainId) !== Number(contractConfig.chainId)) {
        setError(`Local RPC chain (${network.chainId}) does not match expected chain (${contractConfig.chainId}).`);
        setAccount("");
        setConnectionType("readonly");
        return;
      }

      const accounts = await rpcProvider.listAccounts();
      if (!accounts.length) {
        setError("Ganache RPC returned no unlocked accounts.");
        setAccount("");
        setConnectionType("readonly");
        return;
      }

      const normalized = accounts.map((acct) => (typeof acct === "string" ? acct : acct.address));
      let targetAddress = normalized[0];

      if (preferredAccount) {
        const match = normalized.find((addr) => addr.toLowerCase() === preferredAccount.toLowerCase());
        if (!match) {
          throw new Error("Requested wallet is not unlocked on Ganache. Use the private key login instead.");
        }
        targetAddress = match;
      }

      const signer = await rpcProvider.getSigner(targetAddress);
      const resolvedAddress = await signer.getAddress();
      const writableContract = new Contract(contractConfig.address, contractConfig.abi, signer);

      setProvider(rpcProvider);
      setContract(writableContract);
      setAccount(resolvedAddress);
      setConnectionType("local");
      setError("");
    } catch (err) {
      console.error(err);
      setError(err.message || "Failed to connect to wallet.");
      setAccount("");
      setConnectionType("readonly");
    } finally {
      setStatus("idle");
    }
  }, [rpcProvider]);

  const ensureBaseProvider = useCallback(() => {
    if (rpcProvider) {
      return rpcProvider;
    }
    if (provider instanceof JsonRpcProvider) {
      return provider;
    }
    const fallback = new JsonRpcProvider(resolvedRpcUrl);
    setRpcProvider((prev) => prev ?? fallback);
    return fallback;
  }, [provider, rpcProvider, resolvedRpcUrl]);

  const connectWithSecret = useCallback(async ({ secret, mode = "privateKey" }) => {
    if (!secret || !secret.trim()) {
      throw new Error("A private key or mnemonic is required to connect.");
    }

    const sanitized = secret.trim();

    try {
      setStatus("connecting");
      const baseProvider = ensureBaseProvider();

      let signerWallet;
      if (mode === "mnemonic") {
        signerWallet = Wallet.fromPhrase(sanitized, baseProvider);
      } else {
        signerWallet = new Wallet(sanitized, baseProvider);
      }

      const address = await signerWallet.getAddress();
      const contractInstance = new Contract(contractConfig.address, contractConfig.abi, signerWallet);

      setProvider(baseProvider);
      setContract(contractInstance);
      setAccount(address);
      setConnectionType("direct");
      setError("");
    } catch (err) {
      console.error(err);
      setError(err.message || "Failed to connect with the provided credentials.");
      setAccount("");
      setConnectionType("readonly");
      throw err;
    } finally {
      setStatus("idle");
    }
  }, [ensureBaseProvider]);

  const disconnect = useCallback(async () => {
    try {
      if (!rpcProvider) {
        setProvider(null);
        setContract(null);
      } else {
        if (contractConfig.address && contractConfig.abi?.length) {
          const readOnlyContract = new Contract(contractConfig.address, contractConfig.abi, rpcProvider);
          setContract(readOnlyContract);
        } else {
          setContract(null);
        }
        setProvider(rpcProvider);
      }
    } catch (err) {
      console.error("Failed to reset provider", err);
    } finally {
      setAccount("");
      setConnectionType("readonly");
      setError("");
    }
  }, [rpcProvider]);

  const generateWallet = useCallback(() => {
    const wallet = Wallet.createRandom();
    return {
      address: wallet.address,
      privateKey: wallet.privateKey,
      mnemonic: wallet.mnemonic?.phrase ?? ""
    };
  }, []);

  const fetchWallets = useCallback(async () => {
    if (!contract) return [];
    const filter = contract.filters.WalletRegistered();
    const events = await contract.queryFilter(filter, 0);

    const uniqueWallets = new Map();
    for (const event of events) {
      uniqueWallets.set(event.args.wallet, {
        address: event.args.wallet,
        initial: event.args.initialBalance,
        isMiner: false
      });
    }

    const minerAddress = await contract.miner();
    if (uniqueWallets.has(minerAddress)) {
      uniqueWallets.get(minerAddress).isMiner = true;
    } else {
      uniqueWallets.set(minerAddress, { address: minerAddress, initial: 0n, isMiner: true });
    }

    const result = [];
    for (const wallet of uniqueWallets.values()) {
      const balance = await contract.balanceOf(wallet.address);
      let faucetClaimed = false;
      try {
        faucetClaimed = await contract.faucetClaimed(wallet.address);
      } catch (err) {
        console.error("Failed to read faucet status", err);
      }
      result.push({ ...wallet, balance: balance.toString(), faucetClaimed: Boolean(faucetClaimed) });
    }

    return result;
  }, [contract, provider]);

  const normalizePendingTx = useCallback((tx) => {
    const normalizeType = () => {
      const raw = tx.txType;
      if (typeof raw === "number") {
        return raw;
      }
      if (typeof raw === "bigint") {
        return Number(raw);
      }
      if (typeof raw === "string" && raw !== "") {
        const parsed = Number(raw);
        if (Number.isFinite(parsed)) {
          return parsed;
        }
      }
      if (raw && typeof raw.toString === "function") {
        const parsed = Number(raw.toString());
        if (Number.isFinite(parsed)) {
          return parsed;
        }
      }
      return 0;
    };

    return {
      id: tx.id?.toString?.() ?? tx.id,
      from: tx.from,
      to: tx.to,
      amount: tx.amount?.toString?.() ?? tx.amount,
      gasFee: tx.gasFee?.toString?.() ?? tx.gasFee,
      priorityFee: tx.priorityFee?.toString?.() ?? tx.priorityFee,
      timestamp: Number(tx.timestamp) * 1000,
      txHash: tx.txHash,
      txType: normalizeType()
    };
  }, []);

  const fetchLedger = useCallback(async () => {
    if (!contract) return [];
    const blockCount = Number(await contract.getBlockCount());
    const headers = [];
    for (let i = 0; i < blockCount; i += 1) {
      const header = await contract.getBlockHeader(i);
      const transactions = await contract.getBlockTransactions(i);
      headers.push({
        index: Number(header.index),
        timestamp: Number(header.timestamp) * 1000,
        previousHash: header.previousHash,
        blockHash: header.blockHash,
        txCount: Number(header.txCount),
        transactions: transactions.map((tx) => ({
          ...normalizePendingTx(tx)
        }))
      });
    }
    return headers;
  }, [contract, normalizePendingTx]);

  const fetchMempool = useCallback(async () => {
    if (!contract) return [];
    const entries = await contract.getMempool();
    return entries.map((tx, index) => ({
      position: index,
      ...normalizePendingTx(tx)
    }));
  }, [contract, normalizePendingTx]);

  const fetchAborted = useCallback(async () => {
    if (!contract) return [];
    const entries = await contract.getAbortedTransactions();
    return entries.map((entry) => ({
      miner: entry.miner,
      abortedAt: Number(entry.abortedAt) * 1000,
      ...normalizePendingTx(entry.txData)
    }));
  }, [contract, normalizePendingTx]);

  const fetchContracts = useCallback(async () => {
    if (!contract) return [];
    const offers = await contract.getContractOffers();
    return offers.map((offer) => ({
      id: toNumberSafe(offer.id),
      creator: offer.creator,
      title: offer.title,
      description: offer.description,
      price: toStringSafe(offer.price),
      maxUses: toNumberSafe(offer.maxUses),
      uses: toNumberSafe(offer.uses),
      active: Boolean(offer.active),
      rewardPool: toStringSafe(offer.rewardPool),
      requiresAnswer: Boolean(offer.requiresAnswer)
    }));
  }, [contract]);

  const fetchContractResponses = useCallback(async (contractId) => {
    if (!contract) return [];
    const idValue = BigInt(contractId);
    const responses = await contract.getContractResponses(idValue);
    return responses.map((entry) => ({
      responder: entry.responder,
      answer: entry.answer,
      timestamp: Number(entry.timestamp) * 1000
    }));
  }, [contract]);

  const createContractOffer = useCallback(async ({
    title,
    description,
    price,
    maxUses,
    requiresAnswer,
    answer
  }) => {
    if (!contract || !account) {
      throw new Error("Connect wallet before creating contracts.");
    }

    const trimmedTitle = title?.trim();
    if (!trimmedTitle) {
      throw new Error("Title is required.");
    }

    const trimmedDescription = description?.trim() ?? "";
    const priceInput = (typeof price === "number" || typeof price === "bigint")
      ? price.toString()
      : (price ?? "").toString().trim();
    if (!priceInput) {
      throw new Error("Price is required.");
    }

    const usesInputRaw = typeof maxUses === "string"
      ? maxUses.trim()
      : (maxUses ?? "").toString();
    if (!usesInputRaw) {
      throw new Error("Max uses must be at least 1.");
    }

    let usesValue;
    try {
      usesValue = BigInt(usesInputRaw);
    } catch (err) {
      throw new Error("Max uses must be a whole number.");
    }
    if (usesValue <= 0n) {
      throw new Error("Max uses must be at least 1.");
    }

    const valueUnits = parseUnits(priceInput, decimals);
    const accountBalance = await contract.balanceOf(account);

    const trimmedAnswer = answer?.trim() ?? "";

    if (requiresAnswer) {
      const totalEscrow = valueUnits * usesValue;
      if (accountBalance < totalEscrow) {
        const readable = formatUnits(totalEscrow, decimals);
  throw new Error(`Insufficient balance to fund this bounty. Required: ${readable} Bigcoin.`);
      }
    } else if (!trimmedAnswer) {
      throw new Error("Answer content is required for listings.");
    }

    const tx = await contract.createContractOffer(
      trimmedTitle,
      trimmedDescription,
      valueUnits,
      usesValue,
      requiresAnswer,
      trimmedAnswer
    );
    await tx.wait();
  }, [contract, account, decimals]);

  const purchaseContractOffer = useCallback(async ({ contractId, answer }) => {
    if (!contract || !account) {
      throw new Error("Connect wallet before buying contracts.");
    }

    const idValue = BigInt(contractId);
    const [offer, balance] = await Promise.all([
      contract.getContractOffer(idValue),
      contract.balanceOf(account)
    ]);
    const feeUnits = await contract.calculateFee(offer.price);

    let requiredBalance = feeUnits;
    if (!offer.requiresAnswer) {
      requiredBalance += offer.price;
    }

    if (balance < requiredBalance) {
      const readable = formatUnits(requiredBalance, decimals);
  throw new Error(`Insufficient balance. You need at least ${readable} Bigcoin to continue.`);
    }

    const response = offer.requiresAnswer ? (answer ?? "") : "";
    const tx = await contract.purchaseContractOffer(idValue, response);
    await tx.wait();
  }, [contract, account, decimals]);

  const hasPurchasedContract = useCallback(async (contractId, targetAccount = account) => {
    if (!contract) return false;
    if (!targetAccount) return false;
    const idValue = BigInt(contractId);
    return contract.hasPurchasedContract(idValue, targetAccount);
  }, [contract, account]);

  const getUnlockedAnswer = useCallback(async (contractId) => {
    if (!contract || !account) {
      throw new Error("Connect wallet before viewing answers.");
    }
    const idValue = BigInt(contractId);
    return contract.getUnlockedAnswer(idValue);
  }, [contract, account]);

  const closeContractOffer = useCallback(async (contractId) => {
    if (!contract || !account) {
      throw new Error("Connect wallet before closing contracts.");
    }

    const idValue = BigInt(contractId);
    const tx = await contract.closeContractOffer(idValue);
    await tx.wait();
  }, [contract, account]);

  const mineMempool = useCallback(async (batchSize = 1) => {
    if (!contract || !account) {
      throw new Error("Connect the miner wallet before mining.");
    }

    const parsedBatch = Number(batchSize);
    if (!Number.isInteger(parsedBatch) || parsedBatch <= 0) {
      throw new Error("Batch size must be a positive integer.");
    }

    const minerAddress = await contract.miner();
    if (minerAddress?.toLowerCase() !== account.toLowerCase()) {
      throw new Error("Only the miner wallet can mine new blocks. Switch to the miner address.");
    }

    try {
      const tx = await contract.mineMempool(parsedBatch);
      await tx.wait();
    } catch (err) {
      if (err.code === "CALL_EXCEPTION") {
        throw new Error("Mining failed. Ensure there are queued transactions before mining.");
      }
      throw err;
    }
  }, [contract, account]);

  const abortTransfer = useCallback(async (position) => {
    if (!contract || !account) {
      throw new Error("Connect the miner wallet before aborting transactions.");
    }

    const minerAddress = await contract.miner();
    if (minerAddress?.toLowerCase() !== account.toLowerCase()) {
      throw new Error("Only the miner wallet can abort transactions.");
    }

    const tx = await contract.abortTransfer(position);
    await tx.wait();
  }, [contract, account]);

  const submitTransfer = useCallback(async ({ to, amount, priorityFee }) => {
    if (!contract || !account) {
      throw new Error("Connect wallet before submitting transfers.");
    }

    const trimmedAddress = to?.trim();
    if (!trimmedAddress) {
      throw new Error("Recipient address is required.");
    }

    if (!isAddress(trimmedAddress)) {
      throw new Error("Recipient address is not a valid Ethereum address.");
    }

    const normalizedAmount = amount?.toString().trim();
    if (!normalizedAmount || Number(normalizedAmount) <= 0) {
      throw new Error("Amount must be greater than zero.");
    }

    const normalizedPriority = priorityFee?.toString().trim() || "0";
    if (Number(normalizedPriority) < 0) {
      throw new Error("Priority fee cannot be negative.");
    }

    const valueUnits = parseUnits(normalizedAmount, decimals);
    const priorityUnits = parseUnits(normalizedPriority || "0", decimals);

    const [senderRegistered, recipientRegistered, senderBalance, feeUnits, baseGasFeeUnits, feeBasisPoints] = await Promise.all([
      contract.registered(account),
      contract.registered(trimmedAddress),
      contract.balanceOf(account),
      contract.calculateFee(valueUnits),
      contract.baseGasFee(),
      contract.feeBasisPoints()
    ]);

    if (!senderRegistered) {
      throw new Error("Register your wallet before sending tokens.");
    }

    if (!recipientRegistered) {
      throw new Error("Recipient wallet is not registered on-chain.");
    }

    const totalCost = valueUnits + feeUnits + priorityUnits;
    if (senderBalance < totalCost) {
      let maxSendableMessage = "Insufficient balance to cover the amount, base gas, and priority fee.";

      try {
        const baseFee = BigInt(baseGasFeeUnits ?? 0n);
        const basisPoints = BigInt(feeBasisPoints ?? 0n);
        const tenThousand = 10_000n;
        const available = senderBalance > baseFee + priorityUnits ? senderBalance - baseFee - priorityUnits : 0n;
        const denominator = tenThousand + basisPoints;
        const maxAmountUnits = denominator > 0n ? (available * tenThousand) / denominator : 0n;
        const maxAmountReadable = formatUnits(maxAmountUnits > 0n ? maxAmountUnits : 0n, decimals);
  maxSendableMessage = `Insufficient balance. Maximum transferable amount is ${maxAmountReadable} Bigcoin after fees.`;
      } catch (calculationError) {
        console.warn("Failed to compute max transferable amount", calculationError);
      }

      throw new Error(maxSendableMessage);
    }

    const queueOnce = async () => {
      const tx = await contract.queueTransfer(trimmedAddress, valueUnits, priorityUnits);
      await tx.wait();
    };

    const runDiagnostics = async (err) => {
      if (err.code !== "CALL_EXCEPTION") {
        return {
          message: err.message || "Failed to queue transfer.",
          shouldRetry: false,
          details: null
        };
      }

      let diagnosticMessage = "Transfer reverted. Re-check balances and recipient registration before retrying.";
      let shouldRetry = false;
      const diagnostics = {
        senderStillRegistered: null,
        recipientStillRegistered: null,
        latestBalance: null,
        latestFeeUnits: null,
        shortMessage: err.shortMessage || err.reason || ""
      };

      try {
        const [senderStillRegistered, recipientStillRegistered, latestBalance, latestFeeUnits] = await Promise.all([
          contract.registered(account),
          contract.registered(trimmedAddress),
          contract.balanceOf(account),
          contract.calculateFee(valueUnits)
        ]);

        diagnostics.senderStillRegistered = senderStillRegistered;
        diagnostics.recipientStillRegistered = recipientStillRegistered;
        diagnostics.latestBalance = latestBalance;
        diagnostics.latestFeeUnits = latestFeeUnits;

        if (!senderStillRegistered) {
          diagnosticMessage = "Your wallet registration was reset. Re-register from the Login tab and try again.";
        } else if (!recipientStillRegistered) {
          diagnosticMessage = "Recipient wallet is no longer registered on-chain.";
        } else {
          const required = valueUnits + latestFeeUnits + priorityUnits;
          if (latestBalance < required) {
            const deficit = required - latestBalance;
            const readableDeficit = formatUnits(deficit, decimals);
            diagnosticMessage = `Insufficient balance. You are short by ${readableDeficit} Bigcoin after fees.`;
          } else {
            shouldRetry = true;
          }
        }
      } catch (diagnosticsErr) {
        console.warn("Transfer diagnostics failed", diagnosticsErr);
      }

      if (err.shortMessage && shouldRetry) {
        diagnosticMessage = `${diagnosticMessage} (Provider hint: ${err.shortMessage})`;
      }

      return { message: diagnosticMessage, shouldRetry, details: diagnostics };
    };

    const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

    let firstError;

    try {
      await queueOnce();
      return;
    } catch (err) {
      firstError = err;
    }

    const diagnostics = await runDiagnostics(firstError);

    if (diagnostics.shouldRetry) {
      console.warn("Retrying transfer after transient failure", diagnostics.details);
      await sleep(200);
      try {
        await queueOnce();
        return;
      } catch (retryErr) {
        const retryDiagnostics = await runDiagnostics(retryErr);
        throw new Error(retryDiagnostics.message);
      }
    }

    throw new Error(diagnostics.message);
  }, [contract, account, decimals]);

  const registerWallet = useCallback(async () => {
    if (!contract || !account) {
      throw new Error("Connect wallet before registering.");
    }
    const tx = await contract.registerWallet();
    await tx.wait();
  }, [contract, account]);

  const createWallet = useCallback(async () => {
    if (!contract || !account) {
      throw new Error("Connect wallet before creating.");
    }
    const tx = await contract.createWallet();
    await tx.wait();
  }, [contract, account]);

  const provisionWallet = useCallback(async ({ privateKey, mnemonic, claimFaucet = false }) => {
    if (!privateKey && !mnemonic) {
      throw new Error("Wallet credentials missing.");
    }

    const baseProvider = ensureBaseProvider();
    const signerWallet = privateKey
      ? new Wallet(privateKey.trim(), baseProvider)
      : Wallet.fromPhrase(mnemonic.trim(), baseProvider);

    const contractInstance = new Contract(contractConfig.address, contractConfig.abi, signerWallet);

    try {
      const alreadyRegistered = await contractInstance.registered(signerWallet.address);
      if (alreadyRegistered) {
        throw new Error("Wallet already exists on chain. Generate a fresh wallet instead.");
      }
    } catch (err) {
      if (err.code === "CALL_EXCEPTION") {
        throw new Error("Registration check failed. Confirm Ganache is running and synced.");
      }
      if (err.message?.includes("execution reverted")) {
        throw new Error("Registration check reverted. Restart the local chain and retry.");
      }
      throw err;
    }

    const createTx = await contractInstance.createWallet();
    await createTx.wait();

    if (claimFaucet) {
      const registerTx = await contractInstance.registerWallet();
      await registerTx.wait();
    }
  }, [ensureBaseProvider]);

  const cancelTransfer = useCallback(async (position) => {
    if (!contract || !account) {
      throw new Error("Connect wallet before managing transactions.");
    }
    const tx = await contract.cancelTransfer(position);
    await tx.wait();
  }, [contract, account]);

  const increasePriority = useCallback(async ({ position, to, amount, currentPriorityFee, newPriority }) => {
    if (!contract || !account) {
      throw new Error("Connect wallet before managing transactions.");
    }

    const trimmedAddress = to?.trim();
    if (!trimmedAddress || !isAddress(trimmedAddress)) {
      throw new Error("Recipient address is invalid.");
    }

    const desiredPriority = parseUnits(newPriority, decimals);
    const currentPriority = BigInt(currentPriorityFee ?? "0");
    if (desiredPriority <= currentPriority) {
      throw new Error("New priority must be greater than the current priority.");
    }

    const parsedAmount = BigInt(amount ?? "0");
    const baseFeeUnits = await contract.calculateFee(parsedAmount);
    const recipientRegistered = await contract.registered(trimmedAddress);

    if (!recipientRegistered) {
      throw new Error("Recipient wallet is no longer registered on-chain.");
    }

    const senderBalance = await contract.balanceOf(account);
    const refundedBalance = senderBalance + parsedAmount + baseFeeUnits + currentPriority;
    const totalCost = parsedAmount + baseFeeUnits + desiredPriority;

    if (refundedBalance < totalCost) {
      throw new Error("Balance after cancellation will not cover the higher priority fee.");
    }

    const cancelTx = await contract.cancelTransfer(position);
    await cancelTx.wait();

    let nonceOverride;
    try {
      const signer = contract.signer;
      if (signer && typeof signer.getNonce === "function") {
        nonceOverride = await signer.getNonce();
      } else if (contract.provider && typeof contract.provider.getTransactionCount === "function") {
        nonceOverride = await contract.provider.getTransactionCount(account, "latest");
      }
    } catch (nonceErr) {
      console.warn("Failed to resolve next nonce after cancellation", nonceErr);
    }

    try {
      const overrides = typeof nonceOverride === "number" || typeof nonceOverride === "bigint"
        ? { nonce: nonceOverride }
        : undefined;
      const queueTx = await contract.queueTransfer(trimmedAddress, parsedAmount, desiredPriority, overrides);
      await queueTx.wait();
    } catch (err) {
      if (err.code === "CALL_EXCEPTION") {
        throw new Error("Re-queue failed. Ensure the recipient stays registered and your balance covers the amount plus updated fees.");
      }
      throw err;
    }
  }, [contract, account, decimals]);

  const registerWithLocalSigner = useCallback(async (targetAddress) => {
    if (!rpcProvider) {
      throw new Error("Local Ganache connection not available.");
    }

    if (!targetAddress) {
      throw new Error("Address required to register.");
    }

    const signer = await rpcProvider.getSigner(targetAddress);
    const writableContract = new Contract(contractConfig.address, contractConfig.abi, signer);
    const tx = await writableContract.registerWallet();
    await tx.wait();
  }, [rpcProvider]);

  const createWithLocalSigner = useCallback(async (targetAddress) => {
    if (!rpcProvider) {
      throw new Error("Local Ganache connection not available.");
    }

    if (!targetAddress) {
      throw new Error("Address required to create wallet.");
    }

    const signer = await rpcProvider.getSigner(targetAddress);
    const writableContract = new Contract(contractConfig.address, contractConfig.abi, signer);
    const tx = await writableContract.createWallet();
    await tx.wait();
  }, [rpcProvider]);

  const seedWallet = useCallback(async (targetAddress, amount = "0.5") => {
    if (!rpcProvider || !contract) {
      throw new Error("Local Ganache connection not available to seed wallets.");
    }

    if (!targetAddress) {
      throw new Error("Wallet address required to seed funds.");
    }

    const minerAddress = await contract.miner();
    const signer = await rpcProvider.getSigner(minerAddress);
    const tx = await signer.sendTransaction({ to: targetAddress, value: parseEther(amount) });
    await tx.wait();
  }, [rpcProvider, contract]);

  const fetchAccounts = useCallback(async () => {
    const targetProvider = provider ?? rpcProvider;
    if (!targetProvider) {
      return [];
    }

    try {
      const accounts = await targetProvider.listAccounts();
      return accounts.map((acct) => (typeof acct === "string" ? acct : acct.address));
    } catch (err) {
      console.error("Failed to list accounts", err);
      return [];
    }
  }, [provider, rpcProvider]);

  const formattedProvider = useMemo(() => ({
    provider,
    contract,
    account,
    decimals,
    status,
    error,
    connectionType,
    connect,
    fetchWallets,
    fetchLedger,
    fetchMempool,
    fetchAborted,
    fetchContracts,
    submitTransfer,
    registerWallet,
    createWallet,
    connectWithSecret,
    disconnect,
    generateWallet,
    cancelTransfer,
    increasePriority,
    fetchAccounts,
    registerWithLocalSigner,
    createWithLocalSigner,
    provisionWallet,
    seedWallet,
    mineMempool,
    abortTransfer,
    createContractOffer,
    purchaseContractOffer,
    closeContractOffer,
    fetchContractResponses,
    hasPurchasedContract,
    getUnlockedAnswer
  }), [
    provider,
    contract,
    account,
    decimals,
    status,
    error,
    connectionType,
    connect,
    fetchWallets,
    fetchLedger,
    fetchMempool,
    fetchAborted,
    fetchContracts,
    submitTransfer,
    registerWallet,
    createWallet,
    connectWithSecret,
    disconnect,
    generateWallet,
    cancelTransfer,
    increasePriority,
    fetchAccounts,
    registerWithLocalSigner,
    createWithLocalSigner,
    provisionWallet,
    seedWallet,
    mineMempool,
    abortTransfer,
    createContractOffer,
    purchaseContractOffer,
    closeContractOffer,
    fetchContractResponses,
    hasPurchasedContract,
    getUnlockedAnswer
  ]);

  return formattedProvider;
}

export default useBlockchain;
