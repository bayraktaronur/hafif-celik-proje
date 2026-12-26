'use strict';
// node tests/su-basmani-02.cjs  (no external dependencies)
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const dir=path.join(__dirname,'../taslaklar/odak-atolyesi/su-basmani-02');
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
 return {...g,landing,steps};
}
for(const axis of [0,650]){
 const g=run({axis}),side=axis?'right':'left';
 near(g.sections[0][side],160);near(g.sections[1][side],120);near(g.landing,.555);near(g.steps,.306);
 const one=run({axis,risers:1});assert.equal(one.sections.length,1);near(one.landing,.555);near(one.steps,0);near(one.sections[0][side],160);
 near(run({axis,endStyle:'level'}).steps,.33);
 near(run({axis,endStyle:'long'}).steps,.384);
}
near(run({axis:325}).steps,.3);
near(run({axis:325,risers:1}).landing,.48);
const flush=run({axis:160,risers:1});assert(!flush.sections[0].leftTurn);near(flush.landing,.48);
const lowerOnly=run({axis:325,span:610});assert(!lowerOnly.sections[0].rightTurn);near(lowerOnly.maxL,20);near(lowerOnly.maxR,20);
const both=run({axis:325,span:700,risers:1});near(both.landing,1.2);near(both.maxL,25);near(both.maxR,25);
assert.equal(C.layout({...fixture,rise:0}).N,0);
assert.throws(()=>C.layout({...fixture,risers:0}));assert.throws(()=>C.layout({...fixture,risers:1.5}));
for(const axis of [0,110,325,540,650])for(const risers of [1,2,3,6])for(const endStyle of ['level','short','long'])run({axis,risers,endStyle,left:27,right:49});
console.log('Su basmanı 02 · Köşe dönüşü, ortak hacim, tek rıht ve 3B yüzeyler doğrulandı.');
