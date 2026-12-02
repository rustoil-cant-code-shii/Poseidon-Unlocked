POSEIDON UNLOCKED 0.6.0
=======================

This is a LOCAL DEVELOPMENT BUILD with:
- Username/password registration and login.
- SQLite-backed user accounts and persistent sessions.
- Per-account bookmarks.
- A browser workspace with per-account isolated Playwright contexts.
- A bundled local test website for testing screenshots, mouse, keyboard,
  navigation, and tab behavior.

IMPORTANT BROWSER LIMITATION
----------------------------
The browser engine intentionally loads ONLY the bundled local test site at
http://127.0.0.1:<PORT>/test-site/. Requests to external websites are blocked.
This package does not provide an unrestricted web proxy, school/work filter
bypass, or public relay. External quick-access links open in your normal browser.

REQUIREMENTS
------------
- Node.js 22 or newer (Node 26 recommended).
- npm.
- Playwright Chromium and its Linux runtime libraries.

INSTALL
-------
1. Extract the ZIP.
2. Open a terminal in the extracted PoseidonUnlocked directory.
3. Install dependencies:

   npm install

4. Install the Playwright browser:

   npx playwright install chromium

   If Chromium reports missing Linux libraries on CachyOS/Arch, install the
   dependencies listed by Playwright's error message or consult Playwright's
   Linux installation documentation.

5. Create a local environment file and a strong session secret (Fish shell):

   printf 'SESSION_SECRET=%s\nNODE_ENV=development\nPORT=3000\n' (openssl rand -hex 32) > .env

6. Start Poseidon:

   npm run dev

7. Open:

   http://127.0.0.1:3000

ACCOUNT NOTES
-------------
- Create an account from the Sign in menu.
- Usernames: 3–24 letters, numbers, or underscores.
- Passwords: 10–128 characters.
- Passwords are hashed with Node.js scrypt; they are never stored as plaintext.
- Accounts, bookmarks, and login sessions are stored in server/data/poseidon.db.
- Use a unique password. Do not reuse an important password.
- The old global bookmarks database is preserved as bookmarks_legacy if found,
  but those unowned records are not shown to any account.

DEVELOPMENT CHECKS
------------------
Run syntax checks:

   node --check server/server.js
   node --check server/session-store.js
   node --check server/database.js
   node --check server/routes/api.js
   node --check server/routes/browser.js
   node --check js/app.js

Run the test command:

   npm test

SECURITY / DEPLOYMENT
---------------------
This package binds only to 127.0.0.1 and refuses NODE_ENV=production.
Do not expose it to a LAN or the public internet. A public service would need
a separately designed and independently reviewed deployment architecture,
including HTTPS, secure cookie configuration, process isolation, abuse
controls, resource quotas, monitoring, backups, and a safe browsing model.
