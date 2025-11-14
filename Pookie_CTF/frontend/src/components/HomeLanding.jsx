import { useMemo, useState } from "react";
import PropTypes from "prop-types";
import styles from "./HomeLanding.module.css";

const shorten = (value) => {
  if (!value) return "Unknown";
  return `${value.slice(0, 6)}…${value.slice(-4)}`;
};

function HomeLanding({ account, minerAddress, onShowLogin, onMinerLogin }) {
  const backendBaseUrl = useMemo(() => {
    const raw = import.meta.env?.VITE_BACKEND_URL;
    if (typeof raw === "string" && raw.trim()) {
      return raw.trim().replace(/\/$/, "");
    }
    return "http://127.0.0.1:5000";
  }, []);

  const [password, setPassword] = useState("");
  const [status, setStatus] = useState("idle");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [minerSecrets, setMinerSecrets] = useState(null);
  const [sessionToken, setSessionToken] = useState("");
  const [downloadStatus, setDownloadStatus] = useState("idle");
  const [downloadError, setDownloadError] = useState("");

  const resetFeedback = () => {
    setMessage("");
    setError("");
    setDownloadError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    resetFeedback();

    const trimmedPassword = password.trim();
    if (!trimmedPassword) {
      setStatus("idle");
      setMessage("");
      setError("Enter the miner password first.");
      return;
    }

    try {
      setStatus("pending");
      setMinerSecrets(null);
      setSessionToken("");
      setMessage("Verifying password…");

      const response = await fetch(`${backendBaseUrl}/api/miner/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ password: trimmedPassword })
      });

      const payload = await response.json().catch(() => ({}));

      if (!response.ok || payload?.success === false) {
        const reason = payload?.error || `Request failed with status ${response.status}`;
        throw new Error(reason);
      }

      const secrets = payload?.miner || {};
      const token = payload?.token || "";

      setMinerSecrets(secrets);
      setSessionToken(token);
      setStatus("authenticated");
      setMessage("Password accepted. Miner credentials unlocked.");

      if (typeof onMinerLogin === "function" && secrets?.privateKey) {
        try {
          await onMinerLogin({ secret: secrets.privateKey, mode: "privateKey" });
          setStatus("connected");
          setMessage("Miner wallet connected. Mining controls unlocked.");
        } catch (loginError) {
          setStatus("authenticated");
          setError(
            loginError?.message || "Miner wallet connection failed. Download the credentials and connect manually."
          );
        }
      }
    } catch (err) {
      console.error(err);
      setStatus("idle");
      setMinerSecrets(null);
      setSessionToken("");
      setMessage("");
      setError(err?.message || "Failed to connect miner wallet.");
      return;
    }

    setPassword("");
  };

  const handleReset = () => {
    setPassword("");
    setStatus("idle");
    setMinerSecrets(null);
    setSessionToken("");
    setDownloadStatus("idle");
    resetFeedback();
  };

  const handleDownload = async () => {
    setDownloadError("");

    if (!sessionToken) {
      setDownloadError("Unlock the miner first before downloading credentials.");
      return;
    }

    if (typeof window === "undefined") {
      setDownloadError("Downloads are only available in the browser.");
      return;
    }

    try {
      setDownloadStatus("pending");
      const response = await fetch(`${backendBaseUrl}/api/miner/credentials`, {
        headers: {
          Authorization: `Bearer ${sessionToken}`
        }
      });

      if (!response.ok) {
        const errorBody = await response.json().catch(() => ({}));
        const reason = errorBody?.error || `Download failed with status ${response.status}`;
        throw new Error(reason);
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "miner-credentials.txt";
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      window.URL.revokeObjectURL(url);
      setDownloadStatus("complete");
    } catch (err) {
      console.error(err);
      setDownloadStatus("idle");
      setDownloadError(err?.message || "Failed to download miner credentials.");
    }
  };

  const unlockLabel = status === "pending"
    ? "Verifying…"
    : status === "connected"
      ? "Connected"
      : "Unlock Miner";

  const resolvedMinerAddress = minerSecrets?.address || minerAddress;
  const isMinerAccount = account && resolvedMinerAddress
    ? account.toLowerCase() === resolvedMinerAddress.toLowerCase()
    : false;

  return (
    <div className={styles.landing}>
      <header className={styles.header}>
        <h2>Bigcoin Chain Access</h2>
        <p>
          Pick how you want to join the local blockchain. Start with a regular wallet and explore the public ledger in
          read-only mode.
        </p>
      </header>

      <div className={styles.actions}>
        <section className={styles.card}>
          <h3>Wallet Login &amp; Registration</h3>
          <p>Use an existing wallet ID or spin up a brand-new wallet from the login screen.</p>
          <div className={styles.buttonRow}>
            <button type="button" className={styles.primaryButton} onClick={onShowLogin}>
              Go to Login
            </button>
          </div>
        </section>

        <section className={styles.card}>
          <h3>Miner Wallet Access</h3>
          <p>
            Unlock the official miner credentials with the shared password. Once authenticated, you can download the
            private key and mnemonic or auto-connect the mining controls.
          </p>
          <p className={styles.helper}>
            Expected miner address: <code className={`${styles.code} ${styles.minerAddress}`}>{shorten(resolvedMinerAddress)}</code>
          </p>
          {account && (
            <p className={styles.notice}>
              Currently connected as <code className={isMinerAccount ? `${styles.code} ${styles.minerAddress}` : styles.code}>{shorten(account)}</code>.
            </p>
          )}

          <form className={styles.passwordForm} onSubmit={handleSubmit}>
            <label className={styles.inputLabel} htmlFor="miner-password">
              <span>Miner Password</span>
              <input
                id="miner-password"
                className={styles.passwordInput}
                type="password"
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  resetFeedback();
                }}
                placeholder="Enter the shared password"
                autoComplete="off"
                spellCheck={false}
              />
            </label>

            <p className={styles.helper}>
              Password-protected downloads stay server-side. Sessions expire automatically after a short period for Bigcoin fairness.
            </p>

            {message && <p className={styles.success}>{message}</p>}
            {error && <p className={styles.error}>{error}</p>}
            {downloadError && <p className={styles.error}>{downloadError}</p>}

            <div className={styles.buttonRow}>
              <button
                type="submit"
                className={styles.primaryButton}
                disabled={status === "pending"}
              >
                {unlockLabel}
              </button>
              <button
                type="button"
                className={styles.secondaryButton}
                onClick={handleReset}
                disabled={status === "pending"}
              >
                Clear
              </button>
            </div>
          </form>

          {minerSecrets && (
            <div className={styles.secretsPanel}>
              <div className={styles.secretsHeader}>
                <h4 className={styles.secretsTitle}>Unlocked Miner Credentials</h4>
                <span className={styles.badge}>{status === "connected" ? "Connected" : "Unlocked"}</span>
              </div>
              <div className={styles.secretGrid}>
                <div className={styles.secretEntry}>
                  <span className={styles.secretLabel}>Miner Address</span>
                  <code className={`${styles.secretValue} ${styles.minerAddress}`}>{resolvedMinerAddress || "Unknown"}</code>
                </div>
                <div className={styles.secretEntry}>
                  <span className={styles.secretLabel}>Private Key</span>
                  <code className={styles.secretValue}>{minerSecrets.privateKey || "Unavailable"}</code>
                </div>
                <div className={styles.secretEntry}>
                  <span className={styles.secretLabel}>Mnemonic</span>
                  <code className={styles.secretValue}>{minerSecrets.mnemonic || "Unavailable"}</code>
                </div>
              </div>
              <div className={styles.downloadRow}>
                <button
                  type="button"
                  className={styles.secondaryButton}
                  onClick={handleDownload}
                  disabled={downloadStatus === "pending"}
                >
                  {downloadStatus === "pending" ? "Preparing…" : "Download credentials"}
                </button>
                {downloadStatus === "complete" && (
                  <span className={styles.notice}>Download started.</span>
                )}
                {sessionToken && (
                  <span className={styles.helper}>Session token valid for this browser until expiry.</span>
                )}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

HomeLanding.propTypes = {
  account: PropTypes.string,
  minerAddress: PropTypes.string,
  onShowLogin: PropTypes.func.isRequired,
  onMinerLogin: PropTypes.func
};

HomeLanding.defaultProps = {
  account: "",
  minerAddress: "",
  onMinerLogin: null
};

export default HomeLanding;
