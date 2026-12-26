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
 const url=pathToFileURL(path.join(__dirname,'../taslaklar/odak-atolyesi/prefabrik-355.html')).href;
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

  d.e=[];d.fixtures=[['prefWallWC',36,54,520,72,90],['shower',90,90,510,182,90],['prefPedestal',45,39,355,315,0],['sink',46,46,94,330,0]].map(([kind,w,d,x,y,angle],i)=>({kind,w,d,x,y,angle,mirror:i===1,id:'fx'+i}));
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
    detail:[...page.querySelectorAll('[data-opening]')].map(t=>({code:t.dataset.opening,labels:[...t.querySelectorAll('text')].map(a=>a.textContent)}))}))
 });
 const fx=()=>run(w=>w.G.fixtures[0].x);
 await open();
 let a=await data();assert.equal(a.length,4);
 const first=await sheet();assert.equal(first.length,1);assert.equal(first[0].detail.length,4);
 assert(first[0].body.includes('Ç1   838,69')&&first[0].body.includes('Ç2   838,69'));
 const b=first[0].detail[0].labels;
 for(const v of ['Üst kenar · soldan','535','545','555','97  içeri'])assert(b.includes(v),v+' missing '+b);
 near(a[1].p.x,487.5);near(a[1].p.y,159.5);near(a[0].end.y,-25);
 assert.equal(await L('#rvLock').innerText(),'Kilidi aç');
 await move(520,72,470,72);near((await data())[0].p.x,520);
 await click('#rvLock');await move(520,72,470,72);near((await data())[0].p.x,470,3);near(await fx(),520);
 await click('#fdUndo');near((await data())[0].p.x,520);await click('#fdRedo');near((await data())[0].p.x,470,3);
 await click('#fdCancel');near(await fx(),520);
 await open();await click('#rvLock');await L('#rvX').fill('495');await click('#rvMove');near(await fx(),520);near((await data())[0].f.x,470);
 await L('#rvWidth').fill('18,5');await L('#rvSide').selectOption('right');await L('#rvDepth').fill('12');await click('#rvSave');
 a=await data();near(a[0].en,18.5);near(a[0].len,155);near(a[0].depth,12);near(a[0].box.y,62.75);
 const changed=(await sheet())[0].detail[0].labels;
 for(const v of ['Sağ kenar · alttan','423,75','433','442,25','155  içeri'])assert(changed.includes(v),v+' missing '+changed);
 await click('#rvDraw');await L('#rvPen').fill('16');await L('#rvPen').blur();
 await page.mouse.click(...await pt(100,225));await page.mouse.click(...await pt(300,225));
 a=await data();assert.equal(a.length,5);near(a[4].en,16);near(a[4].len,200,4);
 await click('#rvContinue');await page.mouse.click(...await pt(300,390));assert.equal((await data()).length,6);
 await L('#rvLen').fill('120');await click('#rvSave');near((await data())[5].len,120);
 assert(await run(w=>w.FoundationUI.waterHtml().includes('Tesisat boşluk planı')));
 const batch=await sheet();
 assert.equal(batch.length,2);assert.deepEqual(batch.map(a=>a.detail.length),[4,2]);
 assert.equal(new Set(batch.flatMap(p=>p.detail.map(q=>q.code))).size,6);
 assert(batch[1].detail[0].labels.includes('O noktasından'));
 assert(batch.every(a=>a.body.includes('Ç2   838,69')&&!/NaN|undefined/.test(a.body)));
 await click('#fdApply');await wait();near(await fx(),470);
 assert.equal(await run(w=>w.G.foundation.plumbing.reservations.manual.length),2);
 await click('#undoBtn');await wait();near(await fx(),520);await click('#redoBtn');await wait();near(await fx(),470);
 await run(w=>w.Studio.loadProject(w.Studio.state()));
 await open();a=await data();near(a[0].en,18.5);assert.equal(a.length,6);near(a[5].len,120);assert.equal(await L('#rvLock').innerText(),'Kilidi aç');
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
 a=await data();near(a[0].en,13.35);near(a[0].depth,350);assert(a[0].warn.some(s=>s.includes('beton yüksekliği')));
 await click('[data-wtab="Noktalar"]');await L('#wpChoose').selectOption('N02');await L('#wmethod').selectOption('Cep');
 let point=await run(w=>w.FoundationUI.waterModel().points[1]);near(point.x,487.5);near(point.y,159.5);await click('#fdCancel');
 await run(w=>w.Studio.edit(()=>{w.G.fixtures[0].locked=true;w.G.fixtures.splice(1,1)}));await open();
 assert(await L('#rvLock').isDisabled());a=await data();assert.equal(a[1].code,'B03');assert.equal(a[3].code,'B05');
 await click('#rvDraw');await page.mouse.click(...await pt(-65,125));await page.mouse.click(...await pt(-65,260));assert.equal((await data()).length,5);
 await click('#rvDraw');await L('#rvChoose').selectOption('f:fx2');await click('#rvLock');
 await L('#rvX').fill('1');await click('#rvMove');near((await data())[1].f.x,355);
 await L('#rvX').fill('450');await L('#rvY').fill('433');await click('#rvMove');assert((await data())[1].warn.some(s=>s.includes('çakışması')));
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
 assert.deepEqual(errors,[]);console.log('355 OK · fixtures, mirrored outlet, lock, drag, cancel, manual branches, dimensions, undo, redo, persistence, two floors, gross volume');
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
