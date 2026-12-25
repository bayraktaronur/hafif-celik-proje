/* Standalone model review. Only rendered geometry, part titles and the reviewer's annotations leave the editor. */
(function(){
 'use strict';
 const phases=['Temel ve giriş','Duvar ve birleşimler','Kapı ve pencereler','Ara kat ve merdiven','Çelik makaslar','Aşıklar','Alın ve üst örtü','Tavan','Saçak ve yağmur inişleri'];
 const groups={
  foundation:[0,'Temel'],foundationStep:[0,'Basamak'],foundationSide:[0,'Beton kenarı'],foundationLanding:[0,'Sahanlık'],
  gableVent:[6,'Baş makas menfezi'],woodTrim:[2,'Cephe latası'],wallPanel:[1,'Duvar panosu'],wallJoint:[1,'Birleşim'],hCover:[1,'H kapak'],post:[1,'Dikme'],beam:[1,'Kiriş'],wall:[1,'Duvar'],
  steelDoorSTL:[2,'Kapı'],doorSTL:[2,'Kapı'],opening:[2,'Doğrama'],door:[2,'Kapı'],windowSTL:[2,'Pencere'],
  rail:[3,'Korkuluk'],chassis:[3,'Ara kat karkası'],deck:[3,'Döşeme'],band:[3,'Kat bandı'],stair:[3,'Merdiven'],
  insulation:[3,'Ara kat taş yünü'],outsidePost:[3,'Sahanlık direği'],outsideLanding:[3,'Sahanlık karkası'],outsideSurface:[3,'Sahanlık yüzeyi'],outsideFlight:[3,'Dış merdiven taşıyıcısı'],outsideTreads:[3,'Dış merdiven basamakları'],outsideHand:[3,'Merdiven korkuluğu'],outsideGuard:[3,'Balkon korkuluğu'],
  jobFrame:[1,'İç taşıyıcı'],jobTie:[4,'Travers'],jobGuard:[2,'Ferforje'],jobFixture:[8,'Tefriş'],
  trussU:[4,'Makas üst başlığı'],omegaPurlin:[5,'Omega aşık'],cladding:[6,'Makas alnı'],gableOmega:[6,'Alın omega'],
  shingle:[6,'Shingle'],roofLayer:[6,'Çatı alt katmanı'],roofLayerEdge:[6,'Katman kenarı'],trapezProfile:[6,'Trapez sac'],ceiling:[7,'Tavan'],
  vergeBottom:[8,'Eğimli saçak altı'],vergeLip:[8,'Alın V'],vergeTrim:[8,'Alın V üst kanadı'],vergeFold:[8,'Alın V dönüşü'],vergeEnd:[8,'Alın V dere ucu'],soffitCorner:[8,'Saçak köşesi'],fascia:[8,'Saçak sacı'],soffit:[8,'Saçak altı'],rainDownpipe:[8,'İniş borusu'],rainGutter:[8,'Oluk'],pipeClamp:[8,'Kelepçe'],gutterHanger:[8,'Oluk askısı']
 };
 function collect(items){
  const roofLabels=new Map();
  if(window.RoofMount&&items.some(f=>f.asikId)){
   for(const z of RoofMount.capture().zones){
    for(const a of [...z.frames,...z.runs]){
     const k=z.level+'/'+a.ref,txt=z.code+' / '+a.key;
     const value=v=>v==null?'—':v.toLocaleString('tr-TR',{maximumFractionDigits:2,useGrouping:false});
     const note=a.width!=null?a.type+(a.steel?' · İç düzen referans':' · Üst başlık')+(a.miss?.some(Boolean)?' · H aksı eksik':'')+' · M01’den '+value(a.offset)+' mm · Açıklık '+value(a.width)+' mm':
      'Yüz '+a.face+' · Saçaktan eğimde '+value(a.station)+' mm · Hat '+value(a.length)+' mm';
     const prior=roofLabels.get(k);
     roofLabels.set(k,prior?{txt:prior.txt+' + '+a.key,note:'Aynı eksende birden çok hat. Paftaya bakın.'}:{txt,note});
    }
   }
  }
  const levels=G.building?BuildingStudio.current().levels:[],seen=new Map(),counter=new Map();
  const openings=new Map(G.elemanlar.map(e=>[e.id,e]));
  for(const f of items){
   const spanIndex=Number(String(f.partId).split('-')[0]);
   const floor=Number.isInteger(spanIndex)&&['deck','band','chassis','insulation'].includes(f.kind)?spanIndex:Math.max(0,levels.findIndex(l=>l.id===f.storey)),level=levels[floor];
   const opening=f.openingId&&(level?level.plan?.e?.find(e=>e.id===f.openingId):openings.get(f.openingId));
   const [phase,label]=opening?[2,opening.tip_==='kapi'?'Kapı':'Pencere']:groups[f.kind]||(f.roof?[6,'Çatı örtüsü']:[8,'Bitiş profili']);
   let step=phase<=3?floor*4+phase:4*Math.max(levels.length,1)+phase-4;
   let category=(level&&phase<=3?level.name+' · ':'')+phases[phase];
   const joint=spanIndex;
   if(['chassis','insulation','deck','band'].includes(f.kind)&&Number.isInteger(joint)){
    // Install each floor before the storey it carries. Close exposed edges last.
    const i=joint+1;
    if(f.kind==='band'){step=4*levels.length+10+joint;category='Cephe · Ara kat '+i+' çevre Betopanı'}
    else{
     step=joint*4+3+({chassis:0,insulation:.1,deck:.2})[f.kind];
     category='Ara kat '+i+' · '+(f.kind==='deck'?(f.board||'Zemin levhası'):f.kind==='insulation'?'Taş yünü':'Şaseler');
    }
   }
   if(f.kind?.startsWith('outside')){step=floor*4+3.4;category='Dış merdiven ve balkon · '+level.name}
   if(f.kind==='gableVent'){step+=.2;category='Baş makas menfezleri'}
   if(f.kind==='woodTrim'){step=floor*4+2.6;category=(level?level.name+' · ':'')+'Dış cephe · H lataları ve söveler'}
   const key=[step,floor,opening?'opening':f.kind||label,f.asikId||f.partId||f.zone||f.zoneId||f.segmentId||''].join('/');
   if(!seen.has(key)){
    const n=(counter.get(label)||0)+1;counter.set(label,n);
    const detail=opening?opening.en+' × '+opening.yuk+' cm':(f.kind==='outsidePost'||f.kind==='outsideLanding'?f.profile:'')||f.panelLabel||f.jointType||'';
    const title=f.kind==='chassis'&&f.partId?.includes('-Ş')?'Ara kat şasesi '+f.partId.split('-').at(-1):f.kind==='band'?'Cephe Betopanı '+n:f.kind==='deck'&&f.board?f.board+' · '+n:String(f.partId||'').includes('bayHeader:')?'Çıkma üstü cephe':label+' '+n+(detail?' · '+detail:'');
    const code=f.asikId&&roofLabels.get(floor+'/'+f.asikId);
   const barel=opening&&opening.tip_==='kapi'&&(level?.plan?.opt||G.opt).jobSpec?.lock&&['american','melamine'].includes(OpeningCatalog.find(c=>c.id===opening.catalogId)?.style);
    seen.set(key,{title:f.jobLabel||(code?code.txt+' · '+(f.kind==='trussU'&&code.note.includes('İç düzen')?'Çelik makas':label):title),detail:f.jobDetail||(barel?"Barelli iç kapı kilidi ve silindir":code?.note),category,step,phase,faces:[],level:level?.name||''});
   }
   seen.get(key).faces.push(f);
  }
  const order=t=>t.startsWith('Ara kat karkası')||t.startsWith('Balkon şasesi')?0:t.startsWith('Ara kat taş yünü')?1:t.startsWith('Sahanlık direği')?2:t.startsWith('Sahanlık karkası')?3:t.startsWith('Sahanlık yüzeyi')?4:5;
  return [...seen.values()].sort((a,b)=>a.step-b.step||order(a.title)-order(b.title));
 }
 // Indexed positions in hundredths of a centimetre. Do not include raw project data or material prices.
 function pack(name,parts,info){
  const xyz=[],tri=[],list=[],points=new Map(),keys=[],marks=[];
  function index(p){
   const x=Math.round(p.x*100),y=Math.round(p.y*100),z=Math.round(p.z*100),key=x+','+y+','+z;
   let i=points.get(key);if(i==null){i=xyz.length/3;points.set(key,i);xyz.push(x,y,z);}return i;
  }
  for(const part of parts){
   const start=tri.length;
   for(const f of part.faces){
    const poly=f.poly;if(!poly||poly.length<3||!poly.every(v=>Number.isFinite(v.x+v.y+v.z)))continue;
    const col=/^#[a-f0-9]{6}$/i.test(f.color)?parseInt(f.color.slice(1),16):0xb1bdbe;
    const color=col+((f.alpha??1)<.9?0x1000000:0);
    const role=f.steelWeb==='lower'?'lower':f.kind==='jobFrame'&&String(f.partId).startsWith('job:YK')?'side':'';
    if(role!==(marks.at(-1)?.[1]||''))marks.push([tri.length,role]);
    const a=index(poly[0]);let b=index(poly[1]);
    for(let i=2;i<poly.length;i++){
     const c=index(poly[i]);if(a!==b&&a!==c&&b!==c)tri.push(a,b,c,color);b=c;
    }
   }
   if(start===tri.length)continue;
   if(keys.at(-1)!==part.category)keys.push(part.category);
   list.push({name:part.title,group:keys.length-1,phase:part.phase,end:tri.length,level:part.level||'',detail:part.detail||''});
  }
  if(!list.length)throw Error('Önce planda en az bir duvar veya bir çatı oluşturun.');
  return {name,info,xyz,tri,list,keys,notes:[],marks:marks.some(m=>m[1]==='side')?marks:[]};
 }
 const safe=d=>JSON.stringify(d).replace(/</g,'\\u003c').replace(/&/g,'\\u0026');
 function page(d){
 return '<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><title>Plan Studio · 3D inceleme</title><style>'+style+'</style></head><body>'+body+
 '<script id="modelData" type="application/json">'+safe(d)+'</script><script>('+viewer.toString()+')();</script></body></html>';
 }
 function current(){
  const j=Studio.state();
  return pack(j.projectName||'Proje',collect(RoofStudio.reviewScene()),'Plan Studio · '+j.revision+'   /   Görsel montaj sırası. Sadece modelde bulunan parçalar gösterilir. Çelik makas iç düzeni referans uyarlamasıdır. H aksları için paftayı kontrol edin. İmalat ve saha sırasını uygulama projesinden doğrulayın.');
 }
 function steelOnly(){
  const parts=collect(RoofStudio.reviewScene()).filter(p=>p.phase===4||p.phase===5);
  if(!parts.some(p=>p.phase===4))throw Error('Bu çatıda makas görünümü bulunamadı.');
  return pack((Studio.state().projectName||'Proje')+' · Çelik makas',parts,'Çelik makas • İç düzen referans uyarlamasıdır. Kesim ve bağlantı için kullanmayın. Mesnetler için montaj paftasına bakın.');
 }
 function open(steel=false){
  try{
   const html=page(steel===true?steelOnly():current()),dialog=document.createElement('dialog'),frame=document.createElement('iframe');
   dialog.id='reviewDialog';dialog.style.cssText='position:fixed;margin:0;padding:0;border:0;inset:0;width:100vw;height:100dvh;max-width:none;max-height:none;background:#eef2f4;border-radius:0';
   frame.style.cssText='width:100%;height:100%;border:none;display:block';frame.title='3D montaj ve müşteri dosyası';
   dialog.append(frame);document.body.append(dialog);dialog.onclose=()=>dialog.remove();frame.srcdoc=html;dialog.showModal();
  }catch(e){Studio.toast('3D inceleme açılamadı. '+e.message,true);}
 }
 const formats=document.querySelector('#singleExport > div');
 if(formats){
  const b=document.createElement('button');b.type='button';b.id='exportReview';b.className='sib';
  b.textContent='3D montaj · Müşteri dosyası (HTML)';b.onclick=()=>{formats.closest('dialog').close();open();};formats.prepend(b);
 }
 window.ProjectReview={open,current,pack,page,steelOnly};
 const style=`
*{box-sizing:border-box}html,body{margin:0;height:100%;overflow:hidden;color:#17343c;font:14px 'Segoe UI',system-ui,sans-serif;background:#eef3f4}
:root{--green:#006b5b;--ink:#15363c;--muted:#526b71;--border:#d8e3e2;--shade:0 3px 13px #183d4512}
body{display:grid;grid-template-rows:64px minmax(0,1fr) auto}
button,input,select,textarea{font:inherit;color:inherit}button,select{cursor:pointer;white-space:nowrap;font-weight:600;background:#fff;border:1px solid var(--border);border-radius:9px;min-height:36px;padding:0 12px;touch-action:manipulation}
button:hover{background:#edf5f3}button:active{transform:translateY(1px)}button:focus-visible,select:focus-visible,input:focus-visible,textarea:focus-visible{outline:3px solid #4ba596;outline-offset:1px}
button:disabled{opacity:.42;cursor:default}.primary,.primary:hover,button.on{color:#fff;background:var(--green);border-color:var(--green)}[hidden]{display:none!important}
header,footer,nav,.row,.bar{display:flex;align-items:center;gap:8px}
header,footer{background:white;padding:0 20px;z-index:2}header{border-bottom:1px solid var(--border)}
.logo{width:34px;height:34px;border-radius:10px;display:grid;place-items:center;background:var(--green);color:white;font:bold 24px Georgia;flex:none}
.identity{overflow:hidden;flex:1}.identity small,.micro{color:var(--muted);font-weight:700;font-size:10px;letter-spacing:1.5px}.identity strong{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:16px}
main{display:grid;min-height:0;grid-template-columns:298px minmax(0,1fr)}aside{display:flex;min-height:0;flex-direction:column;background:#fff;border-right:1px solid var(--border);z-index:1}
nav{border-bottom:1px solid var(--border);padding:12px 12px 0;gap:2px}nav button{background:none;border:0;border-radius:0;min-height:44px;padding:0 8px;flex:1;color:var(--muted);font-size:13px}nav button[aria-selected=true]{border-bottom:3px solid var(--green);color:var(--green)}
#rows{padding:12px;overflow:auto;min-height:0;flex:1;scrollbar-width:thin}.chapter,.part,.memo{display:flex;gap:10px;padding:12px 9px;align-items:center;white-space:normal;width:100%;text-align:left;border-color:transparent;min-height:54px;line-height:1.35;margin-bottom:3px}
.chapter i{display:grid;place-items:center;border:1px solid #ccdedb;border-radius:50%;font-style:normal;color:var(--green);font-size:12px;width:28px;height:28px;flex:none}.chapter.done i{background:#ddf1ea;border:0}.chapter.active i{color:white;background:var(--green);border:none}
.chapter.active,.part.active,.memo.active{background:#e3f3ef;color:#005f4d}.part{font-size:13px;min-height:45px;padding:9px}.sub{display:block;font-weight:400;font-size:12px;color:var(--muted);margin-top:3px;overflow-wrap:anywhere}
#finding{padding:10px 14px 0;display:grid;gap:6px}input[type=search],textarea,input[type=text]{width:100%;border:1px solid var(--border);padding:10px;border-radius:8px;min-width:0}textarea{resize:vertical;min-height:90px}
#panelInfo{padding:12px 18px;font-size:11.5px;line-height:1.45;color:var(--muted);border-top:1px solid var(--border)}
#stage{min-width:0;min-height:0;position:relative;overflow:hidden;background:linear-gradient(#eff4f6,#fbfcfb 60%,#e7edeb)}
canvas{width:100%;height:100%;display:block;touch-action:none;cursor:grab;outline:none}canvas:active{cursor:grabbing}canvas.point{cursor:crosshair}
.bar{position:absolute;background:#ffffffef;padding:4px;border:1px solid #dce7e6;box-shadow:var(--shade);border-radius:13px;gap:3px}
.bar button,.bar select{border:0;background:transparent;min-height:34px;font-size:13px;padding:0 11px}.bar button:hover{background:#edf4f2}.bar button.on{background:#096858;color:#fff}.bar .sep{height:20px;border-left:1px solid var(--border)}
.views{top:16px;left:16px}.tools{bottom:17px;left:50%;transform:translateX(-50%)}.zoom{right:16px;top:16px}.zoom button{font-size:18px;width:35px;padding:0}.zoom #fit{font-size:13px;width:auto;padding:0 10px}
#hint,#picked{position:absolute;left:50%;transform:translateX(-50%);max-width:94%;width:max-content;background:#15363cf0;color:white;box-shadow:var(--shade);border-radius:11px;padding:9px 14px;font-size:13px;text-align:center;line-height:1.5}
#hint{top:71px;pointer-events:none}#picked{bottom:75px;display:flex;gap:10px;align-items:center;text-align:left}#picked button{font-size:12px;min-height:30px;padding:0 9px;color:var(--ink)}#picked span{min-width:0;overflow-wrap:anywhere}
footer{border-top:1px solid var(--border);padding:13px 20px max(14px,env(safe-area-inset-bottom));gap:14px}
#current{min-width:0;flex:1}#current strong,#current small{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#current small{margin-top:4px;color:var(--muted)}#progress{flex:1.3;min-width:0;display:flex;align-items:center;gap:14px}input[type=range]{width:100%;min-width:55px;accent-color:var(--green);cursor:pointer}#count{white-space:nowrap;font-size:12px;font-weight:600;font-variant-numeric:tabular-nums}#play{min-width:100px}
dialog{max-width:min(92vw,435px);width:100%;border:0;border-radius:16px;padding:23px;color:var(--ink);box-shadow:0 10px 65px #1a373341}dialog::backdrop{background:#123a465e}dialog h2{margin:0 0 13px;font-size:19px}dialog p{font-size:14px;line-height:1.5}dialog .row{justify-content:flex-end;flex-wrap:wrap;margin-top:15px}#noteList{display:grid;gap:5px}.memo{display:block;border-color:var(--border);overflow-wrap:anywhere}.memoActions{display:flex;gap:6px;margin:0 0 12px}.memoActions button{font-size:12px;min-height:30px;flex:1}
#screenMenu,#shade,#closeSide,#paper{display:none}#rows p{padding:5px 8px;color:var(--muted);line-height:1.5}
@media(max-width:1030px){main{grid-template-columns:254px minmax(0,1fr)}.bar button,.bar select{padding:0 7px;font-size:12px}.zoom button{font-size:17px}.zoom{right:10px}.views{left:10px}.tools{bottom:10px}#rows{padding:7px}#panelInfo{font-size:11px;padding:11px}header,footer{padding-left:12px;padding-right:12px}}
@media(max-width:880px),(max-height:510px){
 body{grid-template-rows:54px minmax(0,1fr) auto}main{display:block;position:relative}#stage{width:100%;height:100%}
 aside{display:none;position:absolute;left:0;top:0;bottom:0;z-index:6;width:min(340px,90vw);box-shadow:var(--shade)}
 .drawer aside{display:flex}.drawer #shade{display:block;position:absolute;inset:0;z-index:5;background:#102c3844}
 #screenMenu,#closeSide{display:block}#screenMenu{padding:0 8px}.logo,.wide{display:none}header{padding:0 8px;gap:5px}header button{padding:0 9px;font-size:12px;min-height:36px}
 .identity strong{font-size:13px}.identity small{font-size:9px;letter-spacing:1px}
 footer{gap:6px;display:grid;grid-template-columns:1fr auto;grid-template-areas:'current current' 'progress progress' 'buttons speed';padding:9px 12px max(10px,env(safe-area-inset-bottom))}
 #current{grid-area:current;font-size:13px}#current small{margin-top:1px}#progress{grid-area:progress}#count{font-size:11px}#controls{grid-area:buttons;gap:5px}#controls button{min-height:36px}#speed{grid-area:speed}
 .bar{border-radius:10px;gap:0;padding:3px}.tools{bottom:9px;max-width:calc(100% - 10px);overflow:auto}.zoom,.views{top:9px}.views{left:8px}.zoom{right:8px}.zoom button{width:30px}#hint{top:57px;font-size:12px}#picked{bottom:58px;padding:6px 9px;font-size:12px;gap:4px}
 #view{max-width:103px}#panelInfo{max-height:22%;overflow:auto}
}
@media(max-width:455px){.bar button{font-size:12px;padding:0 7px}.zoom button{font-size:16px}.tools .sep{display:none}.tools{gap:2px}.identity strong{font-size:12px}#screenMenu{font-size:17px}.bar select{padding:0 3px}#help{padding:0 8px}#roof{max-width:115px}}
@media(max-height:510px){body{grid-template-rows:45px minmax(0,1fr) auto}footer{display:flex;padding:5px 8px;gap:9px}#current small,#panelInfo{display:none}#play{min-width:80px}.bar{zoom:.9}.tools{bottom:5px}#hint{top:47px}#picked{bottom:46px}#progress{flex:1}}
@media print{html,body{height:auto;overflow:visible;background:white;display:block}header{padding:12px 0}header button,footer,aside,.bar,#hint,#picked,#shade,.drawer aside,.drawer #shade,dialog{display:none!important}main,#paper{display:block}#stage{width:100%;height:auto;background:white}canvas{width:100%;height:auto;max-height:62vh;object-fit:contain}#paper p{break-inside:avoid;overflow-wrap:anywhere}#paper{padding:12px 0}}
@page{size:A4 landscape;margin:12mm}
@media print{
 body.printing header,body.printing main{display:none!important}body.printing #paper{padding:0}
 #paper article{break-before:page;color:#18343b}#paper article:first-child{break-before:auto}
 #paper .stamp{display:flex;align-items:center;justify-content:space-between;gap:1em;border-bottom:2px solid #007568;padding-bottom:3mm;font-weight:bold;letter-spacing:1px;color:#00695d}
 #paper .stamp span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;letter-spacing:0}
 #paper h2{font-size:17pt;margin:3mm 0 1mm}#paper img{width:100%;max-height:123mm;object-fit:contain;display:block}
 #paper p{margin:2mm 0;color:#405968;font-size:10pt}#paper .foot{border-top:1px solid #bdd0ce;padding-top:2mm;font-size:9pt}
}
`;
 const body=`<header><div class="logo">P</div><button id="screenMenu" aria-label="Montaj, parçalar ve notlar">☰</button>
<div class="identity"><small>PLAN STUDIO · 3D</small><strong id="name"></strong></div>
<button id="help" title="Kullanım" aria-label="Kullanım">?</button><button id="report">Yazdır<span class="wide"> / PDF</span></button>
<button class="primary" id="save">İndir<span class="wide"> · HTML</span></button><button id="exit" hidden aria-label="Projeye dön">✕</button></header>
<main><div id="shade"></div><aside><nav><button id="stages">Montaj</button><button id="parts">Parçalar</button><button id="notes">Notlar</button><button id="closeSide" aria-label="Menüyü kapat">✕</button></nav>
<div id="finding" hidden><input type="search" id="search" placeholder="Parça ara" aria-label="Parça ara"><select id="level" aria-label="Kat"></select></div>
<div id="rows"></div><div id="panelInfo"></div></aside>
<dialog id="printChoice"><h2>Yazdır / PDF</h2><p>Seçiminiz yazdırma ekranında açılır. PDF oluşturmak için hedef olarak PDF’ye kaydet seçeneğini kullanın.</p><div style="display:grid;gap:9px"><button class="primary" id="printView">Bu görünüm, notlar ve ölçüler</button><button id="printSequence">Tüm montaj aşamaları</button><button id="printBack">Vazgeç</button></div></dialog>
<section id="stage"><canvas id="cv" tabindex="0" aria-label="3D proje. Sürükleyerek döndürün, tıklayarak parça seçin."></canvas>
<div class="bar views"><select id="view" aria-label="Bakış"><option value="iso">3D görünüm</option><option value="front">Ön</option><option value="right">Sağ</option><option value="back">Arka</option><option value="left">Sol</option><option value="top">Üst</option><option value="custom" disabled>Serbest</option></select><div class="sep"></div><button id="fit">Sığdır</button></div>
<div class="bar zoom"><button id="minus" aria-label="Uzaklaştır">−</button><button id="plus" aria-label="Yakınlaştır">+</button><button id="full" aria-label="Tam ekran">⛶</button></div>
<div id="frameKey" hidden style="position:absolute;display:none;z-index:2;left:50%;transform:translateX(-50%);top:17px;background:#fff;border-radius:10px;box-shadow:0 2px 12px #18374617;padding:3px;white-space:nowrap"><button id="markSide" aria-pressed="false">Yan kirişler</button><button id="markLower" aria-pressed="false">Alt başlıklar</button></div><div id="hint" role="status" hidden></div><div id="picked" hidden></div>
<div class="bar tools"><button id="orbit" class="on">Döndür</button><button id="pan">Kaydır</button><div class="sep"></div><button id="measure">Ölç</button><button id="note">Not ekle</button><div class="sep"></div><button id="roof">Çatıyı gizle</button></div>
</section></main>
<footer><div id="controls" class="row"><button id="prev" aria-label="Önceki adım">‹</button><button id="play" class="primary">▶ Oynat</button><button id="next" aria-label="Sonraki adım">›</button><button id="end">Tümü</button></div>
<div id="current"><strong id="title"></strong><small id="detail"></small></div><div id="progress"><input id="timeline" type="range" min="0" aria-label="Montaj adımı"><span id="count"></span></div><select id="speed" aria-label="Oynatma hızı"><option value=".5">0,5×</option><option value="1" selected>1×</option><option value="2">2×</option><option value="4">4×</option></select></footer>
<dialog id="edit"><h2>Proje notu</h2><p id="where"></p><input type="text" id="author" maxlength="60" placeholder="Adınız (isteğe bağlı)"><textarea id="message" maxlength="1500" placeholder="Bu noktada neyi değiştirelim?"></textarea><div class="row"><button id="cancel">Vazgeç</button><button class="primary" id="confirm">Notu kaydet</button></div></dialog>
<dialog id="guide"><h2>Modeli inceleyin</h2><p>Sürükleyerek döndürün. İki parmakla veya tekerlekle yakınlaşın. Parçaya dokunup tek başına inceleyin. Montajı izlemek için Oynat’a basın. Ok tuşları adım değiştirir.</p><p><b>Ölç</b> ile iki görünür köşe ya da yüzey noktası seçin. Düz mesafe, yatay açıklık ve kot farkı model üzerinden hesaplanır. Hassas seçim için önce yakınlaşın.</p><p><b>Not ekle</b> ile modelde bir noktaya dokunun. Not ve ölçülerinizi göndermek için <b>İndir</b> ile yeni HTML dosyasını kaydedin. Dosyayı kendiniz paylaşana kadar değişiklikler bu ekranda kalır.</p><p id="about"></p><div class="row"><button id="picture">PNG kaydet</button><button class="primary" id="done">Anladım</button></div></dialog><section id="paper"></section>`;
 function viewer(){
  'use strict';
  const $=id=>document.getElementById(id),cv=$('cv'),ctx=cv.getContext('2d'),dataEl=$('modelData');
  const D=JSON.parse(dataEl.textContent),{list,keys,notes}=D,last=list.length-1;
  const xyz=Float64Array.from(D.xyz,v=>v/100),tris=Uint32Array.from(D.tri),N=xyz.length/3;
  const X=new Float32Array(N),Y=new Float32Array(N),Z=new Float32Array(N);
  const shade=new Uint32Array(tris.length/4);
  const records=keys.map((name,i)=>({name,start:list.findIndex(p=>p.group===i),count:list.filter(p=>p.group===i).length}));
  const text=(id,value)=>$(id).textContent=value;
  const val=x=>Number(x).toLocaleString('tr-TR',{maximumFractionDigits:2}),clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const point=i=>[xyz[3*i],xyz[3*i+1],xyz[3*i+2]];
  const corners=()=>[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
  const all=corners(),extend=(b,i)=>{for(let j=0;j<3;j++){const x=xyz[i*3+j];b[j]=Math.min(b[j],x);b[j+3]=Math.max(b[j+3],x);}};
  const info=list.map((p,i)=>{
   const b=corners(),start=i?list[i-1].end:0;
   for(let k=start;k<p.end;k+=4){
    const u=tris[k],v=tris[k+1],w=tris[k+2],a=u*3,c=v*3,d=w*3;
    extend(b,u);extend(b,v);extend(b,w);
    const ax=xyz[c]-xyz[a],ay=xyz[c+1]-xyz[a+1],az=xyz[c+2]-xyz[a+2];
    const bx=xyz[d]-xyz[a],by=xyz[d+1]-xyz[a+1],bz=xyz[d+2]-xyz[a+2];
    const nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx,l=Math.hypot(nx,ny,nz)||1;
    const light=.69+.18*Math.abs(ny/l)+.27*Math.abs(nz/l)+.08*Math.abs((nx*.5+ny*.6+nz*.7)/l);
    const col=tris[k+3],channel=s=>Math.min(255,Math.round(((col>>>s)&255)*light));
    shade[k/4]=(channel(0)<<16)|(channel(8)<<8)|channel(16);
   }
   return {b,start};
  });
  for(let i=0;i<N;i++)extend(all,i);
  let step=last,playing=false,selected=-1,alone=-1,hide=false,level='',tab='stages',mode='orbit',first=null;
  const iso=list.some(q=>q.name.startsWith('Dış merdiven'))?[-31,16]:[23,23];
  let cam={yaw:iso[0],pitch:iso[1],zoom:1,x:0,y:0},w=0,h=0,ratio=1,scale=1,project,need=0,timer=0,until=0,duration=0,dirty=false;
  let pixels,img,depth,hit,active=-1,focus=-1,waiting=null;
  const embedded=window.self!==window.top;
  $('exit').hidden=!embedded;
  $('exit').onclick=()=>{if(allowClose())window.frameElement?.closest('dialog')?.close();};
  if(embedded&&window.frameElement)window.frameElement.closest('dialog')?.addEventListener('cancel',e=>{if(!allowClose())e.preventDefault();});
  function allowClose(){return !dirty||confirm('Notları içeren kopya henüz indirilmedi. Kaydetmeden kapatılsın mı?');}
  window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=true;}});
  document.title=D.name+' · 3D inceleme';text('name',D.name);text('about',D.info);
  text('panelInfo','Sürükleyerek döndürün, bir parçaya dokunarak inceleyin. Montaj sırası görseldir. Ölçüleri uygulama projesinden doğrulayın.');
  const filename=D.name.replace(/[\\/:*?"<>|\u0000-\u001f]/g,'-').slice(0,75);
  function download(blob,n){
   const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=filename+n;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),45000);
  }
  // Rebuild the pristine interface. Annotations stay data even if they contain HTML.
  const original=document.documentElement.cloneNode(true);
  $('save').onclick=()=>{
   stop();const doc=original.cloneNode(true);
   doc.querySelector('#exit').hidden=true;
   doc.querySelector('#modelData').textContent=JSON.stringify(D).replace(/</g,'\\u003c').replace(/&/g,'\\u0026');
   download(new Blob(['<!doctype html>',doc.outerHTML],{type:'text/html;charset=utf-8'}),notes.length?'-notlu.html':'-3D.html');
   dirty=false;hint('Dosya indirmeye hazır. '+notes.length+' kayıt eklendi.');
  };
  function showHelp(){stop();$('guide').showModal();}
  $('help').onclick=showHelp;$('done').onclick=()=>$('guide').close();
  $('picture').onclick=()=>{$('guide').close();paint();cv.toBlob(b=>{if(b)download(b,'-gorunum.png');});};
  let hintTimer;
  function hint(s,d=2900){clearTimeout(hintTimer);text('hint',s);$('hint').hidden=!s;if(d)hintTimer=setTimeout(()=>$('hint').hidden=true,d);}
  let sequence=false;
  function resize(fast){
   const rect=sequence?{width:1060,height:500}:cv.getBoundingClientRect(),mult=sequence?1.6:fast?.82:Math.max(1.5,Math.min(2.4,devicePixelRatio||1));
   ratio=Math.max(.25,Math.min(mult,Math.sqrt((fast?670000:3300000)/Math.max(1,rect.width*rect.height))));
   const W=Math.max(1,Math.round(rect.width*ratio)),H=Math.max(1,Math.round(rect.height*ratio));
   if(w===W&&h===H)return;
   w=cv.width=W;h=cv.height=H;img=ctx.createImageData(w,h);pixels=new Uint32Array(img.data.buffer);depth=new Float32Array(w*h);hit=new Int32Array(w*h);
  }
  function camera(){
   const bounds=alone<0?all:info[alone].b;
   const rad=Math.PI/180,A=Math.cos(cam.yaw*rad),B=Math.sin(cam.yaw*rad),C=Math.cos(cam.pitch*rad),S=Math.sin(cam.pitch*rad);
   const cx=(bounds[3]+bounds[0])/2,cy=(bounds[4]+bounds[1])/2,cz=(bounds[5]+bounds[2])/2;
   const sx=bounds[3]-bounds[0],sy=bounds[4]-bounds[1],sz=bounds[5]-bounds[2];
   const W=sx*Math.abs(A)+sy*Math.abs(B),H=(sx*Math.abs(B)+sy*Math.abs(A))*S+sz*C;
   scale=Math.min(w*.89/Math.max(1,W),(sequence?h*.90:Math.max(h*.38,h-155*ratio))/Math.max(1,H))*cam.zoom;
   const x0=(.5+cam.x)*w,y0=(.5+cam.y)*h;
   for(let i=0,k=0;i<N;i++,k+=3){
    const x=xyz[k]-cx,y=xyz[k+1]-cy,z=xyz[k+2]-cz,d=B*x+A*y;
    X[i]=x0+(x*A-y*B)*scale;Y[i]=y0+(d*S-z*C)*scale;Z[i]=d*C+z*S;
   }
   project=([x,y,z])=>{x-=cx;y-=cy;z-=cz;const d=B*x+A*y;return [x0+(x*A-y*B)*scale,y0+(d*S-z*C)*scale,d*C+z*S];};
   return [scale*C,scale*S,S];
  }
  // Software depth buffer keeps the offline file usable without WebGL or any external assets.
  function triangle(k,col,dY,dZ,glass){
   const u=tris[k],v=tris[k+1],q=tris[k+2],x=X[u],y=Y[u]+dY,z=Z[u]+dZ;
   const bx=X[v]-x,by=Y[v]-Y[u],cx=X[q]-x,cy=Y[q]-Y[u],det=bx*cy-cx*by;
   if(Math.abs(det)<.02)return;
   const x1=Math.max(0,Math.ceil(Math.min(x,X[v],X[q]))),x2=Math.min(w-1,Math.floor(Math.max(x,X[v],X[q])));
   const y1=Math.max(0,Math.ceil(y+Math.min(0,by,cy))),y2=Math.min(h-1,Math.floor(y+Math.max(0,by,cy)));
   if(x2<x1||y2<y1)return;
   const ux=cy/det,uy=-cx/det,vx=-by/det,vy=bx/det,bz=Z[v]-Z[u],cz=Z[q]-Z[u];
   for(let j=y1;j<=y2;j++){
    let a=ux*(x1-x)+uy*(j-y),b=vx*(x1-x)+vy*(j-y),m=j*w+x1;
    for(let i=x1;i<=x2;i++,m++,a+=ux,b+=vx){
     if(a<-.00001||b<-.00001||a+b>1.00001)continue;
     const value=z+bz*a+cz*b;
     if(value<depth[m]-.00001)continue;
     depth[m]=value;hit[m]=k;
     if(glass&&pixels[m]){
      const o=pixels[m];pixels[m]=0xff000000|((((col&0xff00ff)+(o&0xff00ff))>>>1)&0xff00ff)|((((col&0xff00)+(o&0xff00))>>>1)&0xff00);
     }else pixels[m]=0xff000000|col;
    }
   }
  }
  const visible=i=>i<=step&&(alone<0||i===alone)&&(!level||level===list[i].level)&&(!hide||list[i].phase<4);
  const roles=new Uint8Array(tris.length/4);
  let sideOn=!!D.highlight,lowerOn=!!D.highlight;
  if(D.marks?.length){
   D.marks.forEach(([at,k],i)=>roles.fill(k==='side'?1:k==='lower'?2:0,at/4,(D.marks[i+1]?.[0]??tris.length)/4));
   const ui=$('frameKey');ui.hidden=false;ui.style.display='flex';
   function sizeKey(){ui.style.top=cv.clientWidth<690?'67px':'17px';}
   new ResizeObserver(sizeKey).observe(cv);sizeKey();
   function mark(){
    for(const [id,on,col] of [['markSide',sideOn,'#007756'],['markLower',lowerOn,'#ba3925']]){
     const b=$(id);b.setAttribute('aria-pressed',String(on));b.style.color=on?'white':col;b.style.backgroundColor=on?col:'white';b.style.fontWeight='600';
    }
   }
   $('markSide').onclick=()=>{sideOn=!sideOn;mark();redraw()};
   $('markLower').onclick=()=>{lowerOn=!lowerOn;mark();redraw()};mark();
  }
  function paint(fast=false){
   resize(fast);const [vertical,,s]=camera();pixels.fill(0);depth.fill(-Infinity);hit.fill(-1);
   const rising=until>performance.now()?Math.min(1,(until-performance.now())/Math.max(1,duration)):0;
   for(let pass=0;pass<2;pass++)for(let i=0;i<=step;i++){
    if(!visible(i))continue;
    const lift=i===step?rising*rising*Math.min(85,(all[5]-all[2])*.25):0;
    for(let k=info[i].start;k<list[i].end;k+=4){
     if((tris[k+3]>>>24)!==pass)continue;
     const c=shade[k/4],hot=(i===selected&&!(alone===i&&list[i].phase===4))||i===step&&playing&&step<last;
     const role=roles[k/4],accent=sideOn&&role===1?0x52db00:lowerOn&&role===2?0x1837ff:0;
     const color=hot?((c&0xfefefe)>>>1)+0x1765ff-0x0b327f:accent?((accent&0xfefefe)>>>1)+((accent&0xfcfcfc)>>>2)+((c&0xfcfcfc)>>>2):c;
     triangle(k,color,-lift*vertical,lift*s,pass);
    }
   }
   if(!fast){
    const limit=Math.max(1.6,3/scale);
    for(let i=w+1;i<w*h-1;i++)if(pixels[i]&&(depth[i]-depth[i-1]>limit||depth[i]-depth[i-w]>limit)){
     const c=pixels[i];pixels[i]=0xff000000|((c&0xfcfcfc)>>>2)*3;
    }
   }
   ctx.putImageData(img,0,0);ctx.save();ctx.globalCompositeOperation='destination-over';
   const floor=project([(all[0]+all[3])/2,(all[1]+all[4])/2,all[2]]);
   if(alone<0&&cam.pitch<82){ctx.translate(floor[0],floor[1]);ctx.scale(Math.max(1,(all[3]-all[0]+all[4]-all[1])*.49*scale),Math.max(1,(all[4]-all[1]+all[3]-all[0])*.23*scale*s));
    const shade=ctx.createRadialGradient(0,0,.07,0,0,1);shade.addColorStop(0,'#203e463d');shade.addColorStop(1,'#203e4600');ctx.fillStyle=shade;ctx.fillRect(-1,-1,2,2);}
   ctx.restore();if(!sequence)drawMarks();
  }
  function drawMarks(){
   ctx.save();ctx.scale(ratio,ratio);ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='600 12px Segoe UI, sans-serif';
   const pos=a=>{const [x,y]=project(a);return [x/ratio,y/ratio];};
   function tag(x,y,s,c){const r=ctx.measureText(s).width/2+8;ctx.fillStyle=c;ctx.beginPath();ctx.roundRect(x-r,y-12,2*r,24,9);ctx.fill();ctx.fillStyle='white';ctx.fillText(s,x,y);}
   function dot(x,y){ctx.fillStyle='#007767';ctx.strokeStyle='white';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,5,0,7);ctx.fill();ctx.stroke();}
   notes.forEach((n,i)=>{
    if(playing||!visible(n.part)||(n.b&&!visible(n.to)))return;
    const [x,y]=pos(n.a);
    if(n.b){const [u,v]=pos(n.b);ctx.lineWidth=4;ctx.strokeStyle='white';ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();ctx.lineWidth=2;ctx.strokeStyle='#007767';ctx.stroke();dot(x,y);dot(u,v);tag((x+u)/2,(y+v)/2-16,measure(n.a,n.b)[0],i===active?'#aa541c':'#006554');}
    else{ctx.strokeStyle='#a95221';ctx.lineWidth=1.8;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+17,y-22);ctx.stroke();dot(x,y);tag(x+17,y-24,String(i+1),i===active?'#15363c':'#ae511f');}
   });
   if(first)dot(...pos(first.p));ctx.restore();
  }
  function redraw(fast=false){
   if($('oneSteel'))text('oneSteel',alone<0?'Tek makas':'Karkas');
   cancelAnimationFrame(need);need=requestAnimationFrame(()=>paint(fast));
   clearTimeout(timer);if(fast)timer=setTimeout(()=>redraw(),145);
  }
  function partAt(k){let a=0,b=last;while(a<b){const m=(a+b)>>1;if(list[m].end<=k)a=m+1;else b=m;}return a;}
  function pick(x,y){
   x=Math.round(x*ratio);y=Math.round(y*ratio);
   let k=-1,dist=Infinity,best=null;
   const rad=Math.ceil((mode==='measure'?12:4)*ratio),seen=new Set();
   for(let j=Math.max(0,y-rad);j<=Math.min(y+rad,h-1);j++)for(let i=Math.max(0,x-rad);i<=Math.min(x+rad,w-1);i++){
    const t=hit[j*w+i];if(t<0)continue;
    const d=(i-x)**2+(j-y)**2;if(d<dist){k=t;dist=d;best=[i,j];}if(mode==='measure')seen.add(t);
   }
   if(k<0)return;
   let closest=rad*rad,vertex;
   for(const t of seen)for(let offset=0;offset<3;offset++){
    const i=tris[t+offset],d=(X[i]-x)**2+(Y[i]-y)**2;
    if(d>=closest)continue;
    const near=depth[Math.round(Y[i])*w+Math.round(X[i])];if(near>Z[i]+Math.max(.3,1/scale))continue;
    vertex=i;closest=d;k=t;
   }
   if(vertex!=null)return {p:point(vertex),part:partAt(k),corner:true};
   const u=tris[k],v=tris[k+1],r=tris[k+2],bx=X[v]-X[u],by=Y[v]-Y[u],cx=X[r]-X[u],cy=Y[r]-Y[u],det=bx*cy-cx*by;
   const dx=best[0]-X[u],dy=best[1]-Y[u],a=(dx*cy-dy*cx)/det,b=(dy*bx-dx*by)/det;
   const p=point(u).map((s,j)=>s*(1-a-b)+a*xyz[v*3+j]+b*xyz[r*3+j]);
   return {p,part:partAt(k),corner:false};
  }
  const btn=(s,fn,cls='')=>{const b=document.createElement('button');b.className=cls;b.textContent=s;b.onclick=fn;return b;};
  const el=(tag,s,cls)=>{const e=document.createElement(tag);e.textContent=s;e.className=cls||'';return e;};
  const drawer=on=>document.body.classList.toggle('drawer',on);
  $('screenMenu').onclick=()=>drawer(true);$('closeSide').onclick=$('shade').onclick=()=>drawer(false);
  const setLevel=l=>{level=l;$('level').value=l;};
  $('level').add(new Option('Bütün katlar',''));
  for(const n of new Set(list.map(p=>p.level).filter(Boolean)))$('level').add(new Option(n,n));
  $('level').hidden=$('level').length<3;
  $('level').onchange=()=>{setLevel($('level').value);go(last);renderRows();};
  function renderRows(which=tab){
   const rows=$('rows');tab=which;
   for(const id of ['stages','parts','notes'])$(id).setAttribute('aria-selected',String(id===tab));
   $('finding').hidden=tab!=='parts';rows.replaceChildren();
   text('notes','Notlar'+(notes.length?' ('+notes.length+')':''));
   if(tab==='stages'){
    records.forEach(({name,start,count},i)=>{
     const b=btn('',()=>{drawer(false);setLevel('');setHide(false);go(start+count-1);},'chapter');
     const label=el('span',name);label.append(el('span',count+' adım','sub'));
     b.append(el('i',String(i+1).padStart(2,'0')),label);rows.append(b);
    });
   }else if(tab==='parts'){
    const term=$('search').value.toLocaleLowerCase('tr-TR');
    list.forEach((p,i)=>{
     if((level&&level!==p.level)||!p.name.toLocaleLowerCase('tr-TR').includes(term))return;
     const b=btn('',()=>{drawer(false);setHide(false);go(last);choose(i);},'part'+(selected===i?' active':''));
     const s=el('span',p.name);s.append(el('span',keys[p.group],'sub'));b.append(s);rows.append(b);
    });
    if(!rows.children.length)rows.append(el('p','Eşleşen parça yok.'));
   }else{
    if(!notes.length)rows.append(el('p','Ölç veya Not ekle aracını seçip model üzerinde bir noktaya dokunun.'));
    notes.forEach((n,i)=>{
     const b=btn('',()=>{drawer(false);showNote(i);},'memo'+(active===i?' active':''));
     b.append(el('strong',(i+1)+'. '+(n.b?measure(n.a,n.b)[0]:n.author||'Not')),el('span',n.b?measure(n.a,n.b)[1]:n.msg,'sub'),el('span',list[n.part].name,'sub'));
     const div=el('div','','memoActions');
     if(!n.b)div.append(btn('Düzenle',()=>edit(n,i)));
     div.append(btn('Sil',()=>{notes.splice(i,1);dirty=true;active=-1;clearPick();renderRows();redraw();}));
     rows.append(b,div);
    });
    if(notes.length)rows.append(el('p','Notları ve ölçüleri iletmek için İndir ile bir kopya kaydedin.'));
   }
   update();
  }
  for(const id of ['stages','parts','notes'])$(id).onclick=()=>renderRows(id);
  $('search').oninput=()=>renderRows('parts');
  function update(){
   const p=list[step];$('timeline').value=step;text('count',(step+1)+' / '+list.length);
   text('title',step===last&&selected<0?'Tamamlanmış model':p.name);
   text('detail',step===last&&selected<0?list.length+' parça grubu · '+keys.length+' bölüm':p.detail||keys[p.group]);
   if(tab==='stages')[...$('rows').children].forEach((b,i)=>{b.classList.toggle('active',p.group===i);b.classList.toggle('done',p.group>i);});
   $('prev').disabled=step===0;$('next').disabled=step===last;
  }
  function clearPick(){selected=alone=-1;$('picked').hidden=true;active=-1;first=null;}
  function pickBar(name,detail,actions=[]){
   const b=$('picked');b.replaceChildren();const s=el('span',name);s.append(el('small',detail,'sub'));s.lastChild.style.color='#d0e2e4';b.append(s,...actions,btn('✕',()=>{clearPick();resetFit();redraw();}));b.hidden=false;
  }
  function choose(i){
   selected=i;active=-1;
   const p=list[i],b=info[i].b;
   const lengths=[0,1,2].map(j=>val(b[j+3]-b[j]));
   pickBar(p.name,p.detail||'X / Y / Z · '+lengths.join(' × ')+' cm',[btn(alone===i?'Tümü':'Tek göster',()=>{alone=alone===i?-1:i;resetFit();choose(i);})]);
   if(tab==='parts')renderRows();redraw();
  }
  function measure(a,b){
   const dx=a[0]-b[0],dy=a[1]-b[1],dz=Math.abs(a[2]-b[2]);
   return [val(Math.hypot(dx,dy,dz))+' cm','Yatay '+val(Math.hypot(dx,dy))+' cm · Kot '+val(dz)+' cm'];
  }
  function showNote(i){
   const n=notes[i];go(n.step??last);setLevel(n.level||'');setHide(!!n.hide);if(n.cam){cam={...n.cam};$('view').value=n.view||'custom';}alone=n.alone??-1;active=i;
   if(n.b)pickBar(...measure(n.a,n.b));else pickBar(n.author||'Not '+(i+1),n.msg,[btn('Düzenle',()=>edit(n,i))]);
   renderRows('notes');redraw();
  }
  function edit(n,i){
   waiting={n,i};text('where',list[n.part].name);$('message').value=n.msg||'';$('author').value=n.author||$('author').value;
   $('edit').showModal();$('message').focus();
  }
  $('cancel').onclick=()=>$('edit').close();
  $('confirm').onclick=()=>{
   const msg=$('message').value.trim();if(!msg){$('message').focus();return;}
   const {n,i}=waiting;n.msg=msg;n.author=$('author').value.trim();if(i<0)notes.push(n);
   dirty=true;$('edit').close();tool('orbit');showNote(i<0?notes.length-1:i);drawer(false);hint('Not kaydedildi. Paylaşmak için kopyayı indirin.');
  };
  function oneClick(x,y){
   stop();paint();const t=pick(x,y);
   if(!t){if(mode==='orbit'||mode==='pan'){clearPick();redraw();}else hint('Görünür bir yüzeye dokunun.');return;}
   const n={part:t.part,a:t.p,cam:{...cam},step,alone,hide,level,view:$('view').value};
   if(mode==='note'){edit(n,-1);return;}
   if(mode==='measure'){
    if(!first){first=t;hint((t.corner?'Köşe':'Yüzey')+' seçildi. İkinci noktayı seçin.',0);redraw();return;}
    if(Math.hypot(...t.p.map((x,i)=>x-first.p[i]))<.01){hint('Farklı bir nokta seçin.');return;}
    n.a=first.p;n.b=t.p;n.part=first.part;n.to=t.part;n.snap=first.corner&&t.corner;
    first=null;notes.push(n);dirty=true;active=notes.length-1;renderRows('notes');pickBar(...measure(n.a,n.b));
    hint(n.snap?'İki köşe arası':'Yüzey ölçümü · Yaklaşık');redraw();return;
   }
   choose(t.part);
  }
  function tool(id){
   stop();mode=id;first=null;hint('');$('picked').hidden=true;selected=-1;
   for(const name of ['orbit','pan','measure','note'])$(name).classList.toggle('on',name===id);
   cv.classList.toggle('point',id==='note'||id==='measure');
   if(id==='note')hint('Not bırakılacak noktaya dokunun.',0);
   if(id==='measure')hint('İki köşe veya yüzey noktası seçin.',0);redraw();
  }
  for(const id of ['orbit','pan','measure','note'])$(id).onclick=()=>tool(id);
  function setHide(v){hide=v;text('roof',hide?'Çatıyı göster':'Çatıyı gizle');$('roof').classList.toggle('on',hide);}
  $('roof').onclick=()=>{stop();clearPick();setHide(!hide);redraw();};
  $('roof').hidden=!list.some(p=>p.phase>=4)||!list.some(p=>p.phase<4);
  if(list.every(p=>p.phase===4||p.phase===5)&&list.some(p=>p.phase===4)){
   const label=document.createElement('span');label.textContent=list.some(m=>m.detail.includes('İç düzen'))?'İç düzen referanstır · Kesim için kullanmayın':'Üst başlıklar · Ön inceleme';
   label.style.cssText='position:absolute;top:64px;left:50%;transform:translateX(-50%);padding:4px 9px;font-size:12px;color:#754719;background:#fff4de;border-radius:6px;white-space:nowrap;pointer-events:none';
   $('stage').prepend(label);
   const b=document.createElement('button');b.id='oneSteel';b.textContent='Tek makas';b.title='Seçilen veya ilk makası karşıdan göster';
   $('roof').after(b);
   b.onclick=()=>{
    stop();tool('orbit');
    if(alone>=0){clearPick();[cam.yaw,cam.pitch]=iso;$('view').value='iso';resetFit();redraw();return}
    const i=list[selected]?.phase===4?selected:list[step]?.phase===4?step:list.findIndex(p=>p.phase===4);
    clearPick();if(i>step){step=i;update()}
    alone=i;const edge=info[i].b,front=edge[3]-edge[0]>edge[4]-edge[1];
    cam.yaw=front?0:90;cam.pitch=0;$('view').value=front?'front':'right';
    resetFit();choose(i);
   };
  }
  function resetFit(){cam.zoom=1;cam.x=cam.y=0;}
  $('fit').onclick=()=>{resetFit();redraw();};
  $('view').onchange=()=>{const a={iso,front:[0,0],right:[90,0],left:[270,0],back:[180,0],top:[0,90]}[$('view').value];if(a){[cam.yaw,cam.pitch]=a;resetFit();redraw();}};
  $('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{hint('Tam ekran için tarayıcı menüsünü kullanın.');}};
  if(!document.fullscreenEnabled)$('full').hidden=true;
  function go(i){
   stop();if(mode==='note'||mode==='measure')tool('orbit');clearPick();step=clamp(i,0,last);update();redraw();
  }
  $('timeline').max=last;$('timeline').oninput=()=>go(+$('timeline').value);
  $('prev').onclick=()=>go(step-1);$('next').onclick=()=>go(step+1);
  $('end').onclick=()=>{setLevel('');setHide(false);go(last);resetFit();renderRows('stages');};
  let loop=0;
  function stop(){if(playing){playing=false;until=0;cancelAnimationFrame(loop);text('play','▶ Oynat');redraw();}}
  function tick(now){
   if(!playing)return;
   if(now>=until){
    if(step===last){stop();update();return;}
    step++;duration=clamp(62000/list.length,155,900)/Number($('speed').value);
    until=now+duration;update();
   }
   paint(true);loop=requestAnimationFrame(tick);
  }
  $('play').onclick=()=>{
   if(playing){stop();return;}
   clearPick();tool('orbit');setLevel('');setHide(false);if(step===last)step=-1;
   playing=true;until=0;text('play','Ⅱ Duraklat');tick(performance.now());
  };
  const held=new Map();let down=null;
  const distance=()=>{const [a,b]=[...held.values()];return Math.hypot(a.x-b.x,a.y-b.y)||1;};
  const zoom=(factor,x=0,y=0)=>{const old=cam.zoom;cam.zoom=clamp(old*factor,.18,65);cam.x=x+(cam.x-x)*cam.zoom/old;cam.y=y+(cam.y-y)*cam.zoom/old;};
  $('plus').onclick=()=>{zoom(1.3);redraw();};$('minus').onclick=()=>{zoom(1/1.3);redraw();};
  cv.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(-clamp(e.deltaY,-200,200)*.0016),e.offsetX/cv.clientWidth-.5,e.offsetY/cv.clientHeight-.5);redraw(true);},{passive:false});
  cv.oncontextmenu=e=>e.preventDefault();
  cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);held.set(e.pointerId,{x:e.clientX,y:e.clientY});down=held.size===1?{x:e.clientX,y:e.clientY}:null;};
  cv.onpointermove=e=>{
   const p=held.get(e.pointerId);if(!p)return;
   const dx=e.clientX-p.x,dy=e.clientY-p.y,two=held.size>1,old=two?distance():1;
   p.x=e.clientX;p.y=e.clientY;
   if(down&&Math.hypot(down.x-p.x,down.y-p.y)<4)return;down=null;
   if(two){zoom(distance()/old);cam.x+=dx/(2*cv.clientWidth);cam.y+=dy/(2*cv.clientHeight);}
   else if(mode==='pan'||e.shiftKey||e.buttons!==1){cam.x+=dx/cv.clientWidth;cam.y+=dy/cv.clientHeight;}
   else{cam.yaw+=dx*.4;cam.pitch=clamp(cam.pitch+dy*.32,0,90);$('view').value='custom';}
   redraw(true);
  };
  cv.onpointerup=e=>{held.delete(e.pointerId);if(down&&e.button===0)oneClick(e.offsetX,e.offsetY);down=null;redraw();};
  cv.onpointercancel=()=>{held.clear();down=null;redraw();};
  window.addEventListener('keydown',e=>{
   if($('edit').open||$('guide').open||$('printChoice').open||e.target.matches('input,select,textarea'))return;
   if(e.key==='ArrowRight')go(step+1);if(e.key==='ArrowLeft')go(step-1);
   if(e.key==='Escape'){clearPick();tool('orbit');drawer(false);}
   if(e.code==='Space'&&!e.target.matches('button')){e.preventDefault();$('play').click();}
  });
  $('report').onclick=()=>{stop();$('printChoice').showModal();};
  $('printBack').onclick=()=>$('printChoice').close();
  $('printView').onclick=()=>printProject(false);
  $('printSequence').onclick=()=>printProject(true);
  const paper=$('paper');
  window.addEventListener('afterprint',()=>{document.body.classList.remove('printing');paper.replaceChildren();redraw();});
  async function printProject(series){
   $('printChoice').close();stop();paper.replaceChildren();
   const state=[cam,step,selected,alone,hide,level],ready=[];
   function sheet(i,title,subtitle){
    paint();const page=el('article',''),head=el('div','PLAN STUDIO   /   '+i,'stamp');
    head.append(el('span',D.name));const pic=new Image();pic.src=cv.toDataURL('image/png');
    if(pic.decode)ready.push(pic.decode());
    page.append(head,el('h2',title),el('p',subtitle),pic);paper.append(page);return page;
   }
   try{
    if(series){
     sequence=true;selected=alone=-1;level='';hide=false;
     records.forEach(({name,start,count},i)=>{
      step=start+count-1;cam={yaw:iso[0],pitch:list[step].phase<=3?38:23,zoom:1,x:0,y:0};
      sheet(String(i+1).padStart(2,'0')+' / '+records.length,name,'Montaj adımları '+(start+1)+' – '+(step+1)+'   ·   '+list.length+' adım').append(el('p',D.info,'foot'));
     });
    }else{
     const page=sheet('3D İNCELEME',alone>=0?list[alone].name:keys[list[step].group],(step+1)+' / '+list.length+' adım · '+notes.length+' kayıt');
     notes.forEach((n,i)=>page.append(el('p',(i+1)+'. '+list[n.part].name+' — '+(n.b?measure(n.a,n.b).join(' · ')+(n.snap?'':' (yüzey)'):(n.author?n.author+' · ':'')+n.msg))));
     page.append(el('p',D.info,'foot'));
    }
   }finally{sequence=false;[cam,step,selected,alone,hide,level]=state;paint();}
   await Promise.all(ready);document.body.classList.add('printing');window.print();
  }
  renderRows(notes.length?'notes':'stages');new ResizeObserver(()=>redraw()).observe(cv);paint();
 }
})();
/* Project review */
