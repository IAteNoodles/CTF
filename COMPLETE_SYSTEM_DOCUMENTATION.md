# Complete CTF System Documentation

**Project:** Big_O CTF Platform Ecosystem  
**Date:** November 14, 2025  
**Version:** 1.0  

---

## Table of Contents

1. [Executive Summary](#executive-summary)
2. [System Architecture Overview](#system-architecture-overview)
3. [Folder-by-Folder Analysis](#folder-by-folder-analysis)
4. [System Integration Theory](#system-integration-theory)
5. [Technology Stack Summary](#technology-stack-summary)
6. [Deployment Architecture](#deployment-architecture)
7. [Security Considerations](#security-considerations)
8. [Future Integration Possibilities](#future-integration-possibilities)

---

## Executive Summary

This project consists of **five distinct but complementary CTF (Capture The Flag) systems**, each serving different purposes in the cybersecurity education and challenge ecosystem:

### The Five Systems:

1. **AgentBackend** - AI-powered CTF tool assistant using dual LLM architecture
2. **Backend_API** - Deliberately vulnerable Flask API for SQL injection challenges
3. **Pookie_CTF** - Blockchain-based CTF platform with smart contracts and gas mechanics
4. **ctf submission** - Flag submission portal with disqualification system
5. **new-cloned/CTF-Platform-Complete** - eDEX-UI styled web-based CTF platform

### Key Characteristics:

- **Modularity:** Each system operates independently
- **Educational Focus:** Teaches different aspects of cybersecurity
- **Full-Stack Coverage:** Frontend, backend, blockchain, and AI components
- **Realistic Scenarios:** Production-like vulnerabilities and challenges

---

## System Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                      CTF ECOSYSTEM ARCHITECTURE                       │
└─────────────────────────────────────────────────────────────────────┘

┌──────────────────────┐         ┌──────────────────────┐
│   AgentBackend       │         │    Backend_API       │
│   (AI Assistant)     │         │  (Vuln. Flask API)   │
│                      │         │                      │
│  - Ollama (Reason)   │         │  - SQL Injection     │
│  - Gemini (Tools)    │         │  - File Downloads    │
│  - 14 CTF Tools      │         │  - SQLite DB         │
│  - FastAPI REST      │         │  - Logging           │
│  Port: 7000          │         │  Port: 6969          │
└──────────────────────┘         └──────────────────────┘
         │                                  │
         │                                  │
         └────────────┬─────────────────────┘
                      │
         ┌────────────▼────────────┐
         │   CTF Submission        │
         │   (Flag Portal)         │
         │                         │
         │   - SQLite DB           │
         │   - 3-Strike System     │
         │   - Express Server      │
         │   - Matrix UI Theme     │
         │   Port: 3000            │
         └─────────────────────────┘
                      │
         ┌────────────▼────────────┐
         │   CTF-Platform-Complete │
         │   (eDEX-UI Interface)   │
         │                         │
         │   - Pure HTML/CSS/JS    │
         │   - Network Tools       │
         │   - Terminal Ready      │
         │   - File Browser        │
         │   Port: 8080            │
         └─────────────────────────┘
                      │
         ┌────────────▼────────────┐
         │    Pookie_CTF           │
         │   (Blockchain CTF)      │
         │                         │
         │   ┌──────────────────┐  │
         │   │  Smart Contract  │  │
         │   │  (Solidity)      │  │
         │   └────────┬─────────┘  │
         │            │             │
         │   ┌────────▼─────────┐  │
         │   │  Hardhat/Ganache │  │
         │   └────────┬─────────┘  │
         │            │             │
         │   ┌────────▼─────────┐  │
         │   │  React Frontend  │  │
         │   │  (Vite + Ethers) │  │
         │   └────────┬─────────┘  │
         │            │             │
         │   ┌────────▼─────────┐  │
         │   │  Flask Backend   │  │
         │   │  (Miner Auth)    │  │
         │   └──────────────────┘  │
         │                         │
         │   Blockchain: 7545      │
         │   Frontend: 5173        │
         │   Backend: 5000         │
         └─────────────────────────┘
```

---

## Folder-by-Folder Analysis

### 1. AgentBackend

**Purpose:** AI-powered assistant for solving CTF challenges using natural language

#### Architecture:
```
User Query → Ollama (Reasoning) → Gemini (Tool Selection) → Tool Execution → Response
```

#### Key Components:

**app.py** (FastAPI Server)
- **Port:** 7000
- **Endpoints:**
  - `/chat` - Conversational AI with session management
  - `/agent/query` - Single-shot AI queries
  - `/tools/*` - Direct tool access (14 tools)
  - `/health` - Health check
  - `/docs` - Swagger UI
- **Features:**
  - Session-based conversation history
  - Input validation with Pydantic
  - CORS enabled
  - Comprehensive error handling

**agent.py** (LangGraph Orchestrator)
- **Primary LLM:** Ollama (llama3.2:3b) - Reasoning and orchestration
- **Tool Executor:** Gemini (2.0-flash-exp) - Tool calling
- **Fallback:** Ollama with tools if Gemini fails
- **State Management:** LangGraph with message history
- **Flow:**
  1. Ollama analyzes if tools are needed
  2. If yes, calls Gemini to select and execute tools
  3. Gemini executes tools and provides results
  4. Response returned to user

**tools.py** (14 CTF Tools)
- **Encoding/Decoding:** Base64, Hex, ASCII, Binary, URL
- **Ciphers:** Caesar (encrypt/decrypt), ROT13, Morse
- **Analysis:** String extraction, hash identification

#### Technology Stack:
- **Framework:** FastAPI
- **AI:** Ollama (local), Gemini (API)
- **Orchestration:** LangGraph
- **Validation:** Pydantic
- **Testing:** Pytest with 14 automated tests

#### Use Cases:
1. CTF players need quick encoding/decoding
2. Forensics analysis with AI assistance
3. Learning cipher techniques
4. Automated tool selection

---

### 2. Backend_API

**Purpose:** Deliberately vulnerable Flask application for teaching SQL injection

#### Architecture:
```
Client → Flask App → SQLite DB (Vulnerable + Secure Endpoints)
```

#### Key Components:

**app.py** (Flask Server)
- **Port:** 6969
- **Vulnerable Endpoint:** `/login` - SQL injection via string concatenation
- **Secure Endpoints:**
  - `/docs` - Password protected (no bypass)
  - `/api/claim` - Parameterized queries
  - `/api/files/*` - File download system
- **Database:** SQLite with users and players tables
- **Logging:** Comprehensive request/response logging to `logs/ctf_app.log`

**db.py** (Database Layer)
- **Schema:**
  - `users` table: id, username, password, role
  - `players` table: id, player_id, has_claimed, claimed_at
- **Default Data:**
  - 4 users (admin with complex password, user1, user2, guest)
  - 5 players (PLAYER_001 through CTF_PLAYER_123)

#### Vulnerability Analysis:

**SQL Injection Point:**
```python
# VULNERABLE CODE (intentional)
query = f"SELECT * FROM users WHERE username = '{username}' AND password = '{password}'"
```

**Exploitation Examples:**
```sql
-- Bypass authentication
username: admin' OR '1'='1' --
password: anything

-- Extract data
username: admin' UNION SELECT 1,2,3,4 --
password: anything
```

#### CTF Challenge Flow:
1. **Reconnaissance:** Access `/api` to discover endpoints
2. **SQL Injection:** Exploit `/login` to extract credentials or bypass auth
3. **Password Discovery:** Find docs password or admin credentials
4. **Documentation Access:** Use correct password with `/docs`
5. **Flag Claim:** Submit valid player_id to `/api/claim` for flag

#### Technology Stack:
- **Framework:** Flask
- **Database:** SQLite3
- **Logging:** RotatingFileHandler
- **CORS:** Enabled for all routes
- **File Serving:** Zip archive generation on-demand

---

### 3. Pookie_CTF

**Purpose:** Educational blockchain platform simulating cryptocurrency mechanics with CTF elements

#### Architecture:
```
┌──────────────────────────────────────────────────────────────┐
│                    BLOCKCHAIN LAYER                          │
│  Ganache/Hardhat Network (Port 7545)                         │
│                                                               │
│  ┌────────────────────────────────────────────────────────┐ │
│  │        CTFToken Smart Contract (Solidity 0.8.23)       │ │
│  │                                                         │ │
│  │  - Wallet Registration & Faucet                        │ │
│  │  - Transfer Queue (Mempool Simulation)                 │ │
│  │  - Gas Fee Mechanism (Base + Priority)                 │ │
│  │  - Block Mining (Miner-Controlled)                     │ │
│  │  - Contract Offers (Challenge Marketplace)             │ │
│  │  - Transaction Ledger (Blockchain History)             │ │
│  └────────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────┘
                           │
                           │ Web3/Ethers.js
                           ▼
┌──────────────────────────────────────────────────────────────┐
│                    FRONTEND LAYER                            │
│  React + Vite (Port 5173)                                    │
│                                                               │
│  Components:                                                 │
│  ├── Dashboard.jsx        (Main router & state management)  │
│  ├── LoginPanel.jsx       (Wallet connection)               │
│  ├── TransferForm.jsx     (Queue transactions)              │
│  ├── MinerControls.jsx    (Mining interface)                │
│  ├── LedgerView.jsx       (Block explorer)                  │
│  ├── ContractsPanel.jsx   (Challenge marketplace)           │
│  └── UserActivity.jsx     (Transaction history)             │
│                                                               │
│  Hook: useBlockchain.js   (Web3 interactions)               │
└──────────────────────────────────────────────────────────────┘
                           │
                           │ REST API
                           ▼
┌──────────────────────────────────────────────────────────────┐
│                    BACKEND LAYER                             │
│  Flask (Port 5000)                                           │
│                                                               │
│  Endpoints:                                                  │
│  ├── /api/miner/login          (Authenticate miner)         │
│  └── /api/miner/credentials    (Download miner keys)        │
│                                                               │
│  Authentication: Password-based with session tokens          │
└──────────────────────────────────────────────────────────────┘
```

#### Smart Contract Deep Dive (CTFToken.sol):

**Core Features:**

1. **Wallet System:**
   - Registration with faucet (initial token grant)
   - Balance tracking
   - Faucet claim prevention (one-time only)

2. **Mempool Simulation:**
   - Transactions queued in priority order
   - Priority determined by: `gasFee + priorityFee`
   - Users can cancel their own pending transactions
   - Miner can abort any transaction

3. **Gas Mechanics:**
   - Base gas fee (configurable by miner)
   - Fee basis points (percentage of transfer amount)
   - Priority fees for queue prioritization
   - Formula: `totalCost = amount + baseGas + (amount * feeBps / 10000) + priorityFee`

4. **Block Mining:**
   - Miner-controlled batch processing
   - Processes transactions in FIFO order from mempool
   - Miner earns all gas and priority fees
   - Creates block headers with hash chains
   - Records transactions permanently in ledger

5. **Contract Marketplace:**
   - **Two Types:**
     - **Bounty Contracts:** Require answers, pay out from pool
     - **Challenge Contracts:** Sell answers, direct payment to creator
   - Usage limits (max uses per contract)
   - Automatic closure when uses exhausted
   - Response tracking with timestamps

6. **Blockchain Ledger:**
   - Genesis block (index 0)
   - Block headers with previous hash
   - Transaction storage per block
   - Hash chain integrity
   - Aborted transaction history

#### Frontend Components:

**Dashboard.jsx (Central Router):**
- **Sections:** Home, Login, Transactions, Contracts, Ledger
- **State Management:** Wallets, mempool, ledger, contracts
- **Auto-Refresh:** 10-second polling interval
- **Features:**
  - Account banner with balance
  - Error handling display
  - Miner identification
  - Transaction tracking modal

**LoginPanel.jsx:**
- Wallet generation (new addresses)
- Secret key import (private key or mnemonic)
- Faucet claiming
- Wallet provisioning
- Active wallet directory

**TransferForm.jsx:**
- Recipient selection
- Amount input with validation
- Priority fee adjustment
- Balance checking
- Gas estimation

**MinerControls.jsx:**
- Batch size selection
- Mine button with confirmation
- Mempool count display
- Earnings preview

**ContractsPanel.jsx:**
- Contract creation form (bounty or challenge)
- Active contracts list
- Purchase interface
- Response viewing
- Creator/miner close controls

**LedgerView.jsx:**
- Block list with timestamps
- Transaction count per block
- Hash display
- Expandable transaction details
- Genesis block indication

#### Backend (Flask Miner Authentication):

**Purpose:** Secure miner credential management

**Endpoints:**

1. **POST /api/miner/login**
   - Validates password
   - Returns private key and mnemonic
   - Issues session token (10-minute TTL)
   - Response includes expiry time

2. **GET /api/miner/credentials**
   - Requires valid token (header or query param)
   - Generates text file with credentials
   - Downloads as `miner-credentials.txt`

**Security:**
- Session token validation
- Time-based expiration
- Environment variable credentials
- CORS configuration
- Secure credential loading

#### Technology Stack:
- **Smart Contract:** Solidity 0.8.23
- **Blockchain:** Hardhat + Ganache
- **Frontend:** React 18 + Vite
- **Web3:** Ethers.js v6
- **Backend:** Flask + Python 3
- **Styling:** CSS Modules
- **Testing:** Hardhat tests (unit + integration)

#### Educational Value:
1. **Blockchain Mechanics:** Understand mempool, gas, mining
2. **Smart Contract Security:** Study contract vulnerabilities
3. **Gas Wars:** Learn priority fee mechanisms
4. **Transaction Tracking:** Forensics on blockchain
5. **Economic Incentives:** Miner rewards and fee markets

---

### 4. ctf submission

**Purpose:** Flag submission portal with progressive difficulty and disqualification mechanics

#### Architecture:
```
Client (HTML/CSS/JS) → Express Server → SQLite DB
```

#### Key Components:

**server.js** (Express Backend)
- **Port:** 3000
- **Database:** SQLite (`ctf_submissions.db`)
- **Tables:**
  - `users`: username, failed_attempts, is_disqualified, last_attempt_time
  - `submissions`: username, flag, is_correct, submitted_at
  - `correct_flags`: flag, description, points

**Submission Logic:**

```javascript
// Correct flag → Reset counter to 0
if (correct) {
  user.failed_attempts = 0;
  return { success: true, points: flag.points };
}

// Wrong flag → Increment counter
user.failed_attempts += 1;

// 3 strikes → Disqualification
if (user.failed_attempts >= 3) {
  user.is_disqualified = 1;
  return { disqualified: true };
}
```

**Key Features:**
- **3-Strike System:** 3 consecutive wrong flags = disqualification
- **Reset on Success:** Correct flag resets failed attempts counter
- **Persistent State:** SQLite tracks all attempts
- **Statistics:** Global success rates and user stats
- **Admin Controls:** Add flags, reset users

#### UI/UX (Cyberpunk Theme):
- **Matrix Rain Effect:** Canvas-based background animation
- **Glitch Effects:** CSS animations on text
- **Hacker Aesthetic:** Green-on-black terminal style
- **Real-time Feedback:** Immediate submission results
- **Status Display:** Failed attempts counter

#### API Endpoints:

1. **POST /api/submit-flag**
   - Validates username and flag
   - Checks disqualification status
   - Updates failed attempts
   - Records submission
   - Returns result with remaining attempts

2. **GET /api/user-stats/:username**
   - Current failed attempts
   - Disqualification status
   - Attempts remaining
   - Last attempt timestamp

3. **GET /api/stats**
   - Total submissions
   - Success rate
   - Disqualified users count
   - Total users

4. **POST /api/admin/add-flag**
   - Add new correct flag
   - Set description and points

5. **POST /api/admin/reset-user**
   - Reset user's failed attempts
   - Remove disqualification

#### Sample Flags:
```
flag{welcome_to_ctf}
flag{you_found_me}
flag{h4ck3r_m0d3}
flag{sql_injection_master}
flag{xss_detected}
```

#### Technology Stack:
- **Backend:** Express.js + Node.js
- **Database:** SQLite3
- **Frontend:** Vanilla JavaScript
- **Styling:** Custom CSS with animations
- **Fonts:** Orbitron, Share Tech Mono

---

### 5. new-cloned/CTF-Platform-Complete

**Purpose:** eDEX-UI styled web interface for CTF tools and challenges

#### Architecture:
```
Pure Client-Side (HTML/CSS/JS) ←→ Mock API Server (server.js)
```

#### Key Components:

**index.html** (Main Structure)
- Boot sequence with loading messages
- Three-column layout (left panel, center, right panel)
- System monitoring display
- Tabbed filesystem browser
- Network tools panel
- Visual keyboard
- Terminal area (5 tabs)

**styles.css** (15KB Theming System)
- **CSS Variables:** Theme-based color system
- **Grid Layout:** Responsive 3-column design
- **Animations:** Scan lines, glow effects, boot sequence
- **Typography:** Monospace fonts, terminal aesthetics
- **Responsive:** Mobile, tablet, desktop breakpoints

**platform.js** (25KB Core Logic)
- **Boot Sequence:** Animated initialization
- **System Monitoring:**
  - Real-time clock
  - CPU usage graph (Canvas API)
  - Memory display
  - Browser detection
- **Filesystem Browser:**
  - FILES tab (API integration)
  - EMPLOYEE PORTAL tab (authentication)
  - AI CHAT tab (assistant interface)
- **Network Tools:**
  - 8 pre-configured tools
  - Modal execution dialogs
  - File upload support
  - Real-time feedback
- **Keyboard Visualization:**
  - QWERTY layout
  - Glow effects on keypress
  - Real-time updates

**server.js** (Development Server)
- **Port:** 8080
- **Mock API:**
  - GET `/api/files` - Sample file list
  - GET `/api/tools` - Tool definitions
  - POST `/api/tools/execute` - Tool execution
  - POST `/api/chat` - AI responses
- **Static Serving:** Serves `src/` directory
- **CORS:** Enabled for development

#### Pre-configured Tools:

1. **Port Scanner** - Network reconnaissance
2. **Hash Cracker** - Password cracking
3. **File Analyzer** - Binary analysis
4. **Reverse Shell** - Remote access
5. **SQL Injector** - Database exploitation
6. **Directory Buster** - Web enumeration
7. **DNS Enumerator** - Domain discovery
8. **Steganography Decoder** - Hidden data extraction

#### Theme System:

**Base Colors (RGB):**
```css
--color_r: 0;
--color_g: 255;
--color_b: 255;  /* Result: Cyan */
```

**Pre-made Themes:**
- Cyan: (0, 255, 255)
- Green: (0, 255, 0)
- Amber: (255, 191, 0)
- Purple: (138, 43, 226)

**Dynamic Calculations:**
- Glow colors with opacity
- Shadow effects
- Border highlights
- Text colors

#### Special Features:

**Boot Sequence:**
```
[INIT] Bigcoin CTF Challenge Suite
[INIT] System diagnostics
[ OK ] Kernel modules loaded
[ OK ] Network stack initialized
[ OK ] Filesystem mounted
[ OK ] Security protocols enabled
[ OK ] AI assistant loaded
[READY] System operational
```

**CPU Graph:**
- Canvas-based rendering
- 60 FPS animation
- Smooth line drawing
- Gradient fill
- Mock CPU data

**Keyboard Tracking:**
- Real-time keypress capture
- Visual feedback on keys
- Glow duration: 200ms
- Case-insensitive mapping

#### Technology Stack:
- **Pure HTML5/CSS3/JavaScript**
- **No frameworks or dependencies**
- **Canvas API** for graphics
- **Fetch API** for requests
- **ES6 Classes** for structure
- **CSS Grid** for layout

#### Documentation:
- `docs/README.md` - Architecture
- `docs/STYLE_GUIDE.md` - Theming
- `docs/COMPONENTS.md` - Component API
- `docs/WORKFLOW.md` - Development guide
- `docs/API.md` - Backend specs

---

## System Integration Theory

### How They Could Work Together:

```
┌─────────────────────────────────────────────────────────────────────┐
│                    INTEGRATED CTF ECOSYSTEM                          │
└─────────────────────────────────────────────────────────────────────┘

SCENARIO 1: Complete CTF Challenge Flow
═══════════════════════════════════════════════════════════════════════

1. Player accesses CTF-Platform-Complete (eDEX-UI interface)
   └─→ Boot sequence, browse files, access tools

2. Player finds challenge hint requiring SQL injection
   └─→ Click "SQL Injector" tool in network panel
   
3. Tool connects to Backend_API
   └─→ Exploit /login endpoint
   └─→ Extract admin password from database
   └─→ Access /docs endpoint
   
4. Documentation reveals blockchain challenge
   └─→ Connect to Pookie_CTF
   └─→ Perform transaction forensics
   └─→ Track suspicious transfers in ledger
   
5. Need help with encoded data found in transaction
   └─→ Open AI CHAT tab in CTF-Platform
   └─→ Connected to AgentBackend /chat endpoint
   └─→ "Decode this Base64: SGVs..."
   └─→ Agent uses tools to decode
   
6. Decoded data reveals flag format
   └─→ Submit to ctf submission portal
   └─→ Validates flag, awards points
   
═══════════════════════════════════════════════════════════════════════

SCENARIO 2: Blockchain Forensics Investigation
═══════════════════════════════════════════════════════════════════════

1. Challenge: Find suspicious transaction in Pookie_CTF ledger
   
2. Player uses CTF-Platform-Complete interface
   └─→ Browse blockchain data via FILES tab
   └─→ Download transaction logs
   
3. Transaction contains hex-encoded data
   └─→ Use AgentBackend to decode
   └─→ "Convert this hex to text: 48656c6c6f"
   
4. Decoded message points to Backend_API endpoint
   └─→ Access /api/files/<filename>
   └─→ Download file with additional clue
   
5. File contains Caesar cipher
   └─→ Use AgentBackend: "Decrypt: Uryyb Jbeyq"
   └─→ Get plaintext flag
   
6. Submit flag to ctf submission portal
   └─→ Points awarded, progress tracked
   
═══════════════════════════════════════════════════════════════════════

SCENARIO 3: Multi-Stage Challenge
═══════════════════════════════════════════════════════════════════════

Stage 1: Web Exploitation
└─→ CTF-Platform-Complete → Backend_API SQL injection
    └─→ Extract player_id from database

Stage 2: Blockchain Interaction
└─→ Use player_id in Pookie_CTF
    └─→ Claim wallet, receive tokens
    └─→ Complete transfer challenge

Stage 3: Cryptography
└─→ Transaction memo contains encoded flag
    └─→ AgentBackend helps decode multiple layers
    └─→ Base64 → ROT13 → Hex → plaintext

Stage 4: Submission
└─→ ctf submission portal validates final flag
    └─→ Awards points, records completion
    
═══════════════════════════════════════════════════════════════════════
```

### Integration Points:

#### 1. **CTF-Platform-Complete as Central Hub**

**Role:** Unified interface for all systems

**Integration:**
```javascript
// In platform.js CONFIG
const CONFIG = {
    AGENT_BACKEND_URL: 'http://localhost:7000',
    VULNERABLE_API_URL: 'http://localhost:6969',
    BLOCKCHAIN_FRONTEND_URL: 'http://localhost:5173',
    SUBMISSION_PORTAL_URL: 'http://localhost:3000'
};

// AI Chat tab implementation
async function sendAIChatMessage(message) {
    const response = await fetch(`${CONFIG.AGENT_BACKEND_URL}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, session_id: getCurrentSession() })
    });
    return response.json();
}

// Network tool execution
async function executeSQLInjector(params) {
    // Test against Backend_API
    const response = await fetch(`${CONFIG.VULNERABLE_API_URL}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params)
    });
    return response.json();
}
```

#### 2. **AgentBackend as Universal Helper**

**Role:** AI assistant accessible from all systems

**Integration:**
```python
# In app.py - Add cross-system endpoints

@app.post("/api/analyze-transaction")
async def analyze_blockchain_transaction(tx_data: dict):
    """Analyze blockchain transaction from Pookie_CTF."""
    # Extract encoded data from transaction
    # Use tools to decode
    # Return analysis
    pass

@app.post("/api/sql-injection-helper")
async def sql_injection_helper(query_info: dict):
    """Suggest SQL injection payloads for Backend_API."""
    # Analyze endpoint
    # Generate payloads
    # Return suggestions
    pass
```

#### 3. **Backend_API as Challenge Server**

**Role:** Provides vulnerable endpoints for exploitation practice

**Integration:**
```python
# In app.py - Add CTF-specific endpoints

@app.route('/ctf/challenges', methods=['GET'])
def list_challenges():
    """Return available CTF challenges."""
    return jsonify({
        'challenges': [
            {
                'id': 1,
                'name': 'SQL Injection 101',
                'endpoint': '/login',
                'difficulty': 'easy'
            },
            {
                'id': 2,
                'name': 'Database Forensics',
                'endpoint': '/api/files',
                'difficulty': 'medium'
            }
        ]
    })

@app.route('/ctf/hints/<int:challenge_id>', methods=['GET'])
def get_hint(challenge_id):
    """Provide hints for challenges (costs points)."""
    # Return progressive hints
    pass
```

#### 4. **Pookie_CTF as Advanced Challenge**

**Role:** Blockchain-based challenges requiring transaction analysis

**Integration:**
```solidity
// Add CTF-specific functions to CTFToken.sol

function recordChallengeSolution(
    uint256 challengeId,
    string calldata solution
) external {
    // Store solution on-chain
    // Emit event for verification
    // Award tokens for correct solution
}

function getChallengeProgress(address player) 
    external view returns (uint256[] memory) {
    // Return completed challenge IDs
}
```

```javascript
// Frontend integration
async function submitBlockchainChallenge(challengeId, solution) {
    // Submit to smart contract
    await contract.recordChallengeSolution(challengeId, solution);
    
    // Also submit to flag portal
    await fetch('http://localhost:3000/api/submit-flag', {
        method: 'POST',
        body: JSON.stringify({
            username: account,
            flag: solution
        })
    });
}
```

#### 5. **ctf submission as Scoring System**

**Role:** Central flag validation and leaderboard

**Integration:**
```javascript
// In server.js - Add integration features

// Link flags to specific systems
const FLAG_SOURCES = {
    'flag{sql_injection_master}': {
        system: 'Backend_API',
        challenge: 'SQL Injection',
        points: 100
    },
    'flag{blockchain_forensics}': {
        system: 'Pookie_CTF',
        challenge: 'Transaction Analysis',
        points: 200
    }
};

// Cross-system verification
app.post('/api/submit-flag', async (req, res) => {
    const { username, flag, system } = req.body;
    
    // Verify flag matches expected system
    const flagInfo = FLAG_SOURCES[flag];
    if (flagInfo && flagInfo.system === system) {
        // Award bonus points for system completion
        points *= 1.5;
    }
    
    // Check progress across all systems
    const progress = await checkUserProgress(username);
    if (progress.completedAllSystems) {
        // Award master flag
        return res.json({
            success: true,
            master_flag: 'flag{master_hacker_complete}',
            total_points: progress.totalPoints
        });
    }
});
```

### Data Flow Example:

```
┌──────────────────────────────────────────────────────────────┐
│  Challenge: "Find the Hidden Flag in the Blockchain"        │
└──────────────────────────────────────────────────────────────┘

Step 1: Discovery (CTF-Platform-Complete)
├─→ Player browses FILES tab
├─→ Finds "challenge_1.txt"
├─→ Content: "Investigate transaction 0x7a3b..."
└─→ Points to Pookie_CTF

Step 2: Blockchain Investigation (Pookie_CTF)
├─→ Player opens ledger view
├─→ Searches for transaction 0x7a3b...
├─→ Finds transaction memo: "U0dWc2JHOGdWMjl5YkdRPQ=="
└─→ Recognizes Base64 encoding

Step 3: AI Assistance (AgentBackend)
├─→ Player opens AI CHAT in CTF-Platform
├─→ Message: "Decode this Base64: U0dWc2JHOGdWMjl5YkdRPQ=="
├─→ Agent decodes to: "SGVsbG8gV29ybGQ="
├─→ Player: "Decode this too"
├─→ Agent: "Hello World" → clue for next step
└─→ Response suggests checking Backend_API /docs

Step 4: Web Exploitation (Backend_API)
├─→ Player tries /docs endpoint (requires password)
├─→ Password hint: "It's in the database"
├─→ Use SQL injection on /login
├─→ Payload: admin' UNION SELECT password FROM users WHERE role='admin' --
├─→ Extract docs password
├─→ Access /docs with password
└─→ Documentation reveals player_id for claim

Step 5: Flag Retrieval
├─→ POST to Backend_API /api/claim
├─→ Body: { "player_id": "extracted_id" }
├─→ Response contains flag: "flag{blockchain_sql_combo}"
└─→ Submit to ctf submission portal

Step 6: Scoring (ctf submission)
├─→ Validate flag in database
├─→ Award 300 points (multi-system challenge)
├─→ Update leaderboard
├─→ Check if user completed category
└─→ If yes, award bonus flag
```

---

## Technology Stack Summary

### Programming Languages:
- **Python:** AgentBackend (FastAPI), Backend_API (Flask), Pookie_CTF backend (Flask)
- **JavaScript:** ctf submission (Express), CTF-Platform-Complete (Vanilla), Pookie_CTF frontend (React)
- **Solidity:** Pookie_CTF smart contracts
- **HTML/CSS:** All frontends

### Frameworks & Libraries:

#### Backend:
- **FastAPI** (AgentBackend) - Modern async API framework
- **Flask** (Backend_API, Pookie_CTF) - Lightweight WSGI framework
- **Express.js** (ctf submission) - Node.js web framework

#### Frontend:
- **React 18** (Pookie_CTF) - Component-based UI
- **Vite** (Pookie_CTF) - Build tool and dev server
- **Vanilla JS** (CTF-Platform-Complete) - No framework dependencies

#### AI & LLM:
- **Ollama** (AgentBackend) - Local LLM for reasoning
- **Gemini** (AgentBackend) - Google's API for tool calling
- **LangGraph** (AgentBackend) - Agent orchestration
- **LangChain** (AgentBackend) - LLM integration toolkit

#### Blockchain:
- **Hardhat** (Pookie_CTF) - Ethereum development environment
- **Ganache** (Pookie_CTF) - Local blockchain
- **Ethers.js v6** (Pookie_CTF) - Web3 library
- **Solidity 0.8.23** (Pookie_CTF) - Smart contract language

#### Database:
- **SQLite3** - All systems (lightweight, file-based)

#### Validation & Testing:
- **Pydantic** (AgentBackend) - Data validation
- **Pytest** (AgentBackend) - Python testing
- **Hardhat Tests** (Pookie_CTF) - Smart contract testing

### Port Assignments:
```
7000  - AgentBackend (FastAPI)
6969  - Backend_API (Flask)
3000  - ctf submission (Express)
8080  - CTF-Platform-Complete (Static server)
5173  - Pookie_CTF Frontend (Vite)
5000  - Pookie_CTF Backend (Flask)
7545  - Pookie_CTF Blockchain (Ganache)
11434 - Ollama Server (LLM)
```

---

## Deployment Architecture

### Development Environment:

```
┌─────────────────────────────────────────────────────────────┐
│                   LOCAL DEVELOPMENT                          │
│                                                              │
│  Terminal 1: ollama serve                                   │
│  Terminal 2: cd AgentBackend && python app.py               │
│  Terminal 3: cd Backend_API && python app.py                │
│  Terminal 4: cd "ctf submission" && npm start               │
│  Terminal 5: cd new-cloned/.../Complete && node server.js   │
│  Terminal 6: cd Pookie_CTF/frontend && npm run dev          │
│  Terminal 7: cd Pookie_CTF/backend && python app.py         │
│  Terminal 8: cd Pookie_CTF && npx hardhat node              │
│                                                              │
│  8 concurrent processes on localhost                        │
└─────────────────────────────────────────────────────────────┘
```

### Production Deployment (Suggested):

```
┌─────────────────────────────────────────────────────────────┐
│                   REVERSE PROXY (Nginx)                      │
│                   https://ctf.example.com                    │
└────────────┬────────────────────────────────────────────────┘
             │
    ┌────────┴─────────┬──────────┬──────────┬──────────┐
    │                  │          │          │          │
    ▼                  ▼          ▼          ▼          ▼
┌────────┐      ┌──────────┐ ┌─────────┐ ┌─────────┐ ┌──────────┐
│ Agent  │      │ Backend  │ │   CTF   │ │  Pookie │ │   CTF    │
│Backend │      │   API    │ │Submission│ │   CTF   │ │ Platform │
│        │      │          │ │          │ │         │ │ Complete │
│ :7000  │      │  :6969   │ │  :3000   │ │  :5173  │ │  :8080   │
└────────┘      └──────────┘ └─────────┘ └─────────┘ └──────────┘
    │                  │           │           │           │
    ▼                  ▼           ▼           ▼           ▼
┌────────────────────────────────────────────────────────────┐
│               SHARED SQLITE VOLUMES                         │
└────────────────────────────────────────────────────────────┘
```

### Nginx Configuration Example:

```nginx
server {
    listen 443 ssl;
    server_name ctf.example.com;
    
    # SSL configuration
    ssl_certificate /path/to/cert.pem;
    ssl_certificate_key /path/to/key.pem;
    
    # AgentBackend (AI Assistant)
    location /agent/ {
        proxy_pass http://localhost:7000/;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
    }
    
    # Backend_API (Vulnerable endpoints)
    location /api/ {
        proxy_pass http://localhost:6969/;
        # Allow CORS for CTF challenges
        add_header Access-Control-Allow-Origin *;
    }
    
    # CTF Submission Portal
    location /submit/ {
        proxy_pass http://localhost:3000/;
    }
    
    # Pookie_CTF Frontend
    location /blockchain/ {
        proxy_pass http://localhost:5173/;
    }
    
    # CTF Platform Complete (Main interface)
    location / {
        proxy_pass http://localhost:8080/;
    }
}
```

### Docker Compose (Production-Ready):

```yaml
version: '3.8'

services:
  ollama:
    image: ollama/ollama:latest
    ports:
      - "11434:11434"
    volumes:
      - ollama_data:/root/.ollama
    
  agent_backend:
    build: ./AgentBackend
    ports:
      - "7000:7000"
    environment:
      - GOOGLE_API_KEY=${GOOGLE_API_KEY}
      - OLLAMA_HOST=http://ollama:11434
    depends_on:
      - ollama
    
  backend_api:
    build: ./Backend_API
    ports:
      - "6969:6969"
    volumes:
      - backend_db:/app/data
      - backend_logs:/app/logs
    
  ctf_submission:
    build: ./ctf_submission
    ports:
      - "3000:3000"
    volumes:
      - submission_db:/app/data
    
  ctf_platform:
    build: ./new-cloned/CTF-Cloned/CTF-Platform-Complete
    ports:
      - "8080:8080"
    
  pookie_blockchain:
    build: ./Pookie_CTF
    command: npx hardhat node
    ports:
      - "7545:7545"
    volumes:
      - blockchain_data:/app/.ganache-db
    
  pookie_frontend:
    build: ./Pookie_CTF/frontend
    ports:
      - "5173:5173"
    environment:
      - VITE_BLOCKCHAIN_URL=http://pookie_blockchain:7545
    depends_on:
      - pookie_blockchain
    
  pookie_backend:
    build: ./Pookie_CTF/backend
    ports:
      - "5000:5000"
    environment:
      - MINER_PASSWORD=${MINER_PASSWORD}
      - MINER_PRIVATE_KEY=${MINER_PRIVATE_KEY}
      - MINER_MNEMONIC=${MINER_MNEMONIC}
  
  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/conf.d/default.conf
      - ./ssl:/etc/nginx/ssl
    depends_on:
      - agent_backend
      - backend_api
      - ctf_submission
      - ctf_platform
      - pookie_frontend

volumes:
  ollama_data:
  backend_db:
  backend_logs:
  submission_db:
  blockchain_data:
```

---

## Security Considerations

### Intentional Vulnerabilities (Educational):

#### Backend_API:
✅ **SQL Injection** (Intentional)
- `/login` endpoint uses string concatenation
- Exploitation is the intended learning objective
- Clear documentation warns against production use

⚠️ **Security Boundaries:**
- `/docs` endpoint is secure (no bypass possible)
- `/api/claim` uses parameterized queries
- File downloads are path-sanitized

#### ctf submission:
✅ **Rate Limiting Missing** (Accept as low-priority)
- Could be brute-forced
- 3-strike system provides some protection
- Add rate limiting for production

✅ **No Authentication** (By design)
- Username is honor-system
- CTF context makes this acceptable
- Real production would need auth

### Production Security Recommendations:

#### 1. **AgentBackend:**
```python
# Add API key authentication
from fastapi import Header, HTTPException

async def verify_api_key(x_api_key: str = Header()):
    if x_api_key != os.getenv("API_KEY"):
        raise HTTPException(status_code=403)
    return x_api_key

@app.post("/chat", dependencies=[Depends(verify_api_key)])
async def chat(...):
    ...

# Rate limiting
from slowapi import Limiter
limiter = Limiter(key_func=lambda: request.client.host)

@app.post("/chat")
@limiter.limit("10/minute")
async def chat(...):
    ...
```

#### 2. **Pookie_CTF:**
```solidity
// Add reentrancy guards
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";

contract CTFToken is ReentrancyGuard {
    function purchaseContractOffer(...) 
        external nonReentrant {
        // Protected from reentrancy attacks
    }
}
```

```javascript
// Frontend: Validate all user inputs
const sanitizeAmount = (amount) => {
    const parsed = parseFloat(amount);
    if (!Number.isFinite(parsed) || parsed <= 0) {
        throw new Error("Invalid amount");
    }
    return parsed;
};
```

#### 3. **CTF-Platform-Complete:**
```javascript
// Add Content Security Policy
app.use((req, res, next) => {
    res.setHeader(
        "Content-Security-Policy",
        "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'"
    );
    next();
});
```

#### 4. **Cross-System Security:**
- **CORS:** Configure specific origins in production
- **HTTPS:** Enforce TLS for all communications
- **Secrets Management:** Use environment variables, never commit
- **Input Validation:** Sanitize all user inputs across systems
- **Logging:** Comprehensive audit trails for all actions

---

## Future Integration Possibilities

### 1. **Unified Authentication System**

```python
# Shared JWT-based authentication
class AuthService:
    def __init__(self):
        self.secret_key = os.getenv("JWT_SECRET")
    
    def generate_token(self, user_id: str) -> str:
        return jwt.encode({
            "user_id": user_id,
            "exp": datetime.utcnow() + timedelta(hours=24)
        }, self.secret_key, algorithm="HS256")
    
    def verify_token(self, token: str) -> dict:
        return jwt.decode(token, self.secret_key, algorithms=["HS256"])

# Use across all systems
# - AgentBackend: Track AI usage per user
# - Backend_API: Personalize challenges
# - ctf submission: Automatic username
# - Pookie_CTF: Link wallet to user account
```

### 2. **Centralized Challenge Manager**

```python
# FastAPI service managing all challenges
@app.get("/challenges")
async def list_challenges():
    return {
        "challenges": [
            {
                "id": 1,
                "name": "SQL Injection 101",
                "system": "Backend_API",
                "difficulty": "easy",
                "points": 100,
                "prerequisites": []
            },
            {
                "id": 2,
                "name": "Blockchain Forensics",
                "system": "Pookie_CTF",
                "difficulty": "medium",
                "points": 200,
                "prerequisites": [1]  # Must complete challenge 1 first
            },
            {
                "id": 3,
                "name": "Decode the Layers",
                "system": "AgentBackend",
                "difficulty": "hard",
                "points": 300,
                "prerequisites": [1, 2]
            }
        ]
    }

@app.post("/challenges/{challenge_id}/submit")
async def submit_solution(challenge_id: int, solution: str, user_id: str):
    # Verify solution across appropriate system
    # Update user progress
    # Unlock next challenges if prerequisites met
    pass
```

### 3. **Real-time Leaderboard**

```javascript
// WebSocket-based live leaderboard
const WebSocket = require('ws');
const wss = new WebSocket.Server({ port: 9000 });

// Broadcast to all connected clients
function broadcastLeaderboard() {
    const leaderboard = getLeaderboardData();
    wss.clients.forEach(client => {
        if (client.readyState === WebSocket.OPEN) {
            client.send(JSON.stringify({
                type: 'leaderboard_update',
                data: leaderboard
            }));
        }
    });
}

// Update on any flag submission
app.post('/api/submit-flag', async (req, res) => {
    // ... validate flag ...
    broadcastLeaderboard();
});
```

### 4. **AI-Powered Hint System**

```python
# AgentBackend extension
@app.post("/hints/generate")
async def generate_hint(challenge_id: int, user_progress: dict):
    """Generate contextual hints based on user's current progress."""
    agent = get_agent()
    
    prompt = f"""
    User is stuck on challenge {challenge_id}.
    Their progress: {user_progress}
    Generate a helpful hint without giving away the solution.
    """
    
    result = agent.run(prompt)
    return {"hint": result["response"]}
```

### 5. **Blockchain-Verified Achievements**

```solidity
// Add to CTFToken.sol
struct Achievement {
    uint256 id;
    string name;
    uint256 timestamp;
    bytes32 proofHash;
}

mapping(address => Achievement[]) public achievements;

function recordAchievement(
    string calldata name,
    bytes32 proofHash
) external {
    achievements[msg.sender].push(Achievement({
        id: achievements[msg.sender].length,
        name: name,
        timestamp: block.timestamp,
        proofHash: proofHash
    }));
    
    emit AchievementUnlocked(msg.sender, name, proofHash);
}

// Proof hash = keccak256(challengeId + solution + timestamp)
// Prevents cheating, verifiable on-chain
```

### 6. **Multi-System Challenge Creator**

```javascript
// Web interface for creating challenges spanning multiple systems
class ChallengeCr eator {
    async createChallenge(config) {
        const {
            name,
            steps,
            final_flag
        } = config;
        
        // Step 1: Deploy to Backend_API
        if (steps.includes('sql_injection')) {
            await fetch('http://backend_api/admin/create-challenge', {
                method: 'POST',
                body: JSON.stringify({
                    type: 'sql_injection',
                    clues: config.sql_clues
                })
            });
        }
        
        // Step 2: Deploy smart contract to Pookie_CTF
        if (steps.includes('blockchain')) {
            await deployContract(config.contract_params);
        }
        
        // Step 3: Register flag in submission portal
        await fetch('http://submission/api/admin/add-flag', {
            method: 'POST',
            body: JSON.stringify({
                flag: final_flag,
                description: name,
                points: config.points
            })
        });
        
        // Step 4: Add to CTF Platform file browser
        await updateFileSystem(config.hints);
    }
}
```

### 7. **Progress Tracking Dashboard**

```javascript
// Real-time dashboard showing user progress across all systems
function Dashboard() {
    const [progress, setProgress] = useState({});
    
    useEffect(() => {
        const ws = new WebSocket('ws://localhost:9000');
        
        ws.onmessage = (event) => {
            const data = JSON.parse(event.data);
            if (data.type === 'progress_update') {
                setProgress(data.progress);
            }
        };
    }, []);
    
    return (
        <div>
            <h2>Your CTF Progress</h2>
            
            <SystemProgress 
                name="Backend_API"
                completed={progress.backend_api?.completed || 0}
                total={progress.backend_api?.total || 0}
            />
            
            <SystemProgress 
                name="Pookie_CTF"
                completed={progress.pookie_ctf?.completed || 0}
                total={progress.pookie_ctf?.total || 0}
            />
            
            <SystemProgress 
                name="Multi-System"
                completed={progress.multi_system?.completed || 0}
                total={progress.multi_system?.total || 0}
            />
            
            <Leaderboard />
            <Achievements />
        </div>
    );
}
```

---

## Conclusion

This CTF ecosystem represents a comprehensive, modular approach to cybersecurity education. Each system can operate independently or be integrated into a cohesive platform offering:

✅ **Web Exploitation** (Backend_API)  
✅ **Blockchain Security** (Pookie_CTF)  
✅ **Cryptography & Encoding** (AgentBackend)  
✅ **User Interface** (CTF-Platform-Complete)  
✅ **Challenge Management** (ctf submission)  

The systems demonstrate:
- Modern web technologies (React, FastAPI, Express)
- Blockchain development (Solidity, Hardhat, Ethers.js)
- AI integration (LangGraph, Ollama, Gemini)
- Security concepts (both secure and intentionally vulnerable code)

### Recommended Next Steps:

1. **Integrate Authentication:** Unified user system across all platforms
2. **Create Challenge Flow:** Multi-system challenges requiring all components
3. **Deploy Together:** Docker Compose for easy deployment
4. **Add Leaderboard:** Real-time scoring and progress tracking
5. **Documentation Portal:** Unified docs combining all README files
6. **Admin Panel:** Central management for all systems

---

**Documentation Generated:** November 14, 2025  
**Systems Analyzed:** 5 complete CTF platforms  
**Total Components:** 50+ files, 8+ services  
**Tech Stack:** Python, JavaScript, Solidity, React, Flask, FastAPI, Express  

