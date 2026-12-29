// Run with Node and Playwright. Optional PS_CATALOG, PS_EXTRA and PS_FRAME are offline local drawings.
const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const {BROWSER_PATH,PS_APP,PS_CATALOG,PS_EXTRA,PS_FRAME}=process.env;
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:BROWSER_PATH||undefined});
 try{
  const page=await b.newPage({offline:true,viewport:{width:1560,height:940}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(20000);
  await page.goto(pathToFileURL(PS_APP||path.resolve(__dirname,'../taslaklar/odak-atolyesi/prefabrik-386.html')).href);
  await page.click('#homeNew');await page.fill('#nameBox','Veranda');await page.check('#psStartSpecs');await page.click('#rename .primary');
  await page.waitForFunction(()=>document.querySelector('iframe.active')?.contentWindow?.PlanExport);
  const f=await(await page.$('iframe.active')).contentFrame();
  page.on('dialog',d=>d.accept());
  await f.locator('#customerEditor').waitFor();await f.click('#customerEditor footer [data-cancel]');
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
  // Minimal self-contained wall and doorway. No project data required.
  const sample=await f.evaluate(()=>{
   const p=Studio.state();
   p.sistem='prefabrik';p.opt.h=250;p.opt.dis=10;p.ky=p.dy=250;
   p.n=[[5,5],[391.5,5],[391.5,391.5],[5,391.5]].map(([x,y],i)=>({id:'n'+i,x,y}));
   p.s=p.n.map((n,i)=>({id:'s'+i,n1:n.id,n2:p.n[(i+1)%4].id,k:10,kSabit:true,dis:true}));
   p.e=[{id:'entry',segId:'s2',t:(193.25-45)/386.5,en:90,yuk:200,tip_:'kapi',kapiYon:'ic',mentese:'a',yan:1,hand:'sol',kapiTip:'dis',catalogId:'sheet-sol'}];
   Studio.loadProject(PlanProject.validate(p));detectRooms();Studio.flush();
   return Studio.state();
  });
  const coords=e=>[e.segId,e.en,e.yuk,e.t,e.mentese,e.yan,e.kapiYon];
  await f.click('#atModes [data-at=model]');
  await f.evaluate(()=>{
   const items=RoofStudio.reviewScene();
   ModelInspector.pick(items.find(s=>s.openingId==='entry'&&s.material!=='panel'),0,0,{items});
  });
  const gallery=async key=>{
   await f.getByText('Görsel katalogdan değiştir',{exact:true}).click();
   await f.locator('#joineryGallery [data-product^="'+key+'-"]').first().click();
   await f.locator('#joineryGallery').waitFor({state:'detached'});
   return f.evaluate(()=>{Studio.flush();return Studio.state()});
  };
  const saved=await gallery('steel');
  assert.deepEqual(coords(saved.e[0]),coords(sample.e[0]));
  assert.equal(saved.e[0].catalogId,'steel-sol');
  const live=()=>f.evaluate(()=>RoofStudio.reviewScene().find(s=>s.openingId==='entry'&&s.material!=='panel')?.kind);
  assert.equal(await live(),'steelDoorSTL');
  assert.match((await gallery('sheet')).e[0].catalogId,/^sheet-/);
  assert.notEqual(await live(),'steelDoorSTL');
  await gallery('steel');
  assert.equal(await live(),'steelDoorSTL');
  await f.click('#atModes [data-at=plan]');
  for(const height of [250,280,300])for(const [w,h] of [[90,205],[90,200],[100,210],[80,200]]){
   for(const hand of ['sol','sag']){
    const a=await f.evaluate(({saved,height,w,h,hand})=>{
     const p=structuredClone(saved);p.opt.h=p.ky=p.dy=height;
     Object.assign(p.e[0],{en:w,yuk:h,t:(193.25-w/2)/386.5,mentese:hand==='sol'?'a':'b',hand,catalogId:'steel-'+hand});
     Studio.loadProject(PlanProject.validate(JSON.parse(JSON.stringify(p))));
     const e=G.elemanlar[0],wall=Wall3D.build(),parts=wall.parts.filter(s=>s.openingId===e.id);
     const faces=wall.surfaces.filter(s=>s.openingId===e.id&&s.material!=='panel');
     const points=faces.flatMap(s=>s.poly);
     const x=points.map(v=>v.x),z=points.map(v=>v.z);
     return {e,parts,span:Math.max(...x)-Math.min(...x),z:Math.max(...z),hardware:faces.some(s=>s.material==='hardware'),
       preview:Wall3D.opening(e).some(f=>f.kind==='steelDoorSTL'),notes:Joinery.recipe(e).notes,
       shipped:LoadingList.calculate().rows.some(r=>r.name.includes('Çelik kapı')&&r.size.includes(w*10+' × '+h*10))};
    },{saved,height,w,h,hand});
    const d=a.parts[0],special=w!==90||h!==205;
    assert.equal(a.parts.length,1);
    assert.equal(d.modelKey,'steel-'+height);
    assert.equal(d.kind,'steelDoorSTL');
    assert.equal(d.schematic,special);
    assert.equal(!!d.adapted,special);
    assert.equal(d.hingeSide,hand==='sol'?1:-1);
    assert.deepEqual([d.nominalWidthMm,d.nominalHeightMm],[w*10,h*10]);
    assert(Math.abs(a.span-d.frameWidthMm/10)<.05&&Math.abs(a.z-h)<.05,JSON.stringify(a));
    assert(a.preview&&a.hardware&&a.shipped,JSON.stringify(a));
    assert.equal(a.notes.some(t=>t.includes('Standart dışı')),special);
   }
  }
  const bad=await f.evaluate(saved=>{
   saved.s.forEach(s=>s.k=15);saved.opt.dis=15;
   Studio.loadProject(PlanProject.validate(saved));
   return Wall3D.build().parts.some(s=>s.kind==='steelDoorSTL');
  },saved);
  assert.equal(bad,false);
  console.log('PASS gallery, reopen, 24 steel assemblies, alternate wall');
  for(const [id,p,expected] of rows)for(const [level] of expected.entries()){
   const result=await f.evaluate(({p,level})=>{
    Studio.loadProject(PlanProject.validate(p));if(level)BuildingStudio.activate(level);
    const w=Wall3D.build(),loading=LoadingList.calculate().rows;
    return G.elemanlar.filter(e=>e.tip_==='kapi'&&Joinery.info(e).kind==='steel').map(e=>{
     const m=w.parts.filter(s=>s.openingId===e.id);
     return [e.en,e.yuk,m.length,m[0]?.kind,!!m[0]?.adapted,loading.some(r=>r.name.includes('Çelik kapı')&&r.size.includes(e.en*10+' × '+e.yuk*10))];
    });
   },{p,level});
   const custom=id.startsWith('P');
   assert.deepEqual(result,level?[]:[[90,custom?200:205,1,'steelDoorSTL',custom,true]],id+'.'+level);
   console.log(id,level,result);
  }
  assert.deepEqual(errors,[]);console.log('PASS',rows.reduce((n,r)=>n+r[2].length,0),'local floors');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
