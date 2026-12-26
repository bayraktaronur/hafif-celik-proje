(()=>{
function centerWindowPanel(e){
 const R=pfRunOf(getSeg(e.segId)),r=R?.run,it=r?.items.find(i=>i.seg.id===e.segId);
 if(!it)return Studio.toast('Panel hattı bulunamadı.',true);
 const start=Math.max(r.s0,it.off),end=Math.min(r.L-r.s1,it.off+it.L),mid=(start+end)/2;
 const width=e.en===160?166:PF.PANEL;
 const side=(end-start-width)/2;
 if(e.en>width||side<-.001||side>.001&&side<10)return Studio.toast('Bu bölümde eşit yan parçalar için yeterli yer yok.',true);
 if(G.elemanlar.some(o=>o!==e&&o.segId===e.segId))return Studio.toast('Bu bölümde başka bir açıklık var. Panel sırasını elle düzenleyin.',true);
 const left=[];
 let rest=side;
 while(rest>PF.PANEL+.001){const piece=rest-PF.PANEL<10?PF.YARIM:PF.PANEL;left.push(piece);rest-=piece}
 if(rest>.001)left.push(rest);
 const parts=[...left,width,...left.slice().reverse()];
 const outside=(a,b)=>r.slots.map(p=>Math.min(b,p.b)-Math.max(a,p.a)).filter(w=>w>.001);
 const widths=[...outside(r.s0,start),...parts,...outside(end,r.L-r.s1)];
 if(widths.some(w=>w<9.999))return Studio.toast('Komşu bölümde 10 cm altı kesim oluşuyor.',true);
 const ok=Studio.edit(()=>{
 e.t=((it.rev?it.L-(mid-it.off):mid-it.off)-e.en/2)/it.L;
 Prefab.rebuildLayout(r,widths.map(w=>({w})),{moveOpenings:false,local:true});
 r.owner.pnlCfg.flexible=true;
 });
 if(ok)Studio.toast('Pencere paneli ortalandı · '+parts.map(w=>w.toLocaleString('tr-TR')).join(' + ')+' cm');
}

const menu=document.createElement('div');menu.id='openingActions';menu.hidden=true;document.body.append(menu);
const close=()=>{menu.hidden=true;menu.replaceChildren()};
let down;
window.addEventListener('pointerdown',ev=>{
 if(menu.contains(ev.target))return;
 close();down=ev.target===cv&&ev.button===2&&G.tool==='sec'&&!G.drawing?{x:ev.clientX,y:ev.clientY}:null
},true);
window.addEventListener('pointermove',ev=>{if(down&&Math.hypot(ev.clientX-down.x,ev.clientY-down.y)>4)down=null},true);
window.addEventListener('keydown',ev=>{if(!menu.hidden&&ev.key!=='Tab'){ev.stopPropagation();if(ev.key==='Escape')close()}},true);
window.addEventListener('blur',close);window.addEventListener('resize',close);
cv.addEventListener('wheel',close);
window.addEventListener('contextmenu',ev=>{
 if(ev.target!==cv||G.drawing||G.dragging||G.panning||G.tool!=='sec'||document.querySelector('#psMeter,dialog[open],.mbg.open'))return;
 if(PostDraw.mode&&PostDraw.mode!=='pick')return;
 if(!down||Math.hypot(ev.clientX-down.x,ev.clientY-down.y)>4)return;
 down=null;
 const r=cv.getBoundingClientRect(),px=ev.clientX-r.left,py=ev.clientY-r.top,pt=toCm(px,py);
 const h=Prefab.hitPlan(px,py),opening=G.elemanlar.includes(h?.obj)?h.obj:null;
 const stop=()=>{ev.preventDefault();ev.stopImmediatePropagation();G.panning=false};
 if(!opening&&PostDraw.inspectPoint(pt)){stop();return}
 const note=TextNotes.hit(pt),fixture=Fixtures.hit(pt);
 const counter=(G.counters||[]).slice().reverse().find(c=>Kitchen.effective(c).contains(pt));
 const tip=opening?'eleman':note?'annotation':h?.tip==='dim'?'dim':fixture?'fixture':counter?'counter':
   h?.tip==='room-lbl'?'room':h?.tip?.startsWith('mid-')?'seg':h?.tip;
 const obj=({annotation:note,fixture,counter})[tip]||h?.obj;
 if(!obj)return;
 stop();PostDraw.close();
 const seg=opening?getSeg(opening.segId):tip==='seg'?obj:null;
 const pair=isPref()&&seg&&seg.tip!=='veranda'?pfRunOf(seg):null;
 const run=pair?.run,it=pair?.item;
 const along=run&&(opening?it.off+(it.rev?it.L*(1-opening.t)-opening.en/2:opening.t*it.L+opening.en/2):(pt.x-run.ax)*run.ux+(pt.y-run.ay)*run.uy);
 const index=run?run.slots.findIndex(p=>along>=p.a-.001&&along<=p.b+.001):-1;
 Studio.tab('properties');
 if(document.body.classList.contains('command-inspector-closed'))document.getElementById('commandInspectorToggle')?.click();
 G.selSegs=[];G.selPanels=[];G.panelAnchor=null;G.seciliDimRow=h?.dim?.row||null;
 const panel=!opening&&index>=0&&G.selectionMode==='panel';
 if(panel)Prefab.select(run.owner.id,index);
 else{
  G.secili=tip==='seg'&&pair?pfWallPick(obj):obj;G.seciliTip=tip;G.snapPt=null;
  updateSidebar();draw();
 }
 const scroll=document.querySelector('.inspector-scroll');if(scroll)scroll.scrollTop=0;
 if(!opening&&!seg)return;
 const e=G.secili,door=opening?.tip_==='kapi';
 const moves=()=>{
  if(index<0)return;
  const vertical=Math.abs(run.uy)>Math.abs(run.ux),sign=Math.sign(vertical?run.uy:run.ux);
  for(const side of [-1,1]){
   const dir=sign*side;
   const label=vertical?(side<0?'↑ Yukarı taşı':'↓ Aşağı taşı'):(side<0?'← Sola taşı':'→ Sağa taşı');
   const b=item(label,()=>{close();Prefab.moveNeighbor(run.owner.id,index,dir,opening?.id)});
   b.disabled=!run.slots[index+dir];
   b.title=b.disabled?'Bu yönde komşu panel yok':'Komşu panelle tüm açıklıkları birlikte değiştir';
  }
 };
 const fit=()=>{menu.style.left=Math.max(4,Math.min(ev.clientX,innerWidth-menu.offsetWidth-8))+'px';menu.style.top=Math.max(4,Math.min(ev.clientY,innerHeight-menu.offsetHeight-8))+'px'};
 const title=text=>{menu.replaceChildren();const t=document.createElement('strong');t.textContent=text;menu.append(t)};
 const item=(label,fn)=>{const b=document.createElement('button');b.textContent=label;menu.append(b);b.onclick=()=>{if(G.secili!==e||(opening&&!G.elemanlar.includes(e)))return close();fn()};return b};
 const size=()=>requestAnimationFrame(()=>{
  const input=document.querySelector('#atLink .oe-size [name=heightCm]');
  if(input){input.focus();input.select()}
 });
 const action=(label,fn)=>item(label,()=>{close();fn()});
 menu.hidden=false;
 if(opening){
  title((e.service?'Servis boşluğu':door?'Kapı':'Pencere')+' · '+e.en+' × '+e.yuk+' cm');
  if(!e.service){
   action('Ölçüyü düzenle',size);
   const [w,h]=door?[e.en===90?80:90,205]:[120,e.en===120&&e.yuk===180?120:180];
   action(w+' × '+h+' cm yap',()=>{if(!OpeningEdit.resize(e,w,h))size()});
   if(isPref())action('Modeli değiştir…',()=>OpeningEdit.gallery(e));
  }else action('Özellikler',()=>{});
  moves();
  if(!door&&!e.service&&isPref())action('Paneli duvarda ortala',()=>centerWindowPanel(e));
  if(door&&e.kapiTip!=='surme')action('Açılış yönünü çevir',()=>kapiCevir('yan'));
  action('Sil',()=>seciliSil()).style.color='#ff9696';
 }else{
  title(panel?'Panel · '+run.slots[index].w.toLocaleString('tr-TR')+' cm':seg.tip==='veranda'?'Veranda':'Duvar · '+seg.k+' cm');
  action('Özellikler',()=>{});
  if(pair)action('Özel duvar… Ölçü gir',()=>openSpecialWall(seg));
  if(!panel&&index>=0)action('Paneli seç',()=>Prefab.select(run.owner.id,index));
  moves();
 }
 fit();
},true);
})();
// One opening edit in cm for plan and 3D. The shop dimensions are separate, in mm.
window.OpeningEdit=(()=>{
 'use strict';
 const cm=n=>Number(n.toFixed(4)).toLocaleString('tr-TR',{useGrouping:false,maximumFractionDigits:4});
 const parse=s=>/^\d+(?:[.,]\d+)?$/.test(s.trim())?Number(s.replace(',','.')):NaN;
 function prepare(e,en,yuk){
  const wall=getSeg(e.segId);
  if(!wall||e.service||!G.elemanlar.includes(e))throw Error('Açıklığı yeniden seçin.');
  if(![en,yuk].every(n=>Number.isFinite(n)&&n>=1&&n<=5000))throw Error('En ve yükseklik için 1 ile 5000 cm arasında birer sayı girin.');
  const len=_segLen(wall);
  const next={...e,en,yuk,t:en===e.en?e.t:e.t+(e.en-en)/(2*len)};
  const err=Studio.openingError(next);
  if(err)throw Error(err);
  const sill=PanelProduction.sill(next);
  if(sill<0)throw Error('Alt kot sıfırın altına iniyor. Pano ve kapı tedarikinden alt kot belirleyin.');
  PanelProduction.validate({opt:G.opt,e:[next]},msg=>{throw Error(msg+' Pano ve kapı tedarikini kontrol edin.')});
  if(sill+yuk>Number(G.opt.h)+.00001)throw Error('Alt kot ve yükseklik duvarı aşıyor.');
  const cut=next.production?.widthMm/10;
  if(cut>en){
   const msg=Studio.openingError({...next,en:cut,t:next.t+(en-cut)/(2*len)});
   if(msg)throw Error('İmalat boşluğu sığmıyor. '+msg);
  }
  // Update a size code only within the same sash family. Never turn a slider into a casement.
  const group=[['p2','p4','p-120100'],['p1','p3'],['p6','p7']].find(g=>g.includes(e.catalogId));
  const match=group&&OpeningCatalog.find(c=>group.includes(c.id)&&c.en===en&&c.yuk===yuk);
  if(match){
   if(!e.ad||OpeningCatalog.some(c=>group.includes(c.id)&&c.ad===e.ad))next.ad=match.ad;
   next.catalogId=match.id;
  }
  return next;
 }
 function resize(e,en,yuk,fail=msg=>Studio.toast(msg,true)){
  let next,layout;
  try{next=prepare(e,en,yuk);layout=Prefab.resizeLayout(e,next)}catch(error){fail(error.message);return false}
  if(e.en===en&&e.yuk===yuk)return true;
  const spec=Joinery.info(e).spec;
  if(spec){
   if(spec.w&&!confirm('Bu açıklık için '+cm(spec.w)+' × '+cm(spec.h)+' mm özel ürün ölçüsü kayıtlı. Yeni açıklıkta bu ölçü sıfırlansın mı? Donanım korunur.'))return false;
   next.joinery={...spec,w:null,h:null,basis:Joinery.signature(next)};
  }
  const selected=G.secili===e,ok=Studio.edit(()=>{Object.assign(e,next);layout?.()});
  if(!ok){
   const msg=document.getElementById('toast')?.innerText||'Değişiklik uygulanamadı. Pano yerleşimini kontrol edin.';
   if(selected){G.secili=G.elemanlar.find(o=>o.id===e.id);G.seciliTip='eleman';updateSidebar();draw()}
   fail(msg);return false;
  }
  return true;
 }
 function gallery(e){
  OpeningViews.gallery(e.tip_,e,id=>{
   if(G.elemanlar.includes(e)&&id&&id!==e.catalogId)Joinery.changeModel(e,id);
  },true);
 }
 function mount(root,e,view){
  const model=view==='model',door=e.tip_==='kapi';
  const form=document.createElement('form');form.className='oe-size';
  form.setAttribute('aria-label',(door?'Kapı':'Pencere')+' açıklığı');
  form.innerHTML='<div class="oe-values"><label>En (cm)<input name="widthCm" inputmode="decimal" autocomplete="off"></label>'+
   '<label>Yükseklik (cm)<input name="heightCm" inputmode="decimal" autocomplete="off"></label>'+
   '<button type="submit">Uygula</button></div><div class="oe-fast"></div><div class="oe-msg" role="status"></div>';
  const [w,h]=form.querySelectorAll('input'),out=form.querySelector('.oe-msg'),fast=form.querySelector('.oe-fast');
  w.value=cm(e.en);h.value=cm(e.yuk);
  const report=msg=>{out.textContent=msg;out.classList.add('oe-error')};
  const preview=()=>{
   out.classList.remove('oe-error');
   const pair=[w,h].map(input=>input.value.trim().split(/\s*[xX×/]\s*/)).find(v=>v.length===2);
   const [en,yuk]=(pair||[w.value,h.value]).map(parse);
   if(!en||!yuk){out.textContent='Ölçüyü cm olarak girin.';return}
   const sill=PanelProduction.sill({...e,yuk});
   out.textContent=(door?'Merkez sabit':'Alt kot '+cm(sill)+' cm')+' · Üst kot '+cm(sill+yuk)+' cm';
   if(e.guard&&(e.guard.w!==en||e.guard.h!==yuk))out.textContent+=' · Korkuluk '+cm(e.guard.w)+' × '+cm(e.guard.h)+' cm, ayrı ölçü.';
   if(sill<0||sill+yuk>Number(G.opt.h))out.classList.add('oe-error');
  };
  const apply=(en,yuk)=>{
   if(!form.isConnected||!G.elemanlar.includes(e))return;
   if(!resize(e,en,yuk,report))return;
   w.value=cm(en);h.value=cm(yuk);preview();
   if(model){RoofStudio.repaint();ModelInspector.sync()}
   Studio.toast((door?'Kapı':'Pencere')+' · '+cm(en)+' × '+cm(yuk)+' cm · Merkez korundu.');
  };
  const unpack=input=>{
   const pair=input.value.trim().split(/\s*[xX×/]\s*/);
   if(pair.length===2&&pair.every(v=>Number.isFinite(parse(v))))[w.value,h.value]=pair;
  };
  form.onsubmit=ev=>{ev.preventDefault();unpack(w);unpack(h);apply(parse(w.value),parse(h.value))};
  form.onkeydown=ev=>{ev.stopPropagation();if(ev.key==='Escape'){w.value=cm(e.en);h.value=cm(e.yuk);preview();ev.target.blur()}};
  for(const input of [w,h]){
   input.onfocus=()=>input.select();
   input.oninput=ev=>{if(ev.inputType==='insertFromPaste')unpack(input);preview()};
   input.onchange=()=>{unpack(input);preview()};
  }
  const chip=(name,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=name;b.onclick=fn;fast.append(b);return b};
  const std=door?[[80,205],[90,205],[100,205]]:[[120,120],[120,180],[160,120],[160,180]];
  for(const [en,yuk] of std){
   const b=chip(en+' × '+yuk,()=>apply(en,yuk));
   b.title='Açıklığı '+en+' × '+yuk+' cm yap';
   b.setAttribute('aria-pressed',String(en===e.en&&yuk===e.yuk));
  }
  if(!model&&isPref())chip('Modeli değiştir',()=>gallery(e)).className='oe-catalog';
  preview();
  if(model)root.append(form);else root.querySelector('h2').after(form);
 }
 return {mount,resize,gallery,prepare};
})();
