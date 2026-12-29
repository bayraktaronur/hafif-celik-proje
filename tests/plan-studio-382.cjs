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
  await page.goto(pathToFileURL(PS_APP||path.resolve(__dirname,'../taslaklar/odak-atolyesi/prefabrik-382.html')).href);
  await page.click('#homeNew');await page.fill('#nameBox','Veranda');await page.check('#psStartSpecs');await page.click('#rename .primary');
  await page.waitForFunction(()=>document.querySelector('iframe.active')?.contentWindow?.PlanExport);
  const f=await(await page.$('iframe.active')).contentFrame();
  page.on('dialog',d=>d.accept());
  const ui=f.locator('#customerEditor'),open=async()=>{await f.click('#technicalStart');await ui.waitFor()};
  const set=(k,v)=>ui.locator('[data-field="'+k+'"]').selectOption(String(v));
  const save=async(ok=true)=>{
   await ui.locator('.ct-save').click();
   if(ok)await ui.waitFor({state:'detached',timeout:2800}).catch(async()=>{throw Error(await ui.locator('[role=status]').innerText())});
   if(!ok)assert(await ui.count());
  };
  const state=()=>f.evaluate(()=>Studio.state());
  await ui.waitFor();
  const hint=ui.locator('[data-cover-report]');
  await set('hCover','true');assert.match(await hint.innerText(),/0 pencere latası/);
  await set('hCover','false');assert(await hint.isHidden());
  await set('hCover','true');await save();assert.equal((await state()).opt.hCover,true);
  const synthetic=await f.evaluate(()=>{
   const n=[[0,0],[376.5,0],[376.5,386.5],[0,386.5]].map(([x,y],i)=>({id:'n'+i,x,y}));
   const s=n.map(({id},i)=>({id:'w'+i,n1:id,n2:'n'+((i+1)%4),dis:true,k:10,kSabit:true}));
   const e=[{id:'opening',segId:'w0',tip_:'pencere',en:80,yuk:120,ad:'Pencere',t:148.25/376.5,penTip:'surme'}];
   return {...Studio.state(),n,s,e,r:[],catiYon:'yatay'};
  });
  const pieceLengths=ref=>f.evaluate(ref=>ProjectSpecs.covers().filter(c=>c.windowRef===ref).map(c=>[c.role,c.length,c.z,c.Z]),ref);
  const frame=[['left',120,90,210],['right',120,90,210],['head',92,210,216],['sill',92,84,90]];
  const wide=[['head',119.5,210,216],['sill',119.5,84,90]];
  const load=d=>f.evaluate(d=>{Studio.loadProject(PlanProject.validate(d));Studio.flush()},d);
  await load(synthetic);
  assert.deepEqual(await pieceLengths('opening'),frame);
  synthetic.e[0].en=120;synthetic.e[0].t=128.25/376.5;await load(synthetic);
  assert.deepEqual(await pieceLengths('opening'),wide);
  synthetic.e[0].en=112;synthetic.e[0].t=132.25/376.5;await load(synthetic);
  assert.match(await f.evaluate(()=>ProjectSpecs.coverLayout().issues.join(' ')),/yan lata sığmıyor/);
  synthetic.e[0].yuk=248;await load(synthetic);
  assert(await f.evaluate(()=>ProjectSpecs.coverLayout().issues.length>0));
  console.log('PASS preview, clear width, 4 pieces and uncertain edges');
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
  const audit=()=>f.evaluate(()=>{
   const {parts,issues}=ProjectSpecs.coverLayout();
   const labels=parts.map(c=>c.id).sort(),count=parts.length;
   const model=Wall3D.build().parts.filter(t=>t.kind==='hCover');
   const report=LoadingList.calculate(), rows=report.rows.filter(r=>r.sources?.[0]?.hBatten);
   const bill=ProjectSpecs.billRows().filter(t=>t.birim==='adet');
   const price=JSON.stringify(['stock','H kapak lata · Betopan','60 × 20 mm','m']);
   const metres=FactoryCost.calculate({rates:{[price]:100}}).parts.filter(t=>t.source==='Ortak lata metre fiyatı');
   const steps=ProjectReview.current().list.filter(t=>t.kind==='hCover');
   const openings=G.elemanlar.filter(t=>t.tip_==='pencere'&&!t.service);
   const layout= openings.map(e=>parts.filter(c=>c.windowRef===e.id));
   const metal=parts.filter(c=>c.role==='post');
   return {count,labels,issues,reported:issues.every(x=>report.jobIssues.includes(x)),
    caps:metal.length,heights:[...new Set(metal.map(p=>p.Z))],
    stock:rows.flatMap(r=>r.sources.map(s=>s.id)).sort(),qty:rows.reduce((n,r)=>n+r.qty,0),
    model:model.map(t=>t.partId).sort(),bill:bill.reduce((n,r)=>n+r.miktar,0),
    assembly:steps.length,linked:steps.every(s=>s.mat.length>0),
    length:parts.reduce((n,c)=>n+c.length/100,0),priced:metres.reduce((n,c)=>n+c.amount,0),
    sizes:layout.map(group=>group.length).sort().join(''),
    clean:layout.every(group=>{
     const head=group.find(c=>c.role==='head'),sill=group.find(c=>c.role==='sill');
     return head&&sill&&head.a===sill.a&&head.b===sill.b&&head.length===sill.length&&
      group.every(c=>c.length>0&&(!c.vertical||c.z===sill.Z&&c.Z===head.z))&&
      group.every(c=>!parts.some(o=>o!==c&&o.segmentId===c.segmentId&&o.side===c.side&&
       o.a<c.b-.001&&o.b>c.a+.001&&o.z<c.Z-.001&&o.Z>c.z+.001));
    })};
  });
  function check(d){
   assert.equal(new Set(d.labels).size,d.count);
   assert.deepEqual(d.stock,d.labels);assert.deepEqual(d.model,d.labels);
   for(const n of [d.qty,d.bill,d.assembly])assert.equal(n,d.count);
   assert(d.linked&&d.clean&&d.reported);
   assert(Math.abs(d.priced-d.length)<.00001);
  }
  synthetic.e[0].en=80;synthetic.e[0].yuk=120;synthetic.e[0].t=148.25/376.5;
  await load(synthetic);const demo=await audit();check(demo);assert.equal(demo.sizes,'4');
  for(const [id,p,expected] of rows)for(const [level] of expected.entries()){
   await f.evaluate(({p,level})=>{Studio.loadProject(PlanProject.validate(p));if(level)BuildingStudio.activate(level)}, {p,level});
   if(id==='frame'){
    await open();await set('hCover','true');assert.match(await hint.innerText(),/21 düşey H kapak, 8 pencere latası/);
    await set('hCover','false');assert(await hint.isHidden());await set('hCover','true');await save();
   }else await f.evaluate(()=>{Studio.edit(()=>{G.opt.hCover=true});Studio.flush()});
   const d=await audit();check(d);
   assert.equal(d.issues.length,({P528:2,SP251:4})[id]||0,id+' '+level+' '+d.issues.join(' '));
   for(const issue of d.issues)assert.match(issue,/Pencere \d+ · .*cm.*yan lata sığmıyor/);
   if(id==='P528'){
    assert(d.issues.some(x=>x.startsWith('Pencere 7 · ')&&x.includes('Salon')));
    assert(d.issues.some(x=>x.startsWith('Pencere 12 · ')&&x.includes('Yatak odası')));
   }
   if(id==='SP251')assert.equal(d.issues.filter(x=>x.includes('Salon ve mutfak')).length,2);
   console.log(id,level,d.caps,d.sizes,d.length.toFixed(4),d.issues.length);
   if(id!=='frame')continue;
   assert.deepEqual(await pieceLengths('e173'),wide);assert.equal(d.count,29);
   await f.evaluate(()=>{
    const e=G.elemanlar.find(e=>e.id==='e173');
    Studio.edit(()=>{const next=OpeningEdit.prepare(e,80,120),layout=Prefab.resizeLayout(e,next);Object.assign(e,next);layout?.();FiratpenCore.design(e,Joinery.info(e).cat)});
    Studio.flush();
   });
   const slim=await audit();check(slim);assert.equal(slim.count,31);
   assert.deepEqual(await pieceLengths('e173'),frame);
   const saved=await state();
   await f.evaluate(()=>geriAl());assert.deepEqual(await pieceLengths('e173'),wide);
   await load(saved);assert.deepEqual(await pieceLengths('e173'),frame);
   for(const paint of ['RAL 7016','RAL 3009','RAL 9002']){
    await open();await set('h',280);await set('paint',paint);await save();
    const next=await audit();check(next);assert.deepEqual(next.heights,[280]);
    assert.deepEqual(await pieceLengths('e173'),frame);
    const roof=await f.evaluate(()=>LoadingList.calculate().rows.filter(r=>r.sources?.some(s=>s.roofTransfer==='cut')).map(r=>[r.size,!!r.sources[0].jobFinish]));
    assert(roof.length&&roof.every(([s,custom])=>s.includes(paint)&&custom===(paint==='RAL 9002')));
   }
   await open();await set('hCover','false');await save();
   const off=await audit();assert.equal(off.count+off.assembly+off.priced+off.model.length+off.stock.length,0);
  }
  assert.deepEqual(errors,[]);console.log('PASS',rows.reduce((n,r)=>n+r[2].length,0),'local floors');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
