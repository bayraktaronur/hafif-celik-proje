// Run with node tests/building-288.cjs. No customer files required.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const dir=path.join(__dirname,'../taslaklar/odak-atolyesi');
const C=require(path.join(dir,'building-core.js')),ctx={window:{},BuildingCore:C};
vm.runInNewContext(['frame-reference.js','frame-model.js','floor-layers.js','building-assembly.js'].map(f=>fs.readFileSync(path.join(dir,f),'utf8')).join('\n'),ctx);
const A=ctx.window.BuildingAssembly;
const blank={dir:'y',height:20,pitch:125.5,stock:125,deck:2,insulation:0,box:null,holes:[],cuts:[],widths:[],confirmed:false};
const base={...blank,box:{x:15,y:5,w:251,h:600},holes:[{x:0,y:0,w:45,h:120,name:'Girinti'}],widths:[125.5,125.5]};
const m=C.layout(base),plan={n:[],s:[]};
assert.equal(m.parts.length,2);assert(m.parts[0].step);
const v={mode:'layers'},snap=JSON.stringify(base);
const {items,fallback}=A.assembly(base,m,plan,280,0,v);
assert.equal(fallback.length,0);
assert.equal(new Set(items.filter(t=>t.member==='cross').map(t=>t.partId)).size,2);
const range=(items,attr)=>{const vs=items.flatMap(s=>s.poly.map(p=>p[attr]));return [Math.min(...vs),Math.max(...vs)]};
for(const t of items)for(const p of t.poly){
 assert(Number.isFinite(p.x+p.y+p.z));
 assert(p.x>=15-.001&&p.x<=266+.001&&p.y>=5-.001&&p.y<=605+.001);
 assert(p.x>=60-.001||p.y>=125-.001);
}
assert.equal(range(items.filter(t=>t.kind==='deck'),'z').join(),[535,537].join());
assert.equal(range(items.filter(t=>t.kind==='chassis'),'z').join(),[385,405].join());
assert.equal(range(items.filter(t=>t.kind==='chassis'&&t.partId==='0-Ş02'),'x').map(n=>+n.toFixed(4)).join(),[140.75,265.75].join());
const steel=A.assembly(base,m,plan,280,0,{mode:'seated'}).items;
assert(steel.every(t=>t.kind==='chassis'));
assert.equal(range(steel,'z').join(),'280,300');
const disabled=A.assembly(base,m,plan,280,0,v,{...A.state,insulation:false}).items;
assert(disabled.every(t=>t.kind!=='insulation'));
assert.equal(JSON.stringify(base),snap);
assert.equal(A.assembly({...base,height:18},m,plan,280,0,v).fallback.length,2);
for(const dir of ['x','y']){
 const poly=[[0,0],[500,0],[500,400],[250,400],[250,300],[0,300]];
 const n=poly.map(([x,y],id)=>({x,y,id})),upper={n,s:[],r:[{nodeIds:n.map(p=>p.id)}]};
 const a=A.footprint(upper,{...blank,dir});
 assert.equal(C.layout(a,upper).area,17.5);assert.equal(a.holes.length,1);assert(!a.confirmed);
 assert.throws(()=>A.footprint(upper,a));
 const ws=A.widths(a);assert.equal(ws.reduce((s,w)=>s+w,0),dir==='x'?400:500);
 assert.equal(C.layout({...a,widths:ws}).area,17.5);
}
const balanced=A.widths({...blank,box:{x:0,y:0,w:380,h:100}});
assert.equal(balanced.join(),'125,125,65,65');
console.log('Şase kesiti, kademeli girinti, net alan, yön, katman ve kayıt kontrolleri geçti.');
