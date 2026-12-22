// Regression for handed steps, independent layout and shop dimensions (cm / mm).
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const dir=path.join(__dirname,'../taslaklar/odak-atolyesi');
const C=require(path.join(dir,'building-core.js')),ctx={window:{},BuildingCore:C};
vm.runInNewContext(['frame-reference.js','frame-model.js','floor-layers.js','building-assembly.js'].map(f=>fs.readFileSync(path.join(dir,f),'utf8')).join('\n')+'\nthis.ref=FRAME_REFERENCE.members',ctx);
const base={dir:'y',height:20,pitch:125.5,stock:125,deck:2,insulation:0,box:{x:0,y:0,w:188.25,h:480},holes:[],cuts:[],widths:[125.5,62.75],confirmed:false};
const span=(items,axis)=>{
 const a=items.flatMap(s=>s.poly.map(v=>v[axis]));assert(a.length);
 return [Math.min(...a),Math.max(...a)].map(x=>+x.toFixed(4));
};
const swap=({x,y,w,h})=>({x:y,y:x,w:h,h:w});
for(const dir of ['x','y'])for(const left of [true,false])for(const head of [true,false]){
 const trans=r=>dir==='x'?swap(r):r;
 const hole={x:left?0:80.5,y:head?0:360,w:45,h:120};
 const a={...base,dir,box:trans(base.box),holes:[trans(hole)]};
 const m=C.layout(a),s=m.parts[0];
 assert.equal(m.parts.length,2);assert(s.step);
 assert.deepEqual(m.parts.map(p=>[p.w,p.shopWidthMm]),[[125.5,1250],[62.75,625]]);
 assert.equal(m.missing,2);assert.equal(m.area,8.496);
 const {items,fallback}=ctx.window.BuildingAssembly.assembly(a,m,{n:[],s:[]},270,0,{mode:'frames'});
 assert(!fallback.length);
 const X=dir==='y'?'x':'y',Y=dir;
 const full=items.filter(t=>t.partId==='0-Ş01');
 assert.deepEqual(span(full,X),[.25,125.25]);
 assert.deepEqual(span(items.filter(t=>t.partId==='0-Ş02'),X),[125.625,188.125]);
 const rail=full.filter(t=>['head','tail'].includes(t.member)&&t.poly.every(p=>Math.abs(p[Y]-(head?120:360))<7));
 assert.equal(rail.length,ctx.ref[head?'head':'tail'].vertices.length/9);
 assert.deepEqual(span(rail,X),[6.2772,119.2228]);
 for(const s of full)for(const p of s.poly){
  if(p[Y]>hole.y+.001&&p[Y]<hole.y+hole.h-.001)assert(left?p[X]>=44.999:p[X]<=80.501);
 }
}
const m=C.layout(base);
assert.equal(C.layout({...base,cuts:[{key:m.parts[0].key,w:1240,h:4700,note:'Özel'}]}).parts[0].shopWidthMm,1240);
assert.equal(C.layout({...base,stock:123}).parts[0].shopWidthMm,null);
assert.deepEqual(C.layout({...base,box:{...base.box,w:249.75},pitch:125,widths:[125,62.5,62.25]}).parts.map(p=>p.shopWidthMm),[1250,625,null]);
console.log('Tam ve yarım enler, iki yön, dört kademe, tek başlık, boy teyidi ve özel en kontrolleri geçti.');
