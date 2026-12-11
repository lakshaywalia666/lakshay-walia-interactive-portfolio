import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import * as views from '../sources/tallyport/views.mjs';

const base = '/projects/run/tallyport';
const merchant = {id:1, name:'Workshop Studio', role:'Sandbox merchant', profile:true};
const payee = {name:merchant.name};
const input = [];
for await (const chunk of process.stdin) input.push(chunk);
const request = JSON.parse(Buffer.concat(input));
const dir = mkdtempSync(join(tmpdir(),'tallyport-demo-'));
try {
  process.env.DATA_DIR = dir;
  if (request.state) {
    for (const name of ['ledger.sqlite','profile.key'])
      writeFileSync(join(dir,name),Buffer.from(request.state[name],'base64'),{mode:0o600});
  }
  const {db,run,one,all,token,seal} = await import('../sources/tallyport/store.mjs');
  const {event,review,paise,transaction,reject} = await import('../sources/tallyport/operations.mjs');
  function create(title,amount,ref) {
    const existing=one('SELECT id FROM payments WHERE merchant=1 AND ref=?',ref);
    if (existing) return existing.id;
    if (one('SELECT COUNT(*) AS n FROM payments').n>=100) reject('This sample ledger is full.',409);
    const id=token();
    run('INSERT INTO payments(id,merchant,ref,title,amount,profile,created,sandbox) VALUES(?,1,?,?,?,?,?,1)',
      id,ref,title,amount,seal(payee),Date.now());
    event(one('SELECT * FROM payments WHERE id=?',id),'order.created','Sandbox');
    return id;
  }
  function simulate(id,scenario) {
    const order=one('SELECT * FROM payments WHERE id=?',id);
    if (!['review','paid','rejected','reversed'].includes(scenario)) reject('Choose a payment scenario.');
    if (order.status==='open') {
      run("UPDATE payments SET status='review',utr=? WHERE id=?",'TEST-'+id,id);
      event({...order,status:'review'},'payment.claimed','Simulated');
    }
    if (scenario!=='review') review(1,id,scenario,'sandbox');
    else if (!['open','review'].includes(order.status)) reject('This payment has already been decided.',409);
  }
  if (!request.state) transaction(()=>{
    run('INSERT INTO merchants(id,email,hash,name) VALUES(1,?,?,?)','demo@example.invalid','',merchant.name);
    simulate(create('Studio booking',65000,'DEMO-1001'),'paid');
    simulate(create('Workshop admission',25000,'DEMO-1002'),'review');
    create('Design consultation',120000,'DEMO-1003');
  });
  const {path,method,form,query}=request;
  const redirect=location=>({status:303,location:base+location});
  function handle() {
    if (path==='/new' && method==='POST') {
      const title=String(form.title??'').trim();
      if (!title || title.length>100 || !/^[a-f0-9]{16}$/.test(form.ref)) reject('Check the order title and reference.');
      const id=transaction(()=>create(title,paise(form.amount),'DEMO-'+form.ref));
      return redirect('/pay/'+id);
    }
    const match=/^\/(pay|payment|receipt)\/([a-f0-9]{48})$/.exec(path);
    if (match) {
      const [,page,id]=match;
      const order=one('SELECT * FROM payments WHERE merchant=1 AND sandbox=1 AND id=?',id);
      if (!order) reject('Order not found in this workspace.',404);
      if (method==='POST') {
        if (page==='pay') transaction(()=>simulate(id,form.simulate));
        else if (page==='payment' && ['paid','rejected'].includes(form.decision))
          transaction(()=>review(1,id,form.decision,'sandbox'));
        else reject('Unknown action.',400);
        return redirect(path);
      }
      const hasReceipt=['paid','reversed'].includes(order.status);
      const receipt=hasReceipt ? '<a href="/receipt/'+id+'">View receipt</a> · ' : '';
      const returnLinks='<p>'+receipt+'<a href="/payment/'+id+'">Order details</a> · <a href="/">Merchant workspace</a></p>';
      if (page==='receipt') {
        if (!hasReceipt) reject('Confirm the payment to issue a receipt.',409);
        return views.receipt(order,payee).replace('</section>','<p><a href="/payment/'+id+'">Back to order</a></p></section>');
      }
      if (page==='payment') {
        const history=all('SELECT kind,created FROM history WHERE payment=? ORDER BY id',id);
        return views.detail(merchant,order,payee).replace('</main>','<section class="panel"><h2>Payment history</h2>'+
          history.map(row=>'<p>'+views.esc(row.kind)+' · '+new Date(row.created).toISOString().slice(11,19)+' UTC</p>').join('')+
          (hasReceipt?'<a href="/receipt/'+id+'">View receipt</a>':'')+'</section></main>');
      }
      let checkout=views.checkout(order,payee);
      if (order.status==='paid') checkout=checkout.replace(/<option value="(?!reversed)[^"]+">[^<]+<\/option>/g,'');
      else if (['rejected','reversed'].includes(order.status)) checkout=checkout.replace(/<form[^>]*>[\s\S]*?<\/form>/,'');
      else checkout=checkout.replace(/<option value="reversed">[^<]+<\/option>/,'');
      return checkout.replace('</section>',returnLinks+'</section>');
    }
    if (method!=='GET') reject('Unknown action.',405);
    if (path==='/new') return views.workspace(merchant,'/new','New checkout',
      '<h1>New sandbox checkout</h1><p>Create a test order, then choose its payment outcome.</p><section class="panel narrow"><form method="post" action="/new">'+
      '<label>Order title<input name="title" required maxlength="100" value="Workshop admission"></label>'+
      '<label>Amount in rupees<input type="number" name="amount" required min=".01" max="10000000" step=".01" value="250.00"></label>'+
      '<input type="hidden" name="ref" value="'+token().slice(0,16)+'"><button>Create checkout</button></form></section>');
    if (path==='/payments') {
      const status=query.status||'',page=Number(query.page||1);
      if (!['','open','review','paid','rejected','expired','reversed'].includes(status)||!Number.isSafeInteger(page)||page<1||page>100) reject('Invalid ledger filter.');
      const rows=all("SELECT * FROM payments WHERE (?='' OR status=?) ORDER BY created DESC,rowid DESC LIMIT 26 OFFSET ?",status,status,(page-1)*25);
      return views.ledger(merchant,status,rows.slice(0,25),page,rows.length>25);
    }
    if (path!=='/') reject('Page not found.',404);
    const totals=one("SELECT count(*) orders,sum(status='review') review,sum(status='paid') paid,sum(CASE WHEN status='paid' THEN amount ELSE 0 END) total FROM payments");
    return views.overview(merchant,totals,all('SELECT * FROM payments ORDER BY created DESC,rowid DESC LIMIT 6'))
      .replace('Your collections across all websites.','Sandbox workspace with sample INR payments. No money moves.')
      .replace('href="/links">Create payment link','href="/new">New sandbox checkout');
  }
  let result;
  try { result=handle(); } catch(error) {
    if (!error.status) throw error;
    result={status:error.status,html:views.publicPage('Request could not be completed','<p>'+views.esc(error.message)+'</p><a href="/">Merchant workspace</a>')};
  }
  if (typeof result==='string') result={status:200,html:result};
  if (result.html) result.html=result.html
    .replace(/<nav>[\s\S]*?<\/nav>/,()=>'<nav>'+[['/','Overview'],['/payments','Payments'],['/new','New checkout']].map(([url,label])=>
      '<a class="'+(url===path?'active':'')+'" href="'+url+'">'+label+'</a>').join('')+'</nav>')
    .replace(/<a class="switch" href="\/workspace">[\s\S]*?<\/form>/,'<a class="switch" href="/projects/#project-tallyport">Back to project rack</a>')
    .replace(/(href|src|action)="\/(?!projects\/)/g,'$1="'+base+'/');
  db.close();
  if (!request.state || (method==='POST' && result.status<400)) {
    result.state={};
    for (const name of ['ledger.sqlite','profile.key'])
      result.state[name]=readFileSync(join(dir,name)).toString('base64');
  }
  process.stdout.write(JSON.stringify(result));
} finally {
  rmSync(dir,{recursive:true,force:true});
}
