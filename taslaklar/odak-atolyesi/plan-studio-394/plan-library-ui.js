// Tefriş uses the active floor, the normal fixture editor and its undo history.
(()=>{
 const C=PlanLibraryCore,key=draftStorageKey('prefabrikten.odak.tek-kat.library.v1');
 let saved={favorites:[],recent:[]};
 try{Object.assign(saved,JSON.parse(window.tabMemory.getItem(key)||'{}'))}catch{}
 for(const k of ['favorites','recent'])saved[k]=Array.isArray(saved[k])?saved[k].filter(id=>C.items[id]):[];
 const save=()=>{try{window.tabMemory.setItem(key,JSON.stringify(saved))}catch{}};
 const remember=id=>{saved.recent=[id,...saved.recent.filter(x=>x!==id)].slice(0,30);save()};
 const panel=document.createElement('aside'),$=s=>panel.querySelector(s),cv=document.getElementById('cv');
 panel.id='planLibrary';panel.hidden=true;panel.setAttribute('aria-label','Tefriş kütüphanesi');
 panel.innerHTML=`
 <div class="lib-head"><h2>Tefriş kütüphanesi</h2><button id="libAuto">Otomatik yerleştir</button><button id="libClose" aria-label="Kapat" title="Kapat (Esc)">×</button></div>
 <div class="lib-filters">
 <label class="lib-query"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="10" cy="10" r="7"/><path d="M15 15L21 21"/></svg><input type="search" id="libSearch" aria-label="Tefriş ara" placeholder="Masa, koltuk, lavabo ara…" autocomplete="off"></label>
 <div class="lib-row"><select id="libCategory" aria-label="Kategori"><option value="all">Tüm kategoriler</option></select><select id="libView" aria-label="Görünüş"><option>Plan</option><option>Ön</option><option>Yan</option></select><select id="libSource" aria-label="Kaynak"><option value="">Tüm kaynaklar</option><option value="studio">Plan Studio</option><option value="rayon">Rayon</option></select></div>
 </div>
 <div class="lib-tabs"><button data-mode="all">Tümü</button><button data-mode="floor">Bu katta</button><button data-mode="favorites">Favoriler</button><button data-mode="recent">Son kullanılan</button><span id="libCount" aria-live="polite"></span></div>
 <div id="libGrid"></div>
 <div id="libDetail">
 <div class="lib-title"><strong id="libName"></strong><span id="libUse"></span></div>
 <div class="lib-settings">
 <canvas id="libPreview" aria-label="Ölçülü önizleme"></canvas>
 <div id="libControls">
 <select id="libSize" aria-label="Hazır ölçü"></select>
 <div class="lib-pair"><label>En · cm<input id="libWidth" type="number" min="1" max="500" step="0.01" inputmode="decimal"></label><label id="libDepthLabel">Derinlik · cm<input id="libDepth" type="number" min="1" max="500" step="0.01" inputmode="decimal"></label></div>
 <div class="lib-pair"><button id="libRotate" title="90° döndür">↻ 0°</button><button id="libMirror" aria-pressed="false">↔ Aynala</button></div>
 </div>
 </div>
 <div id="libNote" aria-live="polite"></div>
 <div id="libOptions"><label><input type="checkbox" id="libAlign" checked>Hizala</label><label title="Yatay ve dikey duvar yüzlerine yaklaştırır"><input type="checkbox" id="libWall">Duvara yasla</label><label><input type="checkbox" id="libRepeat">Seri yerleştir</label></div>
 <button id="libPlace"></button>
 </div>`;
 document.body.append(panel);
 const trigger=document.createElement('button');trigger.id='t-library';trigger.className='tool';trigger.textContent='Kütüphane';trigger.onclick=()=>open();document.getElementById('t-furniture').before(trigger);
 for(const [v,n] of Object.entries(C.categories))$('#libCategory').add(new Option(n,v));
 const fmt=n=>Number(n).toLocaleString('tr-TR',{maximumFractionDigits:2}),pair=([a,b])=>fmt(a)+' × '+fmt(b)+' cm';
 const plan=i=>i&&(!i.view||i.view==='Plan'),title=i=>i.label||i.name;
 const wIn=$('#libWidth'),dIn=$('#libDepth'),presets=$('#libSize'),grid=$('#libGrid'),place=$('#libPlace');
 let selected=null,mode='all',angle=0,mirror=false,drag=null,used=new Map(),list=[];
 const stock=i=>C.fixedKinds.has(i.id);
 function readFloor(){
  used=new Map();
  for(const f of Studio.state().fixtures||[]){if(!used.has(f.kind))used.set(f.kind,[]);used.get(f.kind).push(f)}
 }
 function sizes(i){
  const arr=i.sizes.map(s=>({s,here:false}));
  for(const f of used.get(i.id)||[]){
   const s=[f.w,f.d];if(!s.every(x=>Number.isFinite(x)&&x>=1&&x<=C.maxDimension(i.id)))continue;
   const value=arr.find(a=>a.s.join()==s.join());if(value)value.here=true;else arr.push({s,here:true});
  }
  return mode==='floor'?arr.sort((a,b)=>b.here-a.here):arr;
 }
 function preview(canvas,id,w,d,a=0,m=false,dim=false){
  const i=C.items[id];if(!i)return;
  if(w==null)[w,d]=i.sizes[0];if(i.shape==='door')d=w;
  const W=dim?Math.max(100,canvas.clientWidth):120,H=dim?Math.max(92,canvas.clientHeight):66;
  canvas.width=W*2;canvas.height=H*2;const c=canvas.getContext('2d');c.scale(2,2);
  const X=a%180?d:w,Y=a%180?w:d,edge=dim?26:0,s=Math.min((W-14-edge)/X,(H-12-edge)/Y);
  const cx=(W+edge)/2,cy=(H-edge)/2;
  c.save();c.translate(cx,cy);c.rotate(a*Math.PI/180);c.scale(m?-s:s,s);c.translate(-w/2,-d/2);c.lineWidth=(dim?1.1:.84)/s;
  C.draw(c,{kind:id,w,d}, {...C.palette,ink:'#304958',shadow:false});c.restore();
  if(!dim)return;
  function measure(x,y,L,n){
   c.save();c.translate(x,y);c.strokeStyle='#568579';c.fillStyle='#0c5c4c';c.lineWidth=.85;
   c.beginPath();c.moveTo(0,0);c.lineTo(L,0);for(const j of [0,L]){c.moveTo(j,-4);c.lineTo(j,4)}c.stroke();
   c.font='600 11px Segoe UI, sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(fmt(n),L/2,10);c.restore()
  }
  measure(cx-X*s/2,cy+Y*s/2+7,X*s,X);
  c.save();c.translate(cx-X*s/2-7,cy-Y*s/2);c.rotate(Math.PI/2);measure(0,0,Y*s,Y);c.restore();
 }
 const thumbs=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting){
  const v=e.target;thumbs.unobserve(v);preview(v,v.dataset.kind,+v.dataset.w,+v.dataset.d)
 }},{root:grid,rootMargin:'100px'});
 function sync(reset=true){
  readFloor();
  const q=$('#libSearch').value,src=$('#libSource').value,view=$('#libView').value;
  list=C.search(q,$('#libCategory').value).filter(i=>(i.view||'Plan')===view&&(!src||(src==='rayon')===!!i.paths)
    &&!(isPref()?['wallwc','basin'].includes(i.id):['prefWallWC','prefPedestal'].includes(i.id))
    &&(mode==='all'||(mode==='floor'?used.has(i.id):saved[mode].includes(i.id))));
  if(mode==='recent')list.sort((a,b)=>saved.recent.indexOf(a.id)-saved.recent.indexOf(b.id));
  if(mode==='all'&&!q&&$('#libCategory').value==='all'){
   const lead=['cadManager','cadOffice','desk','cadConference10','cadConferenceU','meeting8','deskL','deskSet','officeChair','meetingTable','bedSingle','bunkBed','wardrobe','dining4','sofa3','shower'];
   const pos=i=>lead.includes(i.id)?lead.indexOf(i.id):100;
   list.sort((a,b)=>pos(a)-pos(b));
  }
  for(const b of panel.querySelectorAll('[data-mode]'))b.setAttribute('aria-pressed',b.dataset.mode===mode);
  $('#libCount').textContent=list.length;
  const scroll=grid.scrollTop;thumbs.disconnect();grid.replaceChildren();
  if(!list.length){
   const msg=document.createElement('div');msg.className='lib-empty';
   msg.textContent=mode==='favorites'&&!saved.favorites.length?'Sık kullandığınız parçaları yıldızla kaydedin.':mode==='floor'&&!used.size?'Bu katta henüz tefriş yok.':'Bu seçimle eşleşen parça yok.';
   const clear=document.createElement('button');clear.textContent='Tümünü göster';clear.onclick=resetFilters;msg.append(clear);grid.append(msg);
   selected=null;$('#libDetail').hidden=true;return;
  }
  for(const i of list){
   const id=i.id,s=sizes(i)[0].s,n=used.get(id)?.length||0;
   const card=document.createElement('article');card.className='lib-card';card.dataset.id=id;
   const b=document.createElement('button');b.className='lib-object';b.title=title(i)+(plan(i)&&!i.command?' · Sürükleyin veya çift tıklayın':'');
   const v=document.createElement('canvas');Object.assign(v.dataset,{kind:id,w:s[0],d:s[1]});v.setAttribute('aria-hidden','true');
   const label=document.createElement('strong');label.textContent=title(i);
   const measure=document.createElement('small');measure.textContent=i.command?'Çizim aracı':pair(s);
   b.append(v,label,measure);b.onclick=()=>{if(id!==selected)choose(id)};b.ondblclick=()=>{if(plan(i))start(id)};
   b.draggable=plan(i)&&!i.command;b.ondragstart=e=>beginDrag(e,id);
   const fav=document.createElement('button');fav.className='lib-star';
   function star(){const yes=saved.favorites.includes(id);fav.textContent=yes?'★':'☆';fav.title=yes?'Favorilerden çıkar':'Favorilere ekle';fav.setAttribute('aria-label',title(i)+' · '+fav.title);fav.setAttribute('aria-pressed',yes)}
   star();fav.onclick=()=>{saved.favorites=saved.favorites.includes(id)?saved.favorites.filter(x=>x!==id):[id,...saved.favorites];save();if(mode==='favorites')sync(false);else star()};
   card.append(b,fav);
   if(n){const count=document.createElement('span');count.textContent=n+' ad.';count.title='Bu kattaki adet';card.append(count)}
   grid.append(card);thumbs.observe(v);
  }
  grid.scrollTop=reset?0:scroll;
  const id=!reset&&list.some(i=>i.id===selected)?selected:list[0].id;
  if(id!==selected||reset)choose(id);else{const s=[+wIn.value,+dIn.value].join(','),deg=angle,m=mirror;choose(id);if(!stock(C.items[id])||[...presets.options].some(o=>o.value===s)){angle=deg;mirror=m;[wIn.value,dIn.value]=s.split(',');wIn.oninput()}}
 }
 function resetFilters(){mode='all';$('#libSearch').value='';$('#libView').value='Plan';$('#libSource').value='';$('#libCategory').value='all';sync()}
 function mark(){for(const c of grid.querySelectorAll('.lib-card')){const on=c.dataset.id===selected;c.classList.toggle('selected',on);c.firstChild.setAttribute('aria-pressed',on)}}
 function choose(id){
  selected=id;angle=0;mirror=false;const i=C.items[id];mark();$('#libDetail').hidden=false;
  $('#libName').textContent=title(i);$('#libName').title=title(i);presets.replaceChildren();
  for(const {s,here} of sizes(i))presets.add(new Option(pair(s)+(here?' · bu katta':''),s.join(',')));
  if(!stock(i)&&plan(i)&&!i.command)presets.add(new Option('Özel ölçü','custom'));
  presets.disabled=stock(i)&&presets.options.length===1;
  wIn.max=dIn.max=C.maxDimension(i.id);wIn.readOnly=dIn.readOnly=stock(i);
  $('#libControls').hidden=!plan(i)||!!i.command;$('#libOptions').hidden=!plan(i)||!!i.command;place.hidden=!plan(i);
  [wIn.value,dIn.value]=presets.value.split(',');refresh();
 }
 function valid(){return [wIn,dIn].every(e=>e.validity.valid&&Number.isFinite(e.valueAsNumber))}
 function refresh(){
  const i=C.items[selected];if(!i)return;
  const n=used.get(i.id)?.length||0;
  const badge=window.BathFittings?.types.includes(i.id)?'Plan ve 3B':i.id==='oven'?'Tezgâh altı':['squat','hearth','dining8','dining10'].includes(i.id)?'3D ve liste':plan(i)?'2B plan':i.view+' görünüş';
  $('#libUse').textContent=i.command?'':(n?n+' adet · ':'')+badge;
  $('#libUse').title=n?'Bu kattaki adet ve kullanım yeri':'Kullanım yeri';
  const note=$('#libNote');note.classList.remove('error');place.disabled=false;
  $('#libRotate').textContent='↻ '+angle+'°';$('#libMirror').setAttribute('aria-pressed',mirror);
  const v=$('#libPreview');v.classList.toggle('solo',!plan(i)||!!i.command);
  if(!plan(i)||i.command){
   preview(v,i.id);note.textContent=i.command?(i.paths?'Örnek çizim. Açıklık için '+(i.command==='t-kapi'?'kapı':'pencere')+' aracından model ve ölçü seçin.':'Ölçü ve yönü ilgili çizim aracında seçin.'): i.view+' görünüş · '+pair(i.sizes[0])+' (en × yükseklik). Yerleşim için Plan görünüşünü seçin.';
   place.textContent='Çizim aracını aç';return
  }
  place.textContent=$('#libRepeat').checked?'Seri yerleştirmeye başla':'Plana yerleştir';
  if(!valid()){v.width=v.width;note.textContent='1–'+C.maxDimension(i.id)+' cm arasında, en çok iki ondalıklı ölçü girin.';note.classList.add('error');place.disabled=true;return}
  preview(v,i.id,+wIn.value,+dIn.value,angle,mirror,true);
  if(window.BathFittings?.types.includes(i.id)){
   place.textContent='Vitrifiye seçeneklerini aç';note.textContent='Model ve tesisatı düzenleyin. Varsayılan ürün için kartı plana sürükleyin.';return;
  }
  if(i.id==='oven'){
   note.textContent='Tezgâh altına bıraktığınız fırın üstten görünmez. Tezgâhı seçip Yerleşim bölümünden düzenleyin.';return
  }
  if(i.cad){note.textContent=i.cad.about+' Ölçüler takımın tamamı içindir.';return}
  const team=['meeting','dining','students','twins','lounge'].includes(i.shape)||['deskSet','executiveSet'].includes(selected);
  note.textContent=stock(i)?(presets.options.length>1?'Standart veya kattaki kayıtlı ölçüyü seçin.':'Ürünün ölçüsü sabittir.'):team?'Ölçü, takımın tamamının kapladığı alandır.':'Dış ölçüler değiştirilebilir.';
  note.textContent+=' Kartı plana sürükleyebilirsiniz.';
 }
 function begin(id){
  if(!list.some(i=>i.id===id&&plan(i)&&!i.command))return false;
  if(selected!==id)choose(id);if(!valid())return false;
  Fixtures.alignWall($('#libWall').checked);Fixtures.align($('#libAlign').checked);
  return Fixtures.beginLibrary(id,+wIn.value,+dIn.value,angle,mirror,$('#libRepeat').checked);
 }
 function done(id){
  remember(id);close();
  if($('#libRepeat').checked)Studio.toast('Seri yerleştirme · Tıklayın · R döndür · M aynala · Esc bitir');
 }
 function start(id=selected,point){
  const i=C.items[id];if(!plan(i)||!list.includes(i))return false;
  if(i.command){close();document.getElementById(i.command)?.click();remember(id);return true}
  if(!point&&window.BathFittings?.types.includes(id)){
   if(selected!==id)choose(id);if(!valid())return false;
   const item={kind:id,w:+wIn.value,d:+dIn.value,angle,mirror,repeat:$('#libRepeat').checked};
   remember(id);close();BathStudio.open(null,item);return true;
  }
  if(!begin(id))return false;
  if(point&&!Fixtures.placeLibraryAt(point)){Fixtures.cancel();setTool('sec');return false}
  done(id);if(!point&&!$('#libRepeat').checked)Studio.toast('Planda konumu seçin · R döndür · M aynala · Esc iptal');return true
 }
 const type='application/x-plan-library',point=e=>{const r=cv.getBoundingClientRect();return Fixtures.libraryPoint(toCm(e.clientX-r.left,e.clientY-r.top))};
 function beginDrag(e,id){
  if(selected!==id)choose(id);if(!valid()||!plan(C.items[id])||C.items[id].command){e.preventDefault();return}
  e.dataTransfer.setData(type,id);e.dataTransfer.effectAllowed='copy';drag={id,active:false};
  requestAnimationFrame(()=>{if(drag)panel.classList.add('lib-drag')})
 }
 function stopDrag(){
  panel.classList.remove('lib-drag');if(drag?.active){Fixtures.cancel();setTool('sec');draw()}drag=null
 }
 cv.addEventListener('dragover',e=>{
  if(!drag||![...e.dataTransfer.types].includes(type))return;
  if(!drag.active)drag.active=begin(drag.id);if(!drag.active)return;
  e.preventDefault();e.dataTransfer.dropEffect='copy';Fixtures.previewAt(point(e))
 });
 cv.addEventListener('dragleave',()=>{if(drag?.active)Fixtures.previewAt(null)});
 cv.addEventListener('drop',e=>{
  if(!drag?.active||e.dataTransfer.getData(type)!==drag.id)return;
  e.preventDefault();if(Fixtures.placeLibraryAt(point(e))){const id=drag.id;drag.active=false;stopDrag();done(id)}else stopDrag();
 });
 document.addEventListener('dragend',stopDrag,true);
 function open(){if(drag)stopDrag();setTool('sec');panel.hidden=false;sync(false);$('#libSearch').focus();$('#libSearch').select()}
 function close(){if(drag)stopDrag();if(panel.contains(document.activeElement))document.activeElement.blur();panel.hidden=true}
 $('#libClose').onclick=close;$('#libAuto').onclick=()=>{close();document.getElementById('furnitureAuto').click()};
 $('#libSearch').oninput=()=>sync();for(const id of ['#libCategory','#libView','#libSource'])$(id).onchange=()=>sync();
 for(const b of panel.querySelectorAll('[data-mode]'))b.onclick=()=>{mode=b.dataset.mode;sync()};
 presets.onchange=()=>{if(presets.value==='custom'){wIn.focus();wIn.select();return}[wIn.value,dIn.value]=presets.value.split(',');refresh()};
 wIn.oninput=dIn.oninput=()=>{const s=[+wIn.value,+dIn.value].join(',');presets.value=[...presets.options].some(o=>o.value===s)?s:'custom';refresh()};
 $('#libRotate').onclick=()=>{angle=(angle+90)%360;refresh()};$('#libMirror').onclick=()=>{mirror=!mirror;refresh()};
 $('#libRepeat').onchange=refresh;place.onclick=()=>start();
 panel.addEventListener('keydown',e=>{if(e.key==='Escape'){close();e.preventDefault()}else if(e.key==='Enter'&&e.target.tagName==='INPUT'&&e.target.type!=='checkbox'&&selected){e.preventDefault();start()}e.stopPropagation()});
 document.addEventListener('pointerdown',e=>{if(!panel.hidden&&!panel.contains(e.target)&&!drag&&e.target!==cv)close()},true);
 new ResizeObserver(()=>{if(!panel.hidden&&selected)refresh()}).observe($('#libPreview'));
 function kitchen(){
  if(drag)stopDrag();
  mode='all';$('#libSearch').value='';$('#libCategory').value='kitchen';$('#libView').value='Plan';$('#libSource').value='';
  selected=null;open();grid.scrollTop=0;
 }
 window.PlanLibraryUI={open,close,start,preview,kitchen};
})();
