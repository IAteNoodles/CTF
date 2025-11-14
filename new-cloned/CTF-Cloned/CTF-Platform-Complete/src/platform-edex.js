/**
 * eDEX-UI CTF Platform
 * Authentic eDEX-UI styling and functionality
 * Pure JavaScript implementation
 */

// Configuration
const CONFIG = {
    API_BASE_URL: 'http://localhost:6969/api',
    BOOT_DURATION: 2500,
    BOOT_MESSAGES: [
        '[ OK ] Started system initialization',
        '[ OK ] Loading kernel modules',
        '[ OK ] Mounting filesystems',
        '[ OK ] Starting network services',
        '[ OK ] Initializing CTF environment',
        '[ ** ] Loading challenge files...',
        '[ OK ] Starting interface modules',
        '[ OK ] Activating monitoring services',
        '[ OK ] eDEX-UI CTF Platform ready'
    ]
};

// ===== BOOT SEQUENCE =====
class BootSequence {
    constructor() {
        this.screen = document.getElementById('boot_screen');
        this.content = document.getElementById('boot_content');
    }

    async start() {
        this.screen.style.display = 'flex';
        
        for (let i = 0; i < CONFIG.BOOT_MESSAGES.length; i++) {
            await this.addLine(CONFIG.BOOT_MESSAGES[i], i * 200);
        }

        await this.wait(500);
        await this.fadeOut();
        this.showMainUI();
    }

    addLine(text, delay) {
        return new Promise(resolve => {
            setTimeout(() => {
                const line = document.createElement('div');
                line.className = text.includes('[ OK ]') ? 'boot-line ok' : 'boot-line info';
                line.textContent = text;
                line.style.animationDelay = '0s';
                this.content.appendChild(line);
                resolve();
            }, delay);
        });
    }

    wait(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    fadeOut() {
        return new Promise(resolve => {
            this.screen.classList.add('hidden');
            setTimeout(resolve, 500);
        });
    }

    showMainUI() {
        document.getElementById('main_ui').style.display = 'grid';
        document.querySelectorAll('.mod_column').forEach(col => {
            setTimeout(() => col.classList.add('activated'), 100);
        });
        document.getElementById('filesystem').classList.add('activated');
    }
}

// ===== CLOCK MODULE =====
class ClockModule {
    constructor() {
        this.timeElement = document.getElementById('clock_time');
        this.dateElement = document.getElementById('clock_date');
    }

    start() {
        this.update();
        setInterval(() => this.update(), 1000);
    }

    update() {
        const now = new Date();
        
        const time = now.toLocaleTimeString('en-US', { 
            hour12: false,
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });
        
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

// ===== SYSTEM INFO MODULE =====
class SystemInfoModule {
    constructor() {
        this.platformEl = document.getElementById('sys_platform');
        this.coresEl = document.getElementById('sys_cores');
        this.languageEl = document.getElementById('sys_language');
        this.onlineEl = document.getElementById('sys_online');
    }

    start() {
        this.platformEl.textContent = navigator.platform || 'Unknown';
        this.coresEl.textContent = navigator.hardwareConcurrency || 'Unknown';
        this.languageEl.textContent = navigator.language;
        this.onlineEl.textContent = navigator.onLine ? 'YES' : 'NO';
    }
}

// ===== CPU MODULE =====
class CPUModule {
    constructor() {
        this.canvas = document.getElementById('cpu_graph');
        this.ctx = this.canvas.getContext('2d');
        this.valueEl = document.getElementById('cpu_value');
        this.meterEl = document.getElementById('cpu_meter');
        this.history = new Array(60).fill(0);
        this.currentUsage = 0;
    }

    start() {
        this.draw();
        setInterval(() => this.update(), 2000);
    }

    update() {
        // Simulate CPU usage
        this.currentUsage = Math.random() * 40 + 20;
        this.history.push(this.currentUsage);
        this.history.shift();
        
        this.valueEl.textContent = this.currentUsage.toFixed(1) + '%';
        this.meterEl.style.width = this.currentUsage + '%';
        this.draw();
    }

    draw() {
        const { width, height } = this.canvas;
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
        this.ctx.fillRect(0, 0, width, height);

        this.ctx.beginPath();
        this.ctx.strokeStyle = `rgb(${getComputedStyle(document.documentElement).getPropertyValue('--color_r')}, ${getComputedStyle(document.documentElement).getPropertyValue('--color_g')}, ${getComputedStyle(document.documentElement).getPropertyValue('--color_b')})`;
        this.ctx.lineWidth = 2;

        this.history.forEach((value, index) => {
            const x = (index / this.history.length) * width;
            const y = height - (value / 100) * height;
            if (index === 0) {
                this.ctx.moveTo(x, y);
            } else {
                this.ctx.lineTo(x, y);
            }
        });

        this.ctx.stroke();
    }
}

// ===== RAM MODULE =====
class RAMModule {
    constructor() {
        this.usedEl = document.getElementById('ram_used');
        this.totalEl = document.getElementById('ram_total');
        this.meterEl = document.getElementById('ram_meter');
    }

    start() {
        setInterval(() => this.update(), 2000);
        this.update();
    }

    update() {
        if (performance.memory) {
            const used = performance.memory.usedJSHeapSize;
            const total = performance.memory.jsHeapSizeLimit;
            const percent = (used / total * 100).toFixed(1);

            this.usedEl.textContent = `${(used / 1024 / 1024).toFixed(0)} MB`;
            this.totalEl.textContent = `${(total / 1024 / 1024).toFixed(0)} MB`;
            this.meterEl.style.width = percent + '%';
        } else {
            this.usedEl.textContent = 'N/A';
            this.totalEl.textContent = 'N/A';
            this.meterEl.style.width = '50%';
        }
    }
}

// ===== CONNECTION INFO =====
class ConnectionModule {
    constructor() {
        this.statusEl = document.getElementById('net_status');
        this.typeEl = document.getElementById('net_type');
    }

    start() {
        this.update();
        setInterval(() => this.update(), 5000);
    }

    update() {
        this.statusEl.textContent = navigator.onLine ? 'ONLINE' : 'OFFLINE';
        this.typeEl.textContent = navigator.connection 
            ? navigator.connection.effectiveType.toUpperCase() 
            : 'Unknown';
    }
}

// ===== BROWSER INFO =====
class BrowserModule {
    constructor() {
        this.cookiesEl = document.getElementById('browser_cookies');
        this.screenEl = document.getElementById('browser_screen');
        this.viewportEl = document.getElementById('browser_viewport');
    }

    start() {
        this.update();
        window.addEventListener('resize', () => this.update());
    }

    update() {
        this.cookiesEl.textContent = navigator.cookieEnabled ? 'Enabled' : 'Disabled';
        this.screenEl.textContent = `${screen.width}x${screen.height}`;
        this.viewportEl.textContent = `${window.innerWidth}x${window.innerHeight}`;
    }
}

// ===== PERFORMANCE MODULE =====
class PerformanceModule {
    constructor() {
        this.uptimeEl = document.getElementById('perf_uptime');
        this.fpsEl = document.getElementById('perf_fps');
        this.startTime = performance.now();
        this.fps = 60;
        this.frameCount = 0;
        this.lastTime = performance.now();
    }

    start() {
        setInterval(() => this.updateUptime(), 1000);
        this.calculateFPS();
    }

    updateUptime() {
        const uptime = Math.floor((performance.now() - this.startTime) / 1000);
        const minutes = Math.floor(uptime / 60);
        const seconds = uptime % 60;
        this.uptimeEl.textContent = `${minutes}m ${seconds}s`;
    }

    calculateFPS() {
        this.frameCount++;
        const now = performance.now();
        if (now >= this.lastTime + 1000) {
            this.fps = Math.round((this.frameCount * 1000) / (now - this.lastTime));
            this.fpsEl.textContent = this.fps;
            this.frameCount = 0;
            this.lastTime = now;
        }
        requestAnimationFrame(() => this.calculateFPS());
    }
}

// ===== FILESYSTEM MODULE =====
class FilesystemModule {
    constructor() {
        this.container = document.getElementById('fs_disp_container');
        this.tabs = document.querySelectorAll('.fs-tab');
        this.currentTab = 'files';
        this.files = [];
    }

    start() {
        this.setupTabs();
        this.loadFiles();
    }

    setupTabs() {
        this.tabs.forEach(tab => {
            tab.addEventListener('click', (e) => {
                this.tabs.forEach(t => t.classList.remove('active'));
                tab.classList.add('active');
                this.currentTab = tab.dataset.tab;
                this.loadContent(this.currentTab);
            });
        });
    }

    async loadFiles() {
        try {
            console.log('Fetching files from:', `${CONFIG.API_BASE_URL}/files`);
            const response = await fetch(`${CONFIG.API_BASE_URL}/files`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                },
                mode: 'cors'
            });
            if (response.ok) {
                const data = await response.json();
                // Handle the response structure with files array
                this.files = data.files || data;
                console.log('Files loaded successfully:', this.files);
                this.renderFiles();
            } else {
                console.warn('Failed to load files, using defaults. Status:', response.status);
                this.showDefaultFiles();
            }
        } catch (error) {
            console.error('Error loading files from API:', error);
            this.showDefaultFiles();
        }
    }

    showDefaultFiles() {
        this.files = [
            { name: 'README.txt', type: 'file', size: '1.2 KB', icon: '📄' },
            { name: 'challenge.pdf', type: 'file', size: '204 KB', icon: '📋' },
            { name: 'notes.md', type: 'file', size: '3.7 KB', icon: '📝' },
            { name: 'data.json', type: 'file', size: '12 KB', icon: '📊' }
        ];
        this.renderFiles();
    }

    downloadFile(file) {
        try {
            console.log('Downloading file:', file.name);
            
            // Decode base64 content if present
            if (file.content) {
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
            }
        } catch (error) {
            console.error('Error downloading file:', error);
            alert('Failed to download file: ' + error.message);
        }
    }

    downloadAllFiles() {
        console.log('Downloading all files...');
        this.files.forEach(file => {
            if (file.content) {
                setTimeout(() => this.downloadFile(file), 100);
            }
        });
    }

    renderFiles() {
        this.container.innerHTML = '';
        
        // Add "Download All" button at the top if files have content
        const hasDownloadableFiles = this.files.some(f => f.content);
        if (hasDownloadableFiles) {
            const downloadAllBtn = document.createElement('button');
            downloadAllBtn.className = 'download-all-btn';
            downloadAllBtn.innerHTML = '⬇ DOWNLOAD ALL FILES';
            downloadAllBtn.style.cssText = `
                width: 100%; padding: 1.5vh; margin-bottom: 2vh;
                background: rgba(var(--color_r), var(--color_g), var(--color_b), 0.1);
                border: 0.092vh solid rgba(var(--color_r), var(--color_g), var(--color_b), 0.5);
                color: rgb(var(--color_r), var(--color_g), var(--color_b));
                font-family: var(--font_main); font-size: 1.4vh;
                cursor: pointer; text-transform: uppercase; letter-spacing: 0.2vh;
                transition: all 0.2s;
            `;
            downloadAllBtn.onmouseover = () => {
                downloadAllBtn.style.background = 'rgba(var(--color_r), var(--color_g), var(--color_b), 0.2)';
            };
            downloadAllBtn.onmouseout = () => {
                downloadAllBtn.style.background = 'rgba(var(--color_r), var(--color_g), var(--color_b), 0.1)';
            };
            downloadAllBtn.addEventListener('click', () => this.downloadAllFiles());
            this.container.appendChild(downloadAllBtn);
        }
        
        this.files.forEach(file => {
            const fileDiv = document.createElement('div');
            fileDiv.className = 'file-item';
            
            // Determine icon
            const icon = file.icon || '📄';
            
            fileDiv.innerHTML = `
                <div class="file-icon">${icon}</div>
                <h3>${file.name}</h3>
                ${file.content ? '<button class="file-download-btn" title="Download">⬇</button>' : ''}
            `;
            
            // Add click handler for opening file (if no content, just show info)
            fileDiv.addEventListener('click', (e) => {
                if (!e.target.classList.contains('file-download-btn')) {
                    this.openFile(file);
                }
            });
            
            // Add download button handler if file has content
            if (file.content) {
                const downloadBtn = fileDiv.querySelector('.file-download-btn');
                if (downloadBtn) {
                    downloadBtn.addEventListener('click', (e) => {
                        e.stopPropagation();
                        this.downloadFile(file);
                    });
                }
            }
            
            this.container.appendChild(fileDiv);
        });
    }

    loadContent(tab) {
        this.container.innerHTML = '';
        console.log('Loading tab:', tab);
        if (tab === 'employee') {
            this.showEmployeePortal();
        } else if (tab === 'admin') {
            console.log('Loading Admin Portal...');
            this.showAdminPortal();
        } else if (tab === 'chat') {
            this.container.innerHTML = '<div style="padding: 2vh; text-align: center;">AI Chat Interface - Coming Soon</div>';
        } else {
            this.renderFiles();
        }
    }

    showEmployeePortal() {
        this.container.innerHTML = `
            <div style="padding: 2vh;">
                <h3 style="text-align: center; margin-bottom: 2vh; color: rgb(var(--color_r), var(--color_g), var(--color_b));">║ EMPLOYEE LOGIN ║</h3>
                <div style="max-width: 30vw; margin: 0 auto;">
                    <div style="margin-bottom: 1.5vh;">
                        <label style="display: block; margin-bottom: 0.5vh; font-size: 1.3vh;">Email:</label>
                        <input type="email" id="emp_email" placeholder="employee@company.com" 
                            style="width: 100%; padding: 1vh; background: rgba(var(--color_r), var(--color_g), var(--color_b), 0.1); 
                            border: 0.092vh solid rgba(var(--color_r), var(--color_g), var(--color_b), 0.3); 
                            color: rgb(var(--color_r), var(--color_g), var(--color_b)); 
                            font-family: var(--font_main); font-size: 1.3vh; box-sizing: border-box;">
                    </div>
                    <div style="margin-bottom: 1.5vh;">
                        <label style="display: block; margin-bottom: 0.5vh; font-size: 1.3vh;">Password:</label>
                        <input type="password" id="emp_password" placeholder="••••••••" 
                            style="width: 100%; padding: 1vh; background: rgba(var(--color_r), var(--color_g), var(--color_b), 0.1); 
                            border: 0.092vh solid rgba(var(--color_r), var(--color_g), var(--color_b), 0.3); 
                            color: rgb(var(--color_r), var(--color_g), var(--color_b)); 
                            font-family: var(--font_main); font-size: 1.3vh; box-sizing: border-box;">
                    </div>
                    <button id="emp_login_btn" 
                        style="width: 100%; padding: 1vh; background: rgba(var(--color_r), var(--color_g), var(--color_b), 0.2); 
                        border: 0.092vh solid rgba(var(--color_r), var(--color_g), var(--color_b), 0.5); 
                        color: rgb(var(--color_r), var(--color_g), var(--color_b)); 
                        font-family: var(--font_main); font-size: 1.4vh; cursor: pointer; 
                        text-transform: uppercase; letter-spacing: 0.2vh;">
                        LOGIN
                    </button>
                    <div id="emp_message" style="margin-top: 1.5vh; text-align: center; font-size: 1.3vh; min-height: 2vh;"></div>
                </div>
            </div>
        `;

        // Add login functionality
        const loginBtn = document.getElementById('emp_login_btn');
        const emailInput = document.getElementById('emp_email');
        const passwordInput = document.getElementById('emp_password');
        const messageDiv = document.getElementById('emp_message');

        // Correct credentials (you can modify these)
        const correctEmail = 'admin@ctf.com';
        const correctPassword = 'CTF2025!';

        loginBtn.addEventListener('click', () => {
            const email = emailInput.value.trim();
            const password = passwordInput.value;

            // Clear previous message
            messageDiv.innerHTML = '';

            // Validate inputs
            if (!email || !password) {
                messageDiv.innerHTML = '<span style="color: #ff6b6b;">⚠ Please fill in all fields</span>';
                return;
            }

            // Check credentials
            if (email === correctEmail && password === correctPassword) {
                messageDiv.innerHTML = '<span style="color: #51cf66;">✓ Login Successful! Access Granted</span>';
                setTimeout(() => {
                    this.container.innerHTML = `
                        <div style="padding: 2vh; text-align: center;">
                            <h3 style="color: rgb(var(--color_r), var(--color_g), var(--color_b));">Welcome, ${email}</h3>
                            <p style="margin-top: 2vh; color: rgba(var(--color_r), var(--color_g), var(--color_b), 0.7);">
                                Employee Dashboard - Access Granted
                            </p>
                        </div>
                    `;
                }, 1500);
            } else {
                // Show specific error
                if (email !== correctEmail) {
                    messageDiv.innerHTML = '<span style="color: #ff6b6b;">✗ Invalid Email Address</span>';
                } else if (password !== correctPassword) {
                    messageDiv.innerHTML = '<span style="color: #ff6b6b;">✗ Invalid Password</span>';
                }
            }
        });

        // Allow Enter key to submit
        passwordInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                loginBtn.click();
            }
        });
        
        emailInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                loginBtn.click();
            }
        });
    }

    showAdminPortal() {
        console.log('Admin Portal function called!');
        this.container.innerHTML = `
            <div style="padding: 2vh;">
                <h3 style="text-align: center; margin-bottom: 2vh; color: rgb(var(--color_r), var(--color_g), var(--color_b));">║ ADMIN PORTAL ║</h3>
                <div style="max-width: 30vw; margin: 0 auto;">
                    <div style="margin-bottom: 1.5vh;">
                        <label style="display: block; margin-bottom: 0.5vh; font-size: 1.3vh;">Admin Email:</label>
                        <input type="email" id="admin_email" placeholder="admin@ctf.com" 
                            style="width: 100%; padding: 1vh; background: rgba(var(--color_r), var(--color_g), var(--color_b), 0.1); 
                            border: 0.092vh solid rgba(var(--color_r), var(--color_g), var(--color_b), 0.3); 
                            color: rgb(var(--color_r), var(--color_g), var(--color_b)); 
                            font-family: var(--font_main); font-size: 1.3vh; box-sizing: border-box;">
                    </div>
                    <div style="margin-bottom: 1.5vh;">
                        <label style="display: block; margin-bottom: 0.5vh; font-size: 1.3vh;">Admin Password:</label>
                        <input type="password" id="admin_password" placeholder="••••••••" 
                            style="width: 100%; padding: 1vh; background: rgba(var(--color_r), var(--color_g), var(--color_b), 0.1); 
                            border: 0.092vh solid rgba(var(--color_r), var(--color_g), var(--color_b), 0.3); 
                            color: rgb(var(--color_r), var(--color_g), var(--color_b)); 
                            font-family: var(--font_main); font-size: 1.3vh; box-sizing: border-box;">
                    </div>
                    <button id="admin_login_btn" 
                        style="width: 100%; padding: 1vh; background: rgba(var(--color_r), var(--color_g), var(--color_b), 0.2); 
                        border: 0.092vh solid rgba(var(--color_r), var(--color_g), var(--color_b), 0.5); 
                        color: rgb(var(--color_r), var(--color_g), var(--color_b)); 
                        font-family: var(--font_main); font-size: 1.4vh; cursor: pointer; 
                        text-transform: uppercase; letter-spacing: 0.2vh;">
                        ADMIN LOGIN
                    </button>
                    <div id="admin_message" style="margin-top: 1.5vh; text-align: center; font-size: 1.3vh; min-height: 2vh;"></div>
                </div>
            </div>
        `;

        // Add admin login functionality
        const loginBtn = document.getElementById('admin_login_btn');
        const emailInput = document.getElementById('admin_email');
        const passwordInput = document.getElementById('admin_password');
        const messageDiv = document.getElementById('admin_message');

        // Admin credentials
        const correctEmail = 'superadmin@ctf.com';
        const correctPassword = 'Admin@2025!';

        loginBtn.addEventListener('click', () => {
            const email = emailInput.value.trim();
            const password = passwordInput.value;

            // Clear previous message
            messageDiv.innerHTML = '';

            // Validate inputs
            if (!email || !password) {
                messageDiv.innerHTML = '<span style="color: #ff6b6b;">⚠ Please fill in all fields</span>';
                return;
            }

            // Check credentials
            if (email === correctEmail && password === correctPassword) {
                messageDiv.innerHTML = '<span style="color: #51cf66;">✓ Admin Login Successful!</span>';
                setTimeout(() => {
                    this.container.innerHTML = `
                        <div style="padding: 2vh;">
                            <h3 style="text-align: center; color: rgb(var(--color_r), var(--color_g), var(--color_b)); margin-bottom: 2vh;">
                                ║ ADMIN DASHBOARD ║
                            </h3>
                            <div style="color: rgba(var(--color_r), var(--color_g), var(--color_b), 0.8); font-size: 1.3vh;">
                                <p style="margin-bottom: 1vh;"><strong>Logged in as:</strong> ${email}</p>
                                <p style="margin-bottom: 2vh;"><strong>Role:</strong> System Administrator</p>
                                
                                <div style="border: 0.092vh solid rgba(var(--color_r), var(--color_g), var(--color_b), 0.3); padding: 1.5vh; margin-bottom: 1.5vh; background: rgba(var(--color_r), var(--color_g), var(--color_b), 0.05);">
                                    <h4 style="margin-bottom: 1vh; color: rgb(var(--color_r), var(--color_g), var(--color_b));">System Status</h4>
                                    <p>✓ All systems operational</p>
                                    <p>✓ Database connected</p>
                                    <p>✓ API services running</p>
                                </div>
                                
                                <div style="border: 0.092vh solid rgba(var(--color_r), var(--color_g), var(--color_b), 0.3); padding: 1.5vh; margin-bottom: 1.5vh; background: rgba(var(--color_r), var(--color_g), var(--color_b), 0.05);">
                                    <h4 style="margin-bottom: 1vh; color: rgb(var(--color_r), var(--color_g), var(--color_b));">Quick Stats</h4>
                                    <p>Active Users: 42</p>
                                    <p>Total Files: 128</p>
                                    <p>Tools Available: 8</p>
                                </div>

                                <div style="border: 0.092vh solid rgba(var(--color_r), var(--color_g), var(--color_b), 0.3); padding: 1.5vh; background: rgba(var(--color_r), var(--color_g), var(--color_b), 0.05);">
                                    <h4 style="margin-bottom: 1vh; color: rgb(var(--color_r), var(--color_g), var(--color_b));">Admin Actions</h4>
                                    <p>• User Management</p>
                                    <p>• System Configuration</p>
                                    <p>• Security Logs</p>
                                    <p>• Backup & Restore</p>
                                </div>
                            </div>
                        </div>
                    `;
                }, 1500);
            } else {
                // Show specific error
                if (email !== correctEmail) {
                    messageDiv.innerHTML = '<span style="color: #ff6b6b;">✗ Invalid Admin Email</span>';
                } else if (password !== correctPassword) {
                    messageDiv.innerHTML = '<span style="color: #ff6b6b;">✗ Invalid Admin Password</span>';
                }
            }
        });

        // Allow Enter key to submit
        passwordInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                loginBtn.click();
            }
        });
        
        emailInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                loginBtn.click();
            }
        });
    }

    openFile(file) {
        console.log('Opening file:', file.name);
        // File opening logic here
    }
}

// ===== TOOLS MODULE =====
class ToolsModule {
    constructor() {
        this.container = document.getElementById('tools_container');
        this.modal = document.getElementById('tool_modal');
        this.modalClose = document.getElementById('modal_close');
        this.tools = [];
    }

    start() {
        this.loadTools();
        this.setupModal();
    }

    setupModal() {
        this.modalClose.addEventListener('click', () => {
            this.modal.classList.remove('show');
        });

        this.modal.addEventListener('click', (e) => {
            if (e.target === this.modal) {
                this.modal.classList.remove('show');
            }
        });
    }

    async loadTools() {
        try {
            console.log('Fetching tools from:', `${CONFIG.API_BASE_URL}/tools`);
            const response = await fetch(`${CONFIG.API_BASE_URL}/tools`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                },
                mode: 'cors'
            });
            if (response.ok) {
                this.tools = await response.json();
                console.log('Tools loaded successfully:', this.tools);
                this.renderTools();
            } else {
                console.warn('Failed to load tools, using defaults. Status:', response.status);
                this.showDefaultTools();
            }
        } catch (error) {
            console.error('Error loading tools from API:', error);
            this.showDefaultTools();
        }
    }

    showDefaultTools() {
        this.tools = [
            { name: 'Port Scanner', description: 'Scan network ports' },
            { name: 'Hash Cracker', description: 'Decrypt password hashes' },
            { name: 'File Analyzer', description: 'Analyze file metadata' },
            { name: 'Reverse Shell', description: 'Establish shell connection' },
            { name: 'Nmap', description: 'Network reconnaissance' },
            { name: 'SQL Injection', description: 'Test database queries' }
        ];
        this.renderTools();
    }

    renderTools() {
        this.container.innerHTML = '';
        this.tools.forEach(tool => {
            const button = document.createElement('button');
            button.className = 'tool-button';
            button.textContent = tool.name;
            button.addEventListener('click', () => this.openTool(tool));
            this.container.appendChild(button);
        });
    }

    openTool(tool) {
        document.getElementById('modal_title').textContent = tool.name;
        document.getElementById('modal_content').innerHTML = `
            <p>${tool.description}</p>
            <p style="margin-top: 2vh; opacity: 0.6;">Tool interface under development...</p>
        `;
        this.modal.classList.add('show');
    }
}

// ===== KEYBOARD MODULE =====
class KeyboardModule {
    constructor() {
        this.keys = document.querySelectorAll('.keyboard_key');
    }

    start() {
        this.setupKeyboardListeners();
    }

    setupKeyboardListeners() {
        document.addEventListener('keydown', (e) => {
            const key = this.findKeyElement(e.code || e.key);
            if (key) {
                key.classList.add('active');
            }
        });

        document.addEventListener('keyup', (e) => {
            const key = this.findKeyElement(e.code || e.key);
            if (key) {
                key.classList.remove('active');
            }
        });

        // Click listeners
        this.keys.forEach(key => {
            key.addEventListener('click', () => {
                key.classList.add('blink');
                setTimeout(() => key.classList.remove('blink'), 500);
            });
        });
    }

    findKeyElement(code) {
        return Array.from(this.keys).find(key => {
            const keyData = key.dataset.key;
            return keyData === code || keyData === code.replace('Key', '');
        });
    }
}

// ===== TERMINAL MODULE =====
class TerminalModule {
    constructor() {
        this.output = document.getElementById('terminal_output');
        this.messageIndex = 0;
        this.messages = [
            'Monitoring system resources...',
            'Checking network connectivity...',
            'Updating interface components...',
            'Processing background tasks...',
            'Synchronizing time services...',
            'Analyzing security logs...'
        ];
    }

    start() {
        setInterval(() => this.addMessage(), 5000);
    }

    addMessage() {
        const lines = this.output.querySelectorAll('.terminal-line');
        if (lines.length > 0) {
            lines[lines.length - 1].querySelector('.blink-cursor')?.classList.remove('blink-cursor');
        }

        const line = document.createElement('div');
        line.className = 'terminal-line';
        line.innerHTML = `
            <span class="terminal-prompt">edex-ctf@platform:~$</span>
            <span class="terminal-output"> ${this.messages[this.messageIndex]}</span>
        `;
        this.output.appendChild(line);

        this.messageIndex = (this.messageIndex + 1) % this.messages.length;

        // Keep last 15 lines
        const allLines = this.output.querySelectorAll('.terminal-line');
        if (allLines.length > 15) {
            allLines[0].remove();
        }

        // Add cursor to last line
        const cursorLine = document.createElement('div');
        cursorLine.className = 'terminal-line';
        cursorLine.innerHTML = `
            <span class="terminal-prompt">edex-ctf@platform:~$</span>
            <span class="terminal-output blink-cursor"></span>
        `;
        this.output.appendChild(cursorLine);

        this.output.scrollTop = this.output.scrollHeight;
    }
}

// ===== MAIN APPLICATION =====
class CTFPlatform {
    constructor() {
        this.modules = {};
    }

    async init() {
        // Boot sequence
        const boot = new BootSequence();
        await boot.start();

        // Initialize all modules
        this.modules.clock = new ClockModule();
        this.modules.sysinfo = new SystemInfoModule();
        this.modules.cpu = new CPUModule();
        this.modules.ram = new RAMModule();
        this.modules.connection = new ConnectionModule();
        this.modules.browser = new BrowserModule();
        this.modules.performance = new PerformanceModule();
        this.modules.filesystem = new FilesystemModule();
        this.modules.tools = new ToolsModule();
        // Keyboard removed
        // this.modules.keyboard = new KeyboardModule();
        this.modules.terminal = new TerminalModule();

        // Start all modules
        Object.values(this.modules).forEach(module => module.start());

        console.log('eDEX-UI CTF Platform initialized');
    }
}

// Initialize application when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        const platform = new CTFPlatform();
        platform.init();
    });
} else {
    const platform = new CTFPlatform();
    platform.init();
}
