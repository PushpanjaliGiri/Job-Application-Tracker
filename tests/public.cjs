const {chromium}=require('../backend/target/browser/node_modules/playwright-core');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try {
   const page=await browser.newPage();
   for(const width of [320,390,768,900,1280]){
     await page.setViewportSize({width,height:740});
     for(const route of ['home','register','login']){
       await page.goto('http://localhost:8092/#'+route);
       await page.waitForSelector(route==='home'?'.hero':'.account',{timeout:5000});
       assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),route+' '+width);
       if(width<850){
         await page.click('[data-action=menu]');
         await page.waitForSelector('nav');
         await page.keyboard.press('Escape');
         assert.equal(await page.isVisible('nav'),false);
       }
     }
   }
   console.log('PASS public pages and mobile menu at 320, 390, 768, 900, 1280px');
 } finally {await browser.close();}
})();
