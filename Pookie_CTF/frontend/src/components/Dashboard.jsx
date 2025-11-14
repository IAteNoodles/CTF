import PropTypes from "prop-types";
import { useEffect, useMemo, useState } from "react";
import { formatUnits } from "ethers";
import ReceiptTable from "./ReceiptTable.jsx";
import LedgerView from "./LedgerView.jsx";
import TransferForm from "./TransferForm.jsx";
import UserActivity from "./UserActivity.jsx";
import HomeLanding from "./HomeLanding.jsx";
import LoginPanel from "./LoginPanel.jsx";
import AboutPanel from "./AboutPanel.jsx";
import MinerControls from "./MinerControls.jsx";
import ContractsPanel from "./ContractsPanel.jsx";
import useBlockchain from "../hooks/useBlockchain.js";
import styles from "./Dashboard.module.css";

function Dashboard({ activeSection, onNavigate }) {
  const {
    account,
    contract,
    decimals,
    fetchLedger,
    fetchWallets,
    fetchMempool,
    fetchAborted,
    fetchContracts,
    submitTransfer,
    connectWithSecret,
    error: providerError,
    generateWallet,
    cancelTransfer,
    provisionWallet,
    seedWallet,
    mineMempool,
    abortTransfer,
    createContractOffer,
    purchaseContractOffer,
    closeContractOffer,
    fetchContractResponses,
    getUnlockedAnswer,
    hasPurchasedContract
  } = useBlockchain();

  const [wallets, setWallets] = useState([]);
  const [ledger, setLedger] = useState([]);
  const [mempool, setMempool] = useState([]);
  const [aborted, setAborted] = useState([]);
  const [contracts, setContracts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [dataError, setDataError] = useState("");
  const [pendingTxActions, setPendingTxActions] = useState({});
  const [transactionTab, setTransactionTab] = useState("new");
  const [ledgerTab, setLedgerTab] = useState("overview");
  const [trackSearch, setTrackSearch] = useState("");
  const [trackPage, setTrackPage] = useState(0);
  const [selectedTrackKey, setSelectedTrackKey] = useState("");
  const [minerAddress, setMinerAddress] = useState("");
  const [trackModalEntry, setTrackModalEntry] = useState(null);
  const decimalsToUse = Number.isFinite(Number(decimals)) ? Number(decimals) : 18;
  
  const formatTokenAmount = (value) => {
    try {
      const asString = formatUnits(value, decimalsToUse);
      const numeric = Number(asString);
      if (!Number.isFinite(numeric)) {
        return asString;
      }
      const trimmed = numeric.toFixed(4).replace(/\.0+$/, "").replace(/(\.\d*?)0+$/, "$1");
      return trimmed === "" ? "0" : trimmed;
    } catch (err) {
      console.error("Failed to format token amount", err);
      return "0";
    }
  };

  const shortenAddress = (value) => {
    if (!value) {
      return "-";
    }
    return value;
  };

  const formatTimestamp = (value) => {
    const numeric = Number(value);
    if (!Number.isFinite(numeric) || numeric <= 0) {
      return "N/A";
    }
    const millis = numeric > 9_999_999_999 ? numeric : numeric * 1_000;
    const date = new Date(millis);
    if (Number.isNaN(date.getTime())) {
      return "N/A";
    }
    return date.toLocaleString();
  };

  const normalizeId = (value) => {
    if (value === null || value === undefined) {
      return "";
    }
    if (typeof value === "string") {
      return value;
    }
    try {
      return value.toString();
    } catch (err) {
      return String(value);
    }
  };

  const normalizeTimestampValue = (value) => {
    const numeric = Number(value);
    if (!Number.isFinite(numeric) || numeric <= 0) {
      return 0;
    }
    return numeric > 9_999_999_999 ? numeric : numeric * 1_000;
  };

  const refreshData = async () => {
    if (!contract) return;
    try {
      setLoading(true);
      const [walletData, ledgerData, mempoolData, abortedData, contractsData] = await Promise.all([
        fetchWallets(),
        fetchLedger(),
        fetchMempool(),
        fetchAborted(),
        fetchContracts()
      ]);
      setWallets(walletData);
      setLedger(ledgerData);
      setMempool(mempoolData);
      setAborted(abortedData);
      setContracts(contractsData);
      setDataError("");
    } catch (err) {
      console.error(err);
      setDataError(err.message || "Failed to load blockchain data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshData();
    const interval = setInterval(refreshData, 10_000);
    return () => clearInterval(interval);
  }, [contract]);

  useEffect(() => {
    if (activeSection !== "transactions") {
      setTransactionTab("new");
    }
  }, [activeSection]);

  useEffect(() => {
    if (activeSection !== "ledger") {
      setLedgerTab("overview");
      setTrackSearch("");
      setTrackPage(0);
      setSelectedTrackKey("");
      setTrackModalEntry(null);
    }
  }, [activeSection]);

  useEffect(() => {
    const fetchMinerAddress = async () => {
      if (!contract) return;
      try {
        const address = await contract.miner();
        setMinerAddress(address);
      } catch (err) {
        console.error("Failed to resolve miner address", err);
      }
    };

    fetchMinerAddress();
  }, [contract]);

  const minerWallet = useMemo(() => wallets.find((wallet) => wallet.isMiner), [wallets]);
  const activeWallet = useMemo(() => (
    account ? wallets.find((wallet) => wallet.address.toLowerCase() === account.toLowerCase()) : null
  ), [wallets, account]);

  useEffect(() => {
    if (!minerAddress && minerWallet?.address) {
      setMinerAddress(minerWallet.address);
    }
  }, [minerWallet, minerAddress]);

  const activeWallets = useMemo(() => {
    if (!wallets?.length) {
      return [];
    }

    return wallets
      .filter((wallet) => {
        try {
          const balanceRaw = wallet.balance ?? "0";
          return BigInt(balanceRaw) > 0n;
        } catch (err) {
          console.error("Failed to parse wallet balance", err);
          return false;
        }
      })
      .map((wallet) => {
        return {
          address: wallet.address,
          balance: formatTokenAmount(wallet.balance ?? "0"),
          isMiner: Boolean(wallet.isMiner)
        };
      });
  }, [wallets, decimalsToUse]);

  const walletDirectory = useMemo(() => wallets.map((wallet) => ({
    address: wallet.address,
    balance: formatTokenAmount(wallet.balance ?? "0"),
    balanceRaw: wallet.balance ?? "0",
    isMiner: Boolean(wallet.isMiner),
    faucetClaimed: Boolean(wallet.faucetClaimed)
  })), [wallets, decimalsToUse]);

  const minerDetails = useMemo(() => {
    const address = minerAddress || minerWallet?.address || "";
    const balanceSource = minerWallet?.balance ?? "0";
    const balance = formatTokenAmount(balanceSource);
    const mintedBlocks = ledger.length > 0 ? Math.max(ledger.length - 1, 0) : 0;

    return {
      address,
      balance,
      blocksMined: mintedBlocks
    };
  }, [minerAddress, minerWallet, ledger, decimalsToUse]);

  const blockchainStats = useMemo(() => {
    const mintedBlocks = ledger.length > 0 ? Math.max(ledger.length - 1, 0) : 0;
    const ledgerForStats = mintedBlocks > 0 ? ledger.slice(1) : [];

    const baseStats = {
      totalBlocks: mintedBlocks,
      totalTransactions: 0,
      totalValueMoved: "0",
      totalGasFees: "0",
      totalPriorityFees: "0",
      totalFees: "0",
      averageTxValue: "0",
      totalWallets: wallets.length,
      activeWalletCount: activeWallets.length
    };

    if (!ledgerForStats.length) {
      return baseStats;
    }

    let totalAmount = 0n;
    let totalGas = 0n;
    let totalPriority = 0n;
    let txCount = 0;

    const toBigInt = (value) => {
      if (!value) return 0n;
      if (typeof value === "bigint") return value;
      if (typeof value === "string") {
        try {
          return BigInt(value);
        } catch (err) {
          console.error("Failed to parse string as BigInt", value, err);
          return 0n;
        }
      }
      if (typeof value === "number") {
        return BigInt(Math.trunc(value));
      }
      if (typeof value === "object" && typeof value.toString === "function") {
        try {
          return BigInt(value.toString());
        } catch (err) {
          console.error("Failed to convert value to BigInt", err);
        }
      }
      return 0n;
    };

    for (const block of ledgerForStats) {
      const transactions = block.transactions || [];
      for (const tx of transactions) {
        txCount += 1;
        totalAmount += toBigInt(tx.amount?.toString?.() ?? tx.amount);
        totalGas += toBigInt(tx.gasFee?.toString?.() ?? tx.gasFee);
        totalPriority += toBigInt(tx.priorityFee?.toString?.() ?? tx.priorityFee);
      }
    }

    const totalFees = totalGas + totalPriority;

    try {
      baseStats.totalValueMoved = formatTokenAmount(totalAmount);
      baseStats.totalGasFees = formatTokenAmount(totalGas);
      baseStats.totalPriorityFees = formatTokenAmount(totalPriority);
      baseStats.totalFees = formatTokenAmount(totalFees);
      if (txCount > 0) {
        baseStats.averageTxValue = formatTokenAmount(totalAmount / BigInt(txCount));
      }
    } catch (err) {
      console.error("Failed to format blockchain stats", err);
    }

    baseStats.totalTransactions = txCount;
    return baseStats;
  }, [ledger, decimalsToUse, wallets, activeWallets]);

  const accountLower = account?.toLowerCase();
  const yourPendingMempool = useMemo(() => {
    if (!accountLower) return [];
    return mempool.filter((tx) => tx.from?.toLowerCase() === accountLower);
  }, [mempool, accountLower]);

  const yourHistory = useMemo(() => {
    if (!accountLower) return [];
    const entries = [];
    for (const block of ledger) {
      const blockIndex = block.index;
      const blockTimestampMs = typeof block.timestamp === "number" ? block.timestamp : Number(block.timestamp || 0);
      const transactions = block.transactions || [];
      for (const tx of transactions) {
        const from = tx.from;
        const to = tx.to;
        if (!from || !to) continue;
        const lowerFrom = from.toLowerCase();
        const lowerTo = to.toLowerCase();
        if (lowerFrom !== accountLower && lowerTo !== accountLower) {
          continue;
        }

        const direction = lowerFrom === accountLower ? "Sent" : "Received";
        const counterparty = direction === "Sent" ? to : from;
        const timestampMs = tx.timestamp ? Number(tx.timestamp) * 1000 : blockTimestampMs;
        const typeLabel = Number(tx.txType ?? 0) === 1 ? "Contract" : "Transfer";

        entries.push({
          blockIndex,
          direction,
          counterparty,
          amount: tx.amount?.toString?.() ?? tx.amount,
          gasFee: tx.gasFee?.toString?.() ?? tx.gasFee,
          priorityFee: tx.priorityFee?.toString?.() ?? tx.priorityFee ?? "0",
          timestamp: timestampMs,
          type: typeLabel
        });
      }
    }
    entries.sort((a, b) => b.timestamp - a.timestamp);
    return entries.slice(0, 12);
  }, [ledger, accountLower]);

  const mempoolCount = mempool.length;
  const isMinerAccount = Boolean(
    accountLower && minerDetails.address && accountLower === minerDetails.address.toLowerCase()
  );
  const latestBlockIndex = ledger.length
    ? (typeof ledger[ledger.length - 1].index !== "undefined"
      ? ledger[ledger.length - 1].index
      : ledger.length - 1)
    : null;

  const TRACK_PAGE_SIZE = 10;

  const collatedTransactions = useMemo(() => {
    const entries = [];

    for (const tx of mempool) {
      const timestamp = normalizeTimestampValue(tx.timestamp);
      const typeLabel = Number(tx.txType ?? 0) === 1 ? "Contract" : "Transfer";
      entries.push({
        key: `mempool-${normalizeId(tx.id) ?? tx.position}`,
        status: "Queued",
        scope: "Mempool",
        tx,
        timestamp,
        position: typeof tx.position !== "undefined" ? normalizeId(tx.position) : "",
        block: null,
        type: typeLabel
      });
    }

    for (const block of ledger) {
      const blockTimestamp = normalizeTimestampValue(block.timestamp);
      const blockTransactions = Array.isArray(block.transactions) ? block.transactions : [];
      for (const tx of blockTransactions) {
        const txTimestamp = normalizeTimestampValue(tx.timestamp) || blockTimestamp;
        const typeLabel = Number(tx.txType ?? 0) === 1 ? "Contract" : "Transfer";
        entries.push({
          key: `block-${block.index}-${normalizeId(tx.id)}`,
          status: "Mined",
          scope: `Block #${block.index}`,
          tx,
          block,
          timestamp: txTimestamp,
          position: "",
          type: typeLabel
        });
      }
    }

    for (const tx of aborted) {
      const abortedAt = normalizeTimestampValue(tx.abortedAt) || normalizeTimestampValue(tx.timestamp);
      const typeLabel = Number(tx.txType ?? 0) === 1 ? "Contract" : "Transfer";
      entries.push({
        key: `aborted-${normalizeId(tx.id)}`,
        status: "Aborted",
        scope: "Aborted",
        tx,
        block: null,
        timestamp: abortedAt,
        position: typeof tx.position !== "undefined" ? normalizeId(tx.position) : "",
        type: typeLabel
      });
    }

    entries.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
    return entries;
  }, [ledger, mempool, aborted]);

  const trimmedTrackSearch = trackSearch.trim();
  const normalizedTrackSearch = trimmedTrackSearch.toLowerCase();
  const trackSearchById = /^\d+$/.test(trimmedTrackSearch);
  const trackSearchIsHash = trimmedTrackSearch.startsWith("0x") && trimmedTrackSearch.length > 6;

  const trackResults = useMemo(() => {
    if (!normalizedTrackSearch) {
      return collatedTransactions;
    }

    return collatedTransactions.filter((entry) => {
      const idValue = normalizeId(entry.tx.id).toLowerCase();
      const hashValue = entry.tx.txHash?.toLowerCase?.() ?? "";
      const fromValue = entry.tx.from?.toLowerCase?.() ?? "";
      const toValue = entry.tx.to?.toLowerCase?.() ?? "";
      const positionValue = entry.position?.toLowerCase?.() ?? "";
      const blockIndexValue = typeof entry.block?.index !== "undefined" ? String(entry.block.index) : "";
      const blockHashValue = entry.block?.blockHash?.toLowerCase?.() ?? "";

      if (trackSearchById) {
        return idValue === trimmedTrackSearch
          || positionValue === trimmedTrackSearch
          || blockIndexValue === trimmedTrackSearch;
      }

      if (trackSearchIsHash) {
        return hashValue.includes(normalizedTrackSearch) || blockHashValue.includes(normalizedTrackSearch);
      }

      return (
        fromValue.includes(normalizedTrackSearch)
        || toValue.includes(normalizedTrackSearch)
        || hashValue.includes(normalizedTrackSearch)
        || blockHashValue.includes(normalizedTrackSearch)
        || entry.scope.toLowerCase().includes(normalizedTrackSearch)
        || entry.type?.toLowerCase?.().includes(normalizedTrackSearch)
      );
    });
  }, [collatedTransactions, normalizedTrackSearch, trackSearchById, trackSearchIsHash, trimmedTrackSearch]);

  useEffect(() => {
    setTrackPage(0);
  }, [trackSearch, collatedTransactions.length]);

  useEffect(() => {
    setSelectedTrackKey("");
  }, [trackSearch]);

  useEffect(() => {
    if (ledgerTab !== "track") {
      setTrackModalEntry(null);
    }
  }, [ledgerTab]);

  useEffect(() => {
    if (!trackModalEntry) {
      return;
    }

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setTrackModalEntry(null);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [trackModalEntry]);

  const totalTrackPages = Math.max(Math.ceil(trackResults.length / TRACK_PAGE_SIZE) - 1, 0);

  useEffect(() => {
    setTrackPage((prev) => Math.min(prev, totalTrackPages));
  }, [totalTrackPages]);

  const pagedTrackResults = useMemo(() => {
    const start = trackPage * TRACK_PAGE_SIZE;
    return trackResults.slice(start, start + TRACK_PAGE_SIZE);
  }, [trackResults, trackPage]);

  const trackRangeStart = trackResults.length ? trackPage * TRACK_PAGE_SIZE + 1 : 0;
  const trackRangeEnd = Math.min((trackPage + 1) * TRACK_PAGE_SIZE, trackResults.length);
  const hasTrackPrev = trackPage > 0;
  const hasTrackNext = (trackPage + 1) * TRACK_PAGE_SIZE < trackResults.length;

  useEffect(() => {
    if (selectedTrackKey && !collatedTransactions.some((entry) => entry.key === selectedTrackKey)) {
      setSelectedTrackKey("");
    }
  }, [collatedTransactions, selectedTrackKey]);

  const handleTrackSelect = (entry) => {
    if (!entry) {
      setSelectedTrackKey("");
      setTrackModalEntry(null);
      return;
    }
    setSelectedTrackKey(entry.key);
    setTrackModalEntry(entry);
  };

  const closeTrackModal = () => setTrackModalEntry(null);

  const clearPendingAction = (position) => {
    setPendingTxActions((prev) => {
      const next = { ...prev };
      delete next[position];
      return next;
    });
  };

  const handleCancelTx = async (tx) => {
    if (typeof tx.position === "undefined") {
      setDataError("Cannot cancel this transaction; missing position index.");
      return;
    }

    setPendingTxActions((prev) => ({ ...prev, [tx.position]: "cancel" }));
    setDataError("");
    try {
      await cancelTransfer(tx.position);
      await refreshData();
    } catch (err) {
      console.error(err);
      setDataError(err.message || "Failed to cancel transaction.");
    } finally {
      clearPendingAction(tx.position);
    }
  };

  const handleMinerAbort = async (tx) => {
    if (typeof tx.position === "undefined") {
      setDataError("Cannot abort this transaction; missing position index.");
      return;
    }

    setPendingTxActions((prev) => ({ ...prev, [tx.position]: "minerAbort" }));
    setDataError("");
    try {
      await abortTransfer(tx.position);
      await refreshData();
    } catch (err) {
      console.error(err);
      setDataError(err.message || "Failed to abort transaction as miner.");
    } finally {
      clearPendingAction(tx.position);
    }
  };

  const handleCreateContractOffer = async (payload) => {
    setDataError("");
    try {
      await createContractOffer(payload);
      await refreshData();
    } catch (err) {
      console.error(err);
      setDataError(err.message || "Failed to create contract.");
      throw err;
    }
  };

  const handlePurchaseContractOffer = async ({ contractId, answer }) => {
    setDataError("");
    try {
      await purchaseContractOffer({ contractId, answer });
      await refreshData();
    } catch (err) {
      console.error(err);
      setDataError(err.message || "Failed to complete contract purchase.");
      throw err;
    }
  };

  const handleCloseContractOffer = async (contractId) => {
    setDataError("");
    try {
      await closeContractOffer(contractId);
      await refreshData();
    } catch (err) {
      console.error(err);
      setDataError(err.message || "Failed to close contract.");
      throw err;
    }
  };

  const handleLoadContractResponses = async (contractId) => {
    try {
      return await fetchContractResponses(contractId);
    } catch (err) {
      console.error(err);
      setDataError(err.message || "Failed to load contract responses.");
      throw err;
    }
  };

  const handleFetchContractAnswer = async (contractId) => {
    try {
      return await getUnlockedAnswer(contractId);
    } catch (err) {
      console.error(err);
      setDataError(err.message || "Failed to load contract answer.");
      throw err;
    }
  };

  const handleCheckContractAccess = async (contractId) => {
    try {
      return await hasPurchasedContract(contractId);
    } catch (err) {
      console.error(err);
      setDataError(err.message || "Failed to verify contract access.");
      return false;
    }
  };

  const handleMinerLogin = async ({ secret, mode }) => {
    const trimmed = secret?.trim();
    if (!trimmed) {
      throw new Error("Miner credentials required.");
    }

    await connectWithSecret({ secret: trimmed, mode });
    await refreshData();
    setDataError("");
  };

  const combinedError = providerError || dataError;

  const handleClaimedWallet = async () => {
    await refreshData();
    setDataError("");
    if (onNavigate) {
      onNavigate("transactions");
    }
  };

  const renderTrackDetails = (entry, wrapperClass = styles.trackCardFull) => {
    if (!entry) {
      return null;
    }

    const txIdLabel = normalizeId(entry.tx.id) || "-";
    const txHashLabel = entry.tx.txHash || "-";
    const fromLabel = shortenAddress(entry.tx.from);
    const toLabel = shortenAddress(entry.tx.to);
  const amountLabel = `${formatTokenAmount(entry.tx.amount)} Bigcoin`;
    const baseFeeLabel = formatTokenAmount(entry.tx.gasFee);
    const priorityFeeLabel = formatTokenAmount(entry.tx.priorityFee || "0");
    const timestampLabel = formatTimestamp(entry.timestamp || entry.tx.timestamp);
    const positionLabel = typeof entry.tx.position !== "undefined" && entry.tx.position !== null
      ? `#${normalizeId(entry.tx.position)}`
      : null;
    const minedBlockLabel = entry.block ? `#${entry.block.index}` : null;
    const abortedAtLabel = entry.tx.abortedAt ? formatTimestamp(entry.tx.abortedAt) : null;
    const abortedByLabel = entry.tx.miner ? shortenAddress(entry.tx.miner) : null;

    return (
      <div className={wrapperClass}>
        <header className={styles.trackHeader}>
          <span className={styles.resultStatus}>{entry.status}</span>
          <span className={styles.resultScope}>{entry.scope}</span>
        </header>
        <dl className={styles.trackDetailsGrid}>
          <div>
            <dt>Tx ID</dt>
            <dd>{txIdLabel}</dd>
          </div>
          <div>
            <dt>Tx Hash</dt>
            <dd>
              <code className={styles.resultHash}>{txHashLabel}</code>
            </dd>
          </div>
          <div>
            <dt>From</dt>
            <dd>{fromLabel}</dd>
          </div>
          <div>
            <dt>To</dt>
            <dd>{toLabel}</dd>
          </div>
          <div>
            <dt>Amount</dt>
            <dd>{amountLabel}</dd>
          </div>
          <div>
            <dt>Fees</dt>
            <dd>
              {baseFeeLabel} + {priorityFeeLabel}
              <span className={styles.detailSuffix}> priority</span>
            </dd>
          </div>
          {positionLabel && (
            <div>
              <dt>Mempool Slot</dt>
              <dd>{positionLabel}</dd>
            </div>
          )}
          {abortedAtLabel && (
            <div>
              <dt>Aborted At</dt>
              <dd>{abortedAtLabel}</dd>
            </div>
          )}
          {abortedByLabel && (
            <div>
              <dt>Aborted By</dt>
              <dd>
                <span className={styles.minerHash}>{abortedByLabel}</span>
              </dd>
            </div>
          )}
          {minedBlockLabel && (
            <div>
              <dt>Mined Block</dt>
              <dd>{minedBlockLabel}</dd>
            </div>
          )}
          <div>
            <dt>Timestamp</dt>
            <dd>{timestampLabel}</dd>
          </div>
        </dl>
      </div>
    );
  };

  return (
    <div className={styles.dashboard}>
      {combinedError && <div className={styles.errorBanner}>{combinedError}</div>}

      {account && (
        <div className={styles.accountBanner}>
          <span>
            Logged in as <code className={styles.code}>{account}</code>
          </span>
          <span>
            Balance: {activeWallet ? `${formatTokenAmount(activeWallet.balance ?? "0")} Bigcoin` : loading ? "Loading…" : "0"}
          </span>
          {isMinerAccount && (
            <span>
              Blocks mined: {minerDetails.blocksMined}
            </span>
          )}
        </div>
      )}

      {activeSection === "home" && (
        <section className={styles.section}>
          <HomeLanding
            account={account}
            minerAddress={minerDetails.address}
            onShowLogin={() => onNavigate && onNavigate("login")}
            onMinerLogin={handleMinerLogin}
          />
        </section>
      )}

      {activeSection === "login" && (
        <section className={styles.section}>
          <LoginPanel
            connectWithSecret={connectWithSecret}
            generateWallet={generateWallet}
            seedWallet={seedWallet}
            provisionWallet={provisionWallet}
            onRefresh={refreshData}
            onClaimed={handleClaimedWallet}
            activeWallets={activeWallets}
          />
        </section>
      )}
      {activeSection === "transactions" && (
        <section className={styles.section}>
          <header className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>Transactions</h2>
            <p className={styles.sectionDescription}>
              Queue new transfers, track pending mempool entries, and review mined history without leaving this page.
            </p>
          </header>
          <div className={styles.tabBar} role="tablist" aria-label="Transactions">
            <button
              type="button"
              className={transactionTab === "new" ? styles.tabButtonActive : styles.tabButton}
              onClick={() => setTransactionTab("new")}
            >
              New Transfer
            </button>
            <button
              type="button"
              className={transactionTab === "pending" ? styles.tabButtonActive : styles.tabButton}
              onClick={() => setTransactionTab("pending")}
            >
              Pending
            </button>
            <button
              type="button"
              className={transactionTab === "history" ? styles.tabButtonActive : styles.tabButton}
              onClick={() => setTransactionTab("history")}
            >
              History
            </button>
            {isMinerAccount && (
              <button
                type="button"
                className={transactionTab === "miner" ? styles.tabButtonActive : styles.tabButton}
                onClick={() => setTransactionTab("miner")}
              >
                Miner Controls
              </button>
            )}
          </div>
          <div className={styles.tabPanel}>
            <div className={styles.transactionsLayout}>
              <div className={styles.transactionsMain}>
                {transactionTab === "new" ? (
                  account ? (
                    <TransferForm
                      account={account}
                      submitTransfer={submitTransfer}
                      onSubmitted={refreshData}
                    />
                  ) : (
                    <div className={styles.placeholderCard}>
                      <h3>Login required</h3>
                      <p>Connect or register a wallet before queuing transactions.</p>
                      <button
                        type="button"
                        className={styles.primaryButton}
                        onClick={() => onNavigate && onNavigate("login")}
                      >
                        Go to Login
                      </button>
                    </div>
                  )
                ) : transactionTab === "pending" || transactionTab === "history" ? (
                  <UserActivity
                    account={account}
                    wallets={wallets}
                    pending={yourPendingMempool}
                    history={yourHistory}
                    decimals={decimalsToUse}
                    onCancelTx={handleCancelTx}
                    actionState={pendingTxActions}
                    mode={transactionTab === "pending" ? "pendingOnly" : "historyOnly"}
                  />
                ) : (
                  <div className={styles.minerControlsGrid}>
                    <MinerControls
                      account={account}
                      minerAddress={minerDetails.address}
                      mempoolCount={mempoolCount}
                      mineMempool={mineMempool}
                      onMined={refreshData}
                    />
                    <ReceiptTable
                      title="Queued Transactions"
                      emptyMessage="Mempool is empty."
                      wallets={wallets}
                      mempool={mempool}
                      decimals={decimalsToUse}
                      currentAccount={account}
                      actionState={pendingTxActions}
                      onMinerAbort={handleMinerAbort}
                      isMinerView
                    />
                  </div>
                )}
              </div>
              {isMinerAccount && transactionTab !== "miner" && (
                <aside className={styles.transactionsSidebar}>
                  <MinerControls
                    account={account}
                    minerAddress={minerDetails.address}
                    mempoolCount={mempoolCount}
                    mineMempool={mineMempool}
                    onMined={refreshData}
                  />
                </aside>
              )}
            </div>
          </div>
        </section>
      )}

      {activeSection === "contracts" && (
        <section className={styles.section}>
          <header className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>Contracts Marketplace</h2>
            <p className={styles.sectionDescription}>
              Create challenges, sell flag hints, or answer miner bounties. Every contract lives on-chain with enforced
              payouts and usage limits.
            </p>
          </header>
          <ContractsPanel
            account={account}
            isMinerAccount={isMinerAccount}
            contracts={contracts}
            formatTokenAmount={formatTokenAmount}
            formatTimestamp={formatTimestamp}
            shortenAddress={shortenAddress}
            onCreate={handleCreateContractOffer}
            onPurchase={handlePurchaseContractOffer}
            onClose={handleCloseContractOffer}
            onLoadResponses={handleLoadContractResponses}
            onFetchAnswer={handleFetchContractAnswer}
            onCheckAccess={handleCheckContractAccess}
            loading={loading}
          />
        </section>
      )}

      {activeSection === "ledger" && (
        <section className={styles.section}>
          <header className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>Public Ledger</h2>
            <p className={styles.sectionDescription}>
              Inspect every block and the live mempool. This view is always available, even without logging in.
            </p>
          </header>
          <div className={styles.tabBar} role="tablist" aria-label="Ledger views">
            <button
              type="button"
              className={ledgerTab === "overview" ? styles.tabButtonActive : styles.tabButton}
              onClick={() => setLedgerTab("overview")}
            >
              Network Overview
            </button>
            <button
              type="button"
              className={ledgerTab === "ledger" ? styles.tabButtonActive : styles.tabButton}
              onClick={() => setLedgerTab("ledger")}
            >
              Blocks
            </button>
            <button
              type="button"
              className={ledgerTab === "mempool" ? styles.tabButtonActive : styles.tabButton}
              onClick={() => setLedgerTab("mempool")}
            >
              Live Mempool
            </button>
            <button
              type="button"
              className={ledgerTab === "aborted" ? styles.tabButtonActive : styles.tabButton}
              onClick={() => setLedgerTab("aborted")}
            >
              Aborted
            </button>
            <button
              type="button"
              className={ledgerTab === "track" ? styles.tabButtonActive : styles.tabButton}
              onClick={() => setLedgerTab("track")}
            >
              Track Transaction
            </button>
            <button
              type="button"
              className={ledgerTab === "about" ? styles.tabButtonActive : styles.tabButton}
              onClick={() => setLedgerTab("about")}
            >
              About
            </button>
          </div>
          <div className={styles.tabPanel}>
            {ledgerTab === "track" ? (
              <div className={styles.trackMain}>
                <div className={styles.trackIntro}>
                  <h3>Track a Transaction</h3>
                  <p>Search the ledger and click Track on any result to open a detailed popup.</p>
                </div>
                <div className={styles.trackCardFull}>
                  <header className={styles.trackHeader}>
                    <div className={styles.trackHeadingGroup}>
                      <h4 className={styles.trackSubheading}>Search</h4>
                      <p className={styles.trackSummary}>
                        Filter by hash, address, transaction id, mined block, or mempool slot.
                      </p>
                    </div>
                    {trackResults.length > 0 && (
                      <span className={styles.trackCount}>
                        Showing {trackRangeStart} - {trackRangeEnd} of {trackResults.length}
                      </span>
                    )}
                  </header>
                  <div className={styles.trackRow}>
                    <input
                      id="track-search"
                      className={styles.searchInput}
                      type="text"
                      value={trackSearch}
                      onChange={(event) => setTrackSearch(event.target.value)}
                      placeholder="Search by hash, address, id, block, or slot"
                      aria-label="Filter transactions"
                    />
                    {trackSearch && (
                      <button type="button" className={styles.clearButton} onClick={() => setTrackSearch("")}>
                        Clear search
                      </button>
                    )}
                  </div>
                  {trackResults.length ? (
                    <>
                      <ul className={styles.resultList}>
                        {pagedTrackResults.map((entry) => {
                          const txIdLabel = normalizeId(entry.tx.id) || "-";
                          const hashLabel = entry.tx.txHash || "-";
                          const fromLabel = entry.tx.from || "-";
                          const toLabel = entry.tx.to || "-";
                          const amountLabel = `${formatTokenAmount(entry.tx.amount)} Bigcoin`;
                          const timestampLabel = formatTimestamp(entry.timestamp);
                          const isActive = entry.key === selectedTrackKey;
                          return (
                            <li
                              key={entry.key}
                              className={isActive ? `${styles.resultRow} ${styles.resultRowActive}` : styles.resultRow}
                            >
                              <div className={styles.resultHeader}>
                                <span className={styles.resultStatus}>{entry.status}</span>
                                <span className={styles.resultScope}>{entry.scope}</span>
                                <span className={styles.resultMeta}>{timestampLabel}</span>
                              </div>
                              <div className={styles.resultBody}>
                                <div>
                                  <span className={styles.resultLabel}>Tx ID</span>
                                  <span className={styles.resultValue}>{txIdLabel}</span>
                                </div>
                                <div>
                                  <span className={styles.resultLabel}>Tx Hash</span>
                                  <code className={styles.resultHash}>{hashLabel}</code>
                                </div>
                                <div>
                                  <span className={styles.resultLabel}>From</span>
                                  <span className={styles.resultValue}>{fromLabel}</span>
                                </div>
                                <div>
                                  <span className={styles.resultLabel}>To</span>
                                  <span className={styles.resultValue}>{toLabel}</span>
                                </div>
                                <div>
                                  <span className={styles.resultLabel}>Amount</span>
                                  <span className={styles.resultValue}>{amountLabel}</span>
                                </div>
                              </div>
                              <div className={styles.resultFooter}>
                                <div>
                                  <span className={styles.resultLabel}>Timestamp</span>
                                  <span className={styles.resultValue}>{timestampLabel}</span>
                                </div>
                                {typeof entry.tx.position !== "undefined" && entry.tx.position !== null && (
                                  <div>
                                    <span className={styles.resultLabel}>Slot</span>
                                    <span className={styles.resultValue}>#{normalizeId(entry.tx.position)}</span>
                                  </div>
                                )}
                                {entry.block && (
                                  <div>
                                    <span className={styles.resultLabel}>Block</span>
                                    <span className={styles.resultValue}>#{entry.block.index}</span>
                                  </div>
                                )}
                              </div>
                              <button type="button" className={styles.trackLink} onClick={() => handleTrackSelect(entry)}>
                                Track
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                      <div className={styles.trackPagination}>
                        <button
                          type="button"
                          className={styles.trackPageButton}
                          onClick={() => setTrackPage((prev) => Math.max(prev - 1, 0))}
                          disabled={!hasTrackPrev}
                        >
                          Previous
                        </button>
                        <span className={styles.trackPaginationInfo}>
                          Page {trackPage + 1} of {totalTrackPages + 1}
                        </span>
                        <button
                          type="button"
                          className={styles.trackPageButton}
                          onClick={() => setTrackPage((prev) => prev + 1)}
                          disabled={!hasTrackNext}
                        >
                          Next
                        </button>
                      </div>
                    </>
                  ) : (
                    <p className={styles.muted}>No transactions match your search yet. Try a different query or clear the filter.</p>
                  )}
                </div>
              </div>
            ) : ledgerTab === "overview" ? (
              <div className={styles.stack}>
                <div className={styles.ledgerCard}>
                  <div className={styles.ledgerHeader}>
                    <h3>Network Snapshot</h3>
                    <p>Current chain health, miner capacity, and queue depth.</p>
                  </div>
                  <div className={styles.statGrid}>
                    <div className={styles.statItem}>
                      <span className={styles.statLabel}>Pending</span>
                      <span className={styles.statValue}>{mempoolCount}</span>
                    </div>
                    <div className={styles.statItem}>
                      <span className={styles.statLabel}>Aborted</span>
                      <span className={styles.statValue}>{aborted.length}</span>
                    </div>
                    <div className={styles.statItem}>
                      <span className={styles.statLabel}>Blocks</span>
                      <span className={styles.statValue}>{latestBlockIndex ?? "0"}</span>
                    </div>
                    <div className={styles.statItem}>
                      <span className={styles.statLabel}>Miner Fees Earned</span>
                      <span className={styles.statValue}>{blockchainStats.totalFees} Bigcoin</span>
                    </div>
                  </div>
                  <p className={styles.muted}>Miner balance: {minerDetails.balance || "0"} Bigcoin</p>
                  <p className={styles.muted}>
                    Miner address: <code className={`${styles.code} ${styles.minerHash}`} title={minerDetails.address || ""}>{shortenAddress(minerDetails.address)}</code>
                  </p>
                  <p className={styles.muted}>Active wallets: {blockchainStats.activeWalletCount} / {blockchainStats.totalWallets}</p>
                  <p className={styles.muted}>Last refresh: {new Date().toLocaleTimeString()}</p>
                </div>
              </div>
            ) : ledgerTab === "about" ? (
              <AboutPanel
                minerDetails={minerDetails}
                stats={blockchainStats}
                activeWallets={activeWallets}
                walletDirectory={walletDirectory}
              />
            ) : (
              <div className={styles.ledgerMain}>
                {ledgerTab === "ledger" ? (
                  <LedgerView ledger={ledger} decimals={decimalsToUse} />
                ) : ledgerTab === "mempool" ? (
                  <ReceiptTable
                    title="Live Mempool"
                    emptyMessage="Mempool is empty."
                    wallets={wallets}
                    mempool={mempool}
                    decimals={decimalsToUse}
                    currentAccount={account}
                    onCancelTx={handleCancelTx}
                    actionState={pendingTxActions}
                  />
                ) : (
                  <ReceiptTable
                    title="Aborted Transactions"
                    emptyMessage="No transactions have been aborted by the miner."
                    wallets={wallets}
                    mempool={aborted}
                    decimals={decimalsToUse}
                    currentAccount={account}
                    actionState={pendingTxActions}
                    readOnly
                  />
                )}
              </div>
            )}
          </div>
        </section>
      )}

      {trackModalEntry && (
        <div className={styles.modalOverlay} role="presentation" onClick={closeTrackModal}>
          <div
            className={styles.modalContent}
            role="dialog"
            aria-modal="true"
            aria-labelledby="track-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className={styles.modalHeader}>
              <h3 id="track-modal-title">Transaction Details</h3>
              <button type="button" className={styles.modalClose} onClick={closeTrackModal} aria-label="Close">
                ×
              </button>
            </div>
            {renderTrackDetails(trackModalEntry, styles.modalCard)}
          </div>
        </div>
      )}
    </div>
  );
}

Dashboard.propTypes = {
  activeSection: PropTypes.oneOf(["home", "login", "transactions", "contracts", "ledger"]).isRequired,
  onNavigate: PropTypes.func
};

Dashboard.defaultProps = {
  onNavigate: null
};

export default Dashboard;
