const exhibit = document.querySelector(".rack-exhibit");
const banks = [...exhibit.querySelectorAll(".rack-cabinet")];
const drawers = [...exhibit.querySelectorAll(".rack-drawer")];
const tabs = [...document.querySelectorAll("[data-bank-link]")];
const arrows = [...document.querySelectorAll("[data-step]")];
const sheet = document.querySelector(".project-sheet");
const preference = matchMedia("(prefers-reduced-motion: reduce)");
let selected = 0, scene, presenting, timer, loading=false, suppressClickUntil=0;

const picker = document.querySelector("#bank-picker");
const finder = document.querySelector("#project-finder");
const openFinder = document.querySelector("#find-project");
const query = document.querySelector("#rack-query");
const results = document.querySelector("#finder-results");
const noResults = document.querySelector("#clear-rack-search");
const finderCount = document.querySelector("#finder-count");

// Build the search index before articles move between drawers and the dialog.
const searchRows = drawers.map(drawer => {
  const name = drawer.querySelector("strong").textContent;
  const bank = drawer.closest(".rack-cabinet").dataset.label;
  const item = document.createElement("li");
  const link = document.createElement("a");
  link.href = "#" + drawer.id;
  const title = document.createElement("strong");
  title.textContent = name;
  const category = document.createElement("span");
  category.textContent = bank;
  link.append(title, category);
  item.append(link);
  results.append(item);
  link.addEventListener("click", event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    finder.close();
    select(banks.indexOf(drawer.closest(".rack-cabinet")), true);
    drawer.open = true;
    hash(drawer.id);
    if (scene) present(drawer, 0);
    else {
      drawer.scrollIntoView({block:"start"});
      drawer.querySelector("summary").focus({preventScroll:true});
    }
  });
  const copy = drawer.querySelector(".copy-project");
  copy.hidden = false;
  let reset;
  copy.addEventListener("click", async () => {
    const url = new URL(location.pathname, location.origin);
    url.hash = drawer.id;
    const foot = copy.closest(".drawer-foot");
    try {
      await navigator.clipboard.writeText(url.href);
      copy.textContent = "Link copied";
      foot.querySelector('[role="status"]').textContent = "Project link copied.";
      clearTimeout(reset);
      reset = setTimeout(() => {
        copy.textContent = "Copy project link";
        foot.querySelector('[role="status"]').textContent = "";
      }, 2200);
    } catch {
      let input = foot.querySelector(".share-url");
      if (!input) {
        input = document.createElement("input");
        input.className = "share-url"; input.readOnly = true;
        input.setAttribute("aria-label","Project link to copy"); foot.append(input);
      }
      input.value = url.href; input.focus(); input.select();
    }
  });
  return {item, text:(bank + " " + drawer.textContent).toLowerCase()};
});
function filterProjects() {
  const terms = query.value.trim().toLowerCase().split(/\s+/);
  let count = 0;
  for (const row of searchRows) {
    row.item.hidden = !terms.every(term => row.text.includes(term));
    if (!row.item.hidden) count++;
  }
  finderCount.textContent = count ? count + (count === 1 ? " project" : " projects") : "No projects match your search.";
  noResults.hidden = count > 0;
}
query.addEventListener("input",filterProjects);
noResults.addEventListener("click",()=>{query.value="";filterProjects();query.focus();});
openFinder.hidden = false;
openFinder.addEventListener("click",()=>{filterProjects();finder.showModal();query.focus();query.select();});
picker.addEventListener("change",()=>navigate(Number(picker.value)));

function hash(id) {
  const url = new URL(location.href);
  url.hash = id;
  history.replaceState(history.state, "", url);
}
function select(index, immediate=false) {
  selected = Math.min(banks.length-1, Math.max(0, index));
  scene?.select(selected, immediate);
  picker.value = String(selected);
  picker.hidden = !scene;
  tabs.forEach((tab,i)=>tab.setAttribute("aria-current",String(i===selected)));
  arrows.forEach(button=>{
    button.hidden=!scene;
    button.disabled=selected+Number(button.dataset.step)<0 || selected+Number(button.dataset.step)>=banks.length;
  });
  const strip=tabs[selected].parentElement, tab=tabs[selected];
  if (strip.scrollWidth>strip.clientWidth) strip.scrollLeft+=tab.getBoundingClientRect().left-strip.getBoundingClientRect().left-(strip.clientWidth-tab.offsetWidth)/2;
}
function navigate(index) {
  if(index<0||index>=banks.length||sheet.open)return;
  select(index);
  hash(banks[index].id);
  if(!scene)banks[index].scrollIntoView({block:"start"});
}
function present(drawer, delay=300) {
  clearTimeout(timer);
  timer=setTimeout(()=>{
    if(!scene||!drawer.open||sheet.open)return;
    const article=drawer.querySelector("article");
    const heading=article.querySelector("h2");
    heading.id=drawer.id+"-heading";
    sheet.setAttribute("aria-labelledby",heading.id);
    const bank = drawer.closest(".rack-cabinet");
    sheet.style.setProperty("--rack-accent",bank.style.getPropertyValue("--rack-accent"));
    sheet.querySelector(".sheet-bank").textContent = bank.dataset.label + " / " + drawer.querySelector(".unit-type").textContent;
    presenting=drawer;sheet.append(article);sheet.showModal();sheet.scrollTop=0;
  },delay);
}
function followHash() {
  const target=document.getElementById(location.hash.slice(1));
  if(!target)return;
  if(target.classList.contains("rack-drawer")){
    select(banks.indexOf(target.closest(".rack-cabinet")),true);
    target.open=true;
    if(scene)present(target,0);
  } else if(banks.includes(target))select(banks.indexOf(target),true);
  else if(target.id==="project-server-room")target.open=true;
}
drawers.forEach(drawer=>{
  const face=drawer.querySelector("summary");
  face.addEventListener("click",event=>{
    if(performance.now()<suppressClickUntil){event.preventDefault();return;}
    const opening=!drawer.open;
    select(banks.indexOf(drawer.closest(".rack-cabinet")));
    hash(opening?drawer.id:banks[selected].id);
    if(opening&&scene)present(drawer);
  });
});
sheet.addEventListener("close",()=>{
  if(!presenting)return;
  const drawer=presenting;presenting=null;
  drawer.append(sheet.querySelector("article"));drawer.open=false;
  if(location.hash==="#"+drawer.id)hash(banks[selected].id);
  drawer.querySelector("summary").focus({preventScroll:true});
});
sheet.addEventListener("click",e=>{
  if(e.target!==sheet)return;
  const r=sheet.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)sheet.close();
});
tabs.forEach((tab,i)=>tab.addEventListener("click",e=>{
  if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  e.preventDefault();navigate(i);
}));
arrows.forEach(button=>button.addEventListener("click",()=>navigate(selected+Number(button.dataset.step))));
document.addEventListener("keydown",e=>{
  if(!scene||sheet.open||finder.open||e.target.closest("select,input,textarea")||e.altKey||e.ctrlKey||e.metaKey||!["ArrowLeft","ArrowRight"].includes(e.key))return;
  if(!document.querySelector(".rack-workspace").contains(document.activeElement)&&document.activeElement!==document.body)return;
  e.preventDefault();
  const next=selected+(e.key==="ArrowRight"?1:-1);
  if(next>=0&&next<banks.length){navigate(next);(picker.offsetWidth ? picker : tabs[next]).focus({preventScroll:true});}
});
let wheelTotal=0,wheelTime=0,lastMove=0;
exhibit.addEventListener("wheel",e=>{
  if(!scene||sheet.open||e.ctrlKey)return;
  const now=performance.now(),delta=(Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY)*(e.deltaMode===1?16:1);
  const next=selected+Math.sign(delta);
  if(next<0||next>=banks.length)return;
  e.preventDefault();
  if(now-lastMove<440)return;
  if(now-wheelTime>150||Math.sign(delta)!==Math.sign(wheelTotal))wheelTotal=0;
  wheelTime=now;wheelTotal+=delta;
  if(Math.abs(wheelTotal)>38){lastMove=now;wheelTotal=0;navigate(next);}
},{passive:false});
let touch;
exhibit.addEventListener("pointerdown",e=>{if(scene&&e.isPrimary)touch=[e.clientX,e.clientY];});
exhibit.addEventListener("pointercancel",()=>{touch=null;});
exhibit.addEventListener("pointerup",e=>{
  if(!touch||!scene)return;
  const dx=e.clientX-touch[0],dy=e.clientY-touch[1];touch=null;
  if(Math.abs(dx)>44&&Math.abs(dx)>Math.abs(dy)*1.3){
    suppressClickUntil=performance.now()+450;navigate(selected-Math.sign(dx));
  }
});
function fallback(){scene=undefined;clearTimeout(timer);if(sheet.open)sheet.close();select(selected);}
async function setup(){
  if(preference.matches){scene?.dispose();fallback();return;}
  if(scene||loading||!window.WebGL2RenderingContext)return;
  loading=true;
  try{
    const {mountRack}=await import("/js/project-rack-scene.js?v=20261203-crew1");
    if(!preference.matches){
      scene=mountRack(exhibit.querySelector(".rack-stage"),banks,fallback);
      select(selected,true);followHash();
    }
  }catch{fallback();}finally{loading=false;}
}
select(0);followHash();
window.addEventListener("hashchange",followHash);
window.addEventListener("pageshow",event=>{if(event.persisted && !sheet.open)followHash();});
preference.addEventListener("change",setup);
setup();
