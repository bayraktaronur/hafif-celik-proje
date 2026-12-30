// Run with Node and Playwright. Set BROWSER_PATH to use a system Chromium build.
const {chromium} = require('playwright');
const {pathToFileURL} = require('node:url');
const path = require('node:path');
const assert = require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_PATH||undefined});
 try{
 const page=await browser.newPage({viewport:{width:1420,height:860}});
 page.setDefaultTimeout(18000);const errors=[];
 page.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
 const url=pathToFileURL(path.join(__dirname,'../taslaklar/odak-atolyesi/prefabrik-410.html')).href;
 await page.goto(url);
 await page.click('#homeNew');
 await page.fill('#nameBox','Örnek ev');
 await page.click('#rename .primary');
 await page.waitForSelector('iframe.active');
 await page.waitForFunction(()=>document.querySelector('iframe.active')?.contentWindow?.Studio?.state()?.projectName==='Örnek ev');
 let deny=false,denied=false;
 page.on('dialog',d=>{
  if(deny&&d.message().includes('Eksik teknik seçimler')){denied=true;return d.dismiss()}
  return d.accept();
 });
 const frame=page.locator('iframe.active').contentFrame(), L=s=>frame.locator(s), click=s=>L(s).click();
 const run=fn=>page.evaluate('('+fn+')(document.querySelector("iframe.active").contentWindow)');
 await run(w=>{
  const d=w.Studio.state();
  d.sistem='prefabrik';d.catiYon='dikey';d.opt.frameLines=[];d.roofs=[];d.opt.osb=false;
  const v=[[0,0],[600,0],[600,480],[0,480]];
  d.n=v.map(([x,y],i)=>({id:'n'+i,x,y}));
  d.s=v.map((_,i)=>({id:'s'+i,n1:'n'+i,n2:'n'+((i+1)%4),k:10,elemanlar:[],kSabit:true,dis:true,pfSnap:true}));
  d.e=[];w.Studio.loadProject(d);
  d.opt.frameLines=[{x:0,y:680,x2:600,y2:680,count:4,postPoints:[0,240,360,600].map(x=>({x,y:680})),beam:true,planFrame:true,z:240,w:100,h:100,profile:'Kutu',side:100,post:'Kutu',planKey:'plbeam',verandaFace:'s2'}];
  d.opt.postWalls=[0,2].map(j=>({id:'postwall-'+j,a:{line:'plbeam',j},b:{line:'plbeam',j:j+1},from:0,to:0,remainderFirst:false,heightCm:125}));
  w.Studio.loadProject(d);w.Studio.fit();
 });
 const wait=(ms=240)=>page.waitForTimeout(ms);
 const tour=async()=>{await click('#atModes [data-at=tour]');await wait()};
 const options=async()=>{await click('#atStory [data-at=deck]');await L('#csList').waitFor()};
 const close=async()=>{await click('#atStory [data-at=endTour]');await wait()};
 const include=k=>L('.csRow[data-id="'+k+'"] input');
 const preview=async()=>{
  await click('#psPreview');
  await L('#psOffline').waitFor({timeout:120000});
  const sub=L('#psPrintWindow iframe').contentFrame();await sub.locator('.page').first().waitFor();
  return sub;
 };
 const geom=()=>run(w=>{const d=w.Studio.state();return JSON.stringify([d.n,d.s,d.e,d.opt,d.roofs,d.foundation])});
 const snapshot=await geom();
 const toggle=L('#csPriceOn'), amount=L('#csPriceAmount'), rate=L('#csPriceRate');
 const summary=()=>L('#csPricePreview strong').allTextContents();
 const quote=()=>run(w=>w.Studio.state().clientDeck?.quote);
 const getFile=async id=>{
  const dl=page.waitForEvent('download',{timeout:65000});await click('#'+id);
  return require('node:fs').readFileSync(await (await dl).path());
 };
 const phone=async()=>{
  await run(w=>{w._priced=[]});
  await click('#psPhone');await L('#phPdf').waitFor({timeout:60000});
  return run(w=>w._priced);
 };
 await tour();await options();
 assert(!await toggle.isChecked());assert(await L('#csPriceFields').isHidden());
 await toggle.check();assert(await L('#csVatIn').isChecked());
 for(const bad of ['', '0','-1','0.001','0.123','1.23,45','9999999999999999999999999']){
  await amount.fill(bad);await click('#csApply');assert.equal(await amount.getAttribute('aria-invalid'),'true');
 }
 await amount.fill('1250000.99');await rate.fill('100,009');await click('#csApply');
 assert.equal(await rate.inputValue(),'100,009');assert.equal(await rate.getAttribute('aria-invalid'),'true');
 assert.equal(await amount.inputValue(),'1.250.000,99');
 await rate.fill('20');assert.deepEqual(await summary(),['1.041.667,49 TL','208.333,50 TL','1.250.000,99 TL']);
 await L('#csVatOut').check();assert.deepEqual(await summary(),['1.250.000,99 TL','250.000,20 TL','1.500.001,19 TL']);
 await rate.fill('0');assert.deepEqual(await summary(),['1.250.000,99 TL','0,00 TL','1.250.000,99 TL']);
 await rate.fill('');assert.deepEqual(await summary(),['1.250.000,99 TL']);
 assert.match(await L('#csPricePreview').innerText(),/KDV hariç/);
 assert.equal(await quote(),undefined);
 deny=true;await click('#psPreview');await L('#psProgress').filter({hasText:'Teknik özellikler ile eksik seçimleri tamamlayın.'}).waitFor({timeout:15000});
 assert(denied);deny=false;assert.equal(await quote(),undefined);
 await toggle.uncheck();await click('#csApply');await options();assert(!await toggle.isChecked());
 await toggle.check();await amount.fill('1.250.000');await L('#csVatOut').check();await rate.fill('20');
 const expected=['1.250.000,00 TL','250.000,00 TL','1.500.000,00 TL'];
 assert.deepEqual(await summary(),expected);
 const ids=await L('.csRow:not([data-id="cover"]):not([data-id="plan0"]) input:checked').evaluateAll(els=>els.map(el=>el.closest('.csRow').dataset.id));
 for(const id of ids)await include(id).uncheck();
 const a3=await preview();
 assert.equal(await a3.locator('.offer').count(),1);
 assert.deepEqual(await a3.locator('.cover .offer strong').allTextContents(),expected);
 assert.match((await getFile('psOffline')).toString(),/1\.500\.000,00 TL/);
 await click('#psExit');await close();
 const saved={amount:125000000,rate:2000,included:false};
 assert.deepEqual(await quote(),saved);
 assert(await run(w=>{const d=w.Studio.state();d.clientDeck.quote.rate=-1;try{w.PlanProject.validate(d);return false}catch{return true}}));
 await run(w=>{
  w.Studio.loadProject(JSON.parse(JSON.stringify(w.Studio.state())));
  const ctx=w.CanvasRenderingContext2D.prototype,draw=ctx.fillText;
  ctx.fillText=function(value,...args){
   if(this.canvas.width===1080&&this.canvas.height===1920&&/ TL$/.test(value))w._priced.push(value);
   return draw.call(this,value,...args);
  };
 });
 assert.deepEqual(await quote(),saved);assert.equal(await geom(),snapshot);
 await tour();await options();assert(await toggle.isChecked());assert(await L('#csVatOut').isChecked());
 assert.deepEqual(await summary(),expected);
 await amount.fill('440');await click('#psCancel');await options();
 assert.deepEqual(await quote(),saved);assert.deepEqual(await summary(),expected);
 assert.deepEqual(await phone(),expected);assert.equal((await getFile('phPdf')).subarray(0,4).toString(),'%PDF');
 await click('#phBack');await include('cover').uncheck();await L('#csVatIn').check();await rate.fill('');
 const plan=await preview();assert.equal(await plan.locator('.offer').count(),1);
 assert.deepEqual(await plan.locator('footer .offer strong').allTextContents(),[expected[0]]);
 assert.match(await plan.locator('footer .offer').textContent(),/Proje fiyatı · KDV dahil/);
 await click('#csBack');assert.deepEqual(await phone(),[expected[0]]);
 await click('#phBack');assert.deepEqual(await quote(),{...saved,included:true,rate:null});
 await toggle.uncheck();assert(await L('#csPriceFields').isHidden());
 await click('#csApply');await options();assert(!await toggle.isChecked());assert.equal(await quote(),undefined);
 assert.deepEqual(await phone(),[]);await click('#phBack');
 const html=(await getFile('psDownload')).toString();
 assert(!html.includes('class="offer"')&&!html.includes('1.250.000,00')&&!html.includes('125000000'));
 await close();assert.equal(await geom(),snapshot);
 console.log('PASS 410 · Manual TL, KDV, rounding, invalid input, canceled preparation, save/load, A3, HTML, 9:16 PDF, no cover, opt-out and unchanged model.');
 assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
