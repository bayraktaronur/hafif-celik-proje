// Playwright, offline. PS_APP overrides the empty release file. Set BROWSER_PATH for system Chromium.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const groups=['build','frame','envelope','furnish','services','annotate','edit'];
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||undefined,headless:true});
 try{
 const ctx=await browser.newContext({offline:true,viewport:{width:1536,height:940}}),p=await ctx.newPage(),errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 p.on('dialog',e=>{errors.push(e.message());e.dismiss()});
 const url=pathToFileURL(process.env.PS_APP||path.resolve(__dirname,'../taslaklar/odak-atolyesi/prefabrik-374.html')).href;
 await p.goto(url);await p.click('#homeNew');await p.fill('#nameBox','Komut geçişi');await p.click('#rename .primary');
 await p.waitForFunction(()=>document.querySelector('iframe.active')?.contentWindow?.CommandUI);
 const f=await(await p.$('iframe.active')).contentFrame();
 p.setDefaultTimeout(5500);
 const pause=ms=>p.waitForTimeout(ms),click=s=>f.locator(s).first().click(),key=k=>p.keyboard.press(k);
 const tab=g=>click('#command-tab-'+g),state=()=>f.evaluate(()=>({
  group:CommandUI.group(),panel:document.querySelector('.command-panel:not([hidden])').id,
  selected:document.querySelector('.command-tabs [aria-selected=true]').id,tool:G.tool,
  drawing:G.drawing,start:G.drawStart,buf:G.numBuf,post:PostDraw.mode,
  segs:G.segs.length,nodes:G.nodes.length,hist:G.hist.length,notes:G.annotations.length,
  prompt:document.getElementById('groupTransition').open
 }));
 const neutral=async(g,n=0)=>{const s=await state();assert.equal(s.group,g);assert.equal(s.selected,'command-tab-'+g);assert.equal(s.panel,'command-panel-'+g);
  assert(!s.prompt&&!s.drawing&&!s.start&&!s.buf&&!s.post&&s.tool==='sec'&&s.segs===n,JSON.stringify(s));};
 const ask=async()=>assert((await state()).prompt,JSON.stringify(await state()));
 const leave=async(g,n=0)=>{await ask();await click('#groupDiscard');await neutral(g,n)};
 const box=await f.locator('#cv').boundingBox(),x=box.x+box.width*.39,y=box.y+box.height*.49;
 const first=async()=>{await p.mouse.click(x,y);await p.mouse.move(x+174,y);await pause(52)};
 const wall=async()=>{await tab('build');await click('#t-duvar');await first();assert((await state()).start)};
 const view=()=>f.evaluate(()=>[G.zoom,G.ox,G.oy]);
 await pause(260);
 await wall();await tab('services');await ask();
 if(process.env.PS_PROOF)await p.screenshot({path:process.env.PS_PROOF});
 await leave('services');assert.equal((await state()).nodes,0);
 console.log('PASS first point and discard');
 for(const g of groups)for(const to of groups)if(g!==to){await tab(g);await tab(to);await neutral(to)}
 console.log('PASS 42 directed tab transitions');
 for(const g of groups.slice(1)){
  await tab('build');await click('#t-duvar');await tab(g);await neutral(g);
  await first();await p.mouse.click(x+174,y);await neutral(g);
  await wall();const before=await state();await tab('build');assert.deepEqual(await state(),before);
  await tab(g);await ask();await key('Escape');assert.deepEqual(await state(),before);
  await tab(g);await leave(g);assert.equal((await state()).hist,before.hist);
  await p.mouse.click(x+174,y);await neutral(g);assert.equal((await state()).nodes,0);
 }
 console.log('PASS six wall exits with/without an anchor, same group and extra canvas clicks');
 await wall();await p.keyboard.type('2');const before=await state(),zoom=await view();
 await f.focus('#command-tab-build');await key('ArrowRight');await ask();await key('Control+z');await key('d');await key('Enter');
 assert.deepEqual(await state(),before);await tab('frame');await click('#groupContinue');
 assert.deepEqual(await state(),before);await p.mouse.move(x+175,y);await key('Enter');await pause(90);
 assert.equal((await state()).segs,1);assert.equal(await f.evaluate(()=>_segLen(G.segs[0])),251);
 await tab('frame');await neutral('frame',1);await key('Home');await neutral('build',1);assert.deepEqual(await view(),zoom);
 await key('End');await neutral('edit',1);await key('ArrowRight');await neutral('build',1);await key('ArrowLeft');await neutral('edit',1);
 await key('Control+z');await pause(100);assert.equal((await state()).segs,0);
 await key('Control+y');await pause(100);assert.equal((await state()).segs,1);
 await key('Control+z');await pause(100);assert.equal((await state()).segs,0);
 console.log('PASS keyboard, typed length, committed chain, undo and redo');
 assert.deepEqual(errors,[]);
 const find=async term=>{await key('Control+k');await f.fill('#commandQuery',term);await key('Enter')};
 await wall();await p.keyboard.type('2');await key('k');await ask();await click('#groupContinue');
 assert.equal((await state()).buf,'2');await click('#t-kapi');await ask();await click('#groupDiscard');
 assert.equal((await state()).tool,'kapi');await key('Escape');await key('d');assert.equal((await state()).buf,'');await key('Escape');
 console.log('PASS same-group switch clears old numeric input only after confirmation');
 await wall();await key('v');await ask();await key('Escape');assert.equal((await state()).tool,'duvar');
 await find('Veranda sınırı');await ask();await key('Tab');await key('Enter');
 assert.equal((await state()).tool,'veranda');assert.equal((await state()).group,'frame');
 await first();await key('k');await ask();await click('#groupDiscard');assert.equal((await state()).tool,'kapi');
 await tab('services');await key('p');assert.equal((await state()).tool,'pencere');await tab('frame');await neutral('frame');
 await click('#t-frame-beam');await first();assert(await f.evaluate(()=>PostDraw.pending));
 await tab('services');await ask();await key('Escape');assert(await f.evaluate(()=>PostDraw.pending));
 await find('Metin');await ask();await click('#groupContinue');assert(await f.evaluate(()=>PostDraw.pending));
 await tab('build');await leave('build');
 for(const id of ['t-frame-post','t-frame-wall','t-frame-area']){
  await tab('frame');await click('#'+id);assert((await state()).post);await tab('services');await neutral('services');
 }
 console.log('PASS command search, shortcuts, veranda, beam, post, balcony, area');
 await key('t');await f.fill('#noteText','Deneme');await click('#noteSubmit');await tab('envelope');await ask();await click('#groupContinue');
 await p.mouse.click(x,y);assert.equal((await state()).notes,1);
 await tab('annotate');await click('#t-dimension');await click('#dimensionDialog [type=submit]');await first();
 await tab('furnish');await ask();await key('Escape');await p.mouse.click(x+174,y);await tab('build');await leave('build');
 assert.equal((await state()).notes,1);assert(!await f.evaluate(()=>PlanDimensions.pending));
 await tab('annotate');await click('#t-shape');await click('#shapeDialog [type=submit]');await first();
 await tab('services');await leave('services');assert.equal((await state()).notes,1);
 await tab('annotate');await click('#t-net-measure');await pause(180);await tab('frame');await neutral('frame');
 assert(!await f.evaluate(()=>document.body.classList.contains('ps-measuring')));
 console.log('PASS text, dimensions, shape, measurement');
 await tab('edit');await click('#t-split-wall');await tab('furnish');await neutral('furnish');
 await tab('edit');const mode=await f.evaluate(()=>G.selectionMode);
 await click('#panelQuickToggle');await tab('build');await neutral('build');
 assert.equal(await f.evaluate(()=>G.selectionMode),mode);assert.equal(await f.getAttribute('#panelQuickToggle','aria-pressed'),'false');
 await tab('edit');await click('#clipArea');await first();await tab('furnish');await ask();await click('#groupContinue');assert(await f.evaluate(()=>PlanClipboard.selecting));await tab('furnish');await leave('furnish');
 await tab('edit');await click('#clipAll');await click('#clipCopy');await click('#clipPaste');await tab('annotate');await leave('annotate');
 await tab('furnish');await click('#t-library');await tab('build');await neutral('build');assert(!await f.isVisible('#planLibrary'));
 assert.equal((await state()).notes,1);assert.deepEqual(errors,[]);
 console.log('PASS split, panel, area selection, clipboard, library and no runtime errors');
 const folder=process.env.PS_CATALOG;
 if(folder){
  const fs=require('node:fs');
  await ctx.close();
  for(const id of ['P511','P538','P528','P531','P717','P718','P724','P725']){
   const c=await browser.newContext({offline:true,viewport:{width:1440,height:900}}),page=await c.newPage();
   page.on('pageerror',e=>errors.push(e.message));
   const dir=fs.readdirSync(folder).find(d=>d.startsWith(id+'-'));
   await page.goto(pathToFileURL(path.join(folder,dir,id+'-Plan-Studio.html')).href);
   await page.waitForFunction(()=>document.querySelector('iframe.active')?.contentWindow?.CommandUI);
   const frame=await(await page.$('iframe.active')).contentFrame();
   const levels=await frame.evaluate(()=>Studio.state().building?.levels.length||1);
   assert.equal(levels,id.startsWith('P7')?2:1);
   for(let i=0;i<levels;i++){
    if(i)await frame.click('#atFloors [data-at="floor:1"]');
    await frame.waitForFunction(i=>(G.building?.active||0)===i,i);
    const result=await frame.evaluate(groups=>{
     const byId=id=>document.getElementById(id);
     const data=()=>{const j=Studio.state();return JSON.stringify([G.building?.active,G.hist.length,j.n,j.s,j.r,j.fixtures,j.annotations,j.electricPlan,j.roofs,G.opt]);};
     const before=data(),issues=[];
     for(const dest of groups){
      byId('command-tab-'+(dest==='build'?'frame':'build')).click();
      byId(dest==='build'?'t-veranda':'t-duvar').click();
      byId('command-tab-'+dest).click();
      if(CommandUI.group()!==dest||G.tool!=='sec'||PostDraw.mode||G.drawing||before!==data())issues.push(dest);
     }
     return issues;
    },groups);
    assert.deepEqual(result,[],id+' floor '+i);console.log('PASS',id,i,'all group exits, geometry and history');
   }
   await c.close();assert.deepEqual(errors,[]);
  }
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
