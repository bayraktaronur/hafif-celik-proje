const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),path=require('node:path');
(async()=>{
const b=await chromium.launch({headless:true,executablePath:process.env.BROWSER_PATH||undefined});
try{
const p=await b.newPage({viewport:{width:1570,height:940}}),errors=[];
p.on('dialog',d=>d.accept());p.on('pageerror',e=>console.log(e.stack.slice(0,350))||errors.push(e.message));
p.setDefaultTimeout(25000);await p.goto(pathToFileURL(path.resolve(__dirname,'../taslaklar/odak-atolyesi/prefabrik-402.html')).href);
await p.click('#homeNew');await p.fill('#nameBox','Pano denemesi');await p.click('#rename .primary');
await p.waitForFunction(()=>document.querySelector('iframe.active')?.contentWindow?.Studio?.state()?.projectName==='Pano denemesi');
const f=await(await p.$('iframe.active')).contentFrame();
async function frame({swap=false,reverse=false,origin=0,initial=10,thickness=6,scope='hepsi'}={}){
 const w=6.5*125.5,h=3*125.5+initial;
 const n=[[0,0],[w,0],[w,h],[0,h]].map(([a,b],i)=>({id:'p'+i,x:(swap?b:a)+origin,y:(swap?a:b)-origin}));
 const s=n.map((q,i)=>({id:'s'+i,n1:reverse?n[(i+1)%4].id:q.id,n2:reverse?q.id:n[(i+1)%4].id,dis:true,k:initial}));
 Studio.loadProject({v:'5',settings:{panelDrawMode:'mixed'},sistem:'prefabrik',projectName:'Pano denemesi',catiYon:swap?'dikey':'yatay',ky:250,dy:300,fire:10,opt:{...PlanProject.DEFAULT_OPTIONS,dis:initial,ic:initial},n,s,r:[],e:[]});
 if(thickness!==initial&&!changeWallThickness(scope,thickness))throw Error('Kalınlık değişmedi');
 Studio.fit();setTool('duvar');draw();
}
const axes=()=>pfAnaliz().runs.map(r=>({id:r.owner.id,d:r.dis,L:r.L,p:r.panelOrg,seat:[r.s0,r.s1],base:r.branchBase,widths:r.slots.map(p=>p.w),fit:r.cfg?.faceFit}));
const pt=async(x,y)=>{const q=await f.evaluate(({x,y})=>toCv(x,y),{x,y}),r=await f.locator('#cv').boundingBox();return [q.x+r.x,q.y+r.y]};
const go=async(x,y)=>p.mouse.move(...await pt(x,y),{steps:4});
const click=async(x,y)=>{await go(x,y);await p.mouse.down();await p.mouse.up();await p.waitForTimeout(100)};

// All values are cm unless a field is explicitly named in mm.
// 6.5 x 3 bays with centres on the CAD grid, not on the finish face.
const reload=()=>f.evaluate(()=>Studio.loadProject(PlanProject.validate(JSON.parse(JSON.stringify(Studio.state())))));
const check=async(swap=false,origin=0,branch=false)=>{
 const actual=await f.evaluate(({swap})=>{
   const A=pfAnaliz(),g=A.runs.filter(r=>r.dis&&!r.makasParalel);
   const u=swap?'x':'y',v=swap?'y':'x';
   const span=axis=>{const list=G.nodes.map(n=>n[axis]);return Math.max(...list)-Math.min(...list)};
   const w=span(v),h=span(u),k=G.segs.find(s=>s.dis).k;
   return {axis:[w,h],outer:[w+k,h+k],inner:[w-k,h-k],
     slots:g.map(r=>r.slots.map(p=>p.w)),H:g.map(r=>r.slots.slice(1).map(p=>(swap?r.ax:r.ay)+p.a)),
     total:A.runs.reduce((n,r)=>n+r.slots.length,0),
     ceiling:PrefabOmega60.build().rooms[0].axes,
     problems:[...Modular.inspect(),...pfThicknessWarnings()],canAlign:canAlignPanelFaces(),
     branch:A.runs.filter(r=>!r.dis).map(r=>[r.L,r.s0+r.s1,...r.slots.map(p=>p.w)]),
     k:G.segs.map(s=>s.k)};
 },{swap});
 assert.deepEqual(actual.axis,[815.75,376.5]);
 assert.deepEqual(actual.outer,[821.75,382.5]);
 assert.deepEqual(actual.inner,[809.75,370.5]);
 assert.deepEqual(actual.outer.map(Math.round),[822,383]);
 assert.deepEqual(actual.inner.map(Math.round),[810,371]);
 assert.deepEqual(actual.slots,[[122.5,125.5,122.5],[122.5,125.5,122.5]]);
 const marks=[125.5+origin,251+origin];
 assert.deepEqual(actual.H,[marks,marks]);
 assert.deepEqual(actual.ceiling,marks);
 assert.equal(actual.total,branch?22:20);
 assert.deepEqual(actual.problems,[]);
 assert.ok(actual.k.every(k=>k===6));
 assert.equal(actual.canAlign,false);
 assert.deepEqual(actual.branch,branch?[[251,3,125.5,122.5]]:[]);
};
for(const swap of [false,true])for(const reverse of [false,true])for(const scope of ['hepsi','dis']){
 const origin=reverse?81.25:0;
 await f.evaluate(frame,{swap,reverse,scope,origin});
 await check(swap,5+(swap?origin:-origin));
 await reload();await check(swap,5+(swap?origin:-origin));
 assert.equal(await f.evaluate(()=>changeWallThickness('hepsi',10)),true);
 assert.deepEqual((await f.evaluate(axes)).filter(r=>r.L===386.5).map(r=>r.widths),[[125.5,125.5,125.5],[125.5,125.5,125.5]]);
}
const bulk=()=>f.locator('button:visible').filter({hasText:'Toplu düzenle'}).first().click();
const branch=async(end,short)=>{
 await click(439.25,130.5);await go(439.25,end);
 assert.deepEqual(await f.evaluate(()=>pfCizimOnizleme(getNode(G.drawStart),G.snapPt).slots.map(x=>x.w)),[125.5,short]);
 await click(439.25,end);await p.keyboard.press('Escape');
};
await f.evaluate(frame,{thickness:10});
await bulk();await f.selectOption('#topluK','6');
assert.ok(await f.isChecked('#bulkFitFaces'));
await f.click('#mbgK .mbtns .mok');
await check(false,5);await branch(381.5,122.5);await check(false,5,true);
await reload();await check(false,5,true);
assert.ok(await f.evaluate(()=>PrefabOmega60.build().notes.some(s=>s.includes('12 mm dudak'))));
const parts=await f.evaluate(()=>PrefabOmega60.build().parts.map(p=>[p.a.x,p.b.x,p.netMm,p.review]));
assert.deepEqual(parts,[[3,436.25,4332.5,true],[442.25,812.75,3705,true],[3,436.25,4332.5,true],[442.25,812.75,3705,true]]);
const metal=await f.evaluate(()=>{
 const a=pfAnaliz(),w=omegaProfilesForPlan(a.runs);
 const m=metrajKalemleri(),l=LoadingList.calculate().rows;
 const st=LoadingCore.omegaStockPlan([{mm:1190,netMm:1190}],[{widthMm:60,lengthCm:125.5,id:'w'}],'2500');
 return [w.every(p=>p.widthMm===60),a.bag.some(c=>!c.uc&&c.tip==='U'&&Number(c.k)===6),
   ...['Saçak omegası','Baş makas omegası','Duvar omegası'].map(name=>[
    m.find(x=>x.kalem===name&&x.olcu.startsWith('60 × 2500 mm'))?.adet,
    l.find(x=>x.name===name&&x.size==='60 × 2500 mm')?.qty]),
   [st.standard.length,st.sharedCount,st.wallCount]];
});
// Since 422 the 251 cm partition uses its 125.5 + 122.5 cm of panels.
// Both the quantity takeoff and shipment must cross the 250 cm threshold together.
const panelRule=await f.evaluate(()=>Number(document.documentElement.dataset.release)>=422);
if(panelRule){
 const wall=await f.evaluate(()=>omegaProfilesForPlan(pfAnaliz().runs).filter(t=>t.name==='Duvar omegası').map(t=>[t.axisLengthCm,t.lengthCm]));
 assert.deepEqual(wall,[[251,248]]);
}
assert.deepEqual(metal,[true,true,[7,7],[4,4],panelRule?[1,1]:[2,2],[1,1,0]]);
// Reproduce an archived centre-locked conversion and fix it via the visible dialog.
await f.evaluate(frame,{thickness:10});
await bulk();await f.selectOption('#topluK','6');await f.uncheck('#bulkFitFaces');await f.click('#mbgK .mbtns .mok');
await branch(386.5,127.5);await reload();
const old=()=>f.evaluate(()=>[Math.max(...G.nodes.map(n=>n.y)),pfThicknessWarnings().length,PrefabOmega60.build().rooms[0].axes,Modular.inspect()]);
assert.deepEqual(await old(),[386.5,5,[130.5,256],[]]);
await f.evaluate(()=>setTool('duvar'));await bulk();await f.selectOption('#topluK','6');
await f.click('#bulkAlignNow');await check(false,5,true);
await p.keyboard.press('Control+z');assert.deepEqual(await old(),[386.5,5,[130.5,256],[]]);
await p.keyboard.press('Control+y');await check(false,5,true);await reload();await check(false,5,true);
// New plans created by pointer and by typing panel counts.
for(const typed of [false,true,'button']){
 await f.evaluate(button=>{Studio.loadProject({v:'5',settings:{panelDrawMode:'mixed'},sistem:'prefabrik',projectName:'Pano denemesi',catiYon:'yatay',ky:250,dy:300,fire:10,opt:{...PlanProject.DEFAULT_OPTIONS,dis:button?10:6,ic:6},n:[],s:[],r:[],e:[]});if(button)setDK(6);else changeWallThickness('hepsi',6);setTool('duvar');G.zoom=.72;draw()},typed==='button');
 const r=await f.locator('#cv').boundingBox();
 await p.mouse.click(r.x+68,r.y+71);const a=await f.evaluate(()=>getNode(G.drawStart));
 for (const [x,y,v] of [[815.75,0,'6,5'],[815.75,376.5,'3'],[0,376.5,'6,5'],[0,0,'3']]){
  await go(x+a.x,y+a.y);
  if(typed===true){for (const c of v)await p.keyboard.press(c);await p.keyboard.press('Enter');}
  else await click(x+a.x,y+a.y);
 }
 await p.keyboard.press('Escape');await check(false,a.y);
}
console.log('PASS 402 · 60 mm walls, CAD grid, both truss directions, 6/10 round trip, branch preview, saved conversion, undo/redo, omega quantities, click and typed walls');

assert.deepEqual(errors,[]);
}finally{await b.close()}})().catch(e=>{console.log(e);process.exitCode=1});
