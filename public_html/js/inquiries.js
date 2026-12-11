const form = document.querySelector("[data-contact-form]");
if (form) {
  const scope = form.elements.scope;
  const message = form.elements.message;
  const context = document.querySelector("#inquiry-context");
  const topics = {
    "custom-software": {
      option: "Custom software development",
      prompt: "What should the software do? Who will use it, and which tools does it need to connect with?"
    },
    infrastructure: {
      option: "Infrastructure & cloud setup",
      prompt: "Which environment and workloads are involved? Describe the migration, deployment, or reliability work you need."
    },
    devops: {
      option: "Kubernetes & GitOps",
      prompt: "What are you shipping today, and where do your builds, releases, or handovers need work?"
    }
  };
  const intent = new URLSearchParams(location.search).get("intent");
  if (Object.hasOwn(topics, intent)) scope.value = topics[intent].option;

  function updatePrompt() {
    const topic = Object.values(topics).find(item => item.option === scope.value);
    context.textContent = topic?.prompt || "Tell me what you’re building and where you need help.";
    message.placeholder = "Describe the current situation and what you want to achieve.";
  }

  scope.addEventListener("change", updatePrompt);
  form.addEventListener("reset", () => requestAnimationFrame(updatePrompt));
  updatePrompt();
}
