// Run with Node. Synthetic outlines and cuts only.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const engine=fs.readFileSync(process.argv[2]||path.join(__dirname,'../taslaklar/odak-atolyesi/single-engine.js'),'utf8').replaceAll('\r\n','\n');
const context={};
for(const name of ['RoofCore','LoadingCore']){
 const mark=engine.indexOf('root.'+name+'=api'),lo=engine.lastIndexOf('(function(root,factory)',mark),hi=engine.indexOf('\n});',mark);
 assert(mark>0&&lo>=0&&hi>mark);vm.runInNewContext(engine.slice(lo,hi+4),context);
}
const {LoadingCore:C,RoofCore:R}=context;
const edge=(type,x,length)=>({type,zoneId:'test',length,p:{x,y:0,z:270},q:{x,y:100*length,z:270}});
const edges=[edge('eave',2,3.1),edge('eave',5,2.9),edge('verge',4,2.7),edge('step',6,1.3),edge('ridge',12,1.45)];
const cover={eave:{front:194,under:400},verge:{front:180,under:600}};
const items=C.boardexItems(edges,cover),rows=C.build(items).rows;
assert.equal(C.boardexItems(edges).length,0);
assert.equal(C.boardexItems(edges,{verge:cover.verge}).length,4);
assert.equal(C.boardexItems(edges,{eave:cover.eave}).length,4);
assert.throws(()=>C.boardexItems(edges,{verge:{front:0,under:200}}));
assert.equal(rows.length,4);
assert(rows.every(t=>t.qty===null&&t.calculated===null));
const top=rows.find(t=>t.name==='Boardex · Alın altı');
assert.equal(top.boardexMm,4000);assert.equal(top.size,'600 × 2800 mm');
const cfg={manual:[],adjustments:[{key:top.key,basis:top.basis,qty:3,referenceId:'',reason:'Test siparişi'}]};
const get=xs=>C.build(xs,cfg).rows.find(t=>t.key===top.key);
assert.equal(get([...items].reverse()).qty,3);assert.equal(get(items).spare,0);
assert.equal(get(C.boardexItems([...edges,edge('step',7,1.1)],cover)).qty,null);
assert.equal(C.build(C.boardexItems(edges,{eave:cover.eave}),cfg).orphan.length,1);
assert(C.csv(C.build(items,cfg).rows).includes('Test siparişi'));
const metal=(name,w,len)=>({group:'Metal',name,size:w+' × 2800 mm',source:{id:'v'+w,vergeRule:{lengthMm:len}}});
const galv=metal('Galvaniz Alın V',600,19615.919),standard=metal('Alın V',220,2800);
for(const sheet of [[],items]){
 const a=C.build([galv,...sheet],cfg).rows;
 assert.equal(a.find(r=>r.name===galv.name).qty,8);
 assert.equal(a.find(r=>r.name==='Aşık kapama U').qty,8);
 const mixed=C.build([standard,galv,...sheet],cfg).rows;
 assert.equal(mixed.find(r=>r.name==='Alın V').qty,2);
 assert.equal(mixed.find(r=>r.name==='Aşık kapama U').qty,10);
}
console.log('PASS 270 · separate Boardex order, scopes, face widths, stale references, unchanged metal counts, cap and CSV');
