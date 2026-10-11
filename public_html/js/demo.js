(() => {
  const local = ["localhost", "127.0.0.1", "::1"].includes(location.hostname);
  const q = name => document.querySelector(`[data-demo-${name}]`);
  fetch("/data/projects.json?v=20261011-15")
    .then(response => {
      if (!response.ok) throw new Error("Project catalog unavailable");
      return response.json();
    })
    .then(projects => {
      const id = new URLSearchParams(location.search).get("project");
      const project = projects.find(project => project.id === id);
      if (!project) throw new Error("Choose a project from the collection.");
      const url = project.publicDemoUrl || (local && project.localDemoUrl);
      if (url) {
        location.replace(url);
        return;
      }
      document.title = `${project.name} — Lakshay Walia`;
      q("title").textContent = project.name;
      q("description").textContent = project.description;
      q("kind").textContent = "Demo availability";
      q("view").textContent = project.kind === "unavailable"
        ? "A runnable demo is not available for this project yet."
        : "This project has no linked demo. Return to the collection to choose an available project.";
    })
    .catch(() => {
      q("title").textContent = "Choose a project.";
      q("view").textContent = "Return to the project collection to open a demo.";
    });
})();
