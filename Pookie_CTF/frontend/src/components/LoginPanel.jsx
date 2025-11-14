import { useEffect, useState } from "react";
import PropTypes from "prop-types";
import styles from "./LoginPanel.module.css";

function LoginPanel(props) {
  const {
    connectWithSecret,
    generateWallet,
    seedWallet,
    provisionWallet,
    onRefresh,
    onClaimed,
    activeWallets
  } = props;

  const [sessionWallet, setSessionWallet] = useState(null);
  const [claimStatus, setClaimStatus] = useState("idle");
  const [claimMessage, setClaimMessage] = useState("");
  const [claimCode, setClaimCode] = useState("");
  const [showSecrets, setShowSecrets] = useState(false);
  const [copyNotice, setCopyNotice] = useState("");
  const [expandedWallet, setExpandedWallet] = useState("");
  const [existingMode, setExistingMode] = useState("privateKey");
  const [existingSecret, setExistingSecret] = useState("");
  const [existingStatus, setExistingStatus] = useState("idle");
  const [existingMessage, setExistingMessage] = useState("");
  const [existingError, setExistingError] = useState("");

  useEffect(() => {
    setSessionWallet((prev) => prev ?? generateWallet());
  }, [generateWallet]);

  const resetWalletState = () => {
    setSessionWallet(generateWallet());
    setClaimStatus("idle");
    setClaimMessage("");
    setClaimCode("");
    setShowSecrets(false);
    setCopyNotice("");
  };

  const handleCopy = async (label, value) => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopyNotice(`${label} copied.`);
    } catch (err) {
      console.error(err);
      setCopyNotice("Copy failed. Select and copy manually.");
    } finally {
      setTimeout(() => setCopyNotice(""), 2_000);
    }
  };

  const handleDownloadSecrets = () => {
    if (!sessionWallet) return;
    const contents = [
      `Address: ${sessionWallet.address}`,
      `Private Key: ${sessionWallet.privateKey}`,
      `Mnemonic: ${sessionWallet.mnemonic || "(not available)"}`
    ].join("\n");

    const blob = new Blob([contents], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${sessionWallet.address}.txt`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const handleClaimWallet = async () => {
    if (!sessionWallet) {
      setClaimMessage("Generate a wallet first.");
      setClaimStatus("error");
      return;
    }

    const normalizedCode = claimCode.trim();
    if (!normalizedCode) {
      setClaimStatus("error");
      setClaimMessage("Enter a claim code to continue.");
      return;
    }

    try {
      setClaimStatus("pending");
      setClaimMessage("Seeding wallet and registering on-chain…");

      await seedWallet(sessionWallet.address, "0.05");

      await provisionWallet({
        privateKey: sessionWallet.privateKey,
        mnemonic: sessionWallet.mnemonic,
        claimFaucet: true
      });

      await connectWithSecret({ secret: sessionWallet.privateKey, mode: "privateKey" });

      if (onRefresh) {
        await onRefresh();
      }

      if (onClaimed) {
        await onClaimed(sessionWallet.address);
      }

      setClaimStatus("complete");
      setClaimMessage("Wallet claimed and connected.");
    } catch (err) {
      console.error(err);
      setClaimStatus("error");
      setClaimMessage(err.message || "Failed to claim the wallet.");
    }
  };

  const messageClass = claimStatus === "error" ? styles.error : styles.info;

  const toggleWalletDetails = (address) => {
    setExpandedWallet((prev) => (prev === address ? "" : address));
  };

  const handleExistingConnect = async (event) => {
    event.preventDefault();
    const trimmedSecret = existingSecret.trim();
    if (!trimmedSecret) {
      setExistingError("Enter a private key or mnemonic to continue.");
      setExistingMessage("");
      return;
    }

    try {
      setExistingStatus("pending");
      setExistingError("");
      setExistingMessage("Connecting wallet…");

      await connectWithSecret({ secret: trimmedSecret, mode: existingMode });

      if (onRefresh) {
        await onRefresh();
      }

      setExistingStatus("complete");
      setExistingMessage("Wallet connected. Switch to Transactions to queue transfers.");
      setExistingSecret("");
    } catch (err) {
      console.error(err);
      setExistingStatus("idle");
      setExistingMessage("");
      setExistingError(err.message || "Failed to connect with the provided credentials.");
    }
  };

  const resetExistingForm = () => {
    setExistingSecret("");
    setExistingStatus("idle");
    setExistingMessage("");
    setExistingError("");
  };

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <div>
          <h2>Login</h2>
          <p>Claim a freshly generated wallet and jump straight into the network.</p>
        </div>
      </header>

      <div className={styles.grid}>
        <section className={styles.cardWide}>
          <h3>Claim a Fresh Wallet</h3>
          <p className={styles.helper}>Copy these secrets somewhere safe before you connect.</p>
          {claimMessage && <p className={messageClass}>{claimMessage}</p>}
          {copyNotice && <p className={styles.info}>{copyNotice}</p>}

          <div className={styles.claimCodeGroup}>
            <label className={styles.label} htmlFor="claim-code">Claim Code</label>
            <input
              id="claim-code"
              className={styles.input}
              placeholder="Any code works for now"
              value={claimCode}
              onChange={(event) => setClaimCode(event.target.value)}
            />
          </div>

          <div className={styles.secretBox}>
            <div className={styles.secretRow}>
              <span className={styles.secretLabel}>Address</span>
              <code className={styles.code}>{sessionWallet?.address ?? "-"}</code>
              <button
                type="button"
                className={styles.linkButton}
                onClick={() => handleCopy("Address", sessionWallet?.address)}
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
                  <code className={styles.code}>{sessionWallet?.privateKey ?? "-"}</code>
                  <button
                    type="button"
                    className={styles.linkButton}
                    onClick={() => handleCopy("Private key", sessionWallet?.privateKey)}
                  >
                    Copy
                  </button>
                </div>
                {sessionWallet?.mnemonic && (
                  <div className={styles.secretRow}>
                    <span className={styles.secretLabel}>Mnemonic</span>
                    <code className={styles.code}>{sessionWallet.mnemonic}</code>
                    <button
                      type="button"
                      className={styles.linkButton}
                      onClick={() => handleCopy("Mnemonic", sessionWallet.mnemonic)}
                    >
                      Copy
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className={styles.buttonRow}>
            <button
              type="button"
              className={styles.primaryButton}
              onClick={handleClaimWallet}
              disabled={claimStatus === "pending" || claimStatus === "complete"}
            >
              {claimStatus === "pending" ? "Claiming…" : claimStatus === "complete" ? "Wallet Connected" : "Claim & Login"}
            </button>
            <button
              type="button"
              className={styles.secondaryButton}
              onClick={handleDownloadSecrets}
              disabled={!sessionWallet}
            >
              Download secrets
            </button>
            <button
              type="button"
              className={styles.linkButtonSecondary}
              onClick={resetWalletState}
              disabled={claimStatus === "pending"}
            >
              Generate another wallet
            </button>
          </div>
        </section>

        <section className={styles.cardWide}>
          <h3>Active Wallets</h3>
          <p className={styles.helper}>Wallets with a positive Bigcoin balance appear here.</p>
          {activeWallets.length ? (
            <div className={styles.walletList}>
              {activeWallets.map((wallet) => (
                <div className={styles.walletRow} key={wallet.address}>
                  <div className={styles.walletHeader}>
                    <div className={styles.walletMeta}>
                      <code className={wallet.isMiner ? `${styles.code} ${styles.minerHighlight}` : styles.code}>
                        {wallet.address}
                      </code>
                      <span className={styles.badge}>{wallet.balance} Bigcoin</span>
                    </div>
                    <button
                      type="button"
                      className={styles.linkButtonSecondary}
                      onClick={() => toggleWalletDetails(wallet.address)}
                    >
                      {expandedWallet === wallet.address ? "Hide details" : "View details"}
                    </button>
                  </div>
                  {expandedWallet === wallet.address && (
                    <div className={styles.walletDetails}>
                      <div className={styles.detailRow}>
                        <span className={styles.detailLabel}>Address</span>
                        <code className={wallet.isMiner ? `${styles.detailValue} ${styles.minerHighlight}` : styles.detailValue}>
                          {wallet.address}
                        </code>
                        <button
                          type="button"
                          className={styles.linkButton}
                          onClick={() => handleCopy("Address", wallet.address)}
                        >
                          Copy
                        </button>
                      </div>
                      <div className={styles.detailRow}>
                        <span className={styles.detailLabel}>Balance</span>
                        <span className={styles.detailValue}>{wallet.balance} Bigcoin</span>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className={styles.helper}>No funded wallets detected yet.</p>
          )}
        </section>

  <section className={`${styles.card} ${styles.cardExpanded}`}>
          <h3>Reconnect Existing Wallet</h3>
          <p className={styles.helper}>
            Paste a private key or mnemonic from a previous session to reconnect the wallet instantly.
          </p>
          <form className={styles.secretForm} onSubmit={handleExistingConnect}>
            <div className={styles.radioRow}>
              <label className={styles.radioLabel} htmlFor="existing-mode-key">
                <input
                  id="existing-mode-key"
                  type="radio"
                  name="existing-mode"
                  value="privateKey"
                  checked={existingMode === "privateKey"}
                  onChange={() => setExistingMode("privateKey")}
                />
                Private Key
              </label>
              <label className={styles.radioLabel} htmlFor="existing-mode-mnemonic">
                <input
                  id="existing-mode-mnemonic"
                  type="radio"
                  name="existing-mode"
                  value="mnemonic"
                  checked={existingMode === "mnemonic"}
                  onChange={() => setExistingMode("mnemonic")}
                />
                Mnemonic Phrase
              </label>
            </div>

            <textarea
              className={styles.textarea}
              placeholder={existingMode === "mnemonic" ? "twelve words from your seed phrase" : "0x… private key"}
              value={existingSecret}
              onChange={(event) => setExistingSecret(event.target.value)}
              spellCheck="false"
              autoComplete="off"
            />

            {existingMessage && <p className={styles.info}>{existingMessage}</p>}
            {existingError && <p className={styles.error}>{existingError}</p>}

            <div className={styles.buttonRow}>
              <button
                type="submit"
                className={styles.primaryButton}
                disabled={existingStatus === "pending"}
              >
                {existingStatus === "pending" ? "Connecting…" : "Connect"}
              </button>
              <button
                type="button"
                className={styles.linkButtonSecondary}
                onClick={resetExistingForm}
                disabled={existingStatus === "pending"}
              >
                Clear
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}

LoginPanel.propTypes = {
  connectWithSecret: PropTypes.func.isRequired,
  generateWallet: PropTypes.func.isRequired,
  seedWallet: PropTypes.func.isRequired,
  provisionWallet: PropTypes.func.isRequired,
  onRefresh: PropTypes.func,
  onClaimed: PropTypes.func,
  activeWallets: PropTypes.arrayOf(PropTypes.shape({
    address: PropTypes.string.isRequired,
    balance: PropTypes.string.isRequired,
    isMiner: PropTypes.bool
  }))
};

LoginPanel.defaultProps = {
  onRefresh: null,
  onClaimed: null,
  activeWallets: []
};

export default LoginPanel;
