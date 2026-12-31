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
  await p.goto(pathToFileURL(path.resolve(__dirname,'../taslaklar/odak-atolyesi/prefabrik-429.html')).href);
  await p.click('#homeNew');await p.fill('#nameBox','Cumba örtüsü');await p.click('#rename .primary');
  await p.waitForFunction(()=>document.querySelector('iframe.active')?.contentWindow?.Studio?.state()?.projectName==='Cumba örtüsü');
  const f=await(await p.$('iframe.active')).contentFrame();
  const result=await f.evaluate(()=>{
    const seed=Studio.state(), make=(id,x,y,w,d)=>({id,name:id,type:'besik',group:'ana',x,y,w,d,h:250,angle:0,pitch:28,ridge:50,wallTop:250,datum:'trim',fasciaDepth:12,eaves:[27,27,34,34],material:'sandvic',parapet:0,gutters:true,width:100,packageArea:2.52,fire:5,allowance:0,maxLength:0,lap:20});
    const A=make('long',0,0,502,753), B=make('short',502,0,125.5,251);B.eaves[0]=0;
    function run(roofs){
     Studio.loadProject(PlanProject.validate({...seed,catiYon:roofs[0].angle===90?'dikey':'yatay',roofs:structuredClone(roofs)}));
     return G.roofs.flatMap(RoofWorkflow.trusses);
    }


    const check=(ok,msg)=>{if(!ok)throw Error(msg)};
    const near=(a,b)=>Math.abs(a-b)<.001;
    const area=fs=>fs.reduce((sum,f)=>sum+RoofCore.area(f.poly)*Math.hypot(1,f.a,f.b)/1e4,0);
    function inspect(roofs,exported=false){
      run(roofs);
      const m=RoofStudio.model(),scene=RoofStudio.reviewScene(),main=G.roofs.find(z=>z.id===A.id);
      const local=p=>RoofCore.untransform(main,p).x;
      const spans=m.faces.filter(f=>f.bayReturn);
      const edges=m.edges.filter(e=>e.junction?.bay);
      check(spans.length>0&&edges.length===spans.length,'One return per lower edge · '+JSON.stringify(roofs));
      check(m.structureFaces.every(f=>!f.bayReturn)&&near(m.area,area(m.structureFaces)+area(spans)),'Area and structure');
      const ridge=LoadingRoofBridge.specialRidgeStock(m);
      check(ridge?.runs.length===1,'Lower ridge count');
      for(const {p,q,top} of LoadingRoofBridge.specialRidgeEdges(m)){
        check([p,q].every((v,i)=>near(v.x,top[i].x)&&near(v.y,top[i].y)),'Wall reference must stay vertical');
      }
      const bottom=ridge.runs[0];
      const at=local(spans[0].bayReturn.to[0]);
      check([bottom.p,bottom.q].every(([x,y])=>near(local({x:x/10,y:y/10}),at)),'B at contact');
      const skins=scene.filter(f=>f.zone===A.id&&f.mountedGable&&f.poly.every(p=>near(local(p),at)));
      check(skins.length>0,'Return misses installed gable');
      const cuts=m.cutList.filter(c=>c.zoneId===B.id);
      const d=exported?ProjectReview.current():null;
      const triangles=[];
      if(exported){
        const narrow=cuts.find(c=>c.coveredWidth);
        check(narrow&&d.list.some(r=>r.name.endsWith(' · L'+String(narrow.number).padStart(2,'0'))&&r.detail.includes('Planda kapattığı en')),'Exposed width label');
        check(d.list.filter(r=>r.name.startsWith('Özel mahya')).length===1,'B part');
        d.list.forEach((row,i)=>{
          if(!cuts.some(c=>row.name.endsWith(' · L'+String(c.number).padStart(2,'0'))))return;
          for(let j=d.list[i-1]?.end||0;j<row.end;j+=4)triangles.push(d.tri.slice(j,j+3).map(t=>({x:d.xyz[t*3]/100,y:d.xyz[t*3+1]/100,z:d.xyz[t*3+2]/100})));
        });
      }
      for(const f of spans){
        const {from,to,depth}=f.bayReturn;
        check(f.zoneId===B.id&&depth>0&&near(depth,Math.abs(at-local(from[0]))),'Overhang depth');
        const lerp=(p,q,t)=>({x:p.x+(q.x-p.x)*t,y:p.y+(q.y-p.y)*t});
        for(const t of [.013,.31,.63,.98])for(const u of [.003,.54,.993]){
          const point=lerp(lerp(...from,t),lerp(...to,t),u);
          const on=poly=>RoofCore.contains(poly,point);
          check(m.faces.filter(g=>g.zoneId===B.id&&on(g.poly)).length===1,'Gap or duplicate face');
          check(cuts.filter(c=>c.face===f.key&&c.polygons.some(on)).length===1,'Cut gap or duplicate');
          check(scene.some(g=>g.zone===B.id&&g.roof&&on(g.poly)),'Missing 3D surface');
          if(exported)check(triangles.some(tri=>on(tri)&&tri.every(p=>Math.abs(p.z-RoofCore.height(f,p))<.03)),'Missing finished triangles');
        }
      }
      return [spans.length,ridge.netMm,Math.round(area(spans)*1e6)];
    }
    const baseline=inspect([A,B],true);
    check(String(inspect([B,A]))===String(baseline),'Draw order');
    check(String(inspect([{...A,angle:90},{...B,angle:90,x:0,y:A.w}],true))===String(baseline),'Rotated');
    inspect([A,{...B,y:A.d-B.d}],true);
    inspect([A,{...B,x:-B.w,eaves:[27,0,34,34]}],true);
    check(inspect([{...A,eaves:[27,45,34,34]},B])[2]>baseline[2],'Changing overhang');
    inspect([{...A,material:'trapez'},{...B,material:'trapez'}]);
    inspect([A,{...B,d:376.5}],true);
    for(const other of [{...B,x:B.x+27},{...B,pitch:25},{...B,d:A.d},{...B,group:'other'}]){
      run([A,other]);check(!RoofStudio.model().faces.some(f=>f.bayReturn),'Unexpected extension');
    }
    return baseline;
  });
  assert.deepEqual(errors,[]);console.log('429 OK',result);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
