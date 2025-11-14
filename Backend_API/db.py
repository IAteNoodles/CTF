import sqlite3
import logging
import os

logger = logging.getLogger(__name__)

DB_PATH = 'ctf_database.db'


def init_db():
    """Initialize the SQLite database with users and players tables."""
    logger.info("Initializing database...")
    
    # Remove existing database for fresh start
    if os.path.exists(DB_PATH):
        os.remove(DB_PATH)
        logger.info("Removed existing database")
    
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    
    # Create users table
    cursor.execute('''
        CREATE TABLE users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT NOT NULL UNIQUE,
            password TEXT NOT NULL,
            role TEXT DEFAULT 'user'
        )
    ''')
    
    # Create players table for claims
    cursor.execute('''
        CREATE TABLE players (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            player_id TEXT NOT NULL UNIQUE,
            has_claimed INTEGER DEFAULT 0,
            claimed_at TIMESTAMP
        )
    ''')
    
    # Seed data - admin and some dummy users
    users = [
        ('admin', 'admin_p4ssw0rd_h4rd_2_gu3ss', 'admin'),
        ('user1', 'password123', 'user'),
        ('user2', 'qwerty456', 'user'),
        ('guest', 'guest', 'guest')
    ]
    
    cursor.executemany(
        'INSERT INTO users (username, password, role) VALUES (?, ?, ?)',
        users
    )
    
    # Seed players data
    players = [
        ('PLAYER_001',),
        ('PLAYER_002',),
        ('PLAYER_003',),
        ('CTF_PLAYER_123',),
        ('HACKER_456',)
    ]
    
    cursor.executemany(
        'INSERT INTO players (player_id) VALUES (?)',
        players
    )
    
    conn.commit()
    conn.close()
    
    logger.info(f"Database initialized with {len(users)} users and {len(players)} players")
    print(f"[DB] Created database with {len(users)} users and {len(players)} players")
    print("[DB] Admin credentials: admin / admin_p4ssw0rd_h4rd_2_gu3ss")


def get_db_connection():
    """Get a connection to the SQLite database."""
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


if __name__ == '__main__':
    # Setup basic logging for standalone execution
    logging.basicConfig(
        level=logging.INFO,
        format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
    )
    init_db()
