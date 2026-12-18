// Run from repository root with Node and Playwright. No customer data is used.
const path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
let pw;
try{pw=require('playwright')}catch{pw=require(path.resolve(path.dirname(process.execPath),'../node_modules/playwright'))}
(async()=>{
 const browser=await pw.chromium.launch({headless:true,args:['--disable-webgl','--disable-background-networking'],executablePath:process.env.EDGE_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
 try{
  const page=await browser.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(pathToFileURL(path.resolve(process.argv[2]||'taslaklar/odak-atolyesi/prefabrik-257.html')).href);
  await page.waitForFunction(()=>window.LoadingCore&&window.FactoryCost&&window.Studio);
  const test=await page.evaluate(async()=>{
   const C=LoadingCore,F=FactoryCost;
   const a={x:0,y:0,id:'a'},b={x:500,y:0,id:'b'},c={x:500,y:200,id:'c'},d={x:0,y:200,id:'d'};
   const segs=['ab','bc','cd','da'].map(([n1,n2],i)=>({n1,n2,k:10,dis:true,id:i,tip:i?'veranda':undefined}));
   const zone={id:'test',x:0,y:0,angle:0,w:500,d:200,type:'besik',eaves:[12,20,30,40]};
   const edge=(x,X,type='eave')=>({zoneId:zone.id,p:{x,y:240},q:{x:X,y:240},type});
   const classify=(edges,z=zone)=>C.omegaBeamRule(RoofCore,[z],edges)(c,d,5,5,10);
   const edges=[edge(-12,235),edge(235,520),{zoneId:zone.id,p:{x:520,y:-30},q:{x:520,y:240},type:'verge'}];
   const contact=C.omegaBeamRule(RoofCore,[zone],edges);
   const profiles=C.topProfiles([a,b,c,d],segs,[{tip:'veranda',nodeIds:['a','b','c','d']}],()=> 'x',contact);
   const u=(count,width)=>C.build(Array.from({length:count},(_,i)=>{
    const uRule=C.uProduct(width,250);return {group:'Metal',name:'Çektirme U',size:uRule.size,source:{id:'u'+i,uRule}}
   })).rows[0]?.qty??0;
   const items=[{group:'Metal',name:'Saçak omegası',size:'100 × 2500 mm',source:{id:'eave',omegaRule:{lengthCm:520}}}];
   const sheet=(width,cfg)=>C.build(items,cfg,width).rows.find(r=>r.name==='Saçak sacı');
   const old=sheet(200),fresh=sheet(),cfg={adjustments:[{key:old.key,basis:old.basis,qty:5,reason:'Özel sipariş',referenceId:''}],manual:[]};
   const book=LoadingXlsx.create([],{},[{title:'Test',widths:[10,30,20,12,12,12],table:[['Test'],[''],[''],['S.No','Malzeme','Malzeme Ölçüsü','Adet','Birim Fiyatı','TOPLAM'],[1,'Saçak Sacı ( Eski Makas )','200*2800',3,12,36],[2,'Saçak Sacı (Yeni)','300*2800',4,20,80],[null,null,null,'GENEL TOPLAM',null,116]]}]);
   const ref=await F.orderFile(new File([book],'test.xlsx'));
   const rates={paint:6,'kg-eave':6};
   const calc=()=>F.calculate({rates},[old],[]);
   const missing=calc().rows[0].total;
   rates['kg-eave200']=2;
   const report=F.compare(calc(),ref);
   return {
    contacts:[classify(edges),classify([edge(0,220)]),classify([...edges,edge(20,45,'verge')]),classify(edges,{...zone,parapet:15}),classify([edge(0,500,'high')]),contact(d,c,5,5,10)],
    profiles:profiles.map(r=>r.name),u:[u(0,6),u(1,6),u(11,6),u(11,10)],
    sheets:[old.size,old.qty,old.sources[0].sheetRule.overlapMm,fresh.size,fresh.qty,sheet(200,cfg).qty,sheet(300,cfg).qty,C.build(items,cfg,300).orphan.length],
    costs:[missing,ref.items.map(r=>r.id),report.known.length,report.diff]
   };
  });
  assert.deepEqual(test.contacts,['eave','review','review','review','high','eave']);
  assert.deepEqual(test.profiles,['Duvar omegası','Baş makas omegası','Saçak omegası','Omega — yön kontrolü']);
  assert.deepEqual(test.u,[0,2,12,14]);
  assert.deepEqual(test.sheets,['200 × 2800 mm',3,300,'300 × 2800 mm',3,5,3,1]);
  assert.deepEqual(test.costs,[null,['eave200','eave'],1,0]);
  assert.deepEqual(errors,[]);
  console.log('PASS 257 roof contacts, veranda, U spares, sheet widths, quantity overrides, XLSX comparison and weight isolation');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
