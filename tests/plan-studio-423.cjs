const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),path=require('node:path');
(async()=>{
const b=await chromium.launch({headless:true,executablePath:process.env.BROWSER_PATH||undefined});
try{
const p=await b.newPage({viewport:{width:1570,height:940}}),errors=[];
p.on('dialog',d=>d.accept());p.on('pageerror',e=>console.log(e.stack.slice(0,350))||errors.push(e.message));
p.setDefaultTimeout(25000);await p.goto(pathToFileURL(path.resolve(__dirname,'../taslaklar/odak-atolyesi/prefabrik-423.html')).href);
await p.click('#homeNew');await p.fill('#nameBox','Makas denemesi');await p.click('#rename .primary');
await p.waitForFunction(()=>document.querySelector('iframe.active')?.contentWindow?.Studio?.state()?.projectName==='Makas denemesi');
const f=await(await p.$('iframe.active')).contentFrame();


const sample=await f.evaluate(()=>{
 const n=[[0,0],[376.5,0],[376.5,261],[0,261]].map(([x,y],i)=>({x,y,id:'n'+i})),s=n.map((a,i)=>({id:'s'+i,n1:a.id,n2:n[(i+1)%4].id,k:10,dis:true}));
 const e=[0,2].map(i=>{
  const o={id:'win'+i,tip_:'pencere',penTip:'cift-kanat',kapiTip:'ic',segId:'s'+i,en:120,yuk:100,t:(376.5-120)/753};
  o.joinery={basis:Joinery.signature(o),w:1185,h:985};
  return o;
 });
 const d={v:'5',sistem:'prefabrik',projectName:'Makas denemesi',ky:250,dy:300,fire:10,catiYon:'yatay',opt:{...PlanProject.DEFAULT_OPTIONS,h:250,dis:10,ic:6,windowSillMm:1000},n,s,r:[],e,fixtures:[]};
 Studio.loadProject(PlanProject.validate(d));Studio.fit();draw();
 return Studio.state();
});
const read=()=>f.evaluate(()=>{
 const rows=LoadingList.calculate().rows,parts=rows.filter(r=>r.sources[0]?.windowPart);
 const ids=parts.flatMap(r=>r.sources.map(s=>s.id));
 const pnl=rows.filter(r=>r.name.startsWith('Pencereli panel'));
 return {parts:parts.map(r=>[r.sources[0].windowPart,r.group,r.size,r.qty]),unique:new Set(ids).size,
  area:parts.flatMap(r=>r.sources.map(s=>s.fill?.area||0)).reduce((x,y)=>x+y,0),
  preview:parts.find(r=>r.sources[0].windowPart==='frame')?.cutting,
  full:pnl.map(r=>r.qty),pvc:rows.filter(r=>r.sources[0]?.joineryRule).reduce((n,r)=>n+r.qty,0),
  fit:PanelProduction.windowFit(G.elemanlar[0]),slots:pfAnaliz().runs.map(r=>r.slots.map(p=>[p.a,p.b,p.k]))};
});
const old=await read();
assert.deepEqual(old.fit,{widthMm:1205,heightMm:1005});assert.equal(old.parts.length,0);
const open=()=>f.evaluate(()=>PanelProduction.open());
await open();
const dialog=f.locator('#ppConfig'),checks=dialog.locator('[name=splitWindow]'),apply=()=>dialog.locator('[type=submit]').click();
assert.equal(await checks.count(),2);
await checks.first().check();await checks.last().check();
assert.match(await dialog.locator('output').first().innerText(),/üst 500 .*fark 15 mm/);
assert.equal(await dialog.locator('[data-fit]:visible').count(),0);
await dialog.locator('[name=panelSystem]').selectOption('Karkaslı');
await apply();assert.match(await dialog.locator('[role=status]').innerText(),/tek parça/);
await dialog.locator('[name=panelSystem]').selectOption('Belirlenmedi');
await apply();assert.equal(await dialog.isVisible(),false);
const now=await read();
assert.deepEqual(now.parts,[['lower','Panel','100 × 1250 × 1000 mm',2],['upper','Panel','100 × 1250 × 500 mm',2],['frame','Metal','100 mm duvar · 120/100',2]]);
assert.equal(now.unique,6);assert.equal(now.pvc,2);assert.deepEqual(now.full,[]);assert.equal(now.fit,null);
assert.deepEqual(now.slots,old.slots);assert.match(now.preview,/fark 15 mm/);
const saved=await f.evaluate(()=>Studio.state());
const restore=d=>f.evaluate(x=>{Studio.loadProject(PlanProject.validate(x));Studio.fit();draw()},d);
await restore(saved);assert.deepEqual(await read(),now);
await open();assert.equal(await checks.count(),2);await checks.first().uncheck();await apply();
const mixed=await read();assert.deepEqual(mixed.full,[1]);assert.equal(mixed.unique,3);
await open();await dialog.locator('[data-fit]:visible').click();await checks.first().check();await apply();
assert.match(await dialog.locator('[role=status]').innerText(),/Özel kesim/);await dialog.locator('[data-cancel]').click();
assert.deepEqual(await read(),mixed);
await restore(saved);
await f.evaluate(()=>{G.opt.customerSpec={outer:'EPS',inner:'EPS'}});
assert.equal((await read()).area,3.75);
const visual=await f.evaluate(()=>{
 const a=ProjectReview.current(),m=a.materials.filter(r=>/^Pencere (altı|üstü|kasası)/.test(r.name));
 return {steps:m.map(r=>r.steps),parts:a.list.filter(p=>p.detail?.includes('Metal kasa şematik')).length};
});
assert.equal(visual.parts,2);assert.equal(visual.steps.length,3);assert.equal(visual.steps[0].length,2);
for(const steps of visual.steps)assert.deepEqual(steps,visual.steps[0]);
await f.evaluate(()=>PanelProduction.setSystem('Karkaslı'));
const invalid=await read();assert.equal(invalid.parts.length,0);assert(invalid.full.length&&invalid.full.every(x=>x===null));
const custom=structuredClone(saved);custom.e[0].production.sillMm=800;await restore(custom);
const heights=await read();assert(heights.parts.some(r=>r[2].endsWith('700 mm')));assert.match(heights.preview,/üst 700/);assert.match(heights.preview,/üst 500/);
assert.deepEqual(errors,[]);console.log('423 OK');
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
