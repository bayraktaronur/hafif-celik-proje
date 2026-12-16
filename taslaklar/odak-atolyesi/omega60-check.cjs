// Run in taslaklar/odak-atolyesi with node omega60-check.cjs
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const src=fs.readFileSync(__dirname+'/single-engine.js','utf8');
const start=src.indexOf('// PrefabOmega60: independent'),end=src.indexOf('// PrefabOmega60 review',start);
assert(start>=0&&end>start);
const context={window:{},isPref:()=>false,G:{opt:{}}};
vm.runInNewContext(src.slice(start,end),context);
const c=context.window.PrefabOmega60;
assert.equal(c.build().parts.length,0);
function lines(coords,angle=90,options={},cross=[],thickness=10){
 const points=coords.map(([x,y])=>({x,y}));
 return c.layout(points.map((a,i)=>({a,b:points[(i+1)%points.length],k:thickness,cross:cross.includes(i)})),angle,c.settings(options)).parts;
}
const rect=[[0,0],[250,0],[250,376.5],[0,376.5]];
const ver=lines(rect);
assert.equal(ver.length,3);
assert(ver.every(p=>p.mm===3660&&p.netMm===3665));
assert.equal(lines(rect,90,{omega60Exact:true})[0].mm,3665);
assert.equal(lines(rect,0).length,6);
assert.equal(lines(rect,90,{omega60Step:40}).length,5);
assert.equal(lines(rect,90,{},[],6).length,4);
assert.equal(lines(rect.slice().reverse()).length,3);
assert.deepEqual(lines(rect.map(([x,y])=>[y,-x]),0).map(r=>r.mm),ver.map(r=>r.mm));
assert.equal(lines([[0,0],[70,0],[70,400],[0,400]]).length,0);
const ell=lines([[0,0],[381.5,0],[381.5,439.25],[62.75,439.25],[62.75,313.75],[0,313.75]]);
assert.equal(ell.filter(p=>p.mm===4290).length,5);
assert.equal(ell.filter(p=>p.mm===3040).length,1);
const deep=[[0,0],[188.25,0],[188.25,815.75],[0,815.75],[0,313.75]];
assert(lines(deep).every(p=>p.over));
const split=lines(deep,90,{},[4]);
assert.equal(split.length,4);
assert(split.every(p=>p.split&&!p.over));
assert.equal(split.reduce((s,p)=>s+p.netMm,0),16115);
assert.equal(lines(deep,90,{omega60Limit:9000},[4]).length,2);
console.log('Omega 60 • geometry, axis, partitions, return, rounding and split checks passed');
