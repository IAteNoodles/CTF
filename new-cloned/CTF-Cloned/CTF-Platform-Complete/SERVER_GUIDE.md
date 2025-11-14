# 🚀 CTF Platform - Server Guide

## ✅ Server Status: RUNNING

### 📡 Server URLs

| Service | URL | Description |
|---------|-----|-------------|
| **Frontend** | `http://localhost:8081/` | Main application (eDEX-UI) |
| **Backend API** | `http://localhost:3002/api/` | Local mock API |
| **External API** | `http://localhost:6969/api/` | Your external API (files) |

---

## 🎯 How to Access

### Option 1: Root URL (Recommended)
```
http://localhost:8081/
```
Automatically loads `index-edex.html`

### Option 2: Direct Link
```
http://localhost:8081/index-edex.html
```

---

## 📂 File Structure

```
CTF-Platform-Complete/
├── server.js              # ✅ Main server (Frontend + Backend)
├── src/
│   ├── index-edex.html    # ✅ Main HTML (eDEX-UI theme)
│   ├── platform-edex.js   # ✅ JavaScript with download logic
│   └── styles-edex.css    # ✅ eDEX-UI styling
│
├── index.html             # ❌ NOT USED
├── platform.js            # ❌ NOT USED
└── styles.css             # ❌ NOT USED
```

**Only 3 files are actively used** (the `-edex` versions)

---

## 🔌 API Endpoints

### Local Mock API (Port 3002)
```javascript
GET  http://localhost:3002/api/files          // List files
GET  http://localhost:3002/api/tools          // List tools
POST http://localhost:3002/api/tools/execute  // Execute tool
POST http://localhost:3002/api/chat           // Send chat
```

### External API (Port 6969)
```javascript
GET  http://localhost:6969/api/files          // Get files with base64
// Expected response format:
{
  "files": [
    {
      "name": "example.pdf",
      "content": "base64_encoded_data",
      "mime_type": "application/pdf",
      "icon": "📋"
    }
  ]
}
```

---

## 🎨 Frontend Features

### 1. FILES Tab
- ✅ Fetches files from `http://localhost:6969/api/files`
- ✅ Shows download button (⬇) for each file
- ✅ "DOWNLOAD ALL FILES" button at top
- ✅ Decodes base64 content automatically
- ✅ Downloads with correct filename and MIME type

### 2. EMPLOYEE PORTAL
- Email: `admin@ctf.com`
- Password: `CTF2025!`
- Shows ✅ Correct Credentials or ❌ Wrong Credentials

### 3. ADMIN PORTAL
- Email: `superadmin@ctf.com`
- Password: `Admin@2025!`
- Shows admin dashboard on successful login

### 4. AI CHAT
- Coming soon placeholder

---

## 🛠️ Server Commands

### Start Server
```powershell
npm start
```

### Stop Server
```powershell
Ctrl + C
```

### Kill Existing Node Processes
```powershell
Get-Process node | Stop-Process -Force
```

### Restart Server
```powershell
Get-Process node -ErrorAction SilentlyContinue | Stop-Process -Force
npm start
```

---

## ⚙️ Configuration

### Change API Endpoint
Edit `src/platform-edex.js` line 8:
```javascript
const CONFIG = {
    API_BASE_URL: 'http://localhost:6969/api',  // Change this
    // ...
};
```

### Change Ports
Edit `server.js` lines 17-18:
```javascript
const PORT = 8081;      // Static server port
const API_PORT = 3002;  // API server port
```

---

## 🔒 CORS Configuration

**All CORS headers are enabled:**
- ✅ `Access-Control-Allow-Origin: *`
- ✅ `Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS`
- ✅ `Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With`
- ✅ Works with external APIs on different ports

---

## 🚫 Cache Control

**Browser caching is disabled:**
- `Cache-Control: no-cache, no-store, must-revalidate`
- `Pragma: no-cache`
- `Expires: 0`

**Changes take effect immediately** after file edits!

---

## 🐛 Troubleshooting

### Problem: Port Already in Use
```
❌ Error: Port 8081 is already in use!
```
**Solution:**
```powershell
Get-Process node | Stop-Process -Force
npm start
```

### Problem: 404 Not Found
**Solution:** Make sure you're accessing:
- `http://localhost:8081/` (not 8080 or other ports)
- Check server is running (look for green ✅ in terminal)

### Problem: Admin Portal Not Showing
**Solution:**
1. Hard refresh: `Ctrl + Shift + R`
2. Clear cache: `Ctrl + Shift + Delete`
3. Try incognito mode
4. Access `http://localhost:8081/index-edex.html` directly

### Problem: Files Not Downloading
**Solution:**
1. Check your API at `http://localhost:6969/api/files` is running
2. API must return `{files: [...]}` with `content` as base64
3. Check browser console (F12) for errors

---

## 📊 Server Logs

### Normal Operation
```
[Static] 200: /index-edex.html (text/html)
[Static] 200: /platform-edex.js (text/javascript)
[Static] 200: /styles-edex.css (text/css)
[API] GET /api/files
```

### Error Examples
```
[Static] 404: /missing-file.html
[Static] 403: Forbidden - ../../../etc/passwd
[API] 404: /api/invalid-endpoint
```

---

## 🎯 Testing Checklist

- [ ] Open `http://localhost:8081/`
- [ ] See 4 tabs: FILES, EMPLOYEE PORTAL, ADMIN PORTAL, AI CHAT
- [ ] Click FILES - see files with download buttons
- [ ] Click EMPLOYEE PORTAL - login works
- [ ] Click ADMIN PORTAL - has visible border, login works
- [ ] Download a file - saves correctly
- [ ] Check console (F12) - no errors

---

## 📞 Quick Reference

| What | Where |
|------|-------|
| Main URL | http://localhost:8081/ |
| Server file | `server.js` |
| Frontend files | `src/index-edex.html`, `platform-edex.js`, `styles-edex.css` |
| API config | `platform-edex.js` line 8 |
| Employee login | admin@ctf.com / CTF2025! |
| Admin login | superadmin@ctf.com / Admin@2025! |
| Stop server | Ctrl + C |
| Kill processes | `Get-Process node \| Stop-Process -Force` |

---

**✅ Server is properly configured and running!**
**🚀 Open http://localhost:8081/ to use the application**
