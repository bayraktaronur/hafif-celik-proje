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
 const url=pathToFileURL(path.join(__dirname,'../taslaklar/odak-atolyesi/prefabrik-337.html')).href;
 await page.goto(url);
 await page.click('#homeNew');
 await page.fill('#nameBox','Modül testi');
 await page.click('#rename .primary');
 await page.waitForSelector('iframe.active');
 await page.waitForFunction(()=>document.querySelector('iframe.active')?.contentWindow?.Studio?.state()?.projectName==='Modül testi');
 page.on('dialog',d=>d.accept());
 const frame=page.locator('iframe.active').contentFrame(), L=s=>frame.locator(s), click=s=>L(s).click();
 const run=fn=>page.evaluate('('+fn+')(document.querySelector("iframe.active").contentWindow)');
 for(const vertical of [true,false]){
  await run('w=>{const vertical='+vertical+`;const d=w.Studio.state();
   d.sistem='prefabrik';d.catiYon=vertical?'dikey':'yatay';d.opt.frameLines=[];d.roofs=[];
   const v=[[0,0],[637.5,0],[637.5,690.25],[0,690.25]];
   d.n=v.map(([a,b],i)=>({id:'n'+i,x:vertical?a:b,y:vertical?b:a}));
   d.s=v.map((_,i)=>({id:'s'+i,n1:'n'+i,n2:'n'+((i+1)%4),k:10,elemanlar:[],kSabit:true,dis:true,pfSnap:true}));
   w.Studio.loadProject(d);w.SingleStorey.show('roof');
   const pts=[[-5,-5],[642.5,-5],[642.5,695.25],[-5,695.25]].map(([a,b])=>({x:vertical?a:b,y:vertical?b:a}));
   const z=w.RoofWorkflow.makeOutline(pts,{eave:30,eaveRule:{gableMm:220,sideMm:300},type:'besik',pitch:33,h:250});
   w.RoofStudio.add(z);}`);
  await click('#re-layer [data-dir="'+(vertical?2:1)+'"]');
  await L('#re-value').fill('200');assert(await L('#re-support').isVisible());
  assert.equal(await L('#re-support').inputValue(),'auto');await click('#re-save');
  assert.match(await L('#re-result').innerText(),/dıştan dışa 647,5 cm/);
  const joint=()=>run(w=>{
   const beams=w.JobSpec.structure().filter(j=>j.bodyMm);
   const stock=w.LoadingList.calculate().rows.filter(r=>r.name==='Baş makas kirişi');
   const seats=w.RoofMount.capture().zones[0].frames.map(f=>f.postSeat?.body).filter(Boolean);
   const d=w.ProjectReview.current();
   const bounds={};
   let first=0;
   for(const part of d.list){
    if(part.kind==='jobFrame'){
     const vertices=new Set();
     for(let i=first;i<part.end;i+=4)for(let j=0;j<3;j++)vertices.add(d.tri[i+j]);
     bounds[part.name.split(' ')[0]]=[0,1,2].map(k=>{
      const c=[...vertices].map(i=>d.xyz[3*i+k]/100);
      return [Math.min(...c),Math.max(...c)];
     });
    }
    first=part.end;
   }
   return {beams:beams.map(j=>[j.mm,j.axisMm]),stock:stock.map(r=>[r.qty,r.size]),seats,bounds};
  });
  const verify=async n=>{
   const j=await joint();
   assert.deepEqual(j.beams,Array(n).fill([6475,6375]));
   assert.deepEqual(j.seats,Array(n).fill({axisMm:6375,bodyMm:6475}));
   assert.equal(j.stock.length,1);assert.equal(j.stock[0][0],n);
   assert.match(j.stock[0][1],/aks 6\.375 mm · dıştan dışa 6\.475 mm/);
   const x=vertical?0:1,y=1-x;
   for(let i=1;i<=n;i++){
    const b=j.bounds['B0'+i];
    assert.deepEqual(b[x],[-5,642.5]);
    for(const [end,suffix] of [[0,'A'],[1,'B']]){
     const p=j.bounds['K0'+i+'-0'+(end?3:1)],side=j.bounds['YK0'+i+suffix];
     assert.equal(b[x][end],p[x][end]);
     assert.deepEqual(b[y],p[y]);assert.equal(p[2][1],b[2][0]);
     assert.deepEqual(side[x],p[x]);assert.equal(side[2][1],b[2][1]);
     assert.equal(side[y][i===1?1:0],b[y][i===1?0:1]);
    }
   }
  };
  await verify(1);
  await run(w=>w.SingleStorey.show('model'));await click('#psSideBeams');
  assert(await L('#re-returns').isChecked());
  await L('#re-returns').uncheck();await click('#re-save');
  const off=await joint();assert(!off.bounds.YK01A);assert.deepEqual(off.beams,[[6475,6375]]);
  await click('#roofUndo');await verify(1);
  const cases=await run(w=>{
   const z=w.G.roofs[0],l=w.G.opt.frameLines[0],P=w.PrefabGable;
   const reversed={...l,x:l.x2,y:l.y2,x2:l.x,y2:l.y};
   const check=(side,b,h)=>{
    const test={...reversed,side,w:b,h,z:250-h/10},issues=[];
    const returns=P.returns(z,[test],issues);
    return [P.beamBody(test).bodyMm,returns.map(t=>t.netMm),issues.map(s=>s.includes('kısmen açık'))];
   };
   return [P.beamBody({...l,gableOwner:null}),P.beamBody({...l,count:0}),P.beamBody(reversed).p,P.beamBody(l).q,
    check(120,100,150),check(100,120,150),check(100,100,80),check(80,100,150)];
  });
  assert.deepEqual(cases.slice(0,2),[null,null]);assert.deepEqual(cases[2],cases[3]);
  assert.deepEqual(cases.slice(4),[[6495,[1730,1730],[]],[6475,[1720,1720],[]],[6475,[1730,1730],[false,false]],[6455,[1730,1730],[true,true]]]);
  await click('#re-layer [data-dir="'+(vertical?0:3)+'"]');
  await L('#re-value').fill('200');await L('#re-support').selectOption('auto');await click('#re-save');
  await verify(2);
  await run(w=>{const s=w.Studio.state();w.Studio.loadProject(JSON.parse(JSON.stringify(s)));w.SingleStorey.show('roof');});
  await verify(2);
 }
 assert.deepEqual(errors,[]);
 console.log('OK 337: gable faces on all four sides, mesh, takeoff, mount, UI, custom profiles, free beams, undo and reload');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
