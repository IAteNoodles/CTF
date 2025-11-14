import { useState } from "react";
import PropTypes from "prop-types";
import styles from "./TransferForm.module.css";

function TransferForm({ account, submitTransfer, onSubmitted }) {
  const [to, setTo] = useState("");
  const [amount, setAmount] = useState("0.0");
  const [priorityFee, setPriorityFee] = useState("0.0");
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState("");
  const isConnected = Boolean(account);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!isConnected) {
      setError("Connect your wallet to submit transfers.");
      return;
    }
    try {
      setStatus("pending");
      setError("");
      const sanitizedTo = to.trim();
      const sanitizedAmount = amount.toString().trim();
      const sanitizedPriority = priorityFee.toString().trim();
      await submitTransfer({ to: sanitizedTo, amount: sanitizedAmount, priorityFee: sanitizedPriority });
      setTo("");
      setAmount("0.0");
      setPriorityFee("0.0");
      if (onSubmitted) {
        onSubmitted();
      }
    } catch (err) {
      console.error(err);
      setError(err.message || "Failed to queue transfer.");
    } finally {
      setStatus("idle");
    }
  };

  return (
    <form className={styles.card} onSubmit={handleSubmit}>
      <h2>Queue Transfer</h2>
      <label className={styles.label} htmlFor="transfer-to">
        Recipient Address
      </label>
      <input
        id="transfer-to"
        className={styles.input}
        type="text"
        placeholder="0x..."
        value={to}
        onChange={(event) => setTo(event.target.value)}
        required
      />

      <label className={styles.label} htmlFor="transfer-amount">
  Amount (Bigcoin)
      </label>
      <input
        id="transfer-amount"
        className={styles.input}
        type="number"
        min="0"
        step="0.0001"
        value={amount}
        onChange={(event) => setAmount(event.target.value)}
        required
      />

      <label className={styles.label} htmlFor="transfer-priority">
  Priority Fee (Bigcoin)
      </label>
      <input
        id="transfer-priority"
        className={styles.input}
        type="number"
        min="0"
        step="0.0001"
        value={priorityFee}
        onChange={(event) => setPriorityFee(event.target.value)}
      />

      <p className={styles.helper}>Higher priority fees push your transfer to the front of the mempool and reward the miner.</p>

      {error && <p className={styles.error}>{error}</p>}

      <button
        type="submit"
        className={styles.submitButton}
        disabled={status === "pending" || !isConnected}
      >
        {status === "pending" ? "Submitting…" : "Queue Transfer"}
      </button>
    </form>
  );
}

TransferForm.propTypes = {
  account: PropTypes.string,
  submitTransfer: PropTypes.func.isRequired,
  onSubmitted: PropTypes.func
};

TransferForm.defaultProps = {
  account: "",
  onSubmitted: null
};

export default TransferForm;
