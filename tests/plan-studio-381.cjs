// Run with Node and Playwright. Optional PS_CATALOG, PS_EXTRA and PS_FRAME are offline local drawings.
const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const {BROWSER_PATH,PS_APP,PS_CATALOG,PS_EXTRA,PS_FRAME}=process.env;
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:BROWSER_PATH||undefined});
 try{
  const page=await b.newPage({offline:true,viewport:{width:1560,height:940}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(12000);
  await page.goto(pathToFileURL(PS_APP||path.resolve(__dirname,'../taslaklar/odak-atolyesi/prefabrik-381.html')).href);
  await page.click('#homeNew');await page.fill('#nameBox','Veranda');await page.check('#psStartSpecs');await page.click('#rename .primary');
  await page.waitForFunction(()=>document.querySelector('iframe.active')?.contentWindow?.PlanExport);
  const f=await(await page.$('iframe.active')).contentFrame();
  page.on('dialog',d=>d.accept());
  const ui=f.locator('#customerEditor'),open=async()=>{await f.click('#technicalStart');await ui.waitFor()};
  const set=(k,v)=>ui.locator('[data-field="'+k+'"]').selectOption(String(v));
  const save=async(ok=true)=>{
   await ui.locator('.ct-save').click();
   if(ok)await ui.waitFor({state:'detached',timeout:2800}).catch(async()=>{throw Error(await ui.locator('[role=status]').innerText())});
   if(!ok)assert(await ui.count());
  };
  const state=()=>f.evaluate(()=>Studio.state());
  const checkActive=()=>f.evaluate(()=>({
   header:document.querySelector('#technicalStart').title,issues:[...CustomerSpecs.needs(CustomerSpecs.collect(),true).keys()],
   floor:G.building?.active||0,keys:CustomerSpecs.collect().missing
  }));
  assert.equal((await checkActive()).issues.length,5);
  await ui.waitFor();await ui.locator('.ct-pending-link').click();
  assert.equal(await f.evaluate(()=>document.activeElement.dataset.field),'panelSystem');
  await set('dis',15);await set('ic',10);await set('panelSystem','Pres');
  await set('outerPick','EPS');await set('innerPick','EPS');await set('paint','RAL 7016');await set('omegaType','reverse');
  await set('insulationPick','Cam yünü');await set('cati','kirma');
  await ui.locator('[data-field=egim]').fill('27');
  await ui.locator('[data-sheet=projectNo]').fill('T-381');await save();
  const first=await state();
  assert.equal(first.sheetInfo.projectNo,'T-381');assert.equal(first.opt.omega60Step,60);
  assert.deepEqual(await f.evaluate(()=>[PF.DIS,PF.IC,document.querySelector('#roofBoundaryType').value,document.querySelector('#roofDrawPitch').value]),[15,10,'kirma','27']);
  assert.equal((await checkActive()).issues.length,0);
  await f.evaluate(()=>geriAl());assert.equal((await state()).opt.ic,6);
  await f.evaluate(()=>ileriAl());assert.equal((await state()).opt.ic,10);
  await f.evaluate(d=>Studio.loadProject(d),first);
  assert.equal((await checkActive()).issues.length,0);
  assert.equal((await state()).paint3D.roof.code,'RAL 7016');
  const before=await state();await open();await set('ic',6);await ui.locator('footer [data-cancel]').click();
  assert.deepEqual(await state(),before);
  await open();await save();assert.deepEqual(await state(),before);
  console.log('PASS optional project setup, roof defaults, thickness, undo, redo, reload and cancel');
  const snapshot=()=>f.evaluate(()=>{
   const raw=LoadingList.calculate().rows;
   const data=PlanAtelier.materials();
   const spec=CustomerSpecs.collect();
   const report=JSON.stringify(data.rows.map(x=>[x.r.name,x.r.size,x.r.qty,x.marks.length]));
   return {
    floor:G.building?.active||0,issues:CustomerSpecs.needs(spec,true).size,
    heights:G.roofs.map(z=>[z.h,z.wallTop,z.pitch]),plates:raw.filter(r=>r.group==='Panel').length,
    paint:G.paint3D?.roof?.code,blanket:raw.flatMap(r=>r.sources||[]).find(s=>s.roofTransfer==='blanket')?.order?.layers,
    materials:[...new Set(Wall3D.build().surfaces.map(s=>s.layer).filter(Boolean))],
    price:FactoryCost.calculate().parts.length,bill:metrajKalemleri().length,
    mini:CeilingPanels.build()?.miniH,omega:PrefabOmega60.settings(G.opt).step,
    links:data.rows.filter(x=>x.marks.length).length,report,plan:spec.groups.flatMap(g=>g.rows.map(r=>r[1])).join(' ')};
  });
  const rows=[];
  if(PS_FRAME||PS_EXTRA){
   for(const [file,id,expect] of [[PS_FRAME,'frame',[[647.5,883.25,700.25,183]]],[PS_EXTRA,'SP251',[[898.5,825.75,507,125.5,188.25]]]]){
    if(!file)continue;
    const p=JSON.parse(fs.readFileSync(file,'utf8').match(/<script id="data" type="application\/json">([\s\S]*?)<\/script>/)[1]).projects[0].project;
    rows.push([id,p,expect]);
   }
  }
  const catalog={P511:[[763,522,125.5]],P528:[[1390,769,184.25]],P531:[[1140,1024,261]],P538:[[1014,897,124,186.75]],
   P717:[[889,846,188,63],[763,846,188,63]],P718:[[763,1024,251,125.5],[637.5,898,125]],
   P724:[[1072,837,131],[1072,779,131,445]],P725:[[1013,962,226,88,188],[1013,874,226,100]]};
  if(PS_CATALOG)for(const [id,expected] of Object.entries(catalog)){
   const folder=fs.readdirSync(PS_CATALOG).find(x=>x.startsWith(id+'-'));
   rows.push([id,JSON.parse(fs.readFileSync(path.join(PS_CATALOG,folder,id+'.json'),'utf8').replace(/^\uFEFF/,'')),expected]);
  }
  for(const [id,p,expected] of rows)for(const [level] of expected.entries()){
   await f.evaluate(({p,level})=>{Studio.loadProject(PlanProject.validate(p));if(level)BuildingStudio.activate(level)}, {p,level});
   const d=await state(),a=await snapshot();
   assert.equal(a.floor,level);
   assert.equal(a.issues,['frame','SP251'].includes(id)?5:0,id+' '+level);
   await open();await save();assert.deepEqual(await state(),d,id+' no-op');
   await open();await set('windowColor',d.opt.windowColor==='antrasit'?'beyaz':'antrasit');
   await save();const e=await state();
   assert.notEqual(e.opt.windowColor,d.opt.windowColor);
   assert.deepEqual(e.n,d.n);assert.deepEqual(e.s,d.s);assert.deepEqual(e.e,d.e);
   assert.deepEqual(e.roofs,d.roofs);assert.deepEqual(e.paint3D,d.paint3D);
   if(d.building)assert.deepEqual(e.building.levels.filter((l,i)=>i!==level),d.building.levels.filter((l,i)=>i!==level));
   await f.evaluate(()=>geriAl());assert.deepEqual(await state(),d,id+' undo');
   console.log(id,level,'missing',a.issues,'panels',a.plates,'bill',a.bill,'cost',a.price,'positioned',a.links,'blanket',a.blanket,'paint',a.paint);
   if(['P528','P531','P538'].includes(id)){
    await open();await set('h',280);await save(false);
    assert.match(await ui.locator('[role=status]').innerText(),/makas|bağlı|geçersiz|çatı|uygulanamadı/i);
    await ui.locator('footer [data-cancel]').click();assert.deepEqual(await state(),d);
   }
   if(['P511','P528','P531','P538'].includes(id)){
    assert.equal(await f.evaluate(()=>{const b=BuildingStudio.current();BuildingCore.add(b,{kind:'shell',roof:'move'});return b.levels[1].plan.paint3D?.roof?.code}),a.paint);
   }
   if(['P717','P718','P725'].includes(id)&&!level){
    await open();await set('h',280);await save();
    const upper=(await state()).roofs;
    for(const z of upper){
     const old=d.roofs.find(item=>item.id===z.id);
     assert(Math.abs(z.roofElevation-old.roofElevation-30)<.01,id+' linked roof '+z.name+' '+z.roofElevation);
     assert(Math.abs(z.h-z.roofElevation)<.01);
    }
    await f.evaluate(()=>geriAl());assert.deepEqual(await state(),d,id+' porch undo');
   }
   if(a.paint==='REF'){
    await open();
    const opt=ui.locator('[data-field=finish_gutter] option[value=REF]');
    if(await opt.count()){
     await set('finish_gutter','REF');await save();
     const result=await state();
     assert.equal(result.paint3D.gutter.hex,d.paint3D.roof.hex);
     if(JSON.stringify(result)!==JSON.stringify(d))await f.evaluate(()=>geriAl());
    }else await ui.locator('footer [data-cancel]').click();
    assert.deepEqual(await state(),d);
   }
   if(id==='P725'&&!level){
    await f.click('#atModes [data-at=tour]');await f.click('#atStory [data-at=deck]');
    for(const id of ['plan1','tech1']){
     await f.click('#csList [data-id='+id+'] [data-show]');await f.click('#psTech');assert.equal(await ui.count(),0);
    }
    await f.fill('#clientSheets [name=code]','TEST-381');
    await f.fill('#clientSheets [name=place]','Test yeri');
    await f.click('#csApply');await f.click('#atStory [data-at=endTour]');
    assert.equal((await state()).sheetInfo.projectNo,'TEST-381');
    assert.equal((await state()).sheetInfo.location,'Test yeri');
    await open();
    assert.equal(await ui.locator('[data-sheet=projectNo]').inputValue(),'TEST-381');
    await ui.locator('[data-sheet=projectNo]').fill('TEST-382');
    await save();
    assert.equal((await state()).clientDeck.code,'TEST-382');
   }
   if(id==='frame'){
    await open();await set('panelSystem','Pres');await set('outerPick','EPS');await set('innerPick','EPS');await set('paint','RAL 7016');
    await set('insulationPick','Taş yünü');await set('roofBlanketLayers',2);await set('ceilingMode','board');
    await set('omegaType','reverse');await set('finish_gutter','follow');
    await ui.locator('[data-sheet=location]').fill('Test');await ui.locator('[data-field=scope]').fill('kontrol edin');
    await save();const b=await snapshot();console.log('example',JSON.stringify({...b,report:undefined,plan:b.plan.slice(0,286)}));
    assert.equal(b.issues,0);assert.equal(b.blanket,2);assert.equal(b.omega,60);assert.equal(b.paint,'RAL 7016');
    assert.match(b.plan,/Pres pano/);assert.match(b.plan,/20 cm Taş yünü/);assert.match(b.plan,/RAL 7016/);
    assert(b.materials.includes('eps'));assert(b.links>0&&b.price>0&&b.bill>0&&b.plates);assert.notEqual(b.report,a.report);
    assert.equal(await f.evaluate(()=>Paint3D.paintEdge({kind:'rainGutter'})),'#383e42');
    const saved=await state();await f.evaluate(d=>Studio.loadProject(d),saved);
    assert.deepEqual(await snapshot(),b);await open();await set('paint','RAL 3009');
    await ui.locator('[data-field=width0]').fill('6000');await save(false);
    await ui.locator('footer [data-cancel]').click();assert.deepEqual(await state(),saved);
    await f.click('#atModes [data-at=install]');await f.locator('#atItems button').first().waitFor();
    await open();await set('paint','RAL 3009');await save();
    assert.equal((await state()).paint3D.roof.code,'RAL 3009');
    await f.click('#atModes [data-at=list]');await f.locator('#atItems button').first().waitFor();
    await f.click('#atModes [data-at=plan]');
    await f.click('#atModes [data-at=tour]');await f.click('#atStory [data-at=deck]');await f.locator('#csList').waitFor();
    await f.click('#csList [data-id=tech0] [data-show]');
    assert.match(await f.locator('#csEdit').textContent(),/RAL 3009/);
    await f.fill('#clientSheets [name=code]','DRAFT-381');
    await f.click('#psTech');await set('paint','RAL 7016');
    await ui.locator('[data-sheet=location]').fill('Test ortak');await save();
    assert.equal(await f.locator('#clientSheets [name=place]').inputValue(),'Test ortak');
    assert.equal(await f.locator('#clientSheets [name=code]').inputValue(),'DRAFT-381');
    assert.match(await f.locator('#csEdit').textContent(),/RAL 7016/);
    await f.click('#psCancel');await f.click('#atStory [data-at=endTour]');
    assert.equal((await state()).paint3D.roof.code,'RAL 7016');
   }
  }
  assert.deepEqual(errors,[]);console.log('PASS',rows.reduce((n,r)=>n+r[2].length,0),'local floors');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
