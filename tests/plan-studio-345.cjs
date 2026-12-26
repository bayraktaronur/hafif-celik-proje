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
 const url=pathToFileURL(path.join(__dirname,'../taslaklar/odak-atolyesi/prefabrik-345.html')).href;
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
  const v=[[0,0],[637.5,0],[637.5,690.25],[0,690.25]];
  d.n=v.map(([x,y],i)=>({id:'n'+i,x,y}));
  d.s=v.map((_,i)=>({id:'s'+i,n1:'n'+i,n2:'n'+((i+1)%4),k:10,elemanlar:[],kSabit:true,dis:true,pfSnap:true}));
  d.e=[{id:'w1',tip_:'pencere',segId:'s2',t:0.12,en:120,yuk:120,ad:'Özel',kapiYon:'ic',penTip:'surme',hand:'sol'},
       {id:'d1',tip_:'kapi',segId:'s2',t:0.64,en:90,yuk:205,ad:'Sol çelik kapı',kapiYon:'ic',yan:1,mentese:'a',kapiTip:'dis',catalogId:'steel-sol',hand:'sol'}];
  w.Studio.loadProject(d);w.SingleStorey.show('roof');
  const pts=[[-5,-5],[642.5,-5],[642.5,695.25],[-5,695.25]].map(([x,y])=>({x,y}));
  w.RoofStudio.add(w.RoofWorkflow.makeOutline(pts,{eave:30,eaveRule:{gableMm:220,sideMm:300},type:'besik',pitch:33,h:250}));

 });
 await click('#re-layer [data-dir="2"]');
 await L('#re-value').fill('200');await click('#re-save');
 // The active roof comes from the drawing commands. No saved option is required.
 const stations=()=>run(w=>w.RoofCore.purlinRuns(w.G.roofs,w.RoofStudio.model(),!!w.G.opt.osb).runs.map(r=>r.stationMm));
 assert.equal(await run(w=>w.G.roofs[0].purlinTail),undefined);
 const adj=await stations();
 assert.equal(adj.length,14);
 for(const k of [0,7]){
  assert.deepEqual(adj.slice(k,k+5),[0,342,1142,1942,2742]);
  assert(Math.abs(adj[k+5]-3173.57)<.01&&Math.abs(adj[k+6]-3605.14)<.01);
  assert(Math.abs(adj[k+6]-2*adj[k+5]+adj[k+4])<.000001);
 }
 const warnings=()=>run(w=>w.ProjectReview.current().warnings);
 assert(!(await warnings()).some(s=>/Olası çakışma|800 mm adımı/.test(s)));
 assert.equal(await L('#re-tails').inputValue(),'auto');
 assert.match(await L('#re-tailPreview').innerText(),/Otomatik eşitlendi.*431,57 \+ 431,57/);
 assert.equal(await L('#re-tailSave').isVisible(),false);
 const stats=await run(w=>{
  const C=w.RoofCore,z=w.G.roofs[0],m=w.RoofStudio.model(),l=3725.14,ss=C.purlinStations;
  const spec=(material,osb)=>({...z,material,layers:osb?[{id:'osb'}]:[]});
  const axes=o=>C.purlinRuns([o],m).runs.map(t=>t.stationMm);
  const sheet=spec('sandvic',false),osb=spec('trapez',true),tile=spec('metal',true);
  const drawing={...z,purlinDrawing:{pitch:45,spans:[]}};
  const fixed=ss(500,800),shortTile=ss(540,350),measured=ss(3600,350);
  const clear=ss(342+800+96+120,800);
  const separate=ss(l,800,'balance',s=>s===3542?[[0,100]]:[[120,250]]);
  const asym={...z,outline:undefined,edgeEaves:undefined,eaves:[22,22,30,45]};
  const one=C.tailPlan(asym,false);
  const rows=w.RoofMount.capture().zones[0].runs,review=w.ProjectReview.current();
  return {
   sheets:axes(sheet),osb:axes(osb),tiles:axes(tile),tile:measured.positions,actual:axes({...z,purlinTail:'balance'}),
   separate:separate.positions,fixed:fixed.fixed&&shortTile.fixed,near:fixed.positions,clear:clear.positions,
   missing:C.tailPlan(drawing,false).length,one:one.map(p=>[p.adjusted||false,p.positions.at(-2)]),
   marked:rows.filter(q=>q.equalized).map(q=>q.key),
   mount:review.list.filter(t=>t.detail.includes('Son iki aralık otomatik eşitlendi')).length,
   matrix:[400,800].flatMap(d=>[1,2,3,8,16].flatMap(n=>[0,1,63.14,95,96,130,d-1].map(t=>{
    const len=462+n*d+t,layout=ss(len,d),a=layout.positions,expected=t>0&&t<96;
    return a[0]===0&&a[1]===342&&Math.abs(a.at(-1)-(len-120))<1e-6&&a.length===2+n+(t>0?1:0)&&
     !!layout.adjusted===expected&&(!expected||Math.abs(a.at(-1)-2*a.at(-2)+a.at(-3))<1e-6)&&
     a.every((v,j)=>j<2||v-a[j-1]>=96-.001)&&
     a.slice(2,-2).every((v,i)=>Math.abs(v-342-d*(i+1))<1e-6);
   })))
  };
 });
 assert.deepEqual(stats.sheets,adj);assert.deepEqual(stats.actual,adj);
 assert.equal(stats.osb.length,22);assert(Math.abs(stats.osb[9]-3373.57)<.01);
 assert(stats.tiles.length>14);assert.deepEqual(stats.tile.slice(0,2),[20,362.48]);assert.equal(stats.tile.at(-1),3450);
 assert.equal(stats.missing,0);assert.equal(stats.separate.at(-2),3542);
 assert.equal(stats.fixed,true);assert.deepEqual(stats.near,[0,342,380]);assert.deepEqual(stats.clear,[0,342,1142,1238]);
 assert.deepEqual(stats.one.map(t=>t[0]),[true,false]);assert.equal(stats.one[1][1],3542);
 assert.deepEqual(stats.marked,['A06','A07','A13','A14']);assert.equal(stats.mount,4);
 assert(stats.matrix.every(Boolean));
 const sheets=await browser.newPage();
 sheets.on('pageerror',e=>errors.push(e.message));
 await sheets.setContent(await run(w=>w.RoofMount.html()));
 assert.equal(await sheets.locator('#sheets .note').filter({hasText:'son iki aralık otomatik eşitlendi'}).count(),2);
 await sheets.close();
 const update=async v=>{await L('#re-tails').selectOption(v);await click('#re-tailSave')};
 await update('merge');const merged=await stations();assert.equal(merged.length,12);
 assert(Math.abs(merged[5]-merged[4]-863.14)<.01);
 assert((await warnings()).some(s=>String(s).includes('800 mm adımı')));
 await update('auto');assert.deepEqual(await stations(),adj);
 assert.equal(await run(w=>w.G.roofs[0].purlinTail),undefined);
 assert(!(await warnings()).some(s=>/Olası çakışma|800 mm adımı/.test(s)));
 await click('#roofClose');
 await run(w=>w.Studio.fit());await page.waitForTimeout(400);
 const at=async(x,y)=>{const b=await L('#cv').boundingBox(),q=await run('w=>w.toCv('+x+','+y+')');return [q.x+b.x,q.y+b.y]};
 const hit=async(x,y)=>page.mouse.click(...await at(x,y));
 const drag=async(x,y,u,v)=>{await page.mouse.move(...await at(x,y));await page.mouse.down();await page.mouse.move(...await at(u,v),{steps:6});await page.mouse.up();await page.waitForTimeout(200)};
 const pos=()=>run(w=>w.PostLayout.list().map(t=>[t.x,t.y]));
 const initial=await pos();assert.deepEqual(initial,[[0,873.25],[318.75,873.25],[637.5,873.25]]);
 const nets=()=>run(w=>w.BalconyWall.segments().map(s=>w.BalconyWall.layout(s).net));
 const beams=()=>run(w=>w.JobSpec.structure().filter(p=>p.joint?.role==='front').map(p=>p.mm));
 const mode=()=>run(w=>w.PostDraw.mode);
 await hit(137,873.25);assert.equal((await pos()).length,4);
 await L('#pd-left').fill('135,5');await L('#pd-left').press('Enter');
 assert.deepEqual((await pos())[1],[135.5,873.25]);
 await hit(490,873.25);assert.equal((await pos()).length,5);
 await L('#pd-basis').selectOption('net');await L('#pd-right').fill('110');await click('#pd-distance');
 assert.deepEqual((await pos())[3],[517.5,873.25]);
 assert.deepEqual(await beams(),[1255,1732.5,1887.5,1100]);
 await drag(517.5,873.25,430,821);
 assert.equal((await pos())[3][1],873.25);
 assert(Math.abs((await pos())[3][0]-430)<3);
 await click('#pd-wall');await hit(0,873.25);await hit(637.5,873.25);
 assert.equal((await nets()).length,4);
 await click('#pd-pick');await hit(70,873.25);
 await L('#pd-to').fill('25');await click('#pd-edit');
 assert.equal((await nets())[0],100.5);await click('#pd-delete');
 assert.equal((await nets()).length,3);
 for(let i=0;i<8;i++)await click('#pd-undo');
 assert.deepEqual(await pos(),initial);assert.deepEqual(await nets(),[]);
 await hit(637.5,765);
 await L('#pd-basis').selectOption('axis');
 assert.equal((await pos()).length,4);
 await L('#pd-left').fill('75');await click('#pd-distance');
 assert.deepEqual((await pos())[3],[637.5,770.25]);
 assert.equal(await run(w=>w.JobSpec.structure().filter(t=>t.sideReturn).length),3);
 assert.equal(await run(w=>w.JobSpec.structure().filter(t=>t.kind==='socket').length),8);
 await click('#pd-wall');await hit(637.5,730);await hit(637.5,811);
 assert.deepEqual(await nets(),[70,93]);
 await run(w=>w.PanelTools.balcony('YK01B-1',true));
 assert.equal(await L('#pt-bay option').count(),5);
 assert.match(await L('#pt-bay option:checked').textContent(),/BD01/);
 assert.equal(await L('#pt-build').isDisabled(),false);
 await page.keyboard.press('Escape');
 await click('#pd-undo');await click('#pd-undo');
 await click('#pd-undo');await click('#pd-undo');assert.deepEqual(await pos(),initial);
 await click('#pd-wall');await hit(125,873.25);await hit(496,873.25);
 assert.deepEqual(await nets(),[308.75,308.75]);
 await click('#pd-add');await hit(109,873.25);
 assert.equal((await nets()).length,3);
 assert.deepEqual(await run(w=>w.PostLayout.bays().map(b=>b.code)),['BD01','BD02','BD03']);
 assert.equal((await nets())[2],308.75);
 await click('#pd-undo');await click('#pd-undo');await click('#pd-undo');assert.deepEqual(await pos(),initial);
 await click('#pd-done');
 await click('#command-tab-frame');
 assert.equal(await mode(),'pick');
 await page.keyboard.down('Alt');await drag(318.75,873.25,369,807);await page.keyboard.up('Alt');
 const shifted=await pos();
 assert.deepEqual(shifted[0],initial[0]);assert.deepEqual(shifted[2],initial[2]);
 assert(Math.abs(shifted[1][0]-369)<3&&Math.abs(shifted[1][1]-807)<3);
 assert.deepEqual(await beams(),[]);
 assert.equal(await run(w=>w.JobSpec.structure().filter(t=>t.sideReturn).length),2);
 await click('#pd-undo');assert.deepEqual(await pos(),initial);
 assert.equal(await mode(),'pick');
 await hit(318.75,873.25);
 await click('#pd-coords summary');await L('#pd-x').fill('377,5');await click('#pd-apply');
 assert.deepEqual((await pos())[1],[377.5,873.25]);
 assert.deepEqual(await beams(),[3675,2500]);
 await click('#pd-start');await hit(637.5,873.25);
 assert.deepEqual(await nets(),[250]);
 await click('#pd-break');await click('#pd-pick');await hit(377.5,873.25);
 await click('#pd-coords summary');await L('#pd-x').fill('318,75');await click('#pd-apply');
 assert.deepEqual(await nets(),[308.75]);
 await click('#pd-undo');assert.deepEqual(await nets(),[250]);
 await click('#pd-redo');assert.deepEqual(await nets(),[308.75]);
 await click('#pd-add');
 const place=async(x,y)=>{await L('#pd-x').fill(String(x));await L('#pd-y').fill(String(y));await click('#pd-apply')};
 await place(130,795);await place(250,721);
 assert.deepEqual((await pos()).slice(3),[[130,795],[250,721]]);
 await place(130,795);assert.equal((await pos()).length,5);
 await click('#pd-wall');await hit(130,795);await hit(250,721);
 const saved=await nets();
 assert.equal(saved.length,2);
 await click('#pd-break');await hit(250,721);await hit(130,795);
 assert.deepEqual(await nets(),saved);
 await click('#pd-done');
 await run(w=>w.Studio.loadProject(JSON.parse(JSON.stringify(w.Studio.state()))));
 assert.deepEqual(await nets(),saved);
 assert.deepEqual((await pos()).slice(3),[[130,795],[250,721]]);
 const report=await run(w=>{
   const data=w.ProjectReview.current(),parts=data.list.filter(x=>x.name.includes('Balkon'));
   return {posts:w.JobSpec.structure().filter(p=>p.kind==='post').length,parts:parts.map(x=>[x.name,x.mat.length]),total:w.G.segs.length};
 });
 assert.equal(report.posts,5);assert.equal(report.total,4);
 assert(report.parts.length>5&&report.parts.every(p=>p[1]===1),JSON.stringify(report));

 await run(w=>w.Studio.fit());await click('#command-tab-frame');
 await click('#pd-add');await place('485','873,25');
 assert.equal((await pos()).length,6);
 assert.deepEqual(await beams(),[3087.5,1562.5,1425]);
 assert.deepEqual((await nets()).slice().sort((a,b)=>a-b),[156.25,142.5,saved[1]].sort((a,b)=>a-b));
 await click('#pd-undo');assert.deepEqual(await nets(),saved);
 await click('#pd-add');await place('510','690,25');assert.equal((await pos()).length,5);
 await click('#pd-wall');await L('#pd-height').fill('245');
 await hit(0,873.25);await hit(318.75,873.25);
 assert.deepEqual(await nets(),saved);
 assert.match(await L('#pd-info').innerText(),/240/);
 await click('#pd-break');await click('#pd-done');
 await click('#command-tab-frame');await click('#t-frame-beam');
 assert.equal(await mode(),'beam');
 await hit(450,795);await hit(450,620);assert.match(await L('#pd-info').innerText(),/duvar/);
 await click('#pd-cancel');
 await L('#pd-length').fill('205');await hit(300,750);await hit(550,750);
 assert.equal((await pos()).length,7,await L('#pd-info').innerText());
 const plan=()=>run(w=>w.JobSpec.structure().filter(t=>t.name==='Plan kirişi').map(t=>t.mm));
 assert.deepEqual(await plan(),[1950]);
 await click('#command-tab-envelope');await click('#t-roof-plan');await click('#re-frame');
 const idx=await run(w=>w.G.opt.frameLines.findIndex(l=>l.planFrame));
 await L('#re-line').selectOption(String(idx));
 assert.match(await L('#re-result').innerText(),/Üst kot 250 cm/);
 await L('#re-height').fill('251');await click('#re-save');
 assert.deepEqual(await run(w=>{const l=w.G.opt.frameLines.find(l=>l.planFrame);return [l.z,w.PrefabGable.postHeight(l)]}),[241,251]);
 await click('#roofClose');await click('#command-tab-frame');await click('#pd-undo');await run(w=>w.Studio.fit());await page.waitForTimeout(350);
 await hit(400,750);assert.equal((await pos()).length,8);
 assert.equal((await plan()).length,2);assert.equal((await plan()).reduce((a,b)=>a+b),1850);
 await click('#pd-undo');assert.deepEqual(await plan(),[1950]);
 await click('#pd-undo');assert.deepEqual(await plan(),[]);
 await click('#t-frame-beam');await L('#pd-support').uncheck();await L('#pd-length').fill('');
 await hit(375,747);await hit(523,794);
 const oblique=await run(w=>{
   const issues=[],parts=w.JobSpec.structure(issues),i=w.G.opt.frameLines.length,code='B'+String(i).padStart(2,'0');
   const item=parts.find(t=>t.code===code);
   return [item?.size,issues.find(s=>s.includes('Eğik kirişin')),code];
 });
 assert.match(oblique[0],/net yerleşim/);assert(oblique[1].startsWith(oblique[2]+' ·'));assert(!oblique[1].includes('U bağlantısı'));
 await click('#pd-undo');await click('#t-frame-beam');await L('#pd-support').check();
 await click('#t-frame-post');assert.equal(await mode(),'add');
 await click('#t-frame-wall');assert.equal(await mode(),'wall');
 await click('#pd-done');await click('#command-tab-envelope');
 await click('#t-roof-plan');assert.deepEqual(await stations(),adj);await click('#roofClose');
 await run(w=>w.SingleStorey.show('model'));await page.waitForTimeout(330);
 assert.equal(await L('#pdLayer').isVisible(),false);
 await click('#psBalcony');
 assert(await L('#pt-bay option').count()>=4);
 await page.keyboard.press('Escape');
 assert.deepEqual(errors,[]);
 console.log('345 auto spacing (70 cases, two slopes, 400/800, fixed ends), frame, grouped commands, posts, individual axes, plan walls, history, reload, model and stock OK');
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
