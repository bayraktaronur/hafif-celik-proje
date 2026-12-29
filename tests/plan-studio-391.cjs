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
  await page.goto(pathToFileURL(PS_APP||path.resolve(__dirname,'../taslaklar/odak-atolyesi/prefabrik-391.html')).href);
  await page.click('#homeNew');await page.fill('#nameBox','Veranda');await page.check('#psStartSpecs');await page.click('#rename .primary');
  await page.waitForFunction(()=>document.querySelector('iframe.active')?.contentWindow?.PlanExport);
  const f=await(await page.$('iframe.active')).contentFrame();
  page.on('dialog',d=>d.accept());
  await f.locator('#customerEditor').waitFor();await f.click('#customerEditor footer [data-cancel]');
  const report=await f.evaluate(()=>{
   const K=KitchenLayout,assert=(v,msg)=>{if(!v)throw Error(msg)},near=(x,y)=>Math.abs(x-y)<.001;
   const $=id=>document.getElementById(id);
   const fixture=(kind,x,y,w,d,angle=0)=>({id:'kf-'+kind,kind,x,y,w,d,angle,locked:false,mirror:false});
   const project=Studio.state(),load=(counters,fixtures)=>Studio.loadProject(PlanProject.validate(JSON.parse(JSON.stringify({...project,fixtures,counters}))));
   const counter={id:'top',points:[{x:0,y:0},{x:288.5,y:0},{x:288.5,y:60},{x:0,y:60}],runs:[{x:144.25,y:30,length:288.5,angle:0}]};

   const C=KitchenCabinets,ui=KitchenCabinetUI;
   const view=()=>C.model(G.counters[0]),opt=()=>G.counters[0].cabinets;
   const scene=()=>{const a=[];C.furnish(a);return a};
   const area=()=>view().rows.flatMap(r=>r.boxes).filter(b=>b.z===83&&b.end===86).reduce((n,b)=>n+(b.d-b.y)*(b.h-b.l),0);
   const appliances=[fixture('hob',90,30,60,50),fixture('oven',90,30,60,60),fixture('sink',190,30,46,46),fixture('dishwasher',255,30,60,60),fixture('fridge',328.5,35,80,70)];
   load([counter],appliances);
   const first=JSON.stringify(Studio.state()),take=Kitchen.effective(G.counters[0]).area;
   KitchenPanel.choose(G.counters[0],'counter');$('kpCabinetfront').click();
   assert(JSON.stringify(Studio.state())===first,'opening the view changed project');
   assert(near(area(),take),'counter area');
   const r=view().rows[0];
   assert(r.slots.filter(s=>s.upper).every(s=>s.h<=60||s.l>=120),'hob clearance');
   assert(r.slots.filter(s=>!s.upper).every(s=>(s.h<=60||s.l>=120)&&(s.h<=225||s.l>=285)),'oven and dishwasher cutouts');
   assert(r.slots.find(s=>s.sink).allowed.length===1,'sink');
   const v=scene();
   assert(appliances.every(f=>v.some(i=>i.partId==='display:'+f.id)),'all built-ins');
   assert(v.filter(i=>i.partId==='display:kf-oven').every(i=>i.poly.every(p=>p.z<86)),'oven height');
   const client=[];AtelierTour.furnish(client);
   assert(client.filter(f=>f.partId==='display:top').length===v.filter(f=>f.partId==='display:top').length,'same counter mesh');
   const before=JSON.stringify(scene());
   const choose=(id,name)=>{
    document.querySelector('[data-slot="'+id+'"]').dispatchEvent(new MouseEvent('click',{bubbles:true}));
    [...$('kcSelection').querySelectorAll('button')].find(b=>b.textContent===name).click();
   };
   choose('0-b-0','Çekmece');choose('0-u-0','Açık raf');
   assert(opt().styles['0-b-0']==='drawer'&&opt().styles['0-u-0']==='shelf','styles');
   assert(JSON.stringify(scene())!==before,'solid change');
   $('kcSettings').click();
   const set=(key,val)=>{
    const el=document.querySelector('#kcForm [data-key="'+key+'"]');
    if(typeof val==='boolean')el.checked=val;else el.value=val;
    el.dispatchEvent(new Event('change',{bubbles:true}));
   };
   set('depth',35);set('bottom',151);set('height',69);set('base','#456789');
   assert(scene().some(f=>f.color==='#456789'),'color');
   assert(near(Kitchen.effective(G.counters[0]).area,take),'unchanged bill area');
   const saved=JSON.stringify(Studio.state());
   set('upper',false);assert(!view().rows[0].slots.some(s=>s.upper),'upper toggle');
   geriAl();assert(view().rows[0].slots.some(s=>s.upper),'undo');
   ui.close();Studio.loadProject(PlanProject.validate(JSON.parse(saved)));
   assert(opt().styles['0-u-0']==='shelf'&&view().rows[0].slots.some(s=>s.upper&&s.end===220&&s.d===35),'reload');
   for(const side of ['start','end','u']){
    load([],[]);
    const c=CounterEditor.make(counter,{side,L:300,R:210,R2:185});
    c.cabinets={styles:{'0-b-0':'drawer','1-b-0':'shelf','2-b-0':'shelf'}};
    load([c],[]);
    const rows=view().rows;
    assert(near(area(),Kitchen.effective(c).area),'area '+side);
    assert(rows.flatMap(r=>r.boxes).filter(b=>b.corner&&!b.projectionOnly).length===rows.length-1,'corner '+side);
    for(const row of rows){
     assert(row.slots.every(s=>s.l>=(row.left?(s.upper?32:60):0)-.001&&s.h<=row.L-(row.right?(s.upper?32:60):0)+.001),'corner limits '+side);
     const flat=CounterEditor.make(c,{side:'none',keep:row.i});
     assert(flat.cabinets.styles['0-b-0']===(row.i?'shelf':'drawer')&&Object.keys(flat.cabinets.styles).length===1,'preserve run '+side);
    }
    load([c],[fixture('hob',side==='end'?270:30,30,60,50)]);
    assert(view().rows.flatMap(r=>r.devices).length===1,'blind-corner device '+side);
   }
   for(const x of [120,288.5]){
    load([counter],[fixture('fridge',x,35,80,70)]);
    assert(near(area(),Kitchen.effective(G.counters[0]).area),'full fridge cut');
   }
   for(const angle of [0,25,90]){
    load([counter],[fixture('fridge',120,80,80,70,angle)]);
    assert(near(area(),Kitchen.effective(G.counters[0]).area),'partial cut '+angle);
    assert(view().rows[0].alerts.length,'missing collision alert');
   }
   let cases=0;
   for(const angle of [0,30,45,90,120,180,270])for(const side of [-1,1]){
    const co=Math.cos(angle*Math.PI/180),si=Math.sin(angle*Math.PI/180);
    const pos=(x,y)=>({x:420+x*co-y*si*side,y:420+x*si+y*co*side});
    const c={...counter,points:counter.points.map(q=>pos(q.x,q.y)),runs:[{...pos(144.25,30),angle,length:288.5}]};
    load([c],appliances.map(f=>({...f,...pos(f.x,f.y),angle})));
    const row=view().rows[0],f=row.devices.find(d=>d.f.kind==='hob');
    assert(near((f.l+f.h)/2,side===1?90:198.5),'room-side projection '+angle);
    assert(near(area(),take)&&scene().every(i=>i.poly.every(p=>[p.x,p.y,p.z].every(Number.isFinite))),'mesh '+angle);cases++;
   }
   load([],[]);assert(!scene().length,'empty plan');
   return {cases,version:Studio.state().revision};
  });
  assert.equal(report.version,'5.9.391');assert.deepEqual(errors,[]);
  console.log('PASS cabinets, elevations, solids, turns, appliances, cuts, undo, reload',report);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
