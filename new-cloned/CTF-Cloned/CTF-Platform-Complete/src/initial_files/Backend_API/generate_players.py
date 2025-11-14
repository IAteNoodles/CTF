#!/usr/bin/env python3
"""
Generate Random Player Entries for CTF Database

This script creates 100 random player entries that can be claimed using the API.
Each player gets a unique player_id in various formats.
"""

import sqlite3
import random
import string
import logging
from datetime import datetime

# Database configuration
DB_PATH = 'ctf_database.db'

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


def generate_random_player_id(index: int) -> str:
    """
    Generate a random player ID in various formats.
    
    Args:
        index: The player number (0-99)
    
    Returns:
        A unique player ID string
    """
    formats = [
        # Format 1: PLAYER_XXX (padded number)
        lambda i: f"PLAYER_{i:03d}",
        
        # Format 2: CTF_XXX (padded number)
        lambda i: f"CTF_{i:04d}",
        
        # Format 3: HACKER_XXX (random hex)
        lambda i: f"HACKER_{random.randint(1000, 9999):04X}",
        
        # Format 4: USR_XXXXXX (random alphanumeric)
        lambda i: f"USR_{''.join(random.choices(string.ascii_uppercase + string.digits, k=6))}",
        
        # Format 5: TEAM_XXX (team format)
        lambda i: f"TEAM_{random.choice(['RED', 'BLUE', 'GREEN', 'YELLOW'])}_{i:02d}",
        
        # Format 6: Random hex ID
        lambda i: f"{''.join(random.choices(string.hexdigits.upper(), k=8))}",
        
        # Format 7: UUID-like format
        lambda i: f"{random.randint(1000, 9999):04X}-{random.randint(1000, 9999):04X}",
        
        # Format 8: Elite speak player
        lambda i: f"PL4Y3R_{i:03d}",
        
        # Format 9: Flag hunter format
        lambda i: f"FLAG_HUNTER_{random.randint(100, 999)}",
        
        # Format 10: Cyber format
        lambda i: f"CYBER_{random.choice(['NINJA', 'GHOST', 'PHANTOM', 'SHADOW'])}_{i:02d}",
    ]
    
    # Select format based on index to ensure variety
    format_func = formats[index % len(formats)]
    return format_func(index)


def get_db_connection():
    """Get a connection to the SQLite database."""
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def check_database_exists():
    """Check if database exists and has the players table."""
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='players'")
        result = cursor.fetchone()
        conn.close()
        return result is not None
    except sqlite3.Error:
        return False


def generate_players(count: int = 100, clear_existing: bool = False):
    """
    Generate random player entries in the database.
    
    Args:
        count: Number of players to generate (default: 100)
        clear_existing: Whether to clear existing players first (default: False)
    """
    if not check_database_exists():
        logger.error("Database not found or players table doesn't exist!")
        logger.error("Please run 'python db.py' first to initialize the database.")
        return
    
    conn = get_db_connection()
    cursor = conn.cursor()
    
    try:
        # Optionally clear existing players
        if clear_existing:
            cursor.execute("DELETE FROM players")
            logger.info("Cleared existing players from database")
        
        # Get existing player count
        cursor.execute("SELECT COUNT(*) as count FROM players")
        existing_count = cursor.fetchone()['count']
        
        logger.info(f"Current players in database: {existing_count}")
        logger.info(f"Generating {count} new random players...")
        
        # Generate player entries
        players_added = 0
        players_skipped = 0
        
        for i in range(count):
            # Generate unique player ID
            max_attempts = 10
            player_id = None
            
            for attempt in range(max_attempts):
                candidate_id = generate_random_player_id(i + existing_count)
                
                # Check if player_id already exists
                cursor.execute("SELECT player_id FROM players WHERE player_id = ?", (candidate_id,))
                if cursor.fetchone() is None:
                    player_id = candidate_id
                    break
            
            if player_id is None:
                logger.warning(f"Could not generate unique ID for player {i+1}")
                players_skipped += 1
                continue
            
            # Insert player
            cursor.execute(
                "INSERT INTO players (player_id, has_claimed) VALUES (?, 0)",
                (player_id,)
            )
            players_added += 1
            
            # Log progress every 20 players
            if (i + 1) % 20 == 0:
                logger.info(f"  Generated {i + 1}/{count} players...")
        
        conn.commit()
        
        # Get final count
        cursor.execute("SELECT COUNT(*) as count FROM players")
        final_count = cursor.fetchone()['count']
        
        # Summary
        logger.info("=" * 60)
        logger.info("GENERATION COMPLETE!")
        logger.info("=" * 60)
        logger.info(f"Players added: {players_added}")
        logger.info(f"Players skipped (duplicates): {players_skipped}")
        logger.info(f"Total players in database: {final_count}")
        logger.info("=" * 60)
        
        # Show sample of generated players
        cursor.execute("SELECT player_id FROM players ORDER BY id DESC LIMIT 10")
        sample_players = cursor.fetchall()
        
        print("\n" + "=" * 60)
        print("SAMPLE OF GENERATED PLAYERS (Last 10):")
        print("=" * 60)
        for idx, player in enumerate(sample_players, 1):
            print(f"  {idx}. {player['player_id']}")
        print("=" * 60)
        
        print("\n✅ All players can now be claimed using the API!")
        print(f"   POST /api/claim with player_id to claim rewards")
        print("=" * 60)
        
    except sqlite3.IntegrityError as e:
        conn.rollback()
        logger.error(f"Database integrity error: {e}")
    except Exception as e:
        conn.rollback()
        logger.error(f"Error generating players: {e}")
    finally:
        conn.close()


def show_statistics():
    """Show database statistics."""
    if not check_database_exists():
        logger.error("Database not found!")
        return
    
    conn = get_db_connection()
    cursor = conn.cursor()
    
    try:
        # Total players
        cursor.execute("SELECT COUNT(*) as total FROM players")
        total = cursor.fetchone()['total']
        
        # Claimed players
        cursor.execute("SELECT COUNT(*) as claimed FROM players WHERE has_claimed = 1")
        claimed = cursor.fetchone()['claimed']
        
        # Unclaimed players
        unclaimed = total - claimed
        
        print("\n" + "=" * 60)
        print("DATABASE STATISTICS")
        print("=" * 60)
        print(f"Total Players:     {total}")
        print(f"Claimed:           {claimed} ({(claimed/total*100) if total > 0 else 0:.1f}%)")
        print(f"Unclaimed:         {unclaimed} ({(unclaimed/total*100) if total > 0 else 0:.1f}%)")
        print("=" * 60)
        
        # Show some unclaimed players
        if unclaimed > 0:
            cursor.execute("SELECT player_id FROM players WHERE has_claimed = 0 LIMIT 5")
            unclaimed_sample = cursor.fetchall()
            
            print("\nSAMPLE UNCLAIMED PLAYERS:")
            print("-" * 60)
            for player in unclaimed_sample:
                print(f"  • {player['player_id']}")
            if unclaimed > 5:
                print(f"  ... and {unclaimed - 5} more")
            print("=" * 60)
        
    finally:
        conn.close()


def main():
    """Main function with CLI interface."""
    import sys
    
    print("\n" + "=" * 60)
    print("CTF PLAYER GENERATOR")
    print("=" * 60)
    print()
    
    if len(sys.argv) > 1:
        command = sys.argv[1].lower()
        
        if command == 'stats':
            show_statistics()
            return
        elif command == 'clear':
            print("⚠️  WARNING: This will clear ALL existing players!")
            response = input("Are you sure? (yes/no): ")
            if response.lower() == 'yes':
                generate_players(count=100, clear_existing=True)
            else:
                print("Cancelled.")
            return
        elif command.isdigit():
            count = int(command)
            generate_players(count=count, clear_existing=False)
            return
        else:
            print("Usage:")
            print("  python generate_players.py           # Generate 100 players")
            print("  python generate_players.py <number>  # Generate <number> players")
            print("  python generate_players.py clear     # Clear and generate 100 new")
            print("  python generate_players.py stats     # Show database statistics")
            return
    
    # Default: Generate 100 players
    generate_players(count=100, clear_existing=False)
    print()
    show_statistics()


if __name__ == '__main__':
    main()
