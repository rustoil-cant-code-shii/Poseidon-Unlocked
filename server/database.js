import Database from "better-sqlite3";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dataDirectory = path.join(__dirname, "data");
fs.mkdirSync(dataDirectory, { recursive: true });

const db = new Database(path.join(dataDirectory, "poseidon.db"));

db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");
db.pragma("busy_timeout = 5000");

function tableExists(name) {
    return Boolean(
        db.prepare(
            "SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?"
        ).get(name)
    );
}

db.exec(`
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL COLLATE NOCASE UNIQUE,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
`);

const migrate = db.transaction(() => {
    // Preserve compatibility with older session database layouts.
    if (tableExists("sessions")) {
        const sessionColumns = db
        .prepare("PRAGMA table_info(sessions)")
        .all();

        if (!sessionColumns.some(column => column.name === "data")) {
            if (!tableExists("sessions_legacy")) {
                db.exec(
                    "ALTER TABLE sessions RENAME TO sessions_legacy"
                );
            } else {
                db.exec("DROP TABLE sessions");
            }
        }
    }

    db.exec(`
    CREATE TABLE IF NOT EXISTS sessions (
        id TEXT PRIMARY KEY,
        data TEXT NOT NULL,
        expires_at INTEGER NOT NULL
    );
    `);

    // Preserve old bookmarks whose account ownership is unknown.
    if (tableExists("bookmarks")) {
        const columns = db
        .prepare("PRAGMA table_info(bookmarks)")
        .all();

        if (!columns.some(column => column.name === "user_id")) {
            if (!tableExists("bookmarks_legacy")) {
                db.exec(
                    "ALTER TABLE bookmarks RENAME TO bookmarks_legacy"
                );
            } else {
                db.exec("DROP TABLE bookmarks");
            }
        }
    }

    db.exec(`
    CREATE TABLE IF NOT EXISTS bookmarks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        name TEXT NOT NULL,
        url TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(user_id, url),
                                          FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS settings (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        key TEXT NOT NULL,
        value TEXT NOT NULL,
        UNIQUE(user_id, key),
                                         FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        title TEXT NOT NULL DEFAULT '',
        url TEXT NOT NULL,
        visited_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_history_user_visited
    ON history(user_id, visited_at DESC);

    CREATE INDEX IF NOT EXISTS idx_bookmarks_user
    ON bookmarks(user_id);
    `);
});

migrate();

export default db;
