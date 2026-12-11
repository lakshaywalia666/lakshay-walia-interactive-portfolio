import { validate, accessPolicy, dnsRules } from './policy.js';
import { platforms, environments } from './platforms.js';
import { deviceExport, enrollmentGuide } from './device-exports.js';

const storageKey = 'portfolio.shield.workspace.v1';
const policy = {
  resources: [
    {id:'handbook', name:'Team handbook', host:'handbook.studio.example', port:443},
    {id:'metrics', name:'Metrics dashboard', host:'metrics.studio.example', port:8443},
  ],
  groups: [
    {id:'staff', name:'Studio staff', resources:['handbook']},
    {id:'operations', name:'Operations', resources:['handbook','metrics']},
  ],
  devices: [
    {id:'studio-mac', name:'Studio laptop', platform:'macos', environment:'local', group:'staff', enabled:true, sites:['handbook.studio.example']},
    {id:'metrics-worker', name:'Metrics worker', platform:'docker', environment:'vm', group:'operations', enabled:true},
    {id:'spare-tablet', name:'Spare tablet', platform:'android', environment:'local', group:'staff', enabled:false},
  ],
  blocked: ['ads.example','trackers.example'],
};

function fresh() {
  return {revision:1, policy:structuredClone(policy), events:[
    {at:new Date().toISOString(),message:'Loaded sample devices, groups and private resources'},
  ]};
}
function load() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey));
    if (saved && Number.isSafeInteger(saved.revision) && Array.isArray(saved.events)) {
      validate(saved.policy);
      return saved;
    }
  } catch {}
  return fresh();
}
let current = load();
function commit(next) {
  sessionStorage.setItem(storageKey,JSON.stringify(next));
  current = next;
}
export function snapshot() {
  return {...structuredClone(current),platforms,environments};
}
export function savePolicy(next,revision) {
  validate(next);
  if (revision !== current.revision) throw new Error('Another edit was saved. Reopen this form.');
  const changes = Object.keys(next).filter(k => JSON.stringify(current.policy[k]) !== JSON.stringify(next[k]));
  if (!changes.length) return;
  const updated = revision+1;
  const entry = {at:new Date().toISOString(),message:'Saved revision '+updated+' · '+changes.join(', ')};
  commit({policy:next,revision:updated,events:[entry,...current.events].slice(0,100)});
}
export function resetWorkspace() { commit(fresh()); }
export function exportFile(path) {
  if (path==='access') return {name:'shield-access.json',text:JSON.stringify(accessPolicy(current.policy),null,2)+'\n'};
  if (path==='dns') return {name:'shield-dns.txt',text:dnsRules(current.policy).join('\n')+'\n'};
  const [kind,id] = path.split('/');
  if (kind==='guide') return enrollmentGuide(current.policy,id);
  if (kind==='profile') return deviceExport(current.policy,id);
  throw new Error('Unknown export');
}
