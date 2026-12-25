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
 const url=pathToFileURL(path.join(__dirname,'../taslaklar/odak-atolyesi/prefabrik-335.html')).href;
 await page.goto(url);
 await page.click('#homeNew');
 await page.fill('#nameBox','Modül testi');
 await page.click('#rename .primary');
 await page.waitForSelector('iframe.active');
 await page.waitForFunction(()=>document.querySelector('iframe.active')?.contentWindow?.Studio?.state()?.projectName==='Modül testi');
 page.on('dialog',d=>d.accept());
 const frame=page.locator('iframe.active').contentFrame(), L=s=>frame.locator(s), click=s=>L(s).click();
 const run=fn=>page.evaluate('('+fn+')(document.querySelector("iframe.active").contentWindow)');
 const status=()=>run(w=>{
  const roof=w.G.roofs[0],C=w.eval('RoofCore'),model=w.RoofStudio.model(),pts=C.footprint(roof).map(p=>C.transform(roof,p));
  return {limits:[Math.min(...pts.map(p=>p.y)),Math.max(...pts.map(p=>p.x)),Math.max(...pts.map(p=>p.y)),Math.min(...pts.map(p=>p.x))].map(x=>+x.toFixed(4)),
   offsets:roof.edgeEaves,area:model.area,ridge:model.lengths.ridge,verge:roof.vergeWidth,truss:w.RoofWorkflow.trusses(roof).map(t=>t.defaultPos),
   frame:w.G.opt.frameLines||[],members:w.JobSpec.structure().map(j=>j.kind),purlins:C.purlinRuns(w.G.roofs,model).runs.length};
 });
 const xy=async(x,y)=>{
  const v=await run('w=>w.RoofStudio.canvasPoint({x:'+x+',y:'+y+'})'),box=await L('#roofCanvas').boundingBox();
  return {x:v.x+box.x,y:v.y+box.y};
 };
 const at=async(x,y)=>{const v=await xy(x,y);await page.mouse.click(v.x,v.y);};
 await run(w=>{
  const points=[{x:0,y:0},{x:647.5,y:0},{x:647.5,y:700.25},{x:0,y:700.25}];
  w.Studio.edit(()=>{w.G.catiYon='dikey';});
  w.SingleStorey.show('roof');
  const z=w.RoofWorkflow.makeOutline(points,{eave:30,eaveRule:{gableMm:220,sideMm:300},type:'besik',pitch:33,h:250});
  w.RoofStudio.add(z);
 });
 const before=await status();
 assert.deepEqual(before.limits,[-22,677.5,722.25,-30]);
 assert.equal(before.area.toFixed(2),'55.45');
 for(let i=0;i<4;i++){
  await click('#re-layer [data-dir="'+i+'"]');await click('#re-diff');
  await L('#re-value').fill('20,25');
  assert.deepEqual(await status(),before);
  await L('#re-value').press('Enter');
  const changed=await status();
  assert.deepEqual(changed.limits,before.limits.map((v,j)=>i!==j?v:v+(i===0||i===3?-20.25:20.25)));
  assert.equal(changed.verge,before.verge);assert.deepEqual(changed.truss,before.truss);
  await click('#roofUndo');assert.deepEqual(await status(),before);
 }
 await click('#re-layer [data-dir="2"]');await L('#re-value').fill('501');
 assert(await L('#re-save').isDisabled());await click('#re-reset');
 await click('#re-quick3');await click('#re-save');
 const after=await status();assert.equal(after.area.toFixed(2),'70.35');assert.equal(after.ridge,9.4425);
 assert.equal(after.purlins,14);assert.deepEqual(after.limits,[-22,677.5,922.25,-30]);
 await click('#roofUndo');await click('#roofRedo');assert.deepEqual(await status(),after);
 await click('#re-frame');await L('#re-count').fill('3');await L('#re-offset').fill('200');await L('#re-beam').check();
 await click('#re-save');
 const added=await status();assert.equal(added.frame[0].y,900.25);assert.deepEqual(added.members,['post','post','post','beam']);
 await click('#roofUndo');assert.deepEqual(await status(),after);
 for(const [tool,p,q] of [['post',[100,800]],['beam',[100,800],[500,820]],['row',[40,760],[560,721]]]){
  await click('#re-new-'+tool);await at(...p);if(q)await at(...q);await click('#re-save');
 }
 const free=await status();
 assert.deepEqual(free.frame.map(f=>f.count),[1,0,2]);assert.deepEqual(free.members,['post','beam','post','post','beam']);
 assert.equal(free.frame[1].x,free.frame[0].x);assert.equal(free.frame[1].y,free.frame[0].y);
 await run(w=>{const s=w.Studio.state();w.Studio.loadProject(JSON.parse(JSON.stringify(s)));w.SingleStorey.show('roof');});
 assert.deepEqual(await status(),free);
 await click('#re-new-post');await at(100,800);assert(await L('#re-save').isDisabled());
 await click('#re-reset');await click('#roof-task-model');assert(await L('#re-layer').isHidden());
 await click('#roof-task-edges');await click('#re-layer [data-dir="2"]');
 const b=await L('#re-layer [data-dir="2"]').boundingBox();
 await page.mouse.move(b.x+40,b.y+20);await page.mouse.down();await page.mouse.move(b.x+40,b.y-15,{steps:5});await page.mouse.up();
 assert(await L('#re-save').isEnabled());await click('#re-save');assert((await status()).limits[2]<922.25);
 await click('#roofUndo');assert.deepEqual(await status(),free);
 await run(w=>w.SingleStorey.show('model'));assert(await L('#roof-task-edges').isHidden());
 await run(w=>w.SingleStorey.show('roof'));assert(await L('#roof-task-edges').isVisible());
 const threshold=await run(w=>[599.99,600,600.01].map(w.PrefabGable.count));
 assert.deepEqual(threshold,[2,2,3]);
 const layout=()=>run(w=>{
  const z=w.G.roofs[0],f=w.RoofWorkflow.trusses(z);
  const m=w.RoofStudio.model(),P=w.PrefabGable;
  return {heads:f.filter(t=>t.trussKind==='head').map(t=>0+Math.round(t.defaultPos*100)/100),
   spans:P.spans(z).map(t=>t.lengthCm),moved:f.filter(t=>t.postSeat?.extension).map(t=>[t.supported,t.postSeat.offset,t.postSeat.lip,t.postSeat.level,t.postSeat.posts.length,w.PurlinAssembly.profile(z,t,m)?.span]),
   rows:w.G.opt.frameLines.map(l=>[l.count,l.gableMode]),area:m.area.toFixed(2)};
 });
 for(const vertical of [true,false]){
  await run('w=>{const vertical='+vertical+`;const d=w.Studio.state();
   d.sistem='prefabrik';d.catiYon=vertical?'dikey':'yatay';d.opt.frameLines=[];d.roofs=[];
   const v=[[0,0],[637.5,0],[637.5,690.25],[0,690.25]];
   d.n=v.map(([a,b],i)=>({id:'n'+i,x:vertical?a:b,y:vertical?b:a}));
   d.s=v.map((_,i)=>({id:'s'+i,n1:'n'+i,n2:'n'+((i+1)%4),k:10,elemanlar:[],kSabit:true,dis:true,pfSnap:true}));
   w.Studio.loadProject(d);w.SingleStorey.show('roof');
   const pts=[[-5,-5],[642.5,-5],[642.5,695.25],[-5,695.25]].map(([a,b])=>({x:vertical?a:b,y:vertical?b:a}));
   const z=w.RoofWorkflow.makeOutline(pts,{eave:30,eaveRule:{gableMm:220,sideMm:300},type:'besik',pitch:33,h:250});
   w.RoofStudio.add(z);}`);
  await click('#re-layer [data-dir="'+(vertical?2:1)+'"]');
  await L('#re-value').fill('200');assert(await L('#re-support').isVisible());
  assert.equal(await L('#re-support').inputValue(),'auto');await click('#re-save');
  const extended=await layout();
  assert.deepEqual(extended,{heads:[0,873.25],spans:[308.75,308.75],moved:[[true,178,22,250,3,6375]],rows:[[3,'auto']],area:'68.71'});
  assert.equal(await run(w=>w.RoofMount.capture().zones[0].frames.filter(t=>t.type==='Baş').length),2);
  assert(await run(w=>w.DeskReview.collect().issues.some(i=>i.msg.includes('Statik hesap'))));
  const beams=()=>run(w=>w.JobSpec.structure().filter(j=>j.sideReturn).map(j=>j.mm));
  assert.deepEqual(await beams(),[1730,1730]);
  const sideData=await run(w=>{
   const s=w.JobSpec.structure(),list=w.LoadingList.calculate().rows,roof=w.RoofMount.capture().zones[0];
   const side=list.filter(r=>r.name==='Veranda kirişi');
   return [s.filter(j=>j.kind==='post').length,side.map(r=>[r.qty,r.netMm,r.shipLengthMm]),roof.frames.find(f=>f.postSeat).postSeat.sides.map(t=>[t.axisMm,t.netMm]),
    w.PrefabGable.returns(w.G.roofs[0]).map(t=>t.name), w.ProjectReview.current().marks.map(m=>m[1]).filter(Boolean).filter(k=>k==='side').length>0];
  });
  assert.deepEqual(sideData,[3,[[2,1730,1830]],[[1830,1730],[1830,1730]],['Saçak omegası','Saçak omegası'],true]);
  await L('#re-returns').uncheck();await click('#re-save');assert.deepEqual(await beams(),[]);
  await run(w=>{let d=w.Studio.state();w.Studio.loadProject(JSON.parse(JSON.stringify(d)));w.SingleStorey.show('roof')});
  assert.deepEqual(await beams(),[]);await click('#re-layer [data-dir="'+(vertical?2:1)+'"]');await L('#re-returns').check();await click('#re-save');
  assert.deepEqual(await beams(),[1730,1730]);
  assert.deepEqual(await run(w=>{
   const z=w.G.roofs[0],lines=w.G.opt.frameLines,r=w.PrefabGable.returns(z)[0];
   const l={...r.a,x2:r.b.x,y2:r.b.y,side:100,beam:true,w:100,h:100,count:0};
   const p={...r.point,x2:r.point.x,y2:r.point.y,count:1,beam:false,side:100};
   const check=(a,z0)=>w.PrefabGable.returns(z,[...lines,{...a,z:z0}]).length;
   return [check(l,170),check(l,240),check(p,240),check(p,250)];
  }),[2,1,2,1]);
  await L('#re-support').selectOption('2');await click('#re-save');
  assert.deepEqual((await layout()).spans,[627.5]);
  await click('#roofUndo');assert.deepEqual(await layout(),extended);
  await click('#roofRedo');assert.deepEqual((await layout()).rows,[[2,'2']]);
  await run(w=>{const s=w.Studio.state();w.Studio.loadProject(JSON.parse(JSON.stringify(s)));w.SingleStorey.show('roof');});
  assert.deepEqual((await layout()).rows,[[2,'2']]);
  await click('#re-layer [data-dir="'+(vertical?2:1)+'"]');
  await L('#re-support').selectOption('auto');await click('#re-save');
  assert.deepEqual(await layout(),extended);
  await L('#re-value').fill('210');await click('#re-save');
  assert.deepEqual((await layout()).heads,[0,883.25]);assert.equal((await layout()).moved[0][0],true);
  await click('#re-layer [data-dir="'+(vertical?0:3)+'"]');
  await L('#re-value').fill('200');await L('#re-support').selectOption('auto');await click('#re-save');
  assert.deepEqual((await layout()).heads,[-183,883.25]);assert.equal((await layout()).moved.length,2);assert.deepEqual((await beams()).sort(),[1730,1730,1830,1830]);
  await L('#re-value').fill('22');await click('#re-save');assert.deepEqual((await layout()).heads,[0,883.25]);
  assert.deepEqual(await beams(),[1830,1830]);
  const checked=await run(w=>{
   const l=w.G.opt.frameLines[0],names=w.JobSpec.structure().map(x=>x.name);
   w.JobSpec.open(2);const d=w.document.querySelector('#job309');
   d.querySelector('form').requestSubmit();
   return [names,!d.open,w.G.opt.frameLines[0].gableOwner===l.gableOwner,w.G.opt.frameLines[0].gableMode];
  });
  assert.deepEqual(checked,[['Baş makas direği','Baş makas direği','Baş makas direği','Baş makas kirişi','Yan kiriş','Yan kiriş'],true,true,'auto']);
  await run(w=>w.SingleStorey.show('roof'));
  await click('#re-new-row');
  for(const [k,v] of Object.entries({x:10,y:20,x2:610,y2:20}))await L('#re-'+k).fill(String(v));
  assert.equal(await L('#re-count').inputValue(),'2');await L('#re-x2').fill('610,01');assert.equal(await L('#re-count').inputValue(),'3');
  await L('#re-count').fill('2');await L('#re-x2').fill('630');assert.equal(await L('#re-count').inputValue(),'2');
  await click('#re-reset');
 }
 assert.deepEqual(errors,[]);console.log('OK: 4 sides, undo, redo, purlins, row, points, beam, reload, drag, 3D, moving gables, 600 cm threshold, manual overrides, supports, returns, beam allowance, labels');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
