import session from "express-session";
import db from "./database.js";

export default class SQLiteSessionStore extends session.Store {
    get(sid, callback) {
        try {
            const row = db.prepare(
                "SELECT data, expires_at FROM sessions WHERE id = ?"
            ).get(sid);

            if (!row) return callback(null, null);
            if (row.expires_at <= Date.now()) {
                db.prepare("DELETE FROM sessions WHERE id = ?").run(sid);
                return callback(null, null);
            }

            callback(null, JSON.parse(row.data));
        } catch (error) {
            callback(error);
        }
    }

    set(sid, value, callback = () => {}) {
        try {
            const cookieExpiry = value.cookie?.expires
            ? new Date(value.cookie.expires).getTime()
            : Date.now() + 24 * 60 * 60 * 1000;

            db.prepare(`
            INSERT INTO sessions (id, data, expires_at)
            VALUES (?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
            data = excluded.data,
            expires_at = excluded.expires_at
            `).run(sid, JSON.stringify(value), cookieExpiry);

            callback(null);
        } catch (error) {
            callback(error);
        }
    }

    destroy(sid, callback = () => {}) {
        try {
            db.prepare("DELETE FROM sessions WHERE id = ?").run(sid);
            callback(null);
        } catch (error) {
            callback(error);
        }
    }

    touch(sid, value, callback = () => {}) {
        try {
            const expiry = value.cookie?.expires
            ? new Date(value.cookie.expires).getTime()
            : Date.now() + 24 * 60 * 60 * 1000;

            db.prepare(
                "UPDATE sessions SET expires_at = ? WHERE id = ?"
            ).run(expiry, sid);

            callback(null);
        } catch (error) {
            callback(error);
        }
    }
}
