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
  await page.goto(pathToFileURL(PS_APP||path.resolve(__dirname,'../taslaklar/odak-atolyesi/prefabrik-379.html')).href);
  await page.click('#homeNew');await page.fill('#nameBox','Veranda');await page.click('#rename .primary');
  await page.waitForFunction(()=>document.querySelector('iframe.active')?.contentWindow?.PlanExport);
  const f=await(await page.$('iframe.active')).contentFrame();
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
   const dim=()=>PlanExport.dxfObjects().filter(q=>q.dimension).map(q=>Math.hypot(q.q1.x-q.q0.x,q.q1.y-q.q0.y));
   for(const swap of [true,false])for(const flip of [1,-1])for(const reverse of [true,false]){
    load(sample(swap,flip,reverse));
    const g=verandaBodyLayout().groups[0],k=swap?'x':'y';
    check(g.all[k][1]-g.all[k][0]===883.25,'Rotation or mirror error');
    const a=dim();
    for(const d of [183,700.25,883.25])check(a.filter(x=>x===d).length===2,'Expected two sides '+d+' in '+a);
   }
   load(sample(false,1,false,0,120),sample(false,-1,false,1800));
   const groups=verandaBodyLayout().groups;
   check(groups.length===2&&groups[0].all.y[1]===879.25&&groups[1].all.y[0]===-878.25,'Separate buildings / mm conversion');
   load(sample(false,1,false));
   const area=VerandaArea.total();
   const moved=Studio.edit(()=>{const l=G.opt.frameLines[0];l.y=l.y2=900;},{preserveLayout:true});
   check(moved&&dim().includes(910),'Move front post row');geriAl();
   check(VerandaArea.total()===area&&dim().includes(883.25),'Undo');ileriAl();check(dim().includes(910),'Redo');geriAl();
   const saved=Studio.state();
   Studio.loadProject(PlanProject.validate(saved));
   check(dim().includes(183),'Restore');
   G.viewFilters={...G.viewFilters,outerDims:false};check(!dim().includes(183),'Hidden outer dimensions');
   G.viewFilters.outerDims=true;
   delete G.opt.frameLines[0].verandaFace;
   check(!verandaBodyLayout()&&!dim().includes(183),'Unassigned beam');
   return 'PASS frame, 8 orientations, separate buildings, section width, undo, redo, reload, visibility';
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
    G.viewFilters=Object.assign({},G.viewFilters,{outerDims:true,innerDims:false,chains:false,architecturalDims:true,rooms:true,panelColors:false});
    G.makasGoster=false;G.pnlEtiket=false;Studio.fit();
    const snapshot=()=>JSON.stringify([G.nodes,G.segs,G.opt,G.rooms,G.hist.length,G.viewFilters]);
    const before=snapshot(),g=verandaBodyLayout().groups[0];
    const check=(ok,msg)=>{if(!ok)throw Error(id+' '+level+' '+msg);};
    for(const [i,k] of ['x','y'].entries())check(g.all[k][1]-g.all[k][0]===values[i],k+' outer span');
    const items=PlanExport.dxfObjects(),dims=items.filter(q=>q.dimension);
    for(const d of dims)check(Math.abs(+d.txt-Math.hypot(d.q1.x-d.q0.x,d.q1.y-d.q0.y))<.01,'DXF witness '+d.txt);
    const value=t=>Number(String(t).replace('Dış ','').replace(',','.'));
    // Recorder stores the text halo and its fill at exactly the same point.
    const labels=r=>r.items.filter(t=>t.layer==='OLCU'&&t.text!=null)
     .filter((t,i,arr)=>!i||t.text!==arr[i-1].text||t.x!==arr[i-1].x||t.y!==arr[i-1].y).map(t=>value(t.text));
    const c=PlanCanvasRecorder();PlanExport.clientPaint(c,1,{x:0,y:0});
    const printed=PlanExport.record(1);
    const paper=labels(c),plan=labels(printed),cad=dims.map(d=>value(d.txt));
    const screen=[],original=ctx.fillText;
    try{ctx.fillText=function(t,...args){if(_dimRow)screen.push(value(t));return original.call(this,t,...args);};draw();}
    finally{ctx.fillText=original;}
    for(const [name,arr] of Object.entries({screen,paper,plan,cad}))for(const n of values)check(arr.includes(n),name+' missing '+n+' in '+arr);
    check(snapshot()===before,'Model, history or visibility changed during export');
    if(id==='frame'){
     check(printed.items.filter(t=>t.layer==='VERANDA'&&t.points?.length>=4).length>=5,'Paper posts and outline');
     check(items.filter(t=>t.blockName?.startsWith('PS_VERANDA_DIREGI_')).length===4,'4 DXF posts');
     check(items.some(t=>t.layer==='VERANDA'&&t.items?.some(e=>e.points?.length>=4)),'DXF outline');
     check(Math.abs(VerandaArea.total()-11.66625)<1e-5,'Axis area');
     const text=PlanExport.makeDxf('simple');
     check(text.includes('PS_VERANDA_DIREGI_')&&text.includes('DIMENSION'),'DXF serialization');
     for(const [name,a] of Object.entries({screen,paper,plan,cad}))for(const n of [700.25,183,883.25])check(a.filter(x=>x===n).length===2,'Pair '+n+' / '+name+' / '+a);
    }
    const note={P528:637,P717:level?null:196,P725:level?271:null}[id];
    if(note)check(c.items.some(e=>e.text==='Dış '+note),'Missing exterior label '+note);
    if(id==='P528'||id==='P724'){
     for(const d of dims.filter(d=>Math.min(Math.abs(d.sx),Math.abs(d.sy))>.01)){
      check(paper.includes(+d.txt)&&screen.includes(+d.txt),'Oblique measurement '+d.txt);
     }
    }
    if(id==='SP251'){
     check(dims.filter(d=>+d.txt===507&&Math.abs(d.sy)===1).length===1&&dims.some(d=>+d.txt===507&&d.sy===1),'L-shaped turn');
     const s=getSeg('wall22');
     for(const off of [-10,10]){
      s.dimOff=off;
      const v=PlanExport.dxfObjects().filter(q=>q.dimension);
      check(v.some(d=>+d.txt===507&&d.sy===1)&&!v.some(d=>+d.txt===502),'Moved veranda');
     }
     delete s.dimOff;
    }
    return values.join(' / ');
   },{p,level,id,values});
   console.log(id,level,result);
  }
  assert.deepEqual(errors,[]);console.log('PASS',rows.reduce((n,r)=>n+r[2].length,0),'local floors');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
