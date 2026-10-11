(() => {
  const initialize = () => {
  'use strict';
  const $ = (s, root = document) => root.querySelector(s);
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const params = new URLSearchParams(location.search);
  const intents = {'buy-project':'Buy an existing project','buy-software':'Buy software','custom-software':'Custom software development','infrastructure':'Infrastructure & cloud setup','source-access':'Source access enquiry'};
  const catalogPromise = fetch('/data/projects.json?v=20261011-15').then(r => {if (!r.ok) throw Error('Catalog unavailable');return r.json();}).catch(() => []);
  function download(text, name='Lakshay-Walia-project-brief.txt') {
    const url = URL.createObjectURL(new Blob([text], {type:'text/plain;charset=utf-8'}));
    const a = document.createElement('a'); a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function briefText(form) {
    const get = n => form.elements.namedItem(n)?.value?.trim() || '';
    const project = form.elements.namedItem('project_id');
    return ['PROJECT BRIEF — LAKSHAY WALIA', '', `Request: ${get('scope') || 'Project enquiry'}`, `Project: ${project?.value ? project.selectedOptions[0].textContent : 'New project / to be discussed'}`, `Timeline: ${get('timeline') || 'Not decided'}`, `Planning budget: ${get('budget') || 'Not specified'}`, '', 'REQUIREMENTS', get('message') || 'Describe your workflow, users, integrations and desired outcome.', '', 'CONTACT', `Name: ${get('name') || 'Not provided'}`, `Email: ${get('email') || 'Not provided'}`, ...(get('phone') ? [`Phone: ${get('phone')}`] : []), '', 'Scope, pricing and delivery will be agreed after discussion.'].join('\n');
  }
  document.querySelectorAll('[data-architecture]').forEach(graph => {
    graph.querySelectorAll('[data-architecture-node]').forEach(button => button.addEventListener('click', () => {
      graph.querySelectorAll('[data-architecture-node]').forEach(b => b.setAttribute('aria-pressed', String(b === button)));
      $('[data-architecture-title]',graph).textContent = button.dataset.title;
      $('[data-architecture-description]',graph).textContent = button.dataset.description;
      $('.architecture-detail .eyebrow',graph).textContent = `Component / ${String(Number(button.dataset.architectureNode)+1).padStart(2,'0')}`;
    }));
  });
  const contact = $('[data-contact-form]');
  if (contact && $('[data-contact-brief]')) {
    const update = () => { $('[data-contact-brief]').hidden = !contact.elements.message.value.trim(); $('[data-contact-brief-text]').textContent = briefText(contact); };
    contact.addEventListener('input',update);contact.addEventListener('change',update);contact.addEventListener('reset',()=>setTimeout(update,0));
    $('[data-download-contact-brief]').addEventListener('click',()=>download(briefText(contact)));update();
  }
  const form = $('[data-brief-form]');
  if (form) {
    if (intents[params.get('intent')]) form.elements.scope.value = intents[params.get('intent')];
    if ([...form.elements.project_id.options].some(o => o.value === params.get('project'))) form.elements.project_id.value = params.get('project');
    const useCases = {business:'Business operations and connected records',clinic:'Clinic booking and queue operations',education:'Education administration',field:'Field data collection and registry workflows',publishing:'Publishing and content workflows',ai:'AI development and workflow automation',infra:'Infrastructure and reliable deployments',unsure:'Explore a suitable software solution'};
    const environments = {browser:'Browser',mobile:'Mobile',onprem:'On premises',aws:'AWS',azure:'Azure',gcp:'GCP',unsure:'To be discussed'};
    if (useCases[params.get('usecase')]) form.elements.message.value = `Use case: ${useCases[params.get('usecase')]}.\nEnvironment: ${environments[params.get('environment')] || 'To be discussed'}.\n\nUsers and current workflow:\n\nRequired features and integrations:\n\nDesired outcome:`;
    form.elements.started_at.value = String(Math.floor(Date.now()/1000));
    const update = () => $('[data-brief-preview]').textContent = briefText(form);
    form.addEventListener('input',update);form.addEventListener('change',update);update();
    $('[data-download-brief]').addEventListener('click',()=>download(briefText(form)));
    form.addEventListener('submit',async event => {
      event.preventDefault();if (!form.reportValidity()) return;
      const button = $('button[type=submit]',form), status = $('[data-brief-status]',form);button.disabled=true;button.setAttribute('aria-busy','true');status.textContent='Sending your project brief…';
      try {const body = new FormData(form);const r = await fetch(form.action,{method:'POST',credentials:'same-origin',headers:{Accept:'application/json'},body});const data = await r.json().catch(()=>({}));if (!r.ok || !data.ok) throw Error(data.message || 'The enquiry service is temporarily unavailable.');status.textContent=`Your brief was received. Reference: ${data.reference}. Keep or download your copy for the discussion.`;form.elements.started_at.value=String(Math.floor(Date.now()/1000));}
      catch(e){status.textContent=`${e.message} Your draft is still here. You can also email hellolakshaywalia@gmail.com.`;}
      finally {button.disabled=false;button.removeAttribute('aria-busy');}
    });
  }
  // Search is available from every portfolio page; only known catalog URLs are rendered.
  const tools = $('.nav-actions') || $('.header-actions') || $('[data-theme-toggle]')?.parentElement;
  if (tools && typeof HTMLDialogElement !== 'undefined') {
    const button = document.createElement('button');button.type='button';button.className='header-search';button.setAttribute('aria-label','Search projects and services');button.innerHTML='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" stroke="currentColor" stroke-width="1.6"/><path d="m16 16 5 5" stroke="currentColor" stroke-width="1.6"/></svg><span>⌘ / Ctrl K</span>';tools.prepend(button);
    const dialog = document.createElement('dialog');dialog.className='search-dialog';dialog.setAttribute('aria-labelledby','palette-label');dialog.innerHTML='<div class="search-dialog-head"><div><label id="palette-label" for="palette-query">Search projects, technologies and services</label><input id="palette-query" type="search" autocomplete="off" placeholder="What would you like to explore?"></div><button type="button" aria-label="Close search">✕</button></div><div class="search-results" aria-live="polite"></div><div class="search-dialog-foot">↑ ↓ navigate · Enter open · Esc close</div>';document.body.append(dialog);
    let projects = [], opener = null;
    const query = $('#palette-query',dialog), results = $('.search-results',dialog);
    const actions = [{name:'Owner dashboard login',detail:'Private writing and enquiry workspace',url:'/admin/'},{name:'About Lakshay',detail:'Experience, SIGN 3 and MCA at IGNOU',url:'/about/'},{name:'Find my solution',detail:'Match your use case to software, AI and infrastructure',url:'/solutions/'},{name:'Build a project brief',detail:'Requirements, timeline and optional planning budget',url:'/brief/'},{name:'Project evidence',detail:'Original UI and verified technical checks',url:'/evidence/'},{name:'Software & cloud services',detail:'Apps, AI, on premises, AWS, Azure and GCP',url:'/services/'}, {name:'All projects',detail:'Explore the complete portfolio',url:'/projects.html'}];
    function renderSearch() {
      const words = query.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
      const list = [...actions,...projects.map(p=>({name:p.name,detail:[...(p.stack || p.technologies || []),p.description].join(' · '),search:p.explanation+' '+(p.gallery?.useCase||''),url:p.caseStudyUrl || p.publicDemoUrl}))];
      const matches=list.filter(p=>words.every(w=>(p.name+' '+p.detail+' '+(p.search||'')).toLowerCase().includes(w))).slice(0,30);
      results.innerHTML=matches.length ? matches.map(p=>`<a href="${esc(p.url)}"><strong>${esc(p.name)}</strong><small>${esc(p.detail.length>150?p.detail.slice(0,147)+'…':p.detail)}</small></a>`).join('') : '<p>No matches. Try a project name, technology or use case.</p>';
    }
    async function open() {if(dialog.open)return;opener=document.activeElement;dialog.showModal();query.value='';renderSearch();query.focus();projects=await catalogPromise;renderSearch();}
    button.addEventListener('click',open);$('button',dialog).addEventListener('click',()=>dialog.close());query.addEventListener('input',renderSearch);
    results.addEventListener('click',e=>{if(e.target.closest('a'))dialog.close();});
    dialog.addEventListener('close',()=>opener?.focus());dialog.addEventListener('click',e=>{if(e.target===dialog) {const b=dialog.getBoundingClientRect();if(e.clientX<b.left || e.clientX>b.right || e.clientY<b.top || e.clientY>b.bottom)dialog.close();}});
    document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();open();}});
    dialog.addEventListener('keydown',e=>{const links=[...results.querySelectorAll('a')],index=links.indexOf(document.activeElement);if(['ArrowDown','ArrowUp'].includes(e.key)&&links.length){e.preventDefault();links[index<0?(e.key==='ArrowDown'?0:links.length-1):(index+(e.key==='ArrowDown'?1:-1)+links.length)%links.length].focus();}if(e.key==='Enter'&&document.activeElement===query&&links.length){e.preventDefault();links[0].click();}});
  }
  const wizard = $('[data-solution-wizard]');
  if (wizard) {
    const steps = [
      {title:'What are you building for?',help:'Start with the workflow you want to improve.',options:[['business','Business operations','Inventory, billing, accounting and orders'],['clinic','Clinic operations','Booking, patient tokens and queue visibility'],['education','Education & training','Students, enrollment, attendance and fees'],['field','Field data','Forms, people registries and collected records'],['publishing','Content & publishing','Articles, journals and reading experiences'],['ai','AI & automation','Assistants, integrations and repetitive workflows'],['infra','Infrastructure & DevOps','Deployments, reliability and cloud setup'],['unsure','Help me explore','Discuss the right starting point']]},
      {title:'What outcome do you need?',help:'This sets the direction of the recommendation.',options:[['existing','Adapt existing software','Evaluate a portfolio project for your workflow'],['custom','Build something new','Design a custom application or platform'],['integrate','Connect existing systems','APIs, data flows and business integrations'],['automate','Automate a workflow','AI features and assisted operations'],['deploy','Set up reliable infrastructure','Cloud, on premises, monitoring and delivery']]},
      {title:'Where should it work?',help:'Choose your preferred environment. We can refine it during the discussion.',options:[['browser','Web browser','Responsive websites and business tools'],['mobile','Mobile app','Apps and mobile workflows'],['onprem','On premises','Your own servers and private environment'],['aws','AWS','Cloud infrastructure and deployments'],['azure','Azure','Cloud infrastructure and integrations'],['gcp','Google Cloud','Cloud infrastructure and workloads'],['unsure','Not decided','Explore the options together']]}
    ];
    let index=0;const selected=[null,null,null];const result=$('[data-wizard-result]');
    function render() {wizard.hidden=false;result.hidden=true;const s=steps[index];$('[data-wizard-progress]').textContent=`Question ${String(index+1).padStart(2,'0')} / 03`;$('[data-wizard-title]').textContent=s.title;$('[data-wizard-help]').textContent=s.help;$('[data-wizard-options]').innerHTML=s.options.map(([value,label,help])=>`<button type="button" class="wizard-option" data-choice="${value}" aria-pressed="${selected[index]===value}"><strong>${esc(label)}</strong><small>${esc(help)}</small></button>`).join('');$('[data-wizard-back]').hidden=index===0;$('[data-wizard-next]').textContent=index===2?'See my recommendations ↗':'Continue ↗';$('[data-wizard-next]').disabled=!selected[index];}
    $('[data-wizard-options]').addEventListener('click',e=>{const b=e.target.closest('[data-choice]');if(!b)return;selected[index]=b.dataset.choice;const value=b.dataset.choice;render();$(`[data-choice="${value}"]`).focus();});
    $('[data-wizard-back]').addEventListener('click',()=>{index--;render();$('[data-wizard-title]').setAttribute('tabindex','-1');$('[data-wizard-title]').focus();});
    $('[data-wizard-next]').addEventListener('click',async()=>{if(!selected[index])return;if(index<2){index++;render();$('[data-wizard-title]').setAttribute('tabindex','-1');$('[data-wizard-title]').focus();return;}
      const projects=await catalogPromise, [usecase,goal,environment]=selected;
      const recommendations={business:['lw-erp','cloudpos-retail-platform','cloudmart-order-pipeline'],clinic:['queuecare-clinic-queue'],education:['educenter-management-platform'],field:['fieldops-form-platform'],publishing:['khayalgali-publishing-studio'],ai:['titan-ai-control-plane','resilienceops-control-plane'],infra:['resilienceops-control-plane','titan-ai-control-plane','astracloud-developer-platform'],unsure:['lw-erp','queuecare-clinic-queue','resilienceops-control-plane']};
      // Match the live catalog even where a project slug has a longer suffix.
      const chosen=(recommendations[usecase]||[]).map(id=>projects.find(p=>p.id===id)||projects.find(p=>p.id.startsWith(id.split('-').slice(0,2).join('-')))).filter(Boolean);
      const infrastructure=goal==='deploy'||usecase==='infra';const service=infrastructure?'Infrastructure & cloud setup':usecase==='ai'||goal==='automate'?'AI development & workflow automation':goal==='integrate'?'Software integrations':environment==='mobile'?'Mobile app development':goal==='existing'?'Software evaluation & customization':'Custom software development';
      const intent=infrastructure?'infrastructure':goal==='existing'?'buy-software':'custom-software';
      const url=pid=>`/brief/contact/?intent=${intent}${pid?'&project='+pid:''}&usecase=${usecase}&environment=${environment}`;
      const label=steps[0].options.find(o=>o[0]===usecase)[1], envLabel=steps[2].options.find(o=>o[0]===environment)[1];
      result.innerHTML=`<p class="eyebrow">Your starting point</p><h2>${esc(service)}.</h2><p>For ${esc(label.toLowerCase())}, with ${esc(envLabel.toLowerCase())} as the preferred environment. These projects show related workflows; final fit and scope need a discussion.</p><div class="hero-actions"><a class="button button-primary" href="${esc(url(chosen[0]?.id))}">Build my brief ↗</a><button class="button button-secondary" type="button" data-wizard-restart>Start again</button></div>${chosen.map(p=>`<article><h3>${esc(p.name)}</h3><p>${esc(p.description)}</p><div class="hero-actions"><a class="button button-secondary" href="${esc(p.publicDemoUrl+(p.demoEdition==='browser'?'&tour=1':''))}">Try the demo ↗</a><a class="button button-secondary" href="${esc(p.galleryUrl)}">Original UI / source ↗</a>${p.caseStudyUrl?`<a class="button button-secondary" href="${esc(p.caseStudyUrl)}">Read case study ↗</a>`:''}</div></article>`).join('')}`;
      wizard.hidden=true;result.hidden=false;$('[data-wizard-restart]').addEventListener('click',()=>{index=0;selected.fill(null);render();});$('h2',result).setAttribute('tabindex','-1');$('h2',result).focus();
    });render();
  }
  const evidence=[...document.querySelectorAll('[data-testimonials]')];
  if(evidence.length) Promise.all([fetch('/api/testimonials.php',{cache:'no-store'}).then(r=>r.ok?r.json():{testimonials:[]}).catch(()=>({testimonials:[]})),catalogPromise]).then(([data,projects])=>{
    evidence.forEach(container=>{const quotes=(data.testimonials||[]).filter(q=>!container.dataset.project||q.project_id===container.dataset.project);if(!quotes.length)return;container.innerHTML='<p class="eyebrow">Approved client feedback</p><div class="testimonial-grid">'+quotes.map(q=>`<article class="testimonial-card"><blockquote>${esc(q.quote)}</blockquote><cite>${esc(q.attribution)}</cite><p>${esc(projects.find(p=>p.id===q.project_id)?.name||'')}</p></article>`).join('')+'</div>';container.hidden=false;});
  });
  };
  if(document.readyState==='complete')initialize();else document.addEventListener('DOMContentLoaded',initialize,{once:true});
})();
