// One confirmed overall length. Layout remains in cm, shop dimensions in mm.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const dir=path.join(__dirname,'../taslaklar/odak-atolyesi');
const C=require(path.join(dir,'building-core.js')),ctx={window:{},BuildingCore:C};
vm.runInNewContext(['frame-reference.js','frame-model.js','floor-layers.js','building-assembly.js'].map(f=>fs.readFileSync(path.join(dir,f),'utf8')).join('\n'),ctx);
const base={dir:'y',height:20,pitch:125.5,stock:125,deck:2,insulation:0,box:{x:0,y:0,w:188.25,h:700.25},holes:[],cuts:[],widths:[125.5,62.75],confirmed:false};
const swap=({x,y,w,h})=>({x:y,y:x,w:h,h:w});
const all=C.layout(base);
assert.equal(all.missing,0);
assert.deepEqual(all.parts.map(p=>[p.w,p.h,p.shopWidthMm,p.shopLengthMm]),[[125.5,700.25,1250,7000],[62.75,700.25,625,7000]]);
assert.equal(all.issues.length,1); // Manual support check still pending.
for(const h of [507,700,700.24,700.26,701.25]){
 const m=C.layout({...base,box:{...base.box,h}});
 assert(m.parts.every(p=>p.h===h&&p.shopLengthMm===null));
 assert.equal(m.missing,2);
}
const custom={key:all.parts[0].key,w:1240,h:6992,note:'Özel'};
assert.equal(C.layout({...base,cuts:[custom]}).parts[0].shopLengthMm,6992);
const stale=C.layout({...base,box:{...base.box,h:510},cuts:[custom]});
assert.equal(stale.parts[0].shopLengthMm,null);
assert(stale.issues.some(t=>t.includes('eski ölçüler')));
for(const dir of ['x','y'])for(const head of [true,false]){
 const trans=o=>dir==='x'?swap(o):o;
 const a={...base,dir,box:trans(base.box),holes:[trans({x:0,y:head?0:500.25,w:45,h:200})]};
 const m=C.layout(a),p=m.parts[0];
 assert(p.step&&p.shopLengthMm===7000&&p.shopWidthMm===1250);
 assert(m.issues.some(t=>t.includes('Kademe')));
 const {items}=ctx.window.BuildingAssembly.assembly(a,m,{n:[],s:[]},280,0,{mode:'stack'});
 const range=arr=>{
  const vs=arr.flatMap(t=>t.poly.map(p=>p[dir]));
  return [Math.min(...vs),Math.max(...vs)].map(n=>+n.toFixed(4));
 };
 const steel=items.filter(t=>t.partId==='0-Ş01'&&t.kind==='chassis');
 assert.deepEqual(range(steel),[.125,700.125]);
 assert.deepEqual(range(items.filter(t=>t.kind==='deck')),[0,700.25]);
 const shoulder=steel.filter(t=>t.member===(head?'head':'tail')&&t.poly.every(p=>Math.abs(p[dir]-(head?200:500.25))<7));
 assert.equal(range(shoulder)[head?0:1],head?200:500.25);
}
console.log('İmalat boyu, özel kesim önceliği, yönler, katmanlar ve kademe sınırları doğrulandı.');
