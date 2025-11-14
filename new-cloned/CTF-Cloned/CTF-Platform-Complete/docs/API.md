# API Documentation

## 🔌 Complete API Reference

This document specifies all API endpoints required by the CTF Challenge Platform, including request/response formats, authentication, error handling, and implementation examples.

---

## 📋 Base Configuration

### Base URL

Configure in `platform.js`:
```javascript
const CONFIG = {
    API_BASE_URL: 'http://localhost:3001/api', // Development
    // or
    API_BASE_URL: 'https://your-api.com/api',  // Production
};
```

### Request Headers

All requests include:
```http
Content-Type: application/json
Accept: application/json
```

### CORS Requirements

API must allow cross-origin requests:
```http
Access-Control-Allow-Origin: *
Access-Control-Allow-Methods: GET, POST, OPTIONS
Access-Control-Allow-Headers: Content-Type
```

---

## 📂 GET /api/files

### Purpose
Retrieve list of files for the FILES tab.

### Request

**Method:** `GET`  
**Endpoint:** `/api/files`  
**Parameters:** None  
**Authentication:** Optional

**Example:**
```http
GET /api/files HTTP/1.1
Host: api.example.com
Accept: application/json
```

### Response

**Success (200 OK):**
```json
[
    {
        "name": "challenge_1.pdf",
        "size": "245 KB",
        "type": "pdf"
    },
    {
        "name": "notes.md",
        "size": "3.5 KB",
        "type": "markdown"
    },
    {
        "name": "data.json",
        "size": "12 KB",
        "type": "json"
    }
]
```

**Field Specifications:**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `name` | string | Yes | Filename with extension |
| `size` | string | Yes | Human-readable size (e.g., "245 KB") |
| `type` | string | Yes | File type category |
| `special` | boolean | No | Mark file as special (like Noodles.txt) |

**File Types:**
- `text` - Plain text files (.txt, .log)
- `pdf` - PDF documents
- `markdown` - Markdown files (.md)
- `json` - JSON data files
- `image` - Images (.png, .jpg, .gif)
- `video` - Videos (.mp4, .avi)
- `audio` - Audio files (.mp3, .wav)

**Error (500 Internal Server Error):**
```json
{
    "error": "Failed to retrieve files",
    "message": "Database connection failed"
}
```

### Frontend Handling

```javascript
async loadFiles() {
    try {
        const response = await fetch(`${CONFIG.API_BASE_URL}/files`);
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }
        const files = await response.json();
        
        // Add Noodles.txt if not present
        const hasNoodles = files.some(f => f.name === 'Noodles.txt');
        if (!hasNoodles) {
            files.unshift({
                name: 'Noodles.txt',
                size: '1.2 KB',
                type: 'text',
                special: true
            });
        }
        
        this.renderFiles(files);
    } catch (error) {
        console.error('Failed to load files:', error);
        this.renderFallbackFiles();
    }
}
```

### Backend Example (Node.js/Express)

```javascript
app.get('/api/files', async (req, res) => {
    try {
        // Query database or filesystem
        const files = await db.query('SELECT * FROM files');
        
        // Format response
        const formattedFiles = files.map(f => ({
            name: f.filename,
            size: formatFileSize(f.size_bytes),
            type: getFileType(f.filename)
        }));
        
        res.json(formattedFiles);
    } catch (error) {
        console.error('Error fetching files:', error);
        res.status(500).json({
            error: 'Failed to retrieve files',
            message: error.message
        });
    }
});

function formatFileSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / 1024 / 1024).toFixed(1) + ' MB';
}

function getFileType(filename) {
    const ext = filename.split('.').pop().toLowerCase();
    const types = {
        'txt': 'text', 'log': 'text',
        'pdf': 'pdf',
        'md': 'markdown',
        'json': 'json',
        'png': 'image', 'jpg': 'image', 'gif': 'image',
        'mp4': 'video', 'avi': 'video',
        'mp3': 'audio', 'wav': 'audio'
    };
    return types[ext] || 'text';
}
```

---

## 🔧 GET /api/tools

### Purpose
Retrieve list of available CTF tools.

### Request

**Method:** `GET`  
**Endpoint:** `/api/tools`  
**Parameters:** None  
**Authentication:** Optional

**Example:**
```http
GET /api/tools HTTP/1.1
Host: api.example.com
Accept: application/json
```

### Response

**Success (200 OK):**
```json
[
    {
        "name": "Port Scanner",
        "description": "Scan target network ports to identify open services and potential entry points",
        "arguments": [
            {
                "name": "target",
                "type": "text",
                "placeholder": "IP address or hostname",
                "required": true
            },
            {
                "name": "ports",
                "type": "text",
                "placeholder": "Port range (e.g., 1-1000)",
                "required": true
            }
        ]
    },
    {
        "name": "Hash Cracker",
        "description": "Attempt to crack password hashes using dictionary or brute-force attacks",
        "arguments": [
            {
                "name": "hash",
                "type": "text",
                "placeholder": "Hash value (MD5, SHA1, SHA256)",
                "required": true
            },
            {
                "name": "algorithm",
                "type": "text",
                "placeholder": "Hash algorithm (md5/sha1/sha256)",
                "required": true
            },
            {
                "name": "wordlist",
                "type": "file",
                "accept": ".txt",
                "required": false
            }
        ]
    }
]
```

**Field Specifications:**

**Tool Object:**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `name` | string | Yes | Tool display name |
| `description` | string | Yes | What the tool does |
| `arguments` | array | Yes | Input arguments (can be empty) |

**Argument Object:**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `name` | string | Yes | Argument identifier |
| `type` | string | Yes | `"text"` or `"file"` |
| `placeholder` | string | No | Hint text for input |
| `required` | boolean | No | Whether argument is mandatory |
| `accept` | string | No | File types (for `type: "file"`) |

**Argument Types:**

1. **text** - Text input field
   ```json
   {
       "name": "target",
       "type": "text",
       "placeholder": "Enter IP address",
       "required": true
   }
   ```

2. **file** - File upload picker
   ```json
   {
       "name": "wordlist",
       "type": "file",
       "accept": ".txt,.dic",
       "required": false
   }
   ```

### Frontend Handling

```javascript
async loadTools() {
    try {
        const response = await fetch(`${CONFIG.API_BASE_URL}/tools`);
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }
        const tools = await response.json();
        this.renderTools(tools);
    } catch (error) {
        console.error('Failed to load tools:', error);
        this.renderFallbackTools();
    }
}
```

### Backend Example (Node.js/Express)

```javascript
app.get('/api/tools', async (req, res) => {
    try {
        const tools = await db.query('SELECT * FROM tools');
        
        const formattedTools = await Promise.all(
            tools.map(async tool => ({
                name: tool.name,
                description: tool.description,
                arguments: await db.query(
                    'SELECT * FROM tool_arguments WHERE tool_id = ?',
                    [tool.id]
                )
            }))
        );
        
        res.json(formattedTools);
    } catch (error) {
        console.error('Error fetching tools:', error);
        res.status(500).json({
            error: 'Failed to retrieve tools',
            message: error.message
        });
    }
});
```

---

## ⚡ POST /api/tools/execute

### Purpose
Execute a CTF tool with provided arguments.

### Request

**Method:** `POST`  
**Endpoint:** `/api/tools/execute`  
**Content-Type:** `application/json` or `multipart/form-data` (if files)  
**Authentication:** Required (recommended)

**Example (text arguments):**
```http
POST /api/tools/execute HTTP/1.1
Host: api.example.com
Content-Type: application/json

{
    "toolName": "Port Scanner",
    "arguments": {
        "target": "192.168.1.1",
        "ports": "1-1000"
    }
}
```

**Example (with file upload):**
```http
POST /api/tools/execute HTTP/1.1
Host: api.example.com
Content-Type: multipart/form-data; boundary=----WebKitFormBoundary

------WebKitFormBoundary
Content-Disposition: form-data; name="toolName"

Hash Cracker
------WebKitFormBoundary
Content-Disposition: form-data; name="arguments[hash]"

5f4dcc3b5aa765d61d8327deb882cf99
------WebKitFormBoundary
Content-Disposition: form-data; name="arguments[wordlist]"; filename="rockyou.txt"
Content-Type: text/plain

password123
admin
...
------WebKitFormBoundary--
```

**Request Body:**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `toolName` | string | Yes | Name of tool to execute |
| `arguments` | object | Yes | Tool-specific arguments |

### Response

**Success (200 OK):**
```json
{
    "success": true,
    "message": "Tool executed successfully",
    "results": {
        "status": "completed",
        "output": "Open ports found: 22, 80, 443",
        "data": {
            "open_ports": [22, 80, 443],
            "closed_ports": 997,
            "filtered_ports": 0
        },
        "execution_time": 12.5,
        "timestamp": "2025-11-13T14:30:00Z"
    }
}
```

**Field Specifications:**

| Field | Type | Description |
|-------|------|-------------|
| `success` | boolean | Whether execution succeeded |
| `message` | string | Human-readable status |
| `results.status` | string | `"completed"`, `"running"`, `"failed"` |
| `results.output` | string | Text output from tool |
| `results.data` | object | Structured result data |
| `results.execution_time` | number | Time in seconds |
| `results.timestamp` | string | ISO 8601 timestamp |

**Error (400 Bad Request):**
```json
{
    "success": false,
    "error": "Invalid arguments",
    "message": "Missing required argument: target"
}
```

**Error (500 Internal Server Error):**
```json
{
    "success": false,
    "error": "Execution failed",
    "message": "Tool timed out after 30 seconds"
}
```

### Frontend Handling

```javascript
async executeTool(toolName) {
    const inputs = this.modal.querySelectorAll('.arg_input');
    const formData = new FormData();
    
    formData.append('toolName', toolName);
    
    inputs.forEach(input => {
        if (input.type === 'file') {
            if (input.files[0]) {
                formData.append(`arguments[${input.name}]`, input.files[0]);
            }
        } else {
            formData.append(`arguments[${input.name}]`, input.value);
        }
    });
    
    try {
        const response = await fetch(`${CONFIG.API_BASE_URL}/tools/execute`, {
            method: 'POST',
            body: formData
        });
        
        const result = await response.json();
        
        if (result.success) {
            this.displayResults(result.results);
        } else {
            this.displayError(result.message);
        }
    } catch (error) {
        console.error('Tool execution failed:', error);
        this.displayError('Network error: ' + error.message);
    } finally {
        this.closeModal();
    }
}
```

### Backend Example (Node.js/Express)

```javascript
const multer = require('multer');
const upload = multer({ dest: 'uploads/' });

app.post('/api/tools/execute', 
    upload.any(), 
    async (req, res) => {
        try {
            const { toolName } = req.body;
            const args = {};
            
            // Parse text arguments
            for (let key in req.body) {
                if (key.startsWith('arguments[')) {
                    const argName = key.match(/arguments\[(.+)\]/)[1];
                    args[argName] = req.body[key];
                }
            }
            
            // Parse file arguments
            if (req.files) {
                req.files.forEach(file => {
                    const match = file.fieldname.match(/arguments\[(.+)\]/);
                    if (match) {
                        args[match[1]] = file.path;
                    }
                });
            }
            
            // Execute tool (implement your logic)
            const result = await executeToolLogic(toolName, args);
            
            res.json({
                success: true,
                message: 'Tool executed successfully',
                results: result
            });
            
        } catch (error) {
            console.error('Tool execution error:', error);
            res.status(500).json({
                success: false,
                error: 'Execution failed',
                message: error.message
            });
        }
    }
);

async function executeToolLogic(toolName, args) {
    const startTime = Date.now();
    
    // Your tool execution logic here
    // This is tool-specific implementation
    
    let output, data;
    
    switch (toolName) {
        case 'Port Scanner':
            // Implement port scanning
            const ports = await scanPorts(args.target, args.ports);
            output = `Open ports found: ${ports.join(', ')}`;
            data = { open_ports: ports };
            break;
            
        case 'Hash Cracker':
            // Implement hash cracking
            const password = await crackHash(args.hash, args.wordlist);
            output = password ? `Password found: ${password}` : 'No match found';
            data = { password };
            break;
            
        // ... other tools
    }
    
    return {
        status: 'completed',
        output,
        data,
        execution_time: (Date.now() - startTime) / 1000,
        timestamp: new Date().toISOString()
    };
}
```

---

## 💬 POST /api/chat

### Purpose
Send message to AI assistant and receive response.

### Request

**Method:** `POST`  
**Endpoint:** `/api/chat`  
**Content-Type:** `application/json`  
**Authentication:** Optional

**Example:**
```http
POST /api/chat HTTP/1.1
Host: api.example.com
Content-Type: application/json

{
    "message": "How do I solve challenge 1?",
    "context": {
        "user_id": "user123",
        "session_id": "session456"
    }
}
```

**Request Body:**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `message` | string | Yes | User's message text |
| `context` | object | No | Additional context (user ID, session, etc.) |

### Response

**Success (200 OK):**
```json
{
    "response": "To solve challenge 1, you need to analyze the PDF metadata. Use the File Analyzer tool to extract hidden information.",
    "timestamp": "2025-11-13T14:30:00Z",
    "confidence": 0.95,
    "suggestions": [
        "Use File Analyzer tool",
        "Check PDF metadata",
        "Look for steganography"
    ]
}
```

**Field Specifications:**

| Field | Type | Description |
|-------|------|-------------|
| `response` | string | AI assistant's response |
| `timestamp` | string | ISO 8601 timestamp |
| `confidence` | number | Response confidence (0-1) |
| `suggestions` | array | Related suggestions |

**Error (400 Bad Request):**
```json
{
    "error": "Invalid request",
    "message": "Message cannot be empty"
}
```

### Frontend Handling

```javascript
async sendMessage() {
    const message = this.input.value.trim();
    if (!message) return;
    
    // Add user message to UI
    this.addChatMessage(message, 'user');
    this.input.value = '';
    
    try {
        const response = await fetch(`${CONFIG.API_BASE_URL}/chat`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                message: message,
                context: {
                    session_id: this.sessionId
                }
            })
        });
        
        const data = await response.json();
        
        // Add AI response to UI
        this.addChatMessage(data.response, 'ai');
        
        // Optionally show suggestions
        if (data.suggestions) {
            this.showSuggestions(data.suggestions);
        }
        
    } catch (error) {
        console.error('Chat error:', error);
        this.addChatMessage('Sorry, I encountered an error. Please try again.', 'ai');
    }
}
```

### Backend Example (Node.js/Express with OpenAI)

```javascript
const OpenAI = require('openai');
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

app.post('/api/chat', async (req, res) => {
    try {
        const { message, context } = req.body;
        
        if (!message || message.trim() === '') {
            return res.status(400).json({
                error: 'Invalid request',
                message: 'Message cannot be empty'
            });
        }
        
        // Call AI service (OpenAI example)
        const completion = await openai.chat.completions.create({
            model: 'gpt-4',
            messages: [
                {
                    role: 'system',
                    content: 'You are a helpful CTF assistant. Provide hints without giving away complete solutions.'
                },
                {
                    role: 'user',
                    content: message
                }
            ],
            max_tokens: 200,
            temperature: 0.7
        });
        
        const aiResponse = completion.choices[0].message.content;
        
        res.json({
            response: aiResponse,
            timestamp: new Date().toISOString(),
            confidence: 0.95,
            suggestions: extractSuggestions(aiResponse)
        });
        
    } catch (error) {
        console.error('Chat error:', error);
        res.status(500).json({
            error: 'Chat service unavailable',
            message: error.message
        });
    }
});

function extractSuggestions(text) {
    // Extract action items from AI response
    const suggestions = [];
    const tools = ['Port Scanner', 'Hash Cracker', 'File Analyzer'];
    
    tools.forEach(tool => {
        if (text.includes(tool)) {
            suggestions.push(`Use ${tool} tool`);
        }
    });
    
    return suggestions;
}
```

---

## 🔐 Authentication (Optional)

### JWT Token Authentication

**Login Endpoint:**
```http
POST /api/auth/login
Content-Type: application/json

{
    "username": "user123",
    "password": "password"
}
```

**Response:**
```json
{
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "expires_in": 3600,
    "user": {
        "id": "user123",
        "name": "John Doe"
    }
}
```

**Using Token:**
```javascript
const response = await fetch(`${CONFIG.API_BASE_URL}/tools/execute`, {
    method: 'POST',
    headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify(data)
});
```

---

## ⚠️ Error Handling

### Standard Error Format

All errors follow this format:
```json
{
    "error": "Error type",
    "message": "Human-readable error message",
    "code": "ERROR_CODE",
    "details": {}
}
```

### HTTP Status Codes

| Code | Meaning | Usage |
|------|---------|-------|
| 200 | OK | Successful request |
| 201 | Created | Resource created |
| 400 | Bad Request | Invalid request data |
| 401 | Unauthorized | Authentication required |
| 403 | Forbidden | Access denied |
| 404 | Not Found | Resource not found |
| 429 | Too Many Requests | Rate limit exceeded |
| 500 | Internal Server Error | Server error |
| 503 | Service Unavailable | Temporary outage |

---

## 📊 Rate Limiting

### Recommendations

Implement rate limiting to prevent abuse:

```javascript
const rateLimit = require('express-rate-limit');

const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // 100 requests per window
    message: {
        error: 'Too many requests',
        message: 'Please try again later'
    }
});

app.use('/api/', limiter);
```

---

## 🧪 Testing APIs

### cURL Examples

**GET Files:**
```bash
curl -X GET http://localhost:3001/api/files
```

**GET Tools:**
```bash
curl -X GET http://localhost:3001/api/tools
```

**Execute Tool:**
```bash
curl -X POST http://localhost:3001/api/tools/execute \
  -H "Content-Type: application/json" \
  -d '{
    "toolName": "Port Scanner",
    "arguments": {
      "target": "192.168.1.1",
      "ports": "1-1000"
    }
  }'
```

**Send Chat:**
```bash
curl -X POST http://localhost:3001/api/chat \
  -H "Content-Type: application/json" \
  -d '{
    "message": "How do I solve this challenge?"
  }'
```

---

**API Documentation Version:** 1.0.0  
**Last Updated:** November 13, 2025
