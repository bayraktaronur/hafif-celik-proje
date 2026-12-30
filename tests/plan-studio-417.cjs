// Synthetic walls only. No customer files, drawings or pricing.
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
  p.on('dialog',d=>d.accept());
  await p.goto(pathToFileURL(path.resolve(__dirname,'../taslaklar/odak-atolyesi/prefabrik-417.html')).href);
  await p.click('#homeNew');await p.fill('#nameBox','Pano denetimi');await p.click('#rename .primary');
  await p.waitForFunction(()=>document.querySelector('iframe.active')?.contentWindow?.Studio?.state()?.projectName==='Pano denetimi');
  const f=await(await p.$('iframe.active')).contentFrame();
  const result=await f.evaluate(()=>{
   const blank=Studio.state();
   const n=[{id:'a',x:0,y:0},{id:'b',x:507,y:0},{id:'c',x:507,y:502},{id:'d',x:0,y:502}];
   const s=[['a','b'],['b','c'],['c','d'],['d','a']].map(([n1,n2],i)=>({id:'s'+i,n1,n2,k:10,kSabit:true,dis:true}));
   const o={id:'o',tip_:'pencere',segId:'s0',en:160,yuk:160,t:(507-160)/1014,penTip:'cift-kanat',kapiTip:'ic'};
   const d={...blank,catiYon:'dikey',n,s,e:[o]};
   function wall(data){
    Studio.loadProject(PlanProject.validate(data));Studio.fit();draw();
    const r=pfAnaliz().runs.find(r=>r.owner.id==='s0');
    return {widths:r.slots.map(p=>p.w),inWindow:r.slots.filter(p=>p.b>173.5&&p.b<333.5).length,
     frame:r.slots.filter(p=>p.el).map(p=>[p.a,p.b]),special:pfWindowSeams(r),
     guards:[{makasParalel:true},{cfg:{explicit:true}},{cfg:{ters:true}},{cfg:{izgara:false}},
      {birlesim:[20]},{cornerExtension:true},{stepT:true},{s1:r.s1+1}].map(x=>pfWindowCourse({...r,...x})===null)};
   }
   const initial=wall(d),saved=Studio.state(),again=wall(saved);
   const paired=()=>{
    const list=LoadingList.calculate().rows;
    const row=list.find(x=>x.packing?.some(b=>b.site&&b.parts.length===2));
    const bin=row.packing.find(b=>b.site&&b.parts.length===2);
    const src=row.sources.filter(s=>s.stockRule.pairKey);
    const cost=FactoryCost.calculate().rows.find(x=>x.label.startsWith('Dolu stok pano'));
    const fill=WallFill.panels().filter(p=>p.pairKey);
    const used=WallFill.groups(fill,{outer:'EPS',inner:'EPS'})[0].used;
    const notes=ProjectReview.current().list.filter(x=>x.detail.includes('İki 400 mm')).length;
    return {cuts:bin.parts.map(p=>p.cutMm),left:bin.leftoverMm,qty:row.qty,positions:row.calculated,priceQty:cost.qty,
     csv:LoadingCore.csv(list).includes('iki parça aynı panodan montajda kesilir'),notes,used,
     separate:LoadingCore.solidPacking([src[0],{...src[1],stockRule:{...src[1].stockRule,pairKey:'other'}}]).length,
     single:LoadingCore.solidPacking([src[0]])[0].used};
   };
   const stock=paired();
   const manual=[120.5,125.5,125.5,125.5];
   const override=wall({...d,s:s.map((x,i)=>i?x:{...x,pnlCfg:{explicit:true,dizi:manual}})});
   function skip(change){
    Studio.loadProject(PlanProject.validate({...d,e:[{...o,...change}]}));
    return !pfWindowCourse(pfAnaliz().runs.find(r=>r.owner.id==='s0'));
   }
   const exclusions=[skip({t:o.t+.01}),skip({en:120,t:(507-120)/1014}),skip({tip_:'kapi'})];
   const inner=()=>{
    const n=[{id:'a',x:0,y:0},{id:'b',x:251,y:0},{id:'c',x:251,y:125.5},{id:'x',x:251,y:-122.5},
      {id:'e',x:502,y:125.5},{id:'f',x:502,y:-376.5},{id:'g',x:0,y:-376.5}];
    const s=[['a','b'],['b','c'],['x','b'],['c','e'],['e','f'],['f','g'],['g','a']].map(([n1,n2],i)=>
     ({id:'s'+i,n1,n2,k:i===2?6:10,kSabit:true,dis:i!==2}));
    Studio.loadProject(PlanProject.validate({...blank,catiYon:'dikey',n,s,e:[]}));
    return pfAnaliz().runs.find(r=>r.owner.id==='s2');
   };
   const run=inner(),panel=run.slots[0],site=(p,review,bay)=>LoadingCore.siteStockMm(p,review,bay,{...run,slots:[p]});
   const rules=[{}, {k:10},{dis:true},{w:117},{w:117.6},{acik:'pencere'},{el:{}},{w:40}].map(x=>site({...panel,...x}));
   rules.push(site(panel,true),site(panel,false,true));
   rules.push(LoadingCore.siteStockMm(panel,false,false,{...run,slots:[panel,panel]}));
   const cut=LoadingCore.panelCutMm(panel,run),stockRule={heightMm:2500,thicknessMm:60,siteStockMm:site(panel),layoutCm:panel.w,cutMm:cut};
   const row=LoadingCore.build([{group:'Panel',name:'Dolu panel',source:{id:'p1',stockRule}}]).rows.find(r=>r.packing);
   return {initial,again,override,exclusions,rules,stock,cut,qty:row.qty,cutting:row.cutting,bin:row.packing[0]};
  });
  assert.deepEqual(result.initial.widths,[125.5,40,166,40,125.5]);
  assert.equal(result.initial.inWindow,0);
  assert.deepEqual(result.initial.frame,[[170.5,336.5]]);
  assert.ok(result.initial.special&&result.initial.guards.every(Boolean));
  assert.deepEqual(result.again,result.initial);
  assert.deepEqual(result.override.widths,[120.5,125.5,125.5,125.5]);
  assert.equal(result.override.special,false);
  assert.ok(result.exclusions.every(Boolean));
  assert.deepEqual(result.rules,[1250,...Array(10).fill(null)]);
  assert.deepEqual(result.stock.cuts,[400,400]);
  assert.equal(result.stock.left,null);
  assert.equal(result.stock.qty,result.stock.positions-1);
  assert.equal(result.stock.priceQty,result.stock.qty);
  assert.equal(result.stock.separate,2);
  assert.equal(result.stock.single,1250);
  assert.equal(result.stock.notes,2);
  assert.equal(result.stock.used,3.125);
  assert.ok(result.stock.csv);
  assert.equal(result.cut,1170);
  assert.equal(result.qty,1);
  assert.match(String(result.cutting),/1250 mm tam sevk.*1170 mm/);
  assert.equal(result.bin.leftoverMm,null);
  console.log('PASS 417 · 166 cm pencere panosu, iki 400 mm ve 1170 mm saha kesimleri');
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
