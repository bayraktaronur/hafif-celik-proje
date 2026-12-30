// Synthetic walls only. No customer files, drawings or pricing.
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
  await p.goto(pathToFileURL(path.resolve(__dirname,'../taslaklar/odak-atolyesi/prefabrik-415.html')).href);
  await p.click('#homeNew');await p.fill('#nameBox','Pano denetimi');await p.click('#rename .primary');
  await p.waitForFunction(()=>document.querySelector('iframe.active')?.contentWindow?.Studio?.state()?.projectName==='Pano denetimi');
  const f=await(await p.$('iframe.active')).contentFrame();
  const result=await f.evaluate(()=>{
   const blank=Studio.state(),site=LoadingCore.siteStockMm;
   const cases=[105,105.25,105.2,105.3,115.5,62.75,125.5,166,NaN].map(w=>site({w}));
   cases.push(site({w:105.25,acik:'pencere'}),site({w:105.25,el:{}}),site({w:105.25},true),site({w:105.25},false,true));
   const widths=[105.25,62.75,62.75,105.25,125.5];
   function load(ws){
    const n=[{id:'a',x:0,y:0},{id:'b',x:ws.reduce((s,w)=>s+w,0),y:0}];
    const s=[{id:'w',n1:'a',n2:'b',k:10,kSabit:true,dis:true,pnlCfg:{explicit:true,dizi:ws}}];
    Studio.loadProject({...blank,n,s});Studio.fit();draw();
   }
   function inspect(){
    const rows=LoadingList.calculate().rows,r=rows.find(x=>x.name.startsWith('Dolu stok pano'));
    const panels=WallFill.panels(),group=WallFill.groups(panels,{outer:'EPS',inner:'EPS'})[0];
    const cost=FactoryCost.calculate().rows.find(x=>x.label.startsWith('Dolu stok pano'));
    return {widths:pfAnaliz().runs[0].slots.map(p=>p.w),qty:r.qty,placements:r.calculated,cutting:r.cutting,
     pending:r.sources.filter(s=>s.stockRule.siteStockMm).map(s=>[s.cutBasis,s.stockRule.cutMm,s.stockRule.siteStockMm]),
     pair:r.packing.some(b=>b.parts.length===2&&b.parts.every(t=>t.cutMm===625)),left:r.leftoverMm,
     cost:cost?.qty,fill:group.need,fillPending:group.pending,csv:LoadingCore.csv(rows).includes('105,25 cm · montajda kesilir'),
     special:rows.filter(x=>x.name.startsWith('Özel dolu panel')).map(x=>[x.calculated,x.qty])};
   }
   load(widths);
   const first=inspect();
   const steps=ProjectReview.current().list.filter(x=>x.kind==='wallPanel').map(x=>x.detail);
   const marked=steps.filter(x=>x.includes('tam panodan montajda kesilir'));
   Studio.loadProject(JSON.parse(JSON.stringify(Studio.state())));
   const reopened=inspect();
   load([62.75,125.5,115.5]);
   const other=inspect();
   const item=(id,rule)=>({group:'Panel',name:'Dolu panel',source:{id,stockRule:{heightMm:2500,thicknessMm:100,...rule}}});
   const one=item('1',{siteStockMm:1250,layoutCm:105.25,cutMm:null});
   const short=item('2',{shortMm:900,cutMm:625});
   const mixed=LoadingCore.build([one,short]).rows.find(r=>r.packing);
   const conf={adjustments:[{key:mixed.key,basis:mixed.basis,qty:5,reason:'Proje adedi',referenceId:''}],manual:[]};
   const manual=LoadingCore.build([one,short],conf).rows.find(r=>r.packing);
   const stale=LoadingCore.build([short],conf).rows.find(r=>r.packing);
   return {cases,steps,marked,first,reopened,other,mixed:[mixed.qty,mixed.cutting,mixed.leftoverMm],manual:manual.qty,stale:[stale.qty,stale.stale]};
  });
  assert.deepEqual(result.cases,[1250,1250,...Array(11).fill(null)]);
  const {first,other,mixed}=result;
  assert.equal(result.marked.length,4,JSON.stringify(result.steps));
  assert.equal(result.marked.filter(x=>x.includes('Katalog kesimi 625 mm')).length,2);
  assert.deepEqual(first,result.reopened);
  assert.deepEqual(first.widths,[105.25,62.75,62.75,105.25,125.5]);
  assert.deepEqual([first.qty,first.placements,first.cost,first.left,first.pair,first.csv],[4,5,4,null,true,true]);
  const approved=await f.evaluate(()=>Number(document.documentElement.dataset.release)>=416);
  assert.deepEqual(first.pending,Array(2).fill(approved?['catalog-cut',1050,1250]:['pending-cut',null,1250]));
  assert.deepEqual([first.fill,first.fillPending],[1,!approved]);
  assert.equal(first.cutting.split('montajda kesilir').length,3);
  assert.match(first.cutting,/105,25 cm/);
  assert.doesNotMatch(first.cutting,/null|undefined|1052[,.]5/);
  assert.deepEqual([other.qty,other.pending,other.special,other.csv],[2,[],[[1,null]],false]);
  assert.deepEqual([mixed[0],mixed[2],result.manual,result.stale],[2,null,5,[null,true]]);
  assert.match(mixed[1],/montajda kesilir/);assert.doesNotMatch(mixed[1],/null|undefined/);
  assert.deepEqual(errors,[]);
  console.log('PASS · 415 · Tam sevk, yerinde kesim, yarım, balkon, dolgu, maliyet, kayıt ve eski karar');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
