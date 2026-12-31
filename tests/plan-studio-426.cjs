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
  await p.goto(pathToFileURL(path.resolve(__dirname,'../taslaklar/odak-atolyesi/prefabrik-426.html')).href);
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


    const get=r=>r.rows.find(t=>t.name==='Baş makas Z sacı'),qty=()=>get(LoadingList.calculate());
    const edit=(r,qty)=>({key:r.key,basis:r.basis,reason:'Elle kontrol',referenceId:r.referenceId||'',qty});
    const cases=[];
    for(const angle of [0,90,180,270]){
     run([{...A,angle}]);
     const row=qty(),edges=RoofStudio.vergeEdges(RoofStudio.model());
     const mm=edges.reduce((n,{p,q})=>n+10*Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z),0);
     const v=LoadingList.calculate().rows.find(r=>r.name==='Alın V');
     const c=structuredClone(LoadingCore.validate(G.loading));
     c.adjustments=[edit(v,29)];
     const other=LoadingCore.build(LoadingList.items(),c);
     c.adjustments=[edit(row,21)];
     const manual=get(LoadingCore.build(LoadingList.items(),c));
     const reversed=get(LoadingCore.build(LoadingList.items().reverse(),c));
     const cost=FactoryCost.calculate().rows.find(t=>t.label===row.name);
     const original=G.loading;
     G.loading=c;
     const mat=ProjectReview.current().materials.find(t=>t.name===row.name);
     G.loading=original;
     const d=ProjectReview.current(),guides=d.list.filter(t=>t.kind==='zRail');
     const lengths=guides.map(t=>{
      const i=d.list.indexOf(t),k=d.list[i-1]?.end||0;
      const pt=(id,j)=>d.xyz[3*id+j]/100;
      return Math.hypot(...[0,1,2].map(j=>pt(d.tri[k],j)-pt(d.tri[k+1],j)))*10;
     }).sort((a,b)=>a-b);
     const expected=row.sources.map(s=>s.zRule.lengthMm).sort((a,b)=>a-b);
     if(!lengths.every((n,i)=>Math.abs(n-expected[i])<.2))throw Error('3B hat boyu');
     run([{...A,angle,pitch:36}]);
     const stale=get(LoadingCore.build(LoadingList.items(),c));
     cases.push([row.sources.length,Math.abs(row.zLengthMm-mm)<.001,row.qty===Math.ceil(mm/2500),row.spare,
      get(other).qty===row.qty,other.rows.find(t=>t.name==='Aşık kapama U').qty,manual.qty,reversed.qty,stale.stale,stale.qty,
      LoadingCore.shipment(manual).base,LoadingCore.shipment(manual).spare,cost?.note?.includes('ön hesap'),mat.qty,mat.spare,guides.length,guides.every(t=>t.guide&&t.detail.includes('Kesit')&&t.mat.length===1&&d.materials[t.mat[0]].pending)]);
    }
    run([A,B]);
    const z=qty(),incl=RoofStudio.vergeEdges(RoofStudio.model()).filter(e=>Math.abs(e.p.z-e.q.z)>1e-6);
    const step=z.sources.filter(s=>s.zRule.type==='step').length;
    const linked=z.sources.every(s=>incl.some(e=>e.zoneId===s.zRule.zoneId&&JSON.stringify([e.p,e.q])===JSON.stringify([s.zRule.p,s.zRule.q])));
    G.opt.galvanizedVerge=true;
    const galvanized=qty().qty===z.qty;
    const only=LoadingList.items().filter(t=>t.source.zRule).slice(0,1),item=only[0];
    const boundary=[2500,2500.01,5000].map(lengthMm=>{
     item.source.zRule.lengthMm=lengthMm;
     return get(LoadingCore.build(only,G.loading)).qty;
    });
    const c=structuredClone(LoadingCore.validate(G.loading));
    c.adjustments=[{...edit(z,99),key:JSON.stringify(['Metal','Baş makas Z sacı','100 × 2500 mm'])}];
    const old=LoadingCore.build(LoadingList.items(),c);
    run([{...A,type:'kirma'},B]);
    const hip=qty()?.qty??null;
    return {cases,step,linked,galvanized,complete:z.sources.length===incl.length,boundary,
     old:[old.orphan.length,get(old).qty===z.qty],hip};
  });
  const filters=await f.locator('#loadStatus option').allTextContents();
  for(const name of ['Ön hesap · kesit teyidi','Manuel adet · kesit teyidi','Eğimli hat teyidi','Kırma çatıda baş makas teyidi'])assert(filters.includes(name),name);
  assert(!filters.includes('Otomatik Z eşlemesi'));
  for(const row of result.cases)assert.deepEqual(row,[4,true,true,0,true,29,21,21,true,null,21,null,true,21,null,4,true]);
  assert(result.step>0&&result.complete&&result.linked&&result.galvanized);
  assert.deepEqual(result.boundary,[1,2,2]);assert.deepEqual(result.old,[1,true]);
  assert.equal(result.hip,null);assert.deepEqual(errors,[]);
  console.log('426 OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
