// Synthetic projects only. Run with APP set to the unpacked distribution, or from this repository.
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),path=require('node:path'),assert=require('node:assert/strict');
const app=process.env.APP||path.resolve(__dirname,'../taslaklar/odak-atolyesi');
(async()=>{
 const b=await chromium.launch({headless:true,channel:process.env.CHANNEL||(process.platform==='win32'?'msedge':undefined),args:['--disable-webgl','--disable-gpu','--disable-accelerated-2d-canvas']});
 try{
  const p=await b.newPage({viewport:{width:1340,height:860}}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(9000);
  await p.goto(pathToFileURL(path.join(app,'prefabrik-308.html')).href);await p.waitForFunction(()=>window.RoofMount&&window.PlanAtelier);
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
  for(const angle of [0,90,180,270]){
   const result=await p.evaluate(angle=>{
    const r=RoofCore.defaults({id:'t',name:'Çatı',x:1500,y:1500,w:888.5,d:941.25,angle,pitch:30,h:280,wallTop:280,material:'trapez',eaves:[25,25,30,30]});
    const n=[[0,0],[888.5,0],[888.5,941.25],[0,941.25]].map(([x,y],j)=>({id:'n'+j,...RoofCore.transform(r,{x,y}),koseTers:true}));
    const s=n.map((a,j)=>({id:'s'+j,n1:a.id,n2:n[(j+1)%4].id,k:10,kSabit:true,dis:true}));
    for(const j of [0,2])s[j].pnlCfg={explicit:true,dizi:j===0?[125.5,125.5,125.5,125.5,62.75,125.5,62.75,125.5]:Array(7).fill(125.5)};
    const doc={v:'5',sistem:'prefabrik',n,s,e:[],r:[],roofs:[r],catiYon:angle%180?'dikey':'yatay',ky:280,dy:320,fire:10,opt:{...Studio.state().opt,dis:10,ic:10,h:280},settings:{defaultK:10,panelDrawMode:'mixed',inputUnit:'panel'}};
    Studio.loadProject(doc);
    const get=()=>RoofMount.capture().zones[0];
    const start=JSON.stringify(Studio.state()),z=get(),g=z.frames,labels=makasAnaliz().makaslar.map(t=>Math.round(t.aralik*10));
    const actual=JSON.stringify(Studio.state());
    const model=RoofStudio.model(),lay=RoofCore.purlinRuns(G.roofs,model,!!G.opt.osb,true);
    const faces=PurlinAssembly.overview(lay,model,null).items;
    const geometry=faces.filter(f=>f.steelWeb);
    const A=JSON.parse(start);Studio.loadProject(A);
    const back=get().frames.map(m=>m.offset);
    const v=z.axis,from=g[0].pos/10;
    G.trussOverrides=[{axis:v,zoneId:r.id,from:from+130.5,to:from+144}];
    const moved=get().frames[1].offset;
    G.trussOverrides=[{axis:v,zoneId:r.id,from:from+125.5,to:from+138}];
    const older=get().frames[1].offset;
    return {labels,back,moved,older,unchanged:start===actual,angles:g.map(m=>m.offset),types:g.map(m=>m.type),miss:g.map(m=>m.miss?.some(Boolean)),webs:z.steel?.webs.length,groups:new Set(geometry.map(f=>f.asikId)).size,kinds:new Set(geometry.map(f=>f.steelWeb)).size,finite:geometry.every(f=>f.poly.every(p=>Number.isFinite(p.x+p.y+p.z)))}
   },angle);
   console.log('panel',angle,result.angles.join('/'),result.groups);
   assert.deepEqual(result.angles,[0,1305,2560,3815,5070,6325,7580,8885]);assert.deepEqual(result.labels,[0,1305,1255,1255,1255,1255,1255,1305]);
   assert.equal(result.miss.filter(Boolean).length,1);assert.equal(result.types.filter(t=>t==='Baş').length,2);
   assert.deepEqual(result.angles,result.back);assert.equal(result.moved,1440);assert.equal(result.older,1380);
   assert.equal(result.webs,24);assert.equal(result.groups,8);assert.equal(result.kinds,3);assert.ok(result.finite&&result.unchanged);
  }

  assert.deepEqual(errors,[]);console.log('PASS blank, 4 rotations, coordinate mapping, support width, slope vs plan, selection, 200 mm option, moved truss, multiple zones, roof covering, state preservation');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
