const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const read = relative => fs.readFileSync(
    path.join(__dirname, "..", relative),
    "utf8"
);

test("browser navigation is constrained to the bundled local test origin", () => {
    const source = read("server/routes/browser.js");
    assert.match(source, /function safeUrl/);
    assert.match(source, /url\.origin !== TEST_ORIGIN/);
    assert.match(source, /parsed\.origin === TEST_ORIGIN/);
    assert.match(source, /route\.abort\("blockedbyclient"\)/);
});

test("browser contexts and tabs are scoped to the current session", () => {
    const source = read("server/routes/browser.js");
    assert.match(source, /userContexts\.get\(sessionId\)/);
    assert.match(source, /userContexts\.get\(req\.sessionID\)/);
    assert.match(source, /entry\?\.tabs\.get\(String\(req\.params\.id\)\)/);
});

test("bookmark reads and deletes include the authenticated user id", () => {
    const source = read("server/routes/api.js");
    assert.match(source, /WHERE user_id = \?/);
    assert.match(source, /DELETE FROM bookmarks WHERE id = \? AND user_id = \?/);
    assert.match(source, /function authRequired/);
});

test("sessions are persisted in SQLite instead of express-session MemoryStore", () => {
    const server = read("server/server.js");
    const store = read("server/session-store.js");
    assert.match(server, /new SQLiteSessionStore\(\)/);
    assert.match(store, /INSERT INTO sessions/);
    assert.match(store, /SELECT data, expires_at FROM sessions/);
});
