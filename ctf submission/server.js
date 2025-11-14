const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname)));

// Initialize SQLite Database
const db = new sqlite3.Database('./ctf_submissions.db', (err) => {
    if (err) {
        console.error('Error opening database:', err.message);
    } else {
        console.log('Connected to SQLite database');
        initializeDatabase();
    }
});

// Create tables
function initializeDatabase() {
    // Users table with password for SQL injection challenge
    db.run(`CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        role TEXT DEFAULT 'user',
        failed_attempts INTEGER DEFAULT 0,
        is_disqualified INTEGER DEFAULT 0,
        last_attempt_time DATETIME,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS submissions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT NOT NULL,
        flag TEXT NOT NULL,
        is_correct INTEGER NOT NULL,
        submitted_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (username) REFERENCES users(username)
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS correct_flags (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        flag TEXT UNIQUE NOT NULL,
        description TEXT,
        points INTEGER DEFAULT 100,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // Insert correct flags from environment variables
    const sampleFlags = [
        process.env.FLAG_1 || 'flag{welcome_to_ctf}',
        process.env.FLAG_2 || 'flag{sql_injection_master}'
    ];

    const stmt = db.prepare('INSERT OR IGNORE INTO correct_flags (flag, description, points) VALUES (?, ?, ?)');
    sampleFlags.forEach((flag, index) => {
        stmt.run(flag, `Challenge ${index + 1}`, (index + 1) * 100);
    });
    stmt.finalize();

    // Insert default admin user for SQL injection practice
    db.run(`INSERT OR IGNORE INTO users (username, password, role) VALUES ('admin', 'admin', 'admin')`, (err) => {
        if (err) console.error('Error inserting admin user:', err);
    });

    console.log('Database initialized successfully');
}

// API: Login (VULNERABLE TO SQL INJECTION - intentional for CTF)
app.post('/api/login', (req, res) => {
    const { username, password } = req.body;

    if (!username || !password) {
        return res.status(400).json({
            success: false,
            message: 'Username and password required'
        });
    }

    // VULNERABLE SQL QUERY - NO PARAMETERIZATION!
    // This is intentionally vulnerable for CTF challenges
    const query = `SELECT * FROM users WHERE username = '${username}' AND password = '${password}'`;
    
    console.log('SQL Query:', query); // For debugging - helps players understand the injection

    db.all(query, [], (err, rows) => {
        if (err) {
            console.error('SQL Error:', err.message);
            return res.json({
                success: false,
                message: 'SQL Error: ' + err.message,
                sql_injection_hint: 'Try using SQL injection techniques like UNION, OR, comments (--), etc.'
            });
        }

        if (rows && rows.length > 0) {
            // Successful login
            const user = rows[0];
            return res.json({
                success: true,
                message: 'Login successful!',
                user: {
                    username: user.username,
                    role: user.role || 'user'
                },
                flag: rows.length > 1 ? process.env.FLAG_2 : null // Extra reward for finding multiple rows
            });
        } else {
            return res.json({
                success: false,
                message: 'Invalid credentials',
                hint: 'Default credentials: admin/admin or try SQL injection'
            });
        }
    });
});

// API: Submit Flag
app.post('/api/submit-flag', (req, res) => {
    const { username, flag } = req.body;

    if (!username || !flag) {
        return res.status(400).json({
            success: false,
            message: 'Username and flag are required'
        });
    }

    // Check if user is disqualified
    db.get('SELECT * FROM users WHERE username = ?', [username], (err, user) => {
        if (err) {
            console.error('Database error:', err);
            return res.status(500).json({
                success: false,
                message: 'Database error occurred'
            });
        }

        // Check if user is disqualified
        if (user && user.is_disqualified === 1) {
            return res.json({
                success: false,
                disqualified: true,
                message: 'ACCESS DENIED',
                details: 'You have been disqualified due to multiple incorrect attempts. Contact administrator for appeal.'
            });
        }

        // Check if flag is correct
        db.get('SELECT * FROM correct_flags WHERE flag = ?', [flag], (err, correctFlag) => {
            if (err) {
                console.error('Database error:', err);
                return res.status(500).json({
                    success: false,
                    message: 'Database error occurred'
                });
            }

            const isCorrect = correctFlag !== undefined;

            // Record submission
            db.run(
                'INSERT INTO submissions (username, flag, is_correct) VALUES (?, ?, ?)',
                [username, flag, isCorrect ? 1 : 0],
                function(err) {
                    if (err) {
                        console.error('Error recording submission:', err);
                    }
                }
            );

            if (isCorrect) {
                // Flag is correct - reset failed attempts
                if (user) {
                    db.run(
                        'UPDATE users SET failed_attempts = 0, last_attempt_time = CURRENT_TIMESTAMP WHERE username = ?',
                        [username]
                    );
                } else {
                    db.run(
                        'INSERT INTO users (username, failed_attempts, last_attempt_time) VALUES (?, 0, CURRENT_TIMESTAMP)',
                        [username]
                    );
                }

                return res.json({
                    success: true,
                    message: 'FLAG ACCEPTED',
                    details: `Congratulations! You've successfully captured the flag.`,
                    points: correctFlag.points,
                    failed_attempts: 0
                });
            } else {
                // Flag is incorrect - increment failed attempts
                const currentFailedAttempts = user ? user.failed_attempts : 0;
                const newFailedAttempts = currentFailedAttempts + 1;

                if (newFailedAttempts >= 3) {
                    // Disqualify user
                    if (user) {
                        db.run(
                            'UPDATE users SET failed_attempts = ?, is_disqualified = 1, last_attempt_time = CURRENT_TIMESTAMP WHERE username = ?',
                            [newFailedAttempts, username]
                        );
                    } else {
                        db.run(
                            'INSERT INTO users (username, failed_attempts, is_disqualified, last_attempt_time) VALUES (?, ?, 1, CURRENT_TIMESTAMP)',
                            [username, newFailedAttempts]
                        );
                    }

                    return res.json({
                        success: false,
                        disqualified: true,
                        message: 'DISQUALIFIED',
                        details: 'Maximum incorrect attempts reached. You have been disqualified from this CTF.',
                        failed_attempts: newFailedAttempts
                    });
                } else {
                    // Update failed attempts
                    if (user) {
                        db.run(
                            'UPDATE users SET failed_attempts = ?, last_attempt_time = CURRENT_TIMESTAMP WHERE username = ?',
                            [newFailedAttempts, username]
                        );
                    } else {
                        db.run(
                            'INSERT INTO users (username, failed_attempts, last_attempt_time) VALUES (?, ?, CURRENT_TIMESTAMP)',
                            [username, newFailedAttempts]
                        );
                    }

                    return res.json({
                        success: false,
                        message: 'INVALID FLAG',
                        details: `Incorrect flag. Attempts remaining: ${3 - newFailedAttempts}`,
                        failed_attempts: newFailedAttempts,
                        attempts_remaining: 3 - newFailedAttempts
                    });
                }
            }
        });
    });
});

// API: Get User Stats
app.get('/api/user-stats/:username', (req, res) => {
    const { username } = req.params;

    db.get('SELECT * FROM users WHERE username = ?', [username], (err, user) => {
        if (err) {
            return res.status(500).json({ success: false, message: 'Database error' });
        }

        if (!user) {
            return res.json({
                success: true,
                failed_attempts: 0,
                is_disqualified: false,
                attempts_remaining: 3
            });
        }

        res.json({
            success: true,
            failed_attempts: user.failed_attempts,
            is_disqualified: user.is_disqualified === 1,
            attempts_remaining: Math.max(0, 3 - user.failed_attempts),
            last_attempt: user.last_attempt_time
        });
    });
});

// API: Get Global Stats
app.get('/api/stats', (req, res) => {
    db.all(`
        SELECT 
            (SELECT COUNT(*) FROM submissions) as total_submissions,
            (SELECT COUNT(*) FROM submissions WHERE is_correct = 1) as successful_submissions,
            (SELECT COUNT(*) FROM users WHERE is_disqualified = 1) as disqualified_users,
            (SELECT COUNT(DISTINCT username) FROM users) as total_users
    `, [], (err, rows) => {
        if (err) {
            return res.status(500).json({ success: false, message: 'Database error' });
        }

        const stats = rows[0];
        const successRate = stats.total_submissions > 0 
            ? Math.round((stats.successful_submissions / stats.total_submissions) * 100) 
            : 0;

        res.json({
            success: true,
            total_submissions: stats.total_submissions,
            successful_submissions: stats.successful_submissions,
            success_rate: successRate,
            disqualified_users: stats.disqualified_users,
            total_users: stats.total_users
        });
    });
});

// API: Admin - Add Flag
app.post('/api/admin/add-flag', (req, res) => {
    const { flag, description, points } = req.body;

    db.run(
        'INSERT INTO correct_flags (flag, description, points) VALUES (?, ?, ?)',
        [flag, description || 'No description', points || 100],
        function(err) {
            if (err) {
                return res.status(400).json({
                    success: false,
                    message: 'Flag already exists or database error'
                });
            }

            res.json({
                success: true,
                message: 'Flag added successfully',
                id: this.lastID
            });
        }
    );
});

// API: Admin - Reset User
app.post('/api/admin/reset-user', (req, res) => {
    const { username } = req.body;

    db.run(
        'UPDATE users SET failed_attempts = 0, is_disqualified = 0 WHERE username = ?',
        [username],
        function(err) {
            if (err) {
                return res.status(500).json({
                    success: false,
                    message: 'Database error'
                });
            }

            res.json({
                success: true,
                message: 'User reset successfully'
            });
        }
    );
});

// Graceful shutdown
process.on('SIGINT', () => {
    db.close((err) => {
        if (err) {
            console.error('Error closing database:', err.message);
        } else {
            console.log('Database connection closed');
        }
        process.exit(0);
    });
});

app.listen(PORT, () => {
    console.log(`🚩 CTF Server running on http://localhost:${PORT}`);
    console.log(`📊 Database: ctf_submissions.db`);
});
