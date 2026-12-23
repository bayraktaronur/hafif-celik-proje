/* Presentation views use the existing 3D camera and renderer.
   The numbered references identify XY positions on the top wall plane, not anchors or drilling heights. */
(function(){
 'use strict';
 const A=PlanAtelier,{button,esc,story}=A,M=AtelierMap,$=id=>document.getElementById(id),fmt=PSMeasure.fmt;
 const body=document.body,svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.id='at3dMarks';$('roofStage').append(svg);
 const name=()=>Studio.state().projectName||'Plan Studio',floor=()=>G.building?.levels[G.building.active].name||$('single-plan').textContent||'Zemin kat';
 let session=null,step=0,exporting=false;
 const customer=[['Genel görünüş',31,12],['Ön cephe',0,0],['Sağ cephe',90,0],['Arka cephe',180,0],['Sol cephe',-90,0],['Çatı',32,53],['İç yerleşim',22,62,true]];
 const assembly=[['Üstten',0,90,true],['Ön sağ',31,53,true],['Arka sol',211,53,true]];
 function display(state){
  const now=()=>RoofStudio.display(),tap=id=>$(id).click();
  if(now().showStrips!==state.showStrips)tap('roofStrips');
  if(now().cutaway!==state.cutaway)tap('roofCutaway');
  if(now().hideRoof!==state.hideRoof)tap('roofHide');
  if(now().showWallDetails!==state.showWallDetails)tap('roofWallDetails');
  if(state.mode&&state.mode!==$('bMode')?.value&&$('bMode')){
   $('bMode').value=state.mode;$('bMode').dispatchEvent(new Event('change',{bubbles:true}));
  }
 }
 function target(i){
  const [title,yaw,pitch,open]=session.views[i];
  display({hideRoof:!!open,showWallDetails:true,cutaway:false,showStrips:false,mode:session.multi?(open?'level':'all'):null});
  RoofStudio.setCamera({yaw,pitch,zoom:1,panX:0,panY:0,projection:!i&&!session.entry?'perspective':'parallel'});
  return session.multi&&open?floor()+' · '+title:title;
 }
 function stage(i){
  if(!session)return;
  const n=session.views.length;step=(i+n)%n;
  const title=target(step);
  const r=session.entry?.r;
  story.innerHTML=button('previous','','back','Önceki görünüş')+'<div><strong>'+esc(title)+'</strong><small>'+ (step+1)+' / '+n+' · '+esc(r?r.name+' · '+session.entry.marks.length+' konum':name())+'</small></div>'+
   button('advance','Sonraki','next')+button('deck','','save','Sunum dosyası indir')+button('endTour','','close',r?'Montaj planına dön':'Sunumu kapat');
  $('atCaption').textContent=r?floor()+'   /   '+r.name+'   ·   '+r.size+'   ·   Duvar üstünde aks izdüşümü':name()+'   /   '+title;
  A.schedule();
 }
 function start(entry){
  if(exporting)return;
  if(session)stop();
  if(!G.segs.length&&!G.roofs.length&&!G.building){Studio.toast('Sunum için önce proje açın veya duvar çizin.');return;}
  if(window.PurlinAssembly?.current()){Studio.toast('Önce omega aşık detayından çıkın.');return;}
  A.setMode('');
  if(PSMeasure.current()!=='3d')$('single-model').click();
  if(PSMeasure.current()!=='3d')return;
  session={entry,views:entry?assembly:customer,camera:RoofStudio.getCamera(),multi:G.building?.levels?.length>1,display:{...RoofStudio.display(),mode:$('bMode')?.value}};
  body.classList.add('at-show');story.hidden=false;
  dispatchEvent(new Event('resize'));stage(0);
 }
 function stop(back=false){
  if(!session||exporting)return;
  const snap=session;session=null;story.hidden=true;svg.replaceChildren();body.classList.remove('at-show');
  if($('roofDialog').open){display(snap.display);RoofStudio.setCamera(snap.camera);}
  dispatchEvent(new Event('resize'));A.schedule();
  if(back&&snap.entry)A.openList('install','',snap.entry.key);
 }
 function labels(project,w,h){
  const z=(+G.foundation?.height||0)+Number(G.opt.h)+(session.offset??0);
  if(!Number.isFinite(z))return '';
  return A.markers(session.entry.marks,p=>project({x:p.x,y:p.y,z}),w,h,true);
 }
 function frame(scene,project,w,h){
  if(session?.entry&&!scene.sheetView&&!scene.purlinDetail){
   const visible=scene.building;
   if(session.multi&&(!visible||visible.mode!=='level'||visible.counts?.length!==1)){svg.replaceChildren();return;}
   session.offset=visible?.counts?.[0]?.offset||0;
   svg.setAttribute('viewBox','0 0 '+w+' '+h);svg.innerHTML=labels(project,w,h);
  }
 }
 function action(cmd){
  if(exporting)return;
  if(cmd==='endTour')stop(true);
  if(cmd==='previous')stage(step-1);
  if(cmd==='advance')stage(step+1);
  if(cmd==='deck')deck();
 }
 const head='<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">';
 function download(s,key){
  const a=document.createElement('a'),url=URL.createObjectURL(new Blob([s],{type:'text/html;charset=utf-8'}));
  a.href=url;a.download=(name()+' - '+key).replace(/[\\/:*?"<>|]/g,'-').slice(0,160)+'.html';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
 }
 function viewer(slides,title,caption){
  return '<!doctype html><html lang="tr"><head>'+head+'<title>'+esc(title)+'</title><style>body{margin:0;color:#193442;font:15px system-ui}article{display:none;padding:2vh 4vw;break-after:page}article:last-of-type{break-after:auto}article.on{display:block}header,footer,nav{display:flex;gap:12px;justify-content:space-between;align-items:center}header{border-bottom:1px solid #cddada;padding:10px 0}b{color:#106854}figure{position:relative;aspect-ratio:16/9;width:min(92vw,125vh);margin:2vh auto}img,svg{width:100%;height:100%;position:absolute;inset:0}footer{font-size:13px}button{font:inherit;padding:8px 16px;color:white;background:#106854;border:none;cursor:pointer;border-radius:8px}nav{justify-content:center;padding:0 5px 12px}@page{size:A4 landscape;margin:10mm}@media print{article{display:block;padding:0}figure{width:100%}nav{display:none}}</style></head><body>'+
   slides.map(({img,overlay,label},i)=>'<article'+(i?'':' class="on"')+'><header><b>Plan Studio &nbsp;/&nbsp; '+esc(title)+'</b><strong>'+esc(label)+'</strong></header><figure><img alt="'+esc(label)+'" src="'+img+'">'+(overlay?'<svg viewBox="0 0 1600 900">'+overlay+'</svg>':'')+'</figure><footer><span>'+esc(caption)+'</span><b>'+(i+1)+' / '+slides.length+'</b></footer></article>').join('')+
   '<nav><button onclick="step(-1)">← Geri</button><button onclick="step(1)">İleri →</button><button onclick="print()">Yazdır / PDF</button></nav><script>const a=document.querySelectorAll("article");let i=0;function step(d){a[i].className="";i=(i+d+a.length)%a.length;a[i].className="on"}onkeydown=e=>{if(e.key==="ArrowRight")step(1);if(e.key==="ArrowLeft")step(-1)}</script></body></html>';
 }
 const wait=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
 async function deck(){
  if(!session||exporting)return;
  exporting=true;
  const current=step,cam=RoofStudio.getCamera(),slides=[],canvas=document.createElement('canvas');
  canvas.width=1600;canvas.height=900;
  const lock=document.createElement('dialog');lock.id='atWait';lock.oncancel=e=>e.preventDefault();body.append(lock);lock.showModal();
  try{
   for(let i=0;i<session.views.length;i++){
    lock.textContent='Görünüş hazırlanıyor · '+(i+1)+' / '+session.views.length;await wait();
    const label=target(i);let overlay='';
    RoofStudio.renderImage(canvas,{background:'light',frame:'fit',grid:false,atelierProject:p=>{if(session.entry){overlay=labels(p,canvas.width,canvas.height);if(!overlay)throw Error('Etiketler boş.');}}});
    slides.push({img:canvas.toDataURL('image/jpeg',.94),label,overlay});
   }
   const row=session.entry?.r;
   download(viewer(slides,name(),row?floor()+' · '+row.name+' · '+row.size+' · Numaralar duvar üstüne izdüşümdür. Montaj kotu veya kesim ölçüsü vermez.':'Mimari sunum · Görsel ön çalışma'),row?'Montaj - '+row.name:'Müşteri sunumu');
  }catch(e){console.error(e);Studio.toast('Sunum dosyası hazırlanamadı. 3D görünüşünü kontrol edin.');}
  finally{exporting=false;lock.close();lock.remove();stage(current);RoofStudio.setCamera(cam);}
 }
 function drawing(entry,data){
  const {geo,rows}=data,{marks}=entry,points=[...geo.nodes.values(),...marks.map(m=>m.p)].filter(M.xy);
  const xs=points.map(p=>p.x),ys=points.map(p=>p.y),x=Math.min(...xs),y=Math.min(...ys);
  const w=Math.max(1,Math.max(...xs)-x),h=Math.max(1,Math.max(...ys)-y),sc=Math.min(890/w,640/h);
  const pos=p=>({x:490+(p.x-x-w/2)*sc,y:360+(p.y-y-h/2)*sc});
  function stroke(a,b,width,color,extra=''){
   if(!M.xy(a)||!M.xy(b)||!Number.isFinite(width))return '';
   const p=pos(a),q=pos(b);
   return '<line x1="'+p.x+'" y1="'+p.y+'" x2="'+q.x+'" y2="'+q.y+'" stroke="'+color+'" stroke-width="'+Math.max(1,width)+'" '+extra+'/>';
  }
  let s='<svg viewBox="0 0 980 720" xmlns="http://www.w3.org/2000/svg">';
  for(const v of geo.walls.values())s+=stroke(geo.nodes.get(v.n1),geo.nodes.get(v.n2),v.k*sc,'#536776',v.tip==='veranda'?'stroke-dasharray="7 5"':'');
  for(const {a,b,o} of geo.openings.values()){
   s+=stroke(a,b,geo.walls.get(o.segId).k*sc+1,'#fff')+stroke(a,b,1.4,'#6797ac',o.tip_==='kapi'?'stroke-dasharray="3 4"':'');
  }
  for(const row of rows)for(const m of row.marks)if(m.kind==='joint'){
   const p=pos(m.p);
   s+='<circle cx="'+p.x+'" cy="'+p.y+'" r="3.2" fill="#0f5c52" stroke="white" stroke-width=".8"><title>'+esc(row.r.name)+'</title></circle>';
  }
  return s+A.markers(marks,pos,980,720,true)+'</svg>';
 }
 function sheetDoc(entry,data){
  const {marks,r}=entry,diagram=drawing(entry,data);
  const ship=r.sources?LoadingCore.shipment(r):{spare:r.spare};
  const val=n=>Number.isFinite(n)?fmt(n):'—';
  const count=marks.length,pages=Math.ceil(count/22),caption=floor()+'   /   '+r.name;
  const note=marks.every(m=>m.kind==='opening')?'Açıklık orta noktaları. En ve yükseklik kasa ölçüsü değildir.':marks.every(m=>m.kind==='panel')?'Panel orta noktaları. Yerleşim boyu ve stok ayrı hesaplanır.':'İşaretler hesap kaynağını gösterir. Stok boyu ve montaj adedi farklı olabilir.';
  let doc='<!doctype html><html lang="tr"><head>'+head+'<title>'+esc(caption)+'</title><style>body{margin:0;font:14px/1.38 "Segoe UI",sans-serif;color:#193344;background:#e9eef1}nav,header,footer,.meta{display:flex;align-items:center;justify-content:space-between;gap:16px}article{box-sizing:border-box;max-width:1490px;margin:16px auto;background:white;padding:24px 30px;break-after:page}article:last-child{break-after:auto}header{border-top:5px solid #106854;padding:16px 0}main{display:grid;grid-template-columns:70% 1fr;gap:20px;min-height:510px}h2,p{margin:4px 0}h2,b{color:#106854}.meta,footer{border-top:1px solid #ccd9db;padding:10px 0}.meta{background:#f1f6f7;padding:12px;flex-wrap:wrap}svg{width:100%;align-self:center}aside{padding-top:15px}table{width:100%;text-align:right;border-collapse:collapse;font-variant-numeric:tabular-nums}td,th{padding:4px 8px;border-bottom:1px solid #dee6ea}td:first-child{color:#1264d4;font-weight:700}nav{padding:10px 3vw}button{font:inherit;background:#106854;color:white;border:none;padding:10px 14px;border-radius:6px;cursor:pointer}@page{size:A3 landscape;margin:12mm}@media print{nav{display:none}article{margin:0;padding:0;max-width:none}body{background:white}}</style></head><body><nav><b>Montaj konumları</b><button onclick="print()">Yazdır / PDF</button></nav>';
  for(let i=0;i<pages;i++){
   doc+='<article><header><div><b>PLAN STUDIO &nbsp; / &nbsp; MONTAJ KONTROLÜ</b><h2>'+esc(name())+'</h2></div><div><strong>'+esc(caption)+'</strong><p>'+esc(r.size)+'</p></div></header><div class="meta"><span>Konum <b>'+count+'</b></span><span>Hesaplanan <b>'+val(r.calculated??r.net)+'</b></span><span>Yedek <b>'+val(ship.spare)+'</b></span><span>Sevk <b>'+esc(r.qty==null||r.stale?'Teyit gerekli':fmt(r.qty)+' '+r.unit)+'</b></span><span>Plan koordinatları · cm</span></div><main>'+diagram+'<aside><table><thead><tr><th>No</th><th>X</th><th>Y</th><th>Etiket</th></tr></thead><tbody>'+
    marks.slice(i*22,(i+1)*22).map((m,j)=>'<tr><td>'+(m.roofCode||i*22+j+1)+'</td><td>'+fmt(m.p.x)+'</td><td>'+fmt(m.p.y)+'</td><td>'+esc(m.o?fmt(m.o.en)+'/'+fmt(m.o.yuk):m.label||'—')+'</td></tr>').join('')+
    '</tbody></table></aside></main><p>'+esc(note)+'</p><p>'+esc(r.warning||r.msg||r.status)+'</p><footer><strong>Ön kontrol · Ölçeksiz konum şeması · Kesim ve montaj onayı içermez.</strong><b>'+(i+1)+' / '+pages+'</b></footer></article>';
  }
  return doc+'</body></html>';
 }
 function sheet(entry,data){
  if(!entry?.marks.length)return;
  const doc=sheetDoc(entry,data),d=document.createElement('dialog');d.id='atSheet';
  d.innerHTML='<header><strong>Montaj konumları · '+esc(entry.r.name)+'</strong><button>Dosyayı indir</button><button>Kapat</button></header><iframe title="Montaj konum paftası"></iframe>';
  body.append(d);d.querySelector('iframe').srcdoc=doc;d.querySelector('button').onclick=()=>download(doc,'Montaj - '+entry.r.name+' - '+floor());d.querySelector('button:last-child').onclick=()=>d.close();
  d.onclose=()=>d.remove();d.showModal();
 }
 const caption=A.el('div','atCaption');$('roofStage').append(caption);
 addEventListener('keydown',e=>{
  if(!session||exporting||e.target.closest('input,textarea,select')||document.querySelector('dialog:modal'))return;
  if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();e.stopImmediatePropagation();stage(step+(e.key==='ArrowLeft'?-1:1));}
 },true);
 document.addEventListener('click',e=>{
  if(session&&!exporting&&!story.contains(e.target)&&e.target.closest('.app-header,#projectTabs,#atPopup'))stop();
 },true);
 $('roofDialog').addEventListener('close',()=>{if(session)stop();});
 window.AtelierTour={start,stop,frame,action,sheet,sheetDoc};
})();
