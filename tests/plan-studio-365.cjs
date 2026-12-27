// Run with Node and Playwright. Set BROWSER_PATH to use a system Chromium build.
const {chromium} = require('playwright');
const {pathToFileURL} = require('node:url');
const path = require('node:path');
const assert = require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_PATH||undefined});
 try{
 const page=await browser.newPage({viewport:{width:1420,height:860}});
 page.setDefaultTimeout(5500);const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 const url=pathToFileURL(path.join(__dirname,'../taslaklar/odak-atolyesi/prefabrik-365.html')).href;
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
  const v=[[0,0],[600,0],[600,480],[0,480]];
  d.n=v.map(([x,y],i)=>({id:'n'+i,x,y}));
  d.s=v.map((_,i)=>({id:'s'+i,n1:'n'+i,n2:'n'+((i+1)%4),k:10,elemanlar:[],kSabit:true,dis:true,pfSnap:true}));
  d.e=[];w.Studio.loadProject(d);
  d.opt.frameLines=[{x:0,y:680,x2:600,y2:680,count:4,postPoints:[0,240,360,600].map(x=>({x,y:680})),beam:true,planFrame:true,z:240,w:100,h:100,profile:'Kutu',side:100,post:'Kutu',planKey:'plbeam',verandaFace:'s2'}];
  d.opt.postWalls=[0,2].map(j=>({id:'postwall-'+j,a:{line:'plbeam',j},b:{line:'plbeam',j:j+1},from:0,to:0,remainderFirst:false,heightCm:125}));
  w.Studio.loadProject(d);w.Studio.fit();
 });
 const wait=(ms=160)=>page.waitForTimeout(ms);
 const open=async()=>{await run(w=>{w.FoundationUI.open()});await wait()};

 // Compare the full solid to the scene, independently of mesh order and triangle indices.
 const stats=()=>run(w=>{
  const d=w.ProjectReview.current();
  const slab=d.list.filter(p=>p.kind.startsWith('foundation'));
  const frames=d.list.filter(p=>p.kind==='footRail');
  const ties=d.materials.every((r,n)=>r.steps.every(i=>d.list[i]?.mat.includes(n)))&&
   d.list.every((p,i)=>p.mat.every(n=>d.materials[n]?.steps.includes(i))&&(!p.profile||p.profile.panels.every(n=>d.list[n])));
  return {n:d.list.length,first:d.list[0].kind,second:d.list[1]?.kind,part:slab[0],count:slab.length,
   category:d.keys[0],group:d.list.filter(p=>p.group===0).length,frames:frames.length,levels:[...new Set(frames.map(p=>p.level))],ties};
 });
 const baseline=await stats();assert.equal(baseline.count,0);assert.equal(baseline.first,'footRail');
 await open();await click('#fdAuto');await click('#fdLanding');await click('#fdFromGap');await click('#fdApply');
 const check=async()=>{
  const s=await stats();
  assert.equal(s.count,1);assert.equal(s.group,1);assert.equal(s.first,'foundation');assert.equal(s.second,'footRail');
  assert.equal(s.part.name,'Zemin betonu');assert.match(s.category,/Zemin betonu$/);assert(s.ties);
  return s;
 };
 const shape=async()=>{
  const result=await run(w=>{
   const before=JSON.stringify(w.G.foundation),volume=w.FoundationData.totals(w.G.foundation).volume;
   const d=w.ProjectReview.current(),expected=[],got=[];
   const faces=w.RoofStudio.reviewScene().filter(f=>f.foundationSurface||f.kind?.startsWith('foundation'));
   for(const f of faces){
    for(let j=2;j<f.poly.length;j++){
     const tri=[f.poly[0],f.poly[j-1],f.poly[j]].map(p=>[p.x,p.y,p.z].map(n=>Math.round(100*n)).join(','));
     if(new Set(tri).size===3)expected.push(tri.sort().join('/'));
    }
   }
   for(let k=0;k<d.list[0].end;k+=4)got.push(d.tri.slice(k,k+3).map(i=>d.xyz.slice(3*i,3*i+3).join(',')).sort().join('/'));
   return {expected:expected.sort(),got:got.sort(),volume,unchanged:before===JSON.stringify(w.G.foundation),kinds:[...new Set(faces.map(f=>f.kind))]};
  });
  assert(result.unchanged);assert(result.expected.length);assert.deepEqual(result.got,result.expected);
  assert(result.kinds.includes('foundationSide'));return result;
 };
 const initial=await check();assert.equal(initial.frames,baseline.frames);assert.equal(initial.n,baseline.n+1);
 const entrance=await shape();assert(entrance.kinds.includes('foundationStep')&&entrance.kinds.includes('foundationLanding'));
 assert.match(initial.part.detail,/Giriş dahil/);
 await click('#atModes [data-at=install]');await click('#atAnimate');
 const viewer=L('#reviewDialog iframe').contentFrame();
 const player=async v=>{
  const hit=s=>v.locator(s).click(),title=()=>v.locator('#title').textContent();
  await hit('#rows .chapter:first-child');assert.equal(await title(),'Zemin betonu');
  assert.equal(await v.locator('#count').textContent(),'1 / '+initial.n);
  assert.equal(await v.locator('#rows .chapter:first-child .sub').textContent(),'1 adım');
  assert.equal(await v.locator('#diagram path').count(),2);
  if(await v.locator('#supply .attn').count()){
   const notice=await v.locator('#supply .attn').first().textContent();
   assert.match(notice,/Su basmanı/);await hit('#stockBtn');await v.locator('#filter').selectOption('unlisted');
   assert((await v.locator('#inventory').textContent()).includes(notice));await hit('#closeStock');
  }
  await hit('#next');assert.match(await title(),/Alt çerçeve/);await hit('#prev');assert.equal(await title(),'Zemin betonu');
  // Freeze the viewer clock for three frames. Motion stays enabled, concrete must stay still.
  const still=await v.locator('#again').evaluate(button=>{
   const w=button.ownerDocument.defaultView,cv=w.document.getElementById('cv'),raf=w.requestAnimationFrame;
   let tick;
   try{
    w.requestAnimationFrame=fn=>{tick=fn;return 0};
    w.document.getElementById('motion').checked=true;
    button.click();const t=w.performance.now();
    const snap=()=>cv.toDataURL();
    const a=snap();for(const ms of [110,220,330])tick(t+ms);
    const equal=a===snap();w.document.getElementById('play').click();return equal;
   }finally{w.requestAnimationFrame=raf}
  });
  assert(still);assert.equal(await title(),'Zemin betonu');
 };
 await player(viewer);
 const pending=page.waitForEvent('download');await viewer.locator('#save').click();
 const file=await pending,offline=await browser.newPage({viewport:page.viewportSize()});
 offline.on('pageerror',e=>errors.push(e.message));
 await offline.setContent(await require('node:fs/promises').readFile(await file.path(),'utf8'));
 assert.equal(await offline.locator('#title').textContent(),'Zemin betonu');await player(offline);
 await offline.close();await file.delete();
 await viewer.locator('#exit').click();await click('#atModes [data-at=plan]');
 await run(w=>{
  w.source=structuredClone(w.Studio.state());
  w.Studio.edit(()=>{w.G.foundation.landings=[]});
 });
 const plain=await check();assert.doesNotMatch(plain.part.detail,/Giriş dahil/);assert(!(await shape()).kinds.includes('foundationLanding'));
 await run(w=>{
  w.Studio.loadProject(structuredClone(w.source));
  w.Studio.edit(()=>{
   const f=w.G.foundation,l=f.landings[0];delete l.follow;l.risers=3;
   w.EntryShape.facing(f,l.edge).set(l,10);w.FoundationData.validate(f);
  });
 });
 await check();const corner=await shape();assert(corner.kinds.includes('foundationStep'));
 await run(w=>{
  w.Studio.loadProject(structuredClone(w.source));
  const b=w.BuildingStudio.current();b.levels[0].panel='Pres';w.BuildingCore.add(b,{kind:'all',panel:'Karkaslı'});b.active=0;
  w.Studio.loadProject(w.BuildingCore.pack(b));
 });
 const two=await check();assert.equal(two.levels.length,2);assert.equal(two.part.level,two.levels[0]);
 await run(w=>w.BuildingStudio.activate(1));await wait();assert(await run(w=>!w.G.foundation));
 const upper=await check();assert.equal(upper.n,two.n);assert.deepEqual(upper.part,two.part);
 assert.deepEqual(errors,[]);
 console.log('365 OK · no slab, plain slab, entrance, corner, two levels, geometry, motion, navigation, materials and offline HTML',JSON.stringify({before:baseline.n,after:initial.n,triangles:entrance.got.length,corner:corner.got.length,both:two.n}));
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
