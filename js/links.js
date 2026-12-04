(() => {
    const LINKS_URL = "/public/links.json";

    function injectStyles() {
        const style = document.createElement("style");

        style.textContent = `
        .links-list {
            display: flex;
            flex-direction: column;
            gap: 12px;
            margin-top: 20px;
        }

        .link-card {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 16px;
            padding: 16px 18px;
            border: 1px solid var(--border);
            border-radius: 14px;
            background: var(--surface);
            color: var(--text);
        }

        .link-text {
            display: flex;
            flex-direction: column;
            gap: 4px;
            min-width: 0;
        }

        .link-text strong {
            font-weight: 600;
        }

        .link-url {
            color: var(--cyan);
            font-size: 0.9em;
            word-break: break-all;
        }

        .link-note {
            color: var(--muted);
            font-size: 0.9em;
        }

        .link-actions {
            display: flex;
            gap: 8px;
            flex-shrink: 0;
        }

        .link-btn {
            padding: 9px 14px;
            border: 1px solid var(--border);
            border-radius: 10px;
            background: var(--surface-hover);
            color: var(--text);
            font: inherit;
            cursor: pointer;
            transition: border-color 0.15s ease;
        }

        .link-btn:hover {
            border-color: var(--cyan);
        }

        .links-message {
            padding: 30px;
            text-align: center;
            color: var(--muted);
            line-height: 1.5;
        }
        `;

        document.head.appendChild(style);
    }

    function toAddress(value) {
        try {
            const url = new URL(String(value ?? "").trim());

            return ["http:", "https:"].includes(url.protocol) ? url.href : null;
        } catch {
            return null;
        }
    }

    async function copyText(text, button) {
        const original = button.textContent;

        try {
            await navigator.clipboard.writeText(text);
            button.textContent = "Copied!";
        } catch {
            button.textContent = "Copy failed";
        }

        setTimeout(() => {
            button.textContent = original;
        }, 1500);
    }

    function buildCard(link) {
        const card = document.createElement("div");

        card.className = "link-card";

        const text = document.createElement("div");

        text.className = "link-text";

        const name = document.createElement("strong");

        name.textContent = link.name;

        const address = document.createElement("span");

        address.className = "link-url";
        address.textContent = link.url;

        text.append(name, address);

        if (link.note) {
            const note = document.createElement("span");

            note.className = "link-note";
            note.textContent = link.note;

            text.appendChild(note);
        }

        const actions = document.createElement("div");

        actions.className = "link-actions";

        const copy = document.createElement("button");

        copy.type = "button";
        copy.className = "link-btn";
        copy.textContent = "Copy";

        copy.addEventListener("click", () => copyText(link.url, copy));

        const open = document.createElement("button");

        open.type = "button";
        open.className = "link-btn";
        open.textContent = "Open";

        open.addEventListener("click", () => {
            window.open(link.url, "_blank", "noopener,noreferrer");
        });

        actions.append(copy, open);
        card.append(text, actions);

        return card;
    }

    function showMessage(list, message) {
        const paragraph = document.createElement("p");

        paragraph.className = "links-message";
        paragraph.textContent = message;

        list.replaceChildren(paragraph);
    }

    async function loadLinks() {
        const list = document.getElementById("links-list");

        if (!list) return;

        try {
            const response = await fetch(LINKS_URL, { cache: "no-store" });

            if (!response.ok) {
                throw new Error(`Request failed (${response.status})`);
            }

            const data = await response.json();

            const links = (Array.isArray(data) ? data : [])
            .map(entry => ({
                name: String(entry?.name ?? "").trim(),
                           url: toAddress(entry?.url),
                           note: String(entry?.note ?? "").trim()
            }))
            .filter(link => link.name && link.url);

            if (!links.length) {
                showMessage(
                    list,
                    "No links yet. Add some to public/links.json and reload the page."
                );
                return;
            }

            list.replaceChildren(...links.map(buildCard));
        } catch (error) {
            console.error("Poseidon: could not load links.", error);

            showMessage(
                list,
                "Couldn't load public/links.json. Check that the file exists and is valid JSON."
            );
        }
    }

    function init() {
        injectStyles();
        loadLinks();
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }
})();
