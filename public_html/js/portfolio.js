(() => {
  "use strict";

  const root = document.documentElement;
  const themeButton = document.querySelector("[data-theme-toggle]");
  const menuButton = document.querySelector("[data-menu-toggle]");
  const navigation = document.querySelector("[data-site-nav]");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  const setTheme = (theme, persist = false) => {
    root.dataset.theme = theme;
    const themeColor = document.querySelector('meta[name="theme-color"]');
    if (themeColor) themeColor.content = theme === "dark" ? "#090b0a" : "#f4f6f0";
    if (themeButton) {
      themeButton.setAttribute("aria-label", theme === "dark" ? "Use light theme" : "Use dark theme");
      themeButton.setAttribute("aria-pressed", String(theme === "dark"));
    }
    if (persist) {
      try {
        window.localStorage.setItem("lw-theme", theme);
      } catch {
        // Theme persistence is optional.
      }
    }
  };

  setTheme(root.dataset.theme === "dark" ? "dark" : "light");

  themeButton?.addEventListener("click", () => {
    setTheme(root.dataset.theme === "dark" ? "light" : "dark", true);
  });

  const closeMenu = ({ restoreFocus = false } = {}) => {
    if (!menuButton || !navigation) return;
    menuButton.setAttribute("aria-expanded", "false");
    menuButton.setAttribute("aria-label", "Open navigation");
    navigation.classList.remove("is-open");
    document.body.classList.remove("menu-open");
    if (restoreFocus) menuButton.focus();
  };

  menuButton?.addEventListener("click", () => {
    if (!navigation) return;
    const open = menuButton.getAttribute("aria-expanded") === "true";
    if (open) {
      closeMenu();
      return;
    }
    menuButton.setAttribute("aria-expanded", "true");
    menuButton.setAttribute("aria-label", "Close navigation");
    navigation.classList.add("is-open");
    document.body.classList.add("menu-open");
  });

  navigation?.addEventListener("click", (event) => {
    if (event.target.closest("a")) closeMenu();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeMenu({ restoreFocus: true });
  });

  window.matchMedia("(min-width: 761px)").addEventListener("change", (event) => {
    if (event.matches) closeMenu();
  });

  document.querySelectorAll("[data-year]").forEach((element) => {
    element.textContent = String(new Date().getFullYear());
  });

  const revealTargets = [...document.querySelectorAll("[data-reveal]")];
  if (!reducedMotion.matches && "IntersectionObserver" in window && revealTargets.length) {
    root.classList.add("reveal-ready");
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      },
      { rootMargin: "0px 0px 80px", threshold: 0.02 }
    );
    requestAnimationFrame(() => revealTargets.forEach((target) => observer.observe(target)));
  } else {
    revealTargets.forEach((target) => target.classList.add("is-visible"));
  }

  const deliveryStory = document.querySelector("[data-delivery-story]");
  const storyVisual = deliveryStory?.querySelector("[data-story-visual]");
  const storySteps = deliveryStory ? [...deliveryStory.querySelectorAll("[data-story-step]")] : [];
  const storyLabel = deliveryStory?.querySelector("[data-story-label]");
  const storyLabels = [
    "Code committed",
    "Checks passed",
    "Image signed",
    "Rollout healthy",
    "Service observed"
  ];

  const setStoryPhase = (nextPhase) => {
    if (!storyVisual || !storySteps.length) return;
    const phase = Math.max(0, Math.min(storySteps.length - 1, Number(nextPhase) || 0));
    storyVisual.dataset.phase = String(phase);
    if (storyLabel) storyLabel.textContent = storyLabels[phase];
    storySteps.forEach((step, index) => {
      const active = index === phase;
      step.classList.toggle("is-active", active);
      if (active) step.setAttribute("aria-current", "step");
      else step.removeAttribute("aria-current");
    });
  };

  if (storyVisual && storySteps.length) {
    if (reducedMotion.matches) {
      setStoryPhase(storySteps.length - 1);
      storyVisual.style.setProperty("--story-ratio", "1");
    } else {
      let storyTicking = false;
      const updateStoryFromScroll = () => {
        const bounds = deliveryStory.getBoundingClientRect();
        const travel = Math.max(1, bounds.height - window.innerHeight * 0.72);
        const rawProgress = (window.innerHeight * 0.18 - bounds.top) / travel;
        const progress = Math.max(0, Math.min(1, rawProgress));
        const phase = Math.min(storySteps.length - 1, Math.floor(progress * storySteps.length));
        const canvas = storyVisual.querySelector(".delivery-canvas");
        const glideDistance = Math.max(0, (canvas?.clientHeight || 0) - 78);
        storyVisual.style.setProperty("--story-ratio", String(Math.max(0.02, progress)));
        storyVisual.style.setProperty("--glide-y", `${progress * glideDistance}px`);
        setStoryPhase(phase);
        storyTicking = false;
      };
      const requestStoryUpdate = () => {
        if (storyTicking) return;
        storyTicking = true;
        requestAnimationFrame(updateStoryFromScroll);
      };
      window.addEventListener("scroll", requestStoryUpdate, { passive: true });
      window.addEventListener("resize", requestStoryUpdate, { passive: true });
      updateStoryFromScroll();
    }
  }

  const filterButtons = [...document.querySelectorAll("[data-project-filter]")];
  const projectCards = [...document.querySelectorAll("[data-project-category]")];

  filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const filter = button.dataset.projectFilter || "all";
      filterButtons.forEach((item) => item.setAttribute("aria-pressed", String(item === button)));
      projectCards.forEach((card) => {
        const categories = (card.dataset.projectCategory || "").split(/\s+/);
        card.hidden = filter !== "all" && !categories.includes(filter);
      });
      const visibleCount = projectCards.filter((card) => !card.hidden).length;
      const status = document.querySelector("[data-filter-status]");
      if (status) status.textContent = `${visibleCount} project${visibleCount === 1 ? "" : "s"} shown`;
    });
  });

  document.querySelectorAll("[data-copy-email]").forEach((button) => {
    button.addEventListener("click", async () => {
      const email = button.dataset.copyEmail;
      if (!email) return;
      try {
        await navigator.clipboard.writeText(email);
      } catch {
        const input = document.createElement("textarea");
        input.value = email;
        input.setAttribute("readonly", "");
        input.style.position = "fixed";
        input.style.opacity = "0";
        document.body.appendChild(input);
        input.select();
        document.execCommand("copy");
        input.remove();
      }
      const previous = button.textContent;
      button.textContent = "Email copied";
      window.setTimeout(() => {
        button.textContent = previous;
      }, 1800);
    });
  });

  const prepareResumeForPrint = () => {
    document.querySelectorAll("[data-reveal]").forEach((element) => element.classList.add("is-visible"));
    root.classList.add("print-ready");
  };
  window.addEventListener("beforeprint", prepareResumeForPrint);
  document.querySelectorAll("[data-print-resume]").forEach((button) => {
    button.addEventListener("click", () => {
      prepareResumeForPrint();
      window.print();
    });
  });

  const contactForm = document.querySelector("[data-contact-form]");
  if (contactForm) {
    const startedAt = contactForm.querySelector('input[name="started_at"]');
    const status = contactForm.querySelector("[data-form-status]");
    const submitButton = contactForm.querySelector('button[type="submit"]');
    const submitLabel = submitButton?.querySelector("[data-submit-label]");
    const resetTimer = () => {
      if (startedAt) startedAt.value = String(Math.floor(Date.now() / 1000));
    };
    resetTimer();

    contactForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (!contactForm.reportValidity()) return;
      const idleLabel = submitLabel?.textContent || "Send inquiry";
      submitButton?.setAttribute("aria-busy", "true");
      if (submitButton) submitButton.disabled = true;
      if (submitLabel) submitLabel.textContent = "Sending…";
      if (status) {
        status.className = "form-status";
        status.textContent = "Sending your inquiry securely…";
      }

      try {
        const response = await fetch(contactForm.action, {
          method: "POST",
          headers: { Accept: "application/json", "X-Requested-With": "XMLHttpRequest" },
          body: new FormData(contactForm),
          credentials: "same-origin"
        });
        const payload = await response.json().catch(() => ({}));
        if (!response.ok || payload.ok !== true) {
          throw new Error(payload.message || "The contact form is temporarily unavailable.");
        }
        contactForm.reset();
        resetTimer();
        if (status) {
          status.classList.add("is-success");
          status.textContent = payload.message || "Thank you. Your inquiry has been received.";
        }
      } catch (error) {
        if (status) {
          status.classList.add("is-error");
          status.textContent = `${error.message} You can also email hellolakshaywalia@gmail.com.`;
        }
      } finally {
        submitButton?.removeAttribute("aria-busy");
        if (submitButton) submitButton.disabled = false;
        if (submitLabel) submitLabel.textContent = idleLabel;
      }
    });
  }

  if ("serviceWorker" in navigator && location.protocol === "https:") {
    window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js?v=20261011-10", { updateViaCache: "none" }).catch(() => {}), {
      once: true
    });
  }
})();
