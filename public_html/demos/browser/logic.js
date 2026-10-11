export function positive(value, label = 'Value', integer = false) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0 || n > 1000000 || (integer && !Number.isInteger(n))) throw Error(`${label} must be ${integer ? 'a whole number' : 'a number'} greater than zero.`);
  return n;
}
export const moneyValue = n => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
export function checkout(products, cart) {
  if (!cart.length) throw Error('Add a product to the cart first.');
  const next = products.map(p => ({...p}));
  const items = cart.map(item => {
    const p = next.find(p => p.id === item.id);
    if (!p) throw Error('This product is no longer available.');
    const qty = positive(item.qty, 'Quantity', true);
    if (qty > p.stock) throw Error(`Only ${p.stock} ${p.name} remaining.`);
    p.stock -= qty;
    return {name:p.name, qty, price:p.price, total:moneyValue(qty*p.price)};
  });
  return {products:next, items, total:moneyValue(items.reduce((n,p)=>n+p.total,0))};
}
export function bookToken(queue, name, nextToken) {
  if (!String(name).trim()) throw Error('Enter a fictional patient name.');
  if (queue.filter(p=>p.status==='Waiting').length >= 50) throw Error('The sample queue is full. Complete a token first.');
  return {id:String(nextToken),name:String(name).trim().slice(0,80),token:nextToken,status:'Waiting'};
}
export function policyDecision(action, approved) {
  if (!['Restart service','Roll back release','Scale replicas','Inspect evidence'].includes(action)) throw Error('Choose a supported action.');
  if (action !== 'Inspect evidence' && !approved) return {allowed:false,reason:'Blocked: an operator approval is required before this simulation.'};
  return {allowed:true,reason:action==='Inspect evidence'?'Evidence review passed.':'Approval recorded. The browser model can apply this action.'};
}
export function goldReceipt(gross, deduction, purity, rate) {
  const g = positive(gross,'Gross weight'), d = Number(deduction), p = positive(purity,'Purity'), r = positive(rate,'Sample rate');
  if (!Number.isFinite(d) || d < 0 || d >= g) throw Error('Deduction must be non-negative and smaller than gross weight.');
  if (p > 100) throw Error('Purity cannot exceed 100%.');
  const net = Math.round((g-d)*1000)/1000;
  return {gross:g,deduction:d,purity:p,rate:r,net,total:moneyValue(net*p/100*r)};
}
export function serviceSpec(name, port, replicas) {
  name=String(name).trim();
  if (!/^[a-z][a-z0-9-]{1,38}[a-z0-9]$/.test(name)) throw Error('Use a 3–40 character lowercase service name with letters, numbers and hyphens.');
  port=positive(port,'Port',true);replicas=positive(replicas,'Replicas',true);
  if(port>65535||replicas>10)throw Error('Use a port up to 65535 and 1–10 replicas.');
  return {name,port,replicas};
}
