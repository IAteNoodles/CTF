"""
FastAPI Server for CTF Agent Backend
Provides both AI agent and direct tool access
"""

from fastapi import FastAPI, HTTPException, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field, field_validator
from typing import Optional, Dict, Any, List
import os
import tempfile
from datetime import datetime
from dotenv import load_dotenv

from agent import get_agent
from tools import ALL_TOOLS

# Load environment variables
load_dotenv()

# Initialize FastAPI app
app = FastAPI(
    title="CTF Agent API",
    description="""
## CTF/Forensics Agent API

This API provides two modes of operation:

### 1. AI Agent Mode (`/agent/query`)
- Ask natural language questions about CTF challenges
- The AI will reason about your query and use appropriate tools
- Uses Ollama for reasoning and Gemini for tool execution

### 2. Direct Tool Mode (`/tools/*`)
- Direct access to individual CTF tools
- No AI involved - just pure tool execution
- Useful when you know exactly which tool you need

### Available Tools:
- **Encoding/Decoding**: Base64, Hex, ASCII, Binary
- **Ciphers**: Caesar, ROT13, Morse Code  
- **File Analysis**: Strings extraction
- **And more...**
    """,
    version="1.0.0",
)

# Enable CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# In-memory conversation store (for demonstration - use database in production)
conversation_history: Dict[str, List[Dict[str, Any]]] = {}


# Pydantic Models
class AgentQuery(BaseModel):
    query: str = Field(..., description="Your question or task for the AI agent")
    
    model_config = {
        "json_schema_extra": {
            "examples": [
                {
                    "query": "Decode this Base64: SGVsbG8gV29ybGQ="
                },
                {
                    "query": "What does this Caesar cipher say: Uryyb Jbeyq"
                },
                {
                    "query": "Convert 72 101 108 108 111 to text"
                }
            ]
        }
    }


class ChatMessage(BaseModel):
    message: str = Field(
        ..., 
        min_length=1, 
        max_length=10000,
        description="The message/query to send to the AI agent"
    )
    session_id: Optional[str] = Field(
        None,
        description="Optional session ID for conversation continuity. If not provided, a new session is created."
    )
    context: Optional[Dict[str, Any]] = Field(
        None,
        description="Optional additional context (e.g., file contents, previous results)"
    )
    
    @field_validator('message')
    @classmethod
    def validate_message(cls, v):
        """Validate message content."""
        if not v or not v.strip():
            raise ValueError("Message cannot be empty or whitespace only")
        
        # Strip excessive whitespace
        v = ' '.join(v.split())
        
        # Check for minimum meaningful content
        if len(v) < 2:
            raise ValueError("Message too short - please provide a meaningful query")
        
        return v
    
    @field_validator('session_id')
    @classmethod
    def validate_session_id(cls, v):
        """Validate session ID format."""
        if v is not None:
            # Remove whitespace
            v = v.strip()
            if not v:
                return None
            # Check format (alphanumeric, hyphens, underscores only)
            if not all(c.isalnum() or c in '-_' for c in v):
                raise ValueError("Session ID must contain only alphanumeric characters, hyphens, and underscores")
            if len(v) > 100:
                raise ValueError("Session ID too long (max 100 characters)")
        return v
    
    model_config = {
        "json_schema_extra": {
            "examples": [
                {
                    "message": "Decode this Base64: SGVsbG8gV29ybGQ=",
                    "session_id": "user-session-123"
                },
                {
                    "message": "What cipher is this: Uryyb Jbeyq?",
                    "session_id": None
                },
                {
                    "message": "Convert these ASCII values to text: 72 101 108 108 111",
                    "context": {"previous_tool": "caesar_cipher"}
                }
            ]
        }
    }


class ChatResponse(BaseModel):
    success: bool = Field(..., description="Whether the request was successful")
    session_id: str = Field(..., description="Session ID for this conversation")
    message: str = Field(..., description="The user's original message")
    response: str = Field(..., description="The AI agent's response")
    reasoning: Optional[str] = Field(None, description="AI's reasoning process (if available)")
    tool_results: Optional[List[Dict[str, Any]]] = Field(None, description="Results from tools used")
    timestamp: str = Field(..., description="ISO timestamp of the response")
    conversation_length: int = Field(..., description="Number of messages in this conversation")
    error: Optional[str] = Field(None, description="Error message if something went wrong")
    
    model_config = {
        "json_schema_extra": {
            "examples": [
                {
                    "success": True,
                    "session_id": "user-session-123",
                    "message": "Decode this Base64: SGVsbG8gV29ybGQ=",
                    "response": "The decoded text is: Hello World",
                    "reasoning": "This appears to be a Base64 encoded string. I'll use the base64_decode tool.",
                    "tool_results": [{"tool": "base64_decode", "result": "Hello World"}],
                    "timestamp": "2025-11-13T03:15:00Z",
                    "conversation_length": 2,
                    "error": None
                }
            ]
        }
    }


class ToolRequest(BaseModel):
    params: Dict[str, Any] = Field(..., description="Parameters for the tool")
    
    model_config = {
        "json_schema_extra": {
            "examples": [
                {
                    "params": {"text": "Hello World"}
                },
                {
                    "params": {"encoded_text": "SGVsbG8gV29ybGQ="}
                },
                {
                    "params": {"plaintext": "Hello World", "shift": 3}
                }
            ]
        }
    }


# Specific request models for better API documentation
class CaesarEncryptRequest(BaseModel):
    params: Dict[str, Any] = Field(
        ..., 
        description="Parameters for Caesar cipher encryption",
        examples=[{"plaintext": "Hello World", "shift": 3}]
    )


class CaesarDecryptRequest(BaseModel):
    params: Dict[str, Any] = Field(
        ..., 
        description="Parameters for Caesar cipher decryption",
        examples=[
            {"ciphertext": "Khoor Zruog", "shift": 3},
            {"ciphertext": "Khoor Zruog"}  # Without shift, tries all 26
        ]
    )


class Base64Request(BaseModel):
    params: Dict[str, Any] = Field(
        ...,
        description="Parameters for Base64 operations",
        examples=[
            {"text": "Hello World"},  # For encode
            {"encoded_text": "SGVsbG8gV29ybGQ="}  # For decode
        ]
    )


class SimpleTextRequest(BaseModel):
    params: Dict[str, Any] = Field(
        ...,
        description="Parameters for text operations",
        examples=[{"text": "Hello World"}]
    )


# Root endpoint
@app.get("/", tags=["General"])
async def root():
    """API information and available endpoints."""
    return {
        "message": "CTF Agent API",
        "modes": {
            "ai_agent": {
                "endpoint": "/agent/query",
                "description": "Ask questions in natural language"
            },
            "direct_tools": {
                "endpoint": "/tools/*",
                "description": "Direct tool access without AI"
            }
        },
        "documentation": "/docs",
        "health": "/health"
    }


@app.get("/health", tags=["General"])
async def health():
    """Health check endpoint."""
    return {
        "status": "healthy",
        "ollama_configured": bool(os.getenv("OLLAMA_HOST")),
        "gemini_configured": bool(os.getenv("GOOGLE_API_KEY")),
        "active_sessions": len(conversation_history)
    }


@app.get("/tools", tags=["General"])
async def list_tools():
    """
    Returns comprehensive information about all available CTF tools.
    
    Dynamically generates tool information from the tools module.
    Automatically updates when tools are added or removed.
    """
    
    # Category mapping based on tool names
    def categorize_tool(tool_name: str) -> str:
        if any(x in tool_name for x in ['base64', 'hex', 'ascii', 'binary']):
            return 'encoding'
        elif any(x in tool_name for x in ['caesar', 'rot13', 'morse']):
            return 'ciphers'
        else:
            return 'analysis'
    
    # Endpoint mapping based on tool names
    def get_endpoint(tool_name: str) -> str:
        endpoint_map = {
            'base64_encode': '/tools/base64/encode',
            'base64_decode': '/tools/base64/decode',
            'hex_to_text': '/tools/hex/decode',
            'text_to_hex': '/tools/hex/encode',
            'ascii_to_text': '/tools/ascii/to-text',
            'text_to_ascii': '/tools/ascii/from-text',
            'binary_to_text': '/tools/binary/to-text',
            'text_to_binary': '/tools/binary/from-text',
            'caesar_cipher_encrypt': '/tools/cipher/caesar/encrypt',
            'caesar_cipher_decrypt': '/tools/cipher/caesar/decrypt',
            'rot13': '/tools/cipher/rot13',
            'morse_code_encode': '/tools/morse/encode',
            'morse_code_decode': '/tools/morse/decode',
            'strings_extract': '/tools/strings/extract',
            'hash_identifier': '/tools/hash/identify',
            'url_decode': '/tools/url/decode',
        }
        return endpoint_map.get(tool_name, f'/tools/{tool_name}')
    
    # Build categories dictionary
    categories = {'encoding': [], 'ciphers': [], 'analysis': []}
    tools_list = []
    
    for tool in ALL_TOOLS:
        tool_name = tool.name
        category = categorize_tool(tool_name)
        categories[category].append(tool_name)
        
        # Extract parameters from tool schema
        params = {}
        if hasattr(tool, 'args_schema'):
            schema = tool.args_schema.schema()
            properties = schema.get('properties', {})
            required_fields = schema.get('required', [])
            
            for param_name, param_info in properties.items():
                params[param_name] = {
                    'type': param_info.get('type', 'string'),
                    'required': param_name in required_fields,
                    'description': param_info.get('description', '')
                }
        
        # Generate example request/output based on tool type
        example_request = {'params': {}}
        example_output = {}
        
        if 'base64_encode' in tool_name:
            example_request['params'] = {'text': 'Hello World'}
            example_output = {'result': 'Encoded: SGVsbG8gV29ybGQ='}
        elif 'base64_decode' in tool_name:
            example_request['params'] = {'encoded_text': 'SGVsbG8gV29ybGQ='}
            example_output = {'result': 'Decoded: Hello World'}
        elif 'caesar_encrypt' in tool_name:
            example_request['params'] = {'plaintext': 'Hello World', 'shift': 3}
            example_output = {'result': 'Encrypted (shift 3): Khoor Zruog'}
        elif 'caesar_decrypt' in tool_name:
            example_request['params'] = {'ciphertext': 'Khoor Zruog', 'shift': 3}
            example_output = {'result': 'Decrypted (shift 3): Hello World'}
        elif 'rot13' in tool_name:
            example_request['params'] = {'text': 'Hello'}
            example_output = {'result': 'ROT13: Uryyb'}
        elif params:
            # Generic example using first parameter
            first_param = list(params.keys())[0]
            example_request['params'] = {first_param: 'example_value'}
            example_output = {'result': 'Result will appear here'}
        
        tools_list.append({
            'name': tool_name,
            'endpoint': get_endpoint(tool_name),
            'category': category,
            'description': tool.description or f'Tool: {tool_name}',
            'parameters': params,
            'example_request': example_request,
            'example_output': example_output
        })
    
    return {
        'total_tools': len(ALL_TOOLS),
        'categories': categories,
        'tools': tools_list,
        'usage': {
            'direct_access': 'POST to the specific endpoint with params in request body',
            'ai_agent': 'Use /chat endpoint and ask in natural language',
            'authentication': 'No authentication required',
            'rate_limiting': 'No rate limits currently enforced'
        }
    }


# AI Agent Endpoints
@app.post("/chat", tags=["Chat"], response_model=ChatResponse)
async def chat(chat_message: ChatMessage):
    """
    Send a message to the AI agent and receive an intelligent response.
    
    The agent maintains conversation history using session_id and automatically
    selects appropriate tools to answer your queries.
    
    **Parameters:**
    - message: Your question or request
    - session_id: Optional identifier to maintain conversation context
    
    **Response includes:**
    - AI-generated response
    - Tools used (if any)
    - Reasoning process
    - Conversation length
    """
    import uuid
    
    session_id = chat_message.session_id or f"session-{uuid.uuid4().hex[:16]}"
    
    if session_id not in conversation_history:
        conversation_history[session_id] = []
    
    conversation_history[session_id].append({
        "role": "user",
        "content": chat_message.message,
        "timestamp": datetime.utcnow().isoformat(),
        "context": chat_message.context
    })
    
    try:
        agent = get_agent()
        if agent is None:
            raise HTTPException(
                status_code=503,
                detail="AI agent is not available. Please check Ollama and Gemini configuration."
            )
        
        query = chat_message.message
        if len(conversation_history[session_id]) > 1:
            recent_messages = conversation_history[session_id][-3:]
            context_str = "\n".join([
                f"{'User' if msg['role'] == 'user' else 'Assistant'}: {msg['content']}"
                for msg in recent_messages[:-1]
            ])
            query = f"Previous conversation:\n{context_str}\n\nCurrent query: {chat_message.message}"
        
        result = agent.run(query)
        
        response_text = result.get("response", "I processed your request but couldn't generate a response.")
        reasoning = result.get("reasoning")
        tool_results = result.get("tool_results")
        
        conversation_history[session_id].append({
            "role": "assistant",
            "content": response_text,
            "timestamp": datetime.utcnow().isoformat(),
            "reasoning": reasoning,
            "tool_results": tool_results
        })
        
        chat_response = ChatResponse(
            success=True,
            session_id=session_id,
            message=chat_message.message,
            response=response_text,
            reasoning=reasoning,
            tool_results=tool_results,
            timestamp=datetime.utcnow().isoformat(),
            conversation_length=len(conversation_history[session_id]),
            error=None
        )
        
        return chat_response
        
    except HTTPException:
        raise
    except Exception as e:
        error_msg = f"Agent error: {str(e)}"
        conversation_history[session_id].append({
            "role": "error",
            "content": error_msg,
            "timestamp": datetime.utcnow().isoformat()
        })
        
        return ChatResponse(
            success=False,
            session_id=session_id,
            message=chat_message.message,
            response="I encountered an error processing your request. Please try again or rephrase your question.",
            reasoning=None,
            tool_results=None,
            timestamp=datetime.utcnow().isoformat(),
            conversation_length=len(conversation_history[session_id]),
            error=error_msg
        )


@app.get("/chat/history/{session_id}", tags=["Chat"])
async def get_chat_history(session_id: str, limit: int = 50):
    """Retrieve conversation history for a specific session."""
    if session_id not in conversation_history:
        raise HTTPException(status_code=404, detail="Session not found")
    
    limit = min(limit, 200)
    history = conversation_history[session_id][-limit:]
    
    return {
        "session_id": session_id,
        "message_count": len(conversation_history[session_id]),
        "returned_count": len(history),
        "history": history
    }


@app.delete("/chat/history/{session_id}", tags=["Chat"])
async def clear_chat_history(session_id: str):
    """Clear conversation history for a specific session."""
    if session_id not in conversation_history:
        raise HTTPException(status_code=404, detail="Session not found")
    
    message_count = len(conversation_history[session_id])
    del conversation_history[session_id]
    
    return {
        "success": True,
        "session_id": session_id,
        "messages_cleared": message_count
    }


@app.get("/chat/sessions", tags=["Chat"])
async def list_active_sessions():
    """List all active chat sessions with message counts."""
    sessions = []
    for session_id, history in conversation_history.items():
        if history:
            sessions.append({
                "session_id": session_id,
                "message_count": len(history),
                "created_at": history[0]["timestamp"],
                "last_activity": history[-1]["timestamp"]
            })
    
    return {
        "active_sessions": len(sessions),
        "sessions": sessions
    }


@app.post("/agent/query", tags=["AI Agent"])
async def agent_query(query: AgentQuery):
    """
    Query the AI agent with a natural language question.
    
    Uses Ollama for reasoning and Gemini/Ollama for tool execution.
    For conversation continuity, use the /chat endpoint instead.
    """
    try:
        agent = get_agent()
        result = agent.run(query.query)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Agent error: {str(e)}")


@app.post("/tools/base64/encode", tags=["Tools - Encoding"])
async def tool_base64_encode(request: Base64Request):
    """Encode text to Base64.
    
    Example:
    ```json
    {
        "params": {
            "text": "Hello World"
        }
    }
    ```
    """
    try:
        from tools import base64_encode
        result = base64_encode.invoke(input=request.params)  # type: ignore
        return {"result": result}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.post("/tools/base64/decode", tags=["Tools - Encoding"])
async def tool_base64_decode(request: Base64Request):
    """Decode Base64 to text.
    
    Example:
    ```json
    {
        "params": {
            "encoded_text": "SGVsbG8gV29ybGQ="
        }
    }
    ```
    """
    try:
        from tools import base64_decode
        result = base64_decode.invoke(input=request.params)  # type: ignore
        return {"result": result}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.post("/tools/ascii/to-text", tags=["Tools - Encoding"])
async def tool_ascii_to_text(request: SimpleTextRequest):
    """Convert ASCII values to text.
    
    Example:
    ```json
    {
        "params": {
            "ascii_values": "72 101 108 108 111"
        }
    }
    ```
    """
    try:
        from tools import ascii_to_text
        result = ascii_to_text.invoke(input=request.params)  # type: ignore
        return {"result": result}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.post("/tools/ascii/from-text", tags=["Tools - Encoding"])
async def tool_text_to_ascii(request: ToolRequest):
    """Convert text to ASCII values."""
    try:
        from tools import text_to_ascii
        result = text_to_ascii.invoke(input=request.params)  # type: ignore
        return {"result": result}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.post("/tools/hex/to-text", tags=["Tools - Encoding"])
async def tool_hex_to_text(request: ToolRequest):
    """Convert hex to text."""
    try:
        from tools import hex_to_text
        result = hex_to_text.invoke(input=request.params)  # type: ignore
        return {"result": result}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.post("/tools/hex/from-text", tags=["Tools - Encoding"])
async def tool_text_to_hex(request: ToolRequest):
    """Convert text to hex."""
    try:
        from tools import text_to_hex
        result = text_to_hex.invoke(input=request.params)  # type: ignore
        return {"result": result}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.post("/tools/binary/to-text", tags=["Tools - Encoding"])
async def tool_binary_to_text(request: ToolRequest):
    """Convert binary to text."""
    try:
        from tools import binary_to_text
        result = binary_to_text.invoke(input=request.params)  # type: ignore
        return {"result": result}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.post("/tools/binary/from-text", tags=["Tools - Encoding"])
async def tool_text_to_binary(request: ToolRequest):
    """Convert text to binary."""
    try:
        from tools import text_to_binary
        result = text_to_binary.invoke(input=request.params)  # type: ignore
        return {"result": result}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.post("/tools/cipher/caesar/encrypt", tags=["Tools - Ciphers"])
async def tool_caesar_encrypt(request: CaesarEncryptRequest):
    """Encrypt text using Caesar cipher.
    
    Example request:
    ```json
    {
        "params": {
            "plaintext": "Hello World",
            "shift": 3
        }
    }
    ```
    
    Returns encrypted text with the specified shift.
    """
    try:
        from tools import caesar_cipher_encrypt
        result = caesar_cipher_encrypt.invoke(input=request.params)  # type: ignore
        return {"result": result}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.post("/tools/cipher/caesar/decrypt", tags=["Tools - Ciphers"])
async def tool_caesar_decrypt(request: CaesarDecryptRequest):
    """Decrypt Caesar cipher.
    
    Example requests:
    ```json
    // With known shift
    {
        "params": {
            "ciphertext": "Khoor Zruog",
            "shift": 3
        }
    }
    
    // Try all shifts
    {
        "params": {
            "ciphertext": "Khoor Zruog"
        }
    }
    ```
    
    Returns decrypted text. If shift not provided, tries all 26 shifts.
    """
    try:
        from tools import caesar_cipher_decrypt
        result = caesar_cipher_decrypt.invoke(input=request.params)  # type: ignore
        return {"result": result}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.post("/tools/cipher/rot13", tags=["Tools - Ciphers"])
async def tool_rot13(request: SimpleTextRequest):
    """Apply ROT13 cipher (both encodes and decodes).
    
    Example:
    ```json
    {
        "params": {
            "text": "Hello World"
        }
    }
    ```
    
    ROT13 is its own inverse - applying it twice returns the original text.
    """
    try:
        from tools import rot13
        result = rot13.invoke(input=request.params)  # type: ignore
        return {"result": result}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.post("/tools/morse/encode", tags=["Tools - Ciphers"])
async def tool_morse_encode(request: ToolRequest):
    """Encode text to Morse code."""
    try:
        from tools import morse_code_encode
        result = morse_code_encode.invoke(input=request.params)  # type: ignore
        return {"result": result}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.post("/tools/morse/decode", tags=["Tools - Ciphers"])
async def tool_morse_decode(request: ToolRequest):
    """Decode Morse code to text."""
    try:
        from tools import morse_code_decode
        result = morse_code_decode.invoke(input=request.params)  # type: ignore
        return {"result": result}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.post("/tools/file/strings", tags=["Tools - File Analysis"])
async def tool_strings_extract(request: ToolRequest):
    """Extract strings from a file."""
    try:
        from tools import strings_extract
        result = strings_extract.invoke(input=request.params)  # type: ignore
        return {"result": result}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.post("/tools/url/encode", tags=["Tools - Encoding"])
async def tool_url_encode(request: SimpleTextRequest):
    """Encode text to URL format."""
    try:
        from tools import url_encode
        result = url_encode.invoke(input=request.params)  # type: ignore
        return {"result": result}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.post("/tools/url/decode", tags=["Tools - Encoding"])
async def tool_url_decode(request: SimpleTextRequest):
    """Decode URL encoded text."""
    try:
        from tools import url_decode
        result = url_decode.invoke(input=request.params)  # type: ignore
        return {"result": result}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.post("/tools/hash/identify", tags=["Tools - Analysis"])
async def tool_hash_identify(request: SimpleTextRequest):
    """Identify hash type based on length and format."""
    try:
        from tools import hash_identifier
        result = hash_identifier.invoke(input=request.params)  # type: ignore
        return {"result": result}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


if __name__ == "__main__":
    import uvicorn
    
    port = int(os.getenv("PORT", 7000))
    host = os.getenv("HOST", "0.0.0.0")
    
    print("\n" + "="*60)
    print("CTF Agent Backend - LangGraph + Ollama + Gemini")
    print("="*60)
    print(f"Server: http://{host}:{port}")
    print(f"Swagger Docs: http://localhost:{port}/docs")
    print(f"ReDoc: http://localhost:{port}/redoc")
    print("\n" + "="*60)
    print("AI Agent Endpoint: POST /agent/query")
    print("Direct Tools: POST /tools/*")
    print("="*60 + "\n")
    
    uvicorn.run(app, host=host, port=port, log_level="info")
