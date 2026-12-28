// Optional local SP251 regression. Usage: node tests/plan-studio-377-veranda.cjs project.html reference.dxf
// Uses an isolated offline browser context. No customer files or screenshots are copied to the repository.
if(!process.argv[2]||!process.argv[3])throw new Error('Expected SP251 377 project HTML and reference DXF');
const fs=require('fs'),{chromium}=require('playwright'),{pathToFileURL}=require('url'),assert=require('assert/strict');
(async()=>{
const b=await chromium.launch({headless:true,executablePath:process.env.BROWSER_PATH});try{
 const p=await b.newPage({viewport:{width:1440,height:920},offline:true,acceptDownloads:true}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(10000);
 await p.goto(pathToFileURL(process.argv[2]).href);
 await p.waitForFunction(()=>document.querySelector('iframe.active')?.contentWindow?.PrefabOmega60);
 const f=await(await p.$('iframe.active')).contentFrame();
 const read=path=>fs.readFileSync(path,'utf8').replace(/^\uFEFF/,'');
 const state=async()=>f.evaluate(()=>{
  const j=Studio.state(),parts=PrefabOmega60.build().parts,rev=ProjectReview.current(),list=LoadingList.calculate();
  return {parts,geo:JSON.stringify([j.n,j.s,j.r,j.roofs,j.fixtures]),pick:j.opt.omega60Faces,
   model:rev.list.filter(r=>r.kind==='omega60').map(r=>r.line.slice(0,4)),desc:rev.list.filter(r=>r.kind==='omega60').map(r=>r.detail),
   load:list.rows.flatMap(r=>r.sources.filter(s=>s.omegaSpan).map(s=>s.omegaSpan)).map(({a,b})=>[a.x,a.y,b.x,b.y]),
   stock:list.rows.filter(r=>/omega/i.test(r.name)).map(r=>[r.name,r.size,r.calculated,r.qty,r.warning,r.cutting])};
 });
 const check=(s,len)=>{
  const xy=s.parts.map(({a,b})=>[a.x,a.y,b.x,b.y]).sort();
  assert.deepEqual(s.model.sort(),xy,'3D');assert.deepEqual(s.load.sort(),xy,'liste');
  assert.equal(xy.length,11);assert.deepEqual(xy.filter(r=>r[1]===632.5),[507,632.5,758].map(x=>[x,632.5,x,len]));
  const row=s.stock.find(v=>v[1]==='60 × 2500 mm');
  const long=s.stock.find(v=>v[1]==='60 × 3660 mm');
  if(len===820.75){
   assert.deepEqual(row.slice(2,4),[9,null]);
   assert.equal(long[2],1);
   assert.match(row[4],/3 hat.*1\.782,5 mm.*1\.882,5 mm.*teyidi/);
   assert.equal(s.desc.filter(t=>/Net açıklık 1\.782,5 mm.*Yerleşim 1\.882,5 mm.*1\.880 mm/.test(t)).length,3);
  }else{
   assert.deepEqual(row.slice(2,4),[7,7]);
   assert.equal(long[2],2);
  }
 };
 const start=await state();
 check(start,820.75);
 await f.click('#atNavigation [data-at=ceiling]');await f.click('#omegaRoof');
 await f.locator('#omegaFirst').evaluate(el=>el.open=true);await f.selectOption('#omegaRoom','e165');await p.waitForTimeout(260);
 console.log('face',await f.innerText('#omegaFaces'));
 await p.setViewportSize({width:1280,height:720});await p.waitForTimeout(280);assert(await f.isVisible('#omegaFaces [data-segment="wall22"]'));
 await p.setViewportSize({width:1440,height:920});
 const face='#omegaFaces select[data-segment="wall22"]';
 assert.equal(await f.inputValue(face),'outer');
 await f.setInputFiles('#omegaDxf',process.argv[3]);
 await f.waitForFunction(()=>{const s=document.querySelector('#omegaCompareStatus').textContent;return s&&!s.includes('okunuyor')});
 const status=await f.textContent('#omegaCompareStatus');console.log(status);assert.match(status,/10 \/ 11/);
 assert(!await f.isVisible('#omegaSuggest'));
 const pending=p.waitForEvent('download');await f.click('#omegaCsv');const save=await pending;
 const csv=read(await save.path());assert.equal(csv.split('\n').filter(l=>l.includes('1882,5')&&l.includes('1782,5')&&l.includes('1880')).length,3);
 await f.selectOption(face,'inner');check(await state(),820.75);
 await f.click('#omegaClose');await f.click('#omegaRoof');await f.selectOption('#omegaRoom','e165');assert.equal(await f.inputValue(face),'outer');
 await f.selectOption(face,'inner');await f.click('#omegaSave');await f.click('#omegaClose');
 const inside=await state();check(inside,810.75);assert.equal(inside.geo,start.geo);
 assert.deepEqual(inside.parts.filter(r=>r.roomId!=='e165'),start.parts.filter(r=>r.roomId!=='e165'));
 await f.evaluate(()=>geriAl());check(await state(),820.75);await f.evaluate(()=>ileriAl());check(await state(),810.75);
 await f.evaluate(()=>PrefabOmega60.open());await f.selectOption('#omegaRoom','e165');await f.selectOption(face,'outer');await f.click('#omegaSave');await f.click('#omegaClose');
 const j=await f.evaluate(()=>Studio.state());await f.evaluate(j=>Studio.loadProject(PlanProject.validate(j)),j);check(await state(),820.75);
 assert.deepEqual(errors,[]);console.log('PASS 377 SP251 geometry, 3D, list, CSV, CAD, undo/redo, restore');
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
