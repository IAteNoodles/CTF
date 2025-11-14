# CTF Submission Portal

A cybersecurity-themed CTF (Capture The Flag) submission website with SQLite database backend.

## Features

- 🚩 **Flag Submission System** with real-time validation
- 🔒 **Disqualification System**: 3 consecutive wrong flags = disqualified
- ✅ **Auto-Reset Counter**: Correct flag resets failed attempts to 0
- 💾 **SQLite Database**: Persistent storage of users, submissions, and flags
- 📊 **Real-time Statistics**: Track submissions and success rates
- 🎨 **Hacker-Style UI**: Matrix rain, glitch effects, and cyberpunk theme

## Installation

1. **Install Node.js dependencies:**
   ```bash
   npm install
   ```

2. **Start the server:**
   ```bash
   npm start
   ```

3. **Open your browser:**
   Navigate to `http://localhost:3000`

## How It Works

### Submission Logic:
- **Wrong flag**: Failed attempts counter increases by 1
- **3 wrong flags in a row**: User gets DISQUALIFIED ⚠️
- **Correct flag**: Failed attempts counter RESETS to 0 ✓
- **2 correct + 1 wrong**: Counter resets after each correct flag, so user is safe

### Sample Flags:
The system comes with pre-loaded sample flags:
- `flag{welcome_to_ctf}`
- `flag{you_found_me}`
- `flag{h4ck3r_m0d3}`
- `flag{sql_injection_master}`
- `flag{xss_detected}`

## API Endpoints

### Submit Flag
```
POST /api/submit-flag
Body: { "username": "hacker123", "flag": "flag{...}" }
```

### Get User Stats
```
GET /api/user-stats/:username
```

### Get Global Stats
```
GET /api/stats
```

### Admin: Add Flag
```
POST /api/admin/add-flag
Body: { "flag": "flag{...}", "description": "...", "points": 100 }
```

### Admin: Reset User
```
POST /api/admin/reset-user
Body: { "username": "hacker123" }
```

## Database Schema

### Users Table
- `id`: User ID
- `username`: Unique username
- `failed_attempts`: Number of consecutive failed attempts
- `is_disqualified`: Disqualification status (0 or 1)
- `last_attempt_time`: Timestamp of last submission

### Submissions Table
- `id`: Submission ID
- `username`: Submitter
- `flag`: Submitted flag
- `is_correct`: Correctness (0 or 1)
- `submitted_at`: Submission timestamp

### Correct Flags Table
- `id`: Flag ID
- `flag`: The correct flag
- `description`: Challenge description
- `points`: Points awarded

## Development

Run with auto-reload:
```bash
npm run dev
```

## Technologies Used

- **Frontend**: HTML5, CSS3, JavaScript (Vanilla)
- **Backend**: Node.js, Express.js
- **Database**: SQLite3
- **Fonts**: Orbitron, Share Tech Mono

## Security Note

This is a demo application. For production use:
- Add proper authentication
- Implement rate limiting
- Use environment variables for configuration
- Add HTTPS support
- Sanitize all user inputs

---

**Made with 💀 for CTF enthusiasts**
