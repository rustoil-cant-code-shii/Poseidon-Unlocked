// ==========================================
// Poseidon Unlocked — Main Application
// ==========================================

// ------------------------------------------
// DOM references
// ------------------------------------------

const pages = document.querySelectorAll(".page");
const navItems = document.querySelectorAll(".nav-item");

const pageTitle = document.getElementById("current-page");
const sidebar = document.getElementById("sidebar");
const menuToggle = document.getElementById("menu-toggle");
const serverStatus = document.getElementById("server-status");

const browserUrl = document.getElementById("browser-url");
const browserForm = document.getElementById("browser-form");
const browserFrameHost = document.getElementById("browser-frame-host");
const browserTabsElement = document.getElementById("browser-tabs");

const browserWelcome = document.getElementById("browser-welcome");
const browserError = document.getElementById("browser-error");
const browserViewer = document.getElementById("browser-viewer");

const backButton = document.getElementById("browser-back");
const forwardButton = document.getElementById("browser-forward");
const refreshButton = document.getElementById("browser-refresh");
const homeButton = document.getElementById("browser-home");
const externalButton = document.getElementById("browser-external");
const errorExternalButton = document.getElementById("browser-error-external");

const historyPanel = document.getElementById("browser-history-panel");
const historyList = document.getElementById("browser-history-list");
const historyToggle = document.getElementById("browser-history-toggle");
const historyClose = document.getElementById("browser-history-close");

const bookmarkButton = document.getElementById("browser-bookmark");
const bookmarkList = document.getElementById("bookmark-list");
const addBookmarkButton = document.getElementById("add-bookmark");

const quickGrid = document.querySelector(".quick-grid");

const authDialog = document.getElementById("auth-dialog");
const authClose = document.getElementById("auth-close");
const authForms = document.getElementById("auth-forms");
const authMessage = document.getElementById("auth-message");
const authAccount = document.getElementById("auth-account");
const authUsername = document.getElementById("auth-username");
const logoutButton = document.getElementById("logout-button");

const loginForm = document.getElementById("login-form");
const registerForm = document.getElementById("register-form");

const loginTab = document.getElementById("auth-show-login");
const registerTab = document.getElementById("auth-show-register");

// ------------------------------------------
// Injected styles
// ------------------------------------------

// Keeps hidden tab iframes from showing as a blank white block,
// and makes the viewer fill the screen in fullscreen mode.
const poseidonStyles = document.createElement("style");

poseidonStyles.textContent = `
.browser-frame[hidden] {
    display: none !important;
}

#browser-viewer:fullscreen {
display: flex;
flex-direction: column;
width: 100vw;
height: 100vh;
margin: 0;
border: 0;
border-radius: 0;
background: #0b1220;
}

#browser-viewer:fullscreen .browser-frame-host {
flex: 1;
width: 100%;
height: 100%;
}

#browser-viewer:fullscreen .browser-frame {
width: 100% !important;
height: 100% !important;
min-height: 0 !important;
}
`;

document.head.appendChild(poseidonStyles);

// ------------------------------------------
// Fullscreen button (added next to the external-link button)
// ------------------------------------------

const fullscreenButton = document.createElement("button");

fullscreenButton.id = "browser-fullscreen";
fullscreenButton.type = "button";
fullscreenButton.title = "Fullscreen";
fullscreenButton.setAttribute("aria-label", "Fullscreen");
fullscreenButton.textContent = "⛶";
fullscreenButton.disabled = true;

externalButton?.before(fullscreenButton);

// ------------------------------------------
// Application state
// ------------------------------------------

let currentUser = null;

let currentUrl = "";
let currentTitle = "Poseidon";

let bookmarks = [];
let savedHistory = [];

// Browser tabs
let browserTabs = [];
let activeTabId = null;
let nextTabId = 1;

let browserFrame = null;

// ------------------------------------------
// Utilities
// ------------------------------------------

function $(selector, parent = document) {
    return parent.querySelector(selector);
}

function setVisible(element, visible) {
    if (!element) return;

    element.hidden = !visible;
}

function setText(element, value) {
    if (element) {
        element.textContent = value;
    }
}

function showMessage(message, type = "info") {
    if (!authMessage) return;

    authMessage.textContent = message;
    authMessage.dataset.type = type;
}

function escapeText(value) {
    return String(value ?? "");
}

function normalizeUrl(value) {
    const input = String(value ?? "").trim();

    if (!input) return null;

    let destination = input;

    if (!/^https?:\/\//i.test(destination)) {
        if (/^[a-z0-9-]+(\.[a-z0-9-]+)+([/:?#].*)?$/i.test(destination)) {
            destination = `https://${destination}`;
        } else {
            return null;
        }
    }

    try {
        const parsed = new URL(destination);

        if (!["http:", "https:"].includes(parsed.protocol)) {
            return null;
        }

        if (!parsed.hostname || parsed.username || parsed.password) {
            return null;
        }

        return parsed.href;
    } catch {
        return null;
    }
}

function resolveDestination(value) {
    const input = String(value ?? "").trim();

    if (!input) return null;

    const directUrl = normalizeUrl(input);

    if (directUrl) return directUrl;

    const searchEngine =
    document.getElementById("search-engine")?.value || "google";

    const engines = {
        google: "https://www.google.com/search?q=",
        duckduckgo: "https://duckduckgo.com/?q=",
        bing: "https://www.bing.com/search?q="
    };

    const base = engines[searchEngine] || engines.google;

    return `${base}${encodeURIComponent(input)}`;
}

// ------------------------------------------
// Scramjet proxy helpers
// ------------------------------------------

// proxy.js is a module and finishes starting after this file runs,
// so we wait for it the first time a page is loaded.
function whenProxyReady(timeoutMs = 15000) {
    if (window.poseidonProxy) {
        return Promise.resolve(window.poseidonProxy);
    }

    if (window.poseidonProxyError) {
        return Promise.reject(window.poseidonProxyError);
    }

    return new Promise((resolve, reject) => {
        function onReady() {
            clearTimeout(timer);
            resolve(window.poseidonProxy);
        }

        const timer = setTimeout(() => {
            window.removeEventListener("poseidon-proxy-ready", onReady);

            reject(
                window.poseidonProxyError ||
                new Error("The proxy took too long to start.")
            );
        }, timeoutMs);

        window.addEventListener("poseidon-proxy-ready", onReady, {
            once: true
        });
    });
}

// Turns the tab's iframe into a Scramjet frame (once), then loads the URL
async function loadInTab(tab, url) {
    const proxy = await whenProxyReady();

    if (!tab.proxyFrame) {
        tab.proxyFrame = proxy.createFrame(tab.frame);
    }

    tab.proxyFrame.go(url);
}

// ------------------------------------------
// Quick access (most visited sites)
// ------------------------------------------

// Visit counts live in this browser's localStorage, not on the account.
const VISITS_KEY = "poseidon.visits";
const QUICK_ACCESS_LIMIT = 4;

// Shown to fill empty slots until enough sites have been visited
const defaultQuickSites = [
    {
        url: "https://www.google.com/",
        name: "Google",
        sub: "Search the web",
        letter: "G",
        cls: "google"
    },
{
    url: "https://duckduckgo.com/",
    name: "DuckDuckGo",
    sub: "Private search",
    letter: "D",
    cls: "wiki"
},
{
    url: "https://www.wikipedia.org/",
    name: "Wikipedia",
    sub: "Explore knowledge",
    letter: "W",
    cls: "wiki"
},
{
    url: "https://www.khanacademy.org/",
    name: "Khan Academy",
    sub: "Learn something new",
    letter: "K",
    cls: "academy"
}
];

function siteKey(url) {
    try {
        return new URL(url).hostname.toLowerCase().replace(/^www\./, "");
    } catch {
        return null;
    }
}

function loadVisits() {
    try {
        const raw = localStorage.getItem(VISITS_KEY);
        const parsed = raw ? JSON.parse(raw) : {};

        return parsed && typeof parsed === "object" && !Array.isArray(parsed)
        ? parsed
        : {};
    } catch {
        return {};
    }
}

function saveVisits(visits) {
    try {
        localStorage.setItem(VISITS_KEY, JSON.stringify(visits));
    } catch {
        // Storage can be unavailable or full; counting visits is optional.
    }
}

function recordVisit(url) {
    const key = siteKey(url);

    if (!key) return;

    const visits = loadVisits();
    const entry = visits[key] || { count: 0 };

    entry.count = (Number(entry.count) || 0) + 1;
    entry.url = `${new URL(url).origin}/`;
    entry.last = Date.now();

    visits[key] = entry;

    saveVisits(visits);
    renderQuickAccess();
}

function renderQuickAccess() {
    if (!quickGrid) return;

    // Retitle the section heading that sits right above the grid
    const heading = quickGrid.previousElementSibling;
    const headingTitle = heading?.querySelector("h2");
    const headingText = heading?.querySelector("p");

    if (headingTitle) headingTitle.textContent = "Most visited";
    if (headingText) headingText.textContent = "Your top sites, based on your browsing.";

    const visits = loadVisits();

    const top = Object.entries(visits)
    .filter(([, entry]) =>
    entry &&
    typeof entry.url === "string" &&
    siteKey(entry.url)
    )
    .sort((a, b) =>
    ((b[1].count || 0) - (a[1].count || 0)) ||
    ((b[1].last || 0) - (a[1].last || 0))
    )
    .slice(0, QUICK_ACCESS_LIMIT)
    .map(([key, entry]) => ({
        url: entry.url,
        name: key,
        sub: `${entry.count} ${entry.count === 1 ? "visit" : "visits"}`,
        letter: key.charAt(0).toUpperCase(),
                            cls: ""
    }));

    const shown = new Set(top.map(site => siteKey(site.url)));

    for (const site of defaultQuickSites) {
        if (top.length >= QUICK_ACCESS_LIMIT) break;

        const key = siteKey(site.url);

        if (!shown.has(key)) {
            top.push(site);
            shown.add(key);
        }
    }

    quickGrid.replaceChildren();

    top.forEach(site => {
        const card = document.createElement("a");

        card.className = "quick-card";
        card.href = site.url;

        const icon = document.createElement("div");

        icon.className = site.cls ? `quick-icon ${site.cls}` : "quick-icon";
        icon.textContent = site.letter;

        const name = document.createElement("h3");

        name.textContent = site.name;

        const sub = document.createElement("p");

        sub.textContent = site.sub;

        card.append(icon, name, sub);

        card.addEventListener("click", event => {
            event.preventDefault();

            showPage("browser");
            navigateTo(site.url);
        });

        quickGrid.appendChild(card);
    });
}

// ------------------------------------------
// Page navigation
// ------------------------------------------

function showPage(pageName) {
    const target = document.getElementById(pageName);

    if (!target) {
        console.warn(`Poseidon: page "${pageName}" was not found.`);
        return;
    }

    pages.forEach(page => {
        page.classList.toggle("active", page === target);
    });

    navItems.forEach(item => {
        item.classList.toggle(
            "active",
            item.dataset.page === pageName ||
            item.getAttribute("data-target") === pageName
        );
    });

    if (pageTitle) {
        const activeNav = [...navItems].find(item =>
        item.classList.contains("active")
        );

        pageTitle.textContent =
        activeNav?.textContent.trim() ||
        target.dataset.title ||
        pageName;
    }

    sidebar?.classList.remove("open");
}

navItems.forEach(item => {
    item.addEventListener("click", () => {
        const destination =
        item.dataset.page ||
        item.dataset.target;

        if (destination) {
            showPage(destination);
        }
    });
});

menuToggle?.addEventListener("click", () => {
    sidebar?.classList.toggle("open");
});

// ------------------------------------------
// Browser tab management
// ------------------------------------------

function getActiveTab() {
    return browserTabs.find(tab => tab.id === activeTabId) || null;
}

function createBrowserTab(options = {}) {
    if (!browserFrameHost) {
        console.error("Poseidon: browser frame host is missing.");
        return null;
    }

    const id = nextTabId++;

    const frame = document.createElement("iframe");

    frame.id = `proxy-frame-${id}`;
    frame.className = "browser-frame";
    frame.title = "Website viewer";
    frame.referrerPolicy = "strict-origin-when-cross-origin";
    frame.loading = "eager";
    frame.allow = "fullscreen";
    frame.allowFullscreen = true;
    frame.src = "about:blank";

    frame.style.width = "100%";
    frame.style.height = "100%";
    frame.style.minHeight = "600px";
    frame.style.border = "0";

    frame.hidden = true;

    browserFrameHost.appendChild(frame);

    const tab = {
        id,
        frame,
        proxyFrame: null,
        url: "",
        title: "New Tab",
        history: [],
        historyIndex: -1
    };

    browserTabs.push(tab);

    if (options.activate !== false) {
        switchBrowserTab(id);
    }

    renderBrowserTabs();

    return tab;
}

function switchBrowserTab(id) {
    const target = browserTabs.find(tab => tab.id === id);

    if (!target) return;

    activeTabId = id;
    browserFrame = target.frame;

    // Only the active tab with a page loaded should be visible
    browserTabs.forEach(tab => {
        const active = tab.id === id;

        tab.frame.hidden = !(active && tab.url);
    });

    currentUrl = target.url;
    currentTitle = target.title;

    if (browserUrl) {
        browserUrl.value = target.url;
    }

    const hasPage = Boolean(target.url);

    setVisible(browserWelcome, !hasPage);
    setVisible(browserError, false);

    browserViewer?.classList.toggle("has-page", hasPage);

    updateBrowserButtons();
    renderBrowserTabs();
}

function closeBrowserTab(id) {
    const index = browserTabs.findIndex(tab => tab.id === id);

    if (index === -1) return;

    const wasActive = activeTabId === id;
    const tab = browserTabs[index];

    tab.frame.remove();

    browserTabs.splice(index, 1);

    if (browserTabs.length === 0) {
        createBrowserTab();
        return;
    }

    if (wasActive) {
        const nextTab =
        browserTabs[Math.min(index, browserTabs.length - 1)];

        switchBrowserTab(nextTab.id);
    } else {
        renderBrowserTabs();
    }
}

function renderBrowserTabs() {
    if (!browserTabsElement) return;

    browserTabsElement.replaceChildren();

    browserTabs.forEach(tab => {
        const tabElement = document.createElement("div");

        tabElement.className = "browser-tab";

        if (tab.id === activeTabId) {
            tabElement.classList.add("active");
        }

        tabElement.setAttribute("role", "group");

        const title = document.createElement("button");

        title.type = "button";
        title.className = "browser-tab-title";
        title.textContent = tab.title || "New Tab";
        title.title = tab.url || "New Tab";

        title.addEventListener("click", () => {
            switchBrowserTab(tab.id);
        });

        const close = document.createElement("button");

        close.type = "button";
        close.className = "browser-tab-close";
        close.textContent = "×";
        close.setAttribute("aria-label", "Close tab");
        close.title = "Close tab";

        close.addEventListener("click", event => {
            event.stopPropagation();
            closeBrowserTab(tab.id);
        });

        tabElement.append(title, close);
        browserTabsElement.appendChild(tabElement);
    });

    const newTabButton = document.createElement("button");

    newTabButton.type = "button";
    newTabButton.className = "browser-new-tab";
    newTabButton.textContent = "+";
    newTabButton.title = "New tab";
    newTabButton.setAttribute("aria-label", "New tab");

    newTabButton.addEventListener("click", () => {
        createBrowserTab();
    });

    browserTabsElement.appendChild(newTabButton);
}

function initializeBrowserFrame() {
    if (!browserFrameHost) {
        console.error("Poseidon: #browser-frame-host was not found.");
        return;
    }

    browserTabs = [];
    activeTabId = null;
    nextTabId = 1;

    createBrowserTab();
}

// ------------------------------------------
// Browser display
// ------------------------------------------

function showBrowserWelcome() {
    const tab = getActiveTab();

    if (tab) {
        tab.url = "";
        tab.title = "New Tab";
        tab.frame.src = "about:blank";
        tab.frame.hidden = true;
    }

    currentUrl = "";
    currentTitle = "New Tab";

    if (browserUrl) {
        browserUrl.value = "";
    }

    setVisible(browserWelcome, true);
    setVisible(browserError, false);

    browserViewer?.classList.remove("has-page");

    updateBrowserButtons();
    renderBrowserTabs();
}

function showBrowserError(message) {
    setVisible(browserWelcome, false);
    setVisible(browserError, true);

    const messageElement =
    $("#browser-error-message") ||
    (browserError ? $("p", browserError) : null);

    if (messageElement) {
        messageElement.textContent = message;
    }
}

function updateBrowserButtons() {
    const tab = getActiveTab();

    if (backButton) {
        backButton.disabled =
        !tab || tab.historyIndex <= 0;
    }

    if (forwardButton) {
        forwardButton.disabled =
            !tab ||
            tab.historyIndex < 0 ||
            tab.historyIndex >= tab.history.length - 1;
    }

    if (refreshButton) {
        refreshButton.disabled = !currentUrl;
    }

    if (bookmarkButton) {
        bookmarkButton.disabled = !currentUrl;
    }

    if (externalButton) {
        externalButton.disabled = !currentUrl;
    }

    fullscreenButton.disabled = !currentUrl;
}

// ------------------------------------------
// Fullscreen
// ------------------------------------------

async function toggleFullscreen() {
    if (!browserViewer) return;

    try {
        if (document.fullscreenElement) {
            await document.exitFullscreen();
        } else {
            await browserViewer.requestFullscreen();
        }
    } catch (error) {
        console.warn("Poseidon: fullscreen failed.", error);
    }
}

fullscreenButton.addEventListener("click", toggleFullscreen);

document.addEventListener("fullscreenchange", () => {
    const active = document.fullscreenElement === browserViewer;

    fullscreenButton.textContent = active ? "⤡" : "⛶";
    fullscreenButton.title = active ? "Exit fullscreen" : "Fullscreen";
    fullscreenButton.setAttribute(
        "aria-label",
        active ? "Exit fullscreen" : "Fullscreen"
    );
});

// ------------------------------------------
// Browser navigation
// ------------------------------------------

async function navigateTo(destination, options = {}) {
    let normalized = normalizeUrl(destination);

    if (!normalized) {
        normalized = resolveDestination(destination);

        if (!normalized) {
            showBrowserError(
                "Enter a valid website address or search term."
            );

            return;
        }
    }

    let tab = getActiveTab();

    if (!tab) {
        tab = createBrowserTab();

        if (!tab) return;
    }

    currentUrl = normalized;

    try {
        currentTitle = new URL(normalized).hostname;
    } catch {
        currentTitle = normalized;
    }

    tab.url = normalized;
    tab.title = currentTitle;

    if (browserUrl) {
        browserUrl.value = normalized;
    }

    setVisible(browserWelcome, false);
    setVisible(browserError, false);

    tab.frame.hidden = false;

    // Load through Scramjet instead of setting frame.src directly
    loadInTab(tab, normalized).catch(error => {
        console.error("Poseidon: could not load page through the proxy.", error);

        showBrowserError(
            "The proxy could not load this page. Check the console (F12) for details."
        );
    });

    browserViewer?.classList.add("has-page");

    if (!options.fromHistory) {
        tab.history = tab.history.slice(0, tab.historyIndex + 1);

        tab.history.push({
            url: normalized,
            title: currentTitle
        });

        tab.historyIndex = tab.history.length - 1;

        // Count this visit for the "Most visited" section
        recordVisit(normalized);
    }

    updateBrowserButtons();
    renderBrowserTabs();

    if (options.saveHistory !== false) {
        await saveHistoryEntry(normalized, currentTitle);
    }
}

function navigateFromInput() {
    if (!browserUrl) return;

    const destination = resolveDestination(browserUrl.value);

    if (destination) {
        navigateTo(destination);
    }
}

browserForm?.addEventListener("submit", event => {
    event.preventDefault();
    navigateFromInput();
});

browserUrl?.addEventListener("keydown", event => {
    if (event.key === "Enter") {
        event.preventDefault();
        navigateFromInput();
    }
});

// Back
backButton?.addEventListener("click", () => {
    const tab = getActiveTab();

    if (!tab || tab.historyIndex <= 0) return;

    tab.historyIndex--;

    const entry = tab.history[tab.historyIndex];

    navigateTo(entry.url, {
        fromHistory: true,
        saveHistory: false
    });
});

// Forward
forwardButton?.addEventListener("click", () => {
    const tab = getActiveTab();

    if (!tab || tab.historyIndex >= tab.history.length - 1) {
        return;
    }

    tab.historyIndex++;

    const entry = tab.history[tab.historyIndex];

    navigateTo(entry.url, {
        fromHistory: true,
        saveHistory: false
    });
});

// Refresh
refreshButton?.addEventListener("click", () => {
    const tab = getActiveTab();

    if (!tab || !tab.url) return;

    loadInTab(tab, tab.url).catch(error => {
        console.error("Poseidon: could not reload through the proxy.", error);
    });
});

// Home
homeButton?.addEventListener("click", showBrowserWelcome);

// External navigation
function openCurrentExternally() {
    if (!currentUrl) return;

    window.open(
        currentUrl,
        "_blank",
        "noopener,noreferrer"
    );
}

externalButton?.addEventListener("click", openCurrentExternally);
errorExternalButton?.addEventListener("click", openCurrentExternally);

// ------------------------------------------
// Browser history panel
// ------------------------------------------

historyToggle?.addEventListener("click", () => {
    if (!historyPanel) return;

    historyPanel.classList.toggle("open");

    if (historyPanel.classList.contains("open")) {
        loadHistory();
    }
});

historyClose?.addEventListener("click", () => {
    historyPanel?.classList.remove("open");
});

function renderHistory() {
    if (!historyList) return;

    historyList.replaceChildren();

    if (!savedHistory.length) {
        const empty = document.createElement("p");

        empty.textContent = "No browsing history yet.";

        historyList.appendChild(empty);
        return;
    }

    savedHistory.forEach(entry => {
        const item = document.createElement("button");

        item.type = "button";
        item.className = "history-entry-link";
        item.textContent = entry.title || entry.url;

        item.addEventListener("click", () => {
            showPage("browser");
            navigateTo(entry.url);

            historyPanel?.classList.remove("open");
        });

        historyList.appendChild(item);
    });
}

async function loadHistory() {
    if (!currentUser) {
        savedHistory = [];
        renderHistory();
        return;
    }

    try {
        const result = await apiRequest("/history");

        savedHistory = Array.isArray(result) ? result : [];

        renderHistory();
    } catch (error) {
        console.error("Could not load history:", error);
    }
}

async function saveHistoryEntry(url, title) {
    if (!currentUser) return;

    try {
        await apiRequest("/history", {
            method: "POST",
            body: {
                url,
                title
            }
        });

        await loadHistory();
    } catch (error) {
        console.warn("Could not save history:", error.message);
    }
}

// ------------------------------------------
// Bookmarks
// ------------------------------------------

function renderBookmarks() {
    if (!bookmarkList) return;

    bookmarkList.replaceChildren();

    if (!currentUser) {
        const message = document.createElement("p");

        message.textContent = "Log in to save and view bookmarks.";

        bookmarkList.appendChild(message);
        return;
    }

    if (!bookmarks.length) {
        const empty = document.createElement("p");

        empty.textContent = "You haven't saved any bookmarks yet.";

        bookmarkList.appendChild(empty);
        return;
    }

    bookmarks.forEach(bookmark => {
        const item = document.createElement("div");

        item.className = "bookmark-item";

        const openButton = document.createElement("button");

        openButton.type = "button";
        openButton.className = "bookmark-open";
        openButton.textContent = bookmark.name || bookmark.url;

        openButton.addEventListener("click", () => {
            showPage("browser");
            navigateTo(bookmark.url);
        });

        const deleteButton = document.createElement("button");

        deleteButton.type = "button";
        deleteButton.className = "bookmark-delete";
        deleteButton.textContent = "Remove";

        deleteButton.setAttribute(
            "aria-label",
            `Remove ${bookmark.name || bookmark.url}`
        );

        deleteButton.addEventListener("click", async () => {
            await deleteBookmark(bookmark.id);
        });

        item.append(openButton, deleteButton);

        bookmarkList.appendChild(item);
    });
}

async function loadBookmarks() {
    if (!currentUser) {
        bookmarks = [];
        renderBookmarks();
        return;
    }

    try {
        const result = await apiRequest("/bookmarks");

        bookmarks = Array.isArray(result) ? result : [];

        renderBookmarks();
    } catch (error) {
        console.error("Could not load bookmarks:", error);
    }
}

async function addBookmark() {
    if (!currentUser) {
        openAuthDialog();
        showMessage("Log in before saving bookmarks.");
        return;
    }

    if (!currentUrl) {
        alert("Open a website before bookmarking it.");
        return;
    }

    const suggestedName = new URL(currentUrl).hostname;

    const name = prompt("Bookmark name:", suggestedName);

    if (name === null) return;

    try {
        await apiRequest("/bookmarks", {
            method: "POST",
            body: {
                name: name.trim() || suggestedName,
                         url: currentUrl
            }
        });

        await loadBookmarks();
    } catch (error) {
        alert(error.message || "Could not save bookmark.");
    }
}

async function deleteBookmark(id) {
    try {
        await apiRequest(`/bookmarks/${encodeURIComponent(id)}`, {
            method: "DELETE"
        });

        await loadBookmarks();
    } catch (error) {
        alert(error.message || "Could not delete bookmark.");
    }
}

bookmarkButton?.addEventListener("click", addBookmark);
addBookmarkButton?.addEventListener("click", addBookmark);

// ------------------------------------------
// API client
// ------------------------------------------

async function apiRequest(path, options = {}) {
    const headers = new Headers(options.headers || {});

    let body = options.body;

    if (body !== undefined && typeof body !== "string") {
        headers.set("Content-Type", "application/json");
        body = JSON.stringify(body);
    }

    const response = await fetch(`/api${path}`, {
        ...options,
        headers,
        body,
        credentials: "same-origin"
    });

    const contentType = response.headers.get("content-type") || "";

    let result;

    if (contentType.includes("application/json")) {
        result = await response.json();
    } else {
        result = await response.text();
    }

    if (!response.ok) {
        const message =
        result?.error ||
        result?.message ||
        `Request failed (${response.status})`;

        throw new Error(message);
    }

    return result;
}

// ------------------------------------------
// Authentication
// ------------------------------------------

function openAuthDialog() {
    if (!authDialog) return;

    if (typeof authDialog.showModal === "function") {
        if (!authDialog.open) {
            authDialog.showModal();
        }
    } else {
        authDialog.classList.add("open");
    }
}

function closeAuthDialog() {
    if (!authDialog) return;

    if (typeof authDialog.close === "function" && authDialog.open) {
        authDialog.close();
    } else {
        authDialog.classList.remove("open");
    }
}

function showAuthTab(tab) {
    const loginActive = tab === "login";

    loginTab?.classList.toggle("active", loginActive);
    registerTab?.classList.toggle("active", !loginActive);

    if (loginForm) {
        loginForm.hidden = !loginActive;
    }

    if (registerForm) {
        registerForm.hidden = loginActive;
    }

    authForms?.classList.toggle("register-active", !loginActive);

    showMessage("");
}

loginTab?.addEventListener("click", () => showAuthTab("login"));
registerTab?.addEventListener("click", () => showAuthTab("register"));

authClose?.addEventListener("click", closeAuthDialog);

async function refreshAuthState() {
    try {
        const result = await apiRequest("/auth/me");

        currentUser =
        result?.user ||
        (result?.authenticated ? result : null);

        updateAuthUI();

        await Promise.all([
            loadBookmarks(),
                          loadHistory()
        ]);

        return currentUser;
    } catch {
        currentUser = null;

        updateAuthUI();

        bookmarks = [];
        savedHistory = [];

        renderBookmarks();
        renderHistory();

        return null;
    }
}

function updateAuthUI() {
    const loggedIn = Boolean(currentUser);

    setVisible(authAccount, loggedIn);
    setVisible(authForms, !loggedIn);

    if (authUsername) {
        authUsername.textContent =
        currentUser?.username || "";
    }

    if (loggedIn) {
        setText(
            document.getElementById("auth-account-name"),
                currentUser.username
        );
    }
}

loginForm?.addEventListener("submit", async event => {
    event.preventDefault();

    const formData = new FormData(loginForm);

    const username = formData.get("username");
    const password = formData.get("password");

    try {
        await apiRequest("/auth/login", {
            method: "POST",
            body: {
                username,
                password
            }
        });

        showMessage("Successfully logged in.", "success");

        await refreshAuthState();

        setTimeout(closeAuthDialog, 700);

        loginForm.reset();
    } catch (error) {
        showMessage(error.message, "error");
    }
});

registerForm?.addEventListener("submit", async event => {
    event.preventDefault();

    const formData = new FormData(registerForm);

    const username = formData.get("username");
    const password = formData.get("password");

    try {
        await apiRequest("/auth/register", {
            method: "POST",
            body: {
                username,
                password
            }
        });

        showMessage("Account created successfully.", "success");

        await refreshAuthState();

        setTimeout(closeAuthDialog, 700);

        registerForm.reset();
    } catch (error) {
        showMessage(error.message, "error");
    }
});

logoutButton?.addEventListener("click", async () => {
    try {
        await apiRequest("/auth/logout", {
            method: "POST"
        });

        currentUser = null;

        bookmarks = [];
        savedHistory = [];

        updateAuthUI();
        renderBookmarks();
        renderHistory();

        showMessage("You have been logged out.");
    } catch (error) {
        showMessage(error.message, "error");
    }
});

// ------------------------------------------
// Dashboard shortcuts
// ------------------------------------------

document.querySelectorAll("[data-open-in-poseidon]").forEach(element => {
    element.addEventListener("click", event => {
        event.preventDefault();

        const destination =
        element.dataset.url ||
        element.getAttribute("href");

        if (!destination) return;

        showPage("browser");
        navigateTo(destination);
    });
});

// ------------------------------------------
// Server status
// ------------------------------------------

async function checkServer() {
    if (!serverStatus) return;

    try {
        const result = await apiRequest("/health");

        serverStatus.textContent =
        result?.status === "ok" ? "Online" : "Connected";

        serverStatus.dataset.status = "online";
    } catch (error) {
        console.error("Server health check failed:", error);

        serverStatus.textContent = "Offline";
        serverStatus.dataset.status = "offline";
    }
}

// ------------------------------------------
// Initialization
// ------------------------------------------

async function initializeApp() {
    initializeBrowserFrame();

    showBrowserWelcome();
    showAuthTab("login");
    renderQuickAccess();

    await checkServer();
    await refreshAuthState();

    console.log("Poseidon Unlocked initialized.");
}

initializeApp();
