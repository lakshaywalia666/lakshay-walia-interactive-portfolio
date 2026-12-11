(() => {
  "use strict";

  const storageKey = "lw-theme";
  const legacyStorageKey = "lw-site-theme";

  const readStoredTheme = () => {
    try {
      const stored = window.localStorage.getItem(storageKey) || window.localStorage.getItem(legacyStorageKey);
      if (stored === "light" || stored === "dark") return stored;
    } catch {
      // Theme persistence is optional.
    }
    return "dark";
  };

  let activeTheme = readStoredTheme();
  document.documentElement.dataset.theme = activeTheme;
  document.documentElement.setAttribute("data-portfolio-preferences", "");
  document.documentElement.style.colorScheme = activeTheme;

  const updateThemeColor = (theme) => {
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", theme === "dark" ? "#000000" : "#f4f4ef");
  };

  const updateToggle = (button, theme) => {
    const nextTheme = theme === "dark" ? "light" : "dark";
    button.dataset.icon = theme === "dark" ? "sun" : "moon";
    button.setAttribute("aria-label", `Use ${nextTheme} theme`);
    button.setAttribute("title", `Use ${nextTheme} theme`);
    button.setAttribute("aria-pressed", String(theme === "dark"));
  };

  const setTheme = (theme, persist = true) => {
    activeTheme = theme;
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    updateThemeColor(theme);
    document.querySelectorAll("[data-theme-toggle]").forEach((button) => updateToggle(button, theme));
    document.querySelectorAll("[data-theme-choice]").forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.themeChoice === theme));
    });

    if (persist) {
      try {
        window.localStorage.setItem(storageKey, theme);
        window.localStorage.removeItem(legacyStorageKey);
      } catch {
        // The current-page theme still works without local storage.
      }
    }
  };

  const createThemeToggle = () => {
    const button = document.createElement("button");
    button.className = "theme-toggle";
    button.type = "button";
    button.setAttribute("data-theme-toggle", "");
    button.innerHTML = '<span class="global-action-icon" aria-hidden="true"></span>';
    updateToggle(button, activeTheme);
    return button;
  };

  const addGlobalActions = () => {
    if (document.querySelector("[data-theme-toggle], [data-theme-choice]")) return;
    const actions = document.createElement("div");
    actions.className = "global-site-actions";
    actions.setAttribute("data-global-site-actions", "");
    actions.append(createThemeToggle());

    const navigation = document.querySelector("[data-site-nav]");
    if (navigation) {
      navigation.append(actions);
      return;
    }

    const standaloneNavigation = document.querySelector(".navbar, .top-nav, body > nav");
    if (standaloneNavigation) standaloneNavigation.append(actions);
  };

  const normalizeHomeLinks = () => {
    document.querySelectorAll("a.brand, a.navbar-brand, a.logo, .nav-left a, body > nav > a:first-child").forEach((brand) => {
      brand.href = "/";
    });
    document.querySelectorAll(".logo").forEach((logo) => {
      if (logo.closest("a")) return;
      logo.setAttribute("role", "link");
      logo.setAttribute("tabindex", "0");
      logo.setAttribute("aria-label", "Go to Lakshay Walia home page");
      const openHome = () => window.location.assign("/");
      logo.addEventListener("click", openHome);
      logo.addEventListener("keydown", (event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        openHome();
      });
    });
  };

  const initialize = () => {
    normalizeHomeLinks();
    addGlobalActions();
    document.querySelectorAll("[data-theme-toggle]").forEach((button) => {
      button.addEventListener("click", () => setTheme(activeTheme === "dark" ? "light" : "dark"));
    });
    document.querySelectorAll("[data-theme-choice]").forEach((button) => {
      button.addEventListener("click", () => setTheme(button.dataset.themeChoice));
    });
    setTheme(activeTheme, false);
    document.documentElement.classList.add("site-preferences-ready");
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialize, { once: true });
  } else {
    initialize();
  }
})();
