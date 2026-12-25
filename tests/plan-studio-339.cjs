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
 const url=pathToFileURL(path.join(__dirname,'../taslaklar/odak-atolyesi/prefabrik-339.html')).href;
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
  assert.match(await L('#re-result').innerText(),/2 × 308,75 cm net/);
  const joint=()=>run(w=>{
   const beams=w.JobSpec.structure().filter(j=>j.joint?.role==='front');
   const stock=w.LoadingList.calculate().rows.filter(r=>r.name==='Baş makas kirişi');
   const seats=w.RoofMount.capture().zones[0].frames.map(f=>f.postSeat?.body).filter(Boolean);
   const d=w.ProjectReview.current();
   const R=w.RoofStudio,items=R.planStructure(),sheets=R.betopanTakeoff(),skins=items.filter(a=>a.mountedGable&&a.omegaPocket);
   const ends=[...new Set(skins.map(a=>a.omegaPocket.label))];
   const measured=ends.map(label=>{
    const axis=['Ön alın','Arka alın'].includes(label)?'y':'x',sgn=['Ön alın','Sağ alın'].includes(label)?1:-1;
    const along=p=>sgn*p[axis];
    const pts=skins.filter(a=>a.omegaPocket.label===label).flatMap(a=>a.poly);
    const hi=Math.max(...pts.map(along)),lo=Math.min(...pts.map(along)),floor=Math.min(...pts.map(p=>p.z));
    const metal=part=>items.filter(a=>a.kind==='gableOmega'&&a.part===part&&Math.abs(along(a.poly[0])-hi)<2).flatMap(a=>a.poly);
    const lip=metal('outerLip'),web=metal('outerWeb'),foot=metal('outerReturn');
    return [hi-lo,Math.min(...lip.map(along))-hi,lo-Math.max(...web.map(along)),
     floor-Math.max(...foot.map(p=>p.z)),Math.max(...lip.map(p=>p.z))-floor,
     Math.max(...lip.map(p=>p.z))-Math.min(...foot.map(p=>p.z))].map(n=>Math.round(n*100)/10);
   });
   const packed=d.list.filter(a=>a.pocket).map(a=>[a.pocket.insertMm,a.mat.length,a.detail.includes('19 mm')]);
   const takeoff=R.planStructure(true).filter(a=>a.omegaPocket).flatMap(a=>a.poly);
   const pocket={ends,measured,packed,floor:Math.min(...takeoff.map(p=>p.z)),qty:sheets.qty,count:sheets.pieces.length,area:sheets.area};
   const bounds={};
   let first=0;
   for(const part of d.list){
    if(part.kind==='jobFrame'){
     const vertices=new Set();
     for(let i=first;i<part.end;i+=4)for(let j=0;j<3;j++)vertices.add(d.tri[i+j]);
     if(part.mat.length!==1||!d.materials[part.mat[0]].pending)throw Error('Teyit ve malzeme eşleşmesi '+part.name);
     bounds[part.name.split(' ')[0]]=[0,1,2].map(k=>{
      const c=[...vertices].map(i=>d.xyz[3*i+k]/100);
      return [Math.min(...c),Math.max(...c)];
     });
    }
    first=part.end;
   }
   return {pocket,beams:beams.map(j=>[j.mm,j.axisMm]),stock:stock.map(r=>[r.qty,r.netMm,r.cutAllowanceMm,r.shipLengthMm]),seats,bounds};
  });
  const verify=async n=>{
   const j=await joint();
   assert.deepEqual(j.pocket.ends.sort(),vertical?['Arka alın','Ön alın']:['Sağ alın','Sol alın']);
   assert.deepEqual(j.pocket.measured,Array(2).fill([8,1.5,1.5,0,19,20]));
   assert.deepEqual(j.pocket.packed,Array(2).fill([19,1,true]));
   assert.equal(j.pocket.floor,247.1);
   assert.equal(j.pocket.qty,5);assert.equal(j.pocket.count,12);
   assert(Math.abs(j.pocket.area-10.367528125)<1e-6);
   assert.deepEqual(j.beams,Array(2*n).fill([3087.5,3187.5]));
   assert.deepEqual(j.seats,Array(n).fill({axisMm:6375,netMm:[3087.5,3087.5],side:100}));
   assert.deepEqual(j.stock,[[2*n,3087.5,100,3187.5]]);
   assert.equal(Object.keys(j.bounds).length,n*16);
   const x=vertical?0:1,y=1-x;
   for(let i=1;i<=n;i++){
    const at=code=>j.bounds[code],k='K0'+i,b='B0'+i;
    const a=at(b+'-01'),c=at(b+'-02'),mid=at(k+'-02');
    assert.deepEqual(a[x],[5,313.75]);assert.deepEqual(c[x],[323.75,632.5]);
    assert.equal(a[x][1],mid[x][0]);assert.equal(c[x][0],mid[x][1]);
    assert.equal(at('U-'+b+'-01-B')[x][1],mid[x][0]);
    assert.equal(at('U-'+b+'-02-A')[x][0],mid[x][1]);
    for(const [end,suffix] of [[0,'A'],[1,'B']]){
     const post=at(k+'-0'+(end?3:1)),side=at('Y'+k+suffix),front=end?c:a;
     assert.equal(front[x][end],post[x][1-end]);
     assert.deepEqual(front[y],post[y]);assert.equal(post[2][1],front[2][1]);
     assert.deepEqual(side[x],post[x]);assert.deepEqual(side[2],front[2]);
     assert.equal(side[y][i===1?1:0],post[y][i===1?0:1]);
     assert.equal(side[y][1]-side[y][0],173);
     const U=at('U-Y'+k+suffix);
     assert(U[2][0]>side[2][0]&&U[2][1]<side[2][1]);
     assert(U[x][0]>side[x][0]&&U[x][1]<side[x][1]);
    }
    for(const j of [1,2,3]){
     const f=at('F0'+i+'-0'+j),p=at(k+'-0'+j);
     assert.deepEqual(f.map(t=>t[1]-t[0]),[20,20,.5]);
     assert.equal(p[2][0],f[2][1]);assert.equal(p[2][1]-f[2][0],250);
    }
   }
  };
  await verify(1);
  const checks=await run(w=>{
   const G=w.G,P=w.PrefabGable,l=G.opt.frameLines[0],z=G.roofs[0];
   const a={...l,h:150,z:235,faceJoints:false};P.upgrade(a);P.upgrade(a);
   const x=l.x+(l.x2-l.x)/4,y=l.y+(l.y2-l.y)/4;
   const bad=[l,{x,y,x2:x,y2:y,count:1,side:100,z:250,beam:false}];
   let message='';try{P.row(P.plans(z)[0],34,l)}catch(e){message=e.message}
   return [P.placementIssue(bad),P.seat(z,P.plans(z)[0],bad).supported,message,a.z,a.h,P.postHeight(a)];
  });
  assert.match(checks[0],/ön kirişle/);assert.equal(checks[1],false);assert.match(checks[2],/flanş/);assert.deepEqual(checks.slice(3),[240,100,250]);
  await run(w=>w.SingleStorey.show('model'));
  await click('#psJoint');await L('#postDetail canvas').waitFor();
  assert.equal(await L('#postDetail select option').count(),3);
  await L('#postDetail select').selectOption('1');
  assert.match(await L('#postDetail #where').innerText(),/ORTA/);
  assert.equal(await L('#postDetail [data-pos="1"]').isVisible(),false);
  await click('#postDetail [data-pos="-1"]');
  assert.match(await L('#postDetail #legend').innerText(),/200 × 200 × 5 mm/);
  await click('#postDetail #close');
  await click('#psSideBeams');
  assert(await L('#re-returns').isChecked());
  await L('#re-returns').uncheck();await click('#re-save');
  const off=await joint();assert(!off.bounds.YK01A);assert.deepEqual(off.beams,Array(2).fill([3087.5,3187.5]));assert(!off.bounds['U-YK01A']);
  await click('#roofUndo');await verify(1);
  const cases=await run(w=>{
   const z=w.G.roofs[0],l=w.G.opt.frameLines[0],P=w.PrefabGable;
   const reversed={...l,x:l.x2,y:l.y2,x2:l.x,y2:l.y};
   const check=(side,b,h)=>{
    const test={...reversed,side,w:b,h,z:250-h/10},issues=[];
    const returns=P.returns(z,[test],issues);
    return [P.beamBody(test).parts[0].netMm,returns.map(t=>t.netMm),issues.map(s=>s.includes('kısmen açık'))];
   };
   return [P.beamBody({...l,gableOwner:null}),P.beamBody({...l,count:0}),P.beamBody(reversed).parts[0].p,P.beamBody(l).parts[1].q,
    check(120,100,150),check(100,120,150),check(100,100,80),check(80,100,150)];
  });
  assert.deepEqual(cases.slice(0,2),[null,null]);assert.deepEqual(cases[2],cases[3]);
  assert.deepEqual(cases.slice(4),[[3067.5,[1720,1720],[]],[3087.5,[1730,1730],[]],[3087.5,[1730,1730],[]],[3107.5,[1740,1740],[true,true]]]);
  await click('#re-layer [data-dir="'+(vertical?0:3)+'"]');
  await L('#re-value').fill('200');await L('#re-support').selectOption('auto');await click('#re-save');
  await verify(2);
  await run(w=>{const s=w.Studio.state();w.Studio.loadProject(JSON.parse(JSON.stringify(s)));w.SingleStorey.show('roof');});
  await verify(2);
 }
 assert.deepEqual(errors,[]);
 console.log('OK 339: seated gable board and omega on wall + beam, gable faces on all four sides, mesh, takeoff, mount, UI, custom profiles, free beams, undo and reload');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
