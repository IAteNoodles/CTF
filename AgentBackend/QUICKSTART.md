# CTF Agent Backend - Quick Start

## Architecture Overview

**New Intelligent Flow**: Ollama orchestrates → Gemini executes tools when needed

```
User Query → Ollama (decides) → Gemini (tools) → Response
                ↓
         Direct Answer (for general questions)
```

## Setup

### 1. Create Virtual Environment
```bash
python3 -m venv venv
source venv/bin/activate.fish  # or activate for bash/zsh
```

### 2. Install Dependencies
```bash
pip install -r requirements.txt
```

### 3. Configure Environment
```bash
cp .env.example .env
# Edit .env and add your Google Gemini API key
```

Required in `.env`:
```bash
OLLAMA_HOST=http://localhost:11434
OLLAMA_MODEL=llama3.2:3b
GOOGLE_API_KEY=your_gemini_api_key_here
```

### 4. Start Ollama
```bash
# Make sure Ollama is running
ollama serve
```

### 5. Run the Server
```bash
python3 app.py
```

Server runs on: http://localhost:7000
- API Docs: http://localhost:7000/docs
- Health: http://localhost:7000/health

## Usage

### Chat Endpoint (AI-Powered)

**General Questions** (Ollama only, fast):
```bash
curl -X POST http://localhost:7000/chat \
  -H "Content-Type: application/json" \
  -d '{"message": "What is a Caesar cipher?"}'
```

**Tool Queries** (Ollama → Gemini → Tools):
```bash
curl -X POST http://localhost:7000/chat \
  -H "Content-Type: application/json" \
  -d '{"message": "Decode Base64: SGVsbG8gV29ybGQ="}'
```

### Direct Tool Access (No AI, Fastest)

```bash
# Base64 Decode
curl -X POST http://localhost:7000/tools/base64/decode \
  -H "Content-Type: application/json" \
  -d '{"params": {"encoded_text": "SGVsbG8gV29ybGQ="}}'

# ROT13
curl -X POST http://localhost:7000/tools/cipher/rot13 \
  -H "Content-Type: application/json" \
  -d '{"params": {"text": "Hello World"}}'

# Caesar Cipher Decrypt
curl -X POST http://localhost:7000/tools/cipher/caesar/decrypt \
  -H "Content-Type: application/json" \
  -d '{"params": {"ciphertext": "Uryyb Jbeyq", "shift": 13}}'
```

## Available Tools

### Encoding/Decoding
- `base64_encode` / `base64_decode`
- `hex_to_text` / `text_to_hex`
- `ascii_to_text` / `text_to_ascii`
- `binary_to_text` / `text_to_binary`

### Ciphers
- `caesar_cipher_encrypt` / `caesar_cipher_decrypt`
- `rot13`
- `morse_code_encode` / `morse_code_decode`

### File Analysis
- `strings_extract`

## Testing

### Test Agent Flow
```bash
python3 test_agent_flow.py
```

### Test Individual Tools
```bash
python3 test.py
```

## File Structure

```
AgentBackend/
├── app.py                 # FastAPI server
├── agent.py              # LangGraph agent (Ollama → Gemini flow)
├── tools.py              # CTF tools (encoding, ciphers, etc.)
├── requirements.txt      # Python dependencies
├── .env.example         # Environment template
├── test_agent_flow.py   # Flow testing script
├── test.py              # Tool testing script
├── AGENT_FLOW.md        # Detailed flow documentation
└── README.md            # Project overview
```

## Flow Details

### When Ollama Calls Gemini

Ollama identifies these patterns as tool-requiring:
- "Decode [encoding]: [data]"
- "Convert [format] to [format]"
- "Encrypt/Decrypt with [cipher]"
- Any query with encoded/encrypted data

### When Ollama Responds Directly

Ollama handles these without Gemini:
- "What is [concept]?"
- "Explain [topic]"
- "How does [thing] work?"
- General greetings/conversation

## API Response Format

```json
{
  "success": true,
  "session_id": "session-abc123",
  "message": "user query",
  "response": "agent response",
  "reasoning": "CALL_GEMINI_TOOLS or null",
  "tool_results": [
    {
      "tool": "base64_decode",
      "result": "Decoded: Hello World"
    }
  ],
  "timestamp": "2025-11-13T...",
  "conversation_length": 2,
  "error": null
}
```

## Troubleshooting

### Server won't start
```bash
# Check if port 7000 is in use
lsof -i :7000
pkill -f "python3 app.py"
```

### Ollama not responding
```bash
# Check Ollama status
ollama list
# Restart Ollama
ollama serve
```

### Gemini API errors
- Verify `GOOGLE_API_KEY` in `.env`
- Check API key is active in Google Cloud Console
- Note: Only needed for tool-based queries

### Import errors
```bash
# Reinstall dependencies
pip install -r requirements.txt
```

## Performance

| Operation | Latency | Cost |
|-----------|---------|------|
| Health check | <10ms | Free |
| Direct tool | 10-100ms | Free |
| General question (Ollama) | 1-2s | Free |
| Tool query (Ollama+Gemini) | 3-5s | Gemini API |

## Security Notes

- Never commit `.env` file with real API keys
- Use environment variables for sensitive data
- Consider rate limiting for production
- Validate all user inputs (Pydantic handles this)

## Next Steps

1. ✅ Server is running and tested
2. ✅ Agent flow is working (Ollama → Gemini)
3. ✅ Direct tools work independently
4. ⚠️ Add valid Gemini API key for full functionality
5. 📝 Customize tools for your CTF needs
6. 🚀 Deploy to production (consider Docker)

## Support

- Check logs: `/tmp/server.log`
- API documentation: http://localhost:7000/docs
- Test flow: `python3 test_agent_flow.py`
- Health endpoint: http://localhost:7000/health
