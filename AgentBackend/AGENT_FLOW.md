# Agent Flow Architecture

## New Flow: Ollama Orchestrates → Gemini Executes Tools

```
┌─────────────────────────────────────────────────────────────────┐
│                         User Query                               │
│                    (via /chat endpoint)                          │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│                  OLLAMA (Orchestrator)                           │
│  • Analyzes query                                                │
│  • Decides: Direct answer OR Call Gemini?                        │
└────────────┬────────────────────────────┬───────────────────────┘
             │                            │
             │ General Question           │ Needs Tools
             │ (e.g., "What is ROT13?")   │ (e.g., "Decode Base64: ABC")
             │                            │
             ▼                            ▼
┌─────────────────────────┐   ┌──────────────────────────────────┐
│   Direct Response        │   │   CALL_GEMINI_TOOLS              │
│   (from Ollama)          │   │                                  │
└─────────────────────────┘   └────────────┬─────────────────────┘
                                           │
                                           ▼
                              ┌─────────────────────────────────┐
                              │   GEMINI (Tool Executor)        │
                              │  • Receives user query          │
                              │  • Selects appropriate tools    │
                              │  • Executes tool calls          │
                              └────────────┬────────────────────┘
                                           │
                                           ▼
                              ┌─────────────────────────────────┐
                              │   TOOLS (LangChain)             │
                              │  • base64_decode                │
                              │  • rot13                        │
                              │  • caesar_cipher_decrypt        │
                              │  • morse_code_decode            │
                              │  • hex_to_text                  │
                              │  • etc.                         │
                              └────────────┬────────────────────┘
                                           │
                                           ▼
                              ┌─────────────────────────────────┐
                              │   Tool Results                  │
                              │   (back to Gemini)              │
                              └────────────┬────────────────────┘
                                           │
                                           ▼
                              ┌─────────────────────────────────┐
                              │   GEMINI Final Response         │
                              │  • Formats tool results         │
                              │  • Provides clear answer        │
                              └────────────┬────────────────────┘
                                           │
                                           ▼
                              ┌─────────────────────────────────┐
                              │   Return to User                │
                              └─────────────────────────────────┘
```

## Key Benefits

### 1. **Efficient Resource Usage**
- Ollama handles simple questions directly (no Gemini API calls)
- Gemini only invoked when tools are actually needed
- Reduces API costs and latency for general queries

### 2. **Clear Separation of Concerns**
- **Ollama**: Orchestration and reasoning
- **Gemini**: Tool selection and execution
- **Tools**: Actual CTF operations (encoding, ciphers, etc.)

### 3. **Intelligent Routing**
Ollama makes smart decisions:
- ✅ "What is ROT13?" → Direct answer from Ollama
- ✅ "Decode Base64: ABC" → Calls Gemini with tools
- ✅ "Explain Caesar cipher" → Direct answer from Ollama
- ✅ "Convert hex 48656c to text" → Calls Gemini with tools

## Example Interactions

### General Question (No Tools Needed)
```json
Request:
{
  "message": "What is a Caesar cipher?"
}

Response:
{
  "success": true,
  "response": "A Caesar cipher is a substitution cipher where...",
  "tool_results": [],
  "reasoning": null
}
```

### Tool-Based Query (Gemini Called)
```json
Request:
{
  "message": "Decode this Base64: SGVsbG8gV29ybGQ="
}

Response:
{
  "success": true,
  "response": "Decoded: Hello World",
  "tool_results": [
    {
      "tool": "base64_decode",
      "result": "Decoded: Hello World"
    }
  ],
  "reasoning": "CALL_GEMINI_TOOLS"
}
```

## Direct Tool Access (Bypass AI)

Users can also call tools directly without any AI:

```bash
curl -X POST http://localhost:7000/tools/base64/decode \
  -H "Content-Type: application/json" \
  -d '{"params": {"encoded_text": "SGVsbG8gV29ybGQ="}}'
```

This completely bypasses both Ollama and Gemini for maximum speed.

## Configuration

Required environment variables:

```bash
# Ollama (Required for orchestration)
OLLAMA_HOST=http://localhost:11434
OLLAMA_MODEL=llama3.2:3b

# Gemini (Required only for tool-based queries)
GOOGLE_API_KEY=your_api_key_here

# Server
HOST=0.0.0.0
PORT=7000
```

## Testing the Flow

### 1. Test Ollama Decision Making
```bash
python3 test_agent_flow.py
```

### 2. Test Direct Tools
```bash
# Base64 decode
curl -X POST http://localhost:7000/tools/base64/decode \
  -H "Content-Type: application/json" \
  -d '{"params": {"encoded_text": "SGVsbG8gV29ybGQ="}}'

# ROT13
curl -X POST http://localhost:7000/tools/cipher/rot13 \
  -H "Content-Type: application/json" \
  -d '{"params": {"text": "Hello World"}}'
```

### 3. Test Chat Endpoint (Full Flow)
```bash
# General question (Ollama only)
curl -X POST http://localhost:7000/chat \
  -H "Content-Type: application/json" \
  -d '{"message": "What is ROT13?"}'

# Tool query (Ollama → Gemini → Tools)
curl -X POST http://localhost:7000/chat \
  -H "Content-Type: application/json" \
  -d '{"message": "Decode Base64: SGVsbG8gV29ybGQ="}'
```

## Implementation Details

### LangGraph Workflow

```python
# Nodes
1. ollama_orchestrator: Analyzes and decides
2. gemini_agent: Executes tools
3. tools: Actual tool execution

# Flow
User Query → Ollama → Decision
                     ├─ Direct Answer → END
                     └─ CALL_GEMINI_TOOLS → Gemini
                                           → Tools
                                           → Gemini (final response)
                                           → END
```

### State Management

```python
class AgentState(TypedDict):
    messages: Annotated[Sequence[BaseMessage], add_messages]
```

Messages include:
- User queries (HumanMessage)
- Ollama decisions (AIMessage with name="ollama_orchestrator")
- Gemini responses (AIMessage with tool_calls)
- Tool results (ToolMessage)

## Performance Characteristics

| Scenario | Latency | API Costs |
|----------|---------|-----------|
| General Question | ~1-2s (Ollama only) | Free |
| Tool Query | ~3-5s (Ollama + Gemini + Tools) | Gemini API cost |
| Direct Tool Access | ~10-100ms | Free |

## Troubleshooting

### "API key not valid" Error
- Check that `GOOGLE_API_KEY` is set in `.env`
- Verify API key is active in Google Cloud Console
- Note: Only needed for tool-based queries

### Ollama Not Responding
- Check Ollama is running: `ollama list`
- Verify `OLLAMA_HOST` is correct
- Default: `http://localhost:11434`

### Tools Not Working
- Check tool imports in `tools.py`
- Verify LangChain packages installed
- Test individual tools via direct endpoints
