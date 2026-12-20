// Standalone engine checks. Synthetic dimensions and rotations.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const app=process.argv[2]||path.resolve(__dirname,'../taslaklar/odak-atolyesi');
const engine=fs.readFileSync(path.join(app,'single-engine.js'),'utf8').replaceAll('\r\n','\n'),ctx={};
for(const name of ['RoofCore','LoadingCore']){
 const start=engine.indexOf('root.'+name+'=api'),lo=engine.lastIndexOf('(function(root,factory)',start),hi=engine.indexOf('\n});',start);
 assert(start>0&&lo>=0&&hi>start);vm.runInNewContext(engine.slice(lo,hi+4),ctx);
}
const {RoofCore:R,LoadingCore:L}=ctx,near=(a,b)=>assert(Math.abs(a-b)<1e-5,a+' vs '+b);
const osb={...R.LAYERS[0]},base={type:'besik',w:920,d:720,pitch:30,datum:'trim',material:'metal',eaves:[50,50,50,50],production:{role:'main',parentId:'',relative:0}};
const z=R.defaults({...base,layers:[osb]});
assert.equal(R.purlinSpacing(z),350);
assert.equal(R.purlinSpacing({...z,layers:undefined},true),350);
assert.equal(R.purlinSpacing({...z,layers:[]},true),null);
for(const material of ['trapez','sandvic']){
 assert.equal(R.purlinSpacing({...z,material}),400);
 assert.equal(R.purlinSpacing({...z,material,layers:[]}),800);
}
assert.equal(R.purlinStations(512,350),null);
assert.equal(R.purlinStations(3000,600),null);
for(const [length,n] of [[4320,13],[2335,7],[512.48,2],[1912.48,6]]){
 const a=R.purlinStations(length,350),p=a.positions;assert.equal(p.length,n);
 near(p[0],20);near(p[1]-p[0],342.48);near(p.at(-1),length-150);
 for(let i=2;i<p.length-1;i++)near(p[i]-p[i-1],350);
 assert(p.every((v,i)=>!i||v>p[i-1]));
}
for(const step of [400,800]){
 const p=R.purlinStations(3000,step).positions;
 near(p[0],0);near(p[1],342);near(p[2],342+step);near(p.at(-1),2880);
}
const poly=a=>a.map(([x,y])=>({x,y}));
function calculate(zone){
 const orig=JSON.stringify(zone),m=R.calculate([zone]),p=R.purlinRuns([zone],m);
 assert.equal(JSON.stringify(zone),orig);
 assert.equal(p.pending.length,0);assert(p.runs.length>0);
 assert.equal(p.runs.length,new Set(p.runs.map(r=>r.id)).size);
 const unique=new Set();
 for(const run of p.runs){
  assert.equal(run.spacingMm,350);near(Math.hypot(run.q.x-run.p.x,run.q.y-run.p.y)*10,run.lengthMm);
  const a=R.untransform(zone,run.p),b=R.untransform(zone,run.q);near(a.y,b.y);
  const key=[a.x,a.y,b.x].map(x=>x.toFixed(3)).join('/');
  assert(!unique.has(key));unique.add(key);
 }
 return p.runs;
}
for(const angle of [0,90,180,270,37]){
 const simple=calculate({...z,angle,eaves:[20,65,35,51]});
 assert(simple.every(r=>r.lengthMm===10050));
 const outline=poly([[0,0],[920,0],[920,320],[610,320],[610,720],[0,720]]);
 for(const g of [0,20,40,60]){
  const stepped={...z,angle,outline,eaves:[g,g,g,g]},runs=calculate(stepped);
  const all=runs.filter(r=>r.continuous);
  assert(all.length>=2&&all.every(r=>r.lengthMm===10*(920+2*g)));
  assert(runs.some(r=>r.lengthMm===10*(610+2*g)));
  assert(runs.some(r=>r.lengthMm===10*(310+g)&&r.returnMm===g*10));
 }
 const left={...z,angle,outline:poly([[0,0],[920,0],[920,720],[310,720],[310,320],[0,320]]),edgeEaves:[30,55,30,40,30,25]};
 const runs=calculate(left);
 assert(runs.some(r=>r.lengthMm===3350&&r.returnMm===400));
 assert(runs.some(r=>r.lengthMm===7050));assert(runs.some(r=>r.lengthMm===10000));
 const inset=calculate({...z,angle,outline:poly([[0,0],[920,0],[920,720],[650,720],[650,420],[250,420],[250,720],[0,720]]),edgeEaves:[30,22,30,41,30,17,30,22]});
 assert(inset.some(r=>r.lengthMm===4000&&r.returnMm===580));
}
assert.equal(R.purlinRuns([{...z,type:'tek'}],R.calculate([{...z,type:'tek'}])).pending.length,1);
assert.equal(L.purlinStock(2550),null);
assert.equal(L.purlinStock(7510).n4200,2);
const items=calculate(z).map(r=>({name:'Omega aşık',group:'Metal',size:'4200 mm',source:{id:r.id,purlinRule:{...r,...L.purlinStock(r.lengthMm),count:1,stockMm:4200}}}));
const row=L.build(items).rows[0];assert.equal(row.qty,items.length);
assert(L.csv([row]).includes('350 mm'));
const manual={manual:[],adjustments:[{key:row.key,basis:row.basis,qty:3,reason:'Test',referenceId:''}]};
assert.equal(L.build(items,manual).rows[0].qty,3);
items[0].source.purlinRule.stationMm+=5;assert.equal(L.build(items,manual).rows[0].qty,null);
console.log('PASS 273 · metal + OSB, station end gaps, rotations, asymmetric eaves, common runs, recesses, legacy spacing, CSV and manual invalidation')
