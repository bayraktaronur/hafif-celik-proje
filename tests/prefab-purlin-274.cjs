// Standalone engine checks. Synthetic dimensions and rotations.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const app=process.argv[2]||path.resolve(__dirname,'../taslaklar/odak-atolyesi');
const engine=fs.readFileSync(path.join(app,'single-engine.js'),'utf8').replaceAll('\r\n','\n'),ctx={};
for(const name of ['RoofCore','LoadingCore']){
 const start=engine.indexOf('root.'+name+'=api'),lo=engine.lastIndexOf('(function(root,factory)',start),hi=engine.indexOf('\n});',start);
 assert(start>0&&lo>=0&&hi>start);vm.runInNewContext(engine.slice(lo,hi+4),ctx);
}
const {RoofCore:R,LoadingCore:L}=ctx,near=(a,b)=>assert(Math.abs(a-b)<1e-5,a+' vs '+b);

for(const invalid of [0,-1,NaN,Infinity,'4200',null,1e7])assert.equal(L.purlinLap20(invalid),null);
for(const [len,a,b] of [[1800,0,1],[3000,0,1],[3000.01,1,0],[4200,1,0],[4200.1,0,2],[5800,0,2],[5801,1,1],[7000,1,1],[7001,2,0],[8200,2,0],[8201,0,3],[9800,1,2],[12200,3,0],[12400,1,3]]){
 const p=L.purlinLap20(len);
 assert.deepEqual([p.n4200,p.n3000],[a,b]);
 near(p.overlapMm,(a+b-1)*200);near(p.requiredMm,len+p.overlapMm);
 near(p.offcutMm+p.requiredMm,4200*a+3000*b);
 near(p.lastMm+p.offcutMm,b?3000:4200);
}
for(let n=1;n<35000;n+=23){
 const p=L.purlinLap20(n);
 assert(p.lastMm>0&&p.offcutMm>=0&&p.totalMm>=p.requiredMm);
 assert.equal(p.pieces,p.n4200+p.n3000);
 assert(p.pieces===1||4200*(p.pieces-1)-200*(p.joints-1)<n);
 assert(p.n4200===0||p.totalMm-1200<p.requiredMm);
}
const sums=L.purlinLapSummary([4200,7000,9800,0].map(lengthMm=>({lengthMm})));
assert.deepEqual([sums.lines,sums.joints,sums.pieces,sums.invalid],[3,3,6,1]);
near(sums.overlapMm,600);near(sums.requiredMm,sums.lengthMm+600);
const js=fs.readFileSync(path.join(app,'purlin-assembly.js'),'utf8');
const geo={RoofCore:R,RoofStudio:{},LoadingCore:L,G:{opt:{}},RoofWorkflow:{trusses:()=>[]}};
const mark=js.indexOf(" const parent=$('roof-panel-model')");
assert(mark>0);
vm.runInNewContext(js.slice(0,mark)+'globalThis.parts={P,U,example,overview};})();',geo);
const {P,U,example,overview}=geo.parts;
const range=a=>Math.max(...a)-Math.min(...a);
near(range(P.map(p=>p[0])),96);near(range(P.map(p=>p[1])),35);near(range(U.map(p=>p[0])),51);
const ok=items=>assert(items.length&&items.every(i=>i.poly.every(p=>Number.isFinite(p.x+p.y+p.z))));
for(const angle of [0,90,180,270])for(const material of ['metal','trapez']){
 const z=R.defaults({type:'besik',w:920,d:720,pitch:30,datum:'trim',angle,material,eaves:[50,50,50,50],production:{role:'main',parentId:'',relative:0},layers:[{...R.LAYERS[0]}]});
 geo.G.roofs=[z];
 const m=R.calculate([z]),layout=R.purlinRuns([z],m,false,true);
 assert.equal(layout.pending.length,0);
 const r=layout.runs[0];assert(r&&Number.isFinite(r.slope));
 const v=overview(layout,m,r.id);assert.equal(v.missing,0,material+' '+angle);ok(v.items);
 const stations=i=>i.poly.map(p=>10*((p.x-r.p.x)*(r.q.x-r.p.x)+(p.y-r.p.y)*(r.q.y-r.p.y))/Math.hypot(r.q.x-r.p.x,r.q.y-r.p.y));
 const selected=v.items.filter(i=>i.asikId===r.id);
 near(range(selected.flatMap(stations)),r.lengthMm);
 const bands=selected.filter(i=>i.kind==='overlap').map(i=>range(stations(i))).filter(n=>n>.001);
 assert(bands.length);for(const b of bands)near(b,200);
 const joint=example(r,'joint',true,false,false);ok(joint);
 const x=k=>joint.filter(i=>i.kind===k).flatMap(i=>i.poly.map(p=>p.x));
 near(Math.max(...x('purlinA'))-Math.min(...x('purlinB')),20);
 const seat=example(r,'seat',false,true,true);ok(seat);
 for(const kind of ['trussU','omegaPurlin','purlinOSB'])assert(seat.some(i=>i.kind===kind));
}
console.log('PASS purlin cut, stock, section, seat, splice and rotated roof');
