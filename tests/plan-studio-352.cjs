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
 const url=pathToFileURL(path.join(__dirname,'../taslaklar/odak-atolyesi/prefabrik-352.html')).href;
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
  d.opt.frameLines[0].planKey='pltest';
  d.opt.postWalls=[
    {id:'postwall-a',a:{line:'pltest',j:0},b:{line:'pltest',j:1},from:10,to:15,remainderFirst:true,heightCm:90},
    {id:'postwall-b',a:{line:'pltest',j:1},b:{line:'pltest',j:2},from:85,to:0,remainderFirst:false,heightCm:125},
    {id:'postwall-c',a:{x:0,y:695.25},b:{line:'pltest',j:0},from:0,to:0,remainderFirst:false,heightCm:90}
  ];
  w.Studio.loadProject(d);w.Studio.fit();
 });
 const wait=()=>page.waitForTimeout(300);
 await wait();
 const hit=async()=>{
  const b=await L('#cv').boundingBox(),p=await run(w=>w.toCv(155,873.25));
  await page.mouse.click(b.x+p.x,b.y+p.y);await wait();
 };
 const heights=()=>run(w=>w.BalconyWall.segments().map(s=>s.balcony.heightCm));
 const geom=()=>run(w=>{
  const d=w.Studio.state();
  for(const l of d.opt.postWalls)delete l.heightCm;
  return [d.n,d.s,d.e,d.foundation,d.opt.postWalls,d.opt.frameLines,d.roofs,w.PlanAreas.rows(w.PlanAreas.current())];
 });
 const history=()=>run(w=>w.G.hist.length);
 const all=async cm=>{await L('#pd-wh').fill(cm);await click('#pd-height-all');await wait()};
 const before=await geom();
 await click('#command-tab-frame');await hit();
 assert.deepEqual(await heights(),[90,125,90]);
 const n=await history();
 await all('245');
 assert.match(await L('#pd-info').innerText(),/240/);
 assert.equal(await history(),n);
 assert.deepEqual(await heights(),[90,125,90]);
 await all('');assert.equal(await history(),n);
 await L('#pd-from').fill('72');
 await all('125');assert.equal(await history(),n+1);assert.equal(await L('#pd-from').inputValue(),'10');assert.equal(await L('#pd-to').inputValue(),'15');
 assert.deepEqual(await heights(),[125,125,125]);assert.deepEqual(await geom(),before);
 const data=await run(w=>{
  const B=w.BalconyWall,items=B.items(250),faces=B.surfaces();
  const panels=items.filter(i=>i.source.stockRule?.shortMm);
  const hs=items.filter(i=>i.source.hRule);
  return [panels.length>0&&panels.every(i=>i.source.stockRule.shortMm===1250),
   hs.length>0&&hs.every(i=>i.size.includes('125 cm')),
   faces.length>0&&faces.every(f=>f.balconyHeight===125)];
 });
 assert.deepEqual(data,[true,true,true]);
 await all('125');assert.equal(await history(),n+1);
 await click('#pd-undo');await wait();assert.deepEqual(await heights(),[90,125,90]);
 await click('#pd-redo');await wait();assert.deepEqual(await heights(),[125,125,125]);
 await hit();await L('#pd-wh').fill('110');await click('#pd-edit');await wait();
 assert.deepEqual(await heights(),[110,125,125]);assert.deepEqual(await geom(),before);
 await all('115,5');assert.deepEqual(await heights(),[115.5,115.5,115.5]);
 await click('#pd-done');
 await run(w=>{w.Studio.loadProject(JSON.parse(w.Studio.snapshot()));w.Studio.fit()});
 assert.deepEqual(await heights(),[115.5,115.5,115.5]);assert.deepEqual(await geom(),before);
 await click('#atModes [data-at=model]');await wait();
 await run(w=>w.PanelTools.balcony('postwall-a'));
 await L('#pt-height').fill('123');await click('#pt-height-all');await wait();
 assert.deepEqual(await heights(),[123,123,123]);assert.deepEqual(await geom(),before);
 await click('#atModes [data-at=plan]');await wait();
 await run(w=>{
  const b=w.BuildingStudio.current();b.levels[0].panel='Pres';
  w.BuildingCore.add(b,{kind:'all',panel:'Karkaslı'});b.active=0;
  const u=b.levels[1].plan.opt;
  u.frameLines=structuredClone(b.levels[0].plan.opt.frameLines);u.postWalls=structuredClone(b.levels[0].plan.opt.postWalls);
  w.Studio.loadProject(w.BuildingCore.pack(b));
  w.BalconyWall.applyHeight(95,'postwall-a');
 });
 assert.deepEqual(await heights(),[95,95,95]);
 await run(w=>w.BuildingStudio.activate(1));await wait();
 assert.deepEqual(await heights(),[123,123,123]);
 await run(w=>w.BuildingStudio.activate(0));await wait();
 assert.deepEqual(await heights(),[95,95,95]);
 assert.deepEqual(errors,[]);
 console.log('352 OK. Active floor, 3D and plan, stock height, openings, single edit, invalid and repeated values, undo, redo, project load.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
