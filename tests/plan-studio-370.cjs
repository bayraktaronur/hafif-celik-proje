const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_PATH||undefined});
 try{
  const page=await browser.newPage({viewport:{width:1420,height:860}}),errors=[];
  page.on('pageerror',err=>errors.push(err.message));page.on('dialog',e=>e.accept());page.setDefaultTimeout(6500);
  await page.goto(pathToFileURL(path.join(__dirname,'../taslaklar/odak-atolyesi/prefabrik-370.html')).href);
  await page.click('#homeNew');await page.fill('#nameBox','Sınama');await page.click('#rename .primary');
  await page.waitForFunction(()=>document.querySelector('iframe.active')?.contentWindow?.Studio?.state()?.projectName==='Sınama');
  const f=await(await page.$('iframe.active')).contentFrame(),click=s=>f.locator(s).click(),data=()=>f.evaluate(()=>Studio.state());
  const result=await f.evaluate(()=>{
   const K=CompoundGable;
   const nodes=[[5,5],[1135,5],[1135,755],[632.5,755],[632.5,1019],[5,1019],[1135,1019]]
     .map(([x,y],id)=>({x:x+20,y:y+35,id}));
   const segs=[[0,1],[1,2],[2,3],[3,4],[4,5],[5,0],[2,6],[6,4]]
     .map(([n1,n2],id)=>({n1,n2,k:10,tip:id<6?'duvar':'veranda',dis:id<6}));
   const g={nodes,segs,catiYon:'yatay',opt:{h:250}},shape=K.cornerPlan(g);
   const config={base:250,pitch:28.82,eave:29,tail:130,lip:22,beam:15,webStep:125};
   const t=K.solveCorner(shape,config),axis=K.cornerFrames(t,1),child=K.cornerFrames(t,0);
   let n=0;g.roofs=K.buildCorner(t,o=>RoofStudio.make({group:'pair',id:'R'+(++n),material:'trapez',...o}));
   const [main,wing]=g.roofs,fit=K.valid(g),surface=RoofCore.zoneFaces(main);
   const station=y=>{
    const p={x:t.x+955,y:t.y+y};
    const face=surface.find(s=>RoofCore.pointIn(s.poly,p));
    return RoofCore.height(face,p);
   };
   const slope=Math.round((station(t.foot)-station(t.axis))*1000);
   const ridge=Math.round(RoofLevelMath.peak(main,RoofCore)*100);
   const seat=K.bearing(t,main)-t.beam;
   const changed=K.solveCorner(shape,{...config,tail:125,pitch:25});
   let rejects=0;
   for(const tail of [NaN,0,4000])try{K.solveCorner(shape,{...config,tail})}catch{rejects++}
   const rightCount=axis.filter(a=>a.extension&&a.extension.y===t.y+t.axis).length;
   const shortCount=axis.filter(a=>!a.extension).length;
   const widths=child.map(a=>a.q.x-a.p.x),ys=child.map(a=>a.p.y-t.y);
   const bodyOnly=axis.every(a=>Math.abs(a.q.y-a.p.y-918)<.001);
   const saved=JSON.parse(JSON.stringify(g)),reopens=K.valid(saved);
   saved.roofs[0].pitch+=1;
   const stale=!K.valid(saved);nodes[6].y+=5;
   return {slope,fit,ridge,seat:Math.round(seat*100),different:changed.drop,axis:Math.round(t.level*100),
    edge:Math.round(t.edge*100),rejects,rightCount,shortCount,widths,ys,bodyOnly,stale,reopens,
    wrongShape:!K.cornerPlan(g),ui:!!document.getElementById('cornerKarga'),parent:wing.production.parentId===main.id};
  });
  assert.deepEqual(result,{slope:37466,fit:true,ridge:39428,seat:19939,different:31.25,axis:21253,edge:20619,
    rejects:3,rightCount:4,shortCount:6,widths:[195.5,445.5,695.5,695.5],ys:[639,764,889,1019],
    bodyOnly:true,stale:true,reopens:true,wrongShape:true,ui:true,parent:true});
  assert.deepEqual(errors,[]);console.log('370 OK · Karga burnu, tek eğim düzlemi, 6+4 ana makas, 2+2 cumba, kotlar, değişen plan ve kayıt');
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack.slice(0,1200));process.exitCode=1});
