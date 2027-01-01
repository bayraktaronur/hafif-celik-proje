// Synthetic walls only. No customer files, drawings or pricing.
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
  await p.goto(pathToFileURL(path.resolve(__dirname,'../taslaklar/odak-atolyesi/prefabrik-434.html')).href);
  await p.click('#homeNew');await p.fill('#nameBox','Pencere ve omega');await p.click('#rename .primary');
  await p.waitForFunction(()=>document.querySelector('iframe.active')?.contentWindow?.Studio?.state()?.projectName==='Pencere ve omega');
  const f=await(await p.$('iframe.active')).contentFrame();
  const result=await f.evaluate(()=>{
   const ok=(x,label)=>{if(!x)throw Error(label)},C=RoofCore,seed=Studio.state();
   const pts=[[0,0],[502,0],[502,400],[376.5,400],[313.75,459],[188.25,459],[125.5,400],[0,400]];
   for(const angle of [0,90,180,270]){
    const turn=(x,y)=>C.transform({angle,x:550,y:550},{x,y});
    const n=pts.map(([x,y],i)=>({id:'n'+i,...turn(x,y)}));
    const s=n.map((p,i)=>({id:'w'+i,n1:p.id,n2:n[(i+1)%n.length].id,k:10,dis:true,kSabit:true}));
    const e=[0,3,4,5].map((i,j)=>{
     const [en,yuk]=j===0?[60,60]:j===2?[80,180]:[50,180];
     const L=Math.hypot(n[i].x-n[i+1].x,n[i].y-n[i+1].y);
     return {id:'win'+i,segId:'w'+i,t:(j===0?62.75:L/2)/L-en/2/L,tip_:'pencere',en,yuk,penTip:j===0?'vasistas':'sabit'};
    });
    Studio.loadProject(PlanProject.validate({...seed,sistem:'prefabrik',catiYon:angle%180?'dikey':'yatay',
     opt:{...PlanProject.DEFAULT_OPTIONS,h:250,cati:'besik'},n,s,e,r:[],roofs:[]}));
    Studio.fit();draw();
    const layout=AutoBay.levels(G);
    ok(layout.caps.length===1&&layout.caps[0].z.h===220,'Cumba kotu '+angle);
    ok(!AutoBay.gableSpans(G,C).length,'Alın bulunmayan ara kat');
    const support=[turn(-5,305),turn(-5,405),turn(507,405),turn(507,305)];
    const z=RoofStudio.make({...turn(-5,405),angle:(angle+270)%360,type:'besik',w:300,d:512,wallTop:250,h:250,pitch:30});
    z.childJoin={points:support,support,mode:'valley'};
    z.production={role:'child',parentId:'parent'};
    G.roofs.push(z);
    const heads=()=>AutoBay.gableSpans(G,C);
    const h=heads();
    ok(h.length===1&&h[0].lengthCm===251&&h[0].adjacent.length===2,'Baş makasın altında tek kesintisiz omega '+angle+' '+JSON.stringify(h));
    const bay=layout.caps[0].z;
    ok(Math.abs(h[0].level-AutoBay.omegaDrop-RoofLevelMath.peak(bay,C)-.8)<.001,'Üst boşluk');
    const pitch=bay.pitch;bay.pitch=22;
    ok(AutoBay.check(G,C).some(x=>x.includes('omegasının altı')),'Şingıl çakışması');bay.pitch=pitch;
    const copy=z.childJoin.support;
    z.childJoin.support=[support[0],turn(200,405),support[2],support[3]];
    ok(!heads().length,'Kısmi alın');z.childJoin.support=copy;
    const workflow=RoofWorkflow.trusses;
    try{
     RoofWorkflow.trusses=()=>[];
     ok(!heads().length,'Gerçek baş makas yok');
    }finally{RoofWorkflow.trusses=workflow;}
    G.roofs.pop();
    const check=wall=>{
     const floor=wall.surfaces.filter(f=>f.layer==='betopan'&&!f.woodSkin);
     for(const o of e){
      const seg=s.find(v=>v.id===o.segId),p=n.find(v=>v.id===seg.n1),q=n.find(v=>v.id===seg.n2);
      const len=Math.hypot(q.x-p.x,q.y-p.y),x=a=>((a.x-p.x)*(q.x-p.x)+(a.y-p.y)*(q.y-p.y))/len;
      const all=floor.filter(f=>f.segmentId===o.segId);
      ok(all.length>0,'Betopan '+o.segId);
      const caps=all.filter(f=>f.poly.every(a=>Math.abs(a.z-f.poly[0].z)<1e-6)&&f.poly[0].z>0&&f.poly[0].z<(o.segId==='w0'?250:220)-.001);
      ok(caps.length>=2,'Gerçek pencere alt kenarı korunmalı '+o.segId);
      for(const f of caps)ok(f.poly.every(p=>x(p)>=o.t*len-.01&&x(p)<=o.t*len+o.en+.01),'Pencerenin yanında sahte yatay yüz '+o.segId);
     }
     return wall.parts.filter(p=>p.kind==='wallPanel').map(p=>[p.partId,p.widthMm,p.heightMm]);
    };
    const raw=check(Wall3D.build()),finished=check(Wall3D.finished());
    ok(JSON.stringify(raw)===JSON.stringify(finished),'Teslim görünümü kesimi değiştirdi');
    const roof={faces:C.zoneFaces(bay).map(f=>({...f,zoneId:bay.id}))};
    const flat=RoofHatch.edges(roof,[bay]),high=RoofHatch.edges(roof,[bay],30);
    ok(flat.length&&high.length===flat.length&&high.every((l,i)=>['p','q'].every(k=>Math.abs(l[k].z-flat[i][k].z-30)<.001)),'Su basmanı ve tarama kotu');
   }
   return true;
  });
  assert.equal(result,true);assert.deepEqual(errors,[]);
  console.log('434 OK · Dört yön, düz ve eğik pencere, baş makas, 220 cm cumba, tarama kotu');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
