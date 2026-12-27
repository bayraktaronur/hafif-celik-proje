const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_PATH||undefined});
 try{
  const page=await browser.newPage({viewport:{width:1420,height:860}}),errors=[];
  page.on('pageerror',err=>errors.push(err.message));page.on('dialog',e=>e.accept());page.setDefaultTimeout(6500);
  await page.goto(pathToFileURL(path.join(__dirname,'../taslaklar/odak-atolyesi/prefabrik-373.html')).href);
  await page.click('#homeNew');await page.fill('#nameBox','Sınama');await page.click('#rename .primary');
  await page.waitForFunction(()=>document.querySelector('iframe.active')?.contentWindow?.Studio?.state()?.projectName==='Sınama');
  const f=await(await page.$('iframe.active')).contentFrame(),click=s=>f.locator(s).click(),data=()=>f.evaluate(()=>Studio.state());
  const fresh=await data();
  assert.deepEqual(await f.evaluate(()=>{
   const t=ProjectTools,ok=t.axes('0 0 380 0 10\n380 0 380 260 10\n380 260 0 260 10\n0 260 0 0 10\n145 0 145 115 6',true);
   const wall=Studio.state().s;
   let refused=false;try{t.axes('0 0 120 0 6',true)}catch{refused=true}
   return [ok,refused,wall.length,Studio.state().r.length,wall.filter(w=>w.k===6).length]
  }),[true,true,6,1,1]);
  await f.evaluate(s=>Studio.loadProject(s),fresh);
  await click('#command-tab-build');await click('#t-axes');await click('#ptExample');await click('#ptOk');
  const d=await data();assert.equal(d.s.length,4);assert.equal(d.r.length,1);
  await click('#command-tab-build');await click('#t-axes');await click('#pt368 [data-tab=panels]');
  assert.ok(await f.locator('#ptWidths').inputValue());await click('#ptOk');
  assert.equal(await f.locator('#pt368').isVisible(),false);
  await click('#command-tab-furnish');await click('#t-set');await f.locator('.ptRoom > select').first().selectOption('kitchen');await click('#ptOk');
  const done=await data();assert.equal(done.counters.length,1);assert.deepEqual(done.fixtures.map(v=>v.kind),['sink','hob']);
  await click('#command-tab-services');await click('#t-power');await click('#ptLights');await click('#ptLights');
  await f.selectOption('#ptKind','A');await f.locator('#ptPic svg').click({position:{x:150,y:150}});
  await f.selectOption('#ptKind','link');await click('#ptPic g:first-of-type');await click('#ptPic g:last-of-type');await click('#ptOk');
  const saved=await data();assert.equal(saved.electricPlan.points.length,2);assert.equal(saved.electricPlan.links.length,1);
  await f.evaluate(s=>Studio.loadProject(s),saved);assert.deepEqual((await data()).electricPlan,saved.electricPlan);
  assert.deepEqual(await f.evaluate(()=>{
   const t=ProjectTools;let bad=false;
   try{t.checkPower({points:[],links:[['bad','id']]})}catch{bad=true}
   const keep=t.preview([{index:0,type:'kitchen'}])[0].fixtures.length;
   const b=BuildingCore.unpack(Studio.state());BuildingCore.add(b,{kind:'shell',panel:'Pres'});
   return [bad,keep,!!b.levels[1].plan.electricPlan,psSeatEnd([0,125.5,126],126,'x'),psSeatEnd([0,125,125.5],125,'x'),psSeatEnd([0,125.5,136],136,'x')];
  }),[true,0,false,[0,126],[0,125],[0,125.5,136]]);
  await f.evaluate(s=>Studio.loadProject(s),d);await click('#command-tab-furnish');await click('#t-set');
  await f.locator('.ptRoom > select').first().selectOption('bath');await click('#ptOk');
  assert.equal((await data()).fixtures.length,3);
  await click('#atNavigation [data-at=foundation]');await click('#fdWater');
  assert.equal(await f.evaluate(()=>FoundationUI.waterModel().reservations.length),3);
  assert.deepEqual(errors,[]);console.log('373 OK · aks, pano, mutfak, banyo, elektrik, kayıt, kat, makas ve giderler');
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack.slice(0,1200));process.exitCode=1});
