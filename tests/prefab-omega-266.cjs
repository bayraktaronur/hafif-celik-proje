// Run with node tests/prefab-omega-266.cjs. No customer files needed.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=fs.readFileSync(process.argv[2]||path.join(__dirname,'../taslaklar/odak-atolyesi/single-engine.js'),'utf8');
const start=src.indexOf('// PrefabOmega60: independent'),end=src.indexOf('// PrefabOmega60 review',start);
assert(start>=0&&end>start);
const context={window:{},isPref:()=>true,G:{opt:{}}};
vm.runInNewContext(src.slice(start,end),context);
const core=context.window.PrefabOmega60;
// Verify the real layout path, including insets, direction and floating point noise.
function strips(net,angle=0,exact=false,limit=6180){
 const a=angle*Math.PI/180,dx=Math.cos(a),dy=Math.sin(a);
 const x=net/10+10;
 const corners=[[0,0],[x,0],[x,160],[0,160]].map(([s,t])=>({x:91+s*dx-t*dy,y:23+s*dy+t*dx}));
 const edges=corners.map((p,i)=>({a:p,b:corners[(i+1)%4],inner:false,k:10}));
 const settings=core.settings({omega60Exact:exact,omega60Limit:limit,omega60Step:50});
 const result=core.layout(edges,angle,settings);
 assert.equal(result.error,undefined);assert(result.parts.length>=2);
 return result.parts;
}
for(const angle of [0,90,31,-17]){
 for(const [net,cut] of [[6175,6180],[6174.999,6170],[6175.001,6180],[6165,6160],[6180,6180],[3665,3660],[3705,3700],[1195,1190],[1782.5,1780],[3037.5,3040]]){
  for(const exact of [false,true]){
   for(const p of strips(net,angle,exact)){
    assert.equal(p.netMm,net);
    assert.equal(p.mm,exact?net:cut);
    assert(!p.over);
   }
  }
 }
}
assert(strips(6175,0,false,6175).every(p=>p.over));
assert(strips(6175,0,true,6175).every(p=>!p.over));
assert(strips(6175,0,false,5000).every(p=>p.over));
console.log('PASS 266 · 6175 → 6180, adjacent sizes, other midpoints, net mode, rotation, stock limit');
