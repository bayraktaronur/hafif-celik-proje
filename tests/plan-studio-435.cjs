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
  await p.goto(pathToFileURL(path.resolve(__dirname,'../taslaklar/odak-atolyesi/prefabrik-435.html')).href);
  await p.click('#homeNew');await p.fill('#nameBox','Pencere ve omega');await p.click('#rename .primary');
  await p.waitForFunction(()=>document.querySelector('iframe.active')?.contentWindow?.Studio?.state()?.projectName==='Pencere ve omega');
  const f=await(await p.$('iframe.active')).contentFrame();
  const result=await f.evaluate(()=>{
   const C=RoofCore,ok=(v,t)=>{if(!v)throw Error(t)},eq=(x,y)=>Math.abs(x-y)<1e-5;
   let count=0;
   for(const angle of [0,90,180,270]){
    for(const [w,d,left,right,over] of [[254.96289,59,62.75,62.75,[0,12,12,12]],[299,51,60,38,[0,10,16,24]],[176,82,32,43,[0,12,12,12]],[226,70,52,47,[0,0,0,0]]]){
     const z=RoofStudio.make({angle,x:240,y:180,w,d,h:220,wallTop:220,material:'shingle',type:'bay',pitch:20,fasciaDepth:12,datum:'trim',eaves:[12,12,12,12],autoBay:{key:'bay',left,right},bayEaves:over});
     const peak=232+(d+over[2])*.2,apex=C.transform(z,{x:w/2,y:0});
     const m=C.calculate([z]),byType=name=>m.edges.filter(e=>e.type===name),rear=byType('bayWall');
     // Unequal slopes can continue downhill across the seam (fold).
     const joins=m.edges.filter(e=>e.type==='hip'||e.type==='fold');
     const same=v=>eq(v.x,apex.x)&&eq(v.y,apex.y)&&eq(v.z,peak);
     const ends=e=>[e.p,e.q];
     ok(rear.length===2&&joins.length===2&&byType('eave').length===3,'İki duvar dönüşü ve üç saçak '+JSON.stringify(m.edges.map(e=>e.type)));
     ok([...rear,...joins].every(e=>ends(e).filter(same).length===1),'Dört kenar tek tepede buluşmalı');
     ok(!m.lengths.ridge&&!m.lengths.hip&&joins.every(e=>e.type==='fold'||e.noRidgeCap),'Şingıl cumbadan metal mahya üretilmez');
     ok(joins.every(e=>ends(e).some(p=>eq(p.z,232)&&eq(C.untransform(z,p).y,d+over[2]))),'Ön saçağın iki köşesi');
     ok(byType('eave').every(e=>ends(e).every(v=>eq(v.z,232))),'Saçak kotu');
     ok(rear.every(e=>ends(e).every(v=>eq(C.untransform(z,v).y,0))),'Arka duvar hattı');
     const fs=C.zoneFaces(z),slopes=[...new Map(fs.map(f=>[f.key,Math.hypot(f.a,f.b)*100])).values()];
     ok(slopes.length===3&&slopes.some(n=>eq(n,20))&&fs.every(f=>eq(C.height(f,apex),peak)),'Ön eğim ve ortak tepe');
     ok(eq(fs.reduce((s,f)=>s+C.area(f.poly),0),C.area(C.footprint(z))),'Kaplama boşluğu veya üst üste yüz');
     ok(eq(RoofLevelMath.peak(z,C),peak)&&eq(RoofLevelMath.pitchForPeak(z,peak,C),20),'Kilitli tepe hesabı');
     if(eq(d,59))ok(slopes.filter(n=>eq(n,14.29648648)).length===2&&eq(247-peak,.8),'220 cm, yan %14,30 ve 8 mm');
     if(eq(d,59)){
      const alert=m.byZone[0].pitchWarning;
      ok(alert?.includes('%14,3')&&alert.includes('%20')&&m.warnings.includes(alert),'Ürün eğim kontrolü');
      ok(eq(joins.reduce((s,e)=>s+e.length,0),2.007095),'Eğimli birleşim boyu');
     }
     count++;
    }
   }
   // A closed prefab plan exercises detection and the loading list, not just roof math.
   const seed=Studio.state();
   const n=[[0,0],[502,0],[502,400],[376.5,400],[313.75,459],[188.25,459],[125.5,400],[0,400]]
     .map(([x,y],i)=>({id:'n'+i,x,y}));
   const s=n.map((p,i)=>({id:'w'+i,n1:p.id,n2:n[(i+1)%n.length].id,k:10,dis:true,kSabit:true}));
   Studio.loadProject(PlanProject.validate({...seed,sistem:'prefabrik',catiYon:'yatay',
    opt:{...PlanProject.DEFAULT_OPTIONS,h:250,cati:'besik'},n,s,e:[],r:[],roofs:[]}));
   Studio.fit();draw();
   const bay=AutoBay.levels(G).caps[0].z,warning=RoofStudio.model().byZone.find(r=>r.id===bay.id).pitchWarning;
   ok(warning&&LoadingList.calculate().jobIssues.filter(v=>v===warning).length===1,'Yükleme listesinde tek eğim uyarısı');
   const clear=C.calculate([{...bay,pitch:32}]);
   ok(!clear.byZone[0].pitchWarning,'Yeterli eğimde kaplama uyarısı yok');
   return count;
  });
  assert.equal(result,16);assert.deepEqual(errors,[]);
  console.log('435 OK · 16 tek tepeli cumba, dört yön, eşit ve farklı saçaklar, birleşim boyu ve kot');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
