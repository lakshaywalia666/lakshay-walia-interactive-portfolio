const controls = document.querySelector(".controls");
const query = document.querySelector("#search");
const filter = document.querySelector("#filter");
const cards = [...document.querySelectorAll("#projects .card")];
const empty = document.querySelector("#library-empty");
const reset = empty.querySelector("button");

function update() {
  const terms = query.value.trim().toLowerCase().split(/\s+/);
  let count = 0;
  for (const card of cards) {
    const text = card.textContent.toLowerCase();
    card.hidden = !terms.every(term => text.includes(term)) ||
      (filter.value !== "All projects" && card.dataset.kind !== filter.value);
    if (!card.hidden) count++;
  }
  controls.querySelector("output").textContent = count + " of " + cards.length + " projects";
  empty.hidden = count > 0;
  history.replaceState({...history.state, librarySearch:query.value, libraryKind:filter.value}, "");
}
function restore() {
  query.value = history.state?.librarySearch ?? "";
  const kind = history.state?.libraryKind;
  filter.value = [...filter.options].some(option=>option.value===kind) ? kind : "All projects";
  update();
}
query.addEventListener("input", update);
filter.addEventListener("change", update);
reset.addEventListener("click",()=>{query.value="";filter.selectedIndex=0;update();query.focus();});
window.addEventListener("pageshow",restore);
controls.hidden=false;
restore();
