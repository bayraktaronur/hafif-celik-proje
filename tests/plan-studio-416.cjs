// Synthetic walls, frames and storeys only. No customer files, drawings or pricing.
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
  await p.goto(pathToFileURL(path.resolve(__dirname,'../taslaklar/odak-atolyesi/prefabrik-416.html')).href);
  await p.click('#homeNew');await p.fill('#nameBox','Pano denetimi');await p.click('#rename .primary');
  await p.waitForFunction(()=>document.querySelector('iframe.active')?.contentWindow?.Studio?.state()?.projectName==='Pano denetimi');
  const f=await(await p.$('iframe.active')).contentFrame();
  const result=await f.evaluate(()=>{
   const blank=Studio.state(),make=(en,w)=>{const e={id:'o',tip_:'pencere',penTip:'cift-kanat',kapiTip:'ic',segId:'w',en,yuk:100,t:(251-en)/502};
    if(w)e.joinery={basis:Joinery.signature(e),w,h:985};
    return e};
   const product=make(120,1185),fit=PanelProduction.windowFit;
   const gaps=[fit(product),fit(make(160,1585)),fit(make(120)),fit(make(120,1175)),fit({...product,en:160}),fit({...product,service:{}})];
   const opts={h:250,windowSillMm:800};
   const sills=[product,{...product,production:{sillMm:795}},{...product,service:{}},{...product,penTip:'vasistas',yuk:40},{...product,tip_:'kapi'}].map(e=>PanelProduction.sill(e,opts));
   const site=[{w:105.25},{w:105.25,acik:'pencere'},{w:62.75},{w:105.30}].map(p=>LoadingCore.panelCutMm(p));
   site.push(LoadingCore.panelCutMm({w:105.25},null,true));
   const shape=e=>{
    const parts=[],surfaces=[],o={e,a:0,b:120,z:80,top:180},cut=PanelProduction.cut(o);
    Firatpen3D.append({r:{ax:0,ay:0,ux:1,uy:0},o,parts,surfaces,warnings:new Set()});
    const pts=surfaces.filter(a=>a.material==='pvc').flatMap(s=>s.poly),min=k=>Math.round(Math.min(...pts.map(v=>v[k]))*1000)/1000;
    return [parts[0].widthMm,parts[0].heightMm,min('x'),min('z'),cut.a,cut.b,cut.top];
   };
   const model=[shape(make(120)),shape({...product,production:fit(product)}),shape(make(120))];
   const d={...blank,opt:{...blank.opt,h:250},n:[{id:'a',x:0,y:0},{id:'b',x:251,y:0}],s:[{id:'w',n1:'a',n2:'b',k:10,kSabit:true,dis:true}],e:[product]};
   const b=BuildingCore.unpack(d);BuildingCore.add(b,{kind:'all'});b.active=0;
   Studio.loadProject(PlanProject.validate(BuildingCore.pack(b)));Studio.fit();draw();
   const heights=()=>{
    const state=Studio.state();
    return BuildingCore.unpack(state).levels.map(({plan:q})=>PanelProduction.sill(q.e[0],q.opt));
   };
   const start=heights();PanelProduction.open();
   window.testHeights=heights;
   return {gaps,sills,site,model,start}
  });
  assert.deepEqual(result.gaps,[{widthMm:1205,heightMm:1005},{widthMm:1605,heightMm:1005},null,null,null,null]);
  assert.deepEqual(result.sills,[80,79.5,110,170,0]);
  assert.deepEqual(result.site,[1050,null,625,null,null]);
  assert.deepEqual(result.model,[[1200,1000,0,80,0,120,180],[1185,985,.75,81,-.25,120.25,180.5],[1200,1000,0,80,0,120,180]]);
  assert.deepEqual(result.start,[110,110]);
  const panel=f.locator('#ppConfig'),common=panel.locator('[name=windowSillMm]'),special=panel.locator('[name=sillMm]'),apply=panel.locator('[type=submit]');
  const edit=async()=>f.evaluate(()=>PanelProduction.open()),read=async()=>f.evaluate(()=>window.testHeights());
  await common.fill('800');await panel.locator('[data-fit]').click();
  assert.match(await panel.locator('output').innerText(),/alt 800 mm · üst pano 695 mm/);
  await apply.click();assert.deepEqual(await read(),[80,80]);
  await edit();await common.fill('850');await special.fill('795');await apply.click();
  assert.deepEqual(await read(),[79.5,85]);
  await f.evaluate(()=>{Studio.loadProject(PlanProject.validate(JSON.parse(JSON.stringify(Studio.state()))))});
  assert.deepEqual(await read(),[79.5,85]);
  await edit();await common.fill('1600');await apply.click();
  assert.match(await panel.locator('[role=status]').innerText(),/kat.*duvarı aşıyor/);
  assert.deepEqual(await read(),[79.5,85]);
  await common.fill('850');await special.fill('');await apply.click();assert.deepEqual(await read(),[85,85]);
  await edit();await common.fill('');await apply.click();assert.deepEqual(await read(),[110,110]);
  assert.deepEqual(errors,[]);
  console.log('PASS · 416 · Pano kesimi, ürün, model, iki kat, ortak ve özel kot, kayıt, taşma');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
