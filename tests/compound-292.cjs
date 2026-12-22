const assert=require('node:assert/strict');
const C=require('../taslaklar/odak-atolyesi/compound-gable.js');
function sample({w=1450,h=960,r=760,b=462,a=842,f=890,x=0,y=0}={}){
 const n=[[5,5],[w-5,5],[w-5,r-5],[a-5,r-5],[a-5,h-5],[b+5,h-5],[b+5,f-5],[5,f-5],[w-5,h-5]].map(([u,v],id)=>({x:x+u,y:y+v,id}));
 const edges=[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,0],[4,8],[8,2]];
 return {n,s:edges.map(([n1,n2],i)=>({n1,n2,dis:i<8,k:10,tip:i<8?'duvar':'veranda'})),catiYon:'dikey',opt:{h:250}};
}
for(const d of [sample(),sample({x:-340,y:164.25,w:1560,h:1003,f:915}),sample({w:1500,x:120,b:525,h:1050,r:780,f:925})]){
 const s=C.detect(d);assert(s);
 const t=C.solve(s,{eave:30});let i=0;
 d.roofs=C.build(t,z=>({id:'z'+(++i),...z}));
 assert(C.valid(d));assert.deepEqual(d.roofs.map(q=>q.angle),[90,0,90]);
 const wing=C.frame(t,1),bay=C.frame(t,2);
 assert.equal(bay.length,1);assert.equal(bay[0].p.y,t.y+t.depth);
 assert.equal(wing.filter(u=>u.extension).every(u=>u.extension.y===t.y+t.depth&&u.extensionCm===t.tail),true);
 assert(wing.filter(u=>u.extension).length>1);
 assert(Math.abs(t.span+t.tail-t.depth-t.eave)<.001);
 assert.equal(C.solve(s,{eave:30,tail:t.tail+3}).span,t.span-3);
 assert.throws(()=>C.solve(s,{tail:-2}));
 assert.throws(()=>C.solve(s,{tail:99999}));
 assert.throws(()=>C.solve(s,{step:0}));
 d.roofs[0].angle=0;assert(!C.valid(d));d.roofs[0].angle=90;
 d.n[8].x+=100;assert(!C.detect(d));assert(!C.valid(d));
}
const other=sample();other.s.pop();assert.equal(C.detect(other),null);
assert.equal(C.detect({nodes:[],segs:[]}),null);
console.log('292 compound roof tests OK');
