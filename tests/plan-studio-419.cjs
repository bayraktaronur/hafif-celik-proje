// Synthetic roofs only. No customer files, drawings or pricing.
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
  await p.goto(pathToFileURL(path.resolve(__dirname,'../taslaklar/odak-atolyesi/prefabrik-419.html')).href);
  await p.click('#homeNew');await p.fill('#nameBox','Makas denetimi');await p.click('#rename .primary');
  await p.waitForFunction(()=>document.querySelector('iframe.active')?.contentWindow?.Studio?.state()?.projectName==='Makas denetimi');
  const f=await(await p.$('iframe.active')).contentFrame();
  const result=await f.evaluate(()=>{
    const seed=Studio.state(), make=(id,x,y,w,d)=>({id,name:id,type:'besik',group:'ana',x,y,w,d,h:250,angle:0,pitch:28,ridge:50,wallTop:250,datum:'trim',fasciaDepth:12,eaves:[27,27,34,34],material:'sandvic',parapet:0,gutters:true,width:100,packageArea:2.52,fire:5,allowance:0,maxLength:0,lap:20});
    const A=make('long',0,0,502,753), B=make('short',502,0,125.5,251);B.eaves[0]=0;
    function run(roofs){
     Studio.loadProject(PlanProject.validate({...seed,catiYon:roofs[0].angle===90?'dikey':'yatay',roofs:structuredClone(roofs)}));
     return G.roofs.flatMap(RoofWorkflow.trusses);
    }
    function probe(roofs,inspect=false){
     const frames=run(roofs),bay=G.roofs.find(t=>t.id===B.id),model=RoofStudio.model();
     const layout=RoofCore.purlinRuns(G.roofs,model,false,true).runs;
     const rows=layout.filter(t=>t.zoneId===B.id);
     const rounded=x=>Math.round(x)+0; // normalize signed zero after a quarter-turn
     const local=r=>[r.p,r.q].map(p=>rounded(10*RoofCore.untransform(bay,p).x));
     const scene=inspect?RoofStudio.reviewScene():[];
     const tips=inspect?rows.map(r=>{
      const xs=scene.filter(t=>t.asikId===r.id&&t.kind==='omegaPurlin').flatMap(t=>t.poly.map(p=>RoofCore.untransform(bay,p).x*10));
      return [rounded(Math.min(...xs)),rounded(Math.max(...xs))];
     }):[];
     const mount=inspect?RoofMount.capture().zones.find(z=>z.runs.some(r=>r.ref===rows[0].id)):null;
     return {
      special:frames.filter(f=>f.bayJoin).length,extra:rows.filter(r=>r.headReachMm).map(r=>[r.headReachMm,Math.sign(r.slope)]),
      sizes:rows.map(r=>r.lengthMm),ends:rows.map(local),tips,
      sheet:mount?.runs.map(r=>[r.length,r.headReachMm||0]),
      all:layout.map(r=>[r.id,r.lengthMm,r.stationMm]).sort(),
      brief:inspect?ProjectReview.steelOnly().list.filter(p=>p.detail?.includes('Özel baş aksına kadar')).length:null
     };
    }
    function sharedBeam(roofs){
     run(roofs);
     const model=RoofStudio.model(),owners=RoofWorkflow.bayPurlinSeats(G.roofs,model).owners;
     const contact=LoadingCore.omegaBeamRule(RoofCore,G.roofs,model.edges,owners);
     return [0,251].map(y=>contact({x:502,y},{x:627.5,y},5,5,10));
    }
    const contacts=[sharedBeam([A,B]),sharedBeam([B,A])];
    const base=probe([A,B],true),reloaded=probe(Studio.state().roofs);
    const flip=probe([B,A],true),far=probe([A,{...B,y:502}]);
    const left=probe([A,{...B,x:-125.5,eaves:[27,0,34,34]}],true);
    const turned=probe([{...A,angle:90,x:753},{...B,angle:90,x:753,y:502}],true);
    const opposed=probe([A,{...B,angle:180,x:627.5,y:251,eaves:[27,0,34,34]}]);
    const varied=probe([{...A,eaves:[27,37,34,34]},B]);
    const different=probe([A,{...B,h:260,wallTop:260}]),moved=probe([A,{...B,x:504}]),zero=probe([{...A,eaves:[27,0,34,34]},B]);
    return {contacts,base,reloaded,flip,far,left,turned,opposed,varied,different,moved,zero};
  });
  const {base,reloaded,flip,far,left,turned,opposed,varied,different,moved,zero}=result;
  assert.deepEqual(result.contacts[0],result.contacts[1]);
  assert.equal(result.contacts[0][0],'eave');
  assert.deepEqual(base.all,reloaded.all);
  assert.deepEqual(base.all,flip.all);
  assert.deepEqual(base.all,turned.all);
  assert.deepEqual(base.all.filter(t=>t[0].startsWith('long:')).map(t=>t[1]).sort(),[...Array(3).fill(5290),...Array(11).fill(5560)]);
  for(const trial of [base,reloaded,flip,far,left,turned,opposed,varied]){
   assert.equal(trial.special,1);
   assert.deepEqual(trial.sizes,Array(8).fill(1525));
   assert.deepEqual(trial.ends,Array(8).fill([left,opposed].includes(trial)?[-270,1255]:[0,1525]));
   assert.deepEqual(trial.extra,Array(4).fill([trial===varied?370:270,[far,opposed].includes(trial)?1:-1]));
   if(trial.sheet){
    assert.deepEqual(trial.tips,trial.ends);
    assert.deepEqual(trial.sheet,[...Array(4).fill([1525,0]),...Array(4).fill([1525,270])]);
    assert.equal(trial.brief,4);
   }
  }
  for(const trial of [different,moved,zero])assert.deepEqual(trial.extra,[]);
  assert.deepEqual(zero.sizes,base.sizes);
  console.log('PASS · Özel baş aksında cumba aşık uçları, ters sıra, dönüş, farklı saçak, montaj ve 3B.');
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
