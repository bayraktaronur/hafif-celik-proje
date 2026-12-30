// Run with Node and Playwright. Set BROWSER_PATH to use a system Chromium build.
const {chromium} = require('playwright');
const {pathToFileURL} = require('node:url');
const path = require('node:path');
const assert = require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_PATH||undefined});
 try{
 const page=await browser.newPage({offline:true,viewport:{width:1420,height:860}});
 page.setDefaultTimeout(18000);const errors=[];
 page.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
 const url=pathToFileURL(path.join(__dirname,'../taslaklar/odak-atolyesi/prefabrik-411.html')).href;
 await page.goto(url);
 await page.click('#homeNew');
 await page.fill('#nameBox','Göl Evi');
 await page.click('#rename .primary');
 await page.waitForSelector('iframe.active');
 await page.waitForFunction(()=>document.querySelector('iframe.active')?.contentWindow?.Studio?.state()?.projectName==='Göl Evi');
 let deny=false,denied=false;
 page.on('dialog',d=>{
  if(deny&&d.message().includes('Eksik teknik seçimler')){denied=true;return d.dismiss()}
  return d.accept();
 });
 const frame=page.locator('iframe.active').contentFrame(), L=s=>frame.locator(s), click=s=>L(s).click();
 const run=fn=>page.evaluate('('+fn+')(document.querySelector("iframe.active").contentWindow)');
 await run(w=>{
  const d=w.Studio.state();
  d.sistem='prefabrik';d.catiYon='yatay';d.opt.frameLines=[];d.roofs=[];
  d.sheetInfo={projectNo:'PS-084',location:'Sapanca, Sakarya',revision:'02',date:'2026-12-30',company:'Örnek yapı',contact:'Mimari proje birimi'};
  const v=[[0,0],[627.5,0],[1004,0],[1004,637.5],[627.5,637.5],[0,637.5]];
  d.n=v.map(([x,y],i)=>({id:'n'+i,x,y}));
  d.s=[[0,1],[1,2],[2,3],[3,4],[4,5],[5,0],[1,4]].map(([a,b],i)=>({id:'s'+i,n1:'n'+a,n2:'n'+b,k:i===6?6:10,elemanlar:[],kSabit:true,dis:i!==6,pfSnap:true}));
  d.e=[[0,.22],[1,.36],[2,.28],[2,.68],[3,.36],[4,.12],[4,.42,1],[4,.72],[5,.25],[5,.65],[6,.35,1]].map(([s,t,k],i)=>({id:'o'+i,tip_:k?'kapi':'pencere',segId:'s'+s,en:k?90:110,yuk:k?210:140,t,ad:k?'Kapı':'Pencere',yan:1,mentese:'a',kapiTip:s===6?'ic':'dis'}));
  w.Studio.loadProject(d);w.Studio.fit();w.RoofStudio.open();w.RoofWorkflow.refreshDecision();w.RoofStudio.fromPlan();
  const out=w.Studio.state();w.Studio.loadProject(out);w.Studio.fit();
 });
 const wait=(ms=240)=>page.waitForTimeout(ms);
 const tour=async()=>{await click('#atModes [data-at=tour]');await wait()};
 const options=async()=>{await click('#atStory [data-at=deck]');await L('#csList').waitFor()};
 const preview=async()=>{
  await click('#psPreview');
  await L('#psOffline').waitFor({timeout:120000});
  const sub=L('#psPrintWindow iframe').contentFrame();await sub.locator('.page').first().waitFor();
  return sub;
 };
 const geom=()=>run(w=>{const d=w.Studio.state();return JSON.stringify([d.n,d.s,d.e,d.opt,d.roofs,d.foundation])});
 const snapshot=await geom();
 await tour();await options();
 await L('#csPriceOn').check();await L('#csPriceAmount').fill('1250000');
 await L('#csVatOut').check();await L('#csPriceRate').fill('20');
 for(const [width,height] of [[390,844],[768,960],[1420,860]]){
  await page.setViewportSize({width,height});await wait();
  const overflow=await L('#clientSheets').evaluate(el=>['.csTop','.csMeta','.csPrice','.csScroll','.csFoot'].filter(k=>{
   const section=el.querySelector(k);return section.scrollWidth>section.clientWidth+2;
  }));
  assert.deepEqual(overflow,[]);
 }
 await click('#psBrand');await L('#pbPaper').waitFor();await click('#psLogos .pb-foot [data-cancel]');
 const sub=await preview();await wait();
 assert.equal(await sub.locator('.page').count(),6);
 assert.equal(await sub.locator('.cover .offer').count(),1);
 assert.equal(await sub.locator('footer .mark .ps-imprint').count(),6);
 const download=page.waitForEvent('download');await click('#psOffline');
 const pdf=await browser.newPage({offline:true,viewport:{width:1360,height:800}});
 pdf.on('pageerror',e=>errors.push(e.message));
 await pdf.setContent(require('node:fs').readFileSync(await (await download).path(),'utf8'));
 await pdf.evaluate(()=>document.fonts.ready);await wait();
 assert.equal(await pdf.locator('nav select').first().locator('option').count(),6);
 assert.equal(await pdf.locator('.cover .offer strong').last().textContent(),'1.500.000,00 TL');
 assert(await pdf.evaluate(()=>[400,500,600].every(w=>[...document.fonts].some(f=>f.family==='Poppins'&&f.weight===String(w)&&f.status==='loaded'))));
 assert(await pdf.evaluate(()=>Array.from(document.images).every(i=>i.naturalWidth>0)));
 const cover=pdf.locator('.cover');
 const small=await cover.boundingBox();
 assert(small.y+small.height<=800);
 await pdf.selectOption('#paperFit','width');await wait();
 assert((await cover.boundingBox()).width>small.width);
 await pdf.selectOption('nav select[aria-label="Sayfaya git"]','3');await wait();
 assert.equal(await pdf.locator('nav select').first().inputValue(),'3');
 await pdf.selectOption('#paperFit','page');await wait();
 const active=await pdf.locator('.facades').boundingBox();
 assert(active.y>=0&&active.y+active.height<=801,JSON.stringify(active));
 await pdf.emulateMedia({media:'print'});
 assert(await pdf.locator('nav').isHidden());
 assert(await pdf.locator('.heading h1').evaluateAll(rows=>rows.every(e=>parseFloat(getComputedStyle(e).fontSize)>=26)));
 const vector=await pdf.locator('.plan .vector').boundingBox();
 assert(Math.abs(vector.width*25.4/96-390)<.1&&Math.abs(vector.height*25.4/96-220)<.1);
 assert.equal(await pdf.locator('.plan .scale b').textContent(),'1:40');
 assert(await pdf.locator('.page').evaluateAll(pages=>pages.every(p=>{
  const box=k=>p.querySelector(k).getBoundingClientRect(),main=box('main'),footer=box('footer');
  return main.bottom<=footer.top+1&&footer.bottom<=box('.board').bottom+1;
 })));
 assert((await pdf.pdf({printBackground:true,preferCSSPageSize:true})).length>100000);
 await pdf.close();await click('#csBack');await click('#psPhone');await L('#phPdf').waitFor({timeout:100000});
 const phone=L('#psMobile iframe').contentFrame().locator('main img');
 await phone.first().waitFor();
 assert(await phone.evaluateAll(async rows=>{await Promise.all(rows.map(i=>i.decode()));return rows.length>=7&&rows.every(i=>i.naturalWidth===1080&&i.naturalHeight===1920)}));
 assert.equal(await geom(),snapshot);
 console.log('PASS 411 · responsive form, six offline A3 sheets, fonts, title scale, page navigation, 1:40 plan, branding, KDV, phone pages and unchanged model.');
 assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
