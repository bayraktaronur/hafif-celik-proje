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
  await p.goto(pathToFileURL(path.resolve(__dirname,'../taslaklar/odak-atolyesi/prefabrik-436.html')).href);
  await p.click('#homeNew');await p.fill('#nameBox','Köşe ve U');await p.click('#rename .primary');
  await p.waitForFunction(()=>document.querySelector('iframe.active')?.contentWindow?.Studio?.state()?.projectName==='Köşe ve U');
  const f=await(await p.$('iframe.active')).contentFrame();
  const result=await f.evaluate(()=>{
   const ok=(a,m)=>{if(!a)throw Error(m)},close=(a,b)=>Math.abs(a-b)<.001;
   const pointsEq=(a,b)=>a.length===b.length&&a.every((p,i)=>close(p.x,b[i].x)&&close(p.y,b[i].y));
   // Read actual mm vertices and INSERT offsets from the exported file, not the renderer's input.
   function channels(text){
    const a=text.replace(/\r/g,'').trimEnd().split('\n'),entities=[];
    for(let i=0;i<a.length;i+=2){
     if(a[i]==='0')entities.push({type:a[i+1],pairs:[]});
     else entities.at(-1)?.pairs.push([a[i],a[i+1]]);
    }
    const field=(e,k)=>e.pairs.find(p=>p[0]===k)?.[1],name=e=>field(e,'2');
    const shapes=new Map(),out=[];let id=null;
    for(const e of entities){
     if(e.type==='BLOCK')id=name(e);
     if(e.type==='ENDBLK')id=null;
     if(e.type==='LWPOLYLINE'&&id?.startsWith('PS_BAGLANTI_U_')){
      const vs=e.pairs.flatMap(([k,x],i)=>k==='10'?[{x:+x,y:+e.pairs[i+1][1]}]:[]);
      ok(!shapes.has(id)&&vs.length===4,'Duplicate or incomplete U '+id);shapes.set(id,vs);
     }
     if(e.type==='INSERT'&&name(e)?.startsWith('PS_BAGLANTI_U_')){
      const x=+field(e,'10'),y=+field(e,'20');
      out.push(shapes.get(name(e)).map(p=>({x:(p.x+x)/10,y:-(p.y+y)/10})));
     }
    }
    return out;
   }
   // Capture the section strokes from the actual floor plan with a large scale.
   function plan(A){
    const old=ctx,z=G.zoom,paths=[];
    try{
     G.zoom=80/G.scale;
     let pts=[];
     ctx={save(){},restore(){},fillRect(){},strokeRect(){},fillText(){},beginPath(){pts=[]},
       moveTo(x,y){pts.push({x,y})},lineTo(x,y){pts.push({x,y})},
       stroke(){if(pts.length===4)paths.push({pts,lw:this.lineWidth})}};
     drawPrefabSections(A);
     return paths.map(({pts,lw})=>{
      const p=toCv(0,0),c=pts.map(v=>({x:(v.x-p.x)/sc(),y:(v.y-p.y)/sc()}));
      // Recover the outside of the stroke. The physical face is unchanged by line width.
      const d=lw/2/sc(),ux=Math.sign(c[0].x-c[1].x),uy=Math.sign(c[0].y-c[1].y);
      return c.map(({x,y},i)=>({x:x-(i===1||i===2?ux*d:0)-(i<2?-1:1)*uy*d,
                                y:y-(i===1||i===2?uy*d:0)+(i<2?-1:1)*ux*d}));
     });
    }finally{ctx=old;G.zoom=z}
   }
   let count=0;
   function check(){
    const A=pfAnaliz(),U=A.bag.filter(j=>j.tip==='U'),paths=plan(A),cad=channels(PlanExport.makeDxf('current',true));
    ok(paths.length===U.length&&cad.length===U.length&&U.length,'U totals '+[paths.length,cad.length,U.length]);
    const models=[Wall3D.build(),Wall3D.finished()];
    for(const j of U){
     const u=j.section,seg=getSeg(u.segmentId);
     ok(seg.k===2*u.half&&close(Math.hypot(u.ux,u.uy),1),'width or direction');
     ok(cad.filter(pts=>pointsEq(pts,u.points)).length===1,'DXF '+j.nid);
     ok(paths.filter(pts=>pointsEq(pts,u.points)).length===1,'plan '+j.nid);
     const id='joint:'+j.nid+':U';
     for(const model of models){
      const fs=model.surfaces.filter(q=>q.partId===id),ps=fs.flatMap(f=>f.poly);
      const L=ps.map(p=>(p.x-u.ax)*u.ux+(p.y-u.ay)*u.uy),T=ps.map(p=>(p.y-u.ay)*u.ux-(p.x-u.ax)*u.uy);
      ok(fs.length===15&&close(Math.min(...L),0)&&close(Math.max(...L),2.7),'3D face '+[id,fs.length,Math.min(...L),Math.max(...L)]);
      ok(close(Math.min(...T),-seg.k/2-.05)&&close(Math.max(...T),seg.k/2+.05),'3D width');
      ok(close(Math.min(...ps.map(p=>p.z)),3)&&close(Math.max(...ps.map(p=>p.z)),G.opt.h-3),'z');
      if(j.cornerPost)ok(!model.surfaces.some(f=>f.partId==='joint:'+j.nid+':kose'&&f.returnSegment===seg.id),'spurious return');
     }
     if(j.uc)ok(u.seat===0,'free end');
     count++;
    }
    return A;
   }
   const load=(n,s,dir)=>{Studio.loadProject({v:'5',sistem:'prefabrik',projectName:'U',ky:250,dy:300,fire:10,catiYon:dir,
     opt:{...PlanProject.DEFAULT_OPTIONS,h:250,dis:10,ic:6},n,s,e:[],r:[],fixtures:[]});Studio.fit()};
   for(let i=0;i<4;i++)for(const dir of ['yatay','dikey'])for(const reverse of [false,true]){
    const ux=[1,0,-1,0][i],uy=[0,1,0,-1][i];
    const n=[[251,251],[0,251],[0,502],[502,502],[502,0],[251,0],[376.5,251]].map(([x,y],j)=>
      ({id:'n'+j,x:640+(x-251)*ux-(y-251)*uy,y:590+(y-251)*ux+(x-251)*uy}));
    const s=n.slice(0,6).map((_,j)=>({id:'w'+j,n1:'n'+j,n2:'n'+((j+1)%6),k:10,dis:true}));
    s.push({id:'inner',n1:'n0',n2:'n6',k:6,kSabit:true,dis:false});
    if(reverse)for(const w of s.reverse())[w.n1,w.n2]=[w.n2,w.n1];
    load(n,s,dir);
    const a=check(),post=a.bag.find(j=>j.tip==='kose'&&j.nid==='n0'),u=a.bag.find(j=>j.nid==='n0'&&j.cornerPost)?.section;
    ok(u&&post&&u.ux===ux&&u.uy===uy&&u.half===3&&u.segmentId==='inner','branch '+[i,dir,reverse]);
    const q=post.section.rect;
    ok(q.w===(dir==='yatay'?5:10)&&q.h===(dir==='yatay'?10:5)&&u.seat===5,'rotation');
    ok(close(u.ax,640+5*ux)&&close(u.ay,590+5*uy),'face');
    ok(post.section.returns.length===4&&post.section.returns.every(r=>r.segmentId!=='inner'),'corner arms');
    if(reverse){Studio.loadProject(PlanProject.validate(JSON.parse(JSON.stringify(Studio.state()))));check()}
   }
   for(const k of [6,10]){
    const n=[[0,0],[83,0],[251,0],[83,188.25]].map(([x,y],i)=>({id:'n'+i,x,y}));
    const s=[[0,1],[1,2],[1,3]].map(([a,b],i)=>({id:'s'+i,n1:'n'+a,n2:'n'+b,k:i===2?k:10,kSabit:true,dis:false}));
    load(n,s,'yatay');
    const a=check(),t=a.bag.find(j=>j.nid==='n1'&&j.tip==='U');
    ok(t&&t.section.half===k/2&&t.section.ay===5&&t.section.uy===1,'T '+k);
   }
   // A sloping bay return must not lose its X component when projected into DXF.
   const bay=[[0,0],[502,0],[502,326],[376.5,326],[313.75,385],[188.25,385],[125.5,326],[0,326]]
      .map(([x,y],i)=>({id:'n'+i,x,y}));
   load(bay,bay.map((_,i)=>({id:'w'+i,n1:'n'+i,n2:'n'+((i+1)%8),k:10,dis:true})),'yatay');
   const joints=pfAnaliz().bag,wb=Wall3D.build();
   for(const id of ['n3','n4','n5','n6']){
    const b=joints.find(j=>j.tip==='kose'&&j.nid===id);
    const sloped=b.section.returns.filter(r=>['w3','w5'].includes(r.segmentId));
    ok(sloped.length===2,'bay arms');
    const n=getNode(id),seg=getSeg(sloped[0].segmentId),{run}=pfRunOf(seg);
    const at=run.nodes[0].nid===id?run.slots[0].a:run.L-run.slots.at(-1).b;
    const sides=sloped.map(({ux,uy,start})=>(start.y-n.y)*ux-(start.x-n.x)*uy).sort((a,b)=>a-b);
    ok(close(sides[0],-5)&&close(sides[1],5),'opposing 100 mm faces');
    for(const {start,end,segmentId,ux,uy} of sloped){
     ok(close((start.x-n.x)*ux+(start.y-n.y)*uy,at),'bay panel contact');
     const x=end.x-start.x,y=end.y-start.y;
     ok(close(Math.abs(x*59),Math.abs(y*62.75))&&Math.abs(x)>1,'bay direction');
     const ps=wb.surfaces.filter(f=>f.partId==='joint:'+id+':kose'&&f.returnSegment===segmentId).flatMap(f=>f.poly);
     ok(ps.some(p=>close(p.x,end.x)&&close(p.y,end.y)),'bay end');
    }
   }
   return count;
  });
  assert.deepEqual(errors,[]);
  console.log('PASS 436 · plan, 3B, bitmiş model, DXF · '+result+' bağlantı karşılaştırması');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
