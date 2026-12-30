(()=>{
 'use strict';
 const B=BathFittings,M=BathView;
 const dialog=document.createElement('dialog');
 dialog.id='bathStudio';dialog.setAttribute('aria-labelledby','bfTitle');
 dialog.innerHTML='<header><h2 id="bfTitle">Banyo ve vitrifiye</h2><div id="bfTabs"><button data-list="placed">Plandakiler</button><button data-list="new">Katalog</button></div><button id="bfClose" aria-label="Kapat">×</button></header>'+
  '<div id="bfMain"><nav id="bfList" aria-label="Vitrifiyeler"></nav><section id="bfView"><div id="bfModes"><button data-view="room">Banyo 3B</button><button data-view="item">Ürün 3B</button><button data-view="plan">Plan</button></div><canvas id="bfCanvas" aria-label="Vitrifiye önizlemesi"></canvas><div id="bfTools"><span id="bfInfo"></span><span id="bfStep" hidden></span><button id="bfReset" title="Açıyı sıfırla" aria-label="Açıyı sıfırla">↺</button></div></section><aside id="bfEdit"></aside></div>'+
  '<footer><span id="bfStatus" role="status"></span><button id="bfCancel">Vazgeç</button><button id="bfApply"></button></footer>';
 document.body.append(dialog);
 const q=s=>dialog.querySelector(s),list=q('#bfList'),editor=q('#bfEdit'),canvas=q('#bfCanvas'),status=q('#bfStatus');
 let placed=[],stock=[],tab='new',mode='item',index=0,yaw=.63,pitch=.55,drag,request,room,record;
 const current=()=>(tab==='new'?stock:placed)[index];
 const supported=f=>B.types.includes(f?.kind)||D.kitchen(f);
 const fields=f=>f.bathFinish=B.spec(f);
 const fmt=v=>(+v).toLocaleString('tr-TR',{maximumFractionDigits:4});
 const size=f=>fmt(f.w)+' × '+fmt(f.d)+' cm';
 const key=f=>JSON.stringify([f.kind,B.spec(f),f.w,f.d,f.bathPort||null,f._outlet||null,!!f.wcException]);
 const dirty=()=>placed.filter((f,i)=>key(f)!==record[i].finish);
 const uniqueSizes=k=>{
  const a=PlanLibraryCore.items[k]?.sizes||[];
  return a.filter((s,i)=>a.findIndex(v=>s[0]===v[0]&&s[1]===v[1])===i);
 };
 const D=DrainEditor;
 const menu=document.createElement('div');
 menu.id='bfContext';menu.setAttribute('popover','auto');
 function context(id,x,y,local=false){
  const f=(local?placed:G.fixtures).find(p=>p.id===id);
  if(!f||!supported(f)||(!local&&dialog.open))return false;
  menu.hidePopover?.();
  const host=local?dialog:document.getElementById('roofDialog');
  const label=document.createElement('strong');label.textContent=D.title(f)+' · '+size(f);
  const action=document.createElement('button');
  action.textContent=f.locked?'Planda kilitli':D.kitchen(f)?'Gideri düzenle':'Vitrifiyeyi değiştir';
  action.disabled=!!f.locked;
  action.onclick=()=>{
   menu.hidePopover();
   if(local){index=placed.indexOf(f);render(false)}else open(f);
   const ctrl=q('#bfReplace')||q('#bfEdit fieldset button[aria-pressed=true]')||q('#bfServices');
   ctrl?.focus({preventScroll:true});
  };
  menu.replaceChildren(label,action);host.append(menu);
  menu.style.left=menu.style.top='0px';menu.showPopover();
  menu.style.left=Math.max(6,Math.min(x+2,innerWidth-menu.offsetWidth-6))+'px';
  menu.style.top=Math.max(6,Math.min(y+2,innerHeight-menu.offsetHeight-6))+'px';
  return true;
 }
 canvas.oncontextmenu=e=>{
  e.preventDefault();
  if(mode==='plan'||tab!=='placed'||drag)return;
  const id=M.pick(canvas,e.clientX,e.clientY);
  if(id)context(id,e.clientX,e.clientY,true);
 };
 function replacement(f){
  const list=J.wc(f)?['wc',isPref()?'prefWallWC':'wallwc']:
   ['prefPedestal','basin','vanity','bathDouble'].includes(f.kind)?[isPref()?'prefPedestal':'basin','vanity','bathDouble']:[];
  if(!list.length)return;
  const types=Array.from(new Set([f.kind,...list])).filter(k=>PlanLibraryCore.items[k]);
  const label=document.createElement('label'),select=document.createElement('select');
  label.className='bfType';label.textContent='Ürün tipi';select.id='bfReplace';
  for(const k of types)select.add(new Option(B.titles[k],k));
  select.value=f.kind;select.disabled=!!f.locked;
  select.onchange=()=>{
   const k=select.value;if(f.locked||f.kind===k)return;
   const orig=record[index].original;
   const [w,d]=orig.kind===k?[orig.w,orig.d]:uniqueSizes(k)[0];
   const p=J.drain(f);
   f.kind=k;resize(f,w,d);
   if(!p.fixed){
    const off=orig.kind===k?J.drain(orig):{x:0,y:['vanity','basin'].includes(k)?d*.05:k==='prefPedestal'?d*.07:0};
    const custom=f._outlet||Number.isFinite(orig.bathPort?.dx)||(!G.building?.active&&G.foundation?.plumbing?.reservations?.linked?.some(q=>q.id===f.id&&q.dx!=null));
    f._outlet=custom?p:off;
   }
   fields(f);navigation();controls();view(false);editor.scrollTop=0;
  };
  label.append(select);editor.append(label);
 }
 function kitchenPlan(c,f){
  c.fillStyle='#fafcfc';c.strokeStyle='#406171';c.lineJoin='round';
  const w=f.w,d=f.d;
  function rect(x,y,a,b,r,fill){
   c.beginPath();c.roundRect(x,y,a,b,r);c.fillStyle=fill;c.fill();c.stroke();
  }
  rect(0,0,w,d,1.6,'#ecf1f1');
  if(f.kind==='dishwasher'){
   rect(.035*w,.04*d,.93*w,.8*d,1,'#dae5e8');
   rect(.035*w,.87*d,.93*w,.10*d,.6,'#fff');rect(.3*w,.9*d,.4*w,.028*d,.4,'#547079');
  }else{
   const n=f.kind==='sinkDouble'?2:1;
   for(let i=0;i<n;i++){
    const a=w/n,x=i*a;
    rect(x+.07*a,.14*d,.86*a,.79*d,3,'#fff');rect(x+.11*a,.18*d,.78*a,.71*d,3,'#dae7ea');
    rect(x+.46*a,.05*d,.08*a,.22*d,.8,'#a0b6bc');
   }
  }
 }
 const drain=DrainEditor.bind(canvas,f=>dialog.open&&mode==='plan'&&current()===f,(f,moving)=>{
  if(!moving){touch();return}
  const o=J.drain(f),[a,b]=f.kind==='shower'?J.corner(f).from(o):[o.x+f.w/2,o.y+f.d/2];
  q('#bfDrainX').value=fmt(a);q('#bfDrainY').value=fmt(b);
  preview();
 });
 dialog.addEventListener('close',()=>{drain.cancel();if(menu.matches(':popover-open'))menu.hidePopover()});

 function open(f,link=null){
  drain.cancel();record=[];placed=[];
  for(const old of [...G.fixtures].filter(supported).sort((a,b)=>Number(D.kitchen(a))-Number(D.kitchen(b)))){
   record.push({id:old.id,original:old,finish:key(old),snapshot:JSON.stringify(old)});
   const copy={...old};fields(copy);placed.push(copy);
  }
  const kinds=isPref()?['wc','prefPedestal']:['wallwc','basin','wc'];
  stock=[...kinds,'vanity','bathDouble','shower','washer','bathScreen','bathtub','squat',...(isPref()?['prefWallWC']:[])].filter(k=>PlanLibraryCore.items[k]).map(kind=>{
   const [w,d]=uniqueSizes(kind)[0];
   const p={id:'preview-'+kind,kind,x:0,y:0,w,d,angle:0,mirror:false};
   fields(p);if(kind==='shower'){p.bathFinish.model='corner';p.bathPort={nearCorner:true}}return p;
  });
  tab=f&&placed.some(x=>x.id===f.id)?'placed':'new';
  index=tab==='placed'?placed.findIndex(x=>x.id===f.id):0;
  if(link&&stock.some(p=>p.kind===link.kind)){
   index=stock.findIndex(p=>p.kind===link.kind);
   Object.assign(stock[index],link);
  }
  mode=tab==='placed'&&M.roomOf(current())?'room':'item';
  if(!dialog.open)dialog.showModal();render(true);editor.scrollTop=0;
 }
 function thumb(f,c){
  if(D.kitchen(f)){
   c.width=136;c.height=128;
   const ctx=c.getContext('2d'),s=114/Math.max(f.w,f.d);
   ctx.translate(68-f.w*s/2,64-f.d*s/2);ctx.scale(s,s);ctx.lineWidth=2/s;kitchenPlan(ctx,f);return
  }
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
   label.textContent=D.title(f);small.textContent=(D.kitchen(f)?'Mutfak · ':'')+size(f);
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
    if(key==='size')resize(f,...uniqueSizes(f.kind)[Number(k)]);
    else if(key==='side'){
     const c=J.connection(f);f.bathPort={...f.bathPort,side:k,axis:+(J.span(f,k)*c.axis/c.length).toFixed(4)};
    }
    else f.bathFinish[key]=k;
    const pos=editor.scrollTop;controls();view(false);editor.scrollTop=pos;
    const node=list.children[index];node.querySelector('small').textContent=size(f);
    thumb(f,node.querySelector('canvas'));
    editor.querySelector('[data-property="'+key+'"][data-value="'+k+'"]')?.focus({preventScroll:true});
   };
   if(key==='side'&&tab==='placed'){
    const f=current(),c=J.connection(f),w=J.wall(f,k,c.axis/c.length*J.span(f,k));
    if(!w){b.disabled=true;b.title='Bu kenarda duvar yok.'}
   }
   div.append(b);
  }
  editor.append(div);
 }
 // Measure the projected window gap at the two walls behind a corner enclosure.
 // Reveal and frame dimensions are not part of the plan opening.
 function windowGap(f,room){
  if(!room||f.kind!=='shower'||['open','tray'].includes(B.spec(f).model))return null;
  const a=f.angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a),sign=f.mirror?-1:1;
  const axis=p=>[(p.x-f.x)*sign*c+(p.y-f.y)*sign*s+f.w/2,-(p.x-f.x)*s+(p.y-f.y)*c+f.d/2];
  let best=Infinity;
  for(const {e} of room.geo.kenar){
   const A=axis({x:e.a.x+e.nx*e.k/2,y:e.a.y+e.ny*e.k/2}),Z=axis({x:e.b.x+e.nx*e.k/2,y:e.b.y+e.ny*e.k/2});
   const close=(j,n)=>[0,n].some(limit=>Math.abs(A[j]-limit)<.05&&Math.abs(Z[j]-limit)<.05);
   const i=close(1,f.d)?0:close(0,f.w)?1:-1;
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
 const J=BathPorts;
 function field(root,id,title,value,min,max,update,disabled=false){
  const label=document.createElement('label'),el=document.createElement('input');
  label.textContent=title;el.id='bf'+id;el.type='text';el.inputMode='decimal';el.value=fmt(value);
  el.disabled=!!current().locked||disabled;label.append(el);root.append(label);
  el.oninput=()=>{
   const s=el.value.trim(),num=Number(s.replace(',','.'));
   const ok=/^\d+(?:[.,]\d{0,4})?$/.test(s)&&num>=min&&num<=max;
   el.setAttribute('aria-invalid',String(!ok));
   if(!ok){status.textContent=title+' için '+fmt(min)+' – '+fmt(max)+' cm girin.';q('#bfApply').disabled=true;return}
   update(num);touch();
  };
  el.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();el.blur()}};
  return el;
 }
 function group(title){
  const box=document.createElement('fieldset'),h=document.createElement('legend');
  box.className='bfFields';h.textContent=title;box.append(h);editor.append(box);return box;
 }
 function note(text,style=''){
  const el=document.createElement('small');el.className='bfNote '+style;el.textContent=text;editor.append(el);return el;
 }
 function touch(){
  const f=current(),pos=editor.scrollTop,focus=document.activeElement,old=focus?.value,start=focus?.selectionStart;
  const invalid=[...editor.querySelectorAll('[aria-invalid=true]')].map(i=>[i.id,i.value]);
  controls();view(false);editor.scrollTop=pos;
  const node=list.children[index];node.querySelector('small').textContent=size(f);thumb(f,node.querySelector('canvas'));
  for(const [id,v] of invalid){const i=document.getElementById(id);if(i){i.value=v;i.setAttribute('aria-invalid','true');q('#bfApply').disabled=true}}
  if(focus?.matches('input[type=text]')&&focus.id){
   const i=document.getElementById(focus.id);if(i){i.value=old;i.focus({preventScroll:true});i.setSelectionRange(start,start)}
  }
 }
 function resize(f,w,d){
  if(tab==='new'){f.w=w;f.d=d;return}
  const ref=record[index].original;
  Object.assign(f,((p)=>({w:p.w,d:p.d,x:p.x,y:p.y}))(J.resize(ref,w,d)));
 }
 function plumbing(f,adding){
  const shower=f.kind==='shower',wash=f.kind==='washer',locked=f.locked;
  if(shower||wash){
   const c=J.connection(f),labels={};
   if(shower){
    for(const side of J.sides)labels[side]=J.name(f,side);
    option('Batarya duvarı · planda','side',labels,c.side);
   }
   const box=group((wash?'Temiz su girişi':'Batarya aksı')+' · cm');
   const horizontal=['back','front'].includes(c.side);
   const from=J.coords(f,horizontal?-f.w/2:0,horizontal?0:-f.d/2);
   const label=Math.abs(from.x-f.x)>Math.abs(from.y-f.y)?(from.x<f.x?'Soldan':'Sağdan'):(from.y<f.y?'Üstten':'Alttan');
   field(box,'Axis',label,c.axis,0,c.length,n=>{f.bathPort={...f.bathPort,axis:n}});
   const hint=document.createElement('span');hint.textContent=wash?'Makine arkasında':'Duş kenarından';box.append(hint);
   if(!adding){
    const fixed=G.foundation?.plumbing?.points?.find(a=>a.source==='water:'+f.id&&(a.method!=='Aday'||/Elle/.test(a.origin||'')));
    if(fixed)note('Tesisatta elle sabitlenmiş su noktası korunur. Aksı Noktalar sekmesinde kontrol edin.','bfWarn');
    if(c.issue)note(c.issue+' Duvarı ve ürün yönünü kontrol edin.','bfWarn');
    else note(J.name(f,c.side)+' duvar · '+(c.wall.s.dis?'dış cephe':'iç bölme')+(shower?' · sıcak ve soğuk su':''));
   }
  }
  if(J.wc(f)){
   const msg=adding?'Prefabrikte öncelik dış duvarda, vasistas altında ayaklı klozettir.':J.issue(f);
   if(!adding||isPref())note(msg||'Vasistas aksında · dış duvar',msg&&!adding?'bfWarn':'');
   if(!adding&&(msg||f.wcException)){
    const l=document.createElement('label'),i=document.createElement('input');
    l.className='bfException';i.id='bfException';i.type='checkbox';i.checked=!!f.wcException;i.disabled=!!locked;
    i.onchange=()=>{f.wcException=i.checked;controls();view(false)};l.append(i,'Bu projede özel yerleşim');editor.append(l);
   }
  }
  if(!D.wet(f))return;
  const o=J.drain(f);
  if(o.wcBack){
   note('Arkadan çıkış · '+(o.wcHeight==null?'Yükseklik girilmedi':'Bitmiş zeminden '+o.wcHeight.toLocaleString('tr-TR')+' cm')+'. Çıkış tipini ve yüksekliğini Su tesisatı → Beton boşlukları bölümünden düzenleyin.');
   return;
  }
  const ref=shower?J.corner(f):null;
  if(shower&&!o.fixed){
   const tools=group('Gider konumu');
   const choose=(title,pos,code)=>{
    const b=document.createElement('button');b.textContent=title;b.id='bf'+code;b.disabled=!!locked;
    b.onclick=()=>{f._outlet=pos;mode='plan';touch()};tools.append(b);
   };
   choose(ref.dual?'Duvar köşesi':'Köşeye al',J.near(f),'Near');
   choose('Merkeze al',{x:0,y:0},'Middle');
   const row=group('Ölçü başlangıcı · planda');
   for(const sx of [-1,1])for(const sy of [-1,1]){
    const a=J.corner({...f,bathPort:{cornerX:sx,cornerY:sy}});
    const b=document.createElement('button');b.textContent=[a.x,a.y].sort((x,y)=>Number(['Sol','Sağ'].includes(x))-Number(['Sol','Sağ'].includes(y))).join(' ');
    b.setAttribute('aria-pressed',ref.sx===sx&&ref.sy===sy);b.disabled=!!locked;
    b.onclick=()=>{f.bathPort={...f.bathPort,cornerX:sx,cornerY:sy};f._outlet=J.near(f);mode='plan';touch()};row.append(b);
   }
  }
  const g=group((['bathDouble','sinkDouble'].includes(f.kind)?'Ortak gider':'Gider merkezi')+' · cm');
  const fromX=J.coords(f,-f.w/2,0),fromY=J.coords(f,0,-f.d/2);
  const dir=p=>Math.abs(p.x-f.x)>Math.abs(p.y-f.y)?(p.x<f.x?'Soldan':'Sağdan'):(p.y<f.y?'Üstten':'Alttan');
  const update=(x,y)=>{f._outlet={x:+x.toFixed(4),y:+y.toFixed(4)}};
  if(shower){
   const [a,b]=ref.from(o);
   field(g,'DrainX',ref.x+(ref.dual?' duvardan':' kenardan'),a,0,f.w,n=>{f._outlet=ref.at(n,b)},o.fixed);
   field(g,'DrainY',ref.y+(ref.dual?' duvardan':' kenardan'),b,0,f.d,n=>{f._outlet=ref.at(a,n)},o.fixed);
   note(o.fixed?'Elle sabitli. Noktalar sekmesinden düzenleyin.':'Köşe önerisi 20 × 20 cm. Ürünün sifon çizimine göre iki ölçüyü değiştirin.');
   return;
  }
  field(g,'DrainX',dir(fromX),f.w/2+o.x,0,f.w,n=>update(n-f.w/2,o.y),o.fixed);
  field(g,'DrainY',dir(fromY),f.d/2+o.y,0,f.d,n=>update(o.x,n-f.d/2),o.fixed);
  note(o.fixed?'Gider elle sabitlendi. Su tesisatı → Noktalar üzerinden düzenleyin.':wash?'Makine kenarından ölçülür. Gider ve temiz su girişi ayrı noktalardır.':'Ürün kenarlarından ölçülür. Gider yerini ürün çizimiyle doğrulayın.');
 }
 function invalid(f,all){
  if(!D.wet(f))return '';
  const o=J.drain(f),c=J.connection(f);
  if(!o.fixed&&(Math.abs(o.x)>f.w/2+.0001||Math.abs(o.y)>f.d/2+.0001))return 'Gideri ürün sınırı içine alın.';
  if(['shower','washer'].includes(f.kind)&&(c.axis<0||c.axis>c.length))return 'Bağlantı aksı seçilen kenarı aşıyor.';
  if(f.kind==='shower'&&Math.min(c.axis,c.length-c.axis)<Math.min(1.55,.016*Math.min(f.w,f.d)))return 'Batarya profili kenardan taşıyor. Aksı içeri alın.';
  if(tab==='placed'){
   const orig=record[placed.indexOf(f)].original;
   if(f.kind==='shower'&&c.issue&&(c.side!==J.connection(orig).side||f.bathPort?.axis!==orig.bathPort?.axis))return c.issue;
   if(orig.kind!==f.kind||orig.w!==f.w||orig.d!==f.d)return FoundationUI.checkFixture(f,all);
  }
  return '';
 }
 function controls(){
  const f=current(),p=B.spec(f),k=f.kind,adding=tab==='new',sizes=uniqueSizes(k);
  editor.replaceChildren();
  const heading=document.createElement('h3');heading.textContent=D.title(f);editor.append(heading);
  const dim=document.createElement('p');dim.textContent=size(f)+(f.locked?' · Kilitli':'');editor.append(dim);
  if(k==='shower'){
   const g=group('Özel ölçü · cm'),max=PlanLibraryCore.maxDimension(k);
   field(g,'Width','En',f.w,1,max,n=>resize(f,n,f.d));
   field(g,'Depth','Derinlik',f.d,1,max,n=>resize(f,f.w,n));
  }
  if(!adding)replacement(f);
  if((adding||['shower','vanity','bathDouble'].includes(k))&&sizes.length>1)option('Ölçü','size',sizes.map(([w,d])=>fmt(w)+' × '+fmt(d)),String(sizes.findIndex(s=>s[0]===f.w&&s[1]===f.d)));
  if(!D.kitchen(f)&&Object.keys(B.models(k)).length>1)option(k==='shower'?'Duş tipi':k==='bathScreen'?'Cam':'Form','model',B.models(k),p.model);
  if(k==='vanity'||k==='bathDouble')option('Dolap yüzeyi','wood',B.woods,p.wood);
  if(!D.kitchen(f)&&k!=='squat'&&k!=='washer')option(k==='prefWallWC'||k==='wallwc'?'Kumanda paneli':k==='shower'?(p.model==='open'||p.model==='tray'?'Duş seti':'Profil ve duş seti'):k==='bathScreen'?'Profil':k==='wc'?'Düğme':'Batarya','metal',B.metals,p.metal);
  const before=editor.lastElementChild;
  plumbing(f,adding);
  if(D.wet(f)){
   const link=document.createElement('button');link.id='bfServices';link.textContent='Su ve giderler ↓';
   link.onclick=()=>{before.nextElementSibling?.scrollIntoView({block:'start',behavior:'instant'});mode='plan';view()};
   dim.after(link);
  }
  if(f.locked)for(const b of editor.querySelectorAll('button'))b.disabled=true;
  const gap=adding?null:windowGap(f,M.roomOf(f));
  if(gap!==null){
   const note=document.createElement('p');note.id='bfGap';
   note.textContent=gap<-.005?'Pencere açıklığıyla izdüşümde '+fmt(-gap)+' cm çakışma var.':'Pencere açıklığına '+fmt(Math.max(0,gap))+' cm kaldı. Kasa payını kontrol edin.';
   editor.append(note);
  }
  const n=dirty().length;
  q('#bfApply').textContent=adding?'Plana yerleştir':'Değişiklikleri uygula';
  const all=G.fixtures.map(v=>placed.find(x=>x.id===v.id)||v);
  const issue=(adding?[f]:dirty()).map(v=>invalid(v,all)).find(Boolean);
  q('#bfApply').disabled=!!issue||!adding&&!n;
  q('[data-list="new"]').disabled=!adding&&!!n;
  const alarm=gap<-.005?q('#bfGap').textContent:!adding&&!f.wcException&&J.issue(f);
  status.classList.toggle('bfAlert',!!(issue||alarm));
  status.textContent=issue||alarm||(adding?'Yerleştirirken R ile döndürün, M ile aynalayın.':n?n+' ürün değişti. Uygulamadan önce tesisat akslarını kontrol edin.':f.locked?'Düzenlemek için planda kilidi açın.':'Gider ve bağlantı ölçüleri için Su ve giderler’i açın.');
 }
 function reset(){
  yaw=mode==='room'?.21:.57;pitch=mode==='room'?.80:current().kind==='squat'?1.1:.50;
 }
 function preview(fast=false){
  if(!dialog.open)return;
  const f=current(),item={...f,x:0,y:0,angle:0,_outlet:J.drain(f),_glass:f.kind==='shower'?J.glass(f):null};
  if(mode==='plan'){
   const o=item._outlet;
   drain.render(f,c=>D.kitchen(f)?kitchenPlan(c,item):B.paint(c,item,{}, {guide:true,drainOverlay:D.wet(f)}));
   if(D.wet(f)){
    const locked=o.fixed||f.locked;
    q('#bfInfo').textContent=(locked?'Kilitli · ':'')+D.caption(f,o);
    canvas.setAttribute('aria-label',D.title(f)+' gideri · '+D.caption(f,o)+(locked?' · Sabit':' · Ok tuşlarıyla 1 cm taşı'));
    q('#bfStep').textContent=o.wcBack?'Arkadan çıkış':locked?'Sabit gider':'Sürükle · 1 cm';
   }
   return;
  }
  if(mode==='room'){
   const set=placed.filter(x=>CounterCut.inside(x,room.poly));
   M.draw(canvas,set,{room,yaw,pitch,fast});
  }else M.draw(canvas,[item],{yaw,pitch,fast});
 }
 function view(setAngle=true){
  const f=current();room=tab==='placed'&&!D.kitchen(f)&&M.roomOf(f);
  if(D.kitchen(f))mode='plan';
  if(mode!=='plan'){canvas.tabIndex=-1;canvas.setAttribute('aria-label','Vitrifiye önizlemesi')}
  q('#bfStep').hidden=mode!=='plan'||!D.wet(f);
  if(!room&&mode==='room')mode='item';
  if(setAngle)reset();
  for(const b of dialog.querySelectorAll('[data-view]')){
   b.hidden=b.dataset.view==='room'&&!room||b.dataset.view==='item'&&D.kitchen(f);
   b.setAttribute('aria-pressed',b.dataset.view===mode);
  }
  q('#bfReset').hidden=mode==='plan';
  const label=mode==='room'?(room.r.ozelAd||room.r.ad||'Banyo'):size(f);
  q('#bfInfo').textContent=mode==='plan'&&D.wet(f)?'Turuncu gider'+(['shower','washer'].includes(f.kind)?' · Mavi su girişi':''):label+(mode!=='plan'?(tab==='placed'?' · Sürükle ve döndür · Sağ tıkla değiştir':' · Sürükleyerek döndürün'):'');
  canvas.style.cursor=mode==='plan'?'default':'grab';
  preview();
 }
 function render(setAngle){navigation();controls();view(setAngle);editor.scrollTop=0}
 for(const b of dialog.querySelectorAll('[data-list]'))b.onclick=()=>{
  if(tab===b.dataset.list)return;
  tab=b.dataset.list;index=0;mode=tab==='new'?'item':'room';render(true);
 };
 for(const b of dialog.querySelectorAll('[data-view]'))b.onclick=()=>{mode=b.dataset.view;view()};
 q('#bfReset').onclick=()=>view();
 q('#bfCancel').onclick=q('#bfClose').onclick=()=>dialog.close();
 q('#bfApply').onclick=()=>{
  if(tab==='new'){
   const f=current(),port={...f.bathPort};
   if(f._outlet)Object.assign(port,{dx:f._outlet.x,dy:f._outlet.y});
   if(!Fixtures.beginLibrary(f.kind,f.w,f.d,f.angle,f.mirror,!!f.repeat,B.spec(f),Object.keys(port).length?port:null)){status.textContent='Ölçüleri kontrol edin.';return}
   dialog.close();return;
  }
  const changes=dirty(),pairs=changes.map(f=>[G.fixtures.find(p=>p.id===f.id),f,record[placed.indexOf(f)]]);
  if(pairs.some(([target,f,ref])=>!target||target.locked||JSON.stringify(target)!==ref.snapshot)){
   status.textContent='Plan değişti. Paneli kapatıp ürünü tekrar seçin.';return;
  }
  if(changes.length&&!Studio.edit(()=>{for(const [target,s] of pairs){
    const prior={...target};
    Object.assign(target,{kind:s.kind,x:s.x,y:s.y,w:s.w,d:s.d});
    if(!D.kitchen(s))target.bathFinish=B.spec(s);
    if(s.bathPort)target.bathPort={...s.bathPort};
    if(s.wcException)target.wcException=true;else delete target.wcException;
    if(prior.kind!==s.kind){
     const link=G.building?.active>0?null:G.foundation?.plumbing?.reservations?.linked?.find(a=>a.id===target.id&&a.kind===prior.kind);
     if(link){link.kind=s.kind;delete link.datum}
    }
    if(s._outlet)FoundationUI.saveDrain(target,s._outlet);
    FoundationUI.syncFitting(target,prior);
   }})){
   status.textContent='Değişiklik uygulanamadı. Planı kontrol edin.';return;
  }
  dialog.close();
  if(document.getElementById('roofDialog')?.open)RoofStudio.render();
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
  if(G.seciliTip!=='fixture'||!supported(f)||D.kitchen(f)||!host)return;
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
  footer.textContent=B.models(f.kind)[p.model]+(['squat','washer'].includes(f.kind)?'':' · '+B.metals[p.metal][0]);
  box.append(top,footer,b);
  if(D.wet(f)){
   const service=document.createElement('small'),o=J.drain(f);
   service.textContent=o.wcBack?'Arkadan çıkış · '+(o.wcHeight==null?'Yükseklik bekleniyor':'Bitmiş zeminden '+o.wcHeight.toLocaleString('tr-TR')+' cm'):'Gider · '+D.caption(f,o);
   if(['shower','washer'].includes(f.kind))service.textContent+=' · '+J.connection(f).title;
   box.append(service);
   if(!f.wcException&&J.issue(f)){const m=document.createElement('small');m.textContent=J.issue(f);m.style.color='#945a19';box.append(m)}
  }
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
  if(dims.children.length&&f.kind!=='shower')box.append(dims);
  box.append(toggles);
  for(const el of original)if(el.id==='furnitureLock'||el.classList.contains('bfDelete'))box.append(el);
  host.replaceChildren(box);
  if(preview.clientWidth)thumb(f,preview);
 };
 document.getElementById('t-fixture').onclick=()=>open();
 window.BathStudio={open,context,close:()=>dialog.close()};
})();
