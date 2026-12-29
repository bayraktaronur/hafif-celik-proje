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
  await page.goto(pathToFileURL(PS_APP||path.resolve(__dirname,'../taslaklar/odak-atolyesi/prefabrik-384.html')).href);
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
  const shape=await f.evaluate(()=>{
   const outline=[[0,0],[500,0],[500,350],[370,350],[310,410],[190,410],[130,350],[0,350]];
   return [0,90,180,270].map(angle=>{
    const nodes=outline.map(([x,y],i)=>({id:'n'+i,...RoofCore.transform({angle,x:500,y:500},{x,y})}));
    const segs=nodes.map((n,i)=>({id:'w'+i,n1:n.id,n2:nodes[(i+1)%nodes.length].id,k:10,dis:true}));
    const rooms=[{id:'room',nodeIds:nodes.map(n=>n.id)}];
    const g={nodes,segs,rooms,opt:{h:250},roofs:[],elemanlar:[3,4,5,7].map(i=>({tip_:'pencere',segId:'w'+i,yuk:120,en:60}))};
    const count=AutoBay.windowCount(g);
    AutoBay.sync(g,RoofCore,RoofStudio);
    const height=g.roofs[0].h;
    AutoBay.hide(g,g.roofs[0]);AutoBay.sync(g,RoofCore,RoofStudio);
    return [count,height,g.roofs.length,AutoBay.windowCount(g)];
   });
  });
  for(const result of shape)assert.deepEqual(result,[3,220,0,3]);
  console.log('PASS four rotations including missing canopy');
  const check=()=>f.evaluate(()=>{
   const C=RoofCore,bays=AutoBay.levels(G),roofs=bays.caps.map(x=>x.z),rows=LoadingList.calculate();
   const heads=AutoBay.gableSpans(G,C),scene=RoofStudio.reviewScene(),omega=rows.rows.filter(r=>r.name==='Baş makas omegası');
   const bill=metrajKalemleri().filter(x=>x.kalem==='Baş makas omegası');
   const openings=G.elemanlar.filter(e=>e.tip_==='pencere'&&!e.service),walls=AutoBay.windowSegments(G);
   const {parts,issues}=ProjectSpecs.coverLayout(),elements=Wall3D.build().parts;
   const actual=parts.map(c=>c.id).sort(),meter=parts.reduce((n,c)=>n+c.length,0)/100;
   const wood=FacadeWood.calculate(FacadeWood.defaults);
   const woodIds=wood.sides.filter(s=>walls.has(s.seg)).map(s=>s.tag);
   const windows=openings.filter(e=>walls.has(e.segId)),flat=openings.filter(e=>!walls.has(e.segId));
   const stripRows=rows.rows.filter(r=>r.sources?.[0]?.hBatten);
   const view=ProjectReview.current(),assembly=view.list;
   const slots=PlanAtelier.materials().rows.filter(t=>t.r.name==='Baş makas omegası');
   const stats=heads.map(h=>{
    const z=roofs.find(r=>h.baySpan===r.id);
    const faces=scene.filter(o=>o.kind==='gableOmega'&&o.segmentId===h.id&&o.part==='outerReturn');
    const span=faces.map(o=>o.poly.map(p=>C.untransform(z,p).x)).map(v=>[Math.min(...v),Math.max(...v)]).sort((a,b)=>a[0]-b[0]);
    let reach=C.untransform(z,h.a).x;
    for(const [from,to] of span)if(from<=reach+.001)reach=Math.max(reach,to);
    return [h.lengthCm,Math.abs(reach-C.untransform(z,h.b).x)<.001,
     omega.flatMap(r=>r.sources).filter(s=>s.id==='omega:'+h.id).length,
     Math.round((h.level-AutoBay.omegaDrop-RoofLevelMath.peak(z,C))*10),
     assembly.some((s,i)=>{
      if(s.kind!=='gableOmega'||!s.mat.length)return false;
      const x=[];
      for(let j=assembly[i-1]?.end||0;j<s.end;j+=4){
       const k=view.tri[j]*3;
       x.push(C.untransform(z,{x:view.xyz[k]/100,y:view.xyz[k+1]/100}).x);
      }
      return Math.abs(Math.min(...x)-C.untransform(z,h.a).x)<.02&&Math.abs(Math.max(...x)-C.untransform(z,h.b).x)<.02;
     })];
   });
   const ids=windows.map(e=>Joinery.ordinal(e));
   const age=roofs.map(z=>z.h),mean=roofs.map(z=>Math.round(RoofLevelMath.peak(z,C)*10)/10);
   return {ids,age,mean,stats,flat:flat.length,issues:issues.length,parts:actual.length,meter:+meter.toFixed(3),notes:AutoBay.check(G,C),
    ok:windows.every(e=>!parts.some(p=>p.windowRef===e.id))&&flat.every(e=>parts.some(p=>p.windowRef===e.id))&&
       !wood.parts.some(p=>woodIds.includes(p.tag)&&p.type.startsWith('Pencere'))&&wood.windows===openings.length&&
       (!ids.length||JSON.stringify(CustomerSpecs.collect().groups).includes('Sövesiz')),
    aligned:[elements.filter(p=>p.kind==='hCover').map(p=>p.partId),stripRows.flatMap(r=>r.sources.map(s=>s.id))].every(a=>JSON.stringify(a.sort())===JSON.stringify(actual)),
    head:omega.map(r=>[r.lengthCm,r.calculated,r.qty]),bill:bill.map(r=>[r.adet,r.birim]),mapped:slots.flatMap(t=>t.marks.filter(o=>o.a&&o.b)).length};
  });
  for(const [id,p,expected] of rows)for(const [level] of expected.entries()){
   await f.evaluate(({p,level})=>{
    Studio.loadProject(PlanProject.validate(p));if(level)BuildingStudio.activate(level);
    Studio.edit(()=>{G.opt.hCover=true});Studio.flush();
   },{p,level});
   const d=await check();
   console.log(id,level,JSON.stringify(d));
   const ids=id==='P528'?[6,7,8,11,12,13]:id==='P724'?level?[8,9,10]:[5,6,7,10,11,12]:[];
   assert.deepEqual(d.ids,ids);assert(d.ok&&d.aligned);assert.equal(d.issues,id==='SP251'?4:0);
   const n=id==='P528'?2:id==='P724'?1:0;
   assert.deepEqual(d.notes,[]);assert.deepEqual(d.age,Array(n).fill(220));
   assert.equal(d.stats.length,id==='P724'&&!level?0:n);
   for(const data of d.stats)assert.deepEqual(data,[242,true,1,8,true]);
   if(!n)continue;
   assert.deepEqual(d.head,id==='P528'?[[851,4,4]]:level?[[1816,8,8]]:[]);
   assert.deepEqual(d.bill,d.head.map(r=>[r[1],'adet']));
   assert.equal(d.parts,id==='P528'?52:level?48:43);
   const before=await f.evaluate(()=>Studio.state());
   const alert=await f.evaluate(()=>{
    const caps=AutoBay.levels(G).caps;
    const e=G.elemanlar.find(e=>caps[0].segs.includes(e.segId)&&e.tip_==='pencere');
    const no=Joinery.ordinal(e);
    e.production={...e.production,heightMm:2300};
    caps[0].z.pitch=35;
    const warns=AutoBay.check(G,RoofCore);
    return [warns.some(w=>w.includes('Pencere '+no+' üst kotu')&&w.includes('220 cm')),
     warns.some(w=>w.includes('Şingıl')&&w.includes('çakışma')),warns.every(w=>RoofStudio.model().warnings.includes(w))];
   });
   assert.deepEqual(alert,[true,true,true]);
   await f.evaluate(d=>{Studio.loadProject(PlanProject.validate(d));Studio.flush()},before);
   assert.deepEqual(await check(),d);
  }
  assert.deepEqual(errors,[]);console.log('PASS',rows.reduce((n,r)=>n+r[2].length,0),'local floors');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
