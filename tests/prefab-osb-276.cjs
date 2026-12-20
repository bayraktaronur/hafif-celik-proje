// Synthetic roofs only. Exercise the same core used by the standalone page.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const app=process.argv[2]||path.resolve(__dirname,'../taslaklar/odak-atolyesi');
const engine=fs.readFileSync(path.join(app,'single-engine.js'),'utf8').replaceAll('\r\n','\n'),ctx={};
for(const name of ['RoofCore','LoadingCore','LoadingRoofBridge']){
 const start=engine.indexOf('root.'+name+'=api'),lo=engine.lastIndexOf('(function(root,factory)',start),hi=engine.indexOf('\n});',start);
 assert(start>0&&lo>=0&&hi>start);vm.runInNewContext(engine.slice(lo,hi+4),ctx);
}
const {RoofCore:R,LoadingCore:L}=ctx,near=(a,b)=>assert(Math.abs(a-b)<1e-5,a+' vs '+b);
const osb={...R.LAYERS.find(l=>l.id==='osb'),fire:15},nem={...R.LAYERS.find(l=>l.id==='nem')};
const outline=[[0,0],[920,0],[920,320],[610,320],[610,720],[0,720]].map(([x,y])=>({x,y}));
const sample=R.defaults({type:'besik',w:920,d:720,pitch:30,datum:'trim',material:'metal',outline,
 production:{role:'main',parentId:'',relative:0},layers:[osb,nem]});
const area=(m,r)=>r.polygons.reduce((n,p)=>{const f=m.faces.find(f=>f.zoneId===r.zoneId&&f.key===r.face);return n+R.area(p)*Math.hypot(1,f.a,f.b)/1e4},0);
function check(zones,legacy=false){
 const before=JSON.stringify(zones),m=R.calculate(zones,[],legacy);
 assert.equal(before,JSON.stringify(zones));
 const groups=new Map();
 for(const t of m.layerTotals.filter(t=>t.layer==='osb')){
  const k=t.width+'x'+t.length,rows=m.layerCuts.filter(r=>r.layer==='osb'&&r.zoneId===t.zoneId);
  assert.equal(rows.length,t.pieces);near(t.netArea,rows.reduce((n,r)=>n+area(m,r),0));
  assert.equal(t.quantity,t.stockSheets+t.spare);assert.equal(t.fire,0);near(t.purchaseArea,t.quantity*t.width*t.length/10000);
  if(!groups.has(k))groups.set(k,{spare:0,net:0,stock:new Map()});
  const g=groups.get(k);g.spare+=t.spare;g.net+=t.stockSheets;
  for(const r of rows){
   const {sheet,stockX:x,stockY:y,cutWidth:w,cutLength:h}=r;
   assert(w>0&&h>0&&x>=0&&y>=0&&x+w<=t.width+1e-6&&y+h<=t.length+1e-6);
   assert(area(m,r)*10000<=w*h+.001);
   if(!g.stock.has(sheet))g.stock.set(sheet,[]);
   for(const [X,Y,W,H] of g.stock.get(sheet))assert(x>=X+W+.29999||X>=x+w+.29999||y>=Y+H+.29999||Y>=y+h+.29999);
   g.stock.get(sheet).push([x,y,w,h]);
  }
 }
 for(const g of groups.values()){assert.equal(g.spare,g.stock.size?1:0);assert.equal(g.stock.size,g.net)}
 return m;
}
for(const angle of [0,33,90,180,270])for(const offset of [0,35,50,80]){
 const z={...sample,angle,edgeEaves:Array(6).fill(offset)},m=check([z]),t=m.layerTotals[0];
 const base=R.calculate([{...z,layers:[nem]}]);
 assert.equal(JSON.stringify(m.cutList),JSON.stringify(base.cutList));
 assert.equal(JSON.stringify(m.layerTotals[1]),JSON.stringify(base.layerTotals[0]));
 assert.equal(JSON.stringify(m.edges),JSON.stringify(base.edges));
 near(t.netArea,m.area+offset*(320+offset*2)*Math.hypot(1,.3)/1e4);
 if(offset){
  assert.equal(t.returns.length,1);near(t.returns[0].to,310+offset);near(t.returns[0].returnCm,offset);
 }else assert.equal(t.returns.length,0);
 if(offset===50)assert(!m.layerCuts.some(r=>r.join)); // combined width exceeds stock
 if(offset===80){
  assert(m.layerCuts.some(r=>r.join));assert(m.layerCuts.some(r=>r.orientation==='yatay'));
  assert(t.stockSheets<t.pieces);
 }
}
const simple=R.defaults({layers:[osb],w:49,d:180,eaves:[0,0,0,0],pitch:25});
const two=check([simple,{...simple,x:500,id:'other'}]);
assert.equal(two.layerTotals.reduce((n,t)=>n+t.quantity,0),2);
check([simple,{...simple,x:500,id:'other',layers:[{...osb,width:125,length:250}]}]);
for(const type of ['tek','kirma','besik'])check([{...simple,type,w:510,d:500,angle:25}]);
assert.equal(check([{...sample,layers:undefined}],true).layerTotals[0].spare,1);
assert.equal(check([{...sample,layers:[]}],true).layerTotals.length,0);
const z={...sample,edgeEaves:Array(6).fill(50)},m=check([z]);
const data={zones:[z],model:m,frames:[]};
const result=ctx.LoadingRoofBridge.append({rows:[],orphan:[]},data,undefined,L);
const row=result.rows.find(r=>r.name.startsWith('OSB'));
assert.equal(row.qty,m.layerTotals[0].quantity);
assert.equal(row.calculated,row.qty-1);assert.equal(L.shipment(row).spare,1);
console.log('OSB · stepped eaves, layout, common cuts, stock sizes, allowance, legacy and shipping OK');
