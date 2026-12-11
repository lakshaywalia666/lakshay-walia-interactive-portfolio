const entry = document.querySelector("[data-journey-entry]");
const view = document.querySelector("[data-journey-view]");
const chapters = [...document.querySelectorAll("[data-journey-chapter]")];
const panels = chapters.map(chapter => chapter.querySelector(".chapter-copy"));
const panelSizes = new Map();
const panelObserver = new ResizeObserver(entries => {
  for (const item of entries) {
    const size = item.borderBoxSize[0];
    panelSizes.set(item.target, {w:size.inlineSize, h:size.blockSize});
  }
});
panels.forEach(panel => panelObserver.observe(panel));
const leader = document.createElement("i");
leader.className = "drawer-leader";
view.append(leader);
let shownPanel;
let lastTransform, lastOpacity, lastLeader;

function resetPanel() {
  if (!shownPanel) return;
  shownPanel.classList.remove("drawer-presented");
  lastTransform = lastOpacity = lastLeader = undefined;
  for (const name of ["transform","opacity","pointer-events"]) shownPanel.style.removeProperty(name);
}

function clearDrawer() {
  document.body.classList.remove("presenting-drawers");
  resetPanel();
  shownPanel = undefined;
  leader.hidden = true;
}

function presentDrawer(index, amount, x, y, width, height) {
  const panel = panels[index];
  const size = panelSizes.get(panel);
  if (!size || reduced.matches || entry?.open || height < 550 || width < 320 ||
      document.body.matches(".crossing-door, .reading-feature")) {
    if (shownPanel) clearDrawer();
    return;
  }
  if (shownPanel !== panel) {
    if (!shownPanel) document.body.classList.add("presenting-drawers");
    resetPanel();
    panel.classList.add("drawer-presented");
    shownPanel = panel;
  }
  const opacity = amount.toFixed(3);
  if (opacity !== lastOpacity) {
    panel.style.opacity = opacity;
    panel.style.pointerEvents = amount > .82 ? "auto" : "none";
    lastOpacity = opacity;
  }
  const hideLeader = amount < .025;
  if (leader.hidden !== hideLeader) leader.hidden = hideLeader;
  if (amount < .001) return;
  // Project the leading edge of the real tray into the page. Keep the fully
  // extended panel clear of the menu, chapter navigation and scroll control.
  const narrow = width <= 720;
  const margin = narrow ? 14 : 30;
  const leftBay = index % 2 === 0;
  const left = Math.max(margin,Math.min(width-size.w-(narrow ? margin : 85),
    x + (leftBay ? 32 : -size.w-32)));
  const top = Math.max(78,Math.min(height-size.h-(narrow ? 76 : 62), y+(narrow ? 32 : 20)));
  const inset = (1 - amount) * (narrow ? 16 : 26);
  const px = left + (leftBay ? -inset : inset);
  const py = top + (1 - amount) * 6;
  const transform = `translate3d(${px.toFixed(1)}px,${py.toFixed(1)}px,0)`;
  if (transform !== lastTransform) {
    panel.style.transform = transform;
    lastTransform = transform;
  }
  if (!hideLeader) {
    const dx = px + (leftBay ? 16 : size.w-16) - x;
    const dy = py - y;
    const line = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${Math.atan2(dy,dx).toFixed(4)}rad) scaleX(${(Math.hypot(dx,dy)*amount).toFixed(1)})`;
    if (line !== lastLeader) {
      leader.style.transform = line;
      lastLeader = line;
    }
  }
}
const navigation = [...document.querySelectorAll(".journey-nav a")];
const next = document.querySelector("[data-journey-next]");
const releaseDemo = document.querySelector("[data-release-demo]");
const releaseButtons = [...document.querySelectorAll("[data-release-start]")];
const followButton = releaseDemo.querySelector("[data-release-follow]");
const dismissButton = releaseDemo.querySelector("[data-release-dismiss]");
const releaseStatus = releaseDemo.querySelector("[data-release-status]");
const releaseStages = [...releaseDemo.querySelectorAll("li")];
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const featured = document.querySelector(".featured-work");
const labels = navigation.map(link => link.title);
const sharedSteps = [
  { at: 0, chapter: 0, route: "stable", message: "Commit queued. v1 is serving traffic." },
  { at: 1700, chapter: 1, route: "stable", message: "Building the v2 artifact and running checks…" },
  { at: 4250, chapter: 2, route: "candidate", message: "Checks passed. Sample traffic has shifted to v2." },
  { at: 6900, chapter: 3, route: "candidate", check: "pending", message: "Checking the candidate’s response and health…" }
];
const scenarios = {
  success: [...sharedSteps, { at: 9300, chapter: 3, route: "candidate", check: "passed", message: "Release healthy. v2 is serving traffic." }],
  failure: [...sharedSteps,
    { at: 8900, chapter: 3, route: "candidate", check: "failed", message: "v2 failed its health check. Starting rollback…" },
    { at: 10900, chapter: 4, route: "candidate", check: "failed", message: "Restoring the route to the previous version…" },
    { at: 13000, chapter: 4, route: "stable", check: "failed", recovered: true, message: "Traffic restored to v1. Health checks passed." }
  ]
};
let pointer = { x: 0, y: 0 };
const autoRun = new URLSearchParams(location.search).get("run") === "success";
let starts = [];
let active = -1;
let frame = 0;
let world;
let loading;
let run;
let release;
let follow = false;
let launchButton;

const projectsDoor = document.querySelector("[data-projects-door]");
const lastChapter = chapters.at(-1);
let doorStarted = null;
let leaving = false;
let previousY = scrollY;
let scrollIntent = false;

function canAnimateDoor() {
  return !reduced.matches && world?.available && view.hasAttribute("data-journey-rendered");
}

function enterDoor(now) {
  if (doorStarted !== null || leaving) return;
  doorStarted = now;
  setFollow(false);
  document.body.classList.add("crossing-door");
  world.setExit(0);

  requestUpdate();
}

function resetDoor() {
  doorStarted = null;
  leaving = false;
  scrollIntent = false;
  previousY = scrollY;
  document.body.classList.remove("crossing-door");
  document.body.style.removeProperty("--door-light");
  world?.setExit(null);

}

function showProjects(withLight) {
  if (leaving) return;
  leaving = true;
  if (withLight) {
    try { sessionStorage.setItem("lw-projects-arrival", "1"); } catch {}
  }
  // Return the visitor to Recover if they use the browser's Back button.
  window.scrollTo({top: lastChapter.offsetTop, behavior: "instant"});
  location.assign(projectsDoor.href);
}

function crossDoor(now) {
  if (!canAnimateDoor()) { showProjects(false); return; }
  const t = Math.min(1,(now-doorStarted)/3000);
  world.setExit(t);
  const glow = Math.max(0,Math.min(1,(t-.55)/.39));
  document.body.style.setProperty("--door-light", String(glow*glow*(3-2*glow)));
  if (t >= 1) showProjects(true);
  else requestUpdate();
}

function openFromLink(event) {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !canAnimateDoor()) return;
  event.preventDefault();
  enterDoor(performance.now());
}
projectsDoor.addEventListener("click",openFromLink);
next.addEventListener("click",event => {
  if (next.href === projectsDoor.href) openFromLink(event);
});
window.addEventListener("pageshow",event => {
  if (event.persisted) { resetDoor(); requestUpdate(); }
});
window.addEventListener("keydown",event => {
  if (event.key === "Escape" && doorStarted !== null && !leaving) {
    resetDoor();
    lastChapter.scrollIntoView({behavior:"instant"});
    projectsDoor.focus({preventScroll:true});
    requestUpdate();
  }
});
function noteScrollIntent() { scrollIntent = true; }
for (const name of ["wheel","touchmove","pointerdown"]) window.addEventListener(name,noteScrollIntent,{passive:true});
window.addEventListener("keydown",event => {
  if (["ArrowDown","PageDown","End"," "].includes(event.key)) noteScrollIntent();
});

function rememberEntry() {
  try { sessionStorage.setItem("lw-journey-entered", "1"); } catch {}
}

function seenEntry() {
  try { return sessionStorage.getItem("lw-journey-entered") === "1"; } catch { return false; }
}

if (entry && typeof entry.showModal === "function" && !location.hash && !autoRun && !seenEntry() && !reduced.matches) {
  entry.showModal();
}

entry?.addEventListener("close", () => {
  rememberEntry();
  pointer = { x: 0, y: 0 };
  world?.setWelcome(false);
  requestUpdate();
  document.getElementById("journey-title").focus({ preventScroll: true });
});

function layout() {
  starts = chapters.map(chapter => chapter.offsetTop);
  requestUpdate();
}

function requestUpdate() {
  if (!frame) frame = requestAnimationFrame(update);
}

function update(now) {
  frame = 0;
  if (leaving) return;
  if (doorStarted !== null) { crossDoor(now); return; }
  const y = scrollY;
  const threshold = lastChapter.offsetTop + lastChapter.offsetHeight * .8;
  if (scrollIntent && previousY < threshold && y >= threshold && canAnimateDoor()) {
    enterDoor(now);
    return;
  }
  previousY = y;
  if (featured) document.body.classList.toggle("reading-feature", featured.getBoundingClientRect().top < innerHeight * .7);
  const count = chapters.length;
  const segment = Math.max(0, starts.findLastIndex(start => y >= start));
  const start = starts[segment] || 0;
  const span = starts[segment + 1] - start;
  const approach = Math.min(.5, Math.max(0,(y - start) / lastChapter.offsetHeight) * .58);
  world?.setProgress(segment + (span > 0 ? Math.max(0,(y-start)/span) : approach));
  const current = Math.max(0, starts.findLastIndex((start, index) => index === 0 || y + 1 >= (starts[index - 1] + start) / 2));
  if (current !== active) {
    active = current;

    navigation.forEach((link, i) => {
      if (i === active) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
    const atExit = active === count - 1;
    const target = active + 1;
    next.href = atExit ? projectsDoor.href : "#" + chapters[target].id;
    next.firstElementChild.textContent = atExit ? "→" : "↓";
    next.querySelector("[data-next-caption]").textContent = atExit ? "Enter Projects" : active === 0 ? "Scroll to explore" : "Next chapter";
    next.setAttribute("aria-label", atExit ? "Enter Projects through the door" : `Go to chapter ${target + 1}, ${labels[target]}`);
  }

  if (entry?.open && !reduced.matches) world?.setPointer(pointer);
  if (run) updateRelease(now);
}

function showReleaseStep(step, finished) {
  const previous = release;
  release = step;

  releaseStages.forEach((item, index) => {
    const failed = index === 3 && step.check === "failed";
    const current = index === step.chapter;
    item.dataset.state = failed ? "failed" : index < step.chapter || current && finished ? "complete" : current ? "active" : "waiting";
    navigation[index].dataset.runState = item.dataset.state;
    if (current && !finished) item.setAttribute("aria-current", "step");
    else item.removeAttribute("aria-current");
  });
  document.querySelector("[data-mobile-stage]").textContent = `${step.chapter + 1} of ${labels.length} · ${labels[step.chapter]}`;
  releaseStatus.dataset.outcome = step.recovered ? "recovered" : step.check ?? "";
  releaseStatus.textContent = step.message;
  world?.setRelease(step);
  if (follow && step.chapter !== previous?.chapter) followChapter();
}

function updateRelease(now) {
  const duration = now - run.started;
  const step = reduced.matches ? run.steps.at(-1) : run.steps.findLast(item => item.at <= duration) ?? run.steps[0];
  const finished = step === run.steps.at(-1);
  if (step !== release) showReleaseStep(step, finished);
  if (!finished) {
    requestUpdate();
  } else {
    run = undefined;
    releaseButtons.forEach(button => button.removeAttribute("aria-disabled"));
    followButton.hidden = true;
  }
}

function followChapter() {
  if (!reduced.matches && release) window.scrollTo({ top: starts[release.chapter], behavior: "smooth" });
}

function setFollow(enabled) {
  follow = enabled && !reduced.matches;
  followButton.setAttribute("aria-pressed", String(follow));
}

function enableWorld() {
  if (reduced.matches || loading) return;
  if (!window.WebGL2RenderingContext) return;
  loading = import("/js/journey-world.js?v=20261203-crew1").then(({ buildJourney }) => {
    world = buildJourney(view.querySelector("canvas"), () => {
      clearDrawer();
      view.removeAttribute("data-live");
      view.removeAttribute("data-network-rendered");
      view.removeAttribute("data-journey-rendered");
    }, () => {
      if (!reduced.matches) view.setAttribute("data-live", "");
      requestUpdate();
    }, scene => {
      view.setAttribute(`data-${scene}-rendered`, "");
    }, presentDrawer);
    world.setWelcome(Boolean(entry?.open));
    world.setPointer(pointer);
    world.setMotion(!reduced.matches);
    requestUpdate();
    world.setRelease(release);
    if (!reduced.matches) view.setAttribute("data-live", "");
  }).catch(() => view.removeAttribute("data-live"));
}

window.addEventListener("scroll", requestUpdate, { passive: true });
window.addEventListener("resize", layout, { passive: true });
window.addEventListener("pointermove", event => {
  if (!entry?.open || event.pointerType !== "mouse" || reduced.matches) return;
  pointer = { x: event.clientX / innerWidth * 2 - 1, y: event.clientY / innerHeight * 2 - 1 };
  requestUpdate();
}, { passive: true });
document.documentElement.addEventListener("pointerleave", () => {
  if (!entry?.open) return;
  pointer = { x: 0, y: 0 };
  requestUpdate();
});
reduced.addEventListener("change", () => {
  if (reduced.matches) clearDrawer();
  world?.setMotion(!reduced.matches);
  view.toggleAttribute("data-live", Boolean(world) && !reduced.matches && world.available);
  if (reduced.matches) setFollow(false);
  enableWorld();
  requestUpdate();
});

// Tabbing into a different chapter also brings its rack to the reading position.
for (const [i, panel] of panels.entries()) panel.addEventListener("focusin", event => {
  if (document.body.classList.contains("presenting-drawers") &&
      event.target.matches(":focus-visible") && (shownPanel !== panel || Number(panel.style.opacity)<.82))
    window.scrollTo({top:starts[i],behavior:"instant"});
});

document.querySelectorAll("[data-scenario-actions]").forEach(actions => { actions.hidden = false; });
releaseButtons.forEach(button => button.addEventListener("click", () => {
  if (run) return;
  launchButton = button;
  run = { started: performance.now(), steps: scenarios[button.dataset.releaseStart] };
  release = undefined;
  releaseDemo.hidden = false;
  followButton.hidden = reduced.matches;
  setFollow(false);
  releaseButtons.forEach(control => control.setAttribute("aria-disabled", "true"));
  updateRelease(run.started);
}));
followButton.addEventListener("click", () => {
  setFollow(!follow);
  if (follow) followChapter();
});
dismissButton.addEventListener("click", () => {
  releaseDemo.hidden = true;
  setFollow(false);
  if (launchButton && launchButton.getBoundingClientRect().top >= 0 && launchButton.getBoundingClientRect().bottom <= innerHeight) {
    launchButton.focus({ preventScroll: true });
  } else {
    chapters[active]?.querySelector("h1, h2")?.focus({ preventScroll: true });
  }
});
function stopFollowing() { if (run && follow) setFollow(false); }
window.addEventListener("wheel", stopFollowing, { passive: true });
window.addEventListener("touchmove", stopFollowing, { passive: true });
window.addEventListener("keydown", event => {
  if (["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End"].includes(event.key)) stopFollowing();
});
[...navigation, next].forEach(link => link.addEventListener("click", stopFollowing));

new ResizeObserver(layout).observe(document.getElementById("main"));
layout();
enableWorld();


if (autoRun) {
  releaseButtons[0].click();
}
