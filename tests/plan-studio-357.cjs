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
 const url=pathToFileURL(path.join(__dirname,'../taslaklar/odak-atolyesi/prefabrik-357.html')).href;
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
 const wait=(ms=160)=>page.waitForTimeout(ms);
 const near=(a,b,tol=.002)=>assert(Math.abs(a-b)<tol,a+' != '+b);
 const open=async()=>{await run(w=>w.FoundationUI.open());await wait();await click('#fdWater');await wait()};
 const data=()=>run(w=>w.FoundationUI.waterModel().reservations);
 const pt=async(x,y)=>{const b=await L('#foundationCanvas').boundingBox(),s=await run('w=>w.FoundationUI.canvasPoint({x:'+x+',y:'+y+'})');return [s.x+b.x,s.y+b.y]};
 const move=async(x,y,X,Y)=>{await page.mouse.move(...await pt(x,y));await page.mouse.down();await page.mouse.move(...await pt(X,Y),{steps:6});await page.mouse.up();await wait()};
 const sheet=async()=>run(w=>{
  const doc=new DOMParser().parseFromString(w.FoundationUI.waterHtml(true),'text/html');
  return [...doc.querySelectorAll('.ws-page')].map(page=>({title:page.querySelector('text').textContent,body:page.textContent,chain:page.querySelector('[data-setout]').textContent,
    origin:page.querySelector('[data-tape-origin]')?.dataset.tapeOrigin,coords:page.querySelector('[data-coordinate-origin]')?.dataset.coordinateOrigin,
    cuts:[...page.querySelectorAll('[data-interval]')].map(t=>+t.textContent),
    close:page.querySelector('[data-edge-detail]')?.dataset.edgeDetail,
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
 await L('#rvChoose').selectOption('f:fx2');await L('#rvWidth').fill('18,7');await L('#rvDepth').fill('8,15');await click('#rvSave');
 a=await data();for(const i of [1,2]){near(a[i].en,19);near(a[i].depth,8)}
 near(a[0].en,20);near(a[3].en,15);
 assert((await L('.rv-stat').innerText()).includes('Ortak kol'));
 await click('#fdCancel');await open();
 a=await data();const first=await sheet();assert.equal(first.length,1);assert.equal(first[0].detail.length,3);
 assert(first[0].body.includes('Ç1   839')&&first[0].body.includes('Ç2   839'));
 const b=first[0].detail[0].labels;
 for(const v of ['Sol üst köşeden sağa','535','545','555','97  içeri'])assert(b.includes(v),v+' missing '+b);
 near(a[1].p.x,487.5);near(a[1].p.y,159.5);near(a[0].end.y,-25);
 assert.equal(await L('#rvLock').innerText(),'Kilidi aç');
 await move(520,72,470,72);near((await data())[0].p.x,520);
 await click('#rvLock');await move(520,72,470,72);near((await data())[0].p.x,470,3);near(await fx(),520);
 await click('#fdUndo');near((await data())[0].p.x,520);await click('#fdRedo');near((await data())[0].p.x,470,3);
 await click('#fdCancel');near(await fx(),520);
 await open();await click('#rvLock');await L('#rvX').fill('495');await click('#rvMove');near(await fx(),520);near((await data())[0].f.x,470);
 await L('#rvWidth').fill('18,5');await L('#rvSide').selectOption('right');await L('#rvDepth').fill('12');await click('#rvSave');
 a=await data();near(a[0].en,19);near(a[0].len,155);near(a[0].depth,12);near(a[0].box.y,62.5);
 const changed=(await sheet())[0].detail[0].labels;
 for(const v of ['Sağ alt köşeden yukarı','424','433','443','155  içeri'])assert(changed.includes(v),v+' missing '+changed);
 await click('#rvDraw');await L('#rvPen').fill('16');await L('#rvPen').blur();
 await page.mouse.click(...await pt(100,225));await page.mouse.click(...await pt(300,225));
 a=await data();assert.equal(a.length,5);near(a[4].en,16);near(a[4].len,200,4);
 await click('#rvContinue');await page.mouse.click(...await pt(300,390));assert.equal((await data()).length,6);
 await L('#rvLen').fill('120');await click('#rvSave');near((await data())[5].len,120);
 assert(await run(w=>w.FoundationUI.waterHtml().includes('Tesisat boşluk planı')));
 const batch=await sheet();
 assert.equal(batch.length,2);assert.deepEqual(batch.map(a=>a.detail.length),[3,2]);
 assert.equal(new Set(batch.flatMap(p=>p.detail.map(q=>q.code))).size,5);
 assert(batch[1].detail[0].labels.includes('O noktasından'));
 assert(batch.every(a=>a.body.includes('Ç2   839')&&!/NaN|undefined/.test(a.body)));
 await click('#fdApply');await wait();near(await fx(),470);
 assert.equal(await run(w=>w.G.foundation.plumbing.reservations.manual.length),2);
 await click('#undoBtn');await wait();near(await fx(),520);await click('#redoBtn');await wait();near(await fx(),470);
 await run(w=>w.Studio.loadProject(w.Studio.state()));
 await open();a=await data();near(a[0].en,19);assert.equal(a.length,6);near(a[5].len,120);assert.equal(await L('#rvLock').innerText(),'Kilidi aç');
 await click('#rvShow');assert((await data())[0].skip);await click('#rvClear');assert(!(await data())[0].skip);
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
 await run(w=>w.BuildingStudio.activate(1));await wait();near(await fx(),390);await open();near(await fx(),455);assert((await sheet())[0].detail[0].labels.includes('170  içeri'));
 await click('#rvLock');await L('#rvX').fill('450');await click('#rvMove');await click('#fdApply');await wait();near(await fx(),425);
 await run(w=>w.BuildingStudio.activate(1));await wait();near(await fx(),390);
 await run(w=>w.BuildingStudio.activate(0));await wait();near(await fx(),425);
 await open();
 await L('#rvWidth').fill('13,35');await L('#rvDepth').fill('350');await click('#fdApply');await open();
 a=await data();near(a[0].en,13);near(a[0].depth,350);assert(a[0].warn.some(s=>s.includes('beton yüksekliği')));
 await click('[data-wtab="Noktalar"]');await L('#wpChoose').selectOption('N02');await L('#wmethod').selectOption('Cep');
 let point=await run(w=>w.FoundationUI.waterModel().points[1]);near(point.x,487.5);near(point.y,159.5);await click('#fdCancel');
 await run(w=>w.Studio.edit(()=>{w.G.fixtures[0].locked=true;w.G.fixtures.splice(1,1)}));await open();
 assert(await L('#rvLock').isDisabled());a=await data();assert.equal(a[1].code,'B03');assert.equal(a[3].code,'B05');
 await click('#rvDraw');await page.mouse.click(...await pt(-65,125));await page.mouse.click(...await pt(-65,260));assert.equal((await data()).length,5);
 await click('#rvDraw');await L('#rvChoose').selectOption('f:fx2');await click('#rvLock');
 await L('#rvX').fill('1');await click('#rvMove');near((await data())[1].f.x,356);
 await L('#rvX').fill('450');await L('#rvY').fill('433');await click('#rvMove');near((await data())[1].f.x,356);
 await click('#fdCancel');
 await run(w=>w.Studio.edit(()=>{w.G.foundation.plumbing.reservations.manual=Array.from({length:8},(_,i)=>({id:'m'+i,en:12,dir:'top',len:100,x:30+i*55,y:75}))}));await open();
 const nine=await sheet();assert(nine[0].chain.length>38);assert.equal(new Set(nine.map(s=>s.chain)).size,1);assert.equal(nine.length,3);assert.deepEqual(nine.map(p=>p.detail.length),[4,4,3]);
 await click('#fdCancel');
 await run(w=>w.Studio.edit(()=>{w.G.fixtures=[];w.G.foundation.plumbing.reservations.manual=[{id:'cross',en:20,dir:'right',len:785,x:-60,y:90}]}));await open();
 const cross=(await sheet())[0];
 assert(cross.body.includes('Beton içinde 650'));assert(cross.body.includes('Boy 785'));assert(cross.body.includes('Sağ alttan 405 – 425'));assert(cross.body.includes('Sol alttan 405 – 425'));
 await click('#fdCancel');
 await run(w=>w.Studio.edit(()=>{w.G.foundation.plumbing.reservations.manual=Array.from({length:5},(_,i)=>({id:'arm'+i,en:20,dir:'right',len:225,x:400,y:100+i*15}))}));await open();
 const common=await sheet();assert.equal(common.length,2);assert.equal(common[0].chain,common[1].chain);
 for(const p of common){assert(p.body.includes('5 kol · ortak ağız 80'));assert(p.chain.includes('33580115'))}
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
 assert(right.detail.find(q=>q.labels.includes('197')&&q.labels.includes('213')));
 const left=await manual([a1,a2].map(p=>({...p,dir:'left',x:125})));
 assert.equal(left.origin,'Sol alt');assert(!left.close);assert.deepEqual(left.cuts,right.cuts);
 const upper=await manual([{...a1,dir:'top',len:115}]);
 assert.equal(upper.origin,'Sol üst');
 const lower=await manual([{...a1,dir:'bottom',len:415}]);
 assert.equal(lower.origin,'Sol alt');
 const mixed=await manual([a1,{...a2,x:410,y:255,len:40}]);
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
 assert.deepEqual(errors,[]);console.log('357 OK · setting out, tape corners, face chains, embedded drains, mixed coordinates, fixtures, mirrored outlet, lock, drag, cancel, manual branches, dimensions, undo, redo, persistence, two floors, gross volume');
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
