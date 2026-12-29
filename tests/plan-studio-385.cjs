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
  await page.goto(pathToFileURL(PS_APP||path.resolve(__dirname,'../taslaklar/odak-atolyesi/prefabrik-385.html')).href);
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
  // The standalone case deliberately puts a split in the front run.
  const sample=await f.evaluate(()=>{
   const pts=[[0,0],[500,0],[500,350],[370,350],[310,410],[250,410],[190,410],[130,350],[0,350]];
   return [0,90,180,270].map(angle=>{
    const nodes=pts.map(([x,y],i)=>({id:'n'+i,...RoofCore.transform({angle,x:500,y:500},{x,y})}));
    const segs=nodes.map((n,i)=>({id:'w'+i,n1:n.id,n2:nodes[(i+1)%nodes.length].id,k:10,dis:true}));
    const g={nodes,segs,rooms:[{id:'room',nodeIds:nodes.map(n=>n.id)}],roofs:[]};
    const A={bag:nodes.map(n=>({nid:n.id,tip:'kose'})),runs:segs.map((seg,i)=>{
     const {x,y}=nodes[i],q=nodes[(i+1)%nodes.length],L=Math.hypot(q.x-x,q.y-y);
     return {owner:seg,items:[{from:seg.n1,to:seg.n2,seg}],ax:x,ay:y,L,ux:(q.x-x)/L,uy:(q.y-y)/L,slots:[{k:10,a:0,b:L}]};
    })};
    const m=AutoBay.finish(g,A);
    const left=A.runs[3],front=A.runs[4],fold=(r,x,y)=>{const at=m.offset('panel:'+r.owner.id+':0:'+r.L,0,r.L);
     return [r.ax+at(x,y)*r.ux-y*r.uy,r.ay+at(x,y)*r.uy+y*r.ux];
    };
    const hits=[-4.8,4.8].map(y=>{
     const a=fold(left,left.L,y),b=fold(front,0,y);
     return Math.hypot(a[0]-b[0],a[1]-b[1])<1e-6&&Math.abs(Math.hypot(b[0]-front.ax,b[1]-front.ay)-4.8/Math.cos(Math.PI/8))<1e-5;
    });
    const header=m.header(AutoBay.detect(g)[0]);
    const tight=[[-4.8,2],[4.8,1]].every(([y,i])=>{
     const q=fold(A.runs[2],A.runs[2].L,y),point=header[i];
     return Math.hypot(q[0]-point.x,q[1]-point.y)<1e-6;
    });
    return [[...m.covered.keys()].sort(),hits,tight];
   });
  });
  for(const result of sample)assert.deepEqual(result,[['n3','n4','n6','n7'],[true,true],true]);
  console.log('PASS four rotations, inside and outside folds, split front, straight wall above');
  const cases={'P528.0':[2,2,18,52],'P724.0':[2,1,21,43],'P724.1':[1,1,19,48]};
  for(const [id,p,expected] of rows)for(const [level] of expected.entries()){
   const key=id+'.'+level,stats=await f.evaluate(({p,level})=>{
    Studio.loadProject(PlanProject.validate(p));if(level)BuildingStudio.activate(level);
    Studio.edit(()=>{G.opt.hCover=true});Studio.flush();
    const bs=AutoBay.detect(G),A=pfAnaliz(),levels=AutoBay.levels(G);
    const raw=Wall3D.build(),finished=Wall3D.finished();
    const post=p=>p.jointType==='kose',ids=w=>w.parts.filter(post).map(p=>p.partId).sort();
    const cuts=w=>w.parts.map(p=>[p.partId,p.widthMm,p.heightMm,p.thicknessMm,p.lengthMm]);
    const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
    const all=ids(raw),posts=LoadingList.calculate().rows.filter(r=>r.name==='Köşe direği').reduce((n,r)=>n+r.qty,0);
    const out={bays:bs.length,active:levels.caps.length,posts,covers:ProjectSpecs.covers().length,
     preserved:same(cuts(raw),cuts(finished))&&same(all,ids(finished))&&posts===all.length};
    if(!bs.length)return {...out,unchanged:same(raw.surfaces,finished.surfaces)};
    const joints=bs.flatMap(b=>[...b.rearNodes,...b.frontIds].map(n=>'joint:'+n+':kose'));
    const other=all.filter(id=>!joints.includes(id));
    const keep=(items,ids)=>ids.every(id=>items.some(s=>s.partId===id));
    const clean=items=>keep(items,other)&&keep(items,joints)&&items.filter(s=>joints.includes(s.partId)).every(s=>
     s.bayFold&&s.material==='panel'&&s.paintSide==='exterior'&&s.reviewJoint?.type==='kose');
    const windows=new Set(G.elemanlar.filter(e=>bs.some(b=>b.segs.includes(e.segId))).map(e=>e.id));
    const glass=w=>w.surfaces.filter(x=>windows.has(x.openingId));
    const storey=G.building&&BuildingStudio.current().levels[level].id;
    const here=items=>!storey?items:items.filter(o=>o.storey===storey).map(o=>({...o,partId:o.partId?.slice(storey.length+1)}));
    const scene=here(RoofStudio.reviewScene());
    const valid=clean(finished.surfaces)&&clean(scene)&&keep(raw.surfaces,joints)&&keep(here(RoofStudio.reviewScene(()=>{})),joints)&&
     !scene.some(item=>windows.has(item.windowRef))&&glass(raw).length>0&&same(glass(raw),glass(finished));
    // Test the actual panel vertices, not the helper's stored endpoints.
    const check=(items,d,wood)=>{
     const faces=items.filter(v=>wood?v.woodSkin&&!v.fibre:v.layer==='betopan');
     return bs.every(b=>[...b.rearNodes,...b.frontIds].every(id=>{
      const node=getNode(id);
      const r=A.runs.filter(r=>r.dis&&[r.items[0].from,r.items.at(-1).to].includes(id));
      if(r.length!==2)return false;
      const points=r.map(t=>faces.filter(q=>q.segmentId===t.owner.id).flatMap(q=>q.poly).filter(v=>v.z===0&&
       Math.abs(Math.abs((v.x-node.x)*t.uy-(v.y-node.y)*t.ux)-d)<1e-5&&Math.hypot(v.x-node.x,v.y-node.y)<d*1.1));
      const common=points[0].filter(p=>points[1].some(q=>Math.hypot(q.x-p.x,q.y-p.y)<1e-5));
      return new Set(common.map(p=>p.x.toFixed(5)+':'+p.y.toFixed(5))).size===(wood?1:2);
     }));
    };
    const folds=check(finished.surfaces,4.8,false);
    const wood=[];
    for(const mode of ['panel','overlay']){
     G.opt.hCover=false;G.opt.woodFacade={...FacadeWood.defaults,mode,wood:'#834e32'};
     if(G.paint3D)delete G.paint3D.exterior;
     const w=Wall3D.finished(),ref=Wall3D.build();
     const head=w.surfaces.filter(s=>s.bayHeader&&s.paintSide==='exterior');
     const painted=hex=>Paint3D.decorate(head).every(s=>s.color===hex);
     const headerOK=head.length===levels.caps.length&&painted('#834e32');
     G.paint3D={...G.paint3D,exterior:{hex:'#495258'}};
     wood.push(headerOK&&painted('#495258')&&clean(w.surfaces)&&same(cuts(w),cuts(ref))&&check(w.surfaces,mode==='panel'?4.832:5.832,true));
    }
    return {...out,windows:windows.size,folds,valid,wood};
   },{p,level});
   console.log(key,JSON.stringify(stats));
   assert(stats.preserved,key);
   if(!cases[key]){assert.equal(stats.bays,0);assert(stats.unchanged);continue}
   assert.deepEqual([stats.bays,stats.active,stats.posts,stats.covers],cases[key]);
   assert.equal(stats.windows,stats.bays*3);assert(stats.valid&&stats.folds&&stats.wood.every(Boolean),key);
  }
  assert.deepEqual(errors,[]);console.log('PASS',rows.reduce((n,r)=>n+r[2].length,0),'local floors');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
