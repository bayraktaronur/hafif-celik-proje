// Run with Node and Playwright. Set BROWSER_PATH to use a system Chromium build.
const {chromium} = require('playwright');
const {pathToFileURL} = require('node:url');
const path = require('node:path');
const assert = require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_PATH||undefined});
 try{
 const page=await browser.newPage({viewport:{width:1450,height:905}});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 const url=pathToFileURL(path.join(__dirname,'../taslaklar/odak-atolyesi/prefabrik-332.html')).href;
 await page.goto(url);
 await page.click('#homeNew');
 await page.fill('#nameBox','Modül testi');
 await page.click('#rename .primary');
 await page.waitForSelector('iframe.active');
 await page.waitForFunction(()=>document.querySelector('iframe.active')?.contentWindow?.Studio?.state()?.projectName==='Modül testi');
 page.on('dialog',d=>d.accept());
 const res=await page.evaluate(()=>{
 const w=document.querySelector('iframe.active').contentWindow;
 const state=w.Studio.state();
function customTest(w,swap,reverse,k){
 const coords=[[0,0],[130.5,0],[386.5,0],[386.5,251],[386.5,627.5],[0,627.5],[130.5,125.5],[256,125.5],[256,188.25],[256,251]];
 const n=coords.map(([a,b],i)=>({id:'v'+i,x:swap?b:a,y:swap?a:b}));
 const s=[[0,1],[1,2],[2,3],[3,4],[4,5],[5,0],[1,6],[6,7],[7,8],[8,9],[9,3]].map(([a,b],i)=>({id:'wall'+i,n1:'v'+(reverse?b:a),n2:'v'+(reverse?a:b),k:10,dis:i<6,kSabit:true}));
 const d={v:'5',settings:{panelDrawMode:'mixed'},sistem:'prefabrik',projectName:'Kesim testi',catiYon:swap?'yatay':'dikey',ky:250,dy:300,fire:10,opt:{...w.PlanProject.DEFAULT_OPTIONS,ic:10,dis:10},n,s,e:[],r:[]};
 w.Studio.loadProject(d);
 const expect=(condition,text)=>{if(!condition)throw Error(text+' '+w.document.getElementById('toast').innerText)};
 const run=id=>w.pfRunOf(w.getSeg('wall'+id)).run;
 const widths=id=>run(id).slots.map(p=>p.w);
 const walls=()=>JSON.stringify(w.Studio.state().n);
 const seams=()=>JSON.stringify(w.pfAnaliz().runs.map(r=>r.slots.slice(1).map(p=>p.a)));
 const axes=walls(),joints=seams(),outside=JSON.stringify(widths(2));
 for(const scope of ['ic','hepsi','dis'])for(const cm of [6,15,10]){
  expect(w.changeWallThickness(scope,cm),scope+' '+cm);
  expect(walls()===axes&&seams()===joints,'Axes moved');
  expect(w.pfAnaliz().runs.every(r=>r.slots.every(p=>p.w>10)),'Sliver '+JSON.stringify(w.pfAnaliz().runs.map(r=>[r.owner.id,r.s0,r.s1,r.slots.map(p=>p.w)])));
 }
 expect(w.changeWallThickness('ic',k),'Thickness');
 const before=walls();
 expect(w.SpecialWall.setLength('wall9',85),'First return');
 expect(run(8).L===85+k,'Vertical clearance');
 w.geriAl();expect(before===walls(),'Undo');
 w.ileriAl();
 expect(w.SpecialWall.setLength('wall10',85),'Second return');
 expect(run(10).L===85+k/2+5&&widths(10).length===1&&widths(10)[0]===85,'Horizontal clearance');
 const longer=run(7);
 expect(longer.slots.length===2&&(swap?longer.ay:longer.ax)+longer.slots[1].a===256,'Wrong new H position');
 const saved=w.Studio.state();w.Studio.loadProject(saved);
 expect(JSON.stringify(widths(2))===outside,'Main panel split');
 expect(w.pfAnaliz().bag.some(b=>b.nid==='v3'&&b.tip==='U'&&String(b.k)===String(k)),'U');
 expect(!w.Modular.inspect().length,'Module violation');
 expect(w.LoadingList.items().some(t=>t.source?.cutBasis==='pending-cut'&&t.size.includes('85 cm')),'Unknown net cut');
 expect(!w.SpecialWall.setLength('wall8',900),'Overshoot accepted');
 expect(run(8).L===85+k,'Failed rollback');
 // One physical panel may cross a redundant drawing node.
 const byId=id=>w.document.getElementById(id);
 const field=byId('specialCm'),basis=byId('specialBasis'),dialog=byId('specialWall');
 const submit=dialog.querySelector('[type=submit]');
 const input=str=>{field.value=str;field.dispatchEvent(new w.Event('input',{bubbles:true}));};
 const change=type=>{basis.value=type;basis.dispatchEvent(new w.Event('change',{bubbles:true}));};
 const count=()=>[w.LoadingList.items(true).filter(t=>t.group==='Panel').length,w.pfAnaliz().runs.flatMap(r=>r.slots).length];
 // A graph vertex inside one panel must not create a step during a move.
 const dir=swap?'y':'x';
 const pos=()=>[7,8,9].map(i=>w.getNode('v'+i)[dir]);
 const original=pos()[0],sCount=saved.s.length;
 const geom=()=>JSON.stringify([w.Studio.state().n,w.Studio.state().s,w.Studio.state().e]);
 const drag=(id,delta)=>{
   const sg=w.getSeg('wall'+id),a=w.getNode(sg.n1),b=w.getNode(sg.n2);
   const at={x:(a.x+b.x)/2,y:(a.y+b.y)/2};
   w.G.secili=sg;w.G.seciliTip='seg';w.G.selSegs=[sg.id];w.updateSidebar();
   const html=w.document.getElementById('sbSelIc');
   expect(!html.querySelector('[onchange^="resizeSeg"]')&&!!byId('editSize-net')===!w.getSeg('wall9').locked,'Stroke length offered');
   expect(w.pfSelectedSpans().size===2,'Selection shading');
   w.wallDragBegin(sg,at,0,0);
   const W=w.G.wallDrag;
   expect([...W.groupIds].sort().join(',')==='wall8,wall9'&&W.ends.every(t=>t.mode==='move'),'Partial wall motion');
   w.wallDragMove({...at,[dir]:at[dir]+delta},75,0);
   expect(w.G.segs.length===sCount,'Preview return');
   const blocked=W.blocked;
   w.wallDragEnd();w.detectRooms();
   return blocked;
 };
 const expectedPanel=widths(8)[0];
 for(const id of [8,9]){
   w.Studio.loadProject(saved);w.Prefab.mode('wall');
   const beforeMove=geom();
   expect(!drag(id,-62.75),'Solid panel move');
   expect(pos().every(v=>v===original-62.75)&&w.G.segs.length===sCount,'Stair step');
   expect(widths(8).length===1&&widths(8)[0]===expectedPanel,'Panel split');
   expect(run(8).L-w.SpecialWall.describe(run(8).owner).face===85,'Lost clear width');
   expect([7,8,10].every(i=>w.pfExactWall(run(i))),'Custom cut not updated');
   expect(Math.abs(widths(10).reduce((a,b)=>a+b,0)-147.75)<.001,'Return width');
   expect(w.pfAnaliz().bag.some(b=>b.tip==='U'&&b.nid==='v3')&&JSON.stringify(widths(2))===outside,'U or host changed');
   expect(!w.Modular.inspect().length,'Unexpected warning on move');
   const afterMove=geom();
   w.geriAl();expect(geom()===beforeMove,'Move undo');
   w.ileriAl();expect(geom()===afterMove,'Move redo');
   w.Studio.loadProject(w.Studio.state());expect(geom()===afterMove,'Move reload');
   expect(!drag(id===8?9:8,62.75)&&pos().every(v=>v===original),'Reverse');
   expect(widths(10).length===1&&widths(10)[0]===85,'Stationary cut after reverse');
 }
 w.Studio.loadProject(saved);w.Prefab.mode('wall');
 w.getSeg('wall9').locked=true;
 expect(drag(8,-62.75)&&pos().every(v=>v===original),'Hidden locked stroke');
 w.Studio.loadProject(saved);w.Prefab.mode('wall');
 expect(!w.pfOnePanelRun(w.getSeg('wall2')),'True junction grouped');
 const run8=run(8);
 expect(!w.pfOnePanel({...run8,slots:[{a:0,b:62.75},{a:62.75,b:run8.L}]}),'Real H grouped');
 w.getSeg('wall9').k=10+k;
 expect(!w.pfOnePanel(run8),'Thickness change grouped');
 w.Studio.loadProject(saved);w.Prefab.mode('wall');


 const counts=count();
 expect(counts[0]===counts[1],'Panel count');
 w.Prefab.mode('wall');
 w.G.secili=w.getSeg('wall9');w.G.seciliTip='seg';w.G.selSegs=[];
 w.updateSidebar();
 expect(run(8).items.length===2&&run(8).slots.length===1,'Panel must span both strokes');
 byId('goToPanel').click();
 expect(w.G.seciliTip==='panel'&&!!byId('editSize-panel'),'Wall to panel shortcut');
 const initial=run(8).slots[0].w,first=walls();
 byId('editSize-panel').click();
 expect(dialog.open&&basis.value==='panel'&&+field.value.replace(',','.')===initial,'Panel basis');
 expect(submit.disabled,'No edit should create history');
 change('net');expect(field.value==='85','Net basis');
 change('axis');expect(Number(field.value)===85+k,'Axis basis');
 change('panel');
 for(const value of ['0','-50','NaN','125,75','10,0.5']){input(value);expect(submit.disabled,'Invalid length '+value);}
 input(String(initial+5.25).replace('.',','));
 expect(!submit.disabled,'Decimal input');
 change('net');expect(field.value==='90,25','Conversion');
 dialog.querySelector('[type=button]').click();
 expect(!dialog.open&&first===walls(),'Cancelled');
 byId('editSize-net').click();
 expect(basis.value==='net'&&field.value==='85','Net shortcut');
 input('90,25');submit.click();
 expect(!dialog.open&&run(8).L===90.25+k,'Apply via inspector '+byId('specialError').textContent);
 expect(w.G.seciliTip==='panel'&&w.Prefab.resolve().panel.w===initial+5.25,'Stale selection');
 expect(w.pfAnaliz().bag.some(b=>b.nid==='v3'&&b.tip==='U'),'U lost');
 expect(JSON.stringify(counts)===JSON.stringify(count()),'Duplicate panel');
 const revised=walls(),depth=w.G.hist.length;
 byId('editSize-panel').click();
 const cancel=dialog.querySelector('[type=button]');
 cancel.focus();
 for(const key of ['Delete','z','y','Backspace']){
   cancel.dispatchEvent(new w.KeyboardEvent('keydown',{key,ctrlKey:key.length===1,bubbles:true,cancelable:true}));
   expect(dialog.open&&walls()===revised&&w.G.hist.length===depth,'Dialog leaked '+key);
 }
 cancel.click();
 w.geriAl();expect(walls()===first,'Undo panel change');
 w.ileriAl();expect(walls()===revised,'Redo panel change');
 w.Studio.loadProject(w.Studio.state());
 expect(walls()===revised&&JSON.stringify(widths(2))===outside,'Save and reopen');
 expect(widths(8).length===1&&widths(8)[0]===initial+5.25,'Special panel after reload');
 w.Prefab.mode('panel');w.Prefab.select('wall7',0);
 expect(!byId('editSize-panel')&&!!byId('editWallLength'),'Distinguish full run');
 byId('editWallLength').click();
 expect(dialog.open&&basis.value==='net'&&byId('specialNote').textContent.includes('tüm duvar'),'Wall scope');
 dialog.querySelector('[type=button]').click();
 w.Prefab.select('wall2',0);
 expect(!byId('editSize-panel')&&!byId('editWallLength'),'Exterior perimeter');
 w.Prefab.select('wall8',0);
 w.G.selPanels.push(w.Prefab.panelRef(run(7),run(7).slots[0]));w.updateSidebar();
 expect(!byId('editSize-net')&&!byId('editSize-panel')&&!byId('editWallLength'),'Multiple selection');
 expect(walls()===revised,'Selection changed geometry');

}
for(const swap of [false,true])for(const reverse of [false,true])for(const k of [6,10,15])customTest(w,swap,reverse,k);


 return {revision:state.revision,empty:state.s.length===0};
 });
 assert.equal(res.revision,'5.9.332');
 assert.equal(res.empty,true);
 assert.deepEqual(errors,[]);
 console.log('332 OK: 12 orientation, stroke direction and thickness combinations, both stroke moves, reverse, adjacent cuts, H, U, locks, dimensions, rollback and reload');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
