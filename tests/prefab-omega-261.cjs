// Run from repository root with Node and Playwright. No customer data is used.
const path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
let pw;
try{pw=require('playwright')}catch{pw=require(path.resolve(path.dirname(process.execPath),'../node_modules/playwright'))}
(async()=>{
 const browser=await pw.chromium.launch({headless:true,args:['--disable-webgl','--disable-background-networking'],executablePath:process.env.EDGE_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
 try{
  const page=await browser.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(pathToFileURL(path.resolve(process.argv[2]||'taslaklar/odak-atolyesi/prefabrik-261.html')).href);
  await page.waitForFunction(()=>window.LoadingCore&&window.FactoryCost&&window.Studio);

  const result=await page.evaluate(()=>{
   const C=PrefabOmega60,rule={roomId:'a',netMm:3685,cutMm:3680,shipMm:3700};
   const make=(roomId,mm,netMm=mm)=>({roomId,name:roomId,netMm,mm});
   const run=(choices,limit=5000,hasTarget=true)=>{
    const parts=[make('a',3680,3685),make('a',3680,3685),make('b',3680,3685),make('a',3680,3684),
     make('a',2500),make('a',4290),make('c',4310),{...make('a',3680,3685),review:true}];
    if(hasTarget)parts.push(make('c',3700,3705));
    const notes=[];
    C.dispatchPlan(parts,choices,limit,notes);
    return {count:parts.filter(p=>p.shipMm).length,notes:notes.length,
     approved:parts.filter(p=>p.shipMm).map(p=>[p.roomId,p.netMm,p.mm,p.shipMm])};
   };
   const validate=rules=>{
    const job=Studio.state();job.opt.omega60Ship=rules;
    try{PlanProject.validate(job);return true}catch{return false}
   };
   return {regular:run([rule]),others:[run([]),run([rule],3690),run([rule],5000,false),
    run([{...rule,shipMm:3670}]),run([{...rule,cutMm:2500,netMm:2500}])].map(r=>[r.count,r.notes]),
    validation:[[rule],[rule,rule],[{...rule,shipMm:3680}],[{...rule,shipMm:3684}],[{...rule,cutMm:2500}],{}].map(validate)};
  });
  assert.deepEqual(result.regular,{count:2,notes:0,approved:[['a',3685,3680,3700],['a',3685,3680,3700]]});
  assert.deepEqual(result.others,[[0,0],[0,1],[0,1],[0,1],[0,1]]);
  assert.deepEqual(result.validation,[true,false,false,false,false,false]);
  console.log('PASS 261 room, net and cut isolation, review, limits, project validation and stale choices');
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
