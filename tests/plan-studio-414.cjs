// Synthetic, offline. No customer file or price list required.
'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_PATH||undefined});
 const errors=[];
 try{
  const p=await browser.newPage({offline:true,viewport:{width:1500,height:920}});
  p.setDefaultTimeout(16000);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('dialog',d=>d.accept());
  await p.goto(pathToFileURL(path.resolve(__dirname,'../taslaklar/odak-atolyesi/prefabrik-414.html')).href);
  await p.click('#homeNew');await p.fill('#nameBox','Çatı eğimi');await p.click('#rename .primary');
  await p.waitForFunction(()=>document.querySelector('iframe.active')?.contentWindow?.Studio?.state()?.projectName==='Çatı eğimi');
  const f=await(await p.$('iframe.active')).contentFrame();
  const initial=await f.evaluate(()=>[Studio.state().opt.egim,RoofCore.defaults().pitch,RoofCore.defaultPitch('celik'),
    RoofCore.defaults({pitch:33}).pitch,document.querySelector('#roofDrawPitch').valueAsNumber,document.querySelector('#roofDrawPitch').checkValidity()]);
  assert.deepEqual(initial,[28.82,28.82,33,33,28.82,true]);
  const blank=await f.evaluate(()=>Studio.state());
  const prepare=async egim=>f.evaluate(({blank,egim})=>{
   const n=[[0,0],[753,0],[753,512],[0,512]].map(([x,y],i)=>({x,y,id:'n'+i}));
   const s=n.map((node,i)=>({id:'s'+i,n1:node.id,n2:n[(i+1)%4].id,k:10,dis:true}));
   const opt={...blank.opt,kaplama:'sandvic',sacak:29,gableOverhangMm:220,osb:false};
   if(egim!=null)opt.egim=egim;
   Studio.loadProject({...blank,n,s,opt});Studio.fit();draw();RoofStudio.open();RoofWorkflow.refreshDecision();
   return document.querySelector('#roofDrawPitch').valueAsNumber;
  },{blank,egim});
  const state=()=>f.evaluate(()=>{
   const z=G.roofs[0];if(!z)return {error:document.querySelector('#roofDialog').innerText.slice(-270)};
   const rows=LoadingList.calculate().rows,stock=rows.find(x=>x.name==='Omega aşık');
   const stations=stock?.sources.map(x=>Math.round(x.purlinRule.stationMm*100)/100);
   return {pitch:z.pitch,setting:G.opt.egim,count:G.roofs.length,trusses:makasAnaliz().makaslar.length,
     stock:stock?.qty,stations,sheet:rows.find(x=>x.name==='Sandviç panel — kesim taslağı')?.size,
     board:rows.find(x=>x.name==='Betopan · alın ve kademe')?.qty};
  });
  const reload=async()=>f.evaluate(()=>{Studio.loadProject(JSON.parse(JSON.stringify(Studio.state())));RoofStudio.open()});
  assert.equal(await prepare(),28.82);
  await f.evaluate(()=>RoofStudio.fromPlan());
  const base=await state();
  const side=[0,342,1142,1942,2742,2898.03];
  assert.deepEqual(base,{pitch:28.82,setting:28.82,count:1,trusses:7,stock:24,stations:side.concat(side),
   sheet:'Ana çatı · 1000 × 3019 mm',board:3});
  const changePitch=async v=>f.evaluate(v=>{
   const el=document.getElementById('rz_pitch');
   el.value=String(v);el.dispatchEvent(new Event('input',{bubbles:true}));
   document.getElementById('roofForm').requestSubmit();
  },v);
  await changePitch(28);
  const changed=await state();
  assert.equal(changed.pitch,28);assert.equal(changed.setting,28.82);
  assert.equal(changed.stations[5],2891.54);assert.match(changed.sheet,/3012 mm/);
  await reload();assert.deepEqual(await state(),changed);
  // Explicit old values may differ from the project setting. Neither is a default.
  assert.equal(await prepare(33),33);await f.evaluate(()=>RoofStudio.fromPlan());
  assert.equal((await state()).pitch,33);
  await changePitch(960/2900*100);await reload();
  const old=await state();
  assert.equal(old.pitch,960/2900*100);assert.equal(old.setting,33);
  assert.match(old.sheet,/3055 mm/);assert.equal(old.board,4);
  await f.evaluate(()=>document.getElementById('roofForm').requestSubmit());
  assert.deepEqual(await state(),old);
  assert.equal(await prepare(),28.82);
  await f.click('#re-draw-main');
  await f.evaluate(()=>{
    const d=RoofWorkflow.getDraft();
    d.points.push(...[[-5,-5],[758,-5],[758,517],[-5,517]].map(([x,y])=>({x,y})));
    RoofWorkflow.hint('plan');RoofStudio.repaint();
  });
  await f.click('#roofBoundaryFinish');
  assert.equal((await state()).pitch,28.82);
  assert.equal(await prepare(31.25),31.25);
  const manual=await f.evaluate(()=>{
   const input=document.getElementById('roofDrawPitch');
   input.value='30.55';input.dispatchEvent(new Event('input',{bubbles:true}));
   RoofStudio.fromPlan();return input.checkValidity();
  });
  assert.equal(manual,true);
  await reload();
  assert.equal((await state()).pitch,30.55);assert.equal((await state()).setting,31.25);
  const veranda=await f.evaluate(({blank})=>{
    const n=[[0,0],[753,0],[753,512],[0,512],[502,512],[251,512],[502,637.5],[251,637.5]].map(([x,y],i)=>({id:'n'+i,x,y}));
    const s=n.slice(0,4).map((_,i)=>({id:'s'+i,n1:'n'+i,n2:'n'+((i+1)%4),k:10,dis:true}));
    s[2].n2='n4';
    s.push({id:'s4',n1:'n4',n2:'n5',k:10,dis:true},{id:'s5',n1:'n5',n2:'n3',k:10,dis:true});
    s.push(...[[4,6],[6,7],[7,5]].map(([a,b],i)=>({id:'v'+i,n1:'n'+a,n2:'n'+b,k:10,tip:'veranda',dis:false})));
    const r=[{id:'ver1',nodeIds:['n5','n4','n6','n7'],tip:'veranda',ad:'Veranda'}];
    const parent=RoofCore.defaults({id:'base',x:-5,y:-5,w:763,d:522,h:250,wallTop:250,datum:'trim',pitch:31.5});
    Studio.loadProject({...blank,n,s,r,roofs:[parent]});Studio.fit();draw();RoofStudio.open();RoofWorkflow.refreshDecision();
    return ['besik','tek','karga'].map(choice=>{
      document.getElementById('roofVerandaType').value=choice;
      RoofStudio.fromVeranda();
      const z=G.roofs.find(z=>z.attachment);
      return [z?.attachment.mode,Math.round(z?.pitch*100)/100];
    });
  },{blank});
  assert.deepEqual(veranda,[['besik',28.82],['tek',5],['karga',31.5]]);
  await f.evaluate(d=>{RoofStudio.close();Studio.loadProject(d)},blank);
  await f.click('#technicalStart');
  const ui=f.locator('#customerEditor'),pct=ui.locator('[data-field=egim]');
  assert.equal(await pct.inputValue(),'28.82');
  await pct.fill('27.75');
  await ui.locator('.ct-save').click();
  await ui.waitFor({state:'detached',timeout:5000});
  const saved=await f.evaluate(()=>[G.opt.egim,document.querySelector('#roofDrawPitch').valueAsNumber,G.roofs.length]);
  assert.deepEqual(saved,[27.75,27.75,0]);
  assert.deepEqual(errors,[]);
  console.log('PASS · 414 · editable prefab roof slope, new and saved plans');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
