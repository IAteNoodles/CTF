# CTF Challenge Platform - Complete Documentation

## 📚 Table of Contents

1. [Project Overview](#project-overview)
2. [Architecture](#architecture)
3. [File Structure](#file-structure)
4. [Components](#components)
5. [Style Guide](#style-guide)
6. [Theme System](#theme-system)
7. [Workflow](#workflow)
8. [API Integration](#api-integration)
9. [Deployment](#deployment)
10. [Customization](#customization)

---

## 📋 Project Overview

**Name:** CTF Challenge Platform  
**Version:** 1.0.0  
**Type:** Web Application (Pure HTML/CSS/JavaScript)  
**Inspired By:** eDEX-UI Terminal Emulator  
**Purpose:** Capture The Flag (CTF) challenge interface with hacking tools

### Key Features
- ✅ Boot sequence animation
- ✅ Real-time system monitoring (CPU, RAM, Clock)
- ✅ Tabbed filesystem browser
- ✅ Network security tools panel
- ✅ AI chat integration
- ✅ Visual keyboard with keystroke feedback
- ✅ Terminal placeholder
- ✅ Modal dialogs for tool execution
- ✅ Fully responsive design
- ✅ No dependencies (pure vanilla JavaScript)

### Technology Stack
- **Frontend:** HTML5, CSS3, JavaScript (ES6+)
- **Backend:** Node.js (development server only)
- **API:** RESTful JSON endpoints
- **Graphics:** Canvas API (for CPU graph)
- **No frameworks:** No React, Vue, Angular, jQuery, etc.
- **No build tools:** No webpack, Babel, or transpilation needed

---

## 🏗️ Architecture

### Design Pattern: Modular Component System

The application follows a **modular architecture** with separate classes for each functional component:

```
┌─────────────────────────────────────────────────────────┐
│                    CTFPlatform                          │
│                  (Main Controller)                      │
└─────────────────────────────────────────────────────────┘
                            │
        ┌───────────────────┼───────────────────┐
        │                   │                   │
   ┌────▼────┐         ┌────▼────┐        ┌────▼────┐
   │  Boot   │         │ UI Mods │        │ Input   │
   │ Sequence│         │         │        │ Handlers│
   └─────────┘         └────┬────┘        └─────────┘
                            │
        ┌───────────────────┼───────────────────┐
        │                   │                   │
   ┌────▼────┐         ┌────▼────┐        ┌────▼────┐
   │  Clock  │         │   CPU   │        │   RAM   │
   └─────────┘         └─────────┘        └─────────┘
   ┌─────────┐         ┌─────────┐        ┌─────────┐
   │SysInfo  │         │FileSys  │        │  Tools  │
   └─────────┘         └─────────┘        └─────────┘
   ┌─────────┐
   │Keyboard │
   └─────────┘
```

### Component Communication

1. **Direct instantiation:** Main controller creates all components
2. **Event-driven:** Keyboard events, click handlers
3. **State management:** Global `state` object for shared data
4. **API calls:** Async/await for network requests

### Data Flow

```
User Action → Event Handler → Component Method → State Update → DOM Update
                    ↓
              API Request → Backend → Response → State Update → UI Refresh
```

---

## 📁 File Structure

```
CTF-Platform-Complete/
│
├── src/                          # Source files
│   ├── index.html               # Main HTML structure
│   ├── styles.css               # Complete styling
│   └── platform.js              # All JavaScript logic
│
├── docs/                        # Documentation
│   ├── README.md               # This file
│   ├── STYLE_GUIDE.md          # Style and theme documentation
│   ├── COMPONENTS.md           # Component architecture
│   ├── WORKFLOW.md             # Development workflow
│   └── API.md                  # API specification
│
├── server.js                    # Development server (Node.js)
└── package.json                 # Project metadata (optional)
```

### File Sizes
- `index.html`: ~3 KB (minimal markup)
- `styles.css`: ~15 KB (comprehensive theming)
- `platform.js`: ~25 KB (all functionality)
- **Total:** ~43 KB (uncompressed)

---

## 🧩 Components

### 1. BootSequence
**File:** `platform.js` (lines 25-65)  
**Purpose:** Initial boot animation  
**Dependencies:** None

**Properties:**
- `bootScreen`: Reference to boot screen element
- `bootContent`: Container for boot messages
- `mainUI`: Reference to main interface

**Methods:**
- `start()`: Initiates boot sequence
- `displayBootMessages()`: Animates message display
- `transitionToMainUI()`: Fades to main interface
- `delay(ms)`: Promise-based timer

**Configuration:**
```javascript
BOOT_MESSAGES: [
    '[ OK ] Starting CTF Challenge Platform...',
    // ... more messages
]
BOOT_DURATION: 3000 // milliseconds
```

---

### 2. ClockModule
**File:** `platform.js` (lines 67-99)  
**Purpose:** Real-time clock display  
**Update Interval:** 1 second

**DOM Elements:**
- `#clock_time`: HH:MM:SS display
- `#clock_date`: Full date string

**Methods:**
- `init()`: Starts clock updates
- `update()`: Refreshes time/date

**Format:**
- Time: 24-hour format (14:30:45)
- Date: "Wed, Nov 13, 2025"

---

### 3. SystemInfoModule
**File:** `platform.js` (lines 101-130)  
**Purpose:** Display browser/system information  
**Data Source:** Navigator API

**Properties Detected:**
- Browser name (Chrome, Firefox, Safari, Edge)
- Platform (Windows, macOS, Linux)
- Chassis type (Web Browser)

**DOM Updates:**
- `#sys_manufacturer`: Browser name
- `#sys_model`: Platform
- `#sys_chassis`: Device type

---

### 4. CPUModule
**File:** `platform.js` (lines 132-186)  
**Purpose:** CPU usage visualization  
**Graphics:** Canvas API

**Configuration:**
- Canvas size: 200x80 pixels
- History buffer: 50 data points
- Update rate: 1 second
- Line color: Cyan (#00FFFF)
- Line width: 2 pixels

**Algorithm:**
```javascript
// Smooth line graph
for each point in history:
    calculate x = index * step
    calculate y = height - (value/100 * height)
    draw line to (x, y)
```

---

### 5. RAMModule
**File:** `platform.js` (lines 188-224)  
**Purpose:** Memory usage display  
**Update Interval:** 2 seconds

**Data Source:**
- Primary: `performance.memory` (Chrome only)
- Fallback: Simulated values

**Display:**
- Progress bar (0-100%)
- Text: "X.XX GB / Y.YY GB"

**Calculation:**
```javascript
used = performance.memory.usedJSHeapSize / 1024³
total = performance.memory.jsHeapSizeLimit / 1024³
percentage = (used / total) * 100
```

---

### 6. FilesystemModule
**File:** `platform.js` (lines 226-419)  
**Purpose:** File browser with tabs  
**Tabs:** FILES | EMPLOYEE PORTAL | AI CHAT

#### Tab: FILES
**API Endpoint:** `GET /api/files`

**Features:**
- Fetches file list from backend
- Displays with file type icons
- Shows file sizes
- Special "Noodles.txt" file

**File Icons:**
- 📄 Text (.txt, .md)
- 📕 PDF documents
- 📊 JSON data
- 🖼️ Images
- 🎬 Videos
- 🎵 Audio

**Special Behavior:**
```javascript
if (filename === 'Noodles.txt') {
    openAIChatTab();
}
```

#### Tab: EMPLOYEE PORTAL
**Features:**
- Employee ID input
- Password input
- Login button
- Ready for backend authentication

#### Tab: AI CHAT
**API Endpoint:** `POST /api/chat`

**Features:**
- Message history display
- Text input field
- Send button
- Enter key support
- Auto-scroll to latest

**Message Format:**
```javascript
{
    user: "User message",
    ai: "AI response"
}
```

---

### 7. ToolsModule
**File:** `platform.js` (lines 421-560)  
**Purpose:** CTF tools panel  
**API Endpoint:** `GET /api/tools`

**Default Tools:**
1. Port Scanner
2. Hash Cracker
3. File Analyzer
4. Reverse Shell
5. SQL Injector
6. Directory Buster
7. DNS Enumerator
8. Steganography Decoder

**Tool Structure:**
```javascript
{
    name: "Tool Name",
    description: "What it does",
    arguments: [
        {
            name: "arg_name",
            type: "text|file",
            placeholder: "Hint text",
            accept: ".txt" // for file type
        }
    ]
}
```

**Modal System:**
- Opens on tool click
- Dynamic argument rendering
- File upload support
- Execute/Cancel buttons
- Click-outside-to-close

**Execution Flow:**
1. User clicks tool
2. Modal displays
3. User fills arguments
4. Click EXECUTE
5. POST to `/api/tools/execute`
6. Display results

---

### 8. KeyboardModule
**File:** `platform.js` (lines 562-662)  
**Purpose:** Visual keyboard feedback  
**Capture:** All keyboard events

**Layout:** 6 rows
- Row 1: ESC, F1-F12
- Row 2: `, 1-9, 0, -, =, BACKSPACE
- Row 3: TAB, Q-P, [, ], \
- Row 4: CAPS, A-L, ;, ', ENTER
- Row 5: SHIFT, Z-M, ,, ., /, SHIFT
- Row 6: CTRL, WIN, ALT, SPACE, ALT, WIN, MENU, CTRL

**Key Normalization:**
```javascript
{
    'Escape': 'ESC',
    'Backspace': 'BACKSPACE',
    'CapsLock': 'CAPS',
    'Control': 'CTRL',
    'Meta': 'WIN',
    'Alt': 'ALT',
    ' ': 'SPACE'
}
```

**Visual States:**
- Normal: Dark background, dim text
- Pressed: Bright background, bright text, glow effect
- Hover: N/A (keyboard only)

---

### 9. CTFPlatform (Main Controller)
**File:** `platform.js` (lines 664-689)  
**Purpose:** Initialize and coordinate all components

**Initialization Sequence:**
```javascript
1. Start boot sequence
2. Wait for boot completion
3. Initialize Clock
4. Initialize SystemInfo
5. Initialize CPU monitor
6. Initialize RAM monitor
7. Initialize Filesystem
8. Initialize Tools
9. Initialize Keyboard
10. Store global references
```

**Global State:**
```javascript
state = {
    currentFSTab: 'files',
    files: [],
    tools: [],
    chatMessages: [],
    cpuHistory: [],
    activeTab: null
}
```

---

## 🎨 Style Guide

See [STYLE_GUIDE.md](./STYLE_GUIDE.md) for complete styling documentation.

### Quick Reference

**Theme Colors:**
- Primary: Cyan (#00FFFF)
- Background: Black (#000000)
- Panel: Dark Grey (#0d1616)
- Border: Cyan with 30% opacity

**Fonts:**
- Main: "United Sans Medium", sans-serif
- Mono: "Hack", monospace

**Spacing:**
- Panel padding: 10px
- Element margin: 5-20px
- Border width: 1-2px

---

## 🎭 Theme System

See [STYLE_GUIDE.md](./STYLE_GUIDE.md) for theme customization.

### CSS Variables

```css
:root {
    --color_r: 0;
    --color_g: 255;
    --color_b: 255;
    --cssvariable: rgb(0, 255, 255);
}
```

### Pre-made Themes

| Theme | R | G | B | Preview |
|-------|---|---|---|---------|
| Cyan | 0 | 255 | 255 | #00FFFF |
| Green | 0 | 255 | 0 | #00FF00 |
| Amber | 255 | 191 | 0 | #FFBF00 |
| Purple | 138 | 43 | 226 | #8A2BE2 |

---

## 🔄 Workflow

See [WORKFLOW.md](./WORKFLOW.md) for development process.

### Quick Start

```bash
# Start development server
node server.js

# Open in browser
http://localhost:8080/src/index.html
```

---

## 🔌 API Integration

See [API.md](./API.md) for complete API specification.

### Endpoints

- `GET /api/files` - List files
- `GET /api/tools` - List tools
- `POST /api/tools/execute` - Run tool
- `POST /api/chat` - Send message

---

## 🚀 Deployment

### Static Hosting
Simply upload the `src/` folder to any web server:
- GitHub Pages
- Netlify
- Vercel
- AWS S3
- Any Apache/Nginx server

### Configuration
Update `API_BASE_URL` in `platform.js`:
```javascript
const CONFIG = {
    API_BASE_URL: 'https://your-api.com/api',
    // ...
};
```

---

## ⚙️ Customization

### Change Boot Messages
Edit `BOOT_MESSAGES` array in `platform.js`

### Change Theme
Edit CSS variables in `styles.css`

### Add New Tool
Add to `MOCK_TOOLS` in `server.js` or backend API

### Modify Layout
Edit grid template in `styles.css`:
```css
#main_ui {
    grid-template-columns: 300px 1fr 300px;
    grid-template-rows: 1fr auto auto;
}
```

---

**Last Updated:** November 13, 2025  
**Version:** 1.0.0  
**Author:** CTF Platform Development Team
