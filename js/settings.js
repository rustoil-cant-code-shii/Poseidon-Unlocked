(() => {
    const STORAGE_KEY = "poseidon.settings";
    const VISITS_KEY = "poseidon.visits";

    // Order: background, sidebar, surface, surface-hover, border, text, muted, accent, accent-hover
    const VAR_NAMES = [
        "--background",
        "--sidebar",
        "--surface",
        "--surface-hover",
        "--border",
        "--text",
        "--muted",
        "--cyan",
        "--cyan-hover"
    ];

    const THEMES = {
        poseidon: {
            name: "Poseidon",
            dark: true,
            colors: ["#0b1220", "#0e1929", "#131f30", "#1a2b40", "#203147", "#edf5fc", "#8297ad", "#35c8ed", "#65dcf5"]
        },
        ares: {
            name: "Ares",
            dark: true,
            colors: ["#12090b", "#1a0d10", "#241216", "#321a1f", "#4a2229", "#fbeeee", "#b08a8e", "#ef4444", "#f87171"]
        },
        luxur: {
            name: "Luxur",
            dark: false,
            colors: ["#faf7f0", "#ffffff", "#ffffff", "#f5efe0", "#e6dcc3", "#2b2415", "#8a7a55", "#c9a227", "#dcb83a"]
        },
        viper: {
            name: "Viper",
            dark: true,
            colors: ["#08120d", "#0b1a12", "#10241a", "#173323", "#1f4630", "#ecfaf1", "#7fb095", "#22c55e", "#4ade80"]
        },
        phantom: {
            name: "Phantom",
            dark: true,
            colors: ["#0f0b1a", "#140f24", "#1b1430", "#261c42", "#36295c", "#f2eefc", "#9a8cc0", "#a855f7", "#c084fc"]
        },
        sakura: {
            name: "Sakura",
            dark: true,
            colors: ["#1a0b14", "#200e19", "#2b1322", "#3a1b2d", "#54263f", "#fdeef6", "#c08aa6", "#f472b6", "#f9a8d4"]
        },
        solar: {
            name: "Solar",
            dark: true,
            colors: ["#130e06", "#1a1209", "#251a0c", "#342412", "#4d3519", "#fdf3e3", "#b39a74", "#f59e0b", "#fbbf24"]
        }
    };

    const CLOAKS = {
        docs: {
            name: "Google Docs",
            title: "Untitled document - Google Docs",
            letter: "D",
            color: "#4285f4"
        },
        classroom: {
            name: "Google Classroom",
            title: "Classroom",
            letter: "C",
            color: "#0f9d58"
        },
        drive: {
            name: "Google Drive",
            title: "My Drive - Google Drive",
            letter: "G",
            color: "#f4b400"
        },
        canvas: {
            name: "Canvas",
            title: "Dashboard",
            letter: "C",
            color: "#e72429"
        }
    };

    const originalTitle = document.title;

    // ------------------------------------------
    // Saved settings
    // ------------------------------------------

    function loadSettings() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            const parsed = raw ? JSON.parse(raw) : {};

            return parsed && typeof parsed === "object" && !Array.isArray(parsed)
            ? parsed
            : {};
        } catch {
            return {};
        }
    }

    function saveSettings(settings) {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
        } catch {
            // Storage can be unavailable; the setting just won't persist.
        }
    }

    let settings = loadSettings();

    function getSetting(key, fallback) {
        return key in settings ? settings[key] : fallback;
    }

    function setSetting(key, value) {
        settings[key] = value;
        saveSettings(settings);

        window.dispatchEvent(
            new CustomEvent("poseidon-settings-change", {
                detail: { key, value }
            })
        );
    }

    // ------------------------------------------
    // Themes
    // ------------------------------------------

    function applyTheme(id) {
        const theme = THEMES[id] || THEMES.poseidon;
        const root = document.documentElement;

        VAR_NAMES.forEach((name, index) => {
            root.style.setProperty(name, theme.colors[index]);
        });

        root.style.colorScheme = theme.dark ? "dark" : "light";

        document
        .querySelector('meta[name="theme-color"]')
        ?.setAttribute("content", theme.colors[0]);
    }

    // Apply right away so the page never flashes the wrong colors
    applyTheme(getSetting("theme", "poseidon"));

    // ------------------------------------------
    // Tab cloaking
    // ------------------------------------------

    function makeFavicon(letter, color) {
        const svg =
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">' +
        `<rect width="64" height="64" rx="14" fill="${color}"/>` +
        '<text x="32" y="45" font-size="38" font-family="Arial,sans-serif" ' +
        `font-weight="700" text-anchor="middle" fill="#ffffff">${letter}</text>` +
        "</svg>";

        return "data:image/svg+xml," + encodeURIComponent(svg);
    }

    function applyCloak() {
        const id = getSetting("cloak", "none");

        let link = document.querySelector('link[data-poseidon-icon]');

        if (id === "none" || (id !== "custom" && !CLOAKS[id])) {
            document.title = originalTitle;
            link?.remove();
            return;
        }

        let title;
        let letter;
        let color;

        if (id === "custom") {
            title = String(getSetting("cloakTitle", "")).trim() || "Untitled";
            letter = title.charAt(0).toUpperCase() || "?";
            color = "#5f6368";
        } else {
            ({ title, letter, color } = CLOAKS[id]);
        }

        document.title = title;

        if (!link) {
            link = document.createElement("link");
            link.rel = "icon";
            link.dataset.poseidonIcon = "1";
            document.head.appendChild(link);
        }

        link.href = makeFavicon(letter, color);
    }

    function openInBlank() {
        const win = window.open("about:blank", "_blank");

        if (!win) {
            alert("Popup blocked. Allow popups for this site and try again.");
            return;
        }

        win.document.title = document.title;
        win.document.body.style.margin = "0";

        const frame = win.document.createElement("iframe");

        frame.src = location.href;
        frame.style.cssText =
        "position:fixed;inset:0;width:100%;height:100%;border:0;";

        win.document.body.appendChild(frame);
    }

    // ------------------------------------------
    // Panic key
    // ------------------------------------------

    function normalizeSafeUrl(value) {
        const input = String(value ?? "").trim();

        if (!input) return "https://classroom.google.com";

            return /^https?:\/\//i.test(input) ? input : `https://${input}`;
    }

    let capturingPanicKey = false;

    document.addEventListener("keydown", event => {
        if (capturingPanicKey) return;

        const panicKey = getSetting("panicKey", "");

        if (!panicKey || event.key !== panicKey) return;

        const target = event.target;

        if (
            target &&
            (target.isContentEditable ||
            ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
        ) {
            return;
        }

        window.location.replace(
            normalizeSafeUrl(getSetting("panicUrl", ""))
        );
    });

    // ------------------------------------------
    // Confirm before closing
    // ------------------------------------------

    window.addEventListener("beforeunload", event => {
        if (!getSetting("confirmClose", false)) return;

        event.preventDefault();
        event.returnValue = "";
    });

    // ------------------------------------------
    // UI helpers
    // ------------------------------------------

    function injectStyles() {
        const style = document.createElement("style");

        style.textContent = `
        .theme-grid {
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
            gap: 12px;
            margin-top: 16px;
        }

        .theme-option {
            display: flex;
            flex-direction: column;
            gap: 10px;
            padding: 12px;
            border: 2px solid var(--border);
            border-radius: 14px;
            background: var(--surface);
            color: var(--text);
            font: inherit;
            text-align: left;
            cursor: pointer;
            transition: background 0.15s ease, border-color 0.15s ease;
        }

        .theme-option:hover {
            background: var(--surface-hover);
        }

        .theme-option.active {
            border-color: var(--cyan);
        }

        .theme-swatches {
            display: flex;
            height: 28px;
            border-radius: 8px;
            overflow: hidden;
            border: 1px solid var(--border);
        }

        .theme-swatches span {
            flex: 1;
        }

        .theme-name {
            font-weight: 600;
        }

        .setting-row {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 16px;
            padding: 14px 0;
            border-top: 1px solid var(--border);
        }

        .setting-row:first-of-type {
            margin-top: 12px;
        }

        .setting-text {
            display: flex;
            flex-direction: column;
            gap: 4px;
            min-width: 0;
        }

        .setting-text strong {
            font-weight: 600;
        }

        .setting-text small {
            color: var(--muted);
            line-height: 1.4;
        }

        .setting-select,
        .setting-input,
        .setting-btn {
            padding: 9px 12px;
            border: 1px solid var(--border);
            border-radius: 10px;
            background: var(--background);
            color: var(--text);
            font: inherit;
        }

        .setting-input {
            min-width: 220px;
        }

        .setting-btn {
            background: var(--surface-hover);
            cursor: pointer;
            white-space: nowrap;
            transition: border-color 0.15s ease;
        }

        .setting-btn:hover {
            border-color: var(--cyan);
        }

        .setting-btn.danger:hover {
            border-color: #ef4444;
            color: #ef4444;
        }

        .setting-controls {
            display: flex;
            gap: 8px;
            align-items: center;
            flex-wrap: wrap;
            justify-content: flex-end;
        }

        .switch {
            position: relative;
            display: inline-block;
            width: 44px;
            height: 24px;
            flex-shrink: 0;
        }

        .switch input {
            opacity: 0;
            width: 0;
            height: 0;
        }

        .switch .slider {
            position: absolute;
            inset: 0;
            background: var(--border);
            border-radius: 24px;
            cursor: pointer;
            transition: background 0.15s ease;
        }

        .switch .slider::before {
            content: "";
            position: absolute;
            width: 18px;
            height: 18px;
            left: 3px;
            top: 3px;
            background: var(--text);
            border-radius: 50%;
            transition: transform 0.15s ease;
        }

        .switch input:checked + .slider {
            background: var(--cyan);
        }

        .switch input:checked + .slider::before {
            transform: translateX(20px);
        }

        .setting-status {
            margin-top: 10px;
            min-height: 1.2em;
            color: var(--muted);
            font-size: 0.9em;
        }
        `;

        document.head.appendChild(style);
    }

    function makeCard(id, titleText, subtitleText) {
        const card = document.createElement("div");

        card.className = "settings-card";
        card.id = id;

        const title = document.createElement("h3");

        title.textContent = titleText;

        const subtitle = document.createElement("p");

        subtitle.textContent = subtitleText;

        card.append(title, subtitle);

        return card;
    }

    function makeRow(labelText, descText, control) {
        const row = document.createElement("div");

        row.className = "setting-row";

        const text = document.createElement("div");

        text.className = "setting-text";

        const label = document.createElement("strong");

        label.textContent = labelText;

        text.appendChild(label);

        if (descText) {
            const desc = document.createElement("small");

            desc.textContent = descText;
            text.appendChild(desc);
        }

        row.append(text, control);

        return row;
    }

    function makeToggle(key, fallback) {
        const wrapper = document.createElement("label");

        wrapper.className = "switch";

        const input = document.createElement("input");

        input.type = "checkbox";
        input.checked = Boolean(getSetting(key, fallback));

        const slider = document.createElement("span");

        slider.className = "slider";

        input.addEventListener("change", () => {
            setSetting(key, input.checked);
        });

        wrapper.append(input, slider);

        return wrapper;
    }

    function makeSelect(options, value, onChange) {
        const select = document.createElement("select");

        select.className = "setting-select";

        options.forEach(([optionValue, optionLabel]) => {
            const option = document.createElement("option");

            option.value = optionValue;
            option.textContent = optionLabel;

            select.appendChild(option);
        });

        select.value = value;

        select.addEventListener("change", () => onChange(select.value));

        return select;
    }

    function makeButton(text, onClick, danger = false) {
        const button = document.createElement("button");

        button.type = "button";
        button.className = danger ? "setting-btn danger" : "setting-btn";
        button.textContent = text;

        button.addEventListener("click", onClick);

        return button;
    }

    function makeStatus() {
        const status = document.createElement("p");

        status.className = "setting-status";
        status.setAttribute("role", "status");

        return status;
    }

    // ------------------------------------------
    // Cards
    // ------------------------------------------

    function buildAppearanceCard() {
        const card = makeCard(
            "appearance-settings",
            "Appearance",
            "Pick a theme for Poseidon."
        );

        const grid = document.createElement("div");

        grid.className = "theme-grid";

        function refreshActive() {
            const active = getSetting("theme", "poseidon");

            grid.querySelectorAll(".theme-option").forEach(button => {
                button.classList.toggle("active", button.dataset.theme === active);
            });
        }

        Object.entries(THEMES).forEach(([id, theme]) => {
            const button = document.createElement("button");

            button.type = "button";
            button.className = "theme-option";
            button.dataset.theme = id;

            const swatches = document.createElement("div");

            swatches.className = "theme-swatches";

            // background, surface, accent, text
            [0, 2, 7, 5].forEach(index => {
                const swatch = document.createElement("span");

                swatch.style.background = theme.colors[index];
                swatches.appendChild(swatch);
            });

            const name = document.createElement("span");

            name.className = "theme-name";
            name.textContent = theme.name;

            button.append(swatches, name);

            button.addEventListener("click", () => {
                applyTheme(id);
                setSetting("theme", id);
                refreshActive();
            });

            grid.appendChild(button);
        });

        card.appendChild(grid);

        refreshActive();

        return card;
    }

    function buildCloakCard() {
        const card = makeCard(
            "cloak-settings",
            "Tab cloaking",
            "Change how this tab looks in your browser's tab bar."
        );

        const cloakOptions = [["none", "Off (Poseidon)"]];

        Object.entries(CLOAKS).forEach(([id, cloak]) => {
            cloakOptions.push([id, cloak.name]);
        });

        cloakOptions.push(["custom", "Custom title"]);

        const titleInput = document.createElement("input");

        titleInput.type = "text";
        titleInput.className = "setting-input";
        titleInput.placeholder = "Tab title";
        titleInput.maxLength = 60;
        titleInput.value = getSetting("cloakTitle", "");

        const titleRow = makeRow(
            "Custom title",
            "The text shown on the tab.",
            titleInput
        );

        function refreshTitleRow() {
            titleRow.hidden = getSetting("cloak", "none") !== "custom";
        }

        titleInput.addEventListener("input", () => {
            setSetting("cloakTitle", titleInput.value);
            applyCloak();
        });

        const cloakSelect = makeSelect(
            cloakOptions,
            getSetting("cloak", "none"),
                                       value => {
                                           setSetting("cloak", value);
                                           applyCloak();
                                           refreshTitleRow();
                                       }
        );

        card.append(
            makeRow(
                "Disguise this tab",
                "Sets the tab title and icon.",
                cloakSelect
            ),
            titleRow,
            makeRow(
                "Open in about:blank",
                "Opens Poseidon inside a blank tab. Needs popups allowed.",
                makeButton("Open", openInBlank)
            )
        );

        refreshTitleRow();

        return card;
    }

    function buildPrivacyCard() {
        const card = makeCard(
            "privacy-settings",
            "Privacy",
            "Quick ways to hide what's on screen."
        );

        // Panic key
        const keyButton = makeButton("Set key", () => {});

        function refreshKeyButton() {
            const key = getSetting("panicKey", "");

            keyButton.textContent = key
            ? `Key: ${key === " " ? "Space" : key}`
            : "Set key";
        }

        keyButton.addEventListener("click", () => {
            capturingPanicKey = true;
            keyButton.textContent = "Press a key...";

            function onKey(event) {
                event.preventDefault();
                event.stopPropagation();

                document.removeEventListener("keydown", onKey, true);

                // Wait a tick so the same keypress can't trigger the panic action
                setTimeout(() => {
                    capturingPanicKey = false;
                }, 0);

                if (event.key !== "Escape") {
                    setSetting("panicKey", event.key);
                }

                refreshKeyButton();
            }

            document.addEventListener("keydown", onKey, true);
        });

        const clearKeyButton = makeButton("Clear", () => {
            setSetting("panicKey", "");
            refreshKeyButton();
        });

        const keyControls = document.createElement("div");

        keyControls.className = "setting-controls";
        keyControls.append(keyButton, clearKeyButton);

        const urlInput = document.createElement("input");

        urlInput.type = "text";
        urlInput.className = "setting-input";
        urlInput.placeholder = "https://classroom.google.com";
        urlInput.value = getSetting("panicUrl", "");

        urlInput.addEventListener("input", () => {
            setSetting("panicUrl", urlInput.value);
        });

        card.append(
            makeRow(
                "Panic key",
                "Press this key to jump to the safe site below. Works while Poseidon itself is focused, not inside a loaded site.",
                keyControls
            ),
            makeRow(
                "Safe site",
                "Where the panic key takes you.",
                urlInput
            ),
            makeRow(
                "Confirm before closing",
                "Ask before the tab is closed or reloaded.",
                makeToggle("confirmClose", false)
            )
        );

        refreshKeyButton();

        return card;
    }

    function buildBrowserCard() {
        const card = makeCard(
            "browser-settings",
            "Browser",
            "Defaults for the Poseidon browser."
        );

        const engineSelect = makeSelect(
            [
                ["google", "Google"],
                ["duckduckgo", "DuckDuckGo"]
            ],
            getSetting("searchEngine", "google"),
                                        value => setSetting("searchEngine", value)
        );

        card.appendChild(
            makeRow(
                "Default search engine",
                "Used when you type a search instead of a web address.",
                engineSelect
            )
        );

        // Keep this dropdown and the one in the browser toolbar in sync
        window.addEventListener("poseidon-settings-change", event => {
            if (event.detail.key === "searchEngine") {
                engineSelect.value = event.detail.value;
            }
        });

        return card;
    }

    function buildDataCard() {
        const card = makeCard(
            "data-settings",
            "Data",
            "Everything here is stored in this browser only."
        );

        const status = makeStatus();

        card.append(
            makeRow(
                "Most visited sites",
                "Clears the visit counts behind the dashboard's Most visited section.",
                makeButton("Clear", () => {
                    try {
                        localStorage.removeItem(VISITS_KEY);
                    } catch {
                        // Nothing to clear if storage is unavailable.
                    }

                    status.textContent = "Cleared. Reload the page to refresh the dashboard.";
                }, true)
            ),
            makeRow(
                "Reset all settings",
                "Puts the theme, cloak, panic key and everything else back to defaults.",
                makeButton("Reset", () => {
                    if (!confirm("Reset all Poseidon settings?")) return;

                    try {
                        localStorage.removeItem(STORAGE_KEY);
                    } catch {
                        // Nothing to reset if storage is unavailable.
                    }

                    location.reload();
                }, true)
            ),
            status
        );

        return card;
    }

    function buildSettingsPage() {
        const settingsPage = document.getElementById("settings");

        if (!settingsPage) return;

        let anchor = settingsPage.querySelector(".page-heading");

        function place(card) {
            if (anchor) {
                anchor.after(card);
            } else {
                settingsPage.prepend(card);
            }

            anchor = card;
        }

        [
            buildAppearanceCard,
            buildCloakCard,
            buildPrivacyCard,
            buildBrowserCard,
            buildDataCard
        ].forEach(build => place(build()));
    }

    // ------------------------------------------
    // Search engine dropdown in the browser toolbar
    // ------------------------------------------

    function syncToolbarSearchEngine() {
        const select = document.getElementById("search-engine");

        if (!select) return;

        select.value = getSetting("searchEngine", "google");

        select.addEventListener("change", () => {
            setSetting("searchEngine", select.value);
        });

        window.addEventListener("poseidon-settings-change", event => {
            if (event.detail.key === "searchEngine") {
                select.value = event.detail.value;
            }
        });
    }

    // ------------------------------------------
    // Start up
    // ------------------------------------------

    function init() {
        injectStyles();
        buildSettingsPage();
        syncToolbarSearchEngine();
        applyCloak();
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }

    // Other files (language, etc.) hook in through this
    window.poseidonSettings = {
        get: getSetting,
        set: setSetting,
        themes: THEMES
    };
})();
