import express from "express";
import crypto from "node:crypto";
import { promisify } from "node:util";
import db from "../database.js";

const router = express.Router();
const scrypt = promisify(crypto.scrypt);

const SESSION_COOKIE = "poseidon.sid";
const MAX_HISTORY_ENTRIES = 500;

// ------------------------------------------
// Rate limits (kept in memory, per visitor IP)
// ------------------------------------------

const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const MAX_LOGIN_ATTEMPTS_PER_USER = 8;
const MAX_LOGIN_ATTEMPTS_PER_IP = 60;

const REGISTER_WINDOW_MS = 60 * 60 * 1000;
const MAX_REGISTRATIONS_PER_IP = 20;

const loginUserAttempts = new Map();
const loginIpAttempts = new Map();
const registerAttempts = new Map();

function clientKey(req) {
    return req.ip || req.socket.remoteAddress || "unknown";
}

function getAttemptState(map, key, windowMs) {
    const now = Date.now();

    let state = map.get(key);

    if (!state || now - state.startedAt > windowMs) {
        state = {
            startedAt: now,
            count: 0
        };

        map.set(key, state);
    }

    return state;
}

// Remove expired entries so the maps don't grow forever
setInterval(() => {
    const now = Date.now();

    [
        [loginUserAttempts, LOGIN_WINDOW_MS],
        [loginIpAttempts, LOGIN_WINDOW_MS],
        [registerAttempts, REGISTER_WINDOW_MS]
    ].forEach(([map, windowMs]) => {
        for (const [key, state] of map) {
            if (now - state.startedAt > windowMs) {
                map.delete(key);
            }
        }
    });
}, 10 * 60 * 1000).unref();

// ------------------------------------------
// Passwords
// ------------------------------------------

async function passwordHash(password, salt = crypto.randomBytes(16).toString("hex")) {
    const hash = (await scrypt(password, salt, 64)).toString("hex");

    return `scrypt:${salt}:${hash}`;
}

async function verifyPassword(password, stored) {
    try {
        const [algorithm, salt, expectedHex] = String(stored).split(":");

        if (algorithm !== "scrypt" || !salt || !expectedHex) {
            return false;
        }

        const expected = Buffer.from(expectedHex, "hex");
        const actual = await scrypt(password, salt, expected.length);

        return expected.length === actual.length &&
        crypto.timingSafeEqual(expected, actual);
    } catch {
        return false;
    }
}

// A throwaway hash, so login takes about the same time
// whether or not the username exists
let dummyHashPromise = null;

function getDummyHash() {
    dummyHashPromise ??= passwordHash("poseidon-dummy-password");

    return dummyHashPromise;
}

// ------------------------------------------
// Validation and helpers
// ------------------------------------------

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

// ------------------------------------------
// Health
// ------------------------------------------

router.get("/health", (req, res) => {
    res.json({
        status: "ok",
        application: "Poseidon Unlocked",
        version: "0.6.0"
    });
});

// ------------------------------------------
// Authentication
// ------------------------------------------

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

    const registerState = getAttemptState(
        registerAttempts,
        clientKey(req),
                                          REGISTER_WINDOW_MS
    );

    if (registerState.count >= MAX_REGISTRATIONS_PER_IP) {
        return res.status(429).json({
            error: "Too many accounts created from this network. Try again later."
        });
    }

    registerState.count++;

    try {
        const hash = await passwordHash(password);

        const result = db.prepare(`
        INSERT INTO users (username, password_hash)
        VALUES (?, ?)
        `).run(username, hash);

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

    const ip = clientKey(req);
    const userKey = `${ip}|${username.toLowerCase()}`;

    const ipState = getAttemptState(loginIpAttempts, ip, LOGIN_WINDOW_MS);
    const userState = getAttemptState(loginUserAttempts, userKey, LOGIN_WINDOW_MS);

    if (
        userState.count >= MAX_LOGIN_ATTEMPTS_PER_USER ||
        ipState.count >= MAX_LOGIN_ATTEMPTS_PER_IP
    ) {
        return res.status(429).json({
            error: "Too many sign-in attempts. Wait 15 minutes and try again."
        });
    }

    ipState.count++;
    userState.count++;

    const user = db.prepare(`
    SELECT id, username, password_hash
    FROM users
    WHERE username = ?
    `).get(username);

    const storedHash = user ? user.password_hash : await getDummyHash();
    const passwordOk = await verifyPassword(password, storedHash);

    if (!user || !passwordOk) {
        return res.status(401).json({
            error: "Incorrect username or password."
        });
    }

    try {
        await regenerateSession(req);

        req.session.userId = user.id;
        req.session.username = user.username;

        await saveSession(req);

        // A successful sign-in shouldn't count against this network's limits
        loginUserAttempts.delete(userKey);
        ipState.count = Math.max(0, ipState.count - 1);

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
            secure: process.env.PUBLIC_MODE === "true",
            path: "/"
        });

        res.json({ success: true });
    });
});

// ------------------------------------------
// Bookmarks
// ------------------------------------------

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

// ------------------------------------------
// Browsing history
// ------------------------------------------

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
