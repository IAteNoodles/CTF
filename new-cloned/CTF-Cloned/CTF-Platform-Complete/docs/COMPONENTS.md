# Component Architecture Documentation

## 🧩 Complete Component Reference

This document details every component in the CTF Challenge Platform, including structure, methods, dependencies, and integration points.

---

## 📊 Component Hierarchy

```
CTFPlatform (Main Controller)
├── BootSequence
├── ClockModule
├── SystemInfoModule
├── CPUModule
├── RAMModule
├── FilesystemModule
│   ├── FILES Tab
│   ├── EMPLOYEE PORTAL Tab
│   └── AI CHAT Tab
├── ToolsModule
│   └── Modal System
└── KeyboardModule
```

---

## 🎬 BootSequence Component

### Purpose
Displays an authentic eDEX-UI style boot animation before showing the main interface.

### Location
`platform.js`, lines 25-65

### Constructor
```javascript
class BootSequence {
    constructor() {
        this.bootScreen = document.getElementById('boot_screen');
        this.bootContent = document.getElementById('boot_content');
        this.mainUI = document.getElementById('main_ui');
    }
}
```

### Properties

| Property | Type | Description |
|----------|------|-------------|
| `bootScreen` | HTMLElement | Container for boot screen |
| `bootContent` | HTMLElement | Container for boot messages |
| `mainUI` | HTMLElement | Main UI (hidden during boot) |

### Methods

#### `async start()`
**Purpose:** Initiates the boot sequence  
**Returns:** Promise<void>  
**Process:**
1. Displays boot messages
2. Waits for completion
3. Transitions to main UI

```javascript
async start() {
    await this.displayBootMessages();
    await this.transitionToMainUI();
}
```

#### `async displayBootMessages()`
**Purpose:** Animates boot message display  
**Returns:** Promise<void>  
**Algorithm:**
```javascript
for (const message of CONFIG.BOOT_MESSAGES) {
    create <div> with message
    add to bootContent
    scroll to bottom
    wait 200ms
}
wait 1000ms
```

#### `async transitionToMainUI()`
**Purpose:** Fades out boot screen, fades in main UI  
**Returns:** Promise<void>  
**Steps:**
1. Apply fadeOut animation
2. Wait 500ms
3. Hide boot screen
4. Show main UI
5. Apply fadeIn animation

#### `delay(ms)`
**Purpose:** Promise-based timer  
**Parameters:** ms (number) - milliseconds to wait  
**Returns:** Promise<void>

### Configuration

```javascript
BOOT_MESSAGES: [
    '[ OK ] Starting CTF Challenge Platform...',
    '[ OK ] Initializing system modules...',
    '[ OK ] Loading security protocols...',
    '[ OK ] Mounting filesystem...',
    '[ OK ] Starting network services...',
    '[ OK ] Initializing challenge environment...',
    '[ OK ] Loading user profile...',
    '[ OK ] Establishing secure connection...',
    '[ OK ] Ready for operation.'
]
```

### Customization
Change messages in `CONFIG.BOOT_MESSAGES` array.

### DOM Dependencies
- `#boot_screen` - Main container
- `#boot_content` - Message container
- `#main_ui` - Main interface

---

## ⏰ ClockModule Component

### Purpose
Displays real-time clock with time and date.

### Location
`platform.js`, lines 67-99

### Constructor
```javascript
class ClockModule {
    constructor() {
        this.timeElement = document.getElementById('clock_time');
        this.dateElement = document.getElementById('clock_date');
    }
}
```

### Properties

| Property | Type | Description |
|----------|------|-------------|
| `timeElement` | HTMLElement | Time display (HH:MM:SS) |
| `dateElement` | HTMLElement | Date display |

### Methods

#### `init()`
**Purpose:** Starts clock updates  
**Returns:** void  
**Process:**
1. Call `update()` immediately
2. Set interval to call `update()` every 1000ms

#### `update()`
**Purpose:** Updates time and date displays  
**Returns:** void  
**Algorithm:**
```javascript
now = new Date()
time = format as HH:MM:SS (24-hour)
date = format as "Day, Mon DD, YYYY"
update DOM elements
```

### Time Format
- **Time:** 24-hour format (14:30:45)
- **Date:** "Wed, Nov 13, 2025"

### Update Frequency
1 second (1000ms)

### DOM Dependencies
- `#clock_time` - Time display
- `#clock_date` - Date display

---

## 💻 SystemInfoModule Component

### Purpose
Displays browser and system information.

### Location
`platform.js`, lines 101-130

### Constructor
```javascript
class SystemInfoModule {
    constructor() {
        this.manufacturerEl = document.getElementById('sys_manufacturer');
        this.modelEl = document.getElementById('sys_model');
        this.chassisEl = document.getElementById('sys_chassis');
    }
}
```

### Properties

| Property | Type | Description |
|----------|------|-------------|
| `manufacturerEl` | HTMLElement | Browser name display |
| `modelEl` | HTMLElement | Platform display |
| `chassisEl` | HTMLElement | Device type display |

### Methods

#### `async init()`
**Purpose:** Detects and displays system info  
**Returns:** Promise<void>  
**Detection Algorithm:**
```javascript
userAgent = navigator.userAgent
platform = navigator.platform

// Browser detection
if (userAgent includes 'Firefox') → Mozilla Firefox
if (userAgent includes 'Chrome') → Google Chrome
if (userAgent includes 'Safari') → Apple Safari
if (userAgent includes 'Edge') → Microsoft Edge
else → Unknown

// Display
manufacturerEl = browser name
modelEl = platform (e.g., "Linux x86_64")
chassisEl = "Web Browser"
```

### Detected Information

| Field | Source | Examples |
|-------|--------|----------|
| Manufacturer | User-Agent parsing | Chrome, Firefox, Safari, Edge |
| Model | navigator.platform | Linux x86_64, Win32, MacIntel |
| Chassis | Static | "Web Browser" |

### DOM Dependencies
- `#sys_manufacturer`
- `#sys_model`
- `#sys_chassis`

---

## 📈 CPUModule Component

### Purpose
Real-time CPU usage visualization using Canvas.

### Location
`platform.js`, lines 132-186

### Constructor
```javascript
class CPUModule {
    constructor() {
        this.canvas = document.getElementById('cpu_graph');
        this.ctx = this.canvas.getContext('2d');
        this.history = [];
        this.maxPoints = 50;
    }
}
```

### Properties

| Property | Type | Description |
|----------|------|-------------|
| `canvas` | HTMLCanvasElement | Canvas element |
| `ctx` | CanvasRenderingContext2D | Drawing context |
| `history` | Array<number> | CPU usage history |
| `maxPoints` | number | Maximum history points (50) |

### Methods

#### `init()`
**Purpose:** Starts CPU monitoring  
**Returns:** void  
**Process:**
1. Call `update()` immediately
2. Set interval to call `update()` every 1000ms

#### `async update()`
**Purpose:** Updates CPU usage data  
**Returns:** Promise<void>  
**Algorithm:**
```javascript
usage = Math.random() * 100  // Simulated (0-100)
history.push(usage)
if (history.length > maxPoints) {
    history.shift()
}
draw()
```

#### `draw()`
**Purpose:** Renders CPU graph on canvas  
**Returns:** void  
**Drawing Algorithm:**
```javascript
clear canvas
set stroke style to cyan
set line width to 2px

step = canvas width / (maxPoints - 1)

for each value in history:
    x = index * step
    y = canvas height - (value / 100 * canvas height)
    
    if first point:
        moveTo(x, y)
    else:
        lineTo(x, y)

stroke path
```

### Canvas Specifications

| Property | Value |
|----------|-------|
| Width | 200px |
| Height | 80px |
| Stroke color | Cyan (#00FFFF) |
| Line width | 2px |
| Background | Transparent |

### Update Frequency
1 second (1000ms)

### Data Source
Currently simulated (`Math.random() * 100`).  
Replace with actual CPU monitoring in production.

### DOM Dependencies
- `#cpu_graph` - Canvas element

---

## 🧠 RAMModule Component

### Purpose
Displays memory usage with progress bar.

### Location
`platform.js`, lines 188-224

### Constructor
```javascript
class RAMModule {
    constructor() {
        this.fillElement = document.getElementById('ram_fill');
        this.usedElement = document.getElementById('ram_used');
        this.totalElement = document.getElementById('ram_total');
    }
}
```

### Properties

| Property | Type | Description |
|----------|------|-------------|
| `fillElement` | HTMLElement | Progress bar fill |
| `usedElement` | HTMLElement | Used memory display |
| `totalElement` | HTMLElement | Total memory display |

### Methods

#### `init()`
**Purpose:** Starts memory monitoring  
**Returns:** void  
**Process:**
1. Call `update()` immediately
2. Set interval to call `update()` every 2000ms

#### `async update()`
**Purpose:** Updates memory display  
**Returns:** Promise<void>  
**Algorithm:**
```javascript
if (performance.memory available):
    used = performance.memory.usedJSHeapSize / 1024³
    total = performance.memory.jsHeapSizeLimit / 1024³
else:
    used = random(2-6) // Simulated
    total = 8 // Default

percentage = (used / total) * 100

update DOM:
    fillElement.width = percentage%
    usedElement.text = used GB
    totalElement.text = total GB
```

### Data Sources

**Primary:** `performance.memory` (Chrome only)
- `usedJSHeapSize` - Used heap memory
- `jsHeapSizeLimit` - Total heap limit

**Fallback:** Simulated values
- Used: Random 2-6 GB
- Total: 8 GB fixed

### Display Format
"2.45 GB / 8.00 GB"

### Update Frequency
2 seconds (2000ms)

### DOM Dependencies
- `#ram_fill` - Progress bar fill
- `#ram_used` - Used memory text
- `#ram_total` - Total memory text

---

## 📁 FilesystemModule Component

### Purpose
Tabbed file browser with FILES, EMPLOYEE PORTAL, and AI CHAT.

### Location
`platform.js`, lines 226-419

### Constructor
```javascript
class FilesystemModule {
    constructor() {
        this.tabButtons = document.querySelectorAll('.fs_tab');
        this.contentArea = document.getElementById('fs_content_area');
        this.currentTab = 'files';
    }
}
```

### Properties

| Property | Type | Description |
|----------|------|-------------|
| `tabButtons` | NodeList | All tab buttons |
| `contentArea` | HTMLElement | Content container |
| `currentTab` | string | Active tab name |

### Methods

#### `init()`
**Purpose:** Initialize filesystem tabs  
**Returns:** void  
**Process:**
1. Setup click handlers for all tabs
2. Load initial tab (FILES)

#### `switchTab(tabName)`
**Purpose:** Switch between tabs  
**Parameters:** tabName (string) - 'files', 'employee', or 'chat'  
**Returns:** void  
**Algorithm:**
```javascript
update tab button states
set currentTab = tabName

switch (tabName):
    case 'files': loadFiles()
    case 'employee': loadEmployeePortal()
    case 'chat': loadAIChat()
```

---

### FILES Tab

#### `async loadFiles()`
**Purpose:** Load and display file list  
**Returns:** Promise<void>  
**Process:**
```javascript
try:
    fetch from API_BASE_URL/files
    parse JSON response
    
    if no 'Noodles.txt':
        add Noodles.txt to start of list
    
    renderFiles(files)
catch:
    render fallback files
```

#### `renderFiles(files)`
**Purpose:** Render file list HTML  
**Parameters:** files (Array<Object>)  
**Returns:** void  
**HTML Template:**
```html
<div class="file_item" data-filename="..." data-special="...">
    <div class="file_icon">📄</div>
    <div class="file_name">filename.txt</div>
    <div class="file_size">1.2 KB</div>
</div>
```

#### `getFileIcon(type)`
**Purpose:** Get emoji icon for file type  
**Parameters:** type (string)  
**Returns:** string (emoji)  
**Mapping:**
```javascript
{
    'text': '📄',
    'pdf': '📕',
    'markdown': '📝',
    'json': '📊',
    'image': '🖼️',
    'video': '🎬',
    'audio': '🎵'
}
```

#### `openFile(filename)`
**Purpose:** Open file viewer (placeholder)  
**Parameters:** filename (string)  
**Returns:** void  
**Current:** Shows alert, needs implementation

#### `openAIChatTab()`
**Purpose:** Creates and switches to AI CHAT tab  
**Returns:** void  
**Process:**
1. Check if chat tab exists
2. If not, create new tab button
3. Switch to chat tab

#### API Endpoint
`GET /api/files`

**Response Format:**
```json
[
    {
        "name": "challenge.pdf",
        "size": "245 KB",
        "type": "pdf"
    }
]
```

---

### EMPLOYEE PORTAL Tab

#### `loadEmployeePortal()`
**Purpose:** Display login form  
**Returns:** void  
**HTML Output:**
```html
<div style="...">
    <h3>EMPLOYEE PORTAL</h3>
    <p>Authentication required</p>
    <input type="text" placeholder="Employee ID">
    <input type="password" placeholder="Password">
    <button>LOGIN</button>
</div>
```

**Integration:** Ready for backend authentication

---

### AI CHAT Tab

#### `loadAIChat()`
**Purpose:** Display chat interface  
**Returns:** void  
**HTML Output:**
```html
<div class="chat_container">
    <div class="chat_messages" id="chat_messages">
        <div class="chat_message ai">Hello! ...</div>
    </div>
    <div class="chat_input_area">
        <input class="chat_input" id="chat_input">
        <button class="chat_send" id="chat_send">SEND</button>
    </div>
</div>
```

**Event Handlers:**
- Send button click → `sendMessage()`
- Input Enter key → `sendMessage()`

#### `addChatMessage(text, sender)`
**Purpose:** Add message to chat  
**Parameters:**
- text (string) - Message content
- sender (string) - 'user' or 'ai'  
**Returns:** void  
**Process:**
1. Create message div
2. Apply appropriate class
3. Add to messages container
4. Scroll to bottom

#### API Endpoint
`POST /api/chat`

**Request:**
```json
{
    "message": "User message"
}
```

**Response:**
```json
{
    "response": "AI response",
    "timestamp": "2025-11-13T12:00:00Z"
}
```

### DOM Dependencies
- `.fs_tab` - Tab buttons
- `#fs_content_area` - Content area
- `#fs_tabs` - Tab container

---

## 🔧 ToolsModule Component

### Purpose
Display and execute CTF security tools.

### Location
`platform.js`, lines 421-560

### Constructor
```javascript
class ToolsModule {
    constructor() {
        this.container = document.getElementById('tools_list_container');
        this.modal = null;
    }
}
```

### Properties

| Property | Type | Description |
|----------|------|-------------|
| `container` | HTMLElement | Tools list container |
| `modal` | HTMLElement | Modal dialog element |
| `tools` | Array<Object> | Loaded tools |

### Methods

#### `async init()`
**Purpose:** Initialize tools panel  
**Returns:** Promise<void>  
**Process:**
1. Load tools from API
2. Create modal element

#### `async loadTools()`
**Purpose:** Fetch and render tools  
**Returns:** Promise<void>  
**Algorithm:**
```javascript
try:
    fetch from API_BASE_URL/tools
    parse JSON
    renderTools(tools)
catch:
    render fallback tools
```

#### `renderTools(tools)`
**Purpose:** Display tools in list  
**Parameters:** tools (Array<Object>)  
**Returns:** void  
**HTML Template:**
```html
<div class="tool_item" data-tool-index="0">
    <div class="tool_name">Port Scanner</div>
    <div class="tool_description">Scan network ports...</div>
</div>
```

#### `createModal()`
**Purpose:** Create modal dialog element  
**Returns:** void  
**Process:**
1. Create modal div
2. Add to document body
3. Setup click-outside-to-close

#### `openToolModal(tool)`
**Purpose:** Display tool execution modal  
**Parameters:** tool (Object)  
**Returns:** void  
**Modal Structure:**
```html
<div class="modal active">
    <div class="modal_content">
        <div class="modal_header">Tool Name</div>
        <div class="modal_body">
            <p>Description</p>
            <!-- Dynamic arguments -->
            <label>argument_name:</label>
            <input type="text" name="...">
        </div>
        <div class="modal_footer">
            <button>CANCEL</button>
            <button class="primary">EXECUTE</button>
        </div>
    </div>
</div>
```

#### `closeModal()`
**Purpose:** Hide modal dialog  
**Returns:** void

#### `executeTool(toolName)`
**Purpose:** Execute tool with arguments  
**Parameters:** toolName (string)  
**Returns:** void  
**Process:**
1. Collect all argument values
2. Package as object
3. POST to `/api/tools/execute`
4. Display results
5. Close modal

### Tool Structure

```javascript
{
    name: "Port Scanner",
    description: "Scan network ports for open services",
    arguments: [
        {
            name: "target",
            type: "text",
            placeholder: "IP or hostname"
        },
        {
            name: "wordlist",
            type: "file",
            accept: ".txt"
        }
    ]
}
```

### Argument Types

**text:**
```html
<input type="text" class="arg_input" 
       name="target" 
       placeholder="IP or hostname">
```

**file:**
```html
<input type="file" class="arg_input" 
       name="wordlist" 
       accept=".txt">
```

### API Endpoints

**GET /api/tools**
```json
[
    {
        "name": "Tool Name",
        "description": "...",
        "arguments": [...]
    }
]
```

**POST /api/tools/execute**
```json
{
    "toolName": "Port Scanner",
    "arguments": {
        "target": "192.168.1.1",
        "ports": "1-1000"
    }
}
```

### DOM Dependencies
- `#tools_list_container` - Tools list
- `#tool_modal` - Modal dialog

---

## ⌨️ KeyboardModule Component

### Purpose
Visual keyboard with real-time keystroke feedback.

### Location
`platform.js`, lines 562-662

### Constructor
```javascript
class KeyboardModule {
    constructor() {
        this.container = document.getElementById('keyboard_container');
        this.pressedKeys = new Set();
    }
}
```

### Properties

| Property | Type | Description |
|----------|------|-------------|
| `container` | HTMLElement | Keyboard container |
| `pressedKeys` | Set<string> | Currently pressed keys |

### Methods

#### `init()`
**Purpose:** Initialize keyboard  
**Returns:** void  
**Process:**
1. Render keyboard layout
2. Setup event listeners

#### `renderKeyboard()`
**Purpose:** Generate keyboard HTML  
**Returns:** void  
**Layout:**
```javascript
[
    ['ESC', 'F1', 'F2', ..., 'F12'],
    ['`', '1', '2', ..., 'BACKSPACE'],
    ['TAB', 'Q', 'W', ..., '\\'],
    ['CAPS', 'A', 'S', ..., 'ENTER'],
    ['SHIFT', 'Z', 'X', ..., 'SHIFT'],
    ['CTRL', 'WIN', 'ALT', 'SPACE', 'ALT', 'WIN', 'MENU', 'CTRL']
]
```

**HTML Output:**
```html
<div class="keyboard_row">
    <div class="key" data-key="Q">Q</div>
    <div class="key wide" data-key="BACKSPACE">BACKSPACE</div>
    <div class="key wider" data-key="SPACE">SPACE</div>
</div>
```

#### `setupListeners()`
**Purpose:** Setup keyboard event handlers  
**Returns:** void  
**Events:**
- `keydown` → pressKey()
- `keyup` → releaseKey()

#### `normalizeKey(key)`
**Purpose:** Convert key name to display format  
**Parameters:** key (string) - event.key value  
**Returns:** string - normalized key name  
**Mapping:**
```javascript
{
    'Escape': 'ESC',
    'Backspace': 'BACKSPACE',
    'CapsLock': 'CAPS',
    'Control': 'CTRL',
    'Meta': 'WIN',
    'Alt': 'ALT',
    ' ': 'SPACE',
    'ContextMenu': 'MENU'
}
```

#### `pressKey(key)`
**Purpose:** Highlight pressed key  
**Parameters:** key (string)  
**Returns:** void  
**Process:**
```javascript
find element with data-key=key
if found and not already pressed:
    add 'pressed' class
    add to pressedKeys set
```

#### `releaseKey(key)`
**Purpose:** Remove key highlight  
**Parameters:** key (string)  
**Returns:** void  
**Process:**
```javascript
find element with data-key=key
if found:
    remove 'pressed' class
    remove from pressedKeys set
```

### Key Sizes

| Class | Min Width | Keys |
|-------|-----------|------|
| Normal | 40px | Letters, numbers |
| `.wide` | 80px | Tab, Caps, Backspace, Enter, Shift |
| `.wider` | 120px | Space bar |

### DOM Dependencies
- `#keyboard_container` - Main container
- `.keyboard_row` - Row containers (generated)
- `.key` - Individual keys (generated)

---

## 🎮 CTFPlatform (Main Controller)

### Purpose
Orchestrates all components and manages initialization.

### Location
`platform.js`, lines 664-689

### Constructor
```javascript
class CTFPlatform {
    constructor() {
        this.bootSequence = new BootSequence();
        this.clock = new ClockModule();
        this.sysInfo = new SystemInfoModule();
        this.cpu = new CPUModule();
        this.ram = new RAMModule();
        this.filesystem = new FilesystemModule();
        this.tools = new ToolsModule();
        this.keyboard = new KeyboardModule();
    }
}
```

### Methods

#### `async init()`
**Purpose:** Initialize entire platform  
**Returns:** Promise<void>  
**Sequence:**
```javascript
1. await bootSequence.start()
2. clock.init()
3. sysInfo.init()
4. cpu.init()
5. ram.init()
6. filesystem.init()
7. tools.init()
8. keyboard.init()
9. window.toolsModule = tools
```

### Global State

```javascript
const state = {
    currentFSTab: 'files',
    files: [],
    tools: [],
    chatMessages: [],
    cpuHistory: [],
    activeTab: null
};
```

### Initialization Trigger

```javascript
document.addEventListener('DOMContentLoaded', () => {
    const platform = new CTFPlatform();
    platform.init();
});
```

---

## 🔗 Component Dependencies

```
index.html (DOM structure)
    ↓
platform.js (All components)
    ↓
styles.css (Styling)
    ↓
API Server (Data)
```

---

**Component Documentation Version:** 1.0.0  
**Last Updated:** November 13, 2025
