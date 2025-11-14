# CTF Ecosystem - Visual Architecture

## System Overview Diagram

```
┌───────────────────────────────────────────────────────────────────────────────┐
│                         CTF CHALLENGE ECOSYSTEM                                │
│                                                                                │
│  ┌─────────────────────────────────────────────────────────────────────────┐ │
│  │                     USER INTERFACE LAYER                                 │ │
│  │                                                                           │ │
│  │  ┌────────────────────────────────────────────────────────────────────┐ │ │
│  │  │        CTF-Platform-Complete (Port 8080)                            │ │ │
│  │  │        eDEX-UI Themed Interface                                     │ │ │
│  │  │                                                                      │ │ │
│  │  │  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────────────┐  │ │ │
│  │  │  │  FILES   │  │ EMPLOYEE │  │ AI CHAT  │  │  NETWORK TOOLS   │  │ │ │
│  │  │  │   TAB    │  │  PORTAL  │  │   TAB    │  │   • Port Scan    │  │ │ │
│  │  │  │          │  │   TAB    │  │          │  │   • Hash Crack   │  │ │ │
│  │  │  │ Browse   │  │          │  │ Connect  │  │   • SQL Inject   │  │ │ │
│  │  │  │ Chall-   │  │  Auth    │  │   to     │  │   • File Analyze │  │ │ │
│  │  │  │ enges    │  │Interface │  │ Agent    │  │   • RevShell     │  │ │ │
│  │  │  │          │  │          │  │ Backend  │  │   • DirBuster    │  │ │ │
│  │  │  └──────────┘  └──────────┘  └──────────┘  └──────────────────┘  │ │ │
│  │  │                                                                      │ │ │
│  │  │  System Monitor │ CPU Graph │ Memory │ Visual Keyboard │ Terminal  │ │ │
│  │  └────────────────────────────────────────────────────────────────────┘ │ │
│  │                                                                           │ │
│  │  ┌────────────────────────────────────────────────────────────────────┐ │ │
│  │  │        Pookie_CTF Frontend (Port 5173)                              │ │ │
│  │  │        React + Vite Blockchain Dashboard                            │ │ │
│  │  │                                                                      │ │ │
│  │  │  ┌─────────┐ ┌─────────────┐ ┌───────────┐ ┌──────────────────┐  │ │ │
│  │  │  │  Login  │ │Transactions │ │ Contracts │ │  Ledger View     │  │ │ │
│  │  │  │  Panel  │ │   Panel     │ │  Market   │ │                  │  │ │ │
│  │  │  │         │ │             │ │  place    │ │ • Block Explorer │  │ │ │
│  │  │  │ Connect │ │ • Transfer  │ │           │ │ • Tx Tracking    │  │ │ │
│  │  │  │ Wallet  │ │ • Mempool   │ │ • Create  │ │ • Forensics      │  │ │ │
│  │  │  │ Claim   │ │ • History   │ │ • Buy     │ │ • Aborted Txs    │  │ │ │
│  │  │  │ Faucet  │ │             │ │ • Close   │ │                  │  │ │ │
│  │  │  └─────────┘ └─────────────┘ └───────────┘ └──────────────────┘  │ │ │
│  │  │                                                                      │ │ │
│  │  │  Miner Controls │ Wallet Summary │ User Activity │ Network Stats   │ │ │
│  │  └────────────────────────────────────────────────────────────────────┘ │ │
│  │                                                                           │ │
│  │  ┌────────────────────────────────────────────────────────────────────┐ │ │
│  │  │        ctf submission Portal (Port 3000)                            │ │ │
│  │  │        Matrix-Themed Flag Submission                                │ │ │
│  │  │                                                                      │ │ │
│  │  │  ┌───────────────────┐  ┌───────────────┐  ┌──────────────────┐  │ │ │
│  │  │  │ Flag Submission   │  │  User Stats   │  │  Leaderboard     │  │ │ │
│  │  │  │                   │  │               │  │                  │  │ │ │
│  │  │  │ • Input field     │  │ • Attempts    │  │ • Top Players    │  │ │ │
│  │  │  │ • 3-strike system │  │ • Disqual     │  │ • Points         │  │ │ │
│  │  │  │ • Real-time check │  │ • Last attempt│  │ • Success rate   │  │ │ │
│  │  │  └───────────────────┘  └───────────────┘  └──────────────────┘  │ │ │
│  │  └────────────────────────────────────────────────────────────────────┘ │ │
│  └───────────────────────────────────────────────────────────────────────────┘ │
│                                       │                                        │
│                                       ▼                                        │
│  ┌─────────────────────────────────────────────────────────────────────────┐ │
│  │                     APPLICATION LOGIC LAYER                              │ │
│  │                                                                           │ │
│  │  ┌────────────────────────────┐         ┌───────────────────────────┐  │ │
│  │  │  AgentBackend (Port 7000)  │         │ Backend_API (Port 6969)   │  │ │
│  │  │  AI-Powered CTF Assistant  │         │ Vulnerable Flask Server   │  │ │
│  │  │                             │         │                           │  │ │
│  │  │  ┌──────────────────────┐  │         │  ┌────────────────────┐  │  │ │
│  │  │  │   Ollama LLM         │  │         │  │  /login (VULN)     │  │  │ │
│  │  │  │   (Reasoning)        │  │         │  │  SQL Injection     │  │  │ │
│  │  │  │   llama3.2:3b        │  │         │  └────────────────────┘  │  │ │
│  │  │  └──────────┬───────────┘  │         │  ┌────────────────────┐  │  │ │
│  │  │             │                │         │  │  /docs (SECURE)    │  │  │ │
│  │  │             ▼                │         │  │  Password Only     │  │  │ │
│  │  │  ┌──────────────────────┐  │         │  └────────────────────┘  │  │ │
│  │  │  │   Gemini API         │  │         │  ┌────────────────────┐  │  │ │
│  │  │  │   (Tool Calling)     │  │         │  │  /api/claim        │  │  │ │
│  │  │  │   2.0-flash-exp      │  │         │  │  (SECURE)          │  │  │ │
│  │  │  └──────────┬───────────┘  │         │  │  Parameterized SQL │  │  │ │
│  │  │             │                │         │  └────────────────────┘  │  │ │
│  │  │             ▼                │         │  ┌────────────────────┐  │  │ │
│  │  │  ┌──────────────────────┐  │         │  │  /api/files/*      │  │  │ │
│  │  │  │   14 CTF Tools       │  │         │  │  Download System   │  │  │ │
│  │  │  │   • Base64           │  │         │  └────────────────────┘  │  │ │
│  │  │  │   • Hex/ASCII        │  │         │                           │  │ │
│  │  │  │   • Caesar/ROT13     │  │         │  Comprehensive Logging    │  │ │
│  │  │  │   • Morse            │  │         │  logs/ctf_app.log         │  │ │
│  │  │  │   • Hash ID          │  │         │                           │  │ │
│  │  │  │   • URL encode       │  │         └───────────────────────────┘  │ │
│  │  │  │   • Strings          │  │                                        │ │
│  │  │  └──────────────────────┘  │         ┌───────────────────────────┐  │ │
│  │  │                             │         │ Pookie Backend (Port 5000)│  │ │
│  │  │  /chat (Conversational)    │         │ Miner Authentication      │  │ │
│  │  │  /agent/query (Single-shot)│         │                           │  │ │
│  │  │  /tools/* (Direct access)  │         │  /api/miner/login         │  │ │
│  │  └────────────────────────────┘         │  /api/miner/credentials   │  │ │
│  │                                          │                           │  │ │
│  │                                          │  Session Management       │  │ │
│  │                                          │  Token-based Auth         │  │ │
│  │                                          └───────────────────────────┘  │ │
│  └───────────────────────────────────────────────────────────────────────────┘ │
│                                       │                                        │
│                                       ▼                                        │
│  ┌─────────────────────────────────────────────────────────────────────────┐ │
│  │                     BLOCKCHAIN LAYER                                     │ │
│  │                                                                           │ │
│  │  ┌────────────────────────────────────────────────────────────────────┐ │ │
│  │  │        Hardhat/Ganache Blockchain (Port 7545)                       │ │ │
│  │  │                                                                      │ │ │
│  │  │  ┌──────────────────────────────────────────────────────────────┐  │ │ │
│  │  │  │              CTFToken Smart Contract                          │  │ │ │
│  │  │  │              Solidity 0.8.23                                  │  │ │ │
│  │  │  │                                                                │  │ │ │
│  │  │  │  ┌──────────────────┐  ┌──────────────────┐                 │  │ │ │
│  │  │  │  │ Wallet System    │  │ Mempool System   │                 │  │ │ │
│  │  │  │  │                  │  │                  │                 │  │ │ │
│  │  │  │  │ • Register       │  │ • Queue Tx       │                 │  │ │ │
│  │  │  │  │ • Faucet claim   │  │ • Priority fees  │                 │  │ │ │
│  │  │  │  │ • Balance track  │  │ • Cancel         │                 │  │ │ │
│  │  │  │  └──────────────────┘  │ • Abort (miner)  │                 │  │ │ │
│  │  │  │                        └──────────────────┘                 │  │ │ │
│  │  │  │                                                                │  │ │ │
│  │  │  │  ┌──────────────────┐  ┌──────────────────┐                 │  │ │ │
│  │  │  │  │ Mining System    │  │ Gas Mechanics    │                 │  │ │ │
│  │  │  │  │                  │  │                  │                 │  │ │ │
│  │  │  │  │ • Mine blocks    │  │ • Base fee       │                 │  │ │ │
│  │  │  │  │ • Batch process  │  │ • Fee basis pts  │                 │  │ │ │
│  │  │  │  │ • Earn fees      │  │ • Priority fees  │                 │  │ │ │
│  │  │  │  └──────────────────┘  └──────────────────┘                 │  │ │ │
│  │  │  │                                                                │  │ │ │
│  │  │  │  ┌──────────────────┐  ┌──────────────────┐                 │  │ │ │
│  │  │  │  │ Contract Market  │  │ Ledger System    │                 │  │ │ │
│  │  │  │  │                  │  │                  │                 │  │ │ │
│  │  │  │  │ • Create offer   │  │ • Block headers  │                 │  │ │ │
│  │  │  │  │ • Purchase       │  │ • Hash chain     │                 │  │ │ │
│  │  │  │  │ • Bounties       │  │ • Tx history     │                 │  │ │ │
│  │  │  │  │ • Close          │  │ • Aborted Txs    │                 │  │ │ │
│  │  │  │  └──────────────────┘  └──────────────────┘                 │  │ │ │
│  │  │  └──────────────────────────────────────────────────────────────┘  │ │ │
│  │  │                                                                      │ │ │
│  │  │  Web3/Ethers.js Connection Layer                                    │ │ │
│  │  └────────────────────────────────────────────────────────────────────┘ │ │
│  └───────────────────────────────────────────────────────────────────────────┘ │
│                                       │                                        │
│                                       ▼                                        │
│  ┌─────────────────────────────────────────────────────────────────────────┐ │
│  │                     DATA PERSISTENCE LAYER                               │ │
│  │                                                                           │ │
│  │  ┌──────────────────┐  ┌──────────────────┐  ┌───────────────────────┐ │ │
│  │  │ Backend_API DB   │  │ Submission DB    │  │ Blockchain State      │ │ │
│  │  │ SQLite           │  │ SQLite           │  │ .ganache-db/          │ │ │
│  │  │                  │  │                  │  │                       │ │ │
│  │  │ • users table    │  │ • users table    │  │ • Persistent state    │ │ │
│  │  │ • players table  │  │ • submissions    │  │ • Block data          │ │ │
│  │  │                  │  │ • correct_flags  │  │ • Transaction history │ │ │
│  │  └──────────────────┘  └──────────────────┘  └───────────────────────┘ │ │
│  │                                                                           │ │
│  │  ┌──────────────────────────────────────────────────────────────────┐   │ │
│  │  │ Agent Conversation History (In-Memory)                            │   │ │
│  │  │ Session-based chat storage                                        │   │ │
│  │  └──────────────────────────────────────────────────────────────────┘   │ │
│  └───────────────────────────────────────────────────────────────────────────┘ │
└───────────────────────────────────────────────────────────────────────────────┘
```

---

## Data Flow Diagrams

### Flow 1: Simple Challenge Completion

```
   Player                CTF Platform          AgentBackend         Backend_API        ctf submission
     │                         │                     │                   │                    │
     │  1. Open Interface      │                     │                   │                    │
     ├────────────────────────>│                     │                   │                    │
     │                         │                     │                   │                    │
     │  2. Browse FILES        │                     │                   │                    │
     │  Find clue: "Decode     │                     │                   │                    │
     │  SGVsbG8="               │                     │                   │                    │
     │                         │                     │                   │                    │
     │  3. Open AI CHAT        │                     │                   │                    │
     ├────────────────────────>│                     │                   │                    │
     │                         │                     │                   │                    │
     │                         │  4. "Decode Base64" │                   │                    │
     │                         ├────────────────────>│                   │                    │
     │                         │                     │                   │                    │
     │                         │  5. Result: "Hello" │                   │                    │
     │                         │<────────────────────┤                   │                    │
     │                         │                     │                   │                    │
     │  6. Clue points to      │                     │                   │                    │
     │  Backend_API /login     │                     │                   │                    │
     │                         │                     │                   │                    │
     │  7. Use SQL Injector    │                     │                   │                    │
     ├────────────────────────>│                     │                   │                    │
     │                         │                     │                   │                    │
     │                         │  8. POST /login with SQL injection      │                    │
     │                         ├────────────────────────────────────────>│                    │
     │                         │                     │                   │                    │
     │                         │  9. Extract: player_id "PLAYER_001"     │                    │
     │                         │<────────────────────────────────────────┤                    │
     │                         │                     │                   │                    │
     │  10. POST /api/claim    │                     │                   │                    │
     │  with player_id         │                     │                   │                    │
     ├──────────────────────────────────────────────────────────────────>│                    │
     │                         │                     │                   │                    │
     │  11. Receive flag:      │                     │                   │                    │
     │  "flag{sql_master}"     │                     │                   │                    │
     │<──────────────────────────────────────────────────────────────────┤                    │
     │                         │                     │                   │                    │
     │  12. Submit flag        │                     │                   │                    │
     ├────────────────────────────────────────────────────────────────────────────────────────>│
     │                         │                     │                   │                    │
     │  13. Award points (100) │                     │                   │                    │
     │<────────────────────────────────────────────────────────────────────────────────────────┤
     │                         │                     │                   │                    │
```

---

### Flow 2: Blockchain Forensics

```
   Player              Pookie_CTF             AgentBackend          ctf submission
     │                      │                       │                      │
     │  1. Open Ledger      │                       │                      │
     │  View                │                       │                      │
     ├─────────────────────>│                       │                      │
     │                      │                       │                      │
     │  2. Track Tx:        │                       │                      │
     │  0x7a3b...           │                       │                      │
     │                      │                       │                      │
     │  3. Find memo:       │                       │                      │
     │  "U0dWc2JH..."       │                       │                      │
     │                      │                       │                      │
     │  4. Request decode   │                       │                      │
     ├──────────────────────────────────────────────>│                      │
     │                      │                       │                      │
     │  5. Layer 1: Base64  │                       │                      │
     │  → "SGVsbG8..."      │                       │                      │
     │<──────────────────────────────────────────────┤                      │
     │                      │                       │                      │
     │  6. "Decode again"   │                       │                      │
     ├──────────────────────────────────────────────>│                      │
     │                      │                       │                      │
     │  7. Layer 2: Base64  │                       │                      │
     │  → "flag{...}"       │                       │                      │
     │<──────────────────────────────────────────────┤                      │
     │                      │                       │                      │
     │  8. Submit flag      │                       │                      │
     ├──────────────────────────────────────────────────────────────────────>│
     │                      │                       │                      │
     │  9. Award 200 points │                       │                      │
     │<──────────────────────────────────────────────────────────────────────┤
     │                      │                       │                      │
```

---

### Flow 3: Multi-System Challenge

```
Stage 1: SQL Injection (Backend_API)
    Player → Backend_API: Exploit /login
    Backend_API → Player: Extract "clue_1: blockchain_address"

Stage 2: Blockchain Investigation (Pookie_CTF)
    Player → Pookie_CTF: Search address
    Pookie_CTF → Player: Find transaction with encoded memo

Stage 3: AI Decoding (AgentBackend)
    Player → AgentBackend: Decode memo
    AgentBackend → Player: "clue_2: player_id"

Stage 4: File Discovery (Backend_API)
    Player → Backend_API: /api/files with player_id
    Backend_API → Player: Download file with partial flag

Stage 5: Contract Purchase (Pookie_CTF)
    Player → Pookie_CTF: Purchase bounty contract
    Pookie_CTF → Player: Receive second part of flag

Stage 6: Flag Assembly (AgentBackend)
    Player → AgentBackend: "Combine parts"
    AgentBackend → Player: Complete flag

Stage 7: Submission (ctf submission)
    Player → ctf submission: Submit final flag
    ctf submission → Player: Award 500 points (multi-system)
```

---

## Component Interaction Matrix

|  | AgentBackend | Backend_API | Pookie_CTF | ctf submission | CTF Platform |
|---|:---:|:---:|:---:|:---:|:---:|
| **AgentBackend** | - | Decode data | Analyze Txs | - | AI Chat Tab |
| **Backend_API** | - | - | Provide clues | Submit flags | SQL Injector |
| **Pookie_CTF** | Decode memos | - | - | Submit flags | File Browser |
| **ctf submission** | - | Validate flags | Validate flags | - | Display stats |
| **CTF Platform** | Chat interface | Tool execution | Data display | Submit UI | - |

**Legend:**
- **Direct Integration:** Systems communicate via API
- **Indirect Integration:** Data flows through user
- **Potential Integration:** Could be connected in future

---

## Technology Stack Layers

```
┌────────────────────────────────────────────────────┐
│              PRESENTATION LAYER                     │
├────────────────────────────────────────────────────┤
│ React 18        │ Vanilla JS    │ HTML5/CSS3       │
│ CSS Modules     │ Canvas API    │ Matrix Effects   │
│ Vite            │ Fetch API     │ Animations       │
└────────────────────────────────────────────────────┘
                        ↓
┌────────────────────────────────────────────────────┐
│              APPLICATION LAYER                      │
├────────────────────────────────────────────────────┤
│ FastAPI         │ Flask         │ Express.js       │
│ Pydantic        │ SQLAlchemy    │ Node.js          │
│ LangGraph       │ CORS          │ Body-parser      │
│ LangChain       │ RotatingLog   │ SQLite3          │
└────────────────────────────────────────────────────┘
                        ↓
┌────────────────────────────────────────────────────┐
│              BUSINESS LOGIC LAYER                   │
├────────────────────────────────────────────────────┤
│ Ollama          │ SQL Queries   │ Smart Contract   │
│ Gemini API      │ File System   │ Web3 Logic       │
│ 14 CTF Tools    │ Auth Logic    │ Gas Calculation  │
│ State Mgmt      │ Validation    │ Mining Logic     │
└────────────────────────────────────────────────────┘
                        ↓
┌────────────────────────────────────────────────────┐
│              BLOCKCHAIN LAYER                       │
├────────────────────────────────────────────────────┤
│ Solidity 0.8.23 │ Hardhat       │ Ganache          │
│ CTFToken.sol    │ Ethers.js v6  │ JSON-RPC         │
│ EVM             │ Web3 Provider │ Block Storage    │
└────────────────────────────────────────────────────┘
                        ↓
┌────────────────────────────────────────────────────┐
│              DATA PERSISTENCE LAYER                 │
├────────────────────────────────────────────────────┤
│ SQLite          │ SQLite        │ Blockchain DB    │
│ In-Memory       │ File Storage  │ .ganache-db/     │
│ Session Store   │ Logs/         │ Contract State   │
└────────────────────────────────────────────────────┘
```

---

## Network Ports & Protocols

```
Port 7000  ──► AgentBackend (HTTP/REST)
               └─→ /chat, /tools/*, /agent/query
               
Port 6969  ──► Backend_API (HTTP/REST)
               └─→ /login (VULN), /docs, /api/claim, /api/files/*
               
Port 3000  ──► ctf submission (HTTP/REST)
               └─→ /api/submit-flag, /api/user-stats, /api/stats
               
Port 8080  ──► CTF-Platform-Complete (HTTP/Static)
               └─→ /src/index.html, /api/* (mock)
               
Port 5173  ──► Pookie_CTF Frontend (HTTP/Dev Server)
               └─→ React SPA with Vite HMR
               
Port 5000  ──► Pookie_CTF Backend (HTTP/REST)
               └─→ /api/miner/login, /api/miner/credentials
               
Port 7545  ──► Ganache Blockchain (JSON-RPC)
               └─→ Web3 provider for smart contract calls
               
Port 11434 ──► Ollama Server (HTTP/LLM)
               └─→ Local LLM inference endpoint
```

---

## Security Zones

```
┌──────────────────────────────────────────────────┐
│               PUBLIC ZONE (Safe)                  │
├──────────────────────────────────────────────────┤
│ • CTF-Platform-Complete (static files)           │
│ • ctf submission (rate limit recommended)        │
│ • Pookie_CTF Frontend (React app)                │
└──────────────────────────────────────────────────┘
                        │
┌──────────────────────────────────────────────────┐
│          CHALLENGE ZONE (Educational)             │
├──────────────────────────────────────────────────┤
│ • Backend_API (INTENTIONALLY VULNERABLE)         │
│   ⚠️  DO NOT expose to public internet          │
│   ✅  Use in controlled CTF environment only     │
└──────────────────────────────────────────────────┘
                        │
┌──────────────────────────────────────────────────┐
│           PROTECTED ZONE (Auth Required)          │
├──────────────────────────────────────────────────┤
│ • AgentBackend (add API key for production)      │
│ • Pookie_CTF Backend (password + token auth)     │
└──────────────────────────────────────────────────┘
                        │
┌──────────────────────────────────────────────────┐
│           INTERNAL ZONE (Localhost Only)          │
├──────────────────────────────────────────────────┤
│ • Ganache Blockchain (7545)                      │
│ • Ollama Server (11434)                          │
│ • SQLite Databases (file system)                 │
└──────────────────────────────────────────────────┘
```

---

## Deployment Topology

### Development (Local)
```
Developer Machine
├─→ Terminal 1: Ollama
├─→ Terminal 2: AgentBackend
├─→ Terminal 3: Backend_API
├─→ Terminal 4: ctf submission
├─→ Terminal 5: CTF-Platform-Complete
├─→ Terminal 6: Ganache
├─→ Terminal 7: Pookie_CTF Frontend
└─→ Terminal 8: Pookie_CTF Backend

All on localhost, different ports
```

### Production (Containerized)
```
               ┌─────────────────┐
               │  Nginx Reverse  │
               │     Proxy       │
               │   (443/80)      │
               └────────┬────────┘
                        │
        ┌───────────────┼───────────────┐
        │               │               │
   ┌────▼────┐    ┌────▼────┐    ┌────▼────┐
   │Agent    │    │Backend  │    │Pookie   │
   │Backend  │    │API      │    │CTF      │
   │Container│    │Container│    │Containers│
   └─────────┘    └─────────┘    └──────┬───┘
                                         │
                                    ┌────▼────┐
                                    │Blockchain│
                                    │Container│
                                    └─────────┘

Shared volumes for databases
Docker network for inter-container communication
```

---

**Visual Documentation Created:** November 14, 2025  
**Diagrams:** 8 comprehensive architecture diagrams  
**Coverage:** All 5 systems with integration patterns
