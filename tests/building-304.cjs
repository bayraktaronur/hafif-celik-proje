// Dimensions are in cm in the model and mm in the lists.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const dir=process.env.APP||path.resolve(__dirname,'../taslaklar/odak-atolyesi'),ctx={window:{}};
vm.runInNewContext(fs.readFileSync(path.join(dir,'outside-stair.js'),'utf8'),ctx);
const S=ctx.window.OutsideStair;
assert.equal(S.section,'100 × 100 mm');
for(const angle of [0,90,180,270])for(const [width,landing,rise] of [[120,125.5,301.6],[135,145,282],[30,30,280]]){
 const s={angle,x:40,y:305,width,landing,balcony:430,count:16,tread:25,guard:110,start:4,apron:25};
 const b={spans:[{exteriorStair:s}],levels:[{id:'a'},{id:'b'}],active:0},faces=[],frame=[];
 S.model(b,0,30,rise,faces);S.model(b,0,30,rise,frame,true);
 const members=S.landingParts(s,rise);
 assert.equal(members.length,8);assert.equal(new Set(members.map(p=>p.id)).size,8);
 assert.equal(frame.length,24);assert.ok(frame.every(p=>p.kind==='outsideLanding'));
 assert.equal(faces.filter(q=>q.kind==='outsidePost').length,24);
 assert.equal(faces.filter(q=>q.kind==='outsideLanding').length,24);
 assert.equal(faces.filter(q=>q.kind==='outsideSurface').length,1);
 assert.equal(faces.filter(q=>q.kind==='outsideTreads').length,96);
 for(const [i,p] of members.entries()){
  const q=faces.filter(f=>f.partId==='b/outside/'+p.id);
  assert.equal(q.length,6);assert.ok(q.every(f=>f.profile.startsWith(S.section)));
  const pts=q.flatMap(f=>f.poly),extent=k=>Math.max(...pts.map(v=>v[k]))-Math.min(...pts.map(v=>v[k]));
  const dims=['x','y','z'].map(k=>Math.round(extent(k)*10)).sort((a,b)=>a-b);
  assert.deepEqual(dims,[100,100,p.mm]);
  if(p.key==='support'){assert.equal(p.z,0);assert.equal(p.Z,rise-10)}
  else{assert.equal(p.z,rise-10);assert.equal(p.Z,rise)}
  for(const t of members.slice(i+1)){
   assert.ok(p.X<=t.x||p.x>=t.X||p.Y<=t.y||p.y>=t.Y||p.Z<=t.z||p.z>=t.Z,'Profiles overlap');
  }
 }
 assert.equal(members.filter(p=>p.key==='end').length,2);
 assert.equal(members.filter(p=>p.key==='side').length,2);
 assert.equal(members.reduce((n,p)=>n+p.mm,0),Math.round(10*(4*(rise-10)+2*(width+landing-20))));
}
console.log('304 · 12 placements, section, counts, elevation and non-overlapping corners OK');
