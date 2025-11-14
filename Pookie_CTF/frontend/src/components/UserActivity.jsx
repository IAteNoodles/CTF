import PropTypes from "prop-types";
import { formatUnits } from "ethers";
import ReceiptTable from "./ReceiptTable.jsx";
import styles from "./UserActivity.module.css";

const shorten = (value) => {
  if (!value) return "-";
  return `${value.slice(0, 6)}…${value.slice(-4)}`;
};

function UserActivity({
  account,
  wallets,
  pending,
  history,
  decimals,
  onCancelTx,
  actionState,
  mode
}) {
  const viewMode = mode ?? "combined";

  if (!account) {
    return (
      <div className={styles.placeholder}>
        <h3>Connect to view your activity</h3>
        <p>Use the Login option to connect a wallet before reviewing personal transactions.</p>
      </div>
    );
  }

  const historyCard = (
    <div className={styles.historyCard}>
      <div className={styles.historyHeader}>
        <h3>Recent On-Chain Activity</h3>
        <span className={styles.historyBadge}>{history.length}</span>
      </div>
      {history.length === 0 ? (
        <p className={styles.empty}>Once one of your transactions is mined it will appear here.</p>
      ) : (
        <div className={styles.historyTableWrapper}>
          <table className={styles.historyTable}>
            <thead>
              <tr>
                <th>Direction</th>
                <th>Type</th>
                <th>Counterparty</th>
                <th>Amount (Bigcoin)</th>
                <th>Fees (Bigcoin)</th>
                <th>Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {history.map((entry) => {
                const totalFee = (() => {
                  try {
                    const base = BigInt(entry.gasFee ?? "0");
                    const priority = BigInt(entry.priorityFee ?? "0");
                    return formatUnits(base + priority, decimals);
                  } catch (err) {
                    return "0";
                  }
                })();
                const amountFormatted = formatUnits(entry.amount ?? "0", decimals);
                const ts = new Date(entry.timestamp).toLocaleString();
                const typeLabel = entry.type === "Contract" ? "Contract" : "Transfer";
                const typeClass = entry.type === "Contract" ? styles.typeTagContract : styles.typeTagTransfer;
                return (
                    <tr key={`${entry.blockIndex}-${entry.timestamp}-${entry.counterparty}`}>
                    <td>
                      <span className={entry.direction === "Sent" ? styles.sentTag : styles.receivedTag}>
                        {entry.direction}
                      </span>
                    </td>
                    <td>
                      <span className={`${styles.typeTag} ${typeClass}`}>{typeLabel}</span>
                    </td>
                    <td className={styles.counterpartyCell}>{shorten(entry.counterparty)}</td>
                    <td>{amountFormatted}</td>
                    <td>{totalFee}</td>
                    <td>{ts}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );

  if (viewMode === "pendingOnly") {
    return (
      <div className={styles.pendingColumn}>
        <ReceiptTable
          title="Pending Queue"
          emptyMessage="No pending transfers right now."
          wallets={wallets}
          mempool={pending}
          decimals={decimals}
          currentAccount={account}
          onCancelTx={onCancelTx}
          actionState={actionState}
        />
      </div>
    );
  }

  if (viewMode === "historyOnly") {
    return historyCard;
  }

  return (
    <div className={styles.activityGrid}>
      <div className={styles.pendingColumn}>
        <ReceiptTable
          title="Pending Queue"
          emptyMessage="No pending transfers right now."
          wallets={wallets}
          mempool={pending}
          decimals={decimals}
          currentAccount={account}
          onCancelTx={onCancelTx}
          actionState={actionState}
        />
      </div>

      {historyCard}
    </div>
  );
}

UserActivity.propTypes = {
  account: PropTypes.string,
  wallets: PropTypes.arrayOf(
    PropTypes.shape({
      address: PropTypes.string.isRequired
    })
  ).isRequired,
  pending: PropTypes.arrayOf(
    PropTypes.shape({
      position: PropTypes.number,
      from: PropTypes.string,
      to: PropTypes.string,
      amount: PropTypes.string,
      gasFee: PropTypes.string,
      priorityFee: PropTypes.string,
      timestamp: PropTypes.number,
      txType: PropTypes.number
    })
  ).isRequired,
  history: PropTypes.arrayOf(
    PropTypes.shape({
      blockIndex: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
      direction: PropTypes.string,
      counterparty: PropTypes.string,
      amount: PropTypes.oneOfType([PropTypes.string, PropTypes.object]),
      gasFee: PropTypes.oneOfType([PropTypes.string, PropTypes.object]),
      priorityFee: PropTypes.oneOfType([PropTypes.string, PropTypes.object]),
      timestamp: PropTypes.number,
      type: PropTypes.string
    })
  ).isRequired,
  decimals: PropTypes.number.isRequired,
  onCancelTx: PropTypes.func,
  actionState: PropTypes.object,
  mode: PropTypes.oneOf(["combined", "pendingOnly", "historyOnly"])
};

UserActivity.defaultProps = {
  account: "",
  onCancelTx: null,
  actionState: {},
  mode: "combined"
};

export default UserActivity;
