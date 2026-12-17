// Run at repository root. Ephemeral browser only, no customer drawings or prices.
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
let pw;
try{pw=require('playwright')}catch{pw=require(path.resolve(path.dirname(process.execPath),'../node_modules/playwright'))}
(async()=>{
 const b=await pw.chromium.launch({headless:true,args:['--disable-webgl'],executablePath:process.env.EDGE_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
 try{
  const p=await b.newPage({viewport:{width:1560,height:940}}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(15000);
  await p.goto(pathToFileURL(path.resolve(process.argv[2]||'taslaklar/odak-atolyesi/prefabrik-255.html')).href);
  await p.waitForFunction(()=>window.Joinery&&window.FiratpenCore&&G.rooms.length>0);
  const report=await p.evaluate(()=>{
   const sample=key=>{const c=OpeningCatalog.find(c=>c.id===key);return {...c,id:'example',catalogId:c.id}};
   const all=OpeningCatalog.map(c=>sample(c.id));
   const empty=all.filter(e=>!Joinery.recipe(e).items.length).map(e=>e.catalogId);
   const a=sample('melamine-sol'),m=sample('american-sag'),w=sample('p6'),full=sample('pvc-full-sol'),half=sample('pvc-half-sol');
   const side=[1,-1].flatMap(yan=>['a','b'].map(mentese=>Joinery.info({...a,mentese,yan}).side));
   const hardware=Wall3D.opening(w).some(f=>f.material==='hardware');
   const al=['al-sol','al-full-sol'].map(c=>Wall3D.opening(sample(c)).some(f=>f.material==='doorFill'));
   const before=G.elemanlar;
   try{
    G.elemanlar=[a,{...a,id:'copy'}];
    const rates=Object.fromEntries(Joinery.recipe(a).items.map(p=>[p.key,1]));
    const parts=Joinery.calculate(rates);
    rates[Joinery.info(a).key]=123;
    const kit=Joinery.calculate(rates);
    const loading=LoadingCore.build(G.elemanlar.map(e=>{const d=Joinery.loading(e);return {name:d.name,size:d.size,group:'Kapı / PVC',warning:d.warning,source:{id:e.id,joineryRule:d.rule}}}),{adjustments:[],manual:[]});
    G.elemanlar=[a,m];
    const next=Joinery.calculate(rates);
    a.joinery={basis:Joinery.signature(a),w:790,h:1970};
    const separate=Joinery.info(a).w===790&&Joinery.info({...a,en:85}).w===850;
    const glass=e=>Joinery.recipe(e).items.find(i=>i.unit==='m²').dim;
    return {empty,side,hardware,al,parts:parts.subtotal,kit:kit.subtotal,sent:loading.rows[0].qty,groups:next.rows.length,missing:next.missing,separate,full:glass(full),half:glass(half)}
   }finally{G.elemanlar=before}
  });
  assert.deepEqual(report,{empty:[],side:['Sol','Sağ','Sağ','Sol'],hardware:true,al:[true,false],parts:16,kit:246,sent:2,groups:2,missing:1,separate:true,full:'650 × 1800 mm',half:'650 × 798 mm'});
  await p.evaluate(()=>metrajAc());await p.click('#singleJoinery');
  await p.waitForSelector('#joinerySheet .roll');await p.click('#joinerySheet [data-close]');
  assert.deepEqual(errors,[]);console.log('PASS catalogue, door handing, glass, hardware, loading, components, pricing and workshop')
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
