import { useState } from "react";
import PropTypes from "prop-types";
import styles from "./RegisterPanel.module.css";

const shorten = (value) => {
  if (!value) return "-";
  return `${value.slice(0, 6)}…${value.slice(-4)}`;
};

function RegisterPanel({
  account,
  generateWallet,
  seedWallet,
  provisionWallet,
  connectWithSecret,
  onRegistered,
  onLoginSuccess,
  status
}) {
  const [walletInfo, setWalletInfo] = useState(null);
  const [phase, setPhase] = useState("idle");
  const [error, setError] = useState("");
  const [copyFeedback, setCopyFeedback] = useState("");
  const [showSecrets, setShowSecrets] = useState(true);
  const [loginStatus, setLoginStatus] = useState("idle");
  const [loginError, setLoginError] = useState("");
  const [fundStatus, setFundStatus] = useState("idle");
  const [fundError, setFundError] = useState("");

  const handleCopy = async (label, value) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopyFeedback(`${label} copied to clipboard.`);
      setTimeout(() => setCopyFeedback(""), 2_000);
    } catch (err) {
      console.error(err);
      setCopyFeedback("Copy failed. Select and copy manually.");
      setTimeout(() => setCopyFeedback(""), 2_000);
    }
  };

  const handleRegister = async () => {
    const freshWallet = generateWallet();
    setWalletInfo(freshWallet);
    setShowSecrets(true);
    setError("");
    setLoginError("");
    setLoginStatus("idle");
  setFundStatus("idle");
  setFundError("");
    setPhase("pending");

    try {
      await seedWallet(freshWallet.address, "0.05");
      await provisionWallet({ privateKey: freshWallet.privateKey, mnemonic: freshWallet.mnemonic });
      setPhase("complete");
      if (onRegistered) {
        await onRegistered(freshWallet.address);
      }
    } catch (err) {
      console.error(err);
      const rawMessage = err?.info?.error?.message || err?.message || "";
      const friendly = rawMessage.includes("CALL_EXCEPTION") || rawMessage.includes("missing revert data")
        ? "Provisioning reverted. Ensure Ganache is running, then generate a fresh wallet and try again."
        : rawMessage || "Wallet creation failed.";
      setError(friendly);
      setPhase("error");
    }
  };

  const handleFund = async () => {
    if (!walletInfo?.address) {
      setFundError("Generate a wallet before attempting to fund it.");
      return;
    }

    try {
      setFundStatus("pending");
      setFundError("");
      await seedWallet(walletInfo.address, "0.05");
      setFundStatus("complete");
    } catch (err) {
      console.error(err);
      setFundError(err.message || "Funding transaction failed.");
      setFundStatus("error");
    }
  };

  const handleLoginNow = async () => {
    if (!walletInfo?.privateKey) {
      setLoginError("Generate a wallet before attempting to log in.");
      return;
    }

    try {
      setLoginStatus("pending");
      setLoginError("");
      await connectWithSecret({ secret: walletInfo.privateKey, mode: "privateKey" });
      if (onLoginSuccess) {
        await onLoginSuccess(walletInfo.address);
      }
    } catch (err) {
      console.error(err);
      setLoginError(err.message || "Unable to log in with the generated wallet.");
    } finally {
      setLoginStatus("idle");
    }
  };

  const isWorking = phase === "pending" || status === "connecting";
  const isComplete = phase === "complete";

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <div>
          <h2>Register</h2>
          <p>Create a brand-new wallet that starts with zero Bigcoin. We prime it with a little gas for registration, and you can optionally top up more gas before logging in.</p>
        </div>
        {account && (
          <p className={styles.connected}>Connected as <code className={styles.code}>{shorten(account)}</code>.</p>
        )}
      </header>

      {(error || copyFeedback || loginError || fundError) && (
        <div className={styles.feedback}>
          {error && <p className={styles.error}>{error}</p>}
          {copyFeedback && <p className={styles.info}>{copyFeedback}</p>}
          {loginError && <p className={styles.error}>{loginError}</p>}
          {fundError && <p className={styles.error}>{fundError}</p>}
        </div>
      )}

      <section className={styles.card}>
        <div className={styles.actions}>
          <button
            type="button"
            className={styles.primaryButton}
            onClick={handleRegister}
            disabled={isWorking}
          >
            {isWorking ? "Creating…" : "Create wallet"}
          </button>
          <p className={styles.helper}>Wallet secrets appear immediately. Copy them, then use the Login button below to connect.</p>
          {isComplete && (
            <button
              type="button"
              className={styles.secondaryButton}
              onClick={handleLoginNow}
              disabled={loginStatus === "pending"}
            >
              {loginStatus === "pending" ? "Connecting…" : "Login with this wallet"}
            </button>
          )}
          {isComplete && (
            <button
              type="button"
              className={styles.tertiaryButton}
              onClick={handleFund}
              disabled={fundStatus === "pending" || fundStatus === "complete"}
            >
              {fundStatus === "pending" ? "Funding…" : fundStatus === "complete" ? "Funded" : "Fund with miner"}
            </button>
          )}
        </div>

        {walletInfo && (
          <div className={styles.secretBox}>
            <div className={styles.secretRow}>
              <span className={styles.secretLabel}>Address</span>
              <code className={styles.code}>{walletInfo.address}</code>
              <button
                type="button"
                className={styles.linkButton}
                onClick={() => handleCopy("Address", walletInfo.address)}
              >
                Copy
              </button>
            </div>

            <button
              type="button"
              className={styles.linkButtonSecondary}
              onClick={() => setShowSecrets((prev) => !prev)}
            >
              {showSecrets ? "Hide private data" : "Show private data"}
            </button>

            {showSecrets && (
              <div className={styles.secretDetails}>
                <div className={styles.secretRow}>
                  <span className={styles.secretLabel}>Private Key</span>
                  <code className={styles.code}>{walletInfo.privateKey}</code>
                  <button
                    type="button"
                    className={styles.linkButton}
                    onClick={() => handleCopy("Private key", walletInfo.privateKey)}
                  >
                    Copy
                  </button>
                </div>
                {walletInfo.mnemonic && (
                  <div className={styles.secretRow}>
                    <span className={styles.secretLabel}>Mnemonic</span>
                    <code className={styles.code}>{walletInfo.mnemonic}</code>
                    <button
                      type="button"
                      className={styles.linkButton}
                      onClick={() => handleCopy("Mnemonic", walletInfo.mnemonic)}
                    >
                      Copy
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {isComplete && (
          <div className={styles.successBox}>
            <p className={styles.success}>
              Wallet registered with zero Bigcoin. Use the optional gas top-up above or copy the secrets to sign in later.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}

RegisterPanel.propTypes = {
  account: PropTypes.string,
  generateWallet: PropTypes.func.isRequired,
  seedWallet: PropTypes.func.isRequired,
  provisionWallet: PropTypes.func.isRequired,
  connectWithSecret: PropTypes.func.isRequired,
  onRegistered: PropTypes.func,
  onLoginSuccess: PropTypes.func,
  status: PropTypes.string.isRequired
};

RegisterPanel.defaultProps = {
  account: "",
  onRegistered: null,
  onLoginSuccess: null
};

export default RegisterPanel;
