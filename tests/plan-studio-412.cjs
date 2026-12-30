// Synthetic cross-feature tests. No saved drawings or network access.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),path=require('node:path');
(async()=>{
const b=await chromium.launch({headless:true,executablePath:process.env.BROWSER_PATH||undefined});
try{
const p=await b.newPage({offline:true,viewport:{width:1570,height:940}}),errors=[];
let accept=true,asked='';
p.on('dialog',d=>{asked=d.message();return accept?d.accept():d.dismiss()});p.on('pageerror',e=>errors.push(e.message));
p.setDefaultTimeout(22000);await p.goto(pathToFileURL(path.resolve(__dirname,'../taslaklar/odak-atolyesi/prefabrik-412.html')).href);
await p.click('#homeNew');await p.fill('#nameBox','Banyo ölçü denemesi');await p.click('#rename .primary');
await p.waitForFunction(()=>document.querySelector('iframe.active')?.contentWindow?.Studio?.state()?.projectName==='Banyo ölçü denemesi');
const f=await(await p.$('iframe.active')).contentFrame();

const blank=await f.evaluate(()=>Studio.state());
const fresh=()=>f.evaluate(d=>{Studio.loadProject(d);Studio.fit()},blank);
const reload=()=>f.evaluate(()=>Studio.loadProject(PlanProject.validate(structuredClone(Studio.state()))));
const twin=()=>f.evaluate(()=>{
 const b=BuildingStudio.current();BuildingCore.add(b,{kind:'all',panel:'Karkaslı'});
 b.active=0;Studio.loadProject(BuildingCore.pack(b));Studio.fit();draw();
});
const clickId=sel=>f.click(sel);
{
async function sample(){
 const nodes=[[0,0],[313.75,0],[439.25,0],[815.75,0],[815.75,376.5],[0,376.5],[313.75,251],[439.25,251]];
 const n=nodes.map(([x,y],i)=>({x,y,id:'n'+i}));
 const s=[[0,1],[1,2],[2,3],[3,4],[4,5],[5,0],[1,6],[2,7],[6,7]].map(([i,j],k)=>({id:'s'+k,n1:'n'+i,n2:'n'+j,k:6,dis:k<6}));
 const fixtures=[['shower',361.75,48,90,90,90],['wc',349.74,125.5,36.07,65.98,270],['prefPedestal',336.25,180,45,39,270]].map(([kind,x,y,w,d,angle])=>({id:'f-'+kind,kind,x,y,w,d,angle,mirror:false}));
 const project={v:'5',settings:{panelDrawMode:'mixed'},sistem:'prefabrik',projectName:'Banyo ölçü denemesi',catiYon:'yatay',ky:250,dy:300,fire:10,opt:{...PlanProject.DEFAULT_OPTIONS,dis:6,ic:6},n,s,r:[],e:[],fixtures};
 Studio.loadProject(project);Studio.fit();setTool('sec');draw();
}
await f.evaluate(sample);
const pt=async(x,y)=>{const q=await f.evaluate(({x,y})=>toCv(x,y),{x,y}),r=await f.locator('#cv').boundingBox();return [q.x+r.x,q.y+r.y]};
const go=async(x,y)=>p.mouse.move(...await pt(x,y),{steps:4});
const click=async(x,y)=>{await go(x,y);await p.mouse.down();await p.mouse.up();await p.waitForTimeout(100)};

async function focus(){
 await f.evaluate(()=>{const b=document.querySelector('#cv').getBoundingClientRect();G.zoom=Math.min(2.45,b.height/302)/G.scale;G.pan.x=b.width*.46-376.5*sc();G.pan.y=b.height*.49-125.5*sc();draw()});await p.waitForTimeout(100);
}
const openNet=async()=>{await f.click('#command-tab-annotate');await f.click('#t-net-measure');await f.waitForSelector('[data-ruler=clear][aria-pressed=true]')};
await focus();await openNet();await click(349,3);await click(349,107.465);
await f.fill('#qrGap','25');await f.click('#qrFlip');await f.click('#psKeep');
const status=expected=>f.evaluate(expected=>{
 const d=Studio.state(),a=d.annotations.at(-1);
 const printed=PlanExport.record().items.some(t=>t.text===expected);
 const cad=JSON.stringify(PlanExport.dxfObjects()).includes('"'+expected+'"');
 return [a.dimKind,a.dimOffset,PlanDimensions.geometry(a).value,AtelierMap.stale(d).length,printed,cad];
},expected);
const valid=['vertical',-25,104.465,0,true,true],updated=['vertical',-25,111.465,0,true,true];
assert.deepEqual(await status('104.47'),valid);

await f.evaluate(()=>{
 const q={x:60,y:0};openModal('pencere',getSeg('s0'),q,q);
 const input=document.getElementById('mEn');input.value=60;
 input.dispatchEvent(new Event('input',{bubbles:true}));modalOk();
});
assert.equal(await f.evaluate(()=>Studio.state().e[0].segId),'s0');
await reload();assert.deepEqual(await status('104.47'),valid);
const safe=await f.evaluate(()=>Studio.state());
await f.evaluate(()=>{
 const d=Studio.state(),ref=d.annotations.at(-1).planMeasureRefs[0];
 delete ref.face;const [walls,holes]=JSON.parse(ref.stamp);
 ref.stamp=JSON.stringify([walls,holes.map(h=>h.slice(0,3))]);
 Studio.loadProject(PlanProject.validate(d));
});
assert.deepEqual(await status('104.47'),valid);
await f.evaluate(()=>{
 Studio.edit(()=>G.elemanlar.push({...G.elemanlar[0],id:'local',segId:'s1',t:.1}));
});
assert.deepEqual((await status('104.47')).slice(3),[1,false,false]);
await f.evaluate(()=>geriAl());assert.deepEqual(await status('104.47'),valid);
await f.evaluate(d=>Studio.loadProject(d),safe);await twin();
await f.evaluate(()=>{BuildingStudio.activate(1);Studio.edit(()=>G.fixtures.find(v=>v.kind==='wc').y+=7)});
assert.deepEqual(await status('111.47'),updated);
await reload();assert.deepEqual(await status('111.47'),updated);
await f.evaluate(()=>BuildingStudio.activate(0));assert.deepEqual(await status('104.47'),valid);
console.log('OK · measured face, remote and local windows, old stamps, DXF, upper floor');
await f.evaluate(sample);
await f.evaluate(()=>FoundationUI.open());await clickId('#fdWater');await clickId('#fdApply');
const concrete=()=>f.evaluate(()=>Studio.state().foundation||null);
const saved=await concrete();assert(saved?.plumbing?.points?.length>0);
await f.evaluate(()=>FoundationUI.open());await clickId('#fdRemove');accept=false;await clickId('#fdApply');
assert.match(asked,/tesisat noktası/);assert.deepEqual(await concrete(),saved);
accept=true;await clickId('#fdApply');assert.equal(await concrete(),null);
await f.evaluate(()=>geriAl());assert.deepEqual(await concrete(),saved);
await f.evaluate(()=>ileriAl());assert.equal(await concrete(),null);
await f.evaluate(()=>geriAl());await reload();assert.deepEqual(await concrete(),saved);
await twin();
const showers=()=>f.evaluate(()=>BuildingStudio.current().levels.map(l=>l.plan.fixtures.find(v=>v.kind==='shower').x));
const before=await showers();await clickId('#command-tab-edit');await clickId('#planMirror');
assert.match(await f.locator('dialog[open] option[value=project]').innerText(),/Etkin kat/);
await f.selectOption('dialog[open] select','project');await clickId('dialog[open] button[value=x]');
await p.waitForTimeout(260);
const after=await showers();assert.notEqual(after[0],before[0]);assert.equal(after[1],before[1]);
await reload();assert.deepEqual(await showers(),after);
console.log('OK · concrete, plumbing, cancel, apply, undo/redo, reload and mirror scope');
}
await fresh();
{
 const page=p,L=s=>f.locator(s),click=clickId;
 const run=fn=>page.evaluate('('+fn+')(document.querySelector("iframe.active").contentWindow)');
 await run(w=>{
  const d=w.Studio.state();
  d.sistem='prefabrik';d.catiYon='dikey';d.opt.frameLines=[];d.roofs=[];d.opt.osb=false;
  const v=[[0,0],[637.5,0],[637.5,690.25],[0,690.25]];
  d.n=v.map(([x,y],i)=>({id:'n'+i,x,y}));
  d.s=v.map((_,i)=>({id:'s'+i,n1:'n'+i,n2:'n'+((i+1)%4),k:10,elemanlar:[],kSabit:true,dis:true,pfSnap:true}));
  d.e=[];w.Studio.loadProject(d);
  const {run:r,item:it}=w.pfRunOf(w.getSeg('s2'));
  const bays=r.slots.filter(p=>Math.abs(p.w-125.5)<.001);
  const t=(p,width)=>((it.rev?it.L-(p.a+p.b)/2:(p.a+p.b)/2)-width/2)/it.L;
  d.e=[{id:'w1',tip_:'pencere',segId:'s2',t:t(bays[1],120),en:120,yuk:120,ad:'P4',catalogId:'p4',kapiYon:'ic',penTip:'tek-kanat',windowHand:'sag',hand:'sol'},
       {id:'d1',tip_:'kapi',segId:'s2',t:t(bays.at(-1),90),en:90,yuk:205,ad:'Sol çelik kapı',kapiYon:'ic',yan:1,mentese:'a',kapiTip:'dis',catalogId:'steel-sol',hand:'sol'}];
  w.Studio.loadProject(d);w.Studio.fit();
 });
 await page.waitForTimeout(400);
 const at=async(x,y)=>{
  const b=await L('#cv').boundingBox(),p=await run('w=>w.toCv('+x+','+y+')');
  return [b.x+p.x,b.y+p.y];
 };
 const right=async(x,y)=>{await page.mouse.click(...await at(x,y),{button:'right'});await page.waitForTimeout(220)};
 const state=()=>run(w=>w.G.elemanlar.map(o=>[o.id,o.en,o.yuk,637.5*(1-o.t)-o.en/2,o.catalogId,o.mentese||null,o.windowHand||null,w.PanelProduction.sill(o)]));
 const [win,door]=await state(),menu=L('#openingActions'),form=L('#atLink .oe-size');
 const submit=async(a,b)=>{
  await form.locator('[name=widthCm]').fill(a);await form.locator('[name=heightCm]').fill(b);
  await form.locator('[type=submit]').click();await page.waitForTimeout(230);
 };

 await click('#command-tab-annotate');await click('#t-dimension');await click('#dimensionDialog button[type=submit]');
 for(const [x,y] of [[win[3]-60,690.25],[win[3]+60,690.25],[win[3],590]]){
  await page.mouse.move(...await at(x,y),{steps:5});await page.mouse.click(...await at(x,y));await page.waitForTimeout(100)
 }
 await page.keyboard.press('Escape');await click('#command-tab-build');
 const check=async size=>assert.deepEqual(await f.evaluate(n=>{
  const d=Studio.state(),a=d.annotations.at(-1);
  return [a.w,AtelierMap.stale(d).length,PlanExport.record().items.some(i=>i.text===String(n)),JSON.stringify(PlanExport.dxfObjects()).includes('"'+n+'"')];
 },size),[size,0,true,true]);
 await check(120);await right(win[3],690.25);await menu.getByText('Ölçüyü düzenle').click();await submit('160','180');
 await check(160);assert.deepEqual((await state())[1],door);
 await f.evaluate(()=>geriAl());await check(120);await f.evaluate(()=>ileriAl());await check(160);
 await reload();await check(160);
 console.log('OK · 120 → 160, door unchanged, history and DXF');
 await fresh();
 await run(w=>{
  const d=w.Studio.state();
  d.sistem='prefabrik';d.catiYon='yatay';d.opt.frameLines=[];d.roofs=[];
  d.sheetInfo={projectNo:'PS-084',location:'Sapanca, Sakarya',revision:'02',date:'2026-12-30',company:'Örnek yapı',contact:'Mimari proje birimi'};
  const v=[[0,0],[627.5,0],[1004,0],[1004,637.5],[627.5,637.5],[0,637.5]];
  d.n=v.map(([x,y],i)=>({id:'n'+i,x,y}));
  d.s=[[0,1],[1,2],[2,3],[3,4],[4,5],[5,0],[1,4]].map(([a,b],i)=>({id:'s'+i,n1:'n'+a,n2:'n'+b,k:i===6?6:10,elemanlar:[],kSabit:true,dis:i!==6,pfSnap:true}));
  d.e=[[0,.22],[1,.36],[2,.28],[2,.68],[3,.36],[4,.12],[4,.42,1],[4,.72],[5,.25],[5,.65],[6,.35,1]].map(([s,t,k],i)=>({id:'o'+i,tip_:k?'kapi':'pencere',segId:'s'+s,en:k?90:110,yuk:k?210:140,t,ad:k?'Kapı':'Pencere',yan:1,mentese:'a',kapiTip:s===6?'ic':'dis'}));
  w.Studio.loadProject(d);w.Studio.fit();w.RoofStudio.open();w.RoofWorkflow.refreshDecision();w.RoofStudio.fromPlan();
  const out=w.Studio.state();w.Studio.loadProject(out);w.Studio.fit();
 });

 const report=()=>f.evaluate(()=>{
  const list=LoadingList.calculate(),panels=list.rows.filter(r=>r.group==='Panel');
  const issues=Prefab.issues().filter(i=>i.code==='opening-joint');
  const count=rows=>rows.reduce((n,r)=>n+r.calculated,0);
  const pending=panels.filter(r=>r.sources.some(s=>s.openingReview));
  const bill=metrajKalemleri().filter(r=>r.grup.startsWith('Paneller')&&/teyidi/.test(r.olcu));
  return {n:issues.length,held:count(pending),confirmed:count(panels.filter(r=>r.sources.some(s=>s.opening)&&r.qty>0)),
   wrong:pending.some(r=>r.qty!==null),marked:bill.reduce((n,r)=>n+r.adet,0),warning:list.jobIssues?.some(t=>t.includes('mesnet')),
   spans:Studio.state().roofs.flatMap(z=>RoofWorkflow.trusses(z).filter(t=>!t.supported).map(t=>t.p.x))};
 });
 const expected={n:7,held:14,confirmed:4,wrong:false,marked:14,warning:true,spans:[125.5,502]};
 assert.deepEqual(await report(),expected);
 await f.evaluate(()=>{const d=Studio.state();d.opt.cati='tek';d.roofs[0].type='tek';Studio.loadProject(PlanProject.validate(d))});
 assert.deepEqual(await report(),expected);
 await f.evaluate(()=>{
  const d=Studio.state();d.e=[{...d.e[0],id:'cut',segId:'s0',en:120,yuk:120,t:5/627.5}];
  Studio.loadProject(PlanProject.validate(d));
 });
 const base=await report();assert.equal(base.n,0);assert.equal(base.held,0);assert.deepEqual(base.spans,[]);
 await f.evaluate(()=>Studio.edit(()=>{G.elemanlar[0].production={kind:'Pres',sillMm:900,widthMm:1260,heightMm:1220}}));
 const rough=await report();assert.equal(rough.n,1);assert.deepEqual(rough.spans,[125.5]);assert.equal(rough.held,2);
 await f.evaluate(()=>geriAl());assert.deepEqual(await report(),base);
 await f.evaluate(()=>{const d=Studio.state();d.e[0].en=60;d.e[0].t=65.75/627.5;Studio.loadProject(PlanProject.validate(d))});
 const slight=await report();assert.equal(slight.n,1);assert.deepEqual(slight.spans,[125.5]);assert.equal(slight.held,2);
 await f.evaluate(()=>{const d=Studio.state();d.e=[10,67].map((x,i)=>({...d.e[0],en:40,id:'v'+i,t:x/627.5}));Studio.loadProject(PlanProject.validate(d))});
 const pair=await report();assert.equal(pair.n,2);assert.equal(pair.held,1);assert.deepEqual(pair.spans,[]);
}
assert.deepEqual(errors,[]);
console.log('PASS 412 · dimensions, floors, slab, plumbing, gable and mono-pitch, rough cuts, shipments, 2.5 mm overlap and two openings');
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
