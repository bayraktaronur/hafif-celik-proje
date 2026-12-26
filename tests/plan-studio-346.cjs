// Run with Node and Playwright. Set BROWSER_PATH to use a system Chromium build.
const {chromium} = require('playwright');
const {pathToFileURL} = require('node:url');
const path = require('node:path');
const assert = require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_PATH||undefined});
 try{
 const page=await browser.newPage({viewport:{width:1450,height:905}});
 page.setDefaultTimeout(5500);const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 const url=pathToFileURL(path.join(__dirname,'../taslaklar/odak-atolyesi/prefabrik-346.html')).href;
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
  d.e=d.s.map((s,i)=>({id:'w'+i,tip_:'pencere',segId:s.id,t:.25,en:120,yuk:120,ad:'Özel',
    kapiYon:'ic',penTip:'surme',hand:'sol',guard:{w:120,h:120,flip:false}}));
  w.Studio.loadProject(d);
 });
 const geometry=()=>run(w=>{
   const m=w.Wall3D.build();
   return w.G.elemanlar.map((e,i)=>{
    const axis=i%2?'x':'y',mesh=m.surfaces.filter(f=>f.guardFor===e.id).flatMap(f=>f.poly.map(q=>q[axis]));
    const first=[];
    if(e.guard)w.JobSpec.windowMark({save(){},restore(){},beginPath(){},lineTo(){},stroke(){},moveTo(x,y){first.push(y)}},e,2,10,false);
    return mesh.length?[Math.min(...mesh),Math.max(...mesh),first[0]/2]:null;
   });
 });
 const normal=[[-9,-7,-8],[644.5,646.5,-8],[697.25,699.25,-8],[-9,-7,-8]];
 assert.deepEqual(await geometry(),normal);
 const reverse=()=>run(w=>{
   const d=w.Studio.state();
   d.s.forEach(s=>{[s.n1,s.n2]=[s.n2,s.n1]});
   d.e.forEach((e,i)=>e.t=1-e.t-e.en/(i%2?690.25:637.5));
   w.Studio.loadProject(d);
 });
 await reverse();
 assert.deepEqual(await geometry(),normal.map(([x,y])=>[x,y,8]));
 await reverse();
 const cases=await run(w=>{
   const e=w.G.elemanlar[0],j=w.JobSpec;
   const legacy=j.guardPlacement(e,undefined,{flip:true}).offset;
   const old=j.guardPlacement(e).offset;
   const overlay={...w.FacadeWood.defaults,mode:'overlay',thick:8,depth:20,shared:true};
   const plan=w.Studio.state();plan.opt.woodFacade=overlay;
   const timber=w.BuildingStudio.inPlan(plan,()=>j.guardPlacement(w.G.elemanlar[0]).offset);
   const unknown=w.BuildingStudio.inPlan({...plan,opt:{...plan.opt,woodFacade:null}},()=>{
    const q=w.G.elemanlar[0];
    w.G.nodes.push({id:'v0',x:0,y:-100},{id:'v1',x:637.5,y:-100});
    const next={tip:'veranda',nodeIds:['n0','n1','v1','v0']};
    w.G.rooms.push(next);
    const porch=j.guardPlacement(q).offset;
    next.tip='oda';
    const shared=j.guardPlacement(q).uncertain;
    w.G.rooms=[];return [j.guardPlacement(q).uncertain,j.guardPlacement(q,undefined,{face:'minus'}).offset,porch,shared];
   });
   return [legacy,old,timber,unknown];
 });
 assert.deepEqual(cases,[-8,-8,-10.8,[true,-8,-8,true]]);
 const stock=()=>run(w=>[
   w.LoadingList.calculate().rows.filter(q=>q.name==='Ferforje pencere koruması').reduce((a,q)=>a+q.qty,0),
   w.ProjectReview.current().list.filter(t=>t.kind==='jobGuard').length
 ]);
 assert.deepEqual(await stock(),[4,4]);
 await run(w=>{w.G.secili=w.G.elemanlar[2];w.G.seciliTip='eleman';w.JobSpec.open(1)});
 assert.equal(await L('#job309 [data-win]').first().getAttribute('data-win'),'2');
 assert.match(await L('#job309 [data-win]').first().innerText(),/Seçili/);
 const row='#job309 [data-win="2"] ';
 assert.equal(await L(row+'[name=face]').inputValue(),'auto');
 await L(row+'[name=face]').selectOption('inside');
 await L(row+'[name=w]').fill('126');
 await click('#job309 button[type=submit]');
 assert.deepEqual((await geometry())[2],[681.25,683.25,8]);
 await run(w=>w.SingleStorey.show('model'));await page.waitForTimeout(450);
 await run(w=>w.RoofStudio.setCamera({yaw:0,pitch:8,projection:'parallel',zoom:1,panX:0,panY:0}));
 await page.waitForTimeout(450);
 const center=await run(w=>{
  const e=w.G.elemanlar[2];
  return w.PSMeasure.scenePoint({x:637.5*(1-e.t)-e.en/2,y:695.25,z:w.PanelProduction.sill(e)+60+(w.G.foundation?.height||0)});
 });
 const b=await L('#roofCanvas').boundingBox();
 await page.mouse.click(center.x+b.x,center.y+b.y);
 const choose=async face=>{await L('#mi-guard').selectOption(face);await page.waitForTimeout(330)};
 assert.equal(await L('#mi-guard').inputValue(),'inside');
 await choose('auto');
 assert.deepEqual(await geometry(),normal);
 assert.equal(await run(w=>w.G.elemanlar[2].guard.w),126);
 await click('#roofUndo');await page.waitForTimeout(400);
 assert.deepEqual((await geometry())[2],[681.25,683.25,8]);
 await click('#roofRedo');await page.waitForTimeout(400);
 assert.deepEqual(await geometry(),normal);
 await choose('none');
 assert.equal((await geometry())[2],null);
 assert.deepEqual(await stock(),[3,3]);
 await choose('auto');assert.deepEqual(await geometry(),normal);
 await run(w=>{w.SingleStorey.show('plan');w.Studio.loadProject(JSON.parse(JSON.stringify(w.Studio.state())))});
 assert.deepEqual(await geometry(),normal);
 assert.deepEqual(await stock(),[4,4]);
 assert.deepEqual(errors,[]);
 console.log('346 window guards: four facades, both draw directions, legacy, timber trim, plan, 3D editing, undo, redo, reload, assembly and stock OK');
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
