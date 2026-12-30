const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),path=require('node:path');
(async()=>{
const b=await chromium.launch({headless:true,executablePath:process.env.BROWSER_PATH||undefined});
try{
const p=await b.newPage({viewport:{width:1570,height:940}}),errors=[];
p.on('dialog',d=>d.accept());p.on('pageerror',e=>console.log(e.stack.slice(0,350))||errors.push(e.message));
p.setDefaultTimeout(25000);await p.goto(pathToFileURL(path.resolve(__dirname,'../taslaklar/odak-atolyesi/prefabrik-420.html')).href);
await p.click('#homeNew');await p.fill('#nameBox','Makas denemesi');await p.click('#rename .primary');
await p.waitForFunction(()=>document.querySelector('iframe.active')?.contentWindow?.Studio?.state()?.projectName==='Makas denemesi');
const f=await(await p.$('iframe.active')).contentFrame();


async function sample(w,d,v=0,k=6,dir='yatay'){
 await f.evaluate(({w,d,v,k,dir})=>{
  const points=[[0,0],[w,0],[w,d],[0,d]];
  if(v)points.push([w,d+v],[0,d+v]);
  const n=points.map(([x,y],i)=>({x,y,id:'n'+i}));
  const s=n.slice(0,4).map((node,i)=>({id:'s'+i,n1:node.id,n2:n[(i+1)%4].id,k,dis:true}));
  if(v)s.push(...[[2,4],[4,5],[5,3]].map(([i,j],key)=>({id:'v'+key,n1:'n'+i,n2:'n'+j,k:10,tip:'veranda',dis:false})));
  const r=v?[{id:'ver1',nodeIds:['n3','n2','n4','n5'],tip:'veranda',ad:'Veranda'}]:[];
  Studio.loadProject({v:'5',sistem:'prefabrik',projectName:'Makas denemesi',ky:250,dy:300,fire:10,
    catiYon:dir,opt:{...PlanProject.DEFAULT_OPTIONS,dis:k,ic:k},n,s,r,e:[],fixtures:[]});
  Studio.fit();draw();RoofStudio.open();RoofWorkflow.refreshDecision();
 },{w,d,v,k,dir});
 await f.waitForSelector('#roofSpanChoice',{state:'visible'});
}
const build=()=>f.getByRole('button',{name:'Plandan çatı oluştur',exact:true}).click();
const select=dir=>f.selectOption('#roofSpanChoice',dir);
const apply=()=>f.click('#roofSpanApply');
const reload=()=>f.evaluate(()=>{Studio.loadProject(PlanProject.validate(JSON.parse(JSON.stringify(Studio.state()))));RoofStudio.open()});

 const inspect=()=>f.evaluate(()=>{
  const issues=[],parts=JobSpec.structure(issues).filter(r=>r.verandaJoint);
  const shot=JSON.stringify(Studio.state());
  const loading=LoadingList.calculate(),assembly=ProjectReview.current(),scene=RoofStudio.reviewScene();
  const rows=name=>loading.rows.filter(r=>r.name===name).reduce((n,r)=>n+r.qty,0);
  const members=parts.filter(p=>p.kind==='beam'),posts=parts.filter(p=>p.kind==='post'),us=parts.filter(p=>p.kind==='socket');
  const steps=assembly.list.filter(p=>/^(U-)?V[DFK]/.test(p.joint?.code));
  for(const post of posts){
   const faces=us.filter(u=>u.joint.links[0]===post.code);
   if(new Set(faces.map(u=>u.joint.dir.join(','))).size!==faces.length)throw Error('duplicate face');
   for(const u of faces){
    const beam=members.find(b=>b.code===u.joint.to);
    const v=u.joint.dir;
    if(Math.abs(beam.z+beam.h-post.z-post.h)>.001||Math.abs(u.z-beam.z)>.001)throw Error('levels');
    if(Math.hypot(u.p.x-post.p.x-v[0]*5,u.p.y-post.p.y-v[1]*5)>.001)throw Error('face');
    if(![beam.p,beam.q].some(t=>Math.hypot(t.x-u.p.x,t.y-u.p.y)<.001))throw Error('receiver');
    if((u.q.x-u.p.x)*v[0]+(u.q.y-u.p.y)*v[1]<=0)throw Error('orientation');
    const proj=k=>scene.filter(r=>r.joint?.code===k).flatMap(r=>r.poly.map(t=>t.z));
    const b=proj(beam.code),s=proj(u.code);
    if(!b.length||!s.length||Math.min(...s)<=Math.min(...b)||Math.max(...s)>=Math.max(...b))throw Error('U outside hollow beam');
   }
  }
  return {issues,layout:[posts.length,members.length,us.length,parts.length],steps:steps.length,
   stock:['Veranda serbest direği','Veranda kirişi','Kiriş bağlantı U’su','Direk taban flanşı'].map(rows),
   keys:steps.every(p=>p.mat?.length===1),sizes:members.map(t=>[t.mm,t.shipLengthMm]).sort(),
   old:scene.filter(s=>['post','beam'].includes(s.kind)).length,
   retained:JSON.stringify(Studio.state())===shot};
 });
 const check=async()=>{
   const d=await inspect();
   assert.deepEqual(d.issues,[]);
   assert.deepEqual(d.layout,[2,3,4,11]);
   assert.deepEqual(d.stock,[2,3,4,2]);
   assert.deepEqual(d.sizes,[[2430,2530],[2430,2530],[6175,6275]]);
   assert.equal(d.steps,11);assert(d.keys);assert(d.retained);assert.equal(d.old,0);
 };
 await sample(627.5,502,251);
 await check();
 const priced=await f.evaluate(()=>{
  const list=LoadingList.calculate().rows, post=list.find(r=>r.name==='Veranda serbest direği');
  const probe={name:'Veranda kirişi',size:'100 × 100 × 4392.5 mm',qty:1,calculated:1,unit:'adet'};
  const parts=FactoryCost.calculate({rates:{flange:100,box:1},params:{weld:0}},[...list,probe],[]).parts;
  const flange=parts.filter(r=>['Veranda serbest direği','Direk taban flanşı'].includes(r.label)&&r.value===100);
  const metre=parts.find(r=>r.size===probe.size)?.amount;
  const saved=G.loading,c=LoadingCore.validate(saved);
  // Saved with 419 for this fixture. A new grouping key must not discard a short stock edit.
  c.adjustments.push({key:'["Metal","Veranda serbest direği","100 × 100 × 2500 mm"]',basis:'41b449d0-ae03dc14',qty:2,postLengthMm:2400,reason:'Kontrol',referenceId:''});
  G.loading=c;
  const short=LoadingList.calculate().rows.find(r=>r.name===post.name);
  G.loading=saved;
  return {cost:flange.reduce((n,a)=>n+a.subtotal,0),metre,short:[short.postLengthMm,short.status,short.qty]};
 });
 assert.deepEqual(priced,{cost:200,metre:4.3925,short:[2400,'Stok boyu yetersiz',null]});
 await build();await check();
 await reload();await check();
 await f.evaluate(()=>{for(const s of G.segs.filter(s=>s.tip==='veranda'))[s.n1,s.n2]=[s.n2,s.n1]});
 await check();
 await f.evaluate(()=>{G.segs=G.segs.filter(s=>s.tip!=='veranda');G.rooms=G.rooms.filter(r=>r.tip!=='veranda')});
 assert.deepEqual((await inspect()).layout,[0,0,0,0]);
 await sample(627.5,502,251);
 await f.selectOption('#roofPorchChoices select','child');await build();await f.click('#roofSeparate button');await reload();
 await check();
 const custom=await f.evaluate(()=>{
   const z=G.roofs.find(z=>z.sourceRoomId);
   z.supports.beam.depth=150;
   return JobSpec.structure().filter(p=>p.verandaJoint).length;
 });
 assert.equal(custom,0);
 const more=await f.evaluate(()=>{
  const nodes=[[0,0],[0,140],[200,140],[400,140],[400,0],[100,0],[300,0],[200,290]]
    .map(([x,y],i)=>({id:'p'+i,x,y}));
  const segs=[[0,1],[1,2],[2,3],[3,4],[0,5],[4,6],[2,7]].map(([a,b],i)=>({id:'s'+i,n1:'p'+a,n2:'p'+b,k:10,tip:i===4||i===5?'duvar':'veranda'}));
  const g={nodes,segs,rooms:[],sistem:'prefabrik',roofs:[],opt:{h:250}};
  const count=()=>{const a=PlanVerandaBeams.standard(g,[]);return [a.posts.length,a.beams.length,a.beams.reduce((n,t)=>n+t.anchors.length,0)]};
  const tee=count();segs.pop();const straight=count();
  g.sistem='steel';const steel=count();
  return {tee,straight,steel};
 });
 assert.deepEqual(more,{tee:[4,5,8],straight:[3,4,6],steel:[0,0,0]});
 assert.deepEqual(errors,[]);
 console.log('PASS 420 · Standart veranda geçme U, direk yüzleri, kot, sevk, montaj, yavru çatı, silme ve geri yükleme');
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
