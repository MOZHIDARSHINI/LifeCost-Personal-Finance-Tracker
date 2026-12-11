
import sqlite3

DATABASE = "lifecost.db"


def get_db_connection():
    conn = sqlite3.connect(DATABASE)
    conn.row_factory = sqlite3.Row
    return conn


def add_column_if_missing(conn, table, column, definition):
    columns = [
        row["name"]
        for row in conn.execute(f"PRAGMA table_info({table})").fetchall()
    ]

    if column not in columns:
        conn.execute(
            f"ALTER TABLE {table} ADD COLUMN {column} {definition}"
        )


def init_db():
    conn = get_db_connection()

    # USERS TABLE
    conn.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL
        )
    """)

    # TRANSACTIONS TABLE
    conn.execute("""
        CREATE TABLE IF NOT EXISTS transactions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            type TEXT NOT NULL,
            title TEXT NOT NULL,
            amount REAL NOT NULL,
            date TEXT NOT NULL,
            category TEXT,
            note TEXT,
            FOREIGN KEY (user_id) REFERENCES users(id)
        )
    """)

    # SETTINGS TABLE
    conn.execute("""
        CREATE TABLE IF NOT EXISTS settings (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER UNIQUE NOT NULL,
            monthly_salary REAL DEFAULT 0,
            savings_target REAL DEFAULT 0,
            fixed_bills REAL DEFAULT 0,
            monthly_budget REAL DEFAULT 0,
            FOREIGN KEY (user_id) REFERENCES users(id)
        )
    """)

    # ADD MISSING COLUMNS TO EXISTING SETTINGS TABLE
    add_column_if_missing(
        conn, "settings", "monthly_salary", "REAL DEFAULT 0"
    )

    add_column_if_missing(
        conn, "settings", "savings_target", "REAL DEFAULT 0"
    )

    add_column_if_missing(
        conn, "settings", "fixed_bills", "REAL DEFAULT 0"
    )

    add_column_if_missing(
        conn, "settings", "monthly_budget", "REAL DEFAULT 0"
    )

    # INDEXES FOR FASTER USER TRANSACTION LOOKUPS
    conn.execute("""
        CREATE INDEX IF NOT EXISTS idx_transactions_user_date
        ON transactions(user_id, date)
    """)

    conn.commit()
    conn.close()


if __name__ == "__main__":
    init_db()
    print("LifeCost database updated successfully!")
