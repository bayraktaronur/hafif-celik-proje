// Run with Playwright and Chromium (or Edge on Windows). Uses synthetic geometry only.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const path=require('node:path'),{pathToFileURL}=require('node:url');
const dir=process.env.APP||path.resolve(__dirname,'../taslaklar/odak-atolyesi');
(async()=>{
 const b=await chromium.launch({channel:process.env.CHANNEL||(process.platform==='win32'?'msedge':undefined),headless:true,args:['--disable-webgl']});
 const errors=[];
 try{
  const ctx=await b.newContext({viewport:{width:1200,height:810},acceptDownloads:true});
  ctx.setDefaultTimeout(5500);
  ctx.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
  await ctx.route(/^https?:/,r=>r.abort());
  const p=await ctx.newPage();
  await p.goto(pathToFileURL(path.join(dir,'prefabrik-302.html')).href);
  await p.waitForFunction(()=>!!window.ProjectReview&&!!window.RoofStudio);
  await p.waitForSelector('#studioOpening',{state:'detached'});
  await p.waitForTimeout(850);
  const checks=await p.evaluate(()=>{
   const C=RoofCore,S=RoofStudio,F=RoofEdgeFinish,D=RainDrainage;
   const results=[],near=(a,b)=>Math.abs(a-b)<.001;
   const check=(ok,msg)=>{if(!ok)throw Error(msg)};
   const plain=(o={})=>C.defaults({id:'main',type:'besik',group:'group',x:0,y:0,w:800,d:600,h:250,wallTop:250,datum:'trim',
    fasciaDepth:12,pitch:33,angle:0,material:'trapez',eaves:[22,22,30,30],gutters:true,...o});
   const start=roofs=>{
    Studio.loadProject({v:'5',projectName:'Test',sistem:'prefabrik',opt:{...Studio.state().opt,h:250,cati:'besik',ic:6,dis:10},
     n:[],s:[],e:[],r:[],ky:250,dy:320,roofs:[],settings:{},paint3D:{roof:{hex:'#a13041',name:'Test',code:'Test'}}});
    // Synthetic rotations must not be realigned to the project's default truss direction.
    G.roofs=roofs;
   };
   for(const angle of [0,90,180,270,27]){
    for(const width of [22,40]){
     const z=plain({angle,vergeWidth:width*10,eaves:[width,width,30,30]});start([z]);
     const m=S.model(),before=JSON.stringify(m),j=S.installedEdges(m),trims=S.trimSurfaces(m,j);
     const tops=trims.filter(t=>t.kind==='vergeTrim'),caps=trims.filter(t=>t.kind==='vergeEnd');
     check(tops.length>0&&tops.every(f=>f.color===F.white),'top finish');
     check(caps.length===4&&j.caps.length===4&&j.gutters.length===2,'free ends');
     check(caps.every(c=>c.poly.length>=4&&c.poly.every(p=>Number.isFinite(p.x+p.y+p.z))),'profile');
     for(const t of tops)for(const p of t.poly){
      const q=C.untransform(z,p),d=Math.min(q.x+width,z.w+width-q.x);
      check(d>=-.001&&d<=8.001,'upper flange width '+JSON.stringify([angle,width,d,z.angle,G.roofs[0].angle,G.roofs[0].eaves,q,p]));
      const low=m.faces.find(f=>C.contains(f.poly,p));
      check(low&&p.z>C.height(low,p)+C.ribHeight*Math.hypot(1,low.a,low.b),'rib uncovered '+JSON.stringify([angle,width,d,low?.key,p]));
     }
     check(tops.some(t=>t.poly.some(p=>near(C.untransform(z,p).x+width,8))),'8 cm flange');
     check(trims.filter(t=>t.kind==='ridgeCap').every(t=>t.color==='#a13041'),'ridge finish');
     const cfg=D.settings(),run=D.runs(m,G.roofs,C)[0];cfg.runs[run.key]={enabled:false,positions:[],mode:'none'};
     const half=S.installedEdges(m,D.layout(m,G.roofs,C,cfg));
     check(half.caps.length===2&&half.caps.every(c=>c.key!==run.key),'disabled run');
     check(JSON.stringify(m)===before,'model modified');
     start([{...z,gutters:false}]);check(!S.installedEdges(S.model()).caps.length,'disabled roof');
    }
    const outline=[[0,0],[1200,0],[1200,420],[820,420],[820,640],[380,640],[380,420],[0,420]].map(([x,y])=>({x,y}));
    start([plain({angle,w:1200,d:640,outline,edgeEaves:[30,22,30,22,30,22,30,22],production:{role:'main',parentId:'',relative:0}})]);
    const m=S.model(),snapshot=Studio.snapshot(),before=JSON.stringify([m,S.billRows()]);
    const j=S.installedEdges(m),soffit=S.soffitSurfaces(m,j),fascia=S.fasciaSurfaces(m,j);
    check(j.cuts.length===2&&j.caps.length===6&&j.gutters.length===4,'step contacts '+angle);
    check(fascia.filter(f=>f.siteCut).length===2,'front cut');
    for(const cut of j.cuts){
     check(near(cut.offset,-6.31)&&fascia.some(f=>f.siteCut&&f.poly.some(p=>near(p.x,cut.contact.x)&&near(p.y,cut.contact.y))),'contact');
     for(const f of soffit.filter(f=>f.kind==='soffit'))check(C.area(C.intersect(f.poly,cut.poly))<.001,'uncut return');
    }
    const scene=S.reviewScene();
    check(!scene.some(f=>f.stepReturn),'missing lower covering');
    check(scene.every(f=>f.poly.every(p=>Number.isFinite(p.x+p.y+p.z))),'invalid coordinate');
    const cv=document.createElement('canvas');cv.width=420;cv.height=600;
    const ctx=cv.getContext('2d',{willReadFrequently:true}),at=p=>{const q=C.untransform(G.roofs[0],p);return {x:q.x,y:q.y}};
    const marks=[],stroke=ctx.stroke.bind(ctx);
    ctx.stroke=()=>{if(ctx.strokeStyle==='#ffb857')marks.push(ctx.isPointInStroke(373.69,435));stroke()};
    F.draw(ctx,at,j,S.trimSurfaces(m,j));
    check(marks.length===2&&marks.some(Boolean),'plan cut '+angle);
    const captions=[];
    ctx.fillText=(t,x,y)=>captions.push([t,x,y]);
    F.draw(ctx,p=>{const a=at(p);return {x:2*a.x-500,y:2*a.y-550}},j,[],420,600);
    check(captions.length===1&&captions[0][0]==='Montaj kesimi'&&near(captions[0][1],247.38),'visible caption '+angle);
    check(snapshot===Studio.snapshot()&&before===JSON.stringify([S.model(),S.billRows()]),'changed quantities');
    results.push(angle);
   }
   start([plain(),plain({id:'wing',x:800,y:120,w:280,d:300,gutters:false})]);
   const j=S.installedEdges(S.model());
   check(j.cuts.length===2&&j.cuts.every(c=>near(c.offset,15.69))&&j.caps.length===4,'neighbour');
   const saved=Studio.state();Studio.loadProject(saved);
   check(S.installedEdges(S.model()).cuts.length===2,'reopen');
   const d=ProjectReview.current();
   check(d.list.some(a=>a.name.startsWith('Alın V dere ucu'))&&d.list.some(a=>a.name.startsWith('Saçak sacı')),'review names');
   start([plain({type:'kirma',eaves:[30,30,30,30]})]);check(S.installedEdges(S.model()).caps.length===0,'hip corner '+JSON.stringify([G.roofs[0].type,S.model().edges.map(e=>e.type)]));
   return results;
  });
  assert.deepEqual(checks,[0,90,180,270,27]);assert.deepEqual(errors,[]);
  console.log('PASS: verge clearance and finish, 220/400, gutter ends, disabled runs, step and neighbour notches, plan, 3D, quantities, save/load and review.');
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,760));process.exitCode=1});
