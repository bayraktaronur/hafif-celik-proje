(()=>{
 'use strict';
 const B=BathFittings,M=BathView;
 const dialog=document.createElement('dialog');
 dialog.id='bathStudio';dialog.setAttribute('aria-labelledby','bfTitle');
 dialog.innerHTML='<header><h2 id="bfTitle">Banyo ve vitrifiye</h2><div id="bfTabs"><button data-list="placed">Plandakiler</button><button data-list="new">Katalog</button></div><button id="bfClose" aria-label="Kapat">×</button></header>'+
  '<div id="bfMain"><nav id="bfList" aria-label="Vitrifiyeler"></nav><section id="bfView"><div id="bfModes"><button data-view="room">Banyo 3B</button><button data-view="item">Ürün 3B</button><button data-view="plan">Plan</button></div><canvas id="bfCanvas" aria-label="Vitrifiye önizlemesi"></canvas><div id="bfTools"><span id="bfInfo"></span><button id="bfReset" title="Açıyı sıfırla" aria-label="Açıyı sıfırla">↺</button></div></section><aside id="bfEdit"></aside></div>'+
  '<footer><span id="bfStatus" role="status"></span><button id="bfCancel">Vazgeç</button><button id="bfApply"></button></footer>';
 document.body.append(dialog);
 const q=s=>dialog.querySelector(s),list=q('#bfList'),editor=q('#bfEdit'),canvas=q('#bfCanvas'),status=q('#bfStatus');
 let placed=[],stock=[],tab='new',mode='item',index=0,yaw=.63,pitch=.55,drag,request,room,record;
 const current=()=>(tab==='new'?stock:placed)[index];
 const supported=f=>B.types.includes(f?.kind);
 const fields=f=>f.bathFinish=B.spec(f);
 const fmt=v=>(+v).toLocaleString('tr-TR',{maximumFractionDigits:2});
 const size=f=>fmt(f.w)+' × '+fmt(f.d)+' cm';
 const key=f=>JSON.stringify(B.spec(f));
 const dirty=()=>placed.filter((f,i)=>key(f)!==record[i].finish);
 const uniqueSizes=k=>{
  const a=PlanLibraryCore.items[k]?.sizes||[];
  return a.filter((s,i)=>a.findIndex(v=>s[0]===v[0]&&s[1]===v[1])===i);
 };
 function open(f){
  record=[];placed=[];
  for(const old of G.fixtures||[])if(supported(old)){
   record.push({id:old.id,finish:key(old),snapshot:JSON.stringify(old)});
   const copy={...old};fields(copy);placed.push(copy);
  }
  const kinds=isPref()?['prefWallWC','prefPedestal']:['wallwc','basin','wc'];
  stock=[...kinds,'vanity','bathDouble','shower','bathScreen','bathtub','squat'].filter(k=>PlanLibraryCore.items[k]).map(kind=>{
   const [w,d]=uniqueSizes(kind)[0];
   const p={id:'preview-'+kind,kind,x:0,y:0,w,d,angle:0,mirror:false};
   fields(p);if(kind==='shower')p.bathFinish.model='corner';return p;
  });
  tab=f&&placed.some(x=>x.id===f.id)?'placed':'new';
  index=tab==='placed'?placed.findIndex(x=>x.id===f.id):0;
  mode=tab==='placed'&&M.roomOf(current())?'room':'item';
  if(!dialog.open)dialog.showModal();render(true);
 }
 function thumb(f,c){
  M.draw(c,[{...f,x:0,y:0,angle:0}],{yaw:.55,pitch:f.kind==='squat'?1.12:.54,thumb:true});
 }
 function navigation(){
  for(const b of dialog.querySelectorAll('[data-list]')){
   b.setAttribute('aria-pressed',b.dataset.list===tab);
   b.disabled=b.dataset.list==='placed'&&!placed.length;
  }
  list.replaceChildren();
  (tab==='placed'?placed:stock).forEach((f,i)=>{
   const b=document.createElement('button');
   b.dataset.index=i;b.setAttribute('aria-pressed',index===i);
   const c=document.createElement('canvas'),label=document.createElement('span'),small=document.createElement('small');
   label.textContent=B.titles[f.kind];small.textContent=size(f);
   label.append(small);b.append(c,label);list.append(b);
   b.onclick=()=>{if(i===index)return;index=i;render(mode!=='room')};
   thumb(f,c);
  });
  list.children[index]?.scrollIntoView({block:'nearest',inline:'nearest'});
 }
 function option(text,key,values,value){
  const div=document.createElement('fieldset'),title=document.createElement('legend');
  title.textContent=text;div.append(title);
  for(const [k,label] of Object.entries(values)){
   const b=document.createElement('button');b.dataset.property=key;b.dataset.value=k;
   b.setAttribute('aria-pressed',k===value);
   if(Array.isArray(label)){
    const sw=document.createElement('i');sw.style.background=label[1];b.append(sw,label[0]);
   }else b.textContent=label;
   b.onclick=()=>{
    if(k===value)return;
    const f=current();
    if(key==='size')[f.w,f.d]=uniqueSizes(f.kind)[Number(k)];
    else f.bathFinish[key]=k;
    controls();view(false);
    const node=list.children[index];node.querySelector('small').textContent=size(f);
    thumb(f,node.querySelector('canvas'));
    editor.querySelector('[data-property="'+key+'"][data-value="'+k+'"]')?.focus({preventScroll:true});
   };
   div.append(b);
  }
  editor.append(div);
 }
 // Measure the projected window gap at the two walls behind a corner enclosure.
 // Reveal and frame dimensions are not part of the plan opening.
 function windowGap(f,room){
  if(!room||f.kind!=='shower'||B.spec(f).model==='tray')return null;
  const a=f.angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a),sign=f.mirror?-1:1;
  const axis=p=>[(p.x-f.x)*sign*c+(p.y-f.y)*sign*s+f.w/2,-(p.x-f.x)*s+(p.y-f.y)*c+f.d/2];
  let best=Infinity;
  for(const {e} of room.geo.kenar){
   const A=axis({x:e.a.x+e.nx*e.k/2,y:e.a.y+e.ny*e.k/2}),Z=axis({x:e.b.x+e.nx*e.k/2,y:e.b.y+e.ny*e.k/2});
   const i=Math.abs(A[1])<.05&&Math.abs(Z[1])<.05?0:Math.abs(A[0])<.05&&Math.abs(Z[0])<.05?1:-1;
   if(i<0)continue;
   for(const o of G.elemanlar){
    if(o.segId!==e.seg.id||o.tip_!=='pencere')continue;
    const start=e.a.id===e.seg.n1?o.t*e.L:(1-o.t)*e.L-o.en;
    const x=A[i]+start*(Z[i]-A[i])/e.L,y=A[i]+(start+o.en)*(Z[i]-A[i])/e.L;
    best=Math.min(best,Math.max(Math.min(x,y)-(i?f.d:f.w),-Math.max(x,y)));
   }
  }
  return Number.isFinite(best)?best:null;
 }
 function controls(){
  const f=current(),p=B.spec(f),k=f.kind,adding=tab==='new',sizes=uniqueSizes(k);
  editor.replaceChildren();
  const heading=document.createElement('h3');heading.textContent=B.titles[k];editor.append(heading);
  const dim=document.createElement('p');dim.textContent=size(f)+(f.locked?' · Kilitli':'');editor.append(dim);
  if(adding&&sizes.length>1)option('Ölçü','size',sizes.map(([w,d])=>fmt(w)+' × '+fmt(d)),String(sizes.findIndex(s=>s[0]===f.w&&s[1]===f.d)));
  if(Object.keys(B.models(k)).length>1)option(k==='shower'?'Duş tipi':k==='bathScreen'?'Cam':'Form','model',B.models(k),p.model);
  if(k==='vanity'||k==='bathDouble')option('Dolap yüzeyi','wood',B.woods,p.wood);
  if(k!=='squat')option(k==='prefWallWC'||k==='wallwc'?'Kumanda paneli':k==='shower'?(p.model==='tray'?'Süzgeç':'Profil ve duş seti'):k==='bathScreen'?'Profil':k==='wc'?'Düğme':'Batarya','metal',B.metals,p.metal);
  if(f.locked)for(const b of editor.querySelectorAll('button'))b.disabled=true;
  const gap=adding?null:windowGap(f,M.roomOf(f));
  if(gap!==null){
   const note=document.createElement('p');note.id='bfGap';
   note.textContent=gap<-.005?'Pencere açıklığıyla izdüşümde '+fmt(-gap)+' cm çakışma var.':'Pencere açıklığına '+fmt(Math.max(0,gap))+' cm kaldı. Kasa payını kontrol edin.';
   editor.append(note);
  }
  const n=dirty().length;
  q('#bfApply').textContent=adding?'Plana yerleştir':'Değişiklikleri uygula';
  q('#bfApply').disabled=!adding&&!n;
  q('[data-list="new"]').disabled=!adding&&!!n;
  status.textContent=adding?'Yerleştirirken R ile döndürün, M ile aynalayın.':n?n+' ürün değişti. Ölçü ve gider konumu korunur.':f.locked?'Düzenlemek için planda kilidi açın.':'Düzenlemek istediğiniz ürünü listeden seçin.';
 }
 function reset(){
  yaw=mode==='room'?.68:.57;pitch=mode==='room'?.61:current().kind==='squat'?1.1:.50;
 }
 function preview(fast=false){
  if(!dialog.open)return;
  const f=current(),item={...f,x:0,y:0,angle:0};
  if(mode==='plan'){
   const W=canvas.width=canvas.clientWidth*2,H=canvas.height=canvas.clientHeight*2;
   const c=canvas.getContext('2d'),s=.76*Math.min(W/f.w,H/f.d);
   c.translate(W/2,H/2);c.scale(f.mirror?-s:s,s);c.translate(-f.w/2,-f.d/2);
   c.strokeStyle='#294556';c.lineWidth=2.85/s;B.paint(c,item);return;
  }
  if(mode==='room'){
   const set=placed.filter(x=>CounterCut.inside(x,room.poly));
   M.draw(canvas,set,{room,yaw,pitch,fast});
  }else M.draw(canvas,[item],{yaw,pitch,fast});
 }
 function view(setAngle=true){
  const f=current();room=tab==='placed'&&M.roomOf(f);
  if(!room&&mode==='room')mode='item';
  if(setAngle)reset();
  for(const b of dialog.querySelectorAll('[data-view]')){
   b.hidden=b.dataset.view==='room'&&!room;
   b.setAttribute('aria-pressed',b.dataset.view===mode);
  }
  q('#bfReset').hidden=mode==='plan';
  const label=mode==='room'?(room.r.ozelAd||room.r.ad||'Banyo'):size(f);
  q('#bfInfo').textContent=label+(mode!=='plan'?' · Sürükleyerek döndürün':'');
  canvas.style.cursor=mode==='plan'?'default':'grab';
  preview();
 }
 function render(setAngle){navigation();controls();view(setAngle)}
 for(const b of dialog.querySelectorAll('[data-list]'))b.onclick=()=>{
  if(tab===b.dataset.list)return;
  tab=b.dataset.list;index=0;mode=tab==='new'?'item':'room';render(true);
 };
 for(const b of dialog.querySelectorAll('[data-view]'))b.onclick=()=>{mode=b.dataset.view;view()};
 q('#bfReset').onclick=()=>view();
 q('#bfCancel').onclick=q('#bfClose').onclick=()=>dialog.close();
 q('#bfApply').onclick=()=>{
  if(tab==='new'){
   const f=current();
   if(!Fixtures.beginLibrary(f.kind,f.w,f.d,0,false,false,B.spec(f))){status.textContent='Ölçüleri kontrol edin.';return}
   dialog.close();return;
  }
  const changes=dirty(),pairs=changes.map(f=>[G.fixtures.find(p=>p.id===f.id),f,record[placed.indexOf(f)]]);
  if(pairs.some(([target,f,ref])=>!target||target.locked||JSON.stringify(target)!==ref.snapshot)){
   status.textContent='Plan değişti. Paneli kapatıp ürünü tekrar seçin.';return;
  }
  if(changes.length&&!Studio.edit(()=>{for(const [target,s] of pairs)target.bathFinish=B.spec(s)})){
   status.textContent='Değişiklik uygulanamadı. Planı kontrol edin.';return;
  }
  dialog.close();
 };
 canvas.onpointerdown=e=>{
  if(mode==='plan'||e.button!==0)return;
  drag={x:e.clientX,y:e.clientY,yaw,pitch};canvas.setPointerCapture(e.pointerId);
 };
 canvas.onpointermove=e=>{
  if(!drag)return;
  yaw=drag.yaw+(e.clientX-drag.x)*.009;
  pitch=Math.max(.12,Math.min(1.47,drag.pitch+(e.clientY-drag.y)*.008));
  if(!request)request=requestAnimationFrame(()=>{request=0;preview(!!drag)});
 };
 canvas.onlostpointercapture=()=>{drag=null;preview()};
 dialog.onkeydown=e=>e.stopPropagation();
 new ResizeObserver(()=>{if(dialog.open)preview()}).observe(canvas);
 const update=window.updateSidebar;
 window.updateSidebar=function(){
  update();
  const f=G.secili,host=document.getElementById('sbSelIc');
  if(G.seciliTip!=='fixture'||!supported(f)||!host)return;
  const b=document.createElement('button');b.id='bfInspect';b.className='sib';
  b.textContent='Vitrifiyeyi düzenle';b.onclick=()=>open(f);  const original=[...host.children];
  const box=document.createElement('section');box.id='bfPart';
  const top=document.createElement('div');top.className='bfSummary';
  const info=document.createElement('div'),heading=document.createElement('strong'),details=document.createElement('small');
  const p=B.spec(f);
  heading.textContent=B.titles[f.kind];
  details.textContent=size(f)+' · '+fmt(f.angle||0)+'°';
  info.append(heading,details);
  const preview=document.createElement('canvas');top.append(preview,info);
  const footer=document.createElement('small');
  footer.textContent=B.models(f.kind)[p.model]+(f.kind==='squat'?'':' · '+B.metals[p.metal][0]);
  box.append(top,footer,b);
  const controls=document.createElement('div');controls.className='bfPair';
  const dims=document.createElement('div');dims.className='bfPair';
  const toggles=document.createElement('div');toggles.className='bfCheck';
  for(const el of original){
   if(el.matches('button[onclick]')){
    const action=el.getAttribute('onclick');
    if(action.includes('remove')){el.classList.add('bfDelete');continue}
    if(action.includes('resize')){dims.append(el);continue}
    controls.append(el);
   }else if(el.matches('label')){
    (el.querySelector('[type=number]')?dims:toggles).append(el);
   }
  }
  box.append(controls);
  if(dims.children.length)box.append(dims);
  box.append(toggles);
  for(const el of original)if(el.id==='furnitureLock'||el.classList.contains('bfDelete'))box.append(el);
  host.replaceChildren(box);
  if(preview.clientWidth)thumb(f,preview);
 };
 document.getElementById('t-fixture').onclick=()=>open();
 window.BathStudio={open,close:()=>dialog.close()};
})();
