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
 const url=pathToFileURL(path.join(__dirname,'../taslaklar/odak-atolyesi/prefabrik-333.html')).href;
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
 assert.deepEqual(errors,[]);console.log('OK: 4 sides, undo, redo, purlins, row, points, beam, reload, drag, 3D');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
