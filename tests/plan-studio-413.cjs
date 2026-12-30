// Synthetic, offline. No customer file or price list required.
'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_PATH||undefined});
 const errors=[];
 try{
  const p=await browser.newPage({offline:true,viewport:{width:1500,height:920}});
  p.setDefaultTimeout(16000);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('dialog',d=>d.dismiss());
  await p.goto(pathToFileURL(path.resolve(__dirname,'../taslaklar/odak-atolyesi/prefabrik-413.html')).href);
  await p.click('#homeNew');await p.fill('#nameBox','Mahya denetimi');await p.click('#rename .primary');
  await p.waitForFunction(()=>document.querySelector('iframe.active')?.contentWindow?.Studio?.state()?.projectName==='Mahya denetimi');
  const f=await(await p.$('iframe.active')).contentFrame();
  const result=await f.evaluate(()=>{
   const line=(a,b,y=0,id='top')=>({zoneId:id,p:{x:a/10,y,z:50},q:{x:b/10,y,z:50}});
   const stock=LoadingRoofBridge.ridgeStock;
   const tests=[2800,5400,8000,8000.1,8070,8260,8261,8262,8298,8300,8400,8401].map(size=>{
    const r=stock([line(0,size)]).runs[0],o=RidgeLap.option(r);
    return [r.qty,o?.max??null,RidgeLap.allowed(o?.max,o)];
   });
   const pair=stock([line(0,4000),line(8070,4000),line(0,8070,10)]);
   const key=RidgeLap.key(pair.runs[0]);
   const adjust=(mm,s=pair)=>RidgeLap.apply(s,[{key,mm}]).qty;
   const moved=stock([line(20,8090)]);
   const reverse=stock([line(8070,0)]);
   let blocked=0;
   for(const bad of [0,50,51,69,165.1,200,'165',null]){
    try{LoadingCore.validate({adjustments:[],manual:[],ridgeLaps:[{key,mm:bad}]})}catch{blocked++}
   }
   return {tests,qty:pair.qty,changes:[adjust(165),adjust(166),adjust(69),adjust(165,moved),adjust(165,reverse)],
    other:RidgeLap.apply(stock([line(0,8070)],2500,0),[{key,mm:165}]).qty,blocked};
  });
  assert.deepEqual(result,{tests:[[1,null,false],[2,null,false],[3,null,false],[4,199,true],[4,165,true],
    [4,70,true],[4,69,false],[4,69,false],[4,51,false],[4,null,false],[4,null,false],[4,null,false]],
    qty:8,changes:[7,8,8,4,3],other:4,blocked:8});
  const blank=await f.evaluate(()=>Studio.state());
  const start=async len=>f.evaluate(({blank,len})=>{
   document.getElementById('loadingDialog').close();
   const w=len/10-54;
   const n=[[0,0],[w,0],[w,512],[0,512]].map(([x,y],i)=>({id:'n'+i,x,y}));
   const s=n.map((_,i)=>({id:'w'+i,n1:'n'+i,n2:'n'+((i+1)%4),k:10,kSabit:true,dis:true}));
   const roofs=[{id:'test',name:'Deneme',type:'besik',group:'ana',x:0,y:0,w,d:512,h:250,angle:0,pitch:960/2900*100,ridge:50,eaves:[27,27,34,34],material:'sandvic',width:100,packageArea:2.52,fire:5,allowance:0,maxLength:0,lap:20,parapet:0,gutters:true,wallTop:250}];
   Studio.loadProject(PlanProject.validate({...blank,n,s,e:[],roofs,sistem:'prefabrik',catiYon:'yatay'}));
   LoadingList.open();
  },{blank,len});
  const get=()=>f.evaluate(()=>{
   const rows=LoadingList.calculate().rows;
   const r=rows.find(r=>r.name==='Düz mahya');
   const cost=FactoryCost.calculate().rows.find(x=>x.label===r.name);
   const csv=LoadingCore.csv(rows,{project:'Test',version:'413',date:'',orphan:0});
   const run=r.sources[0].ridgeStock.runs[0],d=Studio.state();
   return {qty:r.qty,calculated:r.calculated,lap:run.lapMm??200,length:run.lengthMm,
    status:r.status,detail:r.reason,cost:[cost?.qty,cost?.note],csv:csv.includes('165 mm özel bindirme'),
    other:JSON.stringify([d.s,d.n,d.roofs,d.e,rows.filter(v=>v!==r).map(x=>[x.name,x.calculated,x.qty])])};
  });
  const apply=f.locator('#ridgeLaps .rl-apply'),input=f.locator('#ridgeLaps input');
  for(const len of [8300,8298,8262,8260]){
   await start(len);
   assert.equal((await get()).qty,4);
   assert.equal(await apply.count(),+(len===8260));
   assert.equal(await f.locator('#ridgeLaps .rl-line').count(),+(len!==8300));
  }
  await start(8070);
  const purlins=()=>f.evaluate(()=>LoadingList.calculate().rows.find(r=>r.name==='Omega aşık').sources.map(s=>s.purlinRule).map(r=>[Math.round(r.stationMm*100)/100,r.spacingMm,r.lengthMm,r.n4200,r.overlapMm]));
  const side=[0,342,1142,1942,2742,2934.77].map(mm=>[mm,800,8070,2,330]);
  assert.deepEqual(await purlins(),side.concat(side));
  // Same slope length on both sides of each comparison, no drawing overrides.
  const auto=await f.evaluate(()=>[[3018.025,800],[4974.538,800],[4870.468,800],[4651.921,800],
    [4324.101,400],[4318.898,350],[4974.538,350],[2925.14,800]].map(([L,step])=>{
    const a=RoofCore.purlinStations(L,step).positions;
    const mm=v=>Math.round(v*1000)/1000;
    return [a.length,mm(a[0]),mm(a[1]),mm(a.at(-2)-a.at(-3)),mm(a.at(-1)-a.at(-2)),mm(L-a.at(-1))];
  }));
  assert.deepEqual(auto,[[6,0,342,800,156.025,120],[8,0,342,800,512.538,120],
    [8,0,342,800,408.468,120],[8,0,342,800,189.921,120],
    [12,0,342,400,262.101,120],[13,20,362.48,350,306.418,150],
    [15,20,362.48,350,262.058,150],[6,0,342,431.57,431.57,120]]);
  const a=await get();
  assert.equal(a.length,8070);assert.equal(a.qty,4);
  assert.equal(await input.inputValue(),'165');
  for(const v of ['69','166','','75.2']){await input.fill(v);assert(await apply.isDisabled())}
  await input.fill('150');assert.match(await f.innerText('#ridgeLaps'),/30 mm fazla/);
  await input.fill('165');await apply.click();
  const b=await get();
  assert.deepEqual(await purlins(),side.concat(side));
  assert.equal(b.qty,3);assert.equal(b.calculated,3);assert.equal(b.lap,165);
  assert.equal(b.other,a.other);assert.equal(b.cost[0],3);
  assert.match(b.cost[1],/165 mm özel bindirme/);assert(b.csv);
  await f.evaluate(()=>{document.getElementById('loadingDialog').close();geriAl()});
  assert.deepEqual(await get(),a);
  await f.evaluate(()=>ileriAl());assert.deepEqual(await get(),b);
  await f.evaluate(()=>Studio.loadProject(PlanProject.validate(structuredClone(Studio.state()))));
  assert.deepEqual(await get(),b);
  await f.evaluate(()=>{const d=Studio.state();d.roofs[0].w+=1;Studio.loadProject(PlanProject.validate(d));LoadingList.open()});
  assert.equal((await get()).qty,4);assert.match(await f.innerText('#ridgeLaps'),/ayar.*kullanılmadı/);
  await start(8070);assert.deepEqual(await get(),a);
  await apply.click();await f.getByText('200 mm’ye dön',{exact:true}).click();
  assert.deepEqual(await get(),a);assert.deepEqual(errors,[]);
  // Add a second independent ridge. Its one piece needs no overlap.
  await f.evaluate(()=>{
   document.getElementById('loadingDialog').close();
   const d=Studio.state();
   d.roofs.push({...d.roofs[0],id:'other',name:'Ek hat',x:840,w:150,d:320});
   Studio.loadProject(PlanProject.validate(d));LoadingList.open();
  });
  assert.equal((await get()).qty,5);
  await apply.click();
  assert.equal((await get()).qty,4);
  await f.locator('#loadClose').click();
  const pieces=await f.evaluate(()=>ProjectReview.current().list.filter(p=>p.kind==='ridgeCap').map(p=>p.detail));
  assert.equal(pieces.length,4);
  assert.equal(pieces.filter(t=>t.includes('165 mm')).length,3);
  assert.equal(pieces.filter(t=>t.includes('Eksiz')).length,1);
  assert.deepEqual(errors,[]);
  console.log('PASS · 413 · purlin positions and straight ridge · thresholds, separate runs, manual choice, cost, CSV, undo/redo, reload, resize and reset');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
