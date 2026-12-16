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
  await p.goto(pathToFileURL(path.resolve(process.argv[2]||'taslaklar/odak-atolyesi/prefabrik-254.html')).href);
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
  await m.dblclick(x+45,y+30,mid);await wait();assert(Math.abs((await state())[2]-start[2])<.001);
  await p.evaluate(()=>Prefab.mode('wall'));
  const range=await p.evaluate(()=>{
    const horizontal=G.segs.filter(s=>Math.abs(getNode(s.n1).y-getNode(s.n2).y)<1).sort((a,b)=>_segLen(b)-_segLen(a))[0];
    const a=getNode(horizontal.n1),b=getNode(horizontal.n2),c=toCv((a.x+b.x)/2,a.y),r=cv.getBoundingClientRect(),dx=Math.min(37,sc()*_segLen(horizontal)/5);
    return [horizontal.id,Math.floor(c.x+r.left-dx),Math.floor(c.y+r.top-29),Math.floor(c.x+r.left+dx),Math.floor(c.y+r.top+29)];
  });
  const [id,l,t,r,u]=range,selected=()=>p.evaluate(id=>G.selSegs.includes(id),id);
  await m.move(l,t);await m.down();await m.move(r,u,{steps:4});await m.up();
  assert(!await selected(),'left-to-right excludes partially crossed wall');
  await p.keyboard.press('Escape');
  await m.click(r,t);await m.move(l,u);await m.click(l,u);
  assert(await selected(),'right-to-left two-click crossing includes wall');
  await p.keyboard.down('Shift');await m.move(r,t);await m.down();await m.move(l,u);await m.up();await p.keyboard.up('Shift');
  assert(!await selected(),'Shift removes wall');
  await p.keyboard.press('Escape');
  const panelBox=await p.evaluate(()=>{
    Prefab.mode('panel');
    for(const run of pfAnaliz().runs)for(const slot of run.slots){
      const r=cv.getBoundingClientRect(),d=(slot.a+slot.b)/2,mid=toCv(run.ax+run.ux*d,run.ay+run.uy*d);
      const x=Math.round(mid.x),y=Math.round(mid.y),w=Math.abs(run.ux)>.5?13:31,h=w===13?31:13;
      if(x-w<20||y-h<45||x+w>r.width-20||y+h>r.height-48)continue;
      const a=hitTestAll(x+w,y-h),b=hitTestAll(x-w,y+h);
      if((!a||a.tip==='room')&&(!b||b.tip==='room'))return [x+r.left,y+r.top,w,h,Prefab.panelRef(run,slot).id];
    }
  });
  assert(panelBox);
  const [px,py,halfW,ph,pid]=panelBox;
  await m.move(px+halfW,py-ph);await m.down();await m.move(px-halfW,py+ph,{steps:3});await m.up();
  assert(await p.evaluate(id=>G.seciliTip==='panel'&&G.selPanels.some(p=>p.id===id),pid),'crossing selects an individual panel');
  await p.keyboard.press('Escape');await p.evaluate(()=>Prefab.mode('wall'));
  const snap=()=>p.evaluate(()=>G.snapGrid),snap0=await snap();await p.keyboard.press('F9');assert.notEqual(await snap(),snap0);await p.keyboard.press('F9');
  await p.keyboard.press('l');assert.equal(await p.evaluate(()=>G.tool),'duvar');
  await p.keyboard.press('Enter');assert.equal(await p.evaluate(()=>G.tool),'sec');
  await p.keyboard.press('Space');assert.equal(await p.evaluate(()=>G.tool),'duvar');
  await p.keyboard.press('Escape');assert.equal(await p.evaluate(()=>G.tool),'sec');
  const details=await p.evaluate(()=>{
    const wall=Wall3D.build();
    const entries=G.elemanlar.map(e=>{
      const faces=Wall3D.opening(e);
      return [faces.length,wall.surfaces.filter(s=>s.openingId===e.id&&s.material!=='panel').length];
    });
    const door={id:'testdoor',tip_:'kapi',kapiTip:'ic',en:80,yuk:205,penTip:'cift-kanat',mentese:'a'};
    const a=Wall3D.opening(door),b=Wall3D.opening({...door,mentese:'b'});
    return [entries,a.find(f=>f.color==='#455666').poly[0].x,b.find(f=>f.color==='#455666').poly[0].x];
  });
  assert(details[0].every(([a,b])=>a===b&&a>0));assert.notEqual(details[1],details[2]);
  for(const type of ['kapi','pencere']){
    const found=await p.evaluate(t=>{const e=G.elemanlar.find(e=>e.tip_===t);if(!e)return false;G.secili=e;G.seciliTip='eleman';updateSidebar();return true},type);
    if(!found)continue;
    await p.waitForFunction(()=>document.querySelector('#sbSelIc .join-stage canvas')?.width>300);
    await p.click('#sbSelIc [data-view=front]');await p.click('#sbSelIc .join-expand');
    await p.waitForFunction(()=>document.querySelector('#joinDetail canvas')?.width>500);
    await p.click('#joinDetail [data-view=plan]');assert(await p.locator('#joinDetail .join-stage>svg').isVisible());
    await p.click('#joinDetail [data-view=iso]');await p.keyboard.press('Escape');assert.equal(await p.locator('#joinDetail').count(),0);
  }
  await p.keyboard.press('Escape');assert.equal(await snapshot(),data);
  console.log('PASS plan navigation, selection, opening models, detail dialog');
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
  await p.waitForFunction(()=>RoofStudio.sceneStats.completed>0);
  const ink=await p.evaluate(()=>{
    const cv=document.getElementById('roofCanvas'),ctx=cv.getContext('2d');
    return [0,35,65].map(v=>{
      document.querySelector('[data-outline="'+v+'"]').click();
      const d=ctx.getImageData(0,0,cv.width,cv.height).data;
      let l=0;for(let i=0;i<d.length;i+=4)l+=d[i]+d[i+1]+d[i+2];
      return [Presentation3D.current().outlines,l];
    });
  });
  assert.deepEqual(ink.map(i=>i[0]),[0,35,65]);assert(ink[0][1]>ink[1][1]&&ink[1][1]>ink[2][1]);
  const [cx,cy]=await center('#roofCanvas'),cam=()=>p.evaluate(()=>RoofStudio.getCamera()),c0=await cam();
  const checkModel=async menu=>assert.deepEqual(await p.evaluate(()=>[
    document.getElementById('roofDialog').open,document.body.dataset.singleView,
    !document.getElementById('cameraMenu').hidden]),[true,'model',menu]);
  const settled=async()=>{
    await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    await p.waitForFunction(()=>RoofStudio.sceneStats.current);
  };
  const fingerprint=()=>p.evaluate(()=>{
    const cv=document.getElementById('roofCanvas');
    const px=new Uint32Array(cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data.buffer);
    let sum=0;for(const v of px)sum=(Math.imul(sum,31)+v)|0;
    return [Scene3D.stats.width,Scene3D.stats.height,Scene3D.stats.triangles,sum];
  });
  await m.click(cx,cy,{button:'right'});await checkModel(true);
  assert.deepEqual(await cam(),c0);await p.keyboard.press('Escape');await checkModel(false);
  const beforePan=await fingerprint();
  await m.down({button:'right'});await m.move(cx+45,cy+50,{steps:3});await m.up({button:'right'});
  assert.deepEqual(await cam(),c0);await checkModel(false);
  await p.keyboard.down('Shift');await m.down(mid);await m.move(cx+78,cy+29,{steps:3});await settled();
  const held=await fingerprint();assert.notEqual(held[3],beforePan[3]);
  await m.up(mid);await p.keyboard.up('Shift');await settled();assert.deepEqual(await fingerprint(),held);
  const c1=await cam();assert.equal(c1.yaw,c0.yaw);
  assert(Math.abs(c1.panX-c0.panX-33)<1&&Math.abs(c1.panY-c0.panY+21)<1);
  await m.down(mid);await m.move(cx+130,cy+20,{steps:3});await settled();
  const turned=await fingerprint();assert.notEqual(turned[3],held[3]);
  assert.deepEqual(turned.slice(0,3),beforePan.slice(0,3));
  await m.up(mid);await settled();assert.deepEqual(await fingerprint(),turned);assert.notEqual((await cam()).yaw,c1.yaw);
  await m.wheel(0,-120);await wait();assert((await cam()).zoom>c1.zoom);
  await p.keyboard.press('h');const c2=await cam();await m.down();await m.move(cx+110,cy+5);await m.up();await settled();
  assert.equal((await cam()).yaw,c2.yaw);assert(Math.abs((await cam()).panX-c2.panX+20)<1);
  await p.keyboard.press('z');const c3=await cam();await m.down();await m.move(cx+110,cy-31);await m.up();await settled();assert((await cam()).zoom>c3.zoom);
  await p.keyboard.press('Shift+z');await settled();assert.equal((await cam()).zoom,1);
  await p.keyboard.press('o');assert.equal(await p.locator('[data-navigation=orbit]').getAttribute('aria-pressed'),'true');
  await p.keyboard.press('Space');assert.equal(await p.locator('[data-navigation=pick]').getAttribute('aria-pressed'),'true');
  const pickCam=await cam();await m.click(cx,cy);assert.deepEqual(await cam(),pickCam);
  if(await p.locator('#joinDetail').count())await p.keyboard.press('Escape');
  await p.keyboard.press('o');
  const loaded=await p.evaluate(()=>G.roofs.length);
  if(loaded){
    for(const id of ['sandvic','trapez']){
      await p.selectOption('#finishMaterial',id);
      assert(await p.evaluate(v=>G.opt.kaplama===v&&G.roofs.every(r=>r.material===v)&&RoofStudio.model().cutList.every(r=>r.material===v),id));
    }
  }
  const trims=await p.evaluate(()=>{
    const original=G.roofs;
    try{
      return [0,31,90,177].map(angle=>{
        const z=RoofStudio.make({x:120,y:230,w:1000,d:800,pitch:angle===31?55:30,type:'besik',material:'trapez',angle,eaves:[30,30,30,30]});
        G.roofs=[z];const m=RoofStudio.model(),t=RoofStudio.trimSurfaces(m);
        const correct=t.filter(s=>s.kind==='vergeTrim').every(s=>s.poly.every(p=>{
          const f=m.faces.find(f=>RoofCore.contains(f.poly,p))||m.faces.find(f=>Math.abs(RoofCore.height(f,p)-p.z)<5);
          return f&&p.z-RoofCore.height(f,p)>RoofCore.ribHeight*Math.hypot(1,f.a,f.b);
        }));
        return [correct,t.filter(s=>s.kind==='vergeLip').length,t.some(s=>s.kind==='vergeTrim')];
      });
    }finally{G.roofs=original}
  });
  assert(trims.every(([raised,count,top])=>raised&&count===4&&top),JSON.stringify(trims));
  const result=await p.evaluate(()=>{
    const c=document.createElement('canvas');c.width=1000;c.height=600;
    return RoofStudio.renderImage(c,{background:'light',frame:'fit',grid:false});
  });
  assert(result.presentation&&result.triangles>0&&result.width===1000);
  assert.equal(data,await snapshot());assert.deepEqual(errors,[]);
  console.log('PASS • orbit, pan, context menu, held-frame quality, ink, wheel, omega, software output and original plan');
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
