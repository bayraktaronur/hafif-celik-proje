// Synthetic roofs only. Exercise the same core used by the standalone page.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const app=process.argv[2]||path.resolve(__dirname,'../taslaklar/odak-atolyesi');
const engine=fs.readFileSync(path.join(app,'single-engine.js'),'utf8').replaceAll('\r\n','\n'),ctx={};
for(const name of ['RoofCore','LoadingCore','LoadingRoofBridge']){
 const start=engine.indexOf('root.'+name+'=api'),lo=engine.lastIndexOf('(function(root,factory)',start),hi=engine.indexOf('\n});',start);
 assert(start>0&&lo>=0&&hi>start);vm.runInNewContext(engine.slice(lo,hi+4),ctx);
}
const {RoofCore:R,LoadingCore:L}=ctx,near=(a,b)=>assert(Math.abs(a-b)<1e-5,a+' vs '+b);
const outline=[[0,0],[1000,0],[1000,330],[540,330],[540,720],[0,720]].map(([x,y])=>({x,y}));
const sample=R.defaults({type:'besik',w:1000,d:720,pitch:30,datum:'trim',material:'metal',width:100,edgeEaves:Array(6).fill(54),outline,
 production:{role:'main',parentId:'',relative:0},layers:[{...R.LAYERS.find(l=>l.id==='osb')}]});

function check(z){
 const before=JSON.stringify(z),m=R.calculate([z]);
 assert.equal(before,JSON.stringify(z));
 const {stock,lapMm,pieces,sheets,reused,returns}=m.tilePlans[0];
 const n=Math.ceil((540+2*54)/100),bay=(460+54);
 assert.equal(stock[1850],n*2);assert.equal(stock[2550],n*2+2*Math.floor(bay/100));
 assert.equal(returns[0].to,bay);assert.equal(lapMm.length,1);
 assert.equal(lapMm[0],4400-Math.ceil(4140*Math.hypot(1,.3)));
 assert.equal(reused.length,1);near(reused[0],bay%100);
 assert.equal(sheets,m.cutList.length);assert.equal(pieces,sheets+1);
 assert.equal(m.cutList.filter(c=>c.tile.parts[0].join).length,1);
 const total=m.totals[0];let area=0;
 for(const c of m.cutList){
  assert.equal(c.tile.rule,'metal-course-v1');
  assert.equal(c.tile.parts.length,c.polygons.length);
  let end=0;
  for(const [i,p] of c.tile.parts.entries()){
   near(p.offset||0,end);
   end+=p.width;assert(end<=c.width+1e-5);
   near(p.length*10+p.lapMm+p.trimMm,c.length*10);
   assert.equal(p.lapMm,p.part===2?lapMm[0]:0);
   const f=m.faces.find(v=>v.key===p.face);
   area+=R.area(c.polygons[i])*Math.hypot(1,f.a,f.b)/1e4;
  }
 }
 near(total.area,area);near(total.area,m.layerTotals[0].netArea);
 near(total.blankArea,(stock[2550]*255+stock[1850]*185)/100);
 const rows=ctx.LoadingRoofBridge.append({rows:[],orphan:[]},{zones:[z],model:m,frames:[]},undefined,L).rows;
 const metal=rows.filter(r=>r.name==='Metal kiremit');assert.equal(metal.length,2);
 for(const [length,qty] of Object.entries(stock)){
  const row=metal.find(r=>r.size.includes(length+' mm'));
  assert.equal(row.qty,qty);assert.equal(row.calculated,qty);assert.equal(row.spare,0);
  assert.equal(L.shipment(row).spare,0);
 }
 assert.equal(JSON.stringify(R.calculate([{...z,layers:[]}]).cutList),JSON.stringify(m.cutList));
}
for(const angle of [0,33,90,180,270]){
 check({...sample,angle});
 check({...sample,angle,outline:outline.map(({x,y})=>({x:sample.w-x,y})).reverse()});
}
for(const settings of [{material:'trapez'},{width:80},{maxLength:260},{allowance:1},{pitch:40}]){
 const m=R.calculate([{...sample,...settings}]);
 assert.equal(m.tilePlans.length,0);assert(m.cutList.length>0);assert(m.cutList.every(c=>!c.tile));
}
const plain=R.defaults({w:810,d:720,eaves:[54,54,54,54],pitch:30,material:'metal'});
const m=R.calculate([plain,{...plain,x:1500,id:'other',material:'trapez'}]);
assert.equal(m.tilePlans.length,1);assert.equal(m.tilePlans[0].returns.length,0);
assert(m.cutList.every((c,i)=>c.number===i+1&&!!c.tile===(c.zoneId===plain.id)));
console.log('Metal kiremit · stok, bindirme, ortak kenar, dönüş, ayna, açı, elle kesim ve yükleme OK');
