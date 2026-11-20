POSEIDON UNLOCKED v0.5.0 — LOCAL BROWSER ENGINE PROTOTYPE
========================================================

This adds a local Playwright-controlled Chromium browser to your existing
Poseidon Unlocked Express app. It is a prototype, not yet a general-purpose
browser or a Scramjet/Rammerhead replacement. The browser is deliberately
restricted to the local test page for this first milestone.

1. Copy the included "server" and "public" folders into your existing
   ~/Projects/PoseidonUnlocked folder, merging folders if prompted.

2. From the project root, install Playwright:

   npm install playwright

3. Install Chromium for Playwright:

   npx playwright install chromium

   On Linux, if Playwright reports missing system dependencies, run:

   npx playwright install-deps chromium

4. Replace server/server.js with the included server/server.js file.

5. Start Poseidon:

   SESSION_SECRET="$(openssl rand -hex 32)" npm run dev

6. Open:

   http://127.0.0.1:3000/test-site/

7. Test the engine API in another terminal:

   curl -X POST http://127.0.0.1:3000/api/browser/start

   Open the screenshot in a browser:
   http://127.0.0.1:3000/api/browser/screenshot

   Check browser status:
   curl http://127.0.0.1:3000/api/browser/status

   Close the browser:
   curl -X POST http://127.0.0.1:3000/api/browser/close

IMPORTANT
- This prototype binds the server to 127.0.0.1 (your own computer).
- Navigation is restricted to the local test page.
- Do not expose this development server to the public internet.
- The next step after this passes is connecting the screenshot and input
  endpoints to Poseidon's browser tab UI, then planning a properly secured,
  authorized browsing architecture.
