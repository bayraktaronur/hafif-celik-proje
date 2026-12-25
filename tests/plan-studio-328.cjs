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
 const url=pathToFileURL(path.join(__dirname,'../taslaklar/odak-atolyesi/prefabrik-328.html')).href;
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
// Synthetic plan with a hall, a one-bay cubicle and two short room walls.
function exercise(w,swap,reverse,translate,shared){
 const x=[5,130.5,444.25,695.25],y=[5,135.5,386.5,574.75,956.25];
 const n=[],s=[];
 function node(i,j){
  const id='n'+i+j;
  const a=x[i]+translate,b=y[j]-translate;
  if(!n.some(p=>p.id===id))n.push({id,x:swap?b:a,y:swap?a:b});
  return id;
 }
 function wall(i,j,k,l,dis=false,high=false){
  const a=node(i,j),b=node(k,l);
  s.push({id:'w'+i+j+k+l,n1:reverse?b:a,n2:reverse?a:b,dis,k:10,kSabit:true,
    ...(shared?{panelAxisMode:'shared'}:{}),...(high?{trussStart:'high'}:{})});
 }
 for(const j of [0,4]){
  const cols=j===0?[0,1,2,3]:[0,2,3];
  cols.slice(1).forEach((to,i)=>wall(cols[i],j,to,j,true,true));
 }
 for(const i of [0,3]){
  const rows=i===0?[0,1,2,3,4]:[0,2,3,4];
  rows.slice(1).forEach((to,j)=>wall(i,rows[j],i,to,true));
 }
 wall(1,0,1,1);wall(1,1,1,2);
 wall(0,1,1,1);
 wall(2,0,2,2);wall(2,3,2,4);
 wall(0,2,1,2);wall(1,2,2,2);wall(2,2,3,2);
 wall(0,3,2,3);wall(2,3,3,3);
 const project={v:'5',settings:{panelDrawMode:'mixed'},sistem:'prefabrik',projectName:'Modül testi',
    catiYon:swap?'dikey':'yatay',ky:250,dy:300,fire:10,opt:{...w.PlanProject.DEFAULT_OPTIONS,ic:10},n,s,e:[],r:[]};
 w.Studio.loadProject(project);
 w.Studio.fit();w.draw();
 const runs=w.pfAnaliz().runs;
 const widths=id=>runs.find(r=>r.items.some(it=>it.seg.id===id)).slots.map(p=>p.w);
 const check=w.document.getElementById('paShowEnds');
 if(!check.checked)check.click();
 w.draw();
 const types=w.PanoAxes.snapshot().ends.map(e=>[e.type,e.w]);
 const stock=w.LoadingList.items().filter(t=>t.source?.cutBasis==='pending-cut');
 const status={top:widths('w0010'),short:widths('w0111'),hall:widths('w0323'),
    first:widths('w2022'),last:widths('w2324'),types,
    pending:stock.map(t=>[t.source.stockRule,t.size]),issues:w.Modular.inspect().map(t=>t.key)};
 w.ViewFilters.preset('presentation');w.draw();
 status.hidden=!check.checked&&w.PanoAxes.snapshot().ends.length===0;
 return status;
}

 const courses=[];
 for(const swap of [false,true])for(const reverse of [false,true])for(const delta of [0,88.75])for(const shared of [true,false])courses.push(exercise(w,swap,reverse,delta,shared));
// Abstract stepped room, using whole bays and two strokes for one short return.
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
}
for(const swap of [false,true])for(const reverse of [false,true])for(const k of [6,10,15])customTest(w,swap,reverse,k);

 const run=w=>{
 function fixture(w,opt={}){
 const pts=[[753,0],[1071.75,0],[1327.75,0],[1327.75,251],[1327.75,690.25],[753,690.25],[753,376.5],[1071.75,376.5],[1071.75,251]];
 const edges=[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,0],[6,7],[7,8],[8,1],[8,3]];
 const n=pts.map(([x,y],i)=>({id:'n'+i,x,y})),s=edges.map(([a,b],i)=>({id:'s'+i,n1:'n'+a,n2:'n'+b,k:10}));
 const d={v:'5',settings:{panelDrawMode:'mixed'},sistem:'prefabrik',projectName:'Modül testi',catiYon:'yatay',ky:280,dy:320,fire:10,opt:{...w.PlanProject.DEFAULT_OPTIONS,ic:10},n,s,e:[],r:[]};
 if(opt.mirror)n.forEach(z=>z.x=2080.75-z.x);if(opt.swap)n.forEach(z=>[z.x,z.y]=[z.y,z.x]);
 if(opt.flip)s.forEach(t=>[t.n1,t.n2]=[t.n2,t.n1]);
 d.catiYon=opt.swap?'yatay':'dikey';s.forEach(t=>{t.kSabit=true; const axis=opt.swap?'y':'x';if(n.find(a=>a.id===t.n1)[axis]===n.find(a=>a.id===t.n2)[axis])t.panelAxisMode='shared'});
 if(opt.grid)s.forEach(t=>{if(n.find(a=>a.id===t.n1).y===n.find(a=>a.id===t.n2).y)t.panelAxisMode='shared'});
 if(!opt.auto){s[10].pnlCfg={explicit:true,dizi:opt.mirror?[120.5,125.5]:[125.5,120.5]};s[0].pnlCfg={explicit:true,dizi:[125.5,125.5,62.75,125.5,125.5]};}
 if(opt.translate)n.forEach(p=>{p.x+=opt.translate;p.y+=2*opt.translate});
 if(opt.skew)s[10].pnlCfg={explicit:true,dizi:[118.5,127.5]};
 w.Studio.loadProject(d);
}
function examine(w,opt){
 const out=()=>({bad:w.Modular.inspect().map(p=>p.key),runs:w.pfAnaliz().runs.map(r=>[r.owner.id,r.ax,r.ay,r.ux,r.L,r.s0,r.s1,r.panelOrg,r.slots.map(p=>p.w).join('+'),r.cfg?.dizi?.join('+')])});
 const b=w.Studio.state(),before=out(); const focus=w.getSeg(opt.id),a=w.getNode(focus.n1),b2=w.getNode(focus.n2),q={x:(a.x+b2.x)/2,y:(a.y+b2.y)/2}; const pos=opt.swap?'y':'x';w.wallDragBegin(focus,q,0,0);
 w.wallDragMove({...q,[pos]:q[pos]+(opt.mirror?-1:1)*(opt.length||62.75)},65,0);
 const preview=out();
 w.wallDragEnd();w.detectRooms();const final=out();return {before,preview,final,invalid:w.Modular.validate(b,w.Studio.state()).map(p=>p.key)}
}
 const tests=[];
 for(const swap of [false,true])for(const mirror of [false,true])for(const flip of [false,true])for(const auto of [false,true])for(const top of [false,true]){
  const opt={swap,mirror,flip,auto,top,translate:flip?123.75:0};fixture(w,opt);w.Prefab.mode('wall');
  const a=examine(w,{...opt,id:top?'s2':'s3'});const b=examine(w,{...opt,id:top?'s3':'s2'});
  tests.push({opt,bad:[a.preview.bad,b.preview.bad],end:b.final.runs,invalid:[...a.invalid,...b.invalid]});
 }
 return tests
};

 return {courses,revision:state.revision,empty:!state.s.length && !state.referenceImages?.length,tests:run(w)};
 });
 assert.equal(res.courses.length,16);
 for(const test of res.courses){
   assert.deepEqual(test.top,[62.75,125.5,125.5,125.5,125.5,125.5]);
   assert.deepEqual(test.short,[115.5]);
   assert.deepEqual(test.hall,[57.75,125.5,125.5,125.5,125.5,120.5]);
   assert.deepEqual(test.first,[125.5,125.5,120.5]);
   assert.deepEqual(test.last,[120.5,125.5,125.5]);
   assert.equal(test.types.filter(([cat,w])=>cat==='whole'&&w===125.5).length,3);
   assert.equal(test.types.filter(([cat,w])=>cat==='short'&&w===115.5).length,1);
   assert.equal(test.pending.length,1);
   assert.equal(test.pending[0][0],null);
   assert.match(test.pending[0][1],/net kesim teyit bekliyor/);
   assert.equal(test.hidden,true);
   assert.deepEqual(test.issues,[]);
 }
 assert.equal(res.revision,'5.9.328');
 assert.equal(res.empty,true);
 assert.equal(res.tests.length,32);
 for(const t of res.tests){
   assert.deepEqual(t.invalid,[], JSON.stringify(t.opt));
   assert.deepEqual(t.bad,[[],[]], JSON.stringify(t.opt));
   assert.ok(t.end.some(a=>a[4]===690.25 && a[8]==='125.5+125.5+125.5+125.5+125.5+62.75'));
 }
 assert.deepEqual(errors,[]);
 console.log('328 OK: blank project, 16 axis and panel layouts, 32 wall sequences, 12 special wall and thickness sequences');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
