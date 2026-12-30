const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),path=require('node:path');
(async()=>{
const b=await chromium.launch({headless:true,executablePath:process.env.BROWSER_PATH||undefined});
try{
const p=await b.newPage({viewport:{width:1570,height:940}}),errors=[];
p.on('dialog',d=>d.accept());p.on('pageerror',e=>console.log(e.stack.slice(0,350))||errors.push(e.message));
p.setDefaultTimeout(25000);await p.goto(pathToFileURL(path.resolve(__dirname,'../taslaklar/odak-atolyesi/prefabrik-424.html')).href);
await p.click('#homeNew');await p.fill('#nameBox','Makas denemesi');await p.click('#rename .primary');
await p.waitForFunction(()=>document.querySelector('iframe.active')?.contentWindow?.Studio?.state()?.projectName==='Makas denemesi');
const f=await(await p.$('iframe.active')).contentFrame();
// A single 60 mm partition face must not break a normal 1255 mm pitch.
const placement=await f.evaluate(()=>{
 const C=PrefabOmega60, options=C.settings(), pts=[[0,0],[512,0],[512,376.5],[0,376.5]].map(([x,y])=>({x,y}));
 const edges=pts.map((a,i)=>({a,b:pts[(i+1)%4],k:i===0?6:10,id:i}));
 const base=C.layout(edges,90,options);
 const refs=[133.5,256,381.5].flatMap(x=>[0,376.5].map(y=>({x,y})));
 const result=C.panelLayout(edges,90,options,base,refs);
 return {step:options.step,axes:result.axes,net:result.parts.map(p=>p.netMm),pairs:result.hCheck.count,moved:result.hCheck.moved};
});
assert.deepEqual(placement,{step:125.5,axes:[130.5,256,381.5],net:[3685,3685,3685],pairs:2,moved:false});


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
  Studio.fit();draw();
 },{w,d,v,k,dir});
}
await sample(627.5,502,251);
const readBeam=async()=>f.evaluate(()=>{
 const r=LoadingList.calculate().rows, b=r.filter(x=>x.name==='Veranda kirişi');
 const parts=JobSpec.structure([]).filter(t=>t.verandaJoint&&t.kind==='beam');
 const m=ProjectReview.current();
 const cost=FactoryCost.calculate({rates:{flange:100,box:1},params:{weld:0}},r,[]).parts.filter(t=>t.label==='Veranda kirişi').map(t=>[t.size,t.amount,t.value]);
 return {parts:parts.map(t=>[t.code,t.netMm,t.shipLengthMm]),ship:b.map(t=>[t.netMm,t.shipLengthMm,t.qty,t.status]),review:m.materials.filter(t=>t.name==='Veranda kirişi').map(t=>[t.size,t.steps,t.pending]),cost,omega:PrefabOmega60.build().parts.filter(t=>t.name==='Veranda').map(t=>t.a.x),saved:Studio.state()};
});
const edit=async(net,mm)=>{
 await f.evaluate(n=>{
  const row=LoadingList.calculate().rows.find(r=>r.name==='Veranda kirişi'&&r.netMm===n);
  if(!document.querySelector('#loadTable button[data-edit]')||!document.querySelector('#loadTable').offsetWidth)LoadingList.open();
  const b=Array.from(document.querySelectorAll('#loadTable button[data-edit]')).find(b=>b.dataset.edit===row.key);
  if(!b)throw Error('no edit '+n);b.click()
 },net);
 await f.fill('#lmBeamLength',String(mm));await f.fill('#lmReason','AutoCAD ve Excel sevk kaydı. Montajda net boyu ve U birleşimini kontrol edin.');
 await f.locator('#loadForm [type=submit]').click();
};

const base=await readBeam(),net=base.ship.find(x=>x[2]===1)[0],both=base.ship.find(x=>x[2]===2)[0];
assert.equal(net,6175);assert.equal(both,2430);
await edit(net,net-5);
await edit(both,both+70.5);
await f.click('#loadClose');
const check=async()=>{
 const a=await readBeam(),one=a.ship.find(x=>x[0]===net);
 assert.deepEqual(one,[net,6170,1,'Kısa kiriş · kontrol']);
 assert.deepEqual(a.ship.find(x=>x[0]===both),[both,2500.5,2,'Özel kiriş sevki']);
 assert.deepEqual(a.parts.map(x=>x[2]).sort(),[2500.5,2500.5,6170]);
 assert.deepEqual(a.parts.map(x=>x[1]),base.parts.map(x=>x[1]));
 assert.deepEqual(a.saved.n,base.saved.n);assert.deepEqual(a.saved.s,base.saved.s);
 assert(a.cost.some(([s,n])=>s.includes('6170')&&n===6.17));
 assert(a.review.some(([s,steps])=>s.includes('2500.5')&&steps.length===2));
 return a;
};
const saved=(await check()).saved;
await f.evaluate(s=>{Studio.loadProject(PlanProject.validate(s));Studio.fit();draw()},saved);
await check();
const audit=await f.evaluate(()=>{
 const rows=LoadingList.calculate().rows.filter(r=>r.name==='Veranda kirişi');
 const csv=LoadingCore.csv(rows),cfg=LoadingCore.validate(G.loading);
 const invalid=[0,-5,100001,2.5555,'2500',null].map(v=>{
  const c=structuredClone(cfg);c.adjustments[0].beamLengthMm=v;
  try{LoadingCore.validate(c);return false}catch{return true}
 });
 const items=LoadingList.items().filter(x=>x.name==='Veranda kirişi');
 const item=items.find(x=>x.source.beamRule.netMm===6175);
 item.source.point.x+=1;
 const stale=LoadingCore.build(items,cfg).rows.find(r=>r.netMm===6175);
 return {csv,invalid,stale:[stale.qty,stale.shipLengthMm,stale.stale]};
});
assert(audit.invalid.every(Boolean));assert.match(audit.csv,/6170/);assert.match(audit.csv,/5 mm kısa/);
assert.deepEqual(audit.stale,[null,6275,true]);
await edit(net,'');await f.click('#loadClose');
assert.equal((await readBeam()).parts.find(x=>x[1]===net)[2],6275);
assert.deepEqual(errors,[]);console.log('424 OK');
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
