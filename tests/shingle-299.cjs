// Synthetic roof checks. No customer plans or external resources.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const path=require('node:path'),{pathToFileURL}=require('node:url');
const dir=process.env.APP||path.resolve(__dirname,'../taslaklar/odak-atolyesi');
(async()=>{
 const b=await chromium.launch({channel:process.env.CHANNEL||(process.platform==='win32'?'msedge':undefined),headless:true});
 try{
  const p=await b.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.route(/^https?:/,r=>r.abort());
  await p.goto(pathToFileURL(path.join(dir,'prefabrik-299.html')).href);
  await p.evaluate(()=>{
   const {opt}=Studio.state();
   const n=[[0,0],[425.5,0],[425.5,210],[340.5,210],[280.5,260],[145,260],[85,210],[0,210]].map(([x,y],i)=>({id:'e'+(200+i),x,y}));
   const s=n.map((a,i)=>({id:'e'+(300+i),n1:a.id,n2:n[(i+1)%n.length].id,k:10,kSabit:true,dis:true,elemanlar:[]}));
   Studio.loadProject({v:'5',projectName:'Test',sistem:'prefabrik',opt:{...opt,cati:'besik',h:280,dis:10,ic:6},catiYon:'yatay',ky:280,dy:320,fire:10,n,s,e:[],r:[],roofs:[],settings:{}});
   SingleStorey.show('roof');RoofWorkspace.show('roof');RoofStudio.setView('plan');document.querySelector('#roofFromPlan').click();
   SingleStorey.show('model');RoofWorkspace.show('material');RoofStudio.setView('3d');
  });
  p.setDefaultTimeout(6000);
  const ui='#roof-panel-material [data-shingle]';
  const snapshot=()=>p.evaluate(()=>{
   const m=RoofStudio.model(),scene=RoofStudio.reviewScene(),bay=G.roofs.find(z=>z.autoBay);
   const caps=scene.filter(s=>s.kind==='ridgeCap'),main=G.roofs.find(z=>!z.autoBay);
   const palette=a=>[...new Set(a.map(s=>s.color))].sort();
   return {name:RoofCore.shinglePaint(G.paint3D).name,finish:RoofProjectFinish.description(),
    materials:G.roofs.map(z=>z.material),bayCaps:caps.filter(s=>s.zone===bay.id).length,
    folds:m.edges.filter(e=>e.zoneId===bay.id&&e.type==='hip').length,
    hipLines:RoofStudio.edges3D(m).filter(e=>e.zoneId===bay.id&&e.type==='hip').length,
    mainCaps:caps.filter(s=>s.zone===main.id).length,hip:m.lengths.hip||0,ridge:m.lengths.ridge,
    main:palette(scene.filter(s=>s.roof&&s.zone===main.id)),bay:palette(scene.filter(s=>s.kind==='shingle')),
    packs:m.totals.find(t=>t.material==='shingle').packages,area:m.area};
  });
  const original=await snapshot();
  assert.equal(original.name,'Antrasit');assert(original.folds===2&&original.mainCaps&&original.ridge>0&&original.packs>0);
  assert(!original.bayCaps&&!original.hipLines&&!original.hip&&original.main.length);
  const colors=await p.locator(ui).allTextContents();
  assert.equal(colors.length,8);
  const actual=new Set();
  for(const [i,name] of colors.entries()){
   await p.locator(ui).nth(i).click();
   const cur=await snapshot();
   assert.equal(cur.name,name);assert(cur.finish.includes(name));assert.deepEqual(cur.main,original.main);
   assert.equal(cur.packs,original.packs);assert.equal(cur.area,original.area);actual.add(cur.bay.join());
  }
  assert.equal(actual.size,8);
  await p.evaluate(()=>geriAl());assert.equal((await snapshot()).name,colors[6]);
  await p.waitForFunction(s=>document.querySelector(s+'[aria-pressed=true]')?.textContent==='Arduvaz mavisi',ui,{timeout:1800});
  await p.evaluate(()=>ileriAl());assert.equal((await snapshot()).name,colors[7]);
  await p.waitForFunction(s=>document.querySelector(s+'[aria-pressed=true]')?.textContent==='Açık gri',ui,{timeout:1800});
  await p.evaluate(()=>{SingleStorey.show('model');RoofWorkspace.show('material');RoofStudio.setView('3d')});
  await p.locator('#paint3DOpen').click();
  await p.locator('[data-paint-target="shingle"]').click();
  assert.equal(await p.locator('#paintSwatches button').count(),8);
  await p.locator('#paintReset').click();
  assert.deepEqual((await snapshot()).bay,original.bay);
  await p.locator('#paintSwatches button').filter({hasText:'Bordo'}).click();
  await p.locator('#paintClose').click();
  const red=await snapshot();assert.equal(red.name,'Bordo');
  await p.evaluate(()=>RoofProjectFinish.apply({material:'trapez',width:100,color:'RAL 7016'}));
  const saved=await p.evaluate(()=>Studio.state());
  assert.equal(saved.paint3D.shingle.name,'Bordo');assert.equal(saved.paint3D.roof.code,'RAL 7016');
  await p.evaluate(j=>Studio.loadProject(j),saved);
  const restored=await snapshot();assert.deepEqual(restored.bay,red.bay);assert.notDeepEqual(restored.main,original.main);
  assert.deepEqual(restored.materials,original.materials);assert.equal(restored.ridge,original.ridge);
  assert(await p.evaluate(()=>RoofStudio.csv().includes('Bordo')&&RoofStudio.billRows().some(r=>r.kalem.includes('Bordo'))));
  const checks=await p.evaluate(()=>{
   const C=RoofCore,R=RoofStudio,bridge=LoadingRoofBridge;
   const records=[];
   for(const type of ['besik','kirma']){
    const z=C.defaults({id:'z',name:'test',type,material:'shingle',w:600,d:320,h:280,pitch:25,layers:[{...C.LAYERS[0]}]});
    const zones=[z],model=C.calculate(zones,[]),steel={...z,material:'trapez',id:'steel',group:'steel',x:800};
    const only=C.calculate([steel],[]),both=C.calculate([z,steel],[]);
    const stock=bridge.append({rows:[],orphan:[]},{model,zones},G.loading,LoadingCore);
    records.push({ridge:model.lengths.ridge||0,hip:model.lengths.hip||0,
     cap:!!bridge.osbRidgeStock(model)||!!bridge.specialRidgeStock(model),
     edges:R.edges3D(model).filter(e=>e.type==='ridge'||e.type==='hip').length,
     trims:R.trimSurfaces(model).some(s=>s.kind==='ridgeCap'),
     pack:stock.rows.some(r=>r.name.includes('Shingle')),sent:stock.rows.some(r=>/mahya/i.test(r.name)),
     kept:only.lengths.ridge>0&&only.lengths.ridge===both.lengths.ridge&&only.lengths.hip===both.lengths.hip});
   }
   return records;
  });
  for(const r of checks)assert.deepEqual(r,{ridge:0,hip:0,cap:false,edges:0,trims:false,pack:true,sent:false,kept:true});
  assert.deepEqual(errors,[]);console.log('OK: 8 shades, undo/redo, reset, save/load, mixed roofs, ridge/hip suppression, order, OSB and CSV');
 }finally{await b.close();}
})().catch(e=>{console.error(e.stack.slice(0,670));process.exitCode=1;});
