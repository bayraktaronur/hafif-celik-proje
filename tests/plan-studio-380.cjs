// Run with Node and Playwright. Optional PS_CATALOG, PS_EXTRA and PS_FRAME are offline local drawings.
const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const {BROWSER_PATH,PS_APP,PS_CATALOG,PS_EXTRA,PS_FRAME}=process.env;
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:BROWSER_PATH||undefined});
 try{
  const page=await b.newPage({offline:true,viewport:{width:1560,height:940}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(12000);
  await page.goto(pathToFileURL(PS_APP||path.resolve(__dirname,'../taslaklar/odak-atolyesi/prefabrik-380.html')).href);
  await page.click('#homeNew');await page.fill('#nameBox','Veranda');await page.click('#rename .primary');
  await page.waitForFunction(()=>document.querySelector('iframe.active')?.contentWindow?.PlanExport);
  const f=await(await page.$('iframe.active')).contentFrame();
  await f.evaluate(async()=>{
   await Promise.all([PhoneTypography.ready(),PhoneTypography.ready()]);
   const weights=[...document.fonts].filter(x=>x.family==='Poppins'&&x.status==='loaded').map(x=>x.weight);
   if(weights.sort().join()!=='400,500,600')throw Error('Missing offline Poppins weights: '+weights);
   for(const w of weights)if(!document.fonts.check(w+' 20px Poppins','İç ölçü · Aşağı Çıkış Üst ²'))throw Error('Font not ready');
   window.checkPhone=()=>{
    const check=(ok,msg)=>{if(!ok)throw Error(msg)};
    const snapshot=()=>JSON.stringify(Studio.state());
    const before=snapshot(),areas=PlanAreas.current();
    const captured=[],proto=CanvasRenderingContext2D.prototype,original=proto.fillText;
    function paper(){
     const c=document.createElement('canvas');c.width=1000;c.height=1100;
     PlanExport.clientPaint(c.getContext('2d'),.65,{x:60,y:80});return c.toDataURL();
    }
    const plain=paper();
    proto.fillText=function(value,x,y,...args){
     if(this.canvas.width===1000&&this.canvas.height===1120){
      const m=this.getTransform(),mt=this.measureText(value),xs=[],ys=[];
      for(const X of [x-mt.actualBoundingBoxLeft,x+mt.actualBoundingBoxRight])
       for(const Y of [y-mt.actualBoundingBoxAscent,y+mt.actualBoundingBoxDescent]){
        const p=m.transformPoint({x:X,y:Y});xs.push(p.x);ys.push(p.y);
       }
      captured.push({value:String(value),style:this.font,ink:this.fillStyle,
       x:m.e,y:m.f,box:[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)]});
     }
     return original.call(this,value,x,y,...args);
    };
    let plan;
    try{plan=PhoneTypography.plan()}finally{proto.fillText=original}
    check(plan.drawing.width===1000&&plan.drawing.height===1120,'Plan dimensions');
    check(JSON.stringify(areas)===JSON.stringify(plan.areas),'Changed areas');
    check(plain===paper()&&snapshot()===before,'Phone export changed paper or project');
    const titles=captured.filter(x=>x.ink==='#143444'&&!G.annotations.some(a=>a.text?.includes(x.value)));
    const sizes=captured.filter(x=>x.ink==='#36596a');
    const labels=captured.map(x=>x.value);
    const rooms=G.rooms.filter(r=>!window.AreaRegions?.has(r.id));
    const extra=window.VerandaArea.model().active,regions=AreaRegions.build();
    const expected=[...rooms,...extra,...regions].map(r=>PlanAreas.square(r.area)).sort();
    const actual=sizes.map(x=>x.value).concat(plan.narrow.map(x=>x.area+' m²')).sort();
    check(expected.join('|')===actual.join('|'),'Missing or duplicated area '+actual+' vs '+expected);
    check(titles.every(t=>t.style.startsWith('600 10.4px Poppins')),'Unexpected name size');
    check(sizes.every(t=>t.style.startsWith('500 8px Poppins')),'Unexpected area size');
    check(!labels.some(t=>t.startsWith('Veranda ·')),'One-line veranda');
    const tags=captured.filter(t=>t.ink==='#ffffff').map(t=>t.value).sort();
    check(tags.join()===plan.narrow.map(r=>r.code).sort().join(),'Missing key');
    const openings=G.elemanlar.map(e=>fmtCm(e.en)+'/'+fmtCm(e.yuk)).sort();
    check(openings.join()===captured.filter(t=>t.ink==='#536273').map(t=>t.value).sort().join(),'Lost an opening');
    for(const [i,a] of captured.entries()){
     const r=a.box;
     check(a.style.includes('Poppins'),'Wrong font '+a.value);
     check(r[0]>=0&&r[1]>=0&&r[2]<=1000&&r[3]<=1120,'Clipped '+a.value);
     for(const b of captured.slice(i+1)){
      const q=b.box;
      check(Math.min(r[2],q[2])-Math.max(r[0],q[0])<=.4||Math.min(r[3],q[3])-Math.max(r[1],q[1])<=.4,'Overlap '+a.value+' / '+b.value);
     }
    }
    return {labels,openName:PhoneTypography.rows(plan.areas,[plan])[1][0],areas:actual.length,openings:openings.length,refs:tags.length};
   };
  });
  const base=await f.evaluate(()=>{
   const check=(ok,msg)=>{if(!ok)throw Error(msg);};
   function sample(swap,flip,reverse,shift=0,side=100){
    const where=(x,y)=>swap?{x:shift+flip*y,y:x}:{x:shift+x,y:flip*y};
    const n=[[0,0],[637.5,0],[637.5,690.25],[0,690.25]].map(([x,y],i)=>({id:'p'+shift+'_'+i,...where(x,y)}));
    const s=n.map((a,i)=>{
     const b=n[(i+1)%n.length];return {id:'w'+shift+'_'+i,n1:reverse?b.id:a.id,n2:reverse?a.id:b.id,k:10,kSabit:true,dis:true};
    });
    const a=where(0,873.25),z=where(637.5,873.25);
    const line={...a,x2:z.x,y2:z.y,side,w:100,h:100,count:4,profile:"Kutu · et teyidi",post:"Kutu · et teyidi",beam:true,z:240,verandaFace:s[2].id};
    return {n,s,line};
   }
   function load(...parts){
    Studio.loadProject({v:'5',sistem:'prefabrik',projectName:'Veranda',catiYon:'yatay',ky:250,dy:300,fire:10,
     opt:{...PlanProject.DEFAULT_OPTIONS,ic:10,dis:10,frameLines:parts.map(a=>a.line)},n:parts.flatMap(a=>a.n),s:parts.flatMap(a=>a.s),r:[],e:[],settings:{panelDrawMode:'mixed'}});
    Studio.fit();
   }
   for(const swap of [true,false]){
    load(sample(swap,1,false));
    const {labels}=checkPhone();
    for(const s of ['Veranda','183','700,25','883,25'])check(labels.includes(s),'Missing '+s);
    const room=G.rooms[0];
    room.ozelAd='Çalışma odası';
    check(checkPhone().labels.includes('Çalışma odası'),'Missing Turkish label');
    room.ozelAd='Çok uzun mahal adı '.repeat(6);
    check(checkPhone().refs>0,'Long title should have a key');
   }
   return 'PASS offline type, annotations, rotated veranda, legend and unchanged A3';
  });
  console.log(base);
  const rows=[];
  if(PS_FRAME||PS_EXTRA){
   for(const [file,id,expect] of [[PS_FRAME,'frame',[[647.5,883.25,700.25,183]]],[PS_EXTRA,'SP251',[[898.5,825.75,507,125.5,188.25]]]]){
    if(!file)continue;
    const p=JSON.parse(fs.readFileSync(file,'utf8').match(/<script id="data" type="application\/json">([\s\S]*?)<\/script>/)[1]).projects[0].project;
    rows.push([id,p,expect]);
   }
  }
  const catalog={P511:[[763,522,125.5]],P528:[[1390,769,184.25]],P531:[[1140,1024,261]],P538:[[1014,897,124,186.75]],
   P717:[[889,846,188,63],[763,846,188,63]],P718:[[763,1024,251,125.5],[637.5,898,125]],
   P724:[[1072,837,131],[1072,779,131,445]],P725:[[1013,962,226,88,188],[1013,874,226,100]]};
  if(PS_CATALOG)for(const [id,expected] of Object.entries(catalog)){
   const folder=fs.readdirSync(PS_CATALOG).find(x=>x.startsWith(id+'-'));
   rows.push([id,JSON.parse(fs.readFileSync(path.join(PS_CATALOG,folder,id+'.json'),'utf8').replace(/^\uFEFF/,'')),expected]);
  }
  for(const [id,p,expected] of rows)for(const [level,values] of expected.entries()){
   const result=await f.evaluate(({p,level,id,values})=>{
    Studio.loadProject(PlanProject.validate(p));if(level)BuildingStudio.activate(level);
    const answer=checkPhone();
    if(id==='frame'){
     for(const t of ['Veranda','11,67 m²','Oda 1','20,36 m²','Oda 2','8,00 m²','Oda 3','12,00 m²','183','700,25','883,25'])
      if(!answer.labels.includes(t))throw Error('Missing '+t);
    }
    if(id==='P725'&&level===0&&answer.labels.filter(t=>t==='Veranda').length!==3)throw Error('Three porch labels expected');
    if(id==='P725'&&answer.openName!==(level?'Balkon':'Veranda'))throw Error('Wrong floor summary');
    return answer;
   },{p,level,id});
   console.log(id,level,result.areas,'areas',result.openings,'openings',result.refs,'keys');
  }
  assert.deepEqual(errors,[]);console.log('PASS',rows.reduce((n,r)=>n+r[2].length,0),'local floors');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
