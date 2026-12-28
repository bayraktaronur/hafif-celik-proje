// Run with node tests/plan-studio-375.cjs. Synthetic data only.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const base=path.resolve(__dirname,'../taslaklar/odak-atolyesi/plan-studio-375');
const read=name=>fs.readFileSync(path.join(base,name),'utf8');
const src=read('single-engine.js'),start=src.indexOf('// PrefabOmega60: independent'),end=src.indexOf('// PrefabOmega60 review',start);
assert(start>0&&end>start);
const context={window:{},G:{opt:{}}};
vm.runInNewContext(src.slice(start,end)+read('omega-reference.js'),context);
const {PrefabOmega60:C,OmegaReference:D}=context.window;
const normal=C.settings(),reverse=C.settings({omega60Type:'reverse'});
assert.equal(normal.step,125.5);assert.equal(normal.type,'normal');
assert.equal(reverse.step,60);assert.equal(C.settings({omega60Step:60}).type,'reverse');
assert.equal(C.settings({omega60Step:50}).type,'custom');assert.equal(C.settings({omega60Step:50}).step,50);
assert.equal(C.settings({ceilingMode:'board'}).step,125.5);
const rect=(w,h)=>{
 const pts=[{x:0,y:0},{x:w,y:0},{x:w,y:h},{x:0,y:h}];
 return pts.map((a,id)=>({a,b:pts[(id+1)%4],k:10,id}));
};
const edges=rect(300,446),run=(opts,ang=0)=>C.layout(edges,ang,{...normal,...opts});
const auto=run({});assert.deepEqual([...auto.axes],[64.5,190,315.5]);
assert(auto.parts.every(p=>p.netMm===2900));
assert.equal(run(reverse).axes.length,7);
const first={edge:'min',offset:125.5};
assert.deepEqual([...run({first}).axes],[130.5,256,381.5]);
assert.deepEqual([...run({first:{edge:'max',offset:25}},90).axes],[19,144.5,270]);
assert(run({first:{edge:'min',offset:3}}).parts.some(p=>p.edgeRisk));
assert(run({first:{edge:'max',offset:126}}).error);
const clipped=run({voids:[{x:80,y:30,w:60,h:90},{x:0,y:155,w:300,h:40}]});
assert.deepEqual([...clipped.axes],[64.5,315.5]);
assert.equal(clipped.interrupted,2);
assert.deepEqual([...clipped.parts.filter(p=>p.stairTrim).map(p=>p.netMm)],[750,1550]);
assert(run({voids:[{x:0,y:0,w:300,h:64.5}]}).parts.some(p=>p.stairTrim&&p.a.y===64.5));
const rotated=run({voids:[{x:0,y:0,w:300,h:446}]},35);assert.equal(rotated.parts.length,0);
const parts=auto.parts.map(p=>({...p,roomId:'room'}));
const plan={rooms:[{id:'room',name:'Salon',edges,lo:5,hi:441,angle:0}],parts,cfg:normal};
function dxf(unit=1){
 const pairs=[0,'SECTION',2,'ENTITIES',0,'TEXT',1,'Duvar Omegası Yerleşim Planı',10,0,20,-540*unit];
 const box=(x,y,w,h)=>{
  pairs.push(0,'LWPOLYLINE',70,1);
  for(const [a,b] of [[x,y],[x+w,y],[x+w,y+h],[x,y+h]])pairs.push(10,a*unit,20,-b*unit);
 };
 box(-5,0,10,125);box(295,0,10,125);box(0,-5,125,10);box(0,441,125,10);
 for(const y of [130.5,256,381.5])pairs.push(0,'DIMENSION',70,32,13,5*unit,23,-y*unit,14,295*unit,24,-y*unit);
 pairs.push(0,'ENDSEC',0,'EOF');return pairs.join('\n');
}
for(const scale of [1,10]){
 const cad=D.read(dxf(scale),1/scale),c=D.compare(cad,plan,C);
 assert.equal(c.matches,0);assert.equal(c.proposals.length,1);assert.equal(c.proposals[0].offset,125.5);
 const after={...plan,parts:run({first:c.proposals[0]}).parts.map(p=>({...p,roomId:'room'}))};
 assert.equal(D.compare(cad,after,C).matches,3);
 cad.rows[0][2]-=10;assert.equal(D.compare(cad,plan,C).proposals.length,0);
 assert.throws(()=>D.compare({...cad,panels:[]},plan,C));
 assert.throws(()=>D.compare({...cad,rows:[...cad.rows,cad.rows[0]]},plan,C));
}
assert.throws(()=>D.read(''));assert.throws(()=>D.read(dxf()+'\n'+dxf()));
const B=require(path.join(base,'building-core.js'));
for(const kind of ['all','empty','shell','openings']){
 const opt={omega60Type:'reverse',omega60Step:60,omega60Ship:[{}],omega60Starts:[{}]};
 const b={levels:[{id:'ground',plan:{opt,n:[],s:[],r:[],e:[],roofs:[]}}],spans:[],posts:[]};
 B.add(b,{kind});
 const p=b.levels[1].plan.opt;
 assert.equal(p.omega60Type,'reverse');
 assert.equal(!!p.omega60Starts,kind==='all');assert.equal(!!p.omega60Ship,kind==='all');
 assert.equal(opt.omega60Starts.length,1);
}
console.log('PASS 375 normal/reverse, archived step, first axes, stair voids, envelope, CAD units/registration/refusal, floor copies');