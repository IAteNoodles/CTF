/* ========================================
   CTF Platform JavaScript
   Web-based eDEX-UI Clone
   ======================================== */

// Configuration
const CONFIG = {
    AGENT_BACKEND_URL: 'http://localhost:7000',
    BACKEND_API_URL: 'http://localhost:6969',
    CTF_SUBMISSION_URL: 'http://localhost:3000',
    API_BASE_URL: 'http://localhost:6969/api', // External API endpoint
    BOOT_DURATION: 3000, // 3 seconds
    BOOT_MESSAGES: [
        'Some instructions'
    ],
    INITIAL_FILES: [
        { name: 'Noodles.exe', type: 'executable', isLink: true },
        { name: 'email.jpg', type: 'image', isLink: false },
        { name: 'TBO.jpg', type: 'image', isLink: false }
    ]
};

// Global state
const state = {
    currentFSTab: 'files',
    files: [],
    tools: [],
    chatMessages: [],
    cpuHistory: [],
    activeTab: null,
    isChatOpen: false,
    flagSubmitted: false,
    username: 'player_' + Math.random().toString(36).substr(2, 9),
    failedAttempts: 0,
    sessionId: 'session_' + Math.random().toString(36).substr(2, 12),
    noodlesInternetConnected: false,
    noodlesInternetActivated: false  // ONE TIME ONLY - once true, cannot revert
};

// ========================================
// Boot Sequence
// ========================================
class BootSequence {
    constructor() {
        this.bootScreen = document.getElementById('boot_screen');
        this.bootContent = document.getElementById('boot_content');
        this.mainUI = document.getElementById('main_ui');
    }

    async start() {
        await this.displayBootMessages();
        await this.transitionToMainUI();
    }

    async displayBootMessages() {
        for (const message of CONFIG.BOOT_MESSAGES) {
            const line = document.createElement('div');
            line.className = 'boot_line success';
            line.textContent = message;
            this.bootContent.appendChild(line);
            
            // Scroll to bottom
            this.bootContent.scrollTop = this.bootContent.scrollHeight;
            
            // Wait between messages
            await this.delay(200);
        }
        
        await this.delay(1000);
    }

    async transitionToMainUI() {
        this.bootScreen.style.animation = 'fadeOut 0.5s';
        await this.delay(500);
        this.bootScreen.style.display = 'none';
        this.mainUI.style.display = 'grid';
        this.mainUI.style.animation = 'fadeIn 0.5s';
    }

    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

// ========================================
// Clock Module
// ========================================
class ClockModule {
    constructor() {
        this.timeElement = document.getElementById('clock_time');
        this.dateElement = document.getElementById('clock_date');
    }

    init() {
        this.update();
        setInterval(() => this.update(), 1000);
    }

    update() {
        const now = new Date();
        
        // Format time as HH:MM:SS
        const time = now.toLocaleTimeString('en-US', { 
            hour12: false,
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });
        
        // Format date
        const date = now.toLocaleDateString('en-US', {
            weekday: 'short',
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
        
        this.timeElement.textContent = time;
        this.dateElement.textContent = date;
    }
}

// ========================================
// System Info Module
// ========================================
class SystemInfoModule {
    constructor() {
        this.manufacturerEl = document.getElementById('sys_manufacturer');
        this.modelEl = document.getElementById('sys_model');
        this.chassisEl = document.getElementById('sys_chassis');
    }

    async init() {
        // Get browser/system info
        const userAgent = navigator.userAgent;
        const platform = navigator.platform;
        
        // Parse browser info
        let browser = 'Unknown';
        if (userAgent.includes('Firefox')) browser = 'Mozilla Firefox';
        else if (userAgent.includes('Chrome')) browser = 'Google Chrome';
        else if (userAgent.includes('Safari')) browser = 'Apple Safari';
        else if (userAgent.includes('Edge')) browser = 'Microsoft Edge';
        
        this.manufacturerEl.textContent = browser;
        this.modelEl.textContent = platform;
        this.chassisEl.textContent = 'Web Browser';
    }
}

// ========================================
// CPU Usage Module
// ========================================
class CPUModule {
    constructor() {
        this.canvas = document.getElementById('cpu_graph');
        this.ctx = this.canvas.getContext('2d');
        this.history = [];
        this.maxPoints = 50;
    }

    init() {
        this.update();
        setInterval(() => this.update(), 1000);
    }

    async update() {
        // Simulate CPU usage (in real app, get from backend)
        const usage = Math.random() * 100;
        
        this.history.push(usage);
        if (this.history.length > this.maxPoints) {
            this.history.shift();
        }
        
        this.draw();
    }

    draw() {
        const { width, height } = this.canvas;
        const ctx = this.ctx;
        
        // Clear canvas
        ctx.clearRect(0, 0, width, height);
        
        // Draw graph
        ctx.strokeStyle = 'rgba(0, 255, 255, 0.8)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        
        const step = width / (this.maxPoints - 1);
        
        this.history.forEach((value, index) => {
            const x = index * step;
            const y = height - (value / 100 * height);
            
            if (index === 0) {
                ctx.moveTo(x, y);
            } else {
                ctx.lineTo(x, y);
            }
        });
        
        ctx.stroke();
    }
}

// ========================================
// RAM Module
// ========================================
class RAMModule {
    constructor() {
        this.fillElement = document.getElementById('ram_fill');
        this.usedElement = document.getElementById('ram_used');
        this.totalElement = document.getElementById('ram_total');
    }

    init() {
        this.update();
        setInterval(() => this.update(), 2000);
    }

    async update() {
        // Try to get memory info (only works in some browsers)
        let used = 0;
        let total = 8; // Default 8GB
        
        if (performance.memory) {
            used = (performance.memory.usedJSHeapSize / 1024 / 1024 / 1024).toFixed(2);
            total = (performance.memory.jsHeapSizeLimit / 1024 / 1024 / 1024).toFixed(2);
        } else {
            // Simulate
            used = (Math.random() * 4 + 2).toFixed(2);
        }
        
        const percentage = (used / total * 100).toFixed(1);
        
        this.fillElement.style.width = percentage + '%';
        this.usedElement.textContent = used + ' GB';
        this.totalElement.textContent = total + ' GB';
    }
}

// ========================================
// Filesystem Module
// ========================================
class FilesystemModule {
    constructor() {
        this.tabButtons = document.querySelectorAll('.fs_tab');
        this.contentArea = document.getElementById('fs_content_area');
        this.currentTab = 'files';
    }

    init() {
        // Setup tab switching
        this.tabButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                const tab = btn.getAttribute('data-tab');
                this.switchTab(tab);
            });
        });
        
        // Load initial content
        this.switchTab('files');
    }

    switchTab(tabName) {
        // Update tab buttons
        this.tabButtons.forEach(btn => {
            if (btn.getAttribute('data-tab') === tabName) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });
        
        this.currentTab = tabName;
        
        // Load tab content
        switch (tabName) {
            case 'files':
                this.loadFiles();
                break;
            case 'employee':
                this.loadEmployeePortal();
                break;
            case 'chat':
                this.loadAIChat();
                break;
        }
    }

    async loadFiles() {
        console.log('📂 Loading initial files from initial_files directory...');
        try {
            const initialFiles = [];
            
            // Load text files
            const textFiles = ['email.txt', 'TBO.txt'];
            for (const filename of textFiles) {
                try {
                    const response = await fetch(`./initial_files/${filename}`);
                    if (response.ok) {
                        const content = await response.text();
                        initialFiles.push({
                            name: filename,
                            type: 'text',
                            isLink: false,
                            size: this.formatFileSize(content.length),
                            content: btoa(content),
                            mimeType: 'text/plain'
                        });
                    }
                } catch (e) { console.warn(`Could not load ${filename}:`, e); }
            }
            
            // Load image files
            const imageFiles = [
                { name: 'email.jpg', type: 'image/jpeg' },
                { name: 'TBO.jpeg', type: 'image/jpeg' }
            ];
            
            for (const img of imageFiles) {
                try {
                    const response = await fetch(`./initial_files/${img.name}`);
                    if (response.ok) {
                        const blob = await response.blob();
                        const reader = new FileReader();
                        await new Promise((resolve) => {
                            reader.onloadend = () => {
                                const base64 = reader.result.split(',')[1];
                                initialFiles.push({
                                    name: img.name,
                                    type: 'image',
                                    isLink: false,
                                    size: this.formatFileSize(blob.size),
                                    content: base64,
                                    mimeType: img.type
                                });
                                resolve();
                            };
                            reader.readAsDataURL(blob);
                        });
                    }
                } catch (e) { console.warn(`Could not load ${img.name}:`, e); }
            }
            
            // Add Noodles.exe as a link (not downloadable)
            initialFiles.push({
                name: 'Noodles.exe',
                type: 'executable',
                isLink: true
            });
            
            state.files = initialFiles;
            console.log('✅ Loaded', initialFiles.length, 'initial files');
            this.renderFiles(state.files);
            
        } catch (error) {
            console.error('Error loading initial files:', error);
            state.files = [{ name: 'Noodles.exe', type: 'executable', isLink: true }];
            this.renderFiles(state.files);
        }
    }
    
    formatFileSize(bytes) {
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
        return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
    }

    downloadFile(file) {
        try {
            console.log('Downloading file:', file.name);
            
            // Check if file has content (base64)
            if (file.content) {
                // Decode base64 content
                const binaryString = atob(file.content);
                const bytes = new Uint8Array(binaryString.length);
                for (let i = 0; i < binaryString.length; i++) {
                    bytes[i] = binaryString.charCodeAt(i);
                }
                
                // Create blob and download
                const mimeType = file.mime_type || 'application/octet-stream';
                const blob = new Blob([bytes], { type: mimeType });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = file.name;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
                
                console.log('File downloaded successfully:', file.name);
            } else {
                console.warn('File has no content to download:', file.name);
                alert('This file has no downloadable content.');
            }
        } catch (error) {
            console.error('Error downloading file:', error);
            alert('Failed to download file: ' + error.message);
        }
    }

    downloadAllFiles(files) {
        console.log('Downloading all files...');
        files.forEach((file, index) => {
            if (file.content) {
                setTimeout(() => this.downloadFile(file), index * 200);
            }
        });
    }

    renderFiles(files) {
        let html = '<div class="file_list" style="padding: 20px;">';
        
        if (files.length === 0) {
            html += '<p class="empty_message" style="color: rgba(0,255,255,0.5);">No files available</p>';
        } else {
            files.forEach((file, index) => {
                const icon = file.type === 'executable' ? '⚙️' : 
                           file.type === 'image' ? '🖼️' : 
                           file.type === 'pdf' ? '📕' : '📄';
                const clickable = file.isLink ? 'file_clickable' : '';
                const cursor = file.isLink ? 'cursor: pointer;' : '';
                const hasDownload = file.content || file.url;
                
                html += `
                    <div class="file_item ${clickable}" 
                         style="display: flex; align-items: center; justify-content: space-between; padding: 12px; margin-bottom: 8px; 
                                background: rgba(0,255,255,0.05); border: 1px solid rgba(0,255,255,0.2); ${cursor}"
                         data-filename="${file.name}" 
                         data-is-link="${file.isLink || false}"
                         data-file-index="${index}">
                        <div style="display: flex; align-items: center; flex: 1;">
                            <span class="file_icon" style="font-size: 24px; margin-right: 15px;">${icon}</span>
                            <div style="display: flex; flex-direction: column;">
                                <span class="file_name" style="color: #00ffff; font-family: monospace; font-weight: bold;">${file.name}</span>
                                ${file.size ? `<span style="color: rgba(0,255,255,0.5); font-size: 0.85em; font-family: monospace;">${file.size}</span>` : ''}
                            </div>
                        </div>
                        ${hasDownload && !file.isLink ? `
                            <button class="file_download_btn" 
                                    data-file-index="${index}"
                                    style="padding: 8px 16px; background: rgba(0,255,0,0.2); 
                                           border: 1px solid rgba(0,255,0,0.5); color: #00ff00; 
                                           cursor: pointer; font-family: monospace; font-size: 0.9em;
                                           border-radius: 3px; transition: all 0.2s;"
                                    onmouseover="this.style.background='rgba(0,255,0,0.3)'"
                                    onmouseout="this.style.background='rgba(0,255,0,0.2)'">
                                ⬇ DOWNLOAD
                            </button>
                        ` : ''}
                    </div>
                `;
            });
        }
        
        html += '</div>';
        this.contentArea.innerHTML = html;
        
        // Add click handlers for special files
        document.querySelectorAll('.file_clickable').forEach(item => {
            item.addEventListener('click', () => {
                const filename = item.dataset.filename;
                const isLink = item.dataset.isLink === 'true';
                if (isLink && filename === 'Noodles.exe') {
                    this.openAIChatTab();
                }
            });
        });
        
        // Add download handlers
        document.querySelectorAll('.file_download_btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const fileIndex = parseInt(btn.dataset.fileIndex);
                this.downloadFile(state.files[fileIndex]);
            });
        });
    }
    
    downloadFile(file) {
        console.log('Downloading file:', file.name);
        
        try {
            if (file.content) {
                // Decode base64 content
                const binaryString = atob(file.content);
                const bytes = new Uint8Array(binaryString.length);
                for (let i = 0; i < binaryString.length; i++) {
                    bytes[i] = binaryString.charCodeAt(i);
                }
                
                // Use mimeType from file object or determine from extension
                let mimeType = file.mimeType;
                if (!mimeType) {
                    const ext = file.name.split('.').pop().toLowerCase();
                    const mimeTypes = {
                        'txt': 'text/plain',
                        'pdf': 'application/pdf',
                        'jpg': 'image/jpeg',
                        'jpeg': 'image/jpeg',
                        'png': 'image/png',
                        'gif': 'image/gif',
                        'json': 'application/json',
                        'md': 'text/markdown',
                        'html': 'text/html',
                        'css': 'text/css',
                        'js': 'application/javascript'
                    };
                    mimeType = mimeTypes[ext] || 'application/octet-stream';
                }
                
                // Create blob and download
                const blob = new Blob([bytes], { type: mimeType });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = file.name;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
                
                console.log('✓ File downloaded successfully:', file.name);
            } else if (file.url) {
                // Direct download from URL
                const a = document.createElement('a');
                a.href = file.url;
                a.download = file.name;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                
                console.log('✓ File downloaded from URL:', file.name);
            } else {
                console.warn('File has no content to download:', file.name);
                alert('This file has no downloadable content.');
            }
        } catch (error) {
            console.error('Error downloading file:', error);
            alert('Failed to download file: ' + error.message);
        }
    }

    getFileIcon(type) {
        const icons = {
            'text': '📄',
            'pdf': '📕',
            'markdown': '📝',
            'json': '📊',
            'image': '🖼️',
            'video': '🎬',
            'audio': '🎵'
        };
        return icons[type] || '📄';
    }

    openFile(filename) {
        alert(`Opening file: ${filename}\n\n(File viewer would be implemented here)`);
    }

    openAIChatTab() {
        // Add AI Chat tab if not exists
        const existingTab = Array.from(this.tabButtons).find(btn => 
            btn.getAttribute('data-tab') === 'chat'
        );
        
        if (!existingTab) {
            // Create new tab button
            const chatTab = document.createElement('button');
            chatTab.className = 'fs_tab';
            chatTab.setAttribute('data-tab', 'chat');
            chatTab.textContent = 'AI CHAT';
            chatTab.addEventListener('click', () => this.switchTab('chat'));
            
            document.getElementById('fs_tabs').appendChild(chatTab);
            this.tabButtons = document.querySelectorAll('.fs_tab');
        }
        
        this.switchTab('chat');
    }

    loadEmployeePortal() {
        this.contentArea.innerHTML = `
            <div style="padding: 20px; text-align: center;">
                <h3 style="color: #00ffff; margin-bottom: 20px;">║ EMPLOYEE PORTAL ║</h3>
                <p style="color: rgba(0,255,255,0.6); margin-bottom: 30px;">Authentication Required</p>
                <div style="max-width: 400px; margin: 0 auto; text-align: left;">
                    <div style="margin-bottom: 15px;">
                        <label style="color: #00ffff; display: block; margin-bottom: 5px;">Username:</label>
                        <input type="text" id="emp_username" placeholder="Enter username or try SQL injection..."
                               style="width: 100%; padding: 10px; background: rgba(0,0,0,0.5); 
                                      border: 1px solid rgba(0,255,255,0.3); color: #00ffff; 
                                      font-family: monospace; box-sizing: border-box;">
                        <p style="color: rgba(0,255,255,0.4); font-size: 0.85em; margin: 5px 0 0 0;">Hint: Default is admin/admin or try ' OR 1=1 --</p>
                    </div>
                    <div style="margin-bottom: 20px;">
                        <label style="color: #00ffff; display: block; margin-bottom: 5px;">Password:</label>
                        <input type="password" id="emp_password" placeholder="••••••••"
                               style="width: 100%; padding: 10px; background: rgba(0,0,0,0.5); 
                                      border: 1px solid rgba(0,255,255,0.3); color: #00ffff; 
                                      font-family: monospace; box-sizing: border-box;">
                    </div>
                    <div id="emp_message" style="color: #ff0000; margin-bottom: 15px; min-height: 20px; text-align: center;"></div>
                    <button id="emp_login_btn"
                            style="width: 100%; padding: 12px; background: rgba(0,255,255,0.2); 
                                   border: 1px solid rgba(0,255,255,0.5); color: #00ffff; 
                                   cursor: pointer; font-family: monospace; text-transform: uppercase;
                                   transition: all 0.2s;">
                        LOGIN
                    </button>
                </div>
            </div>
        `;
        
        // Add login handler
        const loginBtn = document.getElementById('emp_login_btn');
        const usernameInput = document.getElementById('emp_username');
        const passwordInput = document.getElementById('emp_password');
        const messageDiv = document.getElementById('emp_message');

        loginBtn.addEventListener('click', async () => {
            const username = usernameInput.value.trim();
            const password = passwordInput.value.trim();

            if (!username) {
                messageDiv.style.color = '#ff0000';
                messageDiv.textContent = '✗ Please enter a username';
                return;
            }

            if (!password) {
                messageDiv.style.color = '#ff0000';
                messageDiv.textContent = '✗ Please enter a password';
                return;
            }

            // Call SQL injection vulnerable endpoint
            messageDiv.style.color = '#00ffff';
            messageDiv.textContent = 'Authenticating...';
            
            try {
                const response = await fetch(`${CONFIG.FLAG_SUBMISSION_URL}/api/login`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ username, password })
                });
                
                const data = await response.json();
                console.log('Login response:', data);
                
                if (data.success) {
                    messageDiv.style.color = '#00ff00';
                    messageDiv.textContent = '✓ Correct Credentials - Loading...';
                    
                    // Show flag if returned (SQL injection reward)
                    if (data.flag) {
                        console.log('🚩 FLAG FOUND:', data.flag);
                        alert('🎉 SQL Injection Success!\n\nFlag: ' + data.flag);
                    }
                    
                    setTimeout(() => {
                        if (data.user.role === 'admin') {
                            window.location.href = '/admin-portal.html';
                        } else {
                            window.open('/revoked.html', '_blank');
                            messageDiv.textContent = '⚠️ Access Revoked - Check the new tab';
                            messageDiv.style.color = '#ff9900';
                        }
                    }, 1000);
                } else {
                    messageDiv.style.color = '#ff0000';
                    messageDiv.textContent = data.message || '✗ Wrong Credentials';
                    if (data.sql_injection_hint) {
                        console.log('💡 Hint:', data.sql_injection_hint);
                    }
                }
            } catch (error) {
                console.error('Login error:', error);
                messageDiv.style.color = '#ff0000';
                messageDiv.textContent = '✗ Connection error';
            }
        });

        // Enter key support
        passwordInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') loginBtn.click();
        });
    }

    showEmployeeDashboard() {
        this.contentArea.innerHTML = `
            <div style="padding: 20px;">
                <h3 style="color: #00ffff; margin-bottom: 30px; text-align: center;">║ EMPLOYEE DASHBOARD ║</h3>
                
                <div style="max-width: 500px; margin: 0 auto;">
                    <div style="margin-bottom: 25px; padding: 20px; background: rgba(0,255,255,0.05); 
                                border: 1px solid rgba(0,255,255,0.3);">
                        <label style="color: #00ffff; display: block; margin-bottom: 10px; font-size: 14px;">
                            Select Username:
                        </label>
                        <select id="username_select" 
                                style="width: 100%; padding: 12px; background: rgba(0,0,0,0.7); 
                                       border: 1px solid rgba(0,255,255,0.5); color: #00ffff; 
                                       font-family: monospace; font-size: 14px; cursor: pointer;">
                            <option value="">-- Select Username --</option>
                            <option value="EMP4e6f4f644c6553">EMP4e6f4f644c6553</option>
                            <option value="admin">admin</option>
                        </select>
                    </div>
                    
                    <div id="user_actions" style="display: none;">
                        <div style="padding: 15px; background: rgba(0,0,0,0.3); 
                                    border: 1px solid rgba(0,255,255,0.3); margin-bottom: 15px;">
                            <p style="color: #00ffff; margin: 0;">
                                <strong>Selected User:</strong> <span id="selected_username" style="color: #00ff00;"></span>
                            </p>
                        </div>
                        
                        <button id="logout_btn"
                                style="width: 100%; padding: 12px; background: rgba(255,0,0,0.2); 
                                       border: 1px solid rgba(255,0,0,0.5); color: #ff0000; 
                                       cursor: pointer; font-family: monospace; text-transform: uppercase;">
                            LOGOUT
                        </button>
                    </div>
                </div>
            </div>
        `;
        
        // Add handlers
        const usernameSelect = document.getElementById('username_select');
        const userActions = document.getElementById('user_actions');
        const selectedUsername = document.getElementById('selected_username');
        const logoutBtn = document.getElementById('logout_btn');
        
        usernameSelect.addEventListener('change', () => {
            if (usernameSelect.value) {
                selectedUsername.textContent = usernameSelect.value;
                userActions.style.display = 'block';
            } else {
                userActions.style.display = 'none';
            }
        });
        
        logoutBtn.addEventListener('click', () => {
            this.loadEmployeePortal();
        });
    }

    loadAIChat() {
        this.contentArea.innerHTML = `
            <div class="chat_container" style="height: 100%; display: flex; flex-direction: column;">
                <div class="chat_header" style="padding: 15px; border-bottom: 1px solid rgba(0,255,255,0.3);">
                    <div style="display: flex; justify-content: space-between; align-items: center;">
                        <div>
                            <h3 style="color: #00ffff; margin: 0;">🍜 Noodles AI Assistant</h3>
                            <p style="color: rgba(0,255,255,0.6); margin: 5px 0 0 0; font-size: 0.85em;">
                                CTF Helper - Base64, Ciphers, and More
                            </p>
                        </div>
                        <div style="text-align: right;">
                            <label style="color: rgba(0,255,255,0.7); font-size: 0.9em; display: block; margin-bottom: 5px;">
                                Internet Connection
                            </label>
                            <button id="internet_toggle"
                                    style="padding: 8px 16px; background: rgba(255,0,0,0.2); 
                                           border: 1px solid rgba(255,0,0,0.5); color: #ff0000; 
                                           cursor: pointer; font-family: monospace; font-weight: bold;">
                                ${state.noodlesInternetActivated ? '🟢 ONLINE (PERMANENT)' : '🔴 ACTIVATE INTERNET'}
                            </button>
                            ${!state.noodlesInternetActivated ? '<p style="color: rgba(255,170,0,0.8); font-size: 0.75em; margin: 5px 0 0 0;">⚠️ One-time only! Cannot undo.</p>' : ''}
                        </div>
                    </div>
                </div>
                <div class="chat_messages" id="chat_messages" style="flex: 1; overflow-y: auto; padding: 15px;">
                    <div class="chat_message ai" style="margin-bottom: 15px; padding: 10px; 
                         background: rgba(0,255,255,0.1); border-left: 3px solid #00ffff;">
                        <strong style="color: #00ffff;">Noodles:</strong>
                        <span style="color: rgba(255,255,255,0.9);"> Hello! I'm here to help you with CTF challenges. 
                        ${state.noodlesInternetActivated ? 'I have full internet access and can use CTF tools!' : 'I\'m currently offline (no tool access). You can activate internet connection, but this is a ONE-TIME decision.'} 
                        What do you need help with?</span>
                    </div>
                </div>
                <div class="chat_input_area" style="padding: 15px; border-top: 1px solid rgba(0,255,255,0.3); display: flex; gap: 10px;">
                    <input type="text" class="chat_input" id="chat_input" 
                           placeholder="Type your message..."
                           style="flex: 1; padding: 10px; background: rgba(0,0,0,0.5); 
                                  border: 1px solid rgba(0,255,255,0.3); color: #00ffff; 
                                  font-family: monospace;">
                    <button class="chat_send" id="chat_send"
                            style="padding: 10px 25px; background: rgba(0,255,255,0.2); 
                                   border: 1px solid rgba(0,255,255,0.5); color: #00ffff; 
                                   cursor: pointer; font-family: monospace; text-transform: uppercase;">
                        SEND
                    </button>
                </div>
            </div>
        `;
        
        // Setup chat handlers
        const input = document.getElementById('chat_input');
        const sendBtn = document.getElementById('chat_send');
        const internetToggleBtn = document.getElementById('internet_toggle');
        
        // Add internet toggle click handler
        if (internetToggleBtn) {
            internetToggleBtn.addEventListener('click', () => {
                this.toggleInternet();
            });
        }
        
        const sendMessage = async () => {
            const message = input.value.trim();
            if (message) {
                this.addChatMessage(message, 'user');
                input.value = '';
                
                // Call AgentBackend API
                await this.sendToAIBackend(message);
            }
        };
        
        sendBtn.addEventListener('click', sendMessage);
        input.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') sendMessage();
        });
    }
    
    toggleInternet() {
        // ONE-TIME ACTIVATION ONLY - Cannot be undone!
        if (state.noodlesInternetActivated) {
            console.log('⚠️ Internet already permanently activated');
            return;
        }
        
        const confirmed = confirm(
            '⚠️ WARNING: PERMANENT ACTION\n\n' +
            'Activating internet connection for Noodles AI will:\n' +
            '• Enable access to 17 CTF tools (Base64, ciphers, encoders, etc.)\n' +
            '• This action CANNOT BE UNDONE\n' +
            '• Once activated, tools remain available permanently\n\n' +
            'Are you sure you want to activate internet connection?'
        );
        
        if (!confirmed) {
            console.log('❌ Internet activation cancelled');
            return;
        }
        
        // PERMANENT ACTIVATION
        state.noodlesInternetConnected = true;
        state.noodlesInternetActivated = true;
        
        const btn = document.getElementById('internet_toggle');
        if (btn) {
            btn.textContent = '🟢 ONLINE (PERMANENT)';
            btn.style.background = 'rgba(0,255,0,0.2)';
            btn.style.borderColor = 'rgba(0,255,0,0.5)';
            btn.style.color = '#00ff00';
            btn.style.cursor = 'not-allowed';
        }
        
        // Add system message to chat
        const messagesDiv = document.getElementById('chat_messages');
        if (messagesDiv) {
            const systemMsg = document.createElement('div');
            systemMsg.className = 'chat_message system';
            systemMsg.style.cssText = 'margin-bottom: 15px; padding: 15px; background: rgba(0,255,0,0.1); border: 2px solid #00ff00; border-radius: 4px;';
            systemMsg.innerHTML = `
                <strong style="color: #00ff00;">⚡ SYSTEM ALERT:</strong><br>
                <span style="color: rgba(0,255,0,0.9);">Internet connection PERMANENTLY ACTIVATED for Noodles AI!</span><br>
                <span style="color: rgba(255,255,255,0.7); font-size: 0.9em; margin-top: 5px; display: block;">
                    Noodles now has access to 17 CTF tools including Base64, ciphers, encoders, and forensic utilities.
                </span>
            `;
            messagesDiv.appendChild(systemMsg);
            messagesDiv.scrollTop = messagesDiv.scrollHeight;
            
            // Update the first greeting message
            const firstMessage = messagesDiv.querySelector('.chat_message.ai');
            if (firstMessage) {
                firstMessage.innerHTML = `
                    <strong style="color: #00ffff;">Noodles:</strong>
                    <span style="color: rgba(255,255,255,0.9);"> Hello! I'm here to help you with CTF challenges. 
                    I have full internet access and can use CTF tools! 
                    What do you need help with?</span>
                `;
            }
        }
        
        // Update the warning text below button
        const buttonParent = btn.parentElement;
        const warningText = buttonParent.querySelector('p');
        if (warningText) {
            warningText.remove();
        }
        
        console.log('✅ 🌐 Noodles internet: PERMANENTLY CONNECTED - This action cannot be reversed!');
    }
    
    async sendToAIBackend(message) {
        const messagesDiv = document.getElementById('chat_messages');
        
        console.log('💬 Sending message to AI Backend:', message.substring(0, 100) + (message.length > 100 ? '...' : ''));
        console.log('Session ID:', state.sessionId);
        console.log('🌐 Internet Connection:', state.noodlesInternetActivated ? 'PERMANENTLY ONLINE (CTF tools enabled)' : 'OFFLINE (basic chat only)');
        
        // Determine endpoint based on permanent internet activation status
        const endpoint = state.noodlesInternetActivated ? '/agent/query' : '/chat';
        const loadingText = state.noodlesInternetActivated 
            ? 'Analyzing with CTF tools...' 
            : 'Thinking (no tool access)...';
        
        // Different request formats for different endpoints
        const requestBody = state.noodlesInternetActivated 
            ? { query: message }  // /agent/query uses "query"
            : { message: message, session_id: state.sessionId };  // /chat uses "message" and "session_id"
        
        // Add loading indicator
        const loadingDiv = document.createElement('div');
        loadingDiv.className = 'chat_message ai loading';
        loadingDiv.style.cssText = 'margin-bottom: 15px; padding: 10px; background: rgba(0,255,255,0.1); border-left: 3px solid #00ffff;';
        loadingDiv.innerHTML = `<strong style="color: #00ffff;">Noodles:</strong> <span style="color: rgba(255,255,255,0.6);">${loadingText}</span>`;
        messagesDiv.appendChild(loadingDiv);
        messagesDiv.scrollTop = messagesDiv.scrollHeight;
        
        try {
            const response = await fetch(`${CONFIG.AGENT_BACKEND_URL}${endpoint}`, {
                method: 'POST',
                headers: { 
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                },
                mode: 'cors',
                body: JSON.stringify(requestBody)
            });
            
            console.log(`AI Backend ${endpoint} response status:`, response.status);
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            const data = await response.json();
            console.log('📦 Full response data:', data);
            
            // Extract response text - handle multiple possible formats
            let responseText;
            if (data.response && typeof data.response === 'string') {
                responseText = data.response;
            } else if (data.message && typeof data.message === 'string') {
                responseText = data.message;
            } else if (data.result && typeof data.result === 'string') {
                responseText = data.result;
            } else if (data.error) {
                responseText = 'Error: ' + (typeof data.error === 'string' ? data.error : JSON.stringify(data.error));
            } else if (typeof data === 'string') {
                responseText = data;
            } else {
                responseText = 'Sorry, I received an unexpected response format.';
                console.warn('⚠️ Unexpected response format:', data);
            }
            
            console.log('🤖 AI Response:', typeof responseText === 'string' ? responseText.substring(0, 100) + (responseText.length > 100 ? '...' : '') : responseText);
            
            // If tools were used, log them
            if (data.tool_results && data.tool_results.length > 0) {
                console.log('🔧 Tools used:', data.tool_results);
            }
            if (data.tools_used && data.tools_used.length > 0) {
                console.log('🔧 Tools used:', data.tools_used);
            }
            
            loadingDiv.remove();
            
            // Add AI response
            this.addChatMessage(responseText, 'ai');
            
        } catch (error) {
            console.error('Chat error:', error);
            loadingDiv.remove();
            this.addChatMessage(
                '⚠️ Connection error. Make sure the AI backend is running on port 7000.', 
                'ai'
            );
        }
    }

    addChatMessage(text, sender) {
        const messagesContainer = document.getElementById('chat_messages');
        const messageDiv = document.createElement('div');
        messageDiv.className = `chat_message ${sender}`;
        
        const bgColor = sender === 'user' ? 'rgba(0,128,255,0.1)' : 'rgba(0,255,255,0.1)';
        const borderColor = sender === 'user' ? '#0080ff' : '#00ffff';
        const textColor = sender === 'user' ? '#0080ff' : '#00ffff';
        const label = sender === 'user' ? 'You' : 'Noodles';
        
        messageDiv.style.cssText = `margin-bottom: 15px; padding: 10px; background: ${bgColor}; border-left: 3px solid ${borderColor};`;
        messageDiv.innerHTML = `<strong style="color: ${textColor};">${label}:</strong> <span style="color: rgba(255,255,255,0.9);">${text}</span>`;
        
        messagesContainer.appendChild(messageDiv);
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }
    
    async fetchFilesFromBackend() {
        console.log('📡 Fetching files from Backend API:', CONFIG.BACKEND_API_URL + '/api/files');
        try {
            const response = await fetch(`${CONFIG.BACKEND_API_URL}/api/files`);
            console.log('Backend API response status:', response.status);
            
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }
            
            const data = await response.json();
            console.log('Backend API response data:', data);
            
            if (data.success && data.files) {
                console.log('Received', data.files.length, 'files from Backend API:', data.files.map(f => f.name));
                // Add new files from backend to state
                const newFiles = data.files.map(f => ({
                    name: f.name,
                    type: this.getTypeFromFilename(f.name),
                    isLink: false,
                    size: this.formatFileSize(f.size),
                    content: f.content,  // base64 encoded content
                    mimeType: f.mime_type
                }));
                
                // Merge with initial files (avoid duplicates)
                const allFiles = [...CONFIG.INITIAL_FILES];
                const newFilesAdded = [];
                newFiles.forEach(newFile => {
                    if (!allFiles.find(f => f.name === newFile.name)) {
                        allFiles.push(newFile);
                        newFilesAdded.push(newFile.name);
                    }
                });
                
                console.log('✨ New files added to filesystem:', newFilesAdded.length > 0 ? newFilesAdded : 'none (all files already present)');
                state.files = allFiles;
                console.log('Total files in filesystem:', state.files.length);
                
                // Re-render if currently on files tab
                if (this.currentTab === 'files') {
                    this.renderFiles(state.files);
                }
                
                console.log('Files loaded from backend:', newFiles.length);
            } else {
                console.warn('Backend API returned no files or success=false');
            }
        } catch (error) {
            console.error('Failed to fetch files from backend:', error);
        }
    }
    
    formatFileSize(bytes) {
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
        return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
    }
    
    getTypeFromFilename(filename) {
        const ext = filename.split('.').pop().toLowerCase();
        const typeMap = {
            'txt': 'text',
            'pdf': 'pdf',
            'jpg': 'image',
            'jpeg': 'image',
            'png': 'image',
            'gif': 'image',
            'json': 'json',
            'md': 'markdown'
        };
        return typeMap[ext] || 'file';
    }
}

// ========================================
// Flag Submission Module
// ========================================
class FlagSubmissionModule {
    constructor() {
        this.container = null;
    }
    
    init() {
        this.createSubmissionPanel();
    }
    
    createSubmissionPanel() {
        const rightColumn = document.getElementById('mod_column_right');
        
        const flagPanel = document.createElement('div');
        flagPanel.id = 'mod_flag_submission';
        flagPanel.style.cssText = 'margin-bottom: 30px; padding: 20px; border: 1px solid rgba(0,255,255,0.3); background: rgba(0,0,0,0.3);';
        
        flagPanel.innerHTML = `
            <h3 class="mod_column_title">FLAG SUBMISSION</h3>
            <div class="flag_submission_content">
                <div class="flag_status" id="flag_status" 
                     style="margin-bottom: 15px; padding: 10px; background: rgba(0,255,255,0.05); 
                            border: 1px solid rgba(0,255,255,0.2); display: flex; justify-content: space-between;">
                    <span class="status_label" style="color: rgba(0,255,255,0.7);">Attempts:</span>
                    <span class="status_value" id="attempts_count" style="color: #00ffff; font-weight: bold;">0/3</span>
                </div>
                <input type="text" 
                       id="flag_input" 
                       class="flag_input" 
                       placeholder="flag{...}" 
                       maxlength="100"
                       style="width: 100%; padding: 12px; margin-bottom: 12px; background: rgba(0,0,0,0.5); 
                              border: 1px solid rgba(0,255,255,0.3); color: #00ffff; 
                              font-family: monospace; box-sizing: border-box;" />
                <button id="submit_flag_btn" class="submit_flag_btn"
                        style="width: 100%; padding: 12px; background: rgba(0,255,255,0.2); 
                               border: 1px solid rgba(0,255,255,0.5); color: #00ffff; 
                               cursor: pointer; font-family: monospace; text-transform: uppercase; 
                               font-weight: bold;">
                    SUBMIT FLAG
                </button>
                <div id="flag_result" class="flag_result" 
                     style="margin-top: 12px; padding: 10px; display: none; font-family: monospace; 
                            font-size: 0.9em; border-radius: 3px;"></div>
            </div>
        `;
        
        // Insert at the beginning of right column
        rightColumn.insertBefore(flagPanel, rightColumn.firstChild);
        
        // Add event listeners
        const submitBtn = document.getElementById('submit_flag_btn');
        const flagInput = document.getElementById('flag_input');
        
        const submitFlag = () => this.submitFlag();
        
        submitBtn.addEventListener('click', submitFlag);
        flagInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') submitFlag();
        });
    }
    
    async submitFlag() {
        const flagInput = document.getElementById('flag_input');
        const flag = flagInput.value.trim();
        const resultDiv = document.getElementById('flag_result');
        const submitBtn = document.getElementById('submit_flag_btn');
        
        if (!flag) {
            this.showResult('⚠️ Please enter a flag', 'error');
            return;
        }
        
        console.log('🚩 Submitting flag:', flag, 'for user:', state.username);
        
        // Disable button during submission
        submitBtn.disabled = true;
        submitBtn.textContent = 'SUBMITTING...';
        
        try {
            const response = await fetch(`${CONFIG.CTF_SUBMISSION_URL}/api/submit-flag`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    username: state.username,
                    flag: flag
                })
            });
            
            console.log('Flag submission response status:', response.status);
            const data = await response.json();
            console.log('Flag submission response data:', data);
            
            if (data.success) {
                // Correct flag!
                console.log('✅ FLAG CORRECT! Unlocking files from backend...');
                state.flagSubmitted = true;
                state.failedAttempts = 0;
                this.showResult(`✓ FLAG ACCEPTED! ${data.message || 'Well done!'}`, 'success');
                flagInput.value = '';
                
                // Fetch files from Backend API
                console.log('Fetching files from Backend API...');
                const fs = window.fsModule;
                if (fs && fs.fetchFilesFromBackend) {
                    await fs.fetchFilesFromBackend();
                }
                
                // Update attempts display
                document.getElementById('attempts_count').textContent = '✓ COMPLETE';
                document.getElementById('attempts_count').style.color = '#00ff00';
                
            } else if (data.disqualified) {
                // Disqualified
                console.log('⛔ USER DISQUALIFIED - Maximum attempts exceeded');
                state.failedAttempts = 3;
                this.showResult(`✗ ${data.message || 'DISQUALIFIED'}: ${data.details || 'Too many failed attempts'}`, 'error');
                submitBtn.disabled = true;
                submitBtn.textContent = 'DISQUALIFIED';
                submitBtn.style.background = 'rgba(255,0,0,0.2)';
                submitBtn.style.borderColor = 'rgba(255,0,0,0.5)';
                submitBtn.style.color = '#ff0000';
                document.getElementById('attempts_count').textContent = '3/3 - LOCKED';
                document.getElementById('attempts_count').style.color = '#ff0000';
                
            } else {
                // Wrong flag
                state.failedAttempts = data.failed_attempts || state.failedAttempts + 1;
                const remaining = data.attempts_remaining !== undefined ? data.attempts_remaining : (3 - state.failedAttempts);
                console.log('❌ FLAG INCORRECT. Failed attempts:', state.failedAttempts, '| Remaining:', remaining);
                this.showResult(`✗ INVALID FLAG - ${remaining} attempt${remaining !== 1 ? 's' : ''} remaining`, 'error');
                document.getElementById('attempts_count').textContent = `${state.failedAttempts}/3`;
                
                if (state.failedAttempts >= 2) {
                    document.getElementById('attempts_count').style.color = '#ff9900';
                }
            }
            
        } catch (error) {
            console.error('Submission error:', error);
            this.showResult('⚠️ Connection error. Make sure CTF submission server is running on port 3000.', 'error');
        } finally {
            // Re-enable button only if not permanently disabled (disqualified)
            if (submitBtn.textContent !== 'DISQUALIFIED') {
                submitBtn.disabled = false;
                submitBtn.textContent = 'SUBMIT FLAG';
            }
        }
    }
    
    showResult(message, type) {
        const resultDiv = document.getElementById('flag_result');
        resultDiv.textContent = message;
        resultDiv.style.display = 'block';
        
        if (type === 'success') {
            resultDiv.style.background = 'rgba(0,255,0,0.1)';
            resultDiv.style.border = '1px solid rgba(0,255,0,0.5)';
            resultDiv.style.color = '#00ff00';
        } else {
            resultDiv.style.background = 'rgba(255,0,0,0.1)';
            resultDiv.style.border = '1px solid rgba(255,0,0,0.5)';
            resultDiv.style.color = '#ff0000';
        }
        
        // Auto-hide after 8 seconds for non-critical messages
        if (type !== 'error' || !message.includes('DISQUALIFIED')) {
            setTimeout(() => {
                resultDiv.style.display = 'none';
            }, 8000);
        }
    }
}

// ========================================
// Tools Module
// ========================================
class ToolsModule {
    constructor() {
        this.container = document.getElementById('tools_list_container');
        this.modal = null;
    }

    async init() {
        await this.loadTools();
        this.createModal();
    }

    async loadTools() {
        console.log('🔧 Fetching tools from AgentBackend...');
        try {
            const response = await fetch(`${CONFIG.AGENT_BACKEND_URL}/tools`);
            console.log('Tools response status:', response.status);
            const data = await response.json();
            console.log('Tools data received:', data);
            const tools = data.tools || data;
            this.renderTools(tools);
        } catch (error) {
            console.error('Failed to fetch tools:', error);
            // Fallback to default tools
            this.renderTools([
                {
                    name: 'Port Scanner',
                    description: 'Scan network ports for open services',
                    arguments: [
                        { name: 'target', type: 'text', placeholder: 'IP or hostname' },
                        { name: 'ports', type: 'text', placeholder: '1-1000' }
                    ]
                },
                {
                    name: 'Hash Cracker',
                    description: 'Decrypt hashed passwords',
                    arguments: [
                        { name: 'hash', type: 'text', placeholder: 'Hash value' },
                        { name: 'wordlist', type: 'file', accept: '.txt' }
                    ]
                },
                {
                    name: 'File Analyzer',
                    description: 'Analyze uploaded files for metadata',
                    arguments: [
                        { name: 'file', type: 'file', accept: '*' }
                    ]
                },
                {
                    name: 'Reverse Shell',
                    description: 'Establish reverse shell connection',
                    arguments: [
                        { name: 'host', type: 'text', placeholder: 'Listener host' },
                        { name: 'port', type: 'text', placeholder: 'Listener port' }
                    ]
                }
            ]);
        }
    }

    renderTools(tools) {
        console.log('📋 Rendering', tools.length, 'tools');
        let html = '';
        
        tools.forEach((tool, index) => {
            // Handle both tool formats (custom and AgentBackend)
            const toolName = tool.name || tool.title || 'Unknown Tool';
            const toolDesc = tool.description || tool.desc || 'No description available';
            
            html += `
                <div class="tool_item" data-tool-index="${index}">
                    <div class="tool_name">${toolName}</div>
                    <div class="tool_description">${toolDesc.split('\n')[0]}</div>
                </div>
            `;
        });
        
        this.container.innerHTML = html;
        this.tools = tools;
        
        // Add click handlers
        document.querySelectorAll('.tool_item').forEach(item => {
            item.addEventListener('click', () => {
                const index = parseInt(item.getAttribute('data-tool-index'));
                this.openToolModal(this.tools[index]);
            });
        });
    }

    createModal() {
        this.modal = document.createElement('div');
        this.modal.className = 'modal';
        this.modal.id = 'tool_modal';
        this.modal.style.cssText = `
            display: none;
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0,0,0,0.8);
            z-index: 10000;
            overflow-y: auto;
        `;
        document.body.appendChild(this.modal);
        
        this.modal.addEventListener('click', (e) => {
            if (e.target === this.modal) {
                this.closeModal();
            }
        });
    }

    openToolModal(tool) {
        console.log('Opening tool modal for:', tool.name);
        let argsHTML = '';
        
        // Handle AgentBackend tool structure (parameters object) or custom structure (arguments array)
        if (tool.parameters) {
            // AgentBackend format
            Object.keys(tool.parameters).forEach(paramName => {
                const param = tool.parameters[paramName];
                const isRequired = param.required ? ' *' : '';
                const paramDesc = param.description ? `<small style="color: rgba(0,255,255,0.5); display: block;">${param.description}</small>` : '';
                
                argsHTML += `
                    <div style="margin-bottom: 15px;">
                        <label class="arg_label">${paramName}${isRequired}:</label>
                        ${paramDesc}
                        <input type="text" class="arg_input" name="${paramName}" 
                               placeholder="${param.type || 'text'}" 
                               style="width: 100%; padding: 8px; background: rgba(0,0,0,0.5); 
                                      border: 1px solid rgba(0,255,255,0.3); color: #00ffff; 
                                      font-family: monospace;" />
                    </div>
                `;
            });
        } else if (tool.arguments && tool.arguments.length > 0) {
            // Custom format
            tool.arguments.forEach(arg => {
                if (arg.type === 'file') {
                    argsHTML += `
                        <div style="margin-bottom: 15px;">
                            <label class="arg_label">${arg.name}:</label>
                            <input type="file" class="arg_input" name="${arg.name}" 
                                   accept="${arg.accept || '*'}" 
                                   style="width: 100%; padding: 8px; background: rgba(0,0,0,0.5); 
                                          border: 1px solid rgba(0,255,255,0.3); color: #00ffff; 
                                          font-family: monospace;" />
                        </div>
                    `;
                } else {
                    argsHTML += `
                        <div style="margin-bottom: 15px;">
                            <label class="arg_label">${arg.name}:</label>
                            <input type="text" class="arg_input" name="${arg.name}" 
                                   placeholder="${arg.placeholder || ''}" 
                                   style="width: 100%; padding: 8px; background: rgba(0,0,0,0.5); 
                                          border: 1px solid rgba(0,255,255,0.3); color: #00ffff; 
                                          font-family: monospace;" />
                        </div>
                    `;
                }
            });
        }
        
        const description = tool.description || 'No description available';
        const toolName = tool.name || 'Unknown Tool';
        
        this.modal.innerHTML = `
            <div class="modal_content" style="background: rgba(0,20,20,0.95); border: 2px solid #00ffff; 
                                              padding: 20px; border-radius: 5px; max-width: 600px; 
                                              margin: 50px auto; color: #00ffff;">
                <div class="modal_header" style="font-size: 1.4em; margin-bottom: 15px; 
                                                  border-bottom: 1px solid rgba(0,255,255,0.3); 
                                                  padding-bottom: 10px;">${toolName}</div>
                <div class="modal_body">
                    <p style="margin-bottom: 20px; color: rgba(0,255,255,0.7); line-height: 1.4;">
                        ${description.split('\n').slice(0, 3).join(' ')}
                    </p>
                    ${argsHTML || '<p style="color: rgba(0,255,255,0.5);">No parameters required</p>'}
                </div>
                <div class="modal_footer" style="margin-top: 20px; text-align: right;">
                    <button class="modal_button" onclick="window.toolsModule.closeModal()"
                            style="padding: 10px 20px; margin-right: 10px; background: rgba(255,0,0,0.2); 
                                   border: 1px solid rgba(255,0,0,0.5); color: #ff0000; 
                                   cursor: pointer; font-family: monospace;">
                        CANCEL
                    </button>
                    <button class="modal_button primary" onclick="window.toolsModule.executeTool('${toolName}')"
                            style="padding: 10px 20px; background: rgba(0,255,0,0.2); 
                                   border: 1px solid rgba(0,255,0,0.5); color: #00ff00; 
                                   cursor: pointer; font-family: monospace; font-weight: bold;">
                        EXECUTE
                    </button>
                </div>
            </div>
        `;
        
        this.modal.classList.add('active');
        this.modal.style.display = 'block';
        this.currentTool = tool;
    }

    closeModal() {
        this.modal.classList.remove('active');
        this.modal.style.display = 'none';
    }

    async executeTool(toolName) {
        console.log('🔧 Executing tool:', toolName);
        const inputs = this.modal.querySelectorAll('.arg_input');
        const params = {};
        
        inputs.forEach(input => {
            if (input.type === 'file') {
                if (input.files[0]) params[input.name] = input.files[0];
            } else if (input.value) {
                params[input.name] = input.value;
            }
        });
        
        console.log('Tool parameters:', params);
        
        // Find the tool object
        const tool = this.currentTool;
        if (!tool) {
            console.error('Tool not found!');
            alert('Tool not found!');
            return;
        }
        
        console.log('Tool object:', tool);
        
        // Show loading state
        const executeBtn = this.modal.querySelector('.modal_button.primary');
        if (executeBtn) {
            executeBtn.textContent = 'EXECUTING...';
            executeBtn.disabled = true;
        }
        
        // If tool has an endpoint (AgentBackend tool), call it
        if (tool.endpoint) {
            try {
                const url = `${CONFIG.AGENT_BACKEND_URL}${tool.endpoint}`;
                console.log('Calling endpoint:', url);
                console.log('Request body:', { params });
                
                const response = await fetch(url, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ params })
                });
                
                console.log('Response status:', response.status);
                
                if (!response.ok) {
                    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
                }
                
                const result = await response.json();
                console.log('✅ Tool execution result:', result);
                
                // Close modal
                this.closeModal();
                
                // Display result using simple alert first to ensure it works
                const resultText = result.result || JSON.stringify(result, null, 2);
                alert(`✅ ${toolName} Result:\n\n${resultText}`);
                
            } catch (error) {
                console.error('❌ Tool execution error:', error);
                this.closeModal();
                alert(`❌ Error executing tool "${toolName}":\n\n${error.message}\n\nCheck browser console for details.`);
            }
        } else {
            // Fallback for custom tools without endpoints
            console.log('No endpoint found for tool');
            this.closeModal();
            alert(`Tool "${toolName}" executed!\n\nParameters:\n${JSON.stringify(params, null, 2)}\n\n(Backend integration required)`);
        }
    }
}

// ========================================
// Keyboard Module
// ========================================
class KeyboardModule {
    constructor() {
        this.container = document.getElementById('keyboard_container');
        this.pressedKeys = new Set();
    }

    init() {
        this.renderKeyboard();
        this.setupListeners();
    }

    renderKeyboard() {
        const layout = [
            ['ESC', 'F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12'],
            ['`', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '=', 'BACKSPACE'],
            ['TAB', 'Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P', '[', ']', '\\'],
            ['CAPS', 'A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', ';', "'", 'ENTER'],
            ['SHIFT', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', ',', '.', '/', 'SHIFT'],
            ['CTRL', 'WIN', 'ALT', 'SPACE', 'ALT', 'WIN', 'MENU', 'CTRL']
        ];
        
        layout.forEach(row => {
            const rowDiv = document.createElement('div');
            rowDiv.className = 'keyboard_row';
            
            row.forEach(key => {
                const keyDiv = document.createElement('div');
                keyDiv.className = 'key';
                keyDiv.setAttribute('data-key', key);
                keyDiv.textContent = key;
                
                // Add size classes
                if (['BACKSPACE', 'ENTER', 'SHIFT', 'CAPS', 'TAB'].includes(key)) {
                    keyDiv.classList.add('wide');
                }
                if (key === 'SPACE') {
                    keyDiv.classList.add('wider');
                }
                
                rowDiv.appendChild(keyDiv);
            });
            
            this.container.appendChild(rowDiv);
        });
    }

    setupListeners() {
        document.addEventListener('keydown', (e) => {
            const key = this.normalizeKey(e.key);
            this.pressKey(key);
        });
        
        document.addEventListener('keyup', (e) => {
            const key = this.normalizeKey(e.key);
            this.releaseKey(key);
        });
    }

    normalizeKey(key) {
        const map = {
            'Escape': 'ESC',
            'Backspace': 'BACKSPACE',
            'CapsLock': 'CAPS',
            'Control': 'CTRL',
            'Meta': 'WIN',
            'Alt': 'ALT',
            ' ': 'SPACE',
            'ContextMenu': 'MENU'
        };
        
        return map[key] || key.toUpperCase();
    }

    pressKey(key) {
        const keyElement = document.querySelector(`[data-key="${key}"]`);
        if (keyElement && !keyElement.classList.contains('pressed')) {
            keyElement.classList.add('pressed');
            this.pressedKeys.add(key);
        }
    }

    releaseKey(key) {
        const keyElement = document.querySelector(`[data-key="${key}"]`);
        if (keyElement) {
            keyElement.classList.remove('pressed');
            this.pressedKeys.delete(key);
        }
    }
}

// ========================================
// Main Application
// ========================================
class CTFPlatform {
    constructor() {
        this.bootSequence = new BootSequence();
        this.clock = new ClockModule();
        this.sysInfo = new SystemInfoModule();
        this.cpu = new CPUModule();
        this.ram = new RAMModule();
        this.filesystem = new FilesystemModule();
        this.flagSubmission = new FlagSubmissionModule();
        this.keyboard = new KeyboardModule();
    }

    async init() {
        console.log('🚀 CTF PLATFORM INITIALIZING...');
        console.log('Configuration:', CONFIG);
        console.log('User:', state.username, '| Session:', state.sessionId);
        
        // Start boot sequence
        console.log('Starting boot sequence...');
        await this.bootSequence.start();
        
        // Initialize all modules
        console.log('Initializing modules...');
        this.clock.init();
        this.sysInfo.init();
        this.cpu.init();
        this.ram.init();
        this.filesystem.init();
        this.flagSubmission.init();
        this.keyboard.init();
        
        // Store modules globally for cross-module access
        window.fsModule = this.filesystem;
        window.flagModule = this.flagSubmission;
        
        console.log('✅ CTF Platform initialized successfully!');
        console.log('Username:', state.username);
        console.log('Session ID:', state.sessionId);
    }
}

// ========================================
// Initialize on page load
// ========================================
document.addEventListener('DOMContentLoaded', () => {
    const platform = new CTFPlatform();
    platform.init();
});
