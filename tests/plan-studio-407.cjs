const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),path=require('node:path');
(async()=>{
const b=await chromium.launch({headless:true,executablePath:process.env.BROWSER_PATH||undefined});
try{
const p=await b.newPage({viewport:{width:1570,height:940}}),errors=[];
p.on('dialog',d=>d.accept());p.on('pageerror',e=>console.log(e.stack.slice(0,350))||errors.push(e.message));
p.setDefaultTimeout(25000);await p.goto(pathToFileURL(path.resolve(__dirname,'../taslaklar/odak-atolyesi/prefabrik-407.html')).href);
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
const read=()=>f.evaluate(()=>{
 const z=G.roofs[0],ts=z?RoofWorkflow.trusses(z):[];
 const round=x=>Math.round(x*1000)/1000||0;
 const runs=pfAnaliz().runs,bag=pfAnaliz().bag;
 const bill=metrajKalemleri().filter(r=>r.kalem==='Çatı makası').map(r=>r.adet);
 const k=G.segs[0].k,corner=pfKoseRect('n0',k);
 return {n:G.roofs.length,dir:G.catiYon,angle:z?.angle%180,heads:ts.filter(t=>t.trussKind==='head').length,
  spans:[...new Set(ts.map(t=>round(Math.hypot(t.p.x-t.q.x,t.p.y-t.q.y))))],
  stations:ts.map(t=>round(G.catiYon==='yatay'?t.p.x:t.p.y)),bill,corner:[corner.w,corner.h],
  panels:runs.flatMap(r=>r.slots).length,posts:bag.filter(t=>t.tip==='kose').length,joints:bag.filter(t=>t.tip==='H').length,
  first:runs.filter(r=>r.ax===0&&r.ay===0).map(r=>[r.ux,round(r.slots[0].w)]).sort(),
  nodes:G.nodes.map(n=>[n.x,n.y]),module:Prefab.issues().filter(i=>i.code==='module-axis').length,
  note:document.getElementById('roofSpanNote').textContent};
});
const reload=()=>f.evaluate(()=>{Studio.loadProject(PlanProject.validate(JSON.parse(JSON.stringify(Studio.state()))));RoofStudio.open()});
function verify(m,dir,span,total,k=6){
 assert.equal(m.dir,dir);assert.equal(m.angle,dir==='yatay'?0:90);
 assert.deepEqual(m.spans,[span]);assert.equal(m.heads,2);assert.equal(m.stations.length,total);
 assert.deepEqual(m.bill,[total]);assert.deepEqual(m.corner,dir==='yatay'?[k/2,k]:[k,k/2]);
}
for(const k of [6,10])for(const tall of [false,true]){
 const w=tall?376.5:815.75,d=tall?815.75:376.5;
 await sample(w,d,0,k);await build();
 const m=await read();verify(m,tall?'dikey':'yatay',376.5,8,k);
 assert.deepEqual(m.stations,[0,125.5,251,376.5,502,627.5,753,815.75]);
 assert.deepEqual([m.panels,m.joints,m.posts,m.module],[20,16,4,0]);
 assert.deepEqual(m.first,[[0,tall?125.5:125.5-k/2],[1,tall?125.5-k/2:125.5]]);
 await select(tall?'yatay':'dikey');await apply();
 const turned=await read();verify(turned,tall?'yatay':'dikey',815.75,4,k);
 assert.deepEqual(turned.nodes,m.nodes);assert.equal(turned.module,0);
 await reload();assert.deepEqual(await read(),turned);
}
console.log('PASS 407 · Both rotations, 6/10 cm centre grid, exterior panels, H, posts, spans, save / reopen');
await sample(502,502);await build();let t=await read();assert.equal(t.n,0);assert.deepEqual(t.bill,[]);assert.match(t.note,/Kare/);
assert.equal(await f.evaluate(()=>LoadingList.calculate().rows.some(r=>r.name==='H'&&r.warning?.includes('Makas yönü teyit'))),true);
await select('dikey');await build();verify(await read(),'dikey',502,5);
await select('yatay');await apply();verify(await read(),'yatay',502,5);
await p.keyboard.press('Control+z');verify(await read(),'dikey',502,5);
await p.keyboard.press('Control+y');verify(await read(),'yatay',502,5);
await sample(753,502,251);await build();assert.equal((await read()).n,0);
await f.selectOption('#roofPorchChoices select','main');await build();assert.deepEqual((await read()).bill,[]);assert.equal((await read()).n,0);
await select('yatay');await build();verify(await read(),'yatay',753,7);
console.log('PASS 407 · Square and square with veranda wait for user decision, undo / redo');
await sample(627.5,502,251);
await f.selectOption('#roofPorchChoices select','main');await build();verify(await read(),'dikey',627.5,7);
assert.deepEqual(await f.evaluate(()=>{
 const beams=PlanVerandaBeams.build(G);const out=[];
 for(const id of new Set(beams.map(p=>p.sourceSegmentId))){
  const ys=beams.filter(p=>p.sourceSegmentId===id).flatMap(p=>p.poly.map(v=>v.y));
  if(Math.max(...ys)-Math.min(...ys)>20)out.push([Math.min(...ys),Math.max(...ys)]);
 }
 return out;
}),[[505,748],[505,748]]);
assert.match((await read()).note,/mesnet/i);
await reload();verify(await read(),'dikey',627.5,7);
await sample(627.5,502,251);
await f.selectOption('#roofPorchChoices select','child');await build();verify(await read(),'yatay',502,6);
await f.click('#roofSeparate button');assert.equal((await read()).n,2);
await reload();verify(await read(),'yatay',502,6);
assert.deepEqual(await f.evaluate(()=>{
 const child=G.roofs[1],parts=RoofStudio.verandaMembers(child);
 return [child.type,RoofWorkflow.trusses(child).length,parts.filter(m=>m.kind==='post').length,parts.filter(m=>m.kind==='beam').map(m=>Math.round(m.length*10)).sort()];
}),['tek',0,2,[2430,2430,6175]]);
await sample(815.75,386.5,0,10);await select('dikey');await build();
const refused=await read();assert.equal(refused.n,0);assert.equal(refused.dir,'yatay');assert.deepEqual(refused.bill,[]);
console.log('PASS 407 · Veranda included / separate, beam lengths, no phantom truss or overwide end panel');

const demo=await b.newPage({viewport:{width:1280,height:720}});
demo.on('pageerror',e=>errors.push(e.message));
await demo.goto(pathToFileURL(path.resolve(__dirname,'../taslaklar/odak-atolyesi/makas-demo-407.html')).href);
const scene=()=>demo.evaluate(()=>[m.pending,m.span,m.marks.length,m.A[0].w,m.B.at(-1).w,m.ver]);
assert.deepEqual(await scene(),[false,376.5,8,125.5,122.5,'none']);
await demo.click('[data-v="panels"]');await demo.waitForFunction(()=>raf===0);assert.match(await demo.innerText('#tag'),/20 pano · 16 H/);
await demo.click('[data-v="corner"]');assert.equal(await demo.isVisible('#zoom'),false);
await demo.click('[data-dir="dikey"]');assert.deepEqual(await scene(),[false,815.75,4,122.5,125.5,'none']);
await demo.selectOption('#preset','square');assert.equal((await scene())[0],true);
await demo.click('[data-dir="dikey"]');assert.equal((await scene())[1],502);
await demo.selectOption('#preset','both');assert.equal((await scene())[0],true);
await demo.selectOption('#preset','flip');assert.equal((await scene())[1],627.5);
await demo.selectOption('#ver','child');assert.equal((await scene())[1],502);
await demo.selectOption('#down','both');await demo.check('#skin');await demo.click('[data-v="plan"]');
await demo.click('[data-v="iso"]');const rect=await demo.locator('canvas').boundingBox();
await demo.mouse.move(rect.x+200,rect.y+120);await demo.mouse.down();await demo.mouse.move(rect.x+350,rect.y+210);await demo.mouse.up();
await demo.click('#plus');await demo.waitForFunction(()=>raf===0);
assert.ok(await demo.evaluate(()=>zoom>1&&yaw>.8&&boxes.length>40));
await demo.click('#reset');await demo.setViewportSize({width:390,height:844});
assert.ok(await demo.evaluate(()=>document.documentElement.scrollWidth===innerWidth));
console.log('PASS 407 · Offline 3D, corner view, square decision, veranda, controls and mobile width');

assert.deepEqual(errors,[]);
}finally{await b.close()}})().catch(e=>{console.log(e);process.exitCode=1});
