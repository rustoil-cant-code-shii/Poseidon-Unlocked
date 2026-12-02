import express from "express";
import { createServer } from "node:http";
import helmet from "helmet";
import session from "express-session";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { server as wisp } from "@mercuryworkshop/wisp-js/server";
import db from "./database.js";
import SQLiteSessionStore from "./session-store.js";
import apiRouter from "./routes/api.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.join(__dirname, "..");

const app = express();
const server = createServer(app);

const PORT = Number(process.env.PORT || 3000);
const HOST = "127.0.0.1";

if (!Number.isInteger(PORT) || PORT < 1024 || PORT > 65535) {
    throw new Error("PORT must be an integer between 1024 and 65535.");
}

const sessionSecret = process.env.SESSION_SECRET;
if (!sessionSecret || sessionSecret.length < 32) {
    throw new Error("SESSION_SECRET must be set to at least 32 characters. See README-SETUP.txt.");
}

if (process.env.NODE_ENV === "production") {
    throw new Error(
        "This build is for local development only. Public deployment requires a separately reviewed security architecture."
    );
}

app.disable("x-powered-by");
app.use(helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false
}));

app.use(express.json({ limit: "32kb" }));
app.use(express.urlencoded({ extended: false, limit: "16kb" }));

const sessionStore = new SQLiteSessionStore();
app.use(session({
    name: "poseidon.sid",
    secret: sessionSecret,
    store: sessionStore,
    resave: false,
    saveUninitialized: false,
    rolling: true,
    cookie: {
        httpOnly: true,
        secure: false,
        sameSite: "strict",
        path: "/",
        maxAge: 24 * 60 * 60 * 1000
    }
}));

// API Routes (Authentication, Bookmarks, etc.)
app.use("/api", apiRouter);

// Serve Scramjet static distribution assets directly from node_modules
app.use("/scramjet", express.static(path.join(rootDir, "node_modules/@mercuryworkshop/scramjet/dist")));

// Serve Scramjet controller assets (controller.sw.js, controller.inject.js, controller.api.js)
app.use("/controller", express.static(path.join(rootDir, "node_modules/@mercuryworkshop/scramjet-controller/dist")));

// Serve the Epoxy transport (browser side of the Wisp connection)
app.use("/epoxy", express.static(path.join(rootDir, "node_modules/@mercuryworkshop/epoxy-transport/dist")));

// Serve static frontend assets from root
app.use(express.static(rootDir, {
    etag: true,
    maxAge: "1h"
}));

app.get("/", (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.sendFile(path.join(rootDir, "index.html"));
});

// Handle Wisp WebSocket upgrades for Scramjet / Proxy-Transports
server.on("upgrade", (req, socket, head) => {
    if (req.url.endsWith("/wisp/")) {
        wisp.routeRequest(req, socket, head);
    } else {
        socket.end();
    }
});

app.use((req, res) => {
    res.status(404).json({ error: "Resource not found." });
});

app.use((error, req, res, next) => {
    console.error("Unhandled request error:", error);
    if (res.headersSent) return next(error);
    res.status(500).json({ error: "An unexpected server error occurred." });
});

server.listen(PORT, HOST, () => {
    console.log("======================================");
    console.log("          POSEIDON UNLOCKED");
    console.log("======================================");
    console.log(`Local app: http://${HOST}:${PORT}`);
    console.log("Accounts: enabled");
    console.log("Proxy: Scramjet + Wisp client-side mode");
    console.log("Network exposure: localhost only");
    console.log("======================================");
});

let shuttingDown = false;
async function shutdown(signal) {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`\n${signal}: shutting down Poseidon...`);

    server.close(async () => {
        try {
            await db.close?.();
        } catch {}
        process.exit(0);
    });

    setTimeout(() => process.exit(1), 5000).unref();
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
