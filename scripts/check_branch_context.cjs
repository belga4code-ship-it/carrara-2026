const {chromium}=require('C:/Users/PC WORLD/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const assert=require('node:assert/strict');const fs=require('node:fs');
(async()=>{
const browser=await chromium.launch({headless:true});fs.mkdirSync('tmp/electronic',{recursive:true});
for(const width of [390,1440]){
 const context=await browser.newContext({viewport:{width,height:1000}});const p=await context.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));
 for(const [slug,id,name] of [['ain-zara',4,'عين زارا'],['anbak',7,'انباك'],['gr',5,'GR'],['tamir',6,'التعمير'],['wadi-alrabee',1,'وادي الربيع'],['misrata',0,'مصراتة'],['alsabaa',3,'السبعة'],['alsabaa-vip',2,'VIP']]){
  await p.goto('http://127.0.0.1:3000/catalog?branch='+slug,{waitUntil:'domcontentloaded'});await p.waitForSelector('.context-branch-photo');
  assert.match(await p.locator('.branch-context-intro h2').textContent(),new RegExp(name));
  assert.equal(await p.locator('#branchGrid .branch-card').first().getAttribute('data-branch'),String(id));
  assert.equal(await p.evaluate(()=>DATA.products.length),214);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  if(id!==0)assert.ok((await p.locator('.context-contact-links a').first().getAttribute('href')).startsWith('https://wa.me/218'));
  const share=await p.evaluate(()=>productURL(DATA.products[0]));assert.ok(share.includes('branch='+slug));
  assert.match(await p.locator('.hero h1').textContent(),/هو المرجع/);
  await p.locator('#branch-intro').evaluate(e=>e.scrollIntoView({block:'start',behavior:'instant'}));
  await p.screenshot({path:`tmp/electronic/context-${slug}-${width}.png`});
  await p.evaluate(()=>openInquiry([DATA.products[0].id]));assert.equal(await p.locator('[name="branch"]').inputValue(),String(id));
  await p.locator('[name="branch"]').selectOption(id===4?'7':'4');assert.notEqual(await p.locator('[name="branch"]').inputValue(),String(id));
  await p.keyboard.press('Escape');
 }
 await p.goto('http://127.0.0.1:3000/catalog',{waitUntil:'domcontentloaded'});assert.equal(await p.locator('.context-branch-photo').count(),0);assert.match(await p.locator('.hero h1').textContent(),/هو المرجع/);
 await p.goto('http://127.0.0.1:3000/catalog?branch=unknown',{waitUntil:'domcontentloaded'});assert.equal(await p.locator('.context-branch-photo').count(),0);
 assert.deepEqual(errors,[]);await context.close();
}
await browser.close();console.log('PASS: Ain Zara, Anbak and GR local links, correct hero/contact/inquiry, branch switching, shared context, mobile/desktop, unchanged general catalog');
})().catch(e=>{console.error(e);process.exit(1)});
