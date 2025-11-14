# CTF Agent Backend

AI-powered CTF and forensics tool suite using LangGraph, Ollama, and Gemini.

## Features

### 🤖 AI Agent Mode
- Natural language queries for CTF challenges
- Automatic tool selection and execution
- Reasoning with Ollama (local LLM)
- Tool calling with Gemini

### 🔧 Direct Tool Access
- Base64 encode/decode
- ASCII conversion
- Hex conversion
- Binary conversion
- Caesar cipher (encrypt/decrypt)
- ROT13
- Morse code (encode/decode)
- String extraction from files

## Architecture

```
User Query
    ↓
Ollama (Reasoning)
    ↓
Gemini (Tool Selection)
    ↓
Tool Execution
    ↓
Response
```

## Quick Start

### 1. Setup (Automated)
```bash
cd /home/IAteNoodles/Projects/Big_O/CTF/AgentBackend
./setup.fish
```

This will:
- Create virtual environment
- Install all dependencies
- Guide you through next steps

### 2. Configure API Key
Edit `.env` and add your Gemini API key:
```bash
GOOGLE_API_KEY=your_actual_api_key_here
```

Get your API key from: https://makersuite.google.com/app/apikey

### 3. Start Ollama
In a separate terminal:
```bash
ollama serve
ollama pull llama3.2:3b
```

### 4. Run the Server
```bash
python app.py
```

Server will be available at:
- API: http://localhost:7000
- Swagger Docs: http://localhost:7000/docs
- ReDoc: http://localhost:7000/redoc

## 🚀 Usage Examples

### Chat Mode (Recommended)

**Simple query:**
```bash
curl -X POST http://localhost:7000/chat \
  -H "Content-Type: application/json" \
  -d '{
    "message": "Decode this Base64: SGVsbG8gV29ybGQ="
  }'
```

**Conversation with context:**
```bash
# First message
curl -X POST http://localhost:7000/chat \
  -H "Content-Type: application/json" \
  -d '{
    "message": "What is ROT13?",
    "session_id": "my-session-123"
  }'

# Follow-up (maintains context)
curl -X POST http://localhost:7000/chat \
  -H "Content-Type: application/json" \
  -d '{
    "message": "Apply it to HELLO",
    "session_id": "my-session-123"
  }'
```

**Python example:**
```python
import requests

response = requests.post("http://localhost:7000/chat", json={
    "message": "Decode this Caesar cipher: Uryyb Jbeyq",
    "session_id": "ctf-session-001"
})

data = response.json()
if data["success"]:
    print(f"Response: {data['response']}")
    print(f"Tools used: {data['tool_results']}")
```

### Direct Tool Mode

**Direct Base64 decode:**
```bash
curl -X POST http://localhost:7000/tools/base64/decode \
  -H "Content-Type: application/json" \
  -d '{
    "params": {
      "encoded_text": "SGVsbG8gV29ybGQ="
    }
  }'
```

For complete API documentation, see:
- **[CHAT_API_GUIDE.md](CHAT_API_GUIDE.md)** - Comprehensive chat endpoint guide
- **http://localhost:7000/docs** - Interactive Swagger UI

## API Usage

### AI Agent Mode

**Endpoint:** `POST /agent/query`

**Example:**
```bash
curl -X POST http://localhost:7000/agent/query \
  -H "Content-Type: application/json" \
  -d '{"query": "Decode this Base64: SGVsbG8gV29ybGQ="}'
```

**Response:**
```json
{
  "query": "Decode this Base64: SGVsbG8gV29ybGQ=",
  "reasoning": "The user wants to decode a Base64 string...",
  "tool_results": [
    {
      "tool": "base64_decode",
      "result": "Decoded: Hello World"
    }
  ],
  "response": "The decoded text is: Hello World",
  "success": true
}
```

### Direct Tool Mode

**Endpoint:** `POST /tools/base64/decode`

**Example:**
```bash
curl -X POST http://localhost:7000/tools/base64/decode \
  -H "Content-Type: application/json" \
  -d '{"params": {"encoded_text": "SGVsbG8gV29ybGQ="}}'
```

**Response:**
```json
{
  "result": "Decoded: Hello World"
}
```

## Available Tools

### Encoding/Decoding
- `/tools/base64/encode` - Encode to Base64
- `/tools/base64/decode` - Decode from Base64
- `/tools/ascii/to-text` - ASCII values to text
- `/tools/ascii/from-text` - Text to ASCII values
- `/tools/hex/to-text` - Hex to text
- `/tools/hex/from-text` - Text to hex
- `/tools/binary/to-text` - Binary to text
- `/tools/binary/from-text` - Text to binary

### Ciphers
- `/tools/cipher/caesar/encrypt` - Caesar cipher encrypt
- `/tools/cipher/caesar/decrypt` - Caesar cipher decrypt
- `/tools/cipher/rot13` - ROT13 cipher
- `/tools/morse/encode` - Morse code encode
- `/tools/morse/decode` - Morse code decode

### File Analysis
- `/tools/file/strings` - Extract strings from file

## Example Queries

### AI Agent Examples:

1. **Decode Base64:**
   ```json
   {"query": "What does 'SGVsbG8gV29ybGQ=' mean?"}
   ```

2. **Caesar Cipher:**
   ```json
   {"query": "Decrypt this Caesar cipher: Uryyb Jbeyq"}
   ```

3. **ASCII Conversion:**
   ```json
   {"query": "Convert these ASCII values to text: 72 101 108 108 111"}
   ```

4. **Multi-step:**
   ```json
   {"query": "I have this Base64: U0dWc2JHOGdWMjl5YkdRPQ==, decode it twice"}
   ```

### Direct Tool Examples:

1. **Base64 Decode:**
   ```json
   {"params": {"encoded_text": "SGVsbG8gV29ybGQ="}}
   ```

2. **Caesar Decrypt (try all shifts):**
   ```json
   {"params": {"ciphertext": "Uryyb Jbeyq"}}
   ```

3. **ROT13:**
   ```json
   {"params": {"text": "Hello World"}}
   ```

## Documentation

- **Swagger UI:** http://localhost:7000/docs
- **ReDoc:** http://localhost:7000/redoc

## Troubleshooting

### Ollama Not Running
```bash
# Start Ollama service
ollama serve

# In another terminal, check if model is available
ollama list
```

### Gemini API Error
- Check your API key in `.env`
- Verify API key is valid at https://makersuite.google.com/app/apikey
- Ensure you have quota remaining

### Import Errors
```bash
# Reinstall dependencies
pip install -r requirements.txt --force-reinstall
```

## Project Structure

```
AgentBackend/
├── app.py          # FastAPI server
├── agent.py        # LangGraph agent orchestrator
├── tools.py        # CTF tools implementation
├── requirements.txt
├── .env            # Environment configuration
└── README.md
```

## License

MIT
