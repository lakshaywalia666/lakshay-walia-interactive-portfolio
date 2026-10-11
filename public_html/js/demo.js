(() => {
  const local = ["localhost", "127.0.0.1", "::1"].includes(location.hostname);
  const q = (name) => document.querySelector(`[data-demo-${name}]`);
  const text = (el, value) => { el.textContent = value; };
  const link = (label, href, primary = false) => { const a = document.createElement("a"); a.className = "button " + (primary ? "button-primary" : "button-secondary"); a.textContent = label; a.href = href; a.target = "_blank"; a.rel = "noopener noreferrer"; return a; };
  fetch("/data/projects.json?v=20261011-1").then(r => { if (!r.ok) throw new Error("Catalog unavailable"); return r.json(); }).then(projects => {
    const id = new URLSearchParams(location.search).get("project");
    const p = projects.find(p => p.id === id) || projects[0];
    document.title = `${p.name} — Lakshay Walia`;
    text(q("title"), p.name); text(q("description"), p.description);
    text(q("kind"), p.kind === "source" ? "Source walkthrough" : "Application preview");
    text(q("scope"), p.scope);
    p.steps.forEach(step => { const li = document.createElement("li"); li.textContent = step; q("steps").append(li); });
    p.technologies.forEach(t => { const li = document.createElement("li"); li.textContent = t; q("tech").append(li); });
    const url = p.publicDemoUrl || (local && p.localDemoUrl);
    if (url) q("actions").append(link(p.kind === "source" ? "Open source walkthrough ↗" : "Open application ↗", url, true));
    q("actions").append(link("Private repository ↗", p.githubUrl));
    q("view").replaceChildren();
    const showImage = (s) => { const image = document.createElement("img"); image.src = s.url; image.alt = s.caption; image.width = 1440; image.height = 900; q("view").replaceChildren(image); };
    if (p.screenshots.length) {
      showImage(p.screenshots[0]);
      p.screenshots.forEach(s => { const button = document.createElement("button"); button.type = "button"; button.textContent = s.caption; button.addEventListener("click", () => showImage(s)); q("gallery").append(button); });
    } else if (url) {
      const frame = document.createElement("iframe"); frame.src = url; frame.title = p.name; frame.loading = "lazy"; q("view").append(frame);
    } else { const note = document.createElement("p"); note.textContent = p.kind === "unavailable" ? "The source implementation was not included in the supplied project transfer." : "The application walkthrough will appear here when its preview is available."; q("view").append(note); }
    if (url && p.screenshots.length) { const button = document.createElement("button"); button.className = "button button-secondary"; button.type = "button"; button.textContent = "Try inside this page"; button.addEventListener("click", () => { const frame = document.createElement("iframe"); frame.title = p.name; frame.src = url; q("view").replaceChildren(frame); }); q("actions").append(button); }
    text(q("state"), local ? "Local application demos use separate sample data. Start the demo stack to try them." : p.publicDemoUrl ? "Open the application to try it." : "These previews show the actual application using sample data. Public interactive hosting is being prepared.");
  }).catch(() => text(q("view"), "The project catalog could not be loaded. Return to the projects page and try again."));
})();