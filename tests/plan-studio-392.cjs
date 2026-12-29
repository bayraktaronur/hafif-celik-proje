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
  await page.goto(pathToFileURL(PS_APP||path.resolve(__dirname,'../taslaklar/odak-atolyesi/prefabrik-392.html')).href);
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
   const row=()=>view().rows[0],byKey=k=>row().slots.find(s=>s.key===k);
   const change=(selector,v)=>{
    const el=document.querySelector(selector);
    assert(!!el,'missing control '+selector);el.value=v;
    el.dispatchEvent(new Event('change',{bubbles:true}));
   };
   const pick=k=>document.querySelector('[data-slot="'+k+'"]').dispatchEvent(new MouseEvent('click',{bubbles:true}));
   const free=()=>row().slots.filter(s=>s.group&&!s.upper);
   const start=()=>{KitchenPanel.choose(G.counters[0],'counter');$('kpCabinetfront').click()};
   load([counter],[fixture('fridge',-40,35,80,70),fixture('dishwasher',30,30,60,60),fixture('sink',103.25,30,46,46),fixture('hob',173.5,30,60,50),fixture('oven',173.5,30,60,60)]);
   start();
   assert(near(area(),17310)&&near(area(),Kitchen.effective(G.counters[0]).area),'288.5 × 60');
   const bowl=row().slots.find(s=>s.sink),dw=row().devices.find(d=>d.f.kind==='dishwasher');
   assert(near(dw.l,0)&&near(dw.h,bowl.l)&&near(bowl.h,143.5)&&bowl.allowed.join()==='door','contiguous dishwasher and sink');
   assert(scene().some(f=>f.partId==='display:kf-dishwasher'),'dishwasher in model');
   assert(!document.querySelector('#kitchenMenu [data-product],#counterDelete'),'duplicate kitchen controls');
   const before=JSON.stringify(Studio.state());
   for(const id of ['kpProduction','kitchenProduction']){
    $(id).click();
    assert(!$(id+'Note').hidden&&$(id+'Note').textContent==='Henüz aktif değil','paused kitchen production');
    $(id).click();assert($(id+'Note').hidden&&JSON.stringify(Studio.state())===before,'no production side effects');
   }
   const wall=row(),hood={...wall.hoods[0],blocked:true,style:'chimney'};
   wall.windows=[{l:43.25,h:163.25,z:90,top:210}];
   const move=C.hoodShift(wall,hood);
   assert(near(move.delta,19.75)&&near(move.point.x,193.25)&&move.ids.length===2&&near(G.fixtures[3].x,173.5),'alignment is opt-in');
   wall.slots.push({tall:true,l:209,h:269});
   assert(!C.hoodShift(wall,hood),'tower blocks suggestion');
   const [a,b]=free().map(s=>s.key);
   pick(a);
   change('#kcWidth',50);
   assert(near(byKey(a).h-byKey(a).l,50)&&near(byKey(b).h-byKey(b).l,35),'custom width');
   change('#kcDoors',2);
   assert(byKey(a).doors===2,'double leaf');
   const press=name=>Array.from($('kcSelection').querySelectorAll('button')).find(b=>b.textContent===name).click();
   press('Çekmece');
   for(let n=1;n<=5;n++){
    change('#kcDrawers',n);
    assert(byKey(a).drawers===n&&byKey(a).style==='drawer','drawer count');
   }
   document.querySelector('[data-split="'+a+'"]').dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowLeft',bubbles:true}));
   assert(near(byKey(a).h-byKey(a).l,49)&&near(byKey(b).h-byKey(b).l,36),'keyboard resize');
   const u=row().slots.find(s=>s.upper).key;
   pick(u);change('#kcDoors',1);assert(byKey(u).doors===1,'upper leaf');
   document.querySelector('#cabinetView [data-section=catalog]').click();
   change('#kcFace','rib');change('#kcPull','line');
   document.querySelector('[data-apply=base][data-color="#966747"]').click();
   assert(scene().some(i=>i.color==='#966747'),'catalog');
   document.querySelector('#cabinetView [data-section=devices]').click();
   for(const style of ['chimney','slim']){
    change('[data-fitting=hoods]',style);
    const h=row().hoods[0];
    assert(h.style===style&&!h.blocked&&row().boxes.some(b=>near(b.z,151)&&near(b.end,156)),'hood '+style);
   }
   const saved=JSON.stringify(Studio.state());ui.close();Studio.loadProject(PlanProject.validate(JSON.parse(saved)));
   assert(view().p.face==='rib'&&view().p.pull==='line'&&byKey(a).drawers===5&&near(byKey(a).h-byKey(a).l,49)&&row().hoods[0].style==='slim','persistence');
   start();pick(b);change('#kcTall','tower');
   const tower=row().slots.find(s=>s.tall);
   assert(tower?.type==='tower'&&near(tower.h-tower.l,60)&&near(area(),13710)&&near(Kitchen.effective(G.counters[0]).area,13710),'tower cuts counter');
   change('#kcTall','pantry');assert(row().slots.some(s=>s.tall&&s.type==='pantry'),'pantry');
   change('#kcTall','remove');assert(near(area(),17310),'remove tower');
   ui.close();geriAl();assert(near(area(),13710),'undo');
   const tall=(side='start',gap=0)=>({type:'pantry',side,gap,w:60});
   const ends={'0-t-left':tall(),'0-t-right':tall('end')};
   load([{...counter,cabinets:{towers:ends}}],[fixture('dishwasher',125,30,60,60)]);
   assert(near(area(),10110),'two units');
   for(const x of [30,258.5]){
    assert(!Studio.edit(()=>{G.fixtures[0].x=x}),'rejected tower collision');
    assert(near(G.fixtures[0].x,125)&&near(area(),10110)&&!row().blocked.length,'rollback');
   }
   for(const side of ['start','end','u']){
    load([],[]);
    const c=CounterEditor.make(counter,{side,L:300,R:210,R2:185});
    c.cabinets={towers:{'0-t-mid':tall('start',120)},corners:{'0-left':'carousel','0-right':'basket'}};
    load([c],[]);
    const r=row();
    assert(r.corners.length===(side==='u'?2:1)&&r.corners.every(x=>near(x.h-x.l,60)),'one mechanism per corner '+side);
    assert(r.boxes.filter(b=>b.outline?.length===32).length===r.corners.filter(x=>x.mech==='carousel').length*2,'carousel '+side);
    assert(near(area(),Kitchen.effective(G.counters[0]).area),'area '+side);
    assert(scene().every(face=>face.poly.every(p=>[p.x,p.y,p.z].every(Number.isFinite))),'mesh '+side);
   }
   load([counter],[fixture('dishwasher',43.25,30,60,60)]);
   start();assert($('kcDrawing').textContent.includes('13,25'),'narrow filler label');
   ui.close();
   const n=[[0,0],[510,0],[510,370],[0,370]].map(([x,y],i)=>({id:'n'+i,x,y}));
   const s=n.map(({id},i)=>({id:'w'+i,n1:id,n2:n[(i+1)%4].id,dis:true,k:10,kSabit:true}));
   const r=[{id:'room',nodeIds:n.map(x=>x.id),ad:'Mutfak',tip:'mutfak',sig:'n0,n1,n2,n3',cx:255,cy:185,area:18}];
   Studio.loadProject(PlanProject.validate(JSON.parse(JSON.stringify({...project,n,s,r,e:[],fixtures:[],counters:[]}))));
   for(const shape of ['straight','L']){
    const plans=FurnitureLayout.propose(G.rooms[0],{shape});
    assert(plans.length>0,'no automatic '+shape+' layouts');
    for(const p of plans){
     assert(Studio.edit(()=>{
      G.counters=p.counters;
      G.fixtures=p.fixtures.map((f,i)=>({...f,id:'device'+i}));
     }),'apply '+shape);
     const m=K.model(G.counters[0]);
     assert(m.linked&&near(m.gap,0)&&near(m.z(m.f),35),'automatic fridge at open end '+shape);
     assert(near(area(),Kitchen.effective(G.counters[0]).area),'automatic clean surface');
     assert(m.items.length===2&&m.items.every(f=>near(m.z(f),30)&&CounterFit.front(f)),'devices in run');
     geriAl();
    }
   }
   return {version:Studio.state().revision};
  });
  assert.equal(report.version,'5.9.392');assert.deepEqual(errors,[]);
  console.log('PASS cabinet sizing, catalog, dishwasher, hood, towers, corners, collision rollback, persistence',report);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
