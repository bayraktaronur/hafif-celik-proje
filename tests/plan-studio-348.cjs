// Run with Node and Playwright. Set BROWSER_PATH to use a system Chromium build.
const {chromium} = require('playwright');
const {pathToFileURL} = require('node:url');
const path = require('node:path');
const assert = require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_PATH||undefined});
 try{
 const page=await browser.newPage({viewport:{width:1280,height:720}});
 page.setDefaultTimeout(5500);const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 const url=pathToFileURL(path.join(__dirname,'../taslaklar/odak-atolyesi/prefabrik-348.html')).href;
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
  const v=[[0,0],[637.5,0],[637.5,690.25],[0,690.25]];
  d.n=v.map(([x,y],i)=>({id:'n'+i,x,y}));
  d.s=v.map((_,i)=>({id:'s'+i,n1:'n'+i,n2:'n'+((i+1)%4),k:10,elemanlar:[],kSabit:true,dis:true,pfSnap:true}));
  d.e=[];w.Studio.loadProject(d);
  const {run:r,item:it}=w.pfRunOf(w.getSeg('s2'));
  const bays=r.slots.filter(p=>Math.abs(p.w-125.5)<.001);
  const t=(p,width)=>((it.rev?it.L-(p.a+p.b)/2:(p.a+p.b)/2)-width/2)/it.L;
  d.e=[{id:'w1',tip_:'pencere',segId:'s2',t:t(bays[1],120),en:120,yuk:120,ad:'P4',catalogId:'p4',kapiYon:'ic',penTip:'tek-kanat',windowHand:'sag',hand:'sol'},
       {id:'w2',tip_:'pencere',segId:'s2',t:t(bays[2],120),en:120,yuk:120,ad:'P4',catalogId:'p4',kapiYon:'ic',penTip:'tek-kanat',windowHand:'sag',hand:'sol'},
       {id:'d1',tip_:'kapi',segId:'s2',t:t(bays.at(-1),90),en:90,yuk:205,ad:'Sol çelik kapı',kapiYon:'ic',yan:1,mentese:'a',kapiTip:'dis',catalogId:'steel-sol',hand:'sol'}];
  w.Studio.loadProject(d);w.Studio.fit();
 });
 await page.waitForTimeout(400);
 const at=async(x,y)=>{
  const b=await L('#cv').boundingBox(),p=await run('w=>w.toCv('+x+','+y+')');
  return [b.x+p.x,b.y+p.y];
 };
 const right=async(x,y)=>{await page.mouse.click(...await at(x,y),{button:'right'});await page.waitForTimeout(220)};
 const state=()=>run(w=>w.G.elemanlar.map(o=>[o.id,o.en,o.yuk,637.5*(1-o.t)-o.en/2,o.catalogId,o.mentese||null,o.windowHand||null,w.PanelProduction.sill(o)]));
 const [win,second,door]=await state(),menu=L('#openingActions'),form=L('#atLink .oe-size');
 const submit=async(a,b)=>{
  await form.locator('[name=widthCm]').fill(a);await form.locator('[name=heightCm]').fill(b);
  await form.locator('[type=submit]').click();await page.waitForTimeout(230);
 };
 const selected=()=>run(w=>[w.G.seciliTip,w.G.secili?.id]);
 const wait=()=>page.waitForTimeout(245);
 const card=()=>L('#atRow').innerText();
 const ref=()=>L('#atRow .at-reference').innerText();
 const current=()=>L('#atItems [aria-pressed=true]').innerText();
 const button=sel=>'#atModes [data-at='+sel+']';
 const start=await state();
 await right(second[3],690.25);
 assert.deepEqual(await selected(),['eleman','w2']);
 await page.keyboard.press('Escape');await wait();
 if(!await L('#atLink .at-source').isVisible()){await right(second[3],690.25);await menu.getByText('Ölçüyü düzenle').click();}
 const source=L('#atLink [data-at=related]');
 assert((await source.boundingBox()).y<645);
 await source.click();await wait();
 assert.match(await ref(),/w2/);assert.match(await card(),/2 konum/);
 assert.match(await card(),/Ürün ölçüsü eksik/);
 assert.equal(await L('#atMarks [data-current=yes]').count(),1);
 assert.match(await current(),/2 adet/);
 assert.equal(await L('#atRelated option').count(),2);
 await L('#atRelated').selectOption({index:0});await wait();
 assert.match(await current(),/Pencereli panel/);
 assert.match(await card(),/Kesim boşluğunu doğrulayın/);
 assert.match(await ref(),/w2/);
 await click(button('install'));await wait();
 assert.equal(await L('[data-at=roofDocs]').count(),0);
 assert.deepEqual(await L('#atMarks text').allTextContents(),['w1','w2']);
 assert.match(await current(),/Pencereli panel/);
 await L('#atSearch').fill('Pencereli');await wait();
 await click('#atRow [data-at=sheet]');
 const sheet=L('#atSheet iframe').contentFrame().locator('body');
 assert.match(await sheet.innerText(),/w2/);
 assert.match(await sheet.innerText(),/2 adet/);
 await L('#atSheet').getByText('Kapat',{exact:true}).click();
 await click('#atRow [data-at=step3d]');await wait();
 assert.equal(await L(button('install')).getAttribute('aria-pressed'),'true');
 assert.equal(await L(button('tour')).getAttribute('aria-pressed'),'false');
 await click('[data-at=endTour]');await wait();
 assert.equal(await L('#atSearch').inputValue(),'Pencereli');
 assert.match(await ref(),/w2/);assert.match(await current(),/Pencereli panel/);
 await click('#atRow .at-reference button');await wait();
 assert.deepEqual(await selected(),['eleman','w2']);
 assert.deepEqual(await state(),start);
 await submit('120','180');
 assert.equal((await state())[1][2],180);assert.deepEqual((await state())[0],win);
 await click('#atLink [data-at=relatedInstall]');await wait();
 assert.match(await current(),/1800 mm/);assert.match(await card(),/1 konum/);
 await click('#atWork [data-at=joints]');await wait();
 assert.equal(await L('#atGroup').inputValue(),'Birleşim');
 await click(button('plan'));await wait();
 await click(button('model'));await wait();
 await run(w=>w.RoofStudio.setCamera({yaw:0,pitch:16,projection:'parallel',zoom:1,panX:0,panY:0}));
 await wait();
 const p=await run('w=>w.PSMeasure.scenePoint({x:'+door[3]+',y:695.25,z:135})');
 const b=await L('#roofCanvas').boundingBox();
 await page.mouse.click(p.x+b.x,p.y+b.y,{button:'right'});await wait();
 assert.match(await run(w=>w.ModelInspector.selectedKey),/opening\/d1$/);
 await click('#modelInspector [data-at=related]');await wait();
 assert.match(await ref(),/d1/);assert.match(await current(),/kapı/i);
 await click('#atRow .at-reference button');await wait();
 assert.deepEqual(await selected(),['eleman','d1']);
 await click(button('list'));await wait();
 await L('#atSearch').fill('Dolu stok');await wait();
 assert.match(await card(),/Stok/);assert.match(await card(),/testere payı/);
 await click(button('plan'));await wait();
 await run(w=>{w.ViewFilters.set({outerDims:true,architecturalDims:false,chains:true,innerDims:true});});
 await click('#atHistory [data-at=preset]');await click('#atPopup [data-at=saved]');await wait();
 const layers=()=>run(w=>{const v=w.ViewFilters.current();return [v.outerDims,v.architecturalDims,v.chains,v.innerDims]});
 const prior=await layers();
 await click('[data-at="layer:outerDims"]');await wait();
 assert.deepEqual(await layers(),[false,false,false,false]);
 await click('[data-at="layer:outerDims"]');await wait();
 assert.deepEqual(await layers(),prior);
 assert.deepEqual(await run(w=>{
  const M=w.AtelierMap,amount=(r)=>M.amount(r,{base:4,spare:1},String);
  const a=M.origin({building:{active:0,levels:[{id:'z'}]}},'eleman','w2');
  const row={floor:'z',refs:[{opening:{id:'w2'}}]};
  return [M.linked(row,a),M.linked({...row,floor:'u'},a),
   amount({unit:'m',qty:4.5}).total,amount({unit:'adet',qty:5,stale:true}).total,
   amount({group:'Saha işi'}).total,amount({group:'Alıcı'}).total,
   amount({qty:5,unit:'adet',packing:[]}).stock];
 }),[true,false,'4.5 m','Teyit gerekli','Sevk dışı','Alıcıya ait','4 adet']);
 await run(w=>{
  const b=w.BuildingStudio.current();b.levels[0].panel='Pres';
  w.BuildingCore.add(b,{kind:'all',panel:'Karkaslı'});b.active=0;
  w.Studio.loadProject(w.BuildingCore.pack(b));
 });
 await wait();
 await click(button('list'));await wait();
 const chassis=await run(w=>w.PlanAtelier.materials().rows.map((o,i)=>[i,o.r.group,o.key,o.marks[0]?.id]).filter(r=>r[1]==='Şase'&&r[3]));
 assert(chassis.length>=2);
 assert.equal(new Set(chassis.map(r=>r[2])).size,chassis.length);
 const last=chassis.at(-1)[0];
 assert(await run('w=>{const d=w.PlanAtelier.materials(),o=d.rows['+last+'];return !!o.r.partCode&&o.marks[0].label===o.r.partCode&&w.AtelierTour.sheetDoc(o,d).includes("<td>"+o.r.partCode+"</td>")}'));
 await click('#atItems [data-row="'+last+'"]');await click(button('install'));await wait();
 assert.equal(await L('#atItems [aria-pressed=true]').getAttribute('data-row'),String(last));
 for(const level of [0,1]){
  await click(button('plan'));await run('w=>w.BuildingStudio.activate('+level+')');await wait();
  await click(button('list'));await L('#atSearch').fill('Dolu stok');await wait();
  assert.match(await card(),/testere payı/);
  const check=await run(w=>{
   const d=w.PlanAtelier.materials(),floor=w.G.building.levels[w.G.building.active].id;
   const row=d.rows.find(o=>o.r.name.includes('Dolu stok'));
   const opening=d.rows.find(o=>o.marks.some(m=>m.openingId==='w2'));
   return [opening.floor===floor,opening.r.ids.some(k=>k.startsWith(floor+'/')),w.AtelierTour.sheetDoc(row,d).includes('Stok <b>')];
  });
  assert.deepEqual(check,[true,true,true]);
 }
 assert.deepEqual(errors,[]);
 console.log('348 OK. Same-type instances, source panel, sheet, assembly, model, resize, stock, units and level scope.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
