// Run with node tests/prefab-omega-259.cjs. No customer files needed.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=fs.readFileSync(process.argv[2]||path.join(__dirname,'../taslaklar/odak-atolyesi/single-engine.js'),'utf8');
const start=src.indexOf('// PrefabOmega60: independent'),end=src.indexOf('// PrefabOmega60 review',start);
assert(start>=0&&end>start);
const context={window:{},isPref:()=>true,G:{opt:{}}};
vm.runInNewContext(src.slice(start,end),context);
const core=context.window.PrefabOmega60;
const steps=[[0,0],[360,0],[360,60],[480,60],[480,410],[360,410],[360,240],[120,240],[120,120],[0,120]];
function run(vertices,angle=0,pitch=120,inner=true){
 const points=vertices.map(([x,y])=>({x,y}));
 const edges=points.map((a,i)=>({a,b:points[(i+1)%points.length],inner,k:6}));
 const result=core.layout(edges,angle,core.settings({omega60Step:pitch}));
 assert(!result.error);
 return JSON.parse(JSON.stringify(result));
}
function positions(result){
 return result.parts.map(({a,b,netMm})=>[a.x,a.y,b.x,b.y,netMm]).sort((a,b)=>a[1]-b[1]);
}
const expected=[[123,120,477,120,3540],[363,240,477,240,1140],[363,360,477,360,1140]];
assert.deepEqual(positions(run(steps)),expected);
assert.deepEqual(positions(run([...steps].reverse())),expected);
assert.deepEqual(positions(run(steps.slice(3).concat(steps.slice(0,3)))),expected);
const mirror=steps.map(([x,y])=>[x+13,417-y]);
assert.deepEqual(positions(run(mirror)),expected.map(([a,b,c,d,n])=>[a+13,417-b,c+13,417-d,n]).reverse());
const rotated=run(steps.map(([x,y])=>[y,x]),90);
assert.deepEqual(positions(rotated).map(([a,b,c,d,n])=>[b,a,d,c,n]).sort((a,b)=>a[1]-b[1]),expected);
const scaled=run(steps.map(([x,y])=>[x,y*.75]),0,90);
assert.deepEqual(positions(scaled),expected.map(([a,b,c,d,n])=>[a,b*.75,c,d*.75,n]));
assert.equal(run(steps,0,100).aligned,false);
assert.equal(run(steps,0,120,false).aligned,false);
assert.equal(run([[0,0],[240,0],[240,410],[0,410]]).aligned,false);
const conflict=[[0,0],[240,0],[240,60],[360,60],[360,180],[480,180],[480,410],...steps.slice(5)];
assert.equal(run(conflict).aligned,false);
const split=steps.slice();split.splice(7,0,[220,240]);
assert.deepEqual(positions(run(split)),expected);
console.log('PASS 259 stepped walls, pitch, clipping, rotation, translation, winding, exterior, conflicting axes and split edges');
