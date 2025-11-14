# 🎉 CTF Agent Backend - Complete Implementation

## 📁 Project Structure

```
AgentBackend/
├── 📄 Core Application Files
│   ├── app.py                          # FastAPI server with /chat endpoint
│   ├── agent.py                        # LangGraph orchestrator
│   ├── tools.py                        # 14 CTF tools
│   └── .env                           # Configuration (API keys)
│
├── 📚 Documentation
│   ├── README.md                       # Main documentation
│   ├── CHAT_API_GUIDE.md              # Complete /chat endpoint guide
│   └── CHAT_IMPLEMENTATION_SUMMARY.md  # Implementation details
│
├── 🧪 Testing
│   ├── test.py                        # General tests (AI agent + tools)
│   ├── test_chat.py                   # 14 comprehensive chat tests
│   └── chat_quick_test.fish           # Quick manual test script
│
├── 🛠️ Setup
│   ├── requirements.txt               # Python dependencies
│   └── setup.fish                     # Automated setup script
│
└── 🔧 Configuration
    └── .env                           # Environment variables
```

---

## 🌟 What You Can Do Now

### 1. **Interactive Chat** (`/chat` endpoint)
```bash
# Natural language queries with context
curl -X POST http://localhost:7000/chat \
  -H "Content-Type: application/json" \
  -d '{
    "message": "Decode this Base64: SGVsbG8gV29ybGQ=",
    "session_id": "my-ctf-session"
  }'
```

**Features:**
- ✅ Multi-turn conversations
- ✅ Context awareness (remembers previous messages)
- ✅ Session management
- ✅ Input validation
- ✅ Error resilience
- ✅ Conversation history

### 2. **Direct Tool Access** (`/tools/*`)
```bash
# Bypass AI, use tools directly
curl -X POST http://localhost:7000/tools/base64/decode \
  -H "Content-Type: application/json" \
  -d '{
    "params": {"encoded_text": "SGVsbG8gV29ybGQ="}
  }'
```

**Features:**
- ✅ 14 CTF tools available
- ✅ No AI overhead
- ✅ Fast, direct execution
- ✅ Perfect for automation

### 3. **Legacy AI Query** (`/agent/query`)
```bash
# Single-shot queries (no conversation history)
curl -X POST http://localhost:7000/agent/query \
  -H "Content-Type: application/json" \
  -d '{
    "query": "What cipher is this: Uryyb Jbeyq?"
  }'
```

---

## 🔑 Key Endpoints

### Chat Endpoints (NEW! ⭐)
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/chat` | **Main chat interface** - Send messages with conversation context |
| GET | `/chat/history/{session_id}` | Retrieve conversation history |
| DELETE | `/chat/history/{session_id}` | Clear conversation history |
| GET | `/chat/sessions` | List all active sessions |

### AI Agent Endpoints
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/agent/query` | Single-shot AI query (no history) |
| GET | `/agent/tools` | List available tools |

### Direct Tool Endpoints (16 total)
| Category | Tools |
|----------|-------|
| **Encoding** | Base64, ASCII, Hex, Binary (encode/decode) |
| **Ciphers** | Caesar (encrypt/decrypt), ROT13, Morse (encode/decode) |
| **File Analysis** | Strings extraction |

### General Endpoints
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/` | API information |
| GET | `/health` | Health check + session count |
| GET | `/docs` | Swagger UI (interactive docs) |
| GET | `/redoc` | ReDoc (alternative docs) |

---

## 🎯 Chat Endpoint Features (ROBUST!)

### Input Validation ✅
```python
# Message validation
- Length: 1-10,000 characters
- No empty or whitespace-only messages
- Automatic whitespace normalization
- UTF-8 support with emojis 🎉

# Session ID validation
- Format: alphanumeric + hyphens/underscores
- Max length: 100 characters
- Auto-generation if not provided
- Injection prevention
```

### Conversation Management 💬
```python
# Features
- Multi-turn conversations
- Context awareness (includes last 3 messages)
- Session-based history
- Timestamps on all messages
- Role tracking (user/assistant/error)
```

### Error Handling 🛡️
```python
# Graceful failures
- Validation errors: 422 with details
- Agent errors: 200 with success=false
- Informative error messages
- Maintains session even on failure
- Error logging to history
```

### Response Structure 📊
```json
{
  "success": true,
  "session_id": "unique-id",
  "message": "original message",
  "response": "AI response",
  "reasoning": "AI thought process",
  "tool_results": [{"tool": "...", "result": "..."}],
  "timestamp": "2025-11-13T03:15:00Z",
  "conversation_length": 5,
  "error": null
}
```

---

## 🚀 Getting Started

### Option 1: Automated Setup (Recommended)
```bash
cd /home/IAteNoodles/Projects/Big_O/CTF/AgentBackend
./setup.fish
# Edit .env with your Gemini API key
ollama serve  # In separate terminal
python app.py
```

### Option 2: Manual Setup
```bash
# 1. Create virtual environment
python -m venv venv
source venv/bin/activate.fish

# 2. Install dependencies
pip install -r requirements.txt

# 3. Configure .env
nano .env  # Add GOOGLE_API_KEY

# 4. Start Ollama
ollama serve  # Separate terminal
ollama pull llama3.2:3b

# 5. Run server
python app.py
```

---

## 🧪 Testing

### Quick Test (5 tests, ~10 seconds)
```bash
./chat_quick_test.fish
```

### Comprehensive Test (14 tests, ~30 seconds)
```bash
./test_chat.py
```

### Interactive Test (Swagger UI)
```
Open: http://localhost:7000/docs
Try: POST /chat endpoint
```

---

## 📖 Available Tools

### Encoding/Decoding
1. **base64_encode** - Encode text to Base64
2. **base64_decode** - Decode Base64 to text
3. **ascii_to_text** - Convert ASCII values to text
4. **text_to_ascii** - Convert text to ASCII values
5. **hex_to_text** - Convert hex to text
6. **text_to_hex** - Convert text to hex
7. **binary_to_text** - Convert binary to text
8. **text_to_binary** - Convert text to binary

### Ciphers
9. **caesar_cipher_encrypt** - Caesar cipher encryption
10. **caesar_cipher_decrypt** - Caesar cipher decryption (with auto-shift detection)
11. **rot13** - Apply ROT13 cipher
12. **morse_code_encode** - Encode text to Morse code
13. **morse_code_decode** - Decode Morse code to text

### File Analysis
14. **strings_extract** - Extract printable strings from files

---

## 💡 Usage Examples

### Python - Simple Chat
```python
import requests

response = requests.post("http://localhost:7000/chat", json={
    "message": "Decode this Base64: SGVsbG8gV29ybGQ="
})

data = response.json()
print(f"Success: {data['success']}")
print(f"Response: {data['response']}")
print(f"Tools Used: {data['tool_results']}")
```

### Python - Conversation
```python
import requests

SESSION = "my-ctf-challenge"

# Message 1
r1 = requests.post("http://localhost:7000/chat", json={
    "message": "What is ROT13?",
    "session_id": SESSION
})

# Message 2 (maintains context)
r2 = requests.post("http://localhost:7000/chat", json={
    "message": "Apply it to the word HELLO",
    "session_id": SESSION
})

# Message 3 (references previous)
r3 = requests.post("http://localhost:7000/chat", json={
    "message": "Now decode what you just encoded",
    "session_id": SESSION
})

# Get full history
history = requests.get(f"http://localhost:7000/chat/history/{SESSION}")
print(f"Conversation: {history.json()['message_count']} messages")
```

### Curl - Quick Test
```bash
# Health check
curl http://localhost:7000/health

# Simple query
curl -X POST http://localhost:7000/chat \
  -H "Content-Type: application/json" \
  -d '{"message": "Decode: SGVsbG8gV29ybGQ="}'

# With session
curl -X POST http://localhost:7000/chat \
  -H "Content-Type: application/json" \
  -d '{
    "message": "Apply ROT13 to HELLO",
    "session_id": "test-session"
  }'

# Get history
curl http://localhost:7000/chat/history/test-session

# List sessions
curl http://localhost:7000/chat/sessions
```

---

## 🔒 Security & Validation

### Input Validation
- ✅ Message: 1-10,000 chars, no empty/whitespace-only
- ✅ Session ID: alphanumeric + `-_`, max 100 chars
- ✅ Automatic whitespace normalization
- ✅ Type checking via Pydantic

### Injection Prevention
- ✅ No special characters in session IDs
- ✅ Pydantic validation prevents malformed data
- ✅ Proper error handling
- ✅ Safe UUID generation

### Error Resilience
- ✅ Try-catch around all agent calls
- ✅ Graceful degradation on failures
- ✅ Structured error responses
- ✅ Error logging to history

---

## 📊 Architecture

```
User Request
    ↓
Input Validation (Pydantic)
    ↓
Session Management
    ↓
Context Building (last 3 messages)
    ↓
┌─────────────────────┐
│  LangGraph Agent    │
│  ┌──────────────┐  │
│  │   Ollama     │──┼─→ Reasoning & Analysis
│  │ (llama3.2)   │  │
│  └──────────────┘  │
│         ↓          │
│  ┌──────────────┐  │
│  │   Gemini     │──┼─→ Tool Selection
│  │ (2.0-flash)  │  │
│  └──────────────┘  │
│         ↓          │
│  ┌──────────────┐  │
│  │ Tool Executor│──┼─→ Execute Tools
│  └──────────────┘  │
└─────────────────────┘
    ↓
Response Generation
    ↓
History Storage
    ↓
Structured JSON Response
```

---

## 📝 Configuration

**Environment Variables (`.env`):**
```bash
GOOGLE_API_KEY=your_gemini_api_key_here  # Required for tool calling
OLLAMA_HOST=http://localhost:11434       # Ollama server
OLLAMA_MODEL=llama3.2:3b                 # Local reasoning model
PORT=7000                                 # Server port
HOST=0.0.0.0                             # Server host
```

---

## 🎓 Documentation

| File | Description |
|------|-------------|
| **README.md** | Main project documentation |
| **CHAT_API_GUIDE.md** | Complete `/chat` endpoint guide with examples |
| **CHAT_IMPLEMENTATION_SUMMARY.md** | Implementation details and features |
| **http://localhost:7000/docs** | Interactive Swagger UI |
| **http://localhost:7000/redoc** | Alternative API documentation |

---

## ✅ What's Implemented

### Core Features
- ✅ Dual LLM architecture (Ollama + Gemini)
- ✅ LangGraph state management
- ✅ 14 CTF tools
- ✅ FastAPI REST API

### Chat Endpoint ⭐ NEW
- ✅ Robust input validation
- ✅ Conversation history management
- ✅ Multi-turn context awareness
- ✅ Session-based conversations
- ✅ Graceful error handling
- ✅ Comprehensive testing (14 tests)
- ✅ Complete documentation

### Testing
- ✅ Automated test suite (test_chat.py)
- ✅ Quick test script (chat_quick_test.fish)
- ✅ General tests (test.py)
- ✅ Interactive testing (Swagger UI)

### Documentation
- ✅ README with quick start
- ✅ Chat API guide
- ✅ Implementation summary
- ✅ Auto-generated API docs

---

## 🎉 Summary

**You now have a production-ready CTF Agent Backend with:**

1. **🤖 Intelligent AI Agent**
   - Ollama for reasoning
   - Gemini for tool execution
   - LangGraph orchestration

2. **💬 Robust Chat Interface**
   - Input validation
   - Conversation history
   - Context awareness
   - Error resilience

3. **🔧 Direct Tool Access**
   - 14 CTF tools
   - No AI overhead
   - Perfect for automation

4. **📚 Complete Documentation**
   - Setup guides
   - API documentation
   - Usage examples
   - Testing instructions

5. **🧪 Comprehensive Testing**
   - 14 automated tests
   - Quick test scripts
   - Interactive testing

**Ready to tackle CTF challenges and forensics analysis!** 🚀

---

## 🚀 Next Steps

1. **Setup**: Run `./setup.fish`
2. **Configure**: Add Gemini API key to `.env`
3. **Start Ollama**: `ollama serve`
4. **Run Server**: `python app.py`
5. **Test**: `./chat_quick_test.fish`
6. **Explore**: Visit `http://localhost:7000/docs`

**Happy hacking! 🎯**
