// Run with Node and Playwright. Set BROWSER_PATH to use a system Chromium build.
const {chromium} = require('playwright');
const {pathToFileURL} = require('node:url');
const path = require('node:path');
const assert = require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_PATH||undefined});
 try{
 const page=await browser.newPage({viewport:{width:1280,height:720}});
 page.setDefaultTimeout(5500);const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 const url=pathToFileURL(path.join(__dirname,'../taslaklar/odak-atolyesi/prefabrik-349.html')).href;
 await page.goto(url);
 await page.click('#homeNew');
 await page.fill('#nameBox','Modül testi');
 await page.click('#rename .primary');
 await page.waitForSelector('iframe.active');
 await page.waitForFunction(()=>document.querySelector('iframe.active')?.contentWindow?.Studio?.state()?.projectName==='Modül testi');
 page.on('dialog',d=>d.accept());
 const frame=page.locator('iframe.active').contentFrame(), L=s=>frame.locator(s), click=s=>L(s).click();
 const run=fn=>page.evaluate('('+fn+')(document.querySelector("iframe.active").contentWindow)');
 await run(w=>{
  const d=w.Studio.state();
  d.sistem='prefabrik';d.catiYon='dikey';d.opt.frameLines=[];d.roofs=[];d.opt.osb=false;
  const v=[[0,0],[637.5,0],[637.5,690.25],[0,690.25]];
  d.n=v.map(([x,y],i)=>({id:'n'+i,x,y}));
  d.s=v.map((_,i)=>({id:'s'+i,n1:'n'+i,n2:'n'+((i+1)%4),k:10,elemanlar:[],kSabit:true,dis:true,pfSnap:true}));
  d.e=[];w.Studio.loadProject(d);
  d.opt.frameLines=[{x:0,y:873.25,x2:637.5,y2:873.25,count:3,beam:true,planFrame:true,z:240,w:100,h:100,profile:'Kutu',side:100,post:'Kutu'}];
  w.Studio.loadProject(d);w.Studio.fit();
 });
 const wait=()=>page.waitForTimeout(300);
 await wait();
 const hit=async(button='left')=>{
  const b=await L('#cv').boundingBox(),p=await run(w=>w.toCv(318.75,781.75));
  await page.mouse.click(b.x+p.x,b.y+p.y,{button});await wait();
 };
 const area=()=>run(w=>w.VerandaArea.total());
 const physical=()=>run(w=>{
  const d=w.Studio.state();for(const l of d.opt.frameLines)delete l.verandaFace;
  return [d.n,d.s,d.e,d.r,d.opt.frameLines,d.opt.postWalls,d.roofs,d.foundation,
   w.LoadingList.calculate().rows.map(r=>[r.key,r.qty,r.calculated,r.unit,r.basis])];
 });
 const before=await physical();assert.equal(await area(),0);
 await click('#command-tab-frame');await click('#t-frame-area');await wait();
 assert.equal(await L('#pd-areas button').count(),1);
 await hit();
 assert.equal(await area(),11.66625);
 assert.match(await L('#pd-areas').innerText(),/11,67 m²/);
 assert.deepEqual(await physical(),before);
 await click('#pd-undo');await wait();assert.equal(await area(),0);
 await click('#pd-redo');await wait();assert.equal(await area(),11.66625);
 await click('#pd-done');
 await run(w=>{const d=w.Studio.state();w.Studio.loadProject(d);w.Studio.fit();w.Studio.tab('analysis')});await wait();
 assert.equal(await area(),11.66625);assert.match(await L('#verandaMetric').innerText(),/11,67/);
 assert.deepEqual(await physical(),before);
 await hit('right');await click('#pd-areas .pd-del');await wait();
 assert.equal(await area(),0);assert.deepEqual(await physical(),before);
 await click('#pd-done');await hit('right');await click('#pd-areas .pd-go');await wait();
 assert.equal(await area(),11.66625);await click('#pd-done');
 const dxf=await run(w=>w.PlanExport.dxfObjects().flatMap(e=>e.items||[e]).filter(e=>e.text&&String(e.text).includes('Veranda')));
 assert.equal(dxf.length,1);
 const cad=await run(w=>w.PlanExport.makeDxf('simple',false));
 assert.equal(cad.split('11,67').length-1,1);
 const check=await run(w=>{
  const v=w.VerandaArea;
  const shape=()=>JSON.parse(JSON.stringify({nodes:w.G.nodes,segs:w.G.segs,rooms:w.G.rooms,opt:{frameLines:w.G.opt.frameLines}}));
  let g=shape();const l=g.opt.frameLines[0];[l.x,l.x2]=[l.x2,l.x];
  for(const n of g.nodes)[n.x,n.y]=[-n.y,n.x];
  [l.x,l.y,l.x2,l.y2]=[-l.y,l.x,-l.y2,l.x2];
  const rotated=v.model(g).active[0]?.area;
  g=shape();g.opt.frameLines.push({...g.opt.frameLines[0],x:20});
  const duplicate=v.model(g);
  g=shape();g.segs.find(s=>s.id===g.opt.frameLines[0].verandaFace).dis=false;
  const inner=v.model(g);
  g=shape();g.opt.frameLines[0].y=g.opt.frameLines[0].y2=890.25;
  const resized=v.model(g).active[0]?.area;
  return [rotated,duplicate.active.length,duplicate.missing.length,inner.active.length,inner.missing.length,resized];
 });
 assert.deepEqual(check,[11.66625,1,1,0,1,12.75]);
 await run(w=>{
  const b=w.BuildingStudio.current();b.levels[0].panel='Pres';w.BuildingCore.add(b,{kind:'all',panel:'Karkaslı'});
  b.active=0;delete b.levels[1].plan.opt.frameLines[0].verandaFace;
  w.Studio.loadProject(w.BuildingCore.pack(b));
 });
 await wait();assert.equal(await area(),11.66625);
 await run(w=>{w.BuildingStudio.activate(1)});await wait();assert.equal(await area(),0);
 await run(w=>{w.BuildingStudio.activate(0)});await wait();assert.equal(await area(),11.66625);
 assert.deepEqual(errors,[]);console.log('349 OK. Veranda plan, checks, history, source, DXF, quantities and floors.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
