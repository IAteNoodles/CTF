from flask import Flask, request, jsonify, send_file, send_from_directory
from flask_cors import CORS
from dotenv import load_dotenv
import os
import logging
from logging.handlers import RotatingFileHandler
from db import init_db, get_db_connection
import sqlite3
from datetime import datetime
import zipfile
import io
from pathlib import Path

# Load environment variables
load_dotenv()

# Initialize Flask app
app = Flask(__name__)

# Enable CORS - Accept everything
CORS(app)

# Configure logging
if not os.path.exists('logs'):
    os.mkdir('logs')

file_handler = RotatingFileHandler('logs/ctf_app.log', maxBytes=10240000, backupCount=10)
file_handler.setFormatter(logging.Formatter(
    '%(asctime)s %(levelname)s: %(message)s [in %(pathname)s:%(lineno)d]'
))
file_handler.setLevel(logging.INFO)

console_handler = logging.StreamHandler()
console_handler.setFormatter(logging.Formatter(
    '%(asctime)s - %(name)s - %(levelname)s - %(message)s'
))
console_handler.setLevel(logging.INFO)

app.logger.addHandler(file_handler)
app.logger.addHandler(console_handler)
app.logger.setLevel(logging.INFO)

app.logger.info('CTF Backend Application Starting')

# Get environment variables
DOCS_PASSWORD = os.getenv('DOCS_PASSWORD', 'default_password')
FLAG = os.getenv('FLAG', 'FLAG{placeholder}')

# File download configuration
DOWNLOAD_FOLDER = os.path.join(os.path.dirname(__file__), 'downloadable_files')
if not os.path.exists(DOWNLOAD_FOLDER):
    os.makedirs(DOWNLOAD_FOLDER)


@app.before_request
def log_request_info():
    """Log all incoming requests and handle OPTIONS"""
    # Handle preflight OPTIONS requests
    if request.method == 'OPTIONS':
        response = app.make_default_options_response()
        response.headers['Access-Control-Allow-Origin'] = '*'
        response.headers['Access-Control-Allow-Methods'] = 'GET, POST, PUT, DELETE, OPTIONS, PATCH'
        response.headers['Access-Control-Allow-Headers'] = '*'
        response.headers['Access-Control-Max-Age'] = '3600'
        return response
    
    app.logger.info(f'Request: {request.method} {request.path} from {request.remote_addr}')
    app.logger.info(f'Headers: {dict(request.headers)}')
    if request.is_json:
        app.logger.info(f'Body: {request.get_json()}')
    elif request.form:
        app.logger.info(f'Form: {dict(request.form)}')


@app.after_request
def log_response_info(response):
    """Log all outgoing responses and add CORS headers"""
    # Add CORS headers to every response
    response.headers['Access-Control-Allow-Origin'] = '*'
    response.headers['Access-Control-Allow-Methods'] = 'GET, POST, PUT, DELETE, OPTIONS, PATCH'
    response.headers['Access-Control-Allow-Headers'] = '*'
    response.headers['Access-Control-Expose-Headers'] = '*'
    response.headers['Access-Control-Max-Age'] = '3600'
    
    app.logger.info(f'Response: {response.status_code}')
    return response


@app.route('/', methods=['GET'])
def index():
    """Index route"""
    app.logger.info('Index route accessed')
    return jsonify({
        'message': 'CTF Backend API',
        'endpoints': {
            '/': 'This endpoint',
            '/api': 'GET - API information (public)',
            '/login': 'POST - Login with username and password',
            '/docs': 'GET - Documentation form | POST - Submit password',
            '/api/claim': 'POST - Claim with player_id',
            '/health': 'GET - Health check',
            '/test_client.html': 'GET - Test client interface',
            '/api/files': 'GET - List available files',
            '/api/files/download': 'GET - Download all files as zip',
            '/api/files/<filename>': 'GET - Download specific file'
        }
    }), 200


@app.route('/test_client.html', methods=['GET'])
def test_client():
    """Serve the test client HTML page"""
    app.logger.info('Test client page accessed')
    return send_file('test_client.html')


@app.route('/health', methods=['GET'])
def health():
    """Health check endpoint"""
    return jsonify({'status': 'healthy', 'timestamp': datetime.now().isoformat()}), 200


@app.route('/login', methods=['POST'])
def login():
    """
    Login endpoint - VULNERABLE TO SQL INJECTION
    This endpoint intentionally uses string concatenation for SQL queries
    """
    app.logger.info('Login attempt initiated')
    
    if not request.is_json:
        app.logger.warning('Login request without JSON body')
        return jsonify({'error': 'Request must be JSON'}), 400
    
    data = request.get_json()
    username = data.get('username', '')
    password = data.get('password', '')
    
    app.logger.info(f'Login attempt for username: {username}')
    
    if not username or not password:
        app.logger.warning('Login attempt with missing credentials')
        return jsonify({'error': 'Username and password required'}), 400
    
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        
        # VULNERABILITY: SQL Injection - using string concatenation instead of parameterized queries
        query = f"SELECT * FROM users WHERE username = '{username}' AND password = '{password}'"
        app.logger.info(f'Executing query: {query}')
        
        cursor.execute(query)
        user = cursor.fetchone()
        conn.close()
        
        if user:
            app.logger.info(f'Login successful for user: {username}')
            return jsonify({
                'success': True,
                'message': 'Login successful',
                'user': {
                    'id': user['id'],
                    'username': user['username'],
                    'role': user['role']
                }
            }), 200
        else:
            app.logger.warning(f'Login failed for user: {username} - Invalid credentials')
            return jsonify({'error': 'Invalid credentials'}), 401
            
    except sqlite3.Error as e:
        app.logger.error(f'Database error during login: {str(e)}')
        return jsonify({'error': 'Database error', 'details': str(e)}), 500
    except Exception as e:
        app.logger.error(f'Unexpected error during login: {str(e)}')
        return jsonify({'error': 'Internal server error'}), 500


@app.route('/api', methods=['GET'])
def api_info():
    """Public API information endpoint"""
    app.logger.info('API info accessed')
    return jsonify({
        'message': 'CTF Challenge API',
        'version': '1.0',
        'endpoints': {
            '/api': 'This endpoint - Public API information',
            '/api/claim': 'POST - Submit your claim with player_id',
            '/login': 'POST - Login endpoint (try to find vulnerabilities)',
            '/docs': 'POST - Documentation (password protected)'
        },
        'hint': 'Some endpoints might have vulnerabilities. Happy hacking!'
    }), 200


@app.route('/api/claim', methods=['POST'])
def claim():
    """
    Claim endpoint - NO SQL INJECTION (uses parameterized queries)
    Players can claim once with their player_id
    """
    app.logger.info('Claim attempt initiated')
    
    if not request.is_json:
        app.logger.warning('Claim request without JSON body')
        return jsonify({'error': 'Request must be JSON'}), 400
    
    data = request.get_json()
    player_id = data.get('player_id', '')
    
    app.logger.info(f'Claim attempt for player_id: {player_id}')
    
    if not player_id:
        app.logger.warning('Claim attempt with missing player_id')
        return jsonify({'error': 'player_id required'}), 400
    
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        
        # SECURE: Using parameterized query - NO SQL INJECTION HERE
        cursor.execute('SELECT * FROM players WHERE player_id = ?', (player_id,))
        player = cursor.fetchone()
        
        if not player:
            app.logger.warning(f'Player not found: {player_id}')
            conn.close()
            return jsonify({'error': 'Player ID not found in database'}), 404
        
        # Check if already claimed
        if player['has_claimed'] == 1:
            app.logger.warning(f'Player already claimed: {player_id}')
            conn.close()
            return jsonify({
                'error': 'Already claimed',
                'message': 'This player has already claimed',
                'claimed_at': player['claimed_at']
            }), 400
        
        # Mark as claimed
        cursor.execute(
            'UPDATE players SET has_claimed = 1, claimed_at = ? WHERE player_id = ?',
            (datetime.now().isoformat(), player_id)
        )
        conn.commit()
        conn.close()
        
        app.logger.info(f'Claim successful for player: {player_id}')
        return jsonify({
            'success': True,
            'message': 'Claim successful!',
            'player_id': player_id,
            'claimed_at': datetime.now().isoformat(),
            'flag': FLAG
        }), 200
        
    except sqlite3.Error as e:
        app.logger.error(f'Database error during claim: {str(e)}')
        return jsonify({'error': 'Database error'}), 500
    except Exception as e:
        app.logger.error(f'Unexpected error during claim: {str(e)}')
        return jsonify({'error': 'Internal server error'}), 500


@app.route('/docs', methods=['GET'])
def docs_form():
    """
    Documentation form page - Serves HTML form for password entry
    """
    app.logger.info('Documentation form page accessed')
    return send_file('docs_form.html')


@app.route('/docs', methods=['POST'])
def docs():
    """
    Documentation endpoint - SECURED with password (NO vulnerabilities here)
    Requires password in JSON body
    """
    app.logger.info('Documentation access attempt')
    
    if not request.is_json:
        app.logger.warning('Docs request without JSON body')
        return jsonify({'error': 'Request must be JSON'}), 400
    
    data = request.get_json()
    password = data.get('password', '')
    
    app.logger.info(f'Password check - Provided: {bool(password)}')
    
    if not password:
        app.logger.warning('Documentation access denied - No password provided')
        return jsonify({'error': 'Password required'}), 401
    
    # SECURE: Proper password check
    if password == DOCS_PASSWORD:
        app.logger.info('Documentation access granted with correct password')
        return jsonify({
            'documentation': {
                'title': 'CTF Backend API Documentation',
                'version': '1.0',
                'description': 'This is a CTF challenge API',
                'endpoints': {
                    '/login': {
                        'method': 'POST',
                        'description': 'Login endpoint - Check for vulnerabilities here!',
                        'body': {'username': 'string', 'password': 'string'}
                    },
                    '/api/claim': {
                        'method': 'POST',
                        'description': 'Claim endpoint - Submit your player_id',
                        'body': {'player_id': 'string'}
                    },
                    '/docs': {
                        'method': 'GET/POST',
                        'description': 'GET shows form, POST requires password',
                        'body': {'password': 'string'}
                    }
                },
                'hints': {
                    'sql_injection': 'The /login endpoint might have some security issues...',
                    'claim': 'You need to be in the players database to claim successfully'
                }
            }
        }), 200
    else:
        app.logger.warning('Documentation access denied - Invalid password')
        return jsonify({'error': 'Invalid password'}), 403


@app.route('/api/files', methods=['GET'])
def list_files():
    """
    List all available files for download
    """
    app.logger.info('Files list requested')
    
    try:
        files = []
        if os.path.exists(DOWNLOAD_FOLDER):
            for filename in os.listdir(DOWNLOAD_FOLDER):
                filepath = os.path.join(DOWNLOAD_FOLDER, filename)
                if os.path.isfile(filepath):
                    file_stats = os.stat(filepath)
                    files.append({
                        'name': filename,
                        'size': file_stats.st_size,
                        'size_readable': _format_file_size(file_stats.st_size),
                        'modified': datetime.fromtimestamp(file_stats.st_mtime).isoformat(),
                        'download_url': f'/api/files/{filename}'
                    })
        
        app.logger.info(f'Found {len(files)} files')
        return jsonify({
            'success': True,
            'count': len(files),
            'files': files,
            'download_all_url': '/api/files/download'
        }), 200
        
    except Exception as e:
        app.logger.error(f'Error listing files: {str(e)}')
        return jsonify({'error': 'Failed to list files', 'details': str(e)}), 500


@app.route('/api/files/<filename>', methods=['GET'])
def download_file(filename):
    """
    Download a specific file
    """
    app.logger.info(f'File download requested: {filename}')
    
    try:
        # Security: Prevent directory traversal
        safe_filename = os.path.basename(filename)
        filepath = os.path.join(DOWNLOAD_FOLDER, safe_filename)
        
        if not os.path.exists(filepath):
            app.logger.warning(f'File not found: {safe_filename}')
            return jsonify({'error': 'File not found'}), 404
        
        if not os.path.isfile(filepath):
            app.logger.warning(f'Not a file: {safe_filename}')
            return jsonify({'error': 'Not a file'}), 400
        
        app.logger.info(f'Sending file: {safe_filename}')
        return send_from_directory(DOWNLOAD_FOLDER, safe_filename, as_attachment=True)
        
    except Exception as e:
        app.logger.error(f'Error downloading file: {str(e)}')
        return jsonify({'error': 'Failed to download file', 'details': str(e)}), 500


@app.route('/api/files/download', methods=['GET'])
def download_all_files():
    """
    Download all files as a ZIP archive
    """
    app.logger.info('Bulk download requested - creating ZIP archive')
    
    try:
        if not os.path.exists(DOWNLOAD_FOLDER):
            app.logger.warning('Download folder does not exist')
            return jsonify({'error': 'No files available'}), 404
        
        # Create in-memory ZIP file
        memory_file = io.BytesIO()
        
        with zipfile.ZipFile(memory_file, 'w', zipfile.ZIP_DEFLATED) as zf:
            file_count = 0
            for filename in os.listdir(DOWNLOAD_FOLDER):
                filepath = os.path.join(DOWNLOAD_FOLDER, filename)
                if os.path.isfile(filepath):
                    # Add file to ZIP
                    zf.write(filepath, arcname=filename)
                    file_count += 1
                    app.logger.info(f'Added to ZIP: {filename}')
        
        if file_count == 0:
            app.logger.warning('No files found to zip')
            return jsonify({'error': 'No files available'}), 404
        
        # Prepare ZIP for download
        memory_file.seek(0)
        
        app.logger.info(f'ZIP archive created with {file_count} files')
        return send_file(
            memory_file,
            mimetype='application/zip',
            as_attachment=True,
            download_name=f'ctf_files_{datetime.now().strftime("%Y%m%d_%H%M%S")}.zip'
        )
        
    except Exception as e:
        app.logger.error(f'Error creating ZIP archive: {str(e)}')
        return jsonify({'error': 'Failed to create archive', 'details': str(e)}), 500


def _format_file_size(size_bytes):
    """Format file size in human-readable format"""
    for unit in ['B', 'KB', 'MB', 'GB']:
        if size_bytes < 1024.0:
            return f"{size_bytes:.2f} {unit}"
        size_bytes /= 1024.0
    return f"{size_bytes:.2f} TB"


@app.errorhandler(404)
def not_found(error):
    """Handle 404 errors"""
    app.logger.warning(f'404 Not Found: {request.path}')
    return jsonify({'error': 'Not found'}), 404


@app.errorhandler(500)
def internal_error(error):
    """Handle 500 errors"""
    app.logger.error(f'500 Internal Server Error: {str(error)}')
    return jsonify({'error': 'Internal server error'}), 500


if __name__ == '__main__':
    # Initialize database on startup
    app.logger.info('Initializing database...')
    init_db()
    app.logger.info('Database initialized successfully')
    
    # Run the app
    app.logger.info('Starting Flask application on http://0.0.0.0:6969')
    print('\n' + '='*60)
    print('CTF Backend Application')
    print('='*60)
    print('Server running on: http://0.0.0.0:6969')
    print('\nEndpoints:')
    print('  GET  /                  - API information')
    print('  GET  /api               - Public API info')
    print('  POST /login             - Login (SQL Injection vulnerable)')
    print('  GET  /docs              - Documentation form (password required)')
    print('  POST /docs              - Submit password for docs')
    print('  POST /api/claim         - Claim with player_id')
    print('  GET  /health            - Health check')
    print('  GET  /test_client.html  - Test client interface')
    print('\nFile Download Endpoints:')
    print('  GET  /api/files         - List all available files')
    print('  GET  /api/files/<name>  - Download specific file')
    print('  GET  /api/files/download- Download all files as ZIP')
    print('\nWeb Interfaces:')
    print('  📄 http://localhost:6969/docs              - Password Form')
    print('  🧪 http://localhost:6969/test_client.html  - API Test Client')
    print('\nVulnerabilities:')
    print('  ⚠️  /login              - SQL Injection (use this to find credentials)')
    print('  ✅  /docs               - Secure (requires correct password)')
    print('  ✅  /api/claim          - Secure (requires valid player_id)')
    print('\nLogs are being written to: logs/ctf_app.log')
    print('='*60 + '\n')
    
    app.run(host='0.0.0.0', port=6969, debug=True)
