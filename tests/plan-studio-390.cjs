// Run with Node and Playwright. Uses only synthetic cm geometry.
const path=require('node:path'),{chromium}=require('playwright');
const assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const {BROWSER_PATH,PS_APP}=process.env;
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:BROWSER_PATH||undefined});
 try{
  const page=await b.newPage({offline:true,viewport:{width:1560,height:940}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(20000);
  await page.goto(pathToFileURL(PS_APP||path.resolve(__dirname,'../taslaklar/odak-atolyesi/prefabrik-390.html')).href);
  await page.click('#homeNew');await page.fill('#nameBox','Veranda');await page.check('#psStartSpecs');await page.click('#rename .primary');
  await page.waitForFunction(()=>document.querySelector('iframe.active')?.contentWindow?.PlanExport);
  const f=await(await page.$('iframe.active')).contentFrame();
  page.on('dialog',d=>d.accept());
  await f.locator('#customerEditor').waitFor();await f.click('#customerEditor footer [data-cancel]');
  const report=await f.evaluate(()=>{
   const K=KitchenLayout,assert=(v,msg)=>{if(!v)throw Error(msg)},near=(x,y)=>Math.abs(x-y)<.001;
   const $=id=>document.getElementById(id);
   const fixture=(kind,x,y,w,d,angle=0)=>({id:'kf-'+kind,kind,x,y,w,d,angle,locked:false,mirror:false});
   const counter={id:'top',points:[{x:0,y:0},{x:280,y:0},{x:280,y:60},{x:0,y:60}],runs:[{x:140,y:30,length:280,angle:0}]};
   const data=Studio.state();
   Studio.loadProject(PlanProject.validate(JSON.parse(JSON.stringify({...data,counters:[counter],fixtures:[
    fixture('hob',120,30,60,50),fixture('oven',120,30,60,60),fixture('kitchenIsland',400,220,160,90)
   ]}))));
   function snapshot(){
    return JSON.stringify([G.seciliTip,G.secili?.id,G.tool,G.hist.length,Studio.state(),document.querySelector('#kitchenPane [data-tab][aria-pressed=true]')?.dataset.tab]);
   }
   function verify(id){
    const before=snapshot(),b=$(id),note=$(id+'Note');
    assert(b?.textContent==='İmalat'&&b.type==='button'&&note.hidden,'button '+id);
    b.click();
    assert(!note.hidden&&note.textContent==='Henüz aktif değil'&&b.getAttribute('aria-expanded')==='true','status');
    assert(snapshot()===before,'changed project');
    b.click();assert(note.hidden&&snapshot()===before,'dismiss');
   }
   KitchenPanel.choose(G.counters[0],'counter');verify('kpProduction');
   $('kpProduction').click();document.querySelector('#kitchenPane [data-tab=detail]').click();
   assert($('kpProductionNote').hidden,'tab change');
   const field=$('ceL');field.value='273';verify('kpProduction');assert(field.value==='273','draft preserved');
   for(const g of G.fixtures){KitchenPanel.choose(g);verify('kpProduction')}

   return Studio.state().revision;
  });
  await f.getByText('Donatı',{exact:true}).filter({visible:true}).first().click();
  await f.getByText('Mutfak',{exact:true}).filter({visible:true}).first().click();
  await f.click('#kitchenProduction');
  assert.equal(await f.locator('#kitchenProductionNote').innerText(),'Henüz aktif değil');
  await f.click('#kitchenMenu [data-close]');
  await f.getByText('Mutfak',{exact:true}).filter({visible:true}).first().click();
  assert(await f.locator('#kitchenProductionNote').isHidden());
  await f.click('#kitchenMenu [data-close]');
  assert.equal(report,'5.9.390');assert.deepEqual(errors,[]);
  console.log('PASS kitchen-only production placeholder, counter, draft, hob, oven, island and kitchen menu');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
