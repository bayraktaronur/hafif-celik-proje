'use strict';
// node tests/su-basmani-03.cjs  (no external dependencies)
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const dir=path.join(__dirname,'../taslaklar/odak-atolyesi/su-basmani-03');
const C=require(path.join(dir,'corner.js')),src=fs.readFileSync(path.join(dir,'index.html'),'utf8');
const scripts=Array.from(src.matchAll(/<script>([\s\S]*?)<\/script>/g),m=>m[1]);
assert.equal(scripts.length,3);
assert(src.includes(fs.readFileSync(path.join(dir,'corner.js'),'utf8').trim()));
const ctx=vm.createContext({});vm.runInContext(scripts[0],ctx);
const {FoundationSolid:S,FoundationData:D}=ctx;
const fixture={width:650,axis:650,span:320,depth:50,rise:30,top:30,risers:2,tread:40,left:40,right:40};
const near=(x,y)=>assert(Math.abs(x-y)<1e-5,x+' != '+y);
function run(overrides={}){
 const opts={...fixture,...overrides},g=C.layout(opts),p=C.parts(g.sections,{x:0,y:0});
 const base={id:'slab',kind:'foundation',height:30,poly:[{x:0,y:-1200},{x:opts.width,y:-1200},{x:opts.width,y:0},{x:0,y:0}]};
 const mesh=S.build([base,...p]),vol=kind=>mesh.patches.filter(f=>f.kind===kind).reduce((a,q)=>a+D.area(q.poly)*q.height/1e6,0);
 near(vol('foundation'),opts.width*1200*30/1e6);
 const landing=vol('foundationLanding'),steps=vol('foundationStep');
 const cells=C.cells(g.sections,0);
 near(cells.reduce((a,q)=>a+(q.X-q.x)*(q.Y-q.y)*q.z/1e6,0),landing+steps);
 for(const [i,q] of g.sections.entries()){
   near(D.area(q.poly.map(([x,y])=>({x,y}))),q.boxes.reduce((s,[x,y,X,Y])=>s+(X-x)*(Y-y),0));
   near(q.z,opts.top-i*opts.rise/(g.N||1));
 }
 const dist=C.dimensions(g.sections,opts.width,740);
 for(const q of dist.rows){
   near(q.left+q.front+q.right,opts.width);
   assert(Math.min(q.left,q.right,q.front)>=0);
   for(const k of ['left','right'])if(q.rear[k]!==null)near(q.rear[k]+q.returns[k],740);
 }
 return {...g,landing,steps,dist};
}
for(const axis of [0,650]){
 const g=run({axis}),side=axis?'right':'left';
 near(g.sections[0][side],160);near(g.sections[1][side],200);near(g.landing,.555);near(g.steps,.384);
 const one=run({axis,risers:1});assert.equal(one.sections.length,1);near(one.landing,.555);near(one.steps,0);near(one.sections[0][side],160);
 near(run({axis,endStyle:'level'}).steps,.33);
 near(run({axis,endStyle:'short'}).steps,.306);
}
near(run({axis:325}).steps,.3);
near(run({axis:325,risers:1}).landing,.48);
const flush=run({axis:160,risers:1});assert(!flush.sections[0].leftTurn);near(flush.landing,.48);
const lowerOnly=run({axis:325,span:610});assert(!lowerOnly.sections[0].rightTurn);near(lowerOnly.maxL,20);near(lowerOnly.maxR,20);
const both=run({axis:325,span:700,risers:1});near(both.landing,1.2);near(both.maxL,25);near(both.maxR,25);
assert.equal(C.layout({...fixture,rise:0}).N,0);
assert.throws(()=>C.layout({...fixture,risers:0}));assert.throws(()=>C.layout({...fixture,risers:1.5}));
for(const axis of [0,110,325,540,650])for(const risers of [1,2,3,6])for(const endStyle of ['level','short','long'])run({axis,risers,endStyle,left:27,right:49});
const mid=run({axis:404.66}).dist;
near(mid.lower.left,204.66);near(mid.lower.right,45.34);near(mid.lower.front,400);
near(mid.upper.left,244.66);near(mid.upper.right,85.34);near(mid.upper.front,320);
near(mid.shoulders.left,40);near(mid.shoulders.right,40);
assert.equal(mid.lower.rear.right,null);
for(const k of ['left','right']){
 const axis=k==='left'?11.58:638.42,other=k==='left'?'right':'left',d=run({axis}).dist;
 near(d.upper.returns[k],148.42);near(d.lower.returns[k],188.42);
 near(d.upper.rear[k],591.58);near(d.lower.rear[k],551.58);
 near(d.lower[k],0);near(d.lower[other],438.42);near(d.lower.front,211.58);
 const single=run({axis,risers:1}).dist;assert.equal(single.rows.length,1);near(single.lower.returns[k],148.42);
 const multi=run({axis,risers:4,left:31,right:50}).dist;
 multi.rows.forEach((q,i)=>near(q.returns[k],148.42+i*(k==='left'?31:50)));
 for(const off of [-.01,0,.01]){
  const q=run({axis:k==='left'?160-off:490+off}).dist;
  near(q.upper.returns[k],Math.max(0,off));near(q.lower.returns[k],40+off);
 }
}
const twoTurns=run({axis:325,span:720}).dist;
for(const k of ['left','right']){
 near(twoTurns.upper.returns[k],35);near(twoTurns.lower.returns[k],75);
 near(twoTurns.upper[k],0);near(twoTurns.lower[k],0);
}
assert.equal(C.dimensions([],650,740),null);
assert.equal(C.snapAxis(450.2,650,320,1,40,40,2.5).axis,450);
assert.equal(C.snapAxis(199.9,650,320,1,40,40,2.5).axis,200);
assert.equal(C.snapAxis(490.1,650,320,1,40,40,2.5).axis,490);
assert.equal(C.snapAxis(490.1,650,320,1,40,40,2.5).level,0);
assert.equal(C.snapAxis(450.2,650,320,0,40,40,2.5),null);
assert.equal(C.snapAxis(470,650,320,1,40,40,2.5),null);
near(run({axis:450.01}).maxR,.01);
near(run({axis:450}).maxR,0);
near(run({axis:450.01}).steps-run({axis:450}).steps,.1215);
assert(src.includes(fs.readFileSync(path.join(dir,'app.js'),'utf8').trim()));
console.log('SU-03 · Ön ve yan ölçü zincirleri, kısa dönüş, köşede alt basamak, tek rıht, hacim ve 3B kontrolü geçti.');
