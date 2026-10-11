(() => {
  "use strict";

  const header = document.querySelector("[data-site-header]");
  const menuButton = document.querySelector("[data-menu-toggle]");
  const navigation = document.querySelector("[data-site-nav]");

  const closeMenu = ({ restoreFocus = false } = {}) => {
    if (!menuButton || !navigation) return;
    menuButton.setAttribute("aria-expanded", "false");
    menuButton.setAttribute("aria-label", "Open navigation");
    navigation.classList.remove("is-open");
    document.body.classList.remove("menu-open");
    if (restoreFocus) menuButton.focus();
  };

  const openMenu = () => {
    if (!menuButton || !navigation) return;
    menuButton.setAttribute("aria-expanded", "true");
    menuButton.setAttribute("aria-label", "Close navigation");
    navigation.classList.add("is-open");
    document.body.classList.add("menu-open");
    const firstLink = navigation.querySelector("a");
    if (firstLink) firstLink.focus();
  };

  if (menuButton && navigation) {
    menuButton.addEventListener("click", () => {
      const isOpen = menuButton.getAttribute("aria-expanded") === "true";
      if (isOpen) closeMenu();
      else openMenu();
    });

    navigation.addEventListener("click", (event) => {
      if (event.target.closest("a")) closeMenu();
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && menuButton.getAttribute("aria-expanded") === "true") {
        closeMenu({ restoreFocus: true });
      }
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 760) closeMenu();
    });
  }

  if (header) {
    let headerFrame = 0;
    const updateHeader = () => {
      headerFrame = 0;
      header.classList.toggle("is-scrolled", window.scrollY > 12);
    };
    const requestHeaderUpdate = () => {
      if (headerFrame) return;
      headerFrame = window.requestAnimationFrame(updateHeader);
    };
    updateHeader();
    window.addEventListener("scroll", requestHeaderUpdate, { passive: true });
  }

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const revealTargets = [
    ...document.querySelectorAll(
      [
        ".section-heading",
        ".case-card",
        ".capability-card",
        ".service-card",
        ".process-grid > li",
        ".profile-visual",
        ".about-copy",
        ".writing-card",
        ".contact-copy",
        ".contact-form",
        ".lab-card",
        ".decision-card",
        ".article-index-card",
        ".prose > h2",
        ".prose > h3",
        ".prose > p",
        ".prose > ul",
        ".prose > ol",
        ".prose > pre",
        ".prose > blockquote",
        ".fact-card",
        ".toc-card",
        ".resume-section",
        ".resume-aside",
        ".status-card"
      ].join(",")
    )
  ];

  if (!reducedMotion && "IntersectionObserver" in window && revealTargets.length) {
    revealTargets.forEach((element, index) => {
      element.classList.add("reveal-item");
      element.style.setProperty("--reveal-delay", `${(index % 4) * 55}ms`);
    });
    document.body.classList.add("motion-ready");

    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-revealed");
          observer.unobserve(entry.target);
        });
      },
      {
        rootMargin: "0px 0px -8% 0px",
        threshold: 0.08
      }
    );

    window.requestAnimationFrame(() => {
      revealTargets.forEach((element) => revealObserver.observe(element));
    });
  }

  document.querySelectorAll("[data-year]").forEach((element) => {
    element.textContent = String(new Date().getFullYear());
  });

  const contactForm = document.querySelector("[data-contact-form]");
  const contactStatus = document.querySelector("[data-form-status]");

  if (contactForm) {
    const startedAt = contactForm.querySelector('input[name="started_at"]');
    const submitButton = contactForm.querySelector('button[type="submit"]');
    const submitLabel = contactForm.querySelector("[data-submit-label]");
    const resetStartedAt = () => {
      if (startedAt) startedAt.value = String(Math.floor(Date.now() / 1000));
    };

    resetStartedAt();

    contactForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (!contactForm.reportValidity()) return;

      const idleLabel = submitLabel?.textContent || "Send secure inquiry";
      if (submitButton) {
        submitButton.disabled = true;
        submitButton.setAttribute("aria-busy", "true");
      }
      if (submitLabel) submitLabel.textContent = "Sending securely…";
      if (contactStatus) {
        contactStatus.classList.remove("is-error", "is-success");
        contactStatus.textContent = "Encrypting and sending your inquiry…";
      }

      try {
        const response = await fetch(contactForm.action, {
          method: "POST",
          headers: {
            Accept: "application/json",
            "X-Requested-With": "XMLHttpRequest"
          },
          body: new FormData(contactForm),
          credentials: "same-origin"
        });

        const payload = await response.json().catch(() => ({}));
        if (!response.ok || payload.ok !== true) {
          throw new Error(payload.message || "The secure form is temporarily unavailable.");
        }

        contactForm.reset();
        resetStartedAt();
        if (contactStatus) {
          contactStatus.classList.add("is-success");
          contactStatus.textContent =
            payload.message || "Thank you. Your inquiry has been saved and Lakshay has been notified.";
        }
      } catch (error) {
        if (contactStatus) {
          contactStatus.classList.add("is-error");
          contactStatus.textContent = `${error.message} You can also email hellolakshaywalia@gmail.com.`;
        }
      } finally {
        if (submitButton) {
          submitButton.disabled = false;
          submitButton.removeAttribute("aria-busy");
        }
        if (submitLabel) submitLabel.textContent = idleLabel;
      }
    });
  }

  const copyButtons = document.querySelectorAll("[data-copy-email]");
  copyButtons.forEach((button) => {
    button.addEventListener("click", async () => {
      const email = button.getAttribute("data-copy-email");
      if (!email) return;

      try {
        await navigator.clipboard.writeText(email);
        button.textContent = "Email copied";
      } catch {
        const temporaryInput = document.createElement("textarea");
        temporaryInput.value = email;
        temporaryInput.setAttribute("readonly", "");
        temporaryInput.style.position = "fixed";
        temporaryInput.style.opacity = "0";
        document.body.appendChild(temporaryInput);
        temporaryInput.select();
        document.execCommand("copy");
        temporaryInput.remove();
        button.textContent = "Email copied";
      }

      window.setTimeout(() => {
        button.textContent = "Copy email address";
      }, 2200);
    });
  });

  document.querySelectorAll("[data-print-resume]").forEach((button) => {
    button.addEventListener("click", () => window.print());
  });

  if ("serviceWorker" in navigator && location.protocol === "https:") {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // The site remains fully functional without offline support.
      });
    });
  }
})();
