import {createTour} from './tour.js?v=20261011-16';
import {positive,moneyValue,checkout,bookToken,policyDecision,goldReceipt,serviceSpec} from './logic.js?v=20261011-16';

const $ = s => document.querySelector(s);
const esc = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const currency = n => new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:2}).format(Number(n)||0);
const id = () => crypto.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
const pill = (text, neutral=false) => `<span class="pill ${neutral?'neutral':''}">${esc(text)}</span>`;
const action = (label, key, value='', cls='') => `<button type="button" class="${cls}" data-action="${key}" data-value="${esc(value)}">${esc(label)}</button>`;
const input = (label,name,value='',type='text',extra='') => `<label>${esc(label)}<input name="${name}" type="${type}" value="${esc(value)}" ${extra} required></label>`;
const select = (label,name,options) => `<label>${esc(label)}<select name="${name}">${options.map(o=>`<option value="${esc(o.value??o)}">${esc(o.label??o)}</option>`).join('')}</select></label>`;
const textArea = (label,name,value='')=>`<label class="full">${esc(label)}<textarea name="${name}" maxlength="3000" required>${esc(value)}</textarea></label>`;
const form = (key, fields, label, extra='') => `<form data-form="${key}"><div class="form-grid">${fields}</div>${extra}<button class="primary" type="submit">${esc(label)}</button></form>`;
const panel = (title,body,help='') => `<section class="panel"><div class="panel-head"><h3>${esc(title)}</h3></div>${help?`<p>${esc(help)}</p>`:''}${body}</section>`;
const table = (headers,rows) => rows.length?`<div class="table-wrap"><table><thead><tr>${headers.map(h=>`<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`:'<div class="empty">No records yet. Add the first sample record.</div>';
const split = (a,b)=>`<div class="split">${a}${b}</div>`;
let tour=null;
let config,project,state,tab,noticeTimer,search='',readPost=null,workerRunning=false,workerGeneration=0;

function notify(message){$('#notice').textContent=message;$('#notice').classList.add('show');clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('#notice').classList.remove('show'),4200);}
function seed(){
  return {version:1,products:[{id:'keyboard',name:'Demo Keyboard',price:1800,stock:24},{id:'headphones',name:'Demo Headphones',price:2400,stock:18},{id:'hub',name:'Demo USB Hub',price:850,stock:30}],cart:[],sales:[],purchases:[],customers:[{id:'client-1',name:'Mira Shah',city:'Delhi'}],queue:[{id:'1',name:'Sample Patient A',token:1,status:'Waiting'},{id:'2',name:'Sample Patient B',token:2,status:'Waiting'}],nextToken:3,courses:[{id:'cloud',name:'Cloud Foundations',fee:5000},{id:'python',name:'Python Essentials',fee:3500}],students:[{id:'student-1',name:'Ayaan Rao',course:'cloud',paid:1000,present:false},{id:'student-2',name:'Mira Shah',course:'python',paid:3500,present:true}],forms:[{id:'intake',name:'Household intake',fields:['Full name','Location','Household size']}],people:[{id:'person-1',name:'Mira Shah',location:'Demo North',form:'intake',note:'Fictional registry record'}],orders:[],reports:[{id:'DEMO-001',date:'2026-01-15',species:'Corundum',variety:'Ruby',weight:'2.15 ct',cut:'Oval',color:'Red',status:'Active'}],posts:[{id:'post-1',title:'A little space to think',category:'Thoughts',content:'This is a fictional sample entry. A small pause can make room for a clearer next step.',date:'2026-01-15'}],thought:'A small beginning is still a beginning.',bills:[],incidents:[{id:'INC-101',name:'Latency after sample release',service:'checkout-api',severity:'High',status:'Investigating'},{id:'INC-102',name:'Replica count drift',service:'catalog-api',severity:'Medium',status:'Investigating'}],resources:[{id:'resource-1',name:'sample-api',port:8080,replicas:2,status:'Desired'}],audit:[],spec:{name:'sample-api',port:8080,replicas:2},preflight:[],tasks:[{id:'task-1',name:'Define a research question',status:'Ideas'},{id:'task-2',name:'Choose a measurable outcome',status:'In progress'}],notes:'What should this experiment prove?\nWhat evidence would change the conclusion?'};
}
function key(){return `lw-browser-demo-v1:${project.id}`;}
function load(){
  state=seed();
  try{const stored=JSON.parse(localStorage.getItem(key()));if(stored?.version===1&&Object.keys(state).every(k=>!Array.isArray(state[k])||Array.isArray(stored[k])))state={...state,...stored};}catch{}
}
function persist(){try{localStorage.setItem(key(),JSON.stringify(state));}catch{notify('Browser storage is unavailable or full. This session still works, but changes may not survive a reload.');}}
function audit(message){state.audit.unshift({time:new Date().toISOString(),message});state.audit=state.audit.slice(0,80);}
function limit(rows){if(rows.length>=100)throw Error('This demo holds up to 100 records. Reset it to start again.');}
function text(value,label='Name'){const s=String(value??'').trim();if(!s)throw Error(`Enter ${label.toLowerCase()}.`);return s.slice(0,3000);}
function metric(label,value,note=''){return `<div class="metric"><span>${esc(label)}</span><strong>${esc(value)}</strong>${note?`<small>${esc(note)}</small>`:''}</div>`;}
function metrics(){
  let m=[];
  switch(config.mode){
    case 'commerce':m=[['Products',state.products.length],['Units in stock',state.products.reduce((n,p)=>n+p.stock,0)],['Sample revenue',currency(state.sales.reduce((n,s)=>n+s.total,0))],['Completed sales',state.sales.length]];break;
    case 'queue':m=[['Waiting',state.queue.filter(p=>p.status==='Waiting').length],['Serving',state.queue.find(p=>p.status==='Serving')?.token||'—'],['Completed',state.queue.filter(p=>p.status==='Completed').length],['Next token',state.nextToken]];break;
    case 'education':m=[['Students',state.students.length],['Courses',state.courses.length],['Present',state.students.filter(s=>s.present).length],['Sample fees collected',currency(state.students.reduce((n,s)=>n+s.paid,0))]];break;
    case 'registry':m=[['People',state.people.length],['Forms',state.forms.length],['Linked records',state.people.filter(p=>p.form).length],['Locations',new Set(state.people.map(p=>p.location)).size]];break;
    case 'orders':m=[['Orders',state.orders.length],['Queued',state.orders.filter(o=>o.status==='Queued').length],['Processing',state.orders.filter(o=>o.status==='Processing').length],['Completed',state.orders.filter(o=>o.status==='Completed').length]];break;
    case 'reports':m=[['Reports',state.reports.length],['Active',state.reports.filter(r=>r.status==='Active').length],['Inactive',state.reports.filter(r=>r.status!=='Active').length],['Sample ID','DEMO-001']];break;
    case 'journal':m=[['Published entries',state.posts.length],['Categories',new Set(state.posts.map(p=>p.category)).size],['Words',state.posts.reduce((n,p)=>n+p.content.split(/\s+/).length,0)],['Pinned thought',state.thought?'Set':'Empty']];break;
    case 'gold':m=[['Sample bills',state.bills.length],['Customers',state.customers.length],['Net gold weight',`${state.bills.reduce((n,b)=>n+b.net,0).toFixed(3)} g`],['Sample bill total',currency(state.bills.reduce((n,b)=>n+b.total,0))]];break;
    case 'control':m=config.variant==='titan'?[['Desired resources',state.resources.length],['Reconciled in model',state.resources.filter(r=>r.status==='Reconciled').length],['Model replicas',state.resources.reduce((n,r)=>n+r.replicas,0)],['Audit events',state.audit.length]]:[['Sample incidents',state.incidents.length],['Resolved in model',state.incidents.filter(i=>i.status==='Resolved').length],['Approval gate','Required'],['Audit events',state.audit.length]];break;
    case 'infra':m=[['Service',state.spec.name],['Desired replicas',state.spec.replicas],['Port',state.spec.port],['Preflight checks',`${state.preflight.length}/4`]];break;
    case 'research':m=[['Ideas',state.tasks.filter(t=>t.status==='Ideas').length],['In progress',state.tasks.filter(t=>t.status==='In progress').length],['Completed notes',state.tasks.filter(t=>t.status==='Done').length],['Implementation','Not supplied']];break;
  }
  $('#metrics').innerHTML=m.map(([a,b])=>metric(a,b)).join('');
}
function productChoices(){return state.products.map(p=>({value:p.id,label:`${p.name} · ${currency(p.price)}`}));}
function commerceView(){
  if(tab==='Inventory')return split(panel('Product inventory',table(['Product','Price','Stock','Action'],state.products.filter(p=>p.name.toLowerCase().includes(search)).map(p=>[esc(p.name),currency(p.price),String(p.stock),action('Add to cart','cart-add',p.id)]))),panel('Add a sample product',form('product',input('Product name','name','','text','maxlength="80"')+input('Price (₹)','price','100','number','min="0.01" step="0.01"')+input('Opening stock','stock','10','number','min="1" max="1000"'),'Add product')));
  if(tab==='Checkout')return split(panel('Sample checkout',table(['Product','Price','Action'],state.products.map(p=>[esc(p.name),currency(p.price),action('Add to cart','cart-add',p.id)]))),panel('Cart',table(['Product','Qty','Line total',''],state.cart.map(i=>{const p=state.products.find(p=>p.id===i.id);return [esc(p?.name),String(i.qty),currency((p?.price||0)*i.qty),action('Remove','cart-remove',i.id)];}))+`<div class="total"><span>Total</span><strong>${currency(state.cart.reduce((n,i)=>n+(state.products.find(p=>p.id===i.id)?.price||0)*i.qty,0))}</strong></div>${action('Complete sample sale','checkout','','primary')}`));
  if(tab==='Purchases')return split(panel('Record a stock purchase',form('purchase',select('Product','product',productChoices())+input('Quantity','qty',5,'number','min="1" max="1000"')+input('Unit cost (₹)','cost',400,'number','min="0.01" step="0.01"'),'Receive sample stock')),panel('Purchase ledger',table(['Product','Qty','Cost'],state.purchases.map(p=>[esc(p.name),String(p.qty),currency(p.total)]))));
  return panel('Sales ledger',table(['Receipt','Items','Total',''],state.sales.map((s,i)=>[esc(s.number),s.items.map(p=>`${esc(p.name)} × ${p.qty}`).join('<br>'),currency(s.total),action('View receipt','receipt',s.id)]))+ (state.receipt?receiptView(state.sales.find(s=>s.id===state.receipt)):''));
}
function receiptView(s){if(!s)return '';return `<div class="receipt"><h3>${esc(project.name)} · Sample receipt</h3><p>${esc(s.number)} · Fictional transaction. No payment was taken.</p>${table(['Item','Qty','Total'],s.items.map(p=>[esc(p.name),String(p.qty),currency(p.total)]))}<div class="total"><span>Total</span><strong>${currency(s.total)}</strong></div></div>`;}
function queueView(){
  if(tab==='Book a token')return split(panel('Join the sample queue',form('token',input('Fictional patient name','name','','text','maxlength="80"'),'Book sample token'),'Use a fictional name. No clinic receives this information.'),panel('Latest token',state.queue.length?`<div class="ticket"><small>QUEUECARE · SAMPLE TOKEN</small><strong>${state.queue.at(-1).token}</strong><span>${esc(state.queue.at(-1).name)}</span><p>${esc(state.queue.at(-1).status)}</p></div>`:'<div class="empty">Book a token to begin.</div>'));
  const items=state.queue.filter(p=>tab==='History'?p.status==='Completed':p.status!=='Completed');
  return panel(tab==='History'?'Completed sample visits':'Doctor’s queue',`<div class="toolbar">${action('Call next token','call-next','','primary')}${action('Complete current visit','complete-token')}</div><div style="height:20px"></div>${table(['Token','Patient','Status'],items.map(p=>[String(p.token),esc(p.name),pill(p.status,p.status==='Waiting')]))}`);
}
function educationView(){
  if(tab==='Courses')return split(panel('Course catalog',table(['Course','Sample fee'],state.courses.map(c=>[esc(c.name),currency(c.fee)]))),panel('Add a course',form('course',input('Course name','name','','text','maxlength="80"')+input('Sample fee (₹)','fee',3000,'number','min="1" step="0.01"'),'Add course')));
  if(tab==='Attendance & fees')return panel('Attendance and sample payments',table(['Student','Course','Attendance','Fees paid','Actions'],state.students.map(s=>[esc(s.name),esc(state.courses.find(c=>c.id===s.course)?.name),pill(s.present?'Present':'Not marked',!s.present),currency(s.paid),`<div class="actions">${action(s.present?'Mark absent':'Mark present','attendance',s.id)}${action('Add ₹500 sample fee','fee',s.id)}</div>`])));
  return split(panel('Student directory',table(['Student','Enrolled course','Fee balance'],state.students.map(s=>[esc(s.name),esc(state.courses.find(c=>c.id===s.course)?.name),currency(Math.max(0,(state.courses.find(c=>c.id===s.course)?.fee||0)-s.paid))]))),panel('Enroll a sample student',form('student',input('Student name','name','','text','maxlength="80"')+select('Course','course',state.courses.map(c=>({value:c.id,label:c.name}))),'Enroll student')));
}
function registryView(){
  if(tab==='Forms')return split(panel('Form definitions',state.forms.map(f=>`<div class="list-item"><div><strong>${esc(f.name)}</strong><small>${f.fields.map(esc).join(' · ')}</small></div>${pill(`${f.fields.length} fields`)}</div>`).join('')),panel('Create a form',form('form-definition',input('Form name','name','','text','maxlength="80"')+textArea('Fields, one per line','fields','Full name\nLocation\nHousehold size'),'Save form')));
  return split(panel('Linked person registry',table(['Person','Location','Linked form','Note'],state.people.map(p=>[esc(p.name),esc(p.location),esc(state.forms.find(f=>f.id===p.form)?.name),esc(p.note)]))),panel('Create a fictional record',form('person',input('Full name','name','','text','maxlength="80"')+input('Location','location','Demo North','text','maxlength="80"')+select('Linked form','form',state.forms.map(f=>({value:f.id,label:f.name})))+textArea('Record note','note','Fictional sample record'),'Save linked record')));
}
function ordersView(){
  if(tab==='Create order')return split(panel('Place a sample order',form('order',select('Product','product',productChoices())+input('Quantity','qty',1,'number','min="1" max="100"'),'Queue order')),panel('The order path','<div class="flow"><span>1 · Browser request</span><span>2 · Local queue</span><span>3 · Browser worker</span><span>4 · Completed</span></div><p>This edition processes a queue on your device. The original project uses FastAPI, PostgreSQL and Redis.</p>'));
  return panel('Order pipeline',`<div class="toolbar">${action(workerRunning?'Worker running…':'Process queued orders','process-orders','','primary')}</div><div style="height:20px"></div>${table(['Order','Product','Qty','Value','Status'],state.orders.map(o=>[esc(o.number),esc(o.name),String(o.qty),currency(o.total),pill(o.status,o.status==='Queued')]))}`);
}
function reportsView(){
  if(tab==='Verify report')return panel('Verify a sample report',form('verify-report',input('Sample report number','number',state.reportQuery||'DEMO-001','text','maxlength="50"'),'Look up report')+(state.reportResult?`<div class="receipt"><h3>GTSC · Portfolio sample report</h3><p>Sample report only. This is not a gemstone certification.</p>${table(['Property','Value'],Object.entries(state.reportResult).map(([k,v])=>[esc(k),esc(v)]))}</div>`:state.reportMissing?'<p class="error">No report with that number exists in this browser demo.</p>':''));
  if(tab==='Report maker')return panel('Create a sample gemstone report',form('report',input('Report number','number',`DEMO-${String(state.reports.length+1).padStart(3,'0')}`,'text','maxlength="50"')+input('Report date','date','2026-01-15','date')+input('Species','species','Corundum','text','maxlength="80"')+input('Variety','variety','Ruby','text','maxlength="80"')+input('Weight','weight','2.15 ct','text','maxlength="40"')+input('Cut','cut','Oval','text','maxlength="40"')+input('Color','color','Red','text','maxlength="40"'),'Save sample report'));
  return panel('Report register',table(['Report','Species / variety','Weight','Status','Action'],state.reports.map(r=>[esc(r.id),`${esc(r.species)} / ${esc(r.variety)}`,esc(r.weight),pill(r.status,r.status!=='Active'),action(r.status==='Active'?'Deactivate':'Activate','report-status',r.id)])));
}
function journalView(){
  if(tab==='Writer’s desk')return split(panel('Publish a sample entry',form('post',input('Entry title','title','','text','maxlength="120"')+select('Category','category',['Story','Poetry','Thoughts','Musings'])+textArea('Your words','content'),'Publish entry')),panel('Pinned thought',form('thought',textArea('Daily thought','thought',state.thought),'Update thought')+table(['Entry',''],state.posts.map(p=>[esc(p.title),action('Remove from this demo','post-delete',p.id,'danger')]))));
  const p=state.posts.find(p=>p.id===readPost);
  return panel('The reading room',`<p>${esc(state.thought)}</p>${p?`<article class="journal-article"><h3>${esc(p.title)}</h3><p>${esc(p.category)} · ${esc(p.date)}</p><div>${esc(p.content)}</div></article><div style="margin-top:20px">${action('Back to all entries','post-close')}</div>`:`<div class="item-list">${state.posts.map(p=>`<article class="list-item"><div><strong>${esc(p.title)}</strong><small>${esc(p.category)} · ${esc(p.content.slice(0,100))}…</small></div>${action('Read entry','post-read',p.id)}</article>`).join('')||'<div class="empty">Open the Writer’s desk and publish an entry.</div>'}</div>`}`);
}
function goldView(){
  if(tab==='Customers')return split(panel('Sample customer records',table(['Name','City'],state.customers.map(c=>[esc(c.name),esc(c.city)]))),panel('Add a fictional customer',form('customer',input('Fictional customer name','name','','text','maxlength="80"')+input('City','city','Delhi','text','maxlength="80"'),'Add customer')));
  if(tab==='New bill')return panel('Create a sample gold-office bill',form('gold-bill',select('Customer','customer',state.customers.map(c=>({value:c.id,label:c.name})))+input('Item type','item','Ring','text','maxlength="60"')+input('Gross weight (g)','gross',10,'number','min="0.001" step="0.001"')+input('Deduction weight (g)','deduction',0.5,'number','min="0" step="0.001"')+input('Purity (%)','purity',91.6,'number','min="1" max="100" step="0.1"')+input('Sample rate per pure gram (₹)','rate',5000,'number','min="1" step="0.01"'),'Calculate and save sample bill'),'The rate is fictional. No purchase, valuation advice or payment takes place.');
  return panel('Sample bill register',table(['Bill','Customer','Item','Net weight','Calculated total'],state.bills.map(b=>[esc(b.number),esc(state.customers.find(c=>c.id===b.customer)?.name),esc(b.item),`${b.net.toFixed(3)} g`,currency(b.total)]))+(state.bills.length?`<div class="receipt"><h3>Sample calculation</h3><p>Net weight × purity ÷ 100 × sample rate</p><strong>${state.bills.at(-1).net} g × ${state.bills.at(-1).purity}% × ${currency(state.bills.at(-1).rate)} = ${currency(state.bills.at(-1).total)}</strong></div>`:''));
}
function auditView(){return panel('Browser audit trail',state.audit.length?`<div class="item-list">${state.audit.map(a=>`<div class="audit">${esc(a.time)}<br>${esc(a.message)}</div>`).join('')}</div>`:'<div class="empty">Create a resource or run a policy simulation to leave an audit event.</div>');}
function controlView(){
  if(tab==='Audit trail')return auditView();
  if(config.variant==='titan'){
    if(tab==='Create resource')return panel('Declare a desired resource',form('resource',input('Service name','name','new-api','text','maxlength="40"')+input('Container port','port',8080,'number','min="1" max="65535"')+input('Desired replicas','replicas',2,'number','min="1" max="10"'),'Save desired resource'),'The reconciliation exercise changes only the browser model.');
    return panel('Developer control plane',`<div class="toolbar">${action('Reconcile browser model','reconcile','','primary')}</div><div style="height:20px"></div>${table(['Resource','Port','Desired replicas','Model state'],state.resources.map(r=>[esc(r.name),String(r.port),String(r.replicas),pill(r.status,r.status==='Desired')]))}`);
  }
  if(tab==='Recovery actions')return split(panel('Policy-gated recovery exercise',form('recovery',select('Sample incident','incident',state.incidents.map(i=>({value:i.id,label:`${i.id} · ${i.name}`})))+select('Proposed action','action',['Restart service','Roll back release','Scale replicas','Inspect evidence']),'Run browser simulation','<div class="checklist"><label><input type="checkbox" name="approved">Operator approval recorded for this simulation</label></div>')),panel('Decision evidence',state.decision?`<p>${pill(state.decision.allowed?'Allowed in model':'Blocked',!state.decision.allowed)}</p><p>${esc(state.decision.reason)}</p><pre>${esc(state.decision.evidence)}</pre>`:'<p>Try a recovery action with and without the approval checkbox. The policy must block unapproved changes.</p>'));
  return panel('Sample incident evidence',table(['Incident','Service','Severity','Model state'],state.incidents.map(i=>[esc(i.id)+'<br>'+esc(i.name),esc(i.service),pill(i.severity),pill(i.status,i.status!=='Resolved')]))+'<p>These incidents are fictional. The original project correlates evidence and verifies recovery in its Python control plane.</p>');
}
function generatedFiles(){
  const {name,port,replicas}=state.spec;
  const deployment=`apiVersion: apps/v1\nkind: Deployment\nmetadata:\n  name: ${name}\nspec:\n  replicas: ${replicas}\n  selector:\n    matchLabels: { app: ${name} }\n  template:\n    metadata:\n      labels: { app: ${name} }\n    spec:\n      containers:\n        - name: ${name}\n          image: ${name}:demo\n          ports:\n            - containerPort: ${port}\n`;
  const compose=`services:\n  ${name}:\n    image: ${name}:demo\n    ports:\n      - "${port}:${port}"\n    restart: unless-stopped\n    healthcheck:\n      test: ["CMD", "wget", "-qO-", "http://localhost:${port}/health"]\n      interval: 30s\n`;
  const workflow=`name: Review ${name}\non: [push, pull_request]\njobs:\n  test:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v4\n      - run: echo "Add your project's tests here"\n# Preview only. No repository or infrastructure is changed.\n`;
  const preflight=`# Review-only preflight for ${name}\n# These commands are generated text and are never executed here.\nprintf 'Check disk space\\n'\ndf -h\nprintf 'Check Docker version\\n'\ndocker --version\nprintf 'Review listener ports\\n'\nss -lnt\n`;
  const security=`# Review-only server configuration checklist\n# Inspect and adapt on a test host before applying anything.\nservice: ${name}\nssh:\n  key_authentication: required\n  password_login: review_before_disabling\nfirewall:\n  application_port: ${port}\nbackups:\n  restore_test: required\nmonitoring:\n  health_endpoint: /health\n`;
  if(config.variant==='ubuntu')return {'preflight.sh':preflight,'compose.yaml':compose};
  if(config.variant==='secure')return {'server-review.yaml':security,'preflight.sh':preflight};
  if(config.variant==='toolkit')return {'compose.yaml':compose,'preflight.sh':preflight,'workflow.yaml':workflow};
  if(config.variant==='gitops')return {'deployment.yaml':deployment,'workflow.yaml':workflow};
  if(config.variant==='astra')return {'deployment.yaml':deployment,'compose.yaml':compose,'workflow.yaml':workflow};
  return {'compose.yaml':compose,'deployment.yaml':deployment};
}
function infraView(){
  if(tab==='Source walkthrough')return panel('Original project source',`<p>Read the supplied scripts and configuration alongside this interactive exercise.</p>${config.sourceUrl?`<a href="${esc(config.sourceUrl)}">Open the original source walkthrough ↗</a>`:`<p>The full project source is in its private repository. This browser exercise does not claim a provisioned server or cluster.</p>`}`);
  if(tab==='Preflight')return split(panel('Review the deployment prerequisites',`<form data-form="preflight"><div class="checklist">${['Target is an isolated test environment','Runtime and dependencies reviewed','Backup and rollback plan reviewed','Health checks and resource limits reviewed'].map((x,i)=>`<label><input type="checkbox" name="check${i}" ${state.preflight.includes(i)?'checked':''}>${x}</label>`).join('')}</div><button class="primary" type="submit">Evaluate readiness</button></form>`),panel('Readiness result',`<p>${state.preflight.length===4?pill('Checklist ready'):pill(`${4-state.preflight.length} checks still needed`,true)}</p><p>These are your checklist selections, not checks against a real machine.</p><pre>${esc(state.infraDecision||'Choose the reviewed prerequisites, then evaluate readiness.')}</pre>`));
  const files=generatedFiles();
  return split(panel(config.variant==='gitops'?'Desired-state editor':'Configuration workbench',form('spec',input('Service name','name',state.spec.name,'text','maxlength="40"')+input('Application port','port',state.spec.port,'number','min="1" max="65535"')+input('Replicas','replicas',state.spec.replicas,'number','min="1" max="10"'),'Generate configuration')+`<div class="code-actions">${action('Download generated files','download-config')}${config.variant==='gitops'?action('Preview model reconciliation','infra-reconcile'):''}</div>${state.modelNote?`<p>${esc(state.modelNote)}</p>`:''}`),panel('Generated configuration',Object.entries(files).map(([name,code])=>`<h3>${esc(name)}</h3><pre>${esc(code)}</pre>`).join(''),'A starting point to inspect and adapt. Nothing is executed or deployed.'));
}
function researchView(){
  if(tab==='Experiment notes')return panel('Define what the experiment should prove',form('notes',textArea('Research notes','notes',state.notes),'Save notes'),'The original transfer contains no implementation. This is a portfolio planning workspace.');
  return panel('Research planning board',form('task',input('Research task','name','','text','maxlength="120"'),'Add idea')+`<div style="height:24px"></div><div class="board">${['Ideas','In progress','Done'].map(status=>`<section><h3>${status}</h3><div class="item-list">${state.tasks.filter(t=>t.status===status).map(t=>`<div class="list-item"><strong>${esc(t.name)}</strong>${status==='Done'?action('Move to ideas','task-next',t.id):action(status==='Ideas'?'Start task':'Mark done','task-next',t.id)}</div>`).join('')||'<div class="empty">No tasks.</div>'}</div></section>`).join('')}</div>`);
}
const views={commerce:commerceView,queue:queueView,education:educationView,registry:registryView,orders:ordersView,reports:reportsView,journal:journalView,gold:goldView,control:controlView,infra:infraView,research:researchView};
function render(){
  $('#workspace-title').textContent=tab;
  $('#tabs').innerHTML=config.tabs.map(t=>`<button type="button" data-action="tab" data-value="${esc(t)}" ${t===tab?'aria-current="page"':''}>${esc(t)}</button>`).join('');
  metrics();$('#view').innerHTML=views[config.mode]();$('#view').className='fade-in';tour?.refresh();
}
function download(name,value){
  const url=URL.createObjectURL(new Blob([value],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
async function processOrders(){
  if(workerRunning)return;const pending=state.orders.filter(o=>['Queued','Processing'].includes(o.status));if(!pending.length)throw Error('Create an order before running the browser worker.');
  const generation=workerGeneration;workerRunning=true;render();
  for(const o of pending){o.status='Processing';persist();render();await new Promise(resolve=>setTimeout(resolve,900));if(generation!==workerGeneration)return;if(!state.orders.includes(o))break;o.status='Completed';persist();render();}
  workerRunning=false;render();notify('The browser worker completed the sample queue.');
}
function onAction(key,value){
  switch(key){
    case 'tab':tab=value;search='';render();return;
    case 'cart-add':{const p=state.products.find(p=>p.id===value);if(!p||p.stock<1)throw Error('This sample product is out of stock.');let row=state.cart.find(i=>i.id===value);if((row?.qty||0)>=p.stock)throw Error('The cart already contains all remaining stock.');if(row)row.qty++;else state.cart.push({id:value,qty:1});notify('Added to the sample cart. Open Checkout to complete the sale.');break;}
    case 'cart-remove':state.cart=state.cart.filter(p=>p.id!==value);break;
    case 'checkout':{const sale=checkout(state.products,state.cart);limit(state.sales);state.products=sale.products;state.sales.unshift({...sale,products:undefined,id:id(),number:`SALE-${String(state.sales.length+1).padStart(3,'0')}`});state.cart=[];tab='Sales ledger';notify('Sample sale saved. Stock and revenue updated. No payment was taken.');break;}
    case 'receipt':state.receipt=value;break;
    case 'call-next':{if(state.queue.some(p=>p.status==='Serving'))throw Error('Complete the current visit before calling the next token.');const p=state.queue.find(p=>p.status==='Waiting');if(!p)throw Error('The sample queue is empty.');p.status='Serving';notify(`Now serving sample token ${p.token}.`);break;}
    case 'complete-token':{const p=state.queue.find(p=>p.status==='Serving');if(!p)throw Error('Call a waiting token first.');p.status='Completed';notify('Sample visit completed.');break;}
    case 'attendance':{const s=state.students.find(s=>s.id===value);s.present=!s.present;notify('Attendance updated.');break;}
    case 'fee':{const s=state.students.find(s=>s.id===value),fee=state.courses.find(c=>c.id===s.course)?.fee||0;if(s.paid>=fee)throw Error('This sample student’s fees are already paid.');s.paid=moneyValue(Math.min(fee,s.paid+500));notify('Sample fee ledger updated. No money was collected.');break;}
    case 'process-orders':processOrders().catch(e=>notify(e.message));tour?.observeAction(key);return;
    case 'report-status':{const r=state.reports.find(r=>r.id===value);r.status=r.status==='Active'?'Inactive':'Active';state.reportResult=null;notify('Sample report status changed.');break;}
    case 'post-read':readPost=value;break;
    case 'post-close':readPost=null;break;
    case 'post-delete':state.posts=state.posts.filter(p=>p.id!==value);notify('Entry removed from this browser demo.');break;
    case 'reconcile':state.resources.forEach(r=>r.status='Reconciled');audit(`Reconciled ${state.resources.length} resources in the browser model. No cloud operations performed.`);notify('Desired resources reconciled in the browser model.');break;
    case 'download-config':download(`${project.id}-generated-config.json`,JSON.stringify(generatedFiles(),null,2));tour?.observeAction(key);return;
    case 'infra-reconcile':{const old=state.modelReplicas??0;state.modelReplicas=state.spec.replicas;state.modelNote=`Browser model diff: ${old} → ${state.spec.replicas} replicas. No cluster was contacted.`;notify('Desired state applied to the browser model.');break;}
    case 'task-next':{const task=state.tasks.find(t=>t.id===value);task.status={'Ideas':'In progress','In progress':'Done','Done':'Ideas'}[task.status];break;}
    default:return;
  }
  tour?.observeAction(key);persist();render();
}
function onForm(key,d){
  switch(key){
    case 'product':limit(state.products);state.products.push({id:id(),name:text(d.name,'Product name').slice(0,80),price:moneyValue(positive(d.price,'Price')),stock:positive(d.stock,'Opening stock',true)});notify('Sample product added.');break;
    case 'purchase':{const p=state.products.find(p=>p.id===d.product),qty=positive(d.qty,'Quantity',true),cost=positive(d.cost,'Unit cost');limit(state.purchases);p.stock+=qty;state.purchases.unshift({name:p.name,qty,total:moneyValue(qty*cost)});notify('Stock received and sample purchase recorded.');break;}
    case 'token':limit(state.queue);state.queue.push(bookToken(state.queue,d.name,state.nextToken));state.nextToken++;notify('Sample token booked.');break;
    case 'course':limit(state.courses);state.courses.push({id:id(),name:text(d.name,'Course name').slice(0,80),fee:moneyValue(positive(d.fee,'Fee'))});notify('Course added.');break;
    case 'student':if(!state.courses.some(c=>c.id===d.course))throw Error('Choose an existing course.');limit(state.students);state.students.push({id:id(),name:text(d.name,'Student name').slice(0,80),course:d.course,paid:0,present:false});notify('Sample student enrolled.');break;
    case 'form-definition':{limit(state.forms);const fields=text(d.fields,'Form fields').split('\n').map(f=>f.trim()).filter(Boolean).slice(0,12);state.forms.push({id:id(),name:text(d.name,'Form name').slice(0,80),fields});notify('Form definition saved.');break;}
    case 'person':if(!state.forms.some(f=>f.id===d.form))throw Error('Choose an existing form.');limit(state.people);state.people.push({id:id(),name:text(d.name,'Full name').slice(0,80),location:text(d.location,'Location').slice(0,80),form:d.form,note:text(d.note,'Record note')});notify('Fictional person linked to the form.');break;
    case 'order':{const p=state.products.find(p=>p.id===d.product),qty=positive(d.qty,'Quantity',true);if(qty>p.stock)throw Error('Not enough sample stock for this order.');limit(state.orders);p.stock-=qty;state.orders.push({id:id(),number:`ORDER-${state.orders.length+1}`,name:p.name,qty,total:moneyValue(qty*p.price),status:'Queued'});tab='Order pipeline';notify('Order queued. Run the browser worker to process it.');break;}
    case 'verify-report':{state.reportQuery=text(d.number,'Report number').slice(0,50);state.reportResult=state.reports.find(r=>r.id.toLowerCase()===state.reportQuery.toLowerCase())||null;state.reportMissing=!state.reportResult;notify(state.reportResult?'Sample report found.':'Sample report not found.');break;}
    case 'report':{const number=text(d.number,'Report number').slice(0,50);if(state.reports.some(r=>r.id.toLowerCase()===number.toLowerCase()))throw Error('That report number already exists.');limit(state.reports);state.reports.push({id:number,date:d.date,species:text(d.species,'Species'),variety:text(d.variety,'Variety'),weight:text(d.weight,'Weight'),cut:text(d.cut,'Cut'),color:text(d.color,'Color'),status:'Active'});tab='Report register';notify('Sample report saved and available for lookup.');break;}
    case 'post':limit(state.posts);state.posts.unshift({id:id(),title:text(d.title,'Entry title').slice(0,120),category:d.category,content:text(d.content,'Entry content'),date:new Date().toISOString().slice(0,10)});notify('Entry published in this browser’s reading room.');break;
    case 'thought':state.thought=text(d.thought,'Daily thought');notify('Pinned thought updated.');break;
    case 'customer':limit(state.customers);state.customers.push({id:id(),name:text(d.name,'Customer name').slice(0,80),city:text(d.city,'City').slice(0,80)});notify('Fictional customer added.');break;
    case 'gold-bill':{if(!state.customers.some(c=>c.id===d.customer))throw Error('Choose an existing customer.');const calculation=goldReceipt(d.gross,d.deduction,d.purity,d.rate);limit(state.bills);state.bills.push({...calculation,id:id(),number:`BILL-${state.bills.length+1}`,customer:d.customer,item:text(d.item,'Item type')});tab='Bill register';notify('Sample bill calculated and saved. No payment was made.');break;}
    case 'resource':{const spec=serviceSpec(d.name,d.port,d.replicas);if(state.resources.some(r=>r.name===spec.name))throw Error('That desired resource already exists.');limit(state.resources);state.resources.push({...spec,id:id(),status:'Desired'});audit(`Desired resource ${spec.name}, ${spec.replicas} replicas, created in browser model.`);tab='Resources';notify('Desired resource saved. Reconcile it to update the model.');break;}
    case 'recovery':{const incident=state.incidents.find(i=>i.id===d.incident);if(!incident)throw Error('Choose a sample incident.');const decision=policyDecision(d.action,Boolean(d.approved));state.decision={...decision,evidence:`Incident: ${incident.id}\nService: ${incident.service}\nAction: ${d.action}\nApproval: ${d.approved?'recorded':'missing'}\nExecution target: browser model only`};if(decision.allowed&&d.action!=='Inspect evidence')incident.status='Resolved';audit(`${incident.id}: ${d.action} — ${decision.allowed?'allowed in browser model':'blocked by approval gate'}.`);notify(decision.reason);break;}
    case 'spec':state.spec=serviceSpec(d.name,d.port,d.replicas);state.modelNote='';notify('Configuration generated. Nothing was deployed.');break;
    case 'preflight':state.preflight=[0,1,2,3].filter(i=>d[`check${i}`]);state.infraDecision=state.preflight.length===4?'All four review selections are complete. Inspect the generated configuration before using it on a test host.':`Blocked by ${4-state.preflight.length} unchecked prerequisites. Review those items before proceeding.`;notify('Readiness checklist evaluated.');break;
    case 'task':limit(state.tasks);state.tasks.push({id:id(),name:text(d.name,'Research task').slice(0,120),status:'Ideas'});notify('Research idea added.');break;
    case 'notes':state.notes=text(d.notes,'Research notes');notify('Experiment notes saved in this browser.');break;
    default:return;
  }
  tour?.observeForm(key);persist();render();
}
async function initialize(){
  const projectId=new URLSearchParams(location.search).get('project');
  const [catalog,configs]=await Promise.all([fetch('/data/projects.json?v=20261011-16').then(r=>{if(!r.ok)throw Error('Project catalog unavailable.');return r.json();}),fetch('/demos/browser/config.json?v=20261011-16').then(r=>{if(!r.ok)throw Error('Demo configuration unavailable.');return r.json();})]);
  project=catalog.find(p=>p.id===projectId);config=configs[projectId];if(!project||!config)throw Error('Choose an interactive project from the collection.');
  document.title=`${project.name} · Interactive browser demo`;
  document.documentElement.style.setProperty('--accent',config.color);document.documentElement.style.setProperty('--accent-rgb',config.rgb);
  $('#project-name').textContent=project.name;$('#project-mark').textContent=config.mark;$('#project-description').textContent=config.intro;
  $('#scope-note').textContent=config.scope;$('#project-explanation').textContent=project.explanation;$('#workspace-kicker').textContent=config.kicker;
  $('#custom-link').href='/contact/?intent=custom-software&project='+encodeURIComponent(project.id)+'#contact';
  if(project.id!=='research-workbench'){$('#buy-link').hidden=false;$('#buy-link').href='/contact/?intent=buy-software&project='+encodeURIComponent(project.id)+'#contact';}
  if(project.galleryUrl){$('#gallery-link').hidden=false;$('#gallery-link').href=project.galleryUrl;$('#gallery-link').textContent=project.galleryLabel+' ↗';}
  if(config.sourceUrl){$('#source-link').hidden=false;$('#source-link').href=config.sourceUrl;}
  if(['localhost','127.0.0.1','::1'].includes(location.hostname)&&project.localDemoUrl&&project.kind==='application'){$('#local-link').hidden=false;$('#local-link').href=project.localDemoUrl;}
  load();tab=config.tabs[0];render();tour=createTour({project,config,getState:()=>state,setTab:next=>{tab=next;render();}});
  $('#view').addEventListener('submit',event=>{event.preventDefault();const f=event.target.closest('form[data-form]');if(!f)return;try{onForm(f.dataset.form,Object.fromEntries(new FormData(f)));}catch(error){notify(error.message);}});
  document.addEventListener('click',event=>{const b=event.target.closest('[data-action]');if(!b)return;try{onAction(b.dataset.action,b.dataset.value);}catch(error){notify(error.message);}});
  $('#export-data').addEventListener('click',()=>download(`${project.id}-sample-data.json`,JSON.stringify({project:project.name,edition:'Browser demo — fictional data',data:state},null,2)));
  $('#reset-data').addEventListener('click',()=>$('#reset-dialog').showModal());$('#cancel-reset').addEventListener('click',()=>$('#reset-dialog').close());
  $('#confirm-reset').addEventListener('click',()=>{workerGeneration++;state=seed();readPost=null;workerRunning=false;persist();$('#reset-dialog').close();render();tour?.reset();notify('This project’s sample data was reset. Other demos were kept.');});
}
initialize().catch(error=>{$('#project-name').textContent='Choose a project';$('#workspace-title').textContent='The demo could not open';$('#scope-note').textContent=error.message;$('#view').innerHTML='<a href="/projects.html">Return to the project collection →</a>';});
