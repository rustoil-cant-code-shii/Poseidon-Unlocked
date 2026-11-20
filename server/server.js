const express = require("express");
const helmet = require("helmet");
const session = require("express-session");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const HOST = "127.0.0.1";

const sessionSecret = process.env.SESSION_SECRET;

if (!sessionSecret) {
    throw new Error(
        "SESSION_SECRET is missing. Set it before starting Poseidon."
    );
}

app.use(helmet({
    contentSecurityPolicy: false
}));

app.use(express.json({ limit: "32kb" }));
app.use(express.urlencoded({ extended: false, limit: "32kb" }));

app.use(session({
    name: "poseidon.sid",
    secret: sessionSecret,
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        secure: false,
        sameSite: "lax",
        maxAge: 24 * 60 * 60 * 1000
    }
}));

app.use("/api", require("./routes/api"));
app.use("/api/browser", require("./routes/browser"));

const root = path.join(__dirname, "..");

app.use("/css", express.static(path.join(root, "css")));
app.use("/js", express.static(path.join(root, "js")));
app.use("/test-site", express.static(path.join(root, "public", "test-site")));

app.get("/", (req, res) => {
    res.sendFile(path.join(root, "index.html"));
});

app.use((req, res) => {
    res.status(404).json({
        error: "Resource not found."
    });
});

app.listen(PORT, HOST, () => {
    console.log("----------------------------------");
    console.log("       POSEIDON UNLOCKED");
    console.log("----------------------------------");
    console.log(`Server: http://${HOST}:${PORT}`);
    console.log("Status: Online");
    console.log("Browser prototype: local test site only");
    console.log("----------------------------------");
});
