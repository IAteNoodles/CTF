import { useMemo, useState } from "react";
import PropTypes from "prop-types";
import styles from "./AboutPanel.module.css";

function AboutPanel({ minerDetails, stats, activeWallets, walletDirectory }) {
  const [lookupInput, setLookupInput] = useState("");
  const [lookupResult, setLookupResult] = useState(null);
  const [lookupNotice, setLookupNotice] = useState("");
  const [copyNotice, setCopyNotice] = useState("");
  const [showAllWallets, setShowAllWallets] = useState(false);

  const directoryIndex = useMemo(() => {
    const map = new Map();
    walletDirectory.forEach((wallet) => {
      if (!wallet?.address) return;
      map.set(wallet.address.toLowerCase(), wallet);
    });
    return map;
  }, [walletDirectory]);

  const activeWalletDetails = useMemo(() => {
    if (!activeWallets.length) {
      return [];
    }

    return activeWallets
      .map((wallet) => {
        const entry = directoryIndex.get(wallet.address.toLowerCase()) || {};
        const balanceRaw = entry.balanceRaw ?? wallet.balance ?? "0";
        let balanceValue = 0n;
        try {
          balanceValue = typeof balanceRaw === "bigint" ? balanceRaw : BigInt(balanceRaw);
        } catch (err) {
          console.error("Failed to parse wallet balance", wallet.address, err);
        }
        return {
          address: wallet.address,
          balance: wallet.balance,
          balanceRaw: balanceValue,
          isMiner: Boolean(wallet.isMiner || entry.isMiner),
          faucetClaimed: Boolean(entry.faucetClaimed)
        };
      })
      .sort((a, b) => {
        if (a.isMiner && !b.isMiner) return -1;
        if (!a.isMiner && b.isMiner) return 1;
        if (b.balanceRaw === a.balanceRaw) return a.address.localeCompare(b.address);
        return b.balanceRaw > a.balanceRaw ? 1 : -1;
      });
  }, [activeWallets, directoryIndex]);

  const walletList = useMemo(() => {
    if (showAllWallets) {
      return activeWalletDetails;
    }
    return activeWalletDetails.slice(0, 12);
  }, [activeWalletDetails, showAllWallets]);

  const hiddenWalletCount = activeWalletDetails.length - walletList.length;

  const handleLookup = (event) => {
    event.preventDefault();
    const normalized = lookupInput.trim().toLowerCase();
    if (!normalized) {
      setLookupResult(null);
      setLookupNotice("Enter a wallet id to search.");
      return;
    }

    const found = directoryIndex.get(normalized);
    if (!found) {
      setLookupResult(null);
      setLookupNotice("Wallet not found in the local ledger snapshot.");
      return;
    }

    setLookupResult(found);
    setLookupNotice("");
  };

  const handleClearLookup = () => {
    setLookupInput("");
    setLookupResult(null);
    setLookupNotice("");
  };

  const handleCopy = async (label, value) => {
    if (!value) return;
    setLookupNotice("");
    try {
      await navigator.clipboard.writeText(value);
      setCopyNotice(`${label} copied to clipboard.`);
    } catch (err) {
      console.error(err);
      setCopyNotice("Copy failed. Select and copy manually.");
    } finally {
      setTimeout(() => setCopyNotice(""), 2_000);
    }
  };

  return (
    <div className={styles.card}>
      <header className={styles.header}>
        <h2>Bigcoin Chain Overview</h2>
        <p>
          The Bigcoin Chain is a local-first Ethereum-style environment. It mirrors wallet onboarding, gas economics,
          mempool contention, and miner controls so investigations and rehearsals stay fast, predictable, and entirely on-prem.
        </p>
      </header>

      <div className={styles.grid}>

        <article className={styles.section}>
          <h3>Network Overview</h3>
          <p className={styles.helper}>
            This is the single place to review aggregate metrics, miner earnings, and activity totals.
          </p>
          <div className={styles.statsGrid}>
            <div className={styles.statItem}>
              <span className={styles.statLabel}>Blocks Mined</span>
              <span className={styles.statValue}>{stats.totalBlocks}</span>
            </div>
            <div className={styles.statItem}>
              <span className={styles.statLabel}>Mined Transactions</span>
              <span className={styles.statValue}>{stats.totalTransactions}</span>
            </div>
            <div className={styles.statItem}>
              <span className={styles.statLabel}>Value Moved</span>
              <span className={styles.statValue}>{stats.totalValueMoved} Bigcoin</span>
            </div>
            <div className={styles.statItem}>
              <span className={styles.statLabel}>Gas Fees</span>
              <span className={styles.statValue}>{stats.totalGasFees} Bigcoin</span>
            </div>
            <div className={styles.statItem}>
              <span className={styles.statLabel}>Priority Fees</span>
              <span className={styles.statValue}>{stats.totalPriorityFees} Bigcoin</span>
            </div>
            <div className={styles.statItem}>
              <span className={styles.statLabel}>Average Tx Value</span>
              <span className={styles.statValue}>{stats.averageTxValue} Bigcoin</span>
            </div>
          </div>
          <p className={styles.helper}>
            Total fees earned by the miner: <strong>{stats.totalFees} Bigcoin</strong>.
          </p>
        </article>

        <article className={styles.section}>
          <h3>Miner Details</h3>
          <dl className={styles.detailList}>
            <div>
              <dt>Address</dt>
              <dd><code className={`${styles.code} ${styles.minerAddress}`}>{minerDetails.address || "Not detected"}</code></dd>
            </div>
            <div>
              <dt>Blocks Mined</dt>
              <dd>{minerDetails.blocksMined}</dd>
            </div>
            <div>
              <dt>Balance</dt>
              <dd>{minerDetails.balance} Bigcoin</dd>
            </div>
            <div>
              <dt>Active Wallets</dt>
              <dd>{stats.activeWalletCount} / {stats.totalWallets} registered</dd>
            </div>
          </dl>
        </article>

        <article className={`${styles.section} ${styles.sectionWide}`}>
          <div className={styles.sectionHeaderRow}>
            <h3>Active Wallets</h3>
            {activeWalletDetails.length > 12 && (
              <button
                type="button"
                className={styles.sectionToggle}
                onClick={() => setShowAllWallets((value) => !value)}
              >
                {showAllWallets ? "Show fewer" : `Show all (${activeWalletDetails.length})`}
              </button>
            )}
          </div>
          <p className={styles.helper}>
            Monitoring {activeWalletDetails.length} funded wallet{activeWalletDetails.length === 1 ? "" : "s"}.
            Miner balances are highlighted first, followed by the richest participants.
          </p>
          {walletList.length ? (
            <div className={styles.walletListWrapper}>
              <ul className={styles.walletList}>
                {walletList.map((wallet) => (
                  <li key={wallet.address} className={styles.walletItem}>
                    <span className={wallet.isMiner ? `${styles.walletRole} ${styles.walletRoleMiner}` : styles.walletRole}>
                      {wallet.isMiner ? "Miner" : "Wallet"}
                    </span>
                    <code className={wallet.isMiner ? `${styles.walletAddress} ${styles.minerAddress}` : styles.walletAddress}>{wallet.address}</code>
                    <span className={styles.walletBalance}>{wallet.balance} Bigcoin</span>
                    <button
                      type="button"
                      className={styles.walletCopy}
                      onClick={() => handleCopy("Address", wallet.address)}
                    >
                      Copy address
                    </button>
                  </li>
                ))}
              </ul>
              {hiddenWalletCount > 0 && !showAllWallets && (
                <p className={styles.helperSmall}>+{hiddenWalletCount} more wallet{hiddenWalletCount === 1 ? "" : "s"} hidden.</p>
              )}
            </div>
          ) : (
            <p className={styles.helper}>No wallets with funds yet. Claim the faucet to populate this list.</p>
          )}
        </article>

        <article className={`${styles.section} ${styles.sectionWide}`}>
          <h3>Wallet Lookup</h3>
          <p className={styles.helper}>
            Paste a wallet id to inspect its latest balance, role, and faucet status from the cached ledger data.
          </p>
          <form className={styles.lookupForm} onSubmit={handleLookup}>
            <input
              className={styles.lookupField}
              placeholder="0x…"
              value={lookupInput}
              onChange={(event) => setLookupInput(event.target.value)}
              aria-label="Wallet id"
            />
            <div className={styles.lookupActions}>
              <button type="submit" className={styles.lookupButton}>Find Wallet</button>
              {lookupInput && (
                <button type="button" className={styles.lookupButtonSecondary} onClick={handleClearLookup}>
                  Clear
                </button>
              )}
            </div>
          </form>
          {(lookupNotice || copyNotice) && (
            <p className={lookupNotice ? styles.lookupNotice : styles.lookupSuccess}>
              {lookupNotice || copyNotice}
            </p>
          )}
          {lookupResult && (
            <dl className={styles.lookupDetails}>
              <div className={styles.lookupDetailRow}>
                <dt className={styles.lookupLabel}>Address</dt>
                <dd className={styles.lookupValue}>
                  <code className={lookupResult.isMiner ? `${styles.code} ${styles.minerAddress}` : styles.code}>{lookupResult.address}</code>
                  <button
                    type="button"
                    className={styles.lookupCopy}
                    onClick={() => handleCopy("Address", lookupResult.address)}
                  >
                    Copy
                  </button>
                </dd>
              </div>
              <div className={styles.lookupDetailRow}>
                <dt className={styles.lookupLabel}>Balance</dt>
                <dd className={styles.lookupValue}>{lookupResult.balance} Bigcoin</dd>
              </div>
              <div className={styles.lookupDetailRow}>
                <dt className={styles.lookupLabel}>Role</dt>
                <dd className={styles.lookupValue}>{lookupResult.isMiner ? "Miner" : "Wallet"}</dd>
              </div>
              <div className={styles.lookupDetailRow}>
                <dt className={styles.lookupLabel}>Faucet Claimed</dt>
                <dd className={styles.lookupValue}>{lookupResult.faucetClaimed ? "Yes" : "No"}</dd>
              </div>
            </dl>
          )}
          {!lookupResult && !lookupNotice && !copyNotice && (
            <p className={styles.lookupHint}>Lookup results will appear here once you search for a wallet id.</p>
          )}
        </article>
      </div>

      <footer className={styles.footer}>
        <p>
          Ready to dive in? Use the navigation above to connect, enqueue a transaction, and mine your first block.
          Everything stays local, fast, and entirely under your control.
        </p>
      </footer>
    </div>
  );
}

AboutPanel.propTypes = {
  minerDetails: PropTypes.shape({
    address: PropTypes.string,
    balance: PropTypes.string,
    blocksMined: PropTypes.number
  }).isRequired,
  stats: PropTypes.shape({
    totalBlocks: PropTypes.number.isRequired,
    totalTransactions: PropTypes.number.isRequired,
    totalValueMoved: PropTypes.string.isRequired,
    totalGasFees: PropTypes.string.isRequired,
    totalPriorityFees: PropTypes.string.isRequired,
    totalFees: PropTypes.string.isRequired,
    averageTxValue: PropTypes.string.isRequired,
    totalWallets: PropTypes.number.isRequired,
    activeWalletCount: PropTypes.number.isRequired
  }).isRequired,
  activeWallets: PropTypes.arrayOf(PropTypes.shape({
    address: PropTypes.string.isRequired,
    balance: PropTypes.string.isRequired,
    isMiner: PropTypes.bool
  })).isRequired,
  walletDirectory: PropTypes.arrayOf(PropTypes.shape({
    address: PropTypes.string.isRequired,
    balance: PropTypes.string.isRequired,
    balanceRaw: PropTypes.oneOfType([
      PropTypes.string,
      PropTypes.number
    ]),
    isMiner: PropTypes.bool,
    faucetClaimed: PropTypes.bool
  }))
};

AboutPanel.defaultProps = {
  walletDirectory: []
};

export default AboutPanel;
