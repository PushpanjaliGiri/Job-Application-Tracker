const {chromium} = require('../backend/target/browser/node_modules/playwright-core');
const assert = require('node:assert/strict');
const live = process.argv.includes('--live');
const url = (live ? 'https://pushpanjaligiri.github.io' : 'http://localhost') + '/Job-Application-Tracker/';
const files = {'':'pages/index.html','site.js':'pages/site.js','css/style.css':'frontend/css/style.css','images/folder.svg':'frontend/images/folder.svg'};
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try {
   const page=await browser.newPage();
   page.setDefaultTimeout(6000);
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   page.on('response',r=>{if(!r.ok()) errors.push(r.status()+' '+r.url())});
   await page.route('**/*',route=>{
     const path=route.request().url().split('#')[0];
     const name=path.slice(url.length);
     if(!path.startsWith(url)||!Object.hasOwn(files,name)){
       errors.push(path);
       return route.abort();
     }
     return live ? route.continue() : route.fulfill({path:files[name]});
   });
   await page.goto(url);
   await page.waitForSelector('nav a');
   assert(await page.evaluate(()=>document.querySelector('img').naturalWidth>0));
   assert.equal(await page.evaluate(()=>getComputedStyle(document.body).backgroundColor),'rgb(248, 245, 240)');
   for(const width of [1280,320,768]){
     await page.setViewportSize({width,height:800});
     for(const id of ['dashboard','applications','schedule','notifications','analytics','settings','home']){
       if(width<850) await page.click('.mobile');
       await page.click('nav a[href="#'+id+'"]');
       await page.waitForSelector('nav a[aria-current][href="#'+id+'"]',{state:'attached'});
       if(id!=='home') assert.match(await page.innerText('#feature'),/requires local execution/i);
       if(id==='settings') assert.match(await page.innerText('#feature'),/Coming Soon/);
       assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),id+' '+width);
     }
     await page.click('header a');
     await page.waitForSelector('#setup');
     assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'setup '+width);
     await page.reload();
     await page.waitForSelector('#setup');
   }
   assert.equal(await page.locator('form,input').count(),0);
   assert.deepEqual(errors,[]);
   console.log('PASS',url,'navigation, local setup, reload, styles, assets, mobile and no API calls');
 } finally {await browser.close();}
})();
