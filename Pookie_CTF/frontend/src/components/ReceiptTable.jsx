import PropTypes from "prop-types";
import { formatUnits } from "ethers";

import styles from "./ReceiptTable.module.css";

function ReceiptTable({
  title,
  emptyMessage,
  wallets,
  mempool,
  decimals,
  currentAccount,
  onCancelTx,
  onMinerAbort,
  actionState,
  readOnly,
  isMinerView
}) {
  const walletLookup = new Map(
    wallets.map((wallet) => [wallet.address.toLowerCase(), wallet])
  );
  const showActions = !readOnly && (onCancelTx || onMinerAbort);

  const renderActions = (tx, rowStatus, isOwner) => {
    if (readOnly || !showActions) {
      return <span className={styles.muted}>-</span>;
    }

    if (isOwner && onCancelTx) {
      return (
        <div className={styles.actionGroup}>
          <button
            type="button"
            className={styles.actionButtonSecondary}
            onClick={() => onCancelTx(tx)}
            disabled={
              rowStatus === "cancel" ||
              rowStatus === "minerAbort"
            }
          >
            {rowStatus === "cancel" ? "Cancelling…" : "Cancel"}
          </button>
        </div>
      );
    }

    const canAbortAsMiner =
      Boolean(onMinerAbort) &&
      isMinerView &&
      typeof tx.position !== "undefined" &&
      !isOwner;

    if (canAbortAsMiner) {
      return (
        <button
          type="button"
          className={styles.actionButtonSecondary}
          onClick={() => onMinerAbort(tx)}
          disabled={rowStatus === "minerAbort"}
        >
          {rowStatus === "minerAbort" ? "Aborting…" : "Abort as Miner"}
        </button>
      );
    }

  return <span className={styles.muted}>-</span>;
  };

  return (
    <div className={styles.card}>
      <div className={styles.header}>
        <h2>{title}</h2>
        <span className={styles.badge}>{mempool.length}</span>
      </div>
      {mempool.length === 0 ? (
        <p className={styles.empty}>{emptyMessage}</p>
      ) : (
        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Tx ID</th>
                <th>Hash</th>
                <th>Type</th>
                <th>Sender</th>
                <th>Recipient</th>
                <th>Amount (Bigcoin)</th>
                <th>Fees (Bigcoin)</th>
                <th>Queued At</th>
                <th>Updated</th>
                <th>Status</th>
                {showActions && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {mempool.map((tx, index) => {
                const sender = walletLookup.get(tx.from.toLowerCase());
                const recipient = walletLookup.get(tx.to.toLowerCase());
                const key = tx.position ?? index;
                const isOwner =
                  currentAccount &&
                  tx.from.toLowerCase() === currentAccount.toLowerCase();
                const rowStatus = actionState?.[tx.position] ?? actionState?.[key];

                const baseFee = tx.gasFee ?? "0";
                const priority = tx.priorityFee ?? "0";

                let totalFee = "0";
                try {
                  totalFee = formatUnits(
                    BigInt(baseFee) + BigInt(priority),
                    decimals
                  );
                } catch (err) {
                  totalFee = formatUnits(baseFee ?? "0", decimals);
                }

                const queuedAt = tx.timestamp
                  ? new Date(tx.timestamp).toLocaleString()
                  : "-";
                const updatedAt = tx.abortedAt
                  ? new Date(tx.abortedAt).toLocaleString()
                  : "-";
                const statusLabel = tx.abortedAt ? "Aborted" : "Queued";
                const typeValue = Number(tx.txType ?? 0);
                const typeLabel = typeValue === 1 ? "Contract" : "Transfer";
                const typeClass = typeValue === 1 ? styles.typeTagContract : styles.typeTagTransfer;

                return (
                  <tr key={`txn-${tx.id ?? key}`}>
                    <td>{tx.id ?? key}</td>
                    <td>
                      <code className={styles.hash}>{tx.txHash || "-"}</code>
                    </td>
                    <td>
                      <span className={`${styles.typeTag} ${typeClass}`}>{typeLabel}</span>
                    </td>
                    <td className={styles.addressCell}>{sender ? sender.address : tx.from}</td>
                    <td className={styles.addressCell}>{recipient ? recipient.address : tx.to}</td>
                    <td>{formatUnits(tx.amount, decimals)}</td>
                    <td>{totalFee}</td>
                    <td>{queuedAt}</td>
                    <td>{updatedAt}</td>
                    <td>
                      <span
                        className={
                          tx.abortedAt
                            ? styles.statusAborted
                            : styles.statusQueued
                        }
                      >
                        {statusLabel}
                      </span>
                    </td>
                    {showActions && (
                      <td className={styles.actionCell}>
                        {renderActions(tx, rowStatus, isOwner)}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

ReceiptTable.propTypes = {
  title: PropTypes.string,
  emptyMessage: PropTypes.string,
  wallets: PropTypes.arrayOf(
    PropTypes.shape({
      address: PropTypes.string.isRequired
    })
  ).isRequired,
  mempool: PropTypes.arrayOf(
    PropTypes.shape({
      position: PropTypes.number,
      id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
      txHash: PropTypes.string,
      from: PropTypes.string.isRequired,
      to: PropTypes.string.isRequired,
      amount: PropTypes.string.isRequired,
      gasFee: PropTypes.string.isRequired,
      priorityFee: PropTypes.string,
      timestamp: PropTypes.number.isRequired,
      abortedAt: PropTypes.number,
      txType: PropTypes.number
    })
  ).isRequired,
  decimals: PropTypes.number.isRequired,
  currentAccount: PropTypes.string,
  onCancelTx: PropTypes.func,
  onMinerAbort: PropTypes.func,
  actionState: PropTypes.object,
  readOnly: PropTypes.bool,
  isMinerView: PropTypes.bool
};

ReceiptTable.defaultProps = {
  title: "Pending Transactions",
  emptyMessage: "Mempool is empty.",
  currentAccount: "",
  onCancelTx: null,
  onMinerAbort: null,
  actionState: {},
  readOnly: false,
  isMinerView: false
};

export default ReceiptTable;
