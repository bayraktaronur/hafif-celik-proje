// Synthetic projects only. Run with APP set to the unpacked distribution, or from this repository.
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),path=require('node:path'),assert=require('node:assert/strict');
const app=process.env.APP||path.resolve(__dirname,'../taslaklar/odak-atolyesi');
(async()=>{
 const b=await chromium.launch({headless:true,channel:process.env.CHANNEL||(process.platform==='win32'?'msedge':undefined),args:['--disable-webgl','--disable-gpu','--disable-accelerated-2d-canvas']});
 try{
  const p=await b.newPage({viewport:{width:1340,height:860}}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(9000);
  await p.goto(pathToFileURL(path.join(app,'prefabrik-307.html')).href);await p.waitForFunction(()=>window.RoofMount&&window.PlanAtelier);
  const layout=async(angle=0,cut=false,move=false,n=1,material='trapez')=>p.evaluate(({angle,cut,move,n,material})=>{
   const roofs=[],nodes=[],walls=[];
   for(let i=0;i<n;i++){
    const r=RoofCore.defaults({id:'part'+i,name:'Kat <deneme> & '+i,w:753,d:502,eaves:[20,20,30,30],pitch:25,x:1000+2000*i,y:1000,angle,material});
    roofs.push(r);
    const pts=[[0,0],[753,0],[753,502],[0,502]].map(([x,y],j)=>({id:'n'+i+j,...RoofCore.transform(r,{x,y})}));
    nodes.push(...pts);
    walls.push(...pts.map((a,j)=>({id:'w'+i+j,n1:a.id,n2:pts[(j+1)%4].id,kSabit:true,k:10})))
   }
   const d={v:'5',sistem:'prefabrik',n:nodes,s:walls,e:[],r:[],roofs,catiYon:angle%180?'dikey':'yatay',ky:280,dy:320,fire:10,opt:{...Studio.state().opt,dis:10,ic:10,h:280,purlinLap20:cut},settings:{defaultK:10,panelDrawMode:'mixed',inputUnit:'panel'}};
   Studio.loadProject(d);
   if(move)G.trussOverrides=[{axis:'x',zoneId:'part0',from:1125.5,to:1140}];
   const before=JSON.stringify(Studio.state()),v=RoofMount.capture();
   if(n===1){
    const head=PlanAtelier.materials().rows.find(o=>o.r.name.startsWith('Baş makas — yerleşim'));
    if(head?.marks.map(m=>m.roofCode).sort().join()!=='M01,M07')throw Error('Head truss codes');
   }
   if(before!==JSON.stringify(Studio.state()))throw Error('Capture changed the project');
   if(n)RoofMount.open();
   return v.zones.map(z=>({axis:z.axis,count:z.frames.length,offset:z.frames[1].offset,last:z.frames.at(-1).offset,width:z.frames[0].width,slopes:z.slopes.length,
    r:z.runs[1],notes:z.notes.length,marked:PlanAtelier.materials().rows.filter(o=>o.r.name.includes('makas — yerleşim')).flatMap(o=>o.marks).length}))
  },{angle,cut,move,n,material});
  const frame=p.frameLocator('#roofMountDialog iframe');
  async function closeSheet(){
   await frame.locator('#page').waitFor();
   assert.equal(await frame.locator('article').evaluateAll(a=>a.some(t=>/NaN|Infinity|undefined/.test(t.innerHTML))),false);
   await frame.locator('#exit').click();await p.waitForSelector('#roofMountDialog',{state:'detached'});
  }
  assert.deepEqual(await layout(0,false,false,0),[]);
  for(const angle of [0,90,180,270]){
   const [z]=await layout(angle);console.log(angle,z.axis,z.count,z.offset,z.width,z.r?.length,z.r?.stock?.overlap);
   assert.equal(z.axis,angle%180?'y':'x');assert.equal(z.count,7);assert.equal(z.marked,7);assert.equal(z.last,7530);assert.equal(z.offset,1255);
   assert.ok(Math.abs(z.width-5020)<.01);assert.equal(z.slopes,2);assert.equal(z.r.station,342);
   assert.ok(Math.abs(z.r.flat-342/Math.hypot(1,.25))<.001);
   assert.equal(z.r.stock.pieces.length,0);assert.equal(z.r.length,7930);assert.equal(z.r.stock.overlap,470);
   await frame.locator('#part').selectOption('M02');
   assert.equal(await frame.locator('article.on tr.hot').count(),1);assert.equal(await frame.locator('article.on g.hot').count(),1);
   await frame.locator('#step').click();assert.equal(await frame.locator('#part').inputValue(),'M03');
   await closeSheet();
  }
  const [m]=await layout(0,true,true);assert.equal(m.offset,1400);assert.deepEqual(m.r.stock.joints,[[4000,4200]]);
  assert.equal(m.r.stock.pieces.at(-1)[1],7930);await closeSheet();
  const zones=await layout(0,false,false,2);assert.equal(zones.length,2);assert.equal(zones[0].marked,14);await closeSheet();
  const [unsupported]=await layout(0,false,false,1,'shingle');if(!unsupported.slopes)assert.ok(unsupported.notes);
  await closeSheet();
  assert.deepEqual(errors,[]);console.log('PASS blank, 4 rotations, coordinate mapping, support width, slope vs plan, selection, 200 mm option, moved truss, multiple zones, roof covering, state preservation');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
