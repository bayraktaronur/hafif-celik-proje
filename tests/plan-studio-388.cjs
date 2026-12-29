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
  await page.goto(pathToFileURL(PS_APP||path.resolve(__dirname,'../taslaklar/odak-atolyesi/prefabrik-388.html')).href);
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
   let orientations=0;
   for(const angle of [0,30,45,60,90,120,145,180,270])for(const face of [-1,1]){
    const co=Math.cos(angle*Math.PI/180),si=Math.sin(angle*Math.PI/180);
    const pos=(x,y)=>({x:420+x*co-y*si*face,y:420+x*si+y*co*face});
    const c={...counter,points:counter.points.map(q=>pos(q.x,q.y)),runs:[{...pos(144.25,30),angle,length:288.5}]};
    const fridge={...fixture('fridge',0,0,80,70,angle),...pos(328.5,35)};
    load([c],[fridge]);const initial=snapshot(),sign=model().side;
    assert(model().linked,'detect orientation '+angle);
    change({side:-sign});
    assert(model().side===-sign&&near(model().D,60)&&near(model().L,288.5),'reversed orientation '+angle);
    assert(near(Kitchen.effective(G.counters[0]).area,17310),'flush worktop area '+angle);
    change({side:sign});assert(snapshot()===initial,'round trip '+angle);
    load([c],[{...fridge,...pos(318.5,35)}]);assert(near(Kitchen.effective(G.counters[0]).area,16710),'fridge cut '+angle);
    orientations++;
   }
   const sink=fixture('sink',185.25,30,46,46),hob=fixture('hob',60,30,60,50),wash=fixture('dishwasher',120,30,60,60);
   const fridge=fixture('fridge',328.5,35,80,70);
   load([counter],[hob,wash,sink,fridge]);
   const initial=snapshot();
   KitchenPanel.choose(G.counters[0],'counter');
   const click=s=>{const el=document.querySelector('#kitchenPane '+s);assert(el&&!el.disabled,s);el.click()};
   click('[data-end="-1"]');
   assert(near(model().f.x,40)&&model().items.map(f=>f.kind).join()==='sink,dishwasher,hob','device order');
   assert(near(G.fixtures[2].x,sink.x)&&near(G.fixtures[0].x,308.5),'fixed sink');
   const saved=JSON.stringify(Studio.state());
   click('[data-end="1"]');assert(snapshot()===initial,'fixed sink roundtrip');
   click('[data-j="0"][data-dir="1"]');assert(near(G.fixtures[0].x,120)&&near(G.fixtures[1].x,60),'one step');
   geriAl();assert(snapshot()===initial,'single undo');
   Studio.loadProject(PlanProject.validate(JSON.parse(saved)));
   assert(model().side===-1&&model().linked,'reload');
   KitchenPanel.choose(model().f);Fixtures.rotate();assert(model().linked&&model().f.angle===0,'rotation');
   change({width:90});assert(near(model().L,278.5)&&near(model().gap,0),'width');
   change({connected:false});change({center:-55});assert(near(model().gap,10)&&!model().linked,'disconnected');
   change({connected:true});assert(near(model().gap,0)&&near(model().L,288.5),'reconnected');
   load([counter],[{...hob,locked:true},wash,sink,fridge]);
   let refused=false;try{K.propose(model(),{side:-1})}catch{refused=true}
   assert(refused&&snapshot()===initial,'fixed object');
   load([],[]);
   const L=CounterEditor.make(counter,{side:'start',R:288.5,L:148.7});
   const vertical=[hob,wash,sink,fridge].map(g=>({...g,x:g.y,y:g.x,angle:270}));
   load([L],vertical);
   const property=(id,value)=>{$(id).value=value;$(id).dispatchEvent(new Event('change',{bubbles:true}))};
   KitchenPanel.choose(G.counters[0],'counter','detail');
   property('ceR','270');$('counterEdit').requestSubmit();
   assert(model().linked&&near(model().f.y,310)&&near(model().L,270),'L shortened');
   change({connected:false});
   KitchenPanel.choose(G.counters[0],'counter','detail');property('ceSide','none');property('ceKeep','1');$('counterEdit').requestSubmit();
   assert(model().flat&&!model().linked&&model().f.kitchenLink.run===0,'link remapped');
   Studio.loadProject(PlanProject.validate(JSON.parse(JSON.stringify(Studio.state()))));
   assert(model().flat&&!model().linked&&model().f.kitchenLink.run===0,'reload disconnected');
   return {orientations,version:Studio.state().revision};
  });
  assert.equal(report.version,'5.9.388');assert.deepEqual(errors,[]);
  console.log('PASS kitchen inspector, switches, sink, cuts, undo, reload, L conversion',report);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
