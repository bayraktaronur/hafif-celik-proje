const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
let pw;
try{pw=require('playwright')}catch{pw=require(path.resolve(path.dirname(process.execPath),'../node_modules/playwright'))}
(async()=>{
 const browser=await pw.chromium.launch({headless:true,executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
 try{
  const page=await browser.newPage();
  await page.goto(pathToFileURL(path.resolve('taslaklar/odak-atolyesi/prefabrik.html')).href);
  const results=await page.evaluate(()=>{
   const C=RoofCore,rows=[];
   for(const angle of [0,90,180,270]){
    const outline=[[0,0],[4402.5,0],[4402.5,763],[2896.5,763],[2896.5,1076.75],[1506,1076.75],[1506,763],[0,763]].map(([x,y])=>({x,y}));
    const z=C.defaults({outline,angle,w:4402.5,d:1076.75,datum:'trim',h:250,fasciaDepth:12,production:{role:'main',parentId:'',relative:0},edgeEaves:[30,22,30,22,30,22,30,22]});
    const m=C.calculate([z]),eaves=m.edges.filter(e=>e.type==='eave');
    rows.push({expected:C.area(C.footprint(z))/10000,plan:m.planArea,area:m.area,steps:m.edges.filter(e=>e.stepBase).length,
     eaves:eaves.flatMap(e=>[e.p.z,e.q.z]),cuts:m.cutList.length,faces:m.faces.every(f=>m.cutList.some(c=>c.face===f.key))});
   }
   return rows;
  });
  for(const r of results){
   assert.ok(r.eaves.length>=8&&r.eaves.every(z=>Math.abs(z-262)<1e-5));
   assert.ok(Math.abs(r.plan-r.expected)<1e-5&&Math.abs(r.area-r.plan*Math.hypot(1,.33))<1e-5);
   assert.ok(r.steps>0&&r.faces&&r.cuts>0);
  }
  console.log('PASS stepped gable in four directions',results[0]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
