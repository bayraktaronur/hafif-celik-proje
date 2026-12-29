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
  await page.goto(pathToFileURL(PS_APP||path.resolve(__dirname,'../taslaklar/odak-atolyesi/prefabrik-387.html')).href);
  await page.click('#homeNew');await page.fill('#nameBox','Veranda');await page.check('#psStartSpecs');await page.click('#rename .primary');
  await page.waitForFunction(()=>document.querySelector('iframe.active')?.contentWindow?.PlanExport);
  const f=await(await page.$('iframe.active')).contentFrame();
  page.on('dialog',d=>d.accept());
  await f.locator('#customerEditor').waitFor();await f.click('#customerEditor footer [data-cancel]');
  const report=await f.evaluate(()=>{
   const ok=(v,name)=>{if(!v)throw Error(name)};
   const near=(a,b)=>Math.abs(a-b)<1e-5;
   const fixture=(kind,x,y,w,d,angle=0)=>({id:'k-'+kind,kind,x,y,w,d,angle,mirror:false,locked:false});
   const project=Studio.state();
   const load=(counters,fixtures=[])=>Studio.loadProject(PlanProject.validate(JSON.parse(JSON.stringify({...project,counters,fixtures}))));
   const original={id:'worktop',points:[{x:0,y:0},{x:240,y:0},{x:240,y:60},{x:0,y:60}],runs:[{x:120,y:30,length:240,angle:0}]};
   const make=(values)=>CounterEditor.make(original,values);
   const sink=fixture('sink',30,175,46,46,270),hob=fixture('hob',30,60,60,50,90);
   const double=fixture('sinkDouble',160,30,80,50),wash=fixture('dishwasher',30,120,60,60,270);
   let fits=0,legs=0;
   for(const side of ['none','start','end','u']){
    load([]);
    const c=make({side,R:288.5,R2:214});
    load([c]);
    for(let i=0;i<c.runs.length;i++){
     const flat=CounterEditor.make(c,{side:'none',keep:i});
     const a=c.runs[i],b=flat.runs[0];
     ok(flat.runs.length===1&&near(a.x,b.x)&&near(a.y,b.y)&&near(a.length,b.length)&&near(a.angle,b.angle),'kept run '+side+' '+i);
     ok(near(Kitchen.effective(flat).area,60*a.length),'straight area');
     legs++;
    }
    for(const base of [sink,hob,double,wash])for(const angle of [0,90,180,270]){
     const input={...base,angle};
     for(const p of [{x:240,y:60},{x:50,y:55},{x:30,y:200},{x:210,y:127},{x:130,y:35}]){
      const result=CounterFit.resolve(input,p,{draft:true});
      if(!result.blocked){
       if(input.kind==='dishwasher'&&result.angle==null){
        const free=CounterCut.footprint({...input,...result});
        ok(near(CounterCut.difference(free,[c.points]).area,input.w*input.d),'unattached dishwasher overlaps');continue;
       }
       const poly=CounterCut.footprint({...input,...result});
       ok(CounterCut.difference(poly,[c.points]).area<1e-5,'draft outside '+side);fits++;
      }
     }
    }
    if(side==='u'){
     const draft={...sink,angle:0};
     ok(CounterFit.resolve(draft,{x:30,y:145},{draft:true}).angle===270,'left tap');
     ok(CounterFit.resolve(draft,{x:210,y:145},{draft:true}).angle===90,'right tap');
    }
   }
   ok(fits>100,'missing projections');
   load([]);
   const c=make({side:'start',L:148.7,R:288.5});
   const fridge=fixture('fridge',35,328.5,80,70,270);
   load([c],[hob,wash,sink,fridge]);
   const h=G.fixtures.find(a=>a.kind==='hob');
   for(const p of [{x:53,y:93},{x:119,y:70},{x:160,y:300},{x:-120,y:-200}]){
    const m={...h,...CounterFit.resolve(h,p)};
    ok(CounterFit.inside(m,c)&&![wash,sink,fridge].some(g=>CounterFit.conflicts(m,g)),'moved hob');
   }
   ok(!Studio.edit(()=>{G.fixtures[0].x=58}),'overhang accepted');
   ok(!Studio.edit(()=>{G.counters=[]}),'deleted support');
   ok(!Studio.edit(()=>{G.fixtures.find(a=>a.kind==='fridge').y=192}),'fridge cut through sink');
   ok(!Studio.edit(()=>{G.fixtures.push({...h,id:'duplicate'})}),'overlapping copy');
   ok(near(G.fixtures[0].x,30)&&G.counters.length===1,'undo stack');
   const select=()=>{G.secili=G.counters[0];G.seciliTip='counter';updateSidebar()};
   const $=id=>document.getElementById(id);
   const choose=(id,value)=>{$(id).value=value;$(id).dispatchEvent(new Event('change',{bubbles:true}))};
   select();choose('ceSide','none');
   ok($('ceKeep').value==='1'&&+$('ceL').value===288.5,'preferred arm');
   choose('ceKeep','0');$('counterEdit').requestSubmit();
   ok($('ceError').textContent&&G.counters[0].runs.length===2,'occupied arm removed');
   choose('ceKeep','1');$('counterEdit').requestSubmit();
   const saved=JSON.stringify(Studio.state());
   ok(near(Kitchen.effective(G.counters[0]).area,17310),'flat worktop area');
   geriAl();ok(G.counters[0].runs.length===2,'undo conversion');
   select();$('ceL').value='0';$('counterEdit').requestSubmit();
   ok(G.counters[0].runs.length===1&&G.counters[0].runs[0].length===288.5,'zero removed wrong arm');
   Studio.loadProject(PlanProject.validate(JSON.parse(saved)));
   ok(G.counters[0].runs.length===1&&G.fixtures.filter(CounterFit.appliance).every(a=>CounterFit.inside(a,G.counters[0])),'reopen');
   load([original],[double]);
   ok(!Studio.edit(()=>{G.fixtures[0].angle=90}),'rotated 80 cm sink');
   ok(!Studio.edit(()=>{G.fixtures[0].d=65}),'resized sink');
   ok(Fixtures.beginLibrary('hob',60,50),'begin placement');
   ok(!Fixtures.placeLibraryAt({x:505,y:325}),'free-floating hob');
   ok(Fixtures.placeLibraryAt({x:5,y:4}),'clamped placement');
   ok(G.fixtures.some(a=>a.kind==='hob'&&a.x===30&&a.y===30),'nearest valid slot');
   const oven=fixture('oven',240,30,60,60);
   load([],[oven]);
   ok(!Studio.edit(()=>{G.counters.push(original)}),'counter added across oven');
   load([make({L:180})],[oven]);
   ok(!Studio.edit(()=>{G.counters=[original]}),'counter extended through oven');
   const island=fixture('kitchenIsland',160,300,240,100),coffee=fixture('coffeeMachine',240,300,30,38);
   load([original],[{...oven,x:40},island,coffee,{...double,x:110,y:300}]);
   const faces=[];AtelierTour.furnish(faces);
   for(const a of G.fixtures){
    const fs=faces.filter(s=>s.partId==='display:'+a.id);
    ok(fs.length>0&&fs.every(s=>s.poly.every(v=>Number.isFinite(v.z)&&Math.abs(v.x-a.x)<=a.w/2+.001&&Math.abs(v.y-a.y)<=a.d/2+.001)),a.kind+' display footprint');
   }
   ok(!Studio.edit(()=>{G.fixtures.find(a=>a.kind==='kitchenIsland').x=800}),'moved support');
   return {fits,legs,display:faces.length,revision:Studio.state().revision};
  });
  assert.equal(report.revision,'5.9.387');
  assert.deepEqual(errors,[]);
  console.log('PASS containment, leg selection, undo, reload, appliances and presentation',report);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
