// Run with Node, Playwright and BROWSER_PATH. The test plan has no customer data.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),path=require('node:path');
(async()=>{
const b=await chromium.launch({headless:true,executablePath:process.env.BROWSER_PATH||undefined});
try{
const p=await b.newPage({viewport:{width:1570,height:940}}),errors=[];
p.on('dialog',d=>d.accept());p.on('pageerror',e=>errors.push(e.message));
p.setDefaultTimeout(10000);await p.goto(pathToFileURL(path.resolve(__dirname,'../taslaklar/odak-atolyesi/prefabrik-404.html')).href);
await p.click('#homeNew');await p.fill('#nameBox','Banyo ölçü denemesi');await p.click('#rename .primary');
await p.waitForFunction(()=>document.querySelector('iframe.active')?.contentWindow?.Studio?.state()?.projectName==='Banyo ölçü denemesi');
const f=await(await p.$('iframe.active')).contentFrame();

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
const approx=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' ≠ '+b);
const active=()=>f.evaluate(()=>G.fixtures.find(o=>o.id==='f-wc').y);
const label=key=>f.locator('[data-fm-label="'+key+'"]').innerText();
const selectMode=k=>f.click('[data-fm-mode="'+k+'"]');
const openNet=async()=>{await f.click('#command-tab-annotate');await f.click('#t-net-measure');await f.waitForSelector('[data-ruler=clear][aria-pressed=true]')};
const planValues=()=>f.evaluate(()=>[document.querySelector('#psDistance').textContent,document.querySelector('#psDelta').textContent]);
await focus();
await click(349.74,125.5);
assert.equal(await label('top'),'104,47 cm');
assert.equal(await label('right'),'53,52 cm');
assert.equal(await label('bottom'),'104,47 cm');
assert.equal(await label('top-near'),'14,47 cm');
assert.equal(await label('bottom-near'),'13,97 cm');
assert.equal(await f.locator('[data-fm-key=left] b').innerText(),'0 cm');
await f.click('#fmEnabled');
assert.equal(await f.isVisible('#fmOverlay'),false);
await f.click('#fmEnabled');
await selectMode('center');assert.equal(await label('right'),'86,51 cm');
await selectMode('drain');assert.equal(await label('top'),'122,5 cm');
await selectMode('edge');
const drag=async()=>{await go(349.74,125.5);await p.mouse.down();await go(349.74,132.5)};
await drag();
assert.equal(await label('top'),'111,47 cm');assert.equal(await label('bottom-near'),'6,97 cm');
approx(await active(),125.5);
await p.keyboard.press('Escape');await p.mouse.up();
approx(await active(),125.5);assert.equal(await label('top'),'104,47 cm');
await drag();await p.mouse.up();approx(await active(),132.5);
await f.evaluate(()=>geriAl());approx(await active(),125.5);
await click(349.74,125.5);
await f.click('[data-fm-label=top]');await f.fill('#fmEdit input','130');await p.keyboard.press('Enter');
assert.ok(await f.locator('#fmEdit small').innerText(),'overlap must not move the body');
approx(await active(),125.5);
await f.fill('#fmEdit input','105,5');await p.keyboard.press('Enter');approx(await active(),126.535);
await f.click('[data-fm-key=bottom-near]');await f.click('#fmEdit [aria-label="1 cm artır"]');
await f.click('#fmEdit button[type=submit]');approx(await active(),125.535);
await f.evaluate(()=>{G.secili.locked=true;updateSidebar();draw()});
assert.ok(await f.isDisabled('[data-fm-label=top]'));
await f.evaluate(sample);await focus();
await openNet();
// The shower sits flush on the upper wall. The inside corner must resolve to the wall.
await click(316.75,3);await go(316.75,107.465);
assert.equal((await planValues())[0],'104,47 cm');
await click(316.75,107.465);assert.match((await planValues())[1],/Duş/);
await f.click('#psReset');await click(349,93);await click(349,107.465);
assert.equal((await planValues())[0],'14,47 cm');
await f.click('#psReset');await click(316.75,96);await click(316.75,101);
assert.equal(await f.locator('#qrTitle').innerText(),'Duvar boyunca');
await f.click('#psReset');await click(349,3);await click(349,107.465);
await f.click('#qrUnit');assert.equal((await planValues())[0],'1044,65 mm');
await f.fill('#qrGap','25');await f.click('#qrFlip');await f.click('#psKeep');
const status=expected=>f.evaluate(expected=>{
 const d=Studio.state(),a=d.annotations.at(-1);
 const printed=PlanExport.record().items.some(t=>t.text===expected);
 const cad=JSON.stringify(PlanExport.dxfObjects()).includes('"'+expected+'"');
 return [a.dimKind,a.dimOffset,PlanDimensions.geometry(a).value,AtelierMap.stale(d).length,printed,cad];
},expected);
const valid=['vertical',-25,104.465,0,true,true],updated=['vertical',-25,111.465,0,true,true];
assert.deepEqual(await status('104.47'),valid);
const reload=async()=>{await f.evaluate(()=>Studio.loadProject(PlanProject.validate(structuredClone(Studio.state()))));await focus()};
const first=await f.evaluate(()=>Studio.state());
await reload();assert.deepEqual(await status('104.47'),valid);
await drag();
const during=await f.evaluate(()=>{
 const note=G.annotations.at(-1),state=Fixtures.measureState;
 return [PlanDimensions.geometry(AtelierMap.follow(note,G,state.f)).value,PlanDimensions.geometry(note).value];
});
assert.deepEqual(during,[111.465,104.465]);
await p.keyboard.press('Escape');await p.mouse.up();assert.deepEqual(await status('104.47'),valid);
await drag();await p.mouse.up();approx(await active(),132.5);
assert.deepEqual(await status('111.47'),updated);
assert.deepEqual((await status('104.47')).slice(4),[false,false]);
await f.evaluate(()=>geriAl());assert.deepEqual(await status('104.47'),valid);
await f.evaluate(()=>ileriAl());assert.deepEqual(await status('111.47'),updated);
await reload();assert.deepEqual(await status('111.47'),updated);
await click(349.74,132.5);
await f.click('[data-fm-label=top]');await f.fill('#fmEdit input','105,5');await p.keyboard.press('Enter');
approx((await status('105.5'))[2],105.5);
await f.evaluate(()=>Studio.edit(()=>{G.fixtures=G.fixtures.filter(o=>o.id!=='f-wc')}));
assert.deepEqual((await status('105.5')).slice(3),[1,false,false]);
await f.evaluate(()=>geriAl());assert.deepEqual((await status('105.5')).slice(3),[0,true,true]);
// Open an already stale 403 file. The point is on the old body.
first.revision='5.9.403';delete first.annotations.at(-1).planMeasureRefs[1].anchor;
const legacyTurn=await f.evaluate(d=>{
 const g={nodes:d.n,segs:d.s,elemanlar:d.e,fixtures:d.fixtures};
 g.fixtures[1].angle=0;
 const next=AtelierMap.follow(d.annotations[0],g);
 return PlanDimensions.geometry(next).value;
},first);
approx(legacyTurn,89.51);
first.fixtures[1].y+=7;
await f.evaluate(d=>Studio.loadProject(PlanProject.validate(d)),first);await focus();
assert.deepEqual(await status('111.47'),updated);
await reload();assert.deepEqual(await status('111.47'),updated);
await f.evaluate(sample);await focus();
await openNet();await click(349,93);await click(349,107.465);await f.click('#psKeep');
await drag();await p.mouse.up();approx((await status('21.47'))[2],21.465);
await f.evaluate(()=>Studio.edit(()=>G.fixtures[0].w-=10));approx((await status('26.47'))[2],26.465);
await reload();approx((await status('26.47'))[2],26.465);
const copied=await f.evaluate(()=>{
 const d=Studio.state(),clip=PlanClipboardCore.extract(d,{fixtures:d.fixtures.map(t=>t.id),annotations:d.annotations.map(t=>t.id)});
 let k=0;const out=PlanClipboardCore.paste(d,clip,{x:clip.origin.x+200,y:clip.origin.y},()=>'copy-'+(++k));
 const g=out.state,a=g.annotations.at(-1),wc=g.fixtures.find(q=>q.kind==='wc'&&q.id!=='f-wc');
 wc.y+=3;
 const updated=AtelierMap.follow(a,{nodes:g.n,segs:g.s,elemanlar:g.e,fixtures:g.fixtures});
 return [a.planMeasureRefs[1].ids[0]==='fixture:'+wc.id,PlanDimensions.geometry(updated).value];
});
assert.equal(copied[0],true);approx(copied[1],29.465);

await f.evaluate(sample);await focus();await openNet();
await click(336,143.535);await click(336,157.5);await f.click('#psKeep');
const flip=await f.evaluate(()=>{
 const measure=()=>PlanDimensions.geometry(G.annotations.at(-1)).value;
 const v=[measure()];
 for(const y of [226,125.5,139.465,130]){
  if(!Studio.edit(()=>G.fixtures[1].y=y))throw Error('move rejected '+y);
  const saved=PlanProject.validate(Studio.state());Studio.loadProject(saved);v.push(measure());
 }
 return v;
});
[13.965,5.465,13.965,0,9.465].forEach((v,i)=>approx(flip[i],v));
await f.evaluate(sample);await focus();
await f.click('#command-tab-annotate');await f.click('#t-dimension');
assert.equal(await f.inputValue('#dimensionKind'),'auto');
await f.click('#dimensionDialog button[type=submit]');
await click(348,3);await click(349.74,107.465);await click(283,122);
const dim=await f.evaluate(()=>{const d=Studio.state(),a=d.annotations.at(-1);return [a.dimKind,PlanDimensions.geometry(a).value,a.planMeasureRefs[1].ids[0]]});
assert.equal(dim[0],'vertical');approx(dim[1],104.465);assert.equal(dim[2],'fixture:f-wc');
await drag();await p.mouse.up();approx((await status('111.47'))[2],111.465);

// Compare distinct targets at the same location, including fixed and linked drains.
await f.evaluate(sample);await focus();
await f.evaluate(()=>{
 const check=(v,name)=>{if(!v)throw Error(name)};
 const wc=G.fixtures[1],shower=G.fixtures[0];
 const targets=PlanRuler.nearest(PlanRuler.collect(),wc,sc(),'smart').map(v=>v.p);
 check(targets.some(p=>p.kind==='drain')&&targets.some(p=>p.kind==='product'),'center and drain coincide');
 const stamp=(f,drain)=>{
  const a=PlanRuler.collect().all.find(p=>p.ids?.[0]==='fixture:'+f.id&&p.kind===(drain?'drain':'product'));
  const note={id:'probe',dimKind:'horizontal',x:a.x,y:a.y,angle:0,w:10};
  AtelierMap.bind(note,a,{x:a.x+10,y:a.y},G);return note;
 };
 const data={reservations:{linked:[{id:wc.id,kind:wc.kind,dx:0,dy:0}]},points:[]};
 G.foundation={...G.foundation,plumbing:data};
 const drain=stamp(wc,true),center=stamp(wc,false);
 FoundationUI.saveDrain(wc,{x:0,y:6});
 check(AtelierMap.staleFitting(drain,G)&&!AtelierMap.staleFitting(center,G),'linked drain changed');
 const updatedDrain=AtelierMap.follow(drain,G);
 check(Math.abs(updatedDrain.x-wc.x-6)<.00001&&!AtelierMap.staleFitting(updatedDrain,G),'drain auto-updated');
 const mark={source:wc.id,method:'Sabit',x:wc.x,y:wc.y};
 data.points.push(mark);
 const fixed=stamp(wc,true);mark.x+=6;
 check(AtelierMap.staleFitting(fixed,G)&&!AtelierMap.staleFitting(center,G),'fixed drain changed');
 const newFixed=AtelierMap.follow(fixed,G);
 check(Math.abs(newFixed.x-mark.x)<.00001,'manual drain stays at its fixed location');
 check(FixtureMeasure.distances(wc,'drain').every(v=>v.fixed),'fixed drain locked');
 shower.bathPort={nearCorner:true,cornerX:-1,cornerY:-1};
 const corner=stamp(shower,true);
 shower.bathPort.cornerX=1;
 check(AtelierMap.staleFitting(corner,G),'automatic shower corner');
 check(Math.abs(AtelierMap.follow(corner,G).y-corner.y)===50,'shower drain follows actual corner');
 for(const angle of [0,90,180,270]){
   const test={...wc,angle,kind:'washer',id:'washer',w:60,d:55,x:375,y:120};
   const right=FixtureMeasure.distances(test).find(v=>v.key==='right');
   check(Math.abs(right.gap-(436.25-375-(angle%180?27.5:30)))<.0001,'rotated washer');
 }
 const side=G.segs.find(s=>s.id==='s7');
 G.elemanlar=[{tip_:'kapi',segId:side.id,t:85.5/251,en:80}];
 for(let i=0;i<2;i++){
  check(!FixtureMeasure.distances(wc).some(v=>v.key==='right'),'open door cannot be a solid wall');
  [side.n1,side.n2]=[side.n2,side.n1];
 }
});
await p.setViewportSize({width:1280,height:720});
await f.evaluate(sample);await focus();await click(349.74,125.5);
await f.click('[data-fm-label=top]');
assert.ok(await f.evaluate(()=>{
 const rect=document.querySelector('#fmEdit').getBoundingClientRect();
 return [...document.querySelectorAll('[data-fm-label]')].every(el=>{
  const b=el.getBoundingClientRect();
  return b.right<=rect.left||b.left>=rect.right||b.top>=rect.bottom||b.bottom<=rect.top;
 });
}),'editor must not cover measurement labels');
await p.keyboard.press('Escape');
assert.equal(await f.isVisible('#fmEdit'),false);
assert.deepEqual(errors,[]);
console.log('PASS 404 · real drag, cancel, live edges/center/drain, direct cm edits, lock, undo, clearances, auto direction, save/reopen, live dimensions, 403 upgrade, print/DXF, washer, opening, 1280 layout');

assert.deepEqual(errors,[]);
}finally{await b.close()}})().catch(e=>{console.log(e);process.exitCode=1});
