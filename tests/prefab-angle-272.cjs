// Standalone Plan Studio, no private input files. Pass the desired HTML entry point as argv[2].
const path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
let pw;
try{pw=require('playwright')}catch{pw=require(path.resolve(path.dirname(process.execPath),'../node_modules/playwright'))}
(async()=>{
 const browser=await pw.chromium.launch({headless:true,args:['--disable-webgl','--disable-background-networking'],executablePath:process.env.EDGE_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
 try{
  const page=await browser.newPage(),errors=[];
  page.setDefaultTimeout(8000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.route(/^https?:/,r=>r.abort());
  await page.goto(pathToFileURL(path.resolve(process.argv[2]||'taslaklar/odak-atolyesi/prefabrik-272.html')).href);
  await page.waitForFunction(()=>window.LoadingCore&&window.LoadingList&&window.Studio);
  const rows=()=>page.evaluate(()=>LoadingList.calculate().rows);
  const snap=()=>page.evaluate(()=>JSON.parse(Studio.snapshot()));
  const open=()=>page.evaluate(()=>LoadingList.open());
  const reload=async doc=>{
   await page.click('#loadClose');
   await page.evaluate(d=>Studio.openDocument(d),doc);
   await open();
  };
  const status=async s=>assert.equal(await page.getAttribute('#loadAngles','data-state'),s);
  const save=async n=>{await page.fill('#angleQty',String(n));await page.click('#angleSave')};
  const baseline=await rows(),original=await snap();
  assert(!baseline.some(r=>r.angleKind));
  await open();await status('pending');
  await page.click('#angleSkip');await status('none');assert.deepEqual(await rows(),baseline);
  await reload(await snap());await status('none');
  await page.click('#angleAdd');assert.equal(await page.inputValue('#angleQty'),'');
  for(const n of [0,-1,1.5]){await save(n);assert(await page.isVisible('#angleForm'));assert.deepEqual(await rows(),baseline)}
  await save(3);await status('ordered');assert(!(await snap()).loading.noAngles);
  await page.click('#angleAdd');await save(3);assert(await page.isVisible('#angleError'));
  await page.selectOption('#angleKind','angle50');await save(6);
  await page.click('#angleAdd');await page.selectOption('#angleKind','sandwich25');await save(1);
  await page.click('#angleAdd');await page.selectOption('#angleKind','sandwich28');await save(2);
  await page.click('#angleAdd');await page.selectOption('#angleKind','custom');
  await page.fill('#angleSize','45 × 45 × 3050');await page.fill('#angleReason','Test');
  await save(5);await page.click('#loadRefresh');
  await page.locator('#angleRows button').first().click();await save(7);
  const updated=await snap(),list=await rows(),manual=list.filter(r=>r.angleKind);
  assert.deepEqual(list.filter(r=>!r.angleKind),baseline);
  assert.deepEqual(manual.map(r=>[r.size,r.qty]),[['30 × 30 × 2500 mm',7],['50 × 50 × 2500 mm',6],['2500 mm',1],['2800 mm',2],['45 × 45 × 3050 mm',5]]);
  assert.equal(manual.at(-1).reason,'Test');
  assert(manual.every(r=>r.group==='Manuel'&&r.calculated===null));
  const ship=await page.evaluate(()=>LoadingList.calculate().rows.filter(r=>r.angleKind).map(LoadingCore.shipment));
  assert.deepEqual(ship.map(x=>x.base),manual.map(x=>x.qty));assert(ship.every(x=>x.spare===0));
  await reload(original);await status('pending');assert.deepEqual(await rows(),baseline);
  await reload(updated);await status('ordered');assert.deepEqual(await rows(),list);
  for(const item of manual){await page.locator('#angleRows button').first().click();await page.click('#angleDelete')}
  await status('pending');assert.deepEqual(await rows(),baseline);
  assert.deepEqual(errors,[]);console.log('PASS manual angle orders, shipment, presets, custom, validation, reload, edit and removal');
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
