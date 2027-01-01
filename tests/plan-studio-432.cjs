// Synthetic rooms only. No customer files, drawings or pricing.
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
  await p.goto(pathToFileURL(path.resolve(__dirname,'../taslaklar/odak-atolyesi/prefabrik-432.html')).href);
  await p.click('#homeNew');await p.fill('#nameBox','Ara omega kontrolü');await p.click('#rename .primary');
  await p.waitForFunction(()=>document.querySelector('iframe.active')?.contentWindow?.Studio?.state()?.projectName==='Ara omega kontrolü');
  const f=await(await p.$('iframe.active')).contentFrame();
  const result=await f.evaluate(()=>{
    const seed=Studio.state(),O=PrefabOmega60,by=key=>document.getElementById('omega'+key);
    const ok=(x,label)=>{if(!x)throw Error(label)};
    function rectangle(w,h,k=10,opts={}){
     const n=[[0,0],[w,0],[w,h],[0,h]].map(([x,y],i)=>({id:'n'+i,x,y}));
     const s=n.map((p,i)=>({id:'s'+i,n1:p.id,n2:n[(i+1)%4].id,k,dis:true,kSabit:true}));
     Studio.loadProject({...seed,sistem:'prefabrik',opt:{...PlanProject.DEFAULT_OPTIONS,omega60Axis:'x',...opts},n,s,r:[],e:[],roofs:[]});
     Studio.fit();draw();
    }
    const spec={omega60Type:'face50',omega60Step:50};
    const measure=(o={})=>O.build({...G.opt,...o}).rooms[0];
    const first=r=>r.axes[0]-r.lo;
    const set=(key,v)=>{by(key).value=v;by(key).dispatchEvent(new Event('change',{bubbles:true}))};
    const save=()=>{by('Save').click();by('Close').click()};
    rectangle(418,333);
    ok(O.build().cfg.step===125.5&&O.build().cfg.type==='normal','Yeni çizimde standart');
    for(const type of ['special','reverse'])ok(O.settings({omega60Type:type}).step===60,'60 cm');
    const y=measure({...spec,omega60Axis:'y'});
    ok(y.axes.join(',')==='55,105,155,205,255,305,355,405'&&y.angle===90,'Sol iç yüz');
    rectangle(418,333,6,spec);
    ok(measure().axes[0]===53,'Duvar kalınlığı değişti');
    rectangle(418,60,10,spec);
    ok(!measure().axes.length&&O.build().notes.some(t=>t.includes('net alan dışında')),'Dar mahal');
    rectangle(418,333,10,{omega60Step:50});
    const archive=O.build();
    ok(archive.cfg.type==='custom'&&first(archive.rooms[0])===23,'Eski 50 cm arşiv');
    O.open();set('Type','face50');
    ok(by('Step').value==='50'&&by('Edge').value==='auto'&&by('Offset').disabled&&by('Offset').value==='50','Önizleme');
    by('Close').click();ok(first(measure())===23,'Vazgeç');
    O.open();set('Type','face50');save();
    ok(measure().axes.join(',')==='55,105,155,205,255,305','Üst iç yüz');
    const saved=JSON.parse(JSON.stringify(PlanProject.validate(Studio.state())));
    ok(saved.opt.omega60Type==='face50'&&!saved.opt.omega60Starts,'Kata özel başlangıç');
    geriAl();ok(first(measure())===23,'Geri al');
    Studio.loadProject(PlanProject.validate(saved));ok(first(measure())===50,'Yeniden aç');
    let rejected=false;
    try{PlanProject.validate({...saved,opt:{...saved.opt,omega60Step:60}})}catch(e){rejected=e.message.includes('Aks aralığı')}
    ok(rejected,'Tutarsız ayar');
    O.open();by('First').open=true;set('Edge','min');by('Offset').value=17;by('Stage').click();
    ok(by('JointNote').textContent.includes('Üstten 17 cm')&&by('Notice').textContent.includes('0/1'),'Elle ayar etiketi');
    save();
    ok(first(measure())===17&&first(measure({omega60Axis:'y'}))===50,'Mahal önceliği ve yön');
    O.open();set('Edge','auto');by('Stage').click();save();ok(first(measure())===50,'Otomatiğe dön');
    for(const kind of ['shell','empty','all']){
     const b=BuildingCore.unpack(saved);BuildingCore.add(b,{kind});
     ok(O.settings(b.levels[0].plan.opt).type==='face50','Kaynak kat');
     ok(O.settings(b.levels[1].plan.opt).type===(kind==='all'?'face50':'normal'),'Kat kopyası '+kind);
    }
    O.open();by('Reset').click();save();ok(O.build().cfg.step===125.5&&!measure().first,'Varsayılan');
    return true;
  });
  assert.equal(result,true);assert.deepEqual(errors,[]);console.log('432 OK · Ara omega, iç yüz, arşiv, mahal, kayıt ve kat yalıtımı');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
