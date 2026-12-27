const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_PATH||undefined});
 try{
  const page=await browser.newPage({viewport:{width:1420,height:860}}),errors=[];
  page.on('pageerror',err=>errors.push(err.message));page.on('dialog',e=>e.accept());page.setDefaultTimeout(6500);
  await page.goto(pathToFileURL(path.join(__dirname,'../taslaklar/odak-atolyesi/prefabrik-372.html')).href);
  await page.click('#homeNew');await page.fill('#nameBox','Sınama');await page.click('#rename .primary');
  await page.waitForFunction(()=>document.querySelector('iframe.active')?.contentWindow?.Studio?.state()?.projectName==='Sınama');
  const f=await(await page.$('iframe.active')).contentFrame(),click=s=>f.locator(s).click(),data=()=>f.evaluate(()=>Studio.state());
  const result=await f.evaluate(()=>{
   const C=RoofCore,R=RoofStudio,near=(a,b)=>Math.abs(a-b)<.001;
   const make=(id,p)=>R.make({id,name:id,type:'besik',group:'parallel',x:-60,y:32,w:800,d:620,eaves:[13,24,22,22],datum:'trim',pitch:30,angle:0,wallTop:250,h:250,material:'trapez',...p});
   const check=(ok,what)=>{if(!ok)throw Error(what)};
   let count=0;
   for(const angle of [0,90,180,270,37])for(const far of [false,true])for(const reversed of [false,true]){
    const main=make('parent',{angle}),x=far?740:-155,pt=C.transform(main,{x,y:120});
    const child=make('lower',{...pt,w:215,d:380,angle,eaves:[19,20,20,20]});
    const zones=reversed?[child,main]:[main,child],m=C.calculate(zones);
    check(m.gableReturns.length===1,'seam '+angle+' '+far);
    const extent=(id,polys)=>{const xs=polys.flat().map(p=>C.untransform(main,p).x);return [Math.min(...xs),Math.max(...xs)]};
    for(const z of [main,child]){
     const lo=z===main?-13:far?800:-174,hi=z===main?824:far?975:0;
     const spans=[...m.faces.filter(g=>g.zoneId===z.id).map(g=>[g.poly]),m.edges.filter(e=>e.zoneId===z.id&&e.type==='ridge').map(e=>[e.p,e.q])];
     check(spans.length===3,'face count');
     for(const polys of spans){
      const [a,b]=extent(z.id,polys);check(near(a,lo)&&near(b,hi),'ridge/cover '+[angle,far,z.id,a,b]);
     }
    }
    check(!m.edges.some(e=>e.zoneId===child.id&&e.type==='verge'&&near(C.untransform(main,e.p).x,far?800:0)),'buried verge');
    count++;
   }
   const main=make('host',{}),low=make('low',{x:700,y:152,w:200,d:380});
   for(const z of [{...low,group:'other'},{...low,x:803},{...low,angle:90},{...low,x:140},{...low,d:620,y:32}]){
    check(!C.calculate([main,z]).gableReturns.length,'unrelated/coplanar roof');
   }
   const shed=make('lean',{type:'tek',x:0,y:0,w:340,d:180,h:231,wallTop:231,pitch:12,sideGables:true,eaves:[0,0,25,0]});
   R.commit(()=>{G.roofs=[shed]});
   const ends=R.planStructure(true).filter(s=>s.shedEnd);
   check(ends.length===2&&ends.every(s=>near(Math.min(...s.poly.map(p=>p.y)),-25)&&near(Math.max(...s.poly.map(p=>p.y)),180)),'end board not at trim');
   const solids=[{x:5,y:-2,w:10,h:3,lo:1,hi:6}];
   const pieces=PlanVerandaBeams.clearEnd([{x:0,y:0,z:0},{x:25,y:0,z:0},{x:25,y:0,z:10},{x:0,y:0,z:10}],{x:0,y:1},solids);
   const area=pieces.reduce((s,p)=>s+C.area(p.map(v=>({x:v.x,y:v.z}))),0);
   check(solids.notched&&near(area,200),'upper balcony notch '+area);
   const nodes=[[0,0],[200,0],[200,120],[0,120]].map(([x,y],i)=>({x,y,id:'n'+i}));
   const segs=nodes.map((p,i)=>({id:'w'+i,n1:p.id,n2:nodes[(i+1)%4].id,k:10,tip:i?'veranda':'duvar'}));
   const room={id:'v',tip:'veranda',nodeIds:nodes.map(n=>n.id)};
   const sample={opt:{h:246},nodes,segs,rooms:[room],roofs:[{type:'bay',wallTop:213,planVerandaBeams:['v']}]};
   const beams=PlanVerandaBeams.build(sample);check(near(Math.max(...beams.flatMap(f=>f.poly.map(p=>p.z))),246),'bay lowered beam');
   const ceiling=BuildingStudio.inPlan({...Studio.state(),n:nodes,s:segs,r:[room],roofs:[]},()=>Paint3D.decorate(CeilingPanels.build().surfaces));
   check(ceiling.length&&ceiling.every(s=>s.outsideCeiling&&s.gypsum==='green'&&s.color==='#a2cfa9'),'veranda ceiling');
   return {count,ends:ends.length,area,ceiling:ceiling.length};
  });
  assert.deepEqual(errors,[]);console.log('372 OK · paralel beşik, mahya, sundurma, balkon kesişimi, veranda kotu ve yeşil tavan',result);
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack.slice(0,1400));process.exitCode=1});
