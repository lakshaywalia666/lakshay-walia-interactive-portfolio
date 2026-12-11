document.addEventListener("contextmenu", (event) => {
  if (event.button === 2) event.preventDefault();
}, { capture: true });
