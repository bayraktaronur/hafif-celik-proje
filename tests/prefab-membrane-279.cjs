// Synthetic roofs only. Exercise the same core used by the standalone page.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const app=process.argv[2]||path.resolve(__dirname,'../taslaklar/odak-atolyesi');
const engine=fs.readFileSync(path.join(app,'single-engine.js'),'utf8').replaceAll('\r\n','\n'),ctx={};
for(const name of ['RoofCore','LoadingCore','LoadingRoofBridge']){
 const start=engine.indexOf('root.'+name+'=api'),lo=engine.lastIndexOf('(function(root,factory)',start),hi=engine.indexOf('\n});',start);
 assert(start>0&&lo>=0&&hi>start);vm.runInNewContext(engine.slice(lo,hi+4),ctx);
}
const {RoofCore:R,LoadingCore:L}=ctx;
const bridge=ctx.LoadingRoofBridge,standalone=require(path.join(path.resolve(app),'loading-roof-bridge.js'));
const osb={...R.LAYERS.find(l=>l.id==='osb')},mem={...R.LAYERS.find(l=>l.id==='membran'),fire:37};
const simple=R.defaults({type:'besik',w:180,d:170,eaves:[0,0,0,0],pitch:22,layers:[mem,osb]});
function check(zones,cfg){
 const before=JSON.stringify(zones),m=R.calculate(zones),data={zones,model:m,frames:[]};
 const calc=api=>api.append({rows:[],orphan:[]},data,cfg,L).rows.filter(r=>r.name==='Membran');
 const rows=calc(bridge);
 assert.equal(JSON.stringify(rows),JSON.stringify(calc(standalone)));
 assert.equal(JSON.stringify(zones),before);
 const targets=m.layerTotals.filter(t=>t.layer==='membran');
 for(const t of targets.filter(t=>t.basis==='osb')){
  assert.equal(t.netArea,m.layerTotals.find(l=>l.zoneId===t.zoneId&&l.layer==='osb').netArea);
  assert.equal(t.fire,5);
 }
 assert.equal(rows.length,m.membraneOrders.length);
 assert.equal(targets.reduce((s,t)=>s+t.quantity,0),rows.reduce((s,r)=>s+r.calculated,0));
 return {rows,m};
}
const first=check([simple]);
assert.equal(first.rows[0].qty,1);
assert.equal(first.rows[0].unit,'rulo');
assert.equal(L.shipment(first.rows[0]).spare,0);
const other={...simple,id:'extra',x:1500,layers:[osb,mem]};
const shared=check([simple,other]);
assert.equal(shared.rows.length,1);assert.equal(shared.rows[0].qty,1);
assert.equal(shared.m.membraneOrders[0].purchaseArea,10);
assert.equal(shared.m.membraneOrders[0].zones.length,2);
assert.equal(check([simple,{...other,layers:[osb,{...mem,width:125}]}]).rows.length,2);
assert.equal(check([{...simple,layers:[osb]}]).rows.length,0);
assert.equal(check([{...simple,layers:[mem]}]).rows[0].qty,null);
const size=10/1.05*10000/simple.d/Math.hypot(1,simple.pitch/100);
assert.equal(check([{...simple,w:size}]).rows[0].qty,1);
assert.equal(check([{...simple,w:size+.01}]).rows[0].qty,2);
const outline=[[0,0],[980,0],[980,440],[635,440],[635,870],[0,870]].map(([x,y])=>({x,y}));
const z={...simple,w:980,d:870,datum:'trim',edgeEaves:Array(6).fill(45),outline,production:{role:'main',parentId:'',relative:0}};
for(const angle of [0,24,90,180]){
 const {rows,m}=check([{...z,angle}]),order=m.membraneOrders[0];
 const expected=m.area+45*(440+90)*Math.hypot(1,z.pitch/100)/1e4;
 assert(Math.abs(order.netArea-expected)<1e-6);
 assert(Math.abs(order.requiredArea-expected*1.05)<1e-6);
 assert.equal(rows[0].qty,Math.ceil(expected*1.05/10));
 const strips=m.layerCuts.filter(c=>c.layer==='membran');
 assert(strips.length>rows[0].qty);
 const drawn=strips.reduce((sum,r)=>sum+R.area(r.polygons[0])*Math.hypot(1,z.pitch/100)/1e4,0);
 assert(Math.abs(drawn-expected)<1e-6);
 assert.equal(check([{...z,angle,layers:[osb,{...mem,overlapWidth:8,overlapLength:12}]}]).rows[0].qty,rows[0].qty);
}
const {basis,key}=first.rows[0],cfg={manual:[],adjustments:[{key,basis,qty:2,reason:'Saha',referenceId:''}]};
assert.equal(check([simple],cfg).rows[0].qty,2);
assert.equal(check([{...simple,w:300}],cfg).rows[0].qty,null);
console.log('Membran · net OSB, ortak rulo, %5, eşiği aşma, dönüş, katman ve manuel adet OK');
