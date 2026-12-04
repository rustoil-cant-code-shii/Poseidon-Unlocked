(() => {
    // ------------------------------------------
    // Browser tab styling (follows the active theme)
    // ------------------------------------------

    const style = document.createElement("style");

    style.textContent = `
    .browser-tabbar {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
    }

    .browser-tabbar .browser-tab {
        display: flex;
        align-items: center;
        gap: 2px;
        min-width: 0;
        max-width: 230px;
        padding: 0 6px 0 0;
        border: 1px solid var(--border);
        border-radius: 12px;
        background: var(--surface);
        color: var(--text);
        transition: border-color 0.15s ease, background 0.15s ease;
    }

    .browser-tabbar .browser-tab:hover {
        background: var(--surface-hover);
    }

    .browser-tabbar .browser-tab.active {
        border-color: var(--cyan);
        background: var(--surface-hover);
    }

    .browser-tabbar .browser-tab-title {
        flex: 1;
        min-width: 0;
        max-width: 180px;
        padding: 9px 6px 9px 14px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        border: 0 !important;
        border-radius: 0 !important;
        background: transparent !important;
        color: inherit !important;
        font: inherit;
        font-size: 13px;
        text-align: left;
        cursor: pointer;
    }

    .browser-tabbar .browser-tab-close {
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        width: 22px;
        height: 22px;
        padding: 0;
        border: 0 !important;
        border-radius: 6px !important;
        background: transparent !important;
        color: var(--muted) !important;
        font-size: 16px;
        line-height: 1;
        cursor: pointer;
    }

    .browser-tabbar .browser-tab-close:hover {
        background: var(--border) !important;
        color: var(--text) !important;
    }

    .browser-tabbar .browser-new-tab {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 34px;
        height: 34px;
        padding: 0;
        border: 1px solid var(--border) !important;
        border-radius: 10px !important;
        background: var(--surface) !important;
        color: var(--cyan) !important;
        font-size: 18px;
        line-height: 1;
        cursor: pointer;
        transition: border-color 0.15s ease;
    }

    .browser-tabbar .browser-new-tab:hover {
        border-color: var(--cyan) !important;
    }
    `;

    document.head.appendChild(style);

    // ------------------------------------------
    // Sign in button
    // ------------------------------------------

    function init() {
        const accountButton = document.getElementById("account-button");
        const dialog = document.getElementById("auth-dialog");

        if (!accountButton) return;

        function refreshAccountButton() {
            const user =
            typeof currentUser !== "undefined" ? currentUser : null;

            accountButton.textContent = user?.username || "Sign in";
        }

        accountButton.addEventListener("click", () => {
            if (typeof openAuthDialog === "function") {
                openAuthDialog();
            }
        });

        // Clicking the dark area outside the box closes it
        dialog?.addEventListener("click", event => {
            if (event.target === dialog && typeof closeAuthDialog === "function") {
                closeAuthDialog();
            }
        });

        // Keep the button text in sync with the login state
        if (typeof window.updateAuthUI === "function") {
            const original = window.updateAuthUI;

            window.updateAuthUI = function (...args) {
                const result = original.apply(this, args);

                refreshAccountButton();

                return result;
            };
        }

        dialog?.addEventListener("close", refreshAccountButton);

        refreshAccountButton();

        // Catches a login check that finished before this file loaded
        setTimeout(refreshAccountButton, 1500);
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }
})();
