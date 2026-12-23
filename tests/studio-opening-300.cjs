// Start in isolated contexts. Simulate slow and missing local modules without modifying them.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const path=require('node:path'),{pathToFileURL}=require('node:url');
const dir=process.env.APP||path.resolve(__dirname,'../taslaklar/odak-atolyesi');
const entry=version=>pathToFileURL(path.join(dir,'prefabrik-'+version+'.html')).href;
(async()=>{
 const browser=await chromium.launch({channel:process.env.CHANNEL||(process.platform==='win32'?'msedge':undefined),headless:true});
 try{
  for(const [version,classic,slow] of [[300,false,'single-engine.js'],[300,true,'atelier.js'],[299,false,'single-engine.js']]){
   if(process.env.ONLY&&String(version)!==process.env.ONLY)continue;
   const page=await browser.newPage({viewport:{width:1366,height:840}}),errors=[];
   page.setDefaultTimeout(8500);page.on('pageerror',e=>errors.push(e.message));
   await page.route(/^https?:/,r=>r.abort());
   await page.addInitScript(isClassic=>{
    if(isClassic)localStorage.setItem('plan.studio.layout.294','classic');
    const trace=window.startTrace={hidden:0,exposed:0,shown:false};
    const frame=()=>{
     const el=document.querySelector('.app-header');
     if(el){
      const css=getComputedStyle(el);
      if(css.visibility==='hidden'||css.opacity==='0')trace.hidden++;
      else if(!window.PlanAtelier||!window.ProjectReview||document.readyState!=='complete')trace.exposed++;
      else trace.shown=true;
     }
     if(!trace.shown)requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
   },classic);
   let release;
   const gate=new Promise(r=>release=r);
   await page.route('**/'+slow+'*',async route=>{await gate;await route.continue()},{times:1});
   const loading=page.goto(entry(version),{waitUntil:'load'});
   try{
    await page.waitForFunction(()=>window.startTrace?.hidden>=4&&document.querySelector('.inspector-footer'));
    const state=await page.evaluate(()=>({
     overlay:document.elementFromPoint(20,20)?.closest('#studioOpening')!=null,
     dark:document.documentElement.hasAttribute('data-start-dark'),
     target:getComputedStyle(document.getElementById('projectName')).visibility,
     version:document.querySelector('.inspector-footer>span:last-child').textContent
    }));
    assert.deepEqual(state,{overlay:true,dark:classic,target:'hidden',version:'v5.9.'+version});
   }finally{release()}
   await loading;
   async function verify(){
    await page.waitForFunction(()=>!document.querySelector('#studioOpening')&&window.startTrace.shown);
    const state=await page.evaluate(()=>({
     flash:window.startTrace.exposed,rev:Studio.state().revision,light:document.body.classList.contains('at-light'),
     canvas:document.getElementById('cv').getBoundingClientRect().width>150&&document.getElementById('cv').width>150
    }));
    assert.deepEqual(state,{flash:0,rev:'5.9.'+version,light:!classic,canvas:true});
   }
   await verify();
   const plan=await page.evaluate(()=>{Studio.rename('Açılış kontrolü');Studio.flush();return JSON.stringify(Studio.state().s)});
   await page.reload();await verify();
   assert.deepEqual(await page.evaluate(()=>[Studio.state().projectName,JSON.stringify(Studio.state().s)]),['Açılış kontrolü',plan]);
   assert.deepEqual(errors,[]);await page.close();
   console.log(version,classic?'classic':'light','slow module + reload + project recovery OK');
  }
  if(process.env.ONLY==='299')return;
  for(const file of ['studio-opening.js','single-engine.js','atelier.css']){
   const page=await browser.newPage();page.setDefaultTimeout(7500);
   await page.route('**/'+file+'*',r=>r.abort(),{times:1});
   await page.goto(entry(300));
   const state=file==='studio-opening.js'?'missing':'error';
   await page.waitForSelector('html[data-ps-start="'+state+'"] #studioOpening a');
   assert((await page.locator('#studioStartText').textContent()).includes(file));
   assert(!(await page.locator('.app-header').isVisible()));
   await page.locator('#studioOpening a').click();
   await page.waitForFunction(()=>window.PlanAtelier&&!document.querySelector('#studioOpening'));
   assert.equal(await page.evaluate(()=>Studio.state().revision),'5.9.300');
   await page.close();console.log('missing',file,'and retry OK');
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack.slice(0,550));process.exitCode=1});
