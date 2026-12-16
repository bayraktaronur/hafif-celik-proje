// Run from the repository root. No user drawing, downloads or saved browser profile needed.
const assert=require('node:assert/strict');
const path=require('node:path'),{pathToFileURL}=require('node:url');
let pw;
try{pw=require('playwright')}catch{pw=require(path.resolve(path.dirname(process.execPath),'../node_modules/playwright'))}
(async()=>{
 const browser=await pw.chromium.launch({headless:true,args:['--disable-webgl'],executablePath:process.env.EDGE_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
 try{
  const p=await browser.newPage({viewport:{width:1512,height:930},deviceScaleFactor:1.25});
  const errors=[],m=p.mouse;
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(pathToFileURL(path.resolve('taslaklar/odak-atolyesi/prefabrik-251.html')).href);
  await p.waitForFunction(()=>window.PrefabOmega60&&G.rooms.length>0);
  const center=async selector=>{
    const r=await p.locator(selector).boundingBox();
    const point=[Math.floor(r.x+r.width*.42),Math.floor(r.y+r.height*.45)];
    await m.move(...point);return point;
  };
  const wait=()=>p.waitForTimeout(240);
  const state=()=>p.evaluate(()=>[G.pan.x,G.pan.y,G.zoom,G.panning]);
  const snapshot=()=>p.evaluate(()=>JSON.stringify([G.nodes,G.segs,G.elemanlar,PrefabOmega60.build().parts.map(o=>o.mm)]));
  const data=await snapshot(),[x,y]=await center('#cv'),start=await state();
  await m.wheel(0,-120);await wait();assert((await state())[2]>start[2]);
  await m.wheel(0,120);await wait();assert(Math.abs((await state())[2]-start[2])<1e-6);
  const mid={button:'middle'};
  await m.down(mid);await m.move(x+40,y+30);await m.wheel(0,-100);await wait();
  const a=await state();
  await m.move(x+45,y+30);await m.up(mid);
  const d=await state();
  assert(Math.abs(d[0]-a[0]-5)<1&&Math.abs(d[1]-a[1])<1&&!d[3]);
  await p.click('#single-ceiling');await p.click('#omegaRoof');
  const [ox,oy]=await center('#omegaPlot');
  const matrix=()=>p.evaluate(()=>{const a=document.getElementById('omegaPlot').getScreenCTM();return [a.a,a.e,a.f]});
  const orig=await matrix();
  await m.wheel(0,-120);await wait();
  const scaled=await matrix();
  assert(scaled[0]>orig[0]&&Math.abs((ox-orig[1])*scaled[0]/orig[0]+scaled[1]-ox)<.1);
  await m.down(mid);await m.move(ox+36,oy+32);await m.up(mid);
  const moved=await matrix();assert(Math.abs(moved[1]-scaled[1]-36)<1);
  await p.locator('#omegaRows button').first().click();assert.deepEqual(await matrix(),moved);
  await p.click('#omegaFit');assert.deepEqual(await matrix(),orig);await p.click('#omegaClose');
  await p.click('#single-model');await p.waitForFunction(()=>Scene3D.stats.backend==='software');
  const result=await p.evaluate(()=>{
    const c=document.createElement('canvas');c.width=1000;c.height=600;
    return RoofStudio.renderImage(c,{background:'light',frame:'fit',grid:false});
  });
  assert(result.presentation&&result.triangles>0&&result.width===1000);
  assert.equal(data,await snapshot());assert.deepEqual(errors,[]);
  console.log('PASS • wheel, middle-drag, omega, no-WebGL output and original plan');
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
