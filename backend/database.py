
import sqlite3
from pathlib import Path

DATABASE_PATH = Path(__file__).resolve().parent / "dailymiles.db"


def get_db_connection():
    connection = sqlite3.connect(DATABASE_PATH)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    return connection


def initialize_database():
    connection = get_db_connection()

    # Create users table
    connection.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT NOT NULL UNIQUE COLLATE NOCASE,
            password_hash TEXT NOT NULL,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        )
    """)

    # Add status column if missing
    user_columns = connection.execute(
        "PRAGMA table_info(users)"
    ).fetchall()

    user_column_names = [
        column["name"] for column in user_columns
    ]

    if "status" not in user_column_names:
        connection.execute("""
            ALTER TABLE users
            ADD COLUMN status TEXT NOT NULL DEFAULT 'Available'
        """)

    # Create journeys table
    connection.execute("""
        CREATE TABLE IF NOT EXISTS journeys (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            journey_date TEXT NOT NULL,
            start_location TEXT NOT NULL,
            destination TEXT NOT NULL,
            transport_mode TEXT NOT NULL,
            cost REAL NOT NULL CHECK(cost >= 0),
            duration REAL NOT NULL CHECK(duration > 0),
            distance REAL CHECK(distance IS NULL OR distance >= 0),
            notes TEXT DEFAULT '',
            created_at TEXT DEFAULT CURRENT_TIMESTAMP,
            updated_at TEXT DEFAULT CURRENT_TIMESTAMP
        )
    """)

    # Add user_id to existing journeys table if missing
    journey_columns = connection.execute(
        "PRAGMA table_info(journeys)"
    ).fetchall()

    journey_column_names = [
        column["name"] for column in journey_columns
    ]

    if "user_id" not in journey_column_names:
        connection.execute("""
            ALTER TABLE journeys
            ADD COLUMN user_id INTEGER REFERENCES users(id) ON DELETE CASCADE
        """)

    # Create password reset tokens table
    connection.execute("""
        CREATE TABLE IF NOT EXISTS password_reset_tokens (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            token_hash TEXT NOT NULL UNIQUE,
            expires_at TEXT NOT NULL,
            used_at TEXT DEFAULT NULL,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id)
                REFERENCES users(id)
                ON DELETE CASCADE
        )
    """)

    # Create indexes
    connection.execute("""
        CREATE INDEX IF NOT EXISTS idx_journey_date
        ON journeys(journey_date)
    """)

    connection.execute("""
        CREATE INDEX IF NOT EXISTS idx_transport_mode
        ON journeys(transport_mode)
    """)

    connection.execute("""
        CREATE INDEX IF NOT EXISTS idx_journey_user
        ON journeys(user_id)
    """)

    connection.execute("""
        CREATE INDEX IF NOT EXISTS idx_reset_token_hash
        ON password_reset_tokens(token_hash)
    """)

    connection.execute("""
        CREATE INDEX IF NOT EXISTS idx_reset_user
        ON password_reset_tokens(user_id)
    """)

    connection.commit()
    connection.close()

    print("DailyMiles database initialized successfully!")


if __name__ == "__main__":
    initialize_database()
