
const express = require("express");
const { chromium } = require("playwright");

const router = express.Router();

const TEST_URL = "http://127.0.0.1:3000/test-site/";
const TEST_ORIGIN = new URL(TEST_URL).origin;
const VIEWPORT = { width: 1280, height: 800 };

let browser = null;
let context = null;
let nextTabId = 1;

const tabs = new Map();

function getTab(id) {
    return tabs.get(String(id)) || null;
}

function isRunning(tab) {
    return Boolean(tab && !tab.page.isClosed());
}

function safeUrl(value) {
    if (typeof value !== "string") return null;

    try {
        const url = new URL(value, TEST_URL);

        if (
            url.origin !== TEST_ORIGIN ||
            !url.pathname.startsWith("/test-site/")
        ) {
            return null;
        }

        return url.href;
    } catch {
        return null;
    }
}

function tabInfo(tab) {
    return {
        id: tab.id,
        title: tab.page.isClosed()
        ? "Closed"
        : tab.page.title().catch(() => "Untitled"),
        url: tab.page.isClosed() ? "" : tab.page.url()
    };
}

async function createTab(url = TEST_URL) {
    if (!context) {
        throw new Error("Browser context is not running.");
    }

    const page = await context.newPage();
    page.setDefaultTimeout(5000);

    const id = String(nextTabId++);

    const tab = {
        id,
        page,
        busy: false
    };

    tabs.set(id, tab);

    page.on("close", () => {
        tabs.delete(id);
    });

    await page.goto(url, {
        waitUntil: "domcontentloaded"
    });

    return tab;
}

async function withTab(req, res, action) {
    const tab = getTab(req.params.id);

    if (!isRunning(tab)) {
        return res.status(404).json({
            error: "This browser tab does not exist."
        });
    }

    if (tab.busy) {
        return res.status(409).json({
            error: "This tab is busy. Try again shortly."
        });
    }

    tab.busy = true;

    try {
        const result = await action(tab.page);

        return result === undefined
        ? res.json({ success: true })
        : result;
    } catch (error) {
        console.error("Tab action failed:", error.message);

        return res.status(500).json({
            error: "The browser action failed.",
            detail: error.message
        });
    } finally {
        tab.busy = false;
    }
}

// Overall browser status
router.get("/status", async (req, res) => {
    res.json({
        running: Boolean(browser && browser.isConnected()),
             tabs: tabs.size
    });
});

// List tabs
router.get("/tabs", async (req, res) => {
    const result = [];

    for (const tab of tabs.values()) {
        if (!isRunning(tab)) continue;

        result.push({
            id: tab.id,
            title: await tab.page.title().catch(() => "Untitled"),
                    url: tab.page.url()
        });
    }

    res.json({ tabs: result });
});

// Start browser and initial tab
router.post("/start", async (req, res) => {
    try {
        if (!browser || !browser.isConnected()) {
            browser = await chromium.launch({
                headless: true,
                args: ["--no-sandbox"]
            });

            context = await browser.newContext({
                viewport: VIEWPORT,
                deviceScaleFactor: 1
            });

            browser.on("disconnected", () => {
                browser = null;
                context = null;
                tabs.clear();
            });
        }

        let tab = [...tabs.values()].find(isRunning);

        if (!tab) {
            tab = await createTab();
        }

        res.json({
            success: true,
            id: tab.id,
            title: await tab.page.title(),
                 url: tab.page.url()
        });
    } catch (error) {
        console.error("Browser startup failed:", error);

        res.status(500).json({
            error: "Could not start the browser.",
            detail: error.message
        });
    }
});

// Create a new independent tab
router.post("/tabs", async (req, res) => {
    if (!browser || !browser.isConnected() || !context) {
        return res.status(409).json({
            error: "Start the browser first."
        });
    }

    const requestedUrl = req.body?.url || TEST_URL;
    const url = safeUrl(requestedUrl);

    if (!url) {
        return res.status(400).json({
            error: "Only the local Poseidon test site is enabled."
        });
    }

    try {
        const tab = await createTab(url);

        res.status(201).json({
            success: true,
            id: tab.id,
            title: await tab.page.title(),
                             url: tab.page.url()
        });
    } catch (error) {
        res.status(500).json({
            error: "Could not create a browser tab.",
            detail: error.message
        });
    }
});

// Tab screenshot
router.get("/tabs/:id/screenshot", (req, res) => {
    return withTab(req, res, async page => {
        const image = await page.screenshot({
            type: "png",
            animations: "disabled"
        });

        res.setHeader("Content-Type", "image/png");
        res.setHeader("Cache-Control", "no-store");

        return res.send(image);
    });
});

// Navigate an individual tab
router.post("/tabs/:id/navigate", (req, res) => {
    const url = safeUrl(req.body?.url);

    if (!url) {
        return res.status(400).json({
            error: "Only the local Poseidon test site is enabled."
        });
    }

    return withTab(req, res, async page => {
        await page.goto(url, {
            waitUntil: "domcontentloaded"
        });

        return res.json({
            success: true,
            title: await page.title(),
                        url: page.url()
        });
    });
});

// Click
router.post("/tabs/:id/click", (req, res) => {
    const { x, y } = req.body || {};

    if (
        typeof x !== "number" ||
        typeof y !== "number" ||
        !Number.isFinite(x) ||
        !Number.isFinite(y) ||
        x < 0 || y < 0 ||
        x > VIEWPORT.width || y > VIEWPORT.height
    ) {
        return res.status(400).json({
            error: "Invalid click coordinates."
        });
    }

    return withTab(req, res, async page => {
        await page.mouse.click(x, y);
    });
});

// Type text
router.post("/tabs/:id/type", (req, res) => {
    const { text } = req.body || {};

    if (typeof text !== "string" || text.length > 500) {
        return res.status(400).json({
            error: "Text must be under 500 characters."
        });
    }

    return withTab(req, res, async page => {
        await page.keyboard.type(text);
    });
});

// Keyboard
router.post("/tabs/:id/key", (req, res) => {
    const allowedKeys = new Set([
        "Enter", "Tab", "Escape", "Backspace",
        "ArrowUp", "ArrowDown", "ArrowLeft",
        "ArrowRight", "Space"
    ]);

    const { key } = req.body || {};

    if (!allowedKeys.has(key)) {
        return res.status(400).json({
            error: "That key is not enabled."
        });
    }

    return withTab(req, res, async page => {
        await page.keyboard.press(key);
    });
});

// Back
router.post("/tabs/:id/back", (req, res) =>
withTab(req, res, async page => {
    await page.goBack({
        waitUntil: "domcontentloaded"
    }).catch(() => {});
})
);

// Forward
router.post("/tabs/:id/forward", (req, res) =>
withTab(req, res, async page => {
    await page.goForward({
        waitUntil: "domcontentloaded"
    }).catch(() => {});
})
);

// Reload
router.post("/tabs/:id/reload", (req, res) =>
withTab(req, res, async page => {
    await page.reload({
        waitUntil: "domcontentloaded"
    });
})
);

// Close one tab
router.delete("/tabs/:id", async (req, res) => {
    const tab = getTab(req.params.id);

    if (!isRunning(tab)) {
        return res.status(404).json({
            error: "Tab not found."
        });
    }

    try {
        await tab.page.close();
        tabs.delete(tab.id);

        res.json({ success: true });
    } catch (error) {
        res.status(500).json({
            error: "Could not close this tab."
        });
    }
});

// Close entire browser
router.post("/close", async (req, res) => {
    try {
        if (browser) await browser.close();

        browser = null;
        context = null;
        tabs.clear();

        res.json({ success: true });
    } catch (error) {
        res.status(500).json({
            error: "Could not close the browser."
        });
    }
});

module.exports = router;
