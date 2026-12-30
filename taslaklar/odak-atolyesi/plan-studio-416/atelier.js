/* One live Studio document, with a reversible shell and a transient screen palette. */
(function(){
 'use strict';
 const $=id=>document.getElementById(id),q=s=>document.querySelector(s),body=document.body,M=AtelierMap;
 const fmt=PSMeasure.fmt,esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
 const el=(tag,id,html='')=>{const e=document.createElement(tag);e.id=id;e.className='at';e.innerHTML=html;return e;};
 const icons={library:'M3 13H21V19H3ZM5 13V6Q5 4 7 4H17Q19 4 19 6V13M3 13V10H6V13M18 13V10H21V13M6 19V21M18 19V21',
 plan:'M3 3H21V21H3ZM3 11H8M12 3V11H17M14 16V21',model:'M3 7L12 2 21 7V17L12 22 3 17ZM3 7L12 12 21 7M12 12V22',prod:'M4 4H20V20H4ZM4 9H20M4 14H20M10 4V20',arrow:'M6 18L18 6M7 6H18V17',focus:'M3 9V4H8M16 4H21V9M3 15V20H8M16 20H21V15',plus:'M5 12H19M12 5V19',minus:'M5 12H19',fit:'M3 3H8M3 3V8M21 3H16M21 3V8M3 21V16M3 21H8M21 21V16M21 21H16M8 8H16V16H8Z',eye:'M2 12Q12 -2 22 12Q12 26 2 12ZM9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0',hide:'M3 3L21 21M3 9L2 12Q8 21 16 18M8 6Q16 3 22 12L19 16',select:'M4 3L20 11 13 13 10 20Z M13 13L20 20',pan:'M8 12V5Q10 1 12 5V11M12 11V4Q14 1 16 5V12M16 11V7Q18 4 20 7V15Q19 22 13 22Q9 22 6 17L3 12Q2 9 5 10L8 13',measure:'M3 16L16 3 21 8 8 21ZM7 12L10 15M11 8L14 11M15 4L18 7',wall:'M4 4H20V20H4ZM4 16L16 4M4 10L10 4M9 20L20 9M15 20L20 15',opening:'M4 3H20V21H4Z M12 3V21M4 11H20',joint:'M5 4V20M19 4V20M5 12H19M2 4H8M2 20H8M16 4H22M16 20H22',close:'M6 6L18 18M18 6L6 18',room:'M3 8L12 2 21 8V21H3ZM8 21V13H16V21',bolt:'M14 2L4 14H11L10 22 20 9H13Z',grid:'M4 4H20V20H4ZM4 12H20M12 4V20',layers:'M2 8L12 3 22 8 12 13ZM2 12L12 17 22 12M2 16L12 21 22 16',next:'M5 12H19M13 6L19 12 13 18',back:'M19 12H5M11 6L5 12 11 18'};
const ic=k=>'<svg class="i" aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[k]+'"/></svg>';
 Object.assign(icons,{
  menu:'M4 6H20M4 12H20M4 18H20',door:'M4 21H20M6 20V3H18V20M14 12H16',
  search:'M16 16L21 21M18 10.5A7.5 7.5 0 1 1 3 10.5A7.5 7.5 0 1 1 18 10.5Z',
  print:'M6 8V3H18V8M6 17H3V8H21V17H18M6 13H18V21H6ZM17 10.5H18',
  more:'M4 12h1m6 0h1m6 0h1',check:'M4 5H20V21H4ZM8 12L11 15L16 9',
  save:'M4 3H16L21 8V21H4ZM8 3V10H16V3M8 21V15H16V21',undo:'M9 5L3 11L9 16M3 11H15Q21 11 20 19',redo:'M15 5L21 11L15 16M21 11H9Q3 11 4 19',
  roof:'M2 12L12 4L22 12M5 11V20H19V11M2 16H22',film:'M4 4H20V18H4ZM10 8L15 11L10 14ZM12 18V21M8 21H16',
  build:'M3 6L9 3 16 6 21 3V18L16 21 9 18 3 21ZM9 3V18M16 6V21',gear:'M3 6H7M11 6H21M3 17H13M17 17H21M7 3H11V9H7ZM13 14H17V20H13Z'
 });
 const button=(k,label,ico='',title='')=>'<button type="button" data-at="'+esc(k)+'"'+(title?' title="'+esc(title)+'" aria-label="'+esc(title)+'"':'')+'>'+(ico?ic(ico):'')+(label?'<span>'+esc(label)+'</span>':'')+'</button>';
 const pair=(a,b)=>'<div class="at-pair"><span>'+esc(a)+'</span><b>'+esc(b)+'</b></div>';
 const tap=id=>$(id)?.click(),enabled=()=>body.classList.contains('ps-simple')&&body.classList.contains('at-light');
 const header=q('.app-header'),nav=q('.workspace-bar'),left=$('projectSidebar'),right=q('.inspector'),wrap=$('cwrap');
 const menu=el('div','atMenu',button('files','','menu','Katlar, planlar ve görünüm'));header.prepend(menu);
 const modes=el('nav','atModes',button('plan','Plan','plan')+button('model','3D','model')+button('list','İmalat','prod')+button('install','Montaj','build')+button('tour','Sunum','film'));
 modes.setAttribute('aria-label','Tasarım, imalat, montaj ve sunum');header.append(modes);
 const tech=el('button','technicalStart',ic('gear')+'<span class="wide-label">Teknik özellikler</span><span class="compact-label">Teknik</span><b hidden></b>');
 tech.type='button';tech.title='Teknik özellikler';tech.setAttribute('aria-haspopup','dialog');
 tech.onclick=()=>CustomerSpecs.launch();header.insertBefore(tech,modes);
 const actions=el('div','atActions',button('search','','search','Komut bul · Ctrl K')+button('focus','','focus','Yan panelleri aç veya kapat')+button('outputs','Çıktı','print')+button('save','Takımı kaydet','save','Tüm projeleri tek HTML dosyasına kaydet · Ctrl S'));
 header.append(actions);
 const sidebar=el('section','atNavigation','<div class="at-heading">Görünümler'+button('levels','','plus','Kat ekle ve katları yönet')+'</div><div id="atFloors"></div>'+
  button('foundation','Su basmanı · Zemin betonu','layers')+button('roof','Çatı planı','roof')+button('ceiling','Tavan planı','grid')+
  '<div class="at-heading">Katmanlar'+button('filters','','gear','Tüm görünüm ayarları')+'</div><div id="atLayers"></div>'+
  '<div class="at-heading">Proje</div><div id="atCounts"></div>'+button('job','Proje seçenekleri','build')+(window.PanelProduction?button('pano','Pano, pencere alt kotu ve kapı tedariki','build'):'')+button('control','İmalat kontrolü','check'));
 left.prepend(sidebar);
 const layers=[['outerDims','Ölçüler','#8c9fae'],['rooms','Mahal isimleri','#2c4653'],['panos','Pano detayları','#449b86'],['tints','Mahal renkleri','#94c9bd'],['openings','Açıklık ölçüleri','#8aabc9'],['trusses','Makas aksları','#df993f'],['grid','Nokta ızgarası','#b2c8d4']];
 $('atLayers').innerHTML=layers.map(([id,label,color])=>'<button data-at="layer:'+id+'"><i style="background:'+color+'"></i>'+label+'<span></span></button>').join('');
 let roomCounts=null;
 const clean=()=>G.viewFilters?.atelierClean??true, panelDetail=()=>G.viewFilters?.atelierPanos??true,tints=()=>G.viewFilters?.atelierTints??true;
 const startViews=new Map(),levelKey=()=>G.building?.levels?.[G.building.active]?.id??'base';
 function rememberView(){
   const id=levelKey();
   if(!startViews.has(id))startViews.set(id,{filters:G.viewFilters?{...G.viewFilters}:null,panels:G.pnlEtiket,trusses:G.makasGoster,dim:G.olcuModu,ends:$('paShowEnds')?.checked});
 }
 function restoreView(){
   const v=startViews.get(levelKey());if(!v)return;
   Studio.edit(()=>{G.viewFilters=v.filters?{...v.filters}:null;G.pnlEtiket=v.panels;G.makasGoster=v.trusses;G.olcuModu=v.dim;});
   const ends=$('paShowEnds');if(ends&&ends.checked!==v.ends){ends.checked=!!v.ends;ends.dispatchEvent(new Event('change'))}draw();
 }
 document.addEventListener('change',e=>{if(enabled()&&e.target.closest('[data-view-preset],[data-view-filter]'))rememberView()},true);

 const legend=el('details','atPanelKey');
 legend.innerHTML='<summary>Pano ve metal işaretleri</summary><div>'+
  [['T','Tam'],['Y','Yarım'],['Ö','Özel'],['P','Açıklıklı']].map(([id,label])=>{
    const [fill,edge]=PF_PLAN_INK[id];
    return '<span><i style="background:'+fill+';border-color:'+edge+'"></i>'+label+'</span>';
  }).join('')+[['H','H','M3 3H17M10 3V15M3 15H17'],['kose','Köşe','M4 3H16V15H4Z'],['H3','Üçlü H','M3 2H17M10 2V11M3 11H17M5 11V17M15 11V17'],['X','Dörtlü H','M3 6H17M10 6V12M3 12H17M5 6V1M15 6V1M5 12V17M15 12V17'],['U','Çektirme U','M4 4V15H16V4']].map(([id,label,d])=>'<span><svg aria-hidden="true" viewBox="0 0 20 18"><path stroke="'+PF_METAL_INK[id]+'" stroke-width="2.3" fill="none" d="'+d+'"/></svg>'+label+'</span>').join('')+
  '</div><p>Pano adetlerini görmek için odayı seçin.</p>';
 $('atLayers').after(legend);
 window.PanoAxes?.mount($('atLayers'));
 const dock=el('div','atDock',button('select','Seç','select','Seç · Esc')+button('pan','Kaydır','pan')+button('measure','Ölç','measure','Pano, köşe, aks veya net aralık ölç')+
  '<i></i>'+button('duvar','Duvar','wall','Duvar çiz · D')+button('kapi','Kapı','door','Kapı yerleştir · K')+button('pencere','Pencere','opening','Pencere yerleştir · P')+
  '<i></i>'+button('library','Tefriş','library','Tefriş kütüphanesi')+button('tools','Şerit','more','Komut şeridini aç veya kapat'));
 wrap.after(dock);
 const history=el('div','atHistory',button('undo','','undo','Geri al')+button('redo','','redo','Yinele')+button('preset','Sade plan','layers')+button('plans','Planlar','plan','Kat ve plan seç'));wrap.append(history);
 const link=el('section','atLink');$('propertiesPane').prepend(link);
 const empty=el('section','atIntro');$('propertiesPane').append(empty);
 const card=el('section','atIndex','<div class="at-heading"><strong></strong>'+button('plan','','close','Plana dön')+'</div><div id="atRow"></div>'+
  '<div class="at-filters"><input type="search" id="atSearch" placeholder="Parça ara" title="Ad, ölçü veya kaynak kimliği ile ara" aria-label="Malzeme ara"><select id="atGroup" aria-label="Malzeme grubu"></select></div>'+
  '<div id="atTotal"></div><small id="atSharedCount" hidden></small><div id="atItems"></div><div class="at-bottom">'+button('allRows','Tüm liste','prod')+button('factoryMenu','İmalat işlemleri','more')+'</div>');
 right.append(card);
 const bubble=el('div','atPopup');bubble.setAttribute('popover','auto');body.append(bubble);
 const overlay=document.createElementNS('http://www.w3.org/2000/svg','svg');overlay.id='atMarks';wrap.append(overlay);
 const story=el('div','atStory');$('roofStage').append(story);
 const quick=el('div','atQuick',button('measure','Ölç','measure')+button('control','İmalat kontrolü','check')+button('views','Planlar','layers'));
 q('.roof-head').prepend(quick);
 let pan=false,drag=null,mode='',group='',term='',data=null,entry=null,signature='',selection='',floorKey='',itemsKey='',paintKey='',queued=false;
 const lit={...TH_PAPER,export:false,atelier:true,room:'#f9f6ef',roomSel:'#d9edff',wetRoom:'#e4f1f5',verandaRoom:'#f5efe6',wall:'#2e414b',verandaWall:'#718995',roomName:'#182f40',roomTip:'#526b7b',roomArea:'#3f6276',door:'#536f7d',win:'#456879',winFill:'#deeff7',opening:'#fbfcfd',pnlGap:'#a8bebb',makas:'#b45c0e',presentation:{...PlanPresentation.palettes.architectural,ink:'#304853',shadow:false},tints:{salon:'#edf5f0',hol:'#fafbfb',giris:'#fafbfb',mutfak:'#f5f3eb',salon_mutfak:'#edf5f0'}};
 const dim={...DIM_PAPER,txt:'#3d5d71',txtTot:'#244354',tick:'#78919f',sel:'#1169df',halo:'#f8fafb'};
 function currentLayers(){
  const v=ViewFilters.current();
  if(clean())Object.assign(v,{innerDims:false,chains:false,panelNumbers:false,panelColors:false,trusses:false,architecturalDims:true});
  return v;
 }
 function screen(){
  if(!enabled()||TH.export||ctx.canvas!==cv)return;
  const old={TH,DIM,filters:G.viewFilters,numbers:G.pnlEtiket,trusses:G.makasGoster};
  TH=tints()?lit:{...lit,room:'#fff',wetRoom:'#fff',verandaRoom:'#fff',tints:null};DIM=dim;
  if(clean()){
   G.viewFilters={...G.viewFilters,innerDims:false,chains:false,panelColors:false,architecturalDims:true};
   G.pnlEtiket=false;G.makasGoster=false;
  }
  roomCounts=null;
  if(isPref()&&panelDetail()){
   const panelPlan=pfAnaliz();
   roomCounts=pfRoomPanels(panelPlan,G.rooms);
   TH={...TH,panelPlan};
  }
  return ()=>{TH=old.TH;DIM=old.DIM;G.viewFilters=old.filters;G.pnlEtiket=old.numbers;G.makasGoster=old.trusses;};
 }
 function background(w,h,step){
  ctx.save();ctx.fillStyle='#f6f8fa';ctx.fillRect(0,0,w,h);
  if(planVisible('grid')){
   ctx.fillStyle='#bbced9';
   for(let x=(G.pan.x%step+step)%step;x<w;x+=step)for(let y=(G.pan.y%step+step)%step;y<h;y+=step)ctx.fillRect(x-.85,y-.85,1.7,1.7);
  }
  ctx.restore();
 }
 const docKey=()=>JSON.stringify([G.building?.active,G.nodes.map(n=>[n.id,n.x,n.y]),G.segs,G.elemanlar,G.rooms,G.fixtures,G.opt,G.paint3D,G.roofs,G.roofMaterials,G.trussOverrides,G.loading,G.catiYon,G.building,G.foundation,G.rainDrainage]);
 function materials(){
  const key=docKey();
  if(data&&signature===key)return data;
  const raw=LoadingList.calculate().rows;
  const multi=G.building?.levels?.length>1;
  const balconies=new Map();
  if(window.BalconyWall&&isPref())for(const seg of BalconyWall.segments()){
   const layout=BalconyWall.layout(seg);
   if(layout)balconies.set(seg.id,{height:layout.height,code:seg.bay?.code});
  }
  data=M.index(G,raw,multi?BuildingStudio.report().rows:null,balconies);
  window.RoofMount?.number(data.rows);
  signature=key;itemsKey='';paintKey='';return data;
 }
 const at=(key,root=document)=>root.querySelector('[data-at="'+key+'"]');
 function pressed(key,yes){const e=at(key);if(e&&e.getAttribute('aria-pressed')!==String(yes))e.setAttribute('aria-pressed',String(yes));}
 function showMenu(content,anchor){
  bubble.innerHTML=content;bubble.showPopover();
  const r=anchor.getBoundingClientRect(),w=bubble.offsetWidth,h=bubble.offsetHeight;
  bubble.style.left=Math.max(5,Math.min(innerWidth-w-6,r.left))+'px';bubble.style.top=Math.max(4,r.bottom+h+8>innerHeight?r.top-h-5:r.bottom+6)+'px';
 }
 function projectLevels(){
  const levels=G.building?.levels||[{name:$('single-plan').textContent||'Zemin kat'}],on=G.building?.active||0;
  const key=JSON.stringify([levels.map(l=>l.name),on]);
  if(key!==floorKey){floorKey=key;$('atFloors').innerHTML=levels.map((l,i)=>button('floor:'+i,l.name,'plan')).join('');}
  levels.forEach((l,i)=>pressed('floor:'+i,i===on&&!mode));
 }
 function plan(){if(PSMeasure.current()!=='plan')tap('single-plan');}
 function panels(){if(body.classList.contains('command-inspector-closed'))tap('commandInspectorToggle');}
 function setMode(next){
  PSMeasure.close();cancelPan();
  if(!!mode!==!!next)resizeUI();
  mode=next;body.classList.toggle('at-index',!!mode);entry=null;itemsKey='';paintKey='';overlay.replaceChildren();
  if(next){panels();plan();if(G.tool!=='sec')setTool('sec');}
  schedule();
 }
 function openList(next='list',category='',preferred,query='',source){
  const modelId=window.ModelInspector?.openingId;
  origin=source!==undefined?source:modelId!=null?M.origin(G,'eleman',modelId):mode?origin:planOrigin();
  if(!category&&!query&&entry&&mode!==next&&(next!=='install'||entry.marks.length))preferred??=entry.key;
  setMode(next);group=category;term=query;$('atSearch').value=term;
  signature='';data=null;
  try{
   const d=materials();
   const target=preferred||(!category&&!query&&origin&&M.primary(d.rows.filter(x=>M.linked(x,origin)),origin.type,origin.id)?.key);
   loadList(target);
  }catch(e){failed(e);}
 }
 function failed(e){
  setMode('');Studio.toast('Malzeme listesi açılamadı. İmalat kontrolünü inceleyin.');console.warn(e);DeskReview.open('issues');
 }
 const val=x=>Number.isFinite(x)?fmt(x):'—';
 const coord=p=>PlanOffset.label(p);
 function loadList(key){
  const host=$('atItems'),sel=$('atGroup'),d=materials();
  const shown=mode==='install'?d.rows.filter(o=>!o.r.inPanel):d.rows;
  const categories=[...new Set(shown.map(o=>o.group))];
  if(group&&!categories.includes(group))categories.push(group);
  const options='<option value="">Tüm gruplar</option>'+categories.map(g=>'<option>'+esc(g)+'</option>').join('');
  if(sel.dataset.atOptions!==options){sel.innerHTML=options;sel.dataset.atOptions=options;}
  sel.value=group;
  const terms=M.norm(term).split(/\s+/).filter(Boolean);
  const visible=shown.filter(o=>(!group||o.group===group)&&terms.every(t=>o.search.includes(t))&&(mode!=='install'||o.marks.length||['Saha işi','Alıcı'].includes(o.r.group)));
  const k=JSON.stringify([mode,term,group]);
  const install=mode==='install';
  let bar=$('atWork');
  if(!bar){bar=el('div','atWork');$('atRow').before(bar);}
  const roof=!!(G.roofs.length||G.building?.levels?.some(l=>l.plan?.roofs?.length));
  const buttons=install?button('joints','Birleşimler','joint','Metal birleşimler')+(roof?button('roofDocs','Çatı paftaları','roof'):''):
    button('job','Proje seçenekleri','gear')+button('unitPrices','Birim fiyatlar')+button('siteSheet','Beton paftası','print','Su basmanı · İmalat paftası');
  if(bar.dataset.tools!==buttons){bar.innerHTML=buttons;bar.dataset.tools=buttons;}
    if(itemsKey!==k){
   itemsKey=k;
   if(window.ProjectReview&&!$('atAnimate')){
    const b=el('button','atAnimate','3D montajı izle');b.type='button';b.dataset.at='review';
    card.querySelector('.at-heading strong').after(b);
   }
   if($('atAnimate'))$('atAnimate').hidden=mode!=='install';
   card.querySelector('strong').textContent=mode==='install'?'Montaj':'İmalat hazırlığı';
   $('atTotal').textContent=levelName()+' · '+visible.length+(mode==='install'?' montaj satırı':' satır');
   const shared=visible.filter(o=>Number.isInteger(o.r.span)).length;
   $('atSharedCount').hidden=!shared;
   $('atSharedCount').textContent=shared?shared+' ortak ara kat satırı dahil. Bina toplamında bir kez sayılır.':'';
   host.innerHTML=visible.map(o=>renderItem(o,d.rows.indexOf(o))).join('');
   host.scrollTop=0;
  }
  const selected=visible.find(o=>o.key===key)||visible[0]||null;
  choose(selected);
  const b=host.querySelector('[aria-pressed=true]');if(b)host.scrollTop=Math.max(0,b.offsetTop-host.clientHeight/3);
 }
 let origin=null;
 function levelName(){return G.building?.levels?.[G.building.active]?.name||$('single-plan').textContent||'Zemin kat';}
 function planOrigin(){
  return G.seciliTip==='seg'&&G.selSegs?.length>1?null:M.origin(G,G.seciliTip,G.secili?.id);
 }
 function relatedLinks(id,canInstall=true){
  const label=levelName()+' · '+id;
  return '<div class="at-source"><strong>'+esc(label)+'</strong><div>'+
   button('related','İmalat','prod')+(canInstall?button('relatedInstall','Montaj','build'):'')+'</div></div>';
 }
 function quantities(r){
  return M.amount(r,r.sources?LoadingCore.shipment(r):{base:r.net,spare:r.spare},fmt);
 }
 function renderItem(o,i){
  const amount=quantities(o.r),n=o.marks.length;
  return '<button data-row="'+i+'"><span>'+esc((o.r.partCode?o.r.partCode+' · ':'')+o.r.name)+'<small>'+(Number.isInteger(o.r.span)?'Ortak ara kat · ':'')+esc(o.r.size)+'</small></span>'+
   '<b class="'+(amount.notice?'at-pending':'')+'">'+esc(amount.tag)+'<small>'+(n?n+' konum':'Konum yok')+'</small></b></button>';
 }
 function choose(o){
  entry=o;paintKey='';const section=$('atRow');
  for(const b of $('atItems').children)b.setAttribute('aria-pressed',String(data.rows[b.dataset.row]===o));
  if(!o){section.innerHTML='<p>Bu filtrede kayıt yok.</p>'+button('reset','Filtreyi temizle');overlay.replaceChildren();return;}
  const {r,marks}=o,amount=quantities(r),selected=M.linked(o,origin);
  const focus=selected?marks.findIndex(m=>M.sourceMatches(m.source,origin.type,origin.id)):-1;
  const note=[r.status||r.msg,r.warning||r.preparation?.warning,r.reason].filter(Boolean)
   .filter((v,i,a)=>!a.some((other,j)=>i!==j&&other.includes(v)&&(other!==v||j<i))).join(' · ');
  const linked=selected?data.rows.filter(x=>M.linked(x,origin)&&(mode!=='install'||!x.r.inPanel&&x.marks.length)):[];
  const related=linked.length>1?'<select id="atRelated" aria-label="Seçime bağlı malzemeler">'+linked.map(x=>'<option value="'+data.rows.indexOf(x)+'"'+(x===o?' selected':'')+'>'+esc(x.r.name+' · '+x.r.size)+'</option>').join('')+'</select>':'';
  const locate=(m,i)=>button('locate:'+i,M.code(m,i)+' · '+(m.openingId!=null?'Planda seç · '+(M.code(m,i)===m.openingId?'':m.openingId+' · '):m.label?m.label+' · ':'')+coord(m.p),'focus');
  const source=selected?'<div class="at-reference">Seçim · '+esc(origin.id)+(focus>=0&&M.code(marks[focus],focus)!==origin.id?' · '+esc(M.code(marks[focus],focus)):'')+
   (focus>=0?button('locate:'+focus,marks[focus].openingId!=null?'Planda seç':'Odaklan','focus'):'')+'</div>'+related:'';
  section.innerHTML=source+'<h2>'+esc((r.partCode?r.partCode+' · ':'')+r.name)+'</h2><p>'+esc(r.size)+'</p>'+
   '<div class="at-totals"><span>Plan<b>'+(marks.length?marks.length+' konum':'Konum yok')+'</b></span>'+
   (r.inPanel?'<span>Fabrika<b>'+esc(amount.calculated)+'</b></span>':'')+
   (amount.stock?'<span>Stok<b>'+esc(amount.stock)+'</b></span>':'')+
   '<span class="'+(amount.notice?'at-pending':'')+'">Taslak sevk<b>'+esc(amount.total)+'</b></span></div>'+
   (amount.notice?'<div class="at-caution">'+esc(amount.notice)+'</div>':'')+
   (amount.stock?'<div class="at-caution">Stok hesabında testere payı yok.</div>':'')+
   (mode==='install'&&marks.length?'<div class="at-flex">'+button('sheet',marks.some(m=>m.roofCode)?'Konum listesi':'Pafta','print')+(tourable()?button('step3d','3D konum','model'):'')+'</div>':'')+
   '<details><summary>Hesap ve konumlar</summary>'+pair('Hesaplanan',amount.calculated)+pair('Yedek',amount.spare)+
   '<p>'+esc(note||'Miktarı yükleme listesinde doğrulayın.')+'</p>'+
   (marks.length?'<p>Sol ve üst akstan</p>':'')+marks.map(locate).join('')+'</details>';
  const select=$('atRelated');
  if(select)select.onchange=()=>{const next=data.rows[+select.value];if(!M.linked(next,origin))return;group=term=$('atSearch').value='';loadList(next.key);};
  section.scrollTop=0;paint();
 }
 function tourable(){return entry?.marks.length&&entry.marks.every(m=>m.kind!=='source'&&(!m.balcony||Number.isFinite(m.p.topCm)));}
 function paint(){
  if(!entry||!mode||PSMeasure.current()!=='plan'||!enabled()){if(overlay.childElementCount){overlay.replaceChildren();paintKey='';}return;}
  const w=cv.clientWidth,h=cv.clientHeight,k=[w,h,sc(),G.pan.x,G.pan.y,mode].join();
  if(paintKey===k)return;paintKey=k;
  overlay.innerHTML=markers(entry.marks,p=>toCv(p.x,p.y),w,h,mode==='install',origin);
 }
 function markers(marks,project,w,h,numbered,source){
  const radius=marks.some(m=>m.roofCode||m.openingId!=null)?16:10,spots=M.place(marks,project,w,h,radius);
  return spots.map((s,i)=>{
   if(!s)return '';
   const {x,y,a,b}=s,m=marks[i],p=m.a&&project(m.a),v=m.b&&project(m.b);
   const line=M.xy(p)&&M.xy(v)?'<path d="M'+p.x+' '+p.y+'L'+v.x+' '+v.y+'" stroke="#1468d9" stroke-width="5" stroke-linecap="round" opacity=".85"/>':'';
   const active=source&&source.floor===(G.building?.levels?.[G.building.active]?.id??null)&&M.sourceMatches(m.source||{},source.type,source.id);
   const ink=active?'#bc480c':'#1264d4';
   return '<g data-current="'+(active?'yes':'no')+'">'+line.replace('#1468d9',ink)+'<g stroke="white" stroke-width="1.5" fill="'+ink+'">'+(numbered?'<path d="M'+x+' '+y+'L'+a+' '+b+'" stroke="'+ink+'" stroke-width="2"/><circle cx="'+a+'" cy="'+b+'" r="'+radius+'"/><text x="'+a+'" y="'+(b+3.5)+'" fill="white" text-anchor="middle" stroke="none" font-size="11" font-weight="600">'+esc(M.code(m,i))+'</text>':'')+'<circle cx="'+x+'" cy="'+y+'" r="'+(numbered?3.5:5.5)+'"/></g></g>';
  }).join('');
 }
 function locate(i){
  const m=entry?.marks[i];if(!m)return;
  if(m.openingId!=null){
   const item=G.elemanlar.find(e=>e.id===m.openingId);
   if(!item||entry.floor!==M.origin(G,'eleman',item.id).floor){Studio.toast('Kaynak değişti. Listeden tekrar seçin.');return;}
   setMode('');G.secili=item;G.seciliTip='eleman';G.selSegs=[];G.selPanels=[];G.panelAnchor=null;G.seciliDimRow=null;
   Studio.tab('properties');updateSidebar();
  }
  G.pan={x:cv.clientWidth/2-sc()*m.p.x,y:cv.clientHeight/2-sc()*m.p.y};draw();
 }
 $('atItems').onclick=e=>{const b=e.target.closest('[data-row]');if(b)choose(data.rows[b.dataset.row]);};
 $('atSearch').oninput=e=>{term=e.target.value;loadList(entry?.key);};
 $('atGroup').onchange=e=>{group=e.target.value;loadList(entry?.key);};
 function properties(){
  const item=G.secili,type=G.seciliTip;
  if(type==='room'&&item&&G.tool==='sec'&&roomCounts?.has(item.id)){
   const c=roomCounts.get(item.id),title=roomLabel(item);
   const key=JSON.stringify(['room',item.id,title,c]);
   if(selection!==key){
    selection=key;link.innerHTML='<h2>'+esc(title)+'</h2><p>Oda çevresindeki panolar</p>'+
     [['T','Tam'],['Y','Yarım'],['Ö','Özel'],['K','Kapılı'],['P','Pencereli']].map(([id,n])=>pair(n,c[id])).join('')+
     '<p class="at-note">Ortak duvar iki odada da görünür. İmalat listesinde bir kez sayılır.</p>';
   }
   link.hidden=false;empty.hidden=true;return;
  }
  const eligible=!!item&&['eleman','seg','node'].includes(type)&&G.tool==='sec'&&!G.drawing;
  link.hidden=!eligible;empty.hidden=!!item||G.tool!=='sec'||$('selectionEmpty').hidden;
  if(!eligible){selection='';return;}
  if(G.dragging||G.wallDrag||G.dragEleman)return;
  const k=JSON.stringify([type,item.id,docKey(),G.selSegs]);if(selection===k)return;selection=k;
  let d;
  try{d=materials();}catch{link.hidden=true;selection='';return;}
  const list=d.rows.filter(x=>M.matches(x,type,item.id)),best=M.primary(list,type,item.id);
  const el=d.geo.openings.get(item.id),s=d.geo.walls.get(item.segId||item.id),a=s&&d.geo.nodes.get(s.n1),b=s&&d.geo.nodes.get(s.n2);
  const walls=G.segs.filter(s=>G.selSegs?.includes(s.id)),many=type==='seg'&&walls.length>1;
  const thickness=many?[...new Set(walls.map(w=>w.k))]:[s?.k];
  const title=many?walls.length+' duvar parçası':type==='node'?'Birleşim':type==='seg'?(item.tip==='veranda'?'Veranda':'Duvar'):el?(item.service?'Servis boşluğu':el.o.tip_==='kapi'?'Kapı':'Pencere')+' · '+fmt(item.en)+'/'+fmt(item.yuk):'Açıklık';
  const span=type==='seg'&&!many&&window.pfOnePanelRun?.(item);
  const endpoints=el||(span?{a:getNode(span.nodes[0].nid),b:getNode(span.nodes.at(-1).nid)}:{a,b});
  link.innerHTML='<h2>'+esc(title)+'</h2>'+
   (best&&!many?relatedLinks(item.id,!!best.marks.length):'')+
   (type==='eleman'&&best?'<p>'+esc(best.r.name)+'</p>':'')+
   (type==='node'?pair('Duvar aksından',coord(item)):'')+
   (many?'':M.xy(endpoints.a)&&M.xy(endpoints.b)?
    pair('Başlangıç · cm',coord(endpoints.a))+pair('Bitiş · cm',coord(endpoints.b))+
    (el?pair('Aks uçlarına · cm',fmt(el.start)+' / '+fmt(el.end)):pair('Aks boyu',fmt(span?span.L:Math.hypot(b.x-a.x,b.y-a.y))+' cm')):'')+
   (s?pair('Kalınlık',thickness.length===1?fmt(s.k)+' cm':'Farklı · '+thickness.map(fmt).join(' / ')+' cm'):'')+
   (type==='eleman'&&item.tip_==='pencere'&&!item.service&&isPref()?button('centerWindow','Oda duvarında ortala','measure'):'')+
   (type==='eleman'&&item.tip_==='pencere'?button('jobWindow','Servis / ferforje','build'):'')+
   (type==='seg'&&!many&&item.tip==='veranda'&&isPref()?button('balcony','Balkon duvarı'+(item.balcony?' · '+fmt(item.balcony.heightCm)+' cm':''),'build'):'')+
   (type==='eleman'&&window.PanelProduction?button('pano','Pano, pencere alt kotu ve kapı tedariki','build'):'')+

   (type==='eleman'?'<small>Açıklık ölçüsü · Kasa ve kesimi siparişten doğrulayın.</small>':'');
  if(type==='eleman'&&!item.service)OpeningEdit.mount(link,item,'plan');
  q('.inspector-scroll').scrollTop=0;
 }
 function tally(){
  const nums=[G.segs.filter(s=>s.tip!=='veranda').length,...['pencere','kapi'].map(k=>G.elemanlar.filter(e=>e.tip_===k&&!e.service).length),G.elemanlar.filter(e=>e.service).length];
  const key=nums.join();if($('atCounts').dataset.key===key)return;
  $('atCounts').dataset.key=key;
  $('atCounts').innerHTML=['Duvar parçası','Pencere','Kapı',...(nums[3]?['Servis boşluğu']:[])].map((n,i)=>'<div>'+ic(['wall','opening','door','opening'][i])+n+'<b>'+nums[i]+'</b></div>').join('');
 }
 function sync(){
  queued=false;if(!enabled())return;
  const v=PSMeasure.current();
  if(v!=='plan'&&mode){mode='';entry=null;body.classList.remove('at-index');overlay.replaceChildren();}
  const current=v==='3d'?(story.hidden?'model':window.AtelierTour?.clientOpen()?'tour':'install'):mode||'plan';
  tech.hidden=!!window.AtelierTour?.clientOpen()||!!window.AtelierTour?.positionOpen();
  for(const b of modes.children)b.setAttribute('aria-pressed',String(b.dataset.at===current));
  if(v!=='plan')return;
  if(mode&&G.tool!=='sec')setMode('');
  if(!G.drawing||!G.drawPreviewPt||!['veranda','duvar'].includes(G.tool))live.hidden=true;
  projectLevels();tally();
  const settings=currentLayers();
  for(const [id] of layers){
   const on=id==='panos'?panelDetail():id==='tints'?tints():!!settings[id],b=at('layer:'+id);
   if(id==='panos'){b.hidden=!isPref();legend.hidden=!isPref()||!on;}
   if(b.getAttribute('aria-pressed')!==String(on)){b.setAttribute('aria-pressed',String(on));b.lastChild.innerHTML=ic(on?'eye':'hide');}
  }
  at('preset').lastChild.textContent=clean()?'Sade plan':$('quickViewPreset').selectedOptions[0]?.textContent||'Kayıtlı plan';
  for(const id of ['undo','redo'])at(id).disabled=$(id+'Btn').disabled;
  const tool=pan?'pan':$('psMeter')?'measure':G.tool==='sec'?'select':G.tool;
  const ribbon=at('tools',dock),caption=body.classList.contains('at-tools')?'Şeridi gizle':'Şeridi göster';
  if(ribbon.lastChild.textContent!==caption)ribbon.lastChild.textContent=caption;
  const select=at('select',dock),action=mode?'Plana dön':'Seç';
  if(select.lastChild.textContent!==action){
   select.lastChild.textContent=action;select.title=select.ariaLabel=action+' · Esc';
  }
  for(const b of dock.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.at==='tools'?body.classList.contains('at-tools'):b.dataset.at===tool));
  body.classList.toggle('at-drawing',G.tool!=='sec');
  if(mode){
   try{if(materials().rows&&!itemsKey)loadList(entry?.key);paint();}catch(e){failed(e);}
  }else properties();
 }
 function schedule(){if(!queued){queued=true;requestAnimationFrame(sync);}}
 function cancelPan(){pan=false;drag=null;wrap.classList.remove('at-pan');}
 for(const event of ['pointerdown','pointermove','pointerup','pointercancel','mousedown','mousemove','mouseup','click']){
  wrap.addEventListener(event,e=>{
   if(!pan||e.target!==cv)return;
   e.preventDefault();e.stopImmediatePropagation();
   if(event==='pointerdown'){drag={x:e.clientX,y:e.clientY,...{px:G.pan.x,py:G.pan.y}};cv.setPointerCapture(e.pointerId);}
   if(event==='pointermove'&&drag){G.pan={x:drag.px+e.clientX-drag.x,y:drag.py+e.clientY-drag.y};draw();}
   if(event==='pointerup'||event==='pointercancel')drag=null;
  },true);
 }
 function resizeUI(){requestAnimationFrame(()=>{dispatchEvent(new Event('resize'));draw();});}
 function theme(on){
  body.classList.toggle('at-light',on);if(on)body.classList.add('at-tools');
  if(!on){setMode('');body.classList.remove('at-tools');window.AtelierTour?.stop();}
  resizeUI();
 }
 const hiddenDimensions=new WeakMap();
 function layer(id){
  rememberView();
  if(id==='panos'||id==='tints'){
   const k=id==='panos'?'atelierPanos':'atelierTints';
   Studio.edit(()=>{G.viewFilters={...G.viewFilters,[k]:!(G.viewFilters?.[k]??true)}});draw();return;
  }
  const v=currentLayers(),on=!v[id];
  if(id==='outerDims'){
   const saved=hiddenDimensions.get(G.viewFilters);
   if(on)Object.assign(v,saved||{outerDims:true,architecturalDims:true});
   else{
    const {outerDims,architecturalDims,chains,innerDims}=v;
    Object.assign(v,{outerDims:false,architecturalDims:false,chains:false,innerDims:false});
    ViewFilters.set(v);hiddenDimensions.set(G.viewFilters,{outerDims,architecturalDims,chains,innerDims});draw();return;
   }
  }else v[id]=on;
  ViewFilters.set(v);draw();
 }
 function perform(id,anchor){
  const [cmd,arg]=id.split(':');
  if(cmd!=='pan')cancelPan();
  if(!['undo','redo','fit','zoom','preset'].includes(cmd))window.PostDraw?.close();
  const map={save:'planKaydet()',new:'yeniPlan()',backup:'Studio.showBackups()'};
  const forward={open:'fi',undo:'undoBtn',redo:'redoBtn',docs:'psDocs',levels:'bOpen',search:'commandFind',focus:'psFocus',left:'commandProjectToggle',right:'commandInspectorToggle',foundation:'single-foundation',roof:'single-roof',ceiling:'single-ceiling',model:'psModel',measure:'psMeasure',control:'psChecks',allRows:'psProduction',example:'singleExample',bill:'single-bill',loading:'loadingOpen',outputs:'single-export',reference:'referenceToggle'};
  if(cmd==='siteSheet'){perform('foundation',anchor);window.FoundationUI.printSite();return}
  if(cmd==='roofMount')return window.RoofMount.open();
  if(cmd==='review')return window.ProjectReview.open();
  if(map[cmd])q('.header-actions [onclick="'+map[cmd]+'"]')?.click();
  else if(forward[cmd]){
   if(['foundation','roof','ceiling','model','outputs','bill','reference'].includes(cmd)){setMode('');window.AtelierTour?.stop();}
   if(cmd==='levels'){window.AtelierTour?.stop();plan();}
   if(cmd==='reference'&&!body.classList.contains('at-tools')){body.classList.add('at-tools');resizeUI();}
   if(cmd==='foundation'&&G.building?.active)BuildingStudio.activate(0);
   if(cmd==='roof'&&G.building&&!G.roofs.length){
    const j=G.building.levels.findLastIndex(l=>l.plan?.roofs?.length);
    if(j>=0)BuildingStudio.activate(j);
   }
   tap(forward[cmd]);
  }else switch(cmd){
   case 'addToTeam':window.linkedStudio.addDialog(window);break;
   case 'files':showMenu(button('plans','Kat ve plan seç','plan')+button('levels','Katları yönet','layers')+button('example','Örnek plan','room')+'<hr><small>Görünüm</small>'+button('left','Sol panel','plan')+button('right','Sağ panel','gear')+button('classic','Klasik görünüm','grid')+'<hr>'+button('fileHub','Dosya ve yedekler','save')+'<small>Plan Studio · '+document.documentElement.dataset.release+'</small>',anchor);break;
   case 'fileHub':if(window.linkedStudio)window.parent.document.getElementById('saveMenu').click();else Studio.showBackups();break;
   case 'plans':showMenu($('atFloors').innerHTML+'<hr>'+button('foundation','Su basmanı · Zemin betonu','layers')+button('roof','Çatı planı','roof')+button('ceiling','Tavan planı','grid')+button('levels','Katları yönet','layers'),anchor.closest('#atPopup')?menu.firstElementChild:anchor);break;
   case 'factoryMenu':showMenu(button('floorBill','Etkin kat metrajı','prod')+(G.building?.levels?.length>1?button('globalBill','Bina toplamı','layers'):'')+button('costFloor','Kat maliyeti','prod')+button('loading','Yükleme listesi','build')+button('control','İmalat kontrolü','check'),anchor);break;
   case 'costFloor':FactoryCost.open(1);break;
   case 'floorBill':setMode('');SingleStorey.show('bill');break;
   case 'globalBill':BuildingStudio.open(3);break;
   case 'jobWindow':JobSpec.open(1);break;case 'job':JobSpec.open();break;case 'unitPrices':FactoryCost.open(5);break;
   case 'balcony':if(G.seciliTip==='seg'&&G.secili?.tip==='veranda')PostDraw.veranda(G.secili.id);break;
   case 'centerWindow':Prefab.centerExisting();break;
   case 'pano':PanelProduction.open(G.seciliTip==='eleman'?G.secili?.id:null);break;
   case 'classic':window.AtelierTour?.stop();theme(false);if(body.classList.contains('ps-simple'))tap('psClassic');break;
   case 'views':showMenu(button('plan','Kat planı','plan')+button('foundation','Su basmanı · Zemin betonu','layers')+button('roof','Çatı planı','roof')+button('ceiling','Tavan planı','grid'),anchor);break;
   case 'plan':case 'floor':
    window.AtelierTour?.stop();setMode('');plan();
    if(cmd==='floor'&&G.building&&G.building.active!==+arg){BuildingStudio.activate(+arg);Studio.fit();}
    break;
   case 'list':case 'install':case 'related':case 'relatedInstall':
    if(cmd==='install'&&window.AtelierTour?.positionOpen()){window.AtelierTour.stop(true);break;}
    window.AtelierTour?.stop();openList(cmd==='install'||cmd==='relatedInstall'?'install':'list');break;
   case 'roofDocs':showMenu(button('roofMount','Makas ve aşık paftaları','print')+button('steel','Çelik makaslar · 3D','model'),anchor);break;
   case 'steel':ProjectReview.open(true);break;
   case 'joints':openList('install','Birleşim');break;
   case 'reset':openList(mode);break;
   case 'locate':locate(+arg);break;
   case 'layer':layer(arg);break;
   case 'preset':showMenu(button('clean','Sade plan','plan')+button('saved','İlk görünüme dön','layers')+button('view:drawing','Çizim · sade','plan')+'<hr>'+button('view:presentation','Müşteri sunumu','room')+button('view:panels','Panel ve montaj','build')+button('view:trusses','Makas aksları','roof')+button('view:full','Tüm ayrıntılar','grid')+button('filters','Katman ayarları','gear'),anchor);break;
   case 'clean':case 'saved':case 'view':
    rememberView();
    if(cmd==='saved')restoreView();
    else if(cmd==='clean')ViewFilters.set({atelierClean:true,atelierPanos:true,atelierTints:true});
    else ViewFilters.preset(arg);
    draw();break;
   case 'filters':tap('commandViewFilters');break;
   case 'library':window.PlanLibraryUI?.open();break;
   case 'posts':setMode('');plan();window.PostDraw.open('pick');break;
   case 'tools':body.classList.toggle('at-tools');resizeUI();break;
   case 'select':case 'duvar':case 'kapi':case 'pencere':
    setMode('');if(cmd==='select')setTool('sec');else tap('t-'+cmd);break;
   case 'pan':PSMeasure.close();pan=!pan;wrap.classList.toggle('at-pan',pan);if(!pan)drag=null;break;
   case 'tour':window.AtelierTour.start();break;
   case 'step3d':if(tourable())window.AtelierTour.start(entry,{group,term,origin});break;
   case 'sheet':window.AtelierTour.sheet(entry,data);break;
   default:window.AtelierTour?.action(cmd,arg);
  }
  schedule();
 }
 story.hidden=true;
 empty.innerHTML='<div id="planAreaSummary"></div><h2>Parça özellikleri</h2><p>Planda bir kapı, pencere, duvar veya birleşim seçin.</p>'+
  '<div class="at-guide">'+ic('select')+'<div><b>Seçilen parça</b><p>Ölçüler ve ilgili komutlar burada açılır. Sağ tıkla da seçebilirsiniz.</p></div></div>'+
  '<div class="at-guide">'+ic('prod')+'<div><b>İmalat</b><p>Seçimin bağlı olduğu malzemeleri, stok ve sevk miktarlarını inceleyin.</p></div></div>'+
  '<div class="at-guide">'+ic('build')+'<div><b>Montaj</b><p>Konumları, birleşimleri ve montaj sırasını kontrol edin.</p></div></div>';
  document.addEventListener('click',e=>{
  const b=e.target.closest('[data-at]');
  if(b&&enabled()){
   if(bubble.contains(b))bubble.hidePopover();
   perform(b.dataset.at,b);
  }else if(e.target.closest('#psClassic'))theme(body.classList.contains('ps-simple'));
  else if(e.target.closest('.tool-ribbon,#projectTabs,#bOpen'))setMode('');
  schedule();
 });
 document.addEventListener('change',e=>{
  if(e.target.closest('[data-view-preset],[data-view-filter]')){draw();}
  schedule();
 });
 addEventListener('keydown',e=>{
  if(!enabled()||q('dialog:modal'))return;
  if(e.target.closest('#atIndex')){
   if(e.key==='Escape'){if(term){$('atSearch').value=term='';loadList();}else setMode('');}
   e.stopImmediatePropagation();return;
  }
  if(e.key==='Escape'&&!e.target.closest('input,textarea,select')&&!$('psMeter')){
   if(pan)cancelPan();else if(mode)setMode('');else if(!story.hidden)window.AtelierTour.stop(true);
   schedule();
  }
 },true);
 const old=window.draw;
 window.draw=function(...args){const out=old.apply(this,args);schedule();return out;};
 new MutationObserver(schedule).observe($('roofDialog'),{attributes:true,attributeFilter:['open','data-roof-task']});
 new MutationObserver(schedule).observe(body,{childList:true});
 addEventListener('resize',schedule);
 const live=el('output','atLength');live.hidden=true;wrap.append(live);
 function blocked(){live.hidden=false;live.classList.add('at-bad');live.textContent='Birleşim açıklıkta · Duvar ucunu kapı veya pencere dışına alın';}
 function vector(x,y,preview,typed){
  live.classList.remove('at-bad');
  const len=Math.hypot(x,y);
  live.hidden=!Number.isFinite(len)||len<1;
  if(live.hidden)return;
  if(typed){live.textContent=typed.text;live.classList.toggle('at-bad',!!typed.large);return;}
  const panels=preview?pfPreviewLabel(pfPreviewCounts(preview.slots)):'';
  live.textContent=(preview?'Aks ':'')+fmt(len)+' cm · '+fmt(Math.atan2(y,x)*180/Math.PI)+'°'+(panels?' · '+panels+' pano':'');
 }
 function commands(){
  if(!enabled())return [];
  const extra=[
   ['Katlar ve balkon','Kat yönetimi','kat ekle',()=>BuildingStudio.open(0)],
   ['Katlar ve balkon','Ara kat şasesi','döşeme',()=>BuildingStudio.open(1)],
   ['Katlar ve balkon','Merdiven','ara kat',()=>BuildingStudio.open(5)],
   ['Çatı','Standart prefabrik çatılar','karga burnu sundurma kademeli beşik balkon çevresi',()=>{perform('roof');tap('standardRoofs')}],
   ['Çatı','Tavan planı','mini h yeşil alçıpan omega',()=>perform('ceiling')],
   ['Temel','Su basmanı · Zemin betonu','temel',()=>perform('foundation')],
   ['Görünüm','Klasik görünüm','',()=>perform('classic')],
   ['3D','Kamera','açı',()=>{perform('model');tap('roof-task-camera')}],
   ['3D','Işık','aydınlatma',()=>{perform('model');tap('roof-task-light')}],
   ['3D','Malzeme','boya',()=>{perform('model');tap('roof-task-material')}],
   ['İmalat','Etkin kat metrajı','excel',()=>perform('floorBill')],
   ['İmalat','İmalat kontrolü','teyit',()=>perform('control')],
   ['İmalat','Kat maliyeti','birim fiyatlar karşılaştırma',()=>perform('costFloor')],
   ['İmalat','Yükleme listesi','sevk',()=>perform('loading')],
   ['Montaj','3D montaj raporu','malzeme teyit',()=>perform('review')],
   ['Montaj','Montaj listesi','birleşim',()=>perform('install')],
   ['Çıktı','Ölçülü plan PDF','yazdır dxf png',()=>perform('outputs')],
   ['Çıktı','Müşteri sunumu · A3 ve telefon PDF','9:16',()=>{window.AtelierTour.start();q('#atStory:not([hidden]) [data-at=deck]')?.click()}],
   ['Proje','Teknik özellikler','pano yalıtım renk cephe çatı şilte teknik özellikler',()=>CustomerSpecs.launch(),true],
   ['Dosya',q('#atActions [data-at=save] span')?.textContent||'Kaydet','proje kaydet',()=>perform('save'),true],
   ['Düzenle','Geri al','',()=>perform('undo'),true],
   ['Düzenle','Yinele','',()=>perform('redo'),true]
  ];
  if(G.building?.levels?.length>1)extra.push(['İmalat','Bina toplamı','excel metraj',()=>perform('globalBill')]);
  return extra.map(([group,label,alias,run,stay])=>({group,label,alias,run,stay,icon:'panel'})).concat(['Makas','Omega','Çektirme U','Köşe direği','Dörtlü H','Üçlü H','OSB','Saçak','Mahya','Pencere','Kapı','Kasa'].map(label=>({
   label,group:'İmalat ve konumlar',icon:'panel',run:()=>openList('list',/Kasa|Pencere/.test(label)?'Kapı / PVC':'',null,label==='Kasa'?'':label)
  })));
 }
 cv.addEventListener('click',()=>{
  if(!mode||pan||$('psMeter')||G.tool!=='sec')return;
  origin=planOrigin();const best=origin&&M.primary(materials().rows,origin.type,origin.id);
  if(!best||mode==='install'&&!best.marks.length){origin=null;choose(entry);return;}
  if(group&&best.group!==group)group='';
  term='';$('atSearch').value='';loadList(best.key);
 });
 window.PlanAtelier={technicalTool:id=>perform(id,tech),reloadRows(){if(mode==='list'||mode==='install')openList(mode,group,entry?.key,term,origin);schedule()},relatedLinks,quantities,commands,vector,blocked,screen,background,schedule,setMode,openList,markers,materials,button,el,pair,esc,story,frame:(...args)=>window.AtelierTour?.frame(...args)};
 theme(body.classList.contains('ps-simple'));schedule();
})();
