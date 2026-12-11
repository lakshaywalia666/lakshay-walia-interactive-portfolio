const grid=document.querySelector('#projects'), filter=document.querySelector('#filter'),search=document.querySelector('#search'),statusLine=document.querySelector('#status');
let catalog=[];
function element(tag,text,cls){const el=document.createElement(tag);el.textContent=text;if(cls)el.className=cls;return el;}
function render(){
  const rows=catalog.filter(p=>(filter.value==='All projects'||filter.value===p.kind) && (p.name+' '+p.slug+' '+p.description).toLowerCase().includes(search.value.toLowerCase()));
  grid.replaceChildren();
  for(const p of rows){
    const card=element('article','','card'),copy=element('div','','copy');
    if(p.cover){const img=new Image();img.loading='lazy';img.src=p.cover;img.alt='';card.append(img);}
    copy.append(element('span',p.kind,'kind'),element('h2',p.name),element('p',p.description));
    if(p.engine!=='empty'){const a=element('a',p.kind==='Recorded screens'?'View captures':p.kind==='Brief only'?'Read brief':p.kind==='Walkthrough'?'Open walkthrough':'Open demo');a.href='/open/'+p.slug;a.target='_blank';a.rel='noopener';a.setAttribute('aria-label',a.textContent+' — '+p.name);copy.append(a);for(const [index,view] of (p.views||[]).entries()){const link=element('a',view.label);link.href=a.href+'?view='+index;link.target='_blank';link.rel='noopener';copy.append(link);}}
    card.append(copy);grid.append(card);
  }
  statusLine.textContent=rows.length+' of '+catalog.length+' projects';
}
fetch('/projects.json').then(r=>r.json()).then(rows=>{catalog=rows;for(const kind of new Set(rows.map(p=>p.kind)))filter.add(new Option(kind));render();}).catch(()=>statusLine.textContent='Could not load the project library.');
filter.onchange=render;search.oninput=render;