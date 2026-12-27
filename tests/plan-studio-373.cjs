// PLAYWRIGHT · Offline test · PS_CATALOG optionally points to local sample folders.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('path'),fs=require('fs'),{pathToFileURL}=require('url');
const app=process.env.PS_APP||path.resolve(__dirname,'../taslaklar/odak-atolyesi/prefabrik-373.html'), catalog=process.env.PS_CATALOG;
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||undefined,headless:true});
 try{
 const test=async(num,fn,id)=>{
  if(process.argv[2]&&!process.argv.slice(2).includes(String(num)))return;
  if(id&&!catalog){console.log('SKIP',num,id,'PS_CATALOG');return;}
  const ctx=await browser.newContext({offline:true,viewport:{width:1440,height:900}}),p=await ctx.newPage(),errors=[],dialogs=[],wait=ms=>p.waitForTimeout(ms);
  p.setDefaultTimeout(4800);p.on('pageerror',e=>errors.push(e.message));p.on('dialog',async e=>{dialogs.push(e.message());if(p.confirmChange&&e.type()==='confirm')await e.accept();else await e.dismiss()});
  try{
   let file=id==='team'?(process.env.PS_TEAM||path.join(catalog,'../Plan-Studio-Katalog-373.html')):id?path.join(catalog,fs.readdirSync(catalog).find(i=>i.startsWith(id+'-')),id+'-Plan-Studio.html'):app;
   await p.goto(pathToFileURL(file).href,{timeout:25000});
   if(!id){await p.click('#homeNew');await p.fill('#nameBox','Ölçü testi');await p.click('#rename .primary')}
   if(id==='team')await p.click('#homeTeam');
   await p.waitForFunction(()=>document.querySelector('iframe.active')?.contentWindow?.Studio?.state()?.projectName,null,{timeout:24000});
   const f=await(await p.$('iframe.active')).contentFrame(),click=async s=>{await f.locator(s).first().click();await wait(125)},txt=s=>f.locator(s).first().innerText();
   await wait(380);await fn({p,f,wait,dialogs,click,txt});assert.deepEqual(errors,[]);console.log('PASS',num,id||'new');
  }catch(e){console.error('FAIL',num,id||'new',errors);throw e}finally{await ctx.close()}
 };
 await test(1,async({p,f,click,txt,dialogs,wait})=>{
  await click('#t-duvar');const b=await f.locator('#cv').boundingBox(),x=b.x+b.width*.46,y=b.y+b.height*.52;
  await p.mouse.click(x,y);await p.mouse.move(x+188,y);await p.keyboard.type('300');await wait(120);
  assert.match(await txt('#drawingUnit'),/pano/);assert.match((await txt('#atLength')).replace(/\./g,''),/37650/);
  await p.keyboard.press('Enter');assert.equal(dialogs.length,1);assert.equal(await f.evaluate(()=>Studio.state().s.length),0);
  for(let j=0;j<3;j++)await p.keyboard.press('Backspace');await p.keyboard.type('2');await wait(90);assert.match(await txt('#atLength'),/251/);await p.keyboard.press('Enter');
  assert.equal(await f.evaluate(()=>{let [a,b]=Studio.state().n;return Math.hypot(b.x-a.x,b.y-a.y)}),251);
  await p.keyboard.press('Escape');await p.keyboard.press('Control+z');assert.equal(await f.evaluate(()=>Studio.state().s.length),0);
 });

 await test(2,async({click,f,wait})=>{
  await click('#atModes [data-at=model]');await click('[data-cam="1"]');await wait(350);
  const s=await f.locator('#psGable').innerHTML();assert.match(s,/918 cm/);assert.match(s,/Yatay 130 cm/);assert.doesNotMatch(s,/NaN|Infinity/);
 },'P531');
 await test(3,async({click,f,txt,dialogs})=>{
  await click('#atNavigation [data-at=roof]');await click('#roof-task-model');const snapshot=()=>f.evaluate(()=>JSON.stringify(Studio.state().roofs));let before=await snapshot();
  assert.match(await txt('#finishScope'),/Balkon.*sundurma/);
  await f.selectOption('#finishMaterial','sandvic');assert.equal(await snapshot(),before);
  await click('#finishApply');assert.equal(await snapshot(),before);assert.match(dialogs[0],/Balkon.*\n.*sundurma/);
  assert(await f.evaluate(()=>{let tmp=G.roofs;try{G.roofs=[{id:1,material:'trapez'},{id:2,material:'shingle'},{id:3,autoBay:true,material:'metal'}];return ProjectSpecs.sharedRoofs().length===1}finally{G.roofs=tmp}}));
 },'P718');


 await test(4,async({click,txt,f})=>{
  await click('#atNavigation [data-at=roof]');await click('#roof-task-output');assert.match(await txt('#roofAllBill'),/Zemin/);
  await click('#roofBuildingBill');assert.match(await txt('#buildingDialog'),/Bina toplamı/);assert.equal(await f.evaluate(()=>BuildingStudio.report().rows.length),153);
  await click('[data-action=close]');await click('[data-at="floor:1"]');await click('#atNavigation [data-at=roof]');await click('#roof-task-output');await click('#roofAllBill');
  assert.match(await txt('#mbgMet h3'),/1\. kat/);
 },'P718');
 for(const id of ['team','P511'])await test(5,async({p,f,txt})=>{
  const label=await txt('#atActions [data-at=save]');assert.match(label,id==='team'?/Takımı kaydet · 8/:/Projeyi kaydet/);
  await p.click('#saveMenu');assert.match(await p.innerText('#sheet'),/maliyet/);
  if(id==='team'){
   const down=p.waitForEvent('download');await p.click('#single');const file=await down;
   const o=JSON.parse(fs.readFileSync(await file.path(),'utf8'));assert(!o.projects&&o.projectName);await file.delete();
  }
  if(!await p.locator('#sheet').isVisible())await p.click('#saveMenu');
  const down=p.waitForEvent('download');await p.click('#html');const file=await down;
  const saved=fs.readFileSync(await file.path(),'utf8');await file.delete();
  const data=JSON.parse(saved.match(/<script id="data" type="application\/json">(.*?)<\/script>/s)[1]);assert.equal(data.projects.length,id==='team'?8:1);
  assert.equal(!!data.standalone,id!=='team');
 },id);
 await test(6,async({click,f,txt})=>{
  await click('#atModes [data-at=list]');await click('[data-at=unitPrices]:visible');
  const s='.fc .stats';assert.match(await txt(s),/Hesaplanamadı/);
  let rate=f.locator('.fc input[data-input="0"]').first();
  await rate.fill('0');assert.match(await txt(s),/1 \/ 67/);assert.match(await txt(s),/0,00/);
  await rate.fill('125');assert.match(await txt(s),/250,00/);await rate.fill('');assert.match(await txt(s),/Hesaplanamadı/);
 },'P718');
 await test(7,async({p,f,click,wait})=>{
  for(const width of [1920,1536,1440,1366,1280,1152,1024,820,768,390]){
   await p.setViewportSize({width,height:800});await wait(165);
   const miss=await f.evaluate(()=>{let b=document.getElementById('commandViewFilters'),r=b.getBoundingClientRect();return !!r.width&&!b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))});assert(!miss,'filtre '+width);
  }
  await p.setViewportSize({width:1440,height:900});await wait(200);
  const view=()=>f.evaluate(()=>JSON.stringify([G.hist.length,ViewFilters.current(),document.querySelector('#atHistory [data-at=preset]').innerText,G.zoom]));
  let before=await view();await click('#atNavigation [data-at=filters]');await p.keyboard.press('Escape');assert.equal(await view(),before);
 });
 await test(8,async({f,click,wait})=>{
  const state=()=>f.evaluate(()=>[JSON.stringify(ViewFilters.current()),document.querySelector('[data-at="layer:panos"]').getAttribute('aria-pressed'),document.querySelector('#quickViewPreset').value]);
  const before=await state();const preset=async x=>{await click('#atHistory [data-at=preset]');await click('#atPopup [data-at="'+x+'"]');await wait(120)};
  await preset('view:presentation');const shown=await state();assert.equal(shown[1],'false');await preset('saved');assert.deepEqual(await state(),before);
  await f.selectOption('#quickViewPreset','full',{force:true});await f.selectOption('#quickViewPreset','presentation',{force:true});// The layer control updates on a separate animation frame.
  await f.waitForFunction(expected=>document.querySelector('[data-at="layer:panos"]').getAttribute('aria-pressed')===expected,shown[1],{timeout:3000});
  assert.deepEqual(await state(),shown);
 },'P718');
 for(const [id,expected] of [['P538',null],['P528',/Orta veranda\s*Veranda üst profilinin yatay uzantısı 126,5 cm/],['P531',/Sağ alın\s*Veranda üst profilinin yatay uzantısı 130 cm/]])await test(9,async({click,txt})=>{
   await click('#atNavigation [data-at=control]');let s=await txt('#psReviewDialog');if(expected)assert.match(s,expected);else assert.doesNotMatch(s,/yatay uzantısı|uç noktaları doğrulanamadı/);
 },id);
 for(const id of ['P511','P724'])await test(10,async({click,f,p,wait})=>{
  await click('#atModes [data-at=tour]');await click('#atStory [data-at=advance]');await wait(200);
  const view=()=>f.evaluate(()=>[document.body.classList.contains('at-show'),document.getElementById('atStory').innerText,RoofStudio.getCamera()]);
  const now=await view();assert.ok(now[0]);await click('#atActions [data-at=focus]');assert.deepEqual(await view(),now);
  await click('#atActions [data-at=focus]');await click('#atMenu button');await p.keyboard.press('Escape');assert.deepEqual(await view(),now);
  await click('#atStory [data-at=endTour]');assert.equal((await view())[0],false);
 },id);
 for(const id of ['P718','team'])await test(11,async({f,p,click,wait})=>{
  for(const m of ['plan','list','install','model','tour','roof']){
   if(m==='roof'){await click('#atModes [data-at=plan]');await click('#atNavigation [data-at=roof]')}else await click('#atModes [data-at='+m+']');
   if(m==='list')await f.focus('#atSearch');
   const mode=()=>f.evaluate(()=>[document.body.dataset.singleView,document.body.classList.contains('at-show'),document.querySelector('#atModes .active')?.textContent]);
   const old=await mode();await p.keyboard.press('Control+k');await f.waitForSelector('#commandQuery:visible',{timeout:2300});await p.keyboard.press('Escape');await wait(125);assert.deepEqual(await mode(),old,m);
   const d=p.waitForEvent('download',{timeout:12500});await p.keyboard.press('Control+s');const file=await d;assert.match(file.suggestedFilename(),/\.html$/i);
   assert.equal(JSON.parse(fs.readFileSync(await file.path(),'utf8').match(/<script id="data" type="application\/json">(.*?)<\/script>/s)[1]).projects.length,id==='team'?8:1);await file.delete();await wait(260);
   assert.deepEqual(await mode(),old,m);
  }
 },id);
 await test(12,async({p,f,click,txt,wait})=>{
  assert(!(await f.isVisible('#undoBtn')));assert(await f.isVisible('#atHistory [data-at=undo]'));assert(await f.isVisible('#t-sec'));
  await p.click('#saveMenu');await p.click('#tabBackup');assert.match(await txt('dialog[open]'),/oturum içi/);await p.keyboard.press('Escape');
  await click('#atModes [data-at=list]');await click('#atIndex [data-at=factoryMenu]');await click('#atPopup [data-at=globalBill]');assert.match(await txt('#buildingDialog'),/Bina toplamı/);await click('[data-action=close]');await click('#atModes [data-at=plan]');
  await p.setViewportSize({width:1024,height:800});await wait(260);await click('#atHistory [data-at=plans]');await click('#atPopup [data-at="floor:1"]');assert.equal(await f.evaluate(()=>G.building.active),1);
 },'P718');
 await test(13,async({p,f,click,txt,wait})=>{
  await click('#atActions [data-at=search]');const terms=["duvar", "kapı", "korkuluk", "balkon", "merdiven", "karga", "sundurma", "yeşil", "mini h", "çatı", "tesisat", "mutfak", "banyo", "klasik", "veranda", "excel", "pano", "su basmanı", "aks", "pdf", "sunum", "telefon", "elektrik", "montaj", "yazdır", "metraj", "cephe", "kolon", "direk", "kaydet", "proje", "veranda sınırı", "ölç", "gider", "priz", "geri al", "şase", "çizgi", "kamera", "malzeme", "ışık", "pencere", "kat", "birleşim"];
  const missing=await f.evaluate(keys=>keys.filter(k=>{const q=document.querySelector('#commandQuery');q.value=k;q.dispatchEvent(new Event('input'));return !document.querySelector('#commandResults button')}),terms);
  assert.deepEqual(missing,[]);await p.keyboard.press('Escape');
  await click('#command-tab-furnish');await click('#t-set');assert(await f.isVisible('#pt368 [data-tab=place].go'));await click('#ptClose');
  await click('#command-tab-services');await click('#t-power');assert(await f.isVisible('#pt368 [data-tab=power].go'));await click('#ptClose');
  await click('[data-at="floor:1"]');await click('#command-tab-frame');await click('#t-rail');assert(await f.isVisible('#bRail'));assert.match(await txt('#buildingDialog'),/sunum içindir/);await click('[data-action=close]');
  await p.keyboard.press('Control+k');await f.fill('#commandQuery','sundurma');await p.keyboard.press('Enter');await wait(310);assert(await f.isVisible('#standardRoofForm'));
 },'P718');
 await test(14,async({click,f,txt,wait})=>{
  await click('#atNavigation [data-at=ceiling]');await wait(260);assert.match(await txt('#ceilingSummary'),/Zemin kat.*Mini H/s);
  for(const s of ['#roofStats','#roofProjectFinish','#firatpenDetails','#standardRoofs','#roof-task-light'])assert(!(await f.isVisible(s)),s);
  assert(await f.isVisible('#omegaRoof'));await click('#ceilingSummary button');assert(await f.isVisible('#roof-task-model'));await click('#roofClose');
  await click('#atModes [data-at=model]');await wait(340);assert(await f.isVisible('#bMode'));assert(!(await f.isVisible('#psAll')));
  const info=await txt('#psSelection');assert.match(info,/Veranda sınırı/);assert.doesNotMatch(info,/Seçili çatı/);
 },'P718');

 await test(15,async({click,txt,f,wait})=>{
   await click('#atActions [data-at=outputs]');assert.match(await txt('#single-format-pdf'),/Ölçülü kat planı/);assert.equal(await f.locator('#singleExport > div button').count(),6);assert.equal(await f.locator('#singleExport > div button').first().getAttribute('id'),'single-format-customer');
   await click('#single-format-customer');await f.waitForSelector('#psPhone',{timeout:12000});assert.match(await txt('#psPhone'),/9:16/);assert.match(await txt('#csList'),/Zemin kat · İç yerleşim/);assert.doesNotMatch(await txt('#psProgress'),/Hikâye|Reels/);await click('#psCancel');
 },'P718');
 await test(16,async({click,f,p,dialogs,txt,wait})=>{
   await wait(1100);assert.equal(await txt('#issueCount'),'35');await click('#atFloors [data-at="floor:1"]');assert.notEqual(await txt('#issueCount'),'35');await wait(1100);assert.equal(await txt('#issueCount'),'70');
   await click('#atFloors [data-at="floor:0"]');await click('#atModes [data-at=model]');await wait(240);
   const snapshot=()=>f.evaluate(()=>JSON.stringify(Studio.state().roofs)),before=await snapshot();
   await f.evaluate(()=>{const h={roof:true,zone:G.roofs[0].id,storey:G.building.levels[0].id,partId:'s',kind:'trapezProfile'};ModelInspector.pick(h,50,50,{items:[h]})});
   await f.selectOption('#mi-cover','sandvic');await click('#mi-apply');assert.equal(await snapshot(),before);assert.match(dialogs.at(-1),/Balkon.*\n.*sundurma/);
   await f.evaluate(()=>{ModelInspector.close();optUygula('kaplama','sandvic')});assert.equal(await snapshot(),before);assert.equal(dialogs.length,2);
   await f.evaluate(()=>{const items=RoofStudio.reviewScene(),h=items.find(x=>x.kind==='rail');if(!h)throw Error('No rail');ModelInspector.pick(h,50,50,{items})});await click('#mi-railSetting');assert(await f.isVisible('#bRail'));assert.match(await txt('#buildingDialog'),/16 duvar hattı · 6 veranda sınırı/);
 },'P718');

 await test(17,async({p,f,click,txt,wait})=>{
   await click('#t-duvar');const b=await f.locator('#cv').boundingBox(),x=b.x+b.width*.46,y=b.y+b.height*.52;
   await p.mouse.click(x,y);await p.mouse.move(x+188,y);await p.keyboard.type('1,5');await wait(160);
   assert.match(await txt('#atLength'),/188,25/);await p.keyboard.press('Enter');await p.keyboard.press('Escape');
   const len=()=>f.evaluate(()=>{const [a,b]=Studio.state().n;return Math.hypot(b.x-a.x,b.y-a.y)});assert.equal(await len(),188.25);
   await p.keyboard.press('Control+z');await f.selectOption('#panelDrawMode','exception',{force:true});
   await click('#t-duvar');await p.mouse.click(x,y);await p.mouse.move(x+188,y);await p.keyboard.type('300');await wait(180);assert.match(await txt('#atLength'),/300 cm/);await p.keyboard.press('Enter');assert.equal(await len(),300);await p.keyboard.press('Escape');await p.keyboard.press('Control+z');
   await f.evaluate(()=>setTool('veranda'));await p.mouse.click(x,y);await p.mouse.move(x+188,y);await p.keyboard.type('200');await wait(150);assert.match(await txt('#atLength'),/200 cm/);await p.keyboard.press('Enter');assert.equal(await len(),200);
 });
 await test(18,async({p,f,click,txt,wait,dialogs})=>{
   await click('#atNavigation [data-at=roof]');await click('#roof-task-model');
   const snap=()=>f.evaluate(()=>[Studio.state().roofs.map(z=>[z.id,z.material,z.width]),JSON.stringify(Studio.state().building.levels[1].plan.roofs)]);
   let before=await snap();p.confirmChange=true;await f.selectOption('#finishMaterial','sandvic');await click('#finishApply');await wait(200);
   const after=await snap();assert.equal(dialogs.length,1);assert.equal(after[1],before[1]);assert.equal(after[0].filter(x=>x[1]==='sandvic').length,2);
   await click('#roofUndo');assert.deepEqual(await snap(),before);
   await click('#roofClose');await click('#atModes [data-at=list]');await click('#atIndex [data-at=factoryMenu]');await click('#atPopup [data-at=floorBill]');assert.match(await txt('#mbgMet h3'),/Zemin kat/);
 },'P718');
 await test(19,async({click,f,txt,wait})=>{
   for(const i of [0,1]){
    if(i){await click('#atModes [data-at=plan]');await click('#atFloors [data-at="floor:1"]')}
    await click('#atModes [data-at=list]');assert.match(await txt('#atSharedCount'),/8 ortak ara kat satırı/);assert.equal(await f.locator('#atItems [data-row]').filter({hasText:'Ortak ara kat'}).count(),8);
   }
   await click('#atIndex [data-at=factoryMenu]');await click('#atPopup [data-at=costFloor]');assert.match(await txt('#costSheet .bar b'),/1. kat/);
 },'P718');
 await test(20,async({p,f,txt,click,wait})=>{
   await click('#atActions [data-at=outputs]');assert(await f.isVisible('#single-format-customer'));assert(await f.isVisible('#exportReview'));await click('#singleExportCancel');
   await p.keyboard.press('Control+k');await f.fill('#commandQuery','korkuluk');assert(await f.isVisible('#commandResults button'));await p.keyboard.press('Escape');
   await p.setViewportSize({width:390,height:844});await wait(350);await click('#atActions [data-at=search]');await f.fill('#commandQuery','banyo');assert(await f.isVisible('#commandResults button'));await p.keyboard.press('Escape');await click('#atHistory [data-at=plans]');assert(await f.isVisible('#atPopup [data-at=ceiling]'));
 });

 // Floor baselines. No drawing or personal files are distributed.
 const counts={"P718":[[16,6,6,5,7,2,35,77,60,153,91,72],[19,3,6,3,11,2,70,84,69,153,91,72]],"P511":[[14,2,4,5,5,2,18,86,64,86,44,28]],"P538":[[26,3,6,5,11,2,37,106,86,106,72,35]],"P528":[[34,3,8,5,15,5,91,137,104,137,108,47]],"P531":[[29,2,9,7,16,2,60,105,79,105,71,38]],"P717":[[17,6,6,4,7,1,60,87,70,193,136,76],[20,3,6,3,11,1,75,115,72,193,136,76]],"P724":[[30,2,5,4,6,1,103,85,74,226,180,101],[28,4,7,3,11,4,100,152,118,226,180,101]],"P725":[[19,9,7,5,6,2,61,89,76,202,146,88],[23,3,7,5,12,3,86,124,100,202,146,88]]};
 for(const [id,levels] of Object.entries(counts))await test(21,async({click,f,txt,wait,p})=>{
  for(const [i,expected] of levels.entries()){
   await click('#atModes [data-at=plan]');if(i)await click('#atFloors [data-at="floor:'+i+'"]');
   await wait(980);await f.waitForFunction(()=>/^\d+$/.test(document.querySelector('#issueCount').textContent));
   let result=await f.evaluate(()=>{const j=Studio.state(),z=BuildingStudio.report(),open=j.s.filter(s=>s.tip==='veranda').length;
    return {counts:[j.s.length-open,open,j.r.length,j.fixtures?.length??null,j.electricPlan?.points?.length??null,j.roofs.length,+document.querySelector('#issueCount').textContent],totals:[z.rows.length,z.issues.length]}});
   await click('#atModes [data-at=list]');result.counts.push(await f.locator('#atItems [data-row]').count());
   await click('#atModes [data-at=install]');result.counts.push(await f.locator('#atItems [data-row]').count());
   await click('#atModes [data-at=plan]');await f.locator('#atNavigation [data-at=control]').evaluate(b=>b.click());await wait(210);
   result.counts.push(...result.totals,+((await txt('#psReviewDialog')).match(/(\d+) kontrol kaydı/)||[])[1]);await p.keyboard.press('Escape');
   assert.deepEqual(result.counts,expected,id+' floor '+i);
  }
 },id);
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});