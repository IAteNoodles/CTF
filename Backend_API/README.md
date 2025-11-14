# CTF Backend Application

A deliberately vulnerable Flask backend application for CTF (Capture The Flag) challenges.

## Features

- **SQL Injection Vulnerability**: The `/login` endpoint uses string concatenation for SQL queries
- **Secure Documentation**: The `/docs` endpoint requires password (NO vulnerabilities)
- **Claim System**: Players can claim once with their player_id
- **CORS Enabled**: All routes have CORS enabled
- **Comprehensive Logging**: All requests, responses, and errors are logged

## Setup

1. Install dependencies:
```bash
pip install -r requirements.txt
```

2. Configure environment variables:
```bash
cp .env.example .env
# Edit .env with your values
```

3. Run the application:
```bash
python app.py
```

The server will start on `http://0.0.0.0:6000`

## Endpoints

### GET /
Returns API information and available endpoints.

### GET /api
Public API information endpoint (NO authentication required).

### POST /login
Login endpoint vulnerable to SQL injection.

**Request:**
```json
{
    "username": "admin",
    "password": "password"
}
```

**Vulnerability**: Uses string concatenation for SQL queries instead of parameterized queries.

**Exploitation Example:**
```json
{
    "username": "admin' OR '1'='1' --",
    "password": "anything"
}
```

### POST /docs
Documentation endpoint with password protection (SECURE - no vulnerabilities).

**Request:**
```json
{
    "password": "your_docs_password"
}
```

**Note**: Password comes from `.env` file. NO vulnerabilities here - you need the correct password.

### POST /api/claim
Claim endpoint for players (SECURE - uses parameterized queries).

**Request:**
```json
{
    "player_id": "PLAYER_001"
}
```

**Response on success:**
```json
{
    "success": true,
    "message": "Claim successful!",
    "player_id": "PLAYER_001",
    "claimed_at": "2025-11-12T20:30:00",
    "flag": "FLAG{...}"
}
```

**Note**: Each player can only claim once. Valid player IDs are in the database.

### GET /health
Health check endpoint.

## Database

The application uses SQLite with the following schema:

**users table:**
- id (INTEGER PRIMARY KEY)
- username (TEXT)
- password (TEXT)
- role (TEXT)

**players table:**
- id (INTEGER PRIMARY KEY)
- player_id (TEXT UNIQUE)
- has_claimed (INTEGER, 0 or 1)
- claimed_at (TIMESTAMP)

**Default users:**
- admin / admin_p4ssw0rd_h4rd_2_gu3ss (admin role)
- user1 / password123 (user role)
- user2 / qwerty456 (user role)
- guest / guest (guest role)

**Default players:**
- PLAYER_001
- PLAYER_002
- PLAYER_003
- CTF_PLAYER_123
- HACKER_456

## Logs

All application logs are stored in `logs/ctf_app.log` with rotation enabled.

## Testing

Open `test_client.html` in your browser to test all endpoints with a simple UI.

## Security Notice

⚠️ **This application is intentionally vulnerable and should ONLY be used for educational purposes in a controlled CTF environment. Do NOT deploy this in production or expose it to the internet.**

## CTF Challenge Flow

1. **Reconnaissance**: Access `/api` to learn about available endpoints
2. **SQL Injection**: Exploit `/login` to extract credentials or bypass authentication
3. **Get Password**: Use SQL injection to find the docs password or admin credentials
4. **Access Docs**: Use correct password with `/docs` to get hints
5. **Claim**: Submit your player_id to `/api/claim` to get the flag

## Hints

- `/login` is vulnerable to SQL injection - try different payloads
- `/docs` requires the actual password - no bypass tricks work here
- `/api/claim` needs a valid player_id from the database
- Check the logs to see what queries are being executed
