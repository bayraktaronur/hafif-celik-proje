// Run with Node and Playwright. Uses only synthetic cm geometry.
const path=require('node:path'),{chromium}=require('playwright');
const assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const {BROWSER_PATH,PS_APP}=process.env;
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:BROWSER_PATH||undefined});
 try{
  const page=await b.newPage({offline:true,viewport:{width:1560,height:940}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(20000);
  await page.goto(pathToFileURL(PS_APP||path.resolve(__dirname,'../taslaklar/odak-atolyesi/prefabrik-393.html')).href);
  await page.click('#homeNew');await page.fill('#nameBox','Veranda');await page.check('#psStartSpecs');await page.click('#rename .primary');
  await page.waitForFunction(()=>document.querySelector('iframe.active')?.contentWindow?.PlanExport);
  const f=await(await page.$('iframe.active')).contentFrame();
  page.on('dialog',d=>d.accept());
  await f.locator('#customerEditor').waitFor();await f.click('#customerEditor footer [data-cancel]');
  const report=await f.evaluate(()=>{
   const $=id=>document.getElementById(id),B=BathFittings;
   const assert=(v,msg)=>{if(!v)throw Error(msg)};
   const base=Studio.state(),lib=PlanLibraryCore.items;
   const size=(w,d)=>w+' × '+d+' cm';
   const ctx=document.createElement('canvas').getContext('2d');
   let count=0,faces=0;
   for(const kind of B.types){
    if(!lib[kind]||['wc','wallwc','basin'].includes(kind))continue;
    for(const [w,d] of lib[kind].sizes)for(const model of Object.keys(B.models(kind))){
     const f={id:'f',x:106,y:155,angle:90,mirror:true,w,d,kind,bathFinish:{model,metal:'brass',wood:'walnut'}};
     const state=PlanProject.validate(JSON.parse(JSON.stringify({...base,fixtures:[f]})));
     assert(state.fixtures[0]?.bathFinish.model===model,'reload '+kind);
     assert(B.paint(ctx,f,PlanLibraryCore.palette,{technical:true,drainOverlay:true}),'paint '+kind);
     const items=[];B.mesh(f,items,false);
     assert(items.length>0&&items.every(s=>s.partId==='display:f'&&s.poly.every(p=>Number.isFinite(p.z)&&p.z>=0&&Math.abs(p.x-f.x)<=d/2+.001&&Math.abs(p.y-f.y)<=w/2+.001)),'footprint '+kind);
     if(kind==='prefWallWC')assert(items.every(s=>s.poly.every(p=>p.z>=14.99)),'suspended WC');
     if(kind==='shower')assert(items.some(s=>s.alpha<1)===(model!=='tray'),'glass '+model);
     faces+=items.length;count++;
    }
   }
   const n=[[0,0],[350,0],[350,320],[0,320]].map(([x,y],i)=>({id:'n'+i,x,y}));
   const s=n.map(({id},i)=>({id:'s'+i,n1:id,n2:n[(i+1)%4].id,dis:true,k:10,kSabit:true}));
   const r=[{id:'room',nodeIds:n.map(x=>x.id),ad:'Banyo',tip:'banyo',sig:'n0,n1,n2,n3',cx:175,cy:160,area:11.2}];
   const fixtures=[['prefWallWC',36,54,318,80,90],['shower',90,90,50,50,0],['prefPedestal',45,39,325.5,213,90]].map(([kind,w,d,x,y,angle],j)=>({kind,w,d,x,y,angle,id:'a'+j,mirror:false,locked:false}));
   Studio.loadProject(PlanProject.validate(JSON.parse(JSON.stringify({...base,n,s,r,fixtures,counters:[],e:[]}))));
   const first=JSON.stringify(Studio.state());
   const begin=()=>BathStudio.open(G.fixtures[1]);
   const select=(p,v)=>document.querySelector('#bfEdit [data-property="'+p+'"][data-value="'+v+'"]').click();
   begin();select('model','corner');select('metal','black');$('bfCancel').click();
   assert(JSON.stringify(Studio.state())===first,'cancel');
   begin();select('model','corner');select('metal','black');
   document.querySelector('#bfList [data-index="2"]').click();select('model','oval');$('bfApply').click();
   const saved=Studio.state();
   assert(saved.fixtures[1].bathFinish.model==='corner'&&saved.fixtures[2].bathFinish.model==='oval','batch');
   for(const [i,f] of saved.fixtures.entries())for(const key of ['id','x','y','w','d','angle','mirror','kind'])assert(f[key]===fixtures[i][key],'datum '+key);
   const view=[];AtelierTour.furnish(view);const items=[];B.furnish(items);
   assert(items.length===view.filter(i=>i.partId.startsWith('display:')).length,'one shared set of faces');
   assert(view.filter(i=>i.partId==='display:a1'&&i.alpha<1).length===2,'customer glass');
   geriAl();assert(!G.fixtures[1].bathFinish&&!G.fixtures[2].bathFinish,'batch undo');
   Studio.loadProject(PlanProject.validate(JSON.parse(JSON.stringify(saved))));
   assert(B.spec(G.fixtures[1]).metal==='black','saved properties');
   Studio.edit(()=>{G.fixtures[1].locked=true});begin();
   assert([...$('bfEdit').querySelectorAll('button')].every(b=>b.disabled),'lock');$('bfClose').click();
   return {count,faces,version:Studio.state().revision};
  });
  await f.getByText('Donatı',{exact:true}).filter({visible:true}).first().click();
  await f.click('#t-fixture');
  await f.click('#bfList [data-index="2"]');
  for(const [n,w] of [[2,120],[1,80]]){
   await f.click('#bfEdit [data-property=size][data-value="'+n+'"]');
   assert((await f.innerText('#bfInfo')).includes(w+' × 50 cm'));
  }
  await f.click('[data-property=model][data-value=oval]');await f.click('[data-property=metal][data-value=brass]');
  await f.click('[data-property=wood][data-value=walnut]');await f.click('#bfApply');
  const placed=await f.evaluate(()=>{
   const ok=Fixtures.placeLibraryAt({x:145,y:280});
   const a=PlanProject.validate(JSON.parse(JSON.stringify(Studio.state())));
   Studio.loadProject(a);return ok&&G.fixtures.at(-1);
  });
  assert.equal(placed.kind,'vanity');assert.equal(placed.w,80);
  assert.deepEqual(placed.bathFinish,{model:'oval',wood:'walnut',metal:'brass'});
  assert.equal(report.version,'5.9.393');assert.deepEqual(errors,[]);
  console.log('PASS bath catalog, plan, 3D, dimensions, edit, lock, cancel, undo, load, placement',report);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
