// Regression: a sloping eave must not pull the bottom of the end wall down.
const assert=require('node:assert/strict');
const C=require('../taslaklar/odak-atolyesi/compound-gable.js');
const s={x:-123,y:128,width:1460,depth:960,body:880,bay:462,front:890,recess:760,wall:10};
for(const tail of [80,125,200])for(const pitch of [17,30,43]){
 const t=C.solve(s,{tail,pitch,eave:35,base:280});
 const zones=C.build(t,z=>({...z,id:z.name})),[main,z,bay]=zones;
 const saved=JSON.stringify(zones);
 const a={x:z.w,y:-t.eave},b={x:z.w,y:t.depth};
 const edge=C.infillEdge(z,a,b);
 assert.equal(edge[1].y-edge[0].y,t.span);
 assert.deepEqual(C.infillEdge(z,b,a),edge.slice().reverse());
 assert.equal(b.y,t.depth);
 assert.equal(C.infillEdge(main,a,b),null);
 assert.equal(C.infillEdge(bay,a,b),null);
 assert.equal(C.infillEdge({...z,compound:null},a,b),null);
 assert.equal(C.infillEdge(z,{x:0,y:0},{x:0,y:t.depth}),null);
 const head=C.frame(t,1).find(r=>r.trussKind==='head');
 assert.equal(edge[1].y+z.y,head.q.y);
 assert.equal(head.extension.y-head.q.y,tail);
 const poly=edge.map(p=>({x:z.x+p.x+6.31,y:z.y+p.y,z:t.base-1.5}));
 const items=[{kind:'cladding',zone:z.id,mountedGable:true,poly},
  {kind:'ceiling',poly:[0,1,2,3].map(i=>({x:s.x+s.width-(i<2?0:100),y:s.y+((i===0||i===3)?t.recess-10:t.depth),z:t.base}))}];
 C.under(items,zones);
 assert.deepEqual(items[0].poly.map(p=>p.z),[t.base-1.5,t.base-1.5]);
 assert.equal(items.length,3);
 assert(items[2].poly.every(p=>p.z===t.base));
 assert.equal(Math.min(...items[1].poly.map(p=>p.z)),t.level);
 assert.equal(JSON.stringify(zones),saved);
}
console.log('293 OK · 9 gable and sloping eave cases');
