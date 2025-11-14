# CTF Platform - Quick Reference Card

## 🚀 Quick Start

```bash
cd /home/IAteNoodles/Projects/Big_O/CTF
./start-all-services.fish
```

Open browser: **http://localhost:8080**

## 🎯 Service Ports

| Service          | Port | URL                       |
|------------------|------|---------------------------|
| CTF Platform     | 8080 | http://localhost:8080     |
| AgentBackend     | 7000 | http://localhost:7000     |
| Backend API      | 6969 | http://localhost:6969     |
| CTF Submission   | 3000 | http://localhost:3000     |

## 📁 File Locations

```
CTF/
├── AgentBackend/              # AI Assistant (Port 7000)
├── Backend_API/               # File Server (Port 6969)
├── ctf submission/            # Flag Validator (Port 3000)
├── new-cloned/CTF-Cloned/
│   └── CTF-Platform-Complete/  # Main UI (Port 8080)
│       ├── src/
│       │   ├── platform.js      # Modified ✓
│       │   └── index.html       # Modified ✓
│       └── INTEGRATION_GUIDE.md
├── boot.txt                   # Boot messages
├── start-all-services.fish    # Start script ✓
├── stop-all-services.fish     # Stop script ✓
└── INTEGRATION_SUMMARY.md     # This summary
```

## 🔧 What Was Modified

### platform.js (6 sections)
1. **CONFIG** - Added URLs and initial files
2. **state** - Added chat/flag tracking
3. **FilesystemModule.loadFiles()** - Load predefined files
4. **FilesystemModule.renderFiles()** - Clickable Noodles.exe
5. **FilesystemModule.loadAIChat()** - AI chat UI + API
6. **FlagSubmissionModule** - New class (166 lines)

### index.html
- Added "AI CHAT" tab button

## 🎮 User Flow

1. **Open Platform** → Boot sequence plays
2. **FILES Tab** → See Noodles.exe, email.jpg, TBO.jpg
3. **Click Noodles.exe** → Opens AI CHAT tab
4. **AI CHAT** → Chat with AI assistant
5. **Right Panel** → Submit flag (3 attempts max)
6. **Correct Flag** → Files appear in FILES tab
7. **EMPLOYEE PORTAL** → SQL injection challenge

## 💬 AI Chat Commands (Examples)

```
"decode base64: SGVsbG8gV29ybGQ="
"caesar cipher decrypt: Khoor with shift 3"
"reverse this: Hello World"
"hex to ascii: 48656c6c6f"
"help with CTF"
```

## 🚩 Flag Submission

- **Location**: Right panel (above network tools)
- **Format**: `flag{...}`
- **Attempts**: 3 maximum
- **Success**: Fetches files from Backend API
- **Failure**: Shows remaining attempts
- **Locked**: After 3 failed attempts

## 📊 State Tracking

```javascript
state.username        // "player_xxxxx"
state.sessionId       // "session_xxxxx"
state.failedAttempts  // 0-3
state.flagSubmitted   // true/false
state.files           // Array of file objects
```

## 🔍 Debugging

### Check Services
```bash
lsof -i :8080  # CTF Platform
lsof -i :7000  # AgentBackend
lsof -i :6969  # Backend API
lsof -i :3000  # CTF Submission
```

### View Logs
```bash
tail -f logs/AgentBackend.log
tail -f logs/Backend_API.log
tail -f logs/CTF_Submission.log
tail -f logs/CTF_Platform.log
```

### Test APIs
```bash
# AI Chat
curl -X POST http://localhost:7000/chat \
  -H "Content-Type: application/json" \
  -d '{"message":"test","session_id":"test"}'

# Flag Submit
curl -X POST http://localhost:3000/api/submit-flag \
  -H "Content-Type: application/json" \
  -d '{"username":"test","flag":"flag{test}"}'

# Files
curl http://localhost:6969/api/files
```

## 🛑 Stop Services

```bash
./stop-all-services.fish
```

Or manually:
```bash
pkill -f 'python app.py|node server.js|python -m http.server'
```

## 🎨 Customization Quick Tips

### Change Boot Messages
Edit `boot.txt`, then update `CONFIG.BOOT_MESSAGES` in `platform.js`

### Add Initial Files
```javascript
// In platform.js CONFIG
INITIAL_FILES: [
    { name: 'Noodles.exe', type: 'executable', isLink: true },
    { name: 'newfile.txt', type: 'text', isLink: false }
]
```

### Modify Strike Limit
Search for `failedAttempts` and `3` in `FlagSubmissionModule`

## ⚠️ Common Issues

| Problem | Solution |
|---------|----------|
| AI chat connection error | Check port 7000 is running |
| Flag submission fails | Check port 3000 is running |
| Files don't load | Check port 6969 is running |
| Noodles.exe not clickable | Clear browser cache |
| Boot sequence stuck | Refresh page |

## 📚 Full Documentation

- **INTEGRATION_SUMMARY.md** - This summary
- **INTEGRATION_GUIDE.md** - Comprehensive guide
- **COMPLETE_SYSTEM_DOCUMENTATION.md** - Full system docs

## 🔑 Key Features

✅ Custom boot sequence
✅ 3 initial files (Noodles.exe, email.jpg, TBO.jpg)
✅ Clickable Noodles.exe → AI chat
✅ AI chat integration (AgentBackend)
✅ Flag submission (3-strike system)
✅ File fetching on success (Backend API)
✅ SQL injection challenge (Employee Portal)

---

**Need Help?** Check browser console (F12) for errors!
