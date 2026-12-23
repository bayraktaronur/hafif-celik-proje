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
  await p.goto(pathToFileURL(path.join(dir,'prefabrik-298.html')).href);
  const result=await p.evaluate(()=>{
   const C=RoofCore,checks=[];
   for(const angle of [0,90,180,270])for(const child of [false,true]){
    const w=380,d=240,outer=[{x:0,y:0},{x:w,y:0},{x:w,y:d},{x:0,y:d}];
    const z=C.defaults({id:'end',type:'besik',angle,w,d,x:155,y:-302,h:250,wallTop:250,datum:'trim',fasciaDepth:12,eaves:[22,child?0:22,30,30]});
    if(child)z.childJoin={support:outer.map(v=>C.transform(z,v))};
    else Object.assign(z,{outline:outer,edgeEaves:[30,22,30,22]});
    const m={faces:C.zoneFaces(z)},ss=MountedSoffit.build(m,[z],C);
    const area=kind=>ss.filter(f=>f.kind===kind).reduce((a,f)=>a+Math.abs(C.area(f.poly)),0);
    checks.push([Math.round(area('soffit')),Math.round(area('vergeBottom')),ss.filter(f=>f.kind==='vergeBottom').every(f=>Math.max(...f.poly.map(p=>p.z))>Math.min(...f.poly.map(p=>p.z))+.001)]);
   }
   const {opt}=Studio.state();
   const n=[[0,0],[425.5,0],[425.5,210],[340.5,210],[280.5,260],[145,260],[85,210],[0,210]].map(([x,y],i)=>({id:'e'+(200+i),x,y}));
   const s=n.map((a,i)=>({id:'e'+(300+i),n1:a.id,n2:n[(i+1)%n.length].id,k:10,kSabit:true,dis:true,elemanlar:[]}));
   Studio.loadProject({v:'5',projectName:'Test',sistem:'prefabrik',opt:{...opt,cati:'besik',h:280,dis:10,ic:6},catiYon:'yatay',ky:280,dy:320,fire:10,n,s,e:[],r:[],roofs:[],settings:{}});
   SingleStorey.show('roof');RoofWorkspace.show('roof');RoofStudio.setView('plan');document.querySelector('#roofFromPlan').click();
   const j=Studio.state();Object.assign(j.roofs.find(z=>z.autoBay),{material:'trapez',gutters:true,width:100});Studio.loadProject(j);
   G.opt.kaplama='trapez';G.opt.trapezEn=100;ProjectSpecs.propagate('kaplama');
   const before=Studio.snapshot(),z=G.roofs.find(z=>z.autoBay),m=RoofStudio.model(),srf=RoofStudio.reviewScene();
   const area=faces=>faces.reduce((a,f)=>a+Math.abs(C.area(f.poly)),0);
   const runs=RainDrainage.layout(m,G.roofs,C,G.rainDrainage).runs;
   const tiles=srf.filter(i=>i.zone===z.id&&i.kind==='shingle');
   return {checks,bay:[z.h,z.material,z.gutters],packs:m.totals.some(t=>t.unit==='package'&&t.packages>0),mainOnly:runs.length>0&&runs.every(r=>r.zoneId!==z.id),
    count:tiles.length,error:Math.abs(area(tiles)-area(m.faces.filter(f=>f.zoneId===z.id))),saved:before===Studio.snapshot()};
  });
  result.checks.forEach((r,i)=>assert.deepEqual(r,[22800,i%2?6600:13200,true]));
  assert.deepEqual(result.bay,[225,'shingle',false]);
  assert(result.mainOnly&&result.packs&&result.count>3&&result.error<.01&&result.saved,JSON.stringify(result));
  assert.deepEqual(errors,[]);console.log('OK: 8 gable returns, shingle coverage, material takeoff, rain, old plan, snapshot');
 }finally{await b.close();}
})().catch(e=>{console.error(e.stack.slice(0,450));process.exitCode=1;});
