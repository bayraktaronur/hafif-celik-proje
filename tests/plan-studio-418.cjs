// Synthetic roofs only. No customer files, drawings or pricing.
'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_PATH||undefined});
 const errors=[];
 try{
  const p=await browser.newPage({offline:true,viewport:{width:1500,height:920}});
  p.setDefaultTimeout(16000);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('dialog',d=>d.accept());
  await p.goto(pathToFileURL(path.resolve(__dirname,'../taslaklar/odak-atolyesi/prefabrik-418.html')).href);
  await p.click('#homeNew');await p.fill('#nameBox','Makas denetimi');await p.click('#rename .primary');
  await p.waitForFunction(()=>document.querySelector('iframe.active')?.contentWindow?.Studio?.state()?.projectName==='Makas denetimi');
  const f=await(await p.$('iframe.active')).contentFrame();
  const result=await f.evaluate(()=>{
    const seed=Studio.state(), make=(id,x,y,w,d)=>({id,name:id,type:'besik',group:'ana',x,y,w,d,h:250,angle:0,pitch:28,ridge:50,wallTop:250,datum:'trim',fasciaDepth:12,eaves:[27,27,34,34],material:'sandvic',parapet:0,gutters:true,width:100,packageArea:2.52,fire:5,allowance:0,maxLength:0,lap:20});
    const A=make('long',0,0,502,753), B=make('short',502,0,125.5,251);B.eaves[0]=0;
    function run(roofs){
     Studio.loadProject(PlanProject.validate({...seed,catiYon:roofs[0].angle===90?'dikey':'yatay',roofs:structuredClone(roofs)}));
     return G.roofs.flatMap(RoofWorkflow.trusses);
    }
    const frames=run([A,B]);
    const special=frames.find(t=>t.bayJoin),front=frames.find(t=>t.bayOuter);
    const summ=ts=>[ts.length,ts.filter(t=>t.bayJoin).length,ts.filter(t=>t.bayOuter).length];
    const plan=makasAnaliz().makaslar;
    const scene=RoofStudio.reviewScene().filter(f=>f.kind==='trussU'&&!f.steelWeb);
    const common=scene.filter(f=>Math.abs(f.poly[0].x-502)<3);
    const unique=new Set(common.map(f=>f.poly.map(p=>[p.x,p.y,p.z].map(v=>v.toFixed(4)).join('/')).sort().join('|')));
    const j=special?.bayJoin;
    // All internal U vertices must be on or below the underside of the common inclined U.
    const slope=A.pitch/100,cos=1/Math.hypot(1,slope);
    const clearance=common.slice(26).flatMap(s=>s.poly).map(p=>10*(RoofCore.height(j.common,p)-p.z)*cos);
    const depth=RoofCore.layers(G.roofs[0],!!G.opt.osb).reduce((v,l)=>v+(l.id==='osb'?1.2:.08),.12);
    const margin=Math.min(...clearance)-depth*10*cos-96.3;
    const sheets=RoofMount.capture().zones.map(z=>z.frames.map(m=>[m.type,m.key,m.bayDistance||0]));
    const list=LoadingList.calculate().rows.filter(r=>r.sources.some(s=>s.roofTransfer==='frame')).map(r=>[r.name,r.calculated,r.qty]);
    const review=ProjectReview.steelOnly().list.filter(t=>t.kind==='trussU').map(t=>t.name);
    const full=ProjectReview.current().list.filter(t=>t.kind==='trussU').map(t=>t.name);
    G.opt.tieLines=[{zone:B.id,offset:65}];
    const ties=JobSpec.ties(G.roofs[1]).map(t=>[t.p,t.q,t.pair,t.mm]);
    G.opt.tieLines=[];
    const saved=Studio.state();
    Studio.loadProject(PlanProject.validate(saved));
    const restored=summ(G.roofs.flatMap(RoofWorkflow.trusses));
    const mirror=run([{...B,y:502},A]);
    const reverse=run([A,{...B,x:-125.5,eaves:[27,0,34,34]}]);
    const rotated=run([{...A,angle:90,x:753},{...B,angle:90,x:753,y:502}]);
    const opposite=run([A,{...B,angle:180,x:627.5,y:251,eaves:[27,0,34,34]}]);
    const longer=run([A,{...B,w:251}]);
    const separate=[{pitch:30},{h:260,wallTop:260},{wallTop:235},{x:503},{x:501},{y:50},{d:A.d},{angle:90},{eaves:[0,27,32,32]},{ridge:48}].map(delta=>summ(run([A,{...B,...delta}])));
    run([A,B]);G.roofs[1].h+=10;
    separate.push(summ(G.roofs.flatMap(RoofWorkflow.trusses)));
    const cleared=summ(run([A]));
    return {counts:summ(frames),heads:frames.filter(t=>t.trussKind==='head').length,frontGap:plan.at(-1).aralik,station:plan.map(t=>t.pos),
      planNames:plan.map(t=>t.label).filter(Boolean),front:front?.bayOuter.depth,
      shared:common.length,distinct:unique.size,margin,faces:scene.length,sheets,list,review,full,ties,restored,
      turns:[mirror,reverse,rotated,opposite,longer].map(summ),sides:[j?.atStart,mirror.find(t=>t.bayJoin)?.bayJoin.atStart],separate,cleared};
  });
  assert.deepEqual(result.counts,[6,1,1]);assert.equal(result.heads,3);
  assert.deepEqual(result.station,[0,125.5,251,376.5,502,627.5]);
  assert.deepEqual(result.planNames,['Özel baş makas','Cumba baş makas']);
  assert.equal(result.frontGap,125.5);assert.equal(result.front,125.5);assert.equal(result.shared,39);assert.equal(result.distinct,39);
  assert.equal(result.faces,6*26+13);assert.ok(Math.abs(result.margin)<1e-5,'Üst U birleşimi '+result.margin);
  assert.deepEqual(result.sheets[0].at(-1),['Özel baş','M05',0]);
  assert.deepEqual(result.sheets[1],[['Cumba baş','M01',1255]]);
  assert.deepEqual(result.list,['Baş makas','Orta makas','Özel baş makas','Cumba baş makas'].map((k,i)=>[k+' — yerleşim',i===1?3:1,null]));
  assert.equal(result.review.length,6);assert.deepEqual(result.review,result.full);
  assert.match(result.review[4],/M05 · Özel baş makas/);assert.match(result.review[5],/M01 · Cumba baş makası/);
  assert.deepEqual(result.ties,[[{x:502,y:65},{x:627.5,y:65},'Özel baş–M01',1255]]);
  assert.deepEqual(result.restored,[6,1,1]);
  assert.deepEqual(result.turns,[[6,1,1],[6,1,1],[6,1,1],[6,1,1],[7,1,1]]);
  assert.deepEqual(result.sides,[true,false]);
  for(const a of result.separate)assert.deepEqual(a.slice(1),[0,0]);
  assert.deepEqual(result.cleared,[5,0,0]);
  console.log('PASS · Ortak özel baş ve dış cumba başı, ters yönler, U profilleri, montaj ve liste doğrulandı.');
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
