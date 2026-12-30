const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),path=require('node:path');
(async()=>{
const b=await chromium.launch({headless:true,executablePath:process.env.BROWSER_PATH||undefined});
try{
const p=await b.newPage({viewport:{width:1570,height:940}}),errors=[];
const dialogs=[];let approve=true;p.on('dialog',d=>{dialogs.push(d.message());return approve?d.accept():d.dismiss();});p.on('pageerror',e=>console.log(e.stack.slice(0,350))||errors.push(e.message));
p.setDefaultTimeout(25000);await p.goto(pathToFileURL(path.resolve(__dirname,'../taslaklar/odak-atolyesi/prefabrik-409.html')).href);
await p.click('#homeNew');await p.fill('#nameBox','Çatı denemesi');await p.click('#rename .primary');
await p.waitForFunction(()=>document.querySelector('iframe.active')?.contentWindow?.Studio?.state()?.projectName==='Çatı denemesi');
const f=await(await p.$('iframe.active')).contentFrame();


async function sample(w,d,v=0,k=6,dir='yatay'){
 await f.evaluate(({w,d,v,k,dir})=>{
  const points=[[0,0],[w,0],[w,d],[0,d]];
  if(v)points.push([w,d+v],[0,d+v]);
  const n=points.map(([x,y],i)=>({x,y,id:'n'+i}));
  const s=n.slice(0,4).map((node,i)=>({id:'s'+i,n1:node.id,n2:n[(i+1)%4].id,k,dis:true}));
  if(v)s.push(...[[2,4],[4,5],[5,3]].map(([i,j],key)=>({id:'v'+key,n1:'n'+i,n2:'n'+j,k:10,tip:'veranda',dis:false})));
  const r=v?[{id:'ver1',nodeIds:['n3','n2','n4','n5'],tip:'veranda',ad:'Veranda'}]:[];
  Studio.loadProject({v:'5',sistem:'prefabrik',projectName:'Çatı denemesi',ky:250,dy:300,fire:10,
    catiYon:dir,opt:{...PlanProject.DEFAULT_OPTIONS,dis:k,ic:k},n,s,r,e:[],fixtures:[]});
  Studio.fit();draw();RoofStudio.open();RoofWorkflow.refreshDecision();
 },{w,d,v,k,dir});
 await f.waitForSelector('#roofSpanChoice',{state:'visible'});
}
await f.evaluate(()=>{
 const n=[[0,0],[1192.25,0],[1192.25,888.5],[564.75,888.5],[564.75,444.25],[0,444.25]].map(([x,y],i)=>({x,y,id:'n'+i}));
 const s=n.map((node,i)=>({id:'s'+i,n1:node.id,n2:n[(i+1)%n.length].id,k:10,dis:true}));
 Studio.loadProject({v:'5',sistem:'prefabrik',projectName:'Çatı denemesi',ky:250,dy:300,fire:10,catiYon:'yatay',opt:{...PlanProject.DEFAULT_OPTIONS,dis:10,ic:6},n,s,r:[],e:[],fixtures:[]});
 Studio.fit();draw();RoofStudio.open();RoofWorkflow.refreshDecision();
 window.boundsL=[[559.75,-5],[1197.25,-5],[1197.25,893.5],[559.75,893.5]].map(([x,y])=>({x,y}));
});await f.waitForSelector('#roofSpanChoice');

const roof=()=>f.evaluate(()=>{
 const z=G.roofs[0],ts=z?RoofWorkflow.trusses(z):[];
 return {n:G.roofs.length,dir:G.catiYon,angle:z?.angle%180,posts:pfAnaliz().bag.filter(i=>i.tip==='kose').length,
 panels:pfAnaliz().runs.flatMap(r=>r.slots).length,joints:pfAnaliz().bag.filter(i=>i.tip==='H').length,
 spans:ts.map(t=>Math.round(Math.hypot(t.p.x-t.q.x,t.p.y-t.q.y)*100)/100),bad:ts.filter(t=>!t.supported).length,
 bill:metrajKalemleri().filter(r=>r.kalem==='Çatı makası').map(r=>r.adet),xy:G.nodes.map(n=>[n.x,n.y]),note:document.getElementById('roofSpanNote').textContent,
 errors:Prefab.issues().filter(i=>i.code.startsWith('module-')).map(i=>i.message)};
});
const reload=()=>f.evaluate(()=>{Studio.loadProject(PlanProject.validate(JSON.parse(JSON.stringify(Studio.state()))));RoofStudio.open();RoofWorkspace.show('edges')});
async function sketch(){
 await f.click('#re-draw-main');
 assert.equal(await f.isVisible('#roofBoundaryStop'),true);
 await f.evaluate(()=>{
   const d=RoofWorkflow.getDraft(),p=boundsL;
   d.points.push(p[0],p[1],{x:p[1].x,y:445},p[2],p[3],{x:p[0].x,y:445});
   RoofWorkflow.hint('plan');RoofStudio.repaint();
 });
 await f.click('#roofBoundaryFinish');
}
assert.equal(await f.isVisible('#re-draw-main'),true);
assert.equal(await f.isDisabled('#re-draw-child'),true);
await f.evaluate(()=>RoofStudio.fromPlan());
assert.equal((await roof()).n,0);
await f.click('#re-standards');assert.equal(await f.evaluate(()=>document.querySelector('#standardRoofForm option[value=cornerKarga]').disabled),true);
await p.keyboard.press('Escape');assert.equal(await f.isVisible('#roofDialog'),true);

const snapshot=()=>f.evaluate(()=>{
  const A=pfAnaliz(),cm=v=>Math.round(v*1000)/1000,counts=PanoAxes.snapshot();
  return {
   nodes:G.nodes.map(n=>[n.x,n.y]),
   posts:A.bag.filter(j=>j.tip==='kose').map(j=>{const p=pfKoseRect(j.nid,10);return [p.x,p.y,p.w,p.h]}),
   runs:A.runs.map(r=>[r.owner.id,r.s0,r.s1,r.slots.map(s=>s.w),r.slots.slice(1).map(s=>cm((r.ux?r.ax:r.ay)+s.a))]),
   supports:RoofWorkflow.trusses(G.roofs[0]).map(t=>[cm(t.p.x),cm(t.p.y),cm(t.q.x),cm(t.q.y),t.supported]),
   off:counts.groups.flatMap(g=>g.checks).filter(c=>c.kind==='off').length,
  };
});
const state=()=>f.evaluate(()=>JSON.stringify([Studio.state(),G.hist.length]));
const turn=async dir=>{await f.selectOption('#roofSpanChoice',dir);await f.click('#roofFitPanels');};

const original=await roof();
await sketch();const left=await roof(),initialRows=await snapshot();
assert.deepEqual(left.bill,[7]);
assert.equal(left.n,1);assert.equal(left.dir,'yatay');assert.deepEqual(left.xy,original.xy);
assert.deepEqual(left.spans,Array(7).fill(888.5));assert.equal(left.bad,1);
assert.deepEqual([left.posts,left.panels,left.joints],[6,36,30]);assert.deepEqual(left.errors,[]);
assert.equal(await f.isDisabled('#roofSpanApply'),true);
assert.match(await f.innerText('#roofDirectionImpact'),/135,5 cm/);assert.match(left.note,/Mevcut Yatay.*Kısa yön Dikey/);
const fixed=await f.evaluate(()=>JSON.stringify(Studio.state()));
approve=false;await f.click('#roofFitPanels');approve=true;
assert.equal(await f.evaluate(()=>JSON.stringify(Studio.state())),fixed);
await f.click('#roofFitPanels');
const right=await roof();
assert.deepEqual(right.bill,[8]);
assert.equal(right.dir,'dikey');assert.deepEqual(right.xy[2],[1202.25,878.5]);assert.deepEqual(right.xy[4],[569.75,439.25]);
assert.deepEqual([right.posts,right.panels,right.joints],[6,36,30]);assert.deepEqual(right.errors,[]);
assert.deepEqual(right.spans,Array(8).fill(632.5));assert.equal(right.bad,4);
assert.match(right.note,/8 makastan 4/);
assert.equal(await f.evaluate(()=>LoadingList.calculate().jobIssues.some(m=>m.includes('8 makastan 4'))),true);
await p.keyboard.press('Control+z');assert.deepEqual((await roof()).xy,left.xy);
await p.keyboard.press('Control+y');assert.deepEqual((await roof()).xy,right.xy);
await reload();assert.deepEqual((await roof()).spans,right.spans);
assert.equal((await roof()).bad,4);
const vertical=await snapshot();
assert.equal(vertical.off,0);assert.deepEqual(vertical.posts[0].slice(2),[10,5]);
assert.equal(vertical.runs[0][4][0],130.5);
await f.selectOption('#roofSpanChoice','yatay');
assert.match(await f.innerText('#roofDirectionImpact'),/En -10 cm, derinlik \+10 cm/);
const beforeCancel=await state();approve=false;
await f.click('#roofFitPanels');assert.equal(await state(),beforeCancel);
assert.match(dialogs.at(-1),/888,5 cm/);
assert.equal(await f.evaluate(()=>catiYonAyarla('yatay')),false);
assert.equal(await state(),beforeCancel);
approve=true;await f.click('#roofFitPanels');
const initial=await snapshot();
assert.deepEqual(initial,initialRows);
assert.deepEqual(initial.posts[0].slice(2),[5,10]);assert.equal(initial.off,0);
assert.equal(initial.runs[0][4][0],125.5);
await f.selectOption('#roofSpanChoice','dikey');
assert.match(await f.innerText('#roofDirectionImpact'),/Yeni makas açıklığı 632,5 cm/);
await f.click('#roofFitPanels');assert.deepEqual(await snapshot(),vertical);
await turn('yatay');assert.deepEqual(await snapshot(),initial);
await turn('dikey');assert.deepEqual(await snapshot(),vertical);

// Recreate the saved 408 return, including opposite anchor directions.
await f.evaluate(()=>{
 const d=JSON.parse(JSON.stringify(Studio.state()));
 for(const r of pfAnaliz().runs){
  const s=d.s.find(s=>s.id===r.owner.id);
  if(r.ux===1){s.pnlCfg.dizi[0]-=5;s.pnlCfg.dizi[s.pnlCfg.dizi.length-1]+=5;}
  if(s.id==='s1'||s.id==='s5')s.panelGridAnchor={axis:'y',offset:s.id==='s1'?0:-439.25};
 }
 Studio.loadProject(PlanProject.validate(d));Studio.fit();draw();RoofStudio.open();RoofWorkspace.show('edges');
});
assert.equal((await snapshot()).off,18);
await f.click('#roofClose');await f.click('.pa-roof');
assert.equal(await f.isVisible('#roofAlignRows'),true);
const damaged=await state();approve=false;await f.click('#roofAlignRows');
assert.equal(await state(),damaged);
approve=true;await f.click('#roofAlignRows');assert.deepEqual(await snapshot(),vertical);
await p.keyboard.press('Control+z');assert.equal((await snapshot()).off,18);
await p.keyboard.press('Control+y');await reload();assert.deepEqual(await snapshot(),vertical);
await turn('yatay');assert.deepEqual(await snapshot(),initial);
approve=false;await f.click('#roofAlignSeats');assert.deepEqual(await snapshot(),initial);
approve=true;await f.click('#roofAlignSeats');const paired=await roof();
assert.deepEqual([paired.posts,paired.panels,paired.joints,paired.bad],[6,37,31,0]);assert.deepEqual(paired.errors,[]);
assert.deepEqual((await snapshot()).runs[0][4].slice(3,6),[502,564.75,627.5]);
await reload();assert.equal((await roof()).bad,0);
await turn('dikey');assert.equal((await snapshot()).off,0);
await turn('yatay');assert.equal((await roof()).bad,0);
console.log('PASS 409 · L plan, 18 displaced H seams, 408 anchors, exact reversal twice, opt-in extra H, support warnings, save and undo');

await sample(502,350,0,10);
await f.click('#re-build');
const beforeSpecial=await state();approve=false;
await f.selectOption('#roofSpanChoice','dikey');
assert.match(await f.innerText('#roofDirectionImpact'),/D\d+ · \d+\. pano 99 cm/);
await f.click('#roofSpanApply');
assert.match(dialogs.at(-1),/Standart dışı.*99 cm/);assert.equal(await state(),beforeSpecial);
assert.equal(await f.evaluate(()=>RoofWorkflow.direction('dikey',true)),false);
assert.equal(await state(),beforeSpecial);
approve=true;await f.click('#roofSpanApply');
assert.equal((await roof()).dir,'dikey');assert.equal((await roof()).errors.length,2);
await p.keyboard.press('Control+z');assert.equal((await roof()).dir,'yatay');
await f.evaluate(()=>{G.trussOverrides=[{axis:'x',from:125.5,to:126,nodeId:'n0'}];});
const locked=await state();
assert.equal(await f.evaluate(()=>catiYonAyarla('dikey')),false);assert.equal(await state(),locked);
console.log('PASS 409 · standard limit, custom panel dimensions, confirmation/cancel, common direction guard, locked truss');

for(const k of [6,10]){
 await sample(502,502,0,k);
 await f.click('#re-build');assert.equal((await roof()).n,0);
 await f.selectOption('#roofSpanChoice','dikey');await f.click('#re-build');
 assert.equal((await roof()).dir,'dikey');
 await f.selectOption('#roofSpanChoice','yatay');await f.click('#roofSpanApply');
 const actual=await roof();
 assert.deepEqual(actual.errors,[]);assert.equal(actual.posts,4);
 assert.deepEqual(await f.evaluate(()=>{const r=pfKoseRect('n0',G.segs[0].k);return [r.w,r.h];}),[k/2,k]);
}
await f.evaluate(()=>{
 const n=[[0,0],[815.75,0],[815.75,376.5],[0,376.5],[376.5,0],[376.5,376.5]].map(([x,y],i)=>({id:'n'+i,x,y}));
 const s=[[0,4],[4,1],[1,2],[2,5],[5,3],[3,0],[4,5]].map(([a,b],i)=>({id:'s'+i,n1:'n'+a,n2:'n'+b,k:i===6?6:10,dis:i!==6}));
 Studio.loadProject({v:'5',sistem:'prefabrik',projectName:'Çatı denemesi',ky:250,dy:300,fire:10,catiYon:'yatay',opt:{...PlanProject.DEFAULT_OPTIONS,dis:10,ic:6},n,s,r:[],e:[],fixtures:[]});
 Studio.fit();draw();RoofStudio.open();RoofWorkspace.show('edges');
});
await f.click('#re-build');const partitions=await snapshot();
assert.equal(await f.evaluate(()=>pfKoseCevir()),false);
await f.selectOption('#roofSpanChoice','dikey');await f.click('#roofSpanApply');
assert.equal((await roof()).dir,'dikey');assert.deepEqual((await roof()).errors,[]);
await reload();assert.deepEqual((await roof()).errors,[]);
assert.deepEqual(await f.evaluate(()=>pfAnaliz().runs.find(r=>!r.dis).slots.map(p=>p.w)),[120.5,125.5,120.5]);
await f.selectOption('#roofSpanChoice','yatay');await f.click('#roofSpanApply');
assert.deepEqual(await snapshot(),partitions);
await f.evaluate(()=>{
 const n=[0,800].flatMap(dx=>[[0,0],[502,0],[502,376.5],[0,376.5]].map(([x,y],i)=>({id:'n'+(dx?4+i:i),x:x+dx,y})));
 const s=n.map((p,i)=>({id:'s'+i,n1:p.id,n2:n[i%4===3?i-3:i+1].id,k:6,dis:true}));
 Studio.loadProject({v:'5',sistem:'prefabrik',projectName:'Çatı denemesi',ky:250,dy:300,fire:10,catiYon:'yatay',opt:{...PlanProject.DEFAULT_OPTIONS,dis:6,ic:6},n,s,r:[],e:[],fixtures:[]});
 Studio.fit();draw();RoofStudio.open();RoofWorkspace.show('edges');
});
for(const off of [0,800]){
 await f.click('#re-draw-main');
 await f.evaluate(off=>{
   const d=RoofWorkflow.getDraft();
   d.points.push(...[[-3,-3],[505,-3],[505,379.5],[-3,379.5]].map(([x,y])=>({x:x+off,y})));
   RoofWorkflow.hint('plan');RoofStudio.repaint();
 },off);
 await f.click('#roofBoundaryFinish');
 assert.equal(await f.evaluate(()=>RoofWorkflow.missingBodies()),off?0:1);
 await f.click('#roof-task-edges');
}
assert.equal((await roof()).n,2);
await f.selectOption('#roofSpanChoice','dikey');await f.click('#roofSpanApply');
assert.deepEqual(await f.evaluate(()=>G.roofs.map(z=>RoofWorkflow.trusses(z).length)),[4,4]);
await reload();assert.equal((await roof()).dir,'dikey');
console.log('PASS 409 · Square, 6 and 10 cm corners, partitioned 10 cm grid, separate buildings and shared direction');
assert.deepEqual(errors,[]);
}finally{await b.close()}})().catch(e=>{console.log(e);process.exitCode=1});
