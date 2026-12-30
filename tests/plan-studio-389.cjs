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
  await page.goto(pathToFileURL(PS_APP||path.resolve(__dirname,'../taslaklar/odak-atolyesi/prefabrik-389.html')).href);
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
   const model=()=>K.model(G.counters[0]),snapshot=()=>JSON.stringify(G.fixtures.map(f=>[f.kind,+f.x.toFixed(3),+f.y.toFixed(3)]));
   const change=opts=>assert(K.commit(K.propose(model(),opts)),'commit '+JSON.stringify(opts));
   const counter={id:'top',points:[{x:0,y:0},{x:288.5,y:0},{x:288.5,y:60},{x:0,y:60}],runs:[{x:144.25,y:30,length:288.5,angle:0}]};

   const F=CounterFit,oven=()=>G.fixtures.find(g=>g.kind==='oven'),hob=()=>G.fixtures.find(g=>g.kind==='hob');
   const select=()=>KitchenPanel.choose(G.counters[0],'counter');
   const dxf=()=>PlanExport.dxfObjects().filter(r=>r.blockName?.startsWith('PS_TEFRIS')).length;
   const pixels=()=>{const c=document.createElement('canvas');c.width=640;c.height=320;
    PlanExport.clientPaint(c.getContext('2d'),1.5,{x:30,y:50});return c.toDataURL()};
   $('t-kitchen').click();$('kitchenLibrary').click();assert($('libCategory').value==='kitchen','kitchen shortcut');PlanLibraryUI.close();
   const base=fixture('hob',90,30,60,50),unit=fixture('oven',90,30,60,60);
   load([counter],[base]);select();
   document.querySelector('#kitchenPane .kpCatalog').click();
   assert($('libCategory').value==='kitchen'&&$('libView').value==='Plan'&&$('libCount').textContent===(Number(document.documentElement.dataset.release)>=411?'10':'11'),'catalog');
   if(Number(document.documentElement.dataset.release)>=411){
    assert(!document.querySelector('.lib-card[data-id=washer]')&&document.querySelector('.lib-card[data-id=dishwasher]'),'washer in bathroom, dishwasher in kitchen');
   }
   document.querySelector('.lib-card[data-id=oven] .lib-object').click();
   assert($('libNote').textContent.includes('üstten görünmez'),'oven rule in library');
   PlanLibraryUI.close();
   select();
   assert(!oven()&&dxf()===1,'hob alone');const before=pixels();
   document.querySelector('[data-hob]').click();
   assert(F.under(oven())&&F.partner(hob())===oven()&&G.secili.id===oven().id,'one-click pairing');
   assert(Fixtures.hit(hob()).kind==='hob'&& !Fixtures.hit({x:90,y:2}),'pick through');
   assert(before===pixels()&&dxf()===1,'oven hidden in client plan and DXF');
   assert(near(Kitchen.effective(G.counters[0]).area,17310),'area');
   const saved=JSON.stringify(Studio.state());
   geriAl();assert(!oven()&&!!hob(),'undo additive placement');
   Studio.loadProject(PlanProject.validate(JSON.parse(saved)));
   assert(!!F.partner(oven()),'reload');
   const refused=fn=>{let failed=false;try{fn()}catch{failed=true}return failed};
   assert(refused(()=>K.addOven(hob())),'duplicate');
   assert(!Studio.edit(()=>G.fixtures.push({...unit,id:'duplicate'})),'second oven');
   assert(!Studio.edit(()=>G.fixtures.push(fixture('sink',90,30,46,46))),'sink collision');
   assert(!Studio.edit(()=>G.fixtures.push(fixture('dishwasher',90,30,60,60))),'washer collision');
   assert(!Studio.edit(()=>{oven().x+=1}),'partial overlap');
   assert(!Studio.edit(()=>G.counters=[]),'remove host');
   assert(!Studio.edit(()=>{oven().d=61}),'oversize');
   load([counter],[unit]);select();const noOven=()=>!Fixtures.hit(unit)&&dxf()===0;
   assert(noOven()&&document.querySelector('.kpPick')?.textContent.includes('Fırın'),'independent undercounter oven');
   assert(Fixtures.beginLibrary('hob',60,50)&&Fixtures.placeLibraryAt({x:92,y:30})&&F.partner(oven()),'hob onto oven');
   load([counter],[base]);assert(Fixtures.beginLibrary('oven',60,60)&&Fixtures.placeLibraryAt({x:88,y:31})&&F.partner(hob()),'oven onto hob');
   load([],[unit]);assert(!F.under(oven())&&Fixtures.hit(unit)?.kind==='oven'&&dxf()===1,'freestanding');
   const island=fixture('kitchenIsland',90,30,160,90);
   load([],[unit,island]);KitchenPanel.choose(G.fixtures[1]);
   assert(F.under(oven())&&Fixtures.hit(unit)?.kind==='kitchenIsland'&&dxf()===1,'island');
   document.querySelector('#kitchenPane .kpOven').click();assert(G.secili.id===oven().id,'island access');
   load([counter],[base,unit,fixture('coffeeMachine',180,30,30,38)]);
   change({swap:[0,1]});assert(near(hob().x,180)&&F.partner(oven()),'order keeps partners');
   const locked={...unit,locked:true};load([counter],[base,locked]);
   assert(F.resolve(hob(),{x:15,y:30}).blocked,'paired lock');
   load([],[base,island]);KitchenPanel.choose(hob());document.querySelector('#kitchenPane .kpOven').click();
   assert(oven()&&F.partner(hob())===oven(),'island hob shortcut');
   for(const side of ['start','end','u']){
    load([],[]);
    const c=CounterEditor.make(counter,{side,L:300,R:200,R2:200});
    for(const x of side==='u'?[60,240]:side==='end'?[240]:[60]){
     load([c],[{...base,x}]);assert(refused(()=>K.addOven(hob())),'blind corner '+side+x);
     load([c],[]);const fit=F.resolve(unit,{x,y:30},{draft:true});
     assert(near(fit.x,x===60?90:210)&&near(fit.y,30),'full door '+side+x);
     load([c],[{...unit,...fit}]);
     assert(!Studio.edit(()=>{oven().x=x}),'no partial front');
    }
    const x=side==='end'?270:30;
    load([c],[{...base,x,y:60,angle:90}]);
    assert(refused(()=>K.addOven(hob())),'blind return '+side);
    load([c],[{...base,x,y:90,angle:90}]);K.addOven(hob());
    assert(F.front(oven()).index===1,'exposed return '+side);
   }
   let orientations=0;
   for(const angle of [0,30,45,60,90,120,145,180,270])for(const face of [-1,1]){
    const co=Math.cos(angle*Math.PI/180),si=Math.sin(angle*Math.PI/180);
    const pos=(x,y)=>({x:420+x*co-y*si*face,y:420+x*si+y*co*face});
    const c={...counter,points:counter.points.map(q=>pos(q.x,q.y)),runs:[{...pos(144.25,30),angle,length:288.5}]};
    const fridge={...fixture('fridge',0,0,80,70,angle),...pos(328.5,35)};
    load([c],[{...base,...pos(90,30),angle},fridge]);
    K.addOven(hob());
    assert(near(K.front(oven()).angle,(angle+(face===-1?180:0))%360),'front '+angle);
    assert(model().items.length===1,'one slot');
    const fs=[];AtelierTour.furnish(fs);
    const owned=o=>fs.filter(s=>s.partId==='display:'+o.id);
    const glass=owned(oven()).filter(s=>s.color==='#142632').flatMap(s=>s.poly);
    assert(glass.length>0&&owned(oven()).every(s=>s.poly.every(p=>p.z<86)),'door below slab');
    assert(owned(hob()).every(s=>s.poly.every(p=>p.z>=86)),'no base occlusion');
    const local=p=>[(p.x-420)*co+(p.y-420)*si,(-(p.x-420)*si+(p.y-420)*co)*face,p.z];
    const covers=owned(c).some(s=>{const a=s.poly.map(local);
     return a.every(p=>near(p[1],60))&&a.some(p=>p[0]<89)&&a.some(p=>p[0]>91)&&a.some(p=>p[2]<45)&&a.some(p=>p[2]>45)});
    assert(!covers,'door hidden by cabinet');
    change({side:-model().side});
    assert(F.partner(oven())&&near(Kitchen.effective(G.counters[0]).area,17310),'reverse');
    orientations++;
   }
   load([],[]);assert(!oven()&&!hob(),'empty project');
   return {orientations,version:Studio.state().revision};
  });
  assert.equal(report.version,'5.9.389');assert.deepEqual(errors,[]);
  console.log('PASS kitchen catalogue, oven, hob, placement, output, grouping, undo, reload',report);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
