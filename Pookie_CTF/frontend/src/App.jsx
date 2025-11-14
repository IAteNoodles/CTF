import { useState } from "react";
import Dashboard from "./components/Dashboard.jsx";
import styles from "./App.module.css";

const NAV_SECTIONS = [
  { key: "home", label: "Home" },
  { key: "login", label: "Login" },
  { key: "transactions", label: "Transactions" },
  { key: "contracts", label: "Contracts" },
  { key: "ledger", label: "Ledger" }
];

function App() {
  const [activeSection, setActiveSection] = useState("home");

  return (
    <div className={styles.appContainer}>
      <div className={styles.shell}>
        <header className={styles.topBar}>
          <div className={styles.branding}>
            <h1 className={styles.title}>Bigcoin Chain Dashboard</h1>
            <p className={styles.subtitle}>Local-first blockchain simulator for wallets, gas wars, and block forensics.</p>
          </div>
          <nav className={styles.nav} aria-label="Primary navigation">
            {NAV_SECTIONS.map((section) => (
              <button
                key={section.key}
                type="button"
                className={section.key === activeSection ? styles.navButtonActive : styles.navButton}
                onClick={() => setActiveSection(section.key)}
              >
                {section.label}
              </button>
            ))}
          </nav>
        </header>

        <main className={styles.mainPanel}>
          <Dashboard activeSection={activeSection} onNavigate={setActiveSection} />
        </main>
      </div>
    </div>
  );
}

export default App;
