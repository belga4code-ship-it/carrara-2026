const {chromium}=require('C:/Users/PC WORLD/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const assert=require('node:assert/strict');const fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({headless:true});fs.mkdirSync('tmp/electronic',{recursive:true});
 for(const width of [390,1440]){
  const page=await browser.newPage({viewport:{width,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:3000/catalog',{waitUntil:'domcontentloaded'});
  await page.waitForSelector('.branch-card');
  assert.equal(await page.evaluate(()=>DATA.products.length),214);
  assert.equal(await page.evaluate(()=>DATA.branches.find(b=>b.id===4).showroom.photos.length),22);
  await page.locator('#branchGrid [data-branch="4"]').click();
  assert.equal(await page.locator('.showroom-photo:visible').count(),8);
  assert.equal(await page.locator('.showroom-photo').count(),22);
  await page.locator('[data-showroom-scroll]').click();
  await page.locator('#showroomTitle').evaluate(e=>e.scrollIntoView({block:'start',behavior:'instant'}));
  await page.screenshot({path:`tmp/electronic/ain-zara-${width}.png`});
  await page.locator('[data-showroom-more]').click();assert.equal(await page.locator('.showroom-photo:visible').count(),22);
  await page.locator('[data-showroom-image="ain-zara-03"]').click();
  assert.equal(await page.locator('#imageViewer[open]').count(),1);
  await page.keyboard.press('Escape');assert.equal(await page.locator('#modal[open]').count(),1);
  assert.equal(await page.locator('#modal').evaluate(e=>e.scrollWidth>e.clientWidth),false);
  await page.keyboard.press('Escape');
  await page.locator('[data-showcase="ain-zara-03"]').click();
  assert.match(await page.locator('#modalBody').textContent(),/صالة عرض فرع عين زارا/);
  await page.locator('#modalBody [data-branch="4"]').click();
  assert.equal(await page.locator('.branch-showroom').count(),1);
  await page.locator('#themeToggle').evaluate(b=>b.click());
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  assert.deepEqual(errors,[]);await page.close();
 }
 await browser.close();console.log('PASS: 22 showroom photos, 8 previews, full viewer, source attribution, branch navigation, light mode, mobile and desktop, unchanged 214 products');
})().catch(e=>{console.error(e);process.exit(1)});
