// Test the shipped junction, panel and loading functions without order data.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const app=process.argv[2]||path.resolve(__dirname,'../taslaklar/odak-atolyesi');
const text=fs.readFileSync(app.endsWith('.js')?app:path.join(app,'single-engine.js'),'utf8').replaceAll('\r\n','\n');
const mark=text.indexOf('root.LoadingCore=api');
const ctx={PF:{PANEL:125.5,YARIM:62.75},window:{},fmtCm:String,dist:(x,y,X,Y)=>Math.hypot(X-x,Y-y)};
ctx.getNode=id=>ctx.G.nodes.find(n=>n.id===id);
ctx._segLen=s=>{const a=ctx.getNode(s.n1),b=ctx.getNode(s.n2);return Math.hypot(a.x-b.x,a.y-b.y)};
ctx.catiYatay=()=>ctx.horizontal;
ctx._bilesenler=()=>Object.fromEntries(ctx.G.nodes.map(n=>[n.id,1]));
vm.runInNewContext(text.slice(text.lastIndexOf('(function(root,factory)',mark),text.indexOf('\n});',mark)+4),ctx);
vm.runInNewContext(text.slice(text.indexOf('var PF_TOL='),text.indexOf('// Screen-only annotation preferences')),ctx);
function setup(horizontal=true,flip=1,reverse=false){
 const G=ctx.G={nodes:[{id:'o',x:0,y:0}],segs:[],elemanlar:[],rooms:[]};ctx.horizontal=horizontal;
 for(const [i,[x,y]] of [[-1,0],[0,1],[1,0],[0,-1]].entries()){
  const id='arm'+i,dx=flip*x;
  G.nodes.push({id,x:251*(horizontal?dx:y),y:251*(horizontal?y:-dx)});
  G.segs.push({id,k:10,n1:reverse?id:'o',n2:reverse?'o':id,dis:i<2});
 }
 if(reverse)G.segs.reverse();
 return G;
}
const center=()=>ctx.pfAnaliz().bag.filter(j=>j.nid==='o');
for(const horizontal of [true,false])for(const flip of [-1,1])for(const rev of [true,false]){
 const G=setup(horizontal,flip,rev);
 const j=center();assert.equal(j.length,1);assert.equal(j[0].tip,'X');assert(j[0].returnCross);
 const m=ctx.panelMetraj();
 assert.equal(m.bag.X,1);assert.equal(m.bag.kose,0);assert.equal(m.xUyari,0);
 for(const r of m.A.runs){
  const along=Math.abs(horizontal?r.uy:r.ux)>.99;
  const start=r.nodes[0].nid==='o';
  assert.equal(start?r.s0:r.s1,along?0:5);
  const gap=r.dis&&!along?0:5;
  r.owner.pnlCfg={explicit:true,dizi:start?[125.5-gap,125.5]:[125.5,125.5-gap]};
 }
 const original=JSON.stringify(G.segs);
 for(const r of ctx.pfAnaliz().runs){
  assert(!r.cfgHata);assert.equal(r.slots.length,2);
  assert.equal(r.slots[0].b,125.5);assert.equal(r.slots[1].b,251-r.s1);
 }
 assert.equal(JSON.stringify(G.segs),original);
 const h=ctx.LoadingCore.classifyH({x:0,y:0},[],true,[],j[0]);
 assert.equal(h.ear,false);assert.equal(h.dowel,false);
 assert.equal(h.label,'Kulaksız');
}
setup().segs.pop();assert.equal(center()[0].tip,'H3');
setup().segs.splice(2);assert.equal(center()[0].tip,'kose');
setup().segs[3].tip='veranda';assert.equal(center()[0].tip,'H3');
setup().segs[3].k=6;assert(!center().some(j=>j.returnCross));
setup().nodes[4].x+=35;assert(!center().some(j=>j.returnCross));
setup().segs.forEach(s=>s.dis=false);assert(!center().some(j=>j.returnCross));
console.log('PASS four-way H, rotations, original panel marks, L/T, mixed, oblique and veranda arms');
