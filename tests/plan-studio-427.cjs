// Synthetic roofs only. No customer files, drawings or pricing.
'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_PATH||undefined});
 const errors=[];
 try{
  const p=await browser.newPage({offline:true,viewport:{width:1500,height:920}});
  p.setDefaultTimeout(16000);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('dialog',d=>d.accept());
  await p.goto(pathToFileURL(path.resolve(__dirname,'../taslaklar/odak-atolyesi/prefabrik-427.html')).href);
  await p.click('#homeNew');await p.fill('#nameBox','Makas denetimi');await p.click('#rename .primary');
  await p.waitForFunction(()=>document.querySelector('iframe.active')?.contentWindow?.Studio?.state()?.projectName==='Makas denetimi');
  const f=await(await p.$('iframe.active')).contentFrame();
  const result=await f.evaluate(()=>{
    const seed=Studio.state(), make=(id,x,y,w,d)=>({id,name:id,type:'besik',group:'ana',x,y,w,d,h:250,angle:0,pitch:28,ridge:50,wallTop:250,datum:'trim',fasciaDepth:12,eaves:[27,27,34,34],material:'sandvic',parapet:0,gutters:true,width:100,packageArea:2.52,fire:5,allowance:0,maxLength:0,lap:20});
    const A=make('long',0,0,502,753), B=make('short',502,0,125.5,251);B.eaves[0]=0;
    function run(roofs){
     Studio.loadProject(PlanProject.validate({...seed,catiYon:roofs[0].angle===90?'dikey':'yatay',roofs:structuredClone(roofs)}));
     return G.roofs.flatMap(RoofWorkflow.trusses);
    }
    function inspect(){
     const m=RoofStudio.model(),scene=RoofStudio.reviewScene(),d=ProjectReview.current();
     const faces=scene.filter(t=>t.kind==='vergeLip'),edges=RoofStudio.vergeEdges(m);
     const parts=k=>d.list.filter(t=>t.kind===k&&(!G.building||t.level===G.building.levels[G.building.active].name));
     const caps=parts('endCap'),rails=parts('zRail');
     const check=(ok,msg)=>{if(!ok)throw Error(msg)};
     check(caps.length===edges.length,'Kapama U adedi '+caps.length+'/'+edges.length);
     check(rails.length===edges.filter(e=>Math.abs(e.p.z-e.q.z)>.00001).length,'Z adedi');
     for(const [i,e] of edges.entries()){
      const {p,q,zoneId}=e,L=Math.hypot(p.x-q.x,p.y-q.y);
      const lip=faces.find(t=>t.zone===zoneId&&t.pickEdge===[e.type,p.x,p.y,q.x,q.y].join('/'));
      const cap=caps.find(t=>t.name.endsWith('AK'+String(i+1).padStart(2,'0')));
      check(lip&&cap,'Kapama U referansı '+i);
      const a=lip.poly[0],nx=(p.y-q.y)/L,ny=(q.x-p.x)/L,dist=(x,y)=>(x-a.x)*nx+(y-a.y)*ny;
      const sign=Math.sign(dist(p.x,p.y)),ix=d.list.indexOf(cap),offsets=[];
      for(let j=d.list[ix-1]?.end||0;j<cap.end;j+=4)for(let k=j;k<j+3;k++){
       const t=3*d.tri[k]; offsets.push(sign*dist(d.xyz[t]/100,d.xyz[t+1]/100));
      }
      check(Math.abs(Math.min(...offsets)-.25)<.02&&Math.abs(Math.max(...offsets)-2.25)<.02,'Alın V / '+cap.name+' '+[Math.min(...offsets),Math.max(...offsets)]);
     }
     return {edges:edges.length,caps:caps.length,zGuides:rails.length,inside:true,
      gableFaces:scene.filter(t=>t.mountedGable).length,purlins3D:new Set(scene.filter(t=>t.kind==='omegaPurlin').map(t=>t.asikId)).size};
    }
    function intersections(d){
     const parts=k=>d.list.filter(t=>t.kind===k&&(!G.building||t.level===G.building.levels[G.building.active].name));
     const axes=[0,1,2],pt=i=>axes.map(j=>d.xyz[3*i+j]);
     function triangles(t){
      const out=[],i=d.list.indexOf(t);
      for(let j=d.list[i-1]?.end||0;j<t.end;j+=4)out.push([pt(d.tri[j]),pt(d.tri[j+1]),pt(d.tri[j+2])]);
      return out;
     }
     const sub=(p,q)=>axes.map(i=>p[i]-q[i]),cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x],dot=([a,b,c],[x,y,z])=>a*x+b*y+c*z;
     function hits(p,q,[a,b,c]){
      const d=sub(q,p),e=sub(b,a),f=sub(c,a),u=cross(d,f),det=dot(e,u);
      if(Math.abs(det)<1e-6)return false;
      const r=sub(p,a),s=cross(r,e),h=dot(r,u)/det,k=dot(d,s)/det,t=dot(f,s)/det;
      return h>=0&&k>=0&&h+k<=1&&t>1e-7&&t<1-1e-7;
     }
     function pair(a,b){
      for(const i of axes){
       const l=a[0][i],m=a[1][i],n=a[2][i],r=b[0][i],s=b[1][i],t=b[2][i];
       if(Math.max(l,m,n)<Math.min(r,s,t)||Math.min(l,m,n)>Math.max(r,s,t))return false;
      }
      return axes.some(i=>hits(a[i],a[(i+1)%3],b)||hits(b[i],b[(i+1)%3],a));
     }
     const boards=parts('cladding').flatMap(triangles),lines=parts('omegaPurlin');
     const conflicts=lines.filter(t=>triangles(t).some(a=>boards.some(b=>pair(a,b))));
     if(conflicts.length)throw Error('Betopan kesişimi '+conflicts.map(t=>t.name));
     return {purlins3D:lines.length,gableTriangles:boards.length,intersections:lines.length&&boards.length?0:null};
    }
    for(const [i,angle] of [0,90,180,270].entries()){
     const pitch=[23,28,33,28][i];
     run([{...A,angle,pitch,material:i===2?'shingle':A.material}]);
     const z=G.roofs[0],R=RoofStudio,C=RoofCore,fs=C.zoneFaces(z);
     const rate=Math.hypot(fs[0].a,fs[0].b);
     const layers=C.layers(z,!!G.opt.osb).reduce((d,l)=>d+(l.id==='osb'?1.2:.08),.12);
     const drop=layers+3.63*Math.hypot(1,rate);
     const before=JSON.stringify(R.betopanTakeoff()),info=inspect();
     const skin=R.planStructure().filter(t=>t.mountedGable),points=skin.flatMap(t=>t.poly);
     const gaps=points.map(p=>Math.min(...fs.map(t=>C.height(t,p)))-p.z);
     if(info.caps!==4||(i!==2&&!info.purlins3D)||!points.length||Math.abs(Math.min(...gaps)-drop)>.001)
      throw Error('Alın üst sınırı '+[angle,Math.min(...gaps),drop,points.length,info.purlins3D]);
     const cut=R.planStructure(true).filter(t=>!t.stepReturn).flatMap(t=>t.poly);
     const peak=pts=>Math.max(...pts.map(p=>p.z));
     if(!cut.length||Math.abs(peak(cut)-peak(points))>.001)throw Error('Üretim ve alın üst kotları farklı');
     const area=R.planStructure(true).reduce((v,t)=>{
      const poly=t.poly.map(p=>RoofCore.untransform(z,p));
      return v+C.area(poly.map((p,i)=>({x:p.y,y:t.poly[i].z})))/10000;
     },0);
     if(Math.abs(area-R.betopanTakeoff().area)>.00001)throw Error('Net alın alanı');
     if(before!==JSON.stringify(R.betopanTakeoff()))throw Error('Kesim listesi değişti');
    }
    run([A,B]);
    const m=RoofStudio.model(),layout=RoofCore.purlinRuns(G.roofs,m,!!G.opt.osb,true);
    const shared=layout.runs.find(t=>t.headReachMm&&t.stationMm===0);
    if(!shared)throw Error('Ortak baş örneği yok');
    const line=RainDrainage.runs(m,G.roofs,RoofCore).find(r=>r.zoneId===shared.zoneId&&
     Math.abs((shared.p.x-r.p.x)*r.inward.x+(shared.p.y-r.p.y)*r.inward.y)<.01);
    const points=RoofStudio.reviewScene().filter(t=>t.asikId===shared.id).flatMap(t=>t.poly);
    const offsets=points.map(p=>(p.x-line.p.x)*line.inward.x+(p.y-line.p.y)*line.inward.y);
    if(!line||!points.length||Math.min(...offsets)<.039)throw Error('Özel baş aksında aşık dışarı taşıyor');
    const lengths=points.map(p=>(p.x-line.p.x)*line.u.x+(p.y-line.p.y)*line.u.y);
    if(Math.abs((Math.max(...lengths)-Math.min(...lengths))*10-shared.lengthMm)>.01)throw Error('Aşık kısaldı');
    const d=ProjectReview.current();
    const info=intersections(d);
    if(info.intersections!==0||!d.list.filter(t=>t.kind==='cladding').every(t=>t.detail.includes('üst başlığında biter')))throw Error('Kaplama kontrolü');
    return inspect();
  });
  assert.deepEqual(errors,[]);console.log('427 OK',result);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
