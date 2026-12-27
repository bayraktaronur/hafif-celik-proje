/* A reversible workspace. All document, undo, drawing and export commands stay with Studio. */
(function(){
 'use strict';
 const $=id=>document.getElementById(id),q=s=>document.querySelector(s),body=document.body;
 const fmt=PSMeasure.fmt;
 function element(tag,cls,html){
  const el=document.createElement(tag);el.className=cls;el.innerHTML=html;return el;
 }
 const button=(id,text)=>'<button id="'+id+'">'+text+'</button>';
 const spec=$('projectSpecs');
 if(spec){
  const fold=element('button','ps-fold','Proje özellikleri ▸');
  fold.id='psFold';fold.setAttribute('aria-expanded','false');spec.before(fold);
  fold.onclick=()=>{const show=body.classList.toggle('ps-specs');fold.textContent='Proje özellikleri '+(show?'▾':'▸');fold.setAttribute('aria-expanded',String(show));};
 }
 const top=element('nav','ps-top ps-box',button('psPlans','Planlar')+button('psModel','3D inceleme')+button('psProduction','Üretim'));
 const nav=element('div','ps-tools ps-box',button('psDocs','Projeler')+button('psMeasure','Ölç')+button('psChecks','İmalat kontrolü')+button('psFocus','Panelleri gizle'));
 const toggle=element('button','ps-switch','Klasik');toggle.id='psClassic';
 q('.app-header').insertBefore(top,q('.header-actions'));
 q('.workspace-bar').insertBefore(nav,q('.command-pane-toggles'));
 q('.workspace-bar').append(toggle);
 const cams=[['Genel görünüş',31,12],['Sağ cephe',90,0],['Ön cephe',0,0],['Sol cephe',-90,0],['Arka cephe',180,0],['Üstten',0,90]];
 const left=element('div','ps-views ps-box','<h3>Görünümler</h3>'+cams.map(([name],i)=>'<button data-cam="'+i+'"><svg viewBox="0 0 46 32" aria-hidden="true"><path d="'+['M3 14L16 5 42 10 42 25 30 29 3 23Z M3 14L30 19 42 10M30 19V29','M5 26V13L23 5 41 13V26ZM5 13H41','M3 26V13L10 6H36L43 13V26ZM3 13H43M20 26V17H26V26','M5 26V13L23 5 41 13V26ZM5 13H41M14 20H19','M3 26V13L10 6H36L43 13V26ZM3 13H43M11 19H17M30 19H35','M4 5H42V27H4ZM4 16H42M4 5L15 16 4 27M42 5L31 16 42 27'][i]+'"/></svg>'+name+'</button>').join('')+
  '<div id="psLevels"><h3>Katlar</h3>'+button('psAll','Tüm bina')+button('psLayers','Katmanları ayır')+button('psFrames','Şaseler')+'</div><h3>Direk ve balkon</h3>'+button('psJoint','Direk bağlantısı')+button('psSideBeams','Yan kirişleri düzenle')+button('psBalcony','Balkon duvarı')+'<h3>Görünürlük</h3>'+button('psRoof','Çatıyı gizle')+button('psWalls','Panel / H / köşe')+'<h3>Çatı</h3>'+button('psAdvanced','Çatı düzenleme ▸'));
 const right=element('div','ps-info ps-box','<div id="psSelection"></div>'+button('psSettings','Tüm özellikler ▸'));
 q('.roof-left').prepend(left);q('.roof-right').prepend(right);
 const details=element('details','ps-details ps-box','<summary>Model notları</summary><div></div>');
 q('.roof-head').append(details);
 const overlay=document.createElementNS('http://www.w3.org/2000/svg','svg');overlay.id='psGable';$('roofStage').append(overlay);
 let scene=-1,last='',prevPanes=null;
 function resize(){requestAnimationFrame(()=>window.dispatchEvent(new Event('resize')));}
 function simple(on){
  body.classList.toggle('ps-simple',on);toggle.textContent=on?'Klasik':'Sade';
  toggle.title=on?'Klasik düzene geç':'Sade düzene geç';
  try{window.tabMemory.setItem('plan.studio.layout.294',on?'simple':'classic');}catch{}
  sync();resize();
 }
 function project(){return ![3,4].includes(G.roofs[0]?.compound?.version)&&CompoundGable.valid(G)?G.roofs[0].compound.t:null;}
 function camera(i){
  if(PSMeasure.current()!=='3d')$('single-model').click();
  scene=i;
  const [,yaw,pitch]=cams[i];
  RoofStudio.setCamera({yaw,pitch,projection:i===0?'perspective':'parallel',zoom:1,panX:0,panY:0});
  sync();
 }
 function dimensionOverlay(){
  overlay.replaceChildren();
  if(!body.classList.contains('ps-simple')||scene!==1||!$('psDim')?.checked||PSMeasure.current()!=='3d')return;
  const t=project();if(!t||G.building?.levels?.length>1||window.PurlinAssembly?.current())return;
  const ext=CompoundGable.verandaExtension(t);
  if(!ext||ext.centre||!Number.isFinite(ext.drop))return;
  const {row,span,tail,drop}=ext;
  const z=t.base+(+G.foundation?.height||0);
  const [p,q,r]=[row.p,row.q,row.extension].map((a,i)=>PSMeasure.scenePoint({...a,z:i===2?z-drop:z}));
  if(![p,q,r].every(v=>v&&Number.isFinite(v.x)&&Number.isFinite(v.y)))return;
  const trace=(a,b,color,label,dy)=>'<path d="M'+a.x+' '+a.y+'L'+b.x+' '+b.y+'" stroke="white" stroke-width="6"/><path d="M'+a.x+' '+a.y+'L'+b.x+' '+b.y+'" stroke="'+color+'" stroke-width="3"/><text x="'+(a.x+b.x)/2+'" y="'+((a.y+b.y)/2+dy)+'" text-anchor="middle" fill="'+color+'">'+label+'</text>';
  overlay.innerHTML=trace(p,q,'#057865',fmt(span)+' cm',-10)+trace(q,r,'#b44a04','Yatay '+fmt(tail)+' cm',26);
 }
 function sync(){
  const mode=PSMeasure.current(),model=mode==='3d',open=$('roofDialog').open;
  $('psModel').setAttribute('aria-pressed',String(model));$('psPlans').setAttribute('aria-pressed',String(!model));
  $('psDocs').textContent='Projeler ('+document.querySelectorAll('#projectTabs .project-tab').length+')';
  $('psFocus').textContent=body.classList.contains('command-project-closed')&&body.classList.contains('command-inspector-closed')?'Panelleri aç':'Panelleri gizle';
  if(!open){scene=-1;last='';return;}
  const cam=RoofStudio.getCamera();
  if(model)scene=cams.findIndex(([,yaw,pitch])=>Math.abs(cam.yaw-yaw)<.01&&Math.abs(cam.pitch-pitch)<.01);
  const view=cams[scene]?.[0]||'Serbest görünüş';
  const title=q('.roof-head strong');
  if(title){title.dataset.original??=title.textContent;title.textContent=body.classList.contains('ps-simple')?(model?view:mode==='ceiling'?'Tavan planı':'Çatı planı'):title.dataset.original;}
  left.querySelectorAll('[data-cam]').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===scene)));
  $('psLevels').hidden=!(G.building?.levels?.length>1);
  $('psRoof').textContent=$('roofHide').textContent;
  $('psJoint').hidden=!(model&&G.opt.frameLines?.some(l=>l.gableOwner&&l.beam&&l.count>1));
  $('psBalcony').hidden=!model||!isPref();
 $('psSideBeams').hidden=!(model&&window.RoofEdgeEditor&&PrefabGable.plans(G.roofs.find(z=>z.id===RoofStudio.getSelected())||G.roofs[0]).length);
  $('psWalls').textContent=$('roofWallDetails').textContent;
  details.lastChild.textContent=$('roofHint').textContent;
  if(!model){overlay.replaceChildren();return;}
  const t=project(),sel=G.roofs.find(z=>z.id===RoofStudio.getSelected())||G.roofs[0];
  const whole=G.building&&window.BuildingStudio?.view.mode!=='level',spans=whole?G.building.spans:[];
  const levels=whole?G.building.levels.map((l,i)=>i===G.building.active?{s:G.segs,roofs:G.roofs}:l.plan):[{s:G.segs,roofs:G.roofs}];
  const segments=levels.flatMap(l=>l?.s||[]),roofs=levels.flatMap(l=>l?.roofs||[]),openEdges=segments.filter(s=>s.tip==='veranda').length;
  const slopes=[...new Set(roofs.map(r=>Number(r.pitch)).filter(Number.isFinite))].sort((a,b)=>a-b);
  const counts=[segments.length-openEdges,roofs.length,openEdges,slopes];
  const key=JSON.stringify([view,counts,spans,t,sel?.id,sel?.pitch,sel?.name,sel?.wallTop,G.segs.length,G.nodes.length,G.roofs.length,G.building?.levels?.length]);
  if(key!==last){
   last=key;
   const side=$('psSelection'),gable=t&&scene===1&&!(G.building?.levels?.length>1);
   const field=(label,value)=>'<div class="ps-pair">'+label+'<b>'+value+'</b></div>';
   side.innerHTML='<h3>'+view+'</h3><h2></h2>'+(gable?
    field('Duvar üstü','+'+fmt(t.base)+' cm')+field('Yatay gövde',fmt(t.span)+' cm')+field('Çatı eğimi','%'+fmt(t.pitch))+
    '<p>Alın kaplaması yatay gövdenin ucunda biter. Üst profil verandaya uzanır.</p><label><input type="checkbox" id="psDim" checked> Ölçüleri göster</label>':
    field('Duvar parçası',counts[0])+(openEdges?field('Veranda sınırı',openEdges):'')+field('Çatı bölümü',counts[1])+(slopes.length?field(slopes.length>1?'Çatı eğimleri':'Çatı eğimi',slopes.map(p=>'%'+fmt(p)).join(' · ')):'')+
    '<p>Pencere, kapı, cephe veya çatıya tıklayıp düzenleyin. Döndürmek için sürükleyin. Mesafe için Ölç’e basın.</p>')+
    (t?'<div class="ps-warn"><b>Ölçü teyidi</b><p>'+fmt(t.tail)+' cm yatay uzantı ön değerdir. Kesimden önce paftayla doğrulayın.</p></div>'+button('psBoard','Betopan hesabını gör'):'')+
    spans.map((a,i)=>field('Ara kat '+(i+1),BuildingCore.deckName(a)+' · '+fmt(a.deck*10)+' mm')+field('Taş yünü',a.insulation?fmt(a.insulation)+' cm':'Yok')+(a.exteriorStair?field('Sahanlık direği ve karkası',OutsideStair.section):'')).join('')+
    (spans.length?button('psSpanSettings','Ara kat ayarları'):'')+button('psReview','İmalat kontrolü');
   if($('psSpanSettings'))$('psSpanSettings').onclick=()=>BuildingStudio.open(1);
   side.querySelector('h2').textContent=gable?'Sağ alın':whole?'Tüm bina':G.building?.levels?.[G.building.active]?.name||'Aktif kat';
   if($('psDim'))$('psDim').onchange=dimensionOverlay;
   if($('psBoard'))$('psBoard').onclick=()=>DeskReview.open('board');
   $('psReview').onclick=()=>DeskReview.open('issues');
  }
  dimensionOverlay();
 }
 let queued=false;
 function schedule(){if(!queued){queued=true;requestAnimationFrame(()=>{queued=false;sync();});}}
 const obs=new MutationObserver(schedule);
 obs.observe(body,{attributes:true,attributeFilter:['data-single-view','class']});
 obs.observe($('projectTabs'),{childList:true});
 obs.observe($('roofHint'),{childList:true,subtree:true,characterData:true});
 obs.observe($('roofDialog'),{attributes:true,attributeFilter:['data-roof-task','open']});
 addEventListener('resize',schedule);
 addEventListener('click',schedule);
 $('psDocs').onclick=()=>{body.classList.toggle('ps-documents');resize();};
 $('psFocus').onclick=()=>{
  const ids=['commandProjectToggle','commandInspectorToggle'],now=ids.map(id=>$(id).getAttribute('aria-expanded')==='true');
  const hide=now.some(Boolean);
  if(hide)prevPanes=now;
  ids.forEach((id,i)=>{if(now[i]!==(!hide&&(prevPanes?.[i]??true)))$(id).click();});
  resize();
 };
 $('psPlans').onclick=()=>$('single-plan').click();
 $('psModel').onclick=()=>$('single-model').click();
 $('psMeasure').onclick=PSMeasure.open;
 $('psProduction').onclick=()=>DeskReview.open('rows');
 $('psChecks').onclick=()=>DeskReview.open('issues');
 toggle.onclick=()=>simple(!body.classList.contains('ps-simple'));
 for(const b of left.querySelectorAll('[data-cam]'))b.onclick=()=>camera(+b.dataset.cam);
 for(const [id,mode] of [['psLayers','layers'],['psFrames','frames'],['psAll','all']])$(id).onclick=()=>{
  PSMeasure.close();$('bMode').value=mode;$('bMode').dispatchEvent(new Event('change',{bubbles:true}));
 };
 $('psJoint').onclick=()=>{PSMeasure.close();ProjectReview.frameDetail();};
 $('psBalcony').onclick=()=>{PSMeasure.close();PanelTools.balcony()};
 $('psSideBeams').onclick=()=>{PSMeasure.close();RoofEdgeEditor.openReturns();};
 $('psRoof').onclick=()=>$('roofHide').click();$('psWalls').onclick=()=>$('roofWallDetails').click();
 for(const [id,cls,label] of [['psAdvanced','ps-edit','Çatı düzenleme'],['psSettings','ps-full','Tüm özellikler']])$(id).onclick=()=>{
  const expanded=body.classList.toggle(cls);$(id).textContent=label+(expanded?' ▾':' ▸');
  if(expanded)$(id).scrollIntoView({block:'start'});
 };
 window.PlanDesk={camera,schedule,project};
 let on=true;try{on=window.tabMemory.getItem('plan.studio.layout.294')!=='classic';}catch{}
 simple(on);
})();
