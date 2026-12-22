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
  await p.goto(pathToFileURL(path.join(dir,'prefabrik-297.html')).href);
  await p.waitForFunction(()=>!!window.ProjectReview&&!!window.RoofStudio);
  const load=pts=>p.evaluate(pts=>{
   const {opt}=Studio.state();
   const n=pts.map(([x,y],i)=>({id:'e'+(200+i),x,y}));
   const s=n.map((a,i)=>({id:'e'+(300+i),n1:a.id,n2:n[(i+1)%n.length].id,k:10,kSabit:true,dis:true,elemanlar:[]}));
   Studio.loadProject({v:'5',projectName:'Test',sistem:'prefabrik',opt:{...opt,cati:'besik',h:280,dis:10,ic:6},catiYon:'yatay',ky:280,dy:320,fire:10,n,s,e:[],r:[],roofs:[],settings:{}});
   return G.roofs.filter(z=>z.autoBay).map(z=>[z.h,z.angle,z.d,RoofCore.basePolygon(z).length]);
  },pts);
  const coords=d=>[[0,0],[425.5,0],[425.5,210],[340.5,210],[280.5,210+d],[145,210+d],[85,210],[0,210]];
  assert.deepEqual(await load(coords(-50)),[]);
  let pts=coords(50);
  for(let i=0;i<4;i++){
   assert.deepEqual(await load(pts),[[225,i*90,50,4]]);
   pts=pts.map(([x,y])=>[-y,x]);
  }
  assert.deepEqual(await load(pts.reverse()),[[225,0,50,4]]);
  const [same,count,caps,tri]=await p.evaluate(()=>{
   SingleStorey.show('roof');RoofWorkspace.show('roof');RoofStudio.setView('plan');document.querySelector('#roofFromPlan').click();
   const j=Studio.state();Studio.loadProject(j);
   const before=Studio.snapshot(),d=ProjectReview.current();
   return [before===Studio.snapshot(),G.roofs.length,G.roofs.filter(z=>z.autoBay&&z.h===225).length,d.tri.length];
  });
  assert(same&&count===2&&caps===1&&tri>0,JSON.stringify({same,count,caps,tri}));
  const html=await p.evaluate(()=>ProjectReview.page(ProjectReview.pack('Deneme </script>',[{
   title:'Pano',category:'Duvar',phase:1,faces:[{poly:[[0,0],[120,0],[120,80],[0,80]].map(([x,z])=>({x,y:0,z})),color:'#abcdef'}]
  }],'Test')));
  const v=await ctx.newPage();
  await v.setContent(html);await v.selectOption('#view','front');await v.click('#measure');await v.waitForTimeout(230);
  const [left,right,top]=await v.locator('#cv').evaluate(c=>{
   const {x,y,width,height}=c.getBoundingClientRect(),w=c.width,h=c.height;
   const rgba=c.getContext('2d').getImageData(0,0,w,h).data;
   const solid=(i,j)=>rgba[(Math.floor(j)*w+Math.floor(i))*4+3]>220;
   let lo=0,hi=w-1,t=0;while(lo<w&&!solid(lo,h/2))lo++;while(hi>0&&!solid(hi,h/2))hi--;while(t<h&&!solid(w/2,t))t++;
   return [x+width*lo/w+3,x+width*hi/w-3,y+height*t/h+3];
  });
  await v.mouse.click(left,top);await v.mouse.click(right,top);
  assert.match(await v.innerText('#picked'),/^120 cm/);
  await v.click('#note');await v.mouse.click((left+right)/2,top+40);
  await v.fill('#message','Kontrol <img src=x> </script>');await v.click('#confirm');
  const save=v.waitForEvent('download');await v.click('#save');
  const out=await (await save).path();const raw=require('node:fs').readFileSync(out,'utf8');
  const fresh=await ctx.newPage();await fresh.setContent(raw);
  assert.equal(await fresh.locator('.memo').count(),2);assert.equal(await fresh.locator('img').count(),0);
  assert.match(await fresh.innerText('#rows'),/Kontrol <img/);
  await fresh.locator('.memo').nth(1).click();assert.equal(await fresh.inputValue('#view'),'front');
  assert.deepEqual(errors,[]);
  console.log('OK: 4 cephe, ters yön, girinti, 225 cm, ana çatı, kayıt, 120 cm ölçü, notlu HTML');
 }finally{await b.close();}
})().catch(e=>{console.error(e.message.slice(0,450));process.exitCode=1;});
