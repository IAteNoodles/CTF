import { useEffect, useMemo, useState } from "react";
import PropTypes from "prop-types";
import styles from "./MinerControls.module.css";

function MinerControls({ account, minerAddress, mempoolCount, mineMempool, onMined }) {
  const [batchSize, setBatchSize] = useState("1");
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const isMiner = useMemo(() => {
    if (!account || !minerAddress) {
      return false;
    }
    return account.toLowerCase() === minerAddress.toLowerCase();
  }, [account, minerAddress]);

  useEffect(() => {
    if (status === "pending") {
      return;
    }
    if (mempoolCount === 0) {
      setBatchSize("1");
      return;
    }

    const parsed = Number(batchSize);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setBatchSize("1");
      return;
    }

    if (parsed > mempoolCount) {
      setBatchSize(String(mempoolCount));
    }
  }, [mempoolCount, status, batchSize]);

  const handleMine = async () => {
    setError("");
    setMessage("");

    const parsed = Number(batchSize);
    if (!Number.isInteger(parsed) || parsed <= 0) {
      setError("Batch size must be a positive integer.");
      return;
    }

    try {
      setStatus("pending");
  await mineMempool(parsed);
      setMessage(`Mined ${parsed} transaction${parsed === 1 ? "" : "s"} into a new block.`);
      if (onMined) {
        await onMined();
      }
    } catch (err) {
      console.error(err);
      setError(err.message || "Failed to mine mempool.");
    } finally {
      setStatus("idle");
    }
  };

  return (
    <div className={styles.card}>
      <h2>Miner Controls</h2>
      <p className={styles.helper}>Pending transactions: {mempoolCount}</p>
      {!isMiner && (
        <p className={styles.warning}>
          Connect the miner wallet (<span className={styles.minerAddress}>{minerAddress || "unknown"}</span>) to produce a block from the mempool.
        </p>
      )}

      <div className={styles.row}>
        <label className={styles.label} htmlFor="batch-size">Batch size</label>
        <input
          id="batch-size"
          className={styles.input}
          type="number"
          min="1"
          value={batchSize}
          onChange={(event) => setBatchSize(event.target.value)}
          disabled={status === "pending"}
        />
      </div>

      {error && <p className={styles.error}>{error}</p>}
      {message && <p className={styles.success}>{message}</p>}

      <button
        type="button"
        className={styles.button}
        onClick={handleMine}
        disabled={!isMiner || status === "pending" || mempoolCount === 0}
      >
        {status === "pending" ? "Mining…" : "Mine Mempool"}
      </button>
    </div>
  );
}

MinerControls.propTypes = {
  account: PropTypes.string,
  minerAddress: PropTypes.string,
  mempoolCount: PropTypes.number.isRequired,
  mineMempool: PropTypes.func.isRequired,
  onMined: PropTypes.func
};

MinerControls.defaultProps = {
  account: "",
  minerAddress: "",
  onMined: null
};

export default MinerControls;
