import PropTypes from "prop-types";
import { useCallback, useEffect, useMemo, useState } from "react";
import styles from "./ContractsPanel.module.css";

function ContractsPanel({
  account,
  isMinerAccount,
  contracts,
  formatTokenAmount,
  formatTimestamp,
  shortenAddress,
  onCreate,
  onPurchase,
  onClose,
  onLoadResponses,
  onFetchAnswer,
  onCheckAccess,
  loading
}) {
  const accountLower = account?.toLowerCase() ?? "";
  const [portal, setPortal] = useState("buy");
  const [buyFilter, setBuyFilter] = useState("active");
  const [sellFilter, setSellFilter] = useState("active");
  const [formValues, setFormValues] = useState({
    title: "",
    description: "",
    price: "",
    maxUses: "1",
    answer: ""
  });
  const [formError, setFormError] = useState("");
  const [creating, setCreating] = useState(false);
  const [actionState, setActionState] = useState({});
  const [contractErrors, setContractErrors] = useState({});
  const [expandedContracts, setExpandedContracts] = useState({});
  const [responsesCache, setResponsesCache] = useState({});
  const [responsesLoading, setResponsesLoading] = useState({});
  const [unlockedAnswers, setUnlockedAnswers] = useState({});
  const [accessCache, setAccessCache] = useState({});
  const [loadingPurchases, setLoadingPurchases] = useState(false);
  const [purchasesMessage, setPurchasesMessage] = useState("");
  const [hasRefreshedPurchases, setHasRefreshedPurchases] = useState(false);

  useEffect(() => {
    setExpandedContracts({});
    setResponsesCache({});
    setResponsesLoading({});
    setUnlockedAnswers({});
    setAccessCache({});
    setPurchasesMessage("");
    setHasRefreshedPurchases(false);
  }, [accountLower]);

  const sortedContracts = useMemo(() => {
    const clone = [...contracts];
    clone.sort((a, b) => {
      if (a.active === b.active) {
        return b.id - a.id;
      }
      return a.active ? -1 : 1;
    });
    return clone;
  }, [contracts]);

  const myContracts = useMemo(() => (
    accountLower ? sortedContracts.filter((item) => item.creator?.toLowerCase() === accountLower) : []
  ), [sortedContracts, accountLower]);

  const hiddenAnswerContracts = useMemo(() => (
    sortedContracts.filter((item) => item.creator?.toLowerCase() !== accountLower && item.requiresAnswer)
  ), [sortedContracts, accountLower]);

  const buyableContracts = useMemo(() => (
    sortedContracts.filter((item) => item.creator?.toLowerCase() !== accountLower && !item.requiresAnswer)
  ), [sortedContracts, accountLower]);

  const buyContracts = useMemo(() => (
    buyFilter === "all"
      ? buyableContracts
      : buyableContracts.filter((item) => item.active)
  ), [buyableContracts, buyFilter]);

  const sellContracts = useMemo(() => {
    if (!accountLower) {
      return [];
    }
    if (sellFilter === "all") {
      return myContracts;
    }
    if (sellFilter === "closed") {
      return myContracts.filter((item) => !item.active);
    }
    return myContracts.filter((item) => item.active);
  }, [myContracts, sellFilter, accountLower]);

  const buyCounts = useMemo(() => {
    const active = buyableContracts.filter((item) => item.active).length;
    return {
      active,
      all: buyableContracts.length
    };
  }, [buyableContracts]);

  const sellCounts = useMemo(() => {
    const active = myContracts.filter((item) => item.active).length;
    const closed = myContracts.length - active;
    return {
      active,
      closed,
      all: myContracts.length
    };
  }, [myContracts]);

  const purchasedContracts = useMemo(() => {
    if (!accountLower) {
      return [];
    }
    return sortedContracts.filter((item) => {
      if (item.requiresAnswer) {
        return false;
      }
      if (item.creator?.toLowerCase() === accountLower) {
        return false;
      }
      return Boolean(accessCache[item.id]);
    });
  }, [sortedContracts, accountLower, accessCache]);

  const ensureAnswerAccess = useCallback(async (contract) => {
    const contractId = contract.id;

    if (accessCache[contractId]) {
      return true;
    }

    if (contract.creator?.toLowerCase() === accountLower || isMinerAccount) {
      if (!accessCache[contractId]) {
        setAccessCache((prev) => ({ ...prev, [contractId]: true }));
      }
      return true;
    }

    if (!account) {
      return false;
    }

    const hasAccess = await onCheckAccess(contractId);
    if (hasAccess) {
      setAccessCache((prev) => ({ ...prev, [contractId]: true }));
    }
    return hasAccess;
  }, [accessCache, account, accountLower, isMinerAccount, onCheckAccess]);

  const refreshPurchasedContracts = useCallback(async () => {
    if (!account) {
      setPurchasesMessage("Connect a wallet to track purchased answers.");
      return;
    }

    setPurchasesMessage("");
    setLoadingPurchases(true);

    try {
      const updates = {};
      for (const offer of sortedContracts) {
        if (offer.requiresAnswer) {
          continue;
        }
        if (offer.creator?.toLowerCase() === accountLower) {
          continue;
        }
        if (accessCache[offer.id]) {
          updates[offer.id] = true;
          continue;
        }
        const hasAccess = await ensureAnswerAccess(offer);
        if (hasAccess) {
          updates[offer.id] = true;
        }
      }

      if (Object.keys(updates).length) {
        setAccessCache((prev) => ({ ...prev, ...updates }));
      }

      if (!Object.keys(updates).length && !Object.values(accessCache).some(Boolean)) {
        setPurchasesMessage("No purchased answers found yet. Buy an answer to unlock it here.");
      }
    } catch (err) {
      setPurchasesMessage(err.message || "Failed to refresh purchased answers.");
    } finally {
      setLoadingPurchases(false);
    }
  }, [account, accountLower, sortedContracts, accessCache, ensureAnswerAccess]);

  useEffect(() => {
    if (portal === "buy" && account && !hasRefreshedPurchases) {
      setHasRefreshedPurchases(true);
      refreshPurchasedContracts();
    }
  }, [portal, account, hasRefreshedPurchases, refreshPurchasedContracts]);

  const handleFormChange = (event) => {
    const { name, value } = event.target;
    setFormValues((prev) => ({
      ...prev,
      [name]: value
    }));
  };

  const resetContractError = (contractId) => {
    setContractErrors((prev) => {
      if (!prev[contractId]) {
        return prev;
      }
      const next = { ...prev };
      delete next[contractId];
      return next;
    });
  };

  const handleCreate = async (event) => {
    event.preventDefault();
    setFormError("");
    setCreating(true);
    try {
      await onCreate({ ...formValues, requiresAnswer: false });
      setFormValues({ title: "", description: "", price: "", maxUses: "1", answer: "" });
    } catch (err) {
      setFormError(err.message || "Failed to publish contract.");
    } finally {
      setCreating(false);
    }
  };

  const withActionState = async (contractId, status, task) => {
    setActionState((prev) => ({ ...prev, [contractId]: status }));
    resetContractError(contractId);
    try {
      await task();
    } catch (err) {
      setContractErrors((prev) => ({
        ...prev,
        [contractId]: err.message || "Action failed."
      }));
      throw err;
    } finally {
      setActionState((prev) => {
        const next = { ...prev };
        delete next[contractId];
        return next;
      });
    }
  };

  const handlePurchase = async (contractId) => {
    await withActionState(contractId, "purchase", async () => {
      await onPurchase({ contractId });
    });
  };

  const handleClose = async (contractId) => {
    await withActionState(contractId, "close", async () => onClose(contractId));
  };

  const toggleContractDetails = async (contract) => {
    const contractId = contract.id;
    const nextExpanded = !expandedContracts[contractId];
    setExpandedContracts((prev) => ({ ...prev, [contractId]: nextExpanded }));

    if (!nextExpanded) {
      return;
    }

    resetContractError(contractId);

    if (!contract.requiresAnswer) {
      try {
        const hasAccess = await ensureAnswerAccess(contract);
        if (!hasAccess) {
          setExpandedContracts((prev) => ({ ...prev, [contractId]: false }));
          setContractErrors((prev) => ({
            ...prev,
            [contractId]: "Purchase this listing to unlock the answer permanently."
          }));
          return;
        }
      } catch (err) {
        setExpandedContracts((prev) => ({ ...prev, [contractId]: false }));
        setContractErrors((prev) => ({
          ...prev,
          [contractId]: err.message || "Failed to verify purchase status."
        }));
        return;
      }

      if (unlockedAnswers[contractId]) {
        return;
      }

      setResponsesLoading((prev) => ({ ...prev, [contractId]: true }));
      try {
        const answerText = await onFetchAnswer(contractId);
        setUnlockedAnswers((prev) => ({ ...prev, [contractId]: answerText }));
        setAccessCache((prev) => ({ ...prev, [contractId]: true }));
      } catch (err) {
        setContractErrors((prev) => ({
          ...prev,
          [contractId]: err.message || "Failed to load answer."
        }));
      } finally {
        setResponsesLoading((prev) => {
          const next = { ...prev };
          delete next[contractId];
          return next;
        });
      }
      return;
    }

    if (responsesCache[contractId]) {
      return;
    }

    setResponsesLoading((prev) => ({ ...prev, [contractId]: true }));
    try {
      const entries = await onLoadResponses(contractId);
      setResponsesCache((prev) => ({ ...prev, [contractId]: entries }));
    } catch (err) {
      setContractErrors((prev) => ({
        ...prev,
        [contractId]: err.message || "Failed to load responses."
      }));
    } finally {
      setResponsesLoading((prev) => {
        const next = { ...prev };
        delete next[contractId];
        return next;
      });
    }
  };

  const renderResponseList = (contractId) => {
    const responses = responsesCache[contractId];
    const isLoading = responsesLoading[contractId];

    if (isLoading) {
      return <p className={styles.muted}>Loading responses…</p>;
    }

    if (!responses || responses.length === 0) {
      return <p className={styles.muted}>No responses recorded yet.</p>;
    }

    return (
      <ul className={styles.responseList}>
        {responses.map((entry, index) => (
          <li key={`${contractId}-${index}`} className={styles.responseItem}>
            <div>
              <span className={styles.responseLabel}>Responder</span>
              <span className={styles.responseValue}>{shortenAddress(entry.responder)}</span>
            </div>
            <div>
              <span className={styles.responseLabel}>Submitted</span>
              <span className={styles.responseValue}>{formatTimestamp(entry.timestamp)}</span>
            </div>
          </li>
        ))}
      </ul>
    );
  };

  const renderUnlockedAnswer = (contract) => {
    const isLoading = responsesLoading[contract.id];
    const answerText = unlockedAnswers[contract.id];
    const hasAccess = Boolean(accessCache[contract.id]) || contract.creator?.toLowerCase() === accountLower || isMinerAccount;

    if (isLoading) {
      return <p className={styles.muted}>Loading answer…</p>;
    }

    if (!hasAccess) {
      return (
        <p className={styles.muted}>
          Purchase this listing with your connected wallet to unlock and store the answer on-chain. Once unlocked, it stays available here.
        </p>
      );
    }

    if (answerText) {
      return (
        <pre className={styles.answerBox}>
          {answerText}
        </pre>
      );
    }

    return (
      <p className={styles.muted}>
        Answer unlocked. Use the refresh button above if the content does not appear automatically.
      </p>
    );
  };

  const renderContractCard = (contract) => {
    const isCreator = accountLower && contract.creator?.toLowerCase() === accountLower;
    const requiresAnswer = Boolean(contract.requiresAnswer);
  const priceLabel = `${formatTokenAmount(contract.price)} Bigcoin`;
    const remainingUses = Math.max(contract.maxUses - contract.uses, 0);
    const statusLabel = contract.active ? "Active" : "Closed";
    const isPurchasing = actionState[contract.id] === "purchase";
    const isClosing = actionState[contract.id] === "close";
    const isExpanded = expandedContracts[contract.id];
    const errorMessage = contractErrors[contract.id];
    const hasAccess = Boolean(accessCache[contract.id]) || isCreator || isMinerAccount;
    const purchaseDisabled = !account || isPurchasing || requiresAnswer || hasAccess;
    const answerLabel = requiresAnswer
      ? "Submit response"
      : hasAccess
        ? "Unlocked"
        : "Locked";
    const detailButtonLabel = requiresAnswer
      ? isExpanded ? "Hide Responses" : "View Responses"
      : isExpanded ? "Hide Answer" : "View Answer";

    return (
      <article key={contract.id} className={styles.contractCard}>
        <header className={styles.contractHeader}>
          <div>
            <h3 className={styles.contractTitle}>{contract.title || `Contract #${contract.id}`}</h3>
            <p className={styles.contractSubtitle}>
              Created by <span className={styles.contractAddress}>{shortenAddress(contract.creator)}</span>
            </p>
          </div>
          <span className={contract.active ? styles.statusActive : styles.statusInactive}>{statusLabel}</span>
        </header>
        {contract.description && <p className={styles.contractDescription}>{contract.description}</p>}
        <div className={styles.contractMeta}>
          <div>
            <span className={styles.metaLabel}>Price</span>
            <span className={styles.metaValue}>{priceLabel}</span>
          </div>
          <div>
            <span className={styles.metaLabel}>Usage</span>
            <span className={styles.metaValue}>{contract.uses}/{contract.maxUses} ({remainingUses} left)</span>
          </div>
          <div>
            <span className={styles.metaLabel}>Answer</span>
            <span className={styles.metaValue}>{answerLabel}</span>
          </div>
        </div>
        {errorMessage && <p className={styles.error}>{errorMessage}</p>}
        <div className={styles.contractActions}>
          {contract.active && !isCreator && requiresAnswer && (
            <p className={styles.noticeInline}>
              This legacy listing requires submitting an answer and cannot be purchased from the quick-buy portal.
            </p>
          )}
          {contract.active && !isCreator && !requiresAnswer && hasAccess && (
            <p className={styles.noticeInline}>
              Answer unlocked for this wallet. View it below anytime.
            </p>
          )}
          {contract.active && !isCreator && !requiresAnswer && !hasAccess && (
            <form
              className={styles.purchaseForm}
              onSubmit={async (event) => {
                event.preventDefault();
                if (!account) {
                  setContractErrors((prev) => ({
                    ...prev,
                    [contract.id]: "Connect a wallet before purchasing."
                  }));
                  return;
                }
                try {
                  await handlePurchase(contract.id);
                } catch (err) {
                  // handled inside withActionState
                }
              }}
            >
              <button type="submit" className={styles.primaryButton} disabled={purchaseDisabled}>
                {isPurchasing ? "Processing…" : `Buy for ${priceLabel}`}
              </button>
            </form>
          )}
          {contract.active && isCreator && (
            <button
              type="button"
              className={styles.secondaryButton}
              onClick={async () => {
                try {
                  await handleClose(contract.id);
                } catch (err) {
                  // handled inside withActionState
                }
              }}
              disabled={isClosing}
            >
              {isClosing ? "Closing…" : "Close Contract"}
            </button>
          )}
          <button
            type="button"
            className={styles.linkButton}
            onClick={() => toggleContractDetails(contract)}
          >
            {detailButtonLabel}
          </button>
        </div>
        {isExpanded && (
          <div className={styles.responsePanel}>
            <h4 className={styles.responseTitle}>
              {requiresAnswer ? "Responses" : "Unlocked Answer"}
            </h4>
            {requiresAnswer ? renderResponseList(contract.id) : renderUnlockedAnswer(contract)}
          </div>
        )}
      </article>
    );
  };

  const renderContractsList = (items, emptyMessage, loadingOverride = loading, loadingMessage = "Loading marketplace…") => {
    if (loadingOverride && items.length === 0) {
      return <p className={styles.muted}>{loadingMessage}</p>;
    }

    if (!items.length) {
      return <p className={styles.muted}>{emptyMessage}</p>;
    }

    return (
      <div className={styles.contractList}>
        {items.map((contract) => renderContractCard(contract))}
      </div>
    );
  };

  const renderBuyPortal = () => (
    <>
      <section className={styles.filters}>
        <div className={styles.filterButtons}>
          <button
            type="button"
            className={buyFilter === "active" ? styles.filterButtonActive : styles.filterButton}
            onClick={() => setBuyFilter("active")}
          >
            Active Offers ({buyCounts.active})
          </button>
          <button
            type="button"
            className={buyFilter === "all" ? styles.filterButtonActive : styles.filterButton}
            onClick={() => setBuyFilter("all")}
          >
            All Offers ({buyCounts.all})
          </button>
        </div>
        <p className={styles.muted}>
          {account
            ? "Browse published answers, pay the listing price, and receive access instantly."
            : "Connect a wallet to browse and purchase on-chain answers."}
        </p>
        {hiddenAnswerContracts.length > 0 && (
          <div className={styles.notice}>
            <strong>Heads up:</strong> {hiddenAnswerContracts.length} legacy offer
            {hiddenAnswerContracts.length > 1 ? "s" : ""} require submitting answers and are hidden from quick buying.
          </div>
        )}
      </section>
      {renderContractsList(
        buyContracts,
        buyFilter === "active"
          ? "No active offers are available right now."
          : "No listings have been published yet."
      )}
      {account && (
        <section className={styles.purchasedSection}>
          <div className={styles.purchasedHeader}>
            <div>
              <h3>Your Purchased Answers</h3>
              <p className={styles.muted}>
                Any answer you buy stays unlocked here for this wallet.
              </p>
            </div>
            <button
              type="button"
              className={styles.secondaryButton}
              onClick={refreshPurchasedContracts}
              disabled={loadingPurchases}
            >
              {loadingPurchases ? "Refreshing…" : "Refresh"}
            </button>
          </div>
          {purchasesMessage && <p className={styles.noticeInline}>{purchasesMessage}</p>}
          {renderContractsList(
            purchasedContracts,
            "Purchase an answer to have it appear here.",
            loadingPurchases,
            "Checking your purchases…"
          )}
        </section>
      )}
    </>
  );

  const renderSellPortal = () => {
    if (!account) {
      return (
        <div className={styles.placeholderCard}>
          <h3>Connect a wallet to sell answers</h3>
          <p className={styles.muted}>
            Sign in with a Ganache wallet to publish walkthroughs or hints and manage your listings.
          </p>
        </div>
      );
    }

    return (
      <>
        <section className={styles.composeSection}>
          <header className={styles.composeHeader}>
            <h3>Sell Answers</h3>
            <p className={styles.muted}>
              Publish premium intel, set a price, and cap usage if needed. Buyers pay the listed amount—no extra input required.
            </p>
          </header>
          <form className={styles.composeForm} onSubmit={handleCreate}>
            <div className={styles.formRow}>
              <label htmlFor="contract-title">Title</label>
              <input
                id="contract-title"
                name="title"
                type="text"
                value={formValues.title}
                onChange={handleFormChange}
                placeholder="e.g. Solver Walkthrough"
                required
              />
            </div>
            <div className={styles.formRow}>
              <label htmlFor="contract-description">Description</label>
              <textarea
                id="contract-description"
                name="description"
                value={formValues.description}
                onChange={handleFormChange}
                placeholder="Describe what the buyer receives"
                rows={3}
              />
            </div>
            <div className={styles.formRow}>
              <label htmlFor="contract-answer">Answer (revealed after payment)</label>
              <textarea
                id="contract-answer"
                name="answer"
                value={formValues.answer}
                onChange={handleFormChange}
                placeholder="Provide the walkthrough, flag, or guidance buyers unlock"
                rows={4}
                required
              />
            </div>
            <div className={styles.formGrid}>
              <div className={styles.formRow}>
                <label htmlFor="contract-price">Price (Bigcoin)</label>
                <input
                  id="contract-price"
                  name="price"
                  type="number"
                  min="0"
                  step="0.0001"
                  value={formValues.price}
                  onChange={handleFormChange}
                  placeholder="10"
                  required
                />
              </div>
              <div className={styles.formRow}>
                <label htmlFor="contract-max-uses">Max Uses</label>
                <input
                  id="contract-max-uses"
                  name="maxUses"
                  type="number"
                  min="1"
                  step="1"
                  value={formValues.maxUses}
                  onChange={handleFormChange}
                  required
                />
              </div>
            </div>
            {formError && <p className={styles.error}>{formError}</p>}
            <div className={styles.composeActions}>
              <button type="submit" className={styles.primaryButton} disabled={creating}>
                {creating ? "Publishing…" : "Publish Listing"}
              </button>
            </div>
          </form>
        </section>

        <section className={styles.filters}>
          <div className={styles.filterButtons}>
            <button
              type="button"
              className={sellFilter === "active" ? styles.filterButtonActive : styles.filterButton}
              onClick={() => setSellFilter("active")}
            >
              Active ({sellCounts.active})
            </button>
            <button
              type="button"
              className={sellFilter === "closed" ? styles.filterButtonActive : styles.filterButton}
              onClick={() => setSellFilter("closed")}
            >
              Closed ({sellCounts.closed})
            </button>
            <button
              type="button"
              className={sellFilter === "all" ? styles.filterButtonActive : styles.filterButton}
              onClick={() => setSellFilter("all")}
            >
              All ({sellCounts.all})
            </button>
          </div>
          <p className={styles.muted}>
            Closing a listing refunds unused balances. Miner wallets ({isMinerAccount ? "you" : "the miner"}) can close stale offers.
          </p>
        </section>
        {renderContractsList(sellContracts, "You have not published any listings yet.")}
      </>
    );
  };

  return (
    <div className={styles.panel}>
      <section className={styles.filters}>
        <div className={styles.filterButtons}>
          <button
            type="button"
            className={portal === "buy" ? styles.filterButtonActive : styles.filterButton}
            onClick={() => setPortal("buy")}
          >
            Buy Answers
          </button>
          <button
            type="button"
            className={portal === "sell" ? styles.filterButtonActive : styles.filterButton}
            onClick={() => setPortal("sell")}
          >
            Sell Answers
          </button>
        </div>
        <p className={styles.muted}>
          {portal === "buy"
            ? "Browse on-chain listings, pay the price, and access answers immediately."
            : "Launch new listings or manage your catalogue of answers."}
        </p>
      </section>

      {portal === "sell" ? renderSellPortal() : renderBuyPortal()}
    </div>
  );
}

ContractsPanel.propTypes = {
  account: PropTypes.string,
  isMinerAccount: PropTypes.bool,
  contracts: PropTypes.arrayOf(PropTypes.shape({
    id: PropTypes.number.isRequired,
    creator: PropTypes.string.isRequired,
    title: PropTypes.string,
    description: PropTypes.string,
    price: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
    rewardPool: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    maxUses: PropTypes.number.isRequired,
    uses: PropTypes.number.isRequired,
    active: PropTypes.bool.isRequired,
    requiresAnswer: PropTypes.bool.isRequired
  })).isRequired,
  formatTokenAmount: PropTypes.func.isRequired,
  formatTimestamp: PropTypes.func.isRequired,
  shortenAddress: PropTypes.func.isRequired,
  onCreate: PropTypes.func.isRequired,
  onPurchase: PropTypes.func.isRequired,
  onClose: PropTypes.func.isRequired,
  onLoadResponses: PropTypes.func.isRequired,
  onFetchAnswer: PropTypes.func.isRequired,
  onCheckAccess: PropTypes.func.isRequired,
  loading: PropTypes.bool
};

ContractsPanel.defaultProps = {
  account: "",
  isMinerAccount: false,
  loading: false
};

export default ContractsPanel;
