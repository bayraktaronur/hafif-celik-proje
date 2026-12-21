// Exercise the actual stock engine and scene geometry with synthetic spans.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const app=process.argv[2]||path.resolve(__dirname,'../taslaklar/odak-atolyesi');
const file=app.endsWith('.js')?app:path.join(app,'single-engine.js');
const engine=fs.readFileSync(file,'utf8').replaceAll('\r\n','\n');
const nodes=[{id:'a',x:0,y:0},{id:'b',x:261,y:0}];
const seg={tip:'veranda',k:10,id:'test',n1:'a',n2:'b'};
const ctx={G:{segs:[seg]},getNode:id=>nodes.find(n=>n.id===id),isPref:()=>true};
ctx.window=ctx;
const core=engine.indexOf('root.LoadingCore=api'),lo=engine.lastIndexOf('(function(root,factory)',core),hi=engine.indexOf('\n});',core);
assert(core>0&&lo>=0&&hi>core);
vm.runInNewContext(engine.slice(lo,hi+4),ctx);
const cut=engine.indexOf('function cutMm(width)'),end=engine.indexOf('const panelInfo=pfSegPanelHTML',cut);
assert(cut>0&&end>cut);
vm.runInNewContext(engine.slice(cut,end)+'\nthis.Modular={cutMm};',ctx);
vm.runInNewContext(engine.slice(engine.indexOf('window.BalconyWall='),engine.indexOf('function draftStorageKey(')),ctx);
const B=ctx.BalconyWall;
assert.equal(B.layout(seg),null);
assert.equal(B.items(250).length+B.surfaces().length,0);
seg.balcony={heightCm:80};
function check(len,height){
 nodes[1].x=len+10;seg.balcony.heightCm=height;
 const l=B.layout(seg),items=B.items(250);
 assert.equal(l.start,5);assert.equal(l.net,len);
 assert.equal(l.pieces.reduce((sum,x)=>sum+x.width,0),len);
 assert.equal(l.pieces.at(-1).b,len+5);
 assert.equal(items.filter(r=>r.name==='H').length,l.pieces.length-1);
 const faces=B.surfaces();
 assert.equal(Math.max(...faces.flatMap(f=>f.poly.map(v=>v.z))),height);
 assert.equal(faces.filter(f=>f.kind==='wallPanel').length,l.pieces.length*6);
 const r=ctx.LoadingCore.build(items,{manual:[],adjustments:[]}).rows.find(r=>r.balconyStock);
 assert.equal(r.qty,r.packing.length);
 assert.equal(r.packing.flatMap(p=>p.parts).length,l.pieces.length);
 for(const stock of r.packing){
  const used=stock.parts.reduce((sum,p)=>sum+p.cutMm*p.shortMm,0);
  assert.equal(stock.areaLeft+used,1250*2500);
  for(const p of stock.parts){
   assert(p.x>=0&&p.y>=0&&p.x+p.cutMm<=1250&&p.y+p.shortMm<=2500);
   for(const u of stock.parts)if(u!==p)assert(p.x+p.cutMm<=u.x||u.x+u.cutMm<=p.x||p.y+p.shortMm<=u.y||u.y+u.shortMm<=p.y);
  }
 }
 return r.qty;
}
assert.equal(check(251,80),1);
assert.equal(check(251,130),2);
assert(check(1004,150)>2);
for(const height of [50,80,110,155])for(const len of [60,125,125.25,125.5,149,250,356,675.25])check(len,height);
const before=Array.from(B.layout(seg).pieces,p=>p.width);
seg.balcony.remainderFirst=true;
assert.deepEqual(Array.from(B.layout(seg).pieces,p=>p.width),before.reverse());
seg.balcony.heightCm=260;
assert(B.items(250)[0].warning);
ctx.isPref=()=>false;
assert.equal(B.items(280).length+B.surfaces().length,0);
console.log('PASS balcony walls, stock, heights, seams, disabled mode');
