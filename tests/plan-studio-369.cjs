const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_PATH||undefined});
 try{
  const page=await browser.newPage({viewport:{width:1420,height:860}}),errors=[];
  page.on('pageerror',err=>errors.push(err.message));page.on('dialog',e=>e.accept());page.setDefaultTimeout(6500);
  await page.goto(pathToFileURL(path.join(__dirname,'../taslaklar/odak-atolyesi/prefabrik-369.html')).href);
  await page.click('#homeNew');await page.fill('#nameBox','Sınama');await page.click('#rename .primary');
  await page.waitForFunction(()=>document.querySelector('iframe.active')?.contentWindow?.Studio?.state()?.projectName==='Sınama');
  const f=await(await page.$('iframe.active')).contentFrame(),click=s=>f.locator(s).click(),data=()=>f.evaluate(()=>Studio.state());
const a=await f.evaluate(()=>{
   const C=RoofCore,R=RoofStudio,make=(id,props)=>R.make({id,name:id,type:'besik',group:'u',x:0,y:0,w:800,d:600,eaves:[22,22,26,26],datum:'trim',pitch:30,angle:0,wallTop:250,h:250,material:'trapez',...props});
   const main=make('main',{production:{role:'main',relative:0,parentId:''}}),wing=make('wing',{x:400,y:300,w:300,d:400,angle:90,production:{role:'child',relative:90,parentId:'main'},eaves:[15,22,22,22]});
   const pair=[main,wing],m=C.calculate(pair),signature=JSON.stringify(m.cutList);
   const surfaces=MountedSoffit.roofFaces(m,pair,C);
   const noRestart=surfaces.length===m.faces.length&&surfaces.every((f,i)=>!f.mountedContinuation&&f===m.faces[i]);
   const hints=RoofJunctions.inspect(pair,C),separate=RoofJunctions.inspect([main,{...wing,group:'other'}],C);
   const lean=make('lean',{type:'tek',x:800,y:800,w:400,d:200,angle:180,pitch:12,eaves:[0,0,25,0]});
   const fold=RoofJunctions.inspect([main,lean],C).find(s=>s.id===lean.id);
   const v={roofs:[{planVerandaBeams:['a','b'],wallTop:250}],rooms:['a','b'].map(id=>({id,tip:'veranda',nodeIds:[1,2]})),segs:[{id:'one',n1:1,n2:2,tip:'veranda'}],nodes:[{id:1,x:0,y:0},{id:2,x:200,y:0}]};
   if(PlanVerandaBeams.build(v).length!==6)throw Error('Aynı kiriş iki kez çizildi');
   R.commit(()=>{G.roofs=pair});R.open();R.select(wing.id);
   const btn=document.querySelector('#roofForm .roof-join-check button');
   if(!btn)throw Error(JSON.stringify([hints,document.querySelectorAll('.roof-join-check').length,document.querySelector('#roofForm')?.outerHTML.slice(0,80),G.roofs.map(z=>[z.id,z.group,z.eaves]),document.querySelector('#roofHint')?.textContent.slice(0,140)]));
   btn.click();
   if(!R.trimSurfaces(R.model()).some(p=>p.edgeType==='valley'))throw Error('İç dere sacı yok');
   const aligned=Studio.state().roofs.find(z=>z.id===wing.id)?.eaves[1];
   if(aligned!==26)throw Error(JSON.stringify([G.roofs.map(z=>[z.id,z.angle,z.eaves]),[...document.querySelectorAll('#roofForm :invalid')].map(e=>[e.name,e.value]),document.getElementById('rz_e1').outerHTML,document.getElementById('roofHint').textContent.slice(0,99),document.getElementById('roofNotice')?.textContent.slice(0,99),document.getElementById('toast')?.textContent.slice(0,99)]));
   const fixed={...lean,eaves:[0,0,25,fold.after]};
   const joined=C.calculate([main,fixed]).edges.some(e=>e.type==='fold');
   const cfg={version:1,color:'#cccccc',outlet:5,wallGap:6,runs:{}};
   const one=C.calculate([main]);G.rainStack={drop:273,below:[]};
   const rain=RainDrainage.layout(one,[main],C,cfg);delete G.rainStack;
   const base=RainDrainage.layout(one,[main],C,cfg);
   const heightDiff=rain.runs[0].pipes[0].straight-base.runs[0].pipes[0].straight;
   R.commit(()=>{G.roofs=[main,fixed]});
   const junctions=R.model().edges.filter(e=>e.junction);
   if(!junctions.length||!R.trimSurfaces(R.model()).some(p=>p.edgeType==='step'&&p.kind==='ridgeCap'))throw Error('İç birleşim dönüş sacı bulunamadı');
   R.commit(()=>{G.roofs=[{...fixed,sideGables:true}]});
   const sides=R.planStructure(true).filter(s=>s.shedEnd).length,qty=R.betopanTakeoff().area;
   const saved=Studio.state();Studio.loadProject(saved);
   return {noRestart,unaltered:JSON.stringify(m.cutList)===signature,aligned,separate:separate.length,gap:Math.round(fold.gap*100),joined,emitted:hints.some(x=>x.after===26),heightDiff:Math.round(heightDiff),raw:cfg.outlet,sides,positive:qty>0,stored:Studio.state().roofs[0].sideGables};
  });
  assert.deepEqual(a,{noRestart:true,unaltered:true,aligned:26,separate:0,gap:1920,joined:true,emitted:true,heightDiff:273,raw:5,sides:2,positive:true,stored:true});
  assert.deepEqual(errors,[]);console.log('369 OK · sac sınırı, form, eğim kesişimi, kat inişi ve yan alın');
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack.slice(0,1200));process.exitCode=1});
