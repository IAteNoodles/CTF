import PropTypes from "prop-types";
import { formatUnits } from "ethers";
import styles from "./LedgerView.module.css";

function LedgerView({ ledger, decimals }) {
  return (
    <div className={styles.card}>
      <h2>Ledger Blocks</h2>
      {ledger.length === 0 ? (
        <p className={styles.empty}>No blocks mined yet.</p>
      ) : (
        <div className={styles.blockList}>
          {ledger.map((block) => (
            <div key={block.index} className={styles.block}>
              <div className={styles.blockHeader}>
                <div>
                  <span className={styles.blockLabel}>Block</span>
                  <span className={styles.blockValue}>#{block.index}</span>
                </div>
                <span className={styles.timestamp}>{new Date(block.timestamp).toLocaleString()}</span>
              </div>
              <div className={styles.metaRow}>
                <span className={styles.fieldLabel}>Hash</span>
                <code className={styles.hash} title={block.blockHash}>{block.blockHash}</code>
              </div>
              <div className={styles.metaRow}>
                <span className={styles.fieldLabel}>Prev Hash</span>
                <code className={styles.hash} title={block.previousHash}>{block.previousHash}</code>
              </div>
              <div className={styles.metaRow}>
                <span className={styles.fieldLabel}>Transactions</span>
                <span>{block.txCount}</span>
              </div>
              {block.transactions.length > 0 && (
                <div className={styles.tableWrapper}>
                  <table className={styles.table}>
                    <thead>
                      <tr>
                        <th>Tx ID</th>
                        <th>Type</th>
                        <th>Participants</th>
                        <th>Amounts</th>
                      </tr>
                    </thead>
                    <tbody>
                      {block.transactions.map((tx, index) => (
                        <tr key={`${block.index}-${tx.id ?? index}`}>
                          <td>{tx.id ?? index}</td>
                          <td>
                            <span className={`${styles.typeBadge} ${Number(tx.txType ?? 0) === 1 ? styles.typeBadgeContract : styles.typeBadgeTransfer}`}>
                              {Number(tx.txType ?? 0) === 1 ? "Contract" : "Transfer"}
                            </span>
                          </td>
                          <td>
                            <div className={styles.txField}>
                              <span className={styles.txLabel}>hash:</span>
                              <code className={styles.hash} title={tx.txHash}>{tx.txHash || "-"}</code>
                            </div>
                            <div className={styles.txField}>
                              <span className={styles.txLabel}>from:</span>
                              <span className={styles.txValue}>{tx.from}</span>
                            </div>
                            <div className={styles.txField}>
                              <span className={styles.txLabel}>to:</span>
                              <span className={styles.txValue}>{tx.to}</span>
                            </div>
                          </td>
                          <td>
                            <div className={styles.txField}>
                              <span className={styles.txLabel}>amount:</span>
                              <span className={styles.txValue}>{formatUnits(tx.amount, decimals)}</span>
                            </div>
                            <div className={styles.txField}>
                              <span className={styles.txLabel}>base gas:</span>
                              <span className={styles.txValue}>{formatUnits(tx.gasFee, decimals)}</span>
                            </div>
                            <div className={styles.txField}>
                              <span className={styles.txLabel}>priority:</span>
                              <span className={styles.txValue}>{formatUnits(tx.priorityFee ?? 0, decimals)}</span>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

LedgerView.propTypes = {
  ledger: PropTypes.arrayOf(
    PropTypes.shape({
      index: PropTypes.number.isRequired,
      timestamp: PropTypes.number.isRequired,
      previousHash: PropTypes.string.isRequired,
      blockHash: PropTypes.string.isRequired,
      txCount: PropTypes.number.isRequired,
      transactions: PropTypes.arrayOf(
        PropTypes.shape({
          from: PropTypes.string.isRequired,
          to: PropTypes.string.isRequired,
          amount: PropTypes.any.isRequired,
          gasFee: PropTypes.any.isRequired,
          priorityFee: PropTypes.any
        })
      ).isRequired
    })
  ).isRequired,
  decimals: PropTypes.number.isRequired
};

export default LedgerView;
