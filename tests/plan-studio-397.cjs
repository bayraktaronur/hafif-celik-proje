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
  await page.goto(pathToFileURL(PS_APP||path.resolve(__dirname,'../taslaklar/odak-atolyesi/prefabrik-397.html')).href);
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
    if(!lib[kind]||['wallwc','basin'].includes(kind))continue;
    for(const [w,d] of lib[kind].sizes)for(const model of Object.keys(B.models(kind))){
     const f={id:'f',x:106,y:155,angle:90,mirror:true,w,d,kind,bathFinish:{model,metal:'brass',wood:'walnut'}};
     const state=PlanProject.validate(JSON.parse(JSON.stringify({...base,fixtures:[f]})));
     assert(state.fixtures[0]?.bathFinish.model===model,'reload '+kind);
     assert(B.paint(ctx,f,PlanLibraryCore.palette,{technical:true,drainOverlay:true}),'paint '+kind);
     const items=[];B.mesh(f,items,false);
     assert(items.length>0&&items.every(s=>s.partId==='display:f'&&s.poly.every(p=>Number.isFinite(p.z)&&p.z>=0&&Math.abs(p.x-f.x)<=d/2+.001&&Math.abs(p.y-f.y)<=w/2+.001)),'footprint '+kind);
     if(kind==='prefWallWC')assert(items.every(s=>s.poly.every(p=>p.z>=14.99)),'suspended WC');
     if(kind==='shower')assert(items.some(s=>s.alpha<1)===(['corner','walk'].includes(model)),'glass '+model);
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
  const ports=await f.evaluate(()=>{
   const $=id=>document.getElementById(id),Q=sel=>document.querySelector(sel);
   const check=(v,m)=>{if(!v)throw Error(m)};
   const update=(id,v)=>{const input=$('bf'+id);input.value=v;input.dispatchEvent(new Event('input'))};
   const base=Studio.state();
   const e=[{id:'upper',segId:'s0',t:145/350,en:60,yuk:40,tip_:'pencere',penTip:'vasistas',catalogId:'v',hand:'sol'}];
   const load=(fixtures=[])=>Studio.loadProject(PlanProject.validate(structuredClone({...base,e,fixtures,counters:[],foundation:null})));
   load();
   check(!$('fixtureDialog'),'obsolete dialog');
   BathStudio.open();check(Q('#bfList button strong,#bfList button span').textContent.includes('Ayaklı klozet'),'prefab WC default');
   check($('bfList').textContent.includes('Asma klozet')&&$('bfList').textContent.includes('Çamaşır makinesi'),'optional products');
   $('bfCancel').click();
   const plan=ProjectTools.plan(G.rooms[0],'bath');
   const wc=plan.fixtures.find(x=>x.kind==='wc');
   check(wc&&wc.angle===0&&Math.abs(wc.x-175)<.01&&BathPorts.issue(wc)==='','WC centre '+JSON.stringify(plan));
   check(ProjectTools.suggest({ad:'WC'})==='wc2','prefab WC suggestion');
   const wash={id:'washer',kind:'washer',x:315,y:35,angle:0,w:60,d:60,mirror:false};
   const shower={id:'s',kind:'shower',x:50,y:50,angle:0,w:90,d:90,mirror:false};
   const sink={id:'basin',kind:'vanity',x:320,y:196,angle:90,w:80,d:50,mirror:false};
   load([shower,wc,sink,wash]);
   check(G.fixtures[1].kind==='wc','floor toilet converted on reload');
   check(!FoundationUI.allowFixture({...wash,x:50,y:50})&&!FoundationUI.allowFixture({...wash,x:1000}),'washer placement');
   BathStudio.open(G.fixtures[0]);
   check(Q('[data-property=side][data-value=right]').disabled,'wall required');
   update('Width','98,5');update('Depth','113,75');
   Q('[data-property=side][data-value=left]').click();
   update('Axis','0');check($('bfApply').disabled,'mixer edge');
   update('Axis','35');update('DrainX','32');update('DrainY','56');
   Q('[data-property=model][data-value=open]').click();
   Q('#bfList [data-index="1"]').click();update('DrainY','23');
   Q('#bfList [data-index="2"]').click();update('DrainX','35');update('DrainY','12');
   Q('#bfList [data-index="3"]').click();update('Axis','12');update('DrainX','46');
   check(!$('bfApply').disabled,'valid edit '+$('bfStatus').textContent);
   $('bfApply').click();
   const state=Studio.state();
   check(state.fixtures[0].w===98.5&&state.fixtures[0].d===113.75,'custom dimensions');
   check(state.fixtures[0].bathFinish.model==='open','open shower');
   geriAl();check(G.fixtures[0].w===90&&!G.fixtures[3].bathPort,'batch undo');
   Studio.loadProject(PlanProject.validate(structuredClone(state)));
   const expected={s:[37,61],'water:s':[5,40],washer:[331,5],'water:washer':[297,5],basin:[333,191],[wc.id]:[175,28]};
   FoundationUI.open();$('fdWater').click();
   const verify=()=>{
    const m=FoundationUI.waterModel();
    check(m.points.length===6&&m.reservations.length===3,'six points, three reservations');
    for(const [source,[x,y]] of Object.entries(expected)){
     const p=m.points.find(q=>q.source===source);check(p&&Math.hypot(p.x-x,p.y-y)<.001,'point '+source+' '+JSON.stringify(p));
    }
    return m;
   };
   const m=verify();
   $('wpPorts').click();check($('wpChoose')?.options.length===6,'points shortcut');
   $('wpImport').click();verify();
   const sheet=FoundationUI.waterHtml(false);
   check(sheet.includes('Duş bataryası')&&sheet.includes('Makine gideri'),'service sheet');
   FoundationUI.apply();FoundationUI.close();
   const saved=Studio.state();check(saved.foundation?.plumbing?.points?.length===6,'saved services');
   Studio.loadProject(PlanProject.validate(structuredClone(saved)));FoundationUI.open();$('fdWater').click();verify();FoundationUI.close();
   const choose=key=>{const c=$('rvChoose');c.value=key;check(c.value===key,'missing '+key);c.dispatchEvent(new Event('change'))};
   const water=()=>FoundationUI.waterModel(),pt=source=>water().points.find(p=>p.source===source);
   FoundationUI.open();$('fdWater').click();
   $('rvMachine').click();check($('rvChoose').value==='machine:washer','washer shortcut');
   $('rvInNote').value='Makine vanası';$('rvOutNote').value='Sifon kontrol';$('rvSave').click();
   check(pt('washer').note==='Sifon kontrol'&&pt('water:washer').note==='Makine vanası','washer notes');
   $('rvX').value=String(Number($('rvX').value.replace(',','.'))+60.25);$('rvMove').click();
   check(pt('washer').x===270.75&&pt('water:washer').x===236.75,'washer move '+JSON.stringify(pt('washer')));
   $('rvOutLine').click();check($('wfrom').value===pt('washer').id,'waste source');
   $('wto').value=pt('s').id;$('wpConnect').click();
   Q('[data-wtab="Boşluklar"]').click();choose('machine:washer');$('rvInLine').click();
   check($('wto').value===pt('water:washer').id&&$('wnet').value==='Temiz su','feed target');
   $('wfrom').value=pt('water:s').id;$('wpConnect').click();
   Q('[data-wtab="Boşluklar"]').click();choose('f:s');$('rvNear').click();
   check($('rvEdgeX').value==='20'&&$('rvEdgeY').value==='20','wall corner');
   $('rvEdgeX').value='14,25';$('rvEdgeY').value='17';$('rvDrainApply').click();
   check(pt('s').x===19.25&&pt('s').y===22,'corner adjustment '+JSON.stringify(pt('s')));
   FoundationUI.apply();FoundationUI.close();
   const draft=Studio.state();check(draft.foundation.plumbing.lines.length===2,'washer lines');
   Studio.loadProject(PlanProject.validate(structuredClone(draft)));FoundationUI.open();$('fdWater').click();
   check(pt('washer').x===270.75&&pt('washer').note==='Sifon kontrol'&&pt('s').x===19.25&&water().reservations.length===3,'reopen washer');
   const pinnedMachine=structuredClone(draft);
   const points=pinnedMachine.foundation.plumbing.points;
   const drain=points.find(v=>v.source==='washer'),feed=points.find(v=>v.source==='water:washer');
   drain.origin='Elle taşındı';drain.x-=10;feed.origin='Elle ölçü';feed.y+=11;
   FoundationUI.close();Studio.loadProject(PlanProject.validate(pinnedMachine));
   FoundationUI.open();$('fdWater').click();$('rvMachine').click();
   const machine=()=>water().fixtures.find(f=>f.id==='washer');
   const close=(v,w)=>Math.abs(v-w)<.001;
   $('rvOnTurn').click();
   check(machine().angle===90&&pt('washer').x===drain.x&&pt('water:washer').y===feed.y,'turn respects independent fixed points');
   $('rvLinkOut').click();check(!$('rvLinkOut')&&$('rvLinkIn')&&close(pt('washer').x,machine().x+30),'reattach drain');
   $('rvLinkIn').click();check(!$('rvLinkIn')&&close(pt('water:washer').x,machine().x+30),'reattach water');
   $('rvDock').click();check(machine().angle===0&&machine().y===35,'dock nearest wall');
   $('rvTurn').click();FoundationUI.apply();FoundationUI.close();
   Studio.loadProject(PlanProject.validate(structuredClone(Studio.state())));FoundationUI.open();$('fdWater').click();
   check(machine().angle===90&&pt('washer').note==='Sifon kontrol'&&pt('washer').id===drain.id&&pt('water:washer').id===feed.id,'washer rotation and point IDs saved');
   check(close(pt('washer').x,machine().x+30)&&water().lines.length===2,'washer line references after save');
   FoundationUI.close();Studio.loadProject(PlanProject.validate(structuredClone(saved)));
   const xy=BathPorts.connection({...G.fixtures[0],angle:90,mirror:true}).pos;
   check(Math.abs(xy.x-76.125)<.001&&Math.abs(xy.y-111.125)<.001,'mirrored feed '+JSON.stringify(xy));
   const fixed=structuredClone(saved);
   const pinned=fixed.foundation.plumbing.points.find(p=>p.source==='s');pinned.origin='Elle ölçü';pinned.x=19;
   Studio.loadProject(PlanProject.validate(fixed));BathStudio.open(G.fixtures[0]);
   check($('bfDrainX').disabled&&$('bfDrainX').value==='14','fixed point');
   $('bfCancel').click();
   return {points:m.points.length,openings:m.reservations.length};
  });
  console.log('PASS WC, service walls, washer, ports, fixed points, sheet, save/reopen',ports);
  // Exercise the actual pointer paths. A body, a drain and a channel are distinct targets.
  const fresh=async()=>f.evaluate(()=>{
   const fixtures=[
    {id:'s',kind:'shower',x:50,y:50,w:90,d:90,angle:0,bathPort:{nearCorner:true,axis:45,side:'left'}},
    {id:'toilet',kind:'wc',x:175,y:37.99,w:36.07,d:65.98,angle:0},
    {id:'basin',kind:'vanity',x:320,y:196,w:80,d:50,angle:90},
    {id:'k',kind:'sink',x:35,y:246,w:46,d:46,angle:270},
    {id:'machine',kind:'dishwasher',x:140,y:270,w:60,d:60,angle:0}
   ].map(v=>({...v,mirror:false,locked:false}));
   Studio.loadProject(PlanProject.validate(structuredClone({...Studio.state(),fixtures,foundation:null,counters:[]})));
   BathStudio.open(G.fixtures[0]);document.querySelector('#bfServices').click()
  });
  await fresh();
  const c=f.locator('#bfCanvas'),box=await c.boundingBox();
  const scale=Math.min((box.width-96)/90,(box.height-86)/90);
  const xy=(x,y)=>[box.x+box.width/2+x*scale,box.y+box.height/2+y*scale];
  const mouse=page.mouse;
  const slide=async(a,b)=>{await mouse.move(...a);await mouse.down();await mouse.move(...b,{steps:4})};
  await slide(xy(-25,-25),xy(-21.9,-18.9));
  const dist=async()=>[await f.inputValue('#bfDrainX'),await f.inputValue('#bfDrainY')];
  assert.deepEqual(await dist(),['23','26']);
  assert.match(await f.innerText('#bfInfo'),/23 cm.*26 cm/);
  await mouse.up();await page.keyboard.press('ArrowRight');
  assert.deepEqual(await dist(),['24','26']);
  await slide(xy(-21,-19),xy(-15,-10));await page.keyboard.press('Escape');await mouse.up();
  assert.deepEqual(await dist(),['24','26']);
  await f.click('#bfApply');
  const kitchen=await f.evaluate(()=>{
   const sink=G.fixtures.find(v=>v.kind==='sink');
   BathStudio.open(sink);
   const d=BathPorts.drain(sink),p=BathPorts.coords(sink,d.x,d.y);
   return [p.x-sink.x,p.y-sink.y]
  });
  const kb=await c.boundingBox(),ks=Math.min((kb.width-96)/46,(kb.height-86)/46);
  const kt=(x,y)=>[kb.x+kb.width/2+ks*(x+kitchen[0]),kb.y+kb.height/2+ks*(y+kitchen[1])];
  await slide(kt(0,0),kt(-4.1,2.2));await mouse.up();
  assert.match(await f.innerText('#bfInfo'),/21,3 cm.*21 cm/);
  await f.click('#bfApply');
  await f.evaluate(()=>{FoundationUI.open();document.getElementById('fdWater').click()});
  const pt=async(x,y)=>{
   const b=await f.locator('#foundationCanvas').boundingBox();
   const q=await f.evaluate(p=>FoundationUI.canvasPoint(p),{x,y});
   return [b.x+q.x,b.y+q.y]
  };
  const move=async(x,y,a,b)=>{await slide(await pt(x,y),await pt(a,b));await mouse.up()};
  const readWater=async()=>f.evaluate(()=>{
   const m=FoundationUI.waterModel(),out={};
   for(const r of m.reservations){
    const point=m.points.find(p=>p.source===r.f.id);
    const lead=m.reservations.find(t=>t.key===r.network?.key)||r;
    const boxes=[lead.box,...(lead.network?.legs||[]).map(a=>a.box)];
    const touch=(a,b)=>a.x<=b.x+b.w+.001&&b.x<=a.x+a.w+.001&&a.y<=b.y+b.h+.001&&b.y<=a.y+a.h+.001;
    const linked=new Set([boxes[0]]);
    for(const u of linked)for(const v of boxes)if(touch(u,v))linked.add(v);
    if(!boxes.some(b=>touch(b,{...r.p,w:0,h:0}))||linked.size!==boxes.length)throw Error('Disconnected '+r.key);
    if(point&&Math.hypot(point.x-r.p.x,point.y-r.p.y)>.001)throw Error('Stale port '+r.key);
    out[r.f.id]=[r.f.x,r.f.y,r.p.x,r.p.y,r.code];
   }
   return out
  });
  const initial=await readWater(),shift=(q,x,y)=>[q[0]+x,q[1]+y,q[2]+x,q[3]+y,q[4]];
  assert.deepEqual(initial.s.slice(0,4),[50,50,29,31]);
  assert.deepEqual(initial.k.slice(0,4),[35,246,33.3,248]);
  const info=()=>f.locator('#rv .rv-stat').first().textContent();
  const before=await info();
  await slide(await pt(75,75),await pt(95,75));
  const preview=await info();
  assert.notEqual(preview,before);
  await mouse.up();
  assert.equal(await info(),preview);
  assert.deepEqual((await readWater()).s,shift(initial.s,20,0));
  await f.click('#fdUndo');assert.deepEqual(await readWater(),initial);
  await f.click('#fdRedo');assert.deepEqual((await readWater()).s,shift(initial.s,20,0));
  await slide(await pt(95,75),await pt(95,92));await page.keyboard.press('Escape');await mouse.up();
  assert.deepEqual((await readWater()).s,shift(initial.s,20,0));
  await move(163,58,183,58);
  await move(310,222,310,196);
  const moved=await readWater();
  assert.deepEqual(moved.toilet,shift(initial.toilet,20,0));
  assert.deepEqual(moved.basin,shift(initial.basin,0,-26));
  assert.deepEqual(moved.k,initial.k);
  assert.equal(await f.evaluate(()=>G.fixtures[0].x),50);
  await f.click('#fdApply');
  await f.evaluate(()=>{
   Studio.loadProject(PlanProject.validate(structuredClone(Studio.state())));
   FoundationUI.open();document.getElementById('fdWater').click();
  });
  assert.deepEqual(await readWater(),moved);
  await f.evaluate(()=>{FoundationUI.close();BathStudio.open(G.fixtures[1]);document.querySelector('[data-view=item]').click()});
  const hit=await c.evaluate(canvas=>{
   const b=canvas.getBoundingClientRect();
   for(let y=80;y<b.height-50;y+=5)for(let x=40;x<b.width-40;x+=5)
    if(BathView.pick(canvas,b.x+x,b.y+y)==='toilet')return {x,y};
  });
  assert(hit);await c.click({button:'right',position:hit});
  await f.click('#bfContext button');
  assert.equal(await f.inputValue('#bfReplace'),'wc');
  await f.selectOption('#bfReplace','prefWallWC');await f.click('#bfApply');
  assert.deepEqual(await f.evaluate(()=>G.fixtures.slice(1,2).map(v=>[v.id,v.kind,v.x])),[['toilet','prefWallWC',195]]);
  console.log('PASS live 1 cm drain, keyboard, Esc, body + branch continuity, undo, persistence and 3D context switch');

  // All dimensions on the drawing are actual wall / product edge offsets.
  await fresh();await f.click('#bfCancel');await f.evaluate(()=>{FoundationUI.open();document.querySelector('#fdWater').click()});
  const choose=key=>f.selectOption('#rvChoose',key);
  const input=async(key,v,commit='Enter')=>{
   const n=f.locator('#rvOn'+key);await n.fill(String(v));await n.press(commit)
  };
  await choose('f:s');await f.click('#rvLock');
  assert.equal(await f.inputValue('#rvOnX'),'0');
  await input('X',15);
  assert.equal((await readWater()).s[0],65);
  await input('X',8,'Escape');assert.equal((await readWater()).s[0],65);
  await input('X',0);
  assert.equal((await readWater()).s[0],50);
  await f.click('#rvChannel');
  const state=()=>f.evaluate(()=>{
   const m=FoundationUI.waterModel(),a=m.reservations.find(q=>q.f.id==='s');
   return {p:a.p,end:a.end,slant:a.network.diagonal||false,legs:a.network.legs,handles:a.route.handles,ring:a.network.ring,
    gaps:[...new DOMParser().parseFromString(FoundationUI.waterHtml(true),'text/html').querySelectorAll('[data-concrete-gap]')].map(el=>[el.dataset.concreteGap,+el.dataset.cm])}
  });
  const ref=(await state()).end;
  await input('Distance',54);
  const turn=async d=>{
   const h=(await state()).handles.find(h=>h.part==='turn');assert(h);
   await mouse.click(...await pt((h.lo+h.hi)/2,h.c));
   await input('Distance',d)
  };
  await turn(13);
  await f.click('#rvDrain');await input('EdgeY',21);
  const checkTurn=async d=>{
   const a=await state(),strips=a.legs.filter(l=>!l.along&&l.box.y<50);
   assert.deepEqual(a.end,ref);assert.equal(strips.length,1);assert.equal(strips[0].box.h,15);
   assert.equal(strips[0].box.y,5+d);return strips[0].box.x
  };
  await checkTurn(13);await turn(10);await f.click('#rvDrain');
  await input('EdgeY',13);await input('EdgeX',13);
  const start=await checkTurn(10);
  await input('EdgeX',12);
  assert(Math.abs(start-await checkTurn(10))<=1.001);
  const square=await state();
  const depths=()=>f.evaluate(()=>{
   const html=FoundationUI.waterHtml(true);
   const doc=new DOMParser().parseFromString(html,'text/html');
   return Object.fromEntries([...doc.querySelectorAll('[data-turn-depth]')].map(g=>[g.dataset.turnDepth,Number(g.dataset.cm)]))
  });
  const pair=await depths();
  const face=await f.evaluate(()=>{
   const r=FoundationUI.waterModel().reservations.find(v=>v.f.id==='basin');
   const b=r.network.legs.find(l=>!l.along&&l.box.x<=r.p.x+.001&&l.box.x+l.box.w>=r.p.x-.001&&l.box.y<=r.p.y&&l.box.y+l.box.h>=r.p.y);
   return {center:r.p.y-r.end.y,near:b.box.y-r.end.y}
  });
  assert(Math.abs(pair.near-face.near)<.001&&Math.abs(pair.center-face.center)<.001,JSON.stringify({pair,face}));
  assert.match(await f.innerText('.wp-depth'),/Kanalın yakın kenarı[\s\S]*Gider merkezi/);
  console.log('PASS slab-to-face and slab-to-centre',pair);
  assert.deepEqual(square.p,{x:17,y:18});assert(square.gaps.some(q=>q[0]==='left'));assert(square.gaps.some(q=>q[0]==='right'));
  await f.click('#rvSlant');
  assert.deepEqual(await depths(),{});
  const direct=await state();assert(direct.slant);assert.equal(direct.end.x,direct.p.x);assert.equal(direct.end.y,ref.y);
  assert.equal(direct.legs.length,1);assert(direct.ring.length>=6);
  const oblique=direct.legs[0],a=oblique.p,v=oblique.end;
  for(const p of oblique.box.poly)assert(Math.abs(Math.abs((p.x-a.x)*(v.y-a.y)-(p.y-a.y)*(v.x-a.x))/oblique.len-7.5)<.001);
  await f.click('#rvSquare');assert.deepEqual((await state()).legs,square.legs);
  await f.click('#rvSlant');await f.click('#fdApply');
  await f.evaluate(()=>{Studio.loadProject(PlanProject.validate(structuredClone(Studio.state())));FoundationUI.open();document.getElementById('fdWater').click()});
  assert.deepEqual((await state()).ring,direct.ring);

  const sheet=()=>f.evaluate(()=>{
   const doc=new DOMParser().parseFromString(FoundationUI.waterHtml(true),'text/html');
   return {toilet:doc.querySelector('[data-toilet-gap]')?.textContent,
    digits:Array.from(doc.querySelectorAll('[data-concrete-gap]'),g=>[g.dataset.concreteGap,+g.dataset.cm]),
    invalid:doc.body.textContent.match(/NaN|undefined|Infinity|koordinat/gi)}
  });
  const print=await sheet();assert.deepEqual(print.invalid,null);
  const check=await f.evaluate(()=>{
    const nodes=[{x:1421.75,y:-320.25},{x:1745.5,y:-200}];
    return [PlanOffset.show('x',1745.5,nodes),PlanOffset.read('x',323.75,nodes),
     PlanOffset.show('y',-200,nodes),PlanOffset.read('y',120.25,nodes),PlanOffset.read('z',-25,nodes)]
  });
  assert.deepEqual(check,[323.75,1745.5,120.25,-200,-25]);
  await choose('f:s');await f.click('[data-bath-mode="one"]');
  const single=await sheet();assert(single.toilet&&single.toilet.includes('63 cm'),JSON.stringify(single));
  await f.click('[data-bath-mode="base"]');
  assert.deepEqual((await state()).ring,direct.ring);
  const beforeEdge=await state();await input('EdgeY',7);
  assert.deepEqual((await state()).p,beforeEdge.p);
  const sample=await state();
  for(const [i,leg] of sample.legs.entries()){
   const axis=leg.end,off=leg.p;
   for(const p of leg.box.poly){
    const len=Math.abs((p.x-off.x)*(axis.y-off.y)-(p.y-off.y)*(axis.x-off.x))/leg.len;
    assert(Math.abs(len-7.5)<.001,'width of branch '+i+' at '+len)
   }
  }
  await choose('f:toilet');await f.click('#rvDrain');await input('EdgeX',12);
  assert.equal((await readWater()).toilet[2],175-36.07/2+12);
  await choose('f:k');await f.click('#rvDrain');const k0=(await readWater()).k;
  await input('EdgeY',20);
  assert.notDeepEqual((await readWater()).k,k0);
  assert(!/koordinat|[XYZ]\s*(cm|·|\d)/i.test(await f.locator('#rv').innerText()));
  console.log('PASS wall gaps, in-plan measurements, kitchen, toilet, shower, fixed opening, two corners, diagonal, set-out and persistence');


  { // Synthetic ground floor only. Board cuts and user-drawn schematic are independent.
  await fresh();await f.click('#bfCancel');await f.evaluate(()=>{FoundationUI.open();document.querySelector('#fdWater').click()});
  const wtab=key=>f.click('[data-wtab="'+key+'"]');
  const ports=()=>f.evaluate(()=>{
   const m=FoundationUI.waterModel();
   return {points:Object.fromEntries(m.points.map(q=>[q.source||q.id,[q.id,q.x,q.y]])),
           lines:m.lines.map(l=>[l.a.id,l.b.id,l.system]),
           openings:m.reservations.map(r=>[r.key,r.end,r.p,r.skip])}
  });
  const init=await ports(),[sinkId,sx,sy]=init.points.basin,[showerId,hx,hy]=init.points.s;
  assert.equal(await f.locator('#fdZone,[data-wtab="Düşük alan"],#sbSketch').count(),0);
  await wtab('Noktalar');assert.equal(await f.locator('#wX,#wY').count(),0);
  await move(sx,sy,sx-13,sy-34);assert.deepEqual(await ports(),init);
  await f.selectOption('#wpChoose',sinkId);await f.click('#wpAdvanced summary');await f.click('#wpDetach');
  await slide(await pt(sx,sy),await pt(sx-13,sy-34));await page.keyboard.press('Escape');await mouse.up();
  assert.deepEqual((await ports()).points.basin,init.points.basin);
  await move(sx,sy,sx-13,sy-34);
  const fixed=(await ports()).points.basin;
  assert(Math.abs(fixed[1]-sx+13)<=1&&Math.abs(fixed[2]-sy+34)<=1);
  await f.click('#wpRestore');assert.deepEqual(await ports(),init);
  await wtab('Hatlar');
  const bodies=()=>f.evaluate(()=>G.fixtures.map(q=>[q.id,q.x,q.y,q.angle,q.mirror]));
  await f.evaluate(()=>{G.seciliTip='fixture';G.secili=G.fixtures.find(q=>q.kind==='shower')});
  const bodiesBefore=await bodies();
  await f.selectOption('#wfrom',sinkId);await page.keyboard.press('Escape');assert.equal(await f.inputValue('#wfrom'),'');
  await mouse.click(...await pt(sx,sy));await page.keyboard.press('Escape');assert.equal(await f.inputValue('#wfrom'),'');
  await mouse.click(...await pt(sx,sy));await mouse.click(...await pt(hx,hy));
  for(const k of ['r','m','Delete'])await page.keyboard.press(k);
  assert.deepEqual(await bodies(),bodiesBefore);
  assert.equal(await f.inputValue('#wfrom'),sinkId);assert.equal(await f.inputValue('#wto'),showerId);
  assert.equal((await ports()).lines.length,0);
  await f.click('#wpConnect');
  const linked=await ports();
  assert.deepEqual(linked.lines,[[sinkId,showerId,'Atık su']]);
  assert.deepEqual(linked.openings,init.openings);
  await f.selectOption('#wfrom',showerId);await f.selectOption('#wto',sinkId);
  assert.match(await f.innerText('#wp'),/zaten çizili/);await f.click('#wpConnect');
  assert.deepEqual(await ports(),linked);
  await f.selectOption('#wto',showerId);assert.match(await f.innerText('#wp'),/bitiş aynı/);
  await f.click('#wpResetLink');await f.click('[data-flip]');
  assert.deepEqual((await ports()).lines,[[showerId,sinkId,'Atık su']]);
  await f.click('[data-cut]');assert.deepEqual(await ports(),init);
  await f.selectOption('#wnet','Temiz su');
  assert(!await f.locator('#wto option[value="'+showerId+'"]').count());
  await f.selectOption('#wnet','Atık su');await f.selectOption('#wfrom',sinkId);await f.selectOption('#wto',showerId);
  await f.click('#wpConnect');assert.deepEqual(await ports(),linked);
  await wtab('Kontrol');await f.click('#wpSection summary');await f.fill('#sbref','A-10');await f.fill('#wsbslab','150');await f.click('#sbDetail');
  await f.click('#fdApply');
  await f.evaluate(()=>{
   const state=structuredClone(Studio.state());
   state.foundation.plumbing.zones=[{id:'D01',x:100,y:200,w:100,h:50,depth:30}];
   Studio.loadProject(PlanProject.validate(state));FoundationUI.open();document.getElementById('fdWater').click()
  });
  assert.deepEqual(await ports(),linked);
  assert(await f.evaluate(()=>{
   const m=FoundationUI.waterModel(),html=FoundationUI.waterHtml(false);
   return !m.zones&&FoundationUI.waterHtml(true).includes('bölgesel kot')&&m.detail.slab===150&&m.detail.ref==='A-10'&&m.warnings.some(s=>s.includes('bölgesel kot'))&&
    !/Düşük alan|Düşük tesisat alanı|NaN|undefined|Infinity/i.test(html)&&
    FoundationUI.getDraft().plumbing.zones[0].id==='D01'
  }));
  console.log('PASS linked points, two click and dropdown routing, duplicate and reverse, control, legacy, output and reload');
  }
  await f.evaluate(()=>{FoundationUI.close();ProjectTools.open('axes')});
  const tab=await f.locator('#ptData').innerText();
  assert(!/X1|Y1|koordinat/i.test(tab)&&/Soldan/.test(tab)&&/Üstten/.test(tab));
  await f.fill('#ptEnd10','125,50');await f.click('#ptAppend');
  assert.equal(await f.inputValue('#ptLines'),'0 0 125.50 0 10');
  await f.click('#ptClose');
  assert.equal(report.version,'5.9.397');assert.deepEqual(errors,[]);
  console.log('PASS bath catalog, plan, 3D, dimensions, edit, lock, cancel, undo, load, placement',report);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
