// Run with Node and Playwright. Set BROWSER_PATH to use a system Chromium build.
const {chromium} = require('playwright');
const {pathToFileURL} = require('node:url');
const path = require('node:path');
const assert = require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_PATH||undefined});
 try{
 const page=await browser.newPage({viewport:{width:1420,height:860}});
 page.setDefaultTimeout(5500);const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 const url=pathToFileURL(path.join(__dirname,'../taslaklar/odak-atolyesi/prefabrik-353.html')).href;
 await page.goto(url);
 await page.click('#homeNew');
 await page.fill('#nameBox','Modül testi');
 await page.click('#rename .primary');
 await page.waitForSelector('iframe.active');
 await page.waitForFunction(()=>document.querySelector('iframe.active')?.contentWindow?.Studio?.state()?.projectName==='Modül testi');
 page.on('dialog',d=>d.accept());
 const frame=page.locator('iframe.active').contentFrame(), L=s=>frame.locator(s), click=s=>L(s).click();
 const run=fn=>page.evaluate('('+fn+')(document.querySelector("iframe.active").contentWindow)');
 await run(w=>{
  const d=w.Studio.state();
  d.sistem='prefabrik';d.catiYon='dikey';d.opt.frameLines=[];d.roofs=[];d.opt.osb=false;
  const v=[[0,0],[600,0],[600,480],[0,480]];
  d.n=v.map(([x,y],i)=>({id:'n'+i,x,y}));
  d.s=v.map((_,i)=>({id:'s'+i,n1:'n'+i,n2:'n'+((i+1)%4),k:10,elemanlar:[],kSabit:true,dis:true,pfSnap:true}));
  d.e=[];w.Studio.loadProject(d);
  d.opt.frameLines=[{x:0,y:680,x2:600,y2:680,count:4,postPoints:[0,240,360,600].map(x=>({x,y:680})),beam:true,planFrame:true,z:240,w:100,h:100,profile:'Kutu',side:100,post:'Kutu',planKey:'plbeam',verandaFace:'s2'}];
  d.opt.postWalls=[0,2].map(j=>({id:'postwall-'+j,a:{line:'plbeam',j},b:{line:'plbeam',j:j+1},from:0,to:0,remainderFirst:false,heightCm:125}));
  w.Studio.loadProject(d);w.Studio.fit();
 });
 const wait=(ms=160)=>page.waitForTimeout(ms);
 const open=async()=>{await run(w=>{w.FoundationUI.open()});await wait()};
 const near=(a,b)=>assert(Math.abs(a-b)<.00001,a+' != '+b);
 const report=()=>run(w=>{
  const f=w.G.foundation,g=w.EntryShape.geometry(f,f.landings[0]),D=w.FoundationData;
  const totals=D.totals(f),b=D.boundary(f);
  return {axis:g.axis,width:g.r.len,area:w.VerandaArea.total(),maxR:g.maxR,edge:f.landings[0].edge,pad:f.edgeMargins,offset:f.landings[0].offset,follow:f.landings[0].follow,orphan:!!f.landings[0].orphan,totals,xyz:b,items:D.mesh(f).length,bill:D.billRows(f).find(q=>q.birim==='m³').miktar};
 });
 const move=async (j,x,y=680)=>{await run('w=>{const P=w.PostLayout,t=P.list()['+j+'];P.edit(()=>P.update(t,{x:'+x+',y:'+y+'},100,250))}');await wait()};
 const input=async(k,v)=>{await L('#fd'+k).fill(String(v));await L('#fd'+k).press('Enter');await wait(40)};
 await open();await click('#fdAuto');await click('#fdLanding');
 assert.equal(await L('#fdGap option').count(),1);
 await click('#fdFromGap');await click('#fdApply');
 const start=await report();near(start.axis,325);near(start.area,12);near(start.width,650);near(start.totals.stairVolume,.3);assert(start.items>0);
 await move(1,260);let result=await report();near(result.axis,335);near(result.area,12);near(result.bill,result.totals.volume);
 await click('#undoBtn');await wait();near((await report()).axis,325);
 await click('#redoBtn');await wait();near((await report()).axis,335);
 await move(1,260,700);result=await report();near(result.axis,335);near(result.area,12.36);near(result.xyz[2].y,725);
 await move(1,240,680);near((await report()).xyz[2].y,705);
 await open();await input('Center',638.42);await click('#fdApply');result=await report();
 assert(await run(w=>w.FoundationAccess.warnings(w.G.foundation).some(m=>m.includes('kesişmiyor'))));near(result.maxR,188.42);near(result.totals.stairVolume,.384);near(result.totals.landingArea,1.85);
 await move(1,230);result=await report();near(result.axis,633.42);
 await run(w=>{w.Studio.loadProject(JSON.parse(JSON.stringify(w.Studio.state())))});
 near((await report()).axis,633.42);
 await open();await input('Risers',1);await click('#fdApply');near((await report()).totals.stairVolume,0);
 await open();await input('Risers',2);await L('#fdLink').selectOption('center');await click('#fdApply');
 await move(1,220);near((await report()).axis,325);
 await open();await L('#fdLink').selectOption('0');await click('#fdApply');near((await report()).axis,315);
 await run(w=>{
  w.rotationSource=structuredClone(w.Studio.state());
  const b=w.BuildingStudio.current();b.levels[0].panel='Pres';w.BuildingCore.add(b,{kind:'all',panel:'Karkaslı'});b.active=0;
  const u=b.levels[1].plan.opt;
  u.frameLines=structuredClone(b.levels[0].plan.opt.frameLines);u.postWalls=structuredClone(b.levels[0].plan.opt.postWalls);
  w.Studio.loadProject(w.BuildingCore.pack(b));
 });
 const ground=await report();await run(w=>w.BuildingStudio.activate(1));await wait();
 assert(await run(w=>!w.G.foundation));await move(1,205);assert(await run(w=>!w.G.foundation));
 await run(w=>{w.Studio.loadProject(w.Studio.state())});await open();
 assert.equal(await run(w=>w.G.building.active),0);
 assert.deepEqual(await report(),ground);await click('#fdCancel');
 await move(1,240);near((await report()).axis,325);
 // Exercise a real draft drag without committing it to the plan.
 await open();await click('#fdZoom');
 const rect=await L('#foundationCanvas').boundingBox();
 const [p1,p2]=await run(w=>[240,260].map(x=>w.FoundationUI.canvasPoint({x,y:680})));
 await page.mouse.move(rect.x+p1.x,rect.y+p1.y);await page.mouse.down();
 await page.mouse.move(rect.x+p2.x,rect.y+p2.y,{steps:4});
 const axis=await run(w=>{const f=w.FoundationUI.getDraft();return w.EntryShape.geometry(f,f.landings[0]).axis});
 assert(Math.abs(axis-335)<1);near((await report()).axis,325);
 await page.mouse.up();await click('#fdUndo');await click('#fdRedo');await click('#fdCancel');near((await report()).axis,325);
 const shapes=await run(w=>{
  const f=structuredClone(w.G.foundation),l=f.landings[0],D=w.FoundationData,E=w.EntryShape;
  const out=[];
  for(let edge=0;edge<4;edge++)for(const side of ['left','right'])for(const endStyle of ['long','short','level']){
   Object.assign(l,{edge,endStyle,risers:2});const r=E.facing(f,edge);r.set(l,side==='left'?11.58:r.len-11.58);
   D.validate(f);const g=E.geometry(f,l);
   out.push({side,endStyle,top:g.dims.upper.returns[side],low:g.dims.lower.returns[side],vol:D.totals(f).volume});
  }
  l.risers=1;
  const one=D.totals(f);
  l.risers=3;l.outside=6;l.edge=2;l.left=25;l.right=35;l.endStyle='long';l.width=700;E.facing(f,2).set(l,325);
  const bent=E.geometry(f,l);D.validate(f);const v=D.totals(f).volume;
  const old=structuredClone(f);old.landings=[{id:'original',edge:2,offset:210,width:130,risers:3,tread:25,depth:80}];
  D.validate(old);
  return {out,one,old:D.totals(old),heights:bent.parts.map(t=>t.height),L:bent.maxL,R:bent.maxR,v};
 });
 for(const v of shapes.out){near(v.top,148.42);near(v.low,148.42+({long:40,short:-40,level:0})[v.endStyle]);if(v.endStyle==='long')near(v.vol,15.174)}
 near(shapes.one.volume,14.79);near(shapes.old.volume,14.235+.312+.0975);near(shapes.L,75);near(shapes.R,95);
 assert.deepEqual(shapes.heights,[30,22,14]);assert(shapes.v>15);
 const closed=await run(w=>{
  const a=w.G.opt.postWalls;w.Studio.edit(()=>a.push({...structuredClone(a[0]),id:'postwall-close',a:{line:'plbeam',j:1},b:{line:'plbeam',j:2}}));
  return w.FoundationAccess.warnings(w.G.foundation)
 });
 assert(closed.some(v=>v.includes('Bağlı açıklık')));assert((await report()).orphan);
 await click('#undoBtn');await wait();assert(!(await report()).orphan);
 await run(w=>{const P=w.PostLayout;P.edit(()=>P.create({x:120,y:680},100,250))});
 const after=await report();near(after.axis,325);assert.equal(after.follow.a.j,2);assert.equal(after.follow.b.j,3);assert(!after.orphan);
 await click('#undoBtn');await wait();assert.equal((await report()).follow.a.j,1);
 await run(w=>w.Studio.edit(()=>{const f=w.G.foundation,l=structuredClone(f.landings[0]);l.edge=0;l.id='other';delete l.follow;f.landings.push(l)}));
 await open();await L('#fdLink').selectOption('center');await L('#fdEntrances').selectOption('other');await L('#fdLink').selectOption('center');await click('#fdApply');
 assert.deepEqual(await run(w=>w.G.foundation.landings.map(l=>l.follow?.kind)),['center','center']);
 await click('#undoBtn');await wait();await click('#undoBtn');await wait();near((await report()).axis,325);
 // Turn the plan through the diagonal and bind a row which had no persistent post key.
 await run(w=>{
  const d=w.rotationSource;delete d.foundation;
  for(const n of d.n)[n.x,n.y]=[n.y,n.x];
  const row=d.opt.frameLines[0];delete row.planKey;row.postPoints[1].x=240;
  [row.x,row.y]=[row.y,row.x];[row.x2,row.y2]=[row.y2,row.x2];
  for(const q of row.postPoints)[q.x,q.y]=[q.y,q.x];
  d.opt.postWalls=[];w.Studio.loadProject(d);
 });
 await open();await click('#fdAuto');await click('#fdLanding');
 assert.equal(await L('#fdGap option').count(),3);await L('#fdGap').selectOption({index:1});
 await click('#fdFromGap');await click('#fdApply');
 const rotated=await report();near(rotated.axis,325);near(rotated.width,650);assert.equal(rotated.edge,1);
 assert.equal(rotated.follow.a.line,await run(w=>w.G.opt.frameLines[0].planKey));
 await run(w=>w.Studio.loadProject(w.Studio.state()));
 await move(1,680,260);near((await report()).axis,335);
 assert.deepEqual(errors,[]);console.log("353 OK · New plan, post moves, automatic boundary, offset, areas, union, 3D, bill, stairs, undo, save and two floors");
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
