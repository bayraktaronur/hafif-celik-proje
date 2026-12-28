// Optional offline Playwright integration test. Sample files stay on the operator’s computer.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_PATH||undefined});
 try{
 const errors=[],totals=[0,0],folder=process.env.PS_CATALOG;
 assert(folder,'PS_CATALOG must point to the local 375 sample folders.');
 const version='375';
 for(const id of ['P511','P538','P528','P531','P717','P718','P724','P725']){

  const page=await browser.newPage({offline:true,viewport:{width:1440,height:910}});page.on('pageerror',e=>errors.push(e.message));
  const dir=fs.readdirSync(folder).find(d=>d.startsWith(id+'-'));
  await page.goto(pathToFileURL(path.resolve(folder,dir,id+'-Plan-Studio.html')).href);
  await page.waitForFunction(()=>document.querySelector('iframe.active')?.contentWindow?.CommandUI);
  const f=await(await page.$('iframe.active')).contentFrame();
  for(let i=0;i<(id.startsWith('P7')?2:1);i++){
   if(i)await f.click('#atFloors [data-at="floor:1"]');
   await f.waitForFunction(i=>(G.building?.active||0)===i,i);
   const r=await f.evaluate(()=>{
    const shape=()=>{const j=Studio.state();return JSON.stringify([j.n,j.s,j.r,j.roofs,j.fixtures,j.electricPlan,j.annotations,j.opt.ceilingMode]);};
    const inspect=()=>{
     const plan=PrefabOmega60.build(),list=LoadingList.calculate(),j=Studio.state();
     const spans=list.rows.flatMap(r=>r.sources.filter(s=>s.omegaSpan).map(s=>s.omegaSpan)).map(({a,b})=>[a.x,a.y,b.x,b.y]).sort();
     const voids=plan.voids||[],cut=plan.parts.filter(p=>p.stairTrim).length;
     const through=plan.parts.filter(p=>voids.some(h=>Math.max(p.a.x,p.b.x)>h.x+.001&&Math.min(p.a.x,p.b.x)<h.x+h.w-.001&&Math.max(p.a.y,p.b.y)>h.y+.001&&Math.min(p.a.y,p.b.y)<h.y+h.h-.001)).length;
     const released=list.rows.filter(r=>r.sources.some(s=>s.omegaSpan?.stairTrim)&&r.qty!=null).length;
     const parts=plan.parts.map(({a,b})=>[a.x,a.y,b.x,b.y]).sort();
     return {cut,through,released,voids,n:parts.length,step:plan.cfg.step,risk:plan.parts.filter(p=>p.edgeRisk).length,parts,load:spans.length,equal:JSON.stringify(parts)===JSON.stringify(spans),rows:list.rows.filter(r=>!/omega/i.test(r.name)).map(r=>[r.name,r.size,r.calculated,r.qty]).sort(),geo:shape(),notes:plan.notes};
    };
    const before=inspect();
    const other=()=>JSON.stringify(Studio.state().building?.levels.filter((l,i)=>i!==G.building.active).map(l=>l.plan.opt?.omega60Type)||[]);
    const was=other();
    PrefabOmega60.open();const $=id=>document.getElementById('omega'+id);
    $('Type').value='reverse';$('Type').dispatchEvent(new Event('change',{bubbles:true}));
    const preview=inspect();$('Save').click();$('Close').click();
    const reverse=inspect(),stable=was===other();
    geriAl();const undo=inspect();return {before,reverse,stable,preview:JSON.stringify(before)===JSON.stringify(preview),undo:JSON.stringify(before)===JSON.stringify(undo)};
   });
   const k=id+'-'+i;
   const {before,reverse}=r;
   assert.equal(before.step,125.5);assert.equal(reverse.step,60);
   assert.equal(reverse.geo,before.geo);
   assert.deepEqual(reverse.rows,before.rows,k+' non-omega changes');
   for(const q of [before,reverse]){
    assert(!q.through&&!q.released,k+' stair opening / unconfirmed shipment');
    assert.equal(q.voids.length,id.startsWith('P7')&&!i?1:0);
    assert(q.equal,k+' geometry vs takeoff');
   }
   if(k==='P718-0')assert(before.cut>0,'Parallel edge guard missing');
   assert(r.stable&&r.preview&&r.undo,k+' isolation, preview, undo');
   totals[0]+=before.n;totals[1]+=reverse.n;
   console.log(k,before.n,reverse.n);
  }
  await page.close();
 }
 assert.deepEqual(totals,[149,410]);
 assert.deepEqual(errors,[]);console.log('PASS 12 floors');
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1})