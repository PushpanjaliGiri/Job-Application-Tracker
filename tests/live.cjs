const {chromium}=require('../backend/target/browser/node_modules/playwright-core');
const assert=require('node:assert/strict');
const url='http://localhost:8092/';
const stamp=crypto.randomUUID();
const password=crypto.randomUUID();
const email='qa-'+stamp+'@example.invalid';
const local=d=>new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16);
const now=new Date(), today=local(now).slice(0,10), interview=local(new Date(+now+3600000));
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try {
 const p=await browser.newPage();
 p.setDefaultTimeout(8000);
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('response',r=>{if(r.status()>=500) console.log('HTTP',r.status(),r.url())});
 const wait=s=>p.waitForSelector(s);
 const field=(name,v)=>p.fill('[name='+name+']',v);
 const route=async(name,selector)=>{
   await p.goto(url+'#'+name);
   await wait(selector);
 };
 const sign=async(register)=>{
   await route(register?'register':'login','.account');
   if(register) await field('fullName','Phase 8 QA');
   await field('email',email);
   await field('password',password);
   await p.click('.account button');
   await wait('.cards');
 };
 const get=async path=>(await p.request.get(url+'api/'+path)).json();
 const logout=async()=>{
   await p.click('[data-action=logout]');
   await wait('.account');
   assert.equal((await p.request.get(url+'api/applications')).status(),401);
 };
 await sign(true);
 assert.deepEqual(await get('applications'),[]);
 assert.deepEqual(await get('notifications'),[]);
 console.log('PASS registration, empty MySQL account');
 await route('applications','#list');
 await p.click('[data-action=add]');
 for(const [name,v] of Object.entries({company:'QA & Co',role:'Engineer',location:'Pune',date:today,follow:today,deadline:today,interview})) await field(name,v);
 await p.selectOption('[name=status]','Applied');
 await p.click('dialog button:last-child');
 await wait('#list article');
 await wait('.bell b:text-is("3")');
 const [job]=await get('applications');
 assert.equal(job.interview.slice(0,16),interview);
 assert.equal(job.follow,today);
 assert.equal(job.deadline,today);
 console.log('PASS create, interview, follow-up, deadline and unread count');
 await p.click('[data-edit]');
 await field('role','Designer');
 await p.selectOption('[name=status]','Offered');
 await p.click('dialog button:last-child');
 await wait('.pill:text-is("Offered")');
 await wait('.bell b:text-is("4")');
 for(const [query,n] of [['wrong',0],['pUnE',1],['designer',1],['qa & co',1]]){
   await p.fill('input[type=search]',query);
   assert.equal(await p.locator('#list article').count(),n);
 }
 await p.selectOption('.filters select','Applied');
 assert.equal(await p.locator('#list article').count(),0);
 await p.selectOption('.filters select','Offered');
 await wait('#list article');
 console.log('PASS edit, status, search and combined filters');
 await p.click('.bell');
 await wait('#inbox article');
 const alerts=await get('notifications');
 for(const label of ['Applied to Offered','Interview','Follow-up','deadline']) assert(alerts.some(n=>n.message.includes(label)));
 await p.locator('[data-read]').first().click();
 await wait('.bell b:text-is("3")');
 await p.locator('.unread [data-dismiss]').first().click();
 await wait('.bell b:text-is("2")');
 console.log('PASS notification content, mark read, delete and count');
 const other=await browser.newContext();
 const api=other.request;
 const post=async(path,data)=>{
   const csrf=await (await api.get(url+'api/csrf')).json();
   return api.post(url+'api/'+path,{...data,headers:{'X-CSRF-TOKEN':csrf.token}});
 };
 const second='other-'+email;
 assert.equal((await post('register',{data:{email:second,password,fullName:'Phase 8 QA'}})).status(),201);
 assert.equal((await post('login',{form:{email:second,password}})).status(),204);
 const csrf=await (await api.get(url+'api/csrf')).json();
 for(const group of ['applications','notifications']){
   assert.deepEqual(await (await api.get(url+'api/'+group)).json(),[]);
   const path=url+'api/'+group+'/'+(group==='applications'?job.id:alerts[0].id);
   for(const method of ['PUT','DELETE']){
     const r=await api.fetch(path+(method==='PUT'&&group==='notifications'?'/read':''),{method,data:job,headers:{'X-CSRF-TOKEN':csrf.token}});
     assert.equal(r.status(),404);
   }
 }
 await other.close();
 console.log('PASS second account isolation and denied mutations');
 const layout=async()=>{
 for(const width of [320,390,768,900,1280]){
   await p.setViewportSize({width,height:820});
   for(const [name,selector] of Object.entries({dashboard:'#status',applications:'#list article',schedule:'#calendar',notifications:'#inbox',analytics:'#dates',settings:'.panel h2'})){
     await route(name,selector);
     await p.waitForTimeout(360);
     const overflow=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
     if(overflow>1) errors.push(name+' '+width+' overflow '+overflow);
     if(name==='dashboard'){
       assert.match(await p.innerText('.cards'),/100% interview/);
       assert.match(await p.innerText('.cards'),/100% offer/);
       assert.deepEqual(await p.evaluate(()=>Chart.getChart('status').data.datasets[0].data),[0,0,0,0,0,1,0,0]);
     }
     if(name==='analytics') assert.deepEqual(await p.evaluate(()=>Chart.getChart('dates').data.datasets[0].data),[1]);
     if(name==='schedule'){
       if(interview.slice(0,7)!==today.slice(0,7)) await p.click('[data-step="1"]');
       await wait('.days button');
       assert.match(await p.innerText('.days button'),/QA & Co/);
     }
     if(name==='settings') assert.match(await p.innerText('main'),/Coming Soon/);
   }
 }
 console.log('Layout and charts',errors);
 };
 await layout();
 await logout();
 await sign(false);
 assert.equal((await get('applications'))[0].role,'Designer');
 console.log('PASS logout and login. Ready for restart');
 if(process.argv.includes('--restart')){
   const end=Date.now()+480000;
   while(Date.now()<end){
     await p.waitForTimeout(1500);
     try{if((await p.request.get(url+'api/me')).status()===401) break;}catch{}
   }
   await p.reload();
   await wait('.account');
   await sign(false);
   await layout();
 }
 const saved=await get('applications');
 assert.equal(saved.length,1);
 assert.equal(saved[0].status,'Offered');
 assert.equal(saved[0].id,job.id);
 const remaining=await get('notifications');
 assert.equal(remaining.length,3);
 assert.equal(remaining.filter(n=>!n.read).length,2);
 console.log('PASS persistence and deduplication');
 await route('applications','#list article');
 await p.click('[data-delete]');
 await p.click('dialog button:last-child');
 await wait('#list .empty');
 assert.deepEqual(await get('applications'),[]);
 assert.deepEqual(await get('notifications'),[]);
 await logout();
 console.log('PASS delete and cascade cleanup');
 assert.deepEqual(errors,[]);
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
