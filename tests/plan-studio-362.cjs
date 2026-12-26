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
 const url=pathToFileURL(path.join(__dirname,'../taslaklar/odak-atolyesi/prefabrik-362.html')).href;
 await page.goto(url);
 await page.click('#homeNew');
 await page.fill('#nameBox','Modül testi');
 await page.click('#rename .primary');
 await page.waitForSelector('iframe.active');
 await page.waitForFunction(()=>document.querySelector('iframe.active')?.contentWindow?.Studio?.state()?.projectName==='Modül testi');
 page.on('dialog',d=>d.accept());
 const frame=page.locator('iframe.active').contentFrame(), L=s=>frame.locator(s), click=s=>L(s).click();
 const run=fn=>page.evaluate('('+fn+')(document.querySelector("iframe.active").contentWindow)');
 const show=async()=>{
  await click('#atModes [data-at=tour]');await click('#atStory [data-at=deck]');await click('#psTech');
 };
 const field=name=>L('#customerEditor [data-field="'+name+'"]');
 const apply=async()=>{
  await click('#customerEditor .ct-save');await page.waitForTimeout(190);
  if(await L('#customerEditor').count())throw Error(await L('#customerEditor [role=status]').textContent());
 };
 const close=async()=>{await click('#psCancel');await click('#atStory [data-at=endTour]');await page.waitForTimeout(250)};
 const preview=async()=>{
  await click('#psPreview');
  await L('#psOffline').waitFor({state:'visible',timeout:90000});
  await page.waitForTimeout(400);
  const result=await run(w=>{
   const doc=w.document.querySelector('#psPrintWindow iframe').contentDocument;
   return {pages:doc.querySelectorAll('.page').length,levels:[...doc.querySelectorAll('.tech')].map(el=>el.textContent),
    escape:!!doc.querySelector('.tech img[data-extra]'),over:[...doc.querySelectorAll('.tech')].some(p=>[...p.querySelectorAll('.tech-section')].some(s=>s.getBoundingClientRect().bottom>p.querySelector('.tech-note').getBoundingClientRect().top)),
    html:doc.querySelector('.tech')?.innerText.includes('undefined'),plan:doc.querySelector('.plan .vector').textContent};
  });
  assert.equal(result.escape,false);assert.equal(result.html,false);assert.equal(result.over,false);
  await click('#psExit');await click('#atStory [data-at=endTour]');await page.waitForTimeout(160);
  return result;
 };
 // No geometry or presentation is required for the plan-side command.
 const openPlan=async()=>{await click('#commandSettingsTab');await click('#projectTechnical')};
 assert.equal(await run(w=>w.G.segs.length),0);
 await openPlan();
 await field('kaplama').selectOption('sandvic');await field('outerPick').selectOption('EPS');
 await field('h').selectOption('280');await apply();
 assert.deepEqual(await run(w=>[w.G.opt.kaplama,w.G.opt.h,w.G.opt.customerSpec.outer]),['sandvic',280,'EPS']);
 await run(w=>w.geriAl());
 await click('#propertiesTab');
 await run(w=>{
  const d=w.Studio.state();
  d.sistem='prefabrik';d.catiYon='dikey';d.opt.frameLines=[];d.roofs=[];d.opt.osb=false;
  const v=[[0,0],[637.5,0],[637.5,690.25],[0,690.25]];
  d.n=v.map(([x,y],i)=>({id:'n'+i,x,y}));
  d.s=v.map((_,i)=>({id:'s'+i,n1:'n'+i,n2:'n'+((i+1)%4),k:10,elemanlar:[],kSabit:true,dis:true,pfSnap:true}));
  d.e=[];w.Studio.loadProject(d);
  const {run:r,item:it}=w.pfRunOf(w.getSeg('s2'));
  const bays=r.slots.filter(p=>Math.abs(p.w-125.5)<.001);
  const t=(p,width)=>((it.rev?it.L-(p.a+p.b)/2:(p.a+p.b)/2)-width/2)/it.L;
  d.e=[{id:'w1',tip_:'pencere',segId:'s2',t:t(bays[1],120),en:120,yuk:120,ad:'P4',catalogId:'p4',kapiYon:'ic',penTip:'tek-kanat',windowHand:'sag',hand:'sol'},
       {id:'d1',tip_:'kapi',segId:'s2',t:t(bays.at(-1),90),en:90,yuk:205,ad:'Sol çelik kapı',kapiYon:'ic',yan:1,mentese:'a',kapiTip:'dis',catalogId:'steel-sol',hand:'sol'}];
  w.Studio.loadProject(d);w.Studio.fit();
 });
 const gable=await run(w=>{
  const d=w.Studio.state();
  const z=w.RoofCore.defaults({w:647.5,d:700.25,x:-5,y:-5,h:d.opt.h,wallTop:d.opt.h,datum:'trim',eaves:[22,22,22,22],outline:[{x:0,y:0},{x:647.5,y:0},{x:647.5,y:700.25},{x:0,y:700.25}],edgeEaves:[160,160,160,160],overhangMode:'each',vergeWidth:220});
  d.roofs=[z];w.Studio.loadProject(d);
  const t=w.PrefabGable.plans(w.G.roofs[0])[0];if(!t)throw Error(JSON.stringify([w.G.roofs,w.PrefabGable.edges(w.G.roofs[0])]));
  d.opt.frameLines=[w.PrefabGable.row(t,'3')];
  w.Studio.loadProject(d);
  const check=()=>{const r=w.G.roofs[0],p=w.PrefabGable,edge=p.plans(r)[0];return [p.postHeight(w.G.opt.frameLines[0]),p.seat(r,edge).supported]};
  const first=check();w.optUygula('h',300);const after=check();w.geriAl();const undo=check();
  d.roofs=[];d.opt.frameLines=[];w.Studio.loadProject(d);
  return [first,after,undo];
 });
 assert.deepEqual(gable,[[250,true],[300,true],[250,true]]);
 const initial=await run(w=>{
  const d=w.Studio.state();d.roofs=[w.RoofCore.defaults({w:647.5,d:700.25,x:-5,y:-5,h:d.opt.h,wallTop:d.opt.h,datum:'trim'})];
  d.e[0].catalogId='p2';d.e[0].ad='P2';w.Studio.loadProject(d);w.Studio.fit();
  return [w.CustomerSpecs.collect().missing,w.G.roofs.length];
 });
 assert.equal(initial[1],1);assert(initial[0].includes('Dış duvar dolgusu'));
 const get=()=>run(w=>[w.G.opt.h,w.PanelProduction.system(),w.G.opt.customerSpec?.outer||'',w.G.opt.windowColor,w.G.paint3D?.roof?.code||'',w.G.elemanlar.map(e=>[e.catalogId,e.en,e.yuk]),w.G.roofs[0]?.material,w.G.opt.roofBlanketLayers,w.CustomerSpecs.collect().peaks[0]]);
 const manufacturing=()=>run(w=>{
  const rows=w.LoadingList.calculate().rows;
  const order=rows.find(r=>r.sources?.some(s=>s.roofTransfer==='blanket'));
  return {layers:order?.sources.find(s=>s.roofTransfer==='blanket').order.layers,packs:order?.qty,
   details:rows.flatMap(r=>r.sources||[]).map(s=>s.openPanelRule?.type).filter(Boolean),
   units:rows.filter(r=>r.group==='Kapı / PVC').map(r=>[r.name,r.size])};
 });
 const before=await manufacturing();
 await openPlan();
 await field('brand').fill('Test seri');await field('insulationPick').selectOption('Taş yünü');await field('outerPick').selectOption('EPS');await apply();
 assert.deepEqual(await manufacturing(),before);
 await run(w=>w.geriAl());await click('#propertiesTab');
 const old=await get();await show();
 assert.equal(await field('outer').inputValue(),'');
 await field('outerPick').selectOption('EPS');await click('#customerEditor footer [data-cancel]');assert.deepEqual(await get(),old);
 await click('#psTech');await field('outerPick').selectOption('Taş yünü');
 await field('h').selectOption('280');await field('panelSystem').selectOption('Karkaslı');
 await field('windowColor').selectOption('antrasit');await field('paint').selectOption('RAL 7016');await field('kaplama').selectOption('sandvic');
 await field('roofBlanketLayers').selectOption('2');await field('insulationPick').selectOption('Cam yünü');
 await field('scope').fill('Zemin <img data-extra> & montaj');
 await field('height0').fill('180');await field('model1').selectOption('sheet-sol');
 await field('width0').fill('6000');await click('#customerEditor .ct-save');
 assert.match(await L('#customerEditor [role=status]').innerText(),/ölç|cm|genişlik/i);assert.deepEqual(await get(),old);
 await field('width0').fill('120');await field('height0').fill('10');await click('#customerEditor .ct-save');
 assert.deepEqual(await get(),old);await field('height0').fill('180');await apply();
 const changed=await get();
 assert.deepEqual(changed.slice(0,8),[280,'Karkaslı','Taş yünü','antrasit','RAL 7016',[['p4',120,180],['sheet-sol',90,205]],'sandvic',2]);
 assert.equal(changed[8]-old[8],280-old[0]);
 const after=await manufacturing();
 assert.deepEqual([before.packs,after.packs],[5,9]);
 assert.equal(before.layers,1);assert.equal(after.layers,2);assert(after.packs>before.packs);
 assert(after.details.includes('Karkaslı'));assert.match(JSON.stringify(after.units),/1200 × 1800 mm/);
 assert.match(JSON.stringify(after.units),/Antrasit/);assert.match(JSON.stringify(after.units),/Sac kapı/);
 const out=await preview();assert.equal(out.levels.length,1);
 for(const term of ['280 cm','Karkaslı','Taş yünü','120 × 180 cm','20 cm Cam yünü','Sandviç panel','Fıratpen Garnet 70','Zemin <img data-extra> & montaj','RAL 7016'])assert(out.levels[0].includes(term),term);
 assert.match(out.plan,/120\/180/);
 await run(w=>{w.geriAl()});assert.deepEqual(await get(),old);
 await run(w=>{w.ileriAl()});assert.deepEqual(await get(),changed);
 await run(w=>{
  const d=JSON.parse(w.Studio.snapshot());w.Studio.loadProject(d);
 });
 assert.deepEqual(await get(),changed);
 assert(await run(w=>{
  const d=w.Studio.state();d.opt.customerSpec={scope:'a'.repeat(241)};try{w.PlanProject.validate(d);return false}catch{return true}
 }));
 await run(w=>{
  const b=w.BuildingStudio.current();
  w.BuildingCore.add(b,{kind:'all',panel:'Pres',roof:'move'});
  b.active=1;if(b.levels[1].plan.opt.customerSpec?.scope)throw Error('Teklif notu diğer kata taşındı');
  delete b.levels[1].plan.opt.customerSpec;
  w.Studio.loadProject(w.BuildingCore.pack(b));
 });
 await show();assert.equal(await field('outer').inputValue(),'');
 await field('outerPick').selectOption('EPS');await field('insulationPick').selectOption('Mineral Plus cam yünü');
 await field('brand').fill('Marka B');await field('model0').selectOption('p-sliding');await field('h').selectOption('300');
 await apply();
 const out2=await preview();assert.equal(out2.levels.length,2);
 assert(out2.levels[0].includes('Taş yünü')&&!out2.levels[0].includes('Marka B'));
 assert(out2.levels[1].includes('EPS')&&out2.levels[1].includes('Marka B')&&out2.levels[1].includes('Sürme')&&out2.levels[1].includes('300 cm'));
 const floors=await run(w=>{w.Studio.loadProject(JSON.parse(w.Studio.snapshot()));return w.BuildingStudio.current().levels.map(l=>[l.panel,l.plan.opt.h,l.plan.opt.customerSpec.outer])});
 assert.deepEqual(floors,[['Karkaslı',280,'Taş yünü'],['Pres',300,'EPS']]);
 await run(w=>{w.BuildingStudio.activate(0)});
 assert.equal((await get())[2],'Taş yünü');
 await run(w=>{const d=w.Studio.state();delete d.building;d.v='5';delete d.opt.customerSpec;d.projectName='Yeni yapı';w.Studio.loadProject(d)});
 assert.equal((await get())[2],'');
 const labels=await run(w=>{
  w.G.opt.doorSupply='buyer';
  return w.CustomerSpecs.collect().groups.flatMap(g=>g.rows.map(r=>r[1])).join(' ');
 });
 assert.match(labels,/Alıcı temin eder/);
 assert.deepEqual(errors,[]);
 console.log('362 OK. Empty plan, settings, manufacturing and shipping, cancellation, invalid size rollback, roof, doors, windows, print, undo, reload and two floors.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
