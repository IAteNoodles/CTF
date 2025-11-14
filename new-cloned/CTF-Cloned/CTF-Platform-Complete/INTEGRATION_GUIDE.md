# CTF Platform - Complete System Integration Guide

## Overview

This guide describes the complete integration of all CTF components into the eDEX-UI themed platform.

## Integrated Components

### 1. **CTF Platform Interface** (Port 8080)
- Custom boot sequence using `boot.txt` messages
- Three-tab filesystem interface (FILES, EMPLOYEE PORTAL, AI CHAT)
- Initial files: Noodles.exe, email.jpg, TBO.jpg
- Flag submission panel with 3-strike system
- Real-time system monitoring

### 2. **AgentBackend - AI Assistant** (Port 7000)
- Dual-LLM architecture (Ollama llama3.2:3b + Google Gemini 2.0-flash-exp)
- 14 CTF-specific tools (Base64, Caesar cipher, etc.)
- Integrated through Noodles.exe chat interface
- Session-based conversations

### 3. **Backend API** (Port 6969)
- Intentionally vulnerable SQL injection challenge
- File hosting and distribution
- Activated after successful flag submission

### 4. **CTF Submission Service** (Port 3000)
- Flag validation with 3-strike disqualification
- Username-based tracking
- Real-time feedback integration

## Integration Flow

```
User Opens Platform (Port 8080)
    ↓
Boot Sequence (from boot.txt)
    ↓
Main Interface Loads
    ↓
[FILES Tab] - Shows 3 initial files
    ├── Noodles.exe (Click → Opens AI CHAT tab)
    ├── email.jpg
    └── TBO.jpg
    ↓
[AI CHAT Tab] - Connected to AgentBackend (Port 7000)
    ├── Send message to /chat endpoint
    └── Receive AI-powered CTF assistance
    ↓
[FLAG SUBMISSION] - Right panel
    ├── Submit flag to CTF Submission (Port 3000)
    ├── Success → Fetch files from Backend API (Port 6969)
    └── Files appear in FILES tab
    ↓
[EMPLOYEE PORTAL] - SQL Injection Challenge
    └── Exploit to discover credentials
```

## Features Implemented

### ✅ Custom Boot Sequence
- Reads messages from `boot.txt`
- Displays with green checkmark styling
- 3-second boot duration before main UI

### ✅ Initial Files Display
- **Noodles.exe**: Executable icon (⚙️) - clickable, opens AI Chat
- **email.jpg**: Image icon (🖼️)
- **TBO.jpg**: Image icon (🖼️)

### ✅ AI Chat Integration
- Direct connection to AgentBackend `/chat` endpoint
- Session-based conversations using `state.sessionId`
- Loading indicators during API calls
- Error handling for offline backend

### ✅ Flag Submission System
- Located in right panel above network tools
- Real-time attempt tracking (0/3, 1/3, 2/3)
- Color-coded warnings (orange at 2/3, red at 3/3)
- Success triggers file fetch from Backend API
- Disqualification locks submission button

### ✅ Backend File Integration
- On successful flag submission, calls `/api/files` endpoint
- Merges backend files with initial files
- Preserves Noodles.exe functionality
- Dynamic file list rendering

## File Structure

```
CTF-Platform-Complete/
├── src/
│   ├── index.html          # Main HTML structure
│   ├── platform.js         # Core JavaScript (MODIFIED)
│   ├── styles.css          # eDEX-UI theming
│   └── ...
├── boot.txt                # Custom boot messages
├── INTEGRATION_GUIDE.md    # This file
└── README.md               # Original platform docs
```

## Modified Code Sections

### platform.js Changes

1. **CONFIG Object** (Lines 6-21)
   - Added `AGENT_BACKEND_URL`, `BACKEND_API_URL`, `CTF_SUBMISSION_URL`
   - Replaced boot messages with boot.txt content
   - Added `INITIAL_FILES` array

2. **Global State** (Lines 23-34)
   - Added `isChatOpen`, `flagSubmitted`, `username`, `failedAttempts`, `sessionId`

3. **FilesystemModule** (Lines 248-724)
   - Modified `loadFiles()` to initialize with predefined files
   - Updated `renderFiles()` for clickable Noodles.exe
   - Rewrote `loadAIChat()` with AgentBackend integration
   - Added `sendToAIBackend()` method
   - Added `fetchFilesFromBackend()` method
   - Added `getTypeFromFilename()` helper

4. **FlagSubmissionModule** (Lines 726-891) - NEW CLASS
   - `createSubmissionPanel()` - Builds UI in right column
   - `submitFlag()` - Handles submission to CTF Submission API
   - `showResult()` - Displays feedback messages
   - Integrates with filesystem module for file fetching

5. **CTFPlatform Class** (Lines 1150-1180)
   - Added `flagSubmission` module
   - Exposed modules globally (`window.fsModule`, `window.flagModule`)
   - Added console logging for session info

### index.html Changes

- Added "AI CHAT" tab button in filesystem section

## API Endpoints Used

### AgentBackend (localhost:7000)
```
POST /chat
Body: { "message": string, "session_id": string }
Response: { "response": string }
```

### CTF Submission (localhost:3000)
```
POST /api/submit-flag
Body: { "username": string, "flag": string }
Response: {
  "success": boolean,
  "message": string,
  "failed_attempts": number,
  "attempts_remaining": number,
  "disqualified": boolean,
  "details": string
}
```

### Backend API (localhost:6969)
```
GET /api/files
Response: {
  "success": boolean,
  "files": [
    {
      "name": string,
      "size_readable": string,
      "download_url": string,
      "content": string (base64)
    }
  ]
}
```

## Starting the Integrated System

### Prerequisites
All 4 services must be running:

```bash
# Terminal 1: AgentBackend
cd /path/to/AgentBackend
source venv/bin/activate
python app.py
# Runs on port 7000

# Terminal 2: Backend API
cd /path/to/Backend_API
source venv/bin/activate
python app.py
# Runs on port 6969

# Terminal 3: CTF Submission
cd /path/to/ctf\ submission
npm install
node server.js
# Runs on port 3000

# Terminal 4: CTF Platform
cd /path/to/CTF-Platform-Complete
python -m http.server 8080 --directory src
# Runs on port 8080
```

### Testing the Integration

1. **Open Platform**: Navigate to `http://localhost:8080`

2. **Check Boot Sequence**: Verify boot.txt messages display

3. **Test Files Tab**:
   - Verify 3 files are visible
   - Click "Noodles.exe" → Should switch to AI CHAT tab

4. **Test AI Chat**:
   - Send message: "decode base64: SGVsbG8gV29ybGQ="
   - Expect response from AgentBackend

5. **Test Flag Submission**:
   - Enter wrong flag → See attempt counter increment
   - Enter correct flag → Files appear in FILES tab
   - Enter 3 wrong flags → Get disqualified

6. **Test Employee Portal**:
   - Switch to EMPLOYEE PORTAL tab
   - Attempt SQL injection login

## State Management

The platform maintains state across all modules:

```javascript
state = {
    currentFSTab: 'files',           // Active filesystem tab
    files: [...],                     // Array of file objects
    tools: [...],                     // Network tools
    chatMessages: [...],              // AI chat history
    cpuHistory: [...],                // CPU graph data
    activeTab: null,                  // Terminal tab
    isChatOpen: false,                // AI chat status
    flagSubmitted: false,             // Flag submission status
    username: 'player_XXXXX',         // Generated username
    failedAttempts: 0,                // Flag attempt counter
    sessionId: 'session_XXXX'         // AI chat session
}
```

## Troubleshooting

### Noodles.exe Doesn't Open Chat
- Check if AI CHAT tab was added to index.html
- Verify `openAIChatTab()` method exists in FilesystemModule
- Check browser console for errors

### AI Chat Connection Error
- Ensure AgentBackend is running on port 7000
- Check `CONFIG.AGENT_BACKEND_URL` in platform.js
- Test endpoint: `curl -X POST http://localhost:7000/chat -H "Content-Type: application/json" -d '{"message":"test","session_id":"test"}'`

### Flag Submission Not Working
- Ensure CTF Submission server is running on port 3000
- Check `CONFIG.CTF_SUBMISSION_URL` in platform.js
- Verify username is being sent correctly
- Check server logs for errors

### Files Not Loading After Flag
- Ensure Backend API is running on port 6969
- Check `/api/files` endpoint response
- Verify `fetchFilesFromBackend()` is being called
- Check browser network tab for failed requests

### Boot Messages Not Showing
- Verify boot.txt exists and has content
- Check `CONFIG.BOOT_MESSAGES` array in platform.js
- Ensure BootSequence class is reading from CONFIG

## Security Notes

**This is an intentionally vulnerable CTF environment:**

- Backend API has SQL injection vulnerability (by design)
- Flag submission has no rate limiting (test environment)
- No authentication required for AI chat (for simplicity)
- Employee portal credentials are hardcoded (challenge hint)

**Do not deploy this to production!**

## Customization

### Change Boot Messages
Edit `boot.txt` in the root directory, then update `CONFIG.BOOT_MESSAGES` in platform.js.

### Add More Initial Files
Modify `CONFIG.INITIAL_FILES` array:
```javascript
INITIAL_FILES: [
    { name: 'Noodles.exe', type: 'executable', isLink: true },
    { name: 'email.jpg', type: 'image', isLink: false },
    { name: 'TBO.jpg', type: 'image', isLink: false },
    { name: 'newfile.txt', type: 'text', isLink: false }  // Add here
]
```

### Change Flag Submission Limit
Modify the 3-strike logic in `FlagSubmissionModule.submitFlag()` and update display text.

### Customize AI Chat Appearance
Modify styles in `loadAIChat()` and `addChatMessage()` methods.

## Credits

- **Platform Base**: eDEX-UI inspired interface
- **AgentBackend**: Dual-LLM CTF assistant
- **Backend API**: Vulnerable web service challenge
- **CTF Submission**: Flag validation service
- **Integration**: Complete system orchestration

## License

Educational/CTF use only. See individual component licenses.

## Support

For issues or questions about the integration:
1. Check this guide's Troubleshooting section
2. Review individual component documentation
3. Check browser console for JavaScript errors
4. Verify all 4 services are running correctly
