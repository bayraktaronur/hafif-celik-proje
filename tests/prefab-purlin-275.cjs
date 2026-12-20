// Synthetic installation dimensions. No order data.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const app=process.argv[2]||path.resolve(__dirname,'../taslaklar/odak-atolyesi');
const engine=fs.readFileSync(path.join(app,'single-engine.js'),'utf8').replaceAll('\r\n','\n'),ctx={};
for(const name of ['RoofCore','LoadingCore']){
 const start=engine.indexOf('root.'+name+'=api'),lo=engine.lastIndexOf('(function(root,factory)',start),hi=engine.indexOf('\n});',start);
 assert(start>0&&lo>=0&&hi>start);vm.runInNewContext(engine.slice(lo,hi+4),ctx);
}
const {RoofCore:R,LoadingCore:L}=ctx,near=(a,b)=>assert(Math.abs(a-b)<1e-5,a+' vs '+b);
const outline=[[0,0],[920,0],[920,320],[610,320],[610,720],[0,720]].map(([x,y])=>({x,y}));
const z=R.defaults({type:'besik',w:920,d:720,pitch:30,datum:'trim',material:'metal',eaves:[50,50,50,50],outline,
 production:{role:'main',parentId:'',relative:0},layers:[{...R.LAYERS[0]}]});
const drawn={pitch:30,spans:[
 {left:-50,right:660,lo:-50,hi:770,measured:'both',stationsMm:[20,362,712,1062,1412,1762,2112,2462,2812,3162,3512,3862,4130.45]},
 {left:660,right:970,lo:-50,hi:370,measured:'lo',stationsMm:[20,362,712,1062,1412,1762,2040.07]}]};
const roof={...z,purlinDrawing:drawn};
function calc(zone,spatial=false){
 const snapshot=JSON.stringify(zone);R.validate([zone]);
 const result=R.purlinRuns([zone],R.calculate([zone]),false,spatial);
 assert.equal(snapshot,JSON.stringify(zone));return result;
}
const plain=calc(z);assert(plain.runs.every(r=>!r.drawingRefs));
for(const angle of [0,37,90,180,270]){
 const copy={...roof,angle},p=calc(copy,true);assert.equal(p.pending.length,0);
 assert.equal(p.runs.length,34);assert.equal(p.runs.filter(r=>r.continuous).length,6);
 assert(p.runs.slice(0,6).every(r=>r.lengthMm===10200&&r.drawingRefs.length===2));
 const [m,b]=[p.runs[6],p.runs[26]];
 near(m.stationMm,2112);near(b.stationMm,2040.07);near(m.lengthMm+b.lengthMm,10200);
 near(R.untransform(copy,m.q).x,R.untransform(copy,b.p).x);
 near(R.untransform(copy,b.p).y,-50+b.stationMm/10/Math.hypot(1,.3));
 assert.equal(b.drawingRefs[0].side,'lo');
 for(const r of p.runs.slice(27)){
  assert.equal(r.drawingRefs[0].side,'hi');assert.equal(r.returnMm,500);assert.equal(r.lengthMm,3600);
 }
 assert.deepEqual(p.runs.map(r=>r.stationMm),calc(copy).runs.map(r=>r.stationMm));
}
for(const changes of [{pitch:31},{eaves:[51,51,51,51]},{material:'trapez'}]){
 const p=calc({...roof,...changes});assert.equal(p.pending.length,1);assert(p.runs.every(r=>!r.drawingRefs));
}
for(const bad of [null,{},[],{pitch:30,spans:[]},...[[-1,50],[20,20],[20,NaN],[20,5000]].map(stationsMm=>({...drawn,spans:[drawn.spans[0],{...drawn.spans[1],stationsMm}]}))]){
 assert.throws(()=>R.validate([{...z,purlinDrawing:bad}]),/paftasındaki/);
}
const items=calc(roof).runs.slice(-7).map(r=>({name:'Omega aşık',group:'Metal',size:'4200 mm',source:{id:r.id,purlinRule:{...r,...L.purlinLap20(r.lengthMm),count:1,stockMm:4200}}}));
const row=L.build(items).rows[0];
assert.equal(row.qty,7);assert.match(row.purlinPlan,/AutoCAD/);assert.match(L.csv([row]),/teyit edin/);
console.log('PASS 275 · drawings, rotations, shared runs, returns, stale geometry, validation, loading and CSV');
