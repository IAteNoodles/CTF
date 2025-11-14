#!/usr/bin/env node

/**
 * CTF Platform - Complete Server
 * 
 * Serves both frontend (static files) and backend (API endpoints)
 * Frontend: eDEX-UI themed CTF Platform
 * Backend: File management and authentication APIs
 * 
 * Usage: npm start
 * Then open: http://localhost:8081/
 */

const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');

const PORT = 8081;
const API_PORT = 3002;

// MIME types for static files
const MIME_TYPES = {
    '.html': 'text/html',
    '.css': 'text/css',
    '.js': 'text/javascript',
    '.json': 'application/json',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon',
    '.woff': 'font/woff',
    '.woff2': 'font/woff2',
    '.ttf': 'font/ttf',
    '.eot': 'application/vnd.ms-fontobject'
};

// Mock data
const MOCK_FILES = [
    {
        name: 'Noodles.txt',
        size: '1.2 KB',
        type: 'text',
        special: true
    },
    {
        name: 'challenge_1.pdf',
        size: '245 KB',
        type: 'pdf'
    },
    {
        name: 'challenge_2.pdf',
        size: '189 KB',
        type: 'pdf'
    },
    {
        name: 'notes.md',
        size: '3.5 KB',
        type: 'markdown'
    },
    {
        name: 'data.json',
        size: '12 KB',
        type: 'json'
    },
    {
        name: 'evidence.png',
        size: '1.8 MB',
        type: 'image'
    },
    {
        name: 'log_analysis.txt',
        size: '45 KB',
        type: 'text'
    },
    {
        name: 'credentials.db',
        size: '234 KB',
        type: 'text'
    }
];

const MOCK_TOOLS = [
    {
        name: 'Port Scanner',
        description: 'Scan target network ports to identify open services and potential entry points',
        arguments: [
            {
                name: 'target',
                type: 'text',
                placeholder: 'IP address or hostname'
            },
            {
                name: 'ports',
                type: 'text',
                placeholder: 'Port range (e.g., 1-1000)'
            }
        ]
    },
    {
        name: 'Hash Cracker',
        description: 'Attempt to crack password hashes using dictionary or brute-force attacks',
        arguments: [
            {
                name: 'hash',
                type: 'text',
                placeholder: 'Hash value (MD5, SHA1, SHA256)'
            },
            {
                name: 'algorithm',
                type: 'text',
                placeholder: 'Hash algorithm (md5/sha1/sha256)'
            },
            {
                name: 'wordlist',
                type: 'file',
                accept: '.txt'
            }
        ]
    },
    {
        name: 'File Analyzer',
        description: 'Extract metadata, hidden data, and analyze file structure for forensics',
        arguments: [
            {
                name: 'file',
                type: 'file',
                accept: '*'
            }
        ]
    },
    {
        name: 'Reverse Shell',
        description: 'Establish a reverse shell connection to maintain persistent access',
        arguments: [
            {
                name: 'host',
                type: 'text',
                placeholder: 'Listener host/IP'
            },
            {
                name: 'port',
                type: 'text',
                placeholder: 'Listener port'
            },
            {
                name: 'type',
                type: 'text',
                placeholder: 'Shell type (bash/python/netcat)'
            }
        ]
    },
    {
        name: 'SQL Injector',
        description: 'Test web applications for SQL injection vulnerabilities',
        arguments: [
            {
                name: 'url',
                type: 'text',
                placeholder: 'Target URL'
            },
            {
                name: 'parameter',
                type: 'text',
                placeholder: 'Vulnerable parameter'
            }
        ]
    },
    {
        name: 'Directory Buster',
        description: 'Enumerate hidden directories and files on web servers',
        arguments: [
            {
                name: 'url',
                type: 'text',
                placeholder: 'Target URL'
            },
            {
                name: 'wordlist',
                type: 'file',
                accept: '.txt'
            }
        ]
    },
    {
        name: 'DNS Enumerator',
        description: 'Enumerate DNS records and subdomains for target domain',
        arguments: [
            {
                name: 'domain',
                type: 'text',
                placeholder: 'Target domain'
            }
        ]
    },
    {
        name: 'Steganography Decoder',
        description: 'Extract hidden messages from images using steganography techniques',
        arguments: [
            {
                name: 'image',
                type: 'file',
                accept: '.png,.jpg,.bmp'
            },
            {
                name: 'password',
                type: 'text',
                placeholder: 'Stego password (optional)'
            }
        ]
    }
];

// API Server
const apiServer = http.createServer((req, res) => {
    const parsedUrl = url.parse(req.url, true);
    const pathname = parsedUrl.pathname;

    // Enable CORS for all origins
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With');
    res.setHeader('Access-Control-Allow-Credentials', 'true');

    // Handle preflight requests
    if (req.method === 'OPTIONS') {
        res.writeHead(200);
        res.end();
        return;
    }

    console.log(`[API] ${req.method} ${pathname}`);

    // API Routes
    if (pathname === '/api/files' && req.method === 'GET') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(MOCK_FILES));
    }
    else if (pathname === '/api/tools' && req.method === 'GET') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(MOCK_TOOLS));
    }
    else if (pathname === '/api/tools/execute' && req.method === 'POST') {
        let body = '';
        req.on('data', chunk => body += chunk);
        req.on('end', () => {
            try {
                const data = JSON.parse(body);
                console.log('[API] Tool execution request:', data);
                
                const response = {
                    success: true,
                    message: `Tool "${data.toolName}" executed successfully`,
                    results: {
                        status: 'completed',
                        output: 'Mock execution result...',
                        timestamp: new Date().toISOString()
                    }
                };
                
                res.writeHead(200, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify(response));
            } catch (error) {
                res.writeHead(400, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: 'Invalid JSON' }));
            }
        });
    }
    else if (pathname === '/api/chat' && req.method === 'POST') {
        let body = '';
        req.on('data', chunk => body += chunk);
        req.on('end', () => {
            try {
                const data = JSON.parse(body);
                console.log('[API] Chat message:', data.message);
                
                // Simulate AI responses
                const responses = [
                    "I can help you with that challenge. Have you tried analyzing the file metadata?",
                    "That's a great question! Let me think about the best approach...",
                    "For this type of challenge, I recommend using the File Analyzer tool first.",
                    "Interesting observation! The answer might be hidden in plain sight.",
                    "Have you checked the source code for any commented-out sections?"
                ];
                
                const response = {
                    response: responses[Math.floor(Math.random() * responses.length)],
                    timestamp: new Date().toISOString()
                };
                
                res.writeHead(200, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify(response));
            } catch (error) {
                res.writeHead(400, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: 'Invalid JSON' }));
            }
        });
    }
    else {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Not found' }));
    }
});

// Static file server with proper routing
const staticServer = http.createServer((req, res) => {
    // Parse URL and remove query strings
    let requestPath = url.parse(req.url).pathname;
    
    // Default to index.html for root
    if (requestPath === '/') {
        requestPath = '/index.html';
    }
    
    // Build file path
    let filePath = path.join(__dirname, 'src', requestPath);
    
    // Security: prevent directory traversal
    if (!filePath.startsWith(path.join(__dirname, 'src'))) {
        console.log(`[Static] 403: Forbidden - ${requestPath}`);
        res.writeHead(403, { 'Content-Type': 'text/html' });
        res.end('<h1>403 Forbidden</h1>', 'utf-8');
        return;
    }

    const extname = String(path.extname(filePath)).toLowerCase();
    const mimeType = MIME_TYPES[extname] || 'application/octet-stream';

    fs.readFile(filePath, (error, content) => {
        if (error) {
            if (error.code === 'ENOENT') {
                console.log(`[Static] 404: ${requestPath}`);
                res.writeHead(404, { 
                    'Content-Type': 'text/html',
                    'Access-Control-Allow-Origin': '*'
                });
                res.end('<h1>404 Not Found</h1><p>File not found on server</p>', 'utf-8');
            } else {
                console.error(`[Static] 500: ${error.message}`);
                res.writeHead(500, { 'Content-Type': 'text/html' });
                res.end('<h1>500 Server Error</h1>', 'utf-8');
            }
        } else {
            console.log(`[Static] 200: ${requestPath} (${mimeType})`);
            res.writeHead(200, { 
                'Content-Type': mimeType,
                'Access-Control-Allow-Origin': '*',
                'Cache-Control': 'no-cache, no-store, must-revalidate',
                'Pragma': 'no-cache',
                'Expires': '0'
            });
            res.end(content, 'utf-8');
        }
    });
});

// Start servers with error handling
apiServer.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
        console.error(`\n❌ Error: Port ${API_PORT} is already in use!`);
        console.log(`   Kill existing process: Get-Process node | Stop-Process -Force\n`);
    } else {
        console.error(`\n❌ API Server Error: ${err.message}\n`);
    }
    process.exit(1);
});

staticServer.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
        console.error(`\n❌ Error: Port ${PORT} is already in use!`);
        console.log(`   Kill existing process: Get-Process node | Stop-Process -Force\n`);
    } else {
        console.error(`\n❌ Static Server Error: ${err.message}\n`);
    }
    process.exit(1);
});

apiServer.listen(API_PORT, () => {
    console.log('\n╔════════════════════════════════════════════════════════════╗');
    console.log('║        CTF Platform - Development Servers Running         ║');
    console.log('╚════════════════════════════════════════════════════════════╝\n');
    console.log(`  🌐 Frontend (Static):  http://localhost:${PORT}`);
    console.log(`  🔌 Backend (API):      http://localhost:${API_PORT}`);
    console.log(`\n  📂 Project Root:       ${__dirname}`);
    console.log(`  📁 Static Files:       ${path.join(__dirname, 'src')}`);
    console.log(`\n  🚀 Open Application:   http://localhost:${PORT}/`);
    console.log(`  📋 Direct Access:      http://localhost:${PORT}/index.html`);
    console.log(`\n  📡 Local API Endpoints (Mock):`);
    console.log(`     GET  http://localhost:${API_PORT}/api/files`);
    console.log(`     GET  http://localhost:${API_PORT}/api/tools`);
    console.log(`     POST http://localhost:${API_PORT}/api/tools/execute`);
    console.log(`     POST http://localhost:${API_PORT}/api/chat`);
    console.log(`\n  🌐 External API:       http://localhost:6969/api`);
    console.log(`     (Configured in platform.js)`);
    console.log('\n  ⚙️  Features:');
    console.log('     ✓ CORS enabled for all origins');
    console.log('     ✓ No browser cache (instant updates)');
    console.log('     ✓ File download from base64');
    console.log('     ✓ Employee & Admin portals');
    console.log('\n  ⌨️  Press Ctrl+C to stop servers\n');
});

staticServer.listen(PORT, () => {
    console.log('  ✅ All servers running successfully!\n');
});

// Graceful shutdown
process.on('SIGINT', () => {
    console.log('\n\n  ⏹  Shutting down servers...');
    apiServer.close(() => {
        staticServer.close(() => {
            console.log('  ✓ Servers stopped\n');
            process.exit(0);
        });
    });
});
