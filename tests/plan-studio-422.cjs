const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),path=require('node:path');
(async()=>{
const b=await chromium.launch({headless:true,executablePath:process.env.BROWSER_PATH||undefined});
try{
const p=await b.newPage({viewport:{width:1570,height:940}}),errors=[];
p.on('dialog',d=>d.accept());p.on('pageerror',e=>console.log(e.stack.slice(0,350))||errors.push(e.message));
p.setDefaultTimeout(25000);await p.goto(pathToFileURL(path.resolve(__dirname,'../taslaklar/odak-atolyesi/prefabrik-422.html')).href);
await p.click('#homeNew');await p.fill('#nameBox','Makas denemesi');await p.click('#rename .primary');
await p.waitForFunction(()=>document.querySelector('iframe.active')?.contentWindow?.Studio?.state()?.projectName==='Makas denemesi');
const f=await(await p.$('iframe.active')).contentFrame();


// Generic room. Repeat with the attached partition pointing in each direction.
const results=await f.evaluate(()=>{
 const P=PostLayout;
 return [0,1,2,3].map(turn=>{
  const point=(x,y)=>[{x,y},{x:378.5-y,y:x},{x:763-x,y:378.5-y},{x:y,y:763-x}][turn];
  const n=[[0,0],[763,0],[763,378.5],[381.5,378.5],[0,378.5],[381.5,256]].map(([x,y],i)=>({id:'n'+i,...point(x,y)}));
  const s=n.slice(0,5).map((v,i)=>({id:'s'+i,n1:v.id,n2:n[(i+1)%5].id,k:10,dis:true,kSabit:true}));
  s.push({id:'s5',n1:'n3',n2:'n5',k:6,kSabit:true,dis:false});
  Studio.loadProject({v:'5',sistem:'prefabrik',projectName:'Makas denemesi',ky:250,dy:300,fire:10,catiYon:turn%2?'yatay':'dikey',
   opt:{...PlanProject.DEFAULT_OPTIONS,dis:10,ic:6,omega60Axis:turn%2?'x':'y'},n,s,e:[],r:[],fixtures:[]});
  Studio.fit();draw();
  const get=()=>PrefabOmega60.build().parts;
  const before=get().map(t=>t.netMm);
  const end=P.openingEnds(60).find(a=>a.id==='n5');
  const t=P.edit(()=>P.create({x:end.x,y:end.y},60,250,true));
  const now=get();
  const rows=LoadingList.calculate().rows;
  const stock=rows.filter(r=>r.name==='Duvar omegası'&&r.size==='60 × 2500 mm');
  const linked=stock.flatMap(r=>r.sources.filter(s=>s.omegaSpan?.openingFace).map(s=>[s.omegaSpan.netMm,s.omegaSpan.mm,s.omegaSpan.review]));
  const special=rows.filter(r=>r.size==='60 × 3680 mm'&&r.name.includes('özel boy')).map(r=>r.calculated);
  const saved=JSON.parse(JSON.stringify(Studio.state()));
  const len=()=>get().map(x=>x.netMm);
  const q={x:end.x,y:end.y};
  P.edit(()=>P.update(t,q,60,200));
  const wrongHeight=len();
  const wide=P.openingEnds(100).find(a=>a.id==='n5');
  P.edit(()=>P.update(t,wide,100,250));
  const wrongSide=len();
  P.edit(()=>P.update(t,point(200,160),60,250));
  const loose=len();
  Studio.loadProject(PlanProject.validate(saved));
  const loaded=len();
  P.edit(()=>P.remove(t));
  return {before,now:now.map(x=>x.netMm),contact:now.filter(x=>x.openingFace).map(x=>[x.a,x.b].some(p=>p.x===point(381.5,250).x&&p.y===point(381.5,250).y)),linked,special,wrongHeight,wrongSide,loose,loaded,removed:len()};
 });
});
for(const a of results){
 assert.deepEqual(a.before,Array(5).fill(3685));
 assert.deepEqual(a.now,[3685,3685,2450,3685,3685]);
 assert.deepEqual(a.contact,[true]);
 assert.deepEqual(a.linked,[[2450,2450,true]]);
 assert.deepEqual(a.special,[4]);
 for(const k of ['wrongHeight','wrongSide','loose','removed'])assert.deepEqual(a[k],a.before,k);
 assert.deepEqual(a.loaded,a.now);
}
await f.evaluate(()=>{
 const P=PostLayout,end=P.openingEnds(60).find(e=>e.id==='n5');
 P.edit(()=>P.create({x:end.x,y:end.y},60,250,true));PrefabOmega60.open(2450);
});
assert.match(await f.locator('#omegaNet').innerText(),/Açıklık direği yüzü/);
const pending=p.waitForEvent('download');await f.click('#omegaCsv');
const file=await pending;
const csv=require('node:fs').readFileSync(await file.path(),'utf8').split(/\r?\n/);
const cells=csv.filter(l=>l.includes('Açıklık direği yüzü'));
assert.equal(cells.length,1);assert.match(cells[0],/2450.*Direk yüzü.*2500/);
// A shared opening crosses the joint. Count the occupied interval once,
// keep a real gap and use the exact same endpoints for the 3D rails.
const wall=await f.evaluate(()=>{
 const nodes=[[0,0],[125,0],[260,0],[0,80],[252,80],[252,200],[0,200],[260,80]].map(([x,y],i)=>({id:'n'+i,x,y}));
 const segs=[[0,1,6],[1,2,6],[3,4,10,true],[4,5,10,true,'veranda'],[2,7,10,true],[6,5,10]].map(([a,b,k,dis=false,tip],i)=>({id:'w'+i,n1:'n'+a,n2:'n'+b,k,dis,tip}));
 const rooms=[{tip:'veranda',nodeIds:['n3','n4','n5','n6']}];
 const run=(i,y,L,slots)=>({ax:0,ay:y,ux:1,uy:0,items:[{seg:segs[i],off:0,L}],slots});
 const row=run(0,0,125,[{a:198,b:254},{a:110,b:198,acik:true},{a:5,b:100},{a:75,b:95}]);
 row.items.push({seg:segs[1],off:125,L:135});
 const windows=[{a:3,b:89},{a:89,b:200,acik:true},{a:200,b:249}];
 const all=runs=>LoadingCore.topProfiles(nodes,segs,rooms,()=>'x',()=>'verge',runs);
 const profiles=all([row,run(2,80,252,windows),run(5,200,252,windows)]);
 const ends=profiles.map(t=>t.panelSpans?.map(([p,q])=>[p.x,q.x])??null);
 const total=LoadingCore.omegaStockTotal(profiles.slice(0,2));
 const bins=LoadingCore.omegaStockPlan([],profiles);
 const list=LoadingList.calculate().rows;
 const actual=list.flatMap(r=>r.sources.filter(s=>s.omegaRule?.rule==='panel-omega60-v1').map(s=>s.omegaRule.lengthCm));
 return {lengths:profiles.map(t=>t.lengthCm),ends,types:profiles.map(t=>t.name),unplaced:all([]).map(t=>t.lengthCm),total:[total.lengthCm,total.count,bins.wallCount],actual};
});
assert.deepEqual(wall.lengths,[110,129,246,110,80,246]);
assert.deepEqual(wall.ends,[[[5,100],[110,125]],[[125,254]],[[3,249]],null,null,[[3,249]]]);
assert.deepEqual(wall.total,[239,1,1]);
assert.deepEqual(wall.unplaced,[null,null,null,110,80,null]);
assert.deepEqual(wall.types.slice(2,5),['Duvar omegası','Baş makas omegası','Baş makas omegası']);
assert.deepEqual(wall.actual,[117.5]);
// A gable facing a veranda must not replace a panel-based wall rail.

const assembly=await f.evaluate(()=>{
 const w=386.5,d=502;
 const n=[[0,0],[w,0],[w,d],[0,d],[w,d+125.5],[0,d+125.5]].map(([x,y],i)=>({x,y,id:'n'+i}));
 const s=n.slice(0,4).map((node,i)=>({id:'s'+i,n1:node.id,n2:n[(i+1)%4].id,k:10,dis:true}));
 s.push(...[[2,4],[4,5],[5,3]].map(([i,j],key)=>({id:'v'+key,n1:'n'+i,n2:'n'+j,k:10,tip:'veranda',dis:false})));
 const r=[{id:'v',nodeIds:['n3','n2','n4','n5'],tip:'veranda',ad:'Veranda'}];
 Studio.loadProject({v:'5',sistem:'prefabrik',projectName:'Makas denemesi',ky:250,dy:300,fire:10,
  catiYon:'dikey',opt:{...PlanProject.DEFAULT_OPTIONS,dis:10,ic:6},n,s,r,e:[],fixtures:[]});
 const z=RoofStudio.make({x:w+5,y:-5,w:d+10,d:w+10,type:'besik',name:'Çatı'});
 G.roofs=[{...z,angle:90}];Studio.fit();draw();
 const profile=omegaProfilesForPlan(pfAnaliz().runs).find(t=>t.id==='s2');
 const lines=ProjectReview.current().list.filter(x=>x.line&&x.line[1]===d&&x.line[3]===d&&x.kind==='topRail');
 const faces=RoofStudio.reviewScene().filter(t=>t.segmentId==='s2'&&/Omega/i.test(t.kind));
 const xs=faces.flatMap(f=>f.poly.map(p=>p.x));
 return {profile,line:lines.map(t=>[t.name,t.line]),kinds:[...new Set(faces.map(t=>t.kind))],bounds:[Math.min(...xs),Math.max(...xs)]};
});

assert.equal(assembly.profile.lengthCm,376.5);
assert.deepEqual(assembly.kinds,['wallTopOmega']);
assert.deepEqual(assembly.bounds,[5,381.5]);
assert.equal(assembly.line.length,1);
assert.match(assembly.line[0][0],/^Duvar omegası/);
assert.deepEqual(assembly.line[0][1],[5,502,381.5,502,10]);
assert.deepEqual(errors,[]);
console.log('PASS 422 · Pano boyu, veranda, 3B montaj, dört yön, açıklık direği yüzü, tavan, stok, uyumsuzluk, hareket, silme ve kayıt');
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
