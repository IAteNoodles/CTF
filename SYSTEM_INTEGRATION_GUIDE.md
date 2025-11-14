# CTF System Integration Guide

## Quick Reference: How The Systems Work Together

### The Five Systems at a Glance

| System | Purpose | Port | Technology | Status |
|--------|---------|------|------------|--------|
| **AgentBackend** | AI-powered CTF tool assistant | 7000 | FastAPI + Ollama + Gemini | ✅ Production Ready |
| **Backend_API** | Vulnerable Flask API (SQL injection) | 6969 | Flask + SQLite | ✅ Intentionally Vulnerable |
| **ctf submission** | Flag validation & scoring | 3000 | Express + SQLite | ✅ Production Ready |
| **CTF-Platform-Complete** | eDEX-UI interface & tools | 8080 | Pure HTML/CSS/JS | ✅ Production Ready |
| **Pookie_CTF** | Blockchain CTF platform | 5173/5000/7545 | React + Solidity + Flask | ✅ Production Ready |

---

## System Purposes

### 🤖 AgentBackend - The AI Assistant
**What it does:** Helps players solve CTF challenges using AI and 14 specialized tools

**Key Features:**
- Dual LLM architecture (Ollama for reasoning, Gemini for tools)
- 14 CTF tools (Base64, Caesar, ROT13, Morse, Hex, etc.)
- Conversational chat with session memory
- Direct tool access API

**Use in CTF:**
- Decode encoded flags
- Identify cipher types
- Extract strings from files
- Analyze data patterns

**Example:**
```bash
# Chat with AI
curl -X POST http://localhost:7000/chat \
  -H "Content-Type: application/json" \
  -d '{"message": "Decode this Base64: SGVsbG8gV29ybGQ="}'

# Direct tool use
curl -X POST http://localhost:7000/tools/base64/decode \
  -H "Content-Type: application/json" \
  -d '{"params": {"encoded_text": "SGVsbG8gV29ybGQ="}}'
```

---

### 🔓 Backend_API - The Vulnerable Target
**What it does:** Deliberately vulnerable Flask API for teaching SQL injection

**Key Features:**
- SQL injection vulnerability in `/login`
- Secure endpoints for comparison (`/docs`, `/api/claim`)
- File download system
- Comprehensive logging

**Use in CTF:**
- Practice SQL injection
- Extract credentials
- Access protected documentation
- Claim flags with player_id

**Example Exploit:**
```bash
# SQL Injection to bypass login
curl -X POST http://localhost:6969/login \
  -H "Content-Type: application/json" \
  -d '{
    "username": "admin'\'' OR '\''1'\''='\''1'\'' --",
    "password": "anything"
  }'

# After finding docs password
curl -X POST http://localhost:6969/docs \
  -H "Content-Type: application/json" \
  -d '{"password": "found_password"}'

# Claim flag with player_id
curl -X POST http://localhost:6969/api/claim \
  -H "Content-Type: application/json" \
  -d '{"player_id": "PLAYER_001"}'
```

---

### 🚩 ctf submission - The Scoring System
**What it does:** Central flag submission and validation with 3-strike system

**Key Features:**
- 3 wrong flags = disqualification
- Correct flag resets counter
- Persistent tracking (SQLite)
- Global statistics
- Cyberpunk UI theme

**Use in CTF:**
- Submit flags from any system
- Track progress
- View leaderboard
- Admin management

**Example:**
```bash
# Submit flag
curl -X POST http://localhost:3000/api/submit-flag \
  -H "Content-Type: application/json" \
  -d '{
    "username": "hacker123",
    "flag": "flag{sql_injection_master}"
  }'

# Check user status
curl http://localhost:3000/api/user-stats/hacker123

# View global stats
curl http://localhost:3000/api/stats
```

---

### 🖥️ CTF-Platform-Complete - The Interface
**What it does:** eDEX-UI themed web interface for CTF challenges

**Key Features:**
- Boot sequence animation
- System monitoring (CPU, memory, clock)
- Tabbed file browser
- 8 pre-configured network tools
- Visual keyboard
- Terminal ready

**Use in CTF:**
- Central hub for all challenges
- Browse challenge files
- Execute network tools
- AI chat integration
- Employee portal access

**Components:**
- **FILES Tab:** Browse challenge files
- **EMPLOYEE PORTAL Tab:** Authentication interface
- **AI CHAT Tab:** Connect to AgentBackend
- **Network Tools:** Port scanner, hash cracker, SQL injector, etc.

---

### ⛓️ Pookie_CTF - The Blockchain Challenge
**What it does:** Full blockchain simulation with smart contracts and gas mechanics

**Key Features:**
- Complete mempool simulation
- Gas fee mechanics (base + priority)
- Miner-controlled block production
- Contract marketplace (challenges & bounties)
- Transaction forensics

**Use in CTF:**
- Blockchain transaction analysis
- Smart contract interaction
- Gas war simulation
- On-chain forensics
- Contract exploitation

**Architecture:**
```
Smart Contract (Solidity)
    ↓
Blockchain (Ganache/Hardhat)
    ↓
Frontend (React + Vite) ←→ Backend (Flask - Miner Auth)
```

**Example Usage:**
```javascript
// Queue a transfer with priority fee
await contract.queueTransfer(
    recipientAddress,
    amount,
    priorityFee
);

// Mine mempool (miner only)
await contract.mineMempool(batchSize);

// Create contract offer
await contract.createContractOffer(
    "Find the hidden flag",
    "Decode the transaction memo",
    priceInTokens,
    maxUses,
    requiresAnswer,
    answer
);
```

---

## Integration Scenarios

### Scenario 1: Basic CTF Challenge Flow

```
┌─────────────────────────────────────────────────────┐
│ 1. Player opens CTF-Platform-Complete               │
│    └─→ eDEX-UI boots up                             │
│    └─→ Browse FILES tab                              │
│    └─→ Find challenge_1.txt                          │
│        Content: "SQL injection vulnerability at      │
│                  http://backend-api/login"           │
└─────────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────────┐
│ 2. Player uses Network Tools panel                   │
│    └─→ Click "SQL Injector" tool                    │
│    └─→ Target: http://localhost:6969/login          │
│    └─→ Payload: admin' OR '1'='1' --                │
│    └─→ Success! Extracts admin credentials           │
└─────────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────────┐
│ 3. Access protected documentation                    │
│    └─→ POST to /docs with found password            │
│    └─→ Reveals player_id needed for claim           │
│    └─→ Hint points to blockchain transaction        │
└─────────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────────┐
│ 4. Investigate Pookie_CTF blockchain                 │
│    └─→ Open Pookie_CTF frontend                     │
│    └─→ Navigate to Ledger view                       │
│    └─→ Search for specific transaction               │
│    └─→ Find encoded data in transaction memo        │
└─────────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────────┐
│ 5. Use AI Assistant to decode                        │
│    └─→ Open AI CHAT tab in CTF-Platform             │
│    └─→ Connected to AgentBackend                     │
│    └─→ Message: "Decode: U0dWc2JHOGdWMjl5YkdRPQ=="  │
│    └─→ Agent: "Base64 → 'SGVsbG8gV29ybGQ='"        │
│    └─→ Message: "Decode that too"                   │
│    └─→ Agent: "Base64 → 'Hello World'"              │
└─────────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────────┐
│ 6. Claim flag from Backend_API                       │
│    └─→ POST to /api/claim with player_id            │
│    └─→ Receive: flag{blockchain_sql_combo}          │
└─────────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────────┐
│ 7. Submit to ctf submission portal                   │
│    └─→ POST flag to /api/submit-flag                │
│    └─→ Award points (300 - multi-system)            │
│    └─→ Update leaderboard                            │
│    └─→ Check if category complete                    │
└─────────────────────────────────────────────────────┘
```

---

### Scenario 2: Blockchain Forensics Challenge

```
Challenge: "Follow the Money - Track suspicious transactions"

Step 1: Discovery (CTF-Platform-Complete)
└─→ FILES tab reveals: "Investigate address 0xABC..."

Step 2: Blockchain Analysis (Pookie_CTF)
├─→ Open Ledger view
├─→ Track address 0xABC...
├─→ Find multiple small transfers
├─→ Pattern indicates data exfiltration
└─→ One transaction memo contains hex string

Step 3: Decode Hex (AgentBackend)
├─→ AI CHAT: "Convert hex to text: 666c61677b..."
├─→ Agent: "flag{blockchain_forensics}"
└─→ (Partial flag - need second part)

Step 4: Contract Investigation (Pookie_CTF)
├─→ Contracts panel shows bounty contract
├─→ Description: "Complete forensic analysis"
├─→ Purchase contract (costs tokens)
└─→ Receive second part: "_complete_analysis}"

Step 5: Combine & Submit
├─→ Full flag: "flag{blockchain_forensics_complete_analysis}"
├─→ Submit to ctf submission portal
└─→ Award 500 points (advanced challenge)
```

---

### Scenario 3: Multi-Layer Encoding

```
Challenge: "The Onion - Layers upon layers"

Layer 1: SQL Injection (Backend_API)
└─→ Extract encoded string from database
    └─→ Result: "U0dWc2JHOGdWMjl5YkdRPQ=="

Layer 2: Base64 Decode (AgentBackend)
└─→ Decode: "SGVsbG8gV29ybGQ="
    └─→ Another Base64 string!

Layer 3: Base64 Again
└─→ Decode: "Hello World"
    └─→ But this is ROT13 encoded!

Layer 4: ROT13 (AgentBackend)
└─→ Decode: "Uryyb Jbeyq" → "Hello World"
    └─→ Actually Caesar cipher with shift 13

Layer 5: Caesar Decrypt (AgentBackend)
└─→ Try all shifts: shift 7 reveals
    └─→ "flag{layers_decoded}"

Submit: ctf submission portal
└─→ 400 points (advanced cryptography)
```

---

## Quick Start Commands

### Start All Systems (8 Terminals)

```bash
# Terminal 1: Ollama (for AgentBackend)
ollama serve
ollama pull llama3.2:3b

# Terminal 2: AgentBackend
cd AgentBackend
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
# Configure .env with GOOGLE_API_KEY
python app.py
# Running on http://localhost:7000

# Terminal 3: Backend_API
cd Backend_API
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
# Configure .env with DOCS_PASSWORD and FLAG
python app.py
# Running on http://localhost:6969

# Terminal 4: ctf submission
cd "ctf submission"
npm install
npm start
# Running on http://localhost:3000

# Terminal 5: CTF-Platform-Complete
cd new-cloned/CTF-Cloned/CTF-Platform-Complete
node server.js
# Running on http://localhost:8080

# Terminal 6: Pookie_CTF Blockchain
cd Pookie_CTF
npm install
npx hardhat node
# Running on http://localhost:7545

# Terminal 7: Pookie_CTF Frontend
cd Pookie_CTF/frontend
npm install
npm run dev
# Running on http://localhost:5173

# Terminal 8: Pookie_CTF Backend (Miner Auth)
cd Pookie_CTF/backend
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
# Configure backend/.env with miner credentials
python app.py
# Running on http://localhost:5000
```

### Access Points

```
http://localhost:7000/docs     - AgentBackend Swagger UI
http://localhost:6969/         - Backend_API (Vulnerable)
http://localhost:3000/         - CTF Submission Portal
http://localhost:8080/src/index.html - CTF Platform Complete
http://localhost:5173/         - Pookie_CTF Frontend
```

---

## Environment Variables Required

### AgentBackend (.env)
```env
GOOGLE_API_KEY=your_gemini_api_key_here
OLLAMA_HOST=http://localhost:11434
OLLAMA_MODEL=llama3.2:3b
PORT=7000
```

### Backend_API (.env)
```env
DOCS_PASSWORD=your_secret_password
FLAG=flag{your_flag_here}
```

### Pookie_CTF Backend (.env)
```env
MINER_PASSWORD=pookie-miner
MINER_ADDRESS=0xYourMinerAddress
MINER_PRIVATE_KEY=0xYourPrivateKey
MINER_MNEMONIC=your twelve word mnemonic phrase here
BACKEND_PORT=5000
```

---

## API Quick Reference

### AgentBackend
```bash
# Chat with AI
POST /chat
Body: { "message": "string", "session_id": "optional" }

# Direct tool access
POST /tools/base64/decode
Body: { "params": { "encoded_text": "..." } }

# List all tools
GET /tools
```

### Backend_API
```bash
# SQL Injection (vulnerable)
POST /login
Body: { "username": "...", "password": "..." }

# Get docs (secure)
POST /docs
Body: { "password": "correct_password" }

# Claim flag
POST /api/claim
Body: { "player_id": "PLAYER_001" }

# List files
GET /api/files

# Download file
GET /api/files/<filename>
```

### ctf submission
```bash
# Submit flag
POST /api/submit-flag
Body: { "username": "...", "flag": "flag{...}" }

# User stats
GET /api/user-stats/:username

# Global stats
GET /api/stats
```

### Pookie_CTF (Web3)
```javascript
// Connect wallet
await contract.createWallet();
await contract.registerWallet(); // Claims faucet

// Queue transfer
await contract.queueTransfer(to, amount, priorityFee);

// Mine blocks (miner only)
await contract.mineMempool(batchSize);

// View ledger
const blockCount = await contract.getBlockCount();
const block = await contract.getBlockHeader(index);
const txs = await contract.getBlockTransactions(index);
```

---

## Common Integration Patterns

### Pattern 1: Tool Chaining
```
Find clue → Decode (AgentBackend) → Exploit (Backend_API) → Submit (ctf submission)
```

### Pattern 2: Cross-System Hints
```
Challenge in Platform → Data in Blockchain → Decode with AI → Flag in API
```

### Pattern 3: Progressive Unlocking
```
SQL Injection → Extract player_id → Claim wallet → Complete transaction → Submit flag
```

---

## Troubleshooting

### AgentBackend Issues
- **Ollama not running:** `ollama serve` in separate terminal
- **Gemini errors:** Check GOOGLE_API_KEY in .env
- **Tool not working:** Verify input format matches schema

### Backend_API Issues
- **SQL injection not working:** Check quotes and spaces in payload
- **Docs password:** Must be exact match, no bypass possible
- **Database locked:** Close other connections, restart server

### Pookie_CTF Issues
- **Blockchain connection:** Ensure Hardhat node is running
- **Transaction fails:** Check wallet balance (gas + amount + priority)
- **Miner login:** Verify backend/.env has correct credentials

### CTF-Platform-Complete Issues
- **Files not loading:** Check server is running on port 8080
- **API calls failing:** Verify CORS and endpoint URLs
- **Theme not applying:** Clear cache (Ctrl+Shift+R)

---

## Security Notes

⚠️ **Backend_API is intentionally vulnerable** - Do not deploy to production or public internet

✅ **AgentBackend** - Production ready, add API keys for security

✅ **ctf submission** - Add rate limiting for production

✅ **Pookie_CTF** - Smart contract audited for educational use

✅ **CTF-Platform-Complete** - Static files, safe to deploy

---

## Success Metrics

**System Working If:**
- ✅ All 8 processes start without errors
- ✅ Can access all web UIs
- ✅ AgentBackend responds to queries
- ✅ Backend_API SQL injection works
- ✅ Flags submit successfully
- ✅ Blockchain transactions process

**Full Integration Working If:**
- ✅ Can find clues in one system that lead to another
- ✅ AI assistant helps decode data from any system
- ✅ Flags from all systems accepted by submission portal
- ✅ Multi-system challenges completable end-to-end

---

**Last Updated:** November 14, 2025  
**Systems:** 5 platforms, 8 services, 5 ports  
**Status:** All systems operational and documented
