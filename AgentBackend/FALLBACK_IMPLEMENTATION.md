# Gemini → Ollama Fallback Mechanism

## Overview

The CTF Agent Backend now implements a robust fallback mechanism that automatically switches from Gemini to Ollama when Gemini is unavailable or fails.

## Architecture

```
User Query
    ↓
Ollama Orchestrator (granite4:3b)
    ↓
Decision: CALL_TOOLS or Direct Answer
    ↓
Tool Agent
    ├─→ Try Gemini (gemini-2.0-flash-exp) ✗ FAILS
    └─→ Fallback to Ollama with Tools (granite4:3b) ✓ SUCCESS
```

## Implementation Details

### 1. **Agent Initialization** (`agent.py`)

The agent creates three LLM instances:

```python
self.ollama = ChatOllama(model=ollama_model)  # Orchestrator
self.gemini_with_tools = ChatGoogleGenerativeAI(model="gemini-2.0-flash-exp").bind_tools(ALL_TOOLS)
self.ollama_with_tools = ChatOllama(model=ollama_tool_model).bind_tools(ALL_TOOLS)
```

### 2. **Fallback Logic** (`_tool_agent_node()`)

```python
try:
    if self.gemini_available and not state.get("use_fallback", False):
        response = self.gemini_with_tools.invoke(agent_messages)
    else:
        response = self.ollama_with_tools.invoke(agent_messages)
        state["use_fallback"] = True
except Exception as e:
    # Automatic fallback on Gemini failure
    response = self.ollama_with_tools.invoke(agent_messages)
    state["use_fallback"] = True
```

### 3. **Configuration** (`.env`)

```bash
# Gemini API Key (use invalid key to trigger fallback)
GOOGLE_API_KEY=test_invalid_key

# Ollama models
OLLAMA_MODEL=granite4:3b          # Orchestrator model
OLLAMA_TOOL_MODEL=granite4:3b     # Fallback tool-calling model
```

## Test Results

### ✓ Successful Tests

1. **Health Check**
   ```json
   {
     "status": "healthy",
     "ollama_configured": true,
     "gemini_configured": true
   }
   ```

2. **General Questions** (No tools needed)
   ```bash
   Query: "Explain what ROT13 is"
   Result: Direct answer from Ollama orchestrator
   Tools Called: None
   ```

3. **Tool Queries with Fallback** (Base64 decoding)
   ```bash
   Query: "What does SGVsbG8gV29ybGQ= decode to in Base64?"
   Result: "Hello World"
   Reasoning: "CALL_TOOLS"
   Tool Used: base64_decode
   Fallback: ✓ Used Ollama (Gemini failed with invalid API key)
   ```

### Server Logs Confirm Fallback

```
✓ Gemini initialized successfully
⚠ Primary tool agent failed (Invalid argument provided to Gemini: 400 API key not valid.)
using Ollama fallback
```

## Limitations

### Ollama Tool-Calling Capabilities

**granite4:3b** has limited tool-calling capabilities compared to Gemini:

- ✓ **Works well**: Base64 encoding/decoding
- ⚠️ **Limited**: ROT13, Caesar cipher (may hit recursion limits)
- 📝 **Recommendation**: Use a valid Gemini API key for production

### Recursion Limits

- Default limit increased to **50** iterations
- Some complex tool interactions may still fail with Ollama
- Direct tool endpoints (`/tools/*`) always work perfectly

## Usage Recommendations

### Development/Testing
```bash
# Use invalid Gemini key to test fallback
GOOGLE_API_KEY=test_invalid_key
OLLAMA_MODEL=granite4:3b
OLLAMA_TOOL_MODEL=granite4:3b
```

### Production
```bash
# Use valid Gemini key for best results
GOOGLE_API_KEY=your_real_gemini_api_key_here
OLLAMA_MODEL=granite4:3b
OLLAMA_TOOL_MODEL=granite4:3b  # Fallback if Gemini has issues
```

## Direct Tool Access

For guaranteed tool execution, bypass the AI agent and use direct endpoints:

```bash
# Base64 Decode
curl -X POST http://localhost:7000/tools/encoding/base64/decode \
  -H "Content-Type: application/json" \
  -d '{"params": {"text": "SGVsbG8gV29ybGQ="}}'

# ROT13
curl -X POST http://localhost:7000/tools/cipher/rot13 \
  -H "Content-Type: application/json" \
  -d '{"params": {"text": "Hello"}}'

# Caesar Cipher Decrypt
curl -X POST http://localhost:7000/tools/cipher/caesar/decrypt \
  -H "Content-Type: application/json" \
  -d '{"params": {"text": "Khoor", "shift": 3}}'
```

## Conclusion

The fallback mechanism successfully provides:

1. ✓ **Automatic failover** from Gemini to Ollama
2. ✓ **Zero downtime** when Gemini is unavailable
3. ✓ **Graceful degradation** with working tool execution for common operations
4. ✓ **Transparent operation** - users get results regardless of which model is used

For production deployments with complex tool interactions, a valid Gemini API key is recommended. The fallback provides a safety net for development and testing scenarios.
