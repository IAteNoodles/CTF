from fastapi import FastAPI, HTTPException, status, Depends, Request
from fastapi.responses import FileResponse, HTMLResponse, StreamingResponse
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBasic, HTTPBasicCredentials
from fastapi.openapi.docs import get_swagger_ui_html
from fastapi.openapi.utils import get_openapi
from pydantic import BaseModel, Field
from dotenv import load_dotenv
import os
import logging
from logging.handlers import RotatingFileHandler
from db import init_db, get_db_connection
import sqlite3
from datetime import datetime
import secrets
import zipfile
import io
from pathlib import Path

# Load environment variables
load_dotenv()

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

logger = logging.getLogger(__name__)
logger.addHandler(file_handler)
logger.addHandler(console_handler)
logger.setLevel(logging.INFO)

# Get environment variables
DOCS_PASSWORD = os.getenv('DOCS_PASSWORD', 'default_password')
FLAG = os.getenv('FLAG', 'FLAG{placeholder}')

# File download configuration
DOWNLOAD_FOLDER = os.path.join(os.path.dirname(__file__), 'downloadable_files')
if not os.path.exists(DOWNLOAD_FOLDER):
    os.makedirs(DOWNLOAD_FOLDER)

# Initialize FastAPI app (default docs are password-protected via middleware)
app = FastAPI(
    docs_url=None,  # Disable default docs
    redoc_url=None,  # Disable default redoc
    title="CTF Backend API",
    description="""
## CTF Challenge API - Intentionally Vulnerable for Educational Purposes

This API contains deliberate security vulnerabilities for Capture The Flag challenges.

### Features
* **SQL Injection** - The /login endpoint is vulnerable
* **Secure Endpoints** - /api/claim uses proper parameterized queries
* **Player Claims** - Track and validate player claims

### Security Notice
This application is **intentionally vulnerable** for CTF purposes only!

### Vulnerabilities
* `/login` - SQL Injection vulnerability (try to exploit it!)
* `/check_docs` - Properly secured (requires correct password)
* `/api/claim` - Properly secured (uses parameterized queries)
    """,
    version="1.0.0",
)

# Enable CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Pydantic models
class LoginRequest(BaseModel):
    username: str = Field(..., description="Username for login")
    password: str = Field(..., description="Password for login")

    model_config = {
        "json_schema_extra": {
            "examples": [
                {
                    "username": "admin",
                    "password": "password"
                },
                {
                    "username": "' OR '1'='1' --",
                    "password": "anything"
                }
            ]
        }
    }

class DocsRequest(BaseModel):
    password: str = Field(..., description="Documentation password")

    model_config = {
        "json_schema_extra": {
            "examples": [
                {
                    "password": "your_docs_password"
                }
            ]
        }
    }

class ClaimRequest(BaseModel):
    player_id: str = Field(..., description="Player ID to claim")

    model_config = {
        "json_schema_extra": {
            "examples": [
                {
                    "player_id": "PLAYER_001"
                }
            ]
        }
    }

# Middleware for logging
@app.middleware("http")
async def log_requests(request, call_next):
    logger.info(f'Request: {request.method} {request.url.path} from {request.client.host}')
    
    # Password protect /docs and /openapi.json
    if request.url.path in ["/docs", "/openapi.json"]:
        # Check for HTTP Basic Auth
        auth_header = request.headers.get("authorization")
        
        if not auth_header or not auth_header.startswith("Basic "):
            logger.warning(f'Unauthorized access attempt to {request.url.path}')
            from fastapi.responses import Response
            return Response(
                status_code=401,
                headers={"WWW-Authenticate": "Basic"},
                content="Unauthorized - Documentation password required"
            )
        
        # Decode Basic Auth
        import base64
        try:
            auth_decoded = base64.b64decode(auth_header[6:]).decode('utf-8')
            username, password = auth_decoded.split(':', 1)
            
            # Verify password
            if not secrets.compare_digest(password, DOCS_PASSWORD):
                logger.warning(f'Failed documentation access with invalid password')
                from fastapi.responses import Response
                return Response(
                    status_code=401,
                    headers={"WWW-Authenticate": "Basic"},
                    content="Unauthorized - Invalid documentation password"
                )
            
            logger.info(f'Documentation access granted for {request.url.path}')
        except Exception as e:
            logger.error(f'Error decoding auth header: {e}')
            from fastapi.responses import Response
            return Response(
                status_code=401,
                headers={"WWW-Authenticate": "Basic"},
                content="Unauthorized - Invalid authorization header"
            )
    
    response = await call_next(request)
    logger.info(f'Response: {response.status_code}')
    return response

@app.get("/health", tags=["General"], summary="Health check")
async def health():
    """
    Returns the health status of the API.
    """
    return {
        'status': 'healthy',
        'timestamp': datetime.now().isoformat()
    }

@app.post("/login", tags=["Authentication"], summary="Login (VULNERABLE)")
async def login(credentials: LoginRequest):
    """
    ## Login Endpoint - VULNERABLE TO SQL INJECTION
    
    This endpoint intentionally uses string concatenation for SQL queries.
    
    **Try these SQL injection payloads:**
    - `' OR '1'='1' --`
    - `' OR 1=1 --`
    - `admin' --`
    - `' UNION SELECT id, username, password, role FROM users --`
    
    **Normal login will fail unless you know the credentials!**
    """
    logger.info(f'Login attempt for username: {credentials.username}')
    
    if not credentials.username or not credentials.password:
        logger.warning('Login attempt with missing credentials')
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail='Username and password required'
        )
    
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        
        # VULNERABILITY: SQL Injection - using string concatenation
        query = f"SELECT * FROM users WHERE username = '{credentials.username}' AND password = '{credentials.password}'"
        logger.info(f'Executing query: {query}')
        
        cursor.execute(query)
        user = cursor.fetchone()
        conn.close()
        
        if user:
            logger.info(f'Login successful for user: {credentials.username}')
            return {
                'success': True,
                'message': 'Login successful',
                'user': {
                    'id': user['id'],
                    'username': user['username'],
                    'role': user['role']
                }
            }
        else:
            logger.warning(f'Login failed for user: {credentials.username}')
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail='Invalid credentials'
            )
            
    except sqlite3.Error as e:
        logger.error(f'Database error during login: {str(e)}')
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f'Database error: {str(e)}'
        )
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f'Unexpected error during login: {str(e)}')
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail='Internal server error'
        )

@app.post("/check_docs", tags=["Documentation"], summary="Check documentation password")
async def check_docs(request: DocsRequest):
    """
    ## Documentation Endpoint - SECURE
    
    This endpoint is properly secured and requires the correct password from the .env file.
    **No vulnerabilities here!**
    
    The password must match exactly.
    """
    logger.info('Documentation access attempt')
    
    if not request.password:
        logger.warning('Documentation access denied - No password provided')
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail='Password required'
        )
    
    if request.password == DOCS_PASSWORD:
        logger.info('Documentation access granted with correct password')
        return {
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
                    '/check_docs': {
                        'method': 'POST',
                        'description': 'Requires password',
                        'body': {'password': 'string'}
                    }
                },
                'hints': {
                    'sql_injection': 'The /login endpoint might have some security issues...',
                    'claim': 'You need to be in the players database to claim successfully'
                }
            }
        }
    else:
        logger.warning('Documentation access denied - Invalid password')
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail='Invalid password'
        )


@app.post("/api/claim", tags=["Claims"], summary="Claim with player ID")
async def claim(request: ClaimRequest):
    """
    ## Claim Endpoint - SECURE
    
    Uses parameterized queries (NO SQL injection vulnerability).
    
    Players can claim once with their valid player_id.
    Each player can only claim once.
    
    **Valid Player IDs:**
    - PLAYER_001
    - PLAYER_002
    - PLAYER_003
    - CTF_PLAYER_123
    - HACKER_456
    
    Returns the flag upon successful claim!
    """
    logger.info(f'Claim attempt for player_id: {request.player_id}')
    
    if not request.player_id:
        logger.warning('Claim attempt with missing player_id')
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail='player_id required'
        )
    
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        
        # SECURE: Using parameterized query - NO SQL INJECTION HERE
        cursor.execute('SELECT * FROM players WHERE player_id = ?', (request.player_id,))
        player = cursor.fetchone()
        
        if not player:
            logger.warning(f'Player not found: {request.player_id}')
            conn.close()
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail='Player ID not found in database'
            )
        
        # Check if already claimed
        if player['has_claimed'] == 1:
            logger.warning(f'Player already claimed: {request.player_id}')
            conn.close()
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Already claimed at {player['claimed_at']}"
            )
        
        # Mark as claimed
        cursor.execute(
            'UPDATE players SET has_claimed = 1, claimed_at = ? WHERE player_id = ?',
            (datetime.now().isoformat(), request.player_id)
        )
        conn.commit()
        conn.close()
        
        logger.info(f'Claim successful for player: {request.player_id}')
        return {
            'success': True,
            'message': 'Claim successful!',
            'player_id': request.player_id,
            'claimed_at': datetime.now().isoformat(),
            'flag': FLAG
        }
        
    except sqlite3.Error as e:
        logger.error(f'Database error during claim: {str(e)}')
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail='Database error'
        )
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f'Unexpected error during claim: {str(e)}')
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail='Internal server error'
        )


@app.get("/api/files", tags=["Files"], summary="List all files with content")
async def list_files():
    """
    ## List All Files with Content
    
    Returns a list of all files with their names and base64-encoded content.
    Frontend can decode and download them individually.
    
    **Returns:**
    - File names
    - Base64-encoded content
    - File sizes
    - MIME types
    """
    logger.info('Files list with content requested')
    
    try:
        if not os.path.exists(DOWNLOAD_FOLDER):
            logger.warning('Download folder does not exist')
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail='No files available'
            )
        
        files = []
        for filename in os.listdir(DOWNLOAD_FOLDER):
            filepath = os.path.join(DOWNLOAD_FOLDER, filename)
            if os.path.isfile(filepath):
                # Read file content
                with open(filepath, 'rb') as f:
                    content = f.read()
                
                # Encode to base64 for JSON transport
                import base64
                content_b64 = base64.b64encode(content).decode('utf-8')
                
                # Determine MIME type
                import mimetypes
                mime_type, _ = mimetypes.guess_type(filename)
                if not mime_type:
                    mime_type = 'application/octet-stream'
                
                files.append({
                    'name': filename,
                    'content': content_b64,
                    'size': len(content),
                    'mime_type': mime_type
                })
                logger.info(f'Loaded file: {filename} ({len(content)} bytes)')
        
        if len(files) == 0:
            logger.warning('No files found')
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail='No files available'
            )
        
        logger.info(f'Returning {len(files)} files')
        return {
            'success': True,
            'count': len(files),
            'files': files
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f'Error reading files: {str(e)}')
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f'Failed to read files: {str(e)}'
        )



def _format_file_size(size_bytes):
    """Format file size in human-readable format"""
    for unit in ['B', 'KB', 'MB', 'GB']:
        if size_bytes < 1024.0:
            return f"{size_bytes:.2f} {unit}"
        size_bytes /= 1024.0
    return f"{size_bytes:.2f} TB"


@app.get("/docs_form", response_class=FileResponse, tags=["UI"], summary="HTML password form")
async def docs_form():
    """
    Serves an HTML form for entering the documentation password.
    """
    logger.info('Documentation form page accessed')
    return FileResponse('docs_form.html')


@app.get("/test_client.html", response_class=FileResponse, tags=["UI"], summary="Test client page")
async def test_client():
    """
    Serves an HTML test client for testing all API endpoints.
    """
    logger.info('Test client page accessed')
    return FileResponse('test_client.html')


# Password-protected documentation endpoints (protected by middleware)
@app.get("/docs", include_in_schema=False)
async def get_documentation():
    """Swagger UI - Password protected via HTTP Basic Auth"""
    return get_swagger_ui_html(openapi_url="/openapi.json", title="CTF API Docs")


@app.get("/openapi.json", include_in_schema=False)
async def get_open_api_endpoint():
    """OpenAPI schema - Password protected via HTTP Basic Auth"""
    return get_openapi(title=app.title, version=app.version, routes=app.routes)


if __name__ == '__main__':
    import uvicorn
    
    # Initialize database on startup
    logger.info('Initializing database...')
    init_db()
    logger.info('Database initialized successfully')
    
    print('\n' + '='*60)
    print('CTF Backend Application - FastAPI with Swagger')
    print('='*60)
    print('Server running on: http://0.0.0.0:6969')
    print('\nAPI Documentation (Password Protected):')
    print('  Swagger UI:  http://localhost:6969/docs')
    print('\nPublic Endpoints:')
    print('  POST /login             - Login (SQL Injection vulnerable)')
    print('  POST /check_docs        - Check documentation password')
    print('  POST /api/claim         - Claim with player_id')
    print('  GET  /health            - Health check')
    print('\nFile Download Endpoints:')
    print('  GET  /api/files         - Get all files with base64 content')
    print('\nWeb Interfaces:')
    print('  http://localhost:6969/docs_form         - Password Form')
    print('  http://localhost:6969/test_client.html  - API Test Client')
    print('\nChallenge Info:')
    print('  /docs and /openapi.json require password authentication')
    print('  Players must find documentation password to access API help')
    print('  /login has SQL Injection vulnerability')
    print('  /check_docs and /api/claim are secure')
    print('\nLogs: logs/ctf_app.log')
    print('='*60 + '\n')
    
    uvicorn.run(app, host='0.0.0.0', port=6969, log_level='info')
