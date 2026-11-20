
const pages = document.querySelectorAll(".page");
const navItems = document.querySelectorAll(".nav-item");
const pageTitle = document.getElementById("current-page");
const sidebar = document.getElementById("sidebar");
const serverStatus = document.getElementById("server-status");

function showPage(pageName) {
    const target = document.getElementById(pageName);
    if (!target) return;

    pages.forEach(page => page.classList.remove("active"));
    target.classList.add("active");

    navItems.forEach(item => {
        item.classList.toggle("active", item.dataset.page === pageName);
    });

    pageTitle.textContent =
    pageName.charAt(0).toUpperCase() + pageName.slice(1);

    sidebar.classList.remove("open");
    window.scrollTo({ top: 0, behavior: "smooth" });

    if (pageName === "bookmarks") renderBookmarks();
    if (pageName === "browser") refreshActiveScreenshot();
}

navItems.forEach(item => {
    item.addEventListener("click", () => showPage(item.dataset.page));
});

document.querySelectorAll("[data-page]").forEach(button => {
    if (!button.classList.contains("nav-item")) {
        button.addEventListener("click", () => showPage(button.dataset.page));
    }
});

document.getElementById("menu-toggle").addEventListener("click", () => {
    sidebar.classList.toggle("open");
});

function normalizeUrl(value) {
    const raw = value.trim();
    if (!raw) return null;

    const hasScheme = /^[a-z][a-z\d+.-]*:\/\//i.test(raw);

    const looksLikeDomain =
    !/\s/.test(raw) &&
    /^(localhost|([\w-]+\.)+[a-z]{2,})(:\d+)?([/?#].*)?$/i.test(raw);

    if (!hasScheme && !looksLikeDomain) return null;

    try {
        const url = new URL(hasScheme ? raw : `https://${raw}`);

        if (!["http:", "https:"].includes(url.protocol)) return null;

        return url.href;
    } catch {
        return null;
    }
}

function resolveDestination(value) {
    const input = value.trim();
    if (!input) return null;

    const directUrl = normalizeUrl(input);
    if (directUrl) return directUrl;

    const engine =
    document.getElementById("search-engine")?.value || "google";

    const base = engine === "duckduckgo"
    ? "https://duckduckgo.com/?q="
    : "https://www.google.com/search?q=";

    return base + encodeURIComponent(input);
}

// Browser elements
const tabsContainer = document.getElementById("browser-tabs");
const frameHost = document.getElementById("browser-frame-host");
const addressInput = document.getElementById("browser-url");
const welcomePanel = document.getElementById("browser-welcome");
const errorPanel = document.getElementById("browser-error");
const historyPanel = document.getElementById("browser-history-panel");
const historyList = document.getElementById("browser-history-list");

const browserBack = document.getElementById("browser-back");
const browserForward = document.getElementById("browser-forward");
const browserRefresh = document.getElementById("browser-refresh");
const browserExternal = document.getElementById("browser-external");

let tabs = [];
let activeTabId = null;
let nextLocalId = 1;

function activeTab() {
    return tabs.find(tab => tab.localId === activeTabId) || null;
}

function getTab(id = activeTabId) {
    return tabs.find(tab => tab.localId === id) || null;
}

async function apiRequest(path, options = {}) {
    const response = await fetch(`/api${path}`, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...(options.headers || {})
        }
    });

    const contentType = response.headers.get("content-type") || "";

    const data = contentType.includes("application/json")
    ? await response.json()
    : null;

    if (!response.ok) {
        throw new Error(data?.error || `Request failed (${response.status})`);
    }

    return data;
}

function showBrowserError(message) {
    errorPanel.hidden = false;
    errorPanel.querySelector("p").textContent = message;
}

function updateToolbar() {
    const tab = activeTab();

    browserBack.disabled = !tab || tab.historyIndex <= 0;

    browserForward.disabled =
    !tab || tab.historyIndex >= tab.history.length - 1;

    browserRefresh.disabled = !tab || !tab.url;
    browserExternal.disabled = !tab || !tab.url;
    document.getElementById("browser-bookmark").disabled =
    !tab || !tab.url;
}

function setActiveTab(id) {
    const tab = getTab(id);
    if (!tab) return;

    activeTabId = id;

    tabs.forEach(item => {
        item.viewport.hidden = item.localId !== id;
    });

    addressInput.value = tab.url || "";

    welcomePanel.hidden = Boolean(tab.url);
    errorPanel.hidden = true;

    updateToolbar();
    renderTabs();
    renderHistory();

    if (tab.url) refreshActiveScreenshot();
}

function renderTabs() {
    tabsContainer.replaceChildren();

    tabs.forEach(tab => {
        const button = document.createElement("button");
        button.type = "button";

        button.className =
        `browser-tab${tab.localId === activeTabId ? " active" : ""}`;

        button.title = tab.url || "New tab";

        const title = document.createElement("span");
        title.textContent = tab.title;

        const close = document.createElement("span");
        close.className = "browser-tab-close";
        close.textContent = "×";
        close.setAttribute("aria-label", "Close tab");

        close.addEventListener("click", event => {
            event.stopPropagation();
            closeTab(tab.localId);
        });

        button.append(title, close);

        button.addEventListener("click", () => {
            setActiveTab(tab.localId);
        });

        tabsContainer.appendChild(button);
    });

    const add = document.createElement("button");
    add.type = "button";
    add.className = "browser-new-tab";
    add.textContent = "+";
    add.title = "New tab";
    add.setAttribute("aria-label", "New tab");

    add.addEventListener("click", () => createTab());

    tabsContainer.appendChild(add);
}

function renderHistory() {
    const tab = activeTab();
    historyList.replaceChildren();

    if (!tab || !tab.history.length) {
        const empty = document.createElement("p");
        empty.className = "history-empty";
        empty.textContent = "No navigation history in this tab yet.";
        historyList.appendChild(empty);
        return;
    }

    [...tab.history].reverse().forEach((url, reverseIndex) => {
        const actualIndex = tab.history.length - 1 - reverseIndex;

        const entry = document.createElement("button");
        entry.type = "button";

        entry.className =
        `history-entry${actualIndex === tab.historyIndex ? " current" : ""}`;

        entry.textContent = url;
        entry.title = url;

        entry.addEventListener("click", async () => {
            tab.historyIndex = actualIndex;

            await navigateTab(tab, url, true);

            historyPanel.hidden = true;
        });

        historyList.appendChild(entry);
    });
}

function updateHistory(tab, url) {
    if (tab.historyIndex >= 0) {
        tab.history = tab.history.slice(0, tab.historyIndex + 1);
    }

    tab.history.push(url);
    tab.historyIndex = tab.history.length - 1;
}

async function refreshActiveScreenshot() {
    const tab = activeTab();
    if (!tab?.serverId || !tab.url) return;

    const image = tab.viewport.querySelector("img");
    if (!image) return;

    try {
        const response = await fetch(
            `/api/browser/tabs/${encodeURIComponent(tab.serverId)}/screenshot`,
                                     { cache: "no-store" }
        );

        if (!response.ok) {
            throw new Error("Screenshot unavailable.");
        }

        const blob = await response.blob();
        const oldUrl = tab.imageUrl;

        tab.imageUrl = URL.createObjectURL(blob);
        image.src = tab.imageUrl;

        if (oldUrl) URL.revokeObjectURL(oldUrl);
    } catch (error) {
        console.error("Screenshot refresh failed:", error);
    }
}

function createViewport() {
    const viewport = document.createElement("div");
    viewport.className = "browser-engine-viewport";
    viewport.hidden = true;

    const image = document.createElement("img");
    image.alt = "Poseidon browser page";
    image.draggable = false;

    image.addEventListener("click", async event => {
        const tab = tabs.find(item => item.viewport === viewport);
        if (!tab?.serverId) return;

        const bounds = image.getBoundingClientRect();

        const scaleX = 1280 / bounds.width;
        const scaleY = 800 / bounds.height;

        const x = (event.clientX - bounds.left) * scaleX;
        const y = (event.clientY - bounds.top) * scaleY;

        try {
            await apiRequest(
                `/browser/tabs/${tab.serverId}/click`,
                {
                    method: "POST",
                    body: JSON.stringify({ x, y })
                }
            );

            if (tab.localId === activeTabId) {
                await refreshActiveScreenshot();
            }
        } catch (error) {
            showBrowserError(error.message);
        }
    });

    viewport.appendChild(image);
    frameHost.appendChild(viewport);

    return viewport;
}

async function createTab() {
    try {
        const result = await apiRequest("/browser/tabs", {
            method: "POST",
            body: JSON.stringify({
                url: "http://127.0.0.1:3000/test-site/"
            })
        });

        const tab = {
            localId: nextLocalId++,
            serverId: result.id,
            title: result.title || "New tab",
            url: result.url,
            history: [result.url],
            historyIndex: 0,
            viewport: createViewport(),
            imageUrl: null
        };

        tabs.push(tab);

        setActiveTab(tab.localId);
        renderTabs();

        return tab;
    } catch (error) {
        showBrowserError(error.message);
        throw error;
    }
}

async function navigateTab(tab, url, replaceHistory = false) {
    if (!tab || !url) return;

    try {
        const result = await apiRequest(
            `/browser/tabs/${tab.serverId}/navigate`,
            {
                method: "POST",
                body: JSON.stringify({ url })
            }
        );

        tab.url = result.url;
        tab.title = result.title || new URL(result.url).hostname;

        if (!replaceHistory) {
            updateHistory(tab, result.url);
        } else {
            tab.history[tab.historyIndex] = result.url;
        }

        if (tab.localId === activeTabId) {
            addressInput.value = tab.url;
            welcomePanel.hidden = true;
            errorPanel.hidden = true;

            updateToolbar();
            renderTabs();
            renderHistory();

            await refreshActiveScreenshot();
        }
    } catch (error) {
        showBrowserError(error.message);
    }
}

async function closeTab(id) {
    const index = tabs.findIndex(tab => tab.localId === id);
    if (index === -1) return;

    const tab = tabs[index];

    try {
        await apiRequest(`/browser/tabs/${tab.serverId}`, {
            method: "DELETE"
        });
    } catch (error) {
        console.error("Could not close server tab:", error);
    }

    if (tab.imageUrl) URL.revokeObjectURL(tab.imageUrl);

    tab.viewport.remove();
    tabs.splice(index, 1);

    if (!tabs.length) {
        await createTab();
        return;
    }

    if (activeTabId === id) {
        setActiveTab(tabs[Math.max(0, index - 1)].localId);
    } else {
        renderTabs();
    }
}

async function submitAddress(value) {
    const destination = resolveDestination(value);
    if (!destination) return;

    const tab = activeTab() || await createTab();

    showPage("browser");
    await navigateTab(tab, destination);
}

async function goBack() {
    const tab = activeTab();
    if (!tab || tab.historyIndex <= 0) return;

    try {
        await apiRequest(`/browser/tabs/${tab.serverId}/back`, {
            method: "POST"
        });

        tab.historyIndex--;

        tab.url = tab.history[tab.historyIndex];

        addressInput.value = tab.url;

        updateToolbar();
        renderHistory();
        await refreshActiveScreenshot();
    } catch (error) {
        showBrowserError(error.message);
    }
}

async function goForward() {
    const tab = activeTab();
    if (!tab || tab.historyIndex >= tab.history.length - 1) return;

    try {
        await apiRequest(`/browser/tabs/${tab.serverId}/forward`, {
            method: "POST"
        });

        tab.historyIndex++;

        tab.url = tab.history[tab.historyIndex];

        addressInput.value = tab.url;

        updateToolbar();
        renderHistory();
        await refreshActiveScreenshot();
    } catch (error) {
        showBrowserError(error.message);
    }
}

async function goHome() {
    const tab = activeTab();
    if (!tab) return;

    tab.url = null;
    tab.title = "New tab";

    welcomePanel.hidden = false;
    errorPanel.hidden = true;

    addressInput.value = "";

    updateToolbar();
    renderTabs();
}

async function reloadTab() {
    const tab = activeTab();
    if (!tab) return;

    try {
        await apiRequest(`/browser/tabs/${tab.serverId}/reload`, {
            method: "POST"
        });

        await refreshActiveScreenshot();
    } catch (error) {
        showBrowserError(error.message);
    }
}

function openExternal(url = activeTab()?.url) {
    if (url) window.open(url, "_blank", "noopener,noreferrer");
}

// Browser event handlers
document.getElementById("browser-form").addEventListener("submit", event => {
    event.preventDefault();
    submitAddress(addressInput.value);
});

document.getElementById("dashboard-search").addEventListener("submit", event => {
    event.preventDefault();
    submitAddress(document.getElementById("main-search").value);
});

document.querySelectorAll("[data-open-in-poseidon]").forEach(link => {
    link.addEventListener("click", event => {
        event.preventDefault();
        submitAddress(link.href);
    });
});

browserBack.addEventListener("click", goBack);
browserForward.addEventListener("click", goForward);
browserRefresh.addEventListener("click", reloadTab);
document.getElementById("browser-home").addEventListener("click", goHome);
browserExternal.addEventListener("click", () => openExternal());

document.getElementById("browser-error-external").addEventListener("click", () => {
    openExternal();
});

document.getElementById("browser-history-toggle").addEventListener("click", () => {
    renderHistory();
    historyPanel.hidden = !historyPanel.hidden;
});

document.getElementById("browser-history-close").addEventListener("click", () => {
    historyPanel.hidden = true;
});


// Keyboard and text input for the remote browser.
let keyboardQueue = Promise.resolve();

function queueKeyboardAction(action) {
    keyboardQueue = keyboardQueue
    .then(action)
    .catch(error => console.error("Keyboard input failed:", error));

    return keyboardQueue;
}

function isBrowserInputTarget(target) {
    return target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement ||
    target.isContentEditable;
}

async function sendBrowserText(text) {
    const tab = activeTab();

    if (!tab?.serverId || !tab.url || !text) return;

    await apiRequest(`/browser/tabs/${tab.serverId}/type`, {
        method: "POST",
        body: JSON.stringify({ text })
    });

    await refreshActiveScreenshot();
}

async function sendBrowserKey(key) {
    const tab = activeTab();

    if (!tab?.serverId || !tab.url) return;

    await apiRequest(`/browser/tabs/${tab.serverId}/key`, {
        method: "POST",
        body: JSON.stringify({ key })
    });

    await refreshActiveScreenshot();
}

// Forward keyboard input only when the browser viewport is active.
document.addEventListener("keydown", event => {
    const tab = activeTab();

    if (!tab?.serverId || !tab.url) return;

    // Never steal input from Poseidon's own interface.
    if (isBrowserInputTarget(event.target)) return;

    if (event.ctrlKey || event.altKey || event.metaKey) return;

    if (event.key === "Enter") {
        event.preventDefault();
        event.stopPropagation();

        queueKeyboardAction(() => sendBrowserKey("Enter"));
        return;
    }

    const specialKeys = new Set([
        "Tab",
        "Escape",
        "Backspace",
        "ArrowUp",
        "ArrowDown",
        "ArrowLeft",
        "ArrowRight"
    ]);

    if (specialKeys.has(event.key)) {
        event.preventDefault();

        queueKeyboardAction(() => sendBrowserKey(event.key));
        return;
    }

    if (event.key.length === 1) {
        event.preventDefault();

        queueKeyboardAction(() => sendBrowserText(event.key));
    }
});

frameHost.addEventListener("click", () => {
    frameHost.focus();
});


// Bookmark API
const legacyBookmarkKey = "poseidon-unlocked-bookmarks";
let bookmarksCache = [];

async function loadBookmarks() {
    bookmarksCache = await apiRequest("/bookmarks");
    return bookmarksCache;
}

async function migrateLegacyBookmarks() {
    let legacy;

    try {
        legacy = JSON.parse(localStorage.getItem(legacyBookmarkKey) || "[]");
    } catch {
        legacy = [];
    }

    if (!Array.isArray(legacy) || legacy.length === 0) return;

    const existing = new Set(bookmarksCache.map(item => item.url));
    let allHandled = true;

    for (const item of legacy) {
        if (!item || typeof item.name !== "string" ||
            typeof item.url !== "string") continue;

        const url = normalizeUrl(item.url);
        if (!url || existing.has(url)) continue;

        try {
            await apiRequest("/bookmarks", {
                method: "POST",
                body: JSON.stringify({
                    name: item.name.slice(0, 100),
                                     url
                })
            });

            existing.add(url);
        } catch (error) {
            if (!/already exists/i.test(error.message)) {
                allHandled = false;
            }
        }
    }

    if (allHandled) localStorage.removeItem(legacyBookmarkKey);

    await loadBookmarks();
}

async function initializeBookmarks() {
    try {
        await loadBookmarks();
        await migrateLegacyBookmarks();
        renderBookmarks();
    } catch (error) {
        console.error("Bookmark initialization failed:", error);
        showBookmarkMessage("The bookmark service is unavailable.", true);
    }
}

function showBookmarkMessage(message, isError = false) {
    const container = document.getElementById("bookmark-list");
    container.replaceChildren();

    const note = document.createElement("p");
    note.className = "bookmark-message";
    note.textContent = message;

    if (isError) note.classList.add("error");

    container.appendChild(note);
}

async function addBookmark(name, url) {
    if (!url) return false;

    try {
        await apiRequest("/bookmarks", {
            method: "POST",
            body: JSON.stringify({
                name: (name.trim() || new URL(url).hostname).slice(0, 100),
                                 url
            })
        });

        await loadBookmarks();
        renderBookmarks();

        return true;
    } catch (error) {
        alert(error.message || "Unable to save bookmark.");
        return false;
    }
}

async function removeBookmark(id) {
    try {
        await apiRequest(`/bookmarks/${encodeURIComponent(id)}`, {
            method: "DELETE"
        });

        await loadBookmarks();
        renderBookmarks();
    } catch (error) {
        alert(error.message || "Unable to remove bookmark.");
    }
}

function renderBookmarks() {
    const container = document.getElementById("bookmark-list");
    container.replaceChildren();

    if (!bookmarksCache.length) {
        const empty = document.createElement("p");
        empty.className = "empty-state bookmark-empty";
        empty.textContent = "No bookmarks yet. Add your first website!";
        container.appendChild(empty);
        return;
    }

    bookmarksCache.forEach(bookmark => {
        const item = document.createElement("div");
        item.className = "bookmark-item";

        const open = document.createElement("button");
        open.type = "button";
        open.className = "bookmark-open";
        open.textContent = bookmark.name;
        open.title = bookmark.url;
        open.addEventListener("click", () => submitAddress(bookmark.url));

        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "remove-bookmark";
        remove.textContent = "×";
        remove.title = "Remove bookmark";

        remove.addEventListener("click", () => removeBookmark(bookmark.id));

        item.append(open, remove);
        container.appendChild(item);
    });
}

document.getElementById("browser-bookmark").addEventListener("click", async () => {
    const tab = activeTab();

    if (!tab?.url) {
        alert("Open a website before bookmarking it.");
        return;
    }

    if (await addBookmark(tab.title, tab.url)) {
        alert("Bookmark saved.");
    }
});

document.getElementById("add-bookmark").addEventListener("click", async () => {
    const name = prompt("Enter a bookmark name:");
    if (!name?.trim()) return;

    const input = prompt("Enter the website address:");
    if (!input) return;

    const url = normalizeUrl(input);

    if (!url) {
        alert("Please enter a valid HTTP or HTTPS website address.");
        return;
    }

    await addBookmark(name, url);
});

async function checkServer() {
    try {
        await apiRequest("/health");

        serverStatus.textContent = "Server online";
        document.querySelector(".status-indicator")?.classList.remove("offline");
    } catch {
        serverStatus.textContent = "Server unavailable";
        document.querySelector(".status-indicator")?.classList.add("offline");
    }
}

// Startup
async function initializeBrowser() {
    try {
        const result = await apiRequest("/browser/start", {
            method: "POST"
        });

        const existing = await apiRequest("/browser/tabs");

        for (const serverTab of existing.tabs) {
            const viewport = createViewport();

            tabs.push({
                localId: nextLocalId++,
                serverId: serverTab.id,
                title: serverTab.title || "New tab",
                url: serverTab.url,
                history: [serverTab.url],
                historyIndex: 0,
                viewport,
                imageUrl: null
            });
        }

        if (!tabs.length) {
            await createTab();
        } else {
            setActiveTab(tabs[0].localId);
        }
    } catch (error) {
        console.error("Browser initialization failed:", error);
        showBrowserError(error.message);
    }
}

async function initialize() {
    createViewport;
    await checkServer();
    await initializeBrowser();
    await initializeBookmarks();

    console.log("Poseidon Unlocked multi-tab browser initialized.");
}

initialize();
