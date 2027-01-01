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
  await page.goto(pathToFileURL(PS_APP||path.resolve(__dirname,'../taslaklar/odak-atolyesi/prefabrik-383.html')).href);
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
  // 435 joins the same three exposed faces at one point on the rear wall.
  const release=await f.evaluate(()=>Number(document.documentElement.dataset.release));
  const pointed=release>=435,bayHeight=release>=384?220:225;
  const synthetic=await f.evaluate(()=>{
   const zone=RoofStudio.make({x:58,y:46,w:244,d:58,h:225,wallTop:225,material:'shingle',type:'bay',pitch:20,fasciaDepth:12,datum:'trim',eaves:[12,12,12,12],autoBay:{key:'bay',left:58,right:58}});
   return [0,90,180,270].map(angle=>{
    const z={...zone,angle},m=RoofCore.calculate([z]);
    const joins=m.edges.filter(e=>e.type==='bayWall');
    return [joins.length,joins.every(e=>[e.p,e.q].every(p=>Math.abs(RoofCore.untransform(z,p).y)<.001)),
      m.edges.filter(e=>e.type==='eave').length,RoofStudio.vergeEdges(m).length,m.lengths.bayWall];
   });
  });
  for(const a of synthetic){
   assert.deepEqual(a.slice(0,4),[pointed?2:3,true,3,0]);assert(Math.abs(a[4]-synthetic[0][4])<.0001);
  }
  console.log('PASS independent bay orientation and exposed edges');
  const report=()=>f.evaluate(()=>{
   const C=RoofCore,R=RoofStudio,m=R.model(),l=AutoBay.levels(G),wb=Wall3D.build();
   const rows=LoadingList.calculate().rows,post=rows.filter(r=>r.name==='Köşe direği');
   const V=rows.filter(r=>r.name==='Alın V'||r.name==='Galvaniz Alın V'),U=rows.filter(r=>r.name==='Aşık kapama U');
   const ids=new Set(l.caps.map(c=>c.z.id)),trim=R.trimSurfaces(m).filter(s=>ids.has(s.zone)&&s.kind.startsWith('verge'));
   const flow=rows.filter(r=>r.sources?.some(s=>s.kind==='bayWall'));
   const map=PlanAtelier.materials().rows.filter(t=>t.r.name==='Cumba · duvar birleşimi');
   const corners=wb.parts.filter(o=>o.jointType==='kose');
   const total=a=>a.reduce((v,s)=>v+(s.qty||0),0);
   const height=arr=>Math.max(...arr.flatMap(o=>o.poly.map(p=>p.z)));
   const caps=l.caps.map(({z,segs,frontIds})=>{
    const es=m.edges.filter(e=>e.zoneId===z.id),line=es.filter(e=>e.type==='bayWall');
    const rear=JSON.parse(z.autoBay.key),x=p=>C.untransform(z,p).x;
    const sorted=line.map(e=>[e.p,e.q].sort((a,b)=>x(a)-x(b))).sort((a,b)=>x(a[0])-x(b[0]));
    const gap=sorted.some(([a],i)=>i&&Math.hypot(...['x','y','z'].map(k=>a[k]-sorted[i-1][1][k]))>.001);
    const hdr=wb.surfaces.filter(f=>f.partId==='bayHeader:'+z.id);
    const hits=hdr.filter(o=>o.poly.every(v=>Math.abs(v.z-G.opt.h)<.001)).some(h=>rear.some(id=>{
     const q=corners.find(o=>o.partId==='joint:'+id+':kose').rect;
     const xs=h.poly.map(v=>v.x),ys=h.poly.map(v=>v.y);
     return Math.min(...xs)<q.x+q.w-.001&&Math.max(...xs)>q.x+.001&&Math.min(...ys)<q.y+q.h-.001&&Math.max(...ys)>q.y+.001;
    }));
    const data=rear.map(id=>{
     const partId='joint:'+id+':kose',all=wb.surfaces.filter(f=>f.partId===partId);
     return [height(all),height(all.filter(f=>segs.includes(f.returnSegment))),height(all.filter(f=>f.returnSegment&&!segs.includes(f.returnSegment))),
      all.some(f=>f.poly.some(p=>C.untransform(z,p).y>.001&&p.z>z.h+.001))];
    });
    const check=flow.find(r=>r.sources.some(s=>s.edges?.some(e=>e.zoneId===z.id)));
    return {hits,types:es.map(e=>e.type).sort(),gap,data,header:hdr.length,front:frontIds.map(id=>height(wb.surfaces.filter(o=>o.partId==='joint:'+id+':kose'))),
     axis:line.reduce((s,e)=>s+e.length,0),transfer:check?.calculated,pending:check?.qty===null,
     end:[x(sorted[0][0]),x(sorted.at(-1)[1])-z.w],dims:[z.h,+G.opt.h]};
   });
   const heights=rows.flatMap(r=>(r.sources||[]).filter(s=>s.bayHeightMm).map(s=>[r.group,s.bayHeightMm,r.warning.includes(s.bayHeightMm+' mm')]));
   return {caps,heights,mapped:map.filter(t=>t.marks.some(o=>o.a&&o.b)).length,trim:trim.length,v:total(V),u:total(U),corners:corners.length,stockPosts:total(post),
    qty:flow.length,wall:m.lengths.bayWall||0,area:m.area,net:m.planArea,
    outside:R.vergeEdges(m).some(e=>ids.has(e.zoneId)),bill:R.billRows().filter(r=>r.kalem==='Cumba · duvar birleşimi').map(r=>r.miktar)};
  });
  for(const [id,p,expected] of rows)for(const [level] of expected.entries()){
   await f.evaluate(({p,level})=>{Studio.loadProject(PlanProject.validate(p));if(level)BuildingStudio.activate(level)}, {p,level});
   const state=await f.evaluate(()=>Studio.state()),d=await report();
   console.log(id,level,JSON.stringify(d));
   const n=id==='P528'?2:id==='P724'?1:0;
   assert.equal(d.caps.length,n);assert.equal(d.qty,n);assert.equal(d.mapped,n);assert.equal(d.trim,0);assert(!d.outside);
   assert.equal(d.bill.length,n?1:0);
   if(!n){assert.equal(d.wall,0);continue}
   assert.equal(d.v,id==='P724'&&!level?0:11);assert.equal(d.u,d.v);
   assert.equal(d.heights.filter(h=>h[0]==='Panel').length,3*n);
   assert.equal(d.heights.filter(h=>h[0]==='Metal').length,2*n);
   assert(d.heights.every(([,mm,shown])=>mm===bayHeight*10&&shown));
   assert(Math.abs(d.wall-d.bill[0])<.0001);
   for(const c of d.caps){
    assert(!c.hits);assert(!c.gap&&c.pending&&c.header>0);
    if(pointed){
     assert.deepEqual(c.types.map(t=>t==='fold'?'hip':t).sort(),['bayWall','bayWall','eave','eave','eave','hip','hip']);
    }else assert.deepEqual(c.types,['bayWall','bayWall','bayWall','eave','eave','eave','hip','hip']);
    assert(Math.abs(c.axis-c.transfer)<.001);
    assert(c.end[0]<0&&c.end[1]>0);assert.deepEqual(c.front,[bayHeight,bayHeight]);
    for(const a of c.data)assert.deepEqual(a,[250,bayHeight,250,false]);
   }
   assert.deepEqual(await f.evaluate(()=>Studio.state()),state);
  }
  assert.deepEqual(errors,[]);console.log('PASS',rows.reduce((n,r)=>n+r[2].length,0),'local floors');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
