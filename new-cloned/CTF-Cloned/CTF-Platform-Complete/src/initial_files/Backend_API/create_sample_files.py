#!/usr/bin/env python3
"""
Create Sample Files for Download API

This script creates various sample files that can be downloaded via the /api/files endpoint.
Files include text files, JSON, config files, logs, and encoded data.
"""

import os
import json
import base64
from datetime import datetime

DOWNLOAD_FOLDER = 'downloadable_files'

def create_folder():
    """Create download folder if it doesn't exist"""
    if not os.path.exists(DOWNLOAD_FOLDER):
        os.makedirs(DOWNLOAD_FOLDER)
        print(f"✅ Created folder: {DOWNLOAD_FOLDER}")
    else:
        print(f"📁 Folder already exists: {DOWNLOAD_FOLDER}")


def create_readme():
    """Create a README file"""
    content = """# CTF Challenge Files

Welcome to the file download challenge!

## Files Included:
- README.txt - This file
- config.json - Configuration data
- data.txt - Encoded data
- hints.txt - Challenge hints
- players.log - Player activity log
- secret_message.b64 - Base64 encoded message
- network_capture.txt - Sample network data
- system_info.json - System information

## Instructions:
1. Download files individually via /api/files/<filename>
2. Download all files as ZIP via /api/files/download
3. Analyze the files for hidden flags or clues
4. Use the CTF tools to decode and solve challenges

Good luck!
"""
    
    filepath = os.path.join(DOWNLOAD_FOLDER, 'README.txt')
    with open(filepath, 'w') as f:
        f.write(content)
    print(f"✅ Created: README.txt")


def create_config():
    """Create a config JSON file"""
    config = {
        "application": "CTF Backend",
        "version": "1.0.0",
        "environment": "production",
        "database": {
            "type": "sqlite",
            "path": "ctf_database.db",
            "backup_enabled": True
        },
        "api": {
            "port": 6969,
            "host": "0.0.0.0",
            "endpoints": [
                "/api/claim",
                "/api/files",
                "/login"
            ]
        },
        "security": {
            "sql_injection_protection": False,
            "rate_limiting": False,
            "cors_enabled": True
        },
        "flags": {
            "hidden_flag": "FLAG{c0nf1g_f1l3s_c4n_b3_1nt3r3st1ng}",
            "hint": "Check the security settings above"
        }
    }
    
    filepath = os.path.join(DOWNLOAD_FOLDER, 'config.json')
    with open(filepath, 'w') as f:
        json.dump(config, f, indent=2)
    print(f"✅ Created: config.json")


def create_data_file():
    """Create a data file with encoded content"""
    data = """
PLAYER DATA EXPORT
==================

Player Records:
---------------
PLAYER_001: Active | Score: 1337
PLAYER_002: Active | Score: 9001
CTF_PLAYER_123: Claimed | Score: 42

Encoded Message:
---------------
SGVsbG8gZnJvbSB0aGUgQ1RGIGNoYWxsZW5nZSEgSGVyZSdzIGEgaGludDogVGhlIGZsYWcgaXMgaGlkZGVuIGluIG9uZSBvZiB0aGUgZmlsZXMu

System Status:
-------------
Database: Online
API Server: Running
File Server: Active

ROT13 Encoded Hint:
------------------
Gur frperg vf va gur pbasvt svyr

Last Updated: {}
""".format(datetime.now().isoformat())
    
    filepath = os.path.join(DOWNLOAD_FOLDER, 'data.txt')
    with open(filepath, 'w') as f:
        f.write(data)
    print(f"✅ Created: data.txt")


def create_hints_file():
    """Create hints file"""
    hints = """CTF Challenge Hints
==================

Hint #1: SQL Injection
----------------------
The /login endpoint is vulnerable to SQL injection.
Try bypassing authentication with special characters.
Example: ' OR '1'='1

Hint #2: Hidden Flags
---------------------
Flags can be hidden in:
- Configuration files (JSON format)
- Encoded messages (Base64, ROT13)
- Log files (look for patterns)
- File metadata

Hint #3: Decoding Tools
-----------------------
Use these tools to decode messages:
- Base64 decoder
- ROT13 cipher
- Caesar cipher
- Morse code

Hint #4: API Exploration
------------------------
Try these API endpoints:
- GET /api/files - List all files
- GET /api/files/<filename> - Download file
- GET /api/files/download - Download ZIP
- POST /api/claim - Claim rewards

Hint #5: Player IDs
------------------
Check the database for valid player IDs.
Format examples:
- PLAYER_XXX
- CTF_XXXX
- TEAM_COLOR_XX

Good luck! 🎯
"""
    
    filepath = os.path.join(DOWNLOAD_FOLDER, 'hints.txt')
    with open(filepath, 'w') as f:
        f.write(hints)
    print(f"✅ Created: hints.txt")


def create_log_file():
    """Create a sample log file"""
    log = """2025-11-13 10:30:15 - INFO - Player PLAYER_001 claimed successfully
2025-11-13 10:32:45 - INFO - Login attempt: username=admin
2025-11-13 10:33:12 - WARNING - Failed login attempt from 192.168.1.100
2025-11-13 10:35:22 - INFO - File download: README.txt by user_42
2025-11-13 10:37:45 - INFO - Player CTF_0042 claimed successfully
2025-11-13 10:40:10 - ERROR - Database connection timeout
2025-11-13 10:42:33 - INFO - SQL Injection attempt detected: ' OR '1'='1
2025-11-13 10:45:18 - INFO - Player TEAM_RED_01 claimed successfully
2025-11-13 10:48:55 - WARNING - Multiple failed login attempts from 10.0.0.50
2025-11-13 10:50:12 - INFO - Bulk file download requested
2025-11-13 10:52:30 - INFO - FLAG{l0g_f1l3s_r3v34l_s3cr3ts} discovered in logs
2025-11-13 10:55:45 - INFO - Player HACKER_A3F2 claimed successfully
2025-11-13 11:00:00 - INFO - System health check: All systems operational
"""
    
    filepath = os.path.join(DOWNLOAD_FOLDER, 'players.log')
    with open(filepath, 'w') as f:
        f.write(log)
    print(f"✅ Created: players.log")


def create_encoded_message():
    """Create Base64 encoded secret message"""
    message = "Congratulations! You decoded the secret message. Here's your flag: FLAG{b4s364_d3c0d1ng_m4st3r}"
    encoded = base64.b64encode(message.encode()).decode()
    
    filepath = os.path.join(DOWNLOAD_FOLDER, 'secret_message.b64')
    with open(filepath, 'w') as f:
        f.write(f"# Base64 Encoded Message\n")
        f.write(f"# Hint: Use base64 decoder\n\n")
        f.write(encoded)
    print(f"✅ Created: secret_message.b64")


def create_network_capture():
    """Create sample network capture data"""
    capture = """Network Traffic Capture - CTF Challenge
========================================

Packet #1: HTTP Request
-----------------------
GET /api/claim HTTP/1.1
Host: ctf-server.local
User-Agent: CTFPlayer/1.0
Content-Type: application/json

{"player_id": "PLAYER_001"}

Packet #2: HTTP Response
------------------------
HTTP/1.1 200 OK
Content-Type: application/json

{"success": true, "flag": "FLAG{n3tw0rk_4n4lys1s}"}

Packet #3: SQL Injection Attempt
---------------------------------
POST /login HTTP/1.1
Host: ctf-server.local
Content-Type: application/json

{"username": "admin' OR '1'='1", "password": "anything"}

Packet #4: Database Query
--------------------------
SELECT * FROM users WHERE username = 'admin' OR '1'='1' AND password = 'anything'

Packet #5: Encoded Data Transfer
---------------------------------
Data: 464c41477b70346330705f346e346c797331735f66756e7d
Hint: This looks like hexadecimal encoding
"""
    
    filepath = os.path.join(DOWNLOAD_FOLDER, 'network_capture.txt')
    with open(filepath, 'w') as f:
        f.write(capture)
    print(f"✅ Created: network_capture.txt")


def create_system_info():
    """Create system info JSON"""
    info = {
        "system": {
            "name": "CTF Challenge Server",
            "version": "1.0.0",
            "uptime": "48 hours",
            "status": "operational"
        },
        "components": {
            "database": {
                "type": "SQLite",
                "status": "online",
                "records": {
                    "users": 4,
                    "players": 105
                }
            },
            "api": {
                "status": "running",
                "port": 6969,
                "active_endpoints": 10
            },
            "file_server": {
                "status": "active",
                "available_files": 8,
                "total_downloads": 42
            }
        },
        "security_notes": {
            "vulnerabilities": [
                "SQL Injection in /login endpoint",
                "Exposed configuration files",
                "Unencrypted log files"
            ],
            "flags_hidden": 5,
            "difficulty": "Medium"
        },
        "easter_egg": {
            "message": "You found the system info!",
            "flag": "FLAG{syst3m_1nf0_g0ld_m1n3}",
            "next_hint": "Check the morse code in the logs"
        }
    }
    
    filepath = os.path.join(DOWNLOAD_FOLDER, 'system_info.json')
    with open(filepath, 'w') as f:
        json.dump(info, f, indent=2)
    print(f"✅ Created: system_info.json")


def create_ctf_wordlist():
    """Create a CTF wordlist file"""
    wordlist = """# CTF Wordlist - Common Player IDs and Passwords
# Use for testing and enumeration

# Common Player IDs
PLAYER_001
PLAYER_002
CTF_0001
CTF_0042
HACKER_A3F2
TEAM_RED_01
USR_ABC123
FLAG_HUNTER_123

# Common Passwords
admin123
password
qwerty
letmein
admin_p4ssw0rd_h4rd_2_gu3ss

# SQL Injection Payloads
admin' OR '1'='1
' OR '1'='1' --
admin'--
' UNION SELECT NULL--

# Hidden Flag in Comments
# FLAG{w0rdl1st_fl4g_f0und}
"""
    
    filepath = os.path.join(DOWNLOAD_FOLDER, 'ctf_wordlist.txt')
    with open(filepath, 'w') as f:
        f.write(wordlist)
    print(f"✅ Created: ctf_wordlist.txt")


def main():
    """Create all sample files"""
    print("\n" + "="*60)
    print("Creating Sample Files for Download API")
    print("="*60 + "\n")
    
    create_folder()
    print()
    
    # Create all files
    create_readme()
    create_config()
    create_data_file()
    create_hints_file()
    create_log_file()
    create_encoded_message()
    create_network_capture()
    create_system_info()
    create_ctf_wordlist()
    
    # Count files
    file_count = len([f for f in os.listdir(DOWNLOAD_FOLDER) if os.path.isfile(os.path.join(DOWNLOAD_FOLDER, f))])
    total_size = sum(os.path.getsize(os.path.join(DOWNLOAD_FOLDER, f)) for f in os.listdir(DOWNLOAD_FOLDER) if os.path.isfile(os.path.join(DOWNLOAD_FOLDER, f)))
    
    print("\n" + "="*60)
    print("✅ COMPLETE!")
    print("="*60)
    print(f"📁 Folder: {DOWNLOAD_FOLDER}/")
    print(f"📄 Files created: {file_count}")
    print(f"💾 Total size: {total_size:,} bytes ({total_size/1024:.2f} KB)")
    print("\n" + "="*60)
    print("API Endpoints Available:")
    print("="*60)
    print(f"  GET  /api/files           - List all {file_count} files")
    print(f"  GET  /api/files/<name>    - Download specific file")
    print(f"  GET  /api/files/download  - Download all as ZIP")
    print("="*60)
    print("\n🎯 Hidden Flags: 5 flags are hidden in these files!")
    print("   Use CTF tools to decode and find them all.\n")


if __name__ == '__main__':
    main()
