// Yerel denetim. Çizimler ve ayrıntılı çıktılar depoya konulmaz.
// node tests/plan-studio-temel.cjs 412 liste.json [yeni-yerel-rapor.json]
// Liste [{id:"A", file:"A.json", member:0, reference:"duvar.json"}].
// member sadece takım dosyasında, reference yalnız tek katlı DXF dökümünde kullanılır.
'use strict';
const {chromium}=require('playwright');
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const {createHash}=require('node:crypto'), {pathToFileURL}=require('node:url');
const [version,manifest,output]=process.argv.slice(2);
assert(/^\d+$/.test(version)&&manifest,'Sürüm numarası ve yerel proje listesi gerekiyor.');
const app=path.resolve(__dirname,'../taslaklar/odak-atolyesi/prefabrik-'+version+'.html');
const read=file=>JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''));
const hash=s=>createHash('sha256').update(s).digest('hex');
const local=file=>path.resolve(path.dirname(manifest),file);
const list=read(manifest);
assert(Array.isArray(list)&&list.length>0&&new Set(list.map(c=>c.id)).size===list.length);
const cases=list.map(c=>{
  assert(typeof c.id==='string'&&c.id.length);
  const file=local(c.file),original=read(file);
  const project=c.member===undefined?original:original.projects[c.member].project;
  assert(Array.isArray(project.s)&&project.s.length>0,c.id+' · Boş veya geçersiz plan');
  const floors=project.building?.levels?.length||1;
  if(c.reference)assert.equal(floors,1);
  return {...c,file,project,floors,sha256:hash(fs.readFileSync(file))};
});

// Compare axes, thickness and both ends in cm, irrespective of drawing direction.
function referenceCheck(floor,reference){
  const slots=read(local(reference)).filter(r=>r.typ!=='veranda')
    .flatMap(r=>r.vs.map(([a,b])=>[r.h,r.a,r.k,a,b]));
  assert(slots.length&&slots.every(s=>s.every(Number.isFinite)));
  const pool=floor.panels.map(s=>s.slice(0,5));
  const missing=slots.filter(s=>{
    const j=pool.findIndex(p=>s.every((x,i)=>Math.abs(x-p[i])<=0.0100001));
    if(j<0)return true;
    pool.splice(j,1);
    return false;
  });
  return {count:slots.length,matched:slots.length-missing.length,missing,extra:pool};
}
async function open(browser,errors){
  const p=await browser.newPage({offline:true,viewport:{width:1570,height:940}});
  p.on('dialog',d=>d.dismiss());
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(pathToFileURL(app).href);
  await p.click('#homeNew');
  await p.fill('#nameBox','Temel kontrol');
  await p.click('#rename .primary');
  await p.waitForFunction(()=>document.querySelector('iframe.active')?.contentWindow?.Studio?.state()?.projectName==='Temel kontrol');
  const f=await(await p.$('iframe.active')).contentFrame();
  return {f,close:()=>p.close()};
}
function capture({input,unpin}){
  const data=structuredClone(input||Studio.state());
  if(unpin){
    for(const plan of [data,...(data.building?.levels||[]).map(l=>l.plan).filter(Boolean)]){
      for(const s of plan.s)if(s.pnlCfg?.dizi?.length){delete s.pnlCfg.dizi;delete s.pnlCfg.explicit;if(!Object.keys(s.pnlCfg).length)delete s.pnlCfg;}
    }
  }
  Studio.loadProject(PlanProject.validate(data));
  const building=BuildingStudio.current();
  const sort=rows=>rows.sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b),'en'));
  const snapshot=i=>{
    BuildingStudio.activate(i);
    if(BuildingStudio.current().active!==i)throw Error('Etkin kat tutarsız.');
    const d=Studio.state(),a=pfAnaliz(),m=makasAnaliz(),loading=LoadingList.calculate();
    const runs=a.runs.filter(r=>r.items[0].seg.tip!=='veranda');
    const panels=sort(runs.flatMap(r=>r.slots.map(s=>{
      const h=Math.abs(r.ux)>0.99999;
      if(!h&&Math.abs(r.uy)<0.99999)throw Error('Eğik duvar için ayrı karşılaştırma gerekli.');
      const v=h?r.ux:r.uy,x=h?r.ax:r.ay,u=x+v*s.a,w=x+v*s.b;
      if(![u,w,s.w].every(Number.isFinite)||Math.abs(Math.abs(w-u)-s.w)>0.01)throw Error('Pano uçları ile en uyuşmuyor.');
      return [+h,h?r.ay:r.ax,Number(s.k??r.items[0].seg.k),Math.min(u,w),Math.max(u,w),s.w,s.el?.tip_||null];
    })));
    if(!panels.length||!loading.rows.length)throw Error('Boş hesap');
    const cost=FactoryCost.calculate();
    return {
      savedSequences:d.s.filter(s=>s.pnlCfg?.dizi?.length).length,
      axes:sort(d.n.map(n=>[n.id,n.x,n.y])),
      walls:sort(d.s.map(s=>[s.id,s.n1,s.n2,s.k,s.tip,s.dis])),
      openings:sort(d.e.map(o=>[o.id,o.segId,o.tip_,o.t,o.en,o.yuk])),
      roofs:sort(d.roofs.map(z=>[z.id,z.type,z.x,z.y,z.w,z.d,z.h,z.angle,z.pitch,z.eaves])),
      panels, joints:sort(a.bag.map(b=>[b.tip,b.nid,b.k,b.olcu])),
      trusses:sort((m?.makaslar||[]).map(t=>[t.zoneId,t.no,t.trussKind,t.axis,t.pos,t.a,t.b,t.supported])),
      warnings:sort(Prefab.issues().map(x=>[x.code,x.message])),
      takeoff:sort(metrajKalemleri().map(r=>[r.grup,r.kalem,r.olcu,r.adet,r.birim])),
      shipment:sort(loading.rows.map(r=>[r.name,r.size,r.unit,r.calculated,r.qty,r.status])),
      cost:sort(cost.rows.map(r=>[r.label,r.size,r.qty,r.note,r.total]))
    };
  };
  const result=building.levels.map((_,i)=>snapshot(i));
  BuildingStudio.activate(building.active);
  return result;
}
const diff=(a,b)=>Object.keys(a).filter(k=>JSON.stringify(a[k])!==JSON.stringify(b[k]));
(async()=>{
  const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_PATH||undefined});
  const report={version,appSHA256:hash(fs.readFileSync(app)),projects:[],errors:[],failures:[]};
  try{
    for(const c of cases){
      const page=await open(browser,report.errors);
      try{
        const first=await page.f.evaluate(capture,{input:c.project});
        const reopened=await page.f.evaluate(capture,{});
        const auto=await page.f.evaluate(capture,{input:c.project,unpin:true});
        for(const snapshots of [first,reopened,auto])assert.equal(snapshots.length,c.floors);
        const floors=first.map((base,i)=>{
          const reference=c.reference?referenceCheck(base,c.reference):null;
          const reloadDiff=diff(base,reopened[i]);
          if(reloadDiff.length||reference&&(reference.extra.length||reference.missing.length))
            report.failures.push([c.id,i,'reload/reference',reloadDiff]);
          if(auto[i].savedSequences)throw Error(c.id+' · Kayıtlı dizi kaldı');
          console.log(c.id,i,'pano',base.panels.length,'otomatik',auto[i].panels.length,
            'aynı kayıt',!reloadDiff.length,'referans',reference?.matched??'-');
          return {base,reference,reloadDiff,auto: auto[i],autoDiff:diff(base,auto[i]),
            autoReference:c.reference?referenceCheck(auto[i],c.reference):null};
        });
        report.projects.push({id:c.id,sha256:c.sha256,floors});
      }finally{await page.close()}
    }
    // Visit the same drawings in a shared editor after a different project.
    const shared=await open(browser,report.errors);
    try{
      for(const j of [...cases.keys(),0]){
        const c=cases[j],stored=report.projects[j];
        const visit=await shared.f.evaluate(capture,{input:c.project});
        assert.equal(visit.length,c.floors);
        for(const [i,snapshot] of visit.entries()){
          const floor=stored.floors[i],delta=diff(floor.base,snapshot);
          if(delta.length)report.failures.push([c.id,i,'transition',delta]);
          (floor.transitions??=[]).push(delta);
        }
        assert.equal(hash(fs.readFileSync(c.file)),c.sha256,'Kaynak değişti');
      }
    }finally{await shared.close()}
  }finally{await browser.close()}
  if(output)fs.writeFileSync(output,JSON.stringify(report,null,2),{flag:'wx'});
  console.log('Hatalar',report.errors,'farklar',report.failures);
  if(report.errors.length||report.failures.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});
