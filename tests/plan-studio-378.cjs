// Offline regression. Supply PS_EXTRA (SP251 HTML) and PS_CATALOG (eight local project directories).
// No drawings, customer data, or browser storage are sent to the repository.
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {PS_EXTRA,PS_CATALOG,BROWSER_PATH}=process.env;
assert(PS_EXTRA&&PS_CATALOG,'Set PS_EXTRA and PS_CATALOG');
const cases={SP251:[1],P511:[3],P538:[10],P528:[29],P531:[25],P717:[29,35],P718:[13,33],P724:[29,30],P725:[23,31]};
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:BROWSER_PATH||undefined});
 const errors=[];let total=0,levels=0;
 try{
  for(const [id,counts] of Object.entries(cases)){
   const p=await browser.newPage({offline:true,viewport:{width:1280,height:720}});
   p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
   p.on('dialog',d=>{errors.push(d.message());d.dismiss()});
   p.setDefaultTimeout(6500);
   const html=id==='SP251'?PS_EXTRA:path.join(PS_CATALOG,fs.readdirSync(PS_CATALOG).find(s=>s.startsWith(id+'-')),id+'-Plan-Studio.html');
   await p.goto(pathToFileURL(path.resolve(html)).href);
   await p.waitForFunction(()=>document.querySelector('iframe.active')?.contentWindow?.CommandUI);
   const f=await(await p.$('iframe.active')).contentFrame();
   const sel='.pa-jump',back='.pa-back';
   const view=()=>f.evaluate(()=>[G.zoom,G.pan.x,G.pan.y]);
   for(const [level,n] of counts.entries()){
    if(level)await f.click('#atFloors [data-at="floor:1"]');
    await f.waitForFunction(i=>(G.building?.active||0)===i,level);
    await f.waitForSelector(sel);
    assert.equal(await f.locator('#gridSel,#steelGridStep,.drafting-bar select').count(),0);
    assert.equal(await f.innerText(sel),n+' aks sapması');
    assert.equal(await f.isVisible(back),false);
    const original=await view();
    const state=()=>f.evaluate(()=>JSON.stringify([Studio.state(),G.hist.length,G.tool,G.numBuf,G.secili?.id]));
    const data=await state();
    await f.click(sel);
    const found=await f.evaluate(n=>{
     const all=PanoAxes.snapshot().groups.flatMap(g=>g.checks).filter(c=>c.kind==='off');
     const pane=document.querySelector('.pa-inspect'),go=step=>pane.querySelector('[data-step="'+step+'"]').click();
     function verify(i){
      if(all.length!==n||pane.hidden||pane.dataset.kind!=='off')throw Error('Wrong count or type');
      if(!pane.querySelector('strong').textContent.endsWith((i+1)+' / '+n))throw Error('Wrong sequence');
      const a=toCv(all[i].x,all[i].y),v=PanoAxes.snapshot();
      if(Math.abs(a.x-v.w/2)>.03||Math.abs(a.y-v.h/2)>.03)throw Error('Point out of position '+i);
     }
     verify(0);
     if(n>1){go(-1);verify(n-1);go(1);verify(0);for(let i=1;i<n;i++){go(1);verify(i);}}
     return all.length;
    },n);
    total+=found;levels++;
    if(id==='SP251')assert.match(await f.innerText('.pa-inspect'),/X 507 cm aksının 5 cm sağında/);
    await f.click(back);
    assert.deepEqual(await view(),original);
    assert.equal(await state(),data,'View command must leave model, undo and tool unchanged');
    if(counts.length===2&&!level)await f.click(sel);
    console.log(id,level,n);
   }
   if(id==='SP251'){
    for(const group of ['frame','envelope','furnish','services','annotate','edit','build']){
     await f.click('#command-tab-'+group);
     assert.equal(await f.locator('.drafting-bar select').count(),0);
    }
    const snap=()=>f.evaluate(()=>[G.snapGrid,G.gridCm,planVisible('grid')]);
    const a=await snap();await p.keyboard.press('F9');
    assert.deepEqual(await snap(),[!a[0],a[1],a[2]]);
    await p.keyboard.press('F9');assert.deepEqual(await snap(),a);
    const first=await view();
    await f.click(sel);
    await f.click('[data-guide="axisHalf"]');
    assert(await f.isVisible(back));
    await f.click('[data-guide="axisFull"]');
    assert(await f.isVisible(back));
    await f.click(back);
    assert.deepEqual(await view(),first);
    const v=await view();await f.click(sel);await f.click(back);
    assert.deepEqual(await view(),v);
    assert.deepEqual(await f.evaluate(()=>[planVisible('axisFull'),planVisible('axisHalf')]),[false,false]);
    await f.click(sel);
    const size=()=>f.evaluate(()=>{const {w,h}=PanoAxes.snapshot();return [w,h]});
    const beforeResize=await size();
    await p.setViewportSize({width:1170,height:655});
    await f.waitForFunction(h=>PanoAxes.snapshot()?.h<h,beforeResize[1]);
    await f.click(back);
    const changed=await view(),afterResize=await size();
    for(let j=0;j<2;j++){
     assert(Math.abs((afterResize[j]/2-changed[j+1])/changed[0]-(beforeResize[j]/2-first[j+1])/first[0])<.01);
     assert(afterResize[j]/changed[0]+.01>=beforeResize[j]/first[0]);
    }
    await p.setViewportSize({width:1280,height:720});
    for(const pitch of [125.5,10,62.75]){
     await f.evaluate(pitch=>{const d=Studio.state();d.settings.gridCm=pitch;Studio.loadProject(PlanProject.validate(d));},pitch);
     assert.equal((await snap())[1],pitch);
     assert.equal(await f.isVisible('.pa-default'),pitch!==62.75);
     assert.equal(await f.evaluate(()=>Studio.state().settings.gridCm),pitch);
     if(pitch===62.75)continue;
     const geometry=()=>f.evaluate(()=>{const d=Studio.state();return JSON.stringify([d.n,d.s,d.e,d.r,d.roofs,d.opt.omega60Faces]);});
     const before=await geometry();
     await f.click('.pa-default');
     assert.equal((await snap())[1],62.75);
     assert.equal(await geometry(),before);
     await f.evaluate(()=>geriAl());assert.equal((await snap())[1],pitch);
     await f.evaluate(()=>ileriAl());assert.equal((await snap())[1],62.75);
    }
    await f.evaluate(()=>setSistem('celik',true)); // Prefabricated shell is intentionally system-locked.
    assert.equal(await f.evaluate(()=>isPref()),true);
    await f.evaluate(()=>setSistem('prefabrik',true));
    assert.equal(await f.locator('.drafting-bar select').count(),0);
    // Smoke-test the common engine in an isolated steel editor with the same bundled assets.
    await p.evaluate(()=>{
     const probe=document.createElement('iframe');probe.id='steelProbe';
     probe.srcdoc=document.querySelector('iframe.active').srcdoc.replace('data-system="prefabrik"','data-system="celik"');
     document.body.append(probe);
    });
    const steel=await(await p.$('#steelProbe')).contentFrame();
    await steel.waitForSelector('#steelGridStep',{state:'attached'});
    assert.equal(await steel.locator('#steelGridStep option').count(),6);
    assert.deepEqual(await steel.evaluate(()=>{
     const v=document.querySelector('#steelGridStep');v.value='25';v.dispatchEvent(new Event('change'));
     return [G.sistem,G.gridCm];
    }),['celik',25]);
   }
   await p.close();
  }
  assert.deepEqual(errors,[]);assert.equal(levels,13);assert.equal(total,291);
  console.log('PASS',levels,'floors,',total,'offsets, exact view restore, history, F9, legacy steps, steel');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
