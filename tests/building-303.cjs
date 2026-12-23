// Run with Node. Only generated plans, no customer data.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const dir=process.env.APP||path.resolve(__dirname,'../taslaklar/odak-atolyesi');
const C=require(path.join(dir,'building-core.js')),ctx={window:{},BuildingCore:C};
vm.runInNewContext(['frame-reference.js','frame-model.js','floor-layers.js','outside-stair.js','building-assembly.js'].map(f=>fs.readFileSync(path.join(dir,f),'utf8')).join('\n'),ctx);
const A=ctx.window.BuildingAssembly,S=ctx.window.OutsideStair;
const plan={n:[],s:[]},base={dir:'y',height:20,deck:1.6,pitch:125.5,stock:125,box:{x:0,y:0,w:753,h:650},holes:[],widths:[],cuts:[],confirmed:false,insulation:0};
for(const angle of [0,90,180,270]){
 const s={angle,x:angle===0?0:753,y:angle===180?0:650,width:110,landing:125.5,balcony:376.5,count:16,tread:25,guard:105,start:4,apron:20};
 if(angle===90)Object.assign(s,{x:0,y:0});
 if(angle===270)Object.assign(s,{x:753,y:753});
 const a={...base,exteriorStair:s,...(angle%180?{dir:'x',box:{x:0,y:0,w:650,h:753}}:{})};
 if(angle===270)s.x=650;
 assert(S.valid(s));
 const m=C.layout(a,plan);
 assert.equal(m.parts.length,6);
 assert.equal(m.parts.filter(t=>t.balcony).length,3);
 assert(m.parts.every(t=>t.cells.length===1&&t.h===(t.balcony?775.5:650)));
 assert.equal(m.bandLength,2*(753+650+125.5));
 assert.equal(m.internalArea,48.945);
 const b={levels:[{id:'a'},{id:'b'}],spans:[a],active:0};
 const first=S.corners(b);b.active=1;assert.deepEqual(first,S.corners(b));
 const faces=[];S.model(b,0,30,301.6,faces);
 assert.equal(faces.filter(t=>t.kind==='outsideTreads').length,96);
 assert.equal(Math.max(...faces.filter(t=>t.kind==='outsideLanding').flatMap(t=>t.poly.map(p=>p.z))),331.6);
 if(angle===0)for(const insulation of [0,8]){
  const out=A.assembly({...a,insulation},m,plan,280,0,{mode:'stack'}).items;
  const wool=out.filter(t=>t.kind==='insulation');
  assert.equal(!!wool.length,insulation>0);assert.ok(wool.every(t=>t.poly.every(p=>p.y<=650)));
  const boards=out.filter(t=>t.kind==='deck').flatMap(t=>t.poly);
  assert.equal(Math.max(...boards.map(p=>p.y)),775.5);
  assert.equal(Math.max(...boards.map(p=>p.z)),301.6);
  const mesh=out.filter(t=>t.partId==='0-Ş01'&&t.kind==='chassis');
  assert.ok(mesh.some(t=>Math.abs(t.poly[0].y-775.5)<.001));
 }
}
assert.equal(C.deckName({deckMaterial:'fibercement'}),'Fibercement');
assert.equal(C.deckName({}),'Betopan');
console.log('303 · Four orientations, continuous chassis, optional stone wool, 16 mm boards and landing OK');
