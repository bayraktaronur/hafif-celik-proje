// Run with Node and the Plan Studio engine. No customer project is required.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const engine=fs.readFileSync(process.argv[2]||path.join(__dirname,'../taslaklar/odak-atolyesi/single-engine.js'),'utf8');
const mark=engine.indexOf('root.LoadingCore=api');
const lo=engine.lastIndexOf('(function(root,factory)',mark),hi=engine.indexOf('\n});',mark);
assert(mark>0&&lo>=0&&hi>mark);
const context={};
vm.runInNewContext(engine.slice(lo,hi+4),context);
const C=context.LoadingCore;
const span=(mm,i,extra={})=>({name:'Oda '+i,roomId:i,mm,netMm:mm,...extra});
const items=parts=>parts.map(p=>({group:'Metal',name:'Duvar omegası · 60 mm özel boy',size:'60 × '+(p.shipMm??p.mm)+' mm',
 source:{id:'t'+p.roomId,omegaSpan:p}}));
const rows=(parts,mode='mixed',config)=>C.build(items(parts),config,300,mode).rows;
const lengths=rs=>Object.fromEntries(Array.from(rs,r=>[r.size,r.qty]));
const cuts=Array.from({length:5},(_,i)=>span(1780,i));
const whole=Array.from({length:6},(_,i)=>span(3660,10+i));
const list=[...cuts,...whole];
const mixed=rows(list),long=mixed.find(r=>r.omegaLong);
assert.deepEqual(lengths(mixed),{'60 × 2500 mm':1,'60 × 3660 mm':8});
assert.deepEqual(lengths(rows(list.slice().reverse())),lengths(mixed));
assert.equal(long.omegaLong.cutCount,4);assert.equal(long.leftoverMm,200);
assert.equal(mixed.find(r=>r.omegaStock).leftoverMm,720);
assert.equal(long.cutting.match(/artık 100 mm/g).length,2);
assert.deepEqual(lengths(rows(list,'2500')),{'60 × 2500 mm':5,'60 × 3660 mm':6});
assert.deepEqual(lengths(rows(list,'ready')),{'60 × 1780 mm':5,'60 × 3660 mm':6});
assert.deepEqual(lengths(rows(whole)),{'60 × 3660 mm':6});
assert.deepEqual(lengths(rows([span(1830,1),span(1830,2)])),{'60 × 3660 mm':1});
assert.deepEqual(lengths(rows([span(1830.001,1),span(1830,2)])),{'60 × 2500 mm':2});
assert.deepEqual(lengths(rows([span(1250,1),span(1250,2)])),{'60 × 2500 mm':1});
assert.deepEqual(lengths(rows([span(1800,1,{review:true}),span(1800,2)])),{'60 × 2500 mm':null});
assert.deepEqual(lengths(rows([span(2550,1),span(2501,2),span(1790,3),span(1750,4)])),{'60 × 3660 mm':1,'60 × 2550 mm':1,'60 × 2501 mm':1});
const wall={id:'w',lengthCm:125.5,widthMm:60};
const shared=C.omegaStockPlan([span(1190,1),span(1500,2)],[wall,{...wall,widthMm:100}]);
assert.equal(shared.sharedCount,1);assert.equal(shared.wallCount,0);assert.equal(shared.standard.length,2);
assert.equal(shared.standard[1].leftoverMm,55);
const change={manual:[],adjustments:[{key:long.key,basis:long.basis,reason:'Kontrol',referenceId:'',qty:9}]};
assert.equal(rows(list,'mixed',change).find(r=>r.key===long.key).qty,9);
assert.equal(rows(list,'2500',change).find(r=>r.key===long.key).qty,null);
let seed=265;
const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
for(let trial=0;trial<200;trial++){
 const ps=Array.from({length:trial%29},(_,i)=>span(100+Math.round(random()*30000)/10,i));
 const ws=Array.from({length:trial%7},(_,i)=>({...wall,id:i,lengthCm:10+Math.round(random()*3000)/10}));
 const prev=C.omegaStockPlan(ps,ws,'2500'),next=C.omegaStockPlan(ps,ws,'mixed');
 assert.equal(next.wallCount,prev.wallCount);assert.equal(next.sharedCount,prev.sharedCount);
 assert.equal(prev.bins.length,next.standard.length+2*next.longer.length);
 const all=Array.from(next.bins).flatMap(b=>Array.from(b.parts,p=>p.span));
 assert.equal(new Set(all).size,all.length);
 assert.equal(all.length,ps.filter(p=>p.mm<=2500).length);
 for(const b of next.bins){
  const total=b.parts.reduce((n,p)=>n+p.cutMm,0)+(b.walls||[]).reduce((n,w)=>n+w.cutMm,0);
  assert(total<=b.stockMm+1e-7&&Math.abs(b.stockMm-total-b.leftoverMm)<.001);
  for(const p of b.parts)assert.equal(next.allocation.get(p.span),b);
 }
}
console.log('PASS 265 · mixed / 2500 / ready, quantities, shared cuts, stale overrides, 200 capacity checks');
