import express from "express";
import crypto from "node:crypto";
import db from "../database.js";

const router = express.Router();
const loginAttempts = new Map();
const SESSION_COOKIE = "poseidon.sid";
const MAX_HISTORY_ENTRIES = 500;

function passwordHash(password, salt = crypto.randomBytes(16).toString("hex")) {
    const hash = crypto.scryptSync(password, salt, 64).toString("hex");
    return `scrypt:${salt}:${hash}`;
}

function verifyPassword(password, stored) {
    try {
        const [algorithm, salt, expectedHex] = stored.split(":");

        if (algorithm !== "scrypt" || !salt || !expectedHex) {
            return false;
        }

        const expected = Buffer.from(expectedHex, "hex");
        const actual = crypto.scryptSync(password, salt, expected.length);

        return expected.length === actual.length &&
        crypto.timingSafeEqual(expected, actual);
    } catch {
        return false;
    }
}

function validUsername(value) {
    return typeof value === "string" &&
    /^[A-Za-z0-9_]{3,24}$/.test(value);
}

function validPassword(value) {
    return typeof value === "string" &&
    value.length >= 10 &&
    value.length <= 128;
}

function authRequired(req, res, next) {
    if (!req.session.userId) {
        return res.status(401).json({
            error: "Please sign in to continue."
        });
    }

    next();
}

function sameOriginIfProvided(req, res, next) {
    const origin = req.get("origin");

    if (origin) {
        try {
            if (new URL(origin).host !== req.get("host")) {
                return res.status(403).json({
                    error: "Cross-origin request blocked."
                });
            }
        } catch {
            return res.status(403).json({
                error: "Invalid request origin."
            });
        }
    }

    next();
}

function attemptState(req) {
    const key = req.ip || req.socket.remoteAddress || "unknown";
    const now = Date.now();

    let state = loginAttempts.get(key);

    if (!state || now - state.startedAt > 15 * 60 * 1000) {
        state = {
            startedAt: now,
            count: 0
        };

        loginAttempts.set(key, state);
    }

    return { key, state };
}

function regenerateSession(req) {
    return new Promise((resolve, reject) => {
        req.session.regenerate(error =>
        error ? reject(error) : resolve()
        );
    });
}

function saveSession(req) {
    return new Promise((resolve, reject) => {
        req.session.save(error =>
        error ? reject(error) : resolve()
        );
    });
}

function validateWebUrl(value) {
    if (
        typeof value !== "string" ||
        !value.trim() ||
        value.length > 2048
    ) {
        return null;
    }

    try {
        const parsed = new URL(value);

        if (
            !["http:", "https:"].includes(parsed.protocol) ||
            parsed.username ||
            parsed.password ||
            !parsed.hostname
        ) {
            return null;
        }

        return parsed.href;
    } catch {
        return null;
    }
}

// Health
router.get("/health", (req, res) => {
    res.json({
        status: "online",
        application: "Poseidon Unlocked",
        version: "0.6.0",
        browserMode: "local-test-site"
    });
});

// Authentication
router.get("/auth/me", (req, res) => {
    if (!req.session.userId) {
        return res.json({ authenticated: false });
    }

    const user = db.prepare(`
    SELECT id, username, created_at
    FROM users
    WHERE id = ?
    `).get(req.session.userId);

    if (!user) {
        return req.session.destroy(() =>
        res.json({ authenticated: false })
        );
    }

    res.json({
        authenticated: true,
        user
    });
});

router.post("/auth/register", sameOriginIfProvided, async (req, res) => {
    const { username, password } = req.body || {};

    if (!validUsername(username)) {
        return res.status(400).json({
            error: "Username must be 3–24 characters using letters, numbers, or underscores."
        });
    }

    if (!validPassword(password)) {
        return res.status(400).json({
            error: "Password must be between 10 and 128 characters."
        });
    }

    try {
        const result = db.prepare(`
        INSERT INTO users (username, password_hash)
        VALUES (?, ?)
        `).run(username, passwordHash(password));

        await regenerateSession(req);

        req.session.userId = Number(result.lastInsertRowid);
        req.session.username = username;

        await saveSession(req);

        res.status(201).json({
            authenticated: true,
            user: {
                id: Number(result.lastInsertRowid),
                             username
            }
        });
    } catch (error) {
        if (error.code === "SQLITE_CONSTRAINT_UNIQUE") {
            return res.status(409).json({
                error: "That username is already taken."
            });
        }

        console.error("Registration failed:", error);

        res.status(500).json({
            error: "Could not create your account."
        });
    }
});

router.post("/auth/login", sameOriginIfProvided, async (req, res) => {
    const { username, password } = req.body || {};
    const { key, state } = attemptState(req);

    if (state.count >= 8) {
        return res.status(429).json({
            error: "Too many sign-in attempts. Wait 15 minutes and try again."
        });
    }

    state.count++;

    if (
        typeof username !== "string" ||
        typeof password !== "string" ||
        username.length > 24 ||
        password.length > 128
    ) {
        return res.status(400).json({
            error: "Enter a valid username and password."
        });
    }

    const user = db.prepare(`
    SELECT id, username, password_hash
    FROM users
    WHERE username = ?
    `).get(username);

    if (!user || !verifyPassword(password, user.password_hash)) {
        return res.status(401).json({
            error: "Incorrect username or password."
        });
    }

    try {
        await regenerateSession(req);

        req.session.userId = user.id;
        req.session.username = user.username;

        await saveSession(req);

        loginAttempts.delete(key);

        res.json({
            authenticated: true,
            user: {
                id: user.id,
                username: user.username
            }
        });
    } catch (error) {
        console.error("Login session failed:", error);

        res.status(500).json({
            error: "Could not start your session."
        });
    }
});

router.post("/auth/logout", sameOriginIfProvided, (req, res) => {
    const oldSessionId = req.sessionID;

    req.app.locals.closeBrowserSession?.(oldSessionId);

    req.session.destroy(error => {
        if (error) {
            return res.status(500).json({
                error: "Could not sign out."
            });
        }

        res.clearCookie(SESSION_COOKIE, {
            httpOnly: true,
            sameSite: "strict",
            secure: process.env.NODE_ENV === "production",
            path: "/"
        });

        res.json({ success: true });
    });
});

// Bookmarks
router.get("/bookmarks", authRequired, (req, res) => {
    const bookmarks = db.prepare(`
    SELECT id, name, url, created_at
    FROM bookmarks
    WHERE user_id = ?
    ORDER BY id DESC
    `).all(req.session.userId);

    res.json(bookmarks);
});

router.post(
    "/bookmarks",
    authRequired,
    sameOriginIfProvided,
    (req, res) => {
        const { name, url } = req.body || {};

        if (
            typeof name !== "string" ||
            typeof url !== "string" ||
            !name.trim() ||
            name.length > 100 ||
            url.length > 2048
        ) {
            return res.status(400).json({
                error: "Invalid bookmark information."
            });
        }

        const parsedUrl = validateWebUrl(url);

        if (!parsedUrl) {
            return res.status(400).json({
                error: "Only credential-free HTTP and HTTPS URLs are supported."
            });
        }

        try {
            const result = db.prepare(`
            INSERT INTO bookmarks (user_id, name, url)
            VALUES (?, ?, ?)
            `).run(req.session.userId, name.trim(), parsedUrl);

            res.status(201).json({
                success: true,
                id: result.lastInsertRowid
            });
        } catch (error) {
            if (error.code === "SQLITE_CONSTRAINT_UNIQUE") {
                return res.status(409).json({
                    error: "This bookmark already exists."
                });
            }

            console.error("Bookmark save failed:", error);

            res.status(500).json({
                error: "Could not save bookmark."
            });
        }
    }
);

router.delete(
    "/bookmarks/:id",
    authRequired,
    sameOriginIfProvided,
    (req, res) => {
        const id = Number(req.params.id);

        if (!Number.isSafeInteger(id) || id <= 0) {
            return res.status(400).json({
                error: "Invalid bookmark ID."
            });
        }

        const result = db.prepare(
            "DELETE FROM bookmarks WHERE id = ? AND user_id = ?"
        ).run(id, req.session.userId);

        if (!result.changes) {
            return res.status(404).json({
                error: "Bookmark not found."
            });
        }

        res.json({ success: true });
    }
);

// Browsing history
router.get("/history", authRequired, (req, res) => {
    try {
        const history = db.prepare(`
        SELECT id, title, url, visited_at
        FROM history
        WHERE user_id = ?
        ORDER BY visited_at DESC, id DESC
        LIMIT ?
        `).all(req.session.userId, MAX_HISTORY_ENTRIES);

        res.json(history);
    } catch (error) {
        console.error("History retrieval failed:", error);

        res.status(500).json({
            error: "Could not retrieve browsing history."
        });
    }
});

router.post(
    "/history",
    authRequired,
    sameOriginIfProvided,
    (req, res) => {
        const { title, url } = req.body || {};

        const parsedUrl = validateWebUrl(url);

        if (!parsedUrl) {
            return res.status(400).json({
                error: "Invalid history URL."
            });
        }

        if (
            title !== undefined &&
            (typeof title !== "string" || title.length > 300)
        ) {
            return res.status(400).json({
                error: "Invalid page title."
            });
        }

        try {
            const result = db.prepare(`
            INSERT INTO history (user_id, title, url)
            VALUES (?, ?, ?)
            `).run(
                req.session.userId,
                title?.trim() || "",
                   parsedUrl
            );

            // Keep the newest 500 entries for this account.
            db.prepare(`
            DELETE FROM history
            WHERE user_id = ?
            AND id NOT IN (
                SELECT id
                FROM history
                WHERE user_id = ?
                ORDER BY visited_at DESC, id DESC
                LIMIT ?
            )
            `).run(
                req.session.userId,
                req.session.userId,
                MAX_HISTORY_ENTRIES
            );

            res.status(201).json({
                success: true,
                id: result.lastInsertRowid
            });
        } catch (error) {
            console.error("History save failed:", error);

            res.status(500).json({
                error: "Could not save browsing history."
            });
        }
    }
);

router.delete(
    "/history/:id",
    authRequired,
    sameOriginIfProvided,
    (req, res) => {
        const id = Number(req.params.id);

        if (!Number.isSafeInteger(id) || id <= 0) {
            return res.status(400).json({
                error: "Invalid history entry ID."
            });
        }

        const result = db.prepare(`
        DELETE FROM history
        WHERE id = ? AND user_id = ?
        `).run(id, req.session.userId);

        if (!result.changes) {
            return res.status(404).json({
                error: "History entry not found."
            });
        }

        res.json({ success: true });
    }
);

router.delete(
    "/history",
    authRequired,
    sameOriginIfProvided,
    (req, res) => {
        try {
            const result = db.prepare(`
            DELETE FROM history
            WHERE user_id = ?
            `).run(req.session.userId);

            res.json({
                success: true,
                deleted: result.changes
            });
        } catch (error) {
            console.error("History clearing failed:", error);

            res.status(500).json({
                error: "Could not clear browsing history."
            });
        }
    }
);

export default router;
