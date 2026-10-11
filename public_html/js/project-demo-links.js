(() => {
  const links = [...document.querySelectorAll("[data-project-demo]")];
  if (!links.length) return;
  const local = ["localhost", "127.0.0.1", "::1"].includes(location.hostname);
  fetch("/data/projects.json?v=20261011-12")
    .then(response => {
      if (!response.ok) throw new Error("Project catalog unavailable");
      return response.json();
    })
    .then(projects => {
      const catalog = new Map(projects.map(project => [project.id, project]));
      links.forEach(link => {
        const project = catalog.get(link.dataset.projectDemo);
        const url = project?.publicDemoUrl || (local && project?.localDemoUrl);
        if (url) {
          link.href = url;
          if (project.demoLabel) {
            const badge = link.closest('.project-card')?.querySelector('.project-status');
            if (badge) badge.textContent = project.demoLabel;
          }
        }
        else if (project?.kind === "application") {
          link.textContent = "Demo status";
          const badge = link.closest(".project-card")?.querySelector(".project-card-header .project-status");
          if (badge) badge.textContent = "Public demo in preparation";
        }
      });
    })
    .catch(() => {}); // The original link still opens the demo route.
})();
