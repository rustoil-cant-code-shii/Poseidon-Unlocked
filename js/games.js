(() => {
    const CUSTOM_KEY = "poseidon.customGames";
    const IMAGE_DIR = "/public/games/";
    const IMAGE_EXTENSIONS = ["webp", "png", "jpg"];

    const GAMES = [
        {
            id: "roblox",
            name: "Roblox",
            sub: "Web Play beta (Chrome only)",
 url: "https://www.roblox.com/",
 emoji: "🧱",
 badge: "BETA"
        },
        {
            id: "slope",
            name: "Slope",
            sub: "Endless runner",
            url: "https://www.crazygames.com/game/slope",
            emoji: "🟢"
        },
        {
            id: "shell-shockers",
            name: "Shell Shockers",
            sub: "Multiplayer shooter",
            url: "https://www.crazygames.com/game/shell-shockers",
            emoji: "🥚"
        },
        {
            id: "moto-x3m",
            name: "Moto X3M",
            sub: "Stunt bike racing",
            url: "https://www.crazygames.com/game/moto-x3m",
            emoji: "🏍️"
        },
        {
            id: "krunker-io",
            name: "Krunker.io",
            sub: "Multiplayer shooter",
            url: "https://www.crazygames.com/game/krunker-io",
            emoji: "🔫"
        },
        {
            id: "bullet-force",
            name: "Bullet Force",
            sub: "Multiplayer shooter",
            url: "https://www.crazygames.com/game/bullet-force",
            emoji: "💥"
        },
        {
            id: "little-big-snake",
            name: "Little Big Snake",
            sub: ".io snake game",
            url: "https://www.crazygames.com/game/little-big-snake",
            emoji: "🐍"
        },
        {
            id: "crazygames",
            name: "Browse all CrazyGames",
            sub: "Thousands of games",
            url: "https://www.crazygames.com/",
            emoji: "🎮"
        }
    ];

    let customGames = [];
    let grid = null;
    let searchInput = null;

    // ------------------------------------------
    // Saved custom games
    // ------------------------------------------

    function loadCustomGames() {
        try {
            const raw = localStorage.getItem(CUSTOM_KEY);
            const parsed = raw ? JSON.parse(raw) : [];

            return Array.isArray(parsed)
            ? parsed.filter(
                game =>
                game &&
                typeof game.name === "string" &&
                typeof game.url === "string"
            )
            : [];
        } catch {
            return [];
        }
    }

    function saveCustomGames() {
        try {
            localStorage.setItem(CUSTOM_KEY, JSON.stringify(customGames));
        } catch {
            // Storage can be unavailable; custom games just won't persist.
        }
    }

    // ------------------------------------------
    // Styles
    // ------------------------------------------

    function injectStyles() {
        const style = document.createElement("style");

        style.textContent = `
        .games-toolbar {
            display: flex;
            gap: 12px;
            align-items: center;
            margin: 20px 0;
            flex-wrap: wrap;
        }

        .games-search {
            flex: 1;
            min-width: 200px;
            padding: 11px 14px;
            border: 1px solid var(--border);
            border-radius: 12px;
            background: var(--surface);
            color: var(--text);
            font: inherit;
        }

        .games-add {
            padding: 11px 16px;
            border: 1px solid var(--border);
            border-radius: 12px;
            background: var(--surface-hover);
            color: var(--text);
            font: inherit;
            cursor: pointer;
            transition: border-color 0.15s ease;
        }

        .games-add:hover {
            border-color: var(--cyan);
        }

        .games-grid {
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(190px, 1fr));
            gap: 16px;
        }

        .game-tile {
            position: relative;
        }

        .game-card {
            display: flex;
            flex-direction: column;
            width: 100%;
            padding: 0;
            border: 1px solid var(--border);
            border-radius: 16px;
            background: var(--surface);
            color: var(--text);
            font: inherit;
            text-align: left;
            overflow: hidden;
            cursor: pointer;
            transition: transform 0.15s ease, border-color 0.15s ease;
        }

        .game-card:hover {
            transform: translateY(-3px);
            border-color: var(--cyan);
        }

        .game-art {
            display: flex;
            align-items: center;
            justify-content: center;
            height: 120px;
            font-size: 46px;
            overflow: hidden;
            background: linear-gradient(
                135deg,
                var(--cyan),
                                        color-mix(in srgb, var(--cyan) 55%, #000)
            );
        }

        .game-art.has-image {
            background: var(--background);
        }

        .game-img {
            display: block;
            width: 100%;
            height: 100%;
            object-fit: cover;
        }

        .game-info {
            display: flex;
            flex-direction: column;
            gap: 4px;
            padding: 12px 14px 14px;
        }

        .game-info strong {
            font-weight: 600;
        }

        .game-info small {
            color: var(--muted);
        }

        .game-badge {
            position: absolute;
            top: 10px;
            left: 10px;
            padding: 3px 8px;
            border-radius: 999px;
            background: var(--background);
            color: var(--cyan);
            font-size: 11px;
            font-weight: 700;
            letter-spacing: 0.05em;
        }

        .game-remove {
            position: absolute;
            top: 8px;
            right: 8px;
            width: 26px;
            height: 26px;
            border: 0;
            border-radius: 50%;
            background: var(--background);
            color: var(--text);
            font-size: 16px;
            line-height: 1;
            cursor: pointer;
        }

        .game-remove:hover {
            color: #ef4444;
        }

        .games-empty {
            grid-column: 1 / -1;
            padding: 30px;
            text-align: center;
            color: var(--muted);
        }

        .games-note {
            margin-top: 18px;
            color: var(--muted);
            font-size: 0.9em;
            line-height: 1.5;
        }
        `;

        document.head.appendChild(style);
    }

    // ------------------------------------------
    // Opening a game
    // ------------------------------------------

    function openGame(url) {
        if (typeof window.showPage === "function") {
            window.showPage("browser");
        }

        if (typeof window.navigateTo === "function") {
            window.navigateTo(url);
        } else {
            window.open(url, "_blank", "noopener,noreferrer");
        }
    }

    // ------------------------------------------
    // Cards
    // ------------------------------------------

    // Shows the emoji first, then swaps in a picture if one can be found
    function buildArt(game) {
        const art = document.createElement("div");

        art.className = "game-art";
        art.textContent = game.emoji || "⭐";

        const sources = [];

        if (game.image) {
            sources.push(game.image);
        } else if (game.id) {
            IMAGE_EXTENSIONS.forEach(extension => {
                sources.push(`${IMAGE_DIR}${game.id}.${extension}`);
            });
        }

        let index = 0;

        function tryNext() {
            if (index >= sources.length) return;

            const image = new Image();

            image.className = "game-img";
            image.alt = "";

            image.onload = () => {
                art.replaceChildren(image);
                art.classList.add("has-image");
            };

            image.onerror = () => {
                index++;
                tryNext();
            };

            image.src = sources[index];
        }

        tryNext();

        return art;
    }

    function buildTile(game, customIndex) {
        const tile = document.createElement("div");

        tile.className = "game-tile";

        const card = document.createElement("button");

        card.type = "button";
        card.className = "game-card";

        const info = document.createElement("div");

        info.className = "game-info";

        const name = document.createElement("strong");

        name.textContent = game.name;

        const sub = document.createElement("small");

        sub.textContent = game.sub || "";

        info.append(name, sub);
        card.append(buildArt(game), info);

        card.addEventListener("click", () => openGame(game.url));

        tile.appendChild(card);

        if (game.badge) {
            const badge = document.createElement("span");

            badge.className = "game-badge";
            badge.textContent = game.badge;

            tile.appendChild(badge);
        }

        if (customIndex !== null) {
            const remove = document.createElement("button");

            remove.type = "button";
            remove.className = "game-remove";
            remove.textContent = "×";
            remove.title = `Remove ${game.name}`;
            remove.setAttribute("aria-label", `Remove ${game.name}`);

            remove.addEventListener("click", () => {
                if (!confirm(`Remove ${game.name}?`)) return;

                customGames.splice(customIndex, 1);
                saveCustomGames();
                render();
            });

            tile.appendChild(remove);
        }

        return tile;
    }

    function render() {
        if (!grid) return;

        const query = (searchInput?.value || "").trim().toLowerCase();

        const entries = [
            ...GAMES.map(game => ({ game, customIndex: null })),
 ...customGames.map((game, index) => ({
     game: { ...game, sub: game.sub || "Custom", emoji: "⭐" },
     customIndex: index
 }))
        ].filter(({ game }) => game.name.toLowerCase().includes(query));

        grid.replaceChildren();

        if (!entries.length) {
            const empty = document.createElement("p");

            empty.className = "games-empty";
            empty.textContent = "No games match your search.";

            grid.appendChild(empty);
            return;
        }

        entries.forEach(({ game, customIndex }) => {
            grid.appendChild(buildTile(game, customIndex));
        });
    }

    function toWebAddress(value) {
        const trimmed = String(value ?? "").trim();

        if (!trimmed) return null;

        try {
            return new URL(
                /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
            ).href;
        } catch {
            return null;
        }
    }

    function addGame() {
        const name = prompt("Game name:");

        if (!name || !name.trim()) return;

        const urlInput = prompt("Game address (for example https://...):");

        if (!urlInput || !urlInput.trim()) return;

        const url = toWebAddress(urlInput);

        if (!url) {
            alert("That doesn't look like a valid web address.");
            return;
        }

        const imageInput = prompt(
            "Picture address (optional, leave empty to skip):"
        );

        const image = imageInput ? toWebAddress(imageInput) : null;

        const game = {
            name: name.trim().slice(0, 40),
 url,
 sub: "Custom"
        };

        if (image) {
            game.image = image;
        }

        customGames.push(game);

        saveCustomGames();
        render();
    }

    // ------------------------------------------
    // Build the Games page
    // ------------------------------------------

    function buildGamesPage() {
        const page = document.getElementById("games");

        if (!page) return;

        // Replace the old "Coming soon" placeholder
        page.querySelector(".empty-state")?.remove();

        const toolbar = document.createElement("div");

        toolbar.className = "games-toolbar";

        searchInput = document.createElement("input");

        searchInput.type = "search";
        searchInput.className = "games-search";
        searchInput.placeholder = "Search games...";
        searchInput.setAttribute("aria-label", "Search games");

        searchInput.addEventListener("input", render);

        const addButton = document.createElement("button");

        addButton.type = "button";
        addButton.className = "games-add";
        addButton.textContent = "+ Add game";

        addButton.addEventListener("click", addGame);

        toolbar.append(searchInput, addButton);

        grid = document.createElement("div");

        grid.className = "games-grid";

        const note = document.createElement("p");

        note.className = "games-note";
        note.textContent =
        "Games open in the Poseidon browser, so speed depends on the proxy. Roblox Web Play is a beta that Roblox limits to Chrome, so it may not work here.";

        const heading = page.querySelector(".page-heading");

        if (heading) {
            heading.after(toolbar, grid, note);
        } else {
            page.append(toolbar, grid, note);
        }

        render();
    }

    function init() {
        customGames = loadCustomGames();

        injectStyles();
        buildGamesPage();
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }
})();
