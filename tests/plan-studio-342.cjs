// Run with Node and Playwright. Set BROWSER_PATH to use a system Chromium build.
const {chromium} = require('playwright');
const {pathToFileURL} = require('node:url');
const path = require('node:path');
const assert = require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_PATH||undefined});
 try{
 const page=await browser.newPage({viewport:{width:1450,height:905}});
 page.setDefaultTimeout(5500);const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 const url=pathToFileURL(path.join(__dirname,'../taslaklar/odak-atolyesi/prefabrik-342.html')).href;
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
  d.e=[{id:'w1',tip_:'pencere',segId:'s2',t:0.12,en:120,yuk:120,ad:'Özel',kapiYon:'ic',penTip:'surme',hand:'sol'},
       {id:'d1',tip_:'kapi',segId:'s2',t:0.64,en:90,yuk:205,ad:'Sol çelik kapı',kapiYon:'ic',yan:1,mentese:'a',kapiTip:'dis',catalogId:'steel-sol',hand:'sol'}];
  w.Studio.loadProject(d);w.SingleStorey.show('roof');
  const pts=[[-5,-5],[642.5,-5],[642.5,695.25],[-5,695.25]].map(([x,y])=>({x,y}));
  w.RoofStudio.add(w.RoofWorkflow.makeOutline(pts,{eave:30,eaveRule:{gableMm:220,sideMm:300},type:'besik',pitch:33,h:250}));
  w.SingleStorey.show('model');
 });
 const view=async pitch=>{
  await run('w=>w.RoofStudio.setCamera({yaw:0,pitch:'+pitch+',projection:"parallel",zoom:1,panX:0,panY:0})');
  await page.waitForTimeout(280);
 };
 const target=async index=>{
  const pts=await run(w=>w.G.elemanlar.map(o=>w.PSMeasure.scenePoint({
   x:637.5*(1-o.t)-o.en/2,y:695.25,z:o.tip_==='pencere'?150:110
  })).concat(w.PSMeasure.scenePoint({x:470,y:410,z:300})));
  const b=await L('#roofCanvas').boundingBox();
  return [pts[index].x+b.x,pts[index].y+b.y];
 };
 const pick=async i=>page.mouse.click(...await target(i));
 const state=()=>run(w=>({h:w.G.hist.length,builds:w.RoofStudio.sceneStats.builds,
   model:w.G.elemanlar.map(o=>o.catalogId||null),color:w.G.paint3D?.roof?.code,material:w.G.roofs[0].material,
   plan:w.G.elemanlar.map(o=>[o.id,o.segId,o.en,o.yuk,o.t,o.hand,o.mentese,o.kapiYon])}));
 await page.waitForTimeout(300);
 await view(16);
 const before=await state(), [wx,wy]=await target(0);
 const tint=async(css,x,y)=>{
  const el=L('canvas.mh-'+css);
  await el.waitFor({state:'visible'});
  const b=await el.boundingBox();
  if(x<b.x||x>=b.x+b.width||y<b.y||y>=b.y+b.height)return [0,0,0,0];
  return el.evaluate((cv,[u,v])=>Array.from(cv.getContext('2d').getImageData(u*cv.width,v*cv.height,1,1).data),[(x-b.x)/b.width,(y-b.y)/b.height]);
 };
 await page.mouse.move(wx,wy);
 const shade=await tint('hover',wx,wy);
 assert(shade[0]>shade[2]&&shade[3]>0,'Hover is amber');
 await pick(0);
 const blue=await tint('selected',wx,wy);
 assert(blue[2]>blue[0]&&blue[3]>0,'Click selects the visible window');
 assert.equal((await tint('selected',...await target(1)))[3],0,'No selection tint on door');
 assert.equal(await L('#modelPin,.mh-tag').count(),0);
 assert.match(await run(w=>w.ModelInspector.selectedKey),/opening\/w1$/);
 assert.deepEqual(await state(),before);
 await click('#mi-highlight');
 assert(!await L('canvas.mh-selected').isVisible());
 await click('#mi-highlight');
 await click('#mi-focus');await page.waitForTimeout(320);
 assert(await run(w=>w.RoofStudio.getCamera().zoom>1));
 assert(await L('canvas.mh-selected').isVisible());
 await page.keyboard.press('Escape');
 assert(!await L('canvas.mh-selected').isVisible());
 await view(16);
 const wall=await run(w=>w.PSMeasure.scenePoint({x:312,y:695.25,z:110}));
 const bounds=await L('#roofCanvas').boundingBox();
 await page.mouse.click(bounds.x+wall.x,bounds.y+wall.y);
 assert.match(await L('#modelInspector').innerText(),/Duvar panosu/);
 assert(await L('#mi-plan').isVisible());
 const mode=await run(w=>w.G.selectionMode);
 const oldLabels=()=>run(w=>w.ProjectReview.current().list.filter(x=>/^(Pencere|Kapı) [0-9]/.test(x.name)).map(x=>[x.name,x.mat.length]));
 const prevDoors=await oldLabels();
 const returnWall=async()=>{
  await click('#roofUndo');await page.waitForTimeout(470);
  assert.deepEqual((await state()).plan,before.plan);
  await page.mouse.click(bounds.x+wall.x,bounds.y+wall.y);
 };
 await click('#mi-add-pencere');await click('[data-product=p2]');
 await L('#pt-en').fill('200');
 assert(await L('#pt-place').isDisabled());
 await L('#pt-en').fill('120');await click('#pt-place');
 const inserted=await state();
 assert.equal(inserted.h,before.h+1);
 assert.equal(inserted.plan.length,3);
 assert.equal(inserted.model.at(-1),'p2');
 assert.equal(await run(w=>w.ModelInspector.selectedKey) ,'|opening/'+inserted.plan[2][0]);
 assert.equal(await run(w=>w.RoofStudio.currentMode()),'3d');
 const addedLabels=await oldLabels();
 assert(addedLabels.some(a=>/Pencere 2/.test(a[0])));
 assert(addedLabels.every(a=>a[1]===1),JSON.stringify(addedLabels));
 await returnWall();
 assert.deepEqual(await oldLabels(),prevDoors);
 await click('#mi-add-kapi');await click('[data-product=steel-sol]');
 await L('#pt-hand').selectOption('sag');await L('#pt-dir').selectOption('dis');await click('#pt-place');
 const newDoor=await state();
 assert.equal(newDoor.h,before.h+1);
 assert.equal(newDoor.model.at(-1),'steel-sag');
 assert.equal(newDoor.plan.at(-1).at(-1),'dis');
 assert.equal(newDoor.plan.at(-1)[1],'s2');
 assert((await oldLabels()).some(a=>/Kapı 2/.test(a[0])));
 await returnWall();

 await L('[data-at=plan]:visible').first().click();
 await page.waitForTimeout(220);
 assert.equal(await run(w=>w.G.seciliTip),'panel');
 assert.equal(await run(w=>w.G.selPanels.length),1);
 assert.equal(await run(w=>w.G.selectionMode),mode);
 assert(await run(w=>{const p=w.Prefab.resolve();return p?.run.owner.id==='s2'&&p.panel.b-p.panel.a>0}));
 assert.equal((await state()).h,before.h);
 await run(w=>w.SingleStorey.show('model'));
 await view(16);
 const start=await state(),[x,y]=await target(0);
 await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+32,y+5,{steps:5});await page.mouse.up();
 assert.equal(await L('#modelInspector').count(),0);
 await view(16);
 const prior=await state();
 await pick(0);
 assert.match(await L('#modelInspector').innerText(),/Pencere 1/);
 assert.deepEqual(await state(),prior,'Selecting alone must not change the project or rebuild the scene');
 await page.keyboard.press('Escape');
 assert.equal(await L('#modelInspector').count(),0);
 assert(await L('#roofDialog').isVisible());
 await run(w=>w.document.getElementById('psMeasure').click());
 assert(await run(w=>w.document.body.classList.contains('ps-measuring')));
 await page.keyboard.press('Escape');
 assert(!await run(w=>w.document.body.classList.contains('ps-measuring')));
 assert(await L('#roofDialog').isVisible());
 await pick(0);await click('#mi-catalog');await click('[data-product=p2]');
 const first=await state();
 assert.equal(first.h,start.h+1);assert.equal(first.model[0],'p2');
 assert.equal(await run(w=>w.G.elemanlar[0].ad),'Özel');
 await click('#roofUndo');assert.deepEqual((await state()).model,start.model);
 await click('#roofRedo');assert.deepEqual((await state()).model,first.model);
 await L('#mi-windowColor').selectOption('antrasit');
 await pick(1);assert.match(await L('#modelInspector').innerText(),/Kapı 1/);
 await click('#mi-catalog');await click('[data-product=al-full-sol]');
 const door=await state();
 assert.deepEqual(door.plan,start.plan);
 assert.deepEqual(door.model,['p2','al-full-sol']);
 await view(80);await pick(2);await click('#mi-paint-roof');
 await click('#paintSwatches button:nth-child(2)');await click('#paintClose');
 const painted=await state();
 assert(painted.color&&painted.color!==start.color);assert.equal(painted.h,door.h+1);
 await L('#mi-cover').selectOption('shingle');
 assert(await L('#mi-apply').isDisabled());assert(await L('.mi-warn').isVisible());
 assert.equal((await state()).material,start.material);
 const assembly=()=>run(w=>{
  const d=w.ProjectReview.current(),r=d.materials.find(x=>/Sandviç/.test(x.name));
  return {trusses:d.list.filter(x=>x.kind==='trussU').length,calc:r?.calc,links:r?.steps.length,qty:r?.qty,
   products:d.list.filter(x=>/Pencere 1|Kapı 1/.test(x.name)).map(x=>[x.name,x.detail])};
 });
 const old=await assembly();
 await L('#mi-cover').selectOption('sandvic');await click('#mi-apply');
 const now=await state(),review=await assembly();
 assert.equal(review.qty,null,'Calculated sheets must not become confirmed stock');
 assert.equal(now.h,painted.h+1);assert.equal(now.material,'sandvic');
 assert(review.trusses>0);assert.equal(review.trusses,old.trusses);
 assert(review.calc>0);assert.equal(review.links,review.calc);
 assert.match(JSON.stringify(review.products),/Antrasit/);
 assert.match(JSON.stringify(review.products),/Pencere 1.*P2/);
 assert.match(JSON.stringify(review.products),/Kapı 1.*alüminyum/);
 await click('#roofUndo');assert.equal((await state()).material,start.material);
 await click('#roofRedo');assert.equal((await state()).material,'sandvic');
 await view(16);await pick(1);await click('#mi-plan');
 assert.equal(await run(w=>w.G.secili?.id),'d1');
 // Returning without a pick preserves the previous door. Picking the
 // roof instead must clear it so the next action cannot edit that door.
 await run(w=>w.SingleStorey.show('model'));await view(16);await click('#roofClose');
 assert.equal(await run(w=>w.G.secili?.id),'d1');
 await run(w=>w.SingleStorey.show('model'));await view(80);await pick(2);
 assert(await L('#mi-cover').isVisible());
 await click('#roofClose');
 assert.deepEqual(await run(w=>[w.G.secili,w.G.seciliTip,w.G.selPanels.length,w.G.selSegs.length]),[null,null,0,0]);
 await run(w=>w.Studio.loadProject(JSON.parse(JSON.stringify(w.Studio.state()))));
 const reload=await state();
 for(const key of ['plan','model','color','material'])assert.deepEqual(reload[key],now[key]);
 assert.equal(await run(w=>w.G.opt.windowColor),'antrasit');
 assert.deepEqual(await assembly(),review);

 // A veranda with a previously stored height must not acquire the new default.
 await run(w=>{
  const d=w.Studio.state();
  d.n.push({id:'va',x:50,y:800},{id:'vb',x:368.75,y:800});
  d.s.push({id:'ver',n1:'va',n2:'vb',tip:'veranda',k:10,dis:false,kSabit:true,balcony:{heightCm:80,remainderFirst:true}});
  w.Studio.loadProject(d);w.SingleStorey.show('model');
 });
 await page.waitForTimeout(430);
 await click('#psBalcony');
 assert.equal(await L('#pt-height').inputValue(),'80');
 await click('#pt-125');await click('#pt-build');
 const bal=()=>run(w=>w.G.segs.find(s=>s.id==='ver').balcony?.heightCm);
 assert.equal(await bal(),125);
 assert.deepEqual(await run(w=>w.BalconyWall.layout(w.G.segs.find(s=>s.id==='ver')).pieces.map(p=>p.width)),[57.75,125.5,125.5]);
 const parts=await run(w=>w.ProjectReview.current().list.filter(x=>/^Balkon/.test(x.name)).map(x=>[x.name,x.mat.length]));
 assert.deepEqual(parts,[['Balkon panosu 1',1],['Balkon H',1],['Balkon panosu 2',1],['Balkon H',1],['Balkon panosu 3',1]]);
 await click('#roofUndo');assert.equal(await bal(),80);
 await click('#roofRedo');assert.equal(await bal(),125);
 await click('#psBalcony');await click('#pt-delete');assert.equal(await bal(),undefined);
 await click('#roofUndo');assert.equal(await bal(),125);

 // Build real front and side spans via the roof editor, not a fixture drawing.
 await click('#roofClose');
 await run(w=>{
  const d=w.Studio.state();
  d.s=d.s.filter(s=>s.id!=='ver');d.n=d.n.filter(n=>!n.id.startsWith('v'));
  d.e=[];d.opt.frameLines=[];d.roofs=[];d.opt.osb=false;
  w.Studio.loadProject(d);w.SingleStorey.show('roof');
  const pts=[[-5,-5],[642.5,-5],[642.5,695.25],[-5,695.25]].map(([x,y])=>({x,y}));
  w.RoofStudio.add(w.RoofWorkflow.makeOutline(pts,{eave:30,eaveRule:{gableMm:220,sideMm:300},type:'besik',pitch:33,h:250}));
 });
 await click('#re-layer [data-dir="2"]');
 await L('#re-value').fill('200');await click('#re-save');
 await run(w=>w.SingleStorey.show('model'));
 const spans=()=>run(w=>w.BalconyWall.bays().map(b=>[b.key,b.length,b.cfg?.heightCm||0]));
 assert.deepEqual(await spans(),[['front0',308.75,0],['front1',308.75,0],['side0',173,0],['side1',173,0]]);
 await click('#psBalcony');
 assert.equal(await L('#pt-height').inputValue(),'125');
 await L('#pt-from').fill('350');assert(await L('#pt-build').isDisabled());
 await L('#pt-from').fill('100');await click('#pt-build');
 const net=()=>run(w=>w.BalconyWall.segments().map(s=>w.BalconyWall.layout(s).net));
 assert.deepEqual(await net(),[208.75]);
 await click('#roofUndo');assert.deepEqual(await net(),[]);
 await click('#roofRedo');assert.deepEqual(await net(),[208.75]);
 await click('#psBalcony');
 await L('#pt-bay').selectOption({index:2});
 await click('#pt-build');
 assert.deepEqual(await net(),[208.75,173]);
 await click('#roofClose');
 await run(w=>w.Studio.loadProject(JSON.parse(JSON.stringify(w.Studio.state()))));
 assert.deepEqual(await net(),[208.75,173]);
 assert.equal(await run(w=>w.G.opt.frameLines.length),1);
 assert.equal(await run(w=>w.G.segs.length),4);
 assert.deepEqual(errors,[]);
 console.log('342 3D selection, door, window, balcony, roof spans, history, assembly OK');
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
