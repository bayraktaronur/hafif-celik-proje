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
  await p.goto(pathToFileURL(path.resolve(__dirname,'../taslaklar/odak-atolyesi/prefabrik-428.html')).href);
  await p.click('#homeNew');await p.fill('#nameBox','Mahya denetimi');await p.click('#rename .primary');
  await p.waitForFunction(()=>document.querySelector('iframe.active')?.contentWindow?.Studio?.state()?.projectName==='Mahya denetimi');
  const f=await(await p.$('iframe.active')).contentFrame();
  const result=await f.evaluate(()=>{
    const seed=Studio.state(), make=(id,x,y,w,d)=>({id,name:id,type:'besik',group:'ana',x,y,w,d,h:250,angle:0,pitch:28,ridge:50,wallTop:250,datum:'trim',fasciaDepth:12,eaves:[27,27,34,34],material:'sandvic',parapet:0,gutters:true,width:100,packageArea:2.52,fire:5,allowance:0,maxLength:0,lap:20});
    const A=make('long',0,0,502,753), B=make('short',502,0,125.5,251);B.eaves[0]=0;
    function run(roofs){
     Studio.loadProject(PlanProject.validate({...seed,catiYon:roofs[0].angle===90?'dikey':'yatay',roofs:structuredClone(roofs)}));
     return G.roofs.flatMap(RoofWorkflow.trusses);
    }

    A.w=B.x=753;B.d=376.5;
    const S=LoadingRoofBridge.specialRidgeStock, E=LoadingRoofBridge.specialRidgeEdges;
    function check(ok,msg){if(!ok)throw Error(msg)}
    function inspect(roofs){
     run(roofs);
     const m=RoofStudio.model(),e=E(m),s=S(m);
     check(e.length===2&&s?.qty===1&&s.stockMm===2500,'Missing B joint');
     check(S(m,A.id)?.qty===1&&S(m,B.id)?.qty===1&&S(m,'none')===null,'Zone selector');
     const {p,q,top}=e[0],net=e.reduce((n,{p,q})=>n+10*Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z),0);
     check(Math.abs(net-s.netMm)<.001&&[p,q].some((v,i)=>v.z<top[i].z-1),'Lower 3D length');
     const b=m.edges.find(t=>t.junction?.bay);
     check(b&&[p,q].every((v,i)=>v.z===b.junction.base[i]),'Bay plane');
     const simple={...b,junction:null,stepBase:b.junction.base};
     check(S({edges:[simple,b]})?.qty===1,'Same line counted twice');
     for(const edge of [{...b,noRidgeCap:true},{...b,junction:{...b.junction,bay:false}},
         {...simple,stepBase:[b.p.z,b.q.z]},{...simple,stepBase:[NaN,0]}]){
      check(!S({edges:[edge]}),'Ineligible joint');
     }
     return s.netMm;
    }
    const net=inspect([A,B]);
    check(net===inspect([B,A]),'Order changed quantity');
    check(net===inspect([{...A,angle:90},{...B,angle:90,x:0,y:753}]),'Rotation');
    run([A,{...B,x:780}]);check(!S(RoofStudio.model()),'Detached bay');
    run([A,{...B,pitch:25}]);check(!S(RoofStudio.model()),'Slope mismatch');
    run([A,{...B,d:502}]);const longer=S(RoofStudio.model());
    check(longer?.review&&longer.qty===2&&LoadingList.calculate().rows.find(r=>r.name==='Özel mahya')?.qty===null,'Long B joint needs review');
    run([A,B]);LoadingList.open();return net;
  });
  const read=()=>f.evaluate(()=>{
   const rows=LoadingList.calculate().rows,d=ProjectReview.current(),ma=rows.filter(r=>['Düz mahya','Özel mahya'].includes(r.name));
   const csv=LoadingCore.csv(rows,{project:'Test',version:'428',date:'',orphan:0});
   const parts=d.list.filter(t=>t.kind==='ridgeCap');
   return {amounts:ma.map(r=>r.qty),cost:FactoryCost.calculate().rows.filter(r=>ma.some(t=>t.name===r.label)).map(r=>r.qty),
    flat:parts.filter(t=>t.name.startsWith('Düz')).map(t=>t.name).sort(),
    b:parts.filter(t=>t.name.startsWith('Özel')).map(t=>t.name),
    linked:parts.every(t=>t.mat.length===1&&t.name.startsWith(d.materials[t.mat[0]].name)),
    lap:parts.filter(t=>t.detail.includes('165 mm')).length,solo:parts.filter(t=>t.detail.includes('Eksiz')).length,
    csv:csv.includes('165 mm özel bindirme')&&csv.includes('B01')};
  });
  assert.deepEqual((await read()).amounts,[5,1]);
  const apply=f.locator('#ridgeLaps .rl-apply');
  assert.equal(await f.locator('#ridgeLaps input').inputValue(),'165');await apply.click();
  const expected={amounts:[4,1],cost:[4,1],flat:[1,2,3,4].map(i=>'Düz mahya · M0'+i),b:['Özel mahya · B01'],linked:true,lap:3,solo:1,csv:true};
  assert.deepEqual(await read(),expected);
  await f.selectOption('#loadStatus',{label:'Düz mahya · Onaylı bindirme'});
  assert.equal(await f.locator('#loadTable tbody tr').count(),1);
  await f.selectOption('#loadStatus',{label:'Otomatik özel mahya'});
  assert.match(await f.locator('#loadTable tbody').textContent(),/B01/);
  await f.locator('#loadTable [data-edit]').first().click();
  await f.locator('#lmQty').fill('0');await f.locator('#lmReason').fill('Deneme');
  await f.evaluate(()=>document.querySelector('#loadForm').requestSubmit());
  assert.match(await f.locator('#loadAlert').textContent(),/B hattı/);
  await f.evaluate(()=>{document.getElementById('loadingDialog').close();Studio.loadProject(PlanProject.validate(JSON.parse(JSON.stringify(Studio.state()))))});
  assert.deepEqual(await read(),expected);
  const rejected=await f.evaluate(()=>{
   const d=Studio.state(),r=LoadingList.calculate().rows.find(x=>x.name==='Özel mahya');
   d.loading.adjustments.push({key:r.key,basis:r.basis,qty:0,reason:'Deneme',referenceId:''});
   Studio.loadProject(PlanProject.validate(d));
   const t=LoadingList.calculate().rows.find(x=>x.name==='Özel mahya');
   const pending=ProjectReview.current().materials.find(m=>m.name===t.name).pending;
   d.roofs[0].w+=1;Studio.loadProject(PlanProject.validate(d));
   return [t.qty,t.status,pending,LoadingList.calculate().rows.find(x=>x.name==='Düz mahya').qty];
  });
  assert.deepEqual(rejected,[null,'Mahya eksik · kontrol',true,5]);
  assert.deepEqual(errors,[]);console.log('428 OK',result);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
