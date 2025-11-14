# CTF Platform - Quick Reference Cheat Sheet

## 🚀 Get Started in 30 Seconds

```bash
cd CTF-Platform-Complete
node server.js
# Open: http://localhost:8080/src/index.html
```

---

## 📂 File Quick Reference

| File | Purpose | Edit When... |
|------|---------|-------------|
| `src/index.html` | HTML structure | Adding UI elements |
| `src/styles.css` | All styling | Changing theme/layout |
| `src/platform.js` | All functionality | Adding features |
| `server.js` | Dev server + mock API | Testing locally |

---

## 🎨 Quick Theme Change

**Location:** `src/styles.css` (lines 7-9)

```css
:root {
    --color_r: 0;      --color_g: 255;    --color_b: 255;
    /* Cyan */        /* Green */        /* Blue */
}
```

| Theme | R | G | B | Color |
|-------|---|---|---|-------|
| Cyan | 0 | 255 | 255 | #00FFFF |
| Green | 0 | 255 | 0 | #00FF00 |
| Amber | 255 | 191 | 0 | #FFBF00 |
| Purple | 138 | 43 | 226 | #8A2BE2 |
| Red | 255 | 0 | 0 | #FF0000 |

---

## 🔌 API Configuration

**Location:** `src/platform.js` (line 11)

```javascript
const CONFIG = {
    API_BASE_URL: 'http://localhost:3001/api', // Change this
};
```

---

## 🛠️ Component Locations

| Component | JavaScript | HTML | CSS |
|-----------|-----------|------|-----|
| Boot Sequence | `platform.js:25-65` | `index.html:9-11` | `styles.css:44-79` |
| Clock | `platform.js:67-99` | `index.html:19-22` | `styles.css:120-132` |
| System Info | `platform.js:101-130` | `index.html:24-36` | `styles.css:134-150` |
| CPU Graph | `platform.js:132-186` | `index.html:38-43` | `styles.css:152-160` |
| RAM Display | `platform.js:188-224` | `index.html:45-54` | `styles.css:162-183` |
| Filesystem | `platform.js:226-419` | `index.html:97-108` | `styles.css:276-353` |
| Tools Panel | `platform.js:421-560` | `index.html:90-95` | `styles.css:234-256` |
| Keyboard | `platform.js:562-662` | `index.html:111-115` | `styles.css:429-467` |

---

## 📋 Common Customizations

### Add Boot Message
**File:** `src/platform.js:14`
```javascript
BOOT_MESSAGES: [
    '[ OK ] Your message here',
]
```

### Change Boot Duration
**File:** `src/platform.js:12`
```javascript
BOOT_DURATION: 3000, // milliseconds
```

### Add New Tool
**File:** `server.js` (in MOCK_TOOLS array)
```javascript
{
    name: 'Your Tool',
    description: 'What it does',
    arguments: [
        { name: 'input', type: 'text', placeholder: 'Hint' }
    ]
}
```

### Modify Grid Layout
**File:** `src/styles.css:97-105`
```css
#main_ui {
    grid-template-columns: 300px 1fr 300px; /* left | center | right */
}
```

---

## 🔍 Debugging

### Check Server Running
```bash
curl http://localhost:8080/src/index.html
curl http://localhost:3001/api/files
```

### Browser Console Commands
```javascript
// Check configuration
console.log(CONFIG);

// Test API
fetch('http://localhost:3001/api/files').then(r => r.json()).then(console.log);

// Check components loaded
console.log(document.querySelectorAll('.key').length); // Should be ~100
```

### Common Console Errors

| Error | Solution |
|-------|----------|
| `Failed to fetch` | Check server is running |
| `CORS policy` | Use development server, not file:// |
| `undefined is not an object` | Check element IDs in HTML |
| `Cannot read property` | Component not initialized |

---

## 📊 API Endpoints Quick Ref

| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | `/api/files` | List files |
| GET | `/api/tools` | List tools |
| POST | `/api/tools/execute` | Run tool |
| POST | `/api/chat` | Send message |

**Full specs:** See `docs/API.md`

---

## 🎯 File Sizes

| File | Size | Purpose |
|------|------|---------|
| index.html | ~4 KB | Structure |
| styles.css | ~15 KB | Styling |
| platform.js | ~25 KB | Logic |
| **Total** | **~44 KB** | Complete app |

---

## 📱 Responsive Breakpoints

```css
/* Desktop: 1200px+ */
Full 3-column layout

/* Tablet: 900-1200px */
@media (max-width: 1200px)
Narrower columns

/* Mobile: <900px */
@media (max-width: 900px)
Single column, panels hidden
```

---

## ⌨️ Keyboard Shortcuts

(To be implemented in future version)

| Key | Action |
|-----|--------|
| Ctrl+K | Focus search |
| Ctrl+T | New terminal tab |
| Ctrl+W | Close tab |
| Esc | Close modal |

---

## 🧪 Testing Checklist

```markdown
- [ ] Boot sequence completes
- [ ] Clock updates every second
- [ ] CPU graph animates
- [ ] RAM bar updates
- [ ] Files load in FILES tab
- [ ] Noodles.txt opens chat
- [ ] Tools modal opens
- [ ] Keyboard highlights keys
- [ ] Responsive on mobile
- [ ] No console errors
```

---

## 📦 Deployment Checklist

```markdown
- [ ] Update API_BASE_URL
- [ ] Test all API endpoints
- [ ] Minify files (optional)
- [ ] Configure CORS
- [ ] Test in all browsers
- [ ] Check HTTPS
- [ ] Verify performance
- [ ] Enable compression
```

---

## 🔗 Quick Links

| Documentation | Purpose |
|---------------|---------|
| `README.md` | Main overview |
| `docs/README.md` | Architecture |
| `docs/STYLE_GUIDE.md` | Theming |
| `docs/COMPONENTS.md` | Component API |
| `docs/WORKFLOW.md` | Development |
| `docs/API.md` | Backend API |

---

## 💡 Pro Tips

1. **Clear cache** when testing CSS changes
2. **Use browser DevTools** to inspect grid layout
3. **Check Network tab** for API call details
4. **Use Debug Mode** by adding `CONFIG.DEBUG = true`
5. **Test incrementally** - change one thing at a time

---

## 🆘 Emergency Fixes

### Nothing displays
```bash
# Check server running
node server.js

# Open browser console
F12 → Console tab

# Look for red errors
```

### Wrong theme colors
```css
/* src/styles.css line 7-9 */
:root {
    --color_r: 0;
    --color_g: 255;
    --color_b: 255;
}
/* Ctrl+Shift+R to hard refresh */
```

### API not responding
```javascript
// src/platform.js line 11
const CONFIG = {
    API_BASE_URL: 'http://localhost:3001/api', // Check port!
};
```

---

## 🎓 Learning Path

1. ✅ Start server → See it work
2. ✅ Change theme → Customize colors
3. ✅ Read `docs/README.md` → Understand architecture
4. ✅ Modify boot messages → Simple customization
5. ✅ Add new tool → Extend functionality
6. ✅ Read `docs/API.md` → Build backend
7. ✅ Deploy → Share with world

---

**Keep this file handy for quick reference!** 📌

**Version:** 1.0.0  
**Last Updated:** November 13, 2025
