const express = require("express");
const router = express.Router();
const db = require("../database");

// Health check
router.get("/health", (req, res) => {
    res.json({
        status: "online",
        application: "Poseidon Unlocked",
        version: "0.4.0"
    });
});

// Get bookmarks
router.get("/bookmarks", (req, res) => {
    const bookmarks = db.prepare(`
    SELECT id, name, url, created_at
    FROM bookmarks
    ORDER BY id DESC
    `).all();

    res.json(bookmarks);
});

// Add bookmark
router.post("/bookmarks", (req, res) => {
    const { name, url } = req.body;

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

    let parsedUrl;

    try {
        parsedUrl = new URL(url);
    } catch {
        return res.status(400).json({
            error: "Invalid URL."
        });
    }

    if (!["http:", "https:"].includes(parsedUrl.protocol)) {
        return res.status(400).json({
            error: "Only HTTP and HTTPS URLs are supported."
        });
    }

    try {
        const result = db.prepare(`
        INSERT INTO bookmarks (name, url)
        VALUES (?, ?)
        `).run(name.trim(), parsedUrl.href);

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

        res.status(500).json({
            error: "Could not save bookmark."
        });
    }
});

// Delete bookmark
router.delete("/bookmarks/:id", (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
        return res.status(400).json({
            error: "Invalid bookmark ID."
        });
    }

    const result = db.prepare(`
    DELETE FROM bookmarks WHERE id = ?
    `).run(id);

    if (result.changes === 0) {
        return res.status(404).json({
            error: "Bookmark not found."
        });
    }

    res.json({ success: true });
});

module.exports = router;
