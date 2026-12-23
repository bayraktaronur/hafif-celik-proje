// Synthetic plan only. Test live catalog, wall, quote, reload and customer review.
const assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),path=require('node:path');
const {chromium}=require('playwright');
const file=path.resolve(process.env.APP||path.join(__dirname,'../taslaklar/odak-atolyesi'),'prefabrik-306.html');
function plan(){
 const n=[[5,5],[768,5],[768,391.5],[5,391.5]].map(([x,y],i)=>({id:'n'+i,x,y}));
 const s=n.map((_,i)=>({id:'s'+i,n1:'n'+i,n2:'n'+((i+1)%4),k:10,kSabit:true}));
 return {v:'5',sistem:'prefabrik',projectName:'Kapı kontrolü',n,s,e:[],r:[],ky:280,dy:320,fire:10,
  opt:{dis:10,ic:10,h:280},catiYon:'dikey',settings:{defaultK:10,panelDrawMode:'mixed',inputUnit:'panel'}}
}
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.BROWSER_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',args:['--disable-webgl','--disable-background-networking']});
 try{
  const p=await b.newPage({viewport:{width:1500,height:980}}),errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.setDefaultTimeout(12000);
  await p.goto(pathToFileURL(file).href);await p.waitForFunction(()=>window.PlanAtelier&&window.ProjectReview);
  const reset=()=>p.evaluate(data=>{Studio.loadProject(data);setTool('sec');Studio.fit()},plan());
  await reset();
  const tests=await p.evaluate(()=>{
   const results=[];
   function ok(x,msg){if(!x)throw Error(msg)}
   const sample=k=>({...OpeningCatalog.find(c=>c.id===k),id:'test',catalogId:k});
   ok(OpeningCatalog.filter(c=>c.tip_==='kapi').every(c=>!/^P[12]\b/.test(c.ad)),'Door code still displayed');
   ok(sample('p1').ad==='P1'&&sample('p2').ad==='P2','Window codes changed');
   for(const height of [250,280,300,270]){
    G.opt.h=height;
    for(const key of ['sheet-sol','sheet-sag','panic-sol','panic-sag','double-sheet','p1-special','p2-special']){
     const e=sample(key),sheet=!key.includes('special');
     const f=Wall3D.opening(e),d=Joinery.info(e),bom=Joinery.recipe(e).items;
     ok(f.length>50&&f.every(x=>x.poly.every(v=>Number.isFinite(v.x+v.y+v.z))),key+' invalid');
     const extent=f.flatMap(t=>t.poly.map(a=>a.z));
     ok(Math.abs(Math.max(...extent)-e.yuk)<.01&&Math.abs(Math.min(...extent))<.01,key+' height');
     if(sheet){
      ok(Joinery.loading(e).name.includes('RAL 9001'),key+' finish missing');
      const painted=f.filter(v=>['doorLeaf','doorFrame','doorTrim'].includes(v.material));
      ok(painted.length>50&&painted.every(v=>v.color==='#efebdc'),key+' wrong finish');
      if(key.startsWith('panic')){
       const bar=f.filter(x=>x.detail==='panicBar'),handle=f.filter(x=>x.detail==='handle');
       ok(bar.length&&handle.length&&Math.max(...handle.flatMap(t=>t.poly.map(a=>a.y)))<Math.max(...bar.flatMap(t=>t.poly.map(a=>a.y))),key+' bar side');
       ok(bom.find(c=>c.name==='Panik bar')?.qty===1,'bar kit')
      }
      if(key==='double-sheet'){
       ok(new Set(f.filter(t=>t.detail==='leaf').map(t=>t.leafIndex)).size===2,'sheet leaves');
       ok(['joint','rearJoint'].every(d=>f.some(t=>t.detail===d)),'leaf joint on both faces');
       ok(bom.find(c=>c.name.endsWith(' · kanat'))?.qty===2,'sheet kit')
      }
     }else{
      ok(d.pvc&&d.pair&&!d.slide&&d.family==='Fıratpen Garnet 70',key);
      ok(f.filter(a=>a.material==='glass').length===12&&f.some(a=>a.material==='pvcAdapter'),'glass/adapter');
      ok(bom.find(t=>t.name==='Kapı camı')?.qty===2&&bom.find(t=>t.name==='Kanat adaptörü')?.qty===1,'pair kit');
      ok(!bom.some(t=>t.unit==='m²'||t.unit==='m'),'Unverified cuts')
     }
     results.push([key,height])
    }
   }
   G.opt.h=280;G.opt.windowColor='antrasit';
   const tone=ProjectSpecs.windowHex();
   ok(Wall3D.opening(sample('p1-special')).find(t=>t.material==='pvc').color===tone,'pvc color');
   ok(Wall3D.opening(sample('sheet-sol')).find(t=>t.material==='doorLeaf').color==='#efebdc','sheet color changed');
   ok(Joinery.info(sample('double-al')).kind==='double-al'&&Joinery.info(sample('p2-sliding')).slide,'other models');
   return results.length
  });
  console.log('Catalog models and heights',tests);
  for(const [id,en] of [['p1-special',120],['p2-special',160],['panic-sol',90],['double-sheet',160],['sheet-sol',90]]){
   await reset();
   await p.evaluate(()=>{const pos={x:386.5,y:5};openModal('kapi',G.segs[0],pos,pos);document.querySelector('#windowPreset + button').click()});
   await p.waitForSelector('#joineryGallery .pairedDoor canvas[data-model]');
   assert.equal(await p.locator('#joineryGallery .pairedDoor').count(),1);
   assert.doesNotMatch(await p.locator('#joineryGallery').innerText(),/\bP[12]\b/);
   const btn=p.locator('#joineryGallery [data-product="'+id+'"]');
   if(id.includes('special'))await btn.hover();
   await btn.click();
   assert.equal(await p.locator('#mEn').inputValue(),String(en));
   assert.doesNotMatch(await p.locator('#windowPreset').textContent(),/\bP[12]\b/);
   await p.evaluate(()=>modalOk());
   const out=await p.evaluate(()=>{
    const before=G.elemanlar[0];
    if(!before)return {error:document.body.innerText.slice(-260)};
    const saved=JSON.parse(JSON.stringify(Studio.state()));
    if(before.catalogId==='p1-special')saved.e[0].ad='P1 Özel · Çift kanat açılır';
    if(before.catalogId==='p2-special')saved.e[0].ad='Özel bahçe çıkışı';
    Studio.loadProject(saved);
    const e=G.elemanlar[0],f=Wall3D.build().surfaces.filter(t=>t.openingId===e.id);
    const scene=ProjectReview.current();
    return {id:e.catalogId,en:e.en,ad:e.ad,hand:e.mentese,style:f[0]?.doorStyle,
     n:scene.list.filter(t=>t.name.startsWith('Kapı ')).length,cream:scene.tri.includes(0xefebdc),qty:Joinery.calculate().rows[0]?.ids.length}
   });
   console.log(id,out);assert.equal(out.id,id);assert.equal(out.en,en);assert.equal(out.n,1);assert.equal(out.qty,1);
   if(!id.includes('special'))assert.ok(out.cream);
   else assert.equal(out.ad,id==='p1-special'?'Çift açılır tam cam PVC kapı':'Özel bahçe çıkışı')
  }
  assert.deepEqual(errs,[]);console.log('PASS doors, quantities, placements, legacy files, review and colors')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
