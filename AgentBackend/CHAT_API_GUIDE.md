# Chat API Guide - Robust Conversation Interface

## Overview

The `/chat` endpoint provides a **robust, validated, and context-aware** interface for interacting with the CTF Agent. It includes comprehensive validation, conversation history management, and graceful error handling.

---

## 🎯 Key Features

### 1. **Input Validation & Consistency Checks**
- ✅ Message length validation (1-10,000 characters)
- ✅ Whitespace normalization (removes excessive spaces)
- ✅ Empty message prevention
- ✅ Session ID format validation (alphanumeric + hyphens/underscores only)
- ✅ Session ID length limits (max 100 characters)
- ✅ Context parameter validation

### 2. **Conversation Management**
- 💬 Automatic session ID generation
- 💬 Conversation history tracking
- 💬 Context-aware responses (remembers previous messages)
- 💬 Multi-turn conversation support
- 💬 Session listing and management

### 3. **Error Handling**
- 🛡️ Graceful error responses
- 🛡️ Structured error messages
- 🛡️ Maintains conversation history even on errors
- 🛡️ Service availability checks
- 🛡️ Fallback responses when agent fails

### 4. **Response Transparency**
- 📊 Success/failure indicators
- 📊 AI reasoning visibility
- 📊 Tool usage tracking
- 📊 Conversation length metrics
- 📊 ISO timestamps

---

## 📡 API Endpoints

### POST `/chat`
Send a message to the AI agent with optional conversation context.

**Request Body:**
```json
{
  "message": "Your question or task",
  "session_id": "optional-session-id",  // Auto-generated if omitted
  "context": {                           // Optional additional context
    "key": "value"
  }
}
```

**Response:**
```json
{
  "success": true,
  "session_id": "session-abc123",
  "message": "Your original message",
  "response": "AI agent's response",
  "reasoning": "AI's thought process (optional)",
  "tool_results": [                      // Tools used (optional)
    {
      "tool": "base64_decode",
      "result": "Decoded text"
    }
  ],
  "timestamp": "2025-11-13T03:15:00Z",
  "conversation_length": 4,
  "error": null
}
```

### GET `/chat/history/{session_id}`
Retrieve conversation history for a specific session.

**Query Parameters:**
- `limit` (optional): Max messages to return (default: 50, max: 200)

**Response:**
```json
{
  "session_id": "session-abc123",
  "message_count": 10,
  "returned_count": 10,
  "history": [
    {
      "role": "user",
      "content": "Message text",
      "timestamp": "2025-11-13T03:10:00Z",
      "context": null
    },
    {
      "role": "assistant",
      "content": "Response text",
      "timestamp": "2025-11-13T03:10:05Z",
      "reasoning": "...",
      "tool_results": [...]
    }
  ]
}
```

### DELETE `/chat/history/{session_id}`
Clear conversation history for a specific session.

**Response:**
```json
{
  "success": true,
  "session_id": "session-abc123",
  "messages_cleared": 10
}
```

### GET `/chat/sessions`
List all active chat sessions.

**Response:**
```json
{
  "active_sessions": 3,
  "sessions": [
    {
      "session_id": "session-001",
      "message_count": 15,
      "created_at": "2025-11-13T02:00:00Z",
      "last_activity": "2025-11-13T03:00:00Z"
    }
  ]
}
```

---

## 💡 Usage Examples

### Example 1: Basic Chat (Auto Session)
```bash
curl -X POST http://localhost:7000/chat \
  -H "Content-Type: application/json" \
  -d '{
    "message": "Decode this Base64: SGVsbG8gV29ybGQ="
  }'
```

**Response:**
```json
{
  "success": true,
  "session_id": "session-a1b2c3d4",
  "message": "Decode this Base64: SGVsbG8gV29ybGQ=",
  "response": "The decoded text is: Hello World",
  "reasoning": "I detected a Base64 encoded string and used the base64_decode tool.",
  "tool_results": [
    {"tool": "base64_decode", "result": "Hello World"}
  ],
  "timestamp": "2025-11-13T03:15:00Z",
  "conversation_length": 2,
  "error": null
}
```

### Example 2: Conversation with Session ID
```python
import requests

BASE_URL = "http://localhost:7000"
SESSION_ID = "my-ctf-session"

# First message
response1 = requests.post(f"{BASE_URL}/chat", json={
    "message": "What is ROT13?",
    "session_id": SESSION_ID
})

# Follow-up (maintains context)
response2 = requests.post(f"{BASE_URL}/chat", json={
    "message": "Apply it to the word 'HELLO'",
    "session_id": SESSION_ID
})

# Reference previous work
response3 = requests.post(f"{BASE_URL}/chat", json={
    "message": "Now decode what you just encoded",
    "session_id": SESSION_ID
})
```

### Example 3: Chat with Additional Context
```bash
curl -X POST http://localhost:7000/chat \
  -H "Content-Type: application/json" \
  -d '{
    "message": "Analyze this encoded text",
    "session_id": "forensics-session",
    "context": {
      "file_name": "flag.txt",
      "encoding_hint": "might be double-encoded",
      "data": "U0dWc2JHOGdWMjl5YkdRPQ=="
    }
  }'
```

### Example 4: Retrieve Conversation History
```bash
curl http://localhost:7000/chat/history/my-ctf-session?limit=10
```

### Example 5: List All Sessions
```bash
curl http://localhost:7000/chat/sessions
```

### Example 6: Clear Session History
```bash
curl -X DELETE http://localhost:7000/chat/history/my-ctf-session
```

---

## 🔍 Validation Rules

### Message Validation
| Rule | Description | Example |
|------|-------------|---------|
| **Min Length** | At least 2 characters | ❌ `"a"` → Error |
| **Max Length** | Maximum 10,000 characters | ✅ Long messages OK |
| **No Empty** | Cannot be empty or whitespace only | ❌ `"   "` → Error |
| **Normalization** | Excessive whitespace removed | `"hello    world"` → `"hello world"` |

### Session ID Validation
| Rule | Description | Example |
|------|-------------|---------|
| **Format** | Alphanumeric + hyphens/underscores | ✅ `"user-session_123"` |
| **Max Length** | Maximum 100 characters | ❌ 101+ chars → Error |
| **Special Chars** | No special chars (@, !, #, etc.) | ❌ `"user@session"` → Error |
| **Auto-Generate** | Created if not provided | ✅ `session-a1b2c3d4` |

---

## 🛡️ Error Handling

### Validation Errors (422)
```json
{
  "detail": [
    {
      "loc": ["body", "message"],
      "msg": "Message cannot be empty or whitespace only",
      "type": "value_error"
    }
  ]
}
```

### Agent Errors (503 or 200 with success=false)
```json
{
  "success": false,
  "session_id": "session-123",
  "message": "Your query",
  "response": "I encountered an error processing your request...",
  "error": "Agent error: Connection to Ollama failed",
  "timestamp": "2025-11-13T03:15:00Z",
  "conversation_length": 5
}
```

### Session Not Found (404)
```json
{
  "detail": "Session not found"
}
```

---

## 🧪 Testing the Chat Endpoint

### Run Automated Tests
```bash
cd /home/IAteNoodles/Projects/Big_O/CTF/AgentBackend
./test_chat.py
```

The test suite includes 14 comprehensive tests:
1. ✅ Basic chat functionality
2. ✅ Empty message validation
3. ✅ Whitespace-only validation
4. ✅ Too-short message validation
5. ✅ Invalid session ID validation
6. ✅ Auto session ID generation
7. ✅ Conversation continuity
8. ✅ Chat with additional context
9. ✅ History retrieval
10. ✅ Session listing
11. ✅ History clearing
12. ✅ Special characters & Unicode
13. ✅ Long message handling
14. ✅ Error handling

---

## 🔄 Conversation Flow

```
User Message
    ↓
Input Validation (Pydantic)
    ↓
Session Management (Create/Retrieve)
    ↓
Context Building (Include recent messages)
    ↓
Agent Processing
    ├── Ollama (Reasoning)
    └── Gemini (Tool Selection & Execution)
    ↓
Response Generation
    ↓
History Storage
    ↓
Structured Response to User
```

---

## 🎯 Best Practices

### 1. **Use Session IDs for Continuity**
```python
# Good: Maintain conversation context
session_id = "ctf-challenge-001"
for question in questions:
    response = chat(question, session_id=session_id)
```

### 2. **Provide Context When Helpful**
```python
# Good: Give the agent relevant context
response = chat(
    message="Decode this",
    context={
        "encoding": "Base64",
        "source": "network_capture.pcap"
    }
)
```

### 3. **Handle Errors Gracefully**
```python
response = requests.post("/chat", json={"message": query})
data = response.json()

if data.get("success"):
    print(f"Response: {data['response']}")
else:
    print(f"Error: {data.get('error')}")
```

### 4. **Clear Old Sessions**
```python
# Clean up when done
requests.delete(f"/chat/history/{session_id}")
```

---

## 🚀 Quick Start

### 1. Start the Server
```bash
cd /home/IAteNoodles/Projects/Big_O/CTF/AgentBackend
source venv/bin/activate.fish
python app.py
```

### 2. Send Your First Message
```bash
curl -X POST http://localhost:7000/chat \
  -H "Content-Type: application/json" \
  -d '{"message": "Hello! Can you help me decode: SGVsbG8="}'
```

### 3. Continue the Conversation
```bash
# Save the session_id from the response, then:
curl -X POST http://localhost:7000/chat \
  -H "Content-Type: application/json" \
  -d '{
    "message": "What about this: VGVzdA==",
    "session_id": "YOUR_SESSION_ID_HERE"
  }'
```

---

## 📊 Response Fields Reference

| Field | Type | Description |
|-------|------|-------------|
| `success` | boolean | Whether request succeeded |
| `session_id` | string | Unique session identifier |
| `message` | string | Original user message |
| `response` | string | AI agent's response |
| `reasoning` | string/null | AI's thought process |
| `tool_results` | array/null | Tools used and results |
| `timestamp` | string | ISO 8601 timestamp |
| `conversation_length` | integer | Total messages in session |
| `error` | string/null | Error message if failed |

---

## 🔧 Configuration

The chat endpoint respects these environment variables:

```bash
# .env file
GOOGLE_API_KEY=your_gemini_api_key
OLLAMA_HOST=http://localhost:11434
OLLAMA_MODEL=llama3.2:3b
PORT=7000
HOST=0.0.0.0
```

---

## 📝 Notes

- **Session Storage**: Currently in-memory (lost on restart). For production, use Redis or a database.
- **Rate Limiting**: Not implemented. Consider adding for production use.
- **Authentication**: Not implemented. Add if exposing publicly.
- **Conversation Cleanup**: Old sessions stay in memory until manually cleared or server restart.
- **Max Message History**: Each session stores unlimited messages. Consider implementing cleanup for very long conversations.

---

## 🎉 Summary

The `/chat` endpoint provides:
- ✅ **Robust validation** - Prevents invalid inputs
- ✅ **Conversation context** - Remembers previous messages
- ✅ **Error resilience** - Graceful handling of failures
- ✅ **Transparency** - Shows reasoning and tool usage
- ✅ **Session management** - Multi-conversation support
- ✅ **Structured responses** - Consistent JSON format

Perfect for building CTF tools, forensics analysis interfaces, or interactive AI agents!
