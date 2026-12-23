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
  await p.goto(pathToFileURL(path.join(dir,'prefabrik-301.html')).href);
  await p.waitForFunction(()=>!!window.ProjectReview&&!!window.RoofStudio);
  await p.waitForSelector('#studioOpening',{state:'detached'});
  const load=pts=>p.evaluate(pts=>{
   const {opt}=Studio.state();
   const n=pts.map(([x,y],i)=>({id:'e'+(200+i),x,y}));
   const s=n.map((a,i)=>({id:'e'+(300+i),n1:a.id,n2:n[(i+1)%n.length].id,k:10,kSabit:true,dis:true,elemanlar:[]}));
   Studio.loadProject({v:'5',projectName:'Test',sistem:'prefabrik',opt:{...opt,cati:'besik',h:280,dis:10,ic:6},catiYon:'yatay',ky:280,dy:320,fire:10,n,s,e:[],r:[],roofs:[],settings:{}});
   return G.roofs.filter(z=>z.autoBay).map(z=>[z.h,z.angle,z.d,RoofCore.basePolygon(z).length]);
  },pts);
  const coords=d=>[[0,0],[425.5,0],[425.5,210],[340.5,210],[280.5,210+d],[145,210+d],[85,210],[0,210]];
  let pts=coords(50);
  for(let i=0;i<4;i++){
   assert.deepEqual(await load(pts),[[225,i*90,50,4]]);
   for(const exterior of ['#20735e','#ede0ba']){
    const result=await p.evaluate(exterior=>{
     const j=Studio.state(),interior='#ecc8ab';
     const paint=hex=>({hex,code:'Test',name:'Test'});
     j.paint3D={...j.paint3D,interior:paint(interior),exterior:paint(exterior)};
     j.opt.cephe='yok';
     Studio.loadProject(j);
     const z=G.roofs.find(r=>r.autoBay),before=Studio.snapshot();
     const inspect=items=>items.filter(f=>f.paintSide).map(f=>[
      f.paintSide,f.color.toLowerCase(),f.poly.every(p=>Math.abs(RoofCore.untransform(z,p).y-(f.paintSide==='exterior'?0:-10))<.001)
     ]).sort();
     const detail=inspect(RoofStudio.reviewScene()),simple=inspect(Paint3D.decorate(RoofStudio.planStructure()));
     const packed=ProjectReview.current(),idx=packed.list.findIndex(a=>a.name==='Çıkma üstü cephe');
     const colors=idx<0?[]:packed.tri.slice(packed.list[idx-1]?.end||0,packed.list[idx].end).filter((_,k)=>k%4===3);
     const stable=before===Studio.snapshot();
     j.opt.cephe='yalipan';j.opt.plaka='40x300';
     Studio.loadProject(j);
     const sided=RoofStudio.reviewScene().filter(f=>f.paintSide);
     const out=sided.filter(f=>f.paintSide==='exterior'),inside=sided.filter(f=>f.paintSide==='interior');
     return {detail,simple,stable,colors:[exterior,interior].every(hex=>colors.includes(parseInt(hex.slice(1),16))),
      outside:out.length>0&&out.every(f=>f.facade==='yalipan'&&f.painted)&&out.some(f=>f.color===exterior),
      inside:inside.length===1&&!inside[0].facade&&inside[0].color===interior};
    },exterior);
    const expected=[['exterior',exterior,true],['interior','#ecc8ab',true]];
    assert.deepEqual(result,{detail:expected,simple:expected,stable:true,colors:true,outside:true,inside:true});
   }
   pts=pts.map(([x,y])=>[-y,x]);
  }
  assert.deepEqual(errors,[]);
  console.log('OK: four directions, two exterior colors, room side, siding, both 3D modes, offline export and unchanged plan.');
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,1200));process.exitCode=1});
