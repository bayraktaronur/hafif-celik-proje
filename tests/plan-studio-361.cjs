// Run with Node and Playwright. Set BROWSER_PATH to use a system Chromium build.
const {chromium} = require('playwright');
const {pathToFileURL} = require('node:url');
const path = require('node:path');
const assert = require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_PATH||undefined});
 try{
 const page=await browser.newPage({viewport:{width:1420,height:860}});
 page.setDefaultTimeout(5500);const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 const url=pathToFileURL(path.join(__dirname,'../taslaklar/odak-atolyesi/prefabrik-361.html')).href;
 await page.goto(url);
 await page.click('#homeNew');
 await page.fill('#nameBox','Modül testi');
 await page.click('#rename .primary');
 await page.waitForSelector('iframe.active');
 await page.waitForFunction(()=>document.querySelector('iframe.active')?.contentWindow?.Studio?.state()?.projectName==='Modül testi');
 page.on('dialog',d=>d.accept());
 const frame=page.locator('iframe.active').contentFrame(), L=s=>frame.locator(s), click=s=>L(s).click();
 const run=fn=>page.evaluate('('+fn+')(document.querySelector("iframe.active").contentWindow)');
 await run(w=>{
  const d=w.Studio.state();
  d.sistem='prefabrik';d.catiYon='dikey';d.opt.frameLines=[];d.roofs=[];d.opt.osb=false;
  const v=[[0,0],[600,0],[600,480],[0,480]];
  d.n=v.map(([x,y],i)=>({id:'n'+i,x,y}));
  d.s=v.map((_,i)=>({id:'s'+i,n1:'n'+i,n2:'n'+((i+1)%4),k:10,elemanlar:[],kSabit:true,dis:true,pfSnap:true}));

  d.e=[];d.fixtures=[['prefWallWC',36,54,520,72,90],['shower',90,90,510,182,90],['prefPedestal',45,39,356,315,0],['sink',46,46,94,330,0]].map(([kind,w,d,x,y,angle],i)=>({kind,w,d,x,y,angle,mirror:i===1,id:'fx'+i}));
  w.Studio.loadProject(d)
 });
 const advanced=async()=>{if(!await L('#rvAdvanced').evaluate(d=>d.open))await click('#rvAdvanced summary:first-child >> nth=0')};
 const wait=(ms=160)=>page.waitForTimeout(ms);
 const near=(a,b,tol=.002)=>assert(Math.abs(a-b)<tol,a+' != '+b);
 const open=async()=>{await run(w=>w.FoundationUI.open());await wait();await click('#fdWater');await wait()};
 const data=()=>run(w=>w.FoundationUI.waterModel().reservations);
 const pt=async(x,y)=>{const b=await L('#foundationCanvas').boundingBox(),s=await run('w=>w.FoundationUI.canvasPoint({x:'+x+',y:'+y+'})');return [s.x+b.x,s.y+b.y]};
 const move=async(x,y,X,Y)=>{await page.mouse.move(...await pt(x,y));await page.mouse.down();await page.mouse.move(...await pt(X,Y),{steps:6});await page.mouse.up();await wait()};
 const sheet=async()=>run(w=>{
  const doc=new DOMParser().parseFromString(w.FoundationUI.waterHtml(true),'text/html');
  for(const el of doc.querySelectorAll('.ws-page text')){
   const t=el.textContent;
   if(/^[-+]?\d+$/.test(t)||/cm\s*cm/.test(t))throw new Error('Ambiguous dimension '+t);
  }
  return [...doc.querySelectorAll('.ws-page')].map(page=>({title:page.querySelector('text').textContent,body:page.textContent,chain:page.querySelector('[data-setout]').textContent,
    spans:[...page.querySelectorAll('[data-branch-span]')].map(g=>({
     code:g.dataset.branchSpan,axis:g.dataset.axis,labels:[...g.querySelectorAll('text')].map(t=>t.textContent),
     arrows:[...page.querySelectorAll('[data-branch-plan]')].find(a=>a.dataset.branchPlan===g.dataset.branchSpan)?.textContent
    })),
    origin:page.querySelector('[data-tape-origin]')?.dataset.tapeOrigin,coords:page.querySelector('[data-coordinate-origin]')?.dataset.coordinateOrigin,
    cuts:[...page.querySelectorAll('[data-interval]')].map(t=>/^\d+ cm$/.test(t.textContent)?parseInt(t.textContent,10):NaN),
    sides:[...page.querySelectorAll('[data-outlet-side]')].map(t=>t.dataset.outletSide),close:page.querySelector('[data-edge-detail]')?.dataset.edgeDetail,
    drains:[...page.querySelectorAll('[data-drain] circle')].map(c=>Number(c.getAttribute('cy'))),
    detail:[...page.querySelectorAll('[data-opening]')].map(t=>({code:t.dataset.opening,labels:[...t.querySelectorAll('text')].map(a=>a.textContent)}))}))
 });
 const fx=()=>run(w=>w.G.fixtures[0].x);
 await open();
 let a=await data();assert.equal(a.length,4);
 assert(a[1].network&&a[1].network.key===a[2].network.key&&!a[0].network&&!a[3].network);
 assert.equal(a[1].network.legs.length,1);
 await L('#rvChoose').selectOption('f:fx1');await click('#rvLock');
 await move(510,182,640,182);a=await data();near(a[1].f.x,550);near(a[1].f.y,182);
 assert.equal(a[1].network.key,a[2].network.key);
 await L('#rvChoose').selectOption('f:fx2');await advanced();await L('#rvWidth').fill('18,7');await L('#rvDepth').fill('8,15');await click('#rvSave');
 a=await data();for(const i of [1,2]){near(a[i].en,19);near(a[i].depth,8)}
 near(a[0].en,20);near(a[3].en,15);
 assert((await L('.rv-stat').innerText()).includes('Ortak kol'));
 await click('#fdCancel');await open();
 a=await data();const first=await sheet();assert.equal(first.length,3);assert.equal(first.flatMap(p=>p.detail).length,3);
 assert(first[0].body.includes('Ç1   839 cm')&&first[0].body.includes('Ç2   839 cm'));
 const findWC=pages=>pages.flatMap(p=>p.detail).find(q=>q.code==='B01').labels;const b=findWC(first);
 for(const v of ['Sol üst köşeden sağa','535 cm','545 cm','555 cm','97 cm  içeri'])assert(b.includes(v),v+' missing '+b);
 near(a[1].p.x,487.5);near(a[1].p.y,159.5);near(a[0].end.y,-25);
 assert.equal(await L('#rvLock').innerText(),'Kilidi aç');
 await move(520,72,470,72);near((await data())[0].p.x,520);
 await click('#rvLock');await move(520,72,470,72);near((await data())[0].p.x,470,3);near(await fx(),520);
 await click('#fdUndo');near((await data())[0].p.x,520);await click('#fdRedo');near((await data())[0].p.x,470,3);
 await click('#fdCancel');near(await fx(),520);
 await open();await click('#rvLock');await L('#rvX').fill('495');await click('#rvMove');near(await fx(),520);near((await data())[0].f.x,470);
 await advanced();await L('#rvWidth').fill('18,5');await L('#rvSide').selectOption('right');await L('#rvDepth').fill('12');await click('#rvSave');
 a=await data();near(a[0].en,19);near(a[0].len,155);near(a[0].depth,12);near(a[0].box.y,62.5);
 const changed=findWC(await sheet());
 for(const v of ['Sağ alt köşeden yukarı','424 cm','433 cm','443 cm','155 cm  içeri'])assert(changed.includes(v),v+' missing '+changed);
 await click('#rvDraw');await L('#rvPen').fill('16');await L('#rvPen').blur();
 await page.mouse.click(...await pt(100,225));await page.mouse.click(...await pt(300,225));
 a=await data();assert.equal(a.length,5);near(a[4].en,16);near(a[4].len,200,4);
 await click('#rvContinue');await page.mouse.click(...await pt(300,390));assert.equal((await data()).length,6);
 await L('#rvLen').fill('120');await click('#rvSave');near((await data())[5].len,120);
 assert(await run(w=>w.FoundationUI.waterHtml().includes('Tesisat boşluk planı')));
 const batch=await sheet();
 assert(batch.length>=2);assert.equal(batch.flatMap(a=>a.detail).length,5);
 assert.equal(new Set(batch.flatMap(p=>p.detail.map(q=>q.code))).size,5);
 assert(batch.at(-1).detail[0].labels.includes('O noktasından'));
 assert(batch.every(a=>a.body.includes('Ç2   839 cm')&&!/NaN|undefined/.test(a.body)));
 await click('#fdApply');await wait();near(await fx(),470);
 assert.equal(await run(w=>w.G.foundation.plumbing.reservations.manual.length),2);
 await click('#undoBtn');await wait();near(await fx(),520);await click('#redoBtn');await wait();near(await fx(),470);
 await run(w=>w.Studio.loadProject(w.Studio.state()));
 await open();a=await data();near(a[0].en,19);assert.equal(a.length,6);near(a[5].len,120);assert.equal(await L('#rvLock').innerText(),'Kilidi aç');
 await advanced();await click('#rvShow');assert((await data())[0].skip);await click('#rvClear');assert(!(await data())[0].skip);
 await click('#fdCancel');
 const vol=await run(w=>w.FoundationData.totals(w.G.foundation).volume);
 await run(w=>w.Studio.edit(()=>{w.G.fixtures[0].x-=15}));
 await open();a=await data();near(a[0].f.x,455);near(a[0].len,170);
 near(await run(w=>w.FoundationUI.waterModel().points[0].x),455);
 await click('#fdApply');near(await run(w=>w.FoundationData.totals(w.G.foundation).volume),vol);
 await run(w=>{
  const b=w.BuildingStudio.current();b.levels[0].panel='Pres';w.BuildingCore.add(b,{kind:'all',panel:'Karkaslı'});b.active=0;
  b.levels[1].plan.fixtures=structuredClone(b.levels[0].plan.fixtures);b.levels[1].plan.fixtures[0].x=390;
  w.Studio.loadProject(w.BuildingCore.pack(b));
 });
 await run(w=>w.BuildingStudio.activate(1));await wait();near(await fx(),390);await open();near(await fx(),455);assert(findWC(await sheet()).includes('170 cm  içeri'));
 await click('#rvLock');await L('#rvX').fill('450');await click('#rvMove');await click('#fdApply');await wait();near(await fx(),425);
 await run(w=>w.BuildingStudio.activate(1));await wait();near(await fx(),390);
 await run(w=>w.BuildingStudio.activate(0));await wait();near(await fx(),425);
 await open();
 await advanced();await L('#rvWidth').fill('13,35');await L('#rvDepth').fill('350');await click('#fdApply');await open();
 a=await data();near(a[0].en,13);near(a[0].depth,350);assert(a[0].warn.some(s=>s.includes('beton yüksekliği')));
 await click('.rv-other summary');await click('[data-wtab="Noktalar"]');await L('#wpChoose').selectOption('N02');await L('#wmethod').selectOption('Cep');
 let point=await run(w=>w.FoundationUI.waterModel().points[1]);near(point.x,487.5);near(point.y,159.5);await click('#fdCancel');
 await run(w=>w.Studio.edit(()=>{w.G.fixtures[0].locked=true;w.G.fixtures.splice(1,1)}));await open();
 assert(await L('#rvLock').isDisabled());a=await data();assert.equal(a[1].code,'B03');assert.equal(a[3].code,'B05');
 await click('#rvDraw');await page.mouse.click(...await pt(-65,125));await page.mouse.click(...await pt(-65,260));assert.equal((await data()).length,5);
 await click('#rvDraw');await L('#rvChoose').selectOption('f:fx2');await click('#rvLock');
 await L('#rvX').fill('1');await click('#rvMove');near((await data())[1].f.x,356);
 await L('#rvX').fill('450');await L('#rvY').fill('433');await click('#rvMove');near((await data())[1].f.x,356);
 await click('#fdCancel');
 await run(w=>w.Studio.edit(()=>{w.G.foundation.plumbing.reservations.manual=Array.from({length:8},(_,i)=>({id:'m'+i,en:12,dir:'top',len:100,x:30+i*55,y:75}))}));await open();
 const nine=await sheet();assert(nine[0].cuts.length>=3);assert(nine.length>=4);assert.equal(nine.flatMap(p=>p.detail).length,11);assert(nine.every(p=>p.cuts.every(Number.isFinite)));
 await click('#fdCancel');
 await run(w=>w.Studio.edit(()=>{w.G.fixtures=[];w.G.foundation.plumbing.reservations.manual=[{id:'cross',en:20,dir:'right',len:785,x:-60,y:90}]}));await open();
 const cross=(await sheet())[0];
 assert(cross.body.includes('Beton içinde 650'));assert(cross.body.includes('Boy 785'));assert(cross.body.includes('Sağ alttan 405 cm – 425 cm'));assert(cross.body.includes('Sol alttan 405 cm – 425 cm'));
 await click('#fdCancel');
 await run(w=>w.Studio.edit(()=>{w.G.foundation.plumbing.reservations.manual=Array.from({length:5},(_,i)=>({id:'arm'+i,en:20,dir:'right',len:225,x:400,y:100+i*15}))}));await open();
 const common=await sheet();assert.equal(common.length,2);assert.equal(common[0].chain,common[1].chain);
 for(const p of common){assert(p.body.includes('5 kol · ortak ağız 80'));assert(p.chain.includes('335 cm80 cm115 cm'))}
 await click('#fdCancel');
 // Face-to-face chain, measured from a real edge, separate from the X/Y reference.
 const manual=async arr=>{
  await run('w=>w.Studio.edit(()=>{w.G.foundation.plumbing.reservations.manual='+JSON.stringify(arr)+'})');
  await open();const q=(await sheet())[0];await click('#fdCancel');return q
 };
 const a1={id:'a1',en:20,dir:'right',len:150,x:475,y:90},a2={...a1,id:'a2',y:300,en:16};
 const right=await manual([a1,a2]);
 assert.equal(right.origin,'Sağ alt');assert(!right.close);assert.deepEqual(right.cuts,[197,16,192,20,105]);
 assert.equal(right.cuts.reduce((a,b)=>a+b,0),530);
 assert(right.detail.find(q=>q.labels.includes('197 cm')&&q.labels.includes('213 cm')));
 const left=await manual([a1,a2].map(p=>({...p,dir:'left',x:125})));
 assert.equal(left.origin,'Sol alt');assert(!left.close);assert.deepEqual(left.cuts,right.cuts);
 const upper=await manual([{...a1,dir:'top',len:115}]);
 assert.equal(upper.origin,'Sol üst');
 const lower=await manual([{...a1,dir:'bottom',len:415}]);
 assert.equal(lower.origin,'Sol alt');
 await run('w=>w.Studio.edit(()=>{w.G.foundation.plumbing.reservations.manual='+JSON.stringify([a1,{...a2,x:410,y:255,len:40}])+'})');await open();const separated=await sheet();await click('#fdCancel');assert.equal(separated.length,2);assert.equal(separated[0].origin,'Sağ alt');const mixed=separated[1];
 assert(!mixed.origin&&mixed.coords==='Sol alt');assert(mixed.body.includes('O noktasından'));
 // A second drain within the same channel may be slightly off axis.
 await run(w=>w.Studio.edit(()=>{
  w.G.foundation.plumbing.reservations.manual=[];
  w.G.foundation.plumbing.reservations.linked=['wc1','sh1','ba1'].map((id,i)=>({id,kind:['prefWallWC','shower','prefPedestal'][i],dir:'right',dx:0,dy:0}));
  w.G.fixtures=w.G.foundation.plumbing.reservations.linked.map(({id,kind},i)=>({id,kind,w:39,d:39,x:[515,530,447][i],y:[95,300,295][i],angle:0,mirror:false}));
 }));
 await open();const joined=(await sheet())[0];
 assert.equal(joined.close,'right');assert.equal(joined.detail.length,2);
 assert.equal(joined.drains.length,3);assert.equal(new Set(joined.drains).size,3);
 assert(joined.body.includes('5 cm yukarıda'));
 await click('#fdCancel');
 // Two closed rooms. Moving a product may not carry it through the partition.
 await run(w=>{
  const d=w.Studio.state();
  const v=[[0,0],[300,0],[600,0],[600,480],[300,480],[0,480]];
  d.n=v.map(([x,y],i)=>({id:'n'+i,x,y}));
  d.s=v.map((_,i)=>({id:'s'+i,n1:'n'+i,n2:'n'+((i+1)%6),k:10,elemanlar:[],kSabit:true,dis:true,pfSnap:true}));
  d.s.push({id:'split',n1:'n1',n2:'n4',k:10,elemanlar:[],kSabit:true,dis:false});
  d.foundation=null;
  d.fixtures=[{id:'a',kind:'shower',w:90,d:90,x:150,y:180.25,angle:0,mirror:false},{id:'b',kind:'prefPedestal',w:45,d:39,x:400,y:190,angle:0,mirror:false}];
  w.Studio.loadProject(d)
 });
 await open();a=await data();assert(!a[0].network&&!a[1].network);
 await click('#rvLock');await move(150,180,405,180);
 a=await data();near(a[0].f.y,180.25);near(a[0].f.x,250);
 await L('#rvX').fill('480');await click('#rvMove');near((await data())[0].f.x,250);
 await click('#fdCancel');
 // Two bathrooms on opposite corners, with a separate kitchen and outlets on four edges.
 await run(w=>{
  const d=w.Studio.state(),v=[[0,0],[320,0],[640,0],[960,0],[960,700],[640,700],[320,700],[0,700]];
  d.n=v.map(([x,y],i)=>({id:'n'+i,x,y}));
  d.s=v.map((_,i)=>({id:'s'+i,n1:'n'+i,n2:'n'+((i+1)%8),k:10,elemanlar:[],kSabit:true,dis:true,pfSnap:true}));
  for(const [a,b] of [[1,6],[2,5]])d.s.push({id:'split'+a,n1:'n'+a,n2:'n'+b,k:10,elemanlar:[],kSabit:true,dis:false});
  const config=[['prefWallWC',55,180,'left'],['shower',72,65,'top'],['prefPedestal',169,86,'top'],
    ['prefWallWC',892,489,'right'],['shower',888,615,'right'],['prefPedestal',771,579,'right'],['sink',496,650,'bottom']];
  d.fixtures=config.map(([kind,x,y],i)=>({kind,x,y,id:'mix'+i,w:kind==='shower'?90:46,d:kind==='shower'?90:46,angle:0,mirror:false}));
  d.foundation=null;w.Studio.loadProject(d)
 });
 await open();await click('#fdApply');await wait();
 await run(w=>w.Studio.edit(()=>{
  w.G.foundation.plumbing.reservations={manual:[],linked:w.G.fixtures.map(({id,kind},i)=>({id,kind,dir:['left','top','top','right','right','right','bottom'][i],dx:0,dy:0}))}
 }));
 await open();
 const mix=await data(),corners=await sheet();
 assert.equal(mix.length,7);
 assert(mix[1].network&&mix[4].network&&mix[1].network.key!==mix[4].network.key);
 assert.equal(mix[1].network.key,mix[2].network.key);assert.equal(mix[4].network.key,mix[5].network.key);
 for(const i of [0,3,6])assert(!mix[i].network);
 assert.equal(corners.length,4);
 assert.equal(new Set(corners.flatMap(s=>s.detail.map(t=>t.code))).size,5);
 for(const [side,zero,total] of [['left','Sol alt',750],['top','Sol üst',1010],['right','Sağ alt',750],['bottom','Sol alt',1010]]){
  const p=corners.find(s=>s.sides.includes(side));
  assert(p&&p.sides.every(x=>x===side),side);
  assert.equal(p.origin,zero);assert(p.body.includes('0 cm'));assert(!p.body.includes('NaN'));
  assert.equal(p.cuts.reduce((n,x)=>n+x,0),total);
 }
 await click('#fdCancel');

 await open();

 // Layout per real room. Mix modes on two facades, leave the kitchen independent.
 const mode=kind=>click('[data-bath-mode="'+kind+'"]');
 const qty=rows=>new Set(rows.filter(r=>!r.skip&&r.len).map(r=>r.network?.key||r.key)).size;
 const gap=async n=>{await L('#rvGap').fill(String(n));await L('#rvGap').press('Enter');await wait(310)};
 const area=async id=>L('#rvArea').selectOption('b:'+id);
 const savedMix=await run(w=>w.Studio.state());
 const leftId=mix[0].bath.id,rightId=mix[3].bath.id;
 assert.notEqual(leftId,rightId);assert(!mix[6].bath);assert.equal(qty(mix),5);
 const kt=JSON.stringify(mix[6]);
 await area(leftId);await mode('one');a=await data();
 assert.equal(a[0].network.pts.length,3);assert.equal(a[0].side,'left');assert.equal(a[3].bath.mode,'base');assert.equal(qty(a),4);
 assert.equal(JSON.stringify(a[6]),kt);
 await area(rightId);await mode('pair');await gap(12);a=await data();
 assert.equal(a[3].bath.gap,12);assert(!a[3].bath.issue,a[3].bath.issue);
 near(Math.abs(a[4].end.y-a[3].end.y),29.5);
 assert.equal(qty(a),4);assert.equal(a[0].bath.mode,'one');
 const two=await sheet();
 assert(two.some(s=>s.body.includes('net 12 cm')));assert(two.every(s=>!s.body.includes('NaN')));
 assert(two.some(s=>s.sides.filter(dir=>dir==='right').length===2));

 // The user grabs the hatched line, including where a locked fixture sits behind it.
 const fixed=rows=>rows.map(q=>[q.f.x,q.f.y,q.p.x,q.p.y,q.end.x,q.end.y,q.side,q.en]);
 const anchors=fixed(a);
 const handle=(r,part='run')=>r.route.handles.find(h=>h.part===part);
 const grab=async(h,delta)=>{
  const s=(h.lo+h.hi)/2;
  if(h.axis==='x')await move(h.c,s,h.c+delta,s);
  else await move(s,h.c,s,h.c+delta)
 };
 const line=async()=>{const rows=await data();assert.deepEqual(fixed(rows),anchors);
   assert.equal(JSON.stringify(rows[6]),kt);assert.deepEqual(rows[0],untouched);return rows[4]};
 const untouched=a[0];
 const measure=(r,name,expected)=>{
  const h=handle(r,name);
  assert(h.set&&r.network.editedLine,JSON.stringify(r.route));
  near(Math.abs(h.c-h.faces[h.dir])-h.half,expected);near(h.gap,expected);
  // Flood-fill the rectangular pieces from the fixed outlet into all drains.
  const boxes=[r.box,...r.network.legs.map(l=>l.box)],connected=new Set([boxes[0]]);
  const touch=(u,v)=>Math.min(u.x+u.w,v.x+v.w)>=Math.max(u.x,v.x)-.001&&Math.min(u.y+u.h,v.y+v.h)>=Math.max(u.y,v.y)-.001;
  for(const b of connected)for(const q of boxes)if(touch(b,q))connected.add(q);
  assert.equal(connected.size,boxes.length);
  for(const {p} of r.network.pts)assert(boxes.some(q=>touch(q,{...p,w:0,h:0})))
 };
 // Grab a drain directly, without selecting a group first. The slab mouth
 // stays fixed even when the dot is the leading WC or independent kitchen sink.
 async function checkDot(i,dx,dy){
  const {p}=a[i];await move(p.x,p.y,p.x+dx,p.y+dy);
  const after=await data();
  for(const [j,q] of after.entries()){
   assert.deepEqual(q.f,a[j].f);assert.deepEqual(q.end,a[j].end);
   if(i!==j)assert.deepEqual(q.p,a[j].p)
  }
  near(after[i].p.x,p.x+dx);near(after[i].p.y,p.y+dy);
  await click('#fdUndo');assert.deepEqual(fixed(await data()),anchors)
 }
 await checkDot(3,4,-6);
 await checkDot(5,3,6);
 await grab(handle(a[3]),-13);let wcMoved=(await data())[3];
 assert.deepEqual(fixed(await data()),anchors);assert(wcMoved.route.adjusted);
 await click('#fdUndo');
 const elbow=handle(a[4],'turn');
 await move(elbow.c+3,a[4].end.y,elbow.c-4,a[4].end.y);
 assert(handle(await line(),'turn').set);await click('#fdUndo');
 await L('#rvArea').selectOption('kitchen');await wait();
 await checkDot(6,-5,3);
 await grab(handle(a[6]),-12);
 const kitchenMoved=await data();assert.deepEqual(fixed(kitchenMoved),anchors);assert(kitchenMoved[6].route.adjusted);
 await click('#fdUndo');
 await area(leftId);await wait();
 await grab(handle(a[0],'head'),10);
 const combined=await data();assert.deepEqual(fixed(combined),anchors);assert(handle(combined[0],'head').set);
 await click('#fdUndo');await area(rightId);await wait();

 await grab(handle(a[4]),11);let moved=await line();
 measure(moved,'run',handle(a[4]).gap-11);
 await click('#rvAgainst');moved=await line();measure(moved,'run',0);
 await L('#rvDistance').fill('6');await L('#rvDistance').press('Enter');await wait();
 moved=await line();measure(moved,'run',6);verifyFaces(await sheet(),'B05','y',699,15,36);
 await L('#rvDistance').fill('9999');await click('#rvPlace');measure(await line(),'run',6);
 assert.equal(await L('#rvDistance').inputValue(),'6');
 await L('#rvDistance').fill('9');await click('#rvPlace');moved=await line();measure(moved,'run',9);
 await grab(handle(moved,'turn'),-8);moved=await line();measure(moved,'run',9);assert(handle(moved,'turn').set);
 await click('#rvAgainst');moved=await line();measure(moved,'turn',0);measure(moved,'run',9);
 const tracks=await sheet();assert(tracks.some(s=>s.body.includes('Alt duvar · net 9 cm')));
 // The two return legs in the same opening need their own setting-out dimensions.
 function verifyFaces(pages,code,axis,first,en,last,arrows=false){
  const matches=pages.flatMap(s=>s.spans).filter(b=>b.code.split('+').includes(code));
  assert.equal(matches.length,1,JSON.stringify(matches));const b=matches[0];assert.equal(b.axis,axis);
  assert.deepEqual(b.labels.slice(1),[(axis==='y'?'Üstten ':'Soldan ')+first+' cm','En '+en+' cm',(axis==='y'?'Alttan ':'Sağdan ')+last+' cm']);
  assert.equal(first+en+last,axis==='y'?750:1010);
  if(arrows)for(const d of [first,last])assert(b.arrows?.includes(d+' cm'),JSON.stringify(b))
 }
 verifyFaces(tracks,'B02','y',82,15,653);
 verifyFaces(tracks,'B03','y',103,15,632);
 verifyFaces(tracks,'B05','y',696,15,39,true);
 assert(tracks.flatMap(q=>q.spans).every(s=>!s.code.includes('B01')));

 await click('#fdUndo');assert(handle(await line(),'turn').gap>0);
 await click('#fdRedo');measure(await line(),'turn',0);
 await click('#fdCancel');await open();await area(leftId);await mode('one');await area(rightId);await mode('pair');await gap(12);
 assert.deepEqual(fixed(await data()),anchors);assert(!(await line()).route.adjusted);
 await grab(handle(a[4]),11);await click('#rvAgainst');measure(await line(),'run',0);
 // Only the yellow dot gesture moves a fixture's drain, never its body or outlet.
 const beforeDots=await data();
 await move(888,615,892,624);
 const dots=await data();
 near(dots[4].p.x,892);near(dots[4].p.y,624);
 for(const [i,r] of dots.entries()){
  assert.deepEqual(r.f,beforeDots[i].f);assert.deepEqual(r.end,beforeDots[i].end);
  if(i!==4)assert.deepEqual(r.p,beforeDots[i].p)
 }
 measure(dots[4],'run',0);
 await move(892,624,892,700);
 assert.deepEqual(fixed(await data()),fixed(dots));
 await move(892,624,888,615);measure(await line(),'run',0);
 await click('#rvAutoTrack');assert(!(await line()).route.adjusted);
 await grab(handle(a[4]),11);await click('#rvAgainst');measure(await line(),'run',0);



 await L('#rvChoose').selectOption('f:mix4');await click('#rvLock');
 const beforeMove=a[4].p.y;
 await move(888,615,877,595);
 a=await data();assert(a[4].p.y<beforeMove-12);near(a[4].network.pts[0].p.y,a[4].p.y);
 near(Math.abs(a[4].end.y-a[3].end.y),29.5);assert.equal(JSON.stringify(a[6]),kt);
 await click('#fdUndo');near((await data())[4].p.y,beforeMove);
 await click('#fdRedo');a=await data();assert(a[4].p.y<beforeMove-12);
 await click('#fdApply');await wait();
 const saved=await run(w=>w.Studio.state());assert.equal(saved.foundation.plumbing.reservations.baths.length,2);
 measure(a[4],'run',0);assert.equal(saved.foundation.plumbing.reservations.tracks.length,1);
 near(saved.fixtures.find(f=>f.id==='mix4').y,a[4].p.y);
 await run(w=>w.Studio.loadProject(JSON.parse(JSON.stringify(w.Studio.state()))));await open();
 a=await data();assert.equal(a[0].bath.mode,'one');assert.equal(a[3].bath.mode,'pair');near(a[3].bath.gap,12);measure(a[4],'run',0);
 await area(rightId);await gap(1);await click('#rvAll');a=await data();assert.equal(qty(a),5);
 for(const id of [0,3]){near(a[id].bath.gap,1);near(Math.abs(a[id].end.y-a[id+1].end.y),18.5)}
 await gap(40);await click('#rvAll');a=await data();for(const id of [0,3])near(Math.abs(a[id].end.y-a[id+1].end.y),57.5);
 await mode('one');await click('#rvAll');a=await data();assert.equal(qty(a),3);
 assert.equal(JSON.stringify(a[6]),kt);
 // Changing the mouth cannot overwrite the narrower branch. Keep inconsistent depths unconfirmed.
 await area(rightId);
 await advanced();await L('#rvWidth').fill('24');await click('#rvSave');a=await data();
 near(a[3].en,24);near(a[3].network.branchEn,15);
 await advanced();await L('#rvBranchWidth').fill('17');await click('#rvSave');
 await mode('pair');a=await data();near(a[3].en,24);near(a[4].en,17);
 await L('#rvChoose').selectOption('f:mix3');await advanced();await L('#rvDepth').fill('12');await click('#rvSave');
 await L('#rvChoose').selectOption('f:mix4');await advanced();await L('#rvDepth').fill('18');await click('#rvSave');
 await mode('one');a=await data();
 for(const i of [3,4,5]){assert.equal(a[i].depth,null);assert(a[i].warn.some(m=>m.includes('derinlikleri farklı')))}
 assert((await sheet()).some(p=>p.body.includes('Derinlik teyitsiz')));
 await advanced();await L('#rvSide').selectOption('left');await click('#rvSave');
 a=await data();assert(a[3].bath.issue);assert(!a[3].network);assert.equal(a[3].side,'right');
 await advanced();await L('#rvSide').selectOption('right');await click('#rvSave');
 a=await data();assert(!a[3].bath.issue);assert.equal(a[3].network.pts.length,3);
 assert.equal(JSON.stringify(a[6]),kt);

 await L('#rvArea').selectOption('kitchen');assert.equal(await L('[data-bath-mode]').count(),0);
 await click('#fdCancel');await open();a=await data();assert.equal(a[3].bath.gap,12);assert.equal(qty(a),4);
 await click('#fdCancel');
 // Updating in the plan must rebuild the mouth, not replay old screen coordinates.
 await run(w=>w.Studio.edit(()=>{w.G.fixtures.find(f=>f.id==='mix3').y-=25}));
 await open();a=await data();measure(a[4],'run',0);near(a[3].end.y,464);near(a[4].end.y,493.5);assert.equal(a[0].side,'left');await click('#fdCancel');
 // Three isolated rooms. Top and bottom, another facade and a separate kitchen sink.
 await run(w=>{
  const d=w.Studio.state();
  d.foundation=null;
  d.fixtures=[['prefWallWC',102,67],['shower',187,150],['prefPedestal',221,55],
  ['prefWallWC',422,600],['shower',520,520],['prefPedestal',562,604],
  ['prefWallWC',885,201],['shower',865,314],['prefPedestal',740,314],['sink',473,84]].map(([kind,x,y],i)=>({kind,x,y,id:'room'+i,w:kind==='shower'?80:39,d:kind==='shower'?80:39,angle:0,mirror:false}));
  w.Studio.loadProject(d)
 });
 await open();a=await data();assert(a.every(r=>!r.bath||r.bath.mode==='base'));
 assert.equal(new Set(a.filter(r=>r.bath).map(r=>r.bath.id)).size,3);
 await mode('one');await click('#rvAll');a=await data();
 assert.equal(qty(a),4);assert.deepEqual([a[0].side,a[3].side,a[6].side],['top','bottom','right']);
 for(const i of [0,3,6]){
  assert(!a[i].bath.issue);assert.equal(a[i].network.pts.length,3);
  assert(a[i].network.pts.every(pt=>a.find(r=>r.key===pt.key).bath.id===a[i].bath.id))
 }
 await mode('pair');await click('#rvAll');a=await data();assert.equal(qty(a),7);
 for(const i of [0,3,6]){assert(!a[i].bath.issue,a[i].bath.issue);near(Math.hypot(a[i].end.x-a[i+1].end.x,a[i].end.y-a[i+1].end.y),27.5)}
 const tripleBath=await sheet();assert(tripleBath.every(q=>!q.body.includes('NaN')));
 assert.equal(tripleBath.flatMap(q=>q.drains).length,10);
 verifyFaces(tripleBath,'B02','x',225,15,770);
 verifyFaces(tripleBath,'B09','y',334,15,401,true);
 verifyFaces(tripleBath,'B08','y',351,15,384);
 verifyFaces(tripleBath,'B05','x',558,15,437,true);
 verifyFaces(tripleBath,'B06','x',580,15,415);

 await click('#fdApply');await wait();
 await run(w=>{
  const b=w.BuildingStudio.current();w.BuildingCore.add(b,{kind:'all',panel:'Karkaslı'});b.active=0;
  b.levels[1].plan.fixtures=structuredClone(b.levels[0].plan.fixtures);b.levels[1].plan.fixtures[0].x=133;
  w.Studio.loadProject(w.BuildingCore.pack(b))
 });
 await run(w=>w.BuildingStudio.activate(1));await wait();await open();a=await data();near(a[0].f.x,102);assert.equal(qty(a),7);
 await mode('one');await click('#fdApply');await wait();
 await run(w=>w.BuildingStudio.activate(1));await wait();near(await fx(),133);
 await run(w=>w.BuildingStudio.activate(0));await wait();await open();a=await data();assert.equal(qty(a),6);await click('#fdCancel');
 await run('w=>w.Studio.loadProject('+JSON.stringify(savedMix)+')');
 await open();a=await data();assert(!a[0].network);assert.equal(a[0].bath.mode,'base');
 await click('#fdCancel');


 // A close row and a corner where opposite edges must never share a tape zero.
 await run(w=>w.Studio.edit(()=>{
  w.G.fixtures=[];w.G.foundation.plumbing.reservations={manual:Array.from({length:8},(_,i)=>({id:'t'+i,en:12,dir:'top',len:95,x:28+i*55,y:70}))}
 }));
 await open();const dense=await sheet();assert.equal(dense.length,4);
 assert.equal(new Set(dense.flatMap(p=>p.detail.map(q=>q.code))).size,8);
 for(const p of dense){assert.equal(p.origin,'Sol üst');assert.equal(p.cuts.reduce((a,b)=>a+b,0),1010);assert.equal(p.cuts.length,5)}
 await click('#fdCancel');
 await run(w=>w.Studio.edit(()=>{
  w.G.foundation.plumbing.reservations={manual:[{id:'t',en:20,dir:'top',len:85,x:-12,y:60},{id:'l',en:15,dir:'left',len:75,x:50,y:82},{id:'b',en:15,dir:'bottom',len:75,x:964,y:650},{id:'r',en:20,dir:'right',len:75,x:910,y:618}]}
 }));
 await open();const ends=await sheet();assert.equal(ends.length,4);
 assert(ends.some(p=>p.chain.includes('3 cm20 cm987 cm')));assert.equal(new Set(ends.flatMap(p=>p.detail.map(q=>q.code))).size,4);
 for(const p of ends)assert.equal(p.cuts.reduce((a,b)=>a+b,0),['left','right'].includes(p.sides[0])?750:1010);
 await click('#fdCancel');

 // One shower and two basins. Each measured point must appear in its own readable location.
 await run(w=>w.Studio.edit(()=>{
  w.G.foundation.plumbing.reservations={manual:[]};
  w.G.fixtures=[['shower',877,610],['prefPedestal',754,580],['prefPedestal',820,580]].map(([kind,x,y],i)=>({id:'tri'+i,kind,x,y,w:42,d:43,angle:0,mirror:false}));
  w.G.foundation.plumbing.reservations.linked=w.G.fixtures.map(({id,kind})=>({id,kind,dir:'right',dx:0,dy:0}))
 }));
 await open();const triple=await sheet();
 assert.equal(triple.length,1);assert(!triple[0].body.includes('Aks farkı 0 cm'));assert.equal(triple[0].drains.length,3);
 assert.equal(triple[0].detail.length,2);assert.equal(triple[0].cuts.length,3);
 const lengths=triple[0].detail.flatMap(q=>q.labels.filter(t=>t.includes('içeri')));
 assert.equal(new Set(lengths).size,3);
 for(const len of [108,231,165])assert(lengths.some(t=>t.includes(len+' cm')));
 await click('#fdCancel');

 assert.deepEqual(errors,[]);console.log('361 OK · inner branch side clearances, line drag, fixed drains and mouth, wall snap, exact clearance, undo and persistence, per-room outlets, mixed settings, gap, kitchen, multi-storey, setting out, tape corners, face chains, embedded drains, mixed coordinates, fixtures, mirrored outlet, lock, drag, cancel, manual branches, dimensions, undo, redo, persistence, two floors, gross volume, centimetres, four edge origins, two wet rooms, branches and dense outlets');
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
