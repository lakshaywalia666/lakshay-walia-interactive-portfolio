(() => {
  "use strict";

  const storageKey = "lw-theme";
  const legacyStorageKey = "lw-site-theme";
  const systemPrefersDark = window.matchMedia("(prefers-color-scheme: dark)");

  const readStoredTheme = () => {
    try {
      const stored = window.localStorage.getItem(storageKey) || window.localStorage.getItem(legacyStorageKey);
      if (stored === "light" || stored === "dark") return stored;
    } catch {
      // The default dark theme remains available without local storage.
    }
    return "dark";
  };

  let activeTheme = readStoredTheme();
  document.documentElement.dataset.theme = activeTheme;
  document.documentElement.style.colorScheme = activeTheme;

  const updateThemeColor = (theme) => {
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", theme === "dark" ? "#090b0a" : "#f4f6f0");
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
    button.addEventListener("click", () => setTheme(activeTheme === "dark" ? "light" : "dark"));
    return button;
  };

  const addGlobalActions = () => {
    if (document.querySelector("[data-global-site-actions]")) return;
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

  const normalizePrimaryNavigation = () => {
    const navigation = document.querySelector("[data-site-nav]");
    if (!navigation) return;
    const path = window.location.pathname;
    const links = [
      ["Projects", "/projects.html", /projects|case-studies|gallery/.test(path)],
      ["Services", "/services/", /services|solutions|brief|process/.test(path)],
      ["Writing", "/writing/", path.includes("/writing/")],
      ["About", "/about/", path.includes("/about/") || path.endsWith("/resume.html")],
      ["Contact", "/contact/", path.includes("/contact/")],
      ["Login", "/admin/", false]
    ];
    navigation.replaceChildren();
    links.forEach(([label, href, current]) => {
      const link = document.createElement("a");
      link.href = href;
      link.textContent = label;
      if (href === "/admin/") { link.className = "nav-login"; link.title = "Owner dashboard"; }
      if (current) link.setAttribute("aria-current", "page");
      navigation.append(link);
    });
  };

  const initialize = () => {
    normalizeHomeLinks();
    normalizePrimaryNavigation();
    addGlobalActions();
    setTheme(activeTheme, false);
    document.documentElement.classList.add("site-preferences-ready");
  };

  systemPrefersDark.addEventListener("change", (event) => {
    try {
      if (window.localStorage.getItem(storageKey)) return;
    } catch {
      // Preserve the default dark theme when storage is unavailable.
    }
    setTheme("dark", false);
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialize, { once: true });
  } else {
    initialize();
  }
})();
