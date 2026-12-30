// Live ground model. Candidate discovery never mutates the project or its undo stack.
window.FoundationAccess=(()=>{
 'use strict';
 const D=FoundationData,E=EntryShape,P=PostLayout,keys=new WeakMap(),eps=.001;
 const rows=()=>G.opt.frameLines||[];
 const key=row=>{if(row.planKey)return row.planKey;if(!keys.has(row))keys.set(row,'pl'+crypto.randomUUID());return keys.get(row)};
 const ref=p=>({line:key(rows()[p.i]),j:p.j});
 const same=(a,b)=>a?.line===b?.line&&a?.j===b?.j;
 const equal=(a,b)=>a&&b&&a.kind===b.kind&&(a.kind==='gap'?same(a.a,b.a)&&same(a.b,b.b)&&a.end===b.end:a.id===b.id);
 const cm=v=>Number(v.toFixed(2)).toLocaleString('tr-TR');
 const doors=()=>FoundationEntrances.doors(G.nodes,G.segs,G.elemanlar,G.rooms);
 function walls(){
  return BalconyWall.segments().map(s=>{
   const q=BalconyWall.layout(s);
   return q&&[q.point(q.start),q.point(q.start+q.net)];
  }).filter(Boolean)
 }
 function options(f){
  if(!f)return [];
  const result=[],pts=P.list(),bars=walls(),entries=doors().filter(v=>v.exterior),lines=rows(),frames=f.outline.map((_,i)=>E.facing(f,i));
  const areas=window.VerandaArea?.model().active||[];
  function edgeFor(p,t,normal){
   return frames.map((r,i)=>({r,i,dist:-r.side(p)})).filter(({r,dist})=>dist>=-eps&&r.x(p)>=-eps&&r.x(p)<=r.len+eps&&(!normal||E.dot(r.n,normal)>.95)&&(!t||Math.abs(E.dot(r.u,t))>.94)).sort((a,b)=>a.dist-b.dist)[0]
  }
  function pair(p,q){
   const len=P.len(p,q);if(len<.01)return;
   const mid={x:(p.x+q.x)/2,y:(p.y+q.y)/2},line=lines[p.i];
   const area=p.i===q.i&&areas.find(v=>v.i===p.i);
   const dir=area?{x:area.normal==='x'?area.sign:0,y:area.normal==='y'?area.sign:0}:null;
   const u={x:(q.x-p.x)/len,y:(q.y-p.y)/len};
   const edge=edgeFor(mid,dir?null:u,dir);if(!edge)return;
   const {r,i}=edge;
   if(r.x(p)>r.x(q))[p,q]=[q,p];
   if(r.x(q)-r.x(p)<eps)return;
   const measure=v=>P.along(v,p,q),scale=(Math.abs(p.x-q.x)+Math.abs(p.y-q.y))/len;
   const lo=p.side*scale/2,hi=len-q.side*scale/2;
   let segments=[[lo,hi]];
   for(const [a,b] of bars){
    const v=measure(a),w=measure(b);
    if(Math.max(Math.abs(v.v),Math.abs(w.v))>.1)continue;
    const start=Math.min(v.u,w.u),end=Math.max(v.u,w.u);
    segments=segments.flatMap(([x,y])=>end<=x+eps||start>=y-eps?[[x,y]]:[[x,Math.min(y,start)],[Math.max(x,end),y]]);
   }
   for(const [a,b] of segments){
    if(b-a<=eps)continue;
    const low=Math.max(a,p.foot*scale/2),high=Math.min(b,len-q.foot*scale/2);
    if(high-low<=eps)continue;
    const end=a<=lo+eps?(b>=hi-eps?'all':'low'):'high';
    const follow={kind:'gap',a:ref(p),b:ref(q),end,shift:0};
    if(result.some(v=>equal(v.follow,follow)))continue;
    const center=P.at(p,q,(low+high)/(2*len));
    const axis=r.x(center),unit=(r.x(q)-r.x(p))/len;
    const left=r.x(p)+low*unit,right=r.x(p)+high*unit;
    const facingDoors=area?entries.filter(d=>E.dot(d.n,r.n)>.95&&r.x(d.p)>=r.x(area)-area.width/2-eps&&r.x(d.p)<=r.x(area)+area.width/2+eps&&area.faces.includes(G.elemanlar.find(o=>o.id===d.id)?.segId)):[];
    const door=facingDoors.sort((a,b)=>Math.abs(r.x(a.p)-axis)-Math.abs(r.x(b.p)-axis))[0];
    const misses=door&&(r.x(door.p)-door.width/2<left-eps||r.x(door.p)+door.width/2>right+eps);
    result.push({edge:i,axis,follow,p,q,net:b-a,clear:high-low,area:!!area,left,right,doorWarning:misses?door.label+' kapısının düz izdüşümü flanşlar arasına sığmıyor. Giriş yolunu kontrol edin.':'',
     label:p.code+' – '+q.code+(end==='all'?'':end==='low'?' · A ucu':' · B ucu')+' · '+cm(b-a)+' cm'});
   }
  }
  const byRow=lines.map(()=>[]);
  for(const p of pts)byRow[p.i].push(p);
  for(const group of byRow)for(let j=1;j<group.length;j++)pair(group[j-1],group[j]);
  // Independent posts on the same axis can also delimit a passage.
  for(const p of pts)for(const axis of ['x','y']){
   const other=axis==='x'?'y':'x';
   let q=null;
   for(const v of pts)if(Math.abs(v[other]-p[other])<eps&&v[axis]>p[axis]+eps&&(!q||v[axis]<q[axis]))q=v;
   if(q&&p.i!==q.i&&(lines[p.i].count===1||lines[q.i].count===1))pair(p,q);
  }
  for(const door of entries){
   const edge=edgeFor(door.p,null,door.n);if(!edge)continue;
   result.push({edge:edge.i,axis:edge.r.x(door.p),follow:{kind:'door',id:door.id,shift:0},label:door.label+' · Kapı merkezi'});
  }
  return result.sort((a,b)=>Number(!!b.area)-Number(!!a.area))
 }
 function assign(f,l,target,shift=0){
  if(!target){delete l.follow;delete l.orphan;return}
  l.edge=target.edge;l.follow={...D.copy(target.follow),shift};delete l.orphan;
  E.facing(f,l.edge).set(l,target.axis+shift);
 }
 function track(f){
  if(!f?.landings.some(l=>l.follow))return;
  const opts=options(f);
  for(const l of f.landings){
   const k=l.follow;if(!k)continue;
   const r=E.facing(f,l.edge);
   const target=k.kind==='center'?{edge:l.edge,axis:r.len/2,follow:k}:opts.find(v=>equal(k,v.follow));
   if(!target||target.edge!==l.edge){l.orphan=true;continue}
   if(target.axis+k.shift< -eps||target.axis+k.shift>r.len+eps){l.orphan=true;continue}
   assign(f,l,target,k.shift);
  }
 }
 function stamp(f){
  for(const l of f?.landings||[])if(l.follow?.kind==='gap')for(const v of [l.follow.a,l.follow.b]){
   const row=rows().find(q=>q.planKey===v.line||keys.get(q)===v.line);
   if(row&&!row.planKey)row.planKey=v.line;
  }
 }
 function remap(row,start,step){
  if(!row.planKey)return;
  for(const l of G.foundation?.landings||[]){
   const k=l.follow;if(k?.kind!=='gap')continue;
   for(const p of [k.a,k.b])if(p.line===row.planKey){
    if(step<0&&p.j===start-1)throw Error('Önce su basmanında bu direğe bağlı girişi ayırın.');
    if(p.j>=start)p.j+=step;
   }
  }
 }
 function face(r){
  let p=-Infinity;
  const test=(v,w,h=w)=>{if(v)p=Math.max(p,r.side(v)+Math.abs(r.n.x)*w/2+Math.abs(r.n.y)*h/2)};
  const nodes=new Map(G.nodes.map(n=>[n.id,n]));
  const walls=G.segs.filter(w=>w.dis||w.tip==='veranda');
  for(const s of walls.length?walls:G.segs){test(nodes.get(s.n1),s.k||10);test(nodes.get(s.n2),s.k||10)}
  for(const a of P.list())test(a,a.side);
  return p;
 }
 const rectangle=f=>f?.outline.length===4&&f.outline.every((p,i)=>{const q=f.outline[(i+1)%4];return Math.abs(p.x-q.x)<eps||Math.abs(p.y-q.y)<eps});
 function remember(f){
  if(!f)return;
  if(f.autoBorder&&rectangle(f)){
   const pads=f.outline.map((_,i)=>-face(E.facing(f,i)));
   if(pads.every(Number.isFinite)){f.facePads=pads.map(n=>+n.toFixed(6));return}
  }
  delete f.facePads;delete f.autoBorder;
 }
 function sync(before){
  const f=G.foundation;if(!f||G.building?.active||!before.foundation||(!f.autoBorder&&!f.landings.some(l=>l.follow)))return;
  const signature=(opt,n,s,e)=>JSON.stringify([opt.frameLines,opt.postWalls,n,s,e]);
  if(signature(before.opt,before.n,before.s,before.e)===signature(G.opt,G.nodes,G.segs,G.elemanlar))return;
  realign(f);D.validate(f);
 }
 function realign(f){
  if(f.autoBorder&&rectangle(f)&&f.facePads?.length===4){
   const old=f.outline.map((_,i)=>D.frame(f,i));
   const next=old.map((r,i)=>{
    const move=face(E.facing(f,i))+f.facePads[i];
    return Number.isFinite(move)?+Math.max(0,(f.edgeMargins?.[i]??f.margin)+move).toFixed(6):(f.edgeMargins?.[i]??f.margin)
   });
   if(next.some((x,i)=>Math.abs(x-(f.edgeMargins?.[i]??f.margin))>eps)){
    f.edgeMargins=next;
    for(const l of f.landings){
     const r=D.frame(f,l.edge),a=old[l.edge].a;
     l.offset+=((a.x-r.a.x)*r.u.x+(a.y-r.a.y)*r.u.y);
    }
   }
  }
  track(f);
 }
 function preview(post,next){
  const f=G.foundation;if(!f||G.building?.active||!f.landings.some(l=>l.follow))return [];
  const project=g=>g.landings.filter(l=>l.follow).flatMap(l=>E.parts(g,l));
  if(!post||!next)return project(f);
  const lines=rows(),orig=lines[post.i];
  if(!orig)return project(f);
  const candidate=D.copy(f);
  try{
   lines[post.i]=D.copy(orig);
   P.move(lines[post.i],post.j,next);
   realign(candidate);
   return project(candidate);
  }catch{return project(f)}
  finally{lines[post.i]=orig}
 }
 function caution(l,t){
  if(l.orphan)return 'Bağlı açıklık değişti. Son konum korundu. Su basmanından bağlantıyı yeniden seçin.';
  if(!t?.clear)return '';
  const x=t.axis+l.follow.shift,a=x-l.width/2,b=x+l.width/2;
  const msg=b<=t.left+eps||a>=t.right-eps?'Sahanlık geçişle kesişmiyor.':a>t.left+eps||b<t.right-eps?'Sahanlık geçişin tamamını karşılamıyor.':'';
  return [msg,t.doorWarning].filter(Boolean).join(' ');
 }
 function warnings(f,opts){
  const out=[];
  if(!f)return out;
  for(const [i,l] of f.landings.entries()){
   if(!l.orphan&&l.follow?.kind!=='gap')continue;
   const note=caution(l,l.orphan?null:(opts??=options(f)).find(t=>equal(l.follow,t.follow)));
   if(note)out.push('Giriş '+(i+1)+' · '+note);
  }
  return out;
 }
 return {options,assign,track,stamp,remap,remember,sync,preview,caution,warnings,rectangle,equal,walls};
})();
/* Independent concrete workspace; the production plan is only a reference here. */
(function(){
 'use strict';
 const D=FoundationData,$=id=>document.getElementById(id),fmt=n=>Number(n).toLocaleString('tr-TR',{maximumFractionDigits:2}),copy=D.copy;
 let draft=null,source='',mode='edit',closed=false,selected=-1,selectedLanding=null,mouse=null,drag=null,history=[],future=[],view={x:0,y:0,scale:1},width=0,height=0;
 const nav=document.querySelector('.single-views'),tab=document.createElement('button');tab.id='single-foundation';tab.dataset.singleView='foundation';tab.textContent='Su basmanı · Zemin betonu';nav.prepend(tab);
 const panel=document.createElement('section');panel.id='foundationWorkspace';panel.hidden=true;panel.setAttribute('aria-label','Zemin betonu çizimi');
 panel.innerHTML=`<header><div><small>ZEMİN BETONU</small><h2>Su basmanı</h2></div><span>Beton altı ±0,00 · Yapı beton üstünde</span><button id="wpGuide">Kesitler</button><button id="wpSheet">Pafta / PDF</button><button id="fdCancel">Vazgeç</button><button id="fdApply" class="fd-primary">Uygula</button><button id="fd3D">3D’de gör ↗</button></header>
 <div class="fd-body"><main><div class="fd-tools"><button id="fdDraw">Sınır çiz</button><button id="fdEdit">Seç / düzenle</button><button id="fdLanding">Giriş + merdiven</button><button id="fdWater" title="Banyo çıkışları, mutfak evyesi ve diğer tesisat araçları">Su tesisatı</button><button id="fdUndo" title="Son taslak işlemini geri al">↶</button><button id="fdRedo" title="Taslak işlemini yinele">↷</button><button id="fdFit">Sığdır</button></div>
 <div class="fd-canvas-wrap"><canvas id="foundationCanvas" aria-label="Beton sınırı ve sahanlık çizim alanı"></canvas><div id="fdBoxes"></div><div id="rvInline" hidden></div><div id="fdLive"></div><div class="fd-key"><span class="fd-wall">Duvar</span><span class="fd-veranda">Veranda / açık sınır</span><span class="fd-concrete">Beton</span><span class="fd-door">Kapı</span></div><div id="fdNotice" role="status" hidden></div></div>
 <footer><span id="fdPrompt"></span><span>Orta tuş: kaydır · Tekerlek: yakınlaş</span></footer></main>
 <aside><section id="wp" hidden></section><section><h3>01 · Beton sınırı</h3><button id="fdAuto" class="fd-primary">Duvar ve direklerden sınır al</button><p id="fdSize"></p><div id="fdPostWarn" hidden></div><button id="fdPostFit" hidden>Dış yüze göre 20 cm pay bırak</button><label>Beton yüksekliği · cm<input id="fdHeight" type="number" min="1" max="1000" step="1" value="30"></label><label>Dış duvar / direk payı · cm<input id="fdMargin" type="text" inputmode="decimal" value="20"></label><button id="fdAll">Tüm kenarlara uygula</button><small>Dikdörtgen planda pay en dış duvar veya direk yüzünden ölçülür. Kırıklı planda çizdiğiniz sınırdan ölçülür. Tek kenar için plandaki kutuyu değiştirin.</small><details><summary>Kenara özel beton payı</summary><div id="fdMargins"></div></details><div class="fd-row"><label class="fd-check"><input id="fdOrtho" type="checkbox" checked>Dik çizim <small>Alt: serbest</small></label><label class="fd-check"><input id="fdSnap" type="checkbox" checked>Yakalama</label></div>
 <div id="fdDrawFields"><p>İlk köşeyi planda işaretleyin. Sonraki kenarı boy ve açıyla da ekleyebilirsiniz.</p><div class="fd-row"><label>Kenar boyu · cm<input id="fdLength" type="number" min="1" step="0.01" value="125"></label><label>Açı · °<input id="fdAngle" type="number" step="0.01" value="0"></label></div><button id="fdMeasured">Ölçüyle ekle</button><button id="fdClose" class="fd-primary">Sınırı kapat · Enter</button></div>
 <details><summary>Köşeler · ölçülü düzenle</summary><div id="fdPoints"></div></details><div class="fd-row"><button id="fdInsert">Kenara köşe ekle</button><button id="fdDeletePoint">Seçili köşeyi sil</button></div></section>
 <section><h3>02 · Girişler</h3><p>Kapılardan öneri al veya beton kenarına elle yerleştir. İkisi de sonradan düzenlenebilir. Birleşen beton bir kez hesaplanır; yan betonla birleşim serbesttir.</p><button id="fdSuggest" class="fd-primary">Kapılardan sahanlık öner</button><details><summary>Öneri ölçüleri</summary><div class="fd-row"><label>Kapı yan payı · cm<input id="fdSuggestSide" type="number" min="0" max="500" value="30"></label><label>Derinlik · cm<input id="fdSuggestDepth" type="number" min="10" value="100"></label></div><small>Derinlik betonun dış kenarından ölçülür.</small><div class="fd-row"><label>Rıht adedi<input id="fdSuggestRisers" type="number" min="1" max="40" value="2"></label><label>Basamak · cm<input id="fdSuggestTread" type="number" min="10" max="100" value="30"></label></div></details><div id="fdSuggestions" hidden></div><select id="fdEntrances" aria-label="Düzenlenecek giriş"></select><div id="fdEntranceFields"><label>Bağlı beton kenarı<select id="fdEdge"></select></label><label>Kenar başından mesafe · cm<input id="fdOffset" type="number" min="-10000" step="0.01"></label><div class="fd-row"><label>En · cm<input id="fdWidth" type="number" min="10"></label><label>Derinlik · cm<input id="fdDepth" type="number" min="10"></label></div><div class="fd-row"><label>Rıht adedi<input id="fdRisers" type="number" min="1" max="40"></label><label>Basamak · cm<input id="fdTread" type="number" min="10" max="100"></label></div><p id="fdStairInfo"></p><button id="fdMergeLanding">Bitişik sahanlıkları birleştir</button><small>Aynı kenar, derinlik ve basamak düzenindeki sahanlıklar tek giriş olur.</small><button id="fdDeleteLanding">Bu girişi kaldır</button></div></section>
 <section class="fd-summary"><h3>03 · Kot ve miktar</h3><div id="fdTotals"></div><p id="fdValidation" role="status"></p><p id="fdSupport"></p><small>Çizilen betonun geometrik hacmi. Donatı / statik hesabı içermez.</small><button id="fdRemove" class="fd-danger">Zemin betonunu kaldır</button></section></aside></div>`;
 document.body.append(panel);const cv=$('foundationCanvas'),ctx=cv.getContext('2d');cv.tabIndex=0;
 let doorList=[],showSuggestions=false;
 let reference={bodies:[],posts:[],joints:[],verandas:[],loops:[],corners:[],edges:[]};
const numTR=x=>String(+Number(x).toFixed(3)).replace('.',','),digits=(s,negative=false)=>{
 const value=String(s).trim().replace(',','.');
 if(!/^-?(?:\d+\.?\d*|\.\d+)$/.test(value)||!Number.isFinite(+value)||!negative&&+value<0)throw Error('Ölçüyü rakamla yazın. Ondalık için virgül kullanabilirsiniz.');
 return +value;
},safe=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
let fdTimer, frames=[], posts=[], boxes=[], basePoly=[], bounds, serviceModel=null;
function fdNotice(s){const n=$('fdNotice');n.textContent=s;n.hidden=false;clearTimeout(fdTimer);fdTimer=setTimeout(()=>n.hidden=true,4600)}
panel.addEventListener('click',e=>{
 if(e.target.closest('#fdEdit,#fdUndo,#fdRedo,#fdDraw,#fdLanding,#fdWater')&&siteBlock())e.stopImmediatePropagation()
},true);
function fdKeys(e){
 if(swActive()&&e.target.matches('#swBox input,#swGap,#swRise')&&(e.key==='Enter'||e.key==='Escape')){
  e.preventDefault();e.stopImmediatePropagation();
  const el=e.target;el.blur();cv.focus({preventScroll:true});
  if(e.key==='Escape'){renderWater();paint()}else if(el.id==='swRise')$('swSetRise')?.click();else swPosition(el.value);
  return true
 }
 if(swActive()&&!panel.querySelector('dialog[open]')&&!e.target.matches('input,select,textarea')){
  if(e.key==='Escape'&&(swTool||swSel||drag?.sw||swPlacing)||e.key==='Enter'&&swTool||e.key==='Delete'&&swSel){
   e.preventDefault();e.stopImmediatePropagation();
   if(e.key==='Enter')swFinish();else if(e.key==='Delete')swDelete();else{swReset(true);refresh()}return true
  }
 }
 if(panel.querySelector('dialog[open]')){e.stopImmediatePropagation();return true}
 if(!panel.contains(e.target)&&!(mode==='water'&&e.target===document.body))return false;
 if(e.key==='Escape'&&mode==='water'&&wpTab==='Hatlar'&&(wpLink?.from||wpLink?.to)){
  wpLink={system:wpLink.system,from:'',to:''};refresh();cv.focus({preventScroll:true});e.preventDefault();e.stopImmediatePropagation();return true
 }
 if(e.key==='Escape'&&(drag?.water||drag?.track||drag?.drain||drag?.reserve)){drag=null;mouse=null;refresh();e.stopImmediatePropagation();return true}
 if(!e.target.matches('input,textarea,select')&&(e.key==='Escape'||e.ctrlKey&&['z','y'].includes(e.key))&&siteBlock()){e.stopImmediatePropagation();e.preventDefault();return true}
 if(rvActive()&&!drag&&!rvNext&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&e.key.toLowerCase()==='r'&&!e.target.matches('input,select,textarea')&&$('rvTurn')){
  e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)$('rvTurn').click();return true
 }
 if(e.key==='Enter'&&e.target.matches('#rvWidth,#rvBranchWidth,#rvDepth,#rvLen')&&$('rvSave')){
  e.preventDefault();e.stopImmediatePropagation();$('rvSave').click();return true
 }
 if(e.target.matches('#rvInline input')||e.target.matches('#rvX,#rvY,#rvEdgeX,#rvEdgeY,#rvDistance'))return rvInputKey(e);
 if(e.target.matches('input,textarea,select')){
  if(e.ctrlKey&&e.key.toLowerCase()==='s'){e.target.blur();return false}

  if(e.key==='Tab'&&e.target.matches('input')&&e.target.closest('#wp,#fdBoxes,#fdMargins')){
   const group=e.target.closest('#wp,#fdBoxes,#fdMargins'),sel=group.id==='wp'?'select,input':'input';
   const inputs=Array.from(group.querySelectorAll(sel)),i=inputs.indexOf(e.target)+(e.shiftKey?-1:1);
   if(inputs[i]){e.preventDefault();e.target.blur();group.querySelectorAll(sel)[i]?.focus();e.stopImmediatePropagation();return true}
  }
  if(e.key==='Escape'||e.key==='Enter'&&!e.target.matches('select,textarea')){
   e.preventDefault();if(e.key==='Escape')e.target.value=e.target.dataset.prev??e.target.defaultValue;
   e.target.blur();cv.focus({preventScroll:true})
  }
  e.stopImmediatePropagation();return true;
 }
 if(e.key==='Escape'&&rvActive()&&(rvNext||rvFree||rvPicked)){rvReset();refresh();e.stopImmediatePropagation();return true}
 if(e.key==='Escape'&&mode==='water'&&wpTool){wpTool='';refresh();e.stopImmediatePropagation();return true}
 if(e.target.closest('button,summary')&&['Enter',' '].includes(e.key)){e.stopImmediatePropagation();return true}
 return false;
}
// Commit on pointerdown before a change can replace the next field.
panel.addEventListener('pointerdown',e=>{
 const cur=document.activeElement,el=e.target;
 if(cur?.tagName!=='INPUT'||cur===el||cur.value===cur.dataset.prev||!panel.contains(cur))return;
 const id=el.id,edge=el.dataset.edge,tabKey=el.dataset.wtab,cut=el.dataset.cut,fromGrid=!!el.closest('#fdBoxes');
 if(!id&&edge==null&&!tabKey&&cut==null)return;
 if(!cur.closest('#wp,#fdBoxes,#fdMargins,#rvInline')&&cur!==$('fdMargin')&&cur!==$('fdHeight'))return;
 cur.blur();
 if(!el.isConnected){
  e.preventDefault();
  const next=id?$(id):edge!=null?$(fromGrid?'fdBoxes':'fdMargins').querySelector('[data-edge="'+edge+'"]'):tabKey?panel.querySelector('[data-wtab="'+tabKey+'"]'):panel.querySelector('[data-cut="'+cut+'"]');
  if(next?.tagName==='BUTTON')next.click();else next?.focus({preventScroll:true})
 }
},true);
panel.addEventListener('focusin',e=>{if(e.target.tagName==='INPUT'){e.target.dataset.prev=e.target.value;if(e.target.inputMode==='decimal')e.target.select()}});
function extents(pts){const x=pts.map(p=>p.x),y=pts.map(p=>p.y);return {l:Math.min(...x),r:Math.max(...x),t:Math.min(...y),b:Math.max(...y)}}
// Distances in the editor are cm. The 20 cm minimum is measured from the
// outermost physical face, not from the axis or a previously offset boundary.
const sitePad=20;
function siteFaces(){
 const wallPts=fdWalls().filter(w=>w.ext||w.ver);
 const all=(wallPts.length?wallPts:fdWalls()).flatMap(w=>[w.a,w.b].flatMap(p=>[-1,1].map(i=>({x:p.x+i*w.k/2,y:p.y+i*w.k/2}))));
 const steel=fdPosts([]).flatMap(p=>[-1,1].map(i=>({x:p.x+i*p.w/2,y:p.y+i*p.d/2})));
 return extents([...all,...steel])
}
function siteRect(f){
 return f?.outline.length===4&&f.outline.every((p,i)=>{const q=f.outline[(i+1)%4];return Math.abs(q.x-p.x)<.00001||Math.abs(q.y-p.y)<.00001})
}
function siteInset(i,f=draft){
 if(!siteRect(f))return 0;
 const m=siteFaces(),b=extents(f.outline),n=D.frame(f,i).n;
 return Math.max(0,n.x<-.999?b.l-m.l:n.x>.999?m.r-b.r:n.y<0?b.t-m.t:m.b-b.b)
}
function siteFit(f,pad=sitePad,keep=true){
 if(!siteRect(f))return;
 const lim=siteFaces(),b=extents(f.outline);
 const offsets=f.outline.map((p,i)=>{
  const n=D.frame(f,i).n;
  const k=n.x<-.999?b.l-lim.l:n.x>.999?lim.r-b.r:n.y<0?b.t-lim.t:lim.b-b.b;
  return +Math.max(0,keep?(f.edgeMargins?.[i]??f.margin):0,k+pad).toFixed(5)
 });
 f.edgeMargins=offsets;
}
function siteShort(){
 if(!draft||!closed||!basePoly?.length)return false;
 if(!siteRect(draft)){
  return posts.some(q=>{
   const w=q.w/2+sitePad,h=q.d/2+sitePad;
   const r=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>({x:q.x+i*w,y:q.y+j*h}));
   return D.overlap(r,basePoly)<4*w*h-.002
  })
 }
 const a=siteFaces();
 return Math.min(a.l-bounds.l,a.t-bounds.t,bounds.r-a.r,bounds.b-a.b)<sitePad-.0001
}
function siteBlock(){
 if(rvActive()&&!rvFlush())return true;
 if(mode==='water'&&wpTab==='Kontrol'&&[...$('wp').querySelectorAll('#wpSection input')].some(n=>n.defaultValue!==n.value)){
  $('wpSection').open=true;$('sbDetail').focus();fdNotice('Önce kesit bilgilerini uygulayın.');return true
 }
 return false
}
function siteBuild(data,points,warnings){
 if(data.zones?.length)warnings.push('Eski projedeki '+data.zones.length+' bölgesel kot kaydı korunuyor. Bu paftada gösterilmiyor. Önceki paftayı da kontrol edin.');
 if(!siteRect(draft))warnings.push('Kırıklı veya eğik sınırda 200 mm duvar payını yerel olarak kontrol edin.');
 if(siteShort())warnings.push('Beton sınırı en dış duvar veya direk yüzünden 200 mm payı sağlamıyor.');
 if(!data.detail?.slab||!data.detail?.bw||!data.detail?.bh||!data.detail?.ref)warnings.push('Hatıl ve döşeme için statik proje ve kesit bilgisi eksik.');
 if(!data.detail?.datum)warnings.push('Sahadaki sabit röper ve kot bağlantısı belirtilmemiş.');
 return {previousLevels:!!data.zones?.length,detail:data.detail||{},short:siteShort()}
}
function wpSection(detail){
 const field=(k,n,v)=>wpField('sb'+k,n+' · mm',v);
 return '<details class="wp-more" id="wpSection"><summary>Röper ve hatıl kesiti</summary><p>Kesit bilgilerini statik projeden alın. Paftada gösterilir.</p>'+
 [['datum','Saha röperi / beton üst kotu'],['ref','Statik proje / detay no'],['rebar','Donatı notu']].map(([k,n])=>'<label>'+n+'<input id="sb'+k+'" type="text" maxlength="120" value="'+safe(detail[k]||'')+'"></label>').join('')+
 '<div class="fd-row">'+field('bw','Hatıl eni',detail.bw)+field('bh','Yükseklik',detail.bh)+'</div>'+field('slab','Döşeme kalınlığı',detail.slab)+'<button id="sbDetail">Kesit bilgilerini uygula</button>'+'</details>'
}
function wpSectionBind(){
 const el=$('wpSection');if(!el)return;
 $('sbDetail').onclick=()=>{
  try{
   const detail={};for(const k of ['ref','rebar','datum'])detail[k]=$('sb'+k).value.trim();
   for(const k of ['bw','bh','slab'])if($('wsb'+k).value.trim()){
    detail[k]=digits($('wsb'+k).value);if(!(detail[k]>0))throw Error('Pozitif değer girin.')
   }
   if(wpEdit(d=>d.detail=detail)){$('wpSection').open=true;fdNotice('Kesit bilgileri taslağa işlendi.')}
  }catch(e){fdNotice(e.message)}
 }
}

function siteLoops(walls){
 const pending=walls.filter(w=>w.ext&&!w.ver),out=[];
 while(pending.length){
  const w=pending.shift(),outline=[w.a],edgeMargins=[w.k/2];let next=w.b;
  while(next.id!==outline[0].id){
   const i=pending.findIndex(t=>t.a.id===next.id||t.b.id===next.id);if(i<0)return [];
   const u=pending.splice(i,1)[0];outline.push(next);edgeMargins.push(u.k/2);
   next=next.id===u.a.id?u.b:u.a
  }
  if(outline.length<3)return [];
  try{
   const poly=D.boundary({outline,edgeMargins});
   out.push(poly.filter((p,i)=>{
    const a=poly[(i+poly.length-1)%poly.length],b=poly[(i+1)%poly.length];
    return Math.abs((p.x-a.x)*(b.y-p.y)-(p.y-a.y)*(b.x-p.x))>.0001
   }))
  }catch{return []}
 }
 return out
}

function fdWalls(){const m=new Map(G.nodes.map(n=>[n.id,n]));return G.segs.map(s=>({id:s.id,a:m.get(s.n1),b:m.get(s.n2),k:+s.k||10,ext:!!s.dis,ver:s.tip==="veranda"})).filter(w=>w.a&&w.b)}
function fdPosts(poly){
 const a=[];for(const f of G.opt.frameLines||[]){
  if(f.count===0)continue;const n=Math.max(1,Math.min(2000,+f.count||1));for(let i=0;i<n;i++){
   const {x,y}=PostLayout.point(f,i),w=(+f.side||+f.w||100)/10,d=(+f.side||+f.h||100)/10;
   if(!Number.isFinite(x+y)||a.some(p=>Math.hypot(p.x-x,p.y-y)<.001))continue;
   const flange=f.gableOwner||f.freePost||f.planFrame?PrefabGable.flange:null;
   const outside=(W,H)=>!!poly.length&&[-1,1].some(u=>[-1,1].some(v=>!D.inside({x:x+u*W/2,y:y+v*H/2},poly)));
   const postOut=outside(w,d),baseOut=flange&&outside(flange.widthMm/10,flange.depthMm/10),out=!!(postOut||baseOut);
   a.push({x,y,w,d,out,flange,baseOut});
  }
 }return a;
}
function entryPostClash(l){
 const parts=EntryShape.parts(draft,l);
 return posts.some(p=>parts.some(q=>D.overlap(q.poly,[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>({x:p.x+i*p.w/2,y:p.y+j*p.d/2})))>.01));
}
function adjust(fn){
 if(mutate(()=>{
  const anchors=draft.landings.map(l=>D.frame(draft,l.edge));fn();
  draft.landings.forEach((l,i)=>{const a=anchors[i].a,{a:b,u}=D.frame(draft,l.edge);l.offset=+(l.offset+(a.x-b.x)*u.x+(a.y-b.y)*u.y).toFixed(5)});
  withMoves(()=>A.track(draft));
 }))fit();
}
function setCommon(all){
 try{const v=digits($('fdMargin').value);if(v>500)throw Error('Ortak pay 0–500 cm arasında olmalı.');
 $('fdMargin').value=numTR(v);if(draft)adjust(()=>{const old=draft.margin;if(!all&&draft.edgeMargins)draft.edgeMargins=draft.edgeMargins.map((a,i)=>a==null||Math.abs(a-siteInset(i)-old)<.0001?v+siteInset(i):a);draft.margin=v;if(all){delete draft.edgeMargins;siteFit(draft,v,false)}})}
 catch(e){$('fdMargin').value=numTR(draft?.margin||0);fdNotice(e.message)}
}
function sideName(r,i){return r.n.y<-.999?'Üst':r.n.y>.999?'Alt':r.n.x>.999?'Sağ':r.n.x<-.999?'Sol':'K'+(i+1)}
function pay(i){return draft.edgeMargins?.[i]??draft.margin??0}
function marginBox(i,overlay){
 const wrap=document.createElement('label'),r=frames[i];wrap.className=overlay?'fc-box':'fc-line';
 const name=sideName(r,i),unit=overlay?'':' · '+(i+1);
 wrap.innerHTML='<span>'+name+unit+'</span><input inputmode="decimal" type="text" aria-label="'+name+' kenar '+(i+1)+' beton payı cm"><small>cm</small>';
 const field=wrap.querySelector('input');field.value=numTR(pay(i)-siteInset(i));field.dataset.edge=i;
 field.title=(siteInset(i)?'En dış yüzden pay · ':'Çizilen sınırdan pay · ')+fmt(r.len)+' cm kenar. Ortak paya dönmek için boş bırakın.';
 wrap.classList.toggle('custom',Math.abs(pay(i)-siteInset(i)-draft.margin)>.0001);
 field.onchange=()=>{const v=field.value.trim();adjust(()=>{draft.edgeMargins??=draft.outline.map(()=>null);draft.edgeMargins[i]=siteInset(i)+(v?digits(v):draft.margin);})};
 return wrap;
}
$('fdAuto').onclick=()=>{
 const pts=fdWalls().flatMap(({a,b,k})=>[a,b].flatMap(p=>[-1,1].map(i=>({x:p.x+i*k/2,y:p.y+i*k/2}))));
 if(!pts.length)return fdNotice('Önce duvar çizin veya Sınır çiz ile köşeleri seçin.');
 const {l,r,t,b}=extents(pts);
 if(mutate(()=>{draft={version:1,autoBorder:true,height:digits($('fdHeight').value),margin:digits($('fdMargin').value),outline:[{x:l,y:t},{x:r,y:t},{x:r,y:b},{x:l,y:b}],landings:[],...(draft?.plumbing?{plumbing:draft.plumbing}:{})};siteFit(draft,draft.margin,false);mode='edit';closed=true;}))fit();
};
$('fdAll').onclick=()=>setCommon(true);
$('fdPostFit').onclick=()=>adjust(()=>siteFit(draft));
function refreshConcrete(valid){
 const ok=!!(draft&&closed&&valid),water=mode==='water'&&ok;
 if(!water&&mode==='water')mode=closed?'edit':'draw';
 panel.querySelector('header span').textContent=rvActive()?'Banyo ve mutfak · Boşluklar cm' :water?swActive()?'Temiz su · Zemin kat':wpTab==='Hatlar'?'Boru şeması · Taslak':wpTab==='Noktalar'?'Su ve gider bağlantıları':wpTab==='Mahaller'?'Oda kotları · mm':'Pafta öncesi kontrol':'Beton altı ±0,00 · Yapı beton üstünde';
 panel.classList.toggle('is-supply',swActive());if(!swActive())swBox.hidden=true;panel.classList.toggle('is-water',water);$('wp').hidden=!water;
 $('fdWater').classList.toggle('active',water);$('wpSheet').disabled=!ok;
 $('fdAuto').hidden=!!draft?.outline.length;$('fdAll').hidden=!ok;
 $('fdMargins').replaceChildren();$('fdBoxes').replaceChildren();$('fdNotice').hidden=true;
 if(draft)$('fdMargin').value=numTR(draft.margin||0);
 basePoly=ok?D.boundary(draft):[];bounds=extents(basePoly);posts=fdPosts(basePoly);
 frames=basePoly.map((_,i)=>D.frame(draft,i));boxes=[];serviceModel=null;
 const missing=posts.filter(p=>p.out).length;
 $('fdSize').innerHTML=ok?'<strong>'+fmt(bounds.r-bounds.l)+' × '+fmt(bounds.b-bounds.t)+' cm</strong><br>Ana beton dış ölçüsü · '+fmt(D.totals(draft).volume)+' m³ brüt':draft?'Köşeleri seçip sınırı kapatın.':'Dış duvarlardan başlayın veya veranda ve girintileri izleyerek sınır çizin.';
 $('fdPostWarn').hidden=!missing;$('fdPostWarn').textContent=missing+' direk veya taban flanşı beton sınırını aşıyor.';
 if(ok&&draft.landings.some(entryPostClash)){$('fdPostWarn').hidden=false;$('fdPostWarn').textContent=(missing?$('fdPostWarn').textContent+' ':'')+'Direkle çakışan sahanlık veya basamak var.'}
 if(ok&&siteShort()&&!missing){$('fdPostWarn').hidden=false;$('fdPostWarn').textContent='Duvar veya direğin dış yüzünden 20 cm payı kontrol edin.'}
 $('fdPostFit').hidden=!ok||!siteShort()||frames.length!==4||!frames.every(r=>Math.max(Math.abs(r.n.x),Math.abs(r.n.y))>.99999999);
 if(!ok)return;
 if(ok&&!siteRect(draft)&&!missing&&!siteShort()){$('fdPostWarn').hidden=false;$('fdPostWarn').textContent='Kırıklı veya eğik sınırda duvarların 20 cm payını yerel olarak kontrol edin.'}if(water){serviceModel=waterModel();renderWater();return}
 frames.forEach((r,i)=>{const box=marginBox(i,true);$('fdMargins').append(marginBox(i,false));$('fdBoxes').append(box);boxes.push(box)});
}
function paintConcrete(){
 const water=mode==='water';ctx.save();
 for(const p of posts){const a=at(p),w=Math.max(5,p.w*view.scale),d=Math.max(5,p.d*view.scale);if(p.flange){
   const fw=p.flange.widthMm/10*view.scale,fd=p.flange.depthMm/10*view.scale;
   ctx.save();ctx.strokeStyle=p.baseOut?'#c24e22':'#567782';ctx.lineWidth=1;ctx.setLineDash([4,2]);ctx.strokeRect(a.x-fw/2,a.y-fd/2,fw,fd);ctx.restore();
  }ctx.fillStyle=p.out?'#c24e22':'#1e5975';ctx.fillRect(a.x-w/2,a.y-d/2,w,d);if(p.out){ctx.strokeStyle='#d57944';ctx.strokeRect(a.x-w/2-2,a.y-d/2-2,w+4,d+4)}}
 if(water&&serviceModel)paintWater(serviceModel);
 const taken=[];
 boxes.forEach((box,i)=>{
  const r=frames[i],m=at({x:(r.a.x+r.b.x)/2,y:(r.a.y+r.b.y)/2}),nx=r.n.x,ny=r.n.y;
  const side=Math.abs(nx)>.7,x=m.x+nx*(side?68:41),y=m.y+ny*(side?34:42);
  box.hidden=!!drag?.before||mode!=='water'&&draft?.landings.some(l=>l.edge===i)||x<55||x>width-55||y<17||y>height-17||taken.some(p=>Math.abs(p.x-x)<111&&Math.abs(p.y-y)<39);
  if(!box.hidden){box.style.left=x+'px';box.style.top=y+'px';taken.push({x,y});
   const dy=side?-27:ny*17+4;
   label(fmt(r.len)+' cm',world({x:side?x:m.x,y:m.y+dy}),'#146e65');
  }
 });ctx.restore();
}

const cadCenters={"f51053C1":{"angle":90,"fx":48,"fy":67.75,"mirror":false,"x":36.226,"y":67.755,"kind":"squat","w":50.25,"d":60,"paths":[[[31.54,54.56],[34.52,42.75]],[[36.99,44.12],[34.67,53.32],[34.73,53.7],[35.04,53.93],[35.04,53.93],[35.41,53.88],[35.64,53.57],[37.96,44.36],[37.97,44.17],[37.91,43.98],[37.78,43.84],[37.6,43.75],[37.6,43.75],[37.22,43.81],[36.99,44.12]],[[39.99,44.12],[37.6,53.63],[37.59,53.82],[37.65,54.0],[37.78,54.15],[37.96,54.23],[37.96,54.23],[38.34,54.18],[38.57,53.87],[40.96,44.36],[40.97,44.17],[40.91,43.98],[40.78,43.84],[40.6,43.75],[40.6,43.75],[40.22,43.81],[39.99,44.12]],[[64.32,58.11],[68.19,42.75]],[[48.99,44.12],[46.36,54.58],[46.35,54.77],[46.41,54.95],[46.54,55.1],[46.72,55.18],[46.72,55.18],[47.1,55.13],[47.33,54.82],[49.96,44.36],[49.97,44.17],[49.91,43.98],[49.78,43.84],[49.6,43.75],[49.6,43.75],[49.22,43.81],[48.99,44.12]],[[51.99,44.12],[49.28,54.9],[49.33,55.28],[49.64,55.51],[49.64,55.51],[50.02,55.45],[50.25,55.14],[52.96,44.36],[52.97,44.17],[52.91,43.98],[52.78,43.84],[52.6,43.75],[52.6,43.75],[52.22,43.81],[51.99,44.12]],[[54.99,44.12],[52.2,55.22],[52.25,55.6],[52.56,55.82],[52.56,55.82],[52.94,55.77],[53.17,55.46],[55.96,44.36],[55.97,44.17],[55.91,43.98],[55.78,43.84],[55.6,43.75],[55.6,43.75],[55.22,43.81],[54.99,44.12]],[[57.99,44.12],[55.11,55.55],[55.1,55.75],[55.17,55.93],[55.3,56.08],[55.47,56.16],[55.47,56.16],[55.85,56.11],[56.08,55.8],[58.96,44.36],[58.97,44.17],[58.91,43.98],[58.78,43.84],[58.6,43.75],[58.6,43.75],[58.22,43.81],[57.99,44.12]],[[60.99,44.12],[58.03,55.87],[58.09,56.25],[58.39,56.48],[58.39,56.48],[58.59,56.49],[58.77,56.42],[58.92,56.29],[59.0,56.11],[61.96,44.36],[61.97,44.17],[61.91,43.98],[61.78,43.84],[61.6,43.75],[61.6,43.75],[61.22,43.81],[60.99,44.12]],[[63.99,44.12],[60.95,56.18],[60.94,56.37],[61.01,56.56],[61.14,56.7],[61.32,56.78],[61.32,56.78],[61.7,56.73],[61.92,56.42],[64.96,44.36],[64.97,44.17],[64.91,43.98],[64.78,43.84],[64.6,43.75],[64.6,43.75],[64.22,43.81],[63.99,44.12]],[[42.99,44.12],[40.52,53.95],[40.51,54.14],[40.57,54.33],[40.7,54.47],[40.88,54.56],[40.88,54.56],[41.26,54.5],[41.49,54.19],[43.96,44.36],[43.97,44.17],[43.91,43.98],[43.78,43.84],[43.6,43.75],[43.6,43.75],[43.22,43.81],[42.99,44.12]],[[45.99,44.12],[43.43,54.28],[43.42,54.48],[43.49,54.66],[43.62,54.81],[43.79,54.89],[43.79,54.89],[44.17,54.84],[44.4,54.53],[46.96,44.36],[46.97,44.17],[46.91,43.98],[46.78,43.84],[46.6,43.75],[46.6,43.75],[46.22,43.81],[45.99,44.12]],[[78.0,92.75],[78.0,42.75]],[[18.0,42.75],[18.0,92.75]],[[78.0,42.75],[18.0,42.75]],[[31.54,80.95],[70.33,76.75]],[[18.0,92.75],[78.0,92.75]],[[45.99,91.39],[43.43,81.23],[43.42,81.03],[43.49,80.85],[43.62,80.7],[43.79,80.62],[43.79,80.62],[44.17,80.67],[44.4,80.98],[46.96,91.15],[46.97,91.34],[46.91,91.53],[46.78,91.67],[46.6,91.75],[46.6,91.75],[46.22,91.7],[45.99,91.39]],[[42.99,91.39],[40.52,81.56],[40.51,81.37],[40.57,81.18],[40.7,81.04],[40.88,80.95],[40.88,80.95],[41.26,81.01],[41.49,81.32],[43.96,91.15],[43.97,91.34],[43.91,91.53],[43.78,91.67],[43.6,91.75],[43.6,91.75],[43.22,91.7],[42.99,91.39]],[[70.33,58.76],[31.54,54.56]],[[73.0,73.76],[72.24,75.77],[70.33,76.75]],[[73.0,73.76],[73.0,61.75]],[[70.33,58.76],[72.24,59.74],[73.0,61.75]],[[64.32,77.4],[68.19,92.75]],[[63.99,91.39],[60.95,79.33],[60.94,79.14],[61.01,78.95],[61.14,78.81],[61.32,78.73],[61.32,78.73],[61.7,78.78],[61.92,79.09],[64.96,91.15],[64.97,91.34],[64.91,91.53],[64.78,91.67],[64.6,91.75],[64.6,91.75],[64.22,91.7],[63.99,91.39]],[[60.99,91.39],[58.03,79.64],[58.09,79.26],[58.39,79.03],[58.39,79.03],[58.59,79.02],[58.77,79.09],[58.92,79.22],[59.0,79.4],[61.96,91.15],[61.97,91.34],[61.91,91.53],[61.78,91.67],[61.6,91.75],[61.6,91.75],[61.22,91.7],[60.99,91.39]],[[57.99,91.39],[55.11,79.96],[55.1,79.76],[55.17,79.58],[55.3,79.43],[55.47,79.35],[55.47,79.35],[55.85,79.4],[56.08,79.71],[58.96,91.15],[58.97,91.34],[58.91,91.53],[58.78,91.67],[58.6,91.75],[58.6,91.75],[58.22,91.7],[57.99,91.39]],[[54.99,91.39],[52.2,80.29],[52.25,79.91],[52.56,79.69],[52.56,79.69],[52.94,79.74],[53.17,80.05],[55.96,91.15],[55.97,91.34],[55.91,91.53],[55.78,91.67],[55.6,91.75],[55.6,91.75],[55.22,91.7],[54.99,91.39]],[[51.99,91.39],[49.28,80.61],[49.33,80.23],[49.64,80.0],[49.64,80.0],[50.02,80.06],[50.25,80.37],[52.96,91.15],[52.97,91.34],[52.91,91.53],[52.78,91.67],[52.6,91.75],[52.6,91.75],[52.22,91.7],[51.99,91.39]],[[48.99,91.39],[46.36,80.93],[46.35,80.74],[46.41,80.56],[46.54,80.41],[46.72,80.33],[46.72,80.33],[47.1,80.38],[47.33,80.69],[49.96,91.15],[49.97,91.34],[49.91,91.53],[49.78,91.67],[49.6,91.75],[49.6,91.75],[49.22,91.7],[48.99,91.39]],[[31.54,80.95],[29.47,80.74],[27.66,79.7],[26.44,78.02],[26.0,75.98]],[[26.0,59.53],[26.0,75.98]],[[26.0,59.53],[26.44,57.49],[27.66,55.81],[29.47,54.77],[31.54,54.56]],[[32.23,67.75],[33.4,70.58],[36.23,71.75],[39.05,70.58],[40.23,67.75],[39.05,64.93],[36.23,63.75],[33.4,64.93],[32.23,67.75]],[[31.54,80.95],[34.55,92.88]],[[39.99,91.39],[37.6,81.88],[37.59,81.69],[37.65,81.51],[37.78,81.36],[37.96,81.28],[37.96,81.28],[38.34,81.33],[38.57,81.64],[40.96,91.15],[40.97,91.34],[40.91,91.53],[40.78,91.67],[40.6,91.75],[40.6,91.75],[40.22,91.7],[39.99,91.39]],[[36.99,91.39],[34.67,82.19],[34.73,81.81],[35.04,81.58],[35.04,81.58],[35.23,81.57],[35.41,81.63],[35.56,81.77],[35.64,81.94],[37.96,91.15],[37.97,91.34],[37.91,91.53],[37.78,91.67],[37.6,91.75],[37.6,91.75],[37.22,91.7],[36.99,91.39]]]},"f51053C2":{"angle":90,"fx":48,"fy":191.25,"mirror":false,"x":36.226,"y":191.255,"kind":"squat","w":50.25,"d":60,"paths":[[[31.54,178.06],[34.52,166.25]],[[36.99,167.62],[34.67,176.82],[34.73,177.2],[35.04,177.43],[35.04,177.43],[35.41,177.38],[35.64,177.07],[37.96,167.86],[37.97,167.67],[37.91,167.48],[37.78,167.34],[37.6,167.25],[37.6,167.25],[37.22,167.31],[36.99,167.62]],[[39.99,167.62],[37.6,177.13],[37.59,177.32],[37.65,177.5],[37.78,177.65],[37.96,177.73],[37.96,177.73],[38.34,177.68],[38.57,177.37],[40.96,167.86],[40.97,167.67],[40.91,167.48],[40.78,167.34],[40.6,167.25],[40.6,167.25],[40.22,167.31],[39.99,167.62]],[[64.32,181.61],[68.19,166.25]],[[48.99,167.62],[46.36,178.08],[46.35,178.27],[46.41,178.45],[46.54,178.6],[46.72,178.68],[46.72,178.68],[47.1,178.63],[47.33,178.32],[49.96,167.86],[49.97,167.67],[49.91,167.48],[49.78,167.34],[49.6,167.25],[49.6,167.25],[49.22,167.31],[48.99,167.62]],[[51.99,167.62],[49.28,178.4],[49.33,178.78],[49.64,179.01],[49.64,179.01],[50.02,178.95],[50.25,178.64],[52.96,167.86],[52.97,167.67],[52.91,167.48],[52.78,167.34],[52.6,167.25],[52.6,167.25],[52.22,167.31],[51.99,167.62]],[[54.99,167.62],[52.2,178.72],[52.25,179.1],[52.56,179.32],[52.56,179.32],[52.94,179.27],[53.17,178.96],[55.96,167.86],[55.97,167.67],[55.91,167.48],[55.78,167.34],[55.6,167.25],[55.6,167.25],[55.22,167.31],[54.99,167.62]],[[57.99,167.62],[55.11,179.05],[55.1,179.25],[55.17,179.43],[55.3,179.58],[55.47,179.66],[55.47,179.66],[55.85,179.61],[56.08,179.3],[58.96,167.86],[58.97,167.67],[58.91,167.48],[58.78,167.34],[58.6,167.25],[58.6,167.25],[58.22,167.31],[57.99,167.62]],[[60.99,167.62],[58.03,179.37],[58.09,179.75],[58.39,179.98],[58.39,179.98],[58.59,179.99],[58.77,179.92],[58.92,179.79],[59.0,179.61],[61.96,167.86],[61.97,167.67],[61.91,167.48],[61.78,167.34],[61.6,167.25],[61.6,167.25],[61.22,167.31],[60.99,167.62]],[[63.99,167.62],[60.95,179.68],[60.94,179.87],[61.01,180.06],[61.14,180.2],[61.32,180.28],[61.32,180.28],[61.7,180.23],[61.92,179.92],[64.96,167.86],[64.97,167.67],[64.91,167.48],[64.78,167.34],[64.6,167.25],[64.6,167.25],[64.22,167.31],[63.99,167.62]],[[42.99,167.62],[40.52,177.45],[40.51,177.64],[40.57,177.83],[40.7,177.97],[40.88,178.06],[40.88,178.06],[41.26,178.0],[41.49,177.69],[43.96,167.86],[43.97,167.67],[43.91,167.48],[43.78,167.34],[43.6,167.25],[43.6,167.25],[43.22,167.31],[42.99,167.62]],[[45.99,167.62],[43.43,177.78],[43.42,177.98],[43.49,178.16],[43.62,178.31],[43.79,178.39],[43.79,178.39],[44.17,178.34],[44.4,178.03],[46.96,167.86],[46.97,167.67],[46.91,167.48],[46.78,167.34],[46.6,167.25],[46.6,167.25],[46.22,167.31],[45.99,167.62]],[[78.0,216.25],[78.0,166.25]],[[18.0,166.25],[18.0,216.25]],[[78.0,166.25],[18.0,166.25]],[[31.54,204.45],[70.33,200.25]],[[18.0,216.25],[78.0,216.25]],[[45.99,214.89],[43.43,204.73],[43.42,204.53],[43.49,204.35],[43.62,204.2],[43.79,204.12],[43.79,204.12],[44.17,204.17],[44.4,204.48],[46.96,214.65],[46.97,214.84],[46.91,215.03],[46.78,215.17],[46.6,215.25],[46.6,215.25],[46.22,215.2],[45.99,214.89]],[[42.99,214.89],[40.52,205.06],[40.51,204.87],[40.57,204.68],[40.7,204.54],[40.88,204.45],[40.88,204.45],[41.26,204.51],[41.49,204.82],[43.96,214.65],[43.97,214.84],[43.91,215.03],[43.78,215.17],[43.6,215.25],[43.6,215.25],[43.22,215.2],[42.99,214.89]],[[70.33,182.26],[31.54,178.06]],[[73.0,197.26],[72.24,199.27],[70.33,200.25]],[[73.0,197.26],[73.0,185.25]],[[70.33,182.26],[72.24,183.24],[73.0,185.25]],[[64.32,200.9],[68.19,216.25]],[[63.99,214.89],[60.95,202.83],[60.94,202.64],[61.01,202.45],[61.14,202.31],[61.32,202.23],[61.32,202.23],[61.7,202.28],[61.92,202.59],[64.96,214.65],[64.97,214.84],[64.91,215.03],[64.78,215.17],[64.6,215.25],[64.6,215.25],[64.22,215.2],[63.99,214.89]],[[60.99,214.89],[58.03,203.14],[58.09,202.76],[58.39,202.53],[58.39,202.53],[58.59,202.52],[58.77,202.59],[58.92,202.72],[59.0,202.9],[61.96,214.65],[61.97,214.84],[61.91,215.03],[61.78,215.17],[61.6,215.25],[61.6,215.25],[61.22,215.2],[60.99,214.89]],[[57.99,214.89],[55.11,203.46],[55.1,203.26],[55.17,203.08],[55.3,202.93],[55.47,202.85],[55.47,202.85],[55.85,202.9],[56.08,203.21],[58.96,214.65],[58.97,214.84],[58.91,215.03],[58.78,215.17],[58.6,215.25],[58.6,215.25],[58.22,215.2],[57.99,214.89]],[[54.99,214.89],[52.2,203.79],[52.25,203.41],[52.56,203.19],[52.56,203.19],[52.94,203.24],[53.17,203.55],[55.96,214.65],[55.97,214.84],[55.91,215.03],[55.78,215.17],[55.6,215.25],[55.6,215.25],[55.22,215.2],[54.99,214.89]],[[51.99,214.89],[49.28,204.11],[49.33,203.73],[49.64,203.5],[49.64,203.5],[50.02,203.56],[50.25,203.87],[52.96,214.65],[52.97,214.84],[52.91,215.03],[52.78,215.17],[52.6,215.25],[52.6,215.25],[52.22,215.2],[51.99,214.89]],[[48.99,214.89],[46.36,204.43],[46.35,204.24],[46.41,204.06],[46.54,203.91],[46.72,203.83],[46.72,203.83],[47.1,203.88],[47.33,204.19],[49.96,214.65],[49.97,214.84],[49.91,215.03],[49.78,215.17],[49.6,215.25],[49.6,215.25],[49.22,215.2],[48.99,214.89]],[[31.54,204.45],[29.47,204.24],[27.66,203.2],[26.44,201.52],[26.0,199.48]],[[26.0,183.03],[26.0,199.48]],[[26.0,183.03],[26.44,180.99],[27.66,179.31],[29.47,178.27],[31.54,178.06]],[[32.23,191.25],[33.4,194.08],[36.23,195.25],[39.05,194.08],[40.23,191.25],[39.05,188.43],[36.23,187.25],[33.4,188.43],[32.23,191.25]],[[31.54,204.45],[34.55,216.38]],[[39.99,214.89],[37.6,205.38],[37.59,205.19],[37.65,205.01],[37.78,204.86],[37.96,204.78],[37.96,204.78],[38.34,204.83],[38.57,205.14],[40.96,214.65],[40.97,214.84],[40.91,215.03],[40.78,215.17],[40.6,215.25],[40.6,215.25],[40.22,215.2],[39.99,214.89]],[[36.99,214.89],[34.67,205.69],[34.73,205.31],[35.04,205.08],[35.04,205.08],[35.23,205.07],[35.41,205.13],[35.56,205.27],[35.64,205.44],[37.96,214.65],[37.97,214.84],[37.91,215.03],[37.78,215.17],[37.6,215.25],[37.6,215.25],[37.22,215.2],[36.99,214.89]]]},"f51053C3":{"angle":90,"fx":48,"fy":316.75,"mirror":false,"x":36.226,"y":316.755,"kind":"squat","w":50.25,"d":60,"paths":[[[31.54,303.56],[34.52,291.75]],[[36.99,293.12],[34.67,302.32],[34.73,302.7],[35.04,302.93],[35.04,302.93],[35.41,302.88],[35.64,302.57],[37.96,293.36],[37.97,293.17],[37.91,292.98],[37.78,292.84],[37.6,292.75],[37.6,292.75],[37.22,292.81],[36.99,293.12]],[[39.99,293.12],[37.6,302.63],[37.59,302.82],[37.65,303.0],[37.78,303.15],[37.96,303.23],[37.96,303.23],[38.34,303.18],[38.57,302.87],[40.96,293.36],[40.97,293.17],[40.91,292.98],[40.78,292.84],[40.6,292.75],[40.6,292.75],[40.22,292.81],[39.99,293.12]],[[64.32,307.11],[68.19,291.75]],[[48.99,293.12],[46.36,303.58],[46.35,303.77],[46.41,303.95],[46.54,304.1],[46.72,304.18],[46.72,304.18],[47.1,304.13],[47.33,303.82],[49.96,293.36],[49.97,293.17],[49.91,292.98],[49.78,292.84],[49.6,292.75],[49.6,292.75],[49.22,292.81],[48.99,293.12]],[[51.99,293.12],[49.28,303.9],[49.33,304.28],[49.64,304.51],[49.64,304.51],[50.02,304.45],[50.25,304.14],[52.96,293.36],[52.97,293.17],[52.91,292.98],[52.78,292.84],[52.6,292.75],[52.6,292.75],[52.22,292.81],[51.99,293.12]],[[54.99,293.12],[52.2,304.22],[52.25,304.6],[52.56,304.82],[52.56,304.82],[52.94,304.77],[53.17,304.46],[55.96,293.36],[55.97,293.17],[55.91,292.98],[55.78,292.84],[55.6,292.75],[55.6,292.75],[55.22,292.81],[54.99,293.12]],[[57.99,293.12],[55.11,304.55],[55.1,304.75],[55.17,304.93],[55.3,305.08],[55.47,305.16],[55.47,305.16],[55.85,305.11],[56.08,304.8],[58.96,293.36],[58.97,293.17],[58.91,292.98],[58.78,292.84],[58.6,292.75],[58.6,292.75],[58.22,292.81],[57.99,293.12]],[[60.99,293.12],[58.03,304.87],[58.09,305.25],[58.39,305.48],[58.39,305.48],[58.59,305.49],[58.77,305.42],[58.92,305.29],[59.0,305.11],[61.96,293.36],[61.97,293.17],[61.91,292.98],[61.78,292.84],[61.6,292.75],[61.6,292.75],[61.22,292.81],[60.99,293.12]],[[63.99,293.12],[60.95,305.18],[60.94,305.37],[61.01,305.56],[61.14,305.7],[61.32,305.78],[61.32,305.78],[61.7,305.73],[61.92,305.42],[64.96,293.36],[64.97,293.17],[64.91,292.98],[64.78,292.84],[64.6,292.75],[64.6,292.75],[64.22,292.81],[63.99,293.12]],[[42.99,293.12],[40.52,302.95],[40.51,303.14],[40.57,303.33],[40.7,303.47],[40.88,303.56],[40.88,303.56],[41.26,303.5],[41.49,303.19],[43.96,293.36],[43.97,293.17],[43.91,292.98],[43.78,292.84],[43.6,292.75],[43.6,292.75],[43.22,292.81],[42.99,293.12]],[[45.99,293.12],[43.43,303.28],[43.42,303.48],[43.49,303.66],[43.62,303.81],[43.79,303.89],[43.79,303.89],[44.17,303.84],[44.4,303.53],[46.96,293.36],[46.97,293.17],[46.91,292.98],[46.78,292.84],[46.6,292.75],[46.6,292.75],[46.22,292.81],[45.99,293.12]],[[78.0,341.75],[78.0,291.75]],[[18.0,291.75],[18.0,341.75]],[[78.0,291.75],[18.0,291.75]],[[31.54,329.95],[70.33,325.75]],[[18.0,341.75],[78.0,341.75]],[[45.99,340.39],[43.43,330.23],[43.42,330.03],[43.49,329.85],[43.62,329.7],[43.79,329.62],[43.79,329.62],[44.17,329.67],[44.4,329.98],[46.96,340.15],[46.97,340.34],[46.91,340.53],[46.78,340.67],[46.6,340.75],[46.6,340.75],[46.22,340.7],[45.99,340.39]],[[42.99,340.39],[40.52,330.56],[40.51,330.37],[40.57,330.18],[40.7,330.04],[40.88,329.95],[40.88,329.95],[41.26,330.01],[41.49,330.32],[43.96,340.15],[43.97,340.34],[43.91,340.53],[43.78,340.67],[43.6,340.75],[43.6,340.75],[43.22,340.7],[42.99,340.39]],[[70.33,307.76],[31.54,303.56]],[[73.0,322.76],[72.24,324.77],[70.33,325.75]],[[73.0,322.76],[73.0,310.75]],[[70.33,307.76],[72.24,308.74],[73.0,310.75]],[[64.32,326.4],[68.19,341.75]],[[63.99,340.39],[60.95,328.33],[60.94,328.14],[61.01,327.95],[61.14,327.81],[61.32,327.73],[61.32,327.73],[61.7,327.78],[61.92,328.09],[64.96,340.15],[64.97,340.34],[64.91,340.53],[64.78,340.67],[64.6,340.75],[64.6,340.75],[64.22,340.7],[63.99,340.39]],[[60.99,340.39],[58.03,328.64],[58.09,328.26],[58.39,328.03],[58.39,328.03],[58.59,328.02],[58.77,328.09],[58.92,328.22],[59.0,328.4],[61.96,340.15],[61.97,340.34],[61.91,340.53],[61.78,340.67],[61.6,340.75],[61.6,340.75],[61.22,340.7],[60.99,340.39]],[[57.99,340.39],[55.11,328.96],[55.1,328.76],[55.17,328.58],[55.3,328.43],[55.47,328.35],[55.47,328.35],[55.85,328.4],[56.08,328.71],[58.96,340.15],[58.97,340.34],[58.91,340.53],[58.78,340.67],[58.6,340.75],[58.6,340.75],[58.22,340.7],[57.99,340.39]],[[54.99,340.39],[52.2,329.29],[52.25,328.91],[52.56,328.69],[52.56,328.69],[52.94,328.74],[53.17,329.05],[55.96,340.15],[55.97,340.34],[55.91,340.53],[55.78,340.67],[55.6,340.75],[55.6,340.75],[55.22,340.7],[54.99,340.39]],[[51.99,340.39],[49.28,329.61],[49.33,329.23],[49.64,329.0],[49.64,329.0],[50.02,329.06],[50.25,329.37],[52.96,340.15],[52.97,340.34],[52.91,340.53],[52.78,340.67],[52.6,340.75],[52.6,340.75],[52.22,340.7],[51.99,340.39]],[[48.99,340.39],[46.36,329.93],[46.35,329.74],[46.41,329.56],[46.54,329.41],[46.72,329.33],[46.72,329.33],[47.1,329.38],[47.33,329.69],[49.96,340.15],[49.97,340.34],[49.91,340.53],[49.78,340.67],[49.6,340.75],[49.6,340.75],[49.22,340.7],[48.99,340.39]],[[31.54,329.95],[29.47,329.74],[27.66,328.7],[26.44,327.02],[26.0,324.98]],[[26.0,308.53],[26.0,324.98]],[[26.0,308.53],[26.44,306.49],[27.66,304.81],[29.47,303.77],[31.54,303.56]],[[32.23,316.75],[33.4,319.58],[36.23,320.75],[39.05,319.58],[40.23,316.75],[39.05,313.93],[36.23,312.75],[33.4,313.93],[32.23,316.75]],[[31.54,329.95],[34.55,341.88]],[[39.99,340.39],[37.6,330.88],[37.59,330.69],[37.65,330.51],[37.78,330.36],[37.96,330.28],[37.96,330.28],[38.34,330.33],[38.57,330.64],[40.96,340.15],[40.97,340.34],[40.91,340.53],[40.78,340.67],[40.6,340.75],[40.6,340.75],[40.22,340.7],[39.99,340.39]],[[36.99,340.39],[34.67,331.19],[34.73,330.81],[35.04,330.58],[35.04,330.58],[35.23,330.57],[35.41,330.63],[35.56,330.77],[35.64,330.94],[37.96,340.15],[37.97,340.34],[37.91,340.53],[37.78,340.67],[37.6,340.75],[37.6,340.75],[37.22,340.7],[36.99,340.39]]]},"f51053C4":{"angle":90,"fx":48,"fy":442.25,"mirror":false,"x":36.226,"y":442.255,"kind":"squat","w":50.25,"d":60,"paths":[[[31.54,429.06],[34.52,417.25]],[[36.99,418.62],[34.67,427.82],[34.73,428.2],[35.04,428.43],[35.04,428.43],[35.41,428.38],[35.64,428.07],[37.96,418.86],[37.97,418.67],[37.91,418.48],[37.78,418.34],[37.6,418.25],[37.6,418.25],[37.22,418.31],[36.99,418.62]],[[39.99,418.62],[37.6,428.13],[37.59,428.32],[37.65,428.5],[37.78,428.65],[37.96,428.73],[37.96,428.73],[38.34,428.68],[38.57,428.37],[40.96,418.86],[40.97,418.67],[40.91,418.48],[40.78,418.34],[40.6,418.25],[40.6,418.25],[40.22,418.31],[39.99,418.62]],[[64.32,432.61],[68.19,417.25]],[[48.99,418.62],[46.36,429.08],[46.35,429.27],[46.41,429.45],[46.54,429.6],[46.72,429.68],[46.72,429.68],[47.1,429.63],[47.33,429.32],[49.96,418.86],[49.97,418.67],[49.91,418.48],[49.78,418.34],[49.6,418.25],[49.6,418.25],[49.22,418.31],[48.99,418.62]],[[51.99,418.62],[49.28,429.4],[49.33,429.78],[49.64,430.01],[49.64,430.01],[50.02,429.95],[50.25,429.64],[52.96,418.86],[52.97,418.67],[52.91,418.48],[52.78,418.34],[52.6,418.25],[52.6,418.25],[52.22,418.31],[51.99,418.62]],[[54.99,418.62],[52.2,429.72],[52.25,430.1],[52.56,430.32],[52.56,430.32],[52.94,430.27],[53.17,429.96],[55.96,418.86],[55.97,418.67],[55.91,418.48],[55.78,418.34],[55.6,418.25],[55.6,418.25],[55.22,418.31],[54.99,418.62]],[[57.99,418.62],[55.11,430.05],[55.1,430.25],[55.17,430.43],[55.3,430.58],[55.47,430.66],[55.47,430.66],[55.85,430.61],[56.08,430.3],[58.96,418.86],[58.97,418.67],[58.91,418.48],[58.78,418.34],[58.6,418.25],[58.6,418.25],[58.22,418.31],[57.99,418.62]],[[60.99,418.62],[58.03,430.37],[58.09,430.75],[58.39,430.98],[58.39,430.98],[58.59,430.99],[58.77,430.92],[58.92,430.79],[59.0,430.61],[61.96,418.86],[61.97,418.67],[61.91,418.48],[61.78,418.34],[61.6,418.25],[61.6,418.25],[61.22,418.31],[60.99,418.62]],[[63.99,418.62],[60.95,430.68],[60.94,430.87],[61.01,431.06],[61.14,431.2],[61.32,431.28],[61.32,431.28],[61.7,431.23],[61.92,430.92],[64.96,418.86],[64.97,418.67],[64.91,418.48],[64.78,418.34],[64.6,418.25],[64.6,418.25],[64.22,418.31],[63.99,418.62]],[[42.99,418.62],[40.52,428.45],[40.51,428.64],[40.57,428.83],[40.7,428.97],[40.88,429.06],[40.88,429.06],[41.26,429.0],[41.49,428.69],[43.96,418.86],[43.97,418.67],[43.91,418.48],[43.78,418.34],[43.6,418.25],[43.6,418.25],[43.22,418.31],[42.99,418.62]],[[45.99,418.62],[43.43,428.78],[43.42,428.98],[43.49,429.16],[43.62,429.31],[43.79,429.39],[43.79,429.39],[44.17,429.34],[44.4,429.03],[46.96,418.86],[46.97,418.67],[46.91,418.48],[46.78,418.34],[46.6,418.25],[46.6,418.25],[46.22,418.31],[45.99,418.62]],[[78.0,467.25],[78.0,417.25]],[[18.0,417.25],[18.0,467.25]],[[78.0,417.25],[18.0,417.25]],[[31.54,455.45],[70.33,451.25]],[[18.0,467.25],[78.0,467.25]],[[45.99,465.89],[43.43,455.73],[43.42,455.53],[43.49,455.35],[43.62,455.2],[43.79,455.12],[43.79,455.12],[44.17,455.17],[44.4,455.48],[46.96,465.65],[46.97,465.84],[46.91,466.03],[46.78,466.17],[46.6,466.25],[46.6,466.25],[46.22,466.2],[45.99,465.89]],[[42.99,465.89],[40.52,456.06],[40.51,455.87],[40.57,455.68],[40.7,455.54],[40.88,455.45],[40.88,455.45],[41.26,455.51],[41.49,455.82],[43.96,465.65],[43.97,465.84],[43.91,466.03],[43.78,466.17],[43.6,466.25],[43.6,466.25],[43.22,466.2],[42.99,465.89]],[[70.33,433.26],[31.54,429.06]],[[73.0,448.26],[72.24,450.27],[70.33,451.25]],[[73.0,448.26],[73.0,436.25]],[[70.33,433.26],[72.24,434.24],[73.0,436.25]],[[64.32,451.9],[68.19,467.25]],[[63.99,465.89],[60.95,453.83],[60.94,453.64],[61.01,453.45],[61.14,453.31],[61.32,453.23],[61.32,453.23],[61.7,453.28],[61.92,453.59],[64.96,465.65],[64.97,465.84],[64.91,466.03],[64.78,466.17],[64.6,466.25],[64.6,466.25],[64.22,466.2],[63.99,465.89]],[[60.99,465.89],[58.03,454.14],[58.09,453.76],[58.39,453.53],[58.39,453.53],[58.59,453.52],[58.77,453.59],[58.92,453.72],[59.0,453.9],[61.96,465.65],[61.97,465.84],[61.91,466.03],[61.78,466.17],[61.6,466.25],[61.6,466.25],[61.22,466.2],[60.99,465.89]],[[57.99,465.89],[55.11,454.46],[55.1,454.26],[55.17,454.08],[55.3,453.93],[55.47,453.85],[55.47,453.85],[55.85,453.9],[56.08,454.21],[58.96,465.65],[58.97,465.84],[58.91,466.03],[58.78,466.17],[58.6,466.25],[58.6,466.25],[58.22,466.2],[57.99,465.89]],[[54.99,465.89],[52.2,454.79],[52.25,454.41],[52.56,454.19],[52.56,454.19],[52.94,454.24],[53.17,454.55],[55.96,465.65],[55.97,465.84],[55.91,466.03],[55.78,466.17],[55.6,466.25],[55.6,466.25],[55.22,466.2],[54.99,465.89]],[[51.99,465.89],[49.28,455.11],[49.33,454.73],[49.64,454.5],[49.64,454.5],[50.02,454.56],[50.25,454.87],[52.96,465.65],[52.97,465.84],[52.91,466.03],[52.78,466.17],[52.6,466.25],[52.6,466.25],[52.22,466.2],[51.99,465.89]],[[48.99,465.89],[46.36,455.43],[46.35,455.24],[46.41,455.06],[46.54,454.91],[46.72,454.83],[46.72,454.83],[47.1,454.88],[47.33,455.19],[49.96,465.65],[49.97,465.84],[49.91,466.03],[49.78,466.17],[49.6,466.25],[49.6,466.25],[49.22,466.2],[48.99,465.89]],[[31.54,455.45],[29.47,455.24],[27.66,454.2],[26.44,452.52],[26.0,450.48]],[[26.0,434.03],[26.0,450.48]],[[26.0,434.03],[26.44,431.99],[27.66,430.31],[29.47,429.27],[31.54,429.06]],[[32.23,442.25],[33.4,445.08],[36.23,446.25],[39.05,445.08],[40.23,442.25],[39.05,439.43],[36.23,438.25],[33.4,439.43],[32.23,442.25]],[[31.54,455.45],[34.55,467.38]],[[39.99,465.89],[37.6,456.38],[37.59,456.19],[37.65,456.01],[37.78,455.86],[37.96,455.78],[37.96,455.78],[38.34,455.83],[38.57,456.14],[40.96,465.65],[40.97,465.84],[40.91,466.03],[40.78,466.17],[40.6,466.25],[40.6,466.25],[40.22,466.2],[39.99,465.89]],[[36.99,465.89],[34.67,456.69],[34.73,456.31],[35.04,456.08],[35.04,456.08],[35.23,456.07],[35.41,456.13],[35.56,456.27],[35.64,456.44],[37.96,465.65],[37.97,465.84],[37.91,466.03],[37.78,466.17],[37.6,466.25],[37.6,466.25],[37.22,466.2],[36.99,465.89]]]},"f51053C5":{"angle":90,"fx":48,"fy":567.75,"mirror":false,"x":36.226,"y":567.755,"kind":"squat","w":50.25,"d":60,"paths":[[[31.54,554.56],[34.52,542.75]],[[36.99,544.12],[34.67,553.32],[34.73,553.7],[35.04,553.93],[35.04,553.93],[35.41,553.88],[35.64,553.57],[37.96,544.36],[37.97,544.17],[37.91,543.98],[37.78,543.84],[37.6,543.75],[37.6,543.75],[37.22,543.81],[36.99,544.12]],[[39.99,544.12],[37.6,553.63],[37.59,553.82],[37.65,554.0],[37.78,554.15],[37.96,554.23],[37.96,554.23],[38.34,554.18],[38.57,553.87],[40.96,544.36],[40.97,544.17],[40.91,543.98],[40.78,543.84],[40.6,543.75],[40.6,543.75],[40.22,543.81],[39.99,544.12]],[[64.32,558.11],[68.19,542.75]],[[48.99,544.12],[46.36,554.58],[46.35,554.77],[46.41,554.95],[46.54,555.1],[46.72,555.18],[46.72,555.18],[47.1,555.13],[47.33,554.82],[49.96,544.36],[49.97,544.17],[49.91,543.98],[49.78,543.84],[49.6,543.75],[49.6,543.75],[49.22,543.81],[48.99,544.12]],[[51.99,544.12],[49.28,554.9],[49.33,555.28],[49.64,555.51],[49.64,555.51],[50.02,555.45],[50.25,555.14],[52.96,544.36],[52.97,544.17],[52.91,543.98],[52.78,543.84],[52.6,543.75],[52.6,543.75],[52.22,543.81],[51.99,544.12]],[[54.99,544.12],[52.2,555.22],[52.25,555.6],[52.56,555.82],[52.56,555.82],[52.94,555.77],[53.17,555.46],[55.96,544.36],[55.97,544.17],[55.91,543.98],[55.78,543.84],[55.6,543.75],[55.6,543.75],[55.22,543.81],[54.99,544.12]],[[57.99,544.12],[55.11,555.55],[55.1,555.75],[55.17,555.93],[55.3,556.08],[55.47,556.16],[55.47,556.16],[55.85,556.11],[56.08,555.8],[58.96,544.36],[58.97,544.17],[58.91,543.98],[58.78,543.84],[58.6,543.75],[58.6,543.75],[58.22,543.81],[57.99,544.12]],[[60.99,544.12],[58.03,555.87],[58.09,556.25],[58.39,556.48],[58.39,556.48],[58.59,556.49],[58.77,556.42],[58.92,556.29],[59.0,556.11],[61.96,544.36],[61.97,544.17],[61.91,543.98],[61.78,543.84],[61.6,543.75],[61.6,543.75],[61.22,543.81],[60.99,544.12]],[[63.99,544.12],[60.95,556.18],[60.94,556.37],[61.01,556.56],[61.14,556.7],[61.32,556.78],[61.32,556.78],[61.7,556.73],[61.92,556.42],[64.96,544.36],[64.97,544.17],[64.91,543.98],[64.78,543.84],[64.6,543.75],[64.6,543.75],[64.22,543.81],[63.99,544.12]],[[42.99,544.12],[40.52,553.95],[40.51,554.14],[40.57,554.33],[40.7,554.47],[40.88,554.56],[40.88,554.56],[41.26,554.5],[41.49,554.19],[43.96,544.36],[43.97,544.17],[43.91,543.98],[43.78,543.84],[43.6,543.75],[43.6,543.75],[43.22,543.81],[42.99,544.12]],[[45.99,544.12],[43.43,554.28],[43.42,554.48],[43.49,554.66],[43.62,554.81],[43.79,554.89],[43.79,554.89],[44.17,554.84],[44.4,554.53],[46.96,544.36],[46.97,544.17],[46.91,543.98],[46.78,543.84],[46.6,543.75],[46.6,543.75],[46.22,543.81],[45.99,544.12]],[[78.0,592.75],[78.0,542.75]],[[18.0,542.75],[18.0,592.75]],[[78.0,542.75],[18.0,542.75]],[[31.54,580.95],[70.33,576.75]],[[18.0,592.75],[78.0,592.75]],[[45.99,591.39],[43.43,581.23],[43.42,581.03],[43.49,580.85],[43.62,580.7],[43.79,580.62],[43.79,580.62],[44.17,580.67],[44.4,580.98],[46.96,591.15],[46.97,591.34],[46.91,591.53],[46.78,591.67],[46.6,591.75],[46.6,591.75],[46.22,591.7],[45.99,591.39]],[[42.99,591.39],[40.52,581.56],[40.51,581.37],[40.57,581.18],[40.7,581.04],[40.88,580.95],[40.88,580.95],[41.26,581.01],[41.49,581.32],[43.96,591.15],[43.97,591.34],[43.91,591.53],[43.78,591.67],[43.6,591.75],[43.6,591.75],[43.22,591.7],[42.99,591.39]],[[70.33,558.76],[31.54,554.56]],[[73.0,573.76],[72.24,575.77],[70.33,576.75]],[[73.0,573.76],[73.0,561.75]],[[70.33,558.76],[72.24,559.74],[73.0,561.75]],[[64.32,577.4],[68.19,592.75]],[[63.99,591.39],[60.95,579.33],[60.94,579.14],[61.01,578.95],[61.14,578.81],[61.32,578.73],[61.32,578.73],[61.7,578.78],[61.92,579.09],[64.96,591.15],[64.97,591.34],[64.91,591.53],[64.78,591.67],[64.6,591.75],[64.6,591.75],[64.22,591.7],[63.99,591.39]],[[60.99,591.39],[58.03,579.64],[58.09,579.26],[58.39,579.03],[58.39,579.03],[58.59,579.02],[58.77,579.09],[58.92,579.22],[59.0,579.4],[61.96,591.15],[61.97,591.34],[61.91,591.53],[61.78,591.67],[61.6,591.75],[61.6,591.75],[61.22,591.7],[60.99,591.39]],[[57.99,591.39],[55.11,579.96],[55.1,579.76],[55.17,579.58],[55.3,579.43],[55.47,579.35],[55.47,579.35],[55.85,579.4],[56.08,579.71],[58.96,591.15],[58.97,591.34],[58.91,591.53],[58.78,591.67],[58.6,591.75],[58.6,591.75],[58.22,591.7],[57.99,591.39]],[[54.99,591.39],[52.2,580.29],[52.25,579.91],[52.56,579.69],[52.56,579.69],[52.94,579.74],[53.17,580.05],[55.96,591.15],[55.97,591.34],[55.91,591.53],[55.78,591.67],[55.6,591.75],[55.6,591.75],[55.22,591.7],[54.99,591.39]],[[51.99,591.39],[49.28,580.61],[49.33,580.23],[49.64,580.0],[49.64,580.0],[50.02,580.06],[50.25,580.37],[52.96,591.15],[52.97,591.34],[52.91,591.53],[52.78,591.67],[52.6,591.75],[52.6,591.75],[52.22,591.7],[51.99,591.39]],[[48.99,591.39],[46.36,580.93],[46.35,580.74],[46.41,580.56],[46.54,580.41],[46.72,580.33],[46.72,580.33],[47.1,580.38],[47.33,580.69],[49.96,591.15],[49.97,591.34],[49.91,591.53],[49.78,591.67],[49.6,591.75],[49.6,591.75],[49.22,591.7],[48.99,591.39]],[[31.54,580.95],[29.47,580.74],[27.66,579.7],[26.44,578.02],[26.0,575.98]],[[26.0,559.53],[26.0,575.98]],[[26.0,559.53],[26.44,557.49],[27.66,555.81],[29.47,554.77],[31.54,554.56]],[[32.23,567.75],[33.4,570.58],[36.23,571.75],[39.05,570.58],[40.23,567.75],[39.05,564.93],[36.23,563.75],[33.4,564.93],[32.23,567.75]],[[31.54,580.95],[34.55,592.88]],[[39.99,591.39],[37.6,581.88],[37.59,581.69],[37.65,581.51],[37.78,581.36],[37.96,581.28],[37.96,581.28],[38.34,581.33],[38.57,581.64],[40.96,591.15],[40.97,591.34],[40.91,591.53],[40.78,591.67],[40.6,591.75],[40.6,591.75],[40.22,591.7],[39.99,591.39]],[[36.99,591.39],[34.67,582.19],[34.73,581.81],[35.04,581.58],[35.04,581.58],[35.23,581.57],[35.41,581.63],[35.56,581.77],[35.64,581.94],[37.96,591.15],[37.97,591.34],[37.91,591.53],[37.78,591.67],[37.6,591.75],[37.6,591.75],[37.22,591.7],[36.99,591.39]]]},"f51053CB":{"angle":0,"fx":291.25,"fy":62.25,"mirror":false,"x":294.419,"y":67.935,"kind":"prefPedestal","w":45,"d":39,"paths":[[[293.75,92.75],[288.71,92.25],[284.02,90.79],[279.78,88.49],[276.08,85.43],[273.02,81.73],[270.72,77.49],[269.26,72.79],[268.75,67.75],[269.26,62.72],[270.72,58.02],[273.02,53.78],[276.08,50.08],[279.78,47.02],[284.02,44.72],[288.71,43.26],[293.75,42.75]],[[311.75,82.07],[306.49,86.91],[300.14,89.85],[293.21,90.75],[286.17,89.47],[279.87,86.09],[275.0,81.07],[271.86,74.82],[270.75,67.75],[271.86,60.69],[275.0,54.44],[279.87,49.42],[286.17,46.04],[293.21,44.76],[300.14,45.66],[306.49,48.6],[311.75,53.44]],[[313.75,67.75],[313.75,42.75]],[[313.75,42.75],[313.75,92.75]],[[313.75,92.75],[293.75,92.75]],[[293.75,42.75],[313.75,42.75]],[[313.75,42.75],[298.75,42.75]],[[313.75,42.75],[303.75,42.75]],[[313.75,42.75],[300.75,42.75]],[[313.75,42.75],[298.75,42.75]],[[309.79,70.09],[302.33,69.34]],[[302.33,65.61],[309.79,64.49]],[[309.79,64.49],[310.53,65.24]],[[310.53,65.24],[310.53,67.48]],[[310.53,67.48],[310.53,69.34]],[[310.53,69.34],[309.79,70.09]],[[309.79,69.71],[310.16,69.34]],[[310.16,69.34],[310.53,67.48]],[[310.53,67.48],[310.16,65.61]],[[310.16,65.61],[309.79,64.86]],[[309.79,64.86],[298.22,66.36]],[[298.22,66.36],[297.85,66.73]],[[297.85,66.73],[297.48,67.85]],[[297.48,67.85],[297.85,68.59]],[[297.85,68.59],[298.22,68.97]],[[298.22,68.97],[309.79,69.71]],[[307.78,77.92],[306.29,77.55]],[[306.29,77.55],[305.54,76.06]],[[305.54,76.06],[306.29,74.19]],[[306.29,74.19],[307.78,73.82]],[[307.78,73.82],[309.28,74.19]],[[309.28,74.19],[310.02,76.06]],[[310.02,76.06],[309.28,77.55]],[[309.28,77.55],[307.78,77.92]],[[307.78,61.13],[306.29,60.76]],[[306.29,60.76],[305.54,58.89]],[[305.54,58.89],[306.29,57.4]],[[306.29,57.4],[307.78,57.03]],[[307.78,57.03],[309.28,57.4]],[[309.28,57.4],[310.02,58.89]],[[310.02,58.89],[309.28,60.76]],[[309.28,60.76],[307.78,61.13]],[[307.78,77.92],[309.28,77.55]],[[309.28,77.55],[309.65,76.06]],[[309.65,76.06],[309.28,74.56]],[[309.28,74.56],[307.78,73.82]],[[307.78,73.82],[306.29,74.56]],[[306.29,74.56],[305.92,76.06]],[[305.92,76.06],[306.29,77.55]],[[306.29,77.55],[307.78,77.92]],[[307.78,61.13],[309.28,60.39]],[[309.28,60.39],[309.65,58.89]],[[309.65,58.89],[309.28,57.77]],[[309.28,57.77],[307.78,57.03]],[[307.78,57.03],[306.29,57.77]],[[306.29,57.77],[305.92,58.89]],[[305.92,58.89],[306.29,60.39]],[[306.29,60.39],[307.78,61.13]],[[292.26,67.93],[292.89,69.46],[294.42,70.09],[295.94,69.46],[296.58,67.93],[295.94,66.41],[294.42,65.78],[292.89,66.41],[292.26,67.93]],[[290.88,67.93],[291.92,70.44],[294.42,71.47],[296.92,70.44],[297.96,67.93],[296.92,65.43],[294.42,64.4],[291.92,65.43],[290.88,67.93]],[[311.75,53.44],[311.75,82.07]],[[300.8,48.11],[300.8,87.7]],[[299.13,45.46],[300.26,46.6],[300.8,48.11]],[[300.8,87.7],[300.41,88.96],[299.59,90.0]]]},"f51053CC":{"angle":0,"fx":291.25,"fy":187.75,"mirror":false,"x":294.419,"y":193.435,"kind":"prefPedestal","w":45,"d":39,"paths":[[[293.75,218.25],[288.71,217.75],[284.02,216.29],[279.78,213.99],[276.08,210.93],[273.02,207.23],[270.72,202.99],[269.26,198.29],[268.75,193.25],[269.26,188.22],[270.72,183.52],[273.02,179.28],[276.08,175.58],[279.78,172.52],[284.02,170.22],[288.71,168.76],[293.75,168.25]],[[311.75,207.57],[306.49,212.41],[300.14,215.35],[293.21,216.25],[286.17,214.97],[279.87,211.59],[275.0,206.57],[271.86,200.32],[270.75,193.25],[271.86,186.19],[275.0,179.94],[279.87,174.92],[286.17,171.54],[293.21,170.26],[300.14,171.16],[306.49,174.1],[311.75,178.94]],[[313.75,193.25],[313.75,168.25]],[[313.75,168.25],[313.75,218.25]],[[313.75,218.25],[293.75,218.25]],[[293.75,168.25],[313.75,168.25]],[[313.75,168.25],[298.75,168.25]],[[313.75,168.25],[303.75,168.25]],[[313.75,168.25],[300.75,168.25]],[[313.75,168.25],[298.75,168.25]],[[309.79,195.59],[302.33,194.84]],[[302.33,191.11],[309.79,189.99]],[[309.79,189.99],[310.53,190.74]],[[310.53,190.74],[310.53,192.98]],[[310.53,192.98],[310.53,194.84]],[[310.53,194.84],[309.79,195.59]],[[309.79,195.21],[310.16,194.84]],[[310.16,194.84],[310.53,192.98]],[[310.53,192.98],[310.16,191.11]],[[310.16,191.11],[309.79,190.36]],[[309.79,190.36],[298.22,191.86]],[[298.22,191.86],[297.85,192.23]],[[297.85,192.23],[297.48,193.35]],[[297.48,193.35],[297.85,194.09]],[[297.85,194.09],[298.22,194.47]],[[298.22,194.47],[309.79,195.21]],[[307.78,203.42],[306.29,203.05]],[[306.29,203.05],[305.54,201.56]],[[305.54,201.56],[306.29,199.69]],[[306.29,199.69],[307.78,199.32]],[[307.78,199.32],[309.28,199.69]],[[309.28,199.69],[310.02,201.56]],[[310.02,201.56],[309.28,203.05]],[[309.28,203.05],[307.78,203.42]],[[307.78,186.63],[306.29,186.26]],[[306.29,186.26],[305.54,184.39]],[[305.54,184.39],[306.29,182.9]],[[306.29,182.9],[307.78,182.53]],[[307.78,182.53],[309.28,182.9]],[[309.28,182.9],[310.02,184.39]],[[310.02,184.39],[309.28,186.26]],[[309.28,186.26],[307.78,186.63]],[[307.78,203.42],[309.28,203.05]],[[309.28,203.05],[309.65,201.56]],[[309.65,201.56],[309.28,200.06]],[[309.28,200.06],[307.78,199.32]],[[307.78,199.32],[306.29,200.06]],[[306.29,200.06],[305.92,201.56]],[[305.92,201.56],[306.29,203.05]],[[306.29,203.05],[307.78,203.42]],[[307.78,186.63],[309.28,185.89]],[[309.28,185.89],[309.65,184.39]],[[309.65,184.39],[309.28,183.27]],[[309.28,183.27],[307.78,182.53]],[[307.78,182.53],[306.29,183.27]],[[306.29,183.27],[305.92,184.39]],[[305.92,184.39],[306.29,185.89]],[[306.29,185.89],[307.78,186.63]],[[292.26,193.43],[292.89,194.96],[294.42,195.59],[295.94,194.96],[296.58,193.43],[295.94,191.91],[294.42,191.28],[292.89,191.91],[292.26,193.43]],[[290.88,193.43],[291.92,195.94],[294.42,196.97],[296.92,195.94],[297.96,193.43],[296.92,190.93],[294.42,189.9],[291.92,190.93],[290.88,193.43]],[[311.75,178.94],[311.75,207.57]],[[300.8,173.61],[300.8,213.2]],[[299.13,170.96],[300.26,172.1],[300.8,173.61]],[[300.8,213.2],[300.41,214.46],[299.59,215.5]]]},"f51053CD":{"angle":0,"fx":291.25,"fy":313.25,"mirror":false,"x":294.419,"y":318.935,"kind":"prefPedestal","w":45,"d":39,"paths":[[[293.75,343.75],[288.71,343.25],[284.02,341.79],[279.78,339.49],[276.08,336.43],[273.02,332.73],[270.72,328.49],[269.26,323.79],[268.75,318.75],[269.26,313.72],[270.72,309.02],[273.02,304.78],[276.08,301.08],[279.78,298.02],[284.02,295.72],[288.71,294.26],[293.75,293.75]],[[311.75,333.07],[306.49,337.91],[300.14,340.85],[293.21,341.75],[286.17,340.47],[279.87,337.09],[275.0,332.07],[271.86,325.82],[270.75,318.75],[271.86,311.69],[275.0,305.44],[279.87,300.42],[286.17,297.04],[293.21,295.76],[300.14,296.66],[306.49,299.6],[311.75,304.44]],[[313.75,318.75],[313.75,293.75]],[[313.75,293.75],[313.75,343.75]],[[313.75,343.75],[293.75,343.75]],[[293.75,293.75],[313.75,293.75]],[[313.75,293.75],[298.75,293.75]],[[313.75,293.75],[303.75,293.75]],[[313.75,293.75],[300.75,293.75]],[[313.75,293.75],[298.75,293.75]],[[309.79,321.09],[302.33,320.34]],[[302.33,316.61],[309.79,315.49]],[[309.79,315.49],[310.53,316.24]],[[310.53,316.24],[310.53,318.48]],[[310.53,318.48],[310.53,320.34]],[[310.53,320.34],[309.79,321.09]],[[309.79,320.71],[310.16,320.34]],[[310.16,320.34],[310.53,318.48]],[[310.53,318.48],[310.16,316.61]],[[310.16,316.61],[309.79,315.86]],[[309.79,315.86],[298.22,317.36]],[[298.22,317.36],[297.85,317.73]],[[297.85,317.73],[297.48,318.85]],[[297.48,318.85],[297.85,319.59]],[[297.85,319.59],[298.22,319.97]],[[298.22,319.97],[309.79,320.71]],[[307.78,328.92],[306.29,328.55]],[[306.29,328.55],[305.54,327.06]],[[305.54,327.06],[306.29,325.19]],[[306.29,325.19],[307.78,324.82]],[[307.78,324.82],[309.28,325.19]],[[309.28,325.19],[310.02,327.06]],[[310.02,327.06],[309.28,328.55]],[[309.28,328.55],[307.78,328.92]],[[307.78,312.13],[306.29,311.76]],[[306.29,311.76],[305.54,309.89]],[[305.54,309.89],[306.29,308.4]],[[306.29,308.4],[307.78,308.03]],[[307.78,308.03],[309.28,308.4]],[[309.28,308.4],[310.02,309.89]],[[310.02,309.89],[309.28,311.76]],[[309.28,311.76],[307.78,312.13]],[[307.78,328.92],[309.28,328.55]],[[309.28,328.55],[309.65,327.06]],[[309.65,327.06],[309.28,325.56]],[[309.28,325.56],[307.78,324.82]],[[307.78,324.82],[306.29,325.56]],[[306.29,325.56],[305.92,327.06]],[[305.92,327.06],[306.29,328.55]],[[306.29,328.55],[307.78,328.92]],[[307.78,312.13],[309.28,311.39]],[[309.28,311.39],[309.65,309.89]],[[309.65,309.89],[309.28,308.77]],[[309.28,308.77],[307.78,308.03]],[[307.78,308.03],[306.29,308.77]],[[306.29,308.77],[305.92,309.89]],[[305.92,309.89],[306.29,311.39]],[[306.29,311.39],[307.78,312.13]],[[292.26,318.93],[292.89,320.46],[294.42,321.09],[295.94,320.46],[296.58,318.93],[295.94,317.41],[294.42,316.78],[292.89,317.41],[292.26,318.93]],[[290.88,318.93],[291.92,321.44],[294.42,322.47],[296.92,321.44],[297.96,318.93],[296.92,316.43],[294.42,315.4],[291.92,316.43],[290.88,318.93]],[[311.75,304.44],[311.75,333.07]],[[300.8,299.11],[300.8,338.7]],[[299.13,296.46],[300.26,297.6],[300.8,299.11]],[[300.8,338.7],[300.41,339.96],[299.59,341.0]]]},"f51053CE":{"angle":0,"fx":291.25,"fy":438.75,"mirror":false,"x":294.419,"y":444.435,"kind":"prefPedestal","w":45,"d":39,"paths":[[[293.75,469.25],[288.71,468.75],[284.02,467.29],[279.78,464.99],[276.08,461.93],[273.02,458.23],[270.72,453.99],[269.26,449.29],[268.75,444.25],[269.26,439.22],[270.72,434.52],[273.02,430.28],[276.08,426.58],[279.78,423.52],[284.02,421.22],[288.71,419.76],[293.75,419.25]],[[311.75,458.57],[306.49,463.41],[300.14,466.35],[293.21,467.25],[286.17,465.97],[279.87,462.59],[275.0,457.57],[271.86,451.32],[270.75,444.25],[271.86,437.19],[275.0,430.94],[279.87,425.92],[286.17,422.54],[293.21,421.26],[300.14,422.16],[306.49,425.1],[311.75,429.94]],[[313.75,444.25],[313.75,419.25]],[[313.75,419.25],[313.75,469.25]],[[313.75,469.25],[293.75,469.25]],[[293.75,419.25],[313.75,419.25]],[[313.75,419.25],[298.75,419.25]],[[313.75,419.25],[303.75,419.25]],[[313.75,419.25],[300.75,419.25]],[[313.75,419.25],[298.75,419.25]],[[309.79,446.59],[302.33,445.84]],[[302.33,442.11],[309.79,440.99]],[[309.79,440.99],[310.53,441.74]],[[310.53,441.74],[310.53,443.98]],[[310.53,443.98],[310.53,445.84]],[[310.53,445.84],[309.79,446.59]],[[309.79,446.21],[310.16,445.84]],[[310.16,445.84],[310.53,443.98]],[[310.53,443.98],[310.16,442.11]],[[310.16,442.11],[309.79,441.36]],[[309.79,441.36],[298.22,442.86]],[[298.22,442.86],[297.85,443.23]],[[297.85,443.23],[297.48,444.35]],[[297.48,444.35],[297.85,445.09]],[[297.85,445.09],[298.22,445.47]],[[298.22,445.47],[309.79,446.21]],[[307.78,454.42],[306.29,454.05]],[[306.29,454.05],[305.54,452.56]],[[305.54,452.56],[306.29,450.69]],[[306.29,450.69],[307.78,450.32]],[[307.78,450.32],[309.28,450.69]],[[309.28,450.69],[310.02,452.56]],[[310.02,452.56],[309.28,454.05]],[[309.28,454.05],[307.78,454.42]],[[307.78,437.63],[306.29,437.26]],[[306.29,437.26],[305.54,435.39]],[[305.54,435.39],[306.29,433.9]],[[306.29,433.9],[307.78,433.53]],[[307.78,433.53],[309.28,433.9]],[[309.28,433.9],[310.02,435.39]],[[310.02,435.39],[309.28,437.26]],[[309.28,437.26],[307.78,437.63]],[[307.78,454.42],[309.28,454.05]],[[309.28,454.05],[309.65,452.56]],[[309.65,452.56],[309.28,451.06]],[[309.28,451.06],[307.78,450.32]],[[307.78,450.32],[306.29,451.06]],[[306.29,451.06],[305.92,452.56]],[[305.92,452.56],[306.29,454.05]],[[306.29,454.05],[307.78,454.42]],[[307.78,437.63],[309.28,436.89]],[[309.28,436.89],[309.65,435.39]],[[309.65,435.39],[309.28,434.27]],[[309.28,434.27],[307.78,433.53]],[[307.78,433.53],[306.29,434.27]],[[306.29,434.27],[305.92,435.39]],[[305.92,435.39],[306.29,436.89]],[[306.29,436.89],[307.78,437.63]],[[292.26,444.43],[292.89,445.96],[294.42,446.59],[295.94,445.96],[296.58,444.43],[295.94,442.91],[294.42,442.28],[292.89,442.91],[292.26,444.43]],[[290.88,444.43],[291.92,446.94],[294.42,447.97],[296.92,446.94],[297.96,444.43],[296.92,441.93],[294.42,440.9],[291.92,441.93],[290.88,444.43]],[[311.75,429.94],[311.75,458.57]],[[300.8,424.61],[300.8,464.2]],[[299.13,421.96],[300.26,423.1],[300.8,424.61]],[[300.8,464.2],[300.41,465.46],[299.59,466.5]]]},"f51054A7":{"angle":0,"fx":291.25,"fy":1003.5,"mirror":false,"x":294.419,"y":1009.185,"kind":"prefPedestal","w":45,"d":39,"paths":[[[293.75,1034.0],[288.71,1033.5],[284.02,1032.04],[279.78,1029.74],[276.08,1026.68],[273.02,1022.98],[270.72,1018.74],[269.26,1014.04],[268.75,1009.0],[269.26,1003.97],[270.72,999.27],[273.02,995.03],[276.08,991.33],[279.78,988.27],[284.02,985.97],[288.71,984.51],[293.75,984.0]],[[311.75,1023.32],[306.49,1028.16],[300.14,1031.1],[293.21,1032.0],[286.17,1030.72],[279.87,1027.34],[275.0,1022.32],[271.86,1016.07],[270.75,1009.0],[271.86,1001.94],[275.0,995.69],[279.87,990.67],[286.17,987.29],[293.21,986.01],[300.14,986.91],[306.49,989.85],[311.75,994.69]],[[313.75,1009.0],[313.75,984.0]],[[313.75,984.0],[313.75,1034.0]],[[313.75,1034.0],[293.75,1034.0]],[[293.75,984.0],[313.75,984.0]],[[313.75,984.0],[298.75,984.0]],[[313.75,984.0],[303.75,984.0]],[[313.75,984.0],[300.75,984.0]],[[313.75,984.0],[298.75,984.0]],[[309.79,1011.34],[302.33,1010.59]],[[302.33,1006.86],[309.79,1005.74]],[[309.79,1005.74],[310.53,1006.49]],[[310.53,1006.49],[310.53,1008.73]],[[310.53,1008.73],[310.53,1010.59]],[[310.53,1010.59],[309.79,1011.34]],[[309.79,1010.96],[310.16,1010.59]],[[310.16,1010.59],[310.53,1008.73]],[[310.53,1008.73],[310.16,1006.86]],[[310.16,1006.86],[309.79,1006.11]],[[309.79,1006.11],[298.22,1007.61]],[[298.22,1007.61],[297.85,1007.98]],[[297.85,1007.98],[297.48,1009.1]],[[297.48,1009.1],[297.85,1009.84]],[[297.85,1009.84],[298.22,1010.22]],[[298.22,1010.22],[309.79,1010.96]],[[307.78,1019.17],[306.29,1018.8]],[[306.29,1018.8],[305.54,1017.31]],[[305.54,1017.31],[306.29,1015.44]],[[306.29,1015.44],[307.78,1015.07]],[[307.78,1015.07],[309.28,1015.44]],[[309.28,1015.44],[310.02,1017.31]],[[310.02,1017.31],[309.28,1018.8]],[[309.28,1018.8],[307.78,1019.17]],[[307.78,1002.38],[306.29,1002.01]],[[306.29,1002.01],[305.54,1000.14]],[[305.54,1000.14],[306.29,998.65]],[[306.29,998.65],[307.78,998.28]],[[307.78,998.28],[309.28,998.65]],[[309.28,998.65],[310.02,1000.14]],[[310.02,1000.14],[309.28,1002.01]],[[309.28,1002.01],[307.78,1002.38]],[[307.78,1019.17],[309.28,1018.8]],[[309.28,1018.8],[309.65,1017.31]],[[309.65,1017.31],[309.28,1015.81]],[[309.28,1015.81],[307.78,1015.07]],[[307.78,1015.07],[306.29,1015.81]],[[306.29,1015.81],[305.92,1017.31]],[[305.92,1017.31],[306.29,1018.8]],[[306.29,1018.8],[307.78,1019.17]],[[307.78,1002.38],[309.28,1001.64]],[[309.28,1001.64],[309.65,1000.14]],[[309.65,1000.14],[309.28,999.02]],[[309.28,999.02],[307.78,998.28]],[[307.78,998.28],[306.29,999.02]],[[306.29,999.02],[305.92,1000.14]],[[305.92,1000.14],[306.29,1001.64]],[[306.29,1001.64],[307.78,1002.38]],[[292.26,1009.18],[292.89,1010.71],[294.42,1011.34],[295.94,1010.71],[296.58,1009.18],[295.94,1007.66],[294.42,1007.03],[292.89,1007.66],[292.26,1009.18]],[[290.88,1009.18],[291.92,1011.69],[294.42,1012.72],[296.92,1011.69],[297.96,1009.18],[296.92,1006.68],[294.42,1005.65],[291.92,1006.68],[290.88,1009.18]],[[311.75,994.69],[311.75,1023.32]],[[300.8,989.36],[300.8,1028.95]],[[299.13,986.71],[300.26,987.85],[300.8,989.36]],[[300.8,1028.95],[300.41,1030.21],[299.59,1031.25]]]},"f51054A8":{"angle":0,"fx":291.25,"fy":1129,"mirror":false,"x":294.419,"y":1134.685,"kind":"prefPedestal","w":45,"d":39,"paths":[[[293.75,1159.5],[288.71,1159.0],[284.02,1157.54],[279.78,1155.24],[276.08,1152.18],[273.02,1148.48],[270.72,1144.24],[269.26,1139.54],[268.75,1134.5],[269.26,1129.47],[270.72,1124.77],[273.02,1120.53],[276.08,1116.83],[279.78,1113.77],[284.02,1111.47],[288.71,1110.01],[293.75,1109.5]],[[311.75,1148.82],[306.49,1153.66],[300.14,1156.6],[293.21,1157.5],[286.17,1156.22],[279.87,1152.84],[275.0,1147.82],[271.86,1141.57],[270.75,1134.5],[271.86,1127.44],[275.0,1121.19],[279.87,1116.17],[286.17,1112.79],[293.21,1111.51],[300.14,1112.41],[306.49,1115.35],[311.75,1120.19]],[[313.75,1134.5],[313.75,1109.5]],[[313.75,1109.5],[313.75,1159.5]],[[313.75,1159.5],[293.75,1159.5]],[[293.75,1109.5],[313.75,1109.5]],[[313.75,1109.5],[298.75,1109.5]],[[313.75,1109.5],[303.75,1109.5]],[[313.75,1109.5],[300.75,1109.5]],[[313.75,1109.5],[298.75,1109.5]],[[309.79,1136.84],[302.33,1136.09]],[[302.33,1132.36],[309.79,1131.24]],[[309.79,1131.24],[310.53,1131.99]],[[310.53,1131.99],[310.53,1134.23]],[[310.53,1134.23],[310.53,1136.09]],[[310.53,1136.09],[309.79,1136.84]],[[309.79,1136.46],[310.16,1136.09]],[[310.16,1136.09],[310.53,1134.23]],[[310.53,1134.23],[310.16,1132.36]],[[310.16,1132.36],[309.79,1131.61]],[[309.79,1131.61],[298.22,1133.11]],[[298.22,1133.11],[297.85,1133.48]],[[297.85,1133.48],[297.48,1134.6]],[[297.48,1134.6],[297.85,1135.34]],[[297.85,1135.34],[298.22,1135.72]],[[298.22,1135.72],[309.79,1136.46]],[[307.78,1144.67],[306.29,1144.3]],[[306.29,1144.3],[305.54,1142.81]],[[305.54,1142.81],[306.29,1140.94]],[[306.29,1140.94],[307.78,1140.57]],[[307.78,1140.57],[309.28,1140.94]],[[309.28,1140.94],[310.02,1142.81]],[[310.02,1142.81],[309.28,1144.3]],[[309.28,1144.3],[307.78,1144.67]],[[307.78,1127.88],[306.29,1127.51]],[[306.29,1127.51],[305.54,1125.64]],[[305.54,1125.64],[306.29,1124.15]],[[306.29,1124.15],[307.78,1123.78]],[[307.78,1123.78],[309.28,1124.15]],[[309.28,1124.15],[310.02,1125.64]],[[310.02,1125.64],[309.28,1127.51]],[[309.28,1127.51],[307.78,1127.88]],[[307.78,1144.67],[309.28,1144.3]],[[309.28,1144.3],[309.65,1142.81]],[[309.65,1142.81],[309.28,1141.31]],[[309.28,1141.31],[307.78,1140.57]],[[307.78,1140.57],[306.29,1141.31]],[[306.29,1141.31],[305.92,1142.81]],[[305.92,1142.81],[306.29,1144.3]],[[306.29,1144.3],[307.78,1144.67]],[[307.78,1127.88],[309.28,1127.14]],[[309.28,1127.14],[309.65,1125.64]],[[309.65,1125.64],[309.28,1124.52]],[[309.28,1124.52],[307.78,1123.78]],[[307.78,1123.78],[306.29,1124.52]],[[306.29,1124.52],[305.92,1125.64]],[[305.92,1125.64],[306.29,1127.14]],[[306.29,1127.14],[307.78,1127.88]],[[292.26,1134.68],[292.89,1136.21],[294.42,1136.84],[295.94,1136.21],[296.58,1134.68],[295.94,1133.16],[294.42,1132.53],[292.89,1133.16],[292.26,1134.68]],[[290.88,1134.68],[291.92,1137.19],[294.42,1138.22],[296.92,1137.19],[297.96,1134.68],[296.92,1132.18],[294.42,1131.15],[291.92,1132.18],[290.88,1134.68]],[[311.75,1120.19],[311.75,1148.82]],[[300.8,1114.86],[300.8,1154.45]],[[299.13,1112.21],[300.26,1113.35],[300.8,1114.86]],[[300.8,1154.45],[300.41,1155.71],[299.59,1156.75]]]},"f51054A9":{"angle":0,"fx":291.25,"fy":1254.5,"mirror":false,"x":294.419,"y":1260.185,"kind":"prefPedestal","w":45,"d":39,"paths":[[[293.75,1285.0],[288.71,1284.5],[284.02,1283.04],[279.78,1280.74],[276.08,1277.68],[273.02,1273.98],[270.72,1269.74],[269.26,1265.04],[268.75,1260.0],[269.26,1254.97],[270.72,1250.27],[273.02,1246.03],[276.08,1242.33],[279.78,1239.27],[284.02,1236.97],[288.71,1235.51],[293.75,1235.0]],[[311.75,1274.32],[306.49,1279.16],[300.14,1282.1],[293.21,1283.0],[286.17,1281.72],[279.87,1278.34],[275.0,1273.32],[271.86,1267.07],[270.75,1260.0],[271.86,1252.94],[275.0,1246.69],[279.87,1241.67],[286.17,1238.29],[293.21,1237.01],[300.14,1237.91],[306.49,1240.85],[311.75,1245.69]],[[313.75,1260.0],[313.75,1235.0]],[[313.75,1235.0],[313.75,1285.0]],[[313.75,1285.0],[293.75,1285.0]],[[293.75,1235.0],[313.75,1235.0]],[[313.75,1235.0],[298.75,1235.0]],[[313.75,1235.0],[303.75,1235.0]],[[313.75,1235.0],[300.75,1235.0]],[[313.75,1235.0],[298.75,1235.0]],[[309.79,1262.34],[302.33,1261.59]],[[302.33,1257.86],[309.79,1256.74]],[[309.79,1256.74],[310.53,1257.49]],[[310.53,1257.49],[310.53,1259.73]],[[310.53,1259.73],[310.53,1261.59]],[[310.53,1261.59],[309.79,1262.34]],[[309.79,1261.96],[310.16,1261.59]],[[310.16,1261.59],[310.53,1259.73]],[[310.53,1259.73],[310.16,1257.86]],[[310.16,1257.86],[309.79,1257.11]],[[309.79,1257.11],[298.22,1258.61]],[[298.22,1258.61],[297.85,1258.98]],[[297.85,1258.98],[297.48,1260.1]],[[297.48,1260.1],[297.85,1260.84]],[[297.85,1260.84],[298.22,1261.22]],[[298.22,1261.22],[309.79,1261.96]],[[307.78,1270.17],[306.29,1269.8]],[[306.29,1269.8],[305.54,1268.31]],[[305.54,1268.31],[306.29,1266.44]],[[306.29,1266.44],[307.78,1266.07]],[[307.78,1266.07],[309.28,1266.44]],[[309.28,1266.44],[310.02,1268.31]],[[310.02,1268.31],[309.28,1269.8]],[[309.28,1269.8],[307.78,1270.17]],[[307.78,1253.38],[306.29,1253.01]],[[306.29,1253.01],[305.54,1251.14]],[[305.54,1251.14],[306.29,1249.65]],[[306.29,1249.65],[307.78,1249.28]],[[307.78,1249.28],[309.28,1249.65]],[[309.28,1249.65],[310.02,1251.14]],[[310.02,1251.14],[309.28,1253.01]],[[309.28,1253.01],[307.78,1253.38]],[[307.78,1270.17],[309.28,1269.8]],[[309.28,1269.8],[309.65,1268.31]],[[309.65,1268.31],[309.28,1266.81]],[[309.28,1266.81],[307.78,1266.07]],[[307.78,1266.07],[306.29,1266.81]],[[306.29,1266.81],[305.92,1268.31]],[[305.92,1268.31],[306.29,1269.8]],[[306.29,1269.8],[307.78,1270.17]],[[307.78,1253.38],[309.28,1252.64]],[[309.28,1252.64],[309.65,1251.14]],[[309.65,1251.14],[309.28,1250.02]],[[309.28,1250.02],[307.78,1249.28]],[[307.78,1249.28],[306.29,1250.02]],[[306.29,1250.02],[305.92,1251.14]],[[305.92,1251.14],[306.29,1252.64]],[[306.29,1252.64],[307.78,1253.38]],[[292.26,1260.18],[292.89,1261.71],[294.42,1262.34],[295.94,1261.71],[296.58,1260.18],[295.94,1258.66],[294.42,1258.03],[292.89,1258.66],[292.26,1260.18]],[[290.88,1260.18],[291.92,1262.69],[294.42,1263.72],[296.92,1262.69],[297.96,1260.18],[296.92,1257.68],[294.42,1256.65],[291.92,1257.68],[290.88,1260.18]],[[311.75,1245.69],[311.75,1274.32]],[[300.8,1240.36],[300.8,1279.95]],[[299.13,1237.71],[300.26,1238.85],[300.8,1240.36]],[[300.8,1279.95],[300.41,1281.21],[299.59,1282.25]]]},"f51054AA":{"angle":0,"fx":291.25,"fy":1380,"mirror":false,"x":294.419,"y":1385.685,"kind":"prefPedestal","w":45,"d":39,"paths":[[[293.75,1410.5],[288.71,1410.0],[284.02,1408.54],[279.78,1406.24],[276.08,1403.18],[273.02,1399.48],[270.72,1395.24],[269.26,1390.54],[268.75,1385.5],[269.26,1380.47],[270.72,1375.77],[273.02,1371.53],[276.08,1367.83],[279.78,1364.77],[284.02,1362.47],[288.71,1361.01],[293.75,1360.5]],[[311.75,1399.82],[306.49,1404.66],[300.14,1407.6],[293.21,1408.5],[286.17,1407.22],[279.87,1403.84],[275.0,1398.82],[271.86,1392.57],[270.75,1385.5],[271.86,1378.44],[275.0,1372.19],[279.87,1367.17],[286.17,1363.79],[293.21,1362.51],[300.14,1363.41],[306.49,1366.35],[311.75,1371.19]],[[313.75,1385.5],[313.75,1360.5]],[[313.75,1360.5],[313.75,1410.5]],[[313.75,1410.5],[293.75,1410.5]],[[293.75,1360.5],[313.75,1360.5]],[[313.75,1360.5],[298.75,1360.5]],[[313.75,1360.5],[303.75,1360.5]],[[313.75,1360.5],[300.75,1360.5]],[[313.75,1360.5],[298.75,1360.5]],[[309.79,1387.84],[302.33,1387.09]],[[302.33,1383.36],[309.79,1382.24]],[[309.79,1382.24],[310.53,1382.99]],[[310.53,1382.99],[310.53,1385.23]],[[310.53,1385.23],[310.53,1387.09]],[[310.53,1387.09],[309.79,1387.84]],[[309.79,1387.46],[310.16,1387.09]],[[310.16,1387.09],[310.53,1385.23]],[[310.53,1385.23],[310.16,1383.36]],[[310.16,1383.36],[309.79,1382.61]],[[309.79,1382.61],[298.22,1384.11]],[[298.22,1384.11],[297.85,1384.48]],[[297.85,1384.48],[297.48,1385.6]],[[297.48,1385.6],[297.85,1386.34]],[[297.85,1386.34],[298.22,1386.72]],[[298.22,1386.72],[309.79,1387.46]],[[307.78,1395.67],[306.29,1395.3]],[[306.29,1395.3],[305.54,1393.81]],[[305.54,1393.81],[306.29,1391.94]],[[306.29,1391.94],[307.78,1391.57]],[[307.78,1391.57],[309.28,1391.94]],[[309.28,1391.94],[310.02,1393.81]],[[310.02,1393.81],[309.28,1395.3]],[[309.28,1395.3],[307.78,1395.67]],[[307.78,1378.88],[306.29,1378.51]],[[306.29,1378.51],[305.54,1376.64]],[[305.54,1376.64],[306.29,1375.15]],[[306.29,1375.15],[307.78,1374.78]],[[307.78,1374.78],[309.28,1375.15]],[[309.28,1375.15],[310.02,1376.64]],[[310.02,1376.64],[309.28,1378.51]],[[309.28,1378.51],[307.78,1378.88]],[[307.78,1395.67],[309.28,1395.3]],[[309.28,1395.3],[309.65,1393.81]],[[309.65,1393.81],[309.28,1392.31]],[[309.28,1392.31],[307.78,1391.57]],[[307.78,1391.57],[306.29,1392.31]],[[306.29,1392.31],[305.92,1393.81]],[[305.92,1393.81],[306.29,1395.3]],[[306.29,1395.3],[307.78,1395.67]],[[307.78,1378.88],[309.28,1378.14]],[[309.28,1378.14],[309.65,1376.64]],[[309.65,1376.64],[309.28,1375.52]],[[309.28,1375.52],[307.78,1374.78]],[[307.78,1374.78],[306.29,1375.52]],[[306.29,1375.52],[305.92,1376.64]],[[305.92,1376.64],[306.29,1378.14]],[[306.29,1378.14],[307.78,1378.88]],[[292.26,1385.68],[292.89,1387.21],[294.42,1387.84],[295.94,1387.21],[296.58,1385.68],[295.94,1384.16],[294.42,1383.53],[292.89,1384.16],[292.26,1385.68]],[[290.88,1385.68],[291.92,1388.19],[294.42,1389.22],[296.92,1388.19],[297.96,1385.68],[296.92,1383.18],[294.42,1382.15],[291.92,1383.18],[290.88,1385.68]],[[311.75,1371.19],[311.75,1399.82]],[[300.8,1365.86],[300.8,1405.45]],[[299.13,1363.21],[300.26,1364.35],[300.8,1365.86]],[[300.8,1405.45],[300.41,1406.71],[299.59,1407.75]]]},"f5105601":{"angle":0,"fx":3175,"fy":945.75,"mirror":false,"x":3175.207,"y":924.383,"kind":"sink","w":50,"d":100,"paths":[[[3164.71,946.24],[3165.29,946.24]],[[3166.44,947.4],[3166.1,946.58],[3165.29,946.24]],[[3166.44,947.4],[3166.44,984.17]],[[3165.29,985.33],[3166.1,984.99],[3166.44,984.17]],[[3165.29,985.33],[3164.71,985.33]],[[3163.56,984.17],[3163.65,984.62],[3163.9,984.99],[3164.27,985.24],[3164.71,985.33]],[[3163.56,984.17],[3163.56,947.4]],[[3164.71,946.24],[3163.9,946.58],[3163.56,947.4]],[[3185.45,946.24],[3186.02,946.24]],[[3187.17,947.4],[3186.84,946.58],[3186.02,946.24]],[[3187.17,947.4],[3187.17,984.17]],[[3186.02,985.33],[3186.84,984.99],[3187.17,984.17]],[[3186.02,985.33],[3185.45,985.33]],[[3184.29,984.17],[3184.38,984.62],[3184.63,984.99],[3185.01,985.24],[3185.45,985.33]],[[3184.29,984.17],[3184.29,947.4]],[[3185.45,946.24],[3184.63,946.58],[3184.29,947.4]],[[3180.26,946.24],[3180.84,946.24]],[[3181.99,947.4],[3181.65,946.58],[3180.84,946.24]],[[3181.99,947.4],[3181.99,984.17]],[[3180.84,985.33],[3181.65,984.99],[3181.99,984.17]],[[3180.84,985.33],[3180.26,985.33]],[[3179.11,984.17],[3179.2,984.62],[3179.45,984.99],[3179.82,985.24],[3180.26,985.33]],[[3179.11,984.17],[3179.11,947.4]],[[3180.26,946.24],[3179.45,946.58],[3179.11,947.4]],[[3175.08,946.24],[3175.65,946.24]],[[3176.81,947.4],[3176.47,946.58],[3175.65,946.24]],[[3176.81,947.4],[3176.81,984.17]],[[3175.65,985.33],[3176.47,984.99],[3176.81,984.17]],[[3175.65,985.33],[3175.08,985.33]],[[3173.93,984.17],[3174.01,984.62],[3174.26,984.99],[3174.64,985.24],[3175.08,985.33]],[[3173.93,984.17],[3173.93,947.4]],[[3175.08,946.24],[3174.26,946.58],[3173.93,947.4]],[[3169.89,946.24],[3170.47,946.24]],[[3171.62,947.4],[3171.28,946.58],[3170.47,946.24]],[[3171.62,947.4],[3171.62,984.17]],[[3170.47,985.33],[3171.28,984.99],[3171.62,984.17]],[[3170.47,985.33],[3169.89,985.33]],[[3168.74,984.17],[3168.83,984.62],[3169.08,984.99],[3169.45,985.24],[3169.89,985.33]],[[3168.74,984.17],[3168.74,947.4]],[[3169.89,946.24],[3169.08,946.58],[3168.74,947.4]],[[3161.25,945.52],[3161.25,951.43]],[[3158.6,954.08],[3160.48,953.31],[3161.25,951.43]],[[3158.6,954.08],[3158.14,954.08]],[[3158.14,954.08],[3156.27,954.86],[3155.49,956.73]],[[3155.49,956.73],[3155.49,985.6]],[[3155.49,985.6],[3155.7,986.61],[3156.27,987.47],[3157.13,988.05],[3158.14,988.25]],[[3158.14,988.25],[3192.01,988.25]],[[3192.01,988.25],[3193.89,987.47],[3194.66,985.6]],[[3194.66,985.6],[3194.66,956.73]],[[3194.66,956.73],[3193.89,954.86],[3192.01,954.08]],[[3192.01,954.08],[3191.55,954.08]],[[3188.9,951.43],[3189.68,953.31],[3191.55,954.08]],[[3188.9,951.43],[3188.9,945.52]],[[3197.54,904.97],[3197.54,986.52]],[[3192.93,991.13],[3194.73,990.76],[3196.19,989.78],[3197.18,988.31],[3197.54,986.52]],[[3192.93,991.13],[3157.22,991.13]],[[3152.61,986.52],[3152.96,988.28],[3153.96,989.78],[3155.46,990.78],[3157.22,991.13]],[[3152.61,986.52],[3152.61,904.97]],[[3157.22,900.36],[3155.43,900.73],[3153.96,901.71],[3152.98,903.18],[3152.61,904.97]],[[3200.1,896.75],[3200.1,993.43],[3199.92,994.31],[3199.43,995.06],[3198.68,995.56],[3197.8,995.73],[3152.36,995.73],[3150.73,995.06],[3150.06,993.43],[3150.06,898.06],[3150.73,896.43],[3152.36,895.75],[3199.1,895.75],[3199.81,896.05],[3200.1,896.75]],[[3190.63,955.93],[3191.21,955.93]],[[3192.36,957.08],[3192.02,956.26],[3191.21,955.93]],[[3192.36,957.08],[3192.36,984.17]],[[3191.21,985.33],[3192.02,984.99],[3192.36,984.17]],[[3191.21,985.33],[3190.63,985.33]],[[3189.48,984.17],[3189.57,984.62],[3189.82,984.99],[3190.19,985.24],[3190.63,985.33]],[[3189.48,984.17],[3189.48,957.08]],[[3190.63,955.93],[3189.82,956.26],[3189.48,957.08]],[[3159.53,955.93],[3160.1,955.93]],[[3161.25,957.08],[3160.92,956.26],[3160.1,955.93]],[[3161.25,957.08],[3161.25,984.17]],[[3160.1,985.33],[3160.92,984.99],[3161.25,984.17]],[[3160.1,985.33],[3159.53,985.33]],[[3158.37,984.17],[3158.46,984.62],[3158.71,984.99],[3159.09,985.24],[3159.53,985.33]],[[3158.37,984.17],[3158.37,957.08]],[[3159.53,955.93],[3158.71,956.26],[3158.37,957.08]],[[3157.22,900.36],[3192.93,900.36]],[[3197.54,904.97],[3197.18,903.18],[3196.19,901.71],[3194.73,900.73],[3192.93,900.36]],[[3161.25,903.24],[3188.9,903.24]],[[3194.66,909.0],[3194.21,906.76],[3192.97,904.93],[3191.14,903.7],[3188.9,903.24]],[[3194.66,909.0],[3194.66,939.76]],[[3188.9,945.52],[3191.14,945.07],[3192.97,943.84],[3194.21,942.01],[3194.66,939.76]],[[3188.9,945.52],[3161.25,945.52]],[[3155.49,939.76],[3155.93,941.97],[3157.18,943.84],[3159.05,945.08],[3161.25,945.52]],[[3155.49,939.76],[3155.49,909.0]],[[3161.25,903.24],[3159.01,903.7],[3157.18,904.93],[3155.95,906.76],[3155.49,909.0]],[[3178.09,924.38],[3177.24,926.42],[3175.21,927.26],[3173.17,926.42],[3172.33,924.38],[3173.17,922.35],[3175.21,921.5],[3177.24,922.35],[3178.09,924.38]],[[3179.79,924.38],[3179.43,926.17],[3178.45,927.62],[3176.99,928.6],[3175.21,928.96],[3173.42,928.6],[3171.97,927.62],[3170.99,926.17],[3170.63,924.38],[3170.99,922.6],[3171.97,921.14],[3173.42,920.16],[3175.21,919.8],[3176.99,920.16],[3178.45,921.14],[3179.43,922.6],[3179.79,924.38]]]},"f510A190":{"angle":270,"fx":1543.125,"fy":166.25,"mirror":false,"x":1537.597,"y":160.275,"kind":"prefWallWC","w":36,"d":54,"paths":[[[1538.53,172.58],[1536.87,171.9],[1535.09,171.67]],[[1535.09,148.88],[1536.87,148.65],[1538.53,147.97]],[[1574.75,160.27],[1574.37,157.39],[1573.24,154.7]],[[1573.24,154.7],[1571.11,151.81],[1568.42,149.43]],[[1568.42,149.43],[1565.2,147.52],[1561.7,146.17]],[[1561.7,146.17],[1557.47,145.25],[1553.15,144.94]],[[1553.15,149.04],[1548.78,149.93],[1545.21,152.33],[1542.8,155.9],[1541.92,160.27],[1542.8,164.65],[1545.21,168.22],[1548.78,170.62],[1553.15,171.51]],[[1560.55,150.11],[1556.89,149.31],[1553.15,149.04]],[[1568.42,171.12],[1571.11,168.74],[1573.24,165.85]],[[1573.24,165.85],[1574.37,163.16],[1574.75,160.27]],[[1541.92,174.52],[1538.53,172.58]],[[1553.15,155.95],[1552.97,156.0],[1552.84,156.13]],[[1552.84,156.13],[1552.57,156.66],[1552.38,157.22]],[[1552.38,157.22],[1552.25,157.85],[1552.16,158.5]],[[1552.16,158.5],[1552.09,159.38],[1552.06,160.27]],[[1552.06,160.27],[1552.09,161.17],[1552.16,162.05]],[[1552.16,162.05],[1552.25,162.7],[1552.38,163.33]],[[1552.38,163.33],[1552.57,163.89],[1552.84,164.42]],[[1552.84,164.42],[1552.97,164.55],[1553.15,164.6]],[[1541.92,174.52],[1547.51,175.3],[1553.15,175.61]],[[1569.7,156.77],[1568.08,154.58],[1566.05,152.78]],[[1570.65,160.27],[1570.4,158.46],[1569.7,156.77]],[[1559.9,158.49],[1559.9,160.27]],[[1559.9,158.49],[1559.56,157.62],[1558.73,157.2]],[[1558.73,163.35],[1559.56,162.93],[1559.9,162.06]],[[1559.9,162.06],[1559.9,160.27]],[[1561.7,174.38],[1565.2,173.03],[1568.42,171.12]],[[1566.05,152.78],[1563.41,151.21],[1560.55,150.11]],[[1552.6,156.57],[1558.73,157.2]],[[1552.6,163.98],[1558.73,163.35]],[[1553.15,171.51],[1556.89,171.24],[1560.55,170.44]],[[1560.55,170.44],[1563.41,169.34],[1566.05,167.77]],[[1566.05,167.77],[1568.08,165.97],[1569.7,163.78]],[[1569.7,163.78],[1570.4,162.09],[1570.65,160.27]],[[1553.15,175.61],[1557.47,175.3],[1561.7,174.38]],[[1541.92,146.03],[1538.53,147.97]],[[1553.15,144.94],[1547.51,145.25],[1541.92,146.03]],[[1529.22,172.15],[1529.22,148.39]],[[1516.0,172.15],[1516.0,148.39]],[[1528.53,172.15],[1528.53,148.39]],[[1530.43,171.29],[1530.43,149.26]],[[1531.98,150.99],[1531.51,149.25],[1530.23,147.98]],[[1525.76,175.61],[1528.2,174.6],[1529.22,172.15]],[[1525.07,175.61],[1527.51,174.6],[1528.53,172.15]],[[1526.11,175.61],[1519.45,175.61]],[[1526.11,175.61],[1529.16,174.35],[1530.43,171.29]],[[1516.0,172.15],[1517.01,174.6],[1519.45,175.61]],[[1531.98,169.56],[1531.98,150.99]],[[1530.23,172.57],[1531.51,171.3],[1531.98,169.56]],[[1531.27,171.67],[1535.09,171.67]],[[1526.11,144.94],[1519.45,144.94]],[[1530.43,149.26],[1530.1,147.61],[1529.16,146.2],[1527.76,145.27],[1526.11,144.94]],[[1531.27,148.88],[1535.09,148.88]],[[1529.22,148.39],[1528.95,147.07],[1528.2,145.95],[1527.08,145.2],[1525.76,144.94]],[[1519.45,144.94],[1517.01,145.95],[1516.0,148.39]],[[1528.53,148.39],[1528.26,147.07],[1527.51,145.95],[1526.39,145.2],[1525.07,144.94]],[[1521.53,182.78],[1521.26,182.89],[1521.01,183.03]],[[1521.01,183.03],[1521.01,183.34]],[[1523.3,183.16],[1523.3,183.03]],[[1523.3,183.03],[1523.04,182.89],[1522.77,182.78]],[[1521.01,185.11],[1521.26,185.25],[1521.53,185.36]],[[1521.01,185.11],[1521.01,184.8]],[[1522.78,185.36],[1522.63,185.8],[1522.74,186.25]],[[1522.78,185.36],[1522.15,185.36]],[[1522.15,185.36],[1521.53,185.36]],[[1521.56,186.25],[1521.67,185.8],[1521.53,185.36]],[[1521.56,186.25],[1521.43,186.62],[1521.5,187.0],[1521.77,187.29],[1522.15,187.4]],[[1522.15,187.4],[1522.53,187.29],[1522.8,187.0],[1522.88,186.62],[1522.74,186.25]],[[1523.56,184.84],[1523.72,184.63],[1523.82,184.38]],[[1520.36,185.22],[1520.56,185.22]],[[1520.56,185.22],[1520.68,185.01]],[[1520.68,185.01],[1520.68,183.13]],[[1520.68,183.13],[1520.56,182.93]],[[1520.56,182.93],[1520.36,182.93]],[[1523.82,183.76],[1523.85,183.76]],[[1523.88,184.07],[1523.87,183.92],[1523.85,183.76]],[[1523.85,184.38],[1523.87,184.23],[1523.88,184.07]],[[1523.85,184.38],[1523.82,184.38]],[[1523.82,184.38],[1523.82,183.76]],[[1523.82,183.76],[1523.72,183.52],[1523.56,183.31]],[[1520.68,183.34],[1521.01,183.34]],[[1521.01,183.34],[1521.01,184.8]],[[1521.01,184.8],[1520.68,184.8]],[[1522.15,183.34],[1521.64,183.56],[1521.42,184.07],[1521.64,184.59],[1522.15,184.8]],[[1522.15,184.8],[1522.67,184.59],[1522.88,184.07],[1522.67,183.56],[1522.15,183.34]],[[1522.78,185.36],[1523.04,185.25],[1523.3,185.11]],[[1523.3,185.11],[1523.3,184.98]],[[1523.3,184.98],[1523.33,185.07],[1523.43,185.11],[1523.52,185.07],[1523.56,184.98]],[[1523.56,184.98],[1523.56,184.84]],[[1523.56,184.84],[1523.56,183.31]],[[1523.56,183.31],[1523.56,183.16]],[[1523.56,183.16],[1523.52,183.07],[1523.43,183.03],[1523.33,183.07],[1523.3,183.16]],[[1523.3,183.16],[1523.3,184.21]],[[1523.3,184.21],[1523.3,184.98]],[[1517.04,185.27],[1520.34,185.27]],[[1520.34,185.27],[1520.36,185.24],[1520.37,185.2]],[[1520.37,185.2],[1520.37,182.94]],[[1520.37,182.94],[1520.36,182.9],[1520.34,182.87]],[[1520.34,182.87],[1517.04,182.87]],[[1521.53,182.78],[1521.67,182.32],[1521.54,181.86]],[[1521.53,182.78],[1522.15,182.78]],[[1522.15,182.78],[1522.77,182.78]],[[1522.74,181.9],[1522.63,182.34],[1522.77,182.78]],[[1522.74,181.9],[1522.88,181.53],[1522.8,181.14],[1522.53,180.85],[1522.15,180.74]],[[1522.15,180.74],[1521.77,180.85],[1521.5,181.14],[1521.42,181.53],[1521.56,181.9]],[[1516.0,181.89],[1517.04,181.89]],[[1517.04,181.89],[1517.04,186.26]],[[1517.04,186.26],[1516.0,186.26]],[[1516.0,186.26],[1516.0,181.89]],[[1518.69,182.87],[1518.3,182.17],[1518.09,181.45],[1518.97,179.96],[1520.3,178.47],[1520.54,177.07],[1520.3,175.61]],[[1541.92,160.27],[1540.65,163.33],[1537.6,164.59],[1534.54,163.33],[1533.28,160.27],[1534.54,157.22],[1537.6,155.95],[1540.65,157.22],[1541.92,160.27]]]},"f510A191":{"angle":0,"fx":1534.5,"fy":247.5,"mirror":false,"x":1536.111,"y":251.716,"kind":"prefPedestal","w":45,"d":39,"paths":[[[1525.18,248.68],[1525.46,246.39],[1525.88,244.12]],[[1525.88,244.12],[1526.75,240.62],[1528.02,237.24]],[[1528.02,237.24],[1529.63,234.89],[1531.7,232.91]],[[1531.7,232.91],[1533.34,232.03],[1535.18,231.73]],[[1535.18,231.73],[1537.72,231.73]],[[1537.72,231.73],[1540.24,232.02],[1542.61,232.91]],[[1542.61,232.91],[1544.68,234.89],[1546.29,237.24]],[[1546.29,237.24],[1547.56,240.62],[1548.42,244.12]],[[1548.42,244.12],[1549.05,247.9],[1549.26,251.72]],[[1549.26,251.72],[1549.05,255.54],[1548.42,259.31]],[[1548.42,259.31],[1547.56,262.81],[1546.29,266.19]],[[1546.29,266.19],[1544.68,268.55],[1542.61,270.52]],[[1542.61,270.52],[1540.24,271.41],[1537.72,271.71]],[[1537.72,271.71],[1535.18,271.71]],[[1535.18,271.71],[1533.34,271.4],[1531.7,270.52]],[[1531.7,270.52],[1529.63,268.55],[1528.02,266.19]],[[1528.02,266.19],[1526.75,262.81],[1525.88,259.31]],[[1525.88,259.31],[1525.45,256.98],[1525.17,254.63]],[[1529.07,235.05],[1526.15,228.66]],[[1528.7,235.67],[1520.91,231.62]],[[1528.2,236.45],[1519.08,236.45]],[[1523.39,255.81],[1524.54,257.42],[1524.48,259.39],[1523.23,260.91],[1521.32,261.37],[1519.51,260.58],[1518.57,258.85],[1518.86,256.9],[1520.28,255.53]],[[1520.28,247.9],[1518.86,246.53],[1518.57,244.58],[1519.51,242.86],[1521.32,242.06],[1523.23,242.52],[1524.48,244.05],[1524.54,246.02],[1523.39,247.62]],[[1522.36,253.88],[1521.06,253.13],[1520.54,251.72],[1521.06,250.3],[1522.36,249.55]],[[1530.83,250.4],[1526.59,250.1],[1525.3,249.91],[1524.06,249.54],[1522.58,249.48],[1521.36,250.31],[1520.89,251.72],[1521.36,253.12],[1522.58,253.96],[1524.06,253.89],[1525.3,253.52],[1526.59,253.33],[1530.83,253.03],[1531.76,252.65],[1532.14,251.72],[1531.76,250.78],[1530.83,250.4]],[[1524.35,249.65],[1523.64,248.33],[1523.23,246.89],[1522.91,245.12],[1522.53,244.19],[1521.6,243.8],[1520.66,244.19],[1520.28,245.12],[1520.28,258.31],[1520.66,259.24],[1521.6,259.63],[1522.53,259.24],[1522.91,258.31],[1523.23,256.54],[1523.64,255.1],[1524.35,253.78]],[[1529.86,250.75],[1530.54,251.03],[1530.83,251.72],[1530.54,252.4],[1529.86,252.68],[1524.12,253.08],[1523.76,253.04],[1523.46,252.85],[1523.25,252.56],[1523.18,252.21],[1523.18,251.22],[1523.25,250.87],[1523.46,250.58],[1523.76,250.4],[1524.12,250.35],[1529.86,250.75]],[[1524.16,253.85],[1522.86,253.77],[1521.83,252.96],[1521.44,251.72],[1521.83,250.47],[1522.86,249.66],[1524.16,249.58]],[[1529.86,250.75],[1529.86,252.68]],[[1525.13,253.01],[1525.0,253.0],[1524.9,252.93],[1524.83,252.81],[1524.83,252.68]],[[1524.96,251.72],[1524.91,252.2],[1524.83,252.68]],[[1524.83,250.75],[1524.91,251.23],[1524.96,251.72]],[[1524.83,250.75],[1524.83,250.62],[1524.9,250.51],[1525.0,250.43],[1525.13,250.42]],[[1552.06,243.31],[1552.75,247.49],[1552.99,251.72]],[[1552.99,251.72],[1552.75,255.94],[1552.06,260.12]],[[1552.06,260.12],[1551.05,264.11],[1549.57,267.95]],[[1549.57,267.95],[1547.52,270.96],[1544.89,273.47]],[[1544.89,273.47],[1541.43,274.94],[1537.71,275.43]],[[1537.71,275.43],[1516.0,274.21]],[[1516.0,274.21],[1516.0,229.23]],[[1516.0,229.23],[1537.71,228.0]],[[1537.71,228.0],[1541.43,228.49],[1544.89,229.96]],[[1544.89,229.96],[1547.52,232.47],[1549.57,235.48]],[[1549.57,235.48],[1551.05,239.32],[1552.06,243.31]],[[1526.24,274.78],[1523.84,274.11],[1521.81,272.76],[1520.27,270.88],[1519.34,268.56]],[[1519.34,268.56],[1518.32,260.17],[1517.98,251.72]],[[1517.98,251.72],[1518.32,243.27],[1519.34,234.87]],[[1519.34,234.87],[1520.27,232.56],[1521.81,230.67],[1523.84,229.33],[1526.24,228.65]],[[1532.62,251.72],[1533.64,254.19],[1536.11,255.21],[1538.58,254.19],[1539.61,251.72],[1538.58,249.25],[1536.11,248.22],[1533.64,249.25],[1532.62,251.72]],[[1529.07,268.39],[1526.15,274.77]],[[1528.7,267.77],[1520.91,271.81]],[[1528.2,266.98],[1519.08,266.98]]]},"f510A192":{"angle":0,"fx":1556,"fy":50,"mirror":false,"x":1531.71,"y":26.182,"kind":"shower","w":80,"d":80,"paths":[[[1522.7,18.89],[1522.76,81.11]],[[1589.36,18.83],[1589.42,81.04]],[[1587.2,83.27],[1524.99,83.33]],[[1522.76,81.11],[1522.93,81.96],[1523.42,82.68],[1524.14,83.16],[1524.99,83.33]],[[1587.2,83.27],[1588.77,82.61],[1589.42,81.04]],[[1524.92,16.67],[1523.35,17.32],[1522.7,18.89]],[[1547.75,16.65],[1524.92,16.67]],[[1589.36,18.83],[1588.71,17.26],[1587.13,16.61]],[[1587.13,16.61],[1564.3,16.63]],[[1547.83,14.43],[1547.7,15.93],[1547.89,17.43]],[[1555.86,15.79],[1554.96,16.79]],[[1545.93,10.8],[1547.55,12.4]],[[1552.3,10.79],[1550.68,12.4]],[[1549.11,9.97],[1552.34,9.97]],[[1552.32,10.75],[1549.11,10.76]],[[1552.3,10.79],[1552.33,10.75],[1552.34,10.69]],[[1552.34,10.69],[1552.34,9.97]],[[1549.11,9.97],[1545.89,9.98]],[[1545.9,10.76],[1549.11,10.76]],[[1545.89,10.7],[1545.9,10.75],[1545.93,10.8]],[[1545.89,10.7],[1545.89,9.98]],[[1554.0,15.25],[1550.83,14.98]],[[1556.02,11.94],[1554.98,12.38],[1554.55,13.42],[1554.98,14.46],[1556.03,14.89]],[[1554.0,15.35],[1556.03,15.34]],[[1554.0,15.25],[1554.0,15.35]],[[1554.55,13.35],[1554.46,15.35]],[[1556.02,12.04],[1555.05,12.44],[1554.64,13.42],[1555.05,14.4],[1556.03,14.8]],[[1556.03,15.71],[1555.93,15.73],[1555.86,15.79]],[[1549.11,12.46],[1547.69,12.46]],[[1547.91,12.46],[1547.69,12.46]],[[1547.55,12.4],[1547.61,12.45],[1547.69,12.46]],[[1549.11,12.46],[1550.54,12.46]],[[1550.32,12.46],[1550.54,12.46]],[[1550.54,12.46],[1550.62,12.44],[1550.68,12.4]],[[1550.41,14.52],[1550.53,14.83],[1550.83,14.98]],[[1547.91,12.46],[1547.91,12.79]],[[1550.32,12.46],[1550.32,12.79]],[[1550.41,14.43],[1547.83,14.43]],[[1549.12,14.36],[1547.76,14.36]],[[1549.11,12.79],[1547.76,12.79]],[[1548.18,14.16],[1548.6,14.16]],[[1548.17,12.99],[1548.6,12.99]],[[1548.17,12.99],[1548.07,12.88],[1547.93,12.83],[1547.78,12.86],[1547.66,12.96]],[[1547.76,12.79],[1547.64,12.99]],[[1547.64,14.16],[1547.75,14.27],[1547.91,14.32],[1548.06,14.27],[1548.18,14.16]],[[1547.76,14.36],[1547.64,14.16]],[[1547.66,12.96],[1547.66,14.19]],[[1547.64,12.99],[1547.64,14.16]],[[1548.17,14.36],[1548.17,14.43]],[[1548.17,12.99],[1548.18,14.16]],[[1550.57,12.95],[1550.45,12.86],[1550.3,12.83],[1550.16,12.88],[1550.06,12.99]],[[1549.63,12.99],[1549.38,12.87],[1549.11,12.83]],[[1550.47,12.79],[1550.59,12.99]],[[1549.11,12.83],[1548.85,12.87],[1548.6,12.99]],[[1549.11,12.79],[1550.47,12.79]],[[1550.06,12.99],[1549.63,12.99]],[[1550.06,14.16],[1549.63,14.16]],[[1549.12,14.36],[1550.48,14.35]],[[1549.63,12.99],[1549.63,14.16]],[[1549.12,14.32],[1549.38,14.27],[1549.63,14.16]],[[1550.41,14.43],[1550.41,14.52]],[[1550.48,14.35],[1550.59,14.15]],[[1550.59,12.99],[1550.59,14.15]],[[1550.06,14.35],[1550.06,14.43]],[[1550.06,12.99],[1550.06,14.16]],[[1550.06,14.16],[1550.17,14.27],[1550.32,14.31],[1550.48,14.27],[1550.59,14.15]],[[1550.57,12.95],[1550.57,14.19]],[[1548.6,14.16],[1548.85,14.28],[1549.12,14.32]],[[1548.6,12.99],[1548.6,14.16]],[[1549.77,21.63],[1549.58,22.09],[1549.12,22.28],[1548.67,22.09],[1548.48,21.63],[1548.67,21.18],[1549.12,20.99],[1549.58,21.18],[1549.77,21.63]],[[1546.18,21.64],[1546.27,21.97],[1546.51,22.2],[1546.85,22.28],[1547.17,22.18]],[[1547.98,22.19],[1547.98,21.08]],[[1554.12,19.15],[1554.6,22.76]],[[1551.08,22.18],[1551.4,22.28],[1551.73,22.2],[1551.98,21.96],[1552.07,21.63]],[[1550.26,22.19],[1550.26,21.08]],[[1550.95,17.06],[1550.75,17.03],[1550.55,17.09],[1550.4,17.23],[1550.32,17.43]],[[1550.26,21.08],[1550.67,21.21],[1551.08,21.09]],[[1553.21,17.97],[1550.95,17.06]],[[1552.07,21.63],[1551.98,21.3],[1551.73,21.07],[1551.4,20.99],[1551.08,21.09]],[[1554.12,19.15],[1553.82,18.44],[1553.21,17.97]],[[1555.81,21.15],[1555.4,19.76],[1554.79,18.45]],[[1554.96,16.79],[1554.61,17.59],[1554.79,18.45]],[[1555.81,21.15],[1555.89,21.28],[1556.03,21.33]],[[1548.2,20.62],[1549.12,20.62]],[[1549.12,20.1],[1548.32,20.1]],[[1548.2,20.62],[1548.08,20.84],[1547.98,21.08]],[[1548.48,20.62],[1548.48,20.1]],[[1548.09,19.9],[1548.17,20.04],[1548.32,20.1]],[[1548.09,19.9],[1547.83,18.12]],[[1547.83,17.66],[1547.83,18.12]],[[1547.17,21.09],[1546.84,20.99],[1546.51,21.07],[1546.27,21.31],[1546.18,21.64]],[[1547.17,21.09],[1547.58,21.21],[1547.98,21.08]],[[1549.12,20.1],[1549.93,20.09]],[[1550.04,20.62],[1549.12,20.62]],[[1550.26,21.08],[1550.17,20.84],[1550.04,20.62]],[[1549.77,20.62],[1549.77,20.1]],[[1549.93,20.09],[1550.08,20.04],[1550.15,19.9]],[[1550.15,19.9],[1550.41,18.11]],[[1550.41,17.65],[1550.41,18.11]],[[1547.83,17.47],[1549.12,17.47]],[[1547.83,17.66],[1549.12,17.65]],[[1547.83,17.47],[1547.81,17.56],[1547.83,17.66]],[[1549.12,17.47],[1550.41,17.47]],[[1549.12,17.65],[1550.41,17.65]],[[1550.41,17.65],[1550.43,17.56],[1550.41,17.47]],[[1550.41,18.11],[1547.83,18.12]],[[1551.08,22.18],[1550.67,22.06],[1550.26,22.19]],[[1554.6,22.76],[1555.11,23.59],[1556.04,23.91]],[[1547.98,22.19],[1548.08,22.43],[1548.2,22.65]],[[1547.98,22.19],[1547.58,22.06],[1547.17,22.18]],[[1550.05,22.65],[1550.17,22.42],[1550.26,22.19]],[[1549.87,22.88],[1548.38,22.88]],[[1548.32,22.65],[1549.93,22.65]],[[1548.5,22.92],[1548.44,22.89],[1548.38,22.88]],[[1548.5,22.92],[1548.79,23.1],[1549.13,23.15]],[[1548.2,22.65],[1548.32,22.65]],[[1548.32,22.65],[1548.24,22.68],[1548.2,22.76],[1548.24,22.85],[1548.32,22.88]],[[1548.38,22.88],[1548.32,22.88]],[[1549.13,23.15],[1549.46,23.09],[1549.75,22.92]],[[1549.87,22.88],[1549.81,22.89],[1549.75,22.92]],[[1549.93,22.88],[1550.01,22.84],[1550.05,22.76],[1550.01,22.68],[1549.93,22.65]],[[1550.05,22.65],[1549.93,22.65]],[[1549.87,22.88],[1549.93,22.88]],[[1564.17,17.41],[1564.35,15.92],[1564.23,14.41]],[[1556.2,15.79],[1557.09,16.79]],[[1566.12,10.78],[1564.5,12.38]],[[1559.75,10.79],[1561.37,12.38]],[[1562.93,9.96],[1559.71,9.96]],[[1559.72,10.75],[1562.93,10.74]],[[1559.71,10.69],[1559.72,10.74],[1559.75,10.79]],[[1559.71,10.69],[1559.71,9.96]],[[1562.93,9.96],[1566.16,9.96]],[[1566.15,10.74],[1562.93,10.74]],[[1566.12,10.78],[1566.15,10.73],[1566.16,10.68]],[[1566.16,10.68],[1566.16,9.96]],[[1558.05,15.25],[1561.23,14.97]],[[1556.03,14.89],[1557.07,14.46],[1557.5,13.42],[1557.07,12.37],[1556.02,11.94]],[[1558.05,15.34],[1556.03,15.34]],[[1558.05,15.25],[1558.05,15.34]],[[1557.5,13.35],[1557.59,15.34]],[[1556.03,14.8],[1557.0,14.39],[1557.41,13.42],[1557.0,12.44],[1556.02,12.04]],[[1556.2,15.79],[1556.12,15.73],[1556.03,15.71]],[[1562.93,12.45],[1564.36,12.45]],[[1564.14,12.45],[1564.36,12.45]],[[1564.36,12.45],[1564.44,12.43],[1564.5,12.38]],[[1562.93,12.45],[1561.51,12.45]],[[1561.73,12.45],[1561.51,12.45]],[[1561.37,12.38],[1561.43,12.43],[1561.51,12.45]],[[1561.23,14.97],[1561.53,14.82],[1561.65,14.51]],[[1564.14,12.45],[1564.14,12.77]],[[1561.73,12.45],[1561.73,12.78]],[[1561.65,14.42],[1564.23,14.41]],[[1562.94,14.34],[1564.3,14.34]],[[1562.94,12.78],[1564.29,12.77]],[[1563.88,14.14],[1563.45,14.14]],[[1563.88,12.97],[1563.45,12.97]],[[1564.39,12.94],[1564.27,12.84],[1564.12,12.82],[1563.98,12.86],[1563.88,12.97]],[[1564.29,12.77],[1564.41,12.97]],[[1563.88,14.14],[1563.99,14.26],[1564.14,14.3],[1564.3,14.26],[1564.41,14.14]],[[1564.3,14.34],[1564.41,14.14]],[[1564.39,12.94],[1564.39,14.17]],[[1564.41,12.97],[1564.41,14.14]],[[1563.88,14.34],[1563.88,14.41]],[[1563.88,12.97],[1563.88,14.14]],[[1561.99,12.98],[1561.89,12.86],[1561.75,12.82],[1561.6,12.85],[1561.48,12.94]],[[1562.94,12.82],[1562.67,12.86],[1562.42,12.98]],[[1561.58,12.78],[1561.46,12.98]],[[1563.45,12.97],[1563.2,12.86],[1562.94,12.82]],[[1562.94,12.78],[1561.58,12.78]],[[1561.99,12.98],[1562.42,12.98]],[[1562.0,14.14],[1562.42,14.14]],[[1562.94,14.34],[1561.58,14.34]],[[1562.42,12.98],[1562.42,14.14]],[[1562.42,14.14],[1562.67,14.26],[1562.94,14.3]],[[1561.65,14.42],[1561.65,14.51]],[[1561.58,14.34],[1561.46,14.14]],[[1561.46,12.98],[1561.46,14.14]],[[1561.99,14.34],[1561.99,14.42]],[[1561.99,12.98],[1562.0,14.14]],[[1561.46,14.14],[1561.57,14.26],[1561.73,14.3],[1561.88,14.26],[1562.0,14.14]],[[1561.48,12.94],[1561.48,14.18]],[[1562.94,14.3],[1563.21,14.26],[1563.45,14.14]],[[1563.45,12.97],[1563.45,14.14]],[[1563.59,21.62],[1563.4,22.08],[1562.94,22.27],[1562.49,22.08],[1562.3,21.62],[1562.49,21.16],[1562.94,20.98],[1563.4,21.16],[1563.59,21.62]],[[1564.9,22.16],[1565.22,22.26],[1565.55,22.18],[1565.8,21.95],[1565.89,21.62]],[[1564.08,22.17],[1564.08,21.07]],[[1557.95,19.14],[1557.47,22.76]],[[1560.0,21.62],[1560.09,21.95],[1560.33,22.19],[1560.67,22.27],[1560.99,22.17]],[[1561.8,22.17],[1561.8,21.07]],[[1561.74,17.41],[1561.66,17.22],[1561.51,17.08],[1561.31,17.02],[1561.11,17.05]],[[1560.99,21.08],[1561.4,21.2],[1561.8,21.07]],[[1558.85,17.97],[1561.11,17.05]],[[1560.99,21.08],[1560.67,20.98],[1560.33,21.06],[1560.09,21.29],[1560.0,21.62]],[[1558.85,17.97],[1558.24,18.43],[1557.95,19.14]],[[1557.27,18.44],[1556.66,19.76],[1556.26,21.15]],[[1557.27,18.44],[1557.45,17.59],[1557.09,16.79]],[[1556.03,21.33],[1556.18,21.28],[1556.26,21.15]],[[1563.86,20.61],[1562.94,20.61]],[[1562.94,20.08],[1563.75,20.08]],[[1564.08,21.07],[1563.99,20.83],[1563.86,20.61]],[[1563.59,20.61],[1563.59,20.08]],[[1563.75,20.08],[1563.9,20.02],[1563.97,19.88]],[[1563.97,19.88],[1564.23,18.1]],[[1564.23,17.64],[1564.23,18.1]],[[1565.89,21.62],[1565.8,21.29],[1565.55,21.05],[1565.22,20.97],[1564.9,21.08]],[[1564.08,21.07],[1564.49,21.19],[1564.9,21.08]],[[1562.94,20.08],[1562.14,20.08]],[[1562.02,20.61],[1562.94,20.61]],[[1562.02,20.61],[1561.9,20.83],[1561.8,21.07]],[[1562.3,20.61],[1562.3,20.08]],[[1561.91,19.89],[1561.99,20.03],[1562.14,20.08]],[[1561.91,19.89],[1561.65,18.1]],[[1561.65,17.64],[1561.65,18.1]],[[1564.23,17.45],[1562.94,17.46]],[[1564.23,17.64],[1562.94,17.64]],[[1564.23,17.64],[1564.25,17.55],[1564.23,17.45]],[[1562.94,17.46],[1561.65,17.46]],[[1562.94,17.64],[1561.65,17.64]],[[1561.65,17.46],[1561.63,17.55],[1561.65,17.64]],[[1561.65,18.1],[1564.23,18.1]],[[1561.8,22.17],[1561.4,22.05],[1560.99,22.17]],[[1556.04,23.91],[1556.96,23.59],[1557.47,22.76]],[[1563.87,22.63],[1563.99,22.41],[1564.08,22.17]],[[1564.9,22.16],[1564.49,22.04],[1564.08,22.17]],[[1561.8,22.17],[1561.9,22.41],[1562.02,22.64]],[[1562.2,22.87],[1563.69,22.86]],[[1563.75,22.63],[1562.14,22.63]],[[1563.69,22.86],[1563.63,22.88],[1563.57,22.91]],[[1562.95,23.14],[1563.28,23.08],[1563.57,22.91]],[[1563.87,22.63],[1563.75,22.63]],[[1563.75,22.86],[1563.83,22.83],[1563.87,22.75],[1563.83,22.67],[1563.75,22.63]],[[1563.69,22.86],[1563.75,22.86]],[[1562.32,22.91],[1562.61,23.08],[1562.95,23.14]],[[1562.32,22.91],[1562.26,22.88],[1562.2,22.87]],[[1562.14,22.63],[1562.06,22.67],[1562.02,22.75],[1562.06,22.83],[1562.14,22.87]],[[1562.02,22.64],[1562.14,22.63]],[[1562.2,22.87],[1562.14,22.87]],[[1535.96,26.18],[1534.72,29.19],[1531.71,30.44],[1528.7,29.19],[1527.46,26.18],[1528.7,23.17],[1531.71,21.93],[1534.72,23.17],[1535.96,26.18]],[[1531.71,30.44],[1531.73,42.94]],[[1534.72,29.19],[1543.57,38.02]],[[1535.96,26.18],[1548.46,26.17]],[[1516.02,10.01],[1596.02,9.93],[1596.1,89.93],[1516.1,90.01],[1516.02,10.01]]]},"f510A195":{"angle":270,"fx":1474.125,"fy":166.25,"mirror":false,"x":1484.397,"y":160.275,"kind":"prefWallWC","w":36,"d":54,"paths":[[[1483.47,172.58],[1485.12,171.9],[1486.9,171.67]],[[1486.9,148.88],[1485.12,148.65],[1483.47,147.97]],[[1447.25,160.27],[1447.63,157.39],[1448.75,154.7]],[[1448.75,154.7],[1450.88,151.81],[1453.57,149.43]],[[1453.57,149.43],[1456.8,147.52],[1460.29,146.17]],[[1460.29,146.17],[1464.52,145.25],[1468.85,144.94]],[[1468.85,149.04],[1473.22,149.93],[1476.79,152.33],[1479.19,155.9],[1480.08,160.27],[1479.19,164.65],[1476.79,168.22],[1473.22,170.62],[1468.85,171.51]],[[1461.45,150.11],[1465.11,149.31],[1468.85,149.04]],[[1453.57,171.12],[1450.88,168.74],[1448.75,165.85]],[[1448.75,165.85],[1447.63,163.16],[1447.25,160.27]],[[1480.08,174.52],[1483.47,172.58]],[[1468.85,155.95],[1469.02,156.0],[1469.16,156.13]],[[1469.16,156.13],[1469.43,156.66],[1469.61,157.22]],[[1469.61,157.22],[1469.75,157.85],[1469.84,158.5]],[[1469.84,158.5],[1469.91,159.38],[1469.93,160.27]],[[1469.93,160.27],[1469.91,161.17],[1469.84,162.05]],[[1469.84,162.05],[1469.75,162.7],[1469.61,163.33]],[[1469.61,163.33],[1469.43,163.89],[1469.16,164.42]],[[1469.16,164.42],[1469.02,164.55],[1468.85,164.6]],[[1480.08,174.52],[1474.48,175.3],[1468.85,175.61]],[[1452.3,156.77],[1453.91,154.58],[1455.95,152.78]],[[1451.35,160.27],[1451.59,158.46],[1452.3,156.77]],[[1462.1,158.49],[1462.1,160.27]],[[1462.1,158.49],[1462.43,157.62],[1463.26,157.2]],[[1463.26,163.35],[1462.43,162.93],[1462.1,162.06]],[[1462.1,162.06],[1462.1,160.27]],[[1460.29,174.38],[1456.8,173.03],[1453.57,171.12]],[[1455.95,152.78],[1458.59,151.21],[1461.45,150.11]],[[1469.39,156.57],[1463.26,157.2]],[[1469.39,163.98],[1463.26,163.35]],[[1468.85,171.51],[1465.11,171.24],[1461.45,170.44]],[[1461.45,170.44],[1458.59,169.34],[1455.95,167.77]],[[1455.95,167.77],[1453.91,165.97],[1452.3,163.78]],[[1452.3,163.78],[1451.59,162.09],[1451.35,160.27]],[[1468.85,175.61],[1464.52,175.3],[1460.29,174.38]],[[1480.08,146.03],[1483.47,147.97]],[[1468.85,144.94],[1474.48,145.25],[1480.08,146.03]],[[1492.78,172.15],[1492.78,148.39]],[[1506.0,172.15],[1506.0,148.39]],[[1493.47,172.15],[1493.47,148.39]],[[1491.57,171.29],[1491.57,149.26]],[[1490.01,150.99],[1490.48,149.25],[1491.76,147.98]],[[1496.23,175.61],[1493.79,174.6],[1492.78,172.15]],[[1496.93,175.61],[1494.48,174.6],[1493.47,172.15]],[[1495.89,175.61],[1502.54,175.61]],[[1495.89,175.61],[1492.83,174.35],[1491.57,171.29]],[[1506.0,172.15],[1504.98,174.6],[1502.54,175.61]],[[1490.01,169.56],[1490.01,150.99]],[[1491.76,172.57],[1490.48,171.3],[1490.01,169.56]],[[1490.73,171.67],[1486.9,171.67]],[[1495.89,144.94],[1502.54,144.94]],[[1491.57,149.26],[1491.9,147.61],[1492.83,146.2],[1494.24,145.27],[1495.89,144.94]],[[1490.73,148.88],[1486.9,148.88]],[[1492.78,148.39],[1493.04,147.07],[1493.79,145.95],[1494.91,145.2],[1496.23,144.94]],[[1502.54,144.94],[1504.98,145.95],[1506.0,148.39]],[[1493.47,148.39],[1493.73,147.07],[1494.48,145.95],[1495.6,145.2],[1496.93,144.94]],[[1500.47,182.78],[1500.73,182.89],[1500.99,183.03]],[[1500.99,183.03],[1500.99,183.34]],[[1498.7,183.16],[1498.7,183.03]],[[1498.7,183.03],[1498.95,182.89],[1499.22,182.78]],[[1500.99,185.11],[1500.73,185.25],[1500.47,185.36]],[[1500.99,185.11],[1500.99,184.8]],[[1499.22,185.36],[1499.36,185.8],[1499.25,186.25]],[[1499.22,185.36],[1499.84,185.36]],[[1499.84,185.36],[1500.47,185.36]],[[1500.43,186.25],[1500.32,185.8],[1500.47,185.36]],[[1500.43,186.25],[1500.57,186.62],[1500.49,187.0],[1500.22,187.29],[1499.84,187.4]],[[1499.84,187.4],[1499.46,187.29],[1499.19,187.0],[1499.12,186.62],[1499.25,186.25]],[[1498.44,184.84],[1498.28,184.63],[1498.17,184.38]],[[1501.63,185.22],[1501.43,185.22]],[[1501.43,185.22],[1501.31,185.01]],[[1501.31,185.01],[1501.31,183.13]],[[1501.31,183.13],[1501.43,182.93]],[[1501.43,182.93],[1501.63,182.93]],[[1498.17,183.76],[1498.14,183.76]],[[1498.12,184.07],[1498.12,183.92],[1498.14,183.76]],[[1498.14,184.38],[1498.12,184.23],[1498.12,184.07]],[[1498.14,184.38],[1498.17,184.38]],[[1498.17,184.38],[1498.17,183.76]],[[1498.17,183.76],[1498.28,183.52],[1498.44,183.31]],[[1501.31,183.34],[1500.99,183.34]],[[1500.99,183.34],[1500.99,184.8]],[[1500.99,184.8],[1501.31,184.8]],[[1499.84,183.34],[1500.36,183.56],[1500.57,184.07],[1500.36,184.59],[1499.84,184.8]],[[1499.84,184.8],[1499.33,184.59],[1499.12,184.07],[1499.33,183.56],[1499.84,183.34]],[[1499.22,185.36],[1498.95,185.25],[1498.7,185.11]],[[1498.7,185.11],[1498.7,184.98]],[[1498.7,184.98],[1498.66,185.07],[1498.57,185.11],[1498.48,185.07],[1498.44,184.98]],[[1498.44,184.98],[1498.44,184.84]],[[1498.44,184.84],[1498.44,183.31]],[[1498.44,183.31],[1498.44,183.16]],[[1498.44,183.16],[1498.48,183.07],[1498.57,183.03],[1498.66,183.07],[1498.7,183.16]],[[1498.7,183.16],[1498.7,184.21]],[[1498.7,184.21],[1498.7,184.98]],[[1504.96,185.27],[1501.65,185.27]],[[1501.65,185.27],[1501.64,185.24],[1501.63,185.2]],[[1501.63,185.2],[1501.63,182.94]],[[1501.63,182.94],[1501.64,182.9],[1501.65,182.87]],[[1501.65,182.87],[1504.96,182.87]],[[1500.47,182.78],[1500.32,182.32],[1500.46,181.86]],[[1500.47,182.78],[1499.84,182.78]],[[1499.84,182.78],[1499.22,182.78]],[[1499.25,181.9],[1499.36,182.34],[1499.22,182.78]],[[1499.25,181.9],[1499.12,181.53],[1499.2,181.14],[1499.46,180.85],[1499.84,180.74]],[[1499.84,180.74],[1500.22,180.85],[1500.49,181.14],[1500.57,181.53],[1500.43,181.9]],[[1506.0,181.89],[1504.96,181.89]],[[1504.96,181.89],[1504.96,186.26]],[[1504.96,186.26],[1506.0,186.26]],[[1506.0,186.26],[1506.0,181.89]],[[1503.31,182.87],[1503.7,182.17],[1503.9,181.45],[1503.02,179.96],[1501.69,178.47],[1501.45,177.07],[1501.69,175.61]],[[1480.08,160.27],[1481.34,163.33],[1484.4,164.59],[1487.45,163.33],[1488.72,160.27],[1487.45,157.22],[1484.4,155.95],[1481.34,157.22],[1480.08,160.27]]]},"f510A196":{"angle":0,"fx":1487.5,"fy":247.5,"mirror":false,"x":1485.883,"y":251.716,"kind":"prefPedestal","w":45,"d":39,"paths":[[[1496.81,248.68],[1496.54,246.39],[1496.11,244.12]],[[1496.11,244.12],[1495.24,240.62],[1493.98,237.24]],[[1493.98,237.24],[1492.37,234.89],[1490.3,232.91]],[[1490.3,232.91],[1488.65,232.03],[1486.81,231.73]],[[1486.81,231.73],[1484.27,231.73]],[[1484.27,231.73],[1481.75,232.02],[1479.38,232.91]],[[1479.38,232.91],[1477.31,234.89],[1475.7,237.24]],[[1475.7,237.24],[1474.44,240.62],[1473.57,244.12]],[[1473.57,244.12],[1472.94,247.9],[1472.73,251.72]],[[1472.73,251.72],[1472.94,255.54],[1473.57,259.31]],[[1473.57,259.31],[1474.44,262.81],[1475.7,266.19]],[[1475.7,266.19],[1477.31,268.55],[1479.38,270.52]],[[1479.38,270.52],[1481.75,271.41],[1484.27,271.71]],[[1484.27,271.71],[1486.81,271.71]],[[1486.81,271.71],[1488.65,271.4],[1490.3,270.52]],[[1490.3,270.52],[1492.37,268.55],[1493.98,266.19]],[[1493.98,266.19],[1495.24,262.81],[1496.11,259.31]],[[1496.11,259.31],[1496.55,256.98],[1496.82,254.63]],[[1492.92,235.05],[1495.85,228.66]],[[1493.3,235.67],[1501.08,231.62]],[[1493.79,236.45],[1502.91,236.45]],[[1498.6,255.81],[1497.45,257.42],[1497.52,259.39],[1498.76,260.91],[1500.68,261.37],[1502.48,260.58],[1503.43,258.85],[1503.13,256.9],[1501.72,255.53]],[[1501.72,247.9],[1503.13,246.53],[1503.43,244.58],[1502.48,242.86],[1500.68,242.06],[1498.76,242.52],[1497.52,244.05],[1497.45,246.02],[1498.6,247.62]],[[1499.63,253.88],[1500.94,253.13],[1501.45,251.72],[1500.94,250.3],[1499.63,249.55]],[[1491.17,250.4],[1495.41,250.1],[1496.69,249.91],[1497.94,249.54],[1499.42,249.48],[1500.63,250.31],[1501.1,251.72],[1500.63,253.12],[1499.42,253.96],[1497.94,253.89],[1496.69,253.52],[1495.41,253.33],[1491.17,253.03],[1490.24,252.65],[1489.85,251.72],[1490.24,250.78],[1491.17,250.4]],[[1497.64,249.65],[1498.35,248.33],[1498.77,246.89],[1499.08,245.12],[1499.47,244.19],[1500.4,243.8],[1501.33,244.19],[1501.72,245.12],[1501.72,258.31],[1501.33,259.24],[1500.4,259.63],[1499.47,259.24],[1499.08,258.31],[1498.77,256.54],[1498.35,255.1],[1497.64,253.78]],[[1492.14,250.75],[1491.45,251.03],[1491.17,251.72],[1491.45,252.4],[1492.14,252.68],[1497.88,253.08],[1498.23,253.04],[1498.54,252.85],[1498.74,252.56],[1498.82,252.21],[1498.82,251.22],[1498.74,250.87],[1498.54,250.58],[1498.23,250.4],[1497.88,250.35],[1492.14,250.75]],[[1497.83,253.85],[1499.14,253.77],[1500.16,252.96],[1500.55,251.72],[1500.16,250.47],[1499.14,249.66],[1497.83,249.58]],[[1492.14,250.75],[1492.14,252.68]],[[1496.86,253.01],[1496.99,253.0],[1497.1,252.93],[1497.16,252.81],[1497.17,252.68]],[[1497.04,251.72],[1497.08,252.2],[1497.17,252.68]],[[1497.17,250.75],[1497.08,251.23],[1497.04,251.72]],[[1497.17,250.75],[1497.16,250.62],[1497.1,250.51],[1496.99,250.43],[1496.86,250.42]],[[1469.93,243.31],[1469.24,247.49],[1469.01,251.72]],[[1469.01,251.72],[1469.24,255.94],[1469.93,260.12]],[[1469.93,260.12],[1470.94,264.11],[1472.42,267.95]],[[1472.42,267.95],[1474.47,270.96],[1477.11,273.47]],[[1477.11,273.47],[1480.56,274.94],[1484.28,275.43]],[[1484.28,275.43],[1506.0,274.21]],[[1506.0,274.21],[1506.0,229.23]],[[1506.0,229.23],[1484.28,228.0]],[[1484.28,228.0],[1480.56,228.49],[1477.11,229.96]],[[1477.11,229.96],[1474.47,232.47],[1472.42,235.48]],[[1472.42,235.48],[1470.94,239.32],[1469.93,243.31]],[[1495.75,274.78],[1498.15,274.11],[1500.19,272.76],[1501.73,270.88],[1502.65,268.56]],[[1502.65,268.56],[1503.68,260.17],[1504.02,251.72]],[[1504.02,251.72],[1503.68,243.27],[1502.65,234.87]],[[1502.65,234.87],[1501.73,232.56],[1500.19,230.67],[1498.15,229.33],[1495.75,228.65]],[[1489.38,251.72],[1488.35,254.19],[1485.88,255.21],[1483.41,254.19],[1482.39,251.72],[1483.41,249.25],[1485.88,248.22],[1488.35,249.25],[1489.38,251.72]],[[1492.92,268.39],[1495.85,274.77]],[[1493.3,267.77],[1501.08,271.81]],[[1493.79,266.98],[1502.91,266.98]]]},"f510A197":{"angle":0,"fx":1466,"fy":50,"mirror":false,"x":1490.285,"y":26.182,"kind":"shower","w":80,"d":80,"paths":[[[1499.29,18.89],[1499.23,81.11]],[[1432.63,18.83],[1432.57,81.04]],[[1434.79,83.27],[1497.0,83.33]],[[1499.23,81.11],[1498.58,82.68],[1497.0,83.33]],[[1434.79,83.27],[1433.22,82.61],[1432.57,81.04]],[[1497.07,16.67],[1498.64,17.32],[1499.29,18.89]],[[1474.24,16.65],[1497.07,16.67]],[[1432.63,18.83],[1433.29,17.26],[1434.86,16.61]],[[1434.86,16.61],[1457.69,16.63]],[[1474.17,14.43],[1474.29,15.93],[1474.1,17.43]],[[1466.14,15.79],[1467.03,16.79]],[[1476.07,10.8],[1474.45,12.4]],[[1469.7,10.79],[1471.31,12.4]],[[1472.88,9.97],[1469.66,9.97]],[[1469.67,10.75],[1472.88,10.76]],[[1469.7,10.79],[1469.67,10.75],[1469.66,10.69]],[[1469.66,10.69],[1469.66,9.97]],[[1472.88,9.97],[1476.11,9.98]],[[1476.09,10.76],[1472.88,10.76]],[[1476.11,10.7],[1476.1,10.75],[1476.07,10.8]],[[1476.11,10.7],[1476.11,9.98]],[[1467.99,15.25],[1471.17,14.98]],[[1465.97,11.94],[1467.01,12.38],[1467.44,13.42],[1467.01,14.46],[1465.97,14.89]],[[1467.99,15.35],[1465.97,15.34]],[[1467.99,15.25],[1467.99,15.35]],[[1467.44,13.35],[1467.53,15.35]],[[1465.97,12.04],[1466.95,12.44],[1467.35,13.42],[1466.94,14.4],[1465.97,14.8]],[[1465.97,15.71],[1466.06,15.73],[1466.14,15.79]],[[1472.88,12.46],[1474.31,12.46]],[[1474.09,12.46],[1474.31,12.46]],[[1474.45,12.4],[1474.38,12.45],[1474.31,12.46]],[[1472.88,12.46],[1471.45,12.46]],[[1471.67,12.46],[1471.45,12.46]],[[1471.45,12.46],[1471.38,12.44],[1471.31,12.4]],[[1471.59,14.52],[1471.47,14.83],[1471.17,14.98]],[[1474.09,12.46],[1474.09,12.79]],[[1471.67,12.46],[1471.67,12.79]],[[1471.59,14.43],[1474.17,14.43]],[[1472.88,14.36],[1474.24,14.36]],[[1472.88,12.79],[1474.24,12.79]],[[1473.82,14.16],[1473.39,14.16]],[[1473.82,12.99],[1473.39,12.99]],[[1473.82,12.99],[1473.92,12.88],[1474.07,12.83],[1474.22,12.86],[1474.33,12.96]],[[1474.24,12.79],[1474.35,12.99]],[[1474.35,14.16],[1474.24,14.27],[1474.09,14.32],[1473.93,14.27],[1473.82,14.16]],[[1474.24,14.36],[1474.35,14.16]],[[1474.33,12.96],[1474.33,14.19]],[[1474.35,12.99],[1474.35,14.16]],[[1473.82,14.36],[1473.82,14.43]],[[1473.82,12.99],[1473.82,14.16]],[[1471.43,12.95],[1471.54,12.86],[1471.69,12.83],[1471.84,12.88],[1471.94,12.99]],[[1472.37,12.99],[1472.61,12.87],[1472.88,12.83]],[[1471.52,12.79],[1471.4,12.99]],[[1472.88,12.83],[1473.15,12.87],[1473.39,12.99]],[[1472.88,12.79],[1471.52,12.79]],[[1471.94,12.99],[1472.37,12.99]],[[1471.94,14.16],[1472.36,14.16]],[[1472.88,14.36],[1471.52,14.35]],[[1472.37,12.99],[1472.36,14.16]],[[1472.88,14.32],[1472.61,14.27],[1472.36,14.16]],[[1471.59,14.43],[1471.59,14.52]],[[1471.52,14.35],[1471.4,14.15]],[[1471.4,12.99],[1471.4,14.15]],[[1471.93,14.35],[1471.93,14.43]],[[1471.94,12.99],[1471.94,14.16]],[[1471.94,14.16],[1471.83,14.27],[1471.67,14.31],[1471.52,14.27],[1471.4,14.15]],[[1471.43,12.95],[1471.42,14.19]],[[1473.39,14.16],[1473.15,14.28],[1472.88,14.32]],[[1473.39,12.99],[1473.39,14.16]],[[1472.23,21.63],[1472.41,22.09],[1472.87,22.28],[1473.33,22.09],[1473.52,21.63],[1473.33,21.18],[1472.87,20.99],[1472.41,21.18],[1472.23,21.63]],[[1475.82,21.64],[1475.73,21.97],[1475.48,22.2],[1475.15,22.28],[1474.82,22.18]],[[1474.01,22.19],[1474.01,21.08]],[[1467.88,19.15],[1467.4,22.76]],[[1470.92,22.18],[1470.59,22.28],[1470.26,22.2],[1470.01,21.96],[1469.92,21.63]],[[1471.73,22.19],[1471.73,21.08]],[[1471.04,17.06],[1471.25,17.03],[1471.45,17.09],[1471.6,17.23],[1471.67,17.43]],[[1471.73,21.08],[1471.33,21.21],[1470.92,21.09]],[[1468.79,17.97],[1471.04,17.06]],[[1469.92,21.63],[1470.02,21.3],[1470.26,21.07],[1470.59,20.99],[1470.92,21.09]],[[1467.88,19.15],[1468.17,18.44],[1468.79,17.97]],[[1466.19,21.15],[1466.59,19.76],[1467.21,18.45]],[[1467.03,16.79],[1467.38,17.59],[1467.21,18.45]],[[1466.19,21.15],[1466.11,21.28],[1465.96,21.33]],[[1473.79,20.62],[1472.87,20.62]],[[1472.87,20.1],[1473.68,20.1]],[[1473.79,20.62],[1473.92,20.84],[1474.01,21.08]],[[1473.52,20.62],[1473.52,20.1]],[[1473.9,19.9],[1473.83,20.04],[1473.68,20.1]],[[1473.9,19.9],[1474.16,18.12]],[[1474.16,17.66],[1474.16,18.12]],[[1474.82,21.09],[1475.15,20.99],[1475.48,21.07],[1475.73,21.31],[1475.82,21.64]],[[1474.82,21.09],[1474.42,21.21],[1474.01,21.08]],[[1472.87,20.1],[1472.07,20.09]],[[1471.95,20.62],[1472.87,20.62]],[[1471.73,21.08],[1471.82,20.84],[1471.95,20.62]],[[1472.23,20.62],[1472.23,20.1]],[[1472.07,20.09],[1471.92,20.04],[1471.84,19.9]],[[1471.84,19.9],[1471.58,18.11]],[[1471.58,17.65],[1471.58,18.11]],[[1474.16,17.47],[1472.87,17.47]],[[1474.16,17.66],[1472.87,17.65]],[[1474.16,17.47],[1474.19,17.56],[1474.16,17.66]],[[1472.87,17.47],[1471.59,17.47]],[[1472.87,17.65],[1471.59,17.65]],[[1471.59,17.65],[1471.56,17.56],[1471.59,17.47]],[[1471.58,18.11],[1474.16,18.12]],[[1470.92,22.18],[1471.33,22.06],[1471.73,22.19]],[[1467.4,22.76],[1466.88,23.59],[1465.96,23.91]],[[1474.01,22.19],[1473.92,22.43],[1473.79,22.65]],[[1474.01,22.19],[1474.41,22.06],[1474.82,22.18]],[[1471.95,22.65],[1471.82,22.42],[1471.73,22.19]],[[1472.12,22.88],[1473.62,22.88]],[[1473.68,22.65],[1472.06,22.65]],[[1473.5,22.92],[1473.55,22.89],[1473.62,22.88]],[[1473.5,22.92],[1473.2,23.1],[1472.87,23.15]],[[1473.79,22.65],[1473.68,22.65]],[[1473.68,22.65],[1473.76,22.68],[1473.79,22.76],[1473.76,22.85],[1473.68,22.88]],[[1473.62,22.88],[1473.68,22.88]],[[1472.87,23.15],[1472.53,23.09],[1472.24,22.92]],[[1472.12,22.88],[1472.18,22.89],[1472.24,22.92]],[[1472.06,22.88],[1471.98,22.84],[1471.95,22.76],[1471.98,22.68],[1472.06,22.65]],[[1471.95,22.65],[1472.06,22.65]],[[1472.12,22.88],[1472.06,22.88]],[[1457.82,17.41],[1457.64,15.92],[1457.77,14.41]],[[1465.79,15.79],[1464.9,16.79]],[[1455.88,10.78],[1457.49,12.38]],[[1462.24,10.79],[1460.63,12.38]],[[1459.06,9.96],[1462.29,9.96]],[[1462.27,10.75],[1459.06,10.74]],[[1462.29,10.69],[1462.28,10.74],[1462.24,10.79]],[[1462.29,10.69],[1462.29,9.96]],[[1459.06,9.96],[1455.84,9.96]],[[1455.85,10.74],[1459.06,10.74]],[[1455.88,10.78],[1455.85,10.73],[1455.84,10.68]],[[1455.84,10.68],[1455.84,9.96]],[[1463.94,15.25],[1460.77,14.97]],[[1465.97,14.89],[1464.93,14.46],[1464.49,13.42],[1464.93,12.37],[1465.97,11.94]],[[1463.94,15.34],[1465.97,15.34]],[[1463.94,15.25],[1463.94,15.34]],[[1464.5,13.35],[1464.4,15.34]],[[1465.97,14.8],[1464.99,14.39],[1464.59,13.42],[1464.99,12.44],[1465.97,12.04]],[[1465.79,15.79],[1465.87,15.73],[1465.97,15.71]],[[1459.06,12.45],[1457.63,12.45]],[[1457.85,12.45],[1457.63,12.45]],[[1457.63,12.45],[1457.55,12.43],[1457.49,12.38]],[[1459.06,12.45],[1460.49,12.45]],[[1460.27,12.45],[1460.49,12.45]],[[1460.63,12.38],[1460.56,12.43],[1460.49,12.45]],[[1460.77,14.97],[1460.47,14.82],[1460.35,14.51]],[[1457.85,12.45],[1457.85,12.77]],[[1460.27,12.45],[1460.27,12.78]],[[1460.35,14.42],[1457.77,14.41]],[[1459.06,14.34],[1457.7,14.34]],[[1459.06,12.78],[1457.7,12.77]],[[1458.12,14.14],[1458.54,14.14]],[[1458.12,12.97],[1458.55,12.97]],[[1457.61,12.94],[1457.72,12.84],[1457.87,12.82],[1458.02,12.86],[1458.12,12.97]],[[1457.7,12.77],[1457.58,12.97]],[[1458.12,14.14],[1458.01,14.26],[1457.85,14.3],[1457.69,14.26],[1457.58,14.14]],[[1457.7,14.34],[1457.58,14.14]],[[1457.61,12.94],[1457.6,14.17]],[[1457.58,12.97],[1457.58,14.14]],[[1458.11,14.34],[1458.11,14.41]],[[1458.12,12.97],[1458.12,14.14]],[[1460.0,12.98],[1460.1,12.86],[1460.25,12.82],[1460.4,12.85],[1460.51,12.94]],[[1459.06,12.82],[1459.33,12.86],[1459.57,12.98]],[[1460.42,12.78],[1460.53,12.98]],[[1458.55,12.97],[1458.79,12.86],[1459.06,12.82]],[[1459.06,12.78],[1460.42,12.78]],[[1460.0,12.98],[1459.57,12.98]],[[1460.0,14.14],[1459.57,14.14]],[[1459.06,14.34],[1460.42,14.34]],[[1459.57,12.98],[1459.57,14.14]],[[1459.57,14.14],[1459.33,14.26],[1459.06,14.3]],[[1460.35,14.42],[1460.35,14.51]],[[1460.42,14.34],[1460.53,14.14]],[[1460.53,12.98],[1460.53,14.14]],[[1460.0,14.34],[1460.0,14.42]],[[1460.0,12.98],[1460.0,14.14]],[[1460.53,14.14],[1460.42,14.26],[1460.26,14.3],[1460.11,14.26],[1460.0,14.14]],[[1460.51,12.94],[1460.51,14.18]],[[1459.06,14.3],[1458.79,14.26],[1458.54,14.14]],[[1458.55,12.97],[1458.54,14.14]],[[1458.41,21.62],[1458.59,22.08],[1459.05,22.27],[1459.51,22.08],[1459.7,21.62],[1459.51,21.16],[1459.05,20.98],[1458.59,21.16],[1458.41,21.62]],[[1457.1,22.16],[1456.77,22.26],[1456.44,22.18],[1456.19,21.95],[1456.1,21.62]],[[1457.91,22.17],[1457.91,21.07]],[[1464.05,19.14],[1464.52,22.76]],[[1462.0,21.62],[1461.91,21.95],[1461.66,22.19],[1461.33,22.27],[1461.0,22.17]],[[1460.19,22.17],[1460.19,21.07]],[[1460.26,17.41],[1460.33,17.22],[1460.48,17.08],[1460.68,17.02],[1460.89,17.05]],[[1461.0,21.08],[1460.6,21.2],[1460.19,21.07]],[[1463.14,17.97],[1460.89,17.05]],[[1461.0,21.08],[1461.33,20.98],[1461.66,21.06],[1461.91,21.29],[1462.0,21.62]],[[1463.14,17.97],[1463.75,18.43],[1464.05,19.14]],[[1464.72,18.44],[1465.34,19.76],[1465.74,21.15]],[[1464.72,18.44],[1464.54,17.59],[1464.9,16.79]],[[1465.96,21.33],[1465.82,21.28],[1465.74,21.15]],[[1458.13,20.61],[1459.05,20.61]],[[1459.05,20.08],[1458.25,20.08]],[[1457.91,21.07],[1458.0,20.83],[1458.13,20.61]],[[1458.41,20.61],[1458.41,20.08]],[[1458.25,20.08],[1458.1,20.02],[1458.02,19.88]],[[1458.02,19.88],[1457.76,18.1]],[[1457.76,17.64],[1457.76,18.1]],[[1456.1,21.62],[1456.19,21.29],[1456.44,21.05],[1456.77,20.97],[1457.1,21.08]],[[1457.91,21.07],[1457.51,21.19],[1457.1,21.08]],[[1459.05,20.08],[1459.86,20.08]],[[1459.97,20.61],[1459.05,20.61]],[[1459.97,20.61],[1460.1,20.83],[1460.19,21.07]],[[1459.7,20.61],[1459.7,20.08]],[[1460.08,19.89],[1460.01,20.03],[1459.86,20.08]],[[1460.08,19.89],[1460.34,18.1]],[[1460.34,17.64],[1460.34,18.1]],[[1457.77,17.45],[1459.05,17.46]],[[1457.77,17.64],[1459.05,17.64]],[[1457.77,17.64],[1457.74,17.55],[1457.77,17.45]],[[1459.05,17.46],[1460.34,17.46]],[[1459.05,17.64],[1460.34,17.64]],[[1460.34,17.46],[1460.37,17.55],[1460.34,17.64]],[[1460.34,18.1],[1457.76,18.1]],[[1460.19,22.17],[1460.59,22.05],[1461.0,22.17]],[[1465.96,23.91],[1465.04,23.59],[1464.52,22.76]],[[1458.13,22.63],[1458.0,22.41],[1457.91,22.17]],[[1457.1,22.16],[1457.51,22.04],[1457.91,22.17]],[[1460.19,22.17],[1460.1,22.41],[1459.97,22.64]],[[1459.8,22.87],[1458.3,22.86]],[[1458.24,22.63],[1459.86,22.63]],[[1458.3,22.86],[1458.36,22.88],[1458.42,22.91]],[[1459.05,23.14],[1458.71,23.08],[1458.42,22.91]],[[1458.13,22.63],[1458.24,22.63]],[[1458.24,22.86],[1458.16,22.83],[1458.13,22.75],[1458.16,22.67],[1458.24,22.63]],[[1458.3,22.86],[1458.24,22.86]],[[1459.68,22.91],[1459.38,23.08],[1459.05,23.14]],[[1459.68,22.91],[1459.73,22.88],[1459.8,22.87]],[[1459.86,22.63],[1459.94,22.67],[1459.97,22.75],[1459.94,22.83],[1459.86,22.87]],[[1459.97,22.64],[1459.86,22.63]],[[1459.8,22.87],[1459.86,22.87]],[[1486.03,26.18],[1487.28,29.19],[1490.28,30.44],[1493.29,29.19],[1494.54,26.18],[1493.29,23.17],[1490.28,21.93],[1487.28,23.17],[1486.03,26.18]],[[1490.28,30.44],[1490.27,42.94]],[[1487.27,29.19],[1478.43,38.02]],[[1486.03,26.18],[1473.53,26.17]],[[1505.97,10.01],[1425.97,9.93],[1425.89,89.93],[1505.89,90.01],[1505.97,10.01]]]},"f510A19A":{"angle":90,"fx":543.875,"fy":166.25,"mirror":false,"x":533.597,"y":160.275,"kind":"prefWallWC","w":36,"d":54,"paths":[[[534.53,172.58],[532.87,171.9],[531.09,171.67]],[[531.09,148.88],[532.87,148.65],[534.53,147.97]],[[570.75,160.27],[570.37,157.39],[569.24,154.7]],[[569.24,154.7],[567.11,151.81],[564.42,149.43]],[[564.42,149.43],[561.2,147.52],[557.7,146.17]],[[557.7,146.17],[553.47,145.25],[549.15,144.94]],[[549.15,149.04],[544.78,149.93],[541.21,152.33],[538.8,155.9],[537.92,160.27],[538.8,164.65],[541.21,168.22],[544.78,170.62],[549.15,171.51]],[[556.55,150.11],[552.89,149.31],[549.15,149.04]],[[564.42,171.12],[567.11,168.74],[569.24,165.85]],[[569.24,165.85],[570.37,163.16],[570.75,160.27]],[[537.92,174.52],[534.53,172.58]],[[549.15,155.95],[548.97,156.0],[548.84,156.13]],[[548.84,156.13],[548.57,156.66],[548.38,157.22]],[[548.38,157.22],[548.25,157.85],[548.16,158.5]],[[548.16,158.5],[548.09,159.38],[548.06,160.27]],[[548.06,160.27],[548.09,161.17],[548.16,162.05]],[[548.16,162.05],[548.25,162.7],[548.38,163.33]],[[548.38,163.33],[548.57,163.89],[548.84,164.42]],[[548.84,164.42],[548.97,164.55],[549.15,164.6]],[[537.92,174.52],[543.51,175.3],[549.15,175.61]],[[565.7,156.77],[564.08,154.58],[562.05,152.78]],[[566.65,160.27],[566.4,158.46],[565.7,156.77]],[[555.9,158.49],[555.9,160.27]],[[555.9,158.49],[555.56,157.62],[554.73,157.2]],[[554.73,163.35],[555.56,162.93],[555.9,162.06]],[[555.9,162.06],[555.9,160.27]],[[557.7,174.38],[561.2,173.03],[564.42,171.12]],[[562.05,152.78],[559.41,151.21],[556.55,150.11]],[[548.6,156.57],[554.73,157.2]],[[548.6,163.98],[554.73,163.35]],[[549.15,171.51],[552.89,171.24],[556.55,170.44]],[[556.55,170.44],[559.41,169.34],[562.05,167.77]],[[562.05,167.77],[564.08,165.97],[565.7,163.78]],[[565.7,163.78],[566.4,162.09],[566.65,160.27]],[[549.15,175.61],[553.47,175.3],[557.7,174.38]],[[537.92,146.03],[534.53,147.97]],[[549.15,144.94],[543.51,145.25],[537.92,146.03]],[[525.22,172.15],[525.22,148.39]],[[512.0,172.15],[512.0,148.39]],[[524.53,172.15],[524.53,148.39]],[[526.43,171.29],[526.43,149.26]],[[527.98,150.99],[527.51,149.25],[526.23,147.98]],[[521.76,175.61],[524.2,174.6],[525.22,172.15]],[[521.07,175.61],[523.51,174.6],[524.53,172.15]],[[522.11,175.61],[515.45,175.61]],[[522.11,175.61],[525.16,174.35],[526.43,171.29]],[[512.0,172.15],[513.01,174.6],[515.45,175.61]],[[527.98,169.56],[527.98,150.99]],[[526.23,172.57],[527.51,171.3],[527.98,169.56]],[[527.27,171.67],[531.09,171.67]],[[522.11,144.94],[515.45,144.94]],[[526.43,149.26],[526.1,147.61],[525.16,146.2],[523.76,145.27],[522.11,144.94]],[[527.27,148.88],[531.09,148.88]],[[525.22,148.39],[524.95,147.07],[524.2,145.95],[523.08,145.2],[521.76,144.94]],[[515.45,144.94],[513.01,145.95],[512.0,148.39]],[[524.53,148.39],[524.26,147.07],[523.51,145.95],[522.39,145.2],[521.07,144.94]],[[517.53,182.78],[517.26,182.89],[517.01,183.03]],[[517.01,183.03],[517.01,183.34]],[[519.3,183.16],[519.3,183.03]],[[519.3,183.03],[519.04,182.89],[518.77,182.78]],[[517.01,185.11],[517.26,185.25],[517.53,185.36]],[[517.01,185.11],[517.01,184.8]],[[518.78,185.36],[518.63,185.8],[518.74,186.25]],[[518.78,185.36],[518.15,185.36]],[[518.15,185.36],[517.53,185.36]],[[517.56,186.25],[517.67,185.8],[517.53,185.36]],[[517.56,186.25],[517.43,186.62],[517.5,187.0],[517.77,187.29],[518.15,187.4]],[[518.15,187.4],[518.53,187.29],[518.8,187.0],[518.88,186.62],[518.74,186.25]],[[519.56,184.84],[519.72,184.63],[519.82,184.38]],[[516.36,185.22],[516.56,185.22]],[[516.56,185.22],[516.68,185.01]],[[516.68,185.01],[516.68,183.13]],[[516.68,183.13],[516.56,182.93]],[[516.56,182.93],[516.36,182.93]],[[519.82,183.76],[519.85,183.76]],[[519.88,184.07],[519.87,183.92],[519.85,183.76]],[[519.85,184.38],[519.87,184.23],[519.88,184.07]],[[519.85,184.38],[519.82,184.38]],[[519.82,184.38],[519.82,183.76]],[[519.82,183.76],[519.72,183.52],[519.56,183.31]],[[516.68,183.34],[517.01,183.34]],[[517.01,183.34],[517.01,184.8]],[[517.01,184.8],[516.68,184.8]],[[518.15,183.34],[517.64,183.56],[517.42,184.07],[517.64,184.59],[518.15,184.8]],[[518.15,184.8],[518.67,184.59],[518.88,184.07],[518.67,183.56],[518.15,183.34]],[[518.78,185.36],[519.04,185.25],[519.3,185.11]],[[519.3,185.11],[519.3,184.98]],[[519.3,184.98],[519.33,185.07],[519.43,185.11],[519.52,185.07],[519.56,184.98]],[[519.56,184.98],[519.56,184.84]],[[519.56,184.84],[519.56,183.31]],[[519.56,183.31],[519.56,183.16]],[[519.56,183.16],[519.52,183.07],[519.43,183.03],[519.33,183.07],[519.3,183.16]],[[519.3,183.16],[519.3,184.21]],[[519.3,184.21],[519.3,184.98]],[[513.04,185.27],[516.34,185.27]],[[516.34,185.27],[516.36,185.24],[516.37,185.2]],[[516.37,185.2],[516.37,182.94]],[[516.37,182.94],[516.36,182.9],[516.34,182.87]],[[516.34,182.87],[513.04,182.87]],[[517.53,182.78],[517.67,182.32],[517.54,181.86]],[[517.53,182.78],[518.15,182.78]],[[518.15,182.78],[518.77,182.78]],[[518.74,181.9],[518.63,182.34],[518.77,182.78]],[[518.74,181.9],[518.88,181.53],[518.8,181.14],[518.53,180.85],[518.15,180.74]],[[518.15,180.74],[517.77,180.85],[517.5,181.14],[517.42,181.53],[517.56,181.9]],[[512.0,181.89],[513.04,181.89]],[[513.04,181.89],[513.04,186.26]],[[513.04,186.26],[512.0,186.26]],[[512.0,186.26],[512.0,181.89]],[[514.69,182.87],[514.3,182.17],[514.09,181.45],[514.97,179.96],[516.3,178.47],[516.54,177.07],[516.3,175.61]],[[537.92,160.27],[536.65,163.33],[533.6,164.59],[530.54,163.33],[529.28,160.27],[530.54,157.22],[533.6,155.95],[536.65,157.22],[537.92,160.27]]]},"f510A19B":{"angle":0,"fx":530.5,"fy":247.5,"mirror":false,"x":532.111,"y":251.716,"kind":"prefPedestal","w":45,"d":39,"paths":[[[521.18,248.68],[521.46,246.39],[521.88,244.12]],[[521.88,244.12],[522.75,240.62],[524.02,237.24]],[[524.02,237.24],[525.63,234.89],[527.7,232.91]],[[527.7,232.91],[529.34,232.03],[531.18,231.73]],[[531.18,231.73],[533.72,231.73]],[[533.72,231.73],[536.24,232.02],[538.61,232.91]],[[538.61,232.91],[540.68,234.89],[542.29,237.24]],[[542.29,237.24],[543.56,240.62],[544.42,244.12]],[[544.42,244.12],[545.05,247.9],[545.26,251.72]],[[545.26,251.72],[545.05,255.54],[544.42,259.31]],[[544.42,259.31],[543.56,262.81],[542.29,266.19]],[[542.29,266.19],[540.68,268.55],[538.61,270.52]],[[538.61,270.52],[536.24,271.41],[533.72,271.71]],[[533.72,271.71],[531.18,271.71]],[[531.18,271.71],[529.34,271.4],[527.7,270.52]],[[527.7,270.52],[525.63,268.55],[524.02,266.19]],[[524.02,266.19],[522.75,262.81],[521.88,259.31]],[[521.88,259.31],[521.45,256.98],[521.17,254.63]],[[525.07,235.05],[522.15,228.66]],[[524.7,235.67],[516.91,231.62]],[[524.2,236.45],[515.08,236.45]],[[519.39,255.81],[520.54,257.42],[520.48,259.39],[519.23,260.91],[517.32,261.37],[515.51,260.58],[514.57,258.85],[514.86,256.9],[516.28,255.53]],[[516.28,247.9],[514.86,246.53],[514.57,244.58],[515.51,242.86],[517.32,242.06],[519.23,242.52],[520.48,244.05],[520.54,246.02],[519.39,247.62]],[[518.36,253.88],[517.06,253.13],[516.54,251.72],[517.06,250.3],[518.36,249.55]],[[526.83,250.4],[522.59,250.1],[521.3,249.91],[520.06,249.54],[518.58,249.48],[517.36,250.31],[516.89,251.72],[517.36,253.12],[518.58,253.96],[520.06,253.89],[521.3,253.52],[522.59,253.33],[526.83,253.03],[527.76,252.65],[528.14,251.72],[527.76,250.78],[526.83,250.4]],[[520.35,249.65],[519.64,248.33],[519.23,246.89],[518.91,245.12],[518.53,244.19],[517.6,243.8],[516.66,244.19],[516.28,245.12],[516.28,258.31],[516.66,259.24],[517.6,259.63],[518.53,259.24],[518.91,258.31],[519.23,256.54],[519.64,255.1],[520.35,253.78]],[[525.86,250.75],[526.54,251.03],[526.83,251.72],[526.54,252.4],[525.86,252.68],[520.12,253.08],[519.76,253.04],[519.46,252.85],[519.25,252.56],[519.18,252.21],[519.18,251.22],[519.25,250.87],[519.46,250.58],[519.76,250.4],[520.12,250.35],[525.86,250.75]],[[520.16,253.85],[518.86,253.77],[517.83,252.96],[517.44,251.72],[517.83,250.47],[518.86,249.66],[520.16,249.58]],[[525.86,250.75],[525.86,252.68]],[[521.13,253.01],[521.0,253.0],[520.9,252.93],[520.83,252.81],[520.83,252.68]],[[520.96,251.72],[520.91,252.2],[520.83,252.68]],[[520.83,250.75],[520.91,251.23],[520.96,251.72]],[[520.83,250.75],[520.83,250.62],[520.9,250.51],[521.0,250.43],[521.13,250.42]],[[548.06,243.31],[548.75,247.49],[548.99,251.72]],[[548.99,251.72],[548.75,255.94],[548.06,260.12]],[[548.06,260.12],[547.05,264.11],[545.57,267.95]],[[545.57,267.95],[543.52,270.96],[540.89,273.47]],[[540.89,273.47],[537.43,274.94],[533.71,275.43]],[[533.71,275.43],[512.0,274.21]],[[512.0,274.21],[512.0,229.23]],[[512.0,229.23],[533.71,228.0]],[[533.71,228.0],[537.43,228.49],[540.89,229.96]],[[540.89,229.96],[543.52,232.47],[545.57,235.48]],[[545.57,235.48],[547.05,239.32],[548.06,243.31]],[[522.24,274.78],[519.84,274.11],[517.81,272.76],[516.27,270.88],[515.34,268.56]],[[515.34,268.56],[514.32,260.17],[513.98,251.72]],[[513.98,251.72],[514.32,243.27],[515.34,234.87]],[[515.34,234.87],[516.27,232.56],[517.81,230.67],[519.84,229.33],[522.24,228.65]],[[528.62,251.72],[529.64,254.19],[532.11,255.21],[534.58,254.19],[535.61,251.72],[534.58,249.25],[532.11,248.22],[529.64,249.25],[528.62,251.72]],[[525.07,268.39],[522.15,274.77]],[[524.7,267.77],[516.91,271.81]],[[524.2,266.98],[515.08,266.98]]]},"f510A19C":{"angle":0,"fx":552,"fy":50,"mirror":false,"x":527.71,"y":26.182,"kind":"shower","w":80,"d":80,"paths":[[[518.7,18.89],[518.76,81.11]],[[585.36,18.83],[585.42,81.04]],[[583.2,83.27],[520.99,83.33]],[[518.76,81.11],[518.93,81.96],[519.42,82.68],[520.14,83.16],[520.99,83.33]],[[583.2,83.27],[584.77,82.61],[585.42,81.04]],[[520.92,16.67],[519.35,17.32],[518.7,18.89]],[[543.75,16.65],[520.92,16.67]],[[585.36,18.83],[584.71,17.26],[583.13,16.61]],[[583.13,16.61],[560.3,16.63]],[[543.83,14.43],[543.7,15.93],[543.89,17.43]],[[551.86,15.79],[550.96,16.79]],[[541.93,10.8],[543.55,12.4]],[[548.3,10.79],[546.68,12.4]],[[545.11,9.97],[548.34,9.97]],[[548.32,10.75],[545.11,10.76]],[[548.3,10.79],[548.33,10.75],[548.34,10.69]],[[548.34,10.69],[548.34,9.97]],[[545.11,9.97],[541.89,9.98]],[[541.9,10.76],[545.11,10.76]],[[541.89,10.7],[541.9,10.75],[541.93,10.8]],[[541.89,10.7],[541.89,9.98]],[[550.0,15.25],[546.83,14.98]],[[552.02,11.94],[550.98,12.38],[550.55,13.42],[550.98,14.46],[552.03,14.89]],[[550.0,15.35],[552.03,15.34]],[[550.0,15.25],[550.0,15.35]],[[550.55,13.35],[550.46,15.35]],[[552.02,12.04],[551.05,12.44],[550.64,13.42],[551.05,14.4],[552.03,14.8]],[[552.03,15.71],[551.93,15.73],[551.86,15.79]],[[545.11,12.46],[543.69,12.46]],[[543.91,12.46],[543.69,12.46]],[[543.55,12.4],[543.61,12.45],[543.69,12.46]],[[545.11,12.46],[546.54,12.46]],[[546.32,12.46],[546.54,12.46]],[[546.54,12.46],[546.62,12.44],[546.68,12.4]],[[546.41,14.52],[546.53,14.83],[546.83,14.98]],[[543.91,12.46],[543.91,12.79]],[[546.32,12.46],[546.32,12.79]],[[546.41,14.43],[543.83,14.43]],[[545.12,14.36],[543.76,14.36]],[[545.11,12.79],[543.76,12.79]],[[544.18,14.16],[544.6,14.16]],[[544.17,12.99],[544.6,12.99]],[[544.17,12.99],[544.07,12.88],[543.93,12.83],[543.78,12.86],[543.66,12.96]],[[543.76,12.79],[543.64,12.99]],[[543.64,14.16],[543.75,14.27],[543.91,14.32],[544.06,14.27],[544.18,14.16]],[[543.76,14.36],[543.64,14.16]],[[543.66,12.96],[543.66,14.19]],[[543.64,12.99],[543.64,14.16]],[[544.17,14.36],[544.17,14.43]],[[544.17,12.99],[544.18,14.16]],[[546.57,12.95],[546.45,12.86],[546.3,12.83],[546.16,12.88],[546.06,12.99]],[[545.63,12.99],[545.38,12.87],[545.11,12.83]],[[546.47,12.79],[546.59,12.99]],[[545.11,12.83],[544.85,12.87],[544.6,12.99]],[[545.11,12.79],[546.47,12.79]],[[546.06,12.99],[545.63,12.99]],[[546.06,14.16],[545.63,14.16]],[[545.12,14.36],[546.48,14.35]],[[545.63,12.99],[545.63,14.16]],[[545.12,14.32],[545.38,14.27],[545.63,14.16]],[[546.41,14.43],[546.41,14.52]],[[546.48,14.35],[546.59,14.15]],[[546.59,12.99],[546.59,14.15]],[[546.06,14.35],[546.06,14.43]],[[546.06,12.99],[546.06,14.16]],[[546.06,14.16],[546.17,14.27],[546.32,14.31],[546.48,14.27],[546.59,14.15]],[[546.57,12.95],[546.57,14.19]],[[544.6,14.16],[544.85,14.28],[545.12,14.32]],[[544.6,12.99],[544.6,14.16]],[[545.77,21.63],[545.58,22.09],[545.12,22.28],[544.67,22.09],[544.48,21.63],[544.67,21.18],[545.12,20.99],[545.58,21.18],[545.77,21.63]],[[542.18,21.64],[542.27,21.97],[542.51,22.2],[542.85,22.28],[543.17,22.18]],[[543.98,22.19],[543.98,21.08]],[[550.12,19.15],[550.6,22.76]],[[547.08,22.18],[547.4,22.28],[547.73,22.2],[547.98,21.96],[548.07,21.63]],[[546.26,22.19],[546.26,21.08]],[[546.95,17.06],[546.75,17.03],[546.55,17.09],[546.4,17.23],[546.32,17.43]],[[546.26,21.08],[546.67,21.21],[547.08,21.09]],[[549.21,17.97],[546.95,17.06]],[[548.07,21.63],[547.98,21.3],[547.73,21.07],[547.4,20.99],[547.08,21.09]],[[550.12,19.15],[549.82,18.44],[549.21,17.97]],[[551.81,21.15],[551.4,19.76],[550.79,18.45]],[[550.96,16.79],[550.61,17.59],[550.79,18.45]],[[551.81,21.15],[551.89,21.28],[552.03,21.33]],[[544.2,20.62],[545.12,20.62]],[[545.12,20.1],[544.32,20.1]],[[544.2,20.62],[544.08,20.84],[543.98,21.08]],[[544.48,20.62],[544.48,20.1]],[[544.09,19.9],[544.17,20.04],[544.32,20.1]],[[544.09,19.9],[543.83,18.12]],[[543.83,17.66],[543.83,18.12]],[[543.17,21.09],[542.84,20.99],[542.51,21.07],[542.27,21.31],[542.18,21.64]],[[543.17,21.09],[543.58,21.21],[543.98,21.08]],[[545.12,20.1],[545.93,20.09]],[[546.04,20.62],[545.12,20.62]],[[546.26,21.08],[546.17,20.84],[546.04,20.62]],[[545.77,20.62],[545.77,20.1]],[[545.93,20.09],[546.08,20.04],[546.15,19.9]],[[546.15,19.9],[546.41,18.11]],[[546.41,17.65],[546.41,18.11]],[[543.83,17.47],[545.12,17.47]],[[543.83,17.66],[545.12,17.65]],[[543.83,17.47],[543.81,17.56],[543.83,17.66]],[[545.12,17.47],[546.41,17.47]],[[545.12,17.65],[546.41,17.65]],[[546.41,17.65],[546.43,17.56],[546.41,17.47]],[[546.41,18.11],[543.83,18.12]],[[547.08,22.18],[546.67,22.06],[546.26,22.19]],[[550.6,22.76],[551.11,23.59],[552.04,23.91]],[[543.98,22.19],[544.08,22.43],[544.2,22.65]],[[543.98,22.19],[543.58,22.06],[543.17,22.18]],[[546.05,22.65],[546.17,22.42],[546.26,22.19]],[[545.87,22.88],[544.38,22.88]],[[544.32,22.65],[545.93,22.65]],[[544.5,22.92],[544.44,22.89],[544.38,22.88]],[[544.5,22.92],[544.79,23.1],[545.13,23.15]],[[544.2,22.65],[544.32,22.65]],[[544.32,22.65],[544.24,22.68],[544.2,22.76],[544.24,22.85],[544.32,22.88]],[[544.38,22.88],[544.32,22.88]],[[545.13,23.15],[545.46,23.09],[545.75,22.92]],[[545.87,22.88],[545.81,22.89],[545.75,22.92]],[[545.93,22.88],[546.01,22.84],[546.05,22.76],[546.01,22.68],[545.93,22.65]],[[546.05,22.65],[545.93,22.65]],[[545.87,22.88],[545.93,22.88]],[[560.17,17.41],[560.35,15.92],[560.23,14.41]],[[552.2,15.79],[553.09,16.79]],[[562.12,10.78],[560.5,12.38]],[[555.75,10.79],[557.37,12.38]],[[558.93,9.96],[555.71,9.96]],[[555.72,10.75],[558.93,10.74]],[[555.71,10.69],[555.72,10.74],[555.75,10.79]],[[555.71,10.69],[555.71,9.96]],[[558.93,9.96],[562.16,9.96]],[[562.15,10.74],[558.93,10.74]],[[562.12,10.78],[562.15,10.73],[562.16,10.68]],[[562.16,10.68],[562.16,9.96]],[[554.05,15.25],[557.23,14.97]],[[552.03,14.89],[553.07,14.46],[553.5,13.42],[553.07,12.37],[552.02,11.94]],[[554.05,15.34],[552.03,15.34]],[[554.05,15.25],[554.05,15.34]],[[553.5,13.35],[553.59,15.34]],[[552.03,14.8],[553.0,14.39],[553.41,13.42],[553.0,12.44],[552.02,12.04]],[[552.2,15.79],[552.12,15.73],[552.03,15.71]],[[558.93,12.45],[560.36,12.45]],[[560.14,12.45],[560.36,12.45]],[[560.36,12.45],[560.44,12.43],[560.5,12.38]],[[558.93,12.45],[557.51,12.45]],[[557.73,12.45],[557.51,12.45]],[[557.37,12.38],[557.43,12.43],[557.51,12.45]],[[557.23,14.97],[557.53,14.82],[557.65,14.51]],[[560.14,12.45],[560.14,12.77]],[[557.73,12.45],[557.73,12.78]],[[557.65,14.42],[560.23,14.41]],[[558.94,14.34],[560.3,14.34]],[[558.94,12.78],[560.29,12.77]],[[559.88,14.14],[559.45,14.14]],[[559.88,12.97],[559.45,12.97]],[[560.39,12.94],[560.27,12.84],[560.12,12.82],[559.98,12.86],[559.88,12.97]],[[560.29,12.77],[560.41,12.97]],[[559.88,14.14],[559.99,14.26],[560.14,14.3],[560.3,14.26],[560.41,14.14]],[[560.3,14.34],[560.41,14.14]],[[560.39,12.94],[560.39,14.17]],[[560.41,12.97],[560.41,14.14]],[[559.88,14.34],[559.88,14.41]],[[559.88,12.97],[559.88,14.14]],[[557.99,12.98],[557.89,12.86],[557.75,12.82],[557.6,12.85],[557.48,12.94]],[[558.94,12.82],[558.67,12.86],[558.42,12.98]],[[557.58,12.78],[557.46,12.98]],[[559.45,12.97],[559.2,12.86],[558.94,12.82]],[[558.94,12.78],[557.58,12.78]],[[557.99,12.98],[558.42,12.98]],[[558.0,14.14],[558.42,14.14]],[[558.94,14.34],[557.58,14.34]],[[558.42,12.98],[558.42,14.14]],[[558.42,14.14],[558.67,14.26],[558.94,14.3]],[[557.65,14.42],[557.65,14.51]],[[557.58,14.34],[557.46,14.14]],[[557.46,12.98],[557.46,14.14]],[[557.99,14.34],[557.99,14.42]],[[557.99,12.98],[558.0,14.14]],[[557.46,14.14],[557.57,14.26],[557.73,14.3],[557.88,14.26],[558.0,14.14]],[[557.48,12.94],[557.48,14.18]],[[558.94,14.3],[559.21,14.26],[559.45,14.14]],[[559.45,12.97],[559.45,14.14]],[[559.59,21.62],[559.4,22.08],[558.94,22.27],[558.49,22.08],[558.3,21.62],[558.49,21.16],[558.94,20.98],[559.4,21.16],[559.59,21.62]],[[560.9,22.16],[561.22,22.26],[561.55,22.18],[561.8,21.95],[561.89,21.62]],[[560.08,22.17],[560.08,21.07]],[[553.95,19.14],[553.47,22.76]],[[556.0,21.62],[556.09,21.95],[556.33,22.19],[556.67,22.27],[556.99,22.17]],[[557.8,22.17],[557.8,21.07]],[[557.74,17.41],[557.66,17.22],[557.51,17.08],[557.31,17.02],[557.11,17.05]],[[556.99,21.08],[557.4,21.2],[557.8,21.07]],[[554.85,17.97],[557.11,17.05]],[[556.99,21.08],[556.67,20.98],[556.33,21.06],[556.09,21.29],[556.0,21.62]],[[554.85,17.97],[554.24,18.43],[553.95,19.14]],[[553.27,18.44],[552.66,19.76],[552.26,21.15]],[[553.27,18.44],[553.45,17.59],[553.09,16.79]],[[552.03,21.33],[552.18,21.28],[552.26,21.15]],[[559.86,20.61],[558.94,20.61]],[[558.94,20.08],[559.75,20.08]],[[560.08,21.07],[559.99,20.83],[559.86,20.61]],[[559.59,20.61],[559.59,20.08]],[[559.75,20.08],[559.9,20.02],[559.97,19.88]],[[559.97,19.88],[560.23,18.1]],[[560.23,17.64],[560.23,18.1]],[[561.89,21.62],[561.8,21.29],[561.55,21.05],[561.22,20.97],[560.9,21.08]],[[560.08,21.07],[560.49,21.19],[560.9,21.08]],[[558.94,20.08],[558.14,20.08]],[[558.02,20.61],[558.94,20.61]],[[558.02,20.61],[557.9,20.83],[557.8,21.07]],[[558.3,20.61],[558.3,20.08]],[[557.91,19.89],[557.99,20.03],[558.14,20.08]],[[557.91,19.89],[557.65,18.1]],[[557.65,17.64],[557.65,18.1]],[[560.23,17.45],[558.94,17.46]],[[560.23,17.64],[558.94,17.64]],[[560.23,17.64],[560.25,17.55],[560.23,17.45]],[[558.94,17.46],[557.65,17.46]],[[558.94,17.64],[557.65,17.64]],[[557.65,17.46],[557.63,17.55],[557.65,17.64]],[[557.65,18.1],[560.23,18.1]],[[557.8,22.17],[557.4,22.05],[556.99,22.17]],[[552.04,23.91],[552.96,23.59],[553.47,22.76]],[[559.87,22.63],[559.99,22.41],[560.08,22.17]],[[560.9,22.16],[560.49,22.04],[560.08,22.17]],[[557.8,22.17],[557.9,22.41],[558.02,22.64]],[[558.2,22.87],[559.69,22.86]],[[559.75,22.63],[558.14,22.63]],[[559.69,22.86],[559.63,22.88],[559.57,22.91]],[[558.95,23.14],[559.28,23.08],[559.57,22.91]],[[559.87,22.63],[559.75,22.63]],[[559.75,22.86],[559.83,22.83],[559.87,22.75],[559.83,22.67],[559.75,22.63]],[[559.69,22.86],[559.75,22.86]],[[558.32,22.91],[558.61,23.08],[558.95,23.14]],[[558.32,22.91],[558.26,22.88],[558.2,22.87]],[[558.14,22.63],[558.06,22.67],[558.02,22.75],[558.06,22.83],[558.14,22.87]],[[558.02,22.64],[558.14,22.63]],[[558.2,22.87],[558.14,22.87]],[[531.96,26.18],[530.72,29.19],[527.71,30.44],[524.7,29.19],[523.46,26.18],[524.7,23.17],[527.71,21.93],[530.72,23.17],[531.96,26.18]],[[527.71,30.44],[527.73,42.94]],[[530.72,29.19],[539.57,38.02]],[[531.96,26.18],[544.46,26.17]],[[512.02,10.01],[592.02,9.93],[592.1,89.93],[512.1,90.01],[512.02,10.01]]]},"f510A19F":{"angle":90,"fx":474.875,"fy":166.25,"mirror":false,"x":480.397,"y":160.275,"kind":"prefWallWC","w":36,"d":54,"paths":[[[479.47,172.58],[481.12,171.9],[482.9,171.67]],[[482.9,148.88],[481.12,148.65],[479.47,147.97]],[[443.25,160.27],[443.63,157.39],[444.75,154.7]],[[444.75,154.7],[446.88,151.81],[449.57,149.43]],[[449.57,149.43],[452.8,147.52],[456.29,146.17]],[[456.29,146.17],[460.52,145.25],[464.85,144.94]],[[464.85,149.04],[469.22,149.93],[472.79,152.33],[475.19,155.9],[476.08,160.27],[475.19,164.65],[472.79,168.22],[469.22,170.62],[464.85,171.51]],[[457.45,150.11],[461.11,149.31],[464.85,149.04]],[[449.57,171.12],[446.88,168.74],[444.75,165.85]],[[444.75,165.85],[443.63,163.16],[443.25,160.27]],[[476.08,174.52],[479.47,172.58]],[[464.85,155.95],[465.02,156.0],[465.16,156.13]],[[465.16,156.13],[465.43,156.66],[465.61,157.22]],[[465.61,157.22],[465.75,157.85],[465.84,158.5]],[[465.84,158.5],[465.91,159.38],[465.93,160.27]],[[465.93,160.27],[465.91,161.17],[465.84,162.05]],[[465.84,162.05],[465.75,162.7],[465.61,163.33]],[[465.61,163.33],[465.43,163.89],[465.16,164.42]],[[465.16,164.42],[465.02,164.55],[464.85,164.6]],[[476.08,174.52],[470.48,175.3],[464.85,175.61]],[[448.3,156.77],[449.91,154.58],[451.95,152.78]],[[447.35,160.27],[447.59,158.46],[448.3,156.77]],[[458.1,158.49],[458.1,160.27]],[[458.1,158.49],[458.43,157.62],[459.26,157.2]],[[459.26,163.35],[458.43,162.93],[458.1,162.06]],[[458.1,162.06],[458.1,160.27]],[[456.29,174.38],[452.8,173.03],[449.57,171.12]],[[451.95,152.78],[454.59,151.21],[457.45,150.11]],[[465.39,156.57],[459.26,157.2]],[[465.39,163.98],[459.26,163.35]],[[464.85,171.51],[461.11,171.24],[457.45,170.44]],[[457.45,170.44],[454.59,169.34],[451.95,167.77]],[[451.95,167.77],[449.91,165.97],[448.3,163.78]],[[448.3,163.78],[447.59,162.09],[447.35,160.27]],[[464.85,175.61],[460.52,175.3],[456.29,174.38]],[[476.08,146.03],[479.47,147.97]],[[464.85,144.94],[470.48,145.25],[476.08,146.03]],[[488.78,172.15],[488.78,148.39]],[[502.0,172.15],[502.0,148.39]],[[489.47,172.15],[489.47,148.39]],[[487.57,171.29],[487.57,149.26]],[[486.01,150.99],[486.48,149.25],[487.76,147.98]],[[492.23,175.61],[489.79,174.6],[488.78,172.15]],[[492.93,175.61],[490.48,174.6],[489.47,172.15]],[[491.89,175.61],[498.54,175.61]],[[491.89,175.61],[488.83,174.35],[487.57,171.29]],[[502.0,172.15],[500.98,174.6],[498.54,175.61]],[[486.01,169.56],[486.01,150.99]],[[487.76,172.57],[486.48,171.3],[486.01,169.56]],[[486.73,171.67],[482.9,171.67]],[[491.89,144.94],[498.54,144.94]],[[487.57,149.26],[487.9,147.61],[488.83,146.2],[490.24,145.27],[491.89,144.94]],[[486.73,148.88],[482.9,148.88]],[[488.78,148.39],[489.04,147.07],[489.79,145.95],[490.91,145.2],[492.23,144.94]],[[498.54,144.94],[500.98,145.95],[502.0,148.39]],[[489.47,148.39],[489.73,147.07],[490.48,145.95],[491.6,145.2],[492.93,144.94]],[[496.47,182.78],[496.73,182.89],[496.99,183.03]],[[496.99,183.03],[496.99,183.34]],[[494.7,183.16],[494.7,183.03]],[[494.7,183.03],[494.95,182.89],[495.22,182.78]],[[496.99,185.11],[496.73,185.25],[496.47,185.36]],[[496.99,185.11],[496.99,184.8]],[[495.22,185.36],[495.36,185.8],[495.25,186.25]],[[495.22,185.36],[495.84,185.36]],[[495.84,185.36],[496.47,185.36]],[[496.43,186.25],[496.32,185.8],[496.47,185.36]],[[496.43,186.25],[496.57,186.62],[496.49,187.0],[496.22,187.29],[495.84,187.4]],[[495.84,187.4],[495.46,187.29],[495.19,187.0],[495.12,186.62],[495.25,186.25]],[[494.44,184.84],[494.28,184.63],[494.17,184.38]],[[497.63,185.22],[497.43,185.22]],[[497.43,185.22],[497.31,185.01]],[[497.31,185.01],[497.31,183.13]],[[497.31,183.13],[497.43,182.93]],[[497.43,182.93],[497.63,182.93]],[[494.17,183.76],[494.14,183.76]],[[494.12,184.07],[494.12,183.92],[494.14,183.76]],[[494.14,184.38],[494.12,184.23],[494.12,184.07]],[[494.14,184.38],[494.17,184.38]],[[494.17,184.38],[494.17,183.76]],[[494.17,183.76],[494.28,183.52],[494.44,183.31]],[[497.31,183.34],[496.99,183.34]],[[496.99,183.34],[496.99,184.8]],[[496.99,184.8],[497.31,184.8]],[[495.84,183.34],[496.36,183.56],[496.57,184.07],[496.36,184.59],[495.84,184.8]],[[495.84,184.8],[495.33,184.59],[495.12,184.07],[495.33,183.56],[495.84,183.34]],[[495.22,185.36],[494.95,185.25],[494.7,185.11]],[[494.7,185.11],[494.7,184.98]],[[494.7,184.98],[494.66,185.07],[494.57,185.11],[494.48,185.07],[494.44,184.98]],[[494.44,184.98],[494.44,184.84]],[[494.44,184.84],[494.44,183.31]],[[494.44,183.31],[494.44,183.16]],[[494.44,183.16],[494.48,183.07],[494.57,183.03],[494.66,183.07],[494.7,183.16]],[[494.7,183.16],[494.7,184.21]],[[494.7,184.21],[494.7,184.98]],[[500.96,185.27],[497.65,185.27]],[[497.65,185.27],[497.64,185.24],[497.63,185.2]],[[497.63,185.2],[497.63,182.94]],[[497.63,182.94],[497.64,182.9],[497.65,182.87]],[[497.65,182.87],[500.96,182.87]],[[496.47,182.78],[496.32,182.32],[496.46,181.86]],[[496.47,182.78],[495.84,182.78]],[[495.84,182.78],[495.22,182.78]],[[495.25,181.9],[495.36,182.34],[495.22,182.78]],[[495.25,181.9],[495.12,181.53],[495.2,181.14],[495.46,180.85],[495.84,180.74]],[[495.84,180.74],[496.22,180.85],[496.49,181.14],[496.57,181.53],[496.43,181.9]],[[502.0,181.89],[500.96,181.89]],[[500.96,181.89],[500.96,186.26]],[[500.96,186.26],[502.0,186.26]],[[502.0,186.26],[502.0,181.89]],[[499.31,182.87],[499.7,182.17],[499.9,181.45],[499.02,179.96],[497.69,178.47],[497.45,177.07],[497.69,175.61]],[[476.08,160.27],[477.34,163.33],[480.4,164.59],[483.45,163.33],[484.72,160.27],[483.45,157.22],[480.4,155.95],[477.34,157.22],[476.08,160.27]]]},"f510A1A0":{"angle":0,"fx":483.5,"fy":247.5,"mirror":false,"x":481.883,"y":251.716,"kind":"prefPedestal","w":45,"d":39,"paths":[[[492.81,248.68],[492.54,246.39],[492.11,244.12]],[[492.11,244.12],[491.24,240.62],[489.98,237.24]],[[489.98,237.24],[488.37,234.89],[486.3,232.91]],[[486.3,232.91],[484.65,232.03],[482.81,231.73]],[[482.81,231.73],[480.27,231.73]],[[480.27,231.73],[477.75,232.02],[475.38,232.91]],[[475.38,232.91],[473.31,234.89],[471.7,237.24]],[[471.7,237.24],[470.44,240.62],[469.57,244.12]],[[469.57,244.12],[468.94,247.9],[468.73,251.72]],[[468.73,251.72],[468.94,255.54],[469.57,259.31]],[[469.57,259.31],[470.44,262.81],[471.7,266.19]],[[471.7,266.19],[473.31,268.55],[475.38,270.52]],[[475.38,270.52],[477.75,271.41],[480.27,271.71]],[[480.27,271.71],[482.81,271.71]],[[482.81,271.71],[484.65,271.4],[486.3,270.52]],[[486.3,270.52],[488.37,268.55],[489.98,266.19]],[[489.98,266.19],[491.24,262.81],[492.11,259.31]],[[492.11,259.31],[492.55,256.98],[492.82,254.63]],[[488.92,235.05],[491.85,228.66]],[[489.3,235.67],[497.08,231.62]],[[489.79,236.45],[498.91,236.45]],[[494.6,255.81],[493.45,257.42],[493.52,259.39],[494.76,260.91],[496.68,261.37],[498.48,260.58],[499.43,258.85],[499.13,256.9],[497.72,255.53]],[[497.72,247.9],[499.13,246.53],[499.43,244.58],[498.48,242.86],[496.68,242.06],[494.76,242.52],[493.52,244.05],[493.45,246.02],[494.6,247.62]],[[495.63,253.88],[496.94,253.13],[497.45,251.72],[496.94,250.3],[495.63,249.55]],[[487.17,250.4],[491.41,250.1],[492.69,249.91],[493.94,249.54],[495.42,249.48],[496.63,250.31],[497.1,251.72],[496.63,253.12],[495.42,253.96],[493.94,253.89],[492.69,253.52],[491.41,253.33],[487.17,253.03],[486.24,252.65],[485.85,251.72],[486.24,250.78],[487.17,250.4]],[[493.64,249.65],[494.35,248.33],[494.77,246.89],[495.08,245.12],[495.47,244.19],[496.4,243.8],[497.33,244.19],[497.72,245.12],[497.72,258.31],[497.33,259.24],[496.4,259.63],[495.47,259.24],[495.08,258.31],[494.77,256.54],[494.35,255.1],[493.64,253.78]],[[488.14,250.75],[487.45,251.03],[487.17,251.72],[487.45,252.4],[488.14,252.68],[493.88,253.08],[494.23,253.04],[494.54,252.85],[494.74,252.56],[494.82,252.21],[494.82,251.22],[494.74,250.87],[494.54,250.58],[494.23,250.4],[493.88,250.35],[488.14,250.75]],[[493.83,253.85],[495.14,253.77],[496.16,252.96],[496.55,251.72],[496.16,250.47],[495.14,249.66],[493.83,249.58]],[[488.14,250.75],[488.14,252.68]],[[492.86,253.01],[492.99,253.0],[493.1,252.93],[493.16,252.81],[493.17,252.68]],[[493.04,251.72],[493.08,252.2],[493.17,252.68]],[[493.17,250.75],[493.08,251.23],[493.04,251.72]],[[493.17,250.75],[493.16,250.62],[493.1,250.51],[492.99,250.43],[492.86,250.42]],[[465.93,243.31],[465.24,247.49],[465.01,251.72]],[[465.01,251.72],[465.24,255.94],[465.93,260.12]],[[465.93,260.12],[466.94,264.11],[468.42,267.95]],[[468.42,267.95],[470.47,270.96],[473.11,273.47]],[[473.11,273.47],[476.56,274.94],[480.28,275.43]],[[480.28,275.43],[502.0,274.21]],[[502.0,274.21],[502.0,229.23]],[[502.0,229.23],[480.28,228.0]],[[480.28,228.0],[476.56,228.49],[473.11,229.96]],[[473.11,229.96],[470.47,232.47],[468.42,235.48]],[[468.42,235.48],[466.94,239.32],[465.93,243.31]],[[491.75,274.78],[494.15,274.11],[496.19,272.76],[497.73,270.88],[498.65,268.56]],[[498.65,268.56],[499.68,260.17],[500.02,251.72]],[[500.02,251.72],[499.68,243.27],[498.65,234.87]],[[498.65,234.87],[497.73,232.56],[496.19,230.67],[494.15,229.33],[491.75,228.65]],[[485.38,251.72],[484.35,254.19],[481.88,255.21],[479.41,254.19],[478.39,251.72],[479.41,249.25],[481.88,248.22],[484.35,249.25],[485.38,251.72]],[[488.92,268.39],[491.85,274.77]],[[489.3,267.77],[497.08,271.81]],[[489.79,266.98],[498.91,266.98]]]},"f510A1A1":{"angle":0,"fx":462,"fy":50,"mirror":false,"x":486.285,"y":26.182,"kind":"shower","w":80,"d":80,"paths":[[[495.29,18.89],[495.23,81.11]],[[428.63,18.83],[428.57,81.04]],[[430.79,83.27],[493.0,83.33]],[[495.23,81.11],[494.58,82.68],[493.0,83.33]],[[430.79,83.27],[429.22,82.61],[428.57,81.04]],[[493.07,16.67],[494.64,17.32],[495.29,18.89]],[[470.24,16.65],[493.07,16.67]],[[428.63,18.83],[429.29,17.26],[430.86,16.61]],[[430.86,16.61],[453.69,16.63]],[[470.17,14.43],[470.29,15.93],[470.1,17.43]],[[462.14,15.79],[463.03,16.79]],[[472.07,10.8],[470.45,12.4]],[[465.7,10.79],[467.31,12.4]],[[468.88,9.97],[465.66,9.97]],[[465.67,10.75],[468.88,10.76]],[[465.7,10.79],[465.67,10.75],[465.66,10.69]],[[465.66,10.69],[465.66,9.97]],[[468.88,9.97],[472.11,9.98]],[[472.09,10.76],[468.88,10.76]],[[472.11,10.7],[472.1,10.75],[472.07,10.8]],[[472.11,10.7],[472.11,9.98]],[[463.99,15.25],[467.17,14.98]],[[461.97,11.94],[463.01,12.38],[463.44,13.42],[463.01,14.46],[461.97,14.89]],[[463.99,15.35],[461.97,15.34]],[[463.99,15.25],[463.99,15.35]],[[463.44,13.35],[463.53,15.35]],[[461.97,12.04],[462.95,12.44],[463.35,13.42],[462.94,14.4],[461.97,14.8]],[[461.97,15.71],[462.06,15.73],[462.14,15.79]],[[468.88,12.46],[470.31,12.46]],[[470.09,12.46],[470.31,12.46]],[[470.45,12.4],[470.38,12.45],[470.31,12.46]],[[468.88,12.46],[467.45,12.46]],[[467.67,12.46],[467.45,12.46]],[[467.45,12.46],[467.38,12.44],[467.31,12.4]],[[467.59,14.52],[467.47,14.83],[467.17,14.98]],[[470.09,12.46],[470.09,12.79]],[[467.67,12.46],[467.67,12.79]],[[467.59,14.43],[470.17,14.43]],[[468.88,14.36],[470.24,14.36]],[[468.88,12.79],[470.24,12.79]],[[469.82,14.16],[469.39,14.16]],[[469.82,12.99],[469.39,12.99]],[[469.82,12.99],[469.92,12.88],[470.07,12.83],[470.22,12.86],[470.33,12.96]],[[470.24,12.79],[470.35,12.99]],[[470.35,14.16],[470.24,14.27],[470.09,14.32],[469.93,14.27],[469.82,14.16]],[[470.24,14.36],[470.35,14.16]],[[470.33,12.96],[470.33,14.19]],[[470.35,12.99],[470.35,14.16]],[[469.82,14.36],[469.82,14.43]],[[469.82,12.99],[469.82,14.16]],[[467.43,12.95],[467.54,12.86],[467.69,12.83],[467.84,12.88],[467.94,12.99]],[[468.37,12.99],[468.61,12.87],[468.88,12.83]],[[467.52,12.79],[467.4,12.99]],[[468.88,12.83],[469.15,12.87],[469.39,12.99]],[[468.88,12.79],[467.52,12.79]],[[467.94,12.99],[468.37,12.99]],[[467.94,14.16],[468.36,14.16]],[[468.88,14.36],[467.52,14.35]],[[468.37,12.99],[468.36,14.16]],[[468.88,14.32],[468.61,14.27],[468.36,14.16]],[[467.59,14.43],[467.59,14.52]],[[467.52,14.35],[467.4,14.15]],[[467.4,12.99],[467.4,14.15]],[[467.93,14.35],[467.93,14.43]],[[467.94,12.99],[467.94,14.16]],[[467.94,14.16],[467.83,14.27],[467.67,14.31],[467.52,14.27],[467.4,14.15]],[[467.43,12.95],[467.42,14.19]],[[469.39,14.16],[469.15,14.28],[468.88,14.32]],[[469.39,12.99],[469.39,14.16]],[[468.23,21.63],[468.41,22.09],[468.87,22.28],[469.33,22.09],[469.52,21.63],[469.33,21.18],[468.87,20.99],[468.41,21.18],[468.23,21.63]],[[471.82,21.64],[471.73,21.97],[471.48,22.2],[471.15,22.28],[470.82,22.18]],[[470.01,22.19],[470.01,21.08]],[[463.88,19.15],[463.4,22.76]],[[466.92,22.18],[466.59,22.28],[466.26,22.2],[466.01,21.96],[465.92,21.63]],[[467.73,22.19],[467.73,21.08]],[[467.04,17.06],[467.25,17.03],[467.45,17.09],[467.6,17.23],[467.67,17.43]],[[467.73,21.08],[467.33,21.21],[466.92,21.09]],[[464.79,17.97],[467.04,17.06]],[[465.92,21.63],[466.02,21.3],[466.26,21.07],[466.59,20.99],[466.92,21.09]],[[463.88,19.15],[464.17,18.44],[464.79,17.97]],[[462.19,21.15],[462.59,19.76],[463.21,18.45]],[[463.03,16.79],[463.38,17.59],[463.21,18.45]],[[462.19,21.15],[462.11,21.28],[461.96,21.33]],[[469.79,20.62],[468.87,20.62]],[[468.87,20.1],[469.68,20.1]],[[469.79,20.62],[469.92,20.84],[470.01,21.08]],[[469.52,20.62],[469.52,20.1]],[[469.9,19.9],[469.83,20.04],[469.68,20.1]],[[469.9,19.9],[470.16,18.12]],[[470.16,17.66],[470.16,18.12]],[[470.82,21.09],[471.15,20.99],[471.48,21.07],[471.73,21.31],[471.82,21.64]],[[470.82,21.09],[470.42,21.21],[470.01,21.08]],[[468.87,20.1],[468.07,20.09]],[[467.95,20.62],[468.87,20.62]],[[467.73,21.08],[467.82,20.84],[467.95,20.62]],[[468.23,20.62],[468.23,20.1]],[[468.07,20.09],[467.92,20.04],[467.84,19.9]],[[467.84,19.9],[467.58,18.11]],[[467.58,17.65],[467.58,18.11]],[[470.16,17.47],[468.87,17.47]],[[470.16,17.66],[468.87,17.65]],[[470.16,17.47],[470.19,17.56],[470.16,17.66]],[[468.87,17.47],[467.59,17.47]],[[468.87,17.65],[467.59,17.65]],[[467.59,17.65],[467.56,17.56],[467.59,17.47]],[[467.58,18.11],[470.16,18.12]],[[466.92,22.18],[467.33,22.06],[467.73,22.19]],[[463.4,22.76],[462.88,23.59],[461.96,23.91]],[[470.01,22.19],[469.92,22.43],[469.79,22.65]],[[470.01,22.19],[470.41,22.06],[470.82,22.18]],[[467.95,22.65],[467.82,22.42],[467.73,22.19]],[[468.12,22.88],[469.62,22.88]],[[469.68,22.65],[468.06,22.65]],[[469.5,22.92],[469.55,22.89],[469.62,22.88]],[[469.5,22.92],[469.2,23.1],[468.87,23.15]],[[469.79,22.65],[469.68,22.65]],[[469.68,22.65],[469.76,22.68],[469.79,22.76],[469.76,22.85],[469.68,22.88]],[[469.62,22.88],[469.68,22.88]],[[468.87,23.15],[468.53,23.09],[468.24,22.92]],[[468.12,22.88],[468.18,22.89],[468.24,22.92]],[[468.06,22.88],[467.98,22.84],[467.95,22.76],[467.98,22.68],[468.06,22.65]],[[467.95,22.65],[468.06,22.65]],[[468.12,22.88],[468.06,22.88]],[[453.82,17.41],[453.64,15.92],[453.77,14.41]],[[461.79,15.79],[460.9,16.79]],[[451.88,10.78],[453.49,12.38]],[[458.24,10.79],[456.63,12.38]],[[455.06,9.96],[458.29,9.96]],[[458.27,10.75],[455.06,10.74]],[[458.29,10.69],[458.28,10.74],[458.24,10.79]],[[458.29,10.69],[458.29,9.96]],[[455.06,9.96],[451.84,9.96]],[[451.85,10.74],[455.06,10.74]],[[451.88,10.78],[451.85,10.73],[451.84,10.68]],[[451.84,10.68],[451.84,9.96]],[[459.94,15.25],[456.77,14.97]],[[461.97,14.89],[460.93,14.46],[460.49,13.42],[460.93,12.37],[461.97,11.94]],[[459.94,15.34],[461.97,15.34]],[[459.94,15.25],[459.94,15.34]],[[460.5,13.35],[460.4,15.34]],[[461.97,14.8],[460.99,14.39],[460.59,13.42],[460.99,12.44],[461.97,12.04]],[[461.79,15.79],[461.87,15.73],[461.97,15.71]],[[455.06,12.45],[453.63,12.45]],[[453.85,12.45],[453.63,12.45]],[[453.63,12.45],[453.55,12.43],[453.49,12.38]],[[455.06,12.45],[456.49,12.45]],[[456.27,12.45],[456.49,12.45]],[[456.63,12.38],[456.56,12.43],[456.49,12.45]],[[456.77,14.97],[456.47,14.82],[456.35,14.51]],[[453.85,12.45],[453.85,12.77]],[[456.27,12.45],[456.27,12.78]],[[456.35,14.42],[453.77,14.41]],[[455.06,14.34],[453.7,14.34]],[[455.06,12.78],[453.7,12.77]],[[454.12,14.14],[454.54,14.14]],[[454.12,12.97],[454.55,12.97]],[[453.61,12.94],[453.72,12.84],[453.87,12.82],[454.02,12.86],[454.12,12.97]],[[453.7,12.77],[453.58,12.97]],[[454.12,14.14],[454.01,14.26],[453.85,14.3],[453.69,14.26],[453.58,14.14]],[[453.7,14.34],[453.58,14.14]],[[453.61,12.94],[453.6,14.17]],[[453.58,12.97],[453.58,14.14]],[[454.11,14.34],[454.11,14.41]],[[454.12,12.97],[454.12,14.14]],[[456.0,12.98],[456.1,12.86],[456.25,12.82],[456.4,12.85],[456.51,12.94]],[[455.06,12.82],[455.33,12.86],[455.57,12.98]],[[456.42,12.78],[456.53,12.98]],[[454.55,12.97],[454.79,12.86],[455.06,12.82]],[[455.06,12.78],[456.42,12.78]],[[456.0,12.98],[455.57,12.98]],[[456.0,14.14],[455.57,14.14]],[[455.06,14.34],[456.42,14.34]],[[455.57,12.98],[455.57,14.14]],[[455.57,14.14],[455.33,14.26],[455.06,14.3]],[[456.35,14.42],[456.35,14.51]],[[456.42,14.34],[456.53,14.14]],[[456.53,12.98],[456.53,14.14]],[[456.0,14.34],[456.0,14.42]],[[456.0,12.98],[456.0,14.14]],[[456.53,14.14],[456.42,14.26],[456.26,14.3],[456.11,14.26],[456.0,14.14]],[[456.51,12.94],[456.51,14.18]],[[455.06,14.3],[454.79,14.26],[454.54,14.14]],[[454.55,12.97],[454.54,14.14]],[[454.41,21.62],[454.59,22.08],[455.05,22.27],[455.51,22.08],[455.7,21.62],[455.51,21.16],[455.05,20.98],[454.59,21.16],[454.41,21.62]],[[453.1,22.16],[452.77,22.26],[452.44,22.18],[452.19,21.95],[452.1,21.62]],[[453.91,22.17],[453.91,21.07]],[[460.05,19.14],[460.52,22.76]],[[458.0,21.62],[457.91,21.95],[457.66,22.19],[457.33,22.27],[457.0,22.17]],[[456.19,22.17],[456.19,21.07]],[[456.26,17.41],[456.33,17.22],[456.48,17.08],[456.68,17.02],[456.89,17.05]],[[457.0,21.08],[456.6,21.2],[456.19,21.07]],[[459.14,17.97],[456.89,17.05]],[[457.0,21.08],[457.33,20.98],[457.66,21.06],[457.91,21.29],[458.0,21.62]],[[459.14,17.97],[459.75,18.43],[460.05,19.14]],[[460.72,18.44],[461.34,19.76],[461.74,21.15]],[[460.72,18.44],[460.54,17.59],[460.9,16.79]],[[461.96,21.33],[461.82,21.28],[461.74,21.15]],[[454.13,20.61],[455.05,20.61]],[[455.05,20.08],[454.25,20.08]],[[453.91,21.07],[454.0,20.83],[454.13,20.61]],[[454.41,20.61],[454.41,20.08]],[[454.25,20.08],[454.1,20.02],[454.02,19.88]],[[454.02,19.88],[453.76,18.1]],[[453.76,17.64],[453.76,18.1]],[[452.1,21.62],[452.19,21.29],[452.44,21.05],[452.77,20.97],[453.1,21.08]],[[453.91,21.07],[453.51,21.19],[453.1,21.08]],[[455.05,20.08],[455.86,20.08]],[[455.97,20.61],[455.05,20.61]],[[455.97,20.61],[456.1,20.83],[456.19,21.07]],[[455.7,20.61],[455.7,20.08]],[[456.08,19.89],[456.01,20.03],[455.86,20.08]],[[456.08,19.89],[456.34,18.1]],[[456.34,17.64],[456.34,18.1]],[[453.77,17.45],[455.05,17.46]],[[453.77,17.64],[455.05,17.64]],[[453.77,17.64],[453.74,17.55],[453.77,17.45]],[[455.05,17.46],[456.34,17.46]],[[455.05,17.64],[456.34,17.64]],[[456.34,17.46],[456.37,17.55],[456.34,17.64]],[[456.34,18.1],[453.76,18.1]],[[456.19,22.17],[456.59,22.05],[457.0,22.17]],[[461.96,23.91],[461.04,23.59],[460.52,22.76]],[[454.13,22.63],[454.0,22.41],[453.91,22.17]],[[453.1,22.16],[453.51,22.04],[453.91,22.17]],[[456.19,22.17],[456.1,22.41],[455.97,22.64]],[[455.8,22.87],[454.3,22.86]],[[454.24,22.63],[455.86,22.63]],[[454.3,22.86],[454.36,22.88],[454.42,22.91]],[[455.05,23.14],[454.71,23.08],[454.42,22.91]],[[454.13,22.63],[454.24,22.63]],[[454.24,22.86],[454.16,22.83],[454.13,22.75],[454.16,22.67],[454.24,22.63]],[[454.3,22.86],[454.24,22.86]],[[455.68,22.91],[455.38,23.08],[455.05,23.14]],[[455.68,22.91],[455.73,22.88],[455.8,22.87]],[[455.86,22.63],[455.94,22.67],[455.97,22.75],[455.94,22.83],[455.86,22.87]],[[455.97,22.64],[455.86,22.63]],[[455.8,22.87],[455.86,22.87]],[[482.03,26.18],[483.28,29.19],[486.28,30.44],[489.29,29.19],[490.54,26.18],[489.29,23.17],[486.28,21.93],[483.28,23.17],[482.03,26.18]],[[486.28,30.44],[486.27,42.94]],[[483.27,29.19],[474.43,38.02]],[[482.03,26.18],[469.53,26.17]],[[501.97,10.01],[421.97,9.93],[421.89,89.93],[501.89,90.01],[501.97,10.01]]]},"f510A1C2":{"angle":270,"fx":1543.125,"fy":732.25,"mirror":false,"x":1537.597,"y":738.223,"kind":"prefWallWC","w":36,"d":54,"paths":[[[1538.53,725.92],[1536.87,726.6],[1535.09,726.83]],[[1535.09,749.62],[1536.87,749.85],[1538.53,750.53]],[[1574.75,738.22],[1574.37,741.11],[1573.24,743.8]],[[1573.24,743.8],[1571.11,746.69],[1568.42,749.07]],[[1568.42,749.07],[1565.2,750.98],[1561.7,752.33]],[[1561.7,752.33],[1557.47,753.25],[1553.15,753.56]],[[1553.15,749.46],[1548.78,748.57],[1545.21,746.17],[1542.8,742.6],[1541.92,738.22],[1542.8,733.85],[1545.21,730.28],[1548.78,727.87],[1553.15,726.99]],[[1560.55,748.39],[1556.89,749.19],[1553.15,749.46]],[[1568.42,727.38],[1571.11,729.76],[1573.24,732.65]],[[1573.24,732.65],[1574.37,735.34],[1574.75,738.22]],[[1541.92,723.97],[1538.53,725.92]],[[1553.15,742.54],[1552.97,742.5],[1552.84,742.37]],[[1552.84,742.37],[1552.57,741.84],[1552.38,741.28]],[[1552.38,741.28],[1552.25,740.64],[1552.16,740.0]],[[1552.16,740.0],[1552.09,739.11],[1552.06,738.22]],[[1552.06,738.22],[1552.09,737.33],[1552.16,736.44]],[[1552.16,736.44],[1552.25,735.8],[1552.38,735.17]],[[1552.38,735.17],[1552.57,734.61],[1552.84,734.08]],[[1552.84,734.08],[1552.97,733.95],[1553.15,733.9]],[[1541.92,723.97],[1547.51,723.2],[1553.15,722.89]],[[1569.7,741.73],[1568.08,743.92],[1566.05,745.72]],[[1570.65,738.22],[1570.4,740.04],[1569.7,741.73]],[[1559.9,740.01],[1559.9,738.22]],[[1559.9,740.01],[1559.56,740.88],[1558.73,741.3]],[[1558.73,735.15],[1559.56,735.57],[1559.9,736.44]],[[1559.9,736.44],[1559.9,738.22]],[[1561.7,724.12],[1565.2,725.47],[1568.42,727.38]],[[1566.05,745.72],[1563.41,747.28],[1560.55,748.39]],[[1552.6,741.92],[1558.73,741.3]],[[1552.6,734.52],[1558.73,735.15]],[[1553.15,726.99],[1556.89,727.26],[1560.55,728.06]],[[1560.55,728.06],[1563.41,729.16],[1566.05,730.73]],[[1566.05,730.73],[1568.08,732.53],[1569.7,734.72]],[[1569.7,734.72],[1570.4,736.41],[1570.65,738.22]],[[1553.15,722.89],[1557.47,723.2],[1561.7,724.12]],[[1541.92,752.47],[1538.53,750.53]],[[1553.15,753.56],[1547.51,753.25],[1541.92,752.47]],[[1529.22,726.34],[1529.22,750.1]],[[1516.0,726.34],[1516.0,750.1]],[[1528.53,726.34],[1528.53,750.1]],[[1530.43,727.21],[1530.43,749.24]],[[1531.98,747.51],[1531.51,749.25],[1530.23,750.52]],[[1525.76,722.89],[1528.2,723.9],[1529.22,726.34]],[[1525.07,722.89],[1527.51,723.9],[1528.53,726.34]],[[1526.11,722.89],[1519.45,722.89]],[[1526.11,722.89],[1529.16,724.15],[1530.43,727.21]],[[1516.0,726.34],[1517.01,723.9],[1519.45,722.89]],[[1531.98,728.94],[1531.98,747.51]],[[1530.23,725.93],[1531.51,727.2],[1531.98,728.94]],[[1531.27,726.83],[1535.09,726.83]],[[1526.11,753.56],[1519.45,753.56]],[[1530.43,749.24],[1530.1,750.89],[1529.16,752.29],[1527.76,753.23],[1526.11,753.56]],[[1531.27,749.62],[1535.09,749.62]],[[1529.22,750.1],[1528.95,751.43],[1528.2,752.55],[1527.08,753.3],[1525.76,753.56]],[[1519.45,753.56],[1517.01,752.55],[1516.0,750.1]],[[1528.53,750.1],[1528.26,751.43],[1527.51,752.55],[1526.39,753.3],[1525.07,753.56]],[[1521.53,715.71],[1521.26,715.61],[1521.01,715.47]],[[1521.01,715.47],[1521.01,715.15]],[[1523.3,715.34],[1523.3,715.47]],[[1523.3,715.47],[1523.04,715.61],[1522.77,715.71]],[[1521.01,713.39],[1521.26,713.24],[1521.53,713.14]],[[1521.01,713.39],[1521.01,713.7]],[[1522.78,713.14],[1522.63,712.7],[1522.74,712.25]],[[1522.78,713.14],[1522.15,713.14]],[[1522.15,713.14],[1521.53,713.14]],[[1521.56,712.25],[1521.67,712.7],[1521.53,713.14]],[[1521.56,712.25],[1521.43,711.88],[1521.5,711.49],[1521.77,711.2],[1522.15,711.1]],[[1522.15,711.1],[1522.53,711.2],[1522.8,711.49],[1522.88,711.88],[1522.74,712.25]],[[1523.56,713.66],[1523.72,713.87],[1523.82,714.11]],[[1520.36,713.28],[1520.56,713.28]],[[1520.56,713.28],[1520.68,713.49]],[[1520.68,713.49],[1520.68,715.36]],[[1520.68,715.36],[1520.56,715.57]],[[1520.56,715.57],[1520.36,715.57]],[[1523.82,714.74],[1523.85,714.74]],[[1523.88,714.43],[1523.87,714.58],[1523.85,714.74]],[[1523.85,714.11],[1523.87,714.27],[1523.88,714.43]],[[1523.85,714.11],[1523.82,714.11]],[[1523.82,714.11],[1523.82,714.74]],[[1523.82,714.74],[1523.72,714.98],[1523.56,715.19]],[[1520.68,715.15],[1521.01,715.15]],[[1521.01,715.15],[1521.01,713.7]],[[1521.01,713.7],[1520.68,713.7]],[[1522.15,715.15],[1521.64,714.94],[1521.42,714.43],[1521.64,713.91],[1522.15,713.7]],[[1522.15,713.7],[1522.67,713.91],[1522.88,714.43],[1522.67,714.94],[1522.15,715.15]],[[1522.78,713.14],[1523.04,713.24],[1523.3,713.39]],[[1523.3,713.39],[1523.3,713.52]],[[1523.3,713.52],[1523.33,713.42],[1523.43,713.39],[1523.52,713.42],[1523.56,713.52]],[[1523.56,713.52],[1523.56,713.66]],[[1523.56,713.66],[1523.56,715.19]],[[1523.56,715.19],[1523.56,715.34]],[[1523.56,715.34],[1523.54,715.4],[1523.49,715.45],[1523.43,715.47],[1523.36,715.45],[1523.31,715.4],[1523.3,715.34]],[[1523.3,715.34],[1523.3,714.28]],[[1523.3,714.28],[1523.3,713.52]],[[1517.04,713.22],[1520.34,713.22]],[[1520.34,713.22],[1520.36,713.26],[1520.37,713.29]],[[1520.37,713.29],[1520.37,715.56]],[[1520.37,715.56],[1520.36,715.6],[1520.34,715.63]],[[1520.34,715.63],[1517.04,715.63]],[[1521.53,715.72],[1521.67,716.17],[1521.54,716.64]],[[1521.53,715.72],[1522.15,715.72]],[[1522.15,715.72],[1522.77,715.72]],[[1522.74,716.6],[1522.63,716.15],[1522.77,715.72]],[[1522.74,716.6],[1522.88,716.97],[1522.8,717.36],[1522.53,717.65],[1522.15,717.75]],[[1522.15,717.75],[1521.77,717.65],[1521.5,717.36],[1521.42,716.97],[1521.56,716.6]],[[1516.0,716.61],[1517.04,716.61]],[[1517.04,716.61],[1517.04,712.24]],[[1517.04,712.24],[1516.0,712.24]],[[1516.0,712.24],[1516.0,716.61]],[[1518.69,715.63],[1518.3,716.33],[1518.09,717.05],[1518.97,718.54],[1520.3,720.03],[1520.54,721.43],[1520.3,722.89]],[[1533.28,738.22],[1534.54,741.28],[1537.6,742.54],[1540.65,741.28],[1541.92,738.22],[1540.65,735.17],[1537.6,733.9],[1534.54,735.17],[1533.28,738.22]]]},"f510A1C3":{"angle":0,"fx":1534.5,"fy":642.5,"mirror":false,"x":1536.111,"y":646.782,"kind":"prefPedestal","w":45,"d":39,"paths":[[[1525.18,649.81],[1525.46,652.11],[1525.88,654.37]],[[1525.88,654.37],[1526.75,657.88],[1528.02,661.25]],[[1528.02,661.25],[1529.63,663.61],[1531.7,665.58]],[[1531.7,665.58],[1533.34,666.47],[1535.18,666.77]],[[1535.18,666.77],[1537.72,666.77]],[[1537.72,666.77],[1540.24,666.47],[1542.61,665.58]],[[1542.61,665.58],[1544.68,663.61],[1546.29,661.25]],[[1546.29,661.25],[1547.56,657.88],[1548.42,654.37]],[[1548.42,654.37],[1549.05,650.6],[1549.26,646.78]],[[1549.26,646.78],[1549.05,642.96],[1548.42,639.19]],[[1548.42,639.19],[1547.56,635.69],[1546.29,632.31]],[[1546.29,632.31],[1544.68,629.95],[1542.61,627.98]],[[1542.61,627.98],[1540.24,627.09],[1537.72,626.79]],[[1537.72,626.79],[1535.18,626.79]],[[1535.18,626.79],[1533.34,627.1],[1531.7,627.98]],[[1531.7,627.98],[1529.63,629.95],[1528.02,632.31]],[[1528.02,632.31],[1526.75,635.69],[1525.88,639.19]],[[1525.88,639.19],[1525.45,641.52],[1525.17,643.87]],[[1529.07,663.45],[1526.15,669.84]],[[1528.7,662.83],[1520.91,666.88]],[[1528.2,662.05],[1519.08,662.05]],[[1523.39,642.68],[1524.54,641.08],[1524.48,639.11],[1523.23,637.58],[1521.32,637.12],[1519.51,637.92],[1518.57,639.65],[1518.86,641.6],[1520.28,642.97]],[[1520.28,650.59],[1518.86,651.97],[1518.57,653.91],[1519.51,655.64],[1521.32,656.44],[1523.23,655.98],[1524.48,654.45],[1524.54,652.48],[1523.39,650.88]],[[1522.36,644.62],[1521.06,645.37],[1520.54,646.78],[1521.06,648.2],[1522.36,648.95]],[[1530.83,648.1],[1526.59,648.4],[1525.3,648.58],[1524.06,648.96],[1522.58,649.02],[1521.36,648.18],[1520.89,646.78],[1521.36,645.38],[1522.58,644.54],[1524.06,644.61],[1525.3,644.98],[1526.59,645.17],[1530.83,645.46],[1531.76,645.85],[1532.14,646.78],[1531.76,647.71],[1530.83,648.1]],[[1524.35,648.85],[1523.64,650.17],[1523.23,651.61],[1522.91,653.37],[1522.53,654.31],[1521.6,654.69],[1520.66,654.31],[1520.28,653.37],[1520.28,640.19],[1520.66,639.26],[1521.6,638.87],[1522.53,639.26],[1522.91,640.19],[1523.23,641.96],[1523.64,643.4],[1524.35,644.71]],[[1529.86,647.75],[1530.54,647.47],[1530.83,646.78],[1530.54,646.1],[1529.86,645.81],[1524.12,645.41],[1523.76,645.46],[1523.46,645.65],[1523.25,645.94],[1523.18,646.29],[1523.18,647.27],[1523.25,647.62],[1523.46,647.92],[1523.76,648.1],[1524.12,648.15],[1529.86,647.75]],[[1524.16,644.65],[1522.86,644.73],[1521.83,645.54],[1521.44,646.78],[1521.83,648.03],[1522.86,648.83],[1524.16,648.92]],[[1529.86,647.75],[1529.86,645.81]],[[1525.13,645.48],[1525.0,645.5],[1524.9,645.57],[1524.83,645.69],[1524.83,645.82]],[[1524.96,646.78],[1524.91,646.3],[1524.83,645.82]],[[1524.83,647.75],[1524.91,647.27],[1524.96,646.78]],[[1524.83,647.75],[1524.83,647.88],[1524.9,647.99],[1525.0,648.06],[1525.13,648.08]],[[1552.06,655.19],[1552.75,651.01],[1552.99,646.78]],[[1552.99,646.78],[1552.75,642.55],[1552.06,638.38]],[[1552.06,638.38],[1551.05,634.39],[1549.57,630.54]],[[1549.57,630.54],[1547.52,627.54],[1544.89,625.03]],[[1544.89,625.03],[1541.43,623.56],[1537.71,623.06]],[[1537.71,623.06],[1516.0,624.29]],[[1516.0,624.29],[1516.0,669.27]],[[1516.0,669.27],[1537.71,670.5]],[[1537.71,670.5],[1541.43,670.01],[1544.89,668.54]],[[1544.89,668.54],[1547.52,666.03],[1549.57,663.02]],[[1549.57,663.02],[1551.05,659.18],[1552.06,655.19]],[[1526.24,623.71],[1523.84,624.39],[1521.81,625.73],[1520.27,627.62],[1519.34,629.94]],[[1519.34,629.94],[1518.32,638.33],[1517.98,646.78]],[[1517.98,646.78],[1518.32,655.23],[1519.34,663.62]],[[1519.34,663.62],[1520.27,665.94],[1521.81,667.83],[1523.84,669.17],[1526.24,669.85]],[[1539.61,646.78],[1538.58,649.25],[1536.11,650.28],[1533.64,649.25],[1532.62,646.78],[1533.64,644.31],[1536.11,643.29],[1538.58,644.31],[1539.61,646.78]],[[1529.07,630.11],[1526.15,623.73]],[[1528.7,630.73],[1520.91,626.69]],[[1528.2,631.52],[1519.08,631.52]]]},"f510A1C4":{"angle":0,"fx":1556,"fy":848.5,"mirror":false,"x":1531.71,"y":872.315,"kind":"shower","w":80,"d":80,"paths":[[[1522.7,879.6],[1522.76,817.39]],[[1589.36,879.67],[1589.42,817.46]],[[1587.2,815.23],[1524.99,815.17]],[[1522.76,817.39],[1523.42,815.82],[1524.99,815.17]],[[1587.2,815.23],[1588.77,815.88],[1589.42,817.46]],[[1524.92,881.83],[1523.35,881.18],[1522.7,879.6]],[[1547.75,881.85],[1524.92,881.83]],[[1589.36,879.67],[1589.19,880.52],[1588.71,881.24],[1587.99,881.72],[1587.13,881.89]],[[1587.13,881.89],[1564.3,881.87]],[[1547.83,884.07],[1547.7,882.56],[1547.89,881.07]],[[1555.86,882.71],[1554.96,881.71]],[[1545.93,887.7],[1547.55,886.1]],[[1552.3,887.7],[1550.68,886.1]],[[1549.11,888.53],[1552.34,888.53]],[[1552.32,887.75],[1549.11,887.74]],[[1552.3,887.7],[1552.33,887.75],[1552.34,887.8]],[[1552.34,887.8],[1552.34,888.53]],[[1549.11,888.53],[1545.89,888.52]],[[1545.9,887.74],[1549.11,887.74]],[[1545.89,887.8],[1545.9,887.74],[1545.93,887.7]],[[1545.89,887.8],[1545.89,888.52]],[[1554.0,883.24],[1550.83,883.52]],[[1556.02,886.55],[1554.98,886.12],[1554.55,885.08],[1554.98,884.04],[1556.03,883.61]],[[1554.0,883.15],[1556.03,883.15]],[[1554.0,883.24],[1554.0,883.15]],[[1554.55,885.15],[1554.46,883.15]],[[1556.02,886.46],[1555.05,886.06],[1554.64,885.08],[1555.05,884.1],[1556.03,883.7]],[[1556.03,882.79],[1555.93,882.77],[1555.86,882.71]],[[1549.11,886.04],[1547.69,886.04]],[[1547.91,886.04],[1547.69,886.04]],[[1547.55,886.1],[1547.61,886.05],[1547.69,886.04]],[[1549.11,886.04],[1550.54,886.04]],[[1550.32,886.04],[1550.54,886.04]],[[1550.54,886.04],[1550.62,886.06],[1550.68,886.1]],[[1550.41,883.98],[1550.53,883.67],[1550.83,883.52]],[[1547.91,886.04],[1547.91,885.71]],[[1550.32,886.04],[1550.32,885.71]],[[1550.41,884.07],[1547.83,884.07]],[[1549.12,884.14],[1547.76,884.14]],[[1549.11,885.71],[1547.76,885.71]],[[1548.18,884.34],[1548.6,884.34]],[[1548.17,885.51],[1548.6,885.51]],[[1548.17,885.51],[1548.07,885.62],[1547.93,885.67],[1547.78,885.64],[1547.66,885.54]],[[1547.76,885.71],[1547.64,885.51]],[[1547.64,884.34],[1547.75,884.22],[1547.91,884.18],[1548.06,884.22],[1548.18,884.34]],[[1547.76,884.14],[1547.64,884.34]],[[1547.66,885.54],[1547.66,884.31]],[[1547.64,885.51],[1547.64,884.34]],[[1548.17,884.14],[1548.17,884.07]],[[1548.17,885.51],[1548.18,884.34]],[[1550.57,885.54],[1550.45,885.64],[1550.3,885.67],[1550.16,885.62],[1550.06,885.51]],[[1549.63,885.51],[1549.38,885.63],[1549.11,885.67]],[[1550.47,885.71],[1550.59,885.51]],[[1549.11,885.67],[1548.85,885.63],[1548.6,885.51]],[[1549.11,885.71],[1550.47,885.71]],[[1550.06,885.51],[1549.63,885.51]],[[1550.06,884.34],[1549.63,884.34]],[[1549.12,884.14],[1550.48,884.14]],[[1549.63,885.51],[1549.63,884.34]],[[1549.12,884.18],[1549.38,884.22],[1549.63,884.34]],[[1550.41,884.07],[1550.41,883.98]],[[1550.48,884.14],[1550.59,884.34]],[[1550.59,885.51],[1550.59,884.34]],[[1550.06,884.14],[1550.06,884.07]],[[1550.06,885.51],[1550.06,884.34]],[[1550.06,884.34],[1550.17,884.23],[1550.32,884.18],[1550.48,884.23],[1550.59,884.34]],[[1550.57,885.54],[1550.57,884.31]],[[1548.6,884.34],[1548.85,884.22],[1549.12,884.18]],[[1548.6,885.51],[1548.6,884.34]],[[1548.48,876.86],[1548.67,877.32],[1549.12,877.51],[1549.58,877.32],[1549.77,876.86],[1549.58,876.41],[1549.12,876.22],[1548.67,876.41],[1548.48,876.86]],[[1546.18,876.86],[1546.27,876.53],[1546.51,876.29],[1546.85,876.22],[1547.17,876.32]],[[1547.98,876.31],[1547.98,877.42]],[[1554.12,879.35],[1554.6,875.74]],[[1551.08,876.32],[1551.4,876.22],[1551.73,876.3],[1551.98,876.54],[1552.07,876.87]],[[1550.26,876.31],[1550.26,877.42]],[[1550.95,881.43],[1550.75,881.47],[1550.55,881.41],[1550.4,881.26],[1550.32,881.07]],[[1550.26,877.42],[1550.67,877.29],[1551.08,877.41]],[[1553.21,880.52],[1550.95,881.43]],[[1552.07,876.87],[1551.98,877.2],[1551.73,877.43],[1551.4,877.51],[1551.08,877.41]],[[1554.12,879.35],[1553.82,880.06],[1553.21,880.52]],[[1555.81,877.35],[1555.4,878.74],[1554.79,880.05]],[[1554.96,881.71],[1554.61,880.91],[1554.79,880.05]],[[1555.81,877.35],[1555.89,877.22],[1556.03,877.17]],[[1548.2,877.88],[1549.12,877.88]],[[1549.12,878.4],[1548.32,878.4]],[[1548.2,877.88],[1548.08,877.65],[1547.98,877.42]],[[1548.48,877.88],[1548.48,878.4]],[[1548.09,878.6],[1548.17,878.46],[1548.32,878.4]],[[1548.09,878.6],[1547.83,880.38]],[[1547.83,880.84],[1547.83,880.38]],[[1547.17,877.4],[1546.84,877.51],[1546.51,877.43],[1546.27,877.19],[1546.18,876.86]],[[1547.17,877.4],[1547.58,877.29],[1547.98,877.42]],[[1549.12,878.4],[1549.93,878.4]],[[1550.04,877.88],[1549.12,877.88]],[[1550.26,877.42],[1550.17,877.66],[1550.04,877.88]],[[1549.77,877.88],[1549.77,878.4]],[[1549.93,878.4],[1550.08,878.46],[1550.15,878.6]],[[1550.15,878.6],[1550.41,880.38]],[[1550.41,880.84],[1550.41,880.38]],[[1547.83,881.03],[1549.12,881.03]],[[1547.83,880.84],[1549.12,880.84]],[[1547.83,881.03],[1547.81,880.93],[1547.83,880.84]],[[1549.12,881.03],[1550.41,881.03]],[[1549.12,880.84],[1550.41,880.84]],[[1550.41,880.84],[1550.43,880.94],[1550.41,881.03]],[[1550.41,880.38],[1547.83,880.38]],[[1551.08,876.32],[1550.67,876.44],[1550.26,876.31]],[[1554.6,875.74],[1555.11,874.91],[1556.04,874.59]],[[1547.98,876.31],[1548.08,876.07],[1548.2,875.85]],[[1547.98,876.31],[1547.58,876.44],[1547.17,876.32]],[[1550.05,875.85],[1550.17,876.07],[1550.26,876.31]],[[1549.87,875.62],[1548.38,875.62]],[[1548.32,875.85],[1549.93,875.85]],[[1548.5,875.57],[1548.44,875.61],[1548.38,875.62]],[[1548.5,875.57],[1548.79,875.4],[1549.13,875.34]],[[1548.2,875.85],[1548.32,875.85]],[[1548.32,875.85],[1548.24,875.82],[1548.2,875.73],[1548.24,875.65],[1548.32,875.62]],[[1548.38,875.62],[1548.32,875.62]],[[1549.13,875.34],[1549.46,875.4],[1549.75,875.58]],[[1549.87,875.62],[1549.81,875.61],[1549.75,875.58]],[[1549.93,875.62],[1549.99,875.64],[1550.03,875.68],[1550.05,875.74],[1550.03,875.79],[1549.99,875.84],[1549.93,875.85]],[[1550.05,875.85],[1549.93,875.85]],[[1549.87,875.62],[1549.93,875.62]],[[1564.17,881.09],[1564.35,882.58],[1564.23,884.08]],[[1556.2,882.71],[1557.09,881.71]],[[1566.12,887.72],[1564.5,886.12]],[[1559.75,887.71],[1561.37,886.11]],[[1562.93,888.54],[1559.71,888.54]],[[1559.72,887.75],[1562.93,887.76]],[[1559.71,887.81],[1559.72,887.76],[1559.75,887.71]],[[1559.71,887.81],[1559.71,888.54]],[[1562.93,888.54],[1566.16,888.54]],[[1566.15,887.76],[1562.93,887.76]],[[1566.12,887.72],[1566.15,887.76],[1566.16,887.82]],[[1566.16,887.82],[1566.16,888.54]],[[1558.05,883.25],[1561.23,883.53]],[[1556.03,883.61],[1556.76,883.8],[1557.3,884.34],[1557.5,885.08],[1557.3,885.82],[1556.76,886.36],[1556.02,886.55]],[[1558.05,883.16],[1556.03,883.15]],[[1558.05,883.25],[1558.05,883.16]],[[1557.5,885.15],[1557.59,883.16]],[[1556.03,883.7],[1556.72,883.88],[1557.22,884.39],[1557.41,885.08],[1557.22,885.77],[1556.72,886.28],[1556.02,886.46]],[[1556.2,882.71],[1556.12,882.77],[1556.03,882.79]],[[1562.93,886.05],[1564.36,886.05]],[[1564.14,886.05],[1564.36,886.05]],[[1564.36,886.05],[1564.44,886.07],[1564.5,886.12]],[[1562.93,886.05],[1561.51,886.05]],[[1561.73,886.05],[1561.51,886.05]],[[1561.37,886.11],[1561.43,886.07],[1561.51,886.05]],[[1561.23,883.53],[1561.53,883.68],[1561.65,883.99]],[[1564.14,886.05],[1564.14,885.72]],[[1561.73,886.05],[1561.73,885.72]],[[1561.65,884.08],[1564.23,884.08]],[[1562.94,884.16],[1564.3,884.16]],[[1562.94,885.72],[1564.29,885.72]],[[1563.88,884.36],[1563.45,884.36]],[[1563.88,885.52],[1563.45,885.52]],[[1564.39,885.56],[1564.27,885.65],[1564.12,885.68],[1563.98,885.64],[1563.88,885.52]],[[1564.29,885.72],[1564.41,885.52]],[[1563.88,884.36],[1563.99,884.24],[1564.14,884.2],[1564.3,884.24],[1564.41,884.36]],[[1564.3,884.16],[1564.41,884.36]],[[1564.39,885.56],[1564.39,884.32]],[[1564.41,885.52],[1564.41,884.36]],[[1563.88,884.16],[1563.88,884.08]],[[1563.88,885.52],[1563.88,884.36]],[[1561.99,885.52],[1561.89,885.63],[1561.75,885.68],[1561.6,885.65],[1561.48,885.55]],[[1562.94,885.68],[1562.67,885.64],[1562.42,885.52]],[[1561.58,885.72],[1561.46,885.52]],[[1563.45,885.52],[1563.2,885.64],[1562.94,885.68]],[[1562.94,885.72],[1561.58,885.72]],[[1561.99,885.52],[1562.42,885.52]],[[1562.0,884.35],[1562.42,884.35]],[[1562.94,884.16],[1561.58,884.15]],[[1562.42,885.52],[1562.42,884.35]],[[1562.42,884.35],[1562.67,884.24],[1562.94,884.2]],[[1561.65,884.08],[1561.65,883.99]],[[1561.58,884.15],[1561.46,884.35]],[[1561.46,885.52],[1561.46,884.35]],[[1561.99,884.15],[1561.99,884.08]],[[1561.99,885.52],[1562.0,884.35]],[[1561.46,884.35],[1561.57,884.24],[1561.73,884.19],[1561.88,884.24],[1562.0,884.35]],[[1561.48,885.55],[1561.48,884.32]],[[1562.94,884.2],[1563.21,884.24],[1563.45,884.36]],[[1563.45,885.52],[1563.45,884.36]],[[1562.3,876.88],[1562.49,877.33],[1562.94,877.52],[1563.4,877.33],[1563.59,876.88],[1563.4,876.42],[1562.94,876.23],[1562.49,876.42],[1562.3,876.88]],[[1564.9,876.34],[1565.22,876.23],[1565.55,876.31],[1565.8,876.55],[1565.89,876.88]],[[1564.08,876.33],[1564.08,877.43]],[[1557.95,879.36],[1557.47,875.74]],[[1560.0,876.87],[1560.09,876.55],[1560.33,876.31],[1560.67,876.23],[1560.99,876.33]],[[1561.8,876.32],[1561.8,877.43]],[[1561.74,881.08],[1561.66,881.28],[1561.51,881.42],[1561.31,881.48],[1561.11,881.44]],[[1560.99,877.42],[1561.4,877.3],[1561.8,877.43]],[[1558.85,880.53],[1561.11,881.44]],[[1560.99,877.42],[1560.67,877.52],[1560.33,877.44],[1560.09,877.2],[1560.0,876.87]],[[1558.85,880.53],[1558.24,880.07],[1557.95,879.36]],[[1557.27,880.05],[1556.66,878.74],[1556.26,877.35]],[[1557.27,880.05],[1557.45,880.91],[1557.09,881.71]],[[1556.03,877.17],[1556.18,877.22],[1556.26,877.35]],[[1563.86,877.89],[1562.94,877.89]],[[1562.94,878.42],[1563.75,878.42]],[[1564.08,877.43],[1563.99,877.67],[1563.86,877.89]],[[1563.59,877.89],[1563.59,878.42]],[[1563.75,878.42],[1563.9,878.47],[1563.97,878.61]],[[1563.97,878.61],[1564.23,880.4]],[[1564.23,880.86],[1564.23,880.4]],[[1565.89,876.88],[1565.8,877.21],[1565.55,877.45],[1565.22,877.52],[1564.9,877.42]],[[1564.08,877.43],[1564.49,877.3],[1564.9,877.42]],[[1562.94,878.42],[1562.14,878.41]],[[1562.02,877.89],[1562.94,877.89]],[[1562.02,877.89],[1561.9,877.67],[1561.8,877.43]],[[1562.3,877.89],[1562.3,878.42]],[[1561.91,878.61],[1561.99,878.47],[1562.14,878.41]],[[1561.91,878.61],[1561.65,880.4]],[[1561.65,880.86],[1561.65,880.4]],[[1564.23,881.04],[1562.94,881.04]],[[1564.23,880.86],[1562.94,880.86]],[[1564.23,880.86],[1564.25,880.95],[1564.23,881.04]],[[1562.94,881.04],[1561.65,881.04]],[[1562.94,880.86],[1561.65,880.86]],[[1561.65,881.04],[1561.63,880.95],[1561.65,880.86]],[[1561.65,880.4],[1564.23,880.4]],[[1561.8,876.32],[1561.4,876.45],[1560.99,876.33]],[[1556.04,874.59],[1556.96,874.91],[1557.47,875.74]],[[1563.87,875.86],[1563.99,876.09],[1564.08,876.33]],[[1564.9,876.34],[1564.49,876.45],[1564.08,876.33]],[[1561.8,876.32],[1561.9,876.09],[1562.02,875.86]],[[1562.2,875.63],[1563.69,875.63]],[[1563.75,875.86],[1562.14,875.86]],[[1563.69,875.63],[1563.63,875.62],[1563.57,875.59]],[[1562.95,875.36],[1563.28,875.42],[1563.57,875.59]],[[1563.87,875.86],[1563.75,875.86]],[[1563.75,875.63],[1563.81,875.65],[1563.85,875.69],[1563.87,875.75],[1563.85,875.81],[1563.81,875.85],[1563.75,875.86]],[[1563.69,875.63],[1563.75,875.63]],[[1562.32,875.59],[1562.61,875.42],[1562.95,875.36]],[[1562.32,875.59],[1562.26,875.62],[1562.2,875.63]],[[1562.14,875.86],[1562.06,875.83],[1562.02,875.75],[1562.06,875.67],[1562.14,875.63]],[[1562.02,875.86],[1562.14,875.86]],[[1562.2,875.63],[1562.14,875.63]],[[1527.46,872.32],[1528.7,875.32],[1531.71,876.57],[1534.72,875.32],[1535.96,872.32],[1534.72,869.31],[1531.71,868.06],[1528.7,869.31],[1527.46,872.32]],[[1531.71,868.06],[1531.73,855.56]],[[1534.72,869.31],[1543.57,860.48]],[[1535.96,872.32],[1548.46,872.33]],[[1516.02,888.49],[1596.02,888.57],[1596.1,808.57],[1516.1,808.49],[1516.02,888.49]]]},"f510A1C7":{"angle":270,"fx":1474.125,"fy":732.25,"mirror":false,"x":1484.397,"y":738.223,"kind":"prefWallWC","w":36,"d":54,"paths":[[[1483.47,725.92],[1485.12,726.6],[1486.9,726.83]],[[1486.9,749.62],[1485.12,749.85],[1483.47,750.53]],[[1447.25,738.22],[1447.63,741.11],[1448.75,743.8]],[[1448.75,743.8],[1450.88,746.69],[1453.57,749.07]],[[1453.57,749.07],[1456.8,750.98],[1460.29,752.33]],[[1460.29,752.33],[1464.52,753.25],[1468.85,753.56]],[[1468.85,749.46],[1473.22,748.57],[1476.79,746.17],[1479.19,742.6],[1480.08,738.22],[1479.19,733.85],[1476.79,730.28],[1473.22,727.87],[1468.85,726.99]],[[1461.45,748.39],[1465.11,749.19],[1468.85,749.46]],[[1453.57,727.38],[1450.88,729.76],[1448.75,732.65]],[[1448.75,732.65],[1447.63,735.34],[1447.25,738.22]],[[1480.08,723.97],[1483.47,725.92]],[[1468.85,742.54],[1469.02,742.5],[1469.16,742.37]],[[1469.16,742.37],[1469.43,741.84],[1469.61,741.28]],[[1469.61,741.28],[1469.75,740.64],[1469.84,740.0]],[[1469.84,740.0],[1469.91,739.11],[1469.93,738.22]],[[1469.93,738.22],[1469.91,737.33],[1469.84,736.44]],[[1469.84,736.44],[1469.75,735.8],[1469.61,735.17]],[[1469.61,735.17],[1469.43,734.61],[1469.16,734.08]],[[1469.16,734.08],[1469.02,733.95],[1468.85,733.9]],[[1480.08,723.97],[1474.48,723.2],[1468.85,722.89]],[[1452.3,741.73],[1453.91,743.92],[1455.95,745.72]],[[1451.35,738.22],[1451.59,740.04],[1452.3,741.73]],[[1462.1,740.01],[1462.1,738.22]],[[1462.1,740.01],[1462.43,740.88],[1463.26,741.3]],[[1463.26,735.15],[1462.43,735.57],[1462.1,736.44]],[[1462.1,736.44],[1462.1,738.22]],[[1460.29,724.12],[1456.8,725.47],[1453.57,727.38]],[[1455.95,745.72],[1458.59,747.28],[1461.45,748.39]],[[1469.39,741.92],[1463.26,741.3]],[[1469.39,734.52],[1463.26,735.15]],[[1468.85,726.99],[1465.11,727.26],[1461.45,728.06]],[[1461.45,728.06],[1458.59,729.16],[1455.95,730.73]],[[1455.95,730.73],[1453.91,732.53],[1452.3,734.72]],[[1452.3,734.72],[1451.59,736.41],[1451.35,738.22]],[[1468.85,722.89],[1464.52,723.2],[1460.29,724.12]],[[1480.08,752.47],[1483.47,750.53]],[[1468.85,753.56],[1474.48,753.25],[1480.08,752.47]],[[1492.78,726.34],[1492.78,750.1]],[[1506.0,726.34],[1506.0,750.1]],[[1493.47,726.34],[1493.47,750.1]],[[1491.57,727.21],[1491.57,749.24]],[[1490.01,747.51],[1490.48,749.25],[1491.76,750.52]],[[1496.23,722.89],[1493.79,723.9],[1492.78,726.34]],[[1496.93,722.89],[1494.48,723.9],[1493.47,726.34]],[[1495.89,722.89],[1502.54,722.89]],[[1495.89,722.89],[1492.83,724.15],[1491.57,727.21]],[[1506.0,726.34],[1504.98,723.9],[1502.54,722.89]],[[1490.01,728.94],[1490.01,747.51]],[[1491.76,725.93],[1490.48,727.2],[1490.01,728.94]],[[1490.73,726.83],[1486.9,726.83]],[[1495.89,753.56],[1502.54,753.56]],[[1491.57,749.24],[1491.9,750.89],[1492.83,752.29],[1494.24,753.23],[1495.89,753.56]],[[1490.73,749.62],[1486.9,749.62]],[[1492.78,750.1],[1493.04,751.43],[1493.79,752.55],[1494.91,753.3],[1496.23,753.56]],[[1502.54,753.56],[1504.98,752.55],[1506.0,750.1]],[[1493.47,750.1],[1493.73,751.43],[1494.48,752.55],[1495.6,753.3],[1496.93,753.56]],[[1500.47,715.71],[1500.73,715.61],[1500.99,715.47]],[[1500.99,715.47],[1500.99,715.15]],[[1498.7,715.34],[1498.7,715.47]],[[1498.7,715.47],[1498.95,715.61],[1499.22,715.71]],[[1500.99,713.39],[1500.73,713.24],[1500.47,713.14]],[[1500.99,713.39],[1500.99,713.7]],[[1499.22,713.14],[1499.36,712.7],[1499.25,712.25]],[[1499.22,713.14],[1499.84,713.14]],[[1499.84,713.14],[1500.47,713.14]],[[1500.43,712.25],[1500.32,712.7],[1500.47,713.14]],[[1500.43,712.25],[1500.57,711.88],[1500.49,711.49],[1500.22,711.2],[1499.84,711.1]],[[1499.84,711.1],[1499.46,711.2],[1499.19,711.49],[1499.12,711.88],[1499.25,712.25]],[[1498.44,713.66],[1498.28,713.87],[1498.17,714.11]],[[1501.63,713.28],[1501.43,713.28]],[[1501.43,713.28],[1501.31,713.49]],[[1501.31,713.49],[1501.31,715.36]],[[1501.31,715.36],[1501.43,715.57]],[[1501.43,715.57],[1501.63,715.57]],[[1498.17,714.74],[1498.14,714.74]],[[1498.12,714.43],[1498.12,714.58],[1498.14,714.74]],[[1498.14,714.11],[1498.12,714.27],[1498.12,714.43]],[[1498.14,714.11],[1498.17,714.11]],[[1498.17,714.11],[1498.17,714.74]],[[1498.17,714.74],[1498.28,714.98],[1498.44,715.19]],[[1501.31,715.15],[1500.99,715.15]],[[1500.99,715.15],[1500.99,713.7]],[[1500.99,713.7],[1501.31,713.7]],[[1499.84,715.15],[1500.36,714.94],[1500.57,714.43],[1500.36,713.91],[1499.84,713.7]],[[1499.84,713.7],[1499.33,713.91],[1499.12,714.43],[1499.33,714.94],[1499.84,715.15]],[[1499.22,713.14],[1498.95,713.24],[1498.7,713.39]],[[1498.7,713.39],[1498.7,713.52]],[[1498.7,713.52],[1498.66,713.42],[1498.57,713.39],[1498.48,713.42],[1498.44,713.52]],[[1498.44,713.52],[1498.44,713.66]],[[1498.44,713.66],[1498.44,715.19]],[[1498.44,715.19],[1498.44,715.34]],[[1498.44,715.34],[1498.46,715.4],[1498.5,715.45],[1498.57,715.47],[1498.63,715.45],[1498.68,715.4],[1498.7,715.34]],[[1498.7,715.34],[1498.7,714.28]],[[1498.7,714.28],[1498.7,713.52]],[[1504.96,713.22],[1501.65,713.22]],[[1501.65,713.22],[1501.64,713.26],[1501.63,713.29]],[[1501.63,713.29],[1501.63,715.56]],[[1501.63,715.56],[1501.64,715.6],[1501.65,715.63]],[[1501.65,715.63],[1504.96,715.63]],[[1500.47,715.72],[1500.32,716.17],[1500.46,716.64]],[[1500.47,715.72],[1499.84,715.72]],[[1499.84,715.72],[1499.22,715.72]],[[1499.25,716.6],[1499.36,716.15],[1499.22,715.72]],[[1499.25,716.6],[1499.12,716.97],[1499.2,717.36],[1499.46,717.65],[1499.84,717.75]],[[1499.84,717.75],[1500.22,717.65],[1500.49,717.36],[1500.57,716.97],[1500.43,716.6]],[[1506.0,716.61],[1504.96,716.61]],[[1504.96,716.61],[1504.96,712.24]],[[1504.96,712.24],[1506.0,712.24]],[[1506.0,712.24],[1506.0,716.61]],[[1503.31,715.63],[1503.7,716.33],[1503.9,717.05],[1503.02,718.54],[1501.69,720.03],[1501.45,721.43],[1501.69,722.89]],[[1488.72,738.22],[1487.45,741.28],[1484.4,742.54],[1481.34,741.28],[1480.08,738.22],[1481.34,735.17],[1484.4,733.9],[1487.45,735.17],[1488.72,738.22]]]},"f510A1C8":{"angle":0,"fx":1487.5,"fy":642.5,"mirror":false,"x":1485.883,"y":646.782,"kind":"prefPedestal","w":45,"d":39,"paths":[[[1496.81,649.81],[1496.54,652.11],[1496.11,654.37]],[[1496.11,654.37],[1495.24,657.88],[1493.98,661.25]],[[1493.98,661.25],[1492.37,663.61],[1490.3,665.58]],[[1490.3,665.58],[1488.65,666.47],[1486.81,666.77]],[[1486.81,666.77],[1484.27,666.77]],[[1484.27,666.77],[1481.75,666.47],[1479.38,665.58]],[[1479.38,665.58],[1477.31,663.61],[1475.7,661.25]],[[1475.7,661.25],[1474.44,657.88],[1473.57,654.37]],[[1473.57,654.37],[1472.94,650.6],[1472.73,646.78]],[[1472.73,646.78],[1472.94,642.96],[1473.57,639.19]],[[1473.57,639.19],[1474.44,635.69],[1475.7,632.31]],[[1475.7,632.31],[1477.31,629.95],[1479.38,627.98]],[[1479.38,627.98],[1481.75,627.09],[1484.27,626.79]],[[1484.27,626.79],[1486.81,626.79]],[[1486.81,626.79],[1488.65,627.1],[1490.3,627.98]],[[1490.3,627.98],[1492.37,629.95],[1493.98,632.31]],[[1493.98,632.31],[1495.24,635.69],[1496.11,639.19]],[[1496.11,639.19],[1496.55,641.52],[1496.82,643.87]],[[1492.92,663.45],[1495.85,669.84]],[[1493.3,662.83],[1501.08,666.88]],[[1493.79,662.05],[1502.91,662.05]],[[1498.6,642.68],[1497.45,641.08],[1497.52,639.11],[1498.76,637.58],[1500.68,637.12],[1502.48,637.92],[1503.43,639.65],[1503.13,641.6],[1501.72,642.97]],[[1501.72,650.59],[1503.13,651.97],[1503.43,653.91],[1502.48,655.64],[1500.68,656.44],[1498.76,655.98],[1497.52,654.45],[1497.45,652.48],[1498.6,650.88]],[[1499.63,644.62],[1500.94,645.37],[1501.45,646.78],[1500.94,648.2],[1499.63,648.95]],[[1491.17,648.1],[1495.41,648.4],[1496.69,648.58],[1497.94,648.96],[1499.42,649.02],[1500.63,648.18],[1501.1,646.78],[1500.63,645.38],[1499.42,644.54],[1497.94,644.61],[1496.69,644.98],[1495.41,645.17],[1491.17,645.46],[1490.24,645.85],[1489.85,646.78],[1490.24,647.71],[1491.17,648.1]],[[1497.64,648.85],[1498.35,650.17],[1498.77,651.61],[1499.08,653.37],[1499.47,654.31],[1500.4,654.69],[1501.33,654.31],[1501.72,653.37],[1501.72,640.19],[1501.33,639.26],[1500.4,638.87],[1499.47,639.26],[1499.08,640.19],[1498.77,641.96],[1498.35,643.4],[1497.64,644.71]],[[1492.14,647.75],[1491.45,647.47],[1491.17,646.78],[1491.45,646.1],[1492.14,645.81],[1497.88,645.41],[1498.23,645.46],[1498.54,645.65],[1498.74,645.94],[1498.82,646.29],[1498.82,647.27],[1498.74,647.62],[1498.54,647.92],[1498.23,648.1],[1497.88,648.15],[1492.14,647.75]],[[1497.83,644.65],[1499.14,644.73],[1500.16,645.54],[1500.55,646.78],[1500.16,648.03],[1499.14,648.83],[1497.83,648.92]],[[1492.14,647.75],[1492.14,645.81]],[[1496.86,645.48],[1496.99,645.5],[1497.1,645.57],[1497.16,645.69],[1497.17,645.82]],[[1497.04,646.78],[1497.08,646.3],[1497.17,645.82]],[[1497.17,647.75],[1497.08,647.27],[1497.04,646.78]],[[1497.17,647.75],[1497.16,647.88],[1497.1,647.99],[1496.99,648.06],[1496.86,648.08]],[[1469.93,655.19],[1469.24,651.01],[1469.01,646.78]],[[1469.01,646.78],[1469.24,642.55],[1469.93,638.38]],[[1469.93,638.38],[1470.94,634.39],[1472.42,630.54]],[[1472.42,630.54],[1474.47,627.54],[1477.11,625.03]],[[1477.11,625.03],[1480.56,623.56],[1484.28,623.06]],[[1484.28,623.06],[1506.0,624.29]],[[1506.0,624.29],[1506.0,669.27]],[[1506.0,669.27],[1484.28,670.5]],[[1484.28,670.5],[1480.56,670.01],[1477.11,668.54]],[[1477.11,668.54],[1474.47,666.03],[1472.42,663.02]],[[1472.42,663.02],[1470.94,659.18],[1469.93,655.19]],[[1495.75,623.71],[1498.15,624.39],[1500.19,625.73],[1501.73,627.62],[1502.65,629.94]],[[1502.65,629.94],[1503.68,638.33],[1504.02,646.78]],[[1504.02,646.78],[1503.68,655.23],[1502.65,663.62]],[[1502.65,663.62],[1501.73,665.94],[1500.19,667.83],[1498.15,669.17],[1495.75,669.85]],[[1482.39,646.78],[1483.41,649.25],[1485.88,650.28],[1488.35,649.25],[1489.38,646.78],[1488.35,644.31],[1485.88,643.29],[1483.41,644.31],[1482.39,646.78]],[[1492.92,630.11],[1495.85,623.73]],[[1493.3,630.73],[1501.08,626.69]],[[1493.79,631.52],[1502.91,631.52]]]},"f510A1C9":{"angle":0,"fx":1466,"fy":848.5,"mirror":false,"x":1490.285,"y":872.315,"kind":"shower","w":80,"d":80,"paths":[[[1499.29,879.6],[1499.23,817.39]],[[1432.63,879.67],[1432.57,817.46]],[[1434.79,815.23],[1497.0,815.17]],[[1499.23,817.39],[1498.58,815.82],[1497.0,815.17]],[[1434.79,815.23],[1433.22,815.88],[1432.57,817.46]],[[1497.07,881.83],[1498.64,881.18],[1499.29,879.6]],[[1474.24,881.85],[1497.07,881.83]],[[1432.63,879.67],[1432.8,880.52],[1433.29,881.24],[1434.01,881.72],[1434.86,881.89]],[[1434.86,881.89],[1457.69,881.87]],[[1474.17,884.07],[1474.29,882.56],[1474.1,881.07]],[[1466.14,882.71],[1467.03,881.71]],[[1476.07,887.7],[1474.45,886.1]],[[1469.7,887.7],[1471.31,886.1]],[[1472.88,888.53],[1469.66,888.53]],[[1469.67,887.75],[1472.88,887.74]],[[1469.7,887.7],[1469.67,887.75],[1469.66,887.8]],[[1469.66,887.8],[1469.66,888.53]],[[1472.88,888.53],[1476.11,888.52]],[[1476.09,887.74],[1472.88,887.74]],[[1476.11,887.8],[1476.1,887.74],[1476.07,887.7]],[[1476.11,887.8],[1476.11,888.52]],[[1467.99,883.24],[1471.17,883.52]],[[1465.97,886.55],[1467.01,886.12],[1467.44,885.08],[1467.01,884.04],[1465.97,883.61]],[[1467.99,883.15],[1465.97,883.15]],[[1467.99,883.24],[1467.99,883.15]],[[1467.44,885.15],[1467.53,883.15]],[[1465.97,886.46],[1466.95,886.06],[1467.35,885.08],[1466.94,884.1],[1465.97,883.7]],[[1465.97,882.79],[1466.06,882.77],[1466.14,882.71]],[[1472.88,886.04],[1474.31,886.04]],[[1474.09,886.04],[1474.31,886.04]],[[1474.45,886.1],[1474.38,886.05],[1474.31,886.04]],[[1472.88,886.04],[1471.45,886.04]],[[1471.67,886.04],[1471.45,886.04]],[[1471.45,886.04],[1471.38,886.06],[1471.31,886.1]],[[1471.59,883.98],[1471.47,883.67],[1471.17,883.52]],[[1474.09,886.04],[1474.09,885.71]],[[1471.67,886.04],[1471.67,885.71]],[[1471.59,884.07],[1474.17,884.07]],[[1472.88,884.14],[1474.24,884.14]],[[1472.88,885.71],[1474.24,885.71]],[[1473.82,884.34],[1473.39,884.34]],[[1473.82,885.51],[1473.39,885.51]],[[1473.82,885.51],[1473.92,885.62],[1474.07,885.67],[1474.22,885.64],[1474.33,885.54]],[[1474.24,885.71],[1474.35,885.51]],[[1474.35,884.34],[1474.24,884.22],[1474.09,884.18],[1473.93,884.22],[1473.82,884.34]],[[1474.24,884.14],[1474.35,884.34]],[[1474.33,885.54],[1474.33,884.31]],[[1474.35,885.51],[1474.35,884.34]],[[1473.82,884.14],[1473.82,884.07]],[[1473.82,885.51],[1473.82,884.34]],[[1471.43,885.54],[1471.54,885.64],[1471.69,885.67],[1471.84,885.62],[1471.94,885.51]],[[1472.37,885.51],[1472.61,885.63],[1472.88,885.67]],[[1471.52,885.71],[1471.4,885.51]],[[1472.88,885.67],[1473.15,885.63],[1473.39,885.51]],[[1472.88,885.71],[1471.52,885.71]],[[1471.94,885.51],[1472.37,885.51]],[[1471.94,884.34],[1472.36,884.34]],[[1472.88,884.14],[1471.52,884.14]],[[1472.37,885.51],[1472.36,884.34]],[[1472.88,884.18],[1472.61,884.22],[1472.36,884.34]],[[1471.59,884.07],[1471.59,883.98]],[[1471.52,884.14],[1471.4,884.34]],[[1471.4,885.51],[1471.4,884.34]],[[1471.93,884.14],[1471.93,884.07]],[[1471.94,885.51],[1471.94,884.34]],[[1471.94,884.34],[1471.83,884.23],[1471.67,884.18],[1471.52,884.23],[1471.4,884.34]],[[1471.43,885.54],[1471.42,884.31]],[[1473.39,884.34],[1473.15,884.22],[1472.88,884.18]],[[1473.39,885.51],[1473.39,884.34]],[[1473.52,876.86],[1473.33,877.32],[1472.87,877.51],[1472.41,877.32],[1472.23,876.86],[1472.41,876.41],[1472.87,876.22],[1473.33,876.41],[1473.52,876.86]],[[1475.82,876.86],[1475.73,876.53],[1475.48,876.29],[1475.15,876.22],[1474.82,876.32]],[[1474.01,876.31],[1474.01,877.42]],[[1467.88,879.35],[1467.4,875.74]],[[1470.92,876.32],[1470.59,876.22],[1470.26,876.3],[1470.01,876.54],[1469.92,876.87]],[[1471.73,876.31],[1471.73,877.42]],[[1471.04,881.43],[1471.25,881.47],[1471.45,881.41],[1471.6,881.26],[1471.67,881.07]],[[1471.73,877.42],[1471.33,877.29],[1470.92,877.41]],[[1468.79,880.52],[1471.04,881.43]],[[1469.92,876.87],[1470.02,877.2],[1470.26,877.43],[1470.59,877.51],[1470.92,877.41]],[[1467.88,879.35],[1468.17,880.06],[1468.79,880.52]],[[1466.19,877.35],[1466.59,878.74],[1467.21,880.05]],[[1467.03,881.71],[1467.38,880.91],[1467.21,880.05]],[[1466.19,877.35],[1466.11,877.22],[1465.96,877.17]],[[1473.79,877.88],[1472.87,877.88]],[[1472.87,878.4],[1473.68,878.4]],[[1473.79,877.88],[1473.92,877.65],[1474.01,877.42]],[[1473.52,877.88],[1473.52,878.4]],[[1473.9,878.6],[1473.83,878.46],[1473.68,878.4]],[[1473.9,878.6],[1474.16,880.38]],[[1474.16,880.84],[1474.16,880.38]],[[1474.82,877.4],[1475.15,877.51],[1475.48,877.43],[1475.73,877.19],[1475.82,876.86]],[[1474.82,877.4],[1474.42,877.29],[1474.01,877.42]],[[1472.87,878.4],[1472.07,878.4]],[[1471.95,877.88],[1472.87,877.88]],[[1471.73,877.42],[1471.82,877.66],[1471.95,877.88]],[[1472.23,877.88],[1472.23,878.4]],[[1472.07,878.4],[1471.92,878.46],[1471.84,878.6]],[[1471.84,878.6],[1471.58,880.38]],[[1471.58,880.84],[1471.58,880.38]],[[1474.16,881.03],[1472.87,881.03]],[[1474.16,880.84],[1472.87,880.84]],[[1474.16,881.03],[1474.19,880.93],[1474.16,880.84]],[[1472.87,881.03],[1471.59,881.03]],[[1472.87,880.84],[1471.59,880.84]],[[1471.59,880.84],[1471.56,880.94],[1471.59,881.03]],[[1471.58,880.38],[1474.16,880.38]],[[1470.92,876.32],[1471.33,876.44],[1471.73,876.31]],[[1467.4,875.74],[1466.88,874.91],[1465.96,874.59]],[[1474.01,876.31],[1473.92,876.07],[1473.79,875.85]],[[1474.01,876.31],[1474.41,876.44],[1474.82,876.32]],[[1471.95,875.85],[1471.82,876.07],[1471.73,876.31]],[[1472.12,875.62],[1473.62,875.62]],[[1473.68,875.85],[1472.06,875.85]],[[1473.5,875.57],[1473.55,875.61],[1473.62,875.62]],[[1473.5,875.57],[1473.2,875.4],[1472.87,875.34]],[[1473.79,875.85],[1473.68,875.85]],[[1473.68,875.85],[1473.76,875.82],[1473.79,875.73],[1473.76,875.65],[1473.68,875.62]],[[1473.62,875.62],[1473.68,875.62]],[[1472.87,875.34],[1472.53,875.4],[1472.24,875.58]],[[1472.12,875.62],[1472.18,875.61],[1472.24,875.58]],[[1472.06,875.62],[1471.98,875.65],[1471.95,875.74],[1471.98,875.82],[1472.06,875.85]],[[1471.95,875.85],[1472.06,875.85]],[[1472.12,875.62],[1472.06,875.62]],[[1457.82,881.09],[1457.64,882.58],[1457.77,884.08]],[[1465.79,882.71],[1464.9,881.71]],[[1455.88,887.72],[1457.49,886.12]],[[1462.24,887.71],[1460.63,886.11]],[[1459.06,888.54],[1462.29,888.54]],[[1462.27,887.75],[1459.06,887.76]],[[1462.29,887.81],[1462.28,887.76],[1462.24,887.71]],[[1462.29,887.81],[1462.29,888.54]],[[1459.06,888.54],[1455.84,888.54]],[[1455.85,887.76],[1459.06,887.76]],[[1455.88,887.72],[1455.85,887.76],[1455.84,887.82]],[[1455.84,887.82],[1455.84,888.54]],[[1463.94,883.25],[1460.77,883.53]],[[1465.97,883.61],[1464.93,884.04],[1464.49,885.08],[1464.93,886.12],[1465.97,886.55]],[[1463.94,883.16],[1465.97,883.15]],[[1463.94,883.25],[1463.94,883.16]],[[1464.5,885.15],[1464.4,883.16]],[[1465.97,883.7],[1464.99,884.1],[1464.59,885.08],[1464.99,886.06],[1465.97,886.46]],[[1465.79,882.71],[1465.87,882.77],[1465.97,882.79]],[[1459.06,886.05],[1457.63,886.05]],[[1457.85,886.05],[1457.63,886.05]],[[1457.63,886.05],[1457.55,886.07],[1457.49,886.12]],[[1459.06,886.05],[1460.49,886.05]],[[1460.27,886.05],[1460.49,886.05]],[[1460.63,886.11],[1460.56,886.07],[1460.49,886.05]],[[1460.77,883.53],[1460.47,883.68],[1460.35,883.99]],[[1457.85,886.05],[1457.85,885.72]],[[1460.27,886.05],[1460.27,885.72]],[[1460.35,884.08],[1457.77,884.08]],[[1459.06,884.16],[1457.7,884.16]],[[1459.06,885.72],[1457.7,885.72]],[[1458.12,884.36],[1458.54,884.36]],[[1458.12,885.52],[1458.55,885.52]],[[1457.61,885.56],[1457.72,885.65],[1457.87,885.68],[1458.02,885.64],[1458.12,885.52]],[[1457.7,885.72],[1457.58,885.52]],[[1458.12,884.36],[1458.01,884.24],[1457.85,884.2],[1457.69,884.24],[1457.58,884.36]],[[1457.7,884.16],[1457.58,884.36]],[[1457.61,885.56],[1457.6,884.32]],[[1457.58,885.52],[1457.58,884.36]],[[1458.11,884.16],[1458.11,884.08]],[[1458.12,885.52],[1458.12,884.36]],[[1460.0,885.52],[1460.1,885.63],[1460.25,885.68],[1460.4,885.65],[1460.51,885.55]],[[1459.06,885.68],[1459.33,885.64],[1459.57,885.52]],[[1460.42,885.72],[1460.53,885.52]],[[1458.55,885.52],[1458.79,885.64],[1459.06,885.68]],[[1459.06,885.72],[1460.42,885.72]],[[1460.0,885.52],[1459.57,885.52]],[[1460.0,884.35],[1459.57,884.35]],[[1459.06,884.16],[1460.42,884.15]],[[1459.57,885.52],[1459.57,884.35]],[[1459.57,884.35],[1459.33,884.24],[1459.06,884.2]],[[1460.35,884.08],[1460.35,883.99]],[[1460.42,884.15],[1460.53,884.35]],[[1460.53,885.52],[1460.53,884.35]],[[1460.0,884.15],[1460.0,884.08]],[[1460.0,885.52],[1460.0,884.35]],[[1460.53,884.35],[1460.42,884.24],[1460.26,884.19],[1460.11,884.24],[1460.0,884.35]],[[1460.51,885.55],[1460.51,884.32]],[[1459.06,884.2],[1458.79,884.24],[1458.54,884.36]],[[1458.55,885.52],[1458.54,884.36]],[[1459.7,876.88],[1459.51,877.33],[1459.05,877.52],[1458.59,877.33],[1458.41,876.88],[1458.59,876.42],[1459.05,876.23],[1459.51,876.42],[1459.7,876.88]],[[1457.1,876.34],[1456.77,876.23],[1456.44,876.31],[1456.19,876.55],[1456.1,876.88]],[[1457.91,876.33],[1457.91,877.43]],[[1464.05,879.36],[1464.52,875.74]],[[1462.0,876.87],[1461.91,876.55],[1461.66,876.31],[1461.33,876.23],[1461.0,876.33]],[[1460.19,876.32],[1460.19,877.43]],[[1460.26,881.08],[1460.33,881.28],[1460.48,881.42],[1460.68,881.48],[1460.89,881.44]],[[1461.0,877.42],[1460.6,877.3],[1460.19,877.43]],[[1463.14,880.53],[1460.89,881.44]],[[1461.0,877.42],[1461.33,877.52],[1461.66,877.44],[1461.91,877.2],[1462.0,876.87]],[[1463.14,880.53],[1463.75,880.07],[1464.05,879.36]],[[1464.72,880.05],[1465.34,878.74],[1465.74,877.35]],[[1464.72,880.05],[1464.54,880.91],[1464.9,881.71]],[[1465.96,877.17],[1465.82,877.22],[1465.74,877.35]],[[1458.13,877.89],[1459.05,877.89]],[[1459.05,878.42],[1458.25,878.42]],[[1457.91,877.43],[1458.0,877.67],[1458.13,877.89]],[[1458.41,877.89],[1458.41,878.42]],[[1458.25,878.42],[1458.1,878.47],[1458.02,878.61]],[[1458.02,878.61],[1457.76,880.4]],[[1457.76,880.86],[1457.76,880.4]],[[1456.1,876.88],[1456.19,877.21],[1456.44,877.45],[1456.77,877.52],[1457.1,877.42]],[[1457.91,877.43],[1457.51,877.3],[1457.1,877.42]],[[1459.05,878.42],[1459.86,878.41]],[[1459.97,877.89],[1459.05,877.89]],[[1459.97,877.89],[1460.1,877.67],[1460.19,877.43]],[[1459.7,877.89],[1459.7,878.42]],[[1460.08,878.61],[1460.01,878.47],[1459.86,878.41]],[[1460.08,878.61],[1460.34,880.4]],[[1460.34,880.86],[1460.34,880.4]],[[1457.77,881.04],[1459.05,881.04]],[[1457.77,880.86],[1459.05,880.86]],[[1457.77,880.86],[1457.74,880.95],[1457.77,881.04]],[[1459.05,881.04],[1460.34,881.04]],[[1459.05,880.86],[1460.34,880.86]],[[1460.34,881.04],[1460.37,880.95],[1460.34,880.86]],[[1460.34,880.4],[1457.76,880.4]],[[1460.19,876.32],[1460.59,876.45],[1461.0,876.33]],[[1465.96,874.59],[1465.04,874.91],[1464.52,875.74]],[[1458.13,875.86],[1458.0,876.09],[1457.91,876.33]],[[1457.1,876.34],[1457.51,876.45],[1457.91,876.33]],[[1460.19,876.32],[1460.1,876.09],[1459.97,875.86]],[[1459.8,875.63],[1458.3,875.63]],[[1458.24,875.86],[1459.86,875.86]],[[1458.3,875.63],[1458.36,875.62],[1458.42,875.59]],[[1459.05,875.36],[1458.71,875.42],[1458.42,875.59]],[[1458.13,875.86],[1458.24,875.86]],[[1458.24,875.63],[1458.16,875.67],[1458.13,875.75],[1458.16,875.83],[1458.24,875.86]],[[1458.3,875.63],[1458.24,875.63]],[[1459.68,875.59],[1459.38,875.42],[1459.05,875.36]],[[1459.68,875.59],[1459.73,875.62],[1459.8,875.63]],[[1459.86,875.86],[1459.94,875.83],[1459.97,875.75],[1459.94,875.67],[1459.86,875.63]],[[1459.97,875.86],[1459.86,875.86]],[[1459.8,875.63],[1459.86,875.63]],[[1494.54,872.32],[1493.29,875.32],[1490.28,876.57],[1487.28,875.32],[1486.03,872.32],[1487.28,869.31],[1490.28,868.06],[1493.29,869.31],[1494.54,872.32]],[[1490.28,868.06],[1490.27,855.56]],[[1487.27,869.31],[1478.43,860.48]],[[1486.03,872.32],[1473.53,872.33]],[[1505.97,888.49],[1425.97,888.57],[1425.89,808.57],[1505.89,808.49],[1505.97,888.49]]]},"f510A1CC":{"angle":90,"fx":543.875,"fy":732.25,"mirror":false,"x":533.597,"y":738.223,"kind":"prefWallWC","w":36,"d":54,"paths":[[[534.53,725.92],[532.87,726.6],[531.09,726.83]],[[531.09,749.62],[532.87,749.85],[534.53,750.53]],[[570.75,738.22],[570.37,741.11],[569.24,743.8]],[[569.24,743.8],[567.11,746.69],[564.42,749.07]],[[564.42,749.07],[561.2,750.98],[557.7,752.33]],[[557.7,752.33],[553.47,753.25],[549.15,753.56]],[[549.15,749.46],[544.78,748.57],[541.21,746.17],[538.8,742.6],[537.92,738.22],[538.8,733.85],[541.21,730.28],[544.78,727.87],[549.15,726.99]],[[556.55,748.39],[552.89,749.19],[549.15,749.46]],[[564.42,727.38],[567.11,729.76],[569.24,732.65]],[[569.24,732.65],[570.37,735.34],[570.75,738.22]],[[537.92,723.97],[534.53,725.92]],[[549.15,742.54],[548.97,742.5],[548.84,742.37]],[[548.84,742.37],[548.57,741.84],[548.38,741.28]],[[548.38,741.28],[548.25,740.64],[548.16,740.0]],[[548.16,740.0],[548.09,739.11],[548.06,738.22]],[[548.06,738.22],[548.09,737.33],[548.16,736.44]],[[548.16,736.44],[548.25,735.8],[548.38,735.17]],[[548.38,735.17],[548.57,734.61],[548.84,734.08]],[[548.84,734.08],[548.97,733.95],[549.15,733.9]],[[537.92,723.97],[543.51,723.2],[549.15,722.89]],[[565.7,741.73],[564.08,743.92],[562.05,745.72]],[[566.65,738.22],[566.4,740.04],[565.7,741.73]],[[555.9,740.01],[555.9,738.22]],[[555.9,740.01],[555.56,740.88],[554.73,741.3]],[[554.73,735.15],[555.56,735.57],[555.9,736.44]],[[555.9,736.44],[555.9,738.22]],[[557.7,724.12],[561.2,725.47],[564.42,727.38]],[[562.05,745.72],[559.41,747.28],[556.55,748.39]],[[548.6,741.92],[554.73,741.3]],[[548.6,734.52],[554.73,735.15]],[[549.15,726.99],[552.89,727.26],[556.55,728.06]],[[556.55,728.06],[559.41,729.16],[562.05,730.73]],[[562.05,730.73],[564.08,732.53],[565.7,734.72]],[[565.7,734.72],[566.4,736.41],[566.65,738.22]],[[549.15,722.89],[553.47,723.2],[557.7,724.12]],[[537.92,752.47],[534.53,750.53]],[[549.15,753.56],[543.51,753.25],[537.92,752.47]],[[525.22,726.34],[525.22,750.1]],[[512.0,726.34],[512.0,750.1]],[[524.53,726.34],[524.53,750.1]],[[526.43,727.21],[526.43,749.24]],[[527.98,747.51],[527.51,749.25],[526.23,750.52]],[[521.76,722.89],[524.2,723.9],[525.22,726.34]],[[521.07,722.89],[523.51,723.9],[524.53,726.34]],[[522.11,722.89],[515.45,722.89]],[[522.11,722.89],[525.16,724.15],[526.43,727.21]],[[512.0,726.34],[513.01,723.9],[515.45,722.89]],[[527.98,728.94],[527.98,747.51]],[[526.23,725.93],[527.51,727.2],[527.98,728.94]],[[527.27,726.83],[531.09,726.83]],[[522.11,753.56],[515.45,753.56]],[[526.43,749.24],[525.16,752.29],[522.11,753.56]],[[527.27,749.62],[531.09,749.62]],[[525.22,750.1],[524.2,752.55],[521.76,753.56]],[[515.45,753.56],[513.01,752.55],[512.0,750.1]],[[524.53,750.1],[523.51,752.55],[521.07,753.56]],[[517.53,715.71],[517.26,715.61],[517.01,715.47]],[[517.01,715.47],[517.01,715.15]],[[519.3,715.34],[519.3,715.47]],[[519.3,715.47],[519.04,715.61],[518.77,715.71]],[[517.01,713.39],[517.26,713.24],[517.53,713.14]],[[517.01,713.39],[517.01,713.7]],[[518.78,713.14],[518.63,712.7],[518.74,712.25]],[[518.78,713.14],[518.15,713.14]],[[518.15,713.14],[517.53,713.14]],[[517.56,712.25],[517.67,712.7],[517.53,713.14]],[[517.56,712.25],[517.43,711.88],[517.5,711.49],[517.77,711.2],[518.15,711.1]],[[518.15,711.1],[518.53,711.2],[518.8,711.49],[518.88,711.88],[518.74,712.25]],[[519.56,713.66],[519.72,713.87],[519.82,714.11]],[[516.36,713.28],[516.56,713.28]],[[516.56,713.28],[516.68,713.49]],[[516.68,713.49],[516.68,715.36]],[[516.68,715.36],[516.56,715.57]],[[516.56,715.57],[516.36,715.57]],[[519.82,714.74],[519.85,714.74]],[[519.88,714.43],[519.87,714.58],[519.85,714.74]],[[519.85,714.11],[519.87,714.27],[519.88,714.43]],[[519.85,714.11],[519.82,714.11]],[[519.82,714.11],[519.82,714.74]],[[519.82,714.74],[519.72,714.98],[519.56,715.19]],[[516.68,715.15],[517.01,715.15]],[[517.01,715.15],[517.01,713.7]],[[517.01,713.7],[516.68,713.7]],[[518.15,715.15],[517.64,714.94],[517.42,714.43],[517.64,713.91],[518.15,713.7]],[[518.15,713.7],[518.67,713.91],[518.88,714.43],[518.67,714.94],[518.15,715.15]],[[518.78,713.14],[519.04,713.24],[519.3,713.39]],[[519.3,713.39],[519.3,713.52]],[[519.3,713.52],[519.33,713.42],[519.43,713.39],[519.52,713.42],[519.56,713.52]],[[519.56,713.52],[519.56,713.66]],[[519.56,713.66],[519.56,715.19]],[[519.56,715.19],[519.56,715.34]],[[519.56,715.34],[519.52,715.43],[519.43,715.47],[519.33,715.43],[519.3,715.34]],[[519.3,715.34],[519.3,714.28]],[[519.3,714.28],[519.3,713.52]],[[513.04,713.22],[516.34,713.22]],[[516.34,713.22],[516.36,713.26],[516.37,713.29]],[[516.37,713.29],[516.37,715.56]],[[516.37,715.56],[516.36,715.6],[516.34,715.63]],[[516.34,715.63],[513.04,715.63]],[[517.53,715.72],[517.67,716.17],[517.54,716.64]],[[517.53,715.72],[518.15,715.72]],[[518.15,715.72],[518.77,715.72]],[[518.74,716.6],[518.63,716.15],[518.77,715.72]],[[518.74,716.6],[518.88,716.97],[518.8,717.36],[518.53,717.65],[518.15,717.75]],[[518.15,717.75],[517.77,717.65],[517.5,717.36],[517.42,716.97],[517.56,716.6]],[[512.0,716.61],[513.04,716.61]],[[513.04,716.61],[513.04,712.24]],[[513.04,712.24],[512.0,712.24]],[[512.0,712.24],[512.0,716.61]],[[514.69,715.63],[514.3,716.33],[514.09,717.05],[514.97,718.54],[516.3,720.03],[516.54,721.43],[516.3,722.89]],[[529.28,738.22],[530.54,741.28],[533.6,742.54],[536.65,741.28],[537.92,738.22],[536.65,735.17],[533.6,733.9],[530.54,735.17],[529.28,738.22]]]},"f510A1CD":{"angle":0,"fx":530.5,"fy":642.5,"mirror":false,"x":532.111,"y":646.782,"kind":"prefPedestal","w":45,"d":39,"paths":[[[521.18,649.81],[521.46,652.11],[521.88,654.37]],[[521.88,654.37],[522.75,657.88],[524.02,661.25]],[[524.02,661.25],[525.63,663.61],[527.7,665.58]],[[527.7,665.58],[529.34,666.47],[531.18,666.77]],[[531.18,666.77],[533.72,666.77]],[[533.72,666.77],[536.24,666.47],[538.61,665.58]],[[538.61,665.58],[540.68,663.61],[542.29,661.25]],[[542.29,661.25],[543.56,657.88],[544.42,654.37]],[[544.42,654.37],[545.05,650.6],[545.26,646.78]],[[545.26,646.78],[545.05,642.96],[544.42,639.19]],[[544.42,639.19],[543.56,635.69],[542.29,632.31]],[[542.29,632.31],[540.68,629.95],[538.61,627.98]],[[538.61,627.98],[536.24,627.09],[533.72,626.79]],[[533.72,626.79],[531.18,626.79]],[[531.18,626.79],[529.34,627.1],[527.7,627.98]],[[527.7,627.98],[525.63,629.95],[524.02,632.31]],[[524.02,632.31],[522.75,635.69],[521.88,639.19]],[[521.88,639.19],[521.45,641.52],[521.17,643.87]],[[525.07,663.45],[522.15,669.84]],[[524.7,662.83],[516.91,666.88]],[[524.2,662.05],[515.08,662.05]],[[519.39,642.68],[520.54,641.08],[520.48,639.11],[519.23,637.58],[517.32,637.12],[515.51,637.92],[514.57,639.65],[514.86,641.6],[516.28,642.97]],[[516.28,650.59],[514.86,651.97],[514.57,653.91],[515.51,655.64],[517.32,656.44],[519.23,655.98],[520.48,654.45],[520.54,652.48],[519.39,650.88]],[[518.36,644.62],[517.06,645.37],[516.54,646.78],[517.06,648.2],[518.36,648.95]],[[526.83,648.1],[522.59,648.4],[521.3,648.58],[520.06,648.96],[518.58,649.02],[517.36,648.18],[516.89,646.78],[517.36,645.38],[518.58,644.54],[520.06,644.61],[521.3,644.98],[522.59,645.17],[526.83,645.46],[527.76,645.85],[528.14,646.78],[527.76,647.71],[526.83,648.1]],[[520.35,648.85],[519.64,650.17],[519.23,651.61],[518.91,653.37],[518.53,654.31],[517.6,654.69],[516.66,654.31],[516.28,653.37],[516.28,640.19],[516.66,639.26],[517.6,638.87],[518.53,639.26],[518.91,640.19],[519.23,641.96],[519.64,643.4],[520.35,644.71]],[[525.86,647.75],[526.54,647.47],[526.83,646.78],[526.54,646.1],[525.86,645.81],[520.12,645.41],[519.76,645.46],[519.46,645.65],[519.25,645.94],[519.18,646.29],[519.18,647.27],[519.25,647.62],[519.46,647.92],[519.76,648.1],[520.12,648.15],[525.86,647.75]],[[520.16,644.65],[518.86,644.73],[517.83,645.54],[517.44,646.78],[517.83,648.03],[518.86,648.83],[520.16,648.92]],[[525.86,647.75],[525.86,645.81]],[[521.13,645.48],[521.0,645.5],[520.9,645.57],[520.83,645.69],[520.83,645.82]],[[520.96,646.78],[520.91,646.3],[520.83,645.82]],[[520.83,647.75],[520.91,647.27],[520.96,646.78]],[[520.83,647.75],[520.83,647.88],[520.9,647.99],[521.0,648.06],[521.13,648.08]],[[548.06,655.19],[548.75,651.01],[548.99,646.78]],[[548.99,646.78],[548.75,642.55],[548.06,638.38]],[[548.06,638.38],[547.05,634.39],[545.57,630.54]],[[545.57,630.54],[543.52,627.54],[540.89,625.03]],[[540.89,625.03],[537.43,623.56],[533.71,623.06]],[[533.71,623.06],[512.0,624.29]],[[512.0,624.29],[512.0,669.27]],[[512.0,669.27],[533.71,670.5]],[[533.71,670.5],[537.43,670.01],[540.89,668.54]],[[540.89,668.54],[543.52,666.03],[545.57,663.02]],[[545.57,663.02],[547.05,659.18],[548.06,655.19]],[[522.24,623.71],[519.84,624.39],[517.81,625.73],[516.27,627.62],[515.34,629.94]],[[515.34,629.94],[514.32,638.33],[513.98,646.78]],[[513.98,646.78],[514.32,655.23],[515.34,663.62]],[[515.34,663.62],[516.27,665.94],[517.81,667.83],[519.84,669.17],[522.24,669.85]],[[535.61,646.78],[534.58,649.25],[532.11,650.28],[529.64,649.25],[528.62,646.78],[529.64,644.31],[532.11,643.29],[534.58,644.31],[535.61,646.78]],[[525.07,630.11],[522.15,623.73]],[[524.7,630.73],[516.91,626.69]],[[524.2,631.52],[515.08,631.52]]]},"f510A1CE":{"angle":0,"fx":552,"fy":848.5,"mirror":false,"x":527.71,"y":872.315,"kind":"shower","w":80,"d":80,"paths":[[[518.7,879.6],[518.76,817.39]],[[585.36,879.67],[585.42,817.46]],[[583.2,815.23],[520.99,815.17]],[[518.76,817.39],[519.42,815.82],[520.99,815.17]],[[583.2,815.23],[584.77,815.88],[585.42,817.46]],[[520.92,881.83],[519.35,881.18],[518.7,879.6]],[[543.75,881.85],[520.92,881.83]],[[585.36,879.67],[585.19,880.52],[584.71,881.24],[583.99,881.72],[583.13,881.89]],[[583.13,881.89],[560.3,881.87]],[[543.83,884.07],[543.7,882.56],[543.89,881.07]],[[551.86,882.71],[550.96,881.71]],[[541.93,887.7],[543.55,886.1]],[[548.3,887.7],[546.68,886.1]],[[545.11,888.53],[548.34,888.53]],[[548.32,887.75],[545.11,887.74]],[[548.3,887.7],[548.33,887.75],[548.34,887.8]],[[548.34,887.8],[548.34,888.53]],[[545.11,888.53],[541.89,888.52]],[[541.9,887.74],[545.11,887.74]],[[541.89,887.8],[541.9,887.74],[541.93,887.7]],[[541.89,887.8],[541.89,888.52]],[[550.0,883.24],[546.83,883.52]],[[552.02,886.55],[550.98,886.12],[550.55,885.08],[550.98,884.04],[552.03,883.61]],[[550.0,883.15],[552.03,883.15]],[[550.0,883.24],[550.0,883.15]],[[550.55,885.15],[550.46,883.15]],[[552.02,886.46],[551.05,886.06],[550.64,885.08],[551.05,884.1],[552.03,883.7]],[[552.03,882.79],[551.93,882.77],[551.86,882.71]],[[545.11,886.04],[543.69,886.04]],[[543.91,886.04],[543.69,886.04]],[[543.55,886.1],[543.61,886.05],[543.69,886.04]],[[545.11,886.04],[546.54,886.04]],[[546.32,886.04],[546.54,886.04]],[[546.54,886.04],[546.62,886.06],[546.68,886.1]],[[546.41,883.98],[546.53,883.67],[546.83,883.52]],[[543.91,886.04],[543.91,885.71]],[[546.32,886.04],[546.32,885.71]],[[546.41,884.07],[543.83,884.07]],[[545.12,884.14],[543.76,884.14]],[[545.11,885.71],[543.76,885.71]],[[544.18,884.34],[544.6,884.34]],[[544.17,885.51],[544.6,885.51]],[[544.17,885.51],[544.07,885.62],[543.93,885.67],[543.78,885.64],[543.66,885.54]],[[543.76,885.71],[543.64,885.51]],[[543.64,884.34],[543.75,884.22],[543.91,884.18],[544.06,884.22],[544.18,884.34]],[[543.76,884.14],[543.64,884.34]],[[543.66,885.54],[543.66,884.31]],[[543.64,885.51],[543.64,884.34]],[[544.17,884.14],[544.17,884.07]],[[544.17,885.51],[544.18,884.34]],[[546.57,885.54],[546.45,885.64],[546.3,885.67],[546.16,885.62],[546.06,885.51]],[[545.63,885.51],[545.38,885.63],[545.11,885.67]],[[546.47,885.71],[546.59,885.51]],[[545.11,885.67],[544.85,885.63],[544.6,885.51]],[[545.11,885.71],[546.47,885.71]],[[546.06,885.51],[545.63,885.51]],[[546.06,884.34],[545.63,884.34]],[[545.12,884.14],[546.48,884.14]],[[545.63,885.51],[545.63,884.34]],[[545.12,884.18],[545.38,884.22],[545.63,884.34]],[[546.41,884.07],[546.41,883.98]],[[546.48,884.14],[546.59,884.34]],[[546.59,885.51],[546.59,884.34]],[[546.06,884.14],[546.06,884.07]],[[546.06,885.51],[546.06,884.34]],[[546.06,884.34],[546.17,884.23],[546.32,884.18],[546.48,884.23],[546.59,884.34]],[[546.57,885.54],[546.57,884.31]],[[544.6,884.34],[544.85,884.22],[545.12,884.18]],[[544.6,885.51],[544.6,884.34]],[[544.48,876.86],[544.67,877.32],[545.12,877.51],[545.58,877.32],[545.77,876.86],[545.58,876.41],[545.12,876.22],[544.67,876.41],[544.48,876.86]],[[542.18,876.86],[542.27,876.53],[542.51,876.29],[542.85,876.22],[543.17,876.32]],[[543.98,876.31],[543.98,877.42]],[[550.12,879.35],[550.6,875.74]],[[547.08,876.32],[547.4,876.22],[547.73,876.3],[547.98,876.54],[548.07,876.87]],[[546.26,876.31],[546.26,877.42]],[[546.95,881.43],[546.75,881.47],[546.55,881.41],[546.4,881.26],[546.32,881.07]],[[546.26,877.42],[546.67,877.29],[547.08,877.41]],[[549.21,880.52],[546.95,881.43]],[[548.07,876.87],[547.98,877.2],[547.73,877.43],[547.4,877.51],[547.08,877.41]],[[550.12,879.35],[549.82,880.06],[549.21,880.52]],[[551.81,877.35],[551.4,878.74],[550.79,880.05]],[[550.96,881.71],[550.61,880.91],[550.79,880.05]],[[551.81,877.35],[551.89,877.22],[552.03,877.17]],[[544.2,877.88],[545.12,877.88]],[[545.12,878.4],[544.32,878.4]],[[544.2,877.88],[544.08,877.65],[543.98,877.42]],[[544.48,877.88],[544.48,878.4]],[[544.09,878.6],[544.17,878.46],[544.32,878.4]],[[544.09,878.6],[543.83,880.38]],[[543.83,880.84],[543.83,880.38]],[[543.17,877.4],[542.84,877.51],[542.51,877.43],[542.27,877.19],[542.18,876.86]],[[543.17,877.4],[543.58,877.29],[543.98,877.42]],[[545.12,878.4],[545.93,878.4]],[[546.04,877.88],[545.12,877.88]],[[546.26,877.42],[546.17,877.66],[546.04,877.88]],[[545.77,877.88],[545.77,878.4]],[[545.93,878.4],[546.08,878.46],[546.15,878.6]],[[546.15,878.6],[546.41,880.38]],[[546.41,880.84],[546.41,880.38]],[[543.83,881.03],[545.12,881.03]],[[543.83,880.84],[545.12,880.84]],[[543.83,881.03],[543.81,880.93],[543.83,880.84]],[[545.12,881.03],[546.41,881.03]],[[545.12,880.84],[546.41,880.84]],[[546.41,880.84],[546.43,880.94],[546.41,881.03]],[[546.41,880.38],[543.83,880.38]],[[547.08,876.32],[546.67,876.44],[546.26,876.31]],[[550.6,875.74],[551.11,874.91],[552.04,874.59]],[[543.98,876.31],[544.08,876.07],[544.2,875.85]],[[543.98,876.31],[543.58,876.44],[543.17,876.32]],[[546.05,875.85],[546.17,876.07],[546.26,876.31]],[[545.87,875.62],[544.38,875.62]],[[544.32,875.85],[545.93,875.85]],[[544.5,875.57],[544.44,875.61],[544.38,875.62]],[[544.5,875.57],[544.79,875.4],[545.13,875.34]],[[544.2,875.85],[544.32,875.85]],[[544.32,875.85],[544.24,875.82],[544.2,875.73],[544.24,875.65],[544.32,875.62]],[[544.38,875.62],[544.32,875.62]],[[545.13,875.34],[545.46,875.4],[545.75,875.58]],[[545.87,875.62],[545.81,875.61],[545.75,875.58]],[[545.93,875.62],[545.99,875.64],[546.03,875.68],[546.05,875.74],[546.03,875.79],[545.99,875.84],[545.93,875.85]],[[546.05,875.85],[545.93,875.85]],[[545.87,875.62],[545.93,875.62]],[[560.17,881.09],[560.35,882.58],[560.23,884.08]],[[552.2,882.71],[553.09,881.71]],[[562.12,887.72],[560.5,886.12]],[[555.75,887.71],[557.37,886.11]],[[558.93,888.54],[555.71,888.54]],[[555.72,887.75],[558.93,887.76]],[[555.71,887.81],[555.72,887.76],[555.75,887.71]],[[555.71,887.81],[555.71,888.54]],[[558.93,888.54],[562.16,888.54]],[[562.15,887.76],[558.93,887.76]],[[562.12,887.72],[562.15,887.76],[562.16,887.82]],[[562.16,887.82],[562.16,888.54]],[[554.05,883.25],[557.23,883.53]],[[552.03,883.61],[552.76,883.8],[553.3,884.34],[553.5,885.08],[553.3,885.82],[552.76,886.36],[552.02,886.55]],[[554.05,883.16],[552.03,883.15]],[[554.05,883.25],[554.05,883.16]],[[553.5,885.15],[553.59,883.16]],[[552.03,883.7],[552.72,883.88],[553.22,884.39],[553.41,885.08],[553.22,885.77],[552.72,886.28],[552.02,886.46]],[[552.2,882.71],[552.12,882.77],[552.03,882.79]],[[558.93,886.05],[560.36,886.05]],[[560.14,886.05],[560.36,886.05]],[[560.36,886.05],[560.44,886.07],[560.5,886.12]],[[558.93,886.05],[557.51,886.05]],[[557.73,886.05],[557.51,886.05]],[[557.37,886.11],[557.43,886.07],[557.51,886.05]],[[557.23,883.53],[557.53,883.68],[557.65,883.99]],[[560.14,886.05],[560.14,885.72]],[[557.73,886.05],[557.73,885.72]],[[557.65,884.08],[560.23,884.08]],[[558.94,884.16],[560.3,884.16]],[[558.94,885.72],[560.29,885.72]],[[559.88,884.36],[559.45,884.36]],[[559.88,885.52],[559.45,885.52]],[[560.39,885.56],[560.27,885.65],[560.12,885.68],[559.98,885.64],[559.88,885.52]],[[560.29,885.72],[560.41,885.52]],[[559.88,884.36],[559.99,884.24],[560.14,884.2],[560.3,884.24],[560.41,884.36]],[[560.3,884.16],[560.41,884.36]],[[560.39,885.56],[560.39,884.32]],[[560.41,885.52],[560.41,884.36]],[[559.88,884.16],[559.88,884.08]],[[559.88,885.52],[559.88,884.36]],[[557.99,885.52],[557.89,885.63],[557.75,885.68],[557.6,885.65],[557.48,885.55]],[[558.94,885.68],[558.67,885.64],[558.42,885.52]],[[557.58,885.72],[557.46,885.52]],[[559.45,885.52],[559.2,885.64],[558.94,885.68]],[[558.94,885.72],[557.58,885.72]],[[557.99,885.52],[558.42,885.52]],[[558.0,884.35],[558.42,884.35]],[[558.94,884.16],[557.58,884.15]],[[558.42,885.52],[558.42,884.35]],[[558.42,884.35],[558.67,884.24],[558.94,884.2]],[[557.65,884.08],[557.65,883.99]],[[557.58,884.15],[557.46,884.35]],[[557.46,885.52],[557.46,884.35]],[[557.99,884.15],[557.99,884.08]],[[557.99,885.52],[558.0,884.35]],[[557.46,884.35],[557.57,884.24],[557.73,884.19],[557.88,884.24],[558.0,884.35]],[[557.48,885.55],[557.48,884.32]],[[558.94,884.2],[559.21,884.24],[559.45,884.36]],[[559.45,885.52],[559.45,884.36]],[[558.3,876.88],[558.49,877.33],[558.94,877.52],[559.4,877.33],[559.59,876.88],[559.4,876.42],[558.94,876.23],[558.49,876.42],[558.3,876.88]],[[560.9,876.34],[561.22,876.23],[561.55,876.31],[561.8,876.55],[561.89,876.88]],[[560.08,876.33],[560.08,877.43]],[[553.95,879.36],[553.47,875.74]],[[556.0,876.87],[556.09,876.55],[556.33,876.31],[556.67,876.23],[556.99,876.33]],[[557.8,876.32],[557.8,877.43]],[[557.74,881.08],[557.66,881.28],[557.51,881.42],[557.31,881.48],[557.11,881.44]],[[556.99,877.42],[557.4,877.3],[557.8,877.43]],[[554.85,880.53],[557.11,881.44]],[[556.99,877.42],[556.67,877.52],[556.33,877.44],[556.09,877.2],[556.0,876.87]],[[554.85,880.53],[554.24,880.07],[553.95,879.36]],[[553.27,880.05],[552.66,878.74],[552.26,877.35]],[[553.27,880.05],[553.45,880.91],[553.09,881.71]],[[552.03,877.17],[552.18,877.22],[552.26,877.35]],[[559.86,877.89],[558.94,877.89]],[[558.94,878.42],[559.75,878.42]],[[560.08,877.43],[559.99,877.67],[559.86,877.89]],[[559.59,877.89],[559.59,878.42]],[[559.75,878.42],[559.9,878.47],[559.97,878.61]],[[559.97,878.61],[560.23,880.4]],[[560.23,880.86],[560.23,880.4]],[[561.89,876.88],[561.8,877.21],[561.55,877.45],[561.22,877.52],[560.9,877.42]],[[560.08,877.43],[560.49,877.3],[560.9,877.42]],[[558.94,878.42],[558.14,878.41]],[[558.02,877.89],[558.94,877.89]],[[558.02,877.89],[557.9,877.67],[557.8,877.43]],[[558.3,877.89],[558.3,878.42]],[[557.91,878.61],[557.99,878.47],[558.14,878.41]],[[557.91,878.61],[557.65,880.4]],[[557.65,880.86],[557.65,880.4]],[[560.23,881.04],[558.94,881.04]],[[560.23,880.86],[558.94,880.86]],[[560.23,880.86],[560.25,880.95],[560.23,881.04]],[[558.94,881.04],[557.65,881.04]],[[558.94,880.86],[557.65,880.86]],[[557.65,881.04],[557.63,880.95],[557.65,880.86]],[[557.65,880.4],[560.23,880.4]],[[557.8,876.32],[557.4,876.45],[556.99,876.33]],[[552.04,874.59],[552.96,874.91],[553.47,875.74]],[[559.87,875.86],[559.99,876.09],[560.08,876.33]],[[560.9,876.34],[560.49,876.45],[560.08,876.33]],[[557.8,876.32],[557.9,876.09],[558.02,875.86]],[[558.2,875.63],[559.69,875.63]],[[559.75,875.86],[558.14,875.86]],[[559.69,875.63],[559.63,875.62],[559.57,875.59]],[[558.95,875.36],[559.28,875.42],[559.57,875.59]],[[559.87,875.86],[559.75,875.86]],[[559.75,875.63],[559.81,875.65],[559.85,875.69],[559.87,875.75],[559.85,875.81],[559.81,875.85],[559.75,875.86]],[[559.69,875.63],[559.75,875.63]],[[558.32,875.59],[558.61,875.42],[558.95,875.36]],[[558.32,875.59],[558.26,875.62],[558.2,875.63]],[[558.14,875.86],[558.06,875.83],[558.02,875.75],[558.06,875.67],[558.14,875.63]],[[558.02,875.86],[558.14,875.86]],[[558.2,875.63],[558.14,875.63]],[[523.46,872.32],[524.7,875.32],[527.71,876.57],[530.72,875.32],[531.96,872.32],[530.72,869.31],[527.71,868.06],[524.7,869.31],[523.46,872.32]],[[527.71,868.06],[527.73,855.56]],[[530.72,869.31],[539.57,860.48]],[[531.96,872.32],[544.46,872.33]],[[512.02,888.49],[592.02,888.57],[592.1,808.57],[512.1,808.49],[512.02,888.49]]]},"f510A1D1":{"angle":90,"fx":474.875,"fy":732.25,"mirror":false,"x":480.397,"y":738.223,"kind":"prefWallWC","w":36,"d":54,"paths":[[[479.47,725.92],[481.12,726.6],[482.9,726.83]],[[482.9,749.62],[481.12,749.85],[479.47,750.53]],[[443.25,738.22],[443.63,741.11],[444.75,743.8]],[[444.75,743.8],[446.88,746.69],[449.57,749.07]],[[449.57,749.07],[452.8,750.98],[456.29,752.33]],[[456.29,752.33],[460.52,753.25],[464.85,753.56]],[[464.85,749.46],[469.22,748.57],[472.79,746.17],[475.19,742.6],[476.08,738.22],[475.19,733.85],[472.79,730.28],[469.22,727.87],[464.85,726.99]],[[457.45,748.39],[461.11,749.19],[464.85,749.46]],[[449.57,727.38],[446.88,729.76],[444.75,732.65]],[[444.75,732.65],[443.63,735.34],[443.25,738.22]],[[476.08,723.97],[479.47,725.92]],[[464.85,742.54],[465.02,742.5],[465.16,742.37]],[[465.16,742.37],[465.43,741.84],[465.61,741.28]],[[465.61,741.28],[465.75,740.64],[465.84,740.0]],[[465.84,740.0],[465.91,739.11],[465.93,738.22]],[[465.93,738.22],[465.91,737.33],[465.84,736.44]],[[465.84,736.44],[465.75,735.8],[465.61,735.17]],[[465.61,735.17],[465.43,734.61],[465.16,734.08]],[[465.16,734.08],[465.02,733.95],[464.85,733.9]],[[476.08,723.97],[470.48,723.2],[464.85,722.89]],[[448.3,741.73],[449.91,743.92],[451.95,745.72]],[[447.35,738.22],[447.59,740.04],[448.3,741.73]],[[458.1,740.01],[458.1,738.22]],[[458.1,740.01],[458.43,740.88],[459.26,741.3]],[[459.26,735.15],[458.43,735.57],[458.1,736.44]],[[458.1,736.44],[458.1,738.22]],[[456.29,724.12],[452.8,725.47],[449.57,727.38]],[[451.95,745.72],[454.59,747.28],[457.45,748.39]],[[465.39,741.92],[459.26,741.3]],[[465.39,734.52],[459.26,735.15]],[[464.85,726.99],[461.11,727.26],[457.45,728.06]],[[457.45,728.06],[454.59,729.16],[451.95,730.73]],[[451.95,730.73],[449.91,732.53],[448.3,734.72]],[[448.3,734.72],[447.59,736.41],[447.35,738.22]],[[464.85,722.89],[460.52,723.2],[456.29,724.12]],[[476.08,752.47],[479.47,750.53]],[[464.85,753.56],[470.48,753.25],[476.08,752.47]],[[488.78,726.34],[488.78,750.1]],[[502.0,726.34],[502.0,750.1]],[[489.47,726.34],[489.47,750.1]],[[487.57,727.21],[487.57,749.24]],[[486.01,747.51],[486.48,749.25],[487.76,750.52]],[[492.23,722.89],[489.79,723.9],[488.78,726.34]],[[492.93,722.89],[490.48,723.9],[489.47,726.34]],[[491.89,722.89],[498.54,722.89]],[[491.89,722.89],[488.83,724.15],[487.57,727.21]],[[502.0,726.34],[500.98,723.9],[498.54,722.89]],[[486.01,728.94],[486.01,747.51]],[[487.76,725.93],[486.48,727.2],[486.01,728.94]],[[486.73,726.83],[482.9,726.83]],[[491.89,753.56],[498.54,753.56]],[[487.57,749.24],[487.9,750.89],[488.83,752.29],[490.24,753.23],[491.89,753.56]],[[486.73,749.62],[482.9,749.62]],[[488.78,750.1],[489.04,751.43],[489.79,752.55],[490.91,753.3],[492.23,753.56]],[[498.54,753.56],[500.98,752.55],[502.0,750.1]],[[489.47,750.1],[489.73,751.43],[490.48,752.55],[491.6,753.3],[492.93,753.56]],[[496.47,715.71],[496.73,715.61],[496.99,715.47]],[[496.99,715.47],[496.99,715.15]],[[494.7,715.34],[494.7,715.47]],[[494.7,715.47],[494.95,715.61],[495.22,715.71]],[[496.99,713.39],[496.73,713.24],[496.47,713.14]],[[496.99,713.39],[496.99,713.7]],[[495.22,713.14],[495.36,712.7],[495.25,712.25]],[[495.22,713.14],[495.84,713.14]],[[495.84,713.14],[496.47,713.14]],[[496.43,712.25],[496.32,712.7],[496.47,713.14]],[[496.43,712.25],[496.57,711.88],[496.49,711.49],[496.22,711.2],[495.84,711.1]],[[495.84,711.1],[495.46,711.2],[495.19,711.49],[495.12,711.88],[495.25,712.25]],[[494.44,713.66],[494.28,713.87],[494.17,714.11]],[[497.63,713.28],[497.43,713.28]],[[497.43,713.28],[497.31,713.49]],[[497.31,713.49],[497.31,715.36]],[[497.31,715.36],[497.43,715.57]],[[497.43,715.57],[497.63,715.57]],[[494.17,714.74],[494.14,714.74]],[[494.12,714.43],[494.12,714.58],[494.14,714.74]],[[494.14,714.11],[494.12,714.27],[494.12,714.43]],[[494.14,714.11],[494.17,714.11]],[[494.17,714.11],[494.17,714.74]],[[494.17,714.74],[494.28,714.98],[494.44,715.19]],[[497.31,715.15],[496.99,715.15]],[[496.99,715.15],[496.99,713.7]],[[496.99,713.7],[497.31,713.7]],[[495.84,715.15],[496.36,714.94],[496.57,714.43],[496.36,713.91],[495.84,713.7]],[[495.84,713.7],[495.33,713.91],[495.12,714.43],[495.33,714.94],[495.84,715.15]],[[495.22,713.14],[494.95,713.24],[494.7,713.39]],[[494.7,713.39],[494.7,713.52]],[[494.7,713.52],[494.66,713.42],[494.57,713.39],[494.48,713.42],[494.44,713.52]],[[494.44,713.52],[494.44,713.66]],[[494.44,713.66],[494.44,715.19]],[[494.44,715.19],[494.44,715.34]],[[494.44,715.34],[494.46,715.4],[494.5,715.45],[494.57,715.47],[494.63,715.45],[494.68,715.4],[494.7,715.34]],[[494.7,715.34],[494.7,714.28]],[[494.7,714.28],[494.7,713.52]],[[500.96,713.22],[497.65,713.22]],[[497.65,713.22],[497.64,713.26],[497.63,713.29]],[[497.63,713.29],[497.63,715.56]],[[497.63,715.56],[497.64,715.6],[497.65,715.63]],[[497.65,715.63],[500.96,715.63]],[[496.47,715.72],[496.32,716.17],[496.46,716.64]],[[496.47,715.72],[495.84,715.72]],[[495.84,715.72],[495.22,715.72]],[[495.25,716.6],[495.36,716.15],[495.22,715.72]],[[495.25,716.6],[495.12,716.97],[495.2,717.36],[495.46,717.65],[495.84,717.75]],[[495.84,717.75],[496.22,717.65],[496.49,717.36],[496.57,716.97],[496.43,716.6]],[[502.0,716.61],[500.96,716.61]],[[500.96,716.61],[500.96,712.24]],[[500.96,712.24],[502.0,712.24]],[[502.0,712.24],[502.0,716.61]],[[499.31,715.63],[499.7,716.33],[499.9,717.05],[499.02,718.54],[497.69,720.03],[497.45,721.43],[497.69,722.89]],[[484.72,738.22],[483.45,741.28],[480.4,742.54],[477.34,741.28],[476.08,738.22],[477.34,735.17],[480.4,733.9],[483.45,735.17],[484.72,738.22]]]},"f510A1D2":{"angle":0,"fx":483.5,"fy":642.5,"mirror":false,"x":481.883,"y":646.782,"kind":"prefPedestal","w":45,"d":39,"paths":[[[492.81,649.81],[492.54,652.11],[492.11,654.37]],[[492.11,654.37],[491.24,657.88],[489.98,661.25]],[[489.98,661.25],[488.37,663.61],[486.3,665.58]],[[486.3,665.58],[484.65,666.47],[482.81,666.77]],[[482.81,666.77],[480.27,666.77]],[[480.27,666.77],[477.75,666.47],[475.38,665.58]],[[475.38,665.58],[473.31,663.61],[471.7,661.25]],[[471.7,661.25],[470.44,657.88],[469.57,654.37]],[[469.57,654.37],[468.94,650.6],[468.73,646.78]],[[468.73,646.78],[468.94,642.96],[469.57,639.19]],[[469.57,639.19],[470.44,635.69],[471.7,632.31]],[[471.7,632.31],[473.31,629.95],[475.38,627.98]],[[475.38,627.98],[477.75,627.09],[480.27,626.79]],[[480.27,626.79],[482.81,626.79]],[[482.81,626.79],[484.65,627.1],[486.3,627.98]],[[486.3,627.98],[488.37,629.95],[489.98,632.31]],[[489.98,632.31],[491.24,635.69],[492.11,639.19]],[[492.11,639.19],[492.55,641.52],[492.82,643.87]],[[488.92,663.45],[491.85,669.84]],[[489.3,662.83],[497.08,666.88]],[[489.79,662.05],[498.91,662.05]],[[494.6,642.68],[493.45,641.08],[493.52,639.11],[494.76,637.58],[496.68,637.12],[498.48,637.92],[499.43,639.65],[499.13,641.6],[497.72,642.97]],[[497.72,650.59],[499.13,651.97],[499.43,653.91],[498.48,655.64],[496.68,656.44],[494.76,655.98],[493.52,654.45],[493.45,652.48],[494.6,650.88]],[[495.63,644.62],[496.94,645.37],[497.45,646.78],[496.94,648.2],[495.63,648.95]],[[487.17,648.1],[491.41,648.4],[492.69,648.58],[493.94,648.96],[495.42,649.02],[496.63,648.18],[497.1,646.78],[496.63,645.38],[495.42,644.54],[493.94,644.61],[492.69,644.98],[491.41,645.17],[487.17,645.46],[486.24,645.85],[485.85,646.78],[486.24,647.71],[487.17,648.1]],[[493.64,648.85],[494.35,650.17],[494.77,651.61],[495.08,653.37],[495.47,654.31],[496.4,654.69],[497.33,654.31],[497.72,653.37],[497.72,640.19],[497.33,639.26],[496.4,638.87],[495.47,639.26],[495.08,640.19],[494.77,641.96],[494.35,643.4],[493.64,644.71]],[[488.14,647.75],[487.45,647.47],[487.17,646.78],[487.45,646.1],[488.14,645.81],[493.88,645.41],[494.23,645.46],[494.54,645.65],[494.74,645.94],[494.82,646.29],[494.82,647.27],[494.74,647.62],[494.54,647.92],[494.23,648.1],[493.88,648.15],[488.14,647.75]],[[493.83,644.65],[495.14,644.73],[496.16,645.54],[496.55,646.78],[496.16,648.03],[495.14,648.83],[493.83,648.92]],[[488.14,647.75],[488.14,645.81]],[[492.86,645.48],[492.99,645.5],[493.1,645.57],[493.16,645.69],[493.17,645.82]],[[493.04,646.78],[493.08,646.3],[493.17,645.82]],[[493.17,647.75],[493.08,647.27],[493.04,646.78]],[[493.17,647.75],[493.16,647.88],[493.1,647.99],[492.99,648.06],[492.86,648.08]],[[465.93,655.19],[465.24,651.01],[465.01,646.78]],[[465.01,646.78],[465.24,642.55],[465.93,638.38]],[[465.93,638.38],[466.94,634.39],[468.42,630.54]],[[468.42,630.54],[470.47,627.54],[473.11,625.03]],[[473.11,625.03],[476.56,623.56],[480.28,623.06]],[[480.28,623.06],[502.0,624.29]],[[502.0,624.29],[502.0,669.27]],[[502.0,669.27],[480.28,670.5]],[[480.28,670.5],[476.56,670.01],[473.11,668.54]],[[473.11,668.54],[470.47,666.03],[468.42,663.02]],[[468.42,663.02],[466.94,659.18],[465.93,655.19]],[[491.75,623.71],[494.15,624.39],[496.19,625.73],[497.73,627.62],[498.65,629.94]],[[498.65,629.94],[499.68,638.33],[500.02,646.78]],[[500.02,646.78],[499.68,655.23],[498.65,663.62]],[[498.65,663.62],[497.73,665.94],[496.19,667.83],[494.15,669.17],[491.75,669.85]],[[478.39,646.78],[479.41,649.25],[481.88,650.28],[484.35,649.25],[485.38,646.78],[484.35,644.31],[481.88,643.29],[479.41,644.31],[478.39,646.78]],[[488.92,630.11],[491.85,623.73]],[[489.3,630.73],[497.08,626.69]],[[489.79,631.52],[498.91,631.52]]]},"f510A1D3":{"angle":0,"fx":462,"fy":848.5,"mirror":false,"x":486.285,"y":872.315,"kind":"shower","w":80,"d":80,"paths":[[[495.29,879.6],[495.23,817.39]],[[428.63,879.67],[428.57,817.46]],[[430.79,815.23],[493.0,815.17]],[[495.23,817.39],[494.58,815.82],[493.0,815.17]],[[430.79,815.23],[429.22,815.88],[428.57,817.46]],[[493.07,881.83],[494.64,881.18],[495.29,879.6]],[[470.24,881.85],[493.07,881.83]],[[428.63,879.67],[429.29,881.24],[430.86,881.89]],[[430.86,881.89],[453.69,881.87]],[[470.17,884.07],[470.29,882.56],[470.1,881.07]],[[462.14,882.71],[463.03,881.71]],[[472.07,887.7],[470.45,886.1]],[[465.7,887.7],[467.31,886.1]],[[468.88,888.53],[465.66,888.53]],[[465.67,887.75],[468.88,887.74]],[[465.7,887.7],[465.67,887.75],[465.66,887.8]],[[465.66,887.8],[465.66,888.53]],[[468.88,888.53],[472.11,888.52]],[[472.09,887.74],[468.88,887.74]],[[472.11,887.8],[472.1,887.74],[472.07,887.7]],[[472.11,887.8],[472.11,888.52]],[[463.99,883.24],[467.17,883.52]],[[461.97,886.55],[463.01,886.12],[463.44,885.08],[463.01,884.04],[461.97,883.61]],[[463.99,883.15],[461.97,883.15]],[[463.99,883.24],[463.99,883.15]],[[463.44,885.15],[463.53,883.15]],[[461.97,886.46],[462.95,886.06],[463.35,885.08],[462.94,884.1],[461.97,883.7]],[[461.97,882.79],[462.06,882.77],[462.14,882.71]],[[468.88,886.04],[470.31,886.04]],[[470.09,886.04],[470.31,886.04]],[[470.45,886.1],[470.38,886.05],[470.31,886.04]],[[468.88,886.04],[467.45,886.04]],[[467.67,886.04],[467.45,886.04]],[[467.45,886.04],[467.38,886.06],[467.31,886.1]],[[467.59,883.98],[467.47,883.67],[467.17,883.52]],[[470.09,886.04],[470.09,885.71]],[[467.67,886.04],[467.67,885.71]],[[467.59,884.07],[470.17,884.07]],[[468.88,884.14],[470.24,884.14]],[[468.88,885.71],[470.24,885.71]],[[469.82,884.34],[469.39,884.34]],[[469.82,885.51],[469.39,885.51]],[[469.82,885.51],[469.92,885.62],[470.07,885.67],[470.22,885.64],[470.33,885.54]],[[470.24,885.71],[470.35,885.51]],[[470.35,884.34],[470.24,884.22],[470.09,884.18],[469.93,884.22],[469.82,884.34]],[[470.24,884.14],[470.35,884.34]],[[470.33,885.54],[470.33,884.31]],[[470.35,885.51],[470.35,884.34]],[[469.82,884.14],[469.82,884.07]],[[469.82,885.51],[469.82,884.34]],[[467.43,885.54],[467.54,885.64],[467.69,885.67],[467.84,885.62],[467.94,885.51]],[[468.37,885.51],[468.61,885.63],[468.88,885.67]],[[467.52,885.71],[467.4,885.51]],[[468.88,885.67],[469.15,885.63],[469.39,885.51]],[[468.88,885.71],[467.52,885.71]],[[467.94,885.51],[468.37,885.51]],[[467.94,884.34],[468.36,884.34]],[[468.88,884.14],[467.52,884.14]],[[468.37,885.51],[468.36,884.34]],[[468.88,884.18],[468.61,884.22],[468.36,884.34]],[[467.59,884.07],[467.59,883.98]],[[467.52,884.14],[467.4,884.34]],[[467.4,885.51],[467.4,884.34]],[[467.93,884.14],[467.93,884.07]],[[467.94,885.51],[467.94,884.34]],[[467.94,884.34],[467.83,884.23],[467.67,884.18],[467.52,884.23],[467.4,884.34]],[[467.43,885.54],[467.42,884.31]],[[469.39,884.34],[469.15,884.22],[468.88,884.18]],[[469.39,885.51],[469.39,884.34]],[[469.52,876.86],[469.33,877.32],[468.87,877.51],[468.41,877.32],[468.23,876.86],[468.41,876.41],[468.87,876.22],[469.33,876.41],[469.52,876.86]],[[471.82,876.86],[471.73,876.53],[471.48,876.29],[471.15,876.22],[470.82,876.32]],[[470.01,876.31],[470.01,877.42]],[[463.88,879.35],[463.4,875.74]],[[466.92,876.32],[466.59,876.22],[466.26,876.3],[466.01,876.54],[465.92,876.87]],[[467.73,876.31],[467.73,877.42]],[[467.04,881.43],[467.25,881.47],[467.45,881.41],[467.6,881.26],[467.67,881.07]],[[467.73,877.42],[467.33,877.29],[466.92,877.41]],[[464.79,880.52],[467.04,881.43]],[[465.92,876.87],[466.02,877.2],[466.26,877.43],[466.59,877.51],[466.92,877.41]],[[463.88,879.35],[464.17,880.06],[464.79,880.52]],[[462.19,877.35],[462.59,878.74],[463.21,880.05]],[[463.03,881.71],[463.38,880.91],[463.21,880.05]],[[462.19,877.35],[462.11,877.22],[461.96,877.17]],[[469.79,877.88],[468.87,877.88]],[[468.87,878.4],[469.68,878.4]],[[469.79,877.88],[469.92,877.65],[470.01,877.42]],[[469.52,877.88],[469.52,878.4]],[[469.9,878.6],[469.83,878.46],[469.68,878.4]],[[469.9,878.6],[470.16,880.38]],[[470.16,880.84],[470.16,880.38]],[[470.82,877.4],[471.15,877.51],[471.48,877.43],[471.73,877.19],[471.82,876.86]],[[470.82,877.4],[470.42,877.29],[470.01,877.42]],[[468.87,878.4],[468.07,878.4]],[[467.95,877.88],[468.87,877.88]],[[467.73,877.42],[467.82,877.66],[467.95,877.88]],[[468.23,877.88],[468.23,878.4]],[[468.07,878.4],[467.92,878.46],[467.84,878.6]],[[467.84,878.6],[467.58,880.38]],[[467.58,880.84],[467.58,880.38]],[[470.16,881.03],[468.87,881.03]],[[470.16,880.84],[468.87,880.84]],[[470.16,881.03],[470.19,880.93],[470.16,880.84]],[[468.87,881.03],[467.59,881.03]],[[468.87,880.84],[467.59,880.84]],[[467.59,880.84],[467.56,880.94],[467.59,881.03]],[[467.58,880.38],[470.16,880.38]],[[466.92,876.32],[467.33,876.44],[467.73,876.31]],[[463.4,875.74],[462.88,874.91],[461.96,874.59]],[[470.01,876.31],[469.92,876.07],[469.79,875.85]],[[470.01,876.31],[470.41,876.44],[470.82,876.32]],[[467.95,875.85],[467.82,876.07],[467.73,876.31]],[[468.12,875.62],[469.62,875.62]],[[469.68,875.85],[468.06,875.85]],[[469.5,875.57],[469.55,875.61],[469.62,875.62]],[[469.5,875.57],[469.2,875.4],[468.87,875.34]],[[469.79,875.85],[469.68,875.85]],[[469.68,875.85],[469.76,875.82],[469.79,875.73],[469.76,875.65],[469.68,875.62]],[[469.62,875.62],[469.68,875.62]],[[468.87,875.34],[468.53,875.4],[468.24,875.58]],[[468.12,875.62],[468.18,875.61],[468.24,875.58]],[[468.06,875.62],[467.98,875.65],[467.95,875.74],[467.98,875.82],[468.06,875.85]],[[467.95,875.85],[468.06,875.85]],[[468.12,875.62],[468.06,875.62]],[[453.82,881.09],[453.64,882.58],[453.77,884.08]],[[461.79,882.71],[460.9,881.71]],[[451.88,887.72],[453.49,886.12]],[[458.24,887.71],[456.63,886.11]],[[455.06,888.54],[458.29,888.54]],[[458.27,887.75],[455.06,887.76]],[[458.29,887.81],[458.28,887.76],[458.24,887.71]],[[458.29,887.81],[458.29,888.54]],[[455.06,888.54],[451.84,888.54]],[[451.85,887.76],[455.06,887.76]],[[451.88,887.72],[451.85,887.76],[451.84,887.82]],[[451.84,887.82],[451.84,888.54]],[[459.94,883.25],[456.77,883.53]],[[461.97,883.61],[460.93,884.04],[460.49,885.08],[460.93,886.12],[461.97,886.55]],[[459.94,883.16],[461.97,883.15]],[[459.94,883.25],[459.94,883.16]],[[460.5,885.15],[460.4,883.16]],[[461.97,883.7],[460.99,884.1],[460.59,885.08],[460.99,886.06],[461.97,886.46]],[[461.79,882.71],[461.87,882.77],[461.97,882.79]],[[455.06,886.05],[453.63,886.05]],[[453.85,886.05],[453.63,886.05]],[[453.63,886.05],[453.55,886.07],[453.49,886.12]],[[455.06,886.05],[456.49,886.05]],[[456.27,886.05],[456.49,886.05]],[[456.63,886.11],[456.56,886.07],[456.49,886.05]],[[456.77,883.53],[456.47,883.68],[456.35,883.99]],[[453.85,886.05],[453.85,885.72]],[[456.27,886.05],[456.27,885.72]],[[456.35,884.08],[453.77,884.08]],[[455.06,884.16],[453.7,884.16]],[[455.06,885.72],[453.7,885.72]],[[454.12,884.36],[454.54,884.36]],[[454.12,885.52],[454.55,885.52]],[[453.61,885.56],[453.72,885.65],[453.87,885.68],[454.02,885.64],[454.12,885.52]],[[453.7,885.72],[453.58,885.52]],[[454.12,884.36],[454.01,884.24],[453.85,884.2],[453.69,884.24],[453.58,884.36]],[[453.7,884.16],[453.58,884.36]],[[453.61,885.56],[453.6,884.32]],[[453.58,885.52],[453.58,884.36]],[[454.11,884.16],[454.11,884.08]],[[454.12,885.52],[454.12,884.36]],[[456.0,885.52],[456.1,885.63],[456.25,885.68],[456.4,885.65],[456.51,885.55]],[[455.06,885.68],[455.33,885.64],[455.57,885.52]],[[456.42,885.72],[456.53,885.52]],[[454.55,885.52],[454.79,885.64],[455.06,885.68]],[[455.06,885.72],[456.42,885.72]],[[456.0,885.52],[455.57,885.52]],[[456.0,884.35],[455.57,884.35]],[[455.06,884.16],[456.42,884.15]],[[455.57,885.52],[455.57,884.35]],[[455.57,884.35],[455.33,884.24],[455.06,884.2]],[[456.35,884.08],[456.35,883.99]],[[456.42,884.15],[456.53,884.35]],[[456.53,885.52],[456.53,884.35]],[[456.0,884.15],[456.0,884.08]],[[456.0,885.52],[456.0,884.35]],[[456.53,884.35],[456.42,884.24],[456.26,884.19],[456.11,884.24],[456.0,884.35]],[[456.51,885.55],[456.51,884.32]],[[455.06,884.2],[454.79,884.24],[454.54,884.36]],[[454.55,885.52],[454.54,884.36]],[[455.7,876.88],[455.51,877.33],[455.05,877.52],[454.59,877.33],[454.41,876.88],[454.59,876.42],[455.05,876.23],[455.51,876.42],[455.7,876.88]],[[453.1,876.34],[452.77,876.23],[452.44,876.31],[452.19,876.55],[452.1,876.88]],[[453.91,876.33],[453.91,877.43]],[[460.05,879.36],[460.52,875.74]],[[458.0,876.87],[457.91,876.55],[457.66,876.31],[457.33,876.23],[457.0,876.33]],[[456.19,876.32],[456.19,877.43]],[[456.26,881.08],[456.33,881.28],[456.48,881.42],[456.68,881.48],[456.89,881.44]],[[457.0,877.42],[456.6,877.3],[456.19,877.43]],[[459.14,880.53],[456.89,881.44]],[[457.0,877.42],[457.33,877.52],[457.66,877.44],[457.91,877.2],[458.0,876.87]],[[459.14,880.53],[459.75,880.07],[460.05,879.36]],[[460.72,880.05],[461.34,878.74],[461.74,877.35]],[[460.72,880.05],[460.54,880.91],[460.9,881.71]],[[461.96,877.17],[461.82,877.22],[461.74,877.35]],[[454.13,877.89],[455.05,877.89]],[[455.05,878.42],[454.25,878.42]],[[453.91,877.43],[454.0,877.67],[454.13,877.89]],[[454.41,877.89],[454.41,878.42]],[[454.25,878.42],[454.1,878.47],[454.02,878.61]],[[454.02,878.61],[453.76,880.4]],[[453.76,880.86],[453.76,880.4]],[[452.1,876.88],[452.19,877.21],[452.44,877.45],[452.77,877.52],[453.1,877.42]],[[453.91,877.43],[453.51,877.3],[453.1,877.42]],[[455.05,878.42],[455.86,878.41]],[[455.97,877.89],[455.05,877.89]],[[455.97,877.89],[456.1,877.67],[456.19,877.43]],[[455.7,877.89],[455.7,878.42]],[[456.08,878.61],[456.01,878.47],[455.86,878.41]],[[456.08,878.61],[456.34,880.4]],[[456.34,880.86],[456.34,880.4]],[[453.77,881.04],[455.05,881.04]],[[453.77,880.86],[455.05,880.86]],[[453.77,880.86],[453.74,880.95],[453.77,881.04]],[[455.05,881.04],[456.34,881.04]],[[455.05,880.86],[456.34,880.86]],[[456.34,881.04],[456.37,880.95],[456.34,880.86]],[[456.34,880.4],[453.76,880.4]],[[456.19,876.32],[456.59,876.45],[457.0,876.33]],[[461.96,874.59],[461.04,874.91],[460.52,875.74]],[[454.13,875.86],[454.0,876.09],[453.91,876.33]],[[453.1,876.34],[453.51,876.45],[453.91,876.33]],[[456.19,876.32],[456.1,876.09],[455.97,875.86]],[[455.8,875.63],[454.3,875.63]],[[454.24,875.86],[455.86,875.86]],[[454.3,875.63],[454.36,875.62],[454.42,875.59]],[[455.05,875.36],[454.71,875.42],[454.42,875.59]],[[454.13,875.86],[454.24,875.86]],[[454.24,875.63],[454.16,875.67],[454.13,875.75],[454.16,875.83],[454.24,875.86]],[[454.3,875.63],[454.24,875.63]],[[455.68,875.59],[455.38,875.42],[455.05,875.36]],[[455.68,875.59],[455.73,875.62],[455.8,875.63]],[[455.86,875.86],[455.94,875.83],[455.97,875.75],[455.94,875.67],[455.86,875.63]],[[455.97,875.86],[455.86,875.86]],[[455.8,875.63],[455.86,875.63]],[[490.54,872.32],[489.29,875.32],[486.28,876.57],[483.28,875.32],[482.03,872.32],[483.28,869.31],[486.28,868.06],[489.29,869.31],[490.54,872.32]],[[486.28,868.06],[486.27,855.56]],[[483.27,869.31],[474.43,860.48]],[[482.03,872.32],[469.53,872.33]],[[501.97,888.49],[421.97,888.57],[421.89,808.57],[501.89,808.49],[501.97,888.49]]]},"f510A1E0":{"angle":0,"fx":2081.75,"fy":37.125,"mirror":false,"x":2075.747,"y":31.599,"kind":"prefWallWC","w":36,"d":54,"paths":[[[2088.05,32.53],[2087.37,30.87],[2087.14,29.09]],[[2064.36,29.09],[2064.12,30.87],[2063.44,32.53]],[[2075.75,68.75],[2072.86,68.37],[2070.17,67.24]],[[2070.17,67.24],[2067.28,65.12],[2064.9,62.42]],[[2064.9,62.42],[2062.99,59.2],[2061.64,55.71]],[[2061.64,55.71],[2060.72,51.47],[2060.41,47.15]],[[2064.52,47.15],[2065.4,42.78],[2067.8,39.21],[2071.38,36.8],[2075.75,35.92],[2080.12,36.8],[2083.69,39.21],[2086.1,42.78],[2086.98,47.15]],[[2065.58,54.55],[2064.78,50.89],[2064.52,47.15]],[[2086.59,62.42],[2084.21,65.12],[2081.32,67.24]],[[2081.32,67.24],[2078.63,68.37],[2075.75,68.75]],[[2090.0,35.92],[2088.05,32.53]],[[2071.43,47.15],[2071.47,46.97],[2071.6,46.84]],[[2071.6,46.84],[2072.13,46.57],[2072.69,46.38]],[[2072.69,46.38],[2073.33,46.25],[2073.97,46.16]],[[2073.97,46.16],[2074.86,46.09],[2075.75,46.07]],[[2075.75,46.07],[2076.64,46.09],[2077.53,46.16]],[[2077.53,46.16],[2078.17,46.25],[2078.8,46.38]],[[2078.8,46.38],[2079.36,46.57],[2079.89,46.84]],[[2079.89,46.84],[2080.02,46.97],[2080.07,47.15]],[[2090.0,35.92],[2090.77,41.51],[2091.08,47.15]],[[2072.24,63.7],[2070.05,62.09],[2068.25,60.05]],[[2075.75,64.65],[2073.93,64.41],[2072.24,63.7]],[[2073.96,53.9],[2075.75,53.9]],[[2073.96,53.9],[2073.09,53.56],[2072.67,52.73]],[[2078.82,52.73],[2078.4,53.56],[2077.53,53.9]],[[2077.53,53.9],[2075.75,53.9]],[[2089.85,55.71],[2088.5,59.2],[2086.59,62.42]],[[2068.25,60.05],[2066.69,57.41],[2065.58,54.55]],[[2072.05,46.61],[2072.67,52.73]],[[2079.45,46.61],[2078.82,52.73]],[[2086.98,47.15],[2086.71,50.89],[2085.91,54.55]],[[2085.91,54.55],[2084.81,57.41],[2083.24,60.05]],[[2083.24,60.05],[2081.44,62.09],[2079.25,63.7]],[[2079.25,63.7],[2077.56,64.41],[2075.75,64.65]],[[2091.08,47.15],[2090.77,51.47],[2089.85,55.71]],[[2061.5,35.92],[2063.44,32.53]],[[2060.41,47.15],[2060.72,41.51],[2061.5,35.92]],[[2087.63,23.22],[2063.87,23.22]],[[2087.63,10.0],[2063.87,10.0]],[[2087.63,22.53],[2063.87,22.53]],[[2086.76,24.43],[2064.73,24.43]],[[2066.46,25.98],[2064.72,25.51],[2063.45,24.23]],[[2091.08,19.76],[2090.07,22.21],[2087.63,23.22]],[[2091.08,19.07],[2090.07,21.51],[2087.63,22.53]],[[2091.08,20.11],[2091.08,13.45]],[[2091.08,20.11],[2089.82,23.16],[2086.76,24.43]],[[2087.63,10.0],[2090.07,11.01],[2091.08,13.45]],[[2085.04,25.98],[2066.46,25.98]],[[2088.04,24.23],[2086.77,25.51],[2085.04,25.98]],[[2087.14,25.27],[2087.14,29.09]],[[2060.41,20.11],[2060.41,13.45]],[[2064.73,24.43],[2061.68,23.16],[2060.41,20.11]],[[2064.36,25.27],[2064.36,29.09]],[[2063.87,23.22],[2061.42,22.21],[2060.41,19.76]],[[2060.41,13.45],[2061.42,11.01],[2063.87,10.0]],[[2063.87,22.53],[2061.42,21.51],[2060.41,19.07]],[[2098.26,15.53],[2098.36,15.26],[2098.5,15.01]],[[2098.5,15.01],[2098.82,15.01]],[[2098.63,17.3],[2098.5,17.3]],[[2098.5,17.3],[2098.36,17.04],[2098.26,16.77]],[[2100.58,15.01],[2100.73,15.26],[2100.83,15.53]],[[2100.58,15.01],[2100.27,15.01]],[[2100.83,16.78],[2101.27,16.63],[2101.72,16.74]],[[2100.83,16.78],[2100.83,16.15]],[[2100.83,16.15],[2100.83,15.53]],[[2101.72,15.56],[2101.27,15.67],[2100.83,15.53]],[[2101.72,15.56],[2102.09,15.43],[2102.48,15.51],[2102.77,15.77],[2102.87,16.15]],[[2102.87,16.15],[2102.77,16.53],[2102.48,16.8],[2102.09,16.88],[2101.72,16.74]],[[2100.31,17.56],[2100.1,17.72],[2099.86,17.82]],[[2100.69,14.37],[2100.69,14.57]],[[2100.69,14.57],[2100.48,14.68]],[[2100.48,14.68],[2098.61,14.68]],[[2098.61,14.68],[2098.4,14.57]],[[2098.4,14.57],[2098.4,14.37]],[[2099.23,17.82],[2099.23,17.85]],[[2099.54,17.88],[2099.39,17.87],[2099.23,17.85]],[[2099.86,17.85],[2099.7,17.87],[2099.54,17.88]],[[2099.86,17.85],[2099.86,17.82]],[[2099.86,17.82],[2099.23,17.82]],[[2099.23,17.82],[2098.99,17.72],[2098.78,17.56]],[[2098.82,14.68],[2098.82,15.01]],[[2098.82,15.01],[2100.27,15.01]],[[2100.27,15.01],[2100.27,14.68]],[[2098.82,16.15],[2099.03,15.64],[2099.54,15.42],[2100.06,15.64],[2100.27,16.15]],[[2100.27,16.15],[2100.06,16.67],[2099.54,16.88],[2099.03,16.67],[2098.82,16.15]],[[2100.83,16.78],[2100.73,17.05],[2100.58,17.3]],[[2100.58,17.3],[2100.45,17.3]],[[2100.45,17.3],[2100.55,17.34],[2100.58,17.43],[2100.55,17.52],[2100.45,17.56]],[[2100.45,17.56],[2100.31,17.56]],[[2100.31,17.56],[2098.78,17.56]],[[2098.78,17.56],[2098.63,17.56]],[[2098.63,17.56],[2098.54,17.52],[2098.5,17.43],[2098.54,17.34],[2098.63,17.3]],[[2098.63,17.3],[2099.69,17.3]],[[2099.69,17.3],[2100.45,17.3]],[[2100.75,11.04],[2100.75,14.34]],[[2100.75,14.34],[2100.71,14.36],[2100.68,14.37]],[[2100.68,14.37],[2098.41,14.37]],[[2098.41,14.37],[2098.38,14.36],[2098.34,14.34]],[[2098.34,14.34],[2098.34,11.04]],[[2098.25,15.53],[2097.8,15.67],[2097.33,15.54]],[[2098.25,15.53],[2098.25,16.15]],[[2098.25,16.15],[2098.25,16.78]],[[2097.37,16.74],[2097.82,16.63],[2098.25,16.78]],[[2097.37,16.74],[2097.0,16.88],[2096.61,16.8],[2096.32,16.53],[2096.22,16.15]],[[2096.22,16.15],[2096.32,15.77],[2096.61,15.5],[2097.0,15.43],[2097.37,15.56]],[[2097.36,10.0],[2097.36,11.04]],[[2097.36,11.04],[2101.73,11.04]],[[2101.73,11.04],[2101.73,10.0]],[[2101.73,10.0],[2097.36,10.0]],[[2098.34,12.69],[2097.64,12.3],[2096.92,12.09],[2095.43,12.98],[2093.94,14.31],[2092.54,14.54],[2091.08,14.31]],[[2071.43,31.6],[2072.69,34.65],[2075.75,35.92],[2078.8,34.65],[2080.07,31.6],[2078.8,28.54],[2075.75,27.28],[2072.69,28.54],[2071.43,31.6]]]},"f510A1E1":{"angle":0,"fx":2115,"fy":258.75,"mirror":false,"x":2113.384,"y":263.079,"kind":"prefPedestal","w":45,"d":39,"paths":[[[2124.31,260.05],[2124.04,257.75],[2123.61,255.49]],[[2123.61,255.49],[2122.74,251.98],[2121.48,248.61]],[[2121.48,248.61],[2119.87,246.25],[2117.8,244.28]],[[2117.8,244.28],[2116.15,243.39],[2114.31,243.09]],[[2114.31,243.09],[2111.77,243.09]],[[2111.77,243.09],[2109.26,243.39],[2106.88,244.28]],[[2106.88,244.28],[2104.81,246.25],[2103.2,248.61]],[[2103.2,248.61],[2101.94,251.98],[2101.07,255.49]],[[2101.07,255.49],[2100.45,259.26],[2100.24,263.08]],[[2100.24,263.08],[2100.45,266.9],[2101.07,270.67]],[[2101.07,270.67],[2101.94,274.17],[2103.2,277.55]],[[2103.2,277.55],[2104.81,279.91],[2106.88,281.88]],[[2106.88,281.88],[2109.26,282.77],[2111.77,283.07]],[[2111.77,283.07],[2114.31,283.07]],[[2114.31,283.07],[2116.15,282.76],[2117.8,281.88]],[[2117.8,281.88],[2119.87,279.91],[2121.48,277.55]],[[2121.48,277.55],[2122.74,274.17],[2123.61,270.67]],[[2123.61,270.67],[2124.05,268.34],[2124.32,265.99]],[[2120.43,246.41],[2123.35,240.02]],[[2120.8,247.03],[2128.58,242.98]],[[2121.29,247.81],[2130.41,247.81]],[[2126.1,267.18],[2124.96,268.78],[2125.02,270.75],[2126.26,272.28],[2128.18,272.74],[2129.98,271.94],[2130.93,270.21],[2130.63,268.26],[2129.22,266.89]],[[2129.22,259.27],[2130.63,257.9],[2130.93,255.95],[2129.98,254.22],[2128.18,253.42],[2126.26,253.88],[2125.02,255.41],[2124.96,257.38],[2126.1,258.98]],[[2127.13,265.24],[2128.44,264.49],[2128.95,263.08],[2128.44,261.66],[2127.13,260.91]],[[2118.67,261.76],[2122.91,261.46],[2124.2,261.28],[2125.44,260.9],[2126.92,260.84],[2128.13,261.68],[2128.6,263.08],[2128.13,264.48],[2126.92,265.32],[2125.44,265.25],[2124.2,264.88],[2122.91,264.69],[2118.67,264.4],[2117.74,264.01],[2117.35,263.08],[2117.74,262.15],[2118.67,261.76]],[[2125.14,261.01],[2125.85,259.69],[2126.27,258.25],[2126.58,256.49],[2126.97,255.55],[2127.9,255.17],[2128.83,255.55],[2129.22,256.49],[2129.22,269.67],[2128.83,270.61],[2127.9,270.99],[2126.97,270.61],[2126.58,269.67],[2126.27,267.9],[2125.85,266.47],[2125.14,265.15]],[[2119.64,262.11],[2118.95,262.4],[2118.67,263.08],[2118.95,263.76],[2119.64,264.05],[2125.38,264.45],[2125.73,264.4],[2126.04,264.21],[2126.24,263.92],[2126.32,263.57],[2126.32,262.59],[2126.24,262.24],[2126.04,261.94],[2125.73,261.76],[2125.38,261.71],[2119.64,262.11]],[[2125.33,265.22],[2126.64,265.13],[2127.66,264.33],[2128.05,263.08],[2127.66,261.83],[2126.64,261.03],[2125.33,260.94]],[[2119.64,262.11],[2119.64,264.05]],[[2124.36,264.38],[2124.49,264.36],[2124.6,264.29],[2124.66,264.18],[2124.67,264.04]],[[2124.54,263.08],[2124.58,263.57],[2124.67,264.04]],[[2124.67,262.11],[2124.58,262.59],[2124.54,263.08]],[[2124.67,262.11],[2124.66,261.98],[2124.6,261.87],[2124.49,261.8],[2124.36,261.78]],[[2097.43,254.68],[2096.74,258.85],[2096.51,263.08]],[[2096.51,263.08],[2096.74,267.31],[2097.43,271.48]],[[2097.43,271.48],[2098.44,275.47],[2099.92,279.32]],[[2099.92,279.32],[2101.97,282.32],[2104.61,284.83]],[[2104.61,284.83],[2108.06,286.3],[2111.78,286.8]],[[2111.78,286.8],[2133.5,285.57]],[[2133.5,285.57],[2133.5,240.59]],[[2133.5,240.59],[2111.78,239.36]],[[2111.78,239.36],[2108.06,239.86],[2104.61,241.32]],[[2104.61,241.32],[2101.97,243.84],[2099.92,246.84]],[[2099.92,246.84],[2098.44,250.68],[2097.43,254.68]],[[2123.25,286.15],[2125.65,285.47],[2127.69,284.13],[2129.23,282.24],[2130.15,279.92]],[[2130.15,279.92],[2131.18,271.53],[2131.52,263.08]],[[2131.52,263.08],[2131.18,254.63],[2130.15,246.24]],[[2130.15,246.24],[2129.23,243.92],[2127.69,242.03],[2125.65,240.69],[2123.25,240.01]],[[2116.88,263.08],[2115.86,265.55],[2113.38,266.57],[2110.91,265.55],[2109.89,263.08],[2110.91,260.61],[2113.38,259.58],[2115.86,260.61],[2116.88,263.08]],[[2120.43,279.75],[2123.35,286.14]],[[2120.8,279.13],[2128.58,283.17]],[[2121.29,278.34],[2130.41,278.34]]]},"f510A21C":{"angle":0,"fx":2168.5,"fy":135.5,"mirror":false,"x":2168.648,"y":156.861,"kind":"sink","w":50,"d":100,"paths":[[[2158.15,135.0],[2158.73,135.0]],[[2159.88,133.85],[2159.54,134.66],[2158.73,135.0]],[[2159.88,133.85],[2159.88,97.07]],[[2158.73,95.92],[2159.54,96.25],[2159.88,97.07]],[[2158.73,95.92],[2158.15,95.92]],[[2157.0,97.07],[2157.09,96.63],[2157.34,96.25],[2157.71,96.0],[2158.15,95.92]],[[2157.0,97.07],[2157.0,133.85]],[[2158.15,135.0],[2157.34,134.66],[2157.0,133.85]],[[2178.89,135.0],[2179.46,135.0]],[[2180.62,133.85],[2180.28,134.66],[2179.46,135.0]],[[2180.62,133.85],[2180.62,97.07]],[[2179.46,95.92],[2180.28,96.25],[2180.62,97.07]],[[2179.46,95.92],[2178.89,95.92]],[[2177.74,97.07],[2177.82,96.63],[2178.07,96.25],[2178.45,96.0],[2178.89,95.92]],[[2177.74,97.07],[2177.74,133.85]],[[2178.89,135.0],[2178.07,134.66],[2177.74,133.85]],[[2173.7,135.0],[2174.28,135.0]],[[2175.43,133.85],[2175.09,134.66],[2174.28,135.0]],[[2175.43,133.85],[2175.43,97.07]],[[2174.28,95.92],[2175.09,96.25],[2175.43,97.07]],[[2174.28,95.92],[2173.7,95.92]],[[2172.55,97.07],[2172.64,96.63],[2172.89,96.25],[2173.26,96.0],[2173.7,95.92]],[[2172.55,97.07],[2172.55,133.85]],[[2173.7,135.0],[2172.89,134.66],[2172.55,133.85]],[[2168.52,135.0],[2169.1,135.0]],[[2170.25,133.85],[2169.91,134.66],[2169.1,135.0]],[[2170.25,133.85],[2170.25,97.07]],[[2169.1,95.92],[2169.91,96.25],[2170.25,97.07]],[[2169.1,95.92],[2168.52,95.92]],[[2167.37,97.07],[2167.45,96.63],[2167.7,96.25],[2168.08,96.0],[2168.52,95.92]],[[2167.37,97.07],[2167.37,133.85]],[[2168.52,135.0],[2167.7,134.66],[2167.37,133.85]],[[2163.34,135.0],[2163.91,135.0]],[[2165.06,133.85],[2164.73,134.66],[2163.91,135.0]],[[2165.06,133.85],[2165.06,97.07]],[[2163.91,95.92],[2164.73,96.25],[2165.06,97.07]],[[2163.91,95.92],[2163.34,95.92]],[[2162.18,97.07],[2162.27,96.63],[2162.52,96.25],[2162.89,96.0],[2163.34,95.92]],[[2162.18,97.07],[2162.18,133.85]],[[2163.34,135.0],[2162.52,134.66],[2162.18,133.85]],[[2154.7,135.72],[2154.7,129.81]],[[2152.05,127.16],[2153.92,127.94],[2154.7,129.81]],[[2152.05,127.16],[2151.58,127.16]],[[2151.58,127.16],[2149.71,126.38],[2148.94,124.51]],[[2148.94,124.51],[2148.94,95.65]],[[2148.94,95.65],[2149.14,94.63],[2149.71,93.77],[2150.57,93.2],[2151.58,93.0]],[[2151.58,93.0],[2185.45,93.0]],[[2185.45,93.0],[2187.33,93.77],[2188.1,95.65]],[[2188.1,95.65],[2188.1,124.51]],[[2188.1,124.51],[2187.33,126.38],[2185.45,127.16]],[[2185.45,127.16],[2184.99,127.16]],[[2182.34,129.81],[2183.12,127.94],[2184.99,127.16]],[[2182.34,129.81],[2182.34,135.72]],[[2190.98,176.27],[2190.98,94.72]],[[2186.38,90.12],[2188.17,90.48],[2189.63,91.47],[2190.62,92.93],[2190.98,94.72]],[[2186.38,90.12],[2150.66,90.12]],[[2146.06,94.72],[2146.41,92.96],[2147.4,91.47],[2148.9,90.47],[2150.66,90.12]],[[2146.06,94.72],[2146.06,176.27]],[[2150.66,180.88],[2148.87,180.52],[2147.4,179.53],[2146.42,178.07],[2146.06,176.27]],[[2193.54,184.49],[2193.54,87.81],[2193.37,86.93],[2192.87,86.18],[2192.12,85.68],[2191.24,85.51],[2145.8,85.51],[2144.17,86.18],[2143.5,87.81],[2143.5,183.18],[2144.17,184.81],[2145.8,185.49],[2192.54,185.49],[2193.25,185.2],[2193.54,184.49]],[[2184.07,125.32],[2184.65,125.32]],[[2185.8,124.17],[2185.46,124.98],[2184.65,125.32]],[[2185.8,124.17],[2185.8,97.07]],[[2184.65,95.92],[2185.46,96.25],[2185.8,97.07]],[[2184.65,95.92],[2184.07,95.92]],[[2182.92,97.07],[2183.01,96.63],[2183.26,96.25],[2183.63,96.0],[2184.07,95.92]],[[2182.92,97.07],[2182.92,124.17]],[[2184.07,125.32],[2183.26,124.98],[2182.92,124.17]],[[2152.97,125.32],[2153.54,125.32]],[[2154.7,124.17],[2154.36,124.98],[2153.54,125.32]],[[2154.7,124.17],[2154.7,97.07]],[[2153.54,95.92],[2154.36,96.25],[2154.7,97.07]],[[2153.54,95.92],[2152.97,95.92]],[[2151.82,97.07],[2151.9,96.63],[2152.15,96.25],[2152.53,96.0],[2152.97,95.92]],[[2151.82,97.07],[2151.82,124.17]],[[2152.97,125.32],[2152.15,124.98],[2151.82,124.17]],[[2150.66,180.88],[2186.38,180.88]],[[2190.98,176.27],[2190.62,178.07],[2189.63,179.53],[2188.17,180.52],[2186.38,180.88]],[[2154.7,178.0],[2182.34,178.0]],[[2188.1,172.24],[2187.65,174.48],[2186.42,176.31],[2184.59,177.55],[2182.34,178.0]],[[2188.1,172.24],[2188.1,141.48]],[[2182.34,135.72],[2184.59,136.17],[2186.42,137.41],[2187.65,139.24],[2188.1,141.48]],[[2182.34,135.72],[2154.7,135.72]],[[2148.94,141.48],[2149.37,139.28],[2150.62,137.41],[2152.49,136.16],[2154.7,135.72]],[[2148.94,141.48],[2148.94,172.24]],[[2154.7,178.0],[2152.45,177.55],[2150.62,176.31],[2149.39,174.48],[2148.94,172.24]],[[2165.77,156.86],[2166.61,158.9],[2168.65,159.74],[2170.68,158.9],[2171.53,156.86],[2170.68,154.82],[2168.65,153.98],[2166.61,154.82],[2165.77,156.86]],[[2164.07,156.86],[2164.43,158.64],[2165.41,160.1],[2166.87,161.08],[2168.65,161.44],[2170.43,161.08],[2171.89,160.1],[2172.87,158.64],[2173.23,156.86],[2172.87,155.08],[2171.89,153.62],[2170.43,152.64],[2168.65,152.28],[2166.87,152.64],[2165.41,153.62],[2164.43,155.08],[2164.07,156.86]]]},"f510AA56":{"angle":90,"fx":981.875,"fy":166.25,"mirror":false,"x":987.387,"y":160.278,"kind":"prefWallWC","w":36,"d":54,"paths":[[[986.46,172.58],[988.11,171.9],[989.89,171.67]],[[989.89,148.89],[988.11,148.65],[986.46,147.97]],[[950.23,160.28],[950.62,157.39],[951.74,154.7]],[[951.74,154.7],[953.87,151.81],[956.56,149.43]],[[956.56,149.43],[959.79,147.52],[963.28,146.17]],[[963.28,146.17],[967.51,145.25],[971.83,144.94]],[[971.83,149.05],[976.21,149.93],[979.78,152.34],[982.18,155.91],[983.07,160.28],[982.18,164.65],[979.78,168.22],[976.21,170.63],[971.83,171.51]],[[964.44,150.11],[968.1,149.31],[971.83,149.05]],[[956.56,171.12],[953.87,168.74],[951.74,165.85]],[[951.74,165.85],[950.62,163.16],[950.23,160.28]],[[983.07,174.53],[986.46,172.58]],[[971.83,155.96],[972.01,156.0],[972.15,156.13]],[[972.15,156.13],[972.42,156.66],[972.6,157.22]],[[972.6,157.22],[972.74,157.86],[972.83,158.5]],[[972.83,158.5],[972.9,159.39],[972.92,160.28]],[[972.92,160.28],[972.9,161.17],[972.83,162.06]],[[972.83,162.06],[972.74,162.7],[972.6,163.33]],[[972.6,163.33],[972.42,163.9],[972.15,164.42]],[[972.15,164.42],[972.01,164.55],[971.83,164.6]],[[983.07,174.53],[977.47,175.3],[971.83,175.61]],[[955.29,156.77],[956.9,154.58],[958.94,152.78]],[[954.34,160.28],[954.58,158.46],[955.29,156.77]],[[965.09,158.49],[965.09,160.28]],[[965.09,158.49],[965.42,157.62],[966.25,157.2]],[[966.25,163.35],[965.42,162.93],[965.09,162.06]],[[965.09,162.06],[965.09,160.28]],[[963.28,174.38],[959.79,173.03],[956.56,171.12]],[[958.94,152.78],[961.58,151.22],[964.44,150.11]],[[972.38,156.58],[966.25,157.2]],[[972.38,163.98],[966.25,163.35]],[[971.83,171.51],[968.1,171.24],[964.44,170.44]],[[964.44,170.44],[961.58,169.34],[958.94,167.78]],[[958.94,167.78],[956.9,165.97],[955.29,163.78]],[[955.29,163.78],[954.58,162.09],[954.34,160.28]],[[971.83,175.61],[967.51,175.3],[963.28,174.38]],[[983.07,146.03],[986.46,147.97]],[[971.83,144.94],[977.47,145.25],[983.07,146.03]],[[995.77,172.16],[995.77,148.4]],[[1008.99,172.16],[1008.99,148.4]],[[996.46,172.16],[996.46,148.4]],[[994.56,171.29],[994.56,149.26]],[[993.0,150.99],[993.47,149.25],[994.75,147.99]],[[999.22,175.61],[996.78,174.6],[995.77,172.16]],[[999.91,175.61],[997.47,174.6],[996.46,172.16]],[[998.88,175.61],[1005.53,175.61]],[[998.88,175.61],[995.82,174.35],[994.56,171.29]],[[1008.99,172.16],[1007.97,174.6],[1005.53,175.61]],[[993.0,169.57],[993.0,150.99]],[[994.75,172.57],[993.47,171.3],[993.0,169.57]],[[993.72,171.67],[989.89,171.67]],[[998.88,144.94],[1005.53,144.94]],[[994.56,149.26],[994.89,147.61],[995.82,146.21],[997.22,145.27],[998.88,144.94]],[[993.72,148.89],[989.89,148.89]],[[995.77,148.4],[996.03,147.08],[996.78,145.95],[997.9,145.2],[999.22,144.94]],[[1005.53,144.94],[1007.97,145.95],[1008.99,148.4]],[[996.46,148.4],[996.72,147.08],[997.47,145.95],[998.59,145.2],[999.91,144.94]],[[1003.46,182.79],[1003.72,182.89],[1003.98,183.03]],[[1003.98,183.03],[1003.98,183.35]],[[1001.69,183.16],[1001.69,183.03]],[[1001.69,183.03],[1001.94,182.89],[1002.21,182.79]],[[1003.98,185.12],[1003.72,185.26],[1003.46,185.36]],[[1003.98,185.12],[1003.98,184.8]],[[1002.21,185.36],[1002.35,185.8],[1002.24,186.25]],[[1002.21,185.36],[1002.83,185.36]],[[1002.83,185.36],[1003.46,185.36]],[[1003.42,186.25],[1003.31,185.8],[1003.46,185.36]],[[1003.42,186.25],[1003.56,186.62],[1003.48,187.01],[1003.21,187.3],[1002.83,187.4]],[[1002.83,187.4],[1002.45,187.3],[1002.18,187.01],[1002.11,186.62],[1002.24,186.25]],[[1001.43,184.84],[1001.27,184.63],[1001.16,184.39]],[[1004.62,185.22],[1004.42,185.22]],[[1004.42,185.22],[1004.3,185.01]],[[1004.3,185.01],[1004.3,183.14]],[[1004.3,183.14],[1004.42,182.93]],[[1004.42,182.93],[1004.62,182.93]],[[1001.16,183.76],[1001.13,183.76]],[[1001.11,184.08],[1001.11,183.92],[1001.13,183.76]],[[1001.13,184.39],[1001.11,184.23],[1001.11,184.08]],[[1001.13,184.39],[1001.16,184.39]],[[1001.16,184.39],[1001.16,183.76]],[[1001.16,183.76],[1001.27,183.52],[1001.43,183.31]],[[1004.3,183.35],[1003.98,183.35]],[[1003.98,183.35],[1003.98,184.8]],[[1003.98,184.8],[1004.3,184.8]],[[1002.83,183.35],[1003.35,183.56],[1003.56,184.08],[1003.35,184.59],[1002.83,184.8]],[[1002.83,184.8],[1002.32,184.59],[1002.11,184.08],[1002.32,183.56],[1002.83,183.35]],[[1002.21,185.36],[1001.94,185.26],[1001.69,185.12]],[[1001.69,185.12],[1001.69,184.99]],[[1001.69,184.99],[1001.65,185.08],[1001.56,185.12],[1001.47,185.08],[1001.43,184.99]],[[1001.43,184.99],[1001.43,184.84]],[[1001.43,184.84],[1001.43,183.31]],[[1001.43,183.31],[1001.43,183.16]],[[1001.43,183.16],[1001.47,183.07],[1001.56,183.03],[1001.65,183.07],[1001.69,183.16]],[[1001.69,183.16],[1001.69,184.22]],[[1001.69,184.22],[1001.69,184.99]],[[1007.95,185.28],[1004.64,185.28]],[[1004.64,185.28],[1004.63,185.24],[1004.62,185.21]],[[1004.62,185.21],[1004.62,182.94]],[[1004.62,182.94],[1004.63,182.91],[1004.64,182.87]],[[1004.64,182.87],[1007.95,182.87]],[[1003.46,182.79],[1003.31,182.33],[1003.45,181.87]],[[1003.46,182.79],[1002.83,182.79]],[[1002.83,182.79],[1002.21,182.79]],[[1002.24,181.9],[1002.35,182.35],[1002.21,182.79]],[[1002.24,181.9],[1002.11,181.53],[1002.19,181.14],[1002.45,180.85],[1002.83,180.75]],[[1002.83,180.75],[1003.21,180.85],[1003.48,181.14],[1003.56,181.53],[1003.42,181.9]],[[1008.99,181.89],[1007.95,181.89]],[[1007.95,181.89],[1007.95,186.26]],[[1007.95,186.26],[1008.99,186.26]],[[1008.99,186.26],[1008.99,181.89]],[[1006.3,182.87],[1006.69,182.17],[1006.89,181.45],[1006.01,179.96],[1004.68,178.47],[1004.44,177.07],[1004.68,175.61]],[[983.07,160.28],[984.33,163.33],[987.39,164.6],[990.44,163.33],[991.71,160.28],[990.44,157.22],[987.39,155.96],[984.33,157.22],[983.07,160.28]]]},"f510AA57":{"angle":0,"fx":990.5,"fy":247.5,"mirror":false,"x":988.873,"y":251.719,"kind":"prefPedestal","w":45,"d":39,"paths":[[[999.8,248.69],[999.53,246.39],[999.1,244.13]],[[999.1,244.13],[998.23,240.62],[996.97,237.25]],[[996.97,237.25],[995.36,234.89],[993.29,232.92]],[[993.29,232.92],[991.64,232.03],[989.8,231.73]],[[989.8,231.73],[987.26,231.73]],[[987.26,231.73],[984.74,232.03],[982.37,232.92]],[[982.37,232.92],[980.3,234.89],[978.69,237.25]],[[978.69,237.25],[977.43,240.62],[976.56,244.13]],[[976.56,244.13],[975.93,247.9],[975.72,251.72]],[[975.72,251.72],[975.93,255.54],[976.56,259.31]],[[976.56,259.31],[977.43,262.81],[978.69,266.19]],[[978.69,266.19],[980.3,268.55],[982.37,270.52]],[[982.37,270.52],[984.74,271.41],[987.26,271.71]],[[987.26,271.71],[989.8,271.71]],[[989.8,271.71],[991.64,271.4],[993.29,270.52]],[[993.29,270.52],[995.36,268.55],[996.97,266.19]],[[996.97,266.19],[998.23,262.81],[999.1,259.31]],[[999.1,259.31],[999.54,256.99],[999.81,254.63]],[[995.91,235.05],[998.84,228.66]],[[996.29,235.67],[1004.07,231.62]],[[996.78,236.45],[1005.9,236.45]],[[1001.59,255.82],[1000.44,257.42],[1000.51,259.39],[1001.75,260.92],[1003.67,261.38],[1005.47,260.58],[1006.42,258.85],[1006.12,256.9],[1004.71,255.53]],[[1004.71,247.91],[1006.12,246.54],[1006.42,244.59],[1005.47,242.86],[1003.67,242.06],[1001.75,242.52],[1000.51,244.05],[1000.44,246.02],[1001.59,247.62]],[[1002.62,253.88],[1003.93,253.13],[1004.44,251.72],[1003.93,250.3],[1002.62,249.55]],[[994.16,250.4],[998.4,250.1],[999.68,249.92],[1000.93,249.54],[1002.41,249.48],[1003.62,250.32],[1004.09,251.72],[1003.62,253.12],[1002.41,253.96],[1000.93,253.89],[999.68,253.52],[998.4,253.33],[994.16,253.04],[993.23,252.65],[992.84,251.72],[993.23,250.79],[994.16,250.4]],[[1000.63,249.65],[1001.34,248.33],[1001.76,246.89],[1002.07,245.13],[1002.46,244.19],[1003.39,243.81],[1004.32,244.19],[1004.71,245.13],[1004.71,258.31],[1004.32,259.25],[1003.39,259.63],[1002.46,259.25],[1002.07,258.31],[1001.76,256.54],[1001.34,255.11],[1000.63,253.79]],[[995.12,250.75],[994.44,251.04],[994.16,251.72],[994.44,252.4],[995.12,252.69],[1000.87,253.09],[1001.22,253.04],[1001.53,252.85],[1001.73,252.56],[1001.81,252.21],[1001.81,251.23],[1001.73,250.88],[1001.53,250.58],[1001.22,250.4],[1000.87,250.35],[995.12,250.75]],[[1000.82,253.86],[1002.13,253.77],[1003.15,252.97],[1003.54,251.72],[1003.15,250.47],[1002.13,249.67],[1000.82,249.58]],[[995.12,250.75],[995.12,252.69]],[[999.85,253.02],[999.98,253.0],[1000.09,252.93],[1000.15,252.82],[1000.16,252.68]],[[1000.03,251.72],[1000.07,252.21],[1000.16,252.68]],[[1000.16,250.75],[1000.07,251.23],[1000.03,251.72]],[[1000.16,250.75],[1000.15,250.62],[1000.09,250.51],[999.98,250.44],[999.85,250.42]],[[972.92,243.32],[972.23,247.49],[972.0,251.72]],[[972.0,251.72],[972.23,255.95],[972.92,260.12]],[[972.92,260.12],[973.93,264.11],[975.41,267.96]],[[975.41,267.96],[977.46,270.96],[980.1,273.47]],[[980.1,273.47],[983.55,274.94],[987.27,275.44]],[[987.27,275.44],[1008.99,274.21]],[[1008.99,274.21],[1008.99,229.23]],[[1008.99,229.23],[987.27,228.0]],[[987.27,228.0],[983.55,228.5],[980.1,229.96]],[[980.1,229.96],[977.46,232.48],[975.41,235.48]],[[975.41,235.48],[973.93,239.32],[972.92,243.32]],[[998.74,274.79],[1001.14,274.11],[1003.18,272.77],[1004.72,270.88],[1005.64,268.56]],[[1005.64,268.56],[1006.67,260.17],[1007.01,251.72]],[[1007.01,251.72],[1006.67,243.27],[1005.64,234.88]],[[1005.64,234.88],[1004.72,232.56],[1003.18,230.67],[1001.14,229.33],[998.74,228.65]],[[992.37,251.72],[991.34,254.19],[988.87,255.21],[986.4,254.19],[985.38,251.72],[986.4,249.25],[988.87,248.22],[991.34,249.25],[992.37,251.72]],[[995.91,268.39],[998.84,274.78]],[[996.29,267.77],[1004.07,271.81]],[[996.78,266.98],[1005.9,266.98]]]},"f510AA58":{"angle":0,"fx":969,"fy":50,"mirror":false,"x":993.274,"y":26.186,"kind":"shower","w":80,"d":80,"paths":[[[1002.28,18.9],[1002.22,81.11]],[[935.62,18.83],[935.56,81.04]],[[937.78,83.27],[999.99,83.33]],[[1002.22,81.11],[1002.05,81.96],[1001.57,82.68],[1000.85,83.16],[999.99,83.33]],[[937.78,83.27],[936.21,82.62],[935.56,81.04]],[[1000.06,16.67],[1001.63,17.32],[1002.28,18.9]],[[977.23,16.65],[1000.06,16.67]],[[935.62,18.83],[936.28,17.26],[937.85,16.61]],[[937.85,16.61],[960.68,16.63]],[[977.16,14.43],[977.28,15.94],[977.09,17.43]],[[969.13,15.79],[970.02,16.79]],[[979.05,10.8],[977.44,12.4]],[[972.69,10.8],[974.3,12.4]],[[975.87,9.98],[972.65,9.97]],[[972.66,10.76],[975.87,10.76]],[[972.69,10.8],[972.66,10.75],[972.65,10.7]],[[972.65,10.7],[972.65,9.97]],[[975.87,9.98],[979.1,9.98]],[[979.08,10.76],[975.87,10.76]],[[979.1,10.7],[979.09,10.76],[979.05,10.8]],[[979.1,10.7],[979.1,9.98]],[[970.98,15.26],[974.16,14.98]],[[968.96,11.95],[970.0,12.38],[970.43,13.42],[970.0,14.46],[968.96,14.9]],[[970.98,15.35],[968.96,15.35]],[[970.98,15.26],[970.98,15.35]],[[970.43,13.35],[970.52,15.35]],[[968.96,12.04],[969.94,12.45],[970.34,13.42],[969.93,14.4],[968.96,14.8]],[[968.96,15.72],[969.05,15.74],[969.13,15.79]],[[975.87,12.46],[977.3,12.46]],[[977.08,12.46],[977.3,12.46]],[[977.44,12.4],[977.37,12.45],[977.3,12.46]],[[975.87,12.46],[974.44,12.46]],[[974.66,12.46],[974.44,12.46]],[[974.44,12.46],[974.36,12.45],[974.3,12.4]],[[974.58,14.52],[974.46,14.84],[974.16,14.98]],[[977.08,12.46],[977.08,12.79]],[[974.66,12.46],[974.66,12.79]],[[974.58,14.43],[977.16,14.43]],[[975.87,14.36],[977.23,14.36]],[[975.87,12.79],[977.23,12.79]],[[976.81,14.16],[976.38,14.16]],[[976.81,12.99],[976.38,12.99]],[[976.81,12.99],[976.91,12.88],[977.06,12.83],[977.21,12.86],[977.32,12.96]],[[977.23,12.79],[977.34,12.99]],[[977.34,14.16],[977.23,14.28],[977.07,14.32],[976.92,14.28],[976.81,14.16]],[[977.23,14.36],[977.34,14.16]],[[977.32,12.96],[977.32,14.19]],[[977.34,12.99],[977.34,14.16]],[[976.81,14.36],[976.81,14.43]],[[976.81,12.99],[976.81,14.16]],[[974.42,12.96],[974.53,12.86],[974.68,12.83],[974.83,12.88],[974.93,12.99]],[[975.36,12.99],[975.6,12.87],[975.87,12.83]],[[974.51,12.79],[974.39,12.99]],[[975.87,12.83],[976.14,12.87],[976.38,12.99]],[[975.87,12.79],[974.51,12.79]],[[974.93,12.99],[975.36,12.99]],[[974.93,14.16],[975.35,14.16]],[[975.87,14.36],[974.51,14.36]],[[975.36,12.99],[975.35,14.16]],[[975.87,14.32],[975.6,14.28],[975.35,14.16]],[[974.58,14.43],[974.58,14.52]],[[974.51,14.36],[974.39,14.16]],[[974.39,12.99],[974.39,14.16]],[[974.92,14.36],[974.92,14.43]],[[974.93,12.99],[974.93,14.16]],[[974.93,14.16],[974.82,14.28],[974.66,14.32],[974.5,14.27],[974.39,14.16]],[[974.42,12.96],[974.41,14.19]],[[976.38,14.16],[976.14,14.28],[975.87,14.32]],[[976.38,12.99],[976.38,14.16]],[[975.22,21.64],[975.4,22.09],[975.86,22.28],[976.32,22.09],[976.51,21.64],[976.32,21.18],[975.86,20.99],[975.4,21.18],[975.22,21.64]],[[978.81,21.64],[978.72,21.97],[978.47,22.21],[978.14,22.28],[977.81,22.18]],[[977.0,22.19],[977.0,21.09]],[[970.87,19.15],[970.39,22.76]],[[973.91,22.18],[973.58,22.28],[973.25,22.2],[973.0,21.96],[972.91,21.63]],[[974.72,22.19],[974.72,21.08]],[[974.03,17.07],[974.24,17.04],[974.44,17.1],[974.59,17.24],[974.66,17.43]],[[974.72,21.08],[974.32,21.21],[973.91,21.09]],[[971.78,17.98],[974.03,17.07]],[[972.91,21.63],[973.0,21.31],[973.25,21.07],[973.58,20.99],[973.91,21.09]],[[970.87,19.15],[971.16,18.44],[971.78,17.98]],[[969.18,21.15],[969.58,19.76],[970.19,18.45]],[[970.02,16.79],[970.37,17.59],[970.19,18.45]],[[969.18,21.15],[969.1,21.28],[968.95,21.34]],[[976.78,20.62],[975.86,20.62]],[[975.86,20.1],[976.67,20.1]],[[976.78,20.62],[976.91,20.85],[977.0,21.09]],[[976.51,20.62],[976.51,20.1]],[[976.89,19.9],[976.82,20.04],[976.67,20.1]],[[976.89,19.9],[977.15,18.12]],[[977.15,17.66],[977.15,18.12]],[[977.81,21.1],[978.14,21.0],[978.47,21.07],[978.72,21.31],[978.81,21.64]],[[977.81,21.1],[977.41,21.21],[977.0,21.09]],[[975.86,20.1],[975.06,20.1]],[[974.94,20.62],[975.86,20.62]],[[974.72,21.08],[974.81,20.85],[974.94,20.62]],[[975.22,20.62],[975.22,20.1]],[[975.06,20.1],[974.91,20.04],[974.83,19.9]],[[974.83,19.9],[974.57,18.12]],[[974.57,17.66],[974.57,18.12]],[[977.15,17.47],[975.86,17.47]],[[977.15,17.66],[975.86,17.66]],[[977.15,17.47],[977.18,17.57],[977.15,17.66]],[[975.86,17.47],[974.58,17.47]],[[975.86,17.66],[974.58,17.66]],[[974.58,17.66],[974.55,17.56],[974.58,17.47]],[[974.57,18.12],[977.15,18.12]],[[973.91,22.18],[974.32,22.06],[974.72,22.19]],[[970.39,22.76],[969.87,23.59],[968.95,23.92]],[[977.0,22.19],[976.91,22.43],[976.78,22.65]],[[977.0,22.19],[977.4,22.06],[977.81,22.18]],[[974.94,22.65],[974.81,22.43],[974.72,22.19]],[[975.11,22.88],[976.61,22.88]],[[976.67,22.65],[975.05,22.65]],[[976.49,22.93],[976.54,22.89],[976.61,22.88]],[[976.49,22.93],[976.19,23.1],[975.86,23.16]],[[976.78,22.65],[976.67,22.65]],[[976.67,22.65],[976.75,22.69],[976.78,22.77],[976.75,22.85],[976.67,22.88]],[[976.61,22.88],[976.67,22.88]],[[975.86,23.16],[975.52,23.1],[975.23,22.92]],[[975.11,22.88],[975.17,22.89],[975.23,22.92]],[[975.05,22.88],[974.97,22.85],[974.94,22.77],[974.97,22.68],[975.05,22.65]],[[974.94,22.65],[975.05,22.65]],[[975.11,22.88],[975.05,22.88]],[[960.81,17.42],[960.63,15.92],[960.76,14.42]],[[968.78,15.79],[967.89,16.79]],[[958.87,10.78],[960.48,12.38]],[[965.23,10.79],[963.62,12.39]],[[962.05,9.96],[965.28,9.97]],[[965.26,10.75],[962.05,10.75]],[[965.28,10.69],[965.27,10.74],[965.23,10.79]],[[965.28,10.69],[965.28,9.97]],[[962.05,9.96],[958.83,9.96]],[[958.84,10.74],[962.05,10.75]],[[958.87,10.78],[958.84,10.74],[958.83,10.68]],[[958.83,10.68],[958.83,9.96]],[[966.93,15.25],[963.76,14.97]],[[968.96,14.9],[967.91,14.46],[967.48,13.42],[967.92,12.38],[968.96,11.95]],[[966.93,15.35],[968.96,15.35]],[[966.93,15.25],[966.93,15.35]],[[967.49,13.35],[967.39,15.35]],[[968.96,14.8],[967.98,14.4],[967.58,13.42],[967.98,12.44],[968.96,12.04]],[[968.78,15.79],[968.86,15.74],[968.96,15.72]],[[962.05,12.45],[960.62,12.45]],[[960.84,12.45],[960.62,12.45]],[[960.62,12.45],[960.54,12.43],[960.48,12.38]],[[962.05,12.45],[963.48,12.45]],[[963.26,12.45],[963.48,12.45]],[[963.62,12.39],[963.55,12.43],[963.48,12.45]],[[963.76,14.97],[963.46,14.82],[963.34,14.51]],[[960.84,12.45],[960.84,12.78]],[[963.26,12.45],[963.26,12.78]],[[963.34,14.42],[960.76,14.42]],[[962.05,14.35],[960.69,14.34]],[[962.05,12.78],[960.69,12.78]],[[961.11,14.14],[961.53,14.15]],[[961.11,12.98],[961.54,12.98]],[[960.6,12.94],[960.71,12.85],[960.86,12.82],[961.01,12.87],[961.11,12.98]],[[960.69,12.78],[960.57,12.98]],[[961.11,14.14],[961.0,14.26],[960.84,14.3],[960.68,14.26],[960.57,14.14]],[[960.69,14.34],[960.57,14.14]],[[960.6,12.94],[960.59,14.18]],[[960.57,12.98],[960.57,14.14]],[[961.1,14.34],[961.1,14.42]],[[961.11,12.98],[961.11,14.14]],[[962.99,12.98],[963.09,12.87],[963.24,12.82],[963.39,12.85],[963.5,12.95]],[[962.05,12.82],[962.32,12.86],[962.56,12.98]],[[963.41,12.78],[963.52,12.98]],[[961.54,12.98],[961.78,12.86],[962.05,12.82]],[[962.05,12.78],[963.41,12.78]],[[962.99,12.98],[962.56,12.98]],[[962.99,14.15],[962.56,14.15]],[[962.05,14.35],[963.41,14.35]],[[962.56,12.98],[962.56,14.15]],[[962.56,14.15],[962.32,14.26],[962.05,14.31]],[[963.34,14.42],[963.34,14.51]],[[963.41,14.35],[963.52,14.15]],[[963.52,12.98],[963.52,14.15]],[[962.99,14.35],[962.99,14.42]],[[962.99,12.98],[962.99,14.15]],[[963.52,14.15],[963.41,14.26],[963.25,14.31],[963.1,14.26],[962.99,14.15]],[[963.5,12.95],[963.5,14.18]],[[962.05,14.31],[961.78,14.26],[961.53,14.15]],[[961.54,12.98],[961.53,14.15]],[[961.4,21.62],[961.58,22.08],[962.04,22.27],[962.5,22.08],[962.69,21.62],[962.5,21.17],[962.04,20.98],[961.58,21.17],[961.4,21.62]],[[960.09,22.16],[959.76,22.27],[959.43,22.19],[959.18,21.95],[959.09,21.62]],[[960.9,22.18],[960.9,21.07]],[[967.04,19.15],[967.51,22.76]],[[964.99,21.63],[964.9,21.96],[964.65,22.19],[964.32,22.27],[963.99,22.17]],[[963.18,22.18],[963.18,21.07]],[[963.25,17.42],[963.32,17.23],[963.47,17.08],[963.67,17.02],[963.88,17.06]],[[963.99,21.08],[963.59,21.2],[963.18,21.07]],[[966.13,17.97],[963.88,17.06]],[[963.99,21.08],[964.32,20.98],[964.65,21.06],[964.9,21.3],[964.99,21.63]],[[966.13,17.97],[966.74,18.44],[967.04,19.15]],[[967.71,18.45],[968.33,19.76],[968.73,21.15]],[[967.71,18.45],[967.53,17.59],[967.89,16.79]],[[968.95,21.34],[968.8,21.28],[968.73,21.15]],[[961.12,20.61],[962.04,20.61]],[[962.04,20.09],[961.24,20.08]],[[960.9,21.07],[960.99,20.83],[961.12,20.61]],[[961.4,20.61],[961.4,20.08]],[[961.24,20.08],[961.09,20.03],[961.01,19.89]],[[961.01,19.89],[960.75,18.1]],[[960.75,17.64],[960.75,18.1]],[[959.09,21.62],[959.18,21.29],[959.43,21.06],[959.76,20.98],[960.09,21.08]],[[960.9,21.07],[960.5,21.2],[960.09,21.08]],[[962.04,20.09],[962.85,20.09]],[[962.96,20.61],[962.04,20.61]],[[962.96,20.61],[963.09,20.83],[963.18,21.07]],[[962.69,20.61],[962.69,20.09]],[[963.07,19.89],[963.0,20.03],[962.85,20.09]],[[963.07,19.89],[963.33,18.11]],[[963.33,17.64],[963.33,18.11]],[[960.76,17.46],[962.04,17.46]],[[960.76,17.64],[962.04,17.64]],[[960.76,17.64],[960.73,17.55],[960.76,17.46]],[[962.04,17.46],[963.33,17.46]],[[962.04,17.64],[963.33,17.64]],[[963.33,17.46],[963.36,17.55],[963.33,17.64]],[[963.33,18.11],[960.75,18.1]],[[963.18,22.18],[963.58,22.05],[963.99,22.17]],[[968.95,23.92],[968.03,23.59],[967.51,22.76]],[[961.12,22.64],[960.99,22.41],[960.9,22.18]],[[960.09,22.16],[960.49,22.05],[960.9,22.18]],[[963.18,22.18],[963.09,22.42],[962.96,22.64]],[[962.79,22.87],[961.29,22.87]],[[961.23,22.64],[962.85,22.64]],[[961.29,22.87],[961.35,22.88],[961.41,22.91]],[[962.04,23.14],[961.7,23.08],[961.41,22.91]],[[961.12,22.64],[961.23,22.64]],[[961.23,22.87],[961.15,22.83],[961.12,22.75],[961.15,22.67],[961.23,22.64]],[[961.29,22.87],[961.23,22.87]],[[962.67,22.91],[962.37,23.08],[962.04,23.14]],[[962.67,22.91],[962.72,22.88],[962.79,22.87]],[[962.85,22.64],[962.93,22.67],[962.96,22.75],[962.93,22.83],[962.85,22.87]],[[962.96,22.64],[962.85,22.64]],[[962.79,22.87],[962.85,22.87]],[[989.02,26.19],[990.27,29.19],[993.27,30.44],[996.28,29.19],[997.53,26.19],[996.28,23.18],[993.27,21.93],[990.27,23.18],[989.02,26.19]],[[993.27,30.44],[993.26,42.94]],[[990.26,29.19],[981.42,38.02]],[[989.02,26.18],[976.52,26.17]],[[1008.96,10.01],[928.96,9.93],[928.88,89.93],[1008.88,90.01],[1008.96,10.01]]]},"f510AA5E":{"angle":0,"fx":1082.75,"fy":37.125,"mirror":false,"x":1076.746,"y":31.602,"kind":"prefWallWC","w":36,"d":54,"paths":[[[1089.05,32.53],[1088.37,30.87],[1088.14,29.1]],[[1065.35,29.1],[1065.12,30.87],[1064.44,32.53]],[[1076.75,68.75],[1073.86,68.37],[1071.17,67.25]],[[1071.17,67.25],[1068.28,65.12],[1065.9,62.43]],[[1065.9,62.43],[1063.99,59.2],[1062.64,55.71]],[[1062.64,55.71],[1061.72,51.48],[1061.41,47.15]],[[1065.51,47.15],[1066.4,42.78],[1068.8,39.21],[1072.37,36.8],[1076.75,35.92],[1081.12,36.8],[1084.69,39.21],[1087.1,42.78],[1087.98,47.15]],[[1066.58,54.55],[1065.78,50.89],[1065.51,47.15]],[[1087.59,62.43],[1085.21,65.12],[1082.32,67.25]],[[1082.32,67.25],[1079.63,68.37],[1076.75,68.75]],[[1090.99,35.92],[1089.05,32.53]],[[1072.42,47.15],[1072.47,46.97],[1072.6,46.84]],[[1072.6,46.84],[1073.13,46.57],[1073.69,46.39]],[[1073.69,46.39],[1074.32,46.25],[1074.97,46.16]],[[1074.97,46.16],[1075.86,46.09],[1076.75,46.07]],[[1076.75,46.07],[1077.64,46.09],[1078.52,46.16]],[[1078.52,46.16],[1079.17,46.25],[1079.8,46.39]],[[1079.8,46.39],[1080.36,46.57],[1080.89,46.84]],[[1080.89,46.84],[1081.02,46.97],[1081.07,47.15]],[[1090.99,35.92],[1091.77,41.52],[1092.08,47.15]],[[1073.24,63.7],[1071.05,62.09],[1069.25,60.05]],[[1076.75,64.65],[1074.93,64.41],[1073.24,63.7]],[[1074.96,53.9],[1076.75,53.9]],[[1074.96,53.9],[1074.09,53.57],[1073.67,52.74]],[[1079.82,52.74],[1079.4,53.57],[1078.53,53.9]],[[1078.53,53.9],[1076.75,53.9]],[[1090.85,55.71],[1089.5,59.2],[1087.59,62.43]],[[1069.25,60.05],[1067.68,57.41],[1066.58,54.55]],[[1073.04,46.61],[1073.67,52.74]],[[1080.45,46.61],[1079.82,52.74]],[[1087.98,47.15],[1087.71,50.89],[1086.91,54.55]],[[1086.91,54.55],[1085.81,57.41],[1084.24,60.05]],[[1084.24,60.05],[1082.44,62.09],[1080.25,63.7]],[[1080.25,63.7],[1078.56,64.41],[1076.75,64.65]],[[1092.08,47.15],[1091.77,51.48],[1090.85,55.71]],[[1062.5,35.92],[1064.44,32.53]],[[1061.41,47.15],[1061.72,41.52],[1062.5,35.92]],[[1088.63,23.22],[1064.87,23.22]],[[1088.63,10.0],[1064.87,10.0]],[[1088.63,22.53],[1064.87,22.53]],[[1087.76,24.43],[1065.73,24.43]],[[1067.46,25.99],[1065.72,25.52],[1064.45,24.24]],[[1092.08,19.77],[1091.07,22.21],[1088.63,23.22]],[[1092.08,19.07],[1091.07,21.52],[1088.63,22.53]],[[1092.08,20.11],[1092.08,13.46]],[[1092.08,20.11],[1090.82,23.17],[1087.76,24.43]],[[1088.63,10.0],[1091.07,11.01],[1092.08,13.46]],[[1086.03,25.99],[1067.46,25.99]],[[1089.04,24.24],[1087.77,25.52],[1086.03,25.99]],[[1088.14,25.27],[1088.14,29.1]],[[1061.41,20.11],[1061.41,13.46]],[[1065.73,24.43],[1062.68,23.17],[1061.41,20.11]],[[1065.35,25.27],[1065.35,29.1]],[[1064.87,23.22],[1062.42,22.21],[1061.41,19.77]],[[1061.41,13.46],[1062.42,11.01],[1064.87,10.0]],[[1064.87,22.53],[1062.42,21.52],[1061.41,19.07]],[[1099.26,15.53],[1099.36,15.26],[1099.5,15.01]],[[1099.5,15.01],[1099.82,15.01]],[[1099.63,17.3],[1099.5,17.3]],[[1099.5,17.3],[1099.36,17.05],[1099.25,16.78]],[[1101.58,15.01],[1101.72,15.26],[1101.83,15.53]],[[1101.58,15.01],[1101.27,15.01]],[[1101.83,16.78],[1102.27,16.64],[1102.72,16.75]],[[1101.83,16.78],[1101.83,16.16]],[[1101.83,16.16],[1101.83,15.53]],[[1102.72,15.57],[1102.27,15.68],[1101.83,15.53]],[[1102.72,15.57],[1103.09,15.43],[1103.48,15.51],[1103.76,15.78],[1103.87,16.16]],[[1103.87,16.16],[1103.76,16.54],[1103.48,16.8],[1103.09,16.88],[1102.72,16.75]],[[1101.31,17.56],[1101.1,17.72],[1100.86,17.83]],[[1101.69,14.37],[1101.69,14.57]],[[1101.69,14.57],[1101.48,14.69]],[[1101.48,14.69],[1099.6,14.69]],[[1099.6,14.69],[1099.4,14.57]],[[1099.4,14.57],[1099.4,14.37]],[[1100.23,17.83],[1100.23,17.86]],[[1100.54,17.88],[1100.39,17.88],[1100.23,17.86]],[[1100.86,17.86],[1100.7,17.88],[1100.54,17.88]],[[1100.86,17.86],[1100.86,17.83]],[[1100.86,17.83],[1100.23,17.83]],[[1100.23,17.83],[1099.99,17.72],[1099.78,17.56]],[[1099.82,14.69],[1099.82,15.01]],[[1099.82,15.01],[1101.27,15.01]],[[1101.27,15.01],[1101.27,14.69]],[[1099.82,16.16],[1100.03,15.64],[1100.54,15.43],[1101.06,15.64],[1101.27,16.16]],[[1101.27,16.16],[1101.06,16.67],[1100.54,16.88],[1100.03,16.67],[1099.82,16.16]],[[1101.83,16.78],[1101.72,17.05],[1101.58,17.3]],[[1101.58,17.3],[1101.45,17.3]],[[1101.45,17.3],[1101.55,17.34],[1101.58,17.43],[1101.55,17.52],[1101.45,17.56]],[[1101.45,17.56],[1101.31,17.56]],[[1101.31,17.56],[1099.78,17.56]],[[1099.78,17.56],[1099.63,17.56]],[[1099.63,17.56],[1099.54,17.52],[1099.5,17.43],[1099.54,17.34],[1099.63,17.3]],[[1099.63,17.3],[1100.69,17.3]],[[1100.69,17.3],[1101.45,17.3]],[[1101.74,11.04],[1101.74,14.34]],[[1101.74,14.34],[1101.71,14.36],[1101.68,14.37]],[[1101.68,14.37],[1099.41,14.37]],[[1099.41,14.37],[1099.37,14.36],[1099.34,14.34]],[[1099.34,14.34],[1099.34,11.04]],[[1099.25,15.53],[1098.8,15.68],[1098.33,15.54]],[[1099.25,15.53],[1099.25,16.16]],[[1099.25,16.16],[1099.25,16.78]],[[1098.37,16.75],[1098.82,16.64],[1099.25,16.78]],[[1098.37,16.75],[1098.0,16.88],[1097.61,16.8],[1097.32,16.54],[1097.21,16.16]],[[1097.21,16.16],[1097.32,15.78],[1097.61,15.51],[1098.0,15.43],[1098.37,15.56]],[[1098.36,10.0],[1098.36,11.04]],[[1098.36,11.04],[1102.73,11.04]],[[1102.73,11.04],[1102.73,10.0]],[[1102.73,10.0],[1098.36,10.0]],[[1099.34,12.69],[1098.64,12.3],[1097.92,12.1],[1096.43,12.98],[1094.94,14.31],[1093.54,14.55],[1092.08,14.31]],[[1072.43,31.6],[1073.69,34.66],[1076.75,35.92],[1079.8,34.66],[1081.07,31.6],[1079.8,28.55],[1076.75,27.28],[1073.69,28.55],[1072.43,31.6]]]},"f510AA5F":{"angle":0,"fx":1208.25,"fy":37.125,"mirror":false,"x":1202.246,"y":31.602,"kind":"prefWallWC","w":36,"d":54,"paths":[[[1214.55,32.53],[1213.87,30.87],[1213.64,29.1]],[[1190.85,29.1],[1190.62,30.87],[1189.94,32.53]],[[1202.25,68.75],[1199.36,68.37],[1196.67,67.25]],[[1196.67,67.25],[1193.78,65.12],[1191.4,62.43]],[[1191.4,62.43],[1189.49,59.2],[1188.14,55.71]],[[1188.14,55.71],[1187.22,51.48],[1186.91,47.15]],[[1191.01,47.15],[1191.9,42.78],[1194.3,39.21],[1197.87,36.8],[1202.25,35.92],[1206.62,36.8],[1210.19,39.21],[1212.6,42.78],[1213.48,47.15]],[[1192.08,54.55],[1191.28,50.89],[1191.01,47.15]],[[1213.09,62.43],[1210.71,65.12],[1207.82,67.25]],[[1207.82,67.25],[1205.13,68.37],[1202.25,68.75]],[[1216.49,35.92],[1214.55,32.53]],[[1197.92,47.15],[1197.97,46.97],[1198.1,46.84]],[[1198.1,46.84],[1198.63,46.57],[1199.19,46.39]],[[1199.19,46.39],[1199.82,46.25],[1200.47,46.16]],[[1200.47,46.16],[1201.36,46.09],[1202.25,46.07]],[[1202.25,46.07],[1203.14,46.09],[1204.02,46.16]],[[1204.02,46.16],[1204.67,46.25],[1205.3,46.39]],[[1205.3,46.39],[1205.86,46.57],[1206.39,46.84]],[[1206.39,46.84],[1206.52,46.97],[1206.57,47.15]],[[1216.49,35.92],[1217.27,41.52],[1217.58,47.15]],[[1198.74,63.7],[1196.55,62.09],[1194.75,60.05]],[[1202.25,64.65],[1200.43,64.41],[1198.74,63.7]],[[1200.46,53.9],[1202.25,53.9]],[[1200.46,53.9],[1199.59,53.57],[1199.17,52.74]],[[1205.32,52.74],[1204.9,53.57],[1204.03,53.9]],[[1204.03,53.9],[1202.25,53.9]],[[1216.35,55.71],[1215.0,59.2],[1213.09,62.43]],[[1194.75,60.05],[1193.18,57.41],[1192.08,54.55]],[[1198.54,46.61],[1199.17,52.74]],[[1205.95,46.61],[1205.32,52.74]],[[1213.48,47.15],[1213.21,50.89],[1212.41,54.55]],[[1212.41,54.55],[1211.31,57.41],[1209.74,60.05]],[[1209.74,60.05],[1207.94,62.09],[1205.75,63.7]],[[1205.75,63.7],[1204.06,64.41],[1202.25,64.65]],[[1217.58,47.15],[1217.27,51.48],[1216.35,55.71]],[[1188.0,35.92],[1189.94,32.53]],[[1186.91,47.15],[1187.22,41.52],[1188.0,35.92]],[[1214.13,23.22],[1190.37,23.22]],[[1214.13,10.0],[1190.37,10.0]],[[1214.13,22.53],[1190.37,22.53]],[[1213.26,24.43],[1191.23,24.43]],[[1192.96,25.99],[1191.22,25.52],[1189.95,24.24]],[[1217.58,19.77],[1216.57,22.21],[1214.13,23.22]],[[1217.58,19.07],[1216.57,21.52],[1214.13,22.53]],[[1217.58,20.11],[1217.58,13.46]],[[1217.58,20.11],[1216.32,23.17],[1213.26,24.43]],[[1214.13,10.0],[1216.57,11.01],[1217.58,13.46]],[[1211.53,25.99],[1192.96,25.99]],[[1214.54,24.24],[1213.27,25.52],[1211.53,25.99]],[[1213.64,25.27],[1213.64,29.1]],[[1186.91,20.11],[1186.91,13.46]],[[1191.23,24.43],[1188.18,23.17],[1186.91,20.11]],[[1190.85,25.27],[1190.85,29.1]],[[1190.37,23.22],[1187.92,22.21],[1186.91,19.77]],[[1186.91,13.46],[1187.92,11.01],[1190.37,10.0]],[[1190.37,22.53],[1187.92,21.52],[1186.91,19.07]],[[1224.76,15.53],[1224.86,15.26],[1225.0,15.01]],[[1225.0,15.01],[1225.32,15.01]],[[1225.13,17.3],[1225.0,17.3]],[[1225.0,17.3],[1224.86,17.05],[1224.75,16.78]],[[1227.08,15.01],[1227.22,15.26],[1227.33,15.53]],[[1227.08,15.01],[1226.77,15.01]],[[1227.33,16.78],[1227.77,16.64],[1228.22,16.75]],[[1227.33,16.78],[1227.33,16.16]],[[1227.33,16.16],[1227.33,15.53]],[[1228.22,15.57],[1227.77,15.68],[1227.33,15.53]],[[1228.22,15.57],[1228.59,15.43],[1228.98,15.51],[1229.26,15.78],[1229.37,16.16]],[[1229.37,16.16],[1229.26,16.54],[1228.98,16.8],[1228.59,16.88],[1228.22,16.75]],[[1226.81,17.56],[1226.6,17.72],[1226.36,17.83]],[[1227.19,14.37],[1227.19,14.57]],[[1227.19,14.57],[1226.98,14.69]],[[1226.98,14.69],[1225.1,14.69]],[[1225.1,14.69],[1224.9,14.57]],[[1224.9,14.57],[1224.9,14.37]],[[1225.73,17.83],[1225.73,17.86]],[[1226.04,17.88],[1225.89,17.88],[1225.73,17.86]],[[1226.36,17.86],[1226.2,17.88],[1226.04,17.88]],[[1226.36,17.86],[1226.36,17.83]],[[1226.36,17.83],[1225.73,17.83]],[[1225.73,17.83],[1225.49,17.72],[1225.28,17.56]],[[1225.32,14.69],[1225.32,15.01]],[[1225.32,15.01],[1226.77,15.01]],[[1226.77,15.01],[1226.77,14.69]],[[1225.32,16.16],[1225.53,15.64],[1226.04,15.43],[1226.56,15.64],[1226.77,16.16]],[[1226.77,16.16],[1226.56,16.67],[1226.04,16.88],[1225.53,16.67],[1225.32,16.16]],[[1227.33,16.78],[1227.22,17.05],[1227.08,17.3]],[[1227.08,17.3],[1226.95,17.3]],[[1226.95,17.3],[1227.05,17.34],[1227.08,17.43],[1227.05,17.52],[1226.95,17.56]],[[1226.95,17.56],[1226.81,17.56]],[[1226.81,17.56],[1225.28,17.56]],[[1225.28,17.56],[1225.13,17.56]],[[1225.13,17.56],[1225.04,17.52],[1225.0,17.43],[1225.04,17.34],[1225.13,17.3]],[[1225.13,17.3],[1226.19,17.3]],[[1226.19,17.3],[1226.95,17.3]],[[1227.24,11.04],[1227.24,14.34]],[[1227.24,14.34],[1227.21,14.36],[1227.18,14.37]],[[1227.18,14.37],[1224.91,14.37]],[[1224.91,14.37],[1224.87,14.36],[1224.84,14.34]],[[1224.84,14.34],[1224.84,11.04]],[[1224.75,15.53],[1224.3,15.68],[1223.83,15.54]],[[1224.75,15.53],[1224.75,16.16]],[[1224.75,16.16],[1224.75,16.78]],[[1223.87,16.75],[1224.32,16.64],[1224.75,16.78]],[[1223.87,16.75],[1223.5,16.88],[1223.11,16.8],[1222.82,16.54],[1222.71,16.16]],[[1222.71,16.16],[1222.82,15.78],[1223.11,15.51],[1223.5,15.43],[1223.87,15.56]],[[1223.86,10.0],[1223.86,11.04]],[[1223.86,11.04],[1228.23,11.04]],[[1228.23,11.04],[1228.23,10.0]],[[1228.23,10.0],[1223.86,10.0]],[[1224.84,12.69],[1224.14,12.3],[1223.42,12.1],[1221.93,12.98],[1220.44,14.31],[1219.04,14.55],[1217.58,14.31]],[[1197.93,31.6],[1199.19,34.66],[1202.25,35.92],[1205.3,34.66],[1206.57,31.6],[1205.3,28.55],[1202.25,27.28],[1199.19,28.55],[1197.93,31.6]]]},"f510AA60":{"angle":0,"fx":1243.5,"fy":256.75,"mirror":false,"x":1241.882,"y":261.002,"kind":"prefPedestal","w":45,"d":39,"paths":[[[1252.81,257.97],[1252.54,255.68],[1252.11,253.41]],[[1252.11,253.41],[1251.24,249.91],[1249.98,246.53]],[[1249.98,246.53],[1248.37,244.17],[1246.3,242.2]],[[1246.3,242.2],[1244.65,241.32],[1242.81,241.01]],[[1242.81,241.01],[1240.27,241.01]],[[1240.27,241.01],[1237.75,241.31],[1235.38,242.2]],[[1235.38,242.2],[1233.31,244.17],[1231.7,246.53]],[[1231.7,246.53],[1230.44,249.91],[1229.57,253.41]],[[1229.57,253.41],[1228.94,257.18],[1228.73,261.0]],[[1228.73,261.0],[1228.94,264.82],[1229.57,268.6]],[[1229.57,268.6],[1230.44,272.1],[1231.7,275.47]],[[1231.7,275.47],[1233.31,277.83],[1235.38,279.8]],[[1235.38,279.8],[1237.75,280.69],[1240.27,280.99]],[[1240.27,280.99],[1242.81,280.99]],[[1242.81,280.99],[1244.65,280.69],[1246.3,279.8]],[[1246.3,279.8],[1248.37,277.83],[1249.98,275.47]],[[1249.98,275.47],[1251.24,272.1],[1252.11,268.6]],[[1252.11,268.6],[1252.54,266.27],[1252.82,263.92]],[[1248.92,244.33],[1251.84,237.95]],[[1249.29,244.95],[1257.08,240.91]],[[1249.79,245.74],[1258.91,245.74]],[[1254.6,265.1],[1253.45,266.7],[1253.52,268.67],[1254.76,270.2],[1256.68,270.66],[1258.48,269.86],[1259.43,268.13],[1259.13,266.19],[1257.72,264.82]],[[1257.72,257.19],[1259.13,255.82],[1259.43,253.87],[1258.48,252.14],[1256.68,251.34],[1254.76,251.8],[1253.52,253.33],[1253.45,255.3],[1254.6,256.9]],[[1255.63,263.17],[1256.94,262.42],[1257.45,261.0],[1256.94,259.59],[1255.63,258.84]],[[1247.17,259.68],[1251.41,259.39],[1252.69,259.2],[1253.94,258.83],[1255.41,258.76],[1256.63,259.6],[1257.1,261.0],[1256.63,262.4],[1255.41,263.24],[1253.94,263.18],[1252.69,262.8],[1251.41,262.62],[1247.17,262.32],[1246.23,261.93],[1245.85,261.0],[1246.23,260.07],[1247.17,259.68]],[[1253.64,258.93],[1254.35,257.62],[1254.77,256.18],[1255.08,254.41],[1255.46,253.48],[1256.4,253.09],[1257.33,253.48],[1257.72,254.41],[1257.72,267.6],[1257.33,268.53],[1256.4,268.91],[1255.46,268.53],[1255.08,267.6],[1254.77,265.83],[1254.35,264.39],[1253.64,263.07]],[[1248.13,260.03],[1247.45,260.32],[1247.17,261.0],[1247.45,261.69],[1248.13,261.97],[1253.87,262.37],[1254.23,262.32],[1254.54,262.14],[1254.74,261.84],[1254.81,261.49],[1254.81,260.51],[1254.74,260.16],[1254.54,259.87],[1254.23,259.68],[1253.87,259.63],[1248.13,260.03]],[[1253.83,263.14],[1255.13,263.06],[1256.16,262.25],[1256.55,261.0],[1256.16,259.76],[1255.13,258.95],[1253.83,258.87]],[[1248.13,260.03],[1248.13,261.97]],[[1252.86,262.3],[1252.99,262.28],[1253.1,262.21],[1253.16,262.1],[1253.17,261.97]],[[1253.04,261.0],[1253.08,261.49],[1253.17,261.97]],[[1253.17,260.04],[1253.08,260.52],[1253.04,261.0]],[[1253.17,260.04],[1253.16,259.91],[1253.1,259.79],[1252.99,259.72],[1252.86,259.7]],[[1225.93,252.6],[1225.24,256.77],[1225.01,261.0]],[[1225.01,261.0],[1225.24,265.23],[1225.93,269.41]],[[1225.93,269.41],[1226.94,273.4],[1228.42,277.24]],[[1228.42,277.24],[1230.47,280.25],[1233.11,282.76]],[[1233.11,282.76],[1236.56,284.23],[1240.28,284.72]],[[1240.28,284.72],[1262.0,283.49]],[[1262.0,283.49],[1262.0,238.51]],[[1262.0,238.51],[1240.28,237.29]],[[1240.28,237.29],[1236.56,237.78],[1233.11,239.25]],[[1233.11,239.25],[1230.47,241.76],[1228.42,244.76]],[[1228.42,244.76],[1226.94,248.61],[1225.93,252.6]],[[1251.75,284.07],[1254.15,283.39],[1256.18,282.05],[1257.73,280.16],[1258.65,277.85]],[[1258.65,277.85],[1259.67,269.45],[1260.02,261.0]],[[1260.02,261.0],[1259.67,252.55],[1258.65,244.16]],[[1258.65,244.16],[1257.73,241.84],[1256.18,239.95],[1254.15,238.61],[1251.75,237.93]],[[1245.38,261.0],[1244.35,263.47],[1241.88,264.5],[1239.41,263.47],[1238.39,261.0],[1239.41,258.53],[1241.88,257.51],[1244.35,258.53],[1245.38,261.0]],[[1248.92,277.67],[1251.84,284.06]],[[1249.29,277.05],[1257.08,281.1]],[[1249.79,276.27],[1258.91,276.27]]]},"f510AA61":{"angle":0,"fx":1037.5,"fy":256.75,"mirror":false,"x":1039.081,"y":261.004,"kind":"prefPedestal","w":45,"d":39,"paths":[[[1028.15,257.97],[1028.43,255.68],[1028.85,253.41]],[[1028.85,253.41],[1029.72,249.91],[1030.99,246.53]],[[1030.99,246.53],[1032.6,244.17],[1034.67,242.2]],[[1034.67,242.2],[1036.31,241.32],[1038.15,241.01]],[[1038.15,241.01],[1040.69,241.01]],[[1040.69,241.01],[1043.21,241.31],[1045.58,242.2]],[[1045.58,242.2],[1047.65,244.17],[1049.26,246.53]],[[1049.26,246.53],[1050.53,249.91],[1051.39,253.41]],[[1051.39,253.41],[1052.02,257.18],[1052.23,261.0]],[[1052.23,261.0],[1052.02,264.82],[1051.39,268.6]],[[1051.39,268.6],[1050.53,272.1],[1049.26,275.48]],[[1049.26,275.48],[1047.65,277.84],[1045.58,279.81]],[[1045.58,279.81],[1043.21,280.7],[1040.69,280.99]],[[1040.69,280.99],[1038.15,280.99]],[[1038.15,280.99],[1036.31,280.69],[1034.67,279.81]],[[1034.67,279.81],[1032.6,277.84],[1030.99,275.48]],[[1030.99,275.48],[1029.72,272.1],[1028.85,268.6]],[[1028.85,268.6],[1028.42,266.27],[1028.14,263.92]],[[1032.04,244.34],[1029.12,237.95]],[[1031.67,244.95],[1023.88,240.91]],[[1031.17,245.74],[1022.05,245.74]],[[1026.36,265.1],[1027.51,266.7],[1027.45,268.67],[1026.2,270.2],[1024.29,270.66],[1022.48,269.86],[1021.54,268.14],[1021.83,266.19],[1023.25,264.82]],[[1023.25,257.19],[1021.83,255.82],[1021.54,253.87],[1022.48,252.14],[1024.29,251.35],[1026.2,251.81],[1027.45,253.33],[1027.51,255.3],[1026.36,256.91]],[[1025.33,263.17],[1024.03,262.42],[1023.51,261.0],[1024.03,259.59],[1025.33,258.84]],[[1033.8,259.69],[1029.56,259.39],[1028.27,259.2],[1027.02,258.83],[1025.55,258.76],[1024.33,259.6],[1023.86,261.0],[1024.33,262.41],[1025.55,263.24],[1027.02,263.18],[1028.27,262.81],[1029.56,262.62],[1033.8,262.32],[1034.73,261.94],[1035.11,261.0],[1034.73,260.07],[1033.8,259.69]],[[1027.32,258.94],[1026.61,257.62],[1026.2,256.18],[1025.88,254.41],[1025.5,253.48],[1024.56,253.09],[1023.63,253.48],[1023.25,254.41],[1023.25,267.6],[1023.63,268.53],[1024.56,268.92],[1025.5,268.53],[1025.88,267.6],[1026.2,265.83],[1026.61,264.39],[1027.32,263.07]],[[1032.83,260.04],[1033.51,260.32],[1033.8,261.0],[1033.51,261.69],[1032.83,261.97],[1027.09,262.37],[1026.73,262.32],[1026.43,262.14],[1026.22,261.85],[1026.15,261.5],[1026.15,260.51],[1026.22,260.16],[1026.43,259.87],[1026.73,259.68],[1027.09,259.64],[1032.83,260.04]],[[1027.13,263.14],[1025.83,263.06],[1024.8,262.25],[1024.41,261.0],[1024.8,259.76],[1025.83,258.95],[1027.13,258.87]],[[1032.83,260.04],[1032.83,261.97]],[[1028.1,262.3],[1027.97,262.29],[1027.86,262.21],[1027.8,262.1],[1027.8,261.97]],[[1027.93,261.0],[1027.88,261.49],[1027.8,261.97]],[[1027.8,260.04],[1027.88,260.52],[1027.93,261.0]],[[1027.8,260.04],[1027.8,259.91],[1027.86,259.79],[1027.97,259.72],[1028.1,259.71]],[[1055.03,252.6],[1055.72,256.78],[1055.96,261.0]],[[1055.96,261.0],[1055.72,265.23],[1055.03,269.41]],[[1055.03,269.41],[1054.02,273.4],[1052.54,277.24]],[[1052.54,277.24],[1050.49,280.25],[1047.86,282.76]],[[1047.86,282.76],[1044.4,284.23],[1040.68,284.72]],[[1040.68,284.72],[1018.97,283.49]],[[1018.97,283.49],[1018.97,238.52]],[[1018.97,238.52],[1040.68,237.29]],[[1040.68,237.29],[1044.4,237.78],[1047.86,239.25]],[[1047.86,239.25],[1050.49,241.76],[1052.54,244.77]],[[1052.54,244.77],[1054.02,248.61],[1055.03,252.6]],[[1029.21,284.07],[1026.81,283.39],[1024.78,282.05],[1023.23,280.16],[1022.31,277.85]],[[1022.31,277.85],[1021.29,269.45],[1020.95,261.0]],[[1020.95,261.0],[1021.29,252.55],[1022.31,244.16]],[[1022.31,244.16],[1023.23,241.84],[1024.78,239.96],[1026.81,238.62],[1029.21,237.94]],[[1035.59,261.0],[1036.61,263.48],[1039.08,264.5],[1041.55,263.48],[1042.58,261.0],[1041.55,258.53],[1039.08,257.51],[1036.61,258.53],[1035.59,261.0]],[[1032.04,277.67],[1029.12,284.06]],[[1031.67,277.05],[1023.88,281.1]],[[1031.17,276.27],[1022.05,276.27]]]},"f510AAB4":{"angle":0,"fx":2206.25,"fy":926.25,"mirror":false,"x":2227.608,"y":926.101,"kind":"sink","w":100,"d":50,"paths":[[[2205.75,936.6],[2205.75,936.02]],[[2204.6,934.87],[2205.41,935.21],[2205.75,936.02]],[[2204.6,934.87],[2167.82,934.87]],[[2166.66,936.02],[2167.0,935.21],[2167.82,934.87]],[[2166.66,936.02],[2166.66,936.6]],[[2167.82,937.75],[2167.0,937.41],[2166.66,936.6]],[[2167.82,937.75],[2204.6,937.75]],[[2205.75,936.6],[2205.41,937.41],[2204.6,937.75]],[[2205.75,915.86],[2205.75,915.29]],[[2204.6,914.13],[2205.41,914.47],[2205.75,915.29]],[[2204.6,914.13],[2167.82,914.13]],[[2166.66,915.29],[2167.0,914.47],[2167.82,914.13]],[[2166.66,915.29],[2166.66,915.86]],[[2167.82,917.01],[2167.0,916.68],[2166.66,915.86]],[[2167.82,917.01],[2204.6,917.01]],[[2205.75,915.86],[2205.41,916.68],[2204.6,917.01]],[[2205.75,921.05],[2205.75,920.47]],[[2204.6,919.32],[2205.41,919.66],[2205.75,920.47]],[[2204.6,919.32],[2167.82,919.32]],[[2166.66,920.47],[2167.0,919.66],[2167.82,919.32]],[[2166.66,920.47],[2166.66,921.05]],[[2167.82,922.2],[2167.0,921.86],[2166.66,921.05]],[[2167.82,922.2],[2204.6,922.2]],[[2205.75,921.05],[2205.41,921.86],[2204.6,922.2]],[[2205.75,926.23],[2205.75,925.65]],[[2204.6,924.5],[2205.41,924.84],[2205.75,925.65]],[[2204.6,924.5],[2167.82,924.5]],[[2166.66,925.65],[2167.0,924.84],[2167.82,924.5]],[[2166.66,925.65],[2166.66,926.23]],[[2167.82,927.38],[2167.0,927.04],[2166.66,926.23]],[[2167.82,927.38],[2204.6,927.38]],[[2205.75,926.23],[2205.41,927.04],[2204.6,927.38]],[[2205.75,931.41],[2205.75,930.84]],[[2204.6,929.69],[2205.41,930.02],[2205.75,930.84]],[[2204.6,929.69],[2167.82,929.69]],[[2166.66,930.84],[2167.0,930.02],[2167.82,929.69]],[[2166.66,930.84],[2166.66,931.41]],[[2167.82,932.57],[2167.0,932.23],[2166.66,931.41]],[[2167.82,932.57],[2204.6,932.57]],[[2205.75,931.41],[2205.41,932.23],[2204.6,932.57]],[[2206.47,940.05],[2200.56,940.05]],[[2197.91,942.7],[2198.68,940.83],[2200.56,940.05]],[[2197.91,942.7],[2197.91,943.16]],[[2197.91,943.16],[2197.13,945.04],[2195.26,945.81]],[[2195.26,945.81],[2166.39,945.81]],[[2166.39,945.81],[2164.52,945.04],[2163.74,943.16]],[[2163.74,943.16],[2163.74,909.3]],[[2163.74,909.3],[2164.52,907.42],[2166.39,906.65]],[[2166.39,906.65],[2195.26,906.65]],[[2195.26,906.65],[2197.13,907.42],[2197.91,909.3]],[[2197.91,909.3],[2197.91,909.76]],[[2200.56,912.41],[2198.68,911.63],[2197.91,909.76]],[[2200.56,912.41],[2206.47,912.41]],[[2247.02,903.77],[2165.47,903.77]],[[2160.86,908.37],[2161.23,906.58],[2162.21,905.12],[2163.68,904.13],[2165.47,903.77]],[[2160.86,908.37],[2160.86,944.09]],[[2165.47,948.69],[2163.68,948.33],[2162.21,947.34],[2161.23,945.88],[2160.86,944.09]],[[2165.47,948.69],[2247.02,948.69]],[[2251.63,944.09],[2251.27,945.88],[2250.28,947.34],[2248.81,948.33],[2247.02,948.69]],[[2255.24,901.21],[2158.56,901.21],[2157.68,901.38],[2156.93,901.88],[2156.43,902.63],[2156.26,903.51],[2156.26,948.95],[2156.43,949.83],[2156.93,950.58],[2157.68,951.08],[2158.56,951.25],[2253.93,951.25],[2254.81,951.08],[2255.56,950.58],[2256.06,949.83],[2256.24,948.95],[2256.24,902.21],[2255.94,901.5],[2255.24,901.21]],[[2196.07,910.68],[2196.07,910.1]],[[2194.91,908.95],[2195.73,909.29],[2196.07,910.1]],[[2194.91,908.95],[2167.82,908.95]],[[2166.66,910.1],[2167.0,909.29],[2167.82,908.95]],[[2166.66,910.1],[2166.66,910.68]],[[2167.82,911.83],[2167.0,911.49],[2166.66,910.68]],[[2167.82,911.83],[2194.91,911.83]],[[2196.07,910.68],[2195.73,911.49],[2194.91,911.83]],[[2196.07,941.78],[2196.07,941.21]],[[2194.91,940.05],[2195.73,940.39],[2196.07,941.21]],[[2194.91,940.05],[2167.82,940.05]],[[2166.66,941.21],[2167.0,940.39],[2167.82,940.05]],[[2166.66,941.21],[2166.66,941.78]],[[2167.82,942.93],[2167.0,942.6],[2166.66,941.78]],[[2167.82,942.93],[2194.91,942.93]],[[2196.07,941.78],[2195.73,942.6],[2194.91,942.93]],[[2251.63,944.09],[2251.63,908.37]],[[2247.02,903.77],[2248.81,904.13],[2250.28,905.12],[2251.27,906.58],[2251.63,908.37]],[[2248.75,940.05],[2248.75,912.41]],[[2242.99,906.65],[2245.23,907.1],[2247.06,908.33],[2248.3,910.16],[2248.75,912.41]],[[2242.99,906.65],[2212.23,906.65]],[[2206.47,912.41],[2206.92,910.16],[2208.15,908.33],[2209.99,907.1],[2212.23,906.65]],[[2206.47,912.41],[2206.47,940.05]],[[2212.23,945.81],[2209.99,945.36],[2208.15,944.13],[2206.92,942.3],[2206.47,940.05]],[[2212.23,945.81],[2242.99,945.81]],[[2248.75,940.05],[2248.3,942.3],[2247.06,944.13],[2245.23,945.36],[2242.99,945.81]],[[2224.73,926.1],[2225.57,928.14],[2227.61,928.98],[2229.64,928.14],[2230.49,926.1],[2229.64,924.06],[2227.61,923.22],[2225.57,924.06],[2224.73,926.1]],[[2223.03,926.1],[2223.39,927.88],[2224.37,929.34],[2225.82,930.32],[2227.61,930.68],[2229.39,930.32],[2230.85,929.34],[2231.83,927.88],[2232.19,926.1],[2231.83,924.32],[2230.85,922.86],[2229.39,921.88],[2227.61,921.52],[2225.82,921.88],[2224.37,922.86],[2223.39,924.32],[2223.03,926.1]]]},"f510B0B5":{"angle":0,"fx":1009,"fy":291,"mirror":false,"x":987.642,"y":291.168,"kind":"sink","w":100,"d":50,"paths":[[[1009.5,280.67],[1009.5,281.25]],[[1010.65,282.4],[1009.84,282.06],[1009.5,281.25]],[[1010.65,282.4],[1047.43,282.4]],[[1048.59,281.25],[1048.25,282.06],[1047.43,282.4]],[[1048.59,281.25],[1048.59,280.67]],[[1047.43,279.52],[1048.25,279.86],[1048.59,280.67]],[[1047.43,279.52],[1010.65,279.52]],[[1009.5,280.67],[1009.84,279.86],[1010.65,279.52]],[[1009.5,301.41],[1009.5,301.98]],[[1010.65,303.14],[1009.84,302.8],[1009.5,301.98]],[[1010.65,303.14],[1047.43,303.14]],[[1048.59,301.98],[1048.25,302.8],[1047.43,303.14]],[[1048.59,301.98],[1048.59,301.41]],[[1047.43,300.26],[1048.25,300.59],[1048.59,301.41]],[[1047.43,300.26],[1010.65,300.26]],[[1009.5,301.41],[1009.84,300.59],[1010.65,300.26]],[[1009.5,296.22],[1009.5,296.8]],[[1010.65,297.95],[1009.84,297.61],[1009.5,296.8]],[[1010.65,297.95],[1047.43,297.95]],[[1048.59,296.8],[1048.25,297.61],[1047.43,297.95]],[[1048.59,296.8],[1048.59,296.22]],[[1047.43,295.07],[1048.25,295.41],[1048.59,296.22]],[[1047.43,295.07],[1010.65,295.07]],[[1009.5,296.22],[1009.84,295.41],[1010.65,295.07]],[[1009.5,291.04],[1009.5,291.62]],[[1010.65,292.77],[1009.84,292.43],[1009.5,291.62]],[[1010.65,292.77],[1047.43,292.77]],[[1048.59,291.62],[1048.25,292.43],[1047.43,292.77]],[[1048.59,291.62],[1048.59,291.04]],[[1047.43,289.89],[1048.25,290.22],[1048.59,291.04]],[[1047.43,289.89],[1010.65,289.89]],[[1009.5,291.04],[1009.84,290.22],[1010.65,289.89]],[[1009.5,285.86],[1009.5,286.43]],[[1010.65,287.58],[1009.84,287.25],[1009.5,286.43]],[[1010.65,287.58],[1047.43,287.58]],[[1048.59,286.43],[1048.25,287.25],[1047.43,287.58]],[[1048.59,286.43],[1048.59,285.86]],[[1047.43,284.7],[1048.25,285.04],[1048.59,285.86]],[[1047.43,284.7],[1010.65,284.7]],[[1009.5,285.86],[1009.84,285.04],[1010.65,284.7]],[[1008.78,277.22],[1014.69,277.22]],[[1017.34,274.57],[1016.57,276.44],[1014.69,277.22]],[[1017.34,274.57],[1017.34,274.11]],[[1017.34,274.11],[1018.12,272.23],[1019.99,271.46]],[[1019.99,271.46],[1048.86,271.46]],[[1048.86,271.46],[1050.73,272.23],[1051.51,274.11]],[[1051.51,274.11],[1051.51,307.97]],[[1051.51,307.97],[1050.73,309.85],[1048.86,310.62]],[[1048.86,310.62],[1019.99,310.62]],[[1019.99,310.62],[1018.12,309.85],[1017.34,307.97]],[[1017.34,307.97],[1017.34,307.51]],[[1014.69,304.86],[1016.57,305.64],[1017.34,307.51]],[[1014.69,304.86],[1008.78,304.86]],[[968.23,313.5],[1049.78,313.5]],[[1054.39,308.9],[1054.02,310.69],[1053.04,312.15],[1051.57,313.14],[1049.78,313.5]],[[1054.39,308.9],[1054.39,273.18]],[[1049.78,268.58],[1051.57,268.94],[1053.04,269.93],[1054.02,271.39],[1054.39,273.18]],[[1049.78,268.58],[968.23,268.58]],[[963.62,273.18],[963.98,271.39],[964.97,269.93],[966.44,268.94],[968.23,268.58]],[[960.01,316.06],[1056.69,316.06],[1057.57,315.89],[1058.32,315.39],[1058.82,314.64],[1058.99,313.76],[1058.99,268.32],[1058.82,267.44],[1058.32,266.69],[1057.57,266.19],[1056.69,266.02],[961.32,266.02],[960.44,266.19],[959.69,266.69],[959.19,267.44],[959.01,268.32],[959.01,315.06],[959.31,315.77],[960.01,316.06]],[[1019.18,306.59],[1019.18,307.17]],[[1020.34,308.32],[1019.52,307.98],[1019.18,307.17]],[[1020.34,308.32],[1047.43,308.32]],[[1048.59,307.17],[1048.25,307.98],[1047.43,308.32]],[[1048.59,307.17],[1048.59,306.59]],[[1047.43,305.44],[1048.25,305.78],[1048.59,306.59]],[[1047.43,305.44],[1020.34,305.44]],[[1019.18,306.59],[1019.52,305.78],[1020.34,305.44]],[[1019.18,275.49],[1019.18,276.06]],[[1020.34,277.22],[1019.52,276.88],[1019.18,276.06]],[[1020.34,277.22],[1047.43,277.22]],[[1048.59,276.06],[1048.25,276.88],[1047.43,277.22]],[[1048.59,276.06],[1048.59,275.49]],[[1047.43,274.34],[1048.25,274.67],[1048.59,275.49]],[[1047.43,274.34],[1020.34,274.34]],[[1019.18,275.49],[1019.52,274.67],[1020.34,274.34]],[[963.62,273.18],[963.62,308.9]],[[968.23,313.5],[966.44,313.14],[964.97,312.15],[963.98,310.69],[963.62,308.9]],[[966.5,277.22],[966.5,304.86]],[[972.26,310.62],[970.02,310.17],[968.19,308.94],[966.95,307.11],[966.5,304.86]],[[972.26,310.62],[1003.02,310.62]],[[1008.78,304.86],[1008.33,307.11],[1007.1,308.94],[1005.26,310.17],[1003.02,310.62]],[[1008.78,304.86],[1008.78,277.22]],[[1003.02,271.46],[1005.26,271.91],[1007.1,273.14],[1008.33,274.97],[1008.78,277.22]],[[1003.02,271.46],[972.26,271.46]],[[966.5,277.22],[966.95,274.97],[968.19,273.14],[970.02,271.91],[972.26,271.46]],[[984.76,291.17],[985.61,293.2],[987.64,294.05],[989.68,293.2],[990.52,291.17],[989.68,289.13],[987.64,288.29],[985.61,289.13],[984.76,291.17]],[[983.06,291.17],[983.42,292.95],[984.4,294.41],[985.86,295.39],[987.64,295.75],[989.42,295.39],[990.88,294.41],[991.86,292.95],[992.22,291.17],[991.86,289.39],[990.88,287.93],[989.42,286.95],[987.64,286.59],[985.86,286.95],[984.4,287.93],[983.42,289.39],[983.06,291.17]]]},"f510FB84":{"angle":0,"fx":50,"fy":1403.25,"mirror":false,"x":26.259,"y":1427.566,"kind":"shower","w":80,"d":80,"paths":[[[18.97,1436.57],[81.18,1436.51]],[[83.41,1434.29],[82.76,1435.86],[81.18,1436.51]],[[18.97,1436.57],[18.12,1436.41],[17.4,1435.92],[16.92,1435.2],[16.75,1434.35]],[[16.72,1411.52],[16.75,1434.35]],[[16.68,1372.14],[17.33,1370.57],[18.91,1369.91]],[[16.68,1372.14],[16.71,1394.97]],[[17.51,1411.39],[16.01,1411.57],[14.51,1411.45]],[[15.87,1403.42],[16.87,1404.31]],[[10.88,1413.35],[12.48,1411.73]],[[10.87,1406.98],[12.47,1408.59]],[[10.05,1410.16],[10.05,1406.94]],[[10.83,1406.95],[10.83,1410.16]],[[10.77,1406.94],[10.83,1406.95],[10.87,1406.98]],[[10.77,1406.94],[10.05,1406.94]],[[10.05,1410.16],[10.05,1413.39]],[[10.84,1413.37],[10.83,1410.16]],[[10.88,1413.35],[10.83,1413.38],[10.78,1413.39]],[[10.78,1413.39],[10.05,1413.39]],[[15.33,1405.28],[15.06,1408.45]],[[14.97,1403.25],[14.77,1403.99],[14.23,1404.53],[13.5,1404.72],[12.76,1404.53],[12.22,1403.99],[12.02,1403.25]],[[15.42,1405.27],[15.42,1403.25]],[[15.33,1405.28],[15.42,1405.27]],[[13.43,1404.72],[15.42,1404.81]],[[14.88,1403.25],[14.47,1404.23],[13.5,1404.63],[12.52,1404.23],[12.11,1403.25]],[[15.87,1403.42],[15.81,1403.34],[15.79,1403.25]],[[12.54,1410.16],[12.54,1411.59]],[[12.54,1411.37],[12.54,1411.59]],[[12.54,1411.59],[12.52,1411.67],[12.48,1411.73]],[[12.54,1410.16],[12.54,1408.73]],[[12.54,1408.95],[12.54,1408.73]],[[12.47,1408.59],[12.52,1408.66],[12.54,1408.73]],[[15.06,1408.45],[14.91,1408.75],[14.6,1408.87]],[[12.54,1411.37],[12.87,1411.37]],[[12.54,1408.95],[12.87,1408.95]],[[14.51,1408.87],[14.51,1411.45]],[[14.43,1410.16],[14.43,1411.52]],[[12.87,1410.16],[12.87,1411.52]],[[14.23,1411.1],[14.23,1410.67]],[[13.07,1411.1],[13.07,1410.67]],[[13.03,1411.61],[12.94,1411.5],[12.91,1411.35],[12.96,1411.2],[13.07,1411.1]],[[12.87,1411.52],[13.07,1411.63]],[[14.23,1411.1],[14.35,1411.21],[14.39,1411.37],[14.35,1411.52],[14.23,1411.63]],[[14.43,1411.52],[14.23,1411.63]],[[13.03,1411.61],[14.27,1411.61]],[[13.07,1411.63],[14.23,1411.63]],[[14.43,1411.1],[14.51,1411.1]],[[13.07,1411.1],[14.23,1411.1]],[[13.07,1409.22],[12.95,1409.12],[12.91,1408.97],[12.93,1408.82],[13.03,1408.71]],[[12.91,1410.16],[12.95,1409.89],[13.07,1409.65]],[[12.87,1408.8],[13.06,1408.69]],[[13.07,1410.67],[12.95,1410.43],[12.91,1410.16]],[[12.87,1410.16],[12.87,1408.8]],[[13.07,1409.22],[13.07,1409.65]],[[14.23,1409.22],[14.23,1409.65]],[[14.43,1410.16],[14.43,1408.8]],[[13.07,1409.65],[14.23,1409.65]],[[14.23,1409.65],[14.35,1409.89],[14.39,1410.16]],[[14.51,1408.87],[14.6,1408.87]],[[14.43,1408.8],[14.23,1408.69]],[[13.06,1408.69],[14.23,1408.69]],[[14.43,1409.21],[14.51,1409.21]],[[13.07,1409.22],[14.23,1409.22]],[[14.23,1408.69],[14.35,1408.8],[14.39,1408.95],[14.35,1409.11],[14.23,1409.22]],[[13.03,1408.71],[14.27,1408.71]],[[14.39,1410.16],[14.35,1410.43],[14.23,1410.67]],[[13.07,1410.67],[14.23,1410.67]],[[21.07,1410.15],[21.26,1410.61],[21.71,1410.8],[22.17,1410.61],[22.36,1410.15],[22.17,1409.7],[21.71,1409.51],[21.26,1409.7],[21.07,1410.15]],[[22.26,1412.1],[22.36,1412.43],[22.28,1412.76],[22.04,1413.01],[21.71,1413.1]],[[22.27,1411.29],[21.16,1411.29]],[[19.22,1405.16],[22.84,1404.68]],[[21.71,1407.21],[22.04,1407.3],[22.27,1407.54],[22.35,1407.87],[22.25,1408.2]],[[22.26,1409.01],[21.16,1409.01]],[[17.5,1408.95],[17.31,1408.88],[17.17,1408.73],[17.11,1408.53],[17.14,1408.33]],[[21.17,1408.2],[21.28,1408.61],[21.16,1409.01]],[[18.05,1406.07],[17.14,1408.33]],[[21.17,1408.2],[21.06,1407.87],[21.14,1407.54],[21.38,1407.3],[21.71,1407.21]],[[18.05,1406.07],[18.51,1405.46],[19.22,1405.16]],[[18.52,1404.49],[19.83,1403.87],[21.23,1403.47]],[[18.52,1404.49],[17.67,1404.67],[16.87,1404.31]],[[21.41,1403.24],[21.36,1403.39],[21.23,1403.47]],[[20.7,1411.07],[20.7,1410.15]],[[20.17,1410.15],[20.17,1410.96]],[[21.16,1411.29],[20.92,1411.2],[20.7,1411.07]],[[20.7,1410.8],[20.17,1410.8]],[[20.17,1410.96],[20.12,1411.11],[19.98,1411.19]],[[19.98,1411.19],[18.19,1411.45]],[[17.73,1411.45],[18.19,1411.45]],[[21.71,1413.1],[21.39,1413.01],[21.15,1412.76],[21.07,1412.43],[21.17,1412.1]],[[21.16,1411.29],[21.29,1411.7],[21.17,1412.1]],[[20.17,1410.15],[20.17,1409.35]],[[20.7,1409.23],[20.7,1410.15]],[[20.7,1409.23],[20.92,1409.11],[21.16,1409.01]],[[20.7,1409.51],[20.17,1409.51]],[[19.97,1409.12],[20.12,1409.2],[20.17,1409.35]],[[19.97,1409.12],[18.19,1408.87]],[[17.73,1408.87],[18.19,1408.87]],[[17.55,1411.44],[17.55,1410.16]],[[17.73,1411.44],[17.73,1410.16]],[[17.73,1411.44],[17.64,1411.47],[17.55,1411.44]],[[17.55,1410.16],[17.55,1408.87]],[[17.73,1410.16],[17.73,1408.87]],[[17.55,1408.87],[17.64,1408.84],[17.73,1408.87]],[[18.19,1408.87],[18.19,1411.45]],[[22.26,1409.01],[22.14,1408.61],[22.25,1408.2]],[[23.99,1403.24],[23.67,1404.16],[22.84,1404.68]],[[22.73,1411.07],[22.5,1411.2],[22.27,1411.29]],[[22.26,1412.1],[22.14,1411.7],[22.27,1411.29]],[[22.26,1409.01],[22.5,1409.1],[22.72,1409.23]],[[22.95,1409.4],[22.96,1410.9]],[[22.73,1410.96],[22.72,1409.34]],[[22.96,1410.9],[22.97,1410.84],[23.0,1410.78]],[[23.23,1410.15],[23.17,1410.49],[23.0,1410.78]],[[22.73,1411.07],[22.73,1410.96]],[[22.96,1410.96],[22.92,1411.04],[22.84,1411.07],[22.76,1411.04],[22.73,1410.96]],[[22.96,1410.9],[22.96,1410.96]],[[23.0,1409.52],[23.17,1409.82],[23.23,1410.15]],[[23.0,1409.52],[22.97,1409.47],[22.95,1409.4]],[[22.72,1409.34],[22.74,1409.29],[22.78,1409.24],[22.84,1409.23],[22.9,1409.24],[22.94,1409.29],[22.95,1409.34]],[[22.72,1409.23],[22.72,1409.34]],[[22.95,1409.4],[22.95,1409.34]],[[14.49,1395.05],[15.99,1394.92],[17.49,1395.11]],[[15.87,1403.08],[16.86,1402.18]],[[10.86,1393.16],[12.46,1394.77]],[[10.86,1399.53],[12.46,1397.91]],[[10.04,1396.34],[10.04,1399.57]],[[10.82,1399.55],[10.82,1396.34]],[[10.86,1399.53],[10.82,1399.56],[10.76,1399.57]],[[10.76,1399.57],[10.04,1399.57]],[[10.04,1396.34],[10.03,1393.12]],[[10.82,1393.13],[10.82,1396.34]],[[10.76,1393.12],[10.81,1393.13],[10.86,1393.16]],[[10.76,1393.12],[10.03,1393.12]],[[15.33,1401.22],[15.05,1398.05]],[[12.02,1403.25],[12.45,1402.21],[13.49,1401.78],[14.54,1402.21],[14.97,1403.25]],[[15.42,1401.22],[15.42,1403.25]],[[15.33,1401.22],[15.42,1401.22]],[[13.42,1401.78],[15.42,1401.68]],[[12.11,1403.25],[12.3,1402.56],[12.8,1402.05],[13.49,1401.87],[14.19,1402.05],[14.69,1402.56],[14.88,1403.25]],[[15.79,1403.25],[15.81,1403.15],[15.87,1403.08]],[[12.52,1396.34],[12.52,1394.91]],[[12.52,1395.13],[12.52,1394.91]],[[12.46,1394.77],[12.51,1394.84],[12.52,1394.91]],[[12.52,1396.34],[12.53,1397.77]],[[12.52,1397.55],[12.53,1397.77]],[[12.53,1397.77],[12.51,1397.85],[12.46,1397.91]],[[14.59,1397.63],[14.9,1397.75],[15.05,1398.05]],[[12.52,1395.13],[12.85,1395.13]],[[12.52,1397.55],[12.85,1397.55]],[[14.49,1397.63],[14.49,1395.05]],[[14.42,1396.34],[14.42,1394.98]],[[12.85,1396.34],[12.85,1394.98]],[[14.22,1395.4],[14.22,1395.83]],[[13.05,1395.4],[13.05,1395.83]],[[13.05,1395.4],[12.94,1395.3],[12.89,1395.15],[12.92,1395.0],[13.02,1394.89]],[[12.85,1394.98],[13.05,1394.87]],[[14.22,1394.86],[14.33,1394.98],[14.38,1395.13],[14.34,1395.29],[14.22,1395.4]],[[14.42,1394.98],[14.22,1394.86]],[[13.02,1394.89],[14.25,1394.89]],[[13.05,1394.87],[14.22,1394.86]],[[14.42,1395.39],[14.49,1395.39]],[[13.05,1395.4],[14.22,1395.4]],[[13.02,1397.79],[12.92,1397.68],[12.89,1397.53],[12.94,1397.38],[13.05,1397.28]],[[13.05,1396.85],[12.93,1396.61],[12.89,1396.34]],[[12.85,1397.7],[13.05,1397.81]],[[12.89,1396.34],[12.93,1396.07],[13.05,1395.83]],[[12.85,1396.34],[12.85,1397.7]],[[13.05,1397.28],[13.05,1396.85]],[[14.22,1397.28],[14.22,1396.85]],[[14.42,1396.34],[14.42,1397.7]],[[13.05,1396.85],[14.22,1396.85]],[[14.38,1396.34],[14.34,1396.61],[14.22,1396.85]],[[14.49,1397.63],[14.59,1397.63]],[[14.42,1397.7],[14.22,1397.81]],[[13.05,1397.81],[14.22,1397.81]],[[14.42,1397.28],[14.49,1397.28]],[[13.05,1397.28],[14.22,1397.28]],[[14.22,1397.28],[14.34,1397.39],[14.38,1397.55],[14.34,1397.7],[14.22,1397.81]],[[13.02,1397.79],[14.25,1397.79]],[[14.22,1395.83],[14.34,1396.07],[14.38,1396.34]],[[13.05,1395.83],[14.22,1395.83]],[[21.05,1396.33],[21.24,1396.79],[21.7,1396.98],[22.15,1396.79],[22.34,1396.33],[22.15,1395.88],[21.7,1395.69],[21.24,1395.88],[21.05,1396.33]],[[21.69,1393.39],[22.02,1393.48],[22.26,1393.72],[22.34,1394.05],[22.24,1394.38]],[[22.25,1395.19],[21.14,1395.19]],[[19.22,1401.33],[22.83,1401.8]],[[22.24,1398.28],[22.34,1398.61],[22.27,1398.94],[22.03,1399.19],[21.7,1399.28]],[[22.25,1397.47],[21.15,1397.47]],[[17.13,1398.17],[17.1,1397.96],[17.16,1397.77],[17.3,1397.61],[17.49,1397.54]],[[21.15,1397.47],[21.27,1397.88],[21.16,1398.28]],[[18.04,1400.42],[17.13,1398.17]],[[21.7,1399.28],[21.37,1399.19],[21.13,1398.94],[21.06,1398.61],[21.16,1398.28]],[[19.22,1401.33],[18.51,1401.03],[18.04,1400.42]],[[21.23,1403.02],[19.83,1402.62],[18.52,1402.0]],[[16.86,1402.18],[17.66,1401.83],[18.52,1402.0]],[[21.23,1403.02],[21.36,1403.1],[21.41,1403.24]],[[20.68,1395.41],[20.68,1396.33]],[[20.16,1396.33],[20.16,1395.53]],[[20.68,1395.41],[20.91,1395.29],[21.14,1395.19]],[[20.68,1395.69],[20.16,1395.69]],[[19.96,1395.3],[20.1,1395.38],[20.16,1395.53]],[[19.96,1395.3],[18.18,1395.05]],[[17.72,1395.05],[18.18,1395.05]],[[21.15,1394.38],[21.05,1394.05],[21.13,1393.72],[21.37,1393.48],[21.69,1393.39]],[[21.15,1394.38],[21.27,1394.79],[21.14,1395.19]],[[20.16,1396.33],[20.16,1397.14]],[[20.69,1397.25],[20.68,1396.33]],[[21.15,1397.47],[20.91,1397.38],[20.69,1397.25]],[[20.68,1396.98],[20.16,1396.98]],[[20.16,1397.14],[20.1,1397.29],[19.96,1397.37]],[[19.96,1397.37],[18.18,1397.62]],[[17.72,1397.63],[18.18,1397.62]],[[17.53,1395.05],[17.53,1396.34]],[[17.72,1395.05],[17.72,1396.34]],[[17.53,1395.05],[17.62,1395.02],[17.72,1395.05]],[[17.53,1396.34],[17.53,1397.62]],[[17.72,1396.34],[17.72,1397.62]],[[17.72,1397.62],[17.63,1397.65],[17.53,1397.62]],[[18.18,1397.62],[18.18,1395.05]],[[22.24,1398.28],[22.13,1397.88],[22.25,1397.47]],[[22.83,1401.8],[23.66,1402.32],[23.99,1403.24]],[[22.25,1395.19],[22.49,1395.28],[22.71,1395.41]],[[22.25,1395.19],[22.12,1394.79],[22.24,1394.38]],[[22.71,1397.25],[22.49,1397.38],[22.25,1397.47]],[[22.94,1397.08],[22.94,1395.58]],[[22.71,1395.52],[22.71,1397.14]],[[22.99,1395.7],[22.95,1395.65],[22.94,1395.58]],[[22.99,1395.7],[23.16,1396.0],[23.22,1396.33]],[[22.71,1395.41],[22.71,1395.52]],[[22.71,1395.52],[22.73,1395.47],[22.77,1395.42],[22.83,1395.41],[22.88,1395.42],[22.93,1395.47],[22.94,1395.52]],[[22.94,1395.58],[22.94,1395.52]],[[23.22,1396.33],[23.16,1396.67],[22.99,1396.96]],[[22.94,1397.08],[22.95,1397.02],[22.99,1396.96]],[[22.94,1397.14],[22.91,1397.22],[22.83,1397.25],[22.75,1397.22],[22.71,1397.14]],[[22.71,1397.25],[22.71,1397.14]],[[22.94,1397.08],[22.94,1397.14]],[[22.01,1427.57],[23.25,1430.57],[26.26,1431.82],[29.27,1430.57],[30.51,1427.57],[29.27,1424.56],[26.26,1423.31],[23.25,1424.56],[22.01,1427.57]],[[30.51,1427.56],[43.01,1427.55]],[[29.26,1424.56],[38.09,1415.71]],[[26.26,1423.31],[26.24,1410.81]],[[90.08,1434.28],[90.09,1443.18],[10.08,1443.25],[10.0,1363.25],[18.9,1363.24]],[[18.91,1369.91],[18.9,1363.24]],[[83.41,1434.29],[90.08,1434.28]],[[86.88,1434.28],[86.81,1366.51]],[[88.41,1434.28],[88.38,1407.63]],[[85.1,1411.63],[85.14,1368.18]],[[18.9,1363.24],[18.91,1369.91]],[[18.9,1366.58],[86.81,1366.51]],[[41.63,1368.21],[85.14,1368.18]],[[18.9,1364.91],[45.62,1364.94]],[[85.14,1368.18],[86.81,1366.51]],[[85.1,1411.63],[86.84,1411.63]],[[88.38,1407.63],[86.84,1407.63]],[[41.63,1368.21],[41.62,1366.58]],[[45.62,1364.94],[45.62,1366.54]]]},"f510FB85":{"angle":0,"fx":50,"fy":1277.75,"mirror":false,"x":26.178,"y":1302.066,"kind":"shower","w":80,"d":80,"paths":[[[18.89,1311.07],[81.1,1311.01]],[[83.32,1308.79],[82.67,1310.36],[81.1,1311.01]],[[18.89,1311.07],[18.04,1310.91],[17.32,1310.42],[16.83,1309.7],[16.66,1308.85]],[[16.64,1286.02],[16.66,1308.85]],[[16.6,1246.64],[17.25,1245.07],[18.82,1244.41]],[[16.6,1246.64],[16.63,1269.47]],[[17.42,1285.89],[15.93,1286.07],[14.43,1285.95]],[[15.79,1277.92],[16.78,1278.81]],[[10.8,1287.85],[12.39,1286.23]],[[10.79,1281.48],[12.39,1283.09]],[[9.97,1284.66],[9.97,1281.44]],[[10.75,1281.45],[10.75,1284.66]],[[10.69,1281.44],[10.74,1281.45],[10.79,1281.48]],[[10.69,1281.44],[9.97,1281.44]],[[9.97,1284.66],[9.97,1287.89]],[[10.75,1287.87],[10.75,1284.66]],[[10.8,1287.85],[10.75,1287.88],[10.7,1287.89]],[[10.7,1287.89],[9.97,1287.89]],[[15.25,1279.78],[14.98,1282.95]],[[14.89,1277.75],[14.69,1278.49],[14.15,1279.03],[13.42,1279.22],[12.68,1279.03],[12.14,1278.49],[11.94,1277.75]],[[15.34,1279.77],[15.34,1277.75]],[[15.25,1279.78],[15.34,1279.77]],[[13.35,1279.22],[15.34,1279.31]],[[14.8,1277.75],[14.39,1278.73],[13.42,1279.13],[12.44,1278.73],[12.03,1277.75]],[[15.79,1277.92],[15.73,1277.84],[15.71,1277.75]],[[12.46,1284.66],[12.46,1286.09]],[[12.46,1285.87],[12.46,1286.09]],[[12.46,1286.09],[12.44,1286.17],[12.39,1286.23]],[[12.46,1284.66],[12.45,1283.23]],[[12.45,1283.45],[12.45,1283.23]],[[12.39,1283.09],[12.44,1283.16],[12.45,1283.23]],[[14.98,1282.95],[14.83,1283.25],[14.52,1283.37]],[[12.46,1285.87],[12.79,1285.87]],[[12.45,1283.45],[12.78,1283.45]],[[14.42,1283.37],[14.43,1285.95]],[[14.35,1284.66],[14.35,1286.02]],[[12.79,1284.66],[12.79,1286.02]],[[14.15,1285.6],[14.15,1285.17]],[[12.99,1285.6],[12.99,1285.17]],[[12.95,1286.11],[12.86,1286.0],[12.83,1285.85],[12.87,1285.7],[12.99,1285.6]],[[12.79,1286.02],[12.99,1286.13]],[[14.15,1285.6],[14.27,1285.71],[14.31,1285.87],[14.27,1286.02],[14.15,1286.13]],[[14.35,1286.02],[14.15,1286.13]],[[12.95,1286.11],[14.19,1286.11]],[[12.99,1286.13],[14.15,1286.13]],[[14.35,1285.6],[14.43,1285.6]],[[12.99,1285.6],[14.15,1285.6]],[[12.98,1283.72],[12.87,1283.62],[12.82,1283.47],[12.85,1283.32],[12.95,1283.21]],[[12.83,1284.66],[12.87,1284.39],[12.98,1284.15]],[[12.78,1283.3],[12.98,1283.19]],[[12.99,1285.17],[12.87,1284.93],[12.83,1284.66]],[[12.79,1284.66],[12.78,1283.3]],[[12.98,1283.72],[12.98,1284.15]],[[14.15,1283.72],[14.15,1284.15]],[[14.35,1284.66],[14.35,1283.3]],[[12.98,1284.15],[14.15,1284.15]],[[14.15,1284.15],[14.27,1284.39],[14.31,1284.66]],[[14.42,1283.37],[14.52,1283.37]],[[14.35,1283.3],[14.15,1283.19]],[[12.98,1283.19],[14.15,1283.19]],[[14.35,1283.71],[14.42,1283.71]],[[12.98,1283.72],[14.15,1283.72]],[[14.15,1283.19],[14.27,1283.3],[14.31,1283.45],[14.27,1283.61],[14.15,1283.72]],[[12.95,1283.21],[14.18,1283.21]],[[14.31,1284.66],[14.27,1284.93],[14.15,1285.17]],[[12.99,1285.17],[14.15,1285.17]],[[20.99,1284.65],[21.17,1285.11],[21.63,1285.3],[22.09,1285.11],[22.28,1284.65],[22.09,1284.2],[21.63,1284.01],[21.17,1284.2],[20.99,1284.65]],[[22.17,1286.6],[22.28,1286.93],[22.2,1287.26],[21.96,1287.51],[21.63,1287.6]],[[22.18,1285.79],[21.08,1285.79]],[[19.14,1279.66],[22.76,1279.18]],[[21.63,1281.71],[21.96,1281.8],[22.19,1282.04],[22.27,1282.37],[22.17,1282.7]],[[22.18,1283.51],[21.08,1283.51]],[[17.42,1283.45],[17.23,1283.38],[17.09,1283.23],[17.03,1283.03],[17.06,1282.83]],[[21.09,1282.7],[21.2,1283.11],[21.08,1283.51]],[[17.97,1280.57],[17.06,1282.83]],[[21.09,1282.7],[20.98,1282.37],[21.06,1282.04],[21.3,1281.8],[21.63,1281.71]],[[17.97,1280.57],[18.43,1279.96],[19.14,1279.66]],[[18.44,1278.99],[19.75,1278.37],[21.14,1277.97]],[[18.44,1278.99],[17.58,1279.17],[16.78,1278.81]],[[21.33,1277.74],[21.28,1277.89],[21.14,1277.97]],[[20.62,1285.57],[20.62,1284.65]],[[20.09,1284.65],[20.09,1285.46]],[[21.08,1285.79],[20.84,1285.7],[20.62,1285.57]],[[20.62,1285.3],[20.09,1285.3]],[[20.09,1285.46],[20.04,1285.61],[19.9,1285.69]],[[19.9,1285.69],[18.11,1285.95]],[[17.65,1285.95],[18.11,1285.95]],[[21.63,1287.6],[21.3,1287.51],[21.07,1287.26],[20.99,1286.93],[21.09,1286.6]],[[21.08,1285.79],[21.21,1286.2],[21.09,1286.6]],[[20.09,1284.65],[20.09,1283.85]],[[20.62,1283.73],[20.62,1284.65]],[[20.62,1283.73],[20.84,1283.61],[21.08,1283.51]],[[20.62,1284.01],[20.09,1284.01]],[[19.89,1283.62],[20.03,1283.7],[20.09,1283.85]],[[19.89,1283.62],[18.11,1283.37]],[[17.65,1283.37],[18.11,1283.37]],[[17.47,1285.94],[17.47,1284.66]],[[17.65,1285.94],[17.65,1284.66]],[[17.65,1285.94],[17.56,1285.97],[17.47,1285.94]],[[17.47,1284.66],[17.46,1283.37]],[[17.65,1284.66],[17.65,1283.37]],[[17.46,1283.37],[17.56,1283.34],[17.65,1283.37]],[[18.11,1283.37],[18.11,1285.95]],[[22.18,1283.51],[22.05,1283.11],[22.17,1282.7]],[[23.91,1277.74],[23.58,1278.66],[22.76,1279.18]],[[22.64,1285.57],[22.42,1285.7],[22.18,1285.79]],[[22.17,1286.6],[22.06,1286.2],[22.18,1285.79]],[[22.18,1283.51],[22.42,1283.6],[22.64,1283.73]],[[22.87,1283.9],[22.87,1285.4]],[[22.64,1285.46],[22.64,1283.84]],[[22.87,1285.4],[22.89,1285.34],[22.92,1285.28]],[[23.15,1284.65],[23.09,1284.99],[22.92,1285.28]],[[22.64,1285.57],[22.64,1285.46]],[[22.87,1285.46],[22.84,1285.54],[22.76,1285.57],[22.68,1285.54],[22.64,1285.46]],[[22.87,1285.4],[22.87,1285.46]],[[22.92,1284.02],[23.09,1284.32],[23.15,1284.65]],[[22.92,1284.02],[22.88,1283.97],[22.87,1283.9]],[[22.64,1283.84],[22.66,1283.79],[22.7,1283.74],[22.76,1283.73],[22.82,1283.74],[22.86,1283.79],[22.87,1283.84]],[[22.64,1283.73],[22.64,1283.84]],[[22.87,1283.9],[22.87,1283.84]],[[14.41,1269.55],[15.91,1269.42],[17.41,1269.61]],[[15.78,1277.58],[16.78,1276.68]],[[10.78,1267.66],[12.38,1269.27]],[[10.78,1274.03],[12.38,1272.41]],[[9.95,1270.84],[9.96,1274.07]],[[10.74,1274.05],[10.74,1270.84]],[[10.78,1274.03],[10.74,1274.06],[10.68,1274.07]],[[10.68,1274.07],[9.96,1274.07]],[[9.95,1270.84],[9.95,1267.62]],[[10.73,1267.63],[10.74,1270.84]],[[10.68,1267.62],[10.73,1267.63],[10.78,1267.66]],[[10.68,1267.62],[9.95,1267.62]],[[15.25,1275.72],[14.96,1272.55]],[[11.94,1277.75],[12.37,1276.71],[13.41,1276.28],[14.46,1276.71],[14.89,1277.75]],[[15.34,1275.72],[15.34,1277.75]],[[15.25,1275.72],[15.34,1275.72]],[[13.34,1276.28],[15.34,1276.18]],[[12.03,1277.75],[12.22,1277.06],[12.72,1276.55],[13.41,1276.37],[14.1,1276.55],[14.61,1277.06],[14.8,1277.75]],[[15.71,1277.75],[15.73,1277.65],[15.78,1277.58]],[[12.44,1270.84],[12.44,1269.41]],[[12.44,1269.63],[12.44,1269.41]],[[12.38,1269.27],[12.42,1269.34],[12.44,1269.41]],[[12.44,1270.84],[12.44,1272.27]],[[12.44,1272.05],[12.44,1272.27]],[[12.44,1272.27],[12.43,1272.35],[12.38,1272.41]],[[14.51,1272.13],[14.82,1272.25],[14.96,1272.55]],[[12.44,1269.63],[12.77,1269.63]],[[12.44,1272.05],[12.77,1272.05]],[[14.41,1272.13],[14.41,1269.55]],[[14.34,1270.84],[14.34,1269.48]],[[12.77,1270.84],[12.77,1269.48]],[[14.14,1269.9],[14.14,1270.33]],[[12.97,1269.9],[12.97,1270.33]],[[12.97,1269.9],[12.86,1269.8],[12.81,1269.65],[12.84,1269.5],[12.94,1269.39]],[[12.77,1269.48],[12.97,1269.37]],[[14.14,1269.36],[14.25,1269.48],[14.3,1269.63],[14.25,1269.79],[14.14,1269.9]],[[14.34,1269.48],[14.14,1269.36]],[[12.94,1269.39],[14.17,1269.39]],[[12.97,1269.37],[14.14,1269.36]],[[14.34,1269.89],[14.41,1269.89]],[[12.97,1269.9],[14.14,1269.9]],[[12.94,1272.29],[12.84,1272.18],[12.81,1272.03],[12.86,1271.88],[12.97,1271.78]],[[12.97,1271.35],[12.85,1271.11],[12.81,1270.84]],[[12.77,1272.2],[12.97,1272.31]],[[12.81,1270.84],[12.85,1270.57],[12.97,1270.33]],[[12.77,1270.84],[12.77,1272.2]],[[12.97,1271.78],[12.97,1271.35]],[[14.14,1271.78],[14.14,1271.35]],[[14.34,1270.84],[14.34,1272.2]],[[12.97,1271.35],[14.14,1271.35]],[[14.3,1270.84],[14.26,1271.11],[14.14,1271.35]],[[14.41,1272.13],[14.51,1272.13]],[[14.34,1272.2],[14.14,1272.31]],[[12.97,1272.31],[14.14,1272.31]],[[14.34,1271.78],[14.41,1271.78]],[[12.97,1271.78],[14.14,1271.78]],[[14.14,1271.78],[14.26,1271.89],[14.3,1272.05],[14.26,1272.2],[14.14,1272.31]],[[12.94,1272.29],[14.17,1272.29]],[[14.14,1270.33],[14.26,1270.57],[14.3,1270.84]],[[12.97,1270.33],[14.14,1270.33]],[[20.97,1270.83],[21.16,1271.29],[21.62,1271.48],[22.07,1271.29],[22.26,1270.83],[22.07,1270.38],[21.62,1270.19],[21.16,1270.38],[20.97,1270.83]],[[21.61,1267.89],[21.94,1267.98],[22.18,1268.22],[22.26,1268.55],[22.16,1268.88]],[[22.17,1269.69],[21.06,1269.69]],[[19.14,1275.83],[22.75,1276.3]],[[22.16,1272.78],[22.26,1273.11],[22.19,1273.44],[21.95,1273.69],[21.62,1273.78]],[[22.17,1271.97],[21.06,1271.97]],[[17.05,1272.67],[17.02,1272.46],[17.08,1272.27],[17.22,1272.11],[17.41,1272.04]],[[21.06,1271.97],[21.19,1272.38],[21.08,1272.78]],[[17.96,1274.92],[17.05,1272.67]],[[21.62,1273.78],[21.29,1273.69],[21.05,1273.44],[20.97,1273.11],[21.08,1272.78]],[[19.14,1275.83],[18.43,1275.53],[17.96,1274.92]],[[21.14,1277.52],[19.75,1277.12],[18.44,1276.5]],[[16.78,1276.68],[17.58,1276.33],[18.44,1276.5]],[[21.14,1277.52],[21.28,1277.6],[21.33,1277.74]],[[20.6,1269.91],[20.6,1270.83]],[[20.08,1270.83],[20.08,1270.03]],[[20.6,1269.91],[20.82,1269.79],[21.06,1269.69]],[[20.6,1270.19],[20.08,1270.19]],[[19.88,1269.8],[20.02,1269.88],[20.08,1270.03]],[[19.88,1269.8],[18.1,1269.55]],[[17.63,1269.55],[18.1,1269.55]],[[21.07,1268.88],[20.97,1268.55],[21.05,1268.22],[21.28,1267.98],[21.61,1267.89]],[[21.07,1268.88],[21.19,1269.29],[21.06,1269.69]],[[20.08,1270.83],[20.08,1271.64]],[[20.6,1271.75],[20.6,1270.83]],[[21.06,1271.97],[20.83,1271.88],[20.6,1271.75]],[[20.6,1271.48],[20.08,1271.48]],[[20.08,1271.64],[20.02,1271.79],[19.88,1271.87]],[[19.88,1271.87],[18.1,1272.13]],[[17.64,1272.13],[18.1,1272.13]],[[17.45,1269.55],[17.45,1270.84]],[[17.63,1269.55],[17.64,1270.84]],[[17.45,1269.55],[17.54,1269.52],[17.63,1269.55]],[[17.45,1270.84],[17.45,1272.12]],[[17.64,1270.84],[17.64,1272.12]],[[17.64,1272.12],[17.55,1272.15],[17.45,1272.12]],[[18.1,1272.13],[18.1,1269.55]],[[22.16,1272.78],[22.04,1272.38],[22.17,1271.97]],[[22.75,1276.3],[23.58,1276.82],[23.91,1277.74]],[[22.17,1269.69],[22.41,1269.78],[22.63,1269.91]],[[22.17,1269.69],[22.04,1269.29],[22.16,1268.88]],[[22.63,1271.75],[22.41,1271.88],[22.17,1271.97]],[[22.86,1271.58],[22.86,1270.08]],[[22.63,1270.02],[22.63,1271.64]],[[22.9,1270.2],[22.87,1270.15],[22.86,1270.08]],[[22.9,1270.2],[23.08,1270.5],[23.14,1270.83]],[[22.63,1269.91],[22.63,1270.02]],[[22.63,1270.02],[22.64,1269.97],[22.69,1269.92],[22.74,1269.91],[22.8,1269.92],[22.84,1269.97],[22.86,1270.02]],[[22.86,1270.08],[22.86,1270.02]],[[23.14,1270.83],[23.08,1271.17],[22.91,1271.46]],[[22.86,1271.58],[22.87,1271.52],[22.91,1271.46]],[[22.86,1271.64],[22.83,1271.72],[22.75,1271.75],[22.66,1271.72],[22.63,1271.64]],[[22.63,1271.75],[22.63,1271.64]],[[22.86,1271.58],[22.86,1271.64]],[[21.92,1302.07],[23.17,1305.07],[26.18,1306.32],[29.19,1305.07],[30.43,1302.07],[29.19,1299.06],[26.18,1297.81],[23.17,1299.06],[21.92,1302.07]],[[30.43,1302.06],[42.93,1302.05]],[[29.18,1299.06],[38.01,1290.21]],[[26.17,1297.81],[26.16,1285.31]],[[90.0,1308.78],[90.0,1317.68],[10.0,1317.76],[9.92,1237.75],[18.82,1237.74]],[[18.82,1244.41],[18.82,1237.74]],[[83.32,1308.79],[90.0,1308.78]],[[86.79,1308.78],[86.73,1241.01]],[[88.33,1308.78],[88.3,1282.13]],[[85.01,1286.13],[85.06,1242.68]],[[18.82,1237.74],[18.82,1244.41]],[[18.82,1241.08],[86.73,1241.01]],[[41.54,1242.71],[85.06,1242.68]],[[18.82,1239.41],[45.54,1239.44]],[[85.06,1242.68],[86.73,1241.01]],[[85.01,1286.13],[86.76,1286.13]],[[88.3,1282.13],[86.76,1282.13]],[[41.54,1242.71],[41.54,1241.08]],[[45.54,1239.44],[45.54,1241.04]]]},"f510FB86":{"angle":0,"fx":50,"fy":1152.25,"mirror":false,"x":26.178,"y":1176.566,"kind":"shower","w":80,"d":80,"paths":[[[18.89,1185.57],[81.1,1185.51]],[[83.32,1183.29],[82.67,1184.86],[81.1,1185.51]],[[18.89,1185.57],[18.04,1185.41],[17.32,1184.92],[16.83,1184.2],[16.66,1183.35]],[[16.64,1160.52],[16.66,1183.35]],[[16.6,1121.14],[17.25,1119.57],[18.82,1118.91]],[[16.6,1121.14],[16.63,1143.97]],[[17.42,1160.39],[15.93,1160.57],[14.43,1160.45]],[[15.79,1152.42],[16.78,1153.31]],[[10.8,1162.35],[12.39,1160.73]],[[10.79,1155.98],[12.39,1157.59]],[[9.97,1159.16],[9.97,1155.94]],[[10.75,1155.95],[10.75,1159.16]],[[10.69,1155.94],[10.74,1155.95],[10.79,1155.98]],[[10.69,1155.94],[9.97,1155.94]],[[9.97,1159.16],[9.97,1162.39]],[[10.75,1162.37],[10.75,1159.16]],[[10.8,1162.35],[10.75,1162.38],[10.7,1162.39]],[[10.7,1162.39],[9.97,1162.39]],[[15.25,1154.28],[14.98,1157.45]],[[14.89,1152.25],[14.69,1152.99],[14.15,1153.53],[13.42,1153.72],[12.68,1153.53],[12.14,1152.99],[11.94,1152.25]],[[15.34,1154.27],[15.34,1152.25]],[[15.25,1154.28],[15.34,1154.27]],[[13.35,1153.72],[15.34,1153.81]],[[14.8,1152.25],[14.39,1153.23],[13.42,1153.63],[12.44,1153.23],[12.03,1152.25]],[[15.79,1152.42],[15.73,1152.34],[15.71,1152.25]],[[12.46,1159.16],[12.46,1160.59]],[[12.46,1160.37],[12.46,1160.59]],[[12.46,1160.59],[12.44,1160.67],[12.39,1160.73]],[[12.46,1159.16],[12.45,1157.73]],[[12.45,1157.95],[12.45,1157.73]],[[12.39,1157.59],[12.44,1157.66],[12.45,1157.73]],[[14.98,1157.45],[14.83,1157.75],[14.52,1157.87]],[[12.46,1160.37],[12.79,1160.37]],[[12.45,1157.95],[12.78,1157.95]],[[14.42,1157.87],[14.43,1160.45]],[[14.35,1159.16],[14.35,1160.52]],[[12.79,1159.16],[12.79,1160.52]],[[14.15,1160.1],[14.15,1159.67]],[[12.99,1160.1],[12.99,1159.67]],[[12.95,1160.61],[12.86,1160.5],[12.83,1160.35],[12.87,1160.2],[12.99,1160.1]],[[12.79,1160.52],[12.99,1160.63]],[[14.15,1160.1],[14.27,1160.21],[14.31,1160.37],[14.27,1160.52],[14.15,1160.63]],[[14.35,1160.52],[14.15,1160.63]],[[12.95,1160.61],[14.19,1160.61]],[[12.99,1160.63],[14.15,1160.63]],[[14.35,1160.1],[14.43,1160.1]],[[12.99,1160.1],[14.15,1160.1]],[[12.98,1158.22],[12.87,1158.12],[12.82,1157.97],[12.85,1157.82],[12.95,1157.71]],[[12.83,1159.16],[12.87,1158.89],[12.98,1158.65]],[[12.78,1157.8],[12.98,1157.69]],[[12.99,1159.67],[12.87,1159.43],[12.83,1159.16]],[[12.79,1159.16],[12.78,1157.8]],[[12.98,1158.22],[12.98,1158.65]],[[14.15,1158.22],[14.15,1158.65]],[[14.35,1159.16],[14.35,1157.8]],[[12.98,1158.65],[14.15,1158.65]],[[14.15,1158.65],[14.27,1158.89],[14.31,1159.16]],[[14.42,1157.87],[14.52,1157.87]],[[14.35,1157.8],[14.15,1157.69]],[[12.98,1157.69],[14.15,1157.69]],[[14.35,1158.21],[14.42,1158.21]],[[12.98,1158.22],[14.15,1158.22]],[[14.15,1157.69],[14.27,1157.8],[14.31,1157.95],[14.27,1158.11],[14.15,1158.22]],[[12.95,1157.71],[14.18,1157.71]],[[14.31,1159.16],[14.27,1159.43],[14.15,1159.67]],[[12.99,1159.67],[14.15,1159.67]],[[20.99,1159.15],[21.17,1159.61],[21.63,1159.8],[22.09,1159.61],[22.28,1159.15],[22.09,1158.7],[21.63,1158.51],[21.17,1158.7],[20.99,1159.15]],[[22.17,1161.1],[22.28,1161.43],[22.2,1161.76],[21.96,1162.01],[21.63,1162.1]],[[22.18,1160.29],[21.08,1160.29]],[[19.14,1154.16],[22.76,1153.68]],[[21.63,1156.21],[21.96,1156.3],[22.19,1156.54],[22.27,1156.87],[22.17,1157.2]],[[22.18,1158.01],[21.08,1158.01]],[[17.42,1157.95],[17.23,1157.88],[17.09,1157.73],[17.03,1157.53],[17.06,1157.33]],[[21.09,1157.2],[21.2,1157.61],[21.08,1158.01]],[[17.97,1155.07],[17.06,1157.33]],[[21.09,1157.2],[20.98,1156.87],[21.06,1156.54],[21.3,1156.3],[21.63,1156.21]],[[17.97,1155.07],[18.43,1154.46],[19.14,1154.16]],[[18.44,1153.49],[19.75,1152.87],[21.14,1152.47]],[[18.44,1153.49],[17.58,1153.67],[16.78,1153.31]],[[21.33,1152.24],[21.28,1152.39],[21.14,1152.47]],[[20.62,1160.07],[20.62,1159.15]],[[20.09,1159.15],[20.09,1159.96]],[[21.08,1160.29],[20.84,1160.2],[20.62,1160.07]],[[20.62,1159.8],[20.09,1159.8]],[[20.09,1159.96],[20.04,1160.11],[19.9,1160.19]],[[19.9,1160.19],[18.11,1160.45]],[[17.65,1160.45],[18.11,1160.45]],[[21.63,1162.1],[21.3,1162.01],[21.07,1161.76],[20.99,1161.43],[21.09,1161.1]],[[21.08,1160.29],[21.21,1160.7],[21.09,1161.1]],[[20.09,1159.15],[20.09,1158.35]],[[20.62,1158.23],[20.62,1159.15]],[[20.62,1158.23],[20.84,1158.11],[21.08,1158.01]],[[20.62,1158.51],[20.09,1158.51]],[[19.89,1158.12],[20.03,1158.2],[20.09,1158.35]],[[19.89,1158.12],[18.11,1157.87]],[[17.65,1157.87],[18.11,1157.87]],[[17.47,1160.44],[17.47,1159.16]],[[17.65,1160.44],[17.65,1159.16]],[[17.65,1160.44],[17.56,1160.47],[17.47,1160.44]],[[17.47,1159.16],[17.46,1157.87]],[[17.65,1159.16],[17.65,1157.87]],[[17.46,1157.87],[17.56,1157.84],[17.65,1157.87]],[[18.11,1157.87],[18.11,1160.45]],[[22.18,1158.01],[22.05,1157.61],[22.17,1157.2]],[[23.91,1152.24],[23.58,1153.16],[22.76,1153.68]],[[22.64,1160.07],[22.42,1160.2],[22.18,1160.29]],[[22.17,1161.1],[22.06,1160.7],[22.18,1160.29]],[[22.18,1158.01],[22.42,1158.1],[22.64,1158.23]],[[22.87,1158.4],[22.87,1159.9]],[[22.64,1159.96],[22.64,1158.34]],[[22.87,1159.9],[22.89,1159.84],[22.92,1159.78]],[[23.15,1159.15],[23.09,1159.49],[22.92,1159.78]],[[22.64,1160.07],[22.64,1159.96]],[[22.87,1159.96],[22.84,1160.04],[22.76,1160.07],[22.68,1160.04],[22.64,1159.96]],[[22.87,1159.9],[22.87,1159.96]],[[22.92,1158.52],[23.09,1158.82],[23.15,1159.15]],[[22.92,1158.52],[22.88,1158.47],[22.87,1158.4]],[[22.64,1158.34],[22.66,1158.29],[22.7,1158.24],[22.76,1158.23],[22.82,1158.24],[22.86,1158.29],[22.87,1158.34]],[[22.64,1158.23],[22.64,1158.34]],[[22.87,1158.4],[22.87,1158.34]],[[14.41,1144.05],[15.91,1143.92],[17.41,1144.11]],[[15.78,1152.08],[16.78,1151.18]],[[10.78,1142.16],[12.38,1143.77]],[[10.78,1148.53],[12.38,1146.91]],[[9.95,1145.34],[9.96,1148.57]],[[10.74,1148.55],[10.74,1145.34]],[[10.78,1148.53],[10.74,1148.56],[10.68,1148.57]],[[10.68,1148.57],[9.96,1148.57]],[[9.95,1145.34],[9.95,1142.12]],[[10.73,1142.13],[10.74,1145.34]],[[10.68,1142.12],[10.73,1142.13],[10.78,1142.16]],[[10.68,1142.12],[9.95,1142.12]],[[15.25,1150.22],[14.96,1147.05]],[[11.94,1152.25],[12.37,1151.21],[13.41,1150.78],[14.46,1151.21],[14.89,1152.25]],[[15.34,1150.22],[15.34,1152.25]],[[15.25,1150.22],[15.34,1150.22]],[[13.34,1150.78],[15.34,1150.68]],[[12.03,1152.25],[12.22,1151.56],[12.72,1151.05],[13.41,1150.87],[14.1,1151.05],[14.61,1151.56],[14.8,1152.25]],[[15.71,1152.25],[15.73,1152.15],[15.78,1152.08]],[[12.44,1145.34],[12.44,1143.91]],[[12.44,1144.13],[12.44,1143.91]],[[12.38,1143.77],[12.42,1143.84],[12.44,1143.91]],[[12.44,1145.34],[12.44,1146.77]],[[12.44,1146.55],[12.44,1146.77]],[[12.44,1146.77],[12.43,1146.85],[12.38,1146.91]],[[14.51,1146.63],[14.82,1146.75],[14.96,1147.05]],[[12.44,1144.13],[12.77,1144.13]],[[12.44,1146.55],[12.77,1146.55]],[[14.41,1146.63],[14.41,1144.05]],[[14.34,1145.34],[14.34,1143.98]],[[12.77,1145.34],[12.77,1143.98]],[[14.14,1144.4],[14.14,1144.83]],[[12.97,1144.4],[12.97,1144.83]],[[12.97,1144.4],[12.86,1144.3],[12.81,1144.15],[12.84,1144.0],[12.94,1143.89]],[[12.77,1143.98],[12.97,1143.87]],[[14.14,1143.86],[14.25,1143.98],[14.3,1144.13],[14.25,1144.29],[14.14,1144.4]],[[14.34,1143.98],[14.14,1143.86]],[[12.94,1143.89],[14.17,1143.89]],[[12.97,1143.87],[14.14,1143.86]],[[14.34,1144.39],[14.41,1144.39]],[[12.97,1144.4],[14.14,1144.4]],[[12.94,1146.79],[12.84,1146.68],[12.81,1146.53],[12.86,1146.38],[12.97,1146.28]],[[12.97,1145.85],[12.85,1145.61],[12.81,1145.34]],[[12.77,1146.7],[12.97,1146.81]],[[12.81,1145.34],[12.85,1145.07],[12.97,1144.83]],[[12.77,1145.34],[12.77,1146.7]],[[12.97,1146.28],[12.97,1145.85]],[[14.14,1146.28],[14.14,1145.85]],[[14.34,1145.34],[14.34,1146.7]],[[12.97,1145.85],[14.14,1145.85]],[[14.3,1145.34],[14.26,1145.61],[14.14,1145.85]],[[14.41,1146.63],[14.51,1146.63]],[[14.34,1146.7],[14.14,1146.81]],[[12.97,1146.81],[14.14,1146.81]],[[14.34,1146.28],[14.41,1146.28]],[[12.97,1146.28],[14.14,1146.28]],[[14.14,1146.28],[14.26,1146.39],[14.3,1146.55],[14.26,1146.7],[14.14,1146.81]],[[12.94,1146.79],[14.17,1146.79]],[[14.14,1144.83],[14.26,1145.07],[14.3,1145.34]],[[12.97,1144.83],[14.14,1144.83]],[[20.97,1145.33],[21.16,1145.79],[21.62,1145.98],[22.07,1145.79],[22.26,1145.33],[22.07,1144.88],[21.62,1144.69],[21.16,1144.88],[20.97,1145.33]],[[21.61,1142.39],[21.94,1142.48],[22.18,1142.72],[22.26,1143.05],[22.16,1143.38]],[[22.17,1144.19],[21.06,1144.19]],[[19.14,1150.33],[22.75,1150.8]],[[22.16,1147.28],[22.26,1147.61],[22.19,1147.94],[21.95,1148.19],[21.62,1148.28]],[[22.17,1146.47],[21.06,1146.47]],[[17.05,1147.17],[17.02,1146.96],[17.08,1146.77],[17.22,1146.61],[17.41,1146.54]],[[21.06,1146.47],[21.19,1146.88],[21.08,1147.28]],[[17.96,1149.42],[17.05,1147.17]],[[21.62,1148.28],[21.29,1148.19],[21.05,1147.94],[20.97,1147.61],[21.08,1147.28]],[[19.14,1150.33],[18.43,1150.03],[17.96,1149.42]],[[21.14,1152.02],[19.75,1151.62],[18.44,1151.0]],[[16.78,1151.18],[17.58,1150.83],[18.44,1151.0]],[[21.14,1152.02],[21.28,1152.1],[21.33,1152.24]],[[20.6,1144.41],[20.6,1145.33]],[[20.08,1145.33],[20.08,1144.53]],[[20.6,1144.41],[20.82,1144.29],[21.06,1144.19]],[[20.6,1144.69],[20.08,1144.69]],[[19.88,1144.3],[20.02,1144.38],[20.08,1144.53]],[[19.88,1144.3],[18.1,1144.05]],[[17.63,1144.05],[18.1,1144.05]],[[21.07,1143.38],[20.97,1143.05],[21.05,1142.72],[21.28,1142.48],[21.61,1142.39]],[[21.07,1143.38],[21.19,1143.79],[21.06,1144.19]],[[20.08,1145.33],[20.08,1146.14]],[[20.6,1146.25],[20.6,1145.33]],[[21.06,1146.47],[20.83,1146.38],[20.6,1146.25]],[[20.6,1145.98],[20.08,1145.98]],[[20.08,1146.14],[20.02,1146.29],[19.88,1146.37]],[[19.88,1146.37],[18.1,1146.63]],[[17.64,1146.63],[18.1,1146.63]],[[17.45,1144.05],[17.45,1145.34]],[[17.63,1144.05],[17.64,1145.34]],[[17.45,1144.05],[17.54,1144.02],[17.63,1144.05]],[[17.45,1145.34],[17.45,1146.62]],[[17.64,1145.34],[17.64,1146.62]],[[17.64,1146.62],[17.55,1146.65],[17.45,1146.62]],[[18.1,1146.63],[18.1,1144.05]],[[22.16,1147.28],[22.04,1146.88],[22.17,1146.47]],[[22.75,1150.8],[23.58,1151.32],[23.91,1152.24]],[[22.17,1144.19],[22.41,1144.28],[22.63,1144.41]],[[22.17,1144.19],[22.04,1143.79],[22.16,1143.38]],[[22.63,1146.25],[22.41,1146.38],[22.17,1146.47]],[[22.86,1146.08],[22.86,1144.58]],[[22.63,1144.52],[22.63,1146.14]],[[22.9,1144.7],[22.87,1144.65],[22.86,1144.58]],[[22.9,1144.7],[23.08,1145.0],[23.14,1145.33]],[[22.63,1144.41],[22.63,1144.52]],[[22.63,1144.52],[22.64,1144.47],[22.69,1144.42],[22.74,1144.41],[22.8,1144.42],[22.84,1144.47],[22.86,1144.52]],[[22.86,1144.58],[22.86,1144.52]],[[23.14,1145.33],[23.08,1145.67],[22.91,1145.96]],[[22.86,1146.08],[22.87,1146.02],[22.91,1145.96]],[[22.86,1146.14],[22.83,1146.22],[22.75,1146.25],[22.66,1146.22],[22.63,1146.14]],[[22.63,1146.25],[22.63,1146.14]],[[22.86,1146.08],[22.86,1146.14]],[[21.92,1176.57],[23.17,1179.57],[26.18,1180.82],[29.19,1179.57],[30.43,1176.57],[29.19,1173.56],[26.18,1172.31],[23.17,1173.56],[21.92,1176.57]],[[30.43,1176.56],[42.93,1176.55]],[[29.18,1173.56],[38.01,1164.71]],[[26.17,1172.31],[26.16,1159.81]],[[90.0,1183.28],[90.0,1192.18],[10.0,1192.26],[9.92,1112.25],[18.82,1112.24]],[[18.82,1118.91],[18.82,1112.24]],[[83.32,1183.29],[90.0,1183.28]],[[86.79,1183.28],[86.73,1115.51]],[[88.33,1183.28],[88.3,1156.63]],[[85.01,1160.63],[85.06,1117.18]],[[18.82,1112.24],[18.82,1118.91]],[[18.82,1115.58],[86.73,1115.51]],[[41.54,1117.21],[85.06,1117.18]],[[18.82,1113.91],[45.54,1113.94]],[[85.06,1117.18],[86.73,1115.51]],[[85.01,1160.63],[86.76,1160.63]],[[88.3,1156.63],[86.76,1156.63]],[[41.54,1117.21],[41.54,1115.58]],[[45.54,1113.94],[45.54,1115.54]]]},"f510FB87":{"angle":0,"fx":50,"fy":1026.75,"mirror":false,"x":26.178,"y":1051.066,"kind":"shower","w":80,"d":80,"paths":[[[18.89,1060.07],[81.1,1060.01]],[[83.32,1057.79],[82.67,1059.36],[81.1,1060.01]],[[18.89,1060.07],[18.04,1059.91],[17.32,1059.42],[16.83,1058.7],[16.66,1057.85]],[[16.64,1035.02],[16.66,1057.85]],[[16.6,995.64],[17.25,994.07],[18.82,993.41]],[[16.6,995.64],[16.63,1018.47]],[[17.42,1034.89],[15.93,1035.07],[14.43,1034.95]],[[15.79,1026.92],[16.78,1027.81]],[[10.8,1036.85],[12.39,1035.23]],[[10.79,1030.48],[12.39,1032.09]],[[9.97,1033.66],[9.97,1030.44]],[[10.75,1030.45],[10.75,1033.66]],[[10.69,1030.44],[10.74,1030.45],[10.79,1030.48]],[[10.69,1030.44],[9.97,1030.44]],[[9.97,1033.66],[9.97,1036.89]],[[10.75,1036.87],[10.75,1033.66]],[[10.8,1036.85],[10.75,1036.88],[10.7,1036.89]],[[10.7,1036.89],[9.97,1036.89]],[[15.25,1028.78],[14.98,1031.95]],[[14.89,1026.75],[14.69,1027.49],[14.15,1028.03],[13.42,1028.22],[12.68,1028.03],[12.14,1027.49],[11.94,1026.75]],[[15.34,1028.77],[15.34,1026.75]],[[15.25,1028.78],[15.34,1028.77]],[[13.35,1028.22],[15.34,1028.31]],[[14.8,1026.75],[14.39,1027.73],[13.42,1028.13],[12.44,1027.73],[12.03,1026.75]],[[15.79,1026.92],[15.73,1026.84],[15.71,1026.75]],[[12.46,1033.66],[12.46,1035.09]],[[12.46,1034.87],[12.46,1035.09]],[[12.46,1035.09],[12.44,1035.17],[12.39,1035.23]],[[12.46,1033.66],[12.45,1032.23]],[[12.45,1032.45],[12.45,1032.23]],[[12.39,1032.09],[12.44,1032.16],[12.45,1032.23]],[[14.98,1031.95],[14.83,1032.25],[14.52,1032.37]],[[12.46,1034.87],[12.79,1034.87]],[[12.45,1032.45],[12.78,1032.45]],[[14.42,1032.37],[14.43,1034.95]],[[14.35,1033.66],[14.35,1035.02]],[[12.79,1033.66],[12.79,1035.02]],[[14.15,1034.6],[14.15,1034.17]],[[12.99,1034.6],[12.99,1034.17]],[[12.95,1035.11],[12.86,1035.0],[12.83,1034.85],[12.87,1034.7],[12.99,1034.6]],[[12.79,1035.02],[12.99,1035.13]],[[14.15,1034.6],[14.27,1034.71],[14.31,1034.87],[14.27,1035.02],[14.15,1035.13]],[[14.35,1035.02],[14.15,1035.13]],[[12.95,1035.11],[14.19,1035.11]],[[12.99,1035.13],[14.15,1035.13]],[[14.35,1034.6],[14.43,1034.6]],[[12.99,1034.6],[14.15,1034.6]],[[12.98,1032.72],[12.87,1032.62],[12.82,1032.47],[12.85,1032.32],[12.95,1032.21]],[[12.83,1033.66],[12.87,1033.39],[12.98,1033.15]],[[12.78,1032.3],[12.98,1032.19]],[[12.99,1034.17],[12.87,1033.93],[12.83,1033.66]],[[12.79,1033.66],[12.78,1032.3]],[[12.98,1032.72],[12.98,1033.15]],[[14.15,1032.72],[14.15,1033.15]],[[14.35,1033.66],[14.35,1032.3]],[[12.98,1033.15],[14.15,1033.15]],[[14.15,1033.15],[14.27,1033.39],[14.31,1033.66]],[[14.42,1032.37],[14.52,1032.37]],[[14.35,1032.3],[14.15,1032.19]],[[12.98,1032.19],[14.15,1032.19]],[[14.35,1032.71],[14.42,1032.71]],[[12.98,1032.72],[14.15,1032.72]],[[14.15,1032.19],[14.27,1032.3],[14.31,1032.45],[14.27,1032.61],[14.15,1032.72]],[[12.95,1032.21],[14.18,1032.21]],[[14.31,1033.66],[14.27,1033.93],[14.15,1034.17]],[[12.99,1034.17],[14.15,1034.17]],[[20.99,1033.65],[21.17,1034.11],[21.63,1034.3],[22.09,1034.11],[22.28,1033.65],[22.09,1033.2],[21.63,1033.01],[21.17,1033.2],[20.99,1033.65]],[[22.17,1035.6],[22.28,1035.93],[22.2,1036.26],[21.96,1036.51],[21.63,1036.6]],[[22.18,1034.79],[21.08,1034.79]],[[19.14,1028.66],[22.76,1028.18]],[[21.63,1030.71],[21.96,1030.8],[22.19,1031.04],[22.27,1031.37],[22.17,1031.7]],[[22.18,1032.51],[21.08,1032.51]],[[17.42,1032.45],[17.23,1032.38],[17.09,1032.23],[17.03,1032.03],[17.06,1031.83]],[[21.09,1031.7],[21.2,1032.11],[21.08,1032.51]],[[17.97,1029.57],[17.06,1031.83]],[[21.09,1031.7],[20.98,1031.37],[21.06,1031.04],[21.3,1030.8],[21.63,1030.71]],[[17.97,1029.57],[18.43,1028.96],[19.14,1028.66]],[[18.44,1027.99],[19.75,1027.37],[21.14,1026.97]],[[18.44,1027.99],[17.58,1028.17],[16.78,1027.81]],[[21.33,1026.74],[21.28,1026.89],[21.14,1026.97]],[[20.62,1034.57],[20.62,1033.65]],[[20.09,1033.65],[20.09,1034.46]],[[21.08,1034.79],[20.84,1034.7],[20.62,1034.57]],[[20.62,1034.3],[20.09,1034.3]],[[20.09,1034.46],[20.04,1034.61],[19.9,1034.69]],[[19.9,1034.69],[18.11,1034.95]],[[17.65,1034.95],[18.11,1034.95]],[[21.63,1036.6],[21.3,1036.51],[21.07,1036.26],[20.99,1035.93],[21.09,1035.6]],[[21.08,1034.79],[21.21,1035.2],[21.09,1035.6]],[[20.09,1033.65],[20.09,1032.85]],[[20.62,1032.73],[20.62,1033.65]],[[20.62,1032.73],[20.84,1032.61],[21.08,1032.51]],[[20.62,1033.01],[20.09,1033.01]],[[19.89,1032.62],[20.03,1032.7],[20.09,1032.85]],[[19.89,1032.62],[18.11,1032.37]],[[17.65,1032.37],[18.11,1032.37]],[[17.47,1034.94],[17.47,1033.66]],[[17.65,1034.94],[17.65,1033.66]],[[17.65,1034.94],[17.56,1034.97],[17.47,1034.94]],[[17.47,1033.66],[17.46,1032.37]],[[17.65,1033.66],[17.65,1032.37]],[[17.46,1032.37],[17.56,1032.34],[17.65,1032.37]],[[18.11,1032.37],[18.11,1034.95]],[[22.18,1032.51],[22.05,1032.11],[22.17,1031.7]],[[23.91,1026.74],[23.58,1027.66],[22.76,1028.18]],[[22.64,1034.57],[22.42,1034.7],[22.18,1034.79]],[[22.17,1035.6],[22.06,1035.2],[22.18,1034.79]],[[22.18,1032.51],[22.42,1032.6],[22.64,1032.73]],[[22.87,1032.9],[22.87,1034.4]],[[22.64,1034.46],[22.64,1032.84]],[[22.87,1034.4],[22.89,1034.34],[22.92,1034.28]],[[23.15,1033.65],[23.09,1033.99],[22.92,1034.28]],[[22.64,1034.57],[22.64,1034.46]],[[22.87,1034.46],[22.84,1034.54],[22.76,1034.57],[22.68,1034.54],[22.64,1034.46]],[[22.87,1034.4],[22.87,1034.46]],[[22.92,1033.02],[23.09,1033.32],[23.15,1033.65]],[[22.92,1033.02],[22.88,1032.97],[22.87,1032.9]],[[22.64,1032.84],[22.66,1032.79],[22.7,1032.74],[22.76,1032.73],[22.82,1032.74],[22.86,1032.79],[22.87,1032.84]],[[22.64,1032.73],[22.64,1032.84]],[[22.87,1032.9],[22.87,1032.84]],[[14.41,1018.55],[15.91,1018.42],[17.41,1018.61]],[[15.78,1026.58],[16.78,1025.68]],[[10.78,1016.66],[12.38,1018.27]],[[10.78,1023.03],[12.38,1021.41]],[[9.95,1019.84],[9.96,1023.07]],[[10.74,1023.05],[10.74,1019.84]],[[10.78,1023.03],[10.74,1023.06],[10.68,1023.07]],[[10.68,1023.07],[9.96,1023.07]],[[9.95,1019.84],[9.95,1016.62]],[[10.73,1016.63],[10.74,1019.84]],[[10.68,1016.62],[10.73,1016.63],[10.78,1016.66]],[[10.68,1016.62],[9.95,1016.62]],[[15.25,1024.72],[14.96,1021.55]],[[11.94,1026.75],[12.37,1025.71],[13.41,1025.28],[14.46,1025.71],[14.89,1026.75]],[[15.34,1024.72],[15.34,1026.75]],[[15.25,1024.72],[15.34,1024.72]],[[13.34,1025.28],[15.34,1025.18]],[[12.03,1026.75],[12.22,1026.06],[12.72,1025.55],[13.41,1025.37],[14.1,1025.55],[14.61,1026.06],[14.8,1026.75]],[[15.71,1026.75],[15.73,1026.65],[15.78,1026.58]],[[12.44,1019.84],[12.44,1018.41]],[[12.44,1018.63],[12.44,1018.41]],[[12.38,1018.27],[12.42,1018.34],[12.44,1018.41]],[[12.44,1019.84],[12.44,1021.27]],[[12.44,1021.05],[12.44,1021.27]],[[12.44,1021.27],[12.43,1021.35],[12.38,1021.41]],[[14.51,1021.13],[14.82,1021.25],[14.96,1021.55]],[[12.44,1018.63],[12.77,1018.63]],[[12.44,1021.05],[12.77,1021.05]],[[14.41,1021.13],[14.41,1018.55]],[[14.34,1019.84],[14.34,1018.48]],[[12.77,1019.84],[12.77,1018.48]],[[14.14,1018.9],[14.14,1019.33]],[[12.97,1018.9],[12.97,1019.33]],[[12.97,1018.9],[12.86,1018.8],[12.81,1018.65],[12.84,1018.5],[12.94,1018.39]],[[12.77,1018.48],[12.97,1018.37]],[[14.14,1018.36],[14.25,1018.48],[14.3,1018.63],[14.25,1018.79],[14.14,1018.9]],[[14.34,1018.48],[14.14,1018.36]],[[12.94,1018.39],[14.17,1018.39]],[[12.97,1018.37],[14.14,1018.36]],[[14.34,1018.89],[14.41,1018.89]],[[12.97,1018.9],[14.14,1018.9]],[[12.94,1021.29],[12.84,1021.18],[12.81,1021.03],[12.86,1020.88],[12.97,1020.78]],[[12.97,1020.35],[12.85,1020.11],[12.81,1019.84]],[[12.77,1021.2],[12.97,1021.31]],[[12.81,1019.84],[12.85,1019.57],[12.97,1019.33]],[[12.77,1019.84],[12.77,1021.2]],[[12.97,1020.78],[12.97,1020.35]],[[14.14,1020.78],[14.14,1020.35]],[[14.34,1019.84],[14.34,1021.2]],[[12.97,1020.35],[14.14,1020.35]],[[14.3,1019.84],[14.26,1020.11],[14.14,1020.35]],[[14.41,1021.13],[14.51,1021.13]],[[14.34,1021.2],[14.14,1021.31]],[[12.97,1021.31],[14.14,1021.31]],[[14.34,1020.78],[14.41,1020.78]],[[12.97,1020.78],[14.14,1020.78]],[[14.14,1020.78],[14.26,1020.89],[14.3,1021.05],[14.26,1021.2],[14.14,1021.31]],[[12.94,1021.29],[14.17,1021.29]],[[14.14,1019.33],[14.26,1019.57],[14.3,1019.84]],[[12.97,1019.33],[14.14,1019.33]],[[20.97,1019.83],[21.16,1020.29],[21.62,1020.48],[22.07,1020.29],[22.26,1019.83],[22.07,1019.38],[21.62,1019.19],[21.16,1019.38],[20.97,1019.83]],[[21.61,1016.89],[21.94,1016.98],[22.18,1017.22],[22.26,1017.55],[22.16,1017.88]],[[22.17,1018.69],[21.06,1018.69]],[[19.14,1024.83],[22.75,1025.3]],[[22.16,1021.78],[22.26,1022.11],[22.19,1022.44],[21.95,1022.69],[21.62,1022.78]],[[22.17,1020.97],[21.06,1020.97]],[[17.05,1021.67],[17.02,1021.46],[17.08,1021.27],[17.22,1021.11],[17.41,1021.04]],[[21.06,1020.97],[21.19,1021.38],[21.08,1021.78]],[[17.96,1023.92],[17.05,1021.67]],[[21.62,1022.78],[21.29,1022.69],[21.05,1022.44],[20.97,1022.11],[21.08,1021.78]],[[19.14,1024.83],[18.43,1024.53],[17.96,1023.92]],[[21.14,1026.52],[19.75,1026.12],[18.44,1025.5]],[[16.78,1025.68],[17.58,1025.33],[18.44,1025.5]],[[21.14,1026.52],[21.28,1026.6],[21.33,1026.74]],[[20.6,1018.91],[20.6,1019.83]],[[20.08,1019.83],[20.08,1019.03]],[[20.6,1018.91],[20.82,1018.79],[21.06,1018.69]],[[20.6,1019.19],[20.08,1019.19]],[[19.88,1018.8],[20.02,1018.88],[20.08,1019.03]],[[19.88,1018.8],[18.1,1018.55]],[[17.63,1018.55],[18.1,1018.55]],[[21.07,1017.88],[20.97,1017.55],[21.05,1017.22],[21.28,1016.98],[21.61,1016.89]],[[21.07,1017.88],[21.19,1018.29],[21.06,1018.69]],[[20.08,1019.83],[20.08,1020.64]],[[20.6,1020.75],[20.6,1019.83]],[[21.06,1020.97],[20.83,1020.88],[20.6,1020.75]],[[20.6,1020.48],[20.08,1020.48]],[[20.08,1020.64],[20.02,1020.79],[19.88,1020.87]],[[19.88,1020.87],[18.1,1021.13]],[[17.64,1021.13],[18.1,1021.13]],[[17.45,1018.55],[17.45,1019.84]],[[17.63,1018.55],[17.64,1019.84]],[[17.45,1018.55],[17.54,1018.52],[17.63,1018.55]],[[17.45,1019.84],[17.45,1021.12]],[[17.64,1019.84],[17.64,1021.12]],[[17.64,1021.12],[17.55,1021.15],[17.45,1021.12]],[[18.1,1021.13],[18.1,1018.55]],[[22.16,1021.78],[22.04,1021.38],[22.17,1020.97]],[[22.75,1025.3],[23.58,1025.82],[23.91,1026.74]],[[22.17,1018.69],[22.41,1018.78],[22.63,1018.91]],[[22.17,1018.69],[22.04,1018.29],[22.16,1017.88]],[[22.63,1020.75],[22.41,1020.88],[22.17,1020.97]],[[22.86,1020.58],[22.86,1019.08]],[[22.63,1019.02],[22.63,1020.64]],[[22.9,1019.2],[22.87,1019.15],[22.86,1019.08]],[[22.9,1019.2],[23.08,1019.5],[23.14,1019.83]],[[22.63,1018.91],[22.63,1019.02]],[[22.63,1019.02],[22.64,1018.97],[22.69,1018.92],[22.74,1018.91],[22.8,1018.92],[22.84,1018.97],[22.86,1019.02]],[[22.86,1019.08],[22.86,1019.02]],[[23.14,1019.83],[23.08,1020.17],[22.91,1020.46]],[[22.86,1020.58],[22.87,1020.52],[22.91,1020.46]],[[22.86,1020.64],[22.83,1020.72],[22.75,1020.75],[22.66,1020.72],[22.63,1020.64]],[[22.63,1020.75],[22.63,1020.64]],[[22.86,1020.58],[22.86,1020.64]],[[21.92,1051.07],[23.17,1054.07],[26.18,1055.32],[29.19,1054.07],[30.43,1051.07],[29.19,1048.06],[26.18,1046.81],[23.17,1048.06],[21.92,1051.07]],[[30.43,1051.06],[42.93,1051.05]],[[29.18,1048.06],[38.01,1039.21]],[[26.17,1046.81],[26.16,1034.31]],[[90.0,1057.78],[90.0,1066.68],[10.0,1066.76],[9.92,986.75],[18.82,986.74]],[[18.82,993.41],[18.82,986.74]],[[83.32,1057.79],[90.0,1057.78]],[[86.79,1057.78],[86.73,990.01]],[[88.33,1057.78],[88.3,1031.13]],[[85.01,1035.13],[85.06,991.68]],[[18.82,986.74],[18.82,993.41]],[[18.82,990.08],[86.73,990.01]],[[41.54,991.71],[85.06,991.68]],[[18.82,988.41],[45.54,988.44]],[[85.06,991.68],[86.73,990.01]],[[85.01,1035.13],[86.76,1035.13]],[[88.3,1031.13],[86.76,1031.13]],[[41.54,991.71],[41.54,990.08]],[[45.54,988.44],[45.54,990.04]]]},"f510FB88":{"angle":0,"fx":50,"fy":901.25,"mirror":false,"x":26.178,"y":925.566,"kind":"shower","w":80,"d":80,"paths":[[[18.89,934.57],[81.1,934.51]],[[83.32,932.29],[82.67,933.86],[81.1,934.51]],[[18.89,934.57],[18.04,934.41],[17.32,933.92],[16.83,933.2],[16.66,932.35]],[[16.64,909.52],[16.66,932.35]],[[16.6,870.14],[17.25,868.57],[18.82,867.91]],[[16.6,870.14],[16.63,892.97]],[[17.42,909.39],[15.93,909.57],[14.43,909.45]],[[15.79,901.42],[16.78,902.31]],[[10.8,911.35],[12.39,909.73]],[[10.79,904.98],[12.39,906.59]],[[9.97,908.16],[9.97,904.94]],[[10.75,904.95],[10.75,908.16]],[[10.69,904.94],[10.74,904.95],[10.79,904.98]],[[10.69,904.94],[9.97,904.94]],[[9.97,908.16],[9.97,911.39]],[[10.75,911.37],[10.75,908.16]],[[10.8,911.35],[10.75,911.38],[10.7,911.39]],[[10.7,911.39],[9.97,911.39]],[[15.25,903.28],[14.98,906.45]],[[14.89,901.25],[14.69,901.99],[14.15,902.53],[13.42,902.72],[12.68,902.53],[12.14,901.99],[11.94,901.25]],[[15.34,903.27],[15.34,901.25]],[[15.25,903.28],[15.34,903.27]],[[13.35,902.72],[15.34,902.81]],[[14.8,901.25],[14.39,902.23],[13.42,902.63],[12.44,902.23],[12.03,901.25]],[[15.79,901.42],[15.73,901.34],[15.71,901.25]],[[12.46,908.16],[12.46,909.59]],[[12.46,909.37],[12.46,909.59]],[[12.46,909.59],[12.44,909.67],[12.39,909.73]],[[12.46,908.16],[12.45,906.73]],[[12.45,906.95],[12.45,906.73]],[[12.39,906.59],[12.44,906.66],[12.45,906.73]],[[14.98,906.45],[14.83,906.75],[14.52,906.87]],[[12.46,909.37],[12.79,909.37]],[[12.45,906.95],[12.78,906.95]],[[14.42,906.87],[14.43,909.45]],[[14.35,908.16],[14.35,909.52]],[[12.79,908.16],[12.79,909.52]],[[14.15,909.1],[14.15,908.67]],[[12.99,909.1],[12.99,908.67]],[[12.95,909.61],[12.86,909.5],[12.83,909.35],[12.87,909.2],[12.99,909.1]],[[12.79,909.52],[12.99,909.63]],[[14.15,909.1],[14.27,909.21],[14.31,909.37],[14.27,909.52],[14.15,909.63]],[[14.35,909.52],[14.15,909.63]],[[12.95,909.61],[14.19,909.61]],[[12.99,909.63],[14.15,909.63]],[[14.35,909.1],[14.43,909.1]],[[12.99,909.1],[14.15,909.1]],[[12.98,907.22],[12.87,907.12],[12.82,906.97],[12.85,906.82],[12.95,906.71]],[[12.83,908.16],[12.87,907.89],[12.98,907.65]],[[12.78,906.8],[12.98,906.69]],[[12.99,908.67],[12.87,908.43],[12.83,908.16]],[[12.79,908.16],[12.78,906.8]],[[12.98,907.22],[12.98,907.65]],[[14.15,907.22],[14.15,907.65]],[[14.35,908.16],[14.35,906.8]],[[12.98,907.65],[14.15,907.65]],[[14.15,907.65],[14.27,907.89],[14.31,908.16]],[[14.42,906.87],[14.52,906.87]],[[14.35,906.8],[14.15,906.69]],[[12.98,906.69],[14.15,906.69]],[[14.35,907.21],[14.42,907.21]],[[12.98,907.22],[14.15,907.22]],[[14.15,906.69],[14.27,906.8],[14.31,906.95],[14.27,907.11],[14.15,907.22]],[[12.95,906.71],[14.18,906.71]],[[14.31,908.16],[14.27,908.43],[14.15,908.67]],[[12.99,908.67],[14.15,908.67]],[[20.99,908.15],[21.17,908.61],[21.63,908.8],[22.09,908.61],[22.28,908.15],[22.09,907.7],[21.63,907.51],[21.17,907.7],[20.99,908.15]],[[22.17,910.1],[22.28,910.43],[22.2,910.76],[21.96,911.01],[21.63,911.1]],[[22.18,909.29],[21.08,909.29]],[[19.14,903.16],[22.76,902.68]],[[21.63,905.21],[21.96,905.3],[22.19,905.54],[22.27,905.87],[22.17,906.2]],[[22.18,907.01],[21.08,907.01]],[[17.42,906.95],[17.23,906.88],[17.09,906.73],[17.03,906.53],[17.06,906.33]],[[21.09,906.2],[21.2,906.61],[21.08,907.01]],[[17.97,904.07],[17.06,906.33]],[[21.09,906.2],[20.98,905.87],[21.06,905.54],[21.3,905.3],[21.63,905.21]],[[17.97,904.07],[18.43,903.46],[19.14,903.16]],[[18.44,902.49],[19.75,901.87],[21.14,901.47]],[[18.44,902.49],[17.58,902.67],[16.78,902.31]],[[21.33,901.24],[21.28,901.39],[21.14,901.47]],[[20.62,909.07],[20.62,908.15]],[[20.09,908.15],[20.09,908.96]],[[21.08,909.29],[20.84,909.2],[20.62,909.07]],[[20.62,908.8],[20.09,908.8]],[[20.09,908.96],[20.04,909.11],[19.9,909.19]],[[19.9,909.19],[18.11,909.45]],[[17.65,909.45],[18.11,909.45]],[[21.63,911.1],[21.3,911.01],[21.07,910.76],[20.99,910.43],[21.09,910.1]],[[21.08,909.29],[21.21,909.7],[21.09,910.1]],[[20.09,908.15],[20.09,907.35]],[[20.62,907.23],[20.62,908.15]],[[20.62,907.23],[20.84,907.11],[21.08,907.01]],[[20.62,907.51],[20.09,907.51]],[[19.89,907.12],[20.03,907.2],[20.09,907.35]],[[19.89,907.12],[18.11,906.87]],[[17.65,906.87],[18.11,906.87]],[[17.47,909.44],[17.47,908.16]],[[17.65,909.44],[17.65,908.16]],[[17.65,909.44],[17.56,909.47],[17.47,909.44]],[[17.47,908.16],[17.46,906.87]],[[17.65,908.16],[17.65,906.87]],[[17.46,906.87],[17.56,906.84],[17.65,906.87]],[[18.11,906.87],[18.11,909.45]],[[22.18,907.01],[22.05,906.61],[22.17,906.2]],[[23.91,901.24],[23.58,902.16],[22.76,902.68]],[[22.64,909.07],[22.42,909.2],[22.18,909.29]],[[22.17,910.1],[22.06,909.7],[22.18,909.29]],[[22.18,907.01],[22.42,907.1],[22.64,907.23]],[[22.87,907.4],[22.87,908.9]],[[22.64,908.96],[22.64,907.34]],[[22.87,908.9],[22.89,908.84],[22.92,908.78]],[[23.15,908.15],[23.09,908.49],[22.92,908.78]],[[22.64,909.07],[22.64,908.96]],[[22.87,908.96],[22.84,909.04],[22.76,909.07],[22.68,909.04],[22.64,908.96]],[[22.87,908.9],[22.87,908.96]],[[22.92,907.52],[23.09,907.82],[23.15,908.15]],[[22.92,907.52],[22.88,907.47],[22.87,907.4]],[[22.64,907.34],[22.66,907.29],[22.7,907.24],[22.76,907.23],[22.82,907.24],[22.86,907.29],[22.87,907.34]],[[22.64,907.23],[22.64,907.34]],[[22.87,907.4],[22.87,907.34]],[[14.41,893.05],[15.91,892.92],[17.41,893.11]],[[15.78,901.08],[16.78,900.18]],[[10.78,891.16],[12.38,892.77]],[[10.78,897.53],[12.38,895.91]],[[9.95,894.34],[9.96,897.57]],[[10.74,897.55],[10.74,894.34]],[[10.78,897.53],[10.74,897.56],[10.68,897.57]],[[10.68,897.57],[9.96,897.57]],[[9.95,894.34],[9.95,891.12]],[[10.73,891.13],[10.74,894.34]],[[10.68,891.12],[10.73,891.13],[10.78,891.16]],[[10.68,891.12],[9.95,891.12]],[[15.25,899.22],[14.96,896.05]],[[11.94,901.25],[12.37,900.21],[13.41,899.78],[14.46,900.21],[14.89,901.25]],[[15.34,899.22],[15.34,901.25]],[[15.25,899.22],[15.34,899.22]],[[13.34,899.78],[15.34,899.68]],[[12.03,901.25],[12.22,900.56],[12.72,900.05],[13.41,899.87],[14.1,900.05],[14.61,900.56],[14.8,901.25]],[[15.71,901.25],[15.73,901.15],[15.78,901.08]],[[12.44,894.34],[12.44,892.91]],[[12.44,893.13],[12.44,892.91]],[[12.38,892.77],[12.42,892.84],[12.44,892.91]],[[12.44,894.34],[12.44,895.77]],[[12.44,895.55],[12.44,895.77]],[[12.44,895.77],[12.43,895.85],[12.38,895.91]],[[14.51,895.63],[14.82,895.75],[14.96,896.05]],[[12.44,893.13],[12.77,893.13]],[[12.44,895.55],[12.77,895.55]],[[14.41,895.63],[14.41,893.05]],[[14.34,894.34],[14.34,892.98]],[[12.77,894.34],[12.77,892.98]],[[14.14,893.4],[14.14,893.83]],[[12.97,893.4],[12.97,893.83]],[[12.97,893.4],[12.86,893.3],[12.81,893.15],[12.84,893.0],[12.94,892.89]],[[12.77,892.98],[12.97,892.87]],[[14.14,892.86],[14.25,892.98],[14.3,893.13],[14.25,893.29],[14.14,893.4]],[[14.34,892.98],[14.14,892.86]],[[12.94,892.89],[14.17,892.89]],[[12.97,892.87],[14.14,892.86]],[[14.34,893.39],[14.41,893.39]],[[12.97,893.4],[14.14,893.4]],[[12.94,895.79],[12.84,895.68],[12.81,895.53],[12.86,895.38],[12.97,895.28]],[[12.97,894.85],[12.85,894.61],[12.81,894.34]],[[12.77,895.7],[12.97,895.81]],[[12.81,894.34],[12.85,894.07],[12.97,893.83]],[[12.77,894.34],[12.77,895.7]],[[12.97,895.28],[12.97,894.85]],[[14.14,895.28],[14.14,894.85]],[[14.34,894.34],[14.34,895.7]],[[12.97,894.85],[14.14,894.85]],[[14.3,894.34],[14.26,894.61],[14.14,894.85]],[[14.41,895.63],[14.51,895.63]],[[14.34,895.7],[14.14,895.81]],[[12.97,895.81],[14.14,895.81]],[[14.34,895.28],[14.41,895.28]],[[12.97,895.28],[14.14,895.28]],[[14.14,895.28],[14.26,895.39],[14.3,895.55],[14.26,895.7],[14.14,895.81]],[[12.94,895.79],[14.17,895.79]],[[14.14,893.83],[14.26,894.07],[14.3,894.34]],[[12.97,893.83],[14.14,893.83]],[[20.97,894.33],[21.16,894.79],[21.62,894.98],[22.07,894.79],[22.26,894.33],[22.07,893.88],[21.62,893.69],[21.16,893.88],[20.97,894.33]],[[21.61,891.39],[21.94,891.48],[22.18,891.72],[22.26,892.05],[22.16,892.38]],[[22.17,893.19],[21.06,893.19]],[[19.14,899.33],[22.75,899.8]],[[22.16,896.28],[22.26,896.61],[22.19,896.94],[21.95,897.19],[21.62,897.28]],[[22.17,895.47],[21.06,895.47]],[[17.05,896.17],[17.02,895.96],[17.08,895.77],[17.22,895.61],[17.41,895.54]],[[21.06,895.47],[21.19,895.88],[21.08,896.28]],[[17.96,898.42],[17.05,896.17]],[[21.62,897.28],[21.29,897.19],[21.05,896.94],[20.97,896.61],[21.08,896.28]],[[19.14,899.33],[18.43,899.03],[17.96,898.42]],[[21.14,901.02],[19.75,900.62],[18.44,900.0]],[[16.78,900.18],[17.58,899.83],[18.44,900.0]],[[21.14,901.02],[21.28,901.1],[21.33,901.24]],[[20.6,893.41],[20.6,894.33]],[[20.08,894.33],[20.08,893.53]],[[20.6,893.41],[20.82,893.29],[21.06,893.19]],[[20.6,893.69],[20.08,893.69]],[[19.88,893.3],[20.02,893.38],[20.08,893.53]],[[19.88,893.3],[18.1,893.05]],[[17.63,893.05],[18.1,893.05]],[[21.07,892.38],[20.97,892.05],[21.05,891.72],[21.28,891.48],[21.61,891.39]],[[21.07,892.38],[21.19,892.79],[21.06,893.19]],[[20.08,894.33],[20.08,895.14]],[[20.6,895.25],[20.6,894.33]],[[21.06,895.47],[20.83,895.38],[20.6,895.25]],[[20.6,894.98],[20.08,894.98]],[[20.08,895.14],[20.02,895.29],[19.88,895.37]],[[19.88,895.37],[18.1,895.63]],[[17.64,895.63],[18.1,895.63]],[[17.45,893.05],[17.45,894.34]],[[17.63,893.05],[17.64,894.34]],[[17.45,893.05],[17.54,893.02],[17.63,893.05]],[[17.45,894.34],[17.45,895.62]],[[17.64,894.34],[17.64,895.62]],[[17.64,895.62],[17.55,895.65],[17.45,895.62]],[[18.1,895.63],[18.1,893.05]],[[22.16,896.28],[22.04,895.88],[22.17,895.47]],[[22.75,899.8],[23.58,900.32],[23.91,901.24]],[[22.17,893.19],[22.41,893.28],[22.63,893.41]],[[22.17,893.19],[22.04,892.79],[22.16,892.38]],[[22.63,895.25],[22.41,895.38],[22.17,895.47]],[[22.86,895.08],[22.86,893.58]],[[22.63,893.52],[22.63,895.14]],[[22.9,893.7],[22.87,893.65],[22.86,893.58]],[[22.9,893.7],[23.08,894.0],[23.14,894.33]],[[22.63,893.41],[22.63,893.52]],[[22.63,893.52],[22.64,893.47],[22.69,893.42],[22.74,893.41],[22.8,893.42],[22.84,893.47],[22.86,893.52]],[[22.86,893.58],[22.86,893.52]],[[23.14,894.33],[23.08,894.67],[22.91,894.96]],[[22.86,895.08],[22.87,895.02],[22.91,894.96]],[[22.86,895.14],[22.83,895.22],[22.75,895.25],[22.66,895.22],[22.63,895.14]],[[22.63,895.25],[22.63,895.14]],[[22.86,895.08],[22.86,895.14]],[[21.92,925.57],[23.17,928.57],[26.18,929.82],[29.19,928.57],[30.43,925.57],[29.19,922.56],[26.18,921.31],[23.17,922.56],[21.92,925.57]],[[30.43,925.56],[42.93,925.55]],[[29.18,922.56],[38.01,913.71]],[[26.17,921.31],[26.16,908.81]],[[90.0,932.28],[90.0,941.18],[10.0,941.26],[9.92,861.25],[18.82,861.24]],[[18.82,867.91],[18.82,861.24]],[[83.32,932.29],[90.0,932.28]],[[86.79,932.28],[86.73,864.51]],[[88.33,932.28],[88.3,905.63]],[[85.01,909.63],[85.06,866.18]],[[18.82,861.24],[18.82,867.91]],[[18.82,864.58],[86.73,864.51]],[[41.54,866.21],[85.06,866.18]],[[18.82,862.91],[45.54,862.94]],[[85.06,866.18],[86.73,864.51]],[[85.01,909.63],[86.76,909.63]],[[88.3,905.63],[86.76,905.63]],[[41.54,866.21],[41.54,864.58]],[[45.54,862.94],[45.54,864.54]]]},"f511AF1E":{"angle":270,"fx":1292.125,"fy":852.75,"mirror":false,"x":1286.6,"y":858.627,"kind":"prefWallWC","w":36,"d":54,"paths":[[[1287.53,846.32],[1285.87,847.0],[1284.09,847.24]],[[1284.09,870.02],[1285.87,870.25],[1287.53,870.93]],[[1323.75,858.63],[1323.37,861.51],[1322.24,864.2]],[[1322.24,864.2],[1320.12,867.09],[1317.43,869.47]],[[1317.43,869.47],[1314.2,871.38],[1310.71,872.73]],[[1310.71,872.73],[1306.47,873.65],[1302.15,873.96]],[[1302.15,869.86],[1299.22,869.47],[1296.54,868.35],[1294.23,866.59],[1292.42,864.24],[1291.3,861.51],[1290.92,858.63],[1291.3,855.74],[1292.42,853.01],[1294.23,850.67],[1296.54,848.9],[1299.22,847.78],[1302.15,847.4]],[[1309.55,868.79],[1305.89,869.59],[1302.15,869.86]],[[1317.43,847.78],[1320.12,850.16],[1322.24,853.05]],[[1322.24,853.05],[1323.37,855.74],[1323.75,858.63]],[[1290.92,844.38],[1287.53,846.32]],[[1302.15,862.95],[1301.97,862.9],[1301.84,862.77]],[[1301.84,862.77],[1301.57,862.24],[1301.38,861.68]],[[1301.38,861.68],[1301.25,861.05],[1301.16,860.41]],[[1301.16,860.41],[1301.09,859.52],[1301.07,858.63]],[[1301.07,858.63],[1301.09,857.74],[1301.16,856.85]],[[1301.16,856.85],[1301.25,856.21],[1301.38,855.57]],[[1301.38,855.57],[1301.57,855.01],[1301.84,854.48]],[[1301.84,854.48],[1301.97,854.35],[1302.15,854.31]],[[1290.92,844.38],[1296.51,843.6],[1302.15,843.29]],[[1318.7,862.13],[1317.09,864.32],[1315.05,866.12]],[[1319.65,858.63],[1319.41,860.44],[1318.7,862.13]],[[1308.9,860.41],[1308.9,858.63]],[[1308.9,860.41],[1308.56,861.28],[1307.73,861.7]],[[1307.73,855.55],[1308.56,855.97],[1308.9,856.84]],[[1308.9,856.84],[1308.9,858.63]],[[1310.71,844.52],[1314.2,845.87],[1317.43,847.78]],[[1315.05,866.12],[1312.41,867.69],[1309.55,868.79]],[[1301.61,862.33],[1307.73,861.7]],[[1301.61,854.93],[1307.73,855.55]],[[1302.15,847.4],[1305.89,847.66],[1309.55,848.46]],[[1309.55,848.46],[1312.41,849.57],[1315.05,851.13]],[[1315.05,851.13],[1317.09,852.93],[1318.7,855.12]],[[1318.7,855.12],[1319.41,856.81],[1319.65,858.63]],[[1302.15,843.29],[1306.47,843.6],[1310.71,844.52]],[[1290.92,872.88],[1287.53,870.93]],[[1302.15,873.96],[1296.51,873.65],[1290.92,872.88]],[[1278.22,846.75],[1278.22,870.51]],[[1265.0,846.75],[1265.0,870.51]],[[1277.53,846.75],[1277.53,870.51]],[[1279.43,847.61],[1279.43,869.64]],[[1280.98,867.92],[1280.51,869.65],[1279.24,870.92]],[[1274.76,843.29],[1277.21,844.3],[1278.22,846.75]],[[1274.07,843.29],[1276.52,844.3],[1277.53,846.75]],[[1275.11,843.29],[1268.46,843.29]],[[1275.11,843.29],[1278.16,844.56],[1279.43,847.61]],[[1265.0,846.75],[1265.26,845.42],[1266.01,844.3],[1267.13,843.55],[1268.46,843.29]],[[1280.98,849.34],[1280.98,867.92]],[[1279.24,846.33],[1280.51,847.6],[1280.98,849.34]],[[1280.27,847.24],[1284.09,847.24]],[[1275.11,873.96],[1268.46,873.96]],[[1279.43,869.64],[1278.16,872.7],[1275.11,873.96]],[[1280.27,870.02],[1284.09,870.02]],[[1278.22,870.51],[1277.21,872.95],[1274.76,873.96]],[[1268.46,873.96],[1266.01,872.95],[1265.0,870.51]],[[1277.53,870.51],[1276.52,872.95],[1274.07,873.96]],[[1270.53,836.12],[1270.26,836.01],[1270.01,835.87]],[[1270.01,835.87],[1270.01,835.56]],[[1272.3,835.74],[1272.3,835.87]],[[1272.3,835.87],[1272.05,836.01],[1271.77,836.12]],[[1270.01,833.79],[1270.26,833.65],[1270.53,833.54]],[[1270.01,833.79],[1270.01,834.1]],[[1271.78,833.54],[1271.63,833.1],[1271.75,832.65]],[[1271.78,833.54],[1271.15,833.54]],[[1271.15,833.54],[1270.53,833.54]],[[1270.56,832.65],[1270.67,833.1],[1270.53,833.54]],[[1270.56,832.65],[1270.43,832.28],[1270.51,831.9],[1270.78,831.61],[1271.15,831.5]],[[1271.15,831.5],[1271.53,831.61],[1271.8,831.9],[1271.88,832.28],[1271.75,832.65]],[[1272.56,834.07],[1272.72,834.28],[1272.83,834.52]],[[1269.37,833.69],[1269.57,833.69]],[[1269.57,833.69],[1269.69,833.89]],[[1269.69,833.89],[1269.69,835.77]],[[1269.69,835.77],[1269.57,835.97]],[[1269.57,835.97],[1269.37,835.97]],[[1272.83,835.14],[1272.85,835.14]],[[1272.88,834.83],[1272.87,834.99],[1272.85,835.14]],[[1272.85,834.52],[1272.87,834.67],[1272.88,834.83]],[[1272.85,834.52],[1272.83,834.52]],[[1272.83,834.52],[1272.83,835.14]],[[1272.83,835.14],[1272.72,835.38],[1272.56,835.59]],[[1269.69,835.56],[1270.01,835.56]],[[1270.01,835.56],[1270.01,834.1]],[[1270.01,834.1],[1269.69,834.1]],[[1271.15,835.56],[1270.79,835.46],[1270.52,835.19],[1270.43,834.83],[1270.52,834.47],[1270.79,834.2],[1271.15,834.1]],[[1271.15,834.1],[1271.67,834.31],[1271.88,834.83],[1271.67,835.34],[1271.15,835.56]],[[1271.78,833.54],[1272.05,833.65],[1272.3,833.79]],[[1272.3,833.79],[1272.3,833.92]],[[1272.3,833.92],[1272.34,833.83],[1272.43,833.79],[1272.52,833.83],[1272.56,833.92]],[[1272.56,833.92],[1272.56,834.07]],[[1272.56,834.07],[1272.56,835.59]],[[1272.56,835.59],[1272.56,835.74]],[[1272.56,835.74],[1272.52,835.83],[1272.43,835.87],[1272.34,835.83],[1272.3,835.74]],[[1272.3,835.74],[1272.3,834.69]],[[1272.3,834.69],[1272.3,833.92]],[[1266.04,833.63],[1269.34,833.63]],[[1269.34,833.63],[1269.36,833.66],[1269.37,833.7]],[[1269.37,833.7],[1269.37,835.96]],[[1269.37,835.96],[1269.36,836.0],[1269.34,836.03]],[[1269.34,836.03],[1266.04,836.03]],[[1270.53,836.12],[1270.67,836.58],[1270.54,837.04]],[[1270.53,836.12],[1271.15,836.12]],[[1271.15,836.12],[1271.78,836.12]],[[1271.74,837.0],[1271.63,836.56],[1271.78,836.12]],[[1271.74,837.0],[1271.88,837.38],[1271.8,837.76],[1271.53,838.05],[1271.15,838.16]],[[1271.15,838.16],[1270.77,838.05],[1270.51,837.76],[1270.43,837.38],[1270.56,837.0]],[[1265.0,837.01],[1266.04,837.01]],[[1266.04,837.01],[1266.04,832.65]],[[1266.04,832.65],[1265.0,832.65]],[[1265.0,832.65],[1265.0,837.01]],[[1267.69,836.03],[1267.3,836.74],[1267.1,837.46],[1267.98,838.94],[1269.31,840.43],[1269.55,841.83],[1269.31,843.29]],[[1282.28,858.63],[1283.55,861.68],[1286.6,862.95],[1289.65,861.68],[1290.92,858.63],[1289.65,855.57],[1286.6,854.31],[1283.55,855.57],[1282.28,858.63]]]},"f511AF1F":{"angle":0,"fx":1283.5,"fy":763,"mirror":false,"x":1285.114,"y":767.284,"kind":"prefPedestal","w":45,"d":39,"paths":[[[1274.18,770.32],[1274.46,772.61],[1274.89,774.88]],[[1274.89,774.88],[1275.75,778.38],[1277.02,781.76]],[[1277.02,781.76],[1278.63,784.12],[1280.7,786.09]],[[1280.7,786.09],[1282.34,786.97],[1284.19,787.27]],[[1284.19,787.27],[1286.73,787.27]],[[1286.73,787.27],[1289.24,786.98],[1291.62,786.09]],[[1291.62,786.09],[1293.68,784.12],[1295.29,781.76]],[[1295.29,781.76],[1296.56,778.38],[1297.43,774.88]],[[1297.43,774.88],[1298.05,771.1],[1298.26,767.28]],[[1298.26,767.28],[1298.05,763.46],[1297.43,759.69]],[[1297.43,759.69],[1296.56,756.19],[1295.29,752.81]],[[1295.29,752.81],[1293.68,750.45],[1291.62,748.48]],[[1291.62,748.48],[1289.24,747.59],[1286.73,747.29]],[[1286.73,747.29],[1284.19,747.29]],[[1284.19,747.29],[1282.34,747.6],[1280.7,748.48]],[[1280.7,748.48],[1278.63,750.45],[1277.02,752.81]],[[1277.02,752.81],[1275.75,756.19],[1274.89,759.69]],[[1274.89,759.69],[1274.45,762.02],[1274.17,764.37]],[[1278.07,783.95],[1275.15,790.34]],[[1277.7,783.33],[1269.91,787.38]],[[1277.2,782.55],[1268.08,782.55]],[[1272.4,763.19],[1273.54,761.58],[1273.48,759.61],[1272.24,758.09],[1270.32,757.63],[1268.52,758.42],[1267.57,760.15],[1267.86,762.1],[1269.28,763.47]],[[1269.28,771.1],[1267.86,772.47],[1267.57,774.42],[1268.52,776.14],[1270.32,776.94],[1272.24,776.48],[1273.48,774.96],[1273.54,772.99],[1272.4,771.38]],[[1271.37,765.12],[1270.06,765.87],[1269.54,767.28],[1270.06,768.7],[1271.37,769.45]],[[1279.83,768.6],[1275.59,768.9],[1274.3,769.09],[1273.06,769.46],[1271.58,769.52],[1270.36,768.69],[1269.89,767.28],[1270.36,765.88],[1271.58,765.05],[1273.06,765.11],[1274.3,765.48],[1275.59,765.67],[1279.83,765.97],[1280.76,766.35],[1281.15,767.28],[1280.76,768.22],[1279.83,768.6]],[[1273.36,769.35],[1272.64,770.67],[1272.23,772.11],[1271.92,773.88],[1271.53,774.81],[1270.6,775.2],[1269.67,774.81],[1269.28,773.88],[1269.28,760.69],[1269.67,759.76],[1270.6,759.37],[1271.53,759.76],[1271.92,760.69],[1272.23,762.46],[1272.64,763.9],[1273.36,765.22]],[[1278.86,768.25],[1279.55,767.97],[1279.83,767.28],[1279.55,766.6],[1278.86,766.32],[1273.12,765.92],[1272.77,765.96],[1272.46,766.15],[1272.25,766.44],[1272.18,766.79],[1272.18,767.78],[1272.25,768.13],[1272.46,768.42],[1272.77,768.6],[1273.12,768.65],[1278.86,768.25]],[[1273.16,765.15],[1271.86,765.23],[1270.83,766.04],[1270.45,767.28],[1270.83,768.53],[1271.86,769.34],[1273.16,769.42]],[[1278.86,768.25],[1278.86,766.32]],[[1274.14,765.99],[1274.01,766.0],[1273.9,766.07],[1273.83,766.19],[1273.83,766.32]],[[1273.96,767.28],[1273.92,766.8],[1273.83,766.32]],[[1273.83,768.25],[1273.92,767.77],[1273.96,767.28]],[[1273.83,768.25],[1273.83,768.38],[1273.9,768.49],[1274.01,768.57],[1274.14,768.58]],[[1301.06,775.69],[1301.76,771.51],[1301.99,767.28]],[[1301.99,767.28],[1301.76,763.06],[1301.06,758.88]],[[1301.06,758.88],[1300.05,754.89],[1298.58,751.05]],[[1298.58,751.05],[1296.52,748.04],[1293.89,745.53]],[[1293.89,745.53],[1290.44,744.06],[1286.72,743.57]],[[1286.72,743.57],[1265.0,744.8]],[[1265.0,744.8],[1265.0,789.77]],[[1265.0,789.77],[1286.72,791.0]],[[1286.72,791.0],[1290.44,790.51],[1293.89,789.04]],[[1293.89,789.04],[1296.52,786.53],[1298.58,783.52]],[[1298.58,783.52],[1300.05,779.68],[1301.06,775.69]],[[1275.24,744.22],[1272.85,744.9],[1270.81,746.24],[1269.27,748.12],[1268.35,750.44]],[[1268.35,750.44],[1267.32,758.84],[1266.98,767.28]],[[1266.98,767.28],[1267.32,775.73],[1268.35,784.13]],[[1268.35,784.13],[1269.27,786.44],[1270.81,788.33],[1272.85,789.67],[1275.24,790.35]],[[1288.61,767.28],[1287.58,769.76],[1285.11,770.78],[1282.64,769.76],[1281.62,767.28],[1282.64,764.81],[1285.11,763.79],[1287.58,764.81],[1288.61,767.28]],[[1278.07,750.62],[1275.15,744.23]],[[1277.7,751.23],[1269.91,747.19]],[[1277.2,752.02],[1268.08,752.02]]]},"f511AF20":{"angle":0,"fx":1305,"fy":969,"mirror":false,"x":1280.689,"y":992.825,"kind":"shower","w":80,"d":80,"paths":[[[1271.68,1000.11],[1271.74,937.9]],[[1338.34,1000.18],[1338.4,937.97]],[[1336.18,935.74],[1273.97,935.68]],[[1271.74,937.9],[1272.4,936.33],[1273.97,935.68]],[[1336.18,935.74],[1337.75,936.39],[1338.4,937.97]],[[1273.9,1002.34],[1272.33,1001.69],[1271.68,1000.11]],[[1296.73,1002.36],[1273.9,1002.34]],[[1338.34,1000.18],[1338.17,1001.03],[1337.69,1001.75],[1336.97,1002.23],[1336.11,1002.4]],[[1336.11,1002.4],[1313.28,1002.38]],[[1296.81,1004.58],[1296.68,1003.07],[1296.87,1001.58]],[[1304.84,1003.22],[1303.94,1002.22]],[[1294.91,1008.21],[1296.53,1006.61]],[[1301.28,1008.21],[1299.66,1006.61]],[[1298.09,1009.03],[1301.32,1009.04]],[[1301.3,1008.25],[1298.09,1008.25]],[[1301.28,1008.21],[1301.31,1008.26],[1301.32,1008.31]],[[1301.32,1008.31],[1301.32,1009.04]],[[1298.09,1009.03],[1294.87,1009.03]],[[1294.88,1008.25],[1298.09,1008.25]],[[1294.87,1008.31],[1294.88,1008.25],[1294.91,1008.21]],[[1294.87,1008.31],[1294.87,1009.03]],[[1302.98,1003.75],[1299.81,1004.03]],[[1305.0,1007.06],[1303.96,1006.63],[1303.53,1005.59],[1303.96,1004.55],[1305.01,1004.11]],[[1302.98,1003.66],[1305.01,1003.66]],[[1302.98,1003.75],[1302.98,1003.66]],[[1303.53,1005.66],[1303.44,1003.66]],[[1305.0,1006.97],[1304.03,1006.57],[1303.62,1005.59],[1304.03,1004.61],[1305.01,1004.21]],[[1305.01,1003.29],[1304.91,1003.27],[1304.84,1003.22]],[[1298.09,1006.55],[1296.67,1006.55]],[[1296.89,1006.55],[1296.67,1006.55]],[[1296.53,1006.61],[1296.59,1006.56],[1296.67,1006.55]],[[1298.09,1006.55],[1299.52,1006.55]],[[1299.3,1006.55],[1299.52,1006.55]],[[1299.52,1006.55],[1299.6,1006.57],[1299.66,1006.61]],[[1299.39,1004.49],[1299.51,1004.18],[1299.81,1004.03]],[[1296.89,1006.55],[1296.89,1006.22]],[[1299.3,1006.55],[1299.3,1006.22]],[[1299.39,1004.58],[1296.81,1004.58]],[[1298.1,1004.65],[1296.74,1004.65]],[[1298.09,1006.22],[1296.74,1006.22]],[[1297.16,1004.85],[1297.58,1004.85]],[[1297.15,1006.02],[1297.58,1006.02]],[[1297.15,1006.02],[1297.05,1006.13],[1296.91,1006.18],[1296.76,1006.15],[1296.64,1006.05]],[[1296.74,1006.22],[1296.62,1006.02]],[[1296.62,1004.85],[1296.73,1004.73],[1296.89,1004.69],[1297.04,1004.73],[1297.16,1004.85]],[[1296.74,1004.65],[1296.62,1004.85]],[[1296.64,1006.05],[1296.64,1004.82]],[[1296.62,1006.02],[1296.62,1004.85]],[[1297.15,1004.65],[1297.15,1004.58]],[[1297.15,1006.02],[1297.16,1004.85]],[[1299.55,1006.05],[1299.43,1006.15],[1299.28,1006.18],[1299.14,1006.13],[1299.03,1006.02]],[[1298.61,1006.02],[1298.36,1006.14],[1298.09,1006.18]],[[1299.45,1006.22],[1299.57,1006.02]],[[1298.09,1006.18],[1297.83,1006.14],[1297.58,1006.02]],[[1298.09,1006.22],[1299.45,1006.22]],[[1299.03,1006.02],[1298.61,1006.02]],[[1299.04,1004.85],[1298.61,1004.85]],[[1298.1,1004.65],[1299.45,1004.65]],[[1298.61,1006.02],[1298.61,1004.85]],[[1298.1,1004.69],[1298.36,1004.73],[1298.61,1004.85]],[[1299.39,1004.58],[1299.39,1004.49]],[[1299.45,1004.65],[1299.57,1004.85]],[[1299.57,1006.02],[1299.57,1004.85]],[[1299.04,1004.65],[1299.04,1004.58]],[[1299.03,1006.02],[1299.04,1004.85]],[[1299.04,1004.85],[1299.15,1004.74],[1299.3,1004.69],[1299.46,1004.74],[1299.57,1004.85]],[[1299.55,1006.05],[1299.55,1004.82]],[[1297.58,1004.85],[1297.83,1004.73],[1298.1,1004.69]],[[1297.58,1006.02],[1297.58,1004.85]],[[1297.46,997.37],[1297.65,997.83],[1298.1,998.02],[1298.56,997.83],[1298.75,997.37],[1298.56,996.92],[1298.1,996.73],[1297.65,996.92],[1297.46,997.37]],[[1295.16,997.37],[1295.25,997.04],[1295.49,996.8],[1295.83,996.73],[1296.15,996.83]],[[1296.96,996.82],[1296.96,997.92]],[[1303.1,999.86],[1303.58,996.25]],[[1300.06,996.83],[1300.38,996.73],[1300.71,996.81],[1300.96,997.05],[1301.05,997.38]],[[1299.24,996.82],[1299.24,997.93]],[[1299.93,1001.94],[1299.73,1001.98],[1299.53,1001.91],[1299.38,1001.77],[1299.3,1001.58]],[[1299.24,997.93],[1299.65,997.8],[1300.05,997.92]],[[1302.19,1001.03],[1299.93,1001.94]],[[1301.05,997.38],[1300.96,997.7],[1300.71,997.94],[1300.38,998.02],[1300.05,997.92]],[[1303.1,999.86],[1302.8,1000.57],[1302.19,1001.03]],[[1304.79,997.86],[1304.38,999.25],[1303.77,1000.56]],[[1303.94,1002.22],[1303.59,1001.42],[1303.77,1000.56]],[[1304.79,997.86],[1304.87,997.73],[1305.01,997.67]],[[1297.18,998.39],[1298.1,998.39]],[[1298.1,998.91],[1297.3,998.91]],[[1297.18,998.39],[1297.06,998.16],[1296.96,997.92]],[[1297.46,998.39],[1297.46,998.91]],[[1297.07,999.11],[1297.15,998.97],[1297.3,998.91]],[[1297.07,999.11],[1296.81,1000.89]],[[1296.81,1001.35],[1296.81,1000.89]],[[1296.15,997.91],[1295.82,998.02],[1295.49,997.94],[1295.25,997.7],[1295.16,997.37]],[[1296.15,997.91],[1296.56,997.8],[1296.96,997.92]],[[1298.1,998.91],[1298.91,998.91]],[[1299.02,998.39],[1298.1,998.39]],[[1299.24,997.93],[1299.15,998.16],[1299.02,998.39]],[[1298.75,998.39],[1298.75,998.91]],[[1298.91,998.91],[1299.06,998.97],[1299.13,999.11]],[[1299.13,999.11],[1299.39,1000.89]],[[1299.39,1001.35],[1299.39,1000.89]],[[1296.81,1001.54],[1298.1,1001.54]],[[1296.81,1001.35],[1298.1,1001.35]],[[1296.81,1001.54],[1296.79,1001.44],[1296.81,1001.35]],[[1298.1,1001.54],[1299.39,1001.54]],[[1298.1,1001.35],[1299.39,1001.35]],[[1299.39,1001.35],[1299.41,1001.45],[1299.39,1001.54]],[[1299.39,1000.89],[1296.81,1000.89]],[[1300.06,996.83],[1299.65,996.95],[1299.24,996.82]],[[1303.58,996.25],[1304.09,995.42],[1305.02,995.09]],[[1296.96,996.82],[1297.06,996.58],[1297.18,996.36]],[[1296.96,996.82],[1296.56,996.95],[1296.15,996.83]],[[1299.03,996.36],[1299.15,996.58],[1299.24,996.82]],[[1298.85,996.13],[1297.36,996.13]],[[1297.3,996.36],[1298.91,996.36]],[[1297.48,996.08],[1297.42,996.12],[1297.36,996.13]],[[1297.48,996.08],[1297.77,995.91],[1298.1,995.85]],[[1297.18,996.36],[1297.3,996.36]],[[1297.3,996.36],[1297.22,996.32],[1297.18,996.24],[1297.22,996.16],[1297.3,996.13]],[[1297.36,996.13],[1297.3,996.13]],[[1298.1,995.85],[1298.44,995.91],[1298.73,996.09]],[[1298.85,996.13],[1298.79,996.12],[1298.73,996.09]],[[1298.91,996.13],[1298.97,996.15],[1299.01,996.19],[1299.03,996.25],[1299.01,996.3],[1298.97,996.34],[1298.91,996.36]],[[1299.03,996.36],[1298.91,996.36]],[[1298.85,996.13],[1298.91,996.13]],[[1313.15,1001.6],[1313.33,1003.09],[1313.21,1004.59]],[[1305.18,1003.22],[1306.07,1002.22]],[[1315.1,1008.23],[1313.48,1006.63]],[[1308.73,1008.22],[1310.35,1006.62]],[[1311.91,1009.05],[1308.69,1009.05]],[[1308.7,1008.26],[1311.91,1008.27]],[[1308.69,1008.32],[1308.7,1008.27],[1308.73,1008.22]],[[1308.69,1008.32],[1308.69,1009.05]],[[1311.91,1009.05],[1315.14,1009.05]],[[1315.12,1008.27],[1311.91,1008.27]],[[1315.1,1008.23],[1315.13,1008.27],[1315.14,1008.33]],[[1315.14,1008.33],[1315.14,1009.05]],[[1307.03,1003.76],[1310.21,1004.04]],[[1305.01,1004.11],[1305.74,1004.31],[1306.28,1004.85],[1306.48,1005.59],[1306.28,1006.33],[1305.74,1006.87],[1305.0,1007.06]],[[1307.03,1003.67],[1305.01,1003.66]],[[1307.03,1003.76],[1307.03,1003.67]],[[1306.48,1005.66],[1306.57,1003.66]],[[1305.01,1004.21],[1305.7,1004.39],[1306.2,1004.9],[1306.39,1005.59],[1306.2,1006.28],[1305.69,1006.79],[1305.0,1006.97]],[[1305.18,1003.22],[1305.1,1003.27],[1305.01,1003.29]],[[1311.91,1006.56],[1313.34,1006.56]],[[1313.12,1006.56],[1313.34,1006.56]],[[1313.34,1006.56],[1313.42,1006.58],[1313.48,1006.63]],[[1311.91,1006.56],[1310.49,1006.56]],[[1310.71,1006.56],[1310.49,1006.56]],[[1310.35,1006.62],[1310.41,1006.58],[1310.49,1006.56]],[[1310.21,1004.04],[1310.51,1004.19],[1310.63,1004.5]],[[1313.12,1006.56],[1313.12,1006.23]],[[1310.71,1006.56],[1310.71,1006.23]],[[1310.63,1004.59],[1313.21,1004.59]],[[1311.92,1004.67],[1313.27,1004.67]],[[1311.91,1006.23],[1313.27,1006.23]],[[1312.86,1004.87],[1312.43,1004.87]],[[1312.85,1006.03],[1312.43,1006.03]],[[1313.37,1006.07],[1313.25,1006.16],[1313.1,1006.19],[1312.96,1006.14],[1312.85,1006.03]],[[1313.27,1006.23],[1313.39,1006.03]],[[1312.86,1004.87],[1312.97,1004.75],[1313.12,1004.71],[1313.28,1004.75],[1313.39,1004.87]],[[1313.27,1004.67],[1313.39,1004.87]],[[1313.37,1006.07],[1313.37,1004.83]],[[1313.39,1006.03],[1313.39,1004.87]],[[1312.86,1004.67],[1312.86,1004.59]],[[1312.85,1006.03],[1312.86,1004.87]],[[1310.97,1006.03],[1310.87,1006.14],[1310.73,1006.19],[1310.58,1006.16],[1310.46,1006.06]],[[1311.91,1006.19],[1311.65,1006.15],[1311.4,1006.03]],[[1310.56,1006.23],[1310.44,1006.03]],[[1312.43,1006.03],[1312.18,1006.15],[1311.91,1006.19]],[[1311.91,1006.23],[1310.56,1006.23]],[[1310.97,1006.03],[1311.4,1006.03]],[[1310.98,1004.86],[1311.4,1004.86]],[[1311.92,1004.67],[1310.56,1004.66]],[[1311.4,1006.03],[1311.4,1004.86]],[[1311.4,1004.86],[1311.65,1004.75],[1311.92,1004.71]],[[1310.63,1004.59],[1310.63,1004.5]],[[1310.56,1004.66],[1310.44,1004.86]],[[1310.44,1006.03],[1310.44,1004.86]],[[1310.97,1004.66],[1310.97,1004.59]],[[1310.97,1006.03],[1310.98,1004.86]],[[1310.44,1004.86],[1310.55,1004.75],[1310.71,1004.7],[1310.86,1004.75],[1310.98,1004.86]],[[1310.46,1006.06],[1310.46,1004.83]],[[1311.92,1004.71],[1312.18,1004.75],[1312.43,1004.87]],[[1312.43,1006.03],[1312.43,1004.87]],[[1311.28,997.39],[1311.47,997.84],[1311.92,998.03],[1312.38,997.84],[1312.57,997.39],[1312.38,996.93],[1311.92,996.74],[1311.47,996.93],[1311.28,997.39]],[[1313.88,996.85],[1314.2,996.74],[1314.53,996.82],[1314.78,997.06],[1314.87,997.39]],[[1313.06,996.83],[1313.06,997.94]],[[1306.93,999.86],[1306.45,996.25]],[[1308.98,997.38],[1309.07,997.05],[1309.31,996.82],[1309.65,996.74],[1309.97,996.84]],[[1310.78,996.83],[1310.78,997.94]],[[1310.72,1001.59],[1310.64,1001.79],[1310.49,1001.93],[1310.29,1001.99],[1310.09,1001.95]],[[1309.97,997.93],[1310.38,997.81],[1310.78,997.94]],[[1307.83,1001.04],[1310.09,1001.95]],[[1309.97,997.93],[1309.64,998.03],[1309.31,997.95],[1309.07,997.71],[1308.98,997.38]],[[1307.83,1001.04],[1307.22,1000.57],[1306.93,999.86]],[[1306.25,1000.56],[1305.64,999.25],[1305.24,997.86]],[[1306.25,1000.56],[1306.43,1001.42],[1306.07,1002.22]],[[1305.01,997.67],[1305.16,997.73],[1305.24,997.86]],[[1312.84,998.4],[1311.92,998.4]],[[1311.92,998.93],[1312.73,998.93]],[[1313.06,997.94],[1312.97,998.18],[1312.84,998.4]],[[1312.57,998.4],[1312.57,998.93]],[[1312.73,998.93],[1312.88,998.98],[1312.95,999.12]],[[1312.95,999.12],[1313.21,1000.91]],[[1313.21,1001.37],[1313.21,1000.91]],[[1314.87,997.39],[1314.78,997.72],[1314.53,997.96],[1314.2,998.03],[1313.88,997.93]],[[1313.06,997.94],[1313.47,997.81],[1313.88,997.93]],[[1311.92,998.93],[1311.12,998.92]],[[1311.0,998.4],[1311.92,998.4]],[[1311.0,998.4],[1310.88,998.18],[1310.78,997.94]],[[1311.28,998.4],[1311.28,998.92]],[[1310.89,999.12],[1310.97,998.98],[1311.12,998.92]],[[1310.89,999.12],[1310.63,1000.9]],[[1310.63,1001.37],[1310.63,1000.9]],[[1313.21,1001.55],[1311.92,1001.55]],[[1313.21,1001.37],[1311.92,1001.37]],[[1313.21,1001.37],[1313.23,1001.46],[1313.21,1001.55]],[[1311.92,1001.55],[1310.63,1001.55]],[[1311.92,1001.37],[1310.63,1001.37]],[[1310.63,1001.55],[1310.61,1001.46],[1310.63,1001.37]],[[1310.63,1000.9],[1313.21,1000.91]],[[1310.78,996.83],[1310.38,996.96],[1309.97,996.84]],[[1305.02,995.09],[1305.94,995.42],[1306.45,996.25]],[[1312.85,996.37],[1312.97,996.6],[1313.06,996.83]],[[1313.88,996.85],[1313.47,996.96],[1313.06,996.83]],[[1310.78,996.83],[1310.88,996.59],[1311.0,996.37]],[[1311.18,996.14],[1312.67,996.14]],[[1312.73,996.37],[1311.12,996.37]],[[1312.67,996.14],[1312.61,996.13],[1312.55,996.1]],[[1311.92,995.87],[1312.26,995.93],[1312.55,996.1]],[[1312.85,996.37],[1312.73,996.37]],[[1312.73,996.14],[1312.79,996.16],[1312.83,996.2],[1312.85,996.26],[1312.83,996.32],[1312.79,996.36],[1312.73,996.37]],[[1312.67,996.14],[1312.73,996.14]],[[1311.3,996.1],[1311.59,995.93],[1311.92,995.87]],[[1311.3,996.1],[1311.24,996.13],[1311.18,996.14]],[[1311.12,996.37],[1311.04,996.34],[1311.0,996.26],[1311.04,996.18],[1311.12,996.14]],[[1311.0,996.37],[1311.12,996.37]],[[1311.18,996.14],[1311.12,996.14]],[[1276.44,992.82],[1277.68,995.83],[1280.69,997.08],[1283.7,995.83],[1284.94,992.82],[1283.7,989.82],[1280.69,988.57],[1277.68,989.82],[1276.44,992.82]],[[1280.69,988.57],[1280.71,976.07]],[[1283.7,989.82],[1292.55,980.99]],[[1284.94,992.83],[1297.44,992.84]],[[1265.0,1009.0],[1345.0,1009.08],[1345.08,929.08],[1265.08,929.0],[1265.0,1009.0]]]},"f511AF3D":{"angle":270,"fx":1543.125,"fy":166.25,"mirror":false,"x":1537.598,"y":160.376,"kind":"prefWallWC","w":36,"d":54,"paths":[[[1538.53,172.68],[1536.87,172.0],[1535.09,171.77]],[[1535.09,148.98],[1536.87,148.75],[1538.53,148.07]],[[1574.75,160.38],[1574.37,157.49],[1573.24,154.8]],[[1573.24,154.8],[1571.11,151.91],[1568.42,149.53]],[[1568.42,149.53],[1565.2,147.62],[1561.7,146.27]],[[1561.7,146.27],[1557.47,145.35],[1553.15,145.04]],[[1553.15,149.14],[1548.78,150.03],[1545.21,152.43],[1542.8,156.0],[1541.92,160.38],[1542.8,164.75],[1545.21,168.32],[1548.78,170.73],[1553.15,171.61]],[[1560.55,150.21],[1556.89,149.41],[1553.15,149.14]],[[1568.42,171.22],[1571.11,168.84],[1573.24,165.95]],[[1573.24,165.95],[1574.37,163.26],[1574.75,160.38]],[[1541.92,174.63],[1538.53,172.68]],[[1553.15,156.06],[1552.97,156.1],[1552.84,156.23]],[[1552.84,156.23],[1552.57,156.76],[1552.38,157.32]],[[1552.38,157.32],[1552.25,157.96],[1552.16,158.6]],[[1552.16,158.6],[1552.09,159.49],[1552.07,160.38]],[[1552.07,160.38],[1552.09,161.27],[1552.16,162.16]],[[1552.16,162.16],[1552.25,162.8],[1552.38,163.43]],[[1552.38,163.43],[1552.57,163.99],[1552.84,164.52]],[[1552.84,164.52],[1552.97,164.65],[1553.15,164.7]],[[1541.92,174.63],[1547.51,175.4],[1553.15,175.71]],[[1569.7,156.87],[1568.09,154.68],[1566.05,152.88]],[[1570.65,160.38],[1570.41,158.56],[1569.7,156.87]],[[1559.9,158.59],[1559.9,160.38]],[[1559.9,158.59],[1559.56,157.72],[1558.73,157.3]],[[1558.73,163.45],[1559.56,163.03],[1559.9,162.16]],[[1559.9,162.16],[1559.9,160.38]],[[1561.7,174.48],[1565.2,173.13],[1568.42,171.22]],[[1566.05,152.88],[1563.41,151.32],[1560.55,150.21]],[[1552.61,156.67],[1558.73,157.3]],[[1552.61,164.08],[1558.73,163.45]],[[1553.15,171.61],[1556.89,171.34],[1560.55,170.54]],[[1560.55,170.54],[1563.41,169.44],[1566.05,167.87]],[[1566.05,167.87],[1568.09,166.07],[1569.7,163.88]],[[1569.7,163.88],[1570.41,162.19],[1570.65,160.38]],[[1553.15,175.71],[1557.47,175.4],[1561.7,174.48]],[[1541.92,146.13],[1538.53,148.07]],[[1553.15,145.04],[1547.51,145.35],[1541.92,146.13]],[[1529.22,172.26],[1529.22,148.5]],[[1516.0,172.26],[1516.0,148.5]],[[1528.53,172.26],[1528.53,148.5]],[[1530.43,171.39],[1530.43,149.36]],[[1531.98,151.09],[1531.51,149.35],[1530.23,148.08]],[[1525.76,175.71],[1528.21,174.7],[1529.22,172.26]],[[1525.07,175.71],[1527.51,174.7],[1528.53,172.26]],[[1526.11,175.71],[1519.45,175.71]],[[1526.11,175.71],[1529.16,174.45],[1530.43,171.39]],[[1516.0,172.26],[1517.01,174.7],[1519.45,175.71]],[[1531.98,169.66],[1531.98,151.09]],[[1530.23,172.67],[1531.51,171.4],[1531.98,169.66]],[[1531.27,171.77],[1535.09,171.77]],[[1526.11,145.04],[1519.45,145.04]],[[1530.43,149.36],[1529.16,146.31],[1526.11,145.04]],[[1531.27,148.98],[1535.09,148.98]],[[1529.22,148.5],[1528.21,146.05],[1525.76,145.04]],[[1519.45,145.04],[1517.01,146.05],[1516.0,148.5]],[[1528.53,148.5],[1527.51,146.05],[1525.07,145.04]],[[1521.53,182.89],[1521.26,182.99],[1521.01,183.13]],[[1521.01,183.13],[1521.01,183.45]],[[1523.3,183.26],[1523.3,183.13]],[[1523.3,183.13],[1523.04,182.99],[1522.77,182.89]],[[1521.01,185.21],[1521.26,185.36],[1521.53,185.46]],[[1521.01,185.21],[1521.01,184.9]],[[1522.78,185.46],[1522.63,185.9],[1522.74,186.35]],[[1522.78,185.46],[1522.15,185.46]],[[1522.15,185.46],[1521.53,185.46]],[[1521.56,186.35],[1521.67,185.9],[1521.53,185.46]],[[1521.56,186.35],[1521.43,186.72],[1521.51,187.11],[1521.77,187.4],[1522.15,187.5]],[[1522.15,187.5],[1522.53,187.4],[1522.8,187.11],[1522.88,186.72],[1522.74,186.35]],[[1523.56,184.94],[1523.72,184.73],[1523.82,184.49]],[[1520.37,185.32],[1520.57,185.32]],[[1520.57,185.32],[1520.68,185.11]],[[1520.68,185.11],[1520.68,183.24]],[[1520.68,183.24],[1520.57,183.03]],[[1520.57,183.03],[1520.37,183.03]],[[1523.82,183.86],[1523.85,183.86]],[[1523.88,184.17],[1523.87,184.02],[1523.85,183.86]],[[1523.85,184.49],[1523.87,184.33],[1523.88,184.17]],[[1523.85,184.49],[1523.82,184.49]],[[1523.82,184.49],[1523.82,183.86]],[[1523.82,183.86],[1523.72,183.62],[1523.56,183.41]],[[1520.68,183.45],[1521.01,183.45]],[[1521.01,183.45],[1521.01,184.9]],[[1521.01,184.9],[1520.68,184.9]],[[1522.15,183.45],[1521.64,183.66],[1521.42,184.17],[1521.64,184.69],[1522.15,184.9]],[[1522.15,184.9],[1522.67,184.69],[1522.88,184.17],[1522.67,183.66],[1522.15,183.45]],[[1522.78,185.46],[1523.05,185.36],[1523.3,185.21]],[[1523.3,185.21],[1523.3,185.08]],[[1523.3,185.08],[1523.34,185.18],[1523.43,185.21],[1523.52,185.18],[1523.56,185.08]],[[1523.56,185.08],[1523.56,184.94]],[[1523.56,184.94],[1523.56,183.41]],[[1523.56,183.41],[1523.56,183.26]],[[1523.56,183.26],[1523.52,183.17],[1523.43,183.13],[1523.34,183.17],[1523.3,183.26]],[[1523.3,183.26],[1523.3,184.32]],[[1523.3,184.32],[1523.3,185.08]],[[1517.04,185.38],[1520.34,185.38]],[[1520.34,185.38],[1520.36,185.34],[1520.37,185.31]],[[1520.37,185.31],[1520.37,183.04]],[[1520.37,183.04],[1520.36,183.0],[1520.34,182.97]],[[1520.34,182.97],[1517.04,182.97]],[[1521.53,182.88],[1521.67,182.43],[1521.54,181.96]],[[1521.53,182.88],[1522.15,182.88]],[[1522.15,182.88],[1522.78,182.88]],[[1522.74,182.0],[1522.63,182.45],[1522.78,182.88]],[[1522.74,182.0],[1522.88,181.63],[1522.8,181.24],[1522.53,180.95],[1522.15,180.85]],[[1522.15,180.85],[1521.77,180.95],[1521.5,181.24],[1521.43,181.63],[1521.56,182.0]],[[1516.0,181.99],[1517.04,181.99]],[[1517.04,181.99],[1517.04,186.36]],[[1517.04,186.36],[1516.0,186.36]],[[1516.0,186.36],[1516.0,181.99]],[[1518.69,182.97],[1518.3,182.27],[1518.09,181.55],[1518.98,180.06],[1520.31,178.57],[1520.54,177.17],[1520.31,175.71]],[[1541.92,160.38],[1540.65,163.43],[1537.6,164.7],[1534.54,163.43],[1533.28,160.38],[1534.54,157.32],[1537.6,156.06],[1540.65,157.32],[1541.92,160.38]]]},"f511AF3E":{"angle":0,"fx":1534.5,"fy":247.5,"mirror":false,"x":1536.113,"y":251.719,"kind":"prefPedestal","w":45,"d":39,"paths":[[[1525.18,248.69],[1525.46,246.39],[1525.89,244.13]],[[1525.89,244.13],[1526.75,240.62],[1528.02,237.25]],[[1528.02,237.25],[1529.63,234.89],[1531.7,232.92]],[[1531.7,232.92],[1533.34,232.03],[1535.19,231.73]],[[1535.19,231.73],[1537.73,231.73]],[[1537.73,231.73],[1540.24,232.03],[1542.61,232.92]],[[1542.61,232.92],[1544.68,234.89],[1546.29,237.25]],[[1546.29,237.25],[1547.56,240.62],[1548.43,244.13]],[[1548.43,244.13],[1549.05,247.9],[1549.26,251.72]],[[1549.26,251.72],[1549.05,255.54],[1548.43,259.31]],[[1548.43,259.31],[1547.56,262.81],[1546.29,266.19]],[[1546.29,266.19],[1544.68,268.55],[1542.61,270.52]],[[1542.61,270.52],[1540.24,271.41],[1537.73,271.71]],[[1537.73,271.71],[1535.19,271.71]],[[1535.19,271.71],[1533.34,271.4],[1531.7,270.52]],[[1531.7,270.52],[1529.63,268.55],[1528.02,266.19]],[[1528.02,266.19],[1526.75,262.81],[1525.89,259.31]],[[1525.89,259.31],[1525.45,256.98],[1525.17,254.63]],[[1529.07,235.05],[1526.15,228.66]],[[1528.7,235.67],[1520.91,231.62]],[[1528.2,236.45],[1519.08,236.45]],[[1523.4,255.82],[1524.54,257.42],[1524.48,259.39],[1523.23,260.92],[1521.32,261.38],[1519.52,260.58],[1518.57,258.85],[1518.86,256.9],[1520.28,255.53]],[[1520.28,247.91],[1518.86,246.54],[1518.57,244.59],[1519.52,242.86],[1521.32,242.06],[1523.23,242.52],[1524.48,244.05],[1524.54,246.02],[1523.4,247.62]],[[1522.36,253.88],[1521.06,253.13],[1520.54,251.72],[1521.06,250.3],[1522.36,249.55]],[[1530.83,250.4],[1526.59,250.1],[1525.3,249.92],[1524.06,249.54],[1522.58,249.48],[1521.36,250.32],[1520.89,251.72],[1521.36,253.12],[1522.58,253.96],[1524.06,253.89],[1525.3,253.52],[1526.59,253.33],[1530.83,253.04],[1531.76,252.65],[1532.15,251.72],[1531.76,250.79],[1530.83,250.4]],[[1524.35,249.65],[1523.64,248.33],[1523.23,246.89],[1522.92,245.13],[1522.53,244.19],[1521.6,243.81],[1520.66,244.19],[1520.28,245.13],[1520.28,258.31],[1520.66,259.24],[1521.6,259.63],[1522.53,259.24],[1522.92,258.31],[1523.23,256.54],[1523.64,255.11],[1524.35,253.79]],[[1529.86,250.75],[1530.54,251.04],[1530.83,251.72],[1530.54,252.4],[1529.86,252.69],[1524.12,253.09],[1523.76,253.04],[1523.46,252.85],[1523.25,252.56],[1523.18,252.21],[1523.18,251.23],[1523.25,250.88],[1523.46,250.58],[1523.76,250.4],[1524.12,250.35],[1529.86,250.75]],[[1524.16,253.85],[1522.86,253.77],[1521.83,252.97],[1521.45,251.72],[1521.83,250.47],[1522.86,249.67],[1524.16,249.58]],[[1529.86,250.75],[1529.86,252.69]],[[1525.14,253.02],[1525.01,253.0],[1524.9,252.93],[1524.83,252.82],[1524.83,252.68]],[[1524.96,251.72],[1524.92,252.2],[1524.83,252.68]],[[1524.83,250.75],[1524.92,251.23],[1524.96,251.72]],[[1524.83,250.75],[1524.83,250.62],[1524.9,250.51],[1525.01,250.44],[1525.14,250.42]],[[1552.06,243.32],[1552.76,247.49],[1552.99,251.72]],[[1552.99,251.72],[1552.76,255.95],[1552.06,260.12]],[[1552.06,260.12],[1551.05,264.11],[1549.57,267.96]],[[1549.57,267.96],[1547.52,270.96],[1544.89,273.47]],[[1544.89,273.47],[1541.43,274.94],[1537.71,275.44]],[[1537.71,275.44],[1516.0,274.21]],[[1516.0,274.21],[1516.0,229.23]],[[1516.0,229.23],[1537.71,228.0]],[[1537.71,228.0],[1541.43,228.5],[1544.89,229.96]],[[1544.89,229.96],[1547.52,232.48],[1549.57,235.48]],[[1549.57,235.48],[1551.05,239.32],[1552.06,243.32]],[[1526.24,274.79],[1523.85,274.11],[1521.81,272.77],[1520.27,270.88],[1519.35,268.56]],[[1519.35,268.56],[1518.32,260.17],[1517.98,251.72]],[[1517.98,251.72],[1518.32,243.27],[1519.35,234.88]],[[1519.35,234.88],[1520.27,232.56],[1521.81,230.67],[1523.85,229.33],[1526.24,228.65]],[[1532.62,251.72],[1533.64,254.19],[1536.11,255.21],[1538.58,254.19],[1539.61,251.72],[1538.58,249.25],[1536.11,248.22],[1533.64,249.25],[1532.62,251.72]],[[1529.07,268.39],[1526.15,274.78]],[[1528.7,267.77],[1520.91,271.81]],[[1528.2,266.98],[1519.08,266.98]]]},"f511AF3F":{"angle":0,"fx":1556,"fy":50,"mirror":false,"x":1531.688,"y":26.179,"kind":"shower","w":80,"d":80,"paths":[[[1522.68,18.89],[1522.74,81.1]],[[1589.34,18.82],[1589.4,81.04]],[[1587.18,83.26],[1524.97,83.32]],[[1522.74,81.1],[1522.91,81.95],[1523.39,82.67],[1524.12,83.16],[1524.97,83.32]],[[1587.18,83.26],[1588.75,82.61],[1589.4,81.04]],[[1524.9,16.66],[1523.33,17.32],[1522.68,18.89]],[[1547.73,16.64],[1524.9,16.66]],[[1589.34,18.82],[1588.69,17.25],[1587.11,16.6]],[[1587.11,16.6],[1564.28,16.63]],[[1547.8,14.43],[1547.68,15.93],[1547.87,17.42]],[[1555.83,15.79],[1554.94,16.78]],[[1545.91,10.8],[1547.53,12.39]],[[1552.27,10.79],[1550.66,12.39]],[[1549.09,9.97],[1552.31,9.97]],[[1552.3,10.75],[1549.09,10.75]],[[1552.27,10.79],[1552.3,10.74],[1552.32,10.69]],[[1552.32,10.69],[1552.31,9.97]],[[1549.09,9.97],[1545.87,9.97]],[[1545.88,10.76],[1549.09,10.75]],[[1545.87,10.7],[1545.88,10.75],[1545.91,10.8]],[[1545.87,10.7],[1545.87,9.97]],[[1553.98,15.25],[1550.81,14.98]],[[1556.0,11.94],[1554.96,12.37],[1554.53,13.42],[1554.96,14.46],[1556.01,14.89]],[[1553.98,15.34],[1556.01,15.34]],[[1553.98,15.25],[1553.98,15.34]],[[1554.53,13.35],[1554.44,15.34]],[[1556.0,12.03],[1555.03,12.44],[1554.62,13.42],[1555.03,14.39],[1556.0,14.8]],[[1556.01,15.71],[1555.91,15.73],[1555.83,15.79]],[[1549.09,12.46],[1547.66,12.46]],[[1547.89,12.46],[1547.66,12.46]],[[1547.53,12.39],[1547.59,12.44],[1547.66,12.46]],[[1549.09,12.46],[1550.52,12.46]],[[1550.3,12.46],[1550.52,12.46]],[[1550.52,12.46],[1550.6,12.44],[1550.66,12.39]],[[1550.38,14.52],[1550.51,14.83],[1550.81,14.98]],[[1547.89,12.46],[1547.89,12.79]],[[1550.3,12.46],[1550.3,12.78]],[[1550.38,14.42],[1547.8,14.43]],[[1549.09,14.35],[1547.74,14.35]],[[1549.09,12.79],[1547.73,12.79]],[[1548.15,14.15],[1548.58,14.15]],[[1548.15,12.99],[1548.58,12.99]],[[1548.15,12.99],[1548.05,12.87],[1547.91,12.83],[1547.76,12.86],[1547.64,12.95]],[[1547.73,12.79],[1547.62,12.99]],[[1547.62,14.15],[1547.73,14.27],[1547.89,14.31],[1548.04,14.27],[1548.15,14.15]],[[1547.74,14.35],[1547.62,14.15]],[[1547.64,12.95],[1547.64,14.19]],[[1547.62,12.99],[1547.62,14.15]],[[1548.15,14.35],[1548.15,14.43]],[[1548.15,12.99],[1548.15,14.15]],[[1550.55,12.95],[1550.43,12.85],[1550.28,12.83],[1550.14,12.87],[1550.03,12.98]],[[1549.61,12.98],[1549.36,12.87],[1549.09,12.83]],[[1550.45,12.78],[1550.57,12.98]],[[1549.09,12.83],[1548.82,12.87],[1548.58,12.99]],[[1549.09,12.79],[1550.45,12.78]],[[1550.03,12.98],[1549.61,12.98]],[[1550.03,14.15],[1549.61,14.15]],[[1549.09,14.35],[1550.45,14.35]],[[1549.61,12.98],[1549.61,14.15]],[[1549.09,14.31],[1549.36,14.27],[1549.61,14.15]],[[1550.38,14.42],[1550.38,14.52]],[[1550.45,14.35],[1550.57,14.15]],[[1550.57,12.98],[1550.57,14.15]],[[1550.04,14.35],[1550.04,14.42]],[[1550.03,12.98],[1550.03,14.15]],[[1550.03,14.15],[1550.15,14.27],[1550.3,14.31],[1550.46,14.27],[1550.57,14.15]],[[1550.55,12.95],[1550.55,14.18]],[[1548.58,14.15],[1548.83,14.27],[1549.09,14.31]],[[1548.58,12.99],[1548.58,14.15]],[[1549.75,21.63],[1549.56,22.09],[1549.1,22.28],[1548.65,22.09],[1548.46,21.63],[1548.65,21.17],[1549.1,20.99],[1549.56,21.17],[1549.75,21.63]],[[1546.16,21.63],[1546.25,21.96],[1546.49,22.2],[1546.82,22.28],[1547.15,22.18]],[[1547.96,22.18],[1547.96,21.08]],[[1554.09,19.14],[1554.57,22.76]],[[1551.05,22.17],[1551.38,22.27],[1551.71,22.19],[1551.96,21.96],[1552.05,21.63]],[[1550.24,22.18],[1550.24,21.08]],[[1550.93,17.06],[1550.72,17.03],[1550.53,17.09],[1550.37,17.23],[1550.3,17.42]],[[1550.24,21.08],[1550.65,21.2],[1551.05,21.09]],[[1553.18,17.97],[1550.93,17.06]],[[1552.05,21.63],[1551.96,21.3],[1551.71,21.06],[1551.38,20.98],[1551.05,21.09]],[[1554.09,19.14],[1553.8,18.43],[1553.18,17.97]],[[1555.79,21.15],[1555.38,19.75],[1554.77,18.44]],[[1554.94,16.78],[1554.59,17.59],[1554.77,18.44]],[[1555.79,21.15],[1555.87,21.28],[1556.01,21.33]],[[1548.18,20.62],[1549.1,20.62]],[[1549.1,20.09],[1548.3,20.09]],[[1548.18,20.62],[1548.05,20.84],[1547.96,21.08]],[[1548.46,20.62],[1548.46,20.09]],[[1548.07,19.9],[1548.14,20.04],[1548.3,20.09]],[[1548.07,19.9],[1547.81,18.11]],[[1547.81,17.65],[1547.81,18.11]],[[1547.15,21.09],[1546.82,20.99],[1546.49,21.07],[1546.25,21.3],[1546.16,21.63]],[[1547.15,21.09],[1547.56,21.21],[1547.96,21.08]],[[1549.1,20.09],[1549.9,20.09]],[[1550.02,20.62],[1549.1,20.62]],[[1550.24,21.08],[1550.15,20.84],[1550.02,20.62]],[[1549.75,20.62],[1549.75,20.09]],[[1549.9,20.09],[1550.06,20.03],[1550.13,19.89]],[[1550.13,19.89],[1550.39,18.11]],[[1550.39,17.65],[1550.39,18.11]],[[1547.81,17.47],[1549.1,17.47]],[[1547.81,17.65],[1549.1,17.65]],[[1547.81,17.47],[1547.78,17.56],[1547.81,17.65]],[[1549.1,17.47],[1550.39,17.46]],[[1549.1,17.65],[1550.39,17.65]],[[1550.39,17.65],[1550.41,17.56],[1550.39,17.46]],[[1550.39,18.11],[1547.81,18.11]],[[1551.05,22.17],[1550.65,22.05],[1550.24,22.18]],[[1554.57,22.76],[1555.09,23.59],[1556.01,23.91]],[[1547.96,22.18],[1548.06,22.42],[1548.18,22.65]],[[1547.96,22.18],[1547.56,22.06],[1547.15,22.18]],[[1550.02,22.64],[1550.15,22.42],[1550.24,22.18]],[[1549.85,22.87],[1548.35,22.88]],[[1548.3,22.64],[1549.91,22.64]],[[1548.47,22.92],[1548.42,22.89],[1548.35,22.88]],[[1548.47,22.92],[1548.77,23.09],[1549.1,23.15]],[[1548.18,22.65],[1548.3,22.64]],[[1548.3,22.64],[1548.22,22.68],[1548.18,22.76],[1548.22,22.84],[1548.3,22.88]],[[1548.35,22.88],[1548.3,22.88]],[[1549.1,23.15],[1549.44,23.09],[1549.73,22.92]],[[1549.85,22.87],[1549.79,22.89],[1549.73,22.92]],[[1549.91,22.87],[1549.99,22.84],[1550.02,22.76],[1549.99,22.68],[1549.91,22.64]],[[1550.02,22.64],[1549.91,22.64]],[[1549.85,22.87],[1549.91,22.87]],[[1564.15,17.41],[1564.33,15.91],[1564.2,14.41]],[[1556.18,15.79],[1557.07,16.78]],[[1566.09,10.78],[1564.48,12.38]],[[1559.73,10.78],[1561.35,12.38]],[[1562.91,9.96],[1559.69,9.96]],[[1559.7,10.74],[1562.91,10.74]],[[1559.69,10.68],[1559.7,10.74],[1559.73,10.78]],[[1559.69,10.68],[1559.69,9.96]],[[1562.91,9.96],[1566.13,9.95]],[[1566.12,10.74],[1562.91,10.74]],[[1566.09,10.78],[1566.13,10.73],[1566.14,10.68]],[[1566.14,10.68],[1566.13,9.95]],[[1558.03,15.25],[1561.2,14.97]],[[1556.01,14.89],[1557.05,14.46],[1557.48,13.41],[1557.04,12.37],[1556.0,11.94]],[[1558.03,15.34],[1556.01,15.34]],[[1558.03,15.25],[1558.03,15.34]],[[1557.48,13.34],[1557.57,15.34]],[[1556.0,14.8],[1556.98,14.39],[1557.39,13.41],[1556.98,12.44],[1556.0,12.03]],[[1556.18,15.79],[1556.1,15.73],[1556.01,15.71]],[[1562.91,12.44],[1564.34,12.44]],[[1564.12,12.44],[1564.34,12.44]],[[1564.34,12.44],[1564.42,12.42],[1564.48,12.38]],[[1562.91,12.44],[1561.48,12.44]],[[1561.71,12.44],[1561.48,12.44]],[[1561.35,12.38],[1561.41,12.43],[1561.48,12.44]],[[1561.2,14.97],[1561.5,14.82],[1561.62,14.51]],[[1564.12,12.44],[1564.12,12.77]],[[1561.71,12.44],[1561.71,12.77]],[[1561.62,14.41],[1564.2,14.41]],[[1562.91,14.34],[1564.27,14.34]],[[1562.91,12.77],[1564.27,12.77]],[[1563.85,14.14],[1563.43,14.14]],[[1563.85,12.97],[1563.43,12.97]],[[1564.37,12.94],[1564.25,12.84],[1564.1,12.81],[1563.96,12.86],[1563.85,12.97]],[[1564.27,12.77],[1564.39,12.97]],[[1563.85,14.14],[1563.97,14.25],[1564.12,14.3],[1564.28,14.25],[1564.39,14.14]],[[1564.27,14.34],[1564.39,14.14]],[[1564.37,12.94],[1564.37,14.17]],[[1564.39,12.97],[1564.39,14.14]],[[1563.86,14.34],[1563.86,14.41]],[[1563.85,12.97],[1563.85,14.14]],[[1561.97,12.97],[1561.87,12.86],[1561.73,12.81],[1561.58,12.84],[1561.46,12.94]],[[1562.91,12.81],[1562.64,12.85],[1562.4,12.97]],[[1561.55,12.77],[1561.44,12.97]],[[1563.43,12.97],[1563.18,12.85],[1562.91,12.81]],[[1562.91,12.77],[1561.55,12.77]],[[1561.97,12.97],[1562.4,12.97]],[[1561.97,14.14],[1562.4,14.14]],[[1562.91,14.34],[1561.56,14.34]],[[1562.4,12.97],[1562.4,14.14]],[[1562.4,14.14],[1562.65,14.26],[1562.91,14.3]],[[1561.62,14.41],[1561.62,14.51]],[[1561.56,14.34],[1561.44,14.14]],[[1561.44,12.97],[1561.44,14.14]],[[1561.97,14.34],[1561.97,14.41]],[[1561.97,12.97],[1561.97,14.14]],[[1561.44,14.14],[1561.55,14.26],[1561.71,14.3],[1561.86,14.26],[1561.97,14.14]],[[1561.46,12.94],[1561.46,14.17]],[[1562.91,14.3],[1563.18,14.26],[1563.43,14.14]],[[1563.43,12.97],[1563.43,14.14]],[[1563.57,21.62],[1563.38,22.07],[1562.92,22.26],[1562.47,22.07],[1562.28,21.62],[1562.47,21.16],[1562.92,20.97],[1563.38,21.16],[1563.57,21.62]],[[1564.87,22.16],[1565.2,22.26],[1565.53,22.18],[1565.78,21.94],[1565.87,21.61]],[[1564.06,22.17],[1564.06,21.06]],[[1557.92,19.14],[1557.45,22.75]],[[1559.98,21.62],[1560.07,21.95],[1560.31,22.19],[1560.64,22.26],[1560.97,22.16]],[[1561.78,22.17],[1561.78,21.07]],[[1561.72,17.41],[1561.64,17.22],[1561.49,17.08],[1561.29,17.02],[1561.09,17.05]],[[1560.97,21.08],[1561.38,21.19],[1561.78,21.07]],[[1558.83,17.96],[1561.09,17.05]],[[1560.97,21.08],[1560.64,20.97],[1560.31,21.05],[1560.07,21.29],[1559.98,21.62]],[[1558.83,17.96],[1558.22,18.43],[1557.92,19.14]],[[1557.25,18.44],[1556.64,19.75],[1556.24,21.14]],[[1557.25,18.44],[1557.43,17.58],[1557.07,16.78]],[[1556.01,21.33],[1556.16,21.28],[1556.24,21.14]],[[1563.84,20.6],[1562.92,20.6]],[[1562.92,20.08],[1563.73,20.08]],[[1564.06,21.06],[1563.97,20.83],[1563.84,20.6]],[[1563.57,20.6],[1563.57,20.08]],[[1563.73,20.08],[1563.88,20.02],[1563.95,19.88]],[[1563.95,19.88],[1564.21,18.1]],[[1564.21,17.64],[1564.21,18.1]],[[1565.87,21.61],[1565.78,21.29],[1565.53,21.05],[1565.2,20.97],[1564.87,21.07]],[[1564.06,21.06],[1564.47,21.19],[1564.87,21.07]],[[1562.92,20.08],[1562.12,20.08]],[[1562.0,20.6],[1562.92,20.6]],[[1562.0,20.6],[1561.87,20.83],[1561.78,21.07]],[[1562.28,20.6],[1562.28,20.08]],[[1561.89,19.88],[1561.96,20.02],[1562.12,20.08]],[[1561.89,19.88],[1561.63,18.1]],[[1561.63,17.64],[1561.63,18.1]],[[1564.21,17.45],[1562.92,17.45]],[[1564.21,17.64],[1562.92,17.64]],[[1564.21,17.64],[1564.23,17.54],[1564.21,17.45]],[[1562.92,17.45],[1561.63,17.45]],[[1562.92,17.64],[1561.63,17.64]],[[1561.63,17.45],[1561.6,17.55],[1561.63,17.64]],[[1561.63,18.1],[1564.21,18.1]],[[1561.78,22.17],[1561.38,22.04],[1560.97,22.16]],[[1556.01,23.91],[1556.94,23.58],[1557.45,22.75]],[[1563.84,22.63],[1563.97,22.41],[1564.06,22.17]],[[1564.87,22.16],[1564.47,22.04],[1564.06,22.17]],[[1561.78,22.17],[1561.88,22.41],[1562.0,22.63]],[[1562.17,22.86],[1563.67,22.86]],[[1563.73,22.63],[1562.12,22.63]],[[1563.67,22.86],[1563.61,22.87],[1563.55,22.9]],[[1562.92,23.14],[1563.26,23.08],[1563.55,22.9]],[[1563.84,22.63],[1563.73,22.63]],[[1563.73,22.86],[1563.81,22.83],[1563.84,22.74],[1563.81,22.66],[1563.73,22.63]],[[1563.67,22.86],[1563.73,22.86]],[[1562.29,22.91],[1562.59,23.08],[1562.92,23.14]],[[1562.29,22.91],[1562.24,22.87],[1562.17,22.86]],[[1562.12,22.63],[1562.04,22.67],[1562.0,22.75],[1562.04,22.83],[1562.12,22.86]],[[1562.0,22.63],[1562.12,22.63]],[[1562.17,22.86],[1562.12,22.86]],[[1535.94,26.18],[1534.7,29.19],[1531.69,30.43],[1528.68,29.19],[1527.43,26.18],[1528.68,23.17],[1531.69,21.93],[1534.7,23.17],[1535.94,26.18]],[[1531.69,30.43],[1531.7,42.93]],[[1534.7,29.18],[1543.55,38.01]],[[1535.94,26.17],[1548.44,26.16]],[[1516.0,10.0],[1596.0,9.92],[1596.08,89.93],[1516.08,90.01],[1516.0,10.0]]]},"f511AF40":{"angle":270,"fx":1474.125,"fy":166.25,"mirror":false,"x":1484.398,"y":160.376,"kind":"prefWallWC","w":36,"d":54,"paths":[[[1483.47,172.68],[1485.13,172.0],[1486.9,171.77]],[[1486.9,148.98],[1485.13,148.75],[1483.47,148.07]],[[1447.25,160.38],[1447.63,157.49],[1448.75,154.8]],[[1448.75,154.8],[1450.88,151.91],[1453.57,149.53]],[[1453.57,149.53],[1456.8,147.62],[1460.29,146.27]],[[1460.29,146.27],[1464.53,145.35],[1468.85,145.04]],[[1468.85,149.14],[1473.22,150.03],[1476.79,152.43],[1479.2,156.0],[1480.08,160.38],[1479.2,164.75],[1476.79,168.32],[1473.22,170.73],[1468.85,171.61]],[[1461.45,150.21],[1465.11,149.41],[1468.85,149.14]],[[1453.57,171.22],[1450.88,168.84],[1448.75,165.95]],[[1448.75,165.95],[1447.63,163.26],[1447.25,160.38]],[[1480.08,174.63],[1483.47,172.68]],[[1468.85,156.06],[1469.03,156.1],[1469.16,156.23]],[[1469.16,156.23],[1469.43,156.76],[1469.61,157.32]],[[1469.61,157.32],[1469.75,157.96],[1469.84,158.6]],[[1469.84,158.6],[1469.91,159.49],[1469.93,160.38]],[[1469.93,160.38],[1469.91,161.27],[1469.84,162.16]],[[1469.84,162.16],[1469.75,162.8],[1469.61,163.43]],[[1469.61,163.43],[1469.43,163.99],[1469.16,164.52]],[[1469.16,164.52],[1469.03,164.65],[1468.85,164.7]],[[1480.08,174.63],[1474.49,175.4],[1468.85,175.71]],[[1452.3,156.87],[1453.91,154.68],[1455.95,152.88]],[[1451.35,160.38],[1451.59,158.56],[1452.3,156.87]],[[1462.1,158.59],[1462.1,160.38]],[[1462.1,158.59],[1462.43,157.72],[1463.26,157.3]],[[1463.26,163.45],[1462.43,163.03],[1462.1,162.16]],[[1462.1,162.16],[1462.1,160.38]],[[1460.29,174.48],[1456.8,173.13],[1453.57,171.22]],[[1455.95,152.88],[1458.59,151.32],[1461.45,150.21]],[[1469.39,156.67],[1463.26,157.3]],[[1469.39,164.08],[1463.26,163.45]],[[1468.85,171.61],[1465.11,171.34],[1461.45,170.54]],[[1461.45,170.54],[1458.59,169.44],[1455.95,167.87]],[[1455.95,167.87],[1453.91,166.07],[1452.3,163.88]],[[1452.3,163.88],[1451.59,162.19],[1451.35,160.38]],[[1468.85,175.71],[1464.53,175.4],[1460.29,174.48]],[[1480.08,146.13],[1483.47,148.07]],[[1468.85,145.04],[1474.49,145.35],[1480.08,146.13]],[[1492.78,172.26],[1492.78,148.5]],[[1506.0,172.26],[1506.0,148.5]],[[1493.47,172.26],[1493.47,148.5]],[[1491.57,171.39],[1491.57,149.36]],[[1490.01,151.09],[1490.48,149.35],[1491.76,148.08]],[[1496.24,175.71],[1493.79,174.7],[1492.78,172.26]],[[1496.93,175.71],[1494.48,174.7],[1493.47,172.26]],[[1495.89,175.71],[1502.54,175.71]],[[1495.89,175.71],[1492.83,174.45],[1491.57,171.39]],[[1506.0,172.26],[1504.99,174.7],[1502.54,175.71]],[[1490.01,169.66],[1490.01,151.09]],[[1491.76,172.67],[1490.48,171.4],[1490.01,169.66]],[[1490.73,171.77],[1486.9,171.77]],[[1495.89,145.04],[1502.54,145.04]],[[1491.57,149.36],[1491.9,147.71],[1492.83,146.31],[1494.24,145.37],[1495.89,145.04]],[[1490.73,148.98],[1486.9,148.98]],[[1492.78,148.5],[1493.04,147.17],[1493.79,146.05],[1494.91,145.3],[1496.24,145.04]],[[1502.54,145.04],[1504.99,146.05],[1506.0,148.5]],[[1493.47,148.5],[1493.73,147.17],[1494.48,146.05],[1495.6,145.3],[1496.93,145.04]],[[1500.47,182.89],[1500.74,182.99],[1500.99,183.13]],[[1500.99,183.13],[1500.99,183.45]],[[1498.7,183.26],[1498.7,183.13]],[[1498.7,183.13],[1498.95,182.99],[1499.22,182.89]],[[1500.99,185.21],[1500.74,185.36],[1500.47,185.46]],[[1500.99,185.21],[1500.99,184.9]],[[1499.22,185.46],[1499.36,185.9],[1499.25,186.35]],[[1499.22,185.46],[1499.84,185.46]],[[1499.84,185.46],[1500.47,185.46]],[[1500.43,186.35],[1500.32,185.9],[1500.47,185.46]],[[1500.43,186.35],[1500.57,186.72],[1500.49,187.11],[1500.22,187.4],[1499.84,187.5]],[[1499.84,187.5],[1499.46,187.4],[1499.2,187.11],[1499.12,186.72],[1499.25,186.35]],[[1498.44,184.94],[1498.28,184.73],[1498.17,184.49]],[[1501.63,185.32],[1501.43,185.32]],[[1501.43,185.32],[1501.31,185.11]],[[1501.31,185.11],[1501.31,183.24]],[[1501.31,183.24],[1501.43,183.03]],[[1501.43,183.03],[1501.63,183.03]],[[1498.17,183.86],[1498.14,183.86]],[[1498.12,184.17],[1498.12,184.02],[1498.14,183.86]],[[1498.14,184.49],[1498.12,184.33],[1498.12,184.17]],[[1498.14,184.49],[1498.17,184.49]],[[1498.17,184.49],[1498.17,183.86]],[[1498.17,183.86],[1498.28,183.62],[1498.44,183.41]],[[1501.31,183.45],[1500.99,183.45]],[[1500.99,183.45],[1500.99,184.9]],[[1500.99,184.9],[1501.31,184.9]],[[1499.84,183.45],[1500.36,183.66],[1500.57,184.17],[1500.36,184.69],[1499.84,184.9]],[[1499.84,184.9],[1499.33,184.69],[1499.12,184.17],[1499.33,183.66],[1499.84,183.45]],[[1499.22,185.46],[1498.95,185.36],[1498.7,185.21]],[[1498.7,185.21],[1498.7,185.08]],[[1498.7,185.08],[1498.66,185.18],[1498.57,185.21],[1498.48,185.18],[1498.44,185.08]],[[1498.44,185.08],[1498.44,184.94]],[[1498.44,184.94],[1498.44,183.41]],[[1498.44,183.41],[1498.44,183.26]],[[1498.44,183.26],[1498.48,183.17],[1498.57,183.13],[1498.66,183.17],[1498.7,183.26]],[[1498.7,183.26],[1498.7,184.32]],[[1498.7,184.32],[1498.7,185.08]],[[1504.96,185.38],[1501.66,185.38]],[[1501.66,185.38],[1501.64,185.34],[1501.63,185.31]],[[1501.63,185.31],[1501.63,183.04]],[[1501.63,183.04],[1501.64,183.0],[1501.66,182.97]],[[1501.66,182.97],[1504.96,182.97]],[[1500.47,182.88],[1500.32,182.43],[1500.46,181.96]],[[1500.47,182.88],[1499.84,182.88]],[[1499.84,182.88],[1499.22,182.88]],[[1499.25,182.0],[1499.36,182.45],[1499.22,182.88]],[[1499.25,182.0],[1499.12,181.63],[1499.2,181.24],[1499.47,180.95],[1499.84,180.85]],[[1499.84,180.85],[1500.22,180.95],[1500.49,181.24],[1500.57,181.63],[1500.44,182.0]],[[1506.0,181.99],[1504.96,181.99]],[[1504.96,181.99],[1504.96,186.36]],[[1504.96,186.36],[1506.0,186.36]],[[1506.0,186.36],[1506.0,181.99]],[[1503.31,182.97],[1503.7,182.27],[1503.9,181.55],[1503.02,180.06],[1501.69,178.57],[1501.45,177.17],[1501.69,175.71]],[[1480.08,160.38],[1481.34,163.43],[1484.4,164.7],[1487.45,163.43],[1488.72,160.38],[1487.45,157.32],[1484.4,156.06],[1481.34,157.32],[1480.08,160.38]]]},"f511AF41":{"angle":0,"fx":1487.5,"fy":247.5,"mirror":false,"x":1485.884,"y":251.719,"kind":"prefPedestal","w":45,"d":39,"paths":[[[1496.81,248.69],[1496.54,246.39],[1496.11,244.13]],[[1496.11,244.13],[1495.25,240.62],[1493.98,237.25]],[[1493.98,237.25],[1492.37,234.89],[1490.3,232.92]],[[1490.3,232.92],[1488.65,232.03],[1486.81,231.73]],[[1486.81,231.73],[1484.27,231.73]],[[1484.27,231.73],[1481.76,232.03],[1479.38,232.92]],[[1479.38,232.92],[1477.32,234.89],[1475.7,237.25]],[[1475.7,237.25],[1474.44,240.62],[1473.57,244.13]],[[1473.57,244.13],[1472.95,247.9],[1472.74,251.72]],[[1472.74,251.72],[1472.95,255.54],[1473.57,259.31]],[[1473.57,259.31],[1474.44,262.81],[1475.7,266.19]],[[1475.7,266.19],[1477.32,268.55],[1479.38,270.52]],[[1479.38,270.52],[1481.76,271.41],[1484.27,271.71]],[[1484.27,271.71],[1486.81,271.71]],[[1486.81,271.71],[1488.65,271.4],[1490.3,270.52]],[[1490.3,270.52],[1492.37,268.55],[1493.98,266.19]],[[1493.98,266.19],[1495.25,262.81],[1496.11,259.31]],[[1496.11,259.31],[1496.55,256.98],[1496.82,254.63]],[[1492.93,235.05],[1495.85,228.66]],[[1493.3,235.67],[1501.08,231.62]],[[1493.79,236.45],[1502.91,236.45]],[[1498.6,255.82],[1497.46,257.42],[1497.52,259.39],[1498.76,260.92],[1500.68,261.38],[1502.48,260.58],[1503.43,258.85],[1503.14,256.9],[1501.72,255.53]],[[1501.72,247.91],[1503.14,246.54],[1503.43,244.59],[1502.48,242.86],[1500.68,242.06],[1498.76,242.52],[1497.52,244.05],[1497.46,246.02],[1498.6,247.62]],[[1499.63,253.88],[1500.94,253.13],[1501.46,251.72],[1500.94,250.3],[1499.63,249.55]],[[1491.17,250.4],[1495.41,250.1],[1496.7,249.92],[1497.94,249.54],[1499.42,249.48],[1500.63,250.32],[1501.1,251.72],[1500.63,253.12],[1499.42,253.96],[1497.94,253.89],[1496.7,253.52],[1495.41,253.33],[1491.17,253.04],[1490.24,252.65],[1489.85,251.72],[1490.24,250.79],[1491.17,250.4]],[[1497.64,249.65],[1498.35,248.33],[1498.77,246.89],[1499.08,245.13],[1499.47,244.19],[1500.4,243.81],[1501.33,244.19],[1501.72,245.13],[1501.72,258.31],[1501.33,259.24],[1500.4,259.63],[1499.47,259.24],[1499.08,258.31],[1498.77,256.54],[1498.35,255.11],[1497.64,253.79]],[[1492.14,250.75],[1491.45,251.04],[1491.17,251.72],[1491.45,252.4],[1492.14,252.69],[1497.88,253.09],[1498.23,253.04],[1498.54,252.85],[1498.74,252.56],[1498.82,252.21],[1498.82,251.23],[1498.74,250.88],[1498.54,250.58],[1498.23,250.4],[1497.88,250.35],[1492.14,250.75]],[[1497.83,253.85],[1499.14,253.77],[1500.16,252.97],[1500.55,251.72],[1500.16,250.47],[1499.14,249.67],[1497.83,249.58]],[[1492.14,250.75],[1492.14,252.69]],[[1496.86,253.02],[1496.99,253.0],[1497.1,252.93],[1497.16,252.82],[1497.17,252.68]],[[1497.04,251.72],[1497.08,252.2],[1497.17,252.68]],[[1497.17,250.75],[1497.08,251.23],[1497.04,251.72]],[[1497.17,250.75],[1497.16,250.62],[1497.1,250.51],[1496.99,250.44],[1496.86,250.42]],[[1469.93,243.32],[1469.24,247.49],[1469.01,251.72]],[[1469.01,251.72],[1469.24,255.95],[1469.93,260.12]],[[1469.93,260.12],[1470.94,264.11],[1472.42,267.96]],[[1472.42,267.96],[1474.47,270.96],[1477.11,273.47]],[[1477.11,273.47],[1480.56,274.94],[1484.28,275.44]],[[1484.28,275.44],[1506.0,274.21]],[[1506.0,274.21],[1506.0,229.23]],[[1506.0,229.23],[1484.28,228.0]],[[1484.28,228.0],[1480.56,228.5],[1477.11,229.96]],[[1477.11,229.96],[1474.47,232.48],[1472.42,235.48]],[[1472.42,235.48],[1470.94,239.32],[1469.93,243.32]],[[1495.75,274.79],[1498.15,274.11],[1500.19,272.77],[1501.73,270.88],[1502.65,268.56]],[[1502.65,268.56],[1503.68,260.17],[1504.02,251.72]],[[1504.02,251.72],[1503.68,243.27],[1502.65,234.88]],[[1502.65,234.88],[1501.73,232.56],[1500.19,230.67],[1498.15,229.33],[1495.75,228.65]],[[1489.38,251.72],[1488.36,254.19],[1485.88,255.21],[1483.41,254.19],[1482.39,251.72],[1483.41,249.25],[1485.88,248.22],[1488.36,249.25],[1489.38,251.72]],[[1492.93,268.39],[1495.85,274.78]],[[1493.3,267.77],[1501.08,271.81]],[[1493.79,266.98],[1502.91,266.98]]]},"f511AF42":{"angle":0,"fx":1466,"fy":50,"mirror":false,"x":1490.309,"y":26.179,"kind":"shower","w":80,"d":80,"paths":[[[1499.32,18.89],[1499.26,81.1]],[[1432.66,18.82],[1432.6,81.04]],[[1434.82,83.26],[1497.03,83.32]],[[1499.26,81.1],[1499.09,81.95],[1498.6,82.67],[1497.88,83.16],[1497.03,83.32]],[[1434.82,83.26],[1433.25,82.61],[1432.6,81.04]],[[1497.1,16.66],[1498.67,17.32],[1499.32,18.89]],[[1474.27,16.64],[1497.1,16.66]],[[1432.66,18.82],[1433.31,17.25],[1434.88,16.6]],[[1434.88,16.6],[1457.72,16.63]],[[1474.19,14.43],[1474.31,15.93],[1474.13,17.42]],[[1466.16,15.79],[1467.05,16.78]],[[1476.09,10.8],[1474.47,12.39]],[[1469.72,10.79],[1471.34,12.39]],[[1472.91,9.97],[1469.68,9.97]],[[1469.69,10.75],[1472.91,10.75]],[[1469.72,10.79],[1469.69,10.74],[1469.68,10.69]],[[1469.68,10.69],[1469.68,9.97]],[[1472.91,9.97],[1476.13,9.97]],[[1476.12,10.76],[1472.91,10.75]],[[1476.13,10.7],[1476.12,10.75],[1476.09,10.8]],[[1476.13,10.7],[1476.13,9.97]],[[1468.02,15.25],[1471.19,14.98]],[[1465.99,11.94],[1467.04,12.37],[1467.47,13.42],[1467.03,14.46],[1465.99,14.89]],[[1468.02,15.34],[1465.99,15.34]],[[1468.02,15.25],[1468.02,15.34]],[[1467.47,13.35],[1467.56,15.34]],[[1465.99,12.03],[1466.97,12.44],[1467.38,13.42],[1466.97,14.39],[1465.99,14.8]],[[1465.99,15.71],[1466.09,15.73],[1466.16,15.79]],[[1472.9,12.46],[1474.33,12.46]],[[1474.11,12.46],[1474.33,12.46]],[[1474.47,12.39],[1474.41,12.44],[1474.33,12.46]],[[1472.9,12.46],[1471.48,12.46]],[[1471.7,12.46],[1471.48,12.46]],[[1471.48,12.46],[1471.4,12.44],[1471.34,12.39]],[[1471.61,14.52],[1471.49,14.83],[1471.19,14.98]],[[1474.11,12.46],[1474.11,12.79]],[[1471.7,12.46],[1471.7,12.78]],[[1471.61,14.42],[1474.19,14.43]],[[1472.9,14.35],[1474.26,14.35]],[[1472.9,12.79],[1474.26,12.79]],[[1473.84,14.15],[1473.42,14.15]],[[1473.84,12.99],[1473.42,12.99]],[[1473.84,12.99],[1473.95,12.87],[1474.09,12.83],[1474.24,12.86],[1474.36,12.95]],[[1474.26,12.79],[1474.38,12.99]],[[1474.38,14.15],[1474.27,14.27],[1474.11,14.31],[1473.95,14.27],[1473.84,14.15]],[[1474.26,14.35],[1474.38,14.15]],[[1474.36,12.95],[1474.36,14.19]],[[1474.38,12.99],[1474.38,14.15]],[[1473.85,14.35],[1473.85,14.43]],[[1473.84,12.99],[1473.84,14.15]],[[1471.45,12.95],[1471.57,12.85],[1471.72,12.83],[1471.86,12.87],[1471.96,12.98]],[[1472.39,12.98],[1472.64,12.87],[1472.9,12.83]],[[1471.55,12.78],[1471.43,12.98]],[[1472.9,12.83],[1473.17,12.87],[1473.42,12.99]],[[1472.9,12.79],[1471.55,12.78]],[[1471.96,12.98],[1472.39,12.98]],[[1471.96,14.15],[1472.39,14.15]],[[1472.9,14.35],[1471.54,14.35]],[[1472.39,12.98],[1472.39,14.15]],[[1472.9,14.31],[1472.63,14.27],[1472.39,14.15]],[[1471.61,14.42],[1471.61,14.52]],[[1471.54,14.35],[1471.43,14.15]],[[1471.43,12.98],[1471.43,14.15]],[[1471.96,14.35],[1471.96,14.42]],[[1471.96,12.98],[1471.96,14.15]],[[1471.96,14.15],[1471.85,14.27],[1471.7,14.31],[1471.54,14.27],[1471.43,14.15]],[[1471.45,12.95],[1471.45,14.18]],[[1473.42,14.15],[1473.17,14.27],[1472.9,14.31]],[[1473.42,12.99],[1473.42,14.15]],[[1472.25,21.63],[1472.44,22.09],[1472.9,22.28],[1473.35,22.09],[1473.54,21.63],[1473.35,21.17],[1472.9,20.99],[1472.44,21.17],[1472.25,21.63]],[[1475.84,21.63],[1475.75,21.96],[1475.5,22.2],[1475.17,22.28],[1474.85,22.18]],[[1474.03,22.18],[1474.04,21.08]],[[1467.9,19.14],[1467.42,22.76]],[[1470.94,22.17],[1470.62,22.27],[1470.28,22.19],[1470.04,21.96],[1469.95,21.63]],[[1471.75,22.18],[1471.76,21.08]],[[1471.07,17.06],[1471.27,17.03],[1471.47,17.09],[1471.62,17.23],[1471.7,17.42]],[[1471.76,21.08],[1471.35,21.2],[1470.94,21.09]],[[1468.81,17.97],[1471.07,17.06]],[[1469.95,21.63],[1470.04,21.3],[1470.29,21.06],[1470.62,20.98],[1470.94,21.09]],[[1467.9,19.14],[1468.2,18.43],[1468.81,17.97]],[[1466.21,21.15],[1466.61,19.75],[1467.23,18.44]],[[1467.05,16.78],[1467.41,17.59],[1467.23,18.44]],[[1466.21,21.15],[1466.13,21.28],[1465.99,21.33]],[[1473.82,20.62],[1472.9,20.62]],[[1472.9,20.09],[1473.7,20.09]],[[1473.82,20.62],[1473.94,20.84],[1474.04,21.08]],[[1473.54,20.62],[1473.54,20.09]],[[1473.93,19.9],[1473.85,20.04],[1473.7,20.09]],[[1473.93,19.9],[1474.19,18.11]],[[1474.19,17.65],[1474.19,18.11]],[[1474.85,21.09],[1475.17,20.99],[1475.51,21.07],[1475.75,21.3],[1475.84,21.63]],[[1474.85,21.09],[1474.44,21.21],[1474.04,21.08]],[[1472.9,20.09],[1472.09,20.09]],[[1471.97,20.62],[1472.9,20.62]],[[1471.76,21.08],[1471.85,20.84],[1471.97,20.62]],[[1472.25,20.62],[1472.25,20.09]],[[1472.09,20.09],[1471.94,20.03],[1471.86,19.89]],[[1471.86,19.89],[1471.61,18.11]],[[1471.61,17.65],[1471.61,18.11]],[[1474.19,17.47],[1472.9,17.47]],[[1474.19,17.65],[1472.9,17.65]],[[1474.19,17.47],[1474.21,17.56],[1474.19,17.65]],[[1472.9,17.47],[1471.61,17.46]],[[1472.9,17.65],[1471.61,17.65]],[[1471.61,17.65],[1471.59,17.56],[1471.61,17.46]],[[1471.61,18.11],[1474.19,18.11]],[[1470.94,22.17],[1471.35,22.05],[1471.75,22.18]],[[1467.42,22.76],[1466.91,23.59],[1465.98,23.91]],[[1474.03,22.18],[1473.94,22.42],[1473.82,22.65]],[[1474.03,22.18],[1474.44,22.06],[1474.85,22.18]],[[1471.97,22.64],[1471.85,22.42],[1471.75,22.18]],[[1472.15,22.87],[1473.64,22.88]],[[1473.7,22.64],[1472.09,22.64]],[[1473.52,22.92],[1473.58,22.89],[1473.64,22.88]],[[1473.52,22.92],[1473.23,23.09],[1472.89,23.15]],[[1473.82,22.65],[1473.7,22.64]],[[1473.7,22.64],[1473.78,22.68],[1473.82,22.76],[1473.78,22.84],[1473.7,22.88]],[[1473.64,22.88],[1473.7,22.88]],[[1472.89,23.15],[1472.56,23.09],[1472.27,22.92]],[[1472.15,22.87],[1472.21,22.89],[1472.27,22.92]],[[1472.09,22.87],[1472.01,22.84],[1471.97,22.76],[1472.01,22.68],[1472.09,22.64]],[[1471.97,22.64],[1472.09,22.64]],[[1472.15,22.87],[1472.09,22.87]],[[1457.85,17.41],[1457.67,15.91],[1457.79,14.41]],[[1465.82,15.79],[1464.93,16.78]],[[1455.9,10.78],[1457.52,12.38]],[[1462.27,10.78],[1460.65,12.38]],[[1459.09,9.96],[1462.31,9.96]],[[1462.3,10.74],[1459.09,10.74]],[[1462.31,10.68],[1462.3,10.74],[1462.27,10.78]],[[1462.31,10.68],[1462.31,9.96]],[[1459.09,9.96],[1455.86,9.95]],[[1455.87,10.74],[1459.09,10.74]],[[1455.9,10.78],[1455.87,10.73],[1455.86,10.68]],[[1455.86,10.68],[1455.86,9.95]],[[1463.96,15.25],[1460.79,14.97]],[[1465.99,14.89],[1464.95,14.46],[1464.52,13.41],[1464.95,12.37],[1465.99,11.94]],[[1463.96,15.34],[1465.99,15.34]],[[1463.96,15.25],[1463.96,15.34]],[[1464.52,13.34],[1464.43,15.34]],[[1465.99,14.8],[1465.02,14.39],[1464.61,13.41],[1465.02,12.44],[1465.99,12.03]],[[1465.82,15.79],[1465.9,15.73],[1465.99,15.71]],[[1459.08,12.44],[1457.66,12.44]],[[1457.88,12.44],[1457.66,12.44]],[[1457.66,12.44],[1457.58,12.42],[1457.52,12.38]],[[1459.08,12.44],[1460.51,12.44]],[[1460.29,12.44],[1460.51,12.44]],[[1460.65,12.38],[1460.59,12.43],[1460.51,12.44]],[[1460.79,14.97],[1460.49,14.82],[1460.37,14.51]],[[1457.88,12.44],[1457.88,12.77]],[[1460.29,12.44],[1460.29,12.77]],[[1460.37,14.41],[1457.79,14.41]],[[1459.08,14.34],[1457.72,14.34]],[[1459.08,12.77],[1457.72,12.77]],[[1458.14,14.14],[1458.57,14.14]],[[1458.14,12.97],[1458.57,12.97]],[[1457.63,12.94],[1457.75,12.84],[1457.9,12.81],[1458.04,12.86],[1458.14,12.97]],[[1457.72,12.77],[1457.61,12.97]],[[1458.14,14.14],[1458.03,14.25],[1457.88,14.3],[1457.72,14.25],[1457.61,14.14]],[[1457.72,14.34],[1457.61,14.14]],[[1457.63,12.94],[1457.63,14.17]],[[1457.61,12.97],[1457.61,14.14]],[[1458.14,14.34],[1458.14,14.41]],[[1458.14,12.97],[1458.14,14.14]],[[1460.02,12.97],[1460.13,12.86],[1460.27,12.81],[1460.42,12.84],[1460.54,12.94]],[[1459.08,12.81],[1459.35,12.85],[1459.6,12.97]],[[1460.44,12.77],[1460.56,12.97]],[[1458.57,12.97],[1458.82,12.85],[1459.08,12.81]],[[1459.08,12.77],[1460.44,12.77]],[[1460.02,12.97],[1459.6,12.97]],[[1460.02,14.14],[1459.6,14.14]],[[1459.08,14.34],[1460.44,14.34]],[[1459.6,12.97],[1459.6,14.14]],[[1459.6,14.14],[1459.35,14.26],[1459.08,14.3]],[[1460.37,14.41],[1460.37,14.51]],[[1460.44,14.34],[1460.56,14.14]],[[1460.56,12.97],[1460.56,14.14]],[[1460.03,14.34],[1460.03,14.41]],[[1460.02,12.97],[1460.02,14.14]],[[1460.56,14.14],[1460.45,14.26],[1460.29,14.3],[1460.13,14.26],[1460.02,14.14]],[[1460.54,12.94],[1460.54,14.17]],[[1459.08,14.3],[1458.81,14.26],[1458.57,14.14]],[[1458.57,12.97],[1458.57,14.14]],[[1458.43,21.62],[1458.62,22.07],[1459.08,22.26],[1459.53,22.07],[1459.72,21.62],[1459.53,21.16],[1459.08,20.97],[1458.62,21.16],[1458.43,21.62]],[[1457.12,22.16],[1456.8,22.26],[1456.46,22.18],[1456.22,21.94],[1456.13,21.61]],[[1457.93,22.17],[1457.94,21.06]],[[1464.07,19.14],[1464.55,22.75]],[[1462.02,21.62],[1461.93,21.95],[1461.68,22.19],[1461.35,22.26],[1461.03,22.16]],[[1460.21,22.17],[1460.22,21.07]],[[1460.28,17.41],[1460.36,17.22],[1460.51,17.08],[1460.71,17.02],[1460.91,17.05]],[[1461.03,21.08],[1460.62,21.19],[1460.22,21.07]],[[1463.16,17.96],[1460.91,17.05]],[[1461.03,21.08],[1461.35,20.97],[1461.69,21.05],[1461.93,21.29],[1462.02,21.62]],[[1463.16,17.96],[1463.78,18.43],[1464.07,19.14]],[[1464.75,18.44],[1465.36,19.75],[1465.76,21.14]],[[1464.75,18.44],[1464.57,17.58],[1464.93,16.78]],[[1465.99,21.33],[1465.84,21.28],[1465.76,21.14]],[[1458.15,20.6],[1459.08,20.6]],[[1459.08,20.08],[1458.27,20.08]],[[1457.94,21.06],[1458.03,20.83],[1458.15,20.6]],[[1458.43,20.6],[1458.43,20.08]],[[1458.27,20.08],[1458.12,20.02],[1458.04,19.88]],[[1458.04,19.88],[1457.79,18.1]],[[1457.79,17.64],[1457.79,18.1]],[[1456.13,21.61],[1456.22,21.29],[1456.47,21.05],[1456.8,20.97],[1457.12,21.07]],[[1457.94,21.06],[1457.53,21.19],[1457.12,21.07]],[[1459.08,20.08],[1459.88,20.08]],[[1460.0,20.6],[1459.08,20.6]],[[1460.0,20.6],[1460.12,20.83],[1460.22,21.07]],[[1459.72,20.6],[1459.72,20.08]],[[1460.11,19.88],[1460.03,20.02],[1459.88,20.08]],[[1460.11,19.88],[1460.37,18.1]],[[1460.37,17.64],[1460.37,18.1]],[[1457.79,17.45],[1459.08,17.45]],[[1457.79,17.64],[1459.08,17.64]],[[1457.79,17.64],[1457.77,17.54],[1457.79,17.45]],[[1459.08,17.45],[1460.37,17.45]],[[1459.08,17.64],[1460.37,17.64]],[[1460.37,17.45],[1460.39,17.55],[1460.37,17.64]],[[1460.37,18.1],[1457.79,18.1]],[[1460.21,22.17],[1460.62,22.04],[1461.03,22.16]],[[1465.98,23.91],[1465.06,23.58],[1464.55,22.75]],[[1458.15,22.63],[1458.03,22.41],[1457.93,22.17]],[[1457.12,22.16],[1457.53,22.04],[1457.93,22.17]],[[1460.21,22.17],[1460.12,22.41],[1460.0,22.63]],[[1459.82,22.86],[1458.33,22.86]],[[1458.27,22.63],[1459.88,22.63]],[[1458.33,22.86],[1458.39,22.87],[1458.45,22.9]],[[1459.07,23.14],[1458.74,23.08],[1458.45,22.9]],[[1458.15,22.63],[1458.27,22.63]],[[1458.27,22.86],[1458.19,22.83],[1458.15,22.74],[1458.19,22.66],[1458.27,22.63]],[[1458.33,22.86],[1458.27,22.86]],[[1459.7,22.91],[1459.41,23.08],[1459.07,23.14]],[[1459.7,22.91],[1459.76,22.87],[1459.82,22.86]],[[1459.88,22.63],[1459.96,22.67],[1460.0,22.75],[1459.96,22.83],[1459.88,22.86]],[[1460.0,22.63],[1459.88,22.63]],[[1459.82,22.86],[1459.88,22.86]],[[1486.06,26.18],[1487.3,29.19],[1490.31,30.43],[1493.32,29.19],[1494.56,26.18],[1493.32,23.17],[1490.31,21.93],[1487.3,23.17],[1486.06,26.18]],[[1490.31,30.43],[1490.29,42.93]],[[1487.3,29.18],[1478.45,38.01]],[[1486.06,26.17],[1473.56,26.16]],[[1506.0,10.0],[1426.0,9.92],[1425.92,89.93],[1505.92,90.01],[1506.0,10.0]]]},"f511AFC9":{"angle":0,"fx":2195.25,"fy":977.125,"mirror":false,"x":2201.25,"y":987.402,"kind":"prefWallWC","w":36,"d":54,"paths":[[[2188.94,986.47],[2189.63,988.13],[2189.86,989.91]],[[2212.64,989.91],[2212.87,988.13],[2213.56,986.47]],[[2201.25,950.25],[2204.14,950.63],[2206.82,951.76]],[[2206.82,951.76],[2209.72,953.89],[2212.09,956.58]],[[2212.09,956.58],[2214.0,959.8],[2215.35,963.3]],[[2215.35,963.3],[2216.28,967.53],[2216.59,971.85]],[[2212.48,971.85],[2212.09,974.78],[2210.98,977.47],[2209.21,979.77],[2206.87,981.58],[2204.13,982.71],[2201.25,983.08],[2198.37,982.71],[2195.63,981.58],[2193.29,979.77],[2191.52,977.47],[2190.41,974.78],[2190.02,971.85]],[[2211.42,964.45],[2212.21,968.11],[2212.48,971.85]],[[2190.41,956.58],[2192.78,953.89],[2195.68,951.76]],[[2195.68,951.76],[2198.36,950.63],[2201.25,950.25]],[[2187.0,983.08],[2188.94,986.47]],[[2205.57,971.85],[2205.52,972.03],[2205.4,972.16]],[[2205.4,972.16],[2204.87,972.43],[2204.31,972.62]],[[2204.31,972.62],[2203.67,972.75],[2203.03,972.84]],[[2203.03,972.84],[2202.14,972.91],[2201.25,972.93]],[[2201.25,972.93],[2200.36,972.91],[2199.47,972.84]],[[2199.47,972.84],[2198.83,972.75],[2198.19,972.62]],[[2198.19,972.62],[2197.63,972.43],[2197.1,972.16]],[[2197.1,972.16],[2196.98,972.03],[2196.93,971.85]],[[2187.0,983.08],[2186.22,977.49],[2185.91,971.85]],[[2204.76,955.3],[2206.95,956.91],[2208.75,958.95]],[[2201.25,954.35],[2203.07,954.59],[2204.76,955.3]],[[2203.03,965.1],[2201.25,965.1]],[[2203.03,965.1],[2203.9,965.44],[2204.32,966.27]],[[2198.18,966.27],[2198.6,965.44],[2199.47,965.1]],[[2199.47,965.1],[2201.25,965.1]],[[2187.15,963.3],[2188.5,959.8],[2190.41,956.58]],[[2208.75,958.95],[2210.31,961.59],[2211.42,964.45]],[[2204.95,972.39],[2204.32,966.27]],[[2197.55,972.39],[2198.18,966.27]],[[2190.02,971.85],[2190.29,968.11],[2191.08,964.45]],[[2191.08,964.45],[2192.19,961.59],[2193.75,958.95]],[[2193.75,958.95],[2195.55,956.91],[2197.74,955.3]],[[2197.74,955.3],[2199.43,954.59],[2201.25,954.35]],[[2185.91,971.85],[2186.22,967.53],[2187.15,963.3]],[[2215.5,983.08],[2213.56,986.47]],[[2216.59,971.85],[2216.28,977.49],[2215.5,983.08]],[[2189.37,995.78],[2213.13,995.78]],[[2189.37,1009.0],[2213.13,1009.0]],[[2189.37,996.47],[2213.13,996.47]],[[2190.23,994.57],[2212.27,994.57]],[[2210.54,993.02],[2212.28,993.49],[2213.54,994.77]],[[2185.91,999.24],[2186.93,996.79],[2189.37,995.78]],[[2185.91,999.93],[2186.93,997.49],[2189.37,996.47]],[[2185.91,998.89],[2185.91,1005.55]],[[2185.91,998.89],[2187.18,995.84],[2190.23,994.57]],[[2189.37,1009.0],[2188.05,1008.74],[2186.93,1007.99],[2186.18,1006.87],[2185.91,1005.55]],[[2191.96,993.02],[2210.54,993.02]],[[2188.96,994.77],[2190.22,993.49],[2191.96,993.02]],[[2189.86,993.73],[2189.86,989.91]],[[2216.59,998.89],[2216.59,1005.55]],[[2212.27,994.57],[2215.32,995.84],[2216.59,998.89]],[[2212.64,993.73],[2212.64,989.91]],[[2213.13,995.78],[2215.57,996.79],[2216.59,999.24]],[[2216.59,1005.55],[2215.57,1007.99],[2213.13,1009.0]],[[2213.13,996.47],[2215.57,997.49],[2216.59,999.93]],[[2178.74,1003.47],[2178.63,1003.74],[2178.49,1003.99]],[[2178.49,1003.99],[2178.18,1003.99]],[[2178.36,1001.7],[2178.49,1001.7]],[[2178.49,1001.7],[2178.64,1001.96],[2178.74,1002.23]],[[2176.41,1003.99],[2176.27,1003.74],[2176.17,1003.47]],[[2176.41,1003.99],[2176.72,1003.99]],[[2176.16,1002.22],[2175.72,1002.37],[2175.28,1002.26]],[[2176.16,1002.22],[2176.16,1002.85]],[[2176.16,1002.85],[2176.16,1003.47]],[[2175.28,1003.44],[2175.72,1003.33],[2176.16,1003.47]],[[2175.28,1003.44],[2174.91,1003.57],[2174.52,1003.49],[2174.23,1003.23],[2174.12,1002.85]],[[2174.12,1002.85],[2174.23,1002.47],[2174.52,1002.2],[2174.91,1002.12],[2175.28,1002.26]],[[2176.69,1001.44],[2176.9,1001.28],[2177.14,1001.18]],[[2176.31,1004.63],[2176.31,1004.44]],[[2176.31,1004.44],[2176.51,1004.32]],[[2176.51,1004.32],[2178.39,1004.32]],[[2178.39,1004.32],[2178.6,1004.44]],[[2178.6,1004.44],[2178.6,1004.63]],[[2177.76,1001.18],[2177.76,1001.15]],[[2177.45,1001.12],[2177.61,1001.13],[2177.76,1001.15]],[[2177.14,1001.15],[2177.3,1001.13],[2177.45,1001.12]],[[2177.14,1001.15],[2177.14,1001.18]],[[2177.14,1001.18],[2177.76,1001.18]],[[2177.76,1001.18],[2178.01,1001.28],[2178.22,1001.44]],[[2178.18,1004.32],[2178.18,1003.99]],[[2178.18,1003.99],[2176.72,1003.99]],[[2176.72,1003.99],[2176.72,1004.32]],[[2178.18,1002.85],[2178.08,1003.21],[2177.82,1003.48],[2177.45,1003.58],[2177.09,1003.48],[2176.82,1003.21],[2176.72,1002.85]],[[2176.72,1002.85],[2176.94,1002.33],[2177.45,1002.12],[2177.97,1002.33],[2178.18,1002.85]],[[2176.17,1002.22],[2176.27,1001.95],[2176.41,1001.7]],[[2176.41,1001.7],[2176.54,1001.7]],[[2176.54,1001.7],[2176.45,1001.66],[2176.41,1001.57],[2176.45,1001.48],[2176.54,1001.44]],[[2176.54,1001.44],[2176.69,1001.44]],[[2176.69,1001.44],[2178.22,1001.44]],[[2178.22,1001.44],[2178.36,1001.44]],[[2178.36,1001.44],[2178.45,1001.48],[2178.49,1001.57],[2178.45,1001.66],[2178.36,1001.7]],[[2178.36,1001.7],[2177.31,1001.7]],[[2177.31,1001.7],[2176.54,1001.7]],[[2176.25,1007.96],[2176.25,1004.66]],[[2176.25,1004.66],[2176.28,1004.64],[2176.32,1004.63]],[[2176.32,1004.63],[2178.59,1004.63]],[[2178.59,1004.63],[2178.62,1004.64],[2178.65,1004.66]],[[2178.65,1004.66],[2178.65,1007.96]],[[2178.74,1003.47],[2179.2,1003.33],[2179.66,1003.46]],[[2178.74,1003.47],[2178.74,1002.85]],[[2178.74,1002.85],[2178.74,1002.22]],[[2179.63,1002.26],[2179.18,1002.37],[2178.74,1002.22]],[[2179.63,1002.26],[2180.0,1002.12],[2180.38,1002.2],[2180.67,1002.47],[2180.78,1002.85]],[[2180.78,1002.85],[2180.67,1003.23],[2180.38,1003.5],[2180.0,1003.57],[2179.63,1003.44]],[[2179.64,1009.0],[2179.64,1007.96]],[[2179.64,1007.96],[2175.27,1007.96]],[[2175.27,1007.96],[2175.27,1009.0]],[[2175.27,1009.0],[2179.64,1009.0]],[[2178.65,1006.31],[2179.36,1006.7],[2180.08,1006.91],[2181.57,1006.03],[2183.06,1004.69],[2184.46,1004.46],[2185.91,1004.69]],[[2196.93,987.4],[2198.2,990.46],[2201.25,991.72],[2204.3,990.46],[2205.57,987.4],[2204.3,984.35],[2201.25,983.08],[2198.2,984.35],[2196.93,987.4]]]},"f511AFCA":{"angle":0,"fx":2240.5,"fy":821.5,"mirror":false,"x":2238.886,"y":825.752,"kind":"prefPedestal","w":45,"d":39,"paths":[[[2249.82,828.78],[2249.54,831.08],[2249.11,833.34]],[[2249.11,833.34],[2248.25,836.85],[2246.98,840.22]],[[2246.98,840.22],[2245.37,842.58],[2243.3,844.55]],[[2243.3,844.55],[2241.66,845.44],[2239.81,845.74]],[[2239.81,845.74],[2237.27,845.74]],[[2237.27,845.74],[2234.76,845.44],[2232.38,844.55]],[[2232.38,844.55],[2230.32,842.58],[2228.71,840.22]],[[2228.71,840.22],[2227.44,836.85],[2226.57,833.34]],[[2226.57,833.34],[2225.95,829.57],[2225.74,825.75]],[[2225.74,825.75],[2225.95,821.93],[2226.57,818.16]],[[2226.57,818.16],[2227.44,814.66],[2228.71,811.28]],[[2228.71,811.28],[2230.32,808.92],[2232.38,806.95]],[[2232.38,806.95],[2234.76,806.06],[2237.27,805.76]],[[2237.27,805.76],[2239.81,805.76]],[[2239.81,805.76],[2241.66,806.07],[2243.3,806.95]],[[2243.3,806.95],[2245.37,808.92],[2246.98,811.28]],[[2246.98,811.28],[2248.25,814.66],[2249.11,818.16]],[[2249.11,818.16],[2249.55,820.49],[2249.83,822.84]],[[2245.93,842.42],[2248.85,848.81]],[[2246.3,841.8],[2254.09,845.85]],[[2246.8,841.02],[2255.92,841.02]],[[2251.6,821.65],[2250.46,820.05],[2250.52,818.08],[2251.76,816.55],[2253.68,816.09],[2255.48,816.89],[2256.43,818.62],[2256.14,820.57],[2254.72,821.94]],[[2254.72,829.57],[2256.14,830.94],[2256.43,832.88],[2255.48,834.61],[2253.68,835.41],[2251.76,834.95],[2250.52,833.42],[2250.46,831.45],[2251.6,829.85]],[[2252.63,823.59],[2253.94,824.34],[2254.46,825.75],[2253.94,827.17],[2252.63,827.92]],[[2244.17,827.07],[2248.41,827.37],[2249.7,827.55],[2250.94,827.93],[2252.42,827.99],[2253.64,827.15],[2254.1,825.75],[2253.64,824.35],[2252.42,823.51],[2250.94,823.58],[2249.7,823.95],[2248.41,824.14],[2244.17,824.43],[2243.24,824.82],[2242.85,825.75],[2243.24,826.68],[2244.17,827.07]],[[2250.64,827.82],[2251.36,829.14],[2251.77,830.58],[2252.08,832.35],[2252.26,833.0],[2252.74,833.49],[2253.4,833.66],[2254.06,833.49],[2254.54,833.0],[2254.72,832.35],[2254.72,819.16],[2254.33,818.23],[2253.4,817.84],[2252.47,818.23],[2252.08,819.16],[2251.77,820.93],[2251.36,822.37],[2250.64,823.68]],[[2245.14,826.72],[2244.45,826.44],[2244.17,825.75],[2244.45,825.07],[2245.14,824.78],[2250.88,824.38],[2251.23,824.43],[2251.54,824.62],[2251.75,824.91],[2251.82,825.26],[2251.82,826.24],[2251.75,826.59],[2251.54,826.89],[2251.23,827.07],[2250.88,827.12],[2245.14,826.72]],[[2250.84,823.62],[2252.14,823.7],[2253.16,824.51],[2253.55,825.75],[2253.16,827.0],[2252.14,827.8],[2250.84,827.89]],[[2245.14,826.72],[2245.14,824.78]],[[2249.86,824.45],[2249.99,824.47],[2250.1,824.54],[2250.17,824.66],[2250.17,824.79]],[[2250.04,825.75],[2250.08,825.27],[2250.17,824.79]],[[2250.17,826.72],[2250.08,826.24],[2250.04,825.75]],[[2250.17,826.72],[2250.17,826.85],[2250.1,826.96],[2249.99,827.03],[2249.86,827.05]],[[2222.93,834.16],[2222.24,829.98],[2222.01,825.75]],[[2222.01,825.75],[2222.24,821.52],[2222.93,817.35]],[[2222.93,817.35],[2223.95,813.36],[2225.42,809.51]],[[2225.42,809.51],[2227.48,806.51],[2230.11,804.0]],[[2230.11,804.0],[2233.56,802.53],[2237.28,802.03]],[[2237.28,802.03],[2259.0,803.26]],[[2259.0,803.26],[2259.0,848.24]],[[2259.0,848.24],[2237.28,849.47]],[[2237.28,849.47],[2233.56,848.98],[2230.11,847.51]],[[2230.11,847.51],[2227.48,845.0],[2225.42,841.99]],[[2225.42,841.99],[2223.95,838.15],[2222.93,834.16]],[[2248.75,802.68],[2251.15,803.36],[2253.19,804.7],[2254.73,806.59],[2255.65,808.91]],[[2255.65,808.91],[2256.68,817.3],[2257.02,825.75]],[[2257.02,825.75],[2256.68,834.2],[2255.65,842.59]],[[2255.65,842.59],[2254.73,844.91],[2253.19,846.8],[2251.15,848.14],[2248.75,848.82]],[[2235.39,825.75],[2236.41,828.22],[2238.89,829.25],[2241.36,828.22],[2242.38,825.75],[2241.36,823.28],[2238.89,822.26],[2236.41,823.28],[2235.39,825.75]],[[2245.93,809.08],[2248.85,802.7]],[[2246.3,809.7],[2254.09,805.66]],[[2246.8,810.49],[2255.92,810.49]]]},"f511AFD3":{"angle":0,"fx":2207.25,"fy":37.125,"mirror":false,"x":2201.248,"y":31.602,"kind":"prefWallWC","w":36,"d":54,"paths":[[[2213.56,32.53],[2212.87,30.87],[2212.64,29.1]],[[2189.86,29.1],[2189.62,30.87],[2188.94,32.53]],[[2201.25,68.75],[2198.36,68.37],[2195.67,67.25]],[[2195.67,67.25],[2192.78,65.12],[2190.4,62.43]],[[2190.4,62.43],[2188.5,59.2],[2187.14,55.71]],[[2187.14,55.71],[2186.22,51.47],[2185.91,47.15]],[[2190.02,47.15],[2190.9,42.78],[2193.31,39.21],[2196.88,36.8],[2201.25,35.92],[2205.62,36.8],[2209.19,39.21],[2211.6,42.78],[2212.48,47.15]],[[2191.08,54.55],[2190.28,50.89],[2190.02,47.15]],[[2212.09,62.43],[2209.71,65.12],[2206.82,67.25]],[[2206.82,67.25],[2204.14,68.37],[2201.25,68.75]],[[2215.5,35.92],[2213.56,32.53]],[[2196.93,47.15],[2196.97,46.97],[2197.1,46.84]],[[2197.1,46.84],[2197.63,46.57],[2198.19,46.39]],[[2198.19,46.39],[2198.83,46.25],[2199.47,46.16]],[[2199.47,46.16],[2200.36,46.09],[2201.25,46.07]],[[2201.25,46.07],[2202.14,46.09],[2203.03,46.16]],[[2203.03,46.16],[2203.67,46.25],[2204.3,46.39]],[[2204.3,46.39],[2204.87,46.57],[2205.39,46.84]],[[2205.39,46.84],[2205.52,46.97],[2205.57,47.15]],[[2215.5,35.92],[2216.27,41.52],[2216.58,47.15]],[[2197.74,63.7],[2195.55,62.09],[2193.75,60.05]],[[2201.25,64.65],[2199.43,64.41],[2197.74,63.7]],[[2199.46,53.9],[2201.25,53.9]],[[2199.46,53.9],[2198.6,53.57],[2198.17,52.74]],[[2204.32,52.74],[2203.9,53.57],[2203.03,53.9]],[[2203.03,53.9],[2201.25,53.9]],[[2215.35,55.71],[2214.0,59.2],[2212.09,62.43]],[[2193.75,60.05],[2192.19,57.41],[2191.08,54.55]],[[2197.55,46.61],[2198.17,52.74]],[[2204.95,46.61],[2204.32,52.74]],[[2212.48,47.15],[2212.21,50.89],[2211.42,54.55]],[[2211.42,54.55],[2210.31,57.41],[2208.75,60.05]],[[2208.75,60.05],[2206.95,62.09],[2204.75,63.7]],[[2204.75,63.7],[2203.06,64.41],[2201.25,64.65]],[[2216.58,47.15],[2216.27,51.47],[2215.35,55.71]],[[2187.0,35.92],[2188.94,32.53]],[[2185.91,47.15],[2186.22,41.52],[2187.0,35.92]],[[2213.13,23.22],[2189.37,23.22]],[[2213.13,10.0],[2189.37,10.0]],[[2213.13,22.53],[2189.37,22.53]],[[2212.26,24.43],[2190.23,24.43]],[[2191.96,25.99],[2190.22,25.52],[2188.96,24.24]],[[2216.58,19.76],[2215.57,22.21],[2213.13,23.22]],[[2216.58,19.07],[2215.57,21.52],[2213.13,22.53]],[[2216.58,20.11],[2216.58,13.46]],[[2216.58,20.11],[2215.32,23.17],[2212.26,24.43]],[[2213.13,10.0],[2215.57,11.01],[2216.58,13.46]],[[2210.54,25.99],[2191.96,25.99]],[[2213.54,24.24],[2212.27,25.52],[2210.54,25.99]],[[2212.64,25.27],[2212.64,29.1]],[[2185.91,20.11],[2185.91,13.46]],[[2190.23,24.43],[2187.18,23.17],[2185.91,20.11]],[[2189.86,25.27],[2189.86,29.1]],[[2189.37,23.22],[2186.92,22.21],[2185.91,19.76]],[[2185.91,13.46],[2186.92,11.01],[2189.37,10.0]],[[2189.37,22.53],[2186.92,21.52],[2185.91,19.07]],[[2223.76,15.53],[2223.86,15.26],[2224.01,15.01]],[[2224.01,15.01],[2224.32,15.01]],[[2224.14,17.3],[2224.01,17.3]],[[2224.01,17.3],[2223.86,17.05],[2223.76,16.78]],[[2226.09,15.01],[2226.23,15.26],[2226.33,15.53]],[[2226.09,15.01],[2225.77,15.01]],[[2226.34,16.78],[2226.77,16.64],[2227.22,16.75]],[[2226.34,16.78],[2226.34,16.16]],[[2226.34,16.16],[2226.34,15.53]],[[2227.22,15.57],[2226.77,15.68],[2226.34,15.53]],[[2227.22,15.57],[2227.59,15.43],[2227.98,15.51],[2228.27,15.78],[2228.37,16.16]],[[2228.37,16.16],[2228.27,16.54],[2227.98,16.8],[2227.59,16.88],[2227.22,16.75]],[[2225.81,17.56],[2225.6,17.72],[2225.36,17.83]],[[2226.19,14.37],[2226.19,14.57]],[[2226.19,14.57],[2225.98,14.69]],[[2225.98,14.69],[2224.11,14.69]],[[2224.11,14.69],[2223.9,14.57]],[[2223.9,14.57],[2223.9,14.37]],[[2224.73,17.83],[2224.73,17.86]],[[2225.05,17.88],[2224.89,17.88],[2224.73,17.86]],[[2225.36,17.86],[2225.2,17.88],[2225.05,17.88]],[[2225.36,17.86],[2225.36,17.83]],[[2225.36,17.83],[2224.73,17.83]],[[2224.73,17.83],[2224.49,17.72],[2224.28,17.56]],[[2224.32,14.69],[2224.32,15.01]],[[2224.32,15.01],[2225.77,15.01]],[[2225.77,15.01],[2225.77,14.69]],[[2224.32,16.16],[2224.53,15.64],[2225.05,15.43],[2225.56,15.64],[2225.77,16.16]],[[2225.77,16.16],[2225.56,16.67],[2225.05,16.88],[2224.53,16.67],[2224.32,16.16]],[[2226.33,16.78],[2226.23,17.05],[2226.09,17.3]],[[2226.09,17.3],[2225.96,17.3]],[[2225.96,17.3],[2226.05,17.34],[2226.09,17.43],[2226.05,17.52],[2225.96,17.56]],[[2225.96,17.56],[2225.81,17.56]],[[2225.81,17.56],[2224.28,17.56]],[[2224.28,17.56],[2224.14,17.56]],[[2224.14,17.56],[2224.04,17.52],[2224.01,17.43],[2224.04,17.34],[2224.14,17.3]],[[2224.14,17.3],[2225.19,17.3]],[[2225.19,17.3],[2225.96,17.3]],[[2226.25,11.04],[2226.25,14.34]],[[2226.25,14.34],[2226.22,14.36],[2226.18,14.37]],[[2226.18,14.37],[2223.91,14.37]],[[2223.91,14.37],[2223.88,14.36],[2223.84,14.34]],[[2223.84,14.34],[2223.84,11.04]],[[2223.76,15.53],[2223.3,15.68],[2222.84,15.54]],[[2223.76,15.53],[2223.76,16.16]],[[2223.76,16.16],[2223.76,16.78]],[[2222.87,16.75],[2223.32,16.64],[2223.76,16.78]],[[2222.87,16.75],[2222.5,16.88],[2222.11,16.8],[2221.82,16.54],[2221.72,16.16]],[[2221.72,16.16],[2221.82,15.78],[2222.11,15.51],[2222.5,15.43],[2222.87,15.56]],[[2222.86,10.0],[2222.86,11.04]],[[2222.86,11.04],[2227.23,11.04]],[[2227.23,11.04],[2227.23,10.0]],[[2227.23,10.0],[2222.86,10.0]],[[2223.84,12.69],[2223.14,12.3],[2222.42,12.1],[2220.93,12.98],[2219.44,14.31],[2218.04,14.55],[2216.58,14.31]],[[2196.93,31.6],[2198.19,34.66],[2201.25,35.92],[2204.3,34.66],[2205.57,31.6],[2204.3,28.55],[2201.25,27.28],[2198.19,28.55],[2196.93,31.6]]]},"f511AFE0":{"angle":0,"fx":2162,"fy":194,"mirror":false,"x":2163.613,"y":198.252,"kind":"prefPedestal","w":45,"d":39,"paths":[[[2152.68,195.22],[2152.96,192.93],[2153.39,190.66]],[[2153.39,190.66],[2154.25,187.16],[2155.52,183.78]],[[2155.52,183.78],[2157.13,181.42],[2159.2,179.45]],[[2159.2,179.45],[2160.84,178.57],[2162.69,178.26]],[[2162.69,178.26],[2165.23,178.26]],[[2165.23,178.26],[2167.74,178.56],[2170.11,179.45]],[[2170.11,179.45],[2172.18,181.42],[2173.79,183.78]],[[2173.79,183.78],[2175.06,187.16],[2175.93,190.66]],[[2175.93,190.66],[2176.55,194.43],[2176.76,198.25]],[[2176.76,198.25],[2176.55,202.07],[2175.93,205.84]],[[2175.93,205.84],[2175.06,209.35],[2173.79,212.72]],[[2173.79,212.72],[2172.18,215.08],[2170.11,217.05]],[[2170.11,217.05],[2167.74,217.94],[2165.23,218.24]],[[2165.23,218.24],[2162.69,218.24]],[[2162.69,218.24],[2160.84,217.94],[2159.2,217.05]],[[2159.2,217.05],[2157.13,215.08],[2155.52,212.72]],[[2155.52,212.72],[2154.25,209.35],[2153.39,205.84]],[[2153.39,205.84],[2152.95,203.52],[2152.67,201.17]],[[2156.57,181.58],[2153.65,175.2]],[[2156.2,182.2],[2148.41,178.16]],[[2155.7,182.99],[2146.58,182.99]],[[2150.9,202.35],[2152.04,203.95],[2151.98,205.92],[2150.73,207.45],[2148.82,207.91],[2147.02,207.11],[2146.07,205.38],[2146.36,203.44],[2147.78,202.07]],[[2147.78,194.44],[2146.36,193.07],[2146.07,191.12],[2147.02,189.39],[2148.82,188.59],[2150.73,189.05],[2151.98,190.58],[2152.04,192.55],[2150.9,194.15]],[[2149.86,200.42],[2148.56,199.67],[2148.04,198.25],[2148.56,196.84],[2149.86,196.09]],[[2158.33,196.93],[2154.09,196.64],[2152.8,196.45],[2151.56,196.08],[2150.08,196.01],[2148.86,196.85],[2148.39,198.25],[2148.86,199.65],[2150.08,200.49],[2151.56,200.43],[2152.8,200.05],[2154.09,199.87],[2158.33,199.57],[2158.99,199.39],[2159.47,198.91],[2159.65,198.25],[2159.47,197.59],[2158.99,197.11],[2158.33,196.93]],[[2151.85,196.18],[2151.14,194.87],[2150.73,193.43],[2150.42,191.66],[2150.03,190.73],[2149.1,190.34],[2148.16,190.73],[2147.78,191.66],[2147.78,204.85],[2148.16,205.78],[2149.1,206.16],[2150.03,205.78],[2150.42,204.85],[2150.73,203.08],[2151.14,201.64],[2151.85,200.32]],[[2157.36,197.28],[2157.84,197.41],[2158.2,197.77],[2158.33,198.25],[2158.2,198.74],[2157.84,199.09],[2157.36,199.22],[2151.62,199.62],[2151.26,199.57],[2150.96,199.39],[2150.75,199.09],[2150.68,198.74],[2150.68,197.76],[2150.75,197.41],[2150.96,197.12],[2151.26,196.93],[2151.62,196.88],[2157.36,197.28]],[[2151.66,200.39],[2150.36,200.3],[2149.33,199.5],[2148.95,198.25],[2149.33,197.01],[2150.36,196.2],[2151.66,196.12]],[[2157.36,197.28],[2157.36,199.22]],[[2152.64,199.55],[2152.51,199.53],[2152.4,199.46],[2152.33,199.35],[2152.33,199.22]],[[2152.46,198.25],[2152.42,198.74],[2152.33,199.22]],[[2152.33,197.29],[2152.42,197.77],[2152.46,198.25]],[[2152.33,197.29],[2152.33,197.16],[2152.4,197.04],[2152.51,196.97],[2152.64,196.95]],[[2179.56,189.85],[2180.26,194.02],[2180.49,198.25]],[[2180.49,198.25],[2180.26,202.48],[2179.56,206.66]],[[2179.56,206.66],[2178.55,210.65],[2177.07,214.49]],[[2177.07,214.49],[2175.02,217.5],[2172.39,220.01]],[[2172.39,220.01],[2168.93,221.48],[2165.21,221.97]],[[2165.21,221.97],[2143.5,220.74]],[[2143.5,220.74],[2143.5,175.76]],[[2143.5,175.76],[2165.21,174.53]],[[2165.21,174.53],[2168.93,175.03],[2172.39,176.5]],[[2172.39,176.5],[2175.02,179.01],[2177.07,182.01]],[[2177.07,182.01],[2178.55,185.86],[2179.56,189.85]],[[2153.74,221.32],[2151.35,220.64],[2149.31,219.3],[2147.77,217.41],[2146.85,215.09]],[[2146.85,215.09],[2145.82,206.7],[2145.48,198.25]],[[2145.48,198.25],[2145.82,189.8],[2146.85,181.41]],[[2146.85,181.41],[2147.77,179.09],[2149.31,177.2],[2151.35,175.86],[2153.74,175.18]],[[2160.12,198.25],[2161.14,200.72],[2163.61,201.75],[2166.08,200.72],[2167.11,198.25],[2166.08,195.78],[2163.61,194.76],[2161.14,195.78],[2160.12,198.25]],[[2156.57,214.92],[2153.65,221.31]],[[2156.2,214.3],[2148.41,218.35]],[[2155.7,213.52],[2146.58,213.52]]]},"f511B3B8":{"angle":0,"fx":1229.75,"fy":839,"mirror":false,"x":1229.954,"y":817.65,"kind":"sink","w":50,"d":100,"paths":[[[1219.46,839.51],[1220.03,839.51]],[[1221.18,840.66],[1220.85,839.85],[1220.03,839.51]],[[1221.18,840.66],[1221.18,877.44]],[[1220.03,878.59],[1220.85,878.26],[1221.18,877.44]],[[1220.03,878.59],[1219.46,878.59]],[[1218.3,877.44],[1218.39,877.88],[1218.64,878.26],[1219.02,878.51],[1219.46,878.59]],[[1218.3,877.44],[1218.3,840.66]],[[1219.46,839.51],[1218.64,839.85],[1218.3,840.66]],[[1240.19,839.51],[1240.77,839.51]],[[1241.92,840.66],[1241.58,839.85],[1240.77,839.51]],[[1241.92,840.66],[1241.92,877.44]],[[1240.77,878.59],[1241.58,878.26],[1241.92,877.44]],[[1240.77,878.59],[1240.19,878.59]],[[1239.04,877.44],[1239.13,877.88],[1239.38,878.26],[1239.75,878.51],[1240.19,878.59]],[[1239.04,877.44],[1239.04,840.66]],[[1240.19,839.51],[1239.38,839.85],[1239.04,840.66]],[[1235.01,839.51],[1235.58,839.51]],[[1236.74,840.66],[1236.4,839.85],[1235.58,839.51]],[[1236.74,840.66],[1236.74,877.44]],[[1235.58,878.59],[1236.4,878.26],[1236.74,877.44]],[[1235.58,878.59],[1235.01,878.59]],[[1233.86,877.44],[1233.94,877.88],[1234.19,878.26],[1234.57,878.51],[1235.01,878.59]],[[1233.86,877.44],[1233.86,840.66]],[[1235.01,839.51],[1234.19,839.85],[1233.86,840.66]],[[1229.82,839.51],[1230.4,839.51]],[[1231.55,840.66],[1231.22,839.85],[1230.4,839.51]],[[1231.55,840.66],[1231.55,877.44]],[[1230.4,878.59],[1231.22,878.26],[1231.55,877.44]],[[1230.4,878.59],[1229.82,878.59]],[[1228.67,877.44],[1228.76,877.88],[1229.01,878.26],[1229.38,878.51],[1229.82,878.59]],[[1228.67,877.44],[1228.67,840.66]],[[1229.82,839.51],[1229.01,839.85],[1228.67,840.66]],[[1224.64,839.51],[1225.22,839.51]],[[1226.37,840.66],[1226.03,839.85],[1225.22,839.51]],[[1226.37,840.66],[1226.37,877.44]],[[1225.22,878.59],[1226.03,878.26],[1226.37,877.44]],[[1225.22,878.59],[1224.64,878.59]],[[1223.49,877.44],[1223.58,877.88],[1223.83,878.26],[1224.2,878.51],[1224.64,878.59]],[[1223.49,877.44],[1223.49,840.66]],[[1224.64,839.51],[1223.83,839.85],[1223.49,840.66]],[[1216.0,838.79],[1216.0,844.7]],[[1213.35,847.35],[1215.22,846.58],[1216.0,844.7]],[[1213.35,847.35],[1212.89,847.35]],[[1212.89,847.35],[1211.02,848.13],[1210.24,850.0]],[[1210.24,850.0],[1210.24,878.86]],[[1210.24,878.86],[1210.44,879.88],[1211.02,880.74],[1211.88,881.31],[1212.89,881.51]],[[1212.89,881.51],[1246.76,881.51]],[[1246.76,881.51],[1248.63,880.74],[1249.41,878.86]],[[1249.41,878.86],[1249.41,850.0]],[[1249.41,850.0],[1248.63,848.13],[1246.76,847.35]],[[1246.76,847.35],[1246.3,847.35]],[[1243.65,844.7],[1244.42,846.58],[1246.3,847.35]],[[1243.65,844.7],[1243.65,838.79]],[[1252.29,798.24],[1252.29,879.79]],[[1247.68,884.39],[1249.47,884.03],[1250.94,883.04],[1251.93,881.58],[1252.29,879.79]],[[1247.68,884.39],[1211.97,884.39]],[[1207.36,879.79],[1207.71,881.55],[1208.71,883.04],[1210.21,884.04],[1211.97,884.39]],[[1207.36,879.79],[1207.36,798.24]],[[1211.97,793.63],[1210.17,793.99],[1208.71,794.98],[1207.72,796.44],[1207.36,798.24]],[[1254.85,790.02],[1254.85,886.7],[1254.67,887.58],[1254.17,888.33],[1253.42,888.83],[1252.54,889.0],[1207.11,889.0],[1205.48,888.33],[1204.8,886.7],[1204.8,791.33],[1205.48,789.7],[1207.11,789.02],[1253.85,789.02],[1254.55,789.31],[1254.85,790.02]],[[1245.38,849.19],[1245.95,849.19]],[[1247.1,850.34],[1246.77,849.53],[1245.95,849.19]],[[1247.1,850.34],[1247.1,877.44]],[[1245.95,878.59],[1246.77,878.26],[1247.1,877.44]],[[1245.95,878.59],[1245.38,878.59]],[[1244.22,877.44],[1244.31,877.88],[1244.56,878.26],[1244.94,878.51],[1245.38,878.59]],[[1244.22,877.44],[1244.22,850.34]],[[1245.38,849.19],[1244.56,849.53],[1244.22,850.34]],[[1214.27,849.19],[1214.85,849.19]],[[1216.0,850.34],[1215.66,849.53],[1214.85,849.19]],[[1216.0,850.34],[1216.0,877.44]],[[1214.85,878.59],[1215.66,878.26],[1216.0,877.44]],[[1214.85,878.59],[1214.27,878.59]],[[1213.12,877.44],[1213.21,877.88],[1213.46,878.26],[1213.83,878.51],[1214.27,878.59]],[[1213.12,877.44],[1213.12,850.34]],[[1214.27,849.19],[1213.46,849.53],[1213.12,850.34]],[[1211.97,793.63],[1247.68,793.63]],[[1252.29,798.24],[1251.93,796.44],[1250.94,794.98],[1249.47,793.99],[1247.68,793.63]],[[1216.0,796.51],[1243.65,796.51]],[[1249.41,802.27],[1248.96,800.03],[1247.72,798.2],[1245.89,796.96],[1243.65,796.51]],[[1249.41,802.27],[1249.41,833.03]],[[1243.65,838.79],[1245.89,838.34],[1247.72,837.1],[1248.96,835.27],[1249.41,833.03]],[[1243.65,838.79],[1216.0,838.79]],[[1210.24,833.03],[1210.68,835.23],[1211.93,837.1],[1213.8,838.35],[1216.0,838.79]],[[1210.24,833.03],[1210.24,802.27]],[[1216.0,796.51],[1213.76,796.96],[1211.93,798.2],[1210.69,800.03],[1210.24,802.27]],[[1232.83,817.65],[1231.99,819.69],[1229.95,820.53],[1227.92,819.69],[1227.07,817.65],[1227.92,815.61],[1229.95,814.77],[1231.99,815.61],[1232.83,817.65]],[[1234.53,817.65],[1234.17,819.43],[1233.19,820.89],[1231.74,821.87],[1229.95,822.23],[1228.17,821.87],[1226.72,820.89],[1225.73,819.43],[1225.37,817.65],[1225.73,815.87],[1226.72,814.41],[1228.17,813.43],[1229.95,813.07],[1231.74,813.43],[1233.19,814.41],[1234.17,815.87],[1234.53,817.65]]]}};
const wpKinds={prefWallWC:'Asma klozet',wallwc:'Asma klozet',wc:'Ayaklı klozet',squat:'Alaturka WC',prefPedestal:'Lavabo',basin:'Lavabo',vanity:'Lavabo',sink:'Evye',sinkDouble:'Çift evye',shower:'Duş',bathDouble:'Çift lavabo',bath:'Küvet',tub:'Küvet',bathtub:'Küvet',washer:'Çamaşır mak.',dishwasher:'Bulaşık mak.',urinal:'Pisuar'};
const wpTypes={'Temiz su':'#0965bb','Atık su':'#994327','Temiz + atık':'#6c4c95','Sıcak su':'#c2243f'}, wpManual={'Temiz su girişi':'Temiz su','Atık su çıkışı':'Atık su','Rögar':'Atık su','Yer süzgeci':'Atık su','Duş gideri':'Atık su','Ara nokta':'Atık su','Sıcak su':'Sıcak su','Temiz su':'Temiz su','Atık su':'Atık su'};
const wpMethods=['Aday','Duvarda','Boru çıkışı','Kılıf','Cep','Tam geçiş','Dış hat'], wpDecisions=['Karar bekliyor','Normal döşeme / şap','Düşük döşeme','Yerel rezervasyon'];
let wpSel='',wpRoom='',wpTool='',wpTab='Noktalar',wpLink=null,wpTargets=[];
// Model coordinates in cm. Only the outlet offsets, choices and manual edits are stored.
// Review drawings never deduct concrete or represent an approved penetration.
let rvMoves=[],rvKey='',rvFree='',rvFirst=null,rvWidth=15,rvNext=false;
const rvTab='Boşluklar',rvActive=()=>mode==='water'&&wpTab===rvTab;
const rvKinds=new Set(['prefWallWC','wallwc','wc','squat','prefPedestal','basin','vanity','sink','sinkDouble','shower','bathDouble','urinal','bath','tub','bathtub']);
// A wall-connected appliance needs clearance but no automatic concrete opening.
const rvBody=k=>k==='washer'||rvKinds.has(k);
const rvDirections={auto:'Otomatik',left:'Sola',right:'Sağa',top:'Yukarı',bottom:'Aşağı'};
const rvRound=n=>+n.toFixed(4),rvFmt=n=>String(rvCm(n));
// Dimension labels carry their unit on the plan and in print. Numeric inputs stay editable.
const rvMeasure=n=>rvFmt(n)+' cm';
function rvReset(){rvPicked=null;cv.style.cursor='';rvKey=rvFree='';rvFirst=null;rvNext=false}
// A body's drain is local, even for defaults inferred from adjoining walls or CAD.
function rvShift(f,q){
 const next={...f,x:q.x,y:q.y,angle:q.angle??f.angle,paths:null};
 if((f.kind==='shower'&&f.bathPort?.nearCorner||wpCad(f))&&!Number.isFinite(f.bathPort?.dx)){
  const o=rvDefault(f);
  next.bathPort={...f.bathPort,dx:o.x,dy:o.y}
 }
 return next
}
function rvFixtures(){
 return (G.fixtures||[]).map(f=>{
  const delta=rvMoves.find(a=>a.id===f.id);
  return delta?rvShift(f,delta):f
 })
}
function rvAxes(f,x,y,inv=false){
 const a=(f.angle||0)*Math.PI/180,c=Math.cos(a),s=Math.sin(a),k=f.mirror?-1:1;
 if(inv)return {x:rvRound(k*(c*x+s*y)),y:rvRound(c*y-s*x)};
 return {x:rvRound(f.x+k*c*x-s*y),y:rvRound(f.y+k*s*x+c*y)}
}
function rvDefault(f){
 const o=f.bathPort;
 if(Number.isFinite(o?.dx)&&Number.isFinite(o?.dy))return {x:o.dx,y:o.dy};
 if(f.kind==='washer')return {x:f.w*.25,y:-f.d/2};
 const cad=wpCad(f);
 if(cad)return rvAxes(f,cad.x-f.x,cad.y-f.y,true);
 if(f.kind==='shower')return f.bathPort?.nearCorner?BathPorts.near(f):{x:f.w*.25,y:f.d*.25};
 if(f.kind==='prefPedestal')return {x:0,y:f.d*.07};
 if(['basin','vanity','sink'].includes(f.kind))return {x:0,y:f.d*.05};
 return {x:0,y:0}
}
function rvRect(a,b,en){
 const vert=a.x===b.x;
 return {x:Math.min(a.x,b.x)-(vert?en/2:0),y:Math.min(a.y,b.y)-(vert?0:en/2),w:vert?en:Math.abs(a.x-b.x),h:vert?Math.abs(a.y-b.y):en}
}
function rvCorners(r){return r.poly||[{x:r.x,y:r.y},{x:r.x+r.w,y:r.y},{x:r.x+r.w,y:r.y+r.h},{x:r.x,y:r.y+r.h}]}
function rvOverlap(a,b){if(a.poly||b.poly)return D.overlap(rvCorners(a),rvCorners(b))>.005;return Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)>.001&&Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y)>.001}
function rvContains(r,p){if(r.poly)return rvInside(p,r.poly);return p.x>=r.x-.0001&&p.x<=r.x+r.w+.0001&&p.y>=r.y-.0001&&p.y<=r.y+r.h+.0001}
function rvInside(p,poly){return D.inside(p,poly)||poly.some((a,i)=>{const b=poly[(i+1)%poly.length],q=D.projection(p,a,b);return Math.hypot(q.x-p.x,q.y-p.y)<.001})}
function rvExit(p,poly,dir){
 const hits=[];
 for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length];
  for(const axis of ['x','y']){
   const other=axis==='x'?'y':'x',delta=b[other]-a[other];
   if(!delta)continue;
   const t=(p[other]-a[other])/delta;if(t<0||t>1)continue;
   const d=a[axis]+(b[axis]-a[axis])*t-p[axis];
   if(Math.abs(d)<.00001)continue;
   const side=axis==='x'?(d<0?'left':'right'):(d<0?'top':'bottom');
   if(dir==='auto'||dir===side)hits.push({side,len:Math.abs(d),end:{...p,[axis]:p[axis]+d}})
  }
 }
 return hits.sort((a,b)=>a.len-b.len)[0]
}
function rvFoot(f){return rvCorners({x:-f.w/2,y:-f.d/2,w:f.w,h:f.d}).map(p=>rvAxes(f,p.x,p.y))}
// The usable room is bounded by the inside faces of the actual plan walls.
const rvCm=n=>Math.round(n+1e-8);
const rvGrid=(p,b=bounds)=>({x:rvRound(b.l+rvCm(p.x-b.l)),y:rvRound(b.b-rvCm(b.b-p.y))});
const rvArea=pts=>Math.abs(pts.reduce((s,p,i)=>{const q=pts[(i+1)%pts.length];return s+p.x*q.y-p.y*q.x},0))/2;
function rvContainsFoot(foot,poly){
 if(poly.length<3||foot.some(p=>!rvInside(p,poly)))return false;
 return D.overlap(foot,poly)>=rvArea(foot)-.005
}
function rvRoom(f,rooms){
 return rooms.filter(o=>!o.veranda&&D.inside(f,o.poly)).sort((a,b)=>rvArea(a.poly)-rvArea(b.poly))[0]
}
function rvWalls(partitions=false){
 return fdWalls().filter(w=>!w.ver&&(!partitions||!w.ext)).map(({a,b,k})=>{
  const d=Math.hypot(b.x-a.x,b.y-a.y);
  if(!d)return null;
  const x=(a.y-b.y)*k/(2*d),y=(b.x-a.x)*k/(2*d);
  return [{x:a.x+x,y:a.y+y},{x:b.x+x,y:b.y+y},{x:b.x-x,y:b.y-y},{x:a.x-x,y:a.y-y}]
 }).filter(Boolean)
}
function rvConstraint(f,rooms,poly,fixtures,home){
 const room=f.kind!=='washer'&&home&&rvRoom(home,rooms),walls=rvWalls();
 const others=fixtures.filter(v=>v.id!==f.id&&rvBody(v.kind)).map(rvFoot);
 return p=>{
  const v={...f,...p},foot=rvFoot(v);
  if(home&&['sink','sinkDouble'].includes(v.kind)&&G.counters?.length){
   try{CounterFit.validate(G,{...G,fixtures:fixtures.map(a=>a.id===v.id?v:a)})}
   catch(e){return e.message}
  }
  if(poly&&!rvContainsFoot(foot,poly))return 'Ürün beton sınırını aşıyor.';
  const zone=room||rvRoom(v,rooms);
  if(rooms.length&&(!zone||!rvContainsFoot(foot,zone.poly)))return 'Ürün oda sınırını aşıyor.';
  if(walls.some(w=>D.overlap(foot,w)>.005))return 'Ürün duvarın iç yüzünü geçemez.';
  if(others.some(q=>D.overlap(foot,q)>.01))return 'Başka bir vitrifiye ile çakışıyor.';
  return ''
 }
}
function rvAllowFixture(f){
 if(!rvBody(f?.kind))return true;
 const error=rvConstraint(f,wpRooms({rooms:[]}),null,G.fixtures||[],null)(f);
 if(error)Studio.toast(error,true);
 return !error
}
function rvValidate(f,p){
 return rvConstraint(f,serviceModel.rooms,basePoly,rvFixtures(),f)(p)
}
// Approach the first obstruction, then slide along a free axis. Do not teleport across partitions.
function rvLimit(row,raw){
 const f=row.f;
 if(!f)return rvGrid(raw);
 const grid=p=>({x:rvRound(f.x+rvCm(p.x-f.x)),y:rvRound(f.y+rvCm(p.y-f.y))});
 const target=grid(raw);
 if(row.device){
  // Snap against an inside face, but allow a valid drop in another room.
  const b=rvRoom(target,serviceModel.rooms),foot=extents(rvFoot(f));
  if(b){
   for(const axis of ['x','y']){
    const side=axis==='x'?'y':'x',half=(axis==='x'?foot.r-foot.l:foot.b-foot.t)/2;
    let best=4;
    for(const [i,u] of b.poly.entries()){
     const v=b.poly[(i+1)%b.poly.length];
     if(Math.abs(u[axis]-v[axis])>.01||target[side]<Math.min(u[side],v[side])||target[side]>Math.max(u[side],v[side]))continue;
     const value=u[axis]+(target[axis]<u[axis]?-half:half);
     if(Math.abs(value-target[axis])<best){best=Math.abs(value-target[axis]);target[axis]=value}
    }
   }
  }
  if(!rvValidate(f,target))return target;
  // Accept a drop up against a wall even if the pointer has overshot it.
  const room=b||rvRoom(f,serviceModel.rooms);
  if(room){
   const src=rvRoom(f,serviceModel.rooms)===room?f:target;
   const faces={...rvWallFaces(src,'x',room,fdWalls().filter(w=>!w.ver)),...rvWallFaces(src,'y',room,fdWalls().filter(w=>!w.ver))};
   const next={...target};
   for(const d of ['left','right','top','bottom']){
    if(faces[d]==null)continue;
    const ax=d==='left'||d==='right'?'x':'y',limit=faces[d]-(foot[d[0]]-f[ax]);
    if((target[ax]-limit)*rvDirSign(d)>0)next[ax]=rvRound(limit);
   }
   if(Math.hypot(next.x-target.x,next.y-target.y)<Math.max(f.w,f.d)&&!rvValidate(f,next))return next
  }
  // At a blocked drop use the same last valid position as the other fittings.
 }
 const blocked=rvConstraint(f,serviceModel.rooms,basePoly,rvFixtures(),f);
 let last={x:f.x,y:f.y};
 if(blocked(last))return blocked(target)?last:target;
 const advance=(a,b)=>{
  const dx=b.x-a.x,dy=b.y-a.y,len=Math.max(Math.abs(dx),Math.abs(dy));
  if(len<.00001)return a;
  const n=Math.max(1,Math.min(160,Math.ceil(len/4)));
  let good=a;
  for(let i=1;i<=n;i++){
   const q=grid({x:a.x+dx*i/n,y:a.y+dy*i/n});
   if(!blocked(q)){good=q;continue}
   let lo=(i-1)/n,hi=i/n;
   for(let j=0;j<10;j++){
    const t=(lo+hi)/2,v=grid({x:a.x+dx*t,y:a.y+dy*t});
    if(blocked(v))hi=t;else{lo=t;good=v}
   }
   return good
  }
  return good
 };
 last=advance(last,target);
 if(last.x!==target.x)last=advance(last,{...last,x:target.x});
 if(last.y!==target.y)last=advance(last,{...last,y:target.y});
 return last
}
// Drain locations stay tied to the product. A washbasin branches into its own room's shower run.
function rvConnect(rows,rooms,poly,custom){
 const active=rows.filter(r=>r.f&&!r.skip&&!r.fixed);
 const basins=['prefPedestal','basin','vanity','bathDouble'];
 const showers=active.filter(q=>q.f.kind==='shower');
 const groups=new Map();
 for(const b of active.filter(q=>basins.includes(q.f.kind))){
  const room=rvRoom(b.f,rooms);
  if(!room)continue;
  const candidates=showers.filter(q=>rvRoom(q.f,rooms)===room);
  const dist=q=>Math.hypot(b.p.x-q.p.x,b.p.y-q.p.y);
  const s=candidates.sort((a,c)=>dist(a)-dist(c))[0];
  if(!s)continue;
  if(!groups.has(s))groups.set(s,[s]);
  groups.get(s).push(b)
 }
 for(const [shower,group] of groups){
  const setting=group.map(o=>custom.find(v=>v.id===o.f.id&&v.kind===o.f.kind)).filter(Boolean);
  const dir=setting.find(v=>v.dir&&v.dir!=='auto')?.dir||'auto';
  const en=setting.find(v=>v.en)?.en??shower.en;
  const depth=setting.find(v=>v.depth!=null)?.depth??null;
  const sideList=dir==='auto'?['right','left','top','bottom']:[dir];
  let best;
  for(const side of sideList){
   const axis=side==='right'||side==='left'?'x':'y',other=axis==='x'?'y':'x',sign=side==='right'||side==='bottom'?1:-1;
   const start={...shower.p,[axis]:sign*Math.min(...group.map(q=>sign*q.p[axis]))};
   const hit=rvExit(start,poly,side);
   if(!hit||group.some(r=>sign*(hit.end[axis]-r.p[axis])<0))continue;
   const legs=[],pts=group.map(r=>{
    const junction={...r.p,[other]:start[other]};
    const off=Math.abs(junction[other]-r.p[other]);
    if(off>en/2){
     const lip={...junction,[other]:junction[other]+Math.sign(junction[other]-r.p[other])*en/2};
     legs.push({p:r.p,end:junction,len:off,box:rvRect(r.p,lip,en)})
    }
    return {p:r.p,code:r.code,key:r.key,offset:off,reach:Math.abs(hit.end[axis]-r.p[axis]),label:r.label}
   });
   const trunk=rvRect(start,hit.end,en),inside=rvContainsFoot(rvCorners(trunk),poly);
   const room=rvRoom(shower.f,rooms);
   const branchOK=legs.every(v=>rvContainsFoot(rvCorners(v.box),poly)&&rvInside(v.end,room.poly));
   const overlap=rows.some(z=>!z.skip&&!group.includes(z)&&[trunk,...legs.map(l=>l.box)].some(w=>rvOverlap(z.box,w)));
   const cost=hit.len+legs.reduce((v,l)=>v+l.len,0)+(inside?0:1e5)+(branchOK?0:1e6)+(overlap?1e4:0);
   if(!best||cost<best.cost)best={cost,side,start,end:hit.end,len:hit.len,box:trunk,legs,pts,branchOK}
  }
  if(!best){
   for(const q of group){q.warn.push('Ortak çıkış bulunamadı. Yönü değiştirin.');q.len=0;q.unrouted=true}
   continue
  }
  const {start,end,len,box,legs,pts,side}=best;
  const network={key:shower.key,codes:group.map(q=>q.code).join(' + '),start,end,len,box,legs,pts,side,en};
  for(const r of group){
   Object.assign(r,{network,dir,side,en,depth,end,len,box});
   if(!best.branchOK)r.warn.push('Kol sınırını kontrol edin');
   if(setting.some(v=>v.depth!=null&&v.depth!==depth||v.en!=null&&v.en!==en))r.warn.push('Farklı kol ölçüleri var. Ortak ölçüyü doğrulayın')
  }
 }
}
// Room identity is the plan's stable id. Rebuild all paths from current fixture drains,
// never from the last drawing or from which edge happens to be closest to the sink.
const rvBathMode={base:'Mevcut',one:'Tek çıkış',pair:'Yan yana'};
const rvToilet=r=>['prefWallWC','wallwc','wc','squat'].includes(r.f?.kind);
const rvWash=r=>['shower','bath','tub','bathtub','basin','vanity','prefPedestal','bathDouble'].includes(r.f?.kind);
const rvKitchen=r=>['sink','sinkDouble'].includes(r.f?.kind);
function rvBathrooms(rows,rooms,cfg){
 const map=new Map();
 for(const r of rows){
  if(!rvToilet(r)&&!rvWash(r))continue;
  const room=rvRoom(r.f,rooms);
  if(!room||room.id==null)continue;
  if(!map.has(room.id))map.set(room.id,{room,rows:[]});
  map.get(room.id).rows.push(r)
 }
 return [...map.values()].sort((a,b)=>a.room.y-b.room.y||a.room.x-b.room.x).map(({room,rows},i)=>{
  const pref=Array.isArray(cfg?.baths)&&cfg.baths.find(x=>x?.id===room.id);
  const mode=Object.hasOwn(rvBathMode,pref?.mode)?pref.mode:'base';
  const gap=Number.isInteger(pref?.gap)&&pref.gap>=1&&pref.gap<=40?pref.gap:10;
  const name='Banyo '+(i+1),title=room.name&&room.name!==name&&room.name!=='Banyo'?name+' · '+room.name:name;
  const active=rows.filter(r=>!r.skip&&!r.fixed);
  const wc=active.filter(rvToilet),wash=active.filter(rvWash).sort((a,b)=>Number(b.f.kind==='shower')-Number(a.f.kind==='shower'));
  const info={id:room.id,name,title,mode,gap,dir:Object.hasOwn(rvDirections,pref?.dir)?pref.dir:null,canPair:!!(wc.length&&wash.length),count:active.length};
  rows.forEach(r=>r.bath=info);
  return {info,rows,room,wc,wash}
 })
}
// Use the WC mouth as the datum. All branches are rectangular in plan cm. A shared
// concrete opening makes no assumptions about pipe fittings, invert levels or slope.
function rvCloseBath(group,pts,cross,t,leadWidth,half){
 return group.length>1&&rvToilet(group[0])&&leadWidth>=half&&group.filter(rvToilet).length===1&&
  pts.every(p=>Math.abs(p.p[cross]-t)<=2*(leadWidth+half)+.001)
}
// Use the same cut for choosing an outside edge and for every interactive
// update. A side arm stops at its drain, even right next to the inside wall.
// Intersect each drain's allowed centre range with the clear room faces.
// A single slab cut has the same two edges from the mouth to the last drain.
function rvBandCenter(pts,cross,half,faces){
 const a=pts.map(p=>p.p[cross]);
 const lo=Math.max(...a)-half,hi=Math.min(...a)+half;
 const l=Math.max(lo,(faces[cross==='x'?'left':'top']??-Infinity)+half);
 const h=Math.min(hi,(faces[cross==='x'?'right':'bottom']??Infinity)-half);
 if(l>h+.0001)return null;
 const preferred=a[0]>=lo&&a[0]<=hi?a[0]:(lo+hi)/2;
 return Math.max(l,Math.min(h,wpRound(preferred)))
}
function rvBand(pts,cross,c,e,h,loc,rect){
 const last=Math.max(...pts.map(p=>p.reach)),legs=[];let extent=last;
 for(const pt of pts){
  const u=pt.p[cross],v=pt.reach,w=pt===pts[0]?e:h;
  const over=Math.abs(u-c)-e;
  if(over<=.0001)continue;
  // Leave the continuous strip untouched. Only the part outside it is a return.
  const lip=c+Math.sign(u-c)*e;extent=Math.max(extent,v+w);
  legs.push({p:pt.p,end:loc(v,lip),len:over,box:rect(v-w,v+w,Math.min(u,lip),Math.max(u,lip)),along:false,members:[pt.key]})
 }
 return {mouth:rect(0,extent,c-e,c+e),legs,extent}
}
function rvSpine(pts,cross,t,c,leadWidth,half,loc,rect,via){
 const lead=pts[0],wcDepth=lead.reach,last=Math.max(...pts.map(p=>p.reach)),jog=Math.abs(t-c)>.001;
 const legs=[],add=(a,b,box,along)=>legs.push({p:a,end:b,len:Math.hypot(a.x-b.x,a.y-b.y),box,along});
 const trunk=jog?via+leadWidth:wcDepth,mouth=rect(0,trunk,t-leadWidth,t+leadWidth);
 if(jog){
  add(loc(via,t),loc(via,c),rect(via-leadWidth,via+leadWidth,Math.min(t,c)-leadWidth,Math.max(t,c)+leadWidth),false);
  add(loc(via,c),loc(wcDepth,c),rect(via-leadWidth,wcDepth,c-leadWidth,c+leadWidth),true);
  legs.at(-1).members=pts.filter(p=>p.reach<=wcDepth+.001).map(p=>p.key)
 }
 if(last>wcDepth+.001){
  add(loc(wcDepth,c),loc(last,c),rect(wcDepth,last,c-half,c+half),true);
  legs.at(-1).members=pts.filter(p=>p.reach>wcDepth+.001).map(p=>p.key)
 }
 let extent=last;
 for(const pt of pts){
  const u=pt.p[cross],v=pt.reach,w=pt===lead?leadWidth:half;
  if(rvContains(mouth,pt.p)||legs.some(l=>rvContains(l.box,pt.p)))continue;
  const lip=v<=wcDepth?leadWidth:half;
  add(pt.p,loc(v,c),rect(v-w,v+w,Math.min(u,c-lip),Math.max(u,c+lip)),false);
  extent=Math.max(extent,v+w)
 }
 return {mouth,legs,extent}
}
function rvRouteBaths(baths,rows,poly,posts,cfg){
 if(!baths.some(b=>b.info.mode!=='base'))return;
 const eps=.001,partitions=rvWalls(true);
 const meets=(a,b)=>a.x<=b.x+b.w+eps&&b.x<=a.x+a.w+eps&&a.y<=b.y+b.h+eps&&b.y<=a.y+a.h+eps;
 for(const bath of baths){
  const {wc,wash,info,room}=bath,group=wc.concat(wash),pair=info.mode==='pair';
  if(info.mode==='base')continue;
  const reject=why=>{
   info.issue=why+' Mevcut düzen gösteriliyor.';
   for(const r of bath.rows)r.warn.unshift(info.name+' · '+info.issue)
  };
  if(pair&&!info.canPair&&bath.rows.some(q=>q.wcBack)){info.mode='base';continue}
  if(pair&&!info.canPair){reject('Yan yana için klozet ve duş veya lavabo gerekiyor.');continue}
  if(group.length<2){if(!group.length)reject('Otomatik gider yok.');continue}
  const leader=group[0],dir=info.dir||leader.dir;
  const others=rvRuns(rows.filter(r=>!group.includes(r))).flatMap(rvBoxes);
  const supports=posts.map(q=>{
   const w=q.flange?q.flange.widthMm/10:q.w,h=q.flange?q.flange.depthMm/10:q.d;
   return {x:q.x-w/2,y:q.y-h/2,w,h}
  });
  const candidates=[];
  for(const side of dir==='auto'?['right','left','top','bottom']:[dir]){
   const axis=['right','left'].includes(side)?'x':'y',cross=axis==='x'?'y':'x';
   const sign=['right','bottom'].includes(side)?1:-1;
   const hit=rvExit(leader.p,poly,side);if(!hit)continue;
   const edge=hit.end[axis],center=leader.p[cross];
   const reach=r=>sign*(edge-r.p[axis]);
   const local=(d,t)=>({[axis]:edge-sign*d,[cross]:t});
   const rect=(d1,d2,t1,t2)=>{
    const a=local(d1,t1),b=local(d2,t2);
    return {x:Math.min(a.x,b.x),y:Math.min(a.y,b.y),w:Math.abs(a.x-b.x),h:Math.abs(a.y-b.y)}
   };
   const greyWidth=wash[0]?.en||leader.en;
   const toward=pair?Math.sign(wash[0].p[cross]-center)||1:0;
   const direction=pair&&Math.abs(wash[0].p[cross]-center)<eps?[toward,-toward]:[toward];
   for(const flip of direction){
    function route(members,t,en,branchEn,role){
     const lead=members[0],startAt=lead.p[cross]===t;
     const branches=startAt?members.slice(1):members;
     const e=en/2,h=branchEn/2,min=Math.min(...members.map(reach));
     if(min<=eps||branches.length&&min<=2*h+eps)return null;
     // Keep the return inside the first drain, leave a single unobstructed mouth.
     const roomEdge=rvExit(lead.p,room.poly,side);
     if(!roomEdge)return null;
     const cover=Math.abs(roomEdge.end[axis]-edge);
     const inset=Math.min(min-h,Math.max(cover+h+eps,min*.75));
     const pts=members.map(r=>({key:r.key,code:r.code,p:r.p,label:r.label,offset:Math.abs(r.p[cross]-t),reach:reach(r)}));
     const trunk=startAt?reach(lead):inset+h;
     const id=JSON.stringify([room.id,info.mode,pts.map(p=>p.key).sort()]);
     const previous=Array.isArray(cfg.tracks)&&cfg.tracks.find(q=>q.id===id&&q.side===side);
     const real=members.map((r,i)=>{
      const p=rvAxes(r.f,r.dx,r.dy);
      return {...pts[i],p,reach:sign*(edge-p[axis])}
     });
     // A moved drain retains an old perpendicular datum. Test today's row
     // as well, without replacing hand-positioned return bends on import.
     const eligible=!pair&&!previous?.head&&!previous?.turn;
     let compact=eligible&&rvCloseBath(members,pts,cross,t,e,h),flat=false;
     if(eligible&&(!previous?.run||previous.full)&&(compact||rvCloseBath(members,real,cross,real[0].p[cross],e,h))){
      const far=real.reduce((a,b)=>a.reach>b.reach?a:b);
      const faces=rvWallFaces(far.p,cross,room,fdWalls().filter(w=>!w.ver));
      const pos=previous?.run,c=pos?faces[pos.dir]-rvDirSign(pos.dir)*(e+pos.gap):rvBandCenter(real,cross,e,faces);
      if(Number.isFinite(c)&&real.every(p=>p.reach>eps)){
       t=c;compact=true;flat=true;
       real.forEach((p,i)=>pts[i]={...p,offset:Math.abs(p.p[cross]-c)})
      }else if(pos)return null
     }
     const straight=flat?rvBand(pts,cross,t,e,h,local,rect):compact&&rvSpine(pts,cross,t,t,e,h,local,rect);
     const legs=straight?.legs||[],end=local(0,t),box=straight?.mouth||rect(0,trunk,t-e,t+e);
     const add=(a,b,box,along)=>legs.push({p:a,end:b,len:Math.hypot(b.x-a.x,b.y-a.y),box,along});
     if(!compact&&branches.length){
      const offsets=[t,...branches.map(r=>r.p[cross])],low=Math.min(...offsets),high=Math.max(...offsets);
      if(high-low>eps)add(local(inset,low),local(inset,high),rect(inset-h,inset+h,low-(low<t?h:0),high+(high>t?h:0)),false);
      for(const r of branches){
       const u=r.p[cross];
       add(r.p,local(inset,u),rect(inset-h,reach(r),u-h,u+h),true)
      }
     }
     const len=straight?.extent??Math.max(trunk,...pts.map(p=>p.reach));
     const network={key:lead.key,codes:members.map(r=>r.code).join(' + '),start:local(len,t),end,len,box,legs,pts,side,en,branchEn,
      title:info.name+' · '+role,bend:!compact&&legs.some(l=>!l.along)?inset:null,bath:true,compact,flat};
     const boxes=[box,...legs.map(l=>l.box)];
     if(boxes.some(b=>!rvContainsFoot(rvCorners(b),poly)||others.some(o=>meets(o,b))||supports.some(o=>meets(o,b))))return null;
     // Verify the real edge, including re-entrant corners. The centreline alone is insufficient.
     for(const offset of [-e+eps,0,e-eps]){
      const x=rvExit(local(flat?len:trunk,t+offset),poly,side);
      if(!x||Math.abs(x.end[axis]-edge)>eps)return null
     }
     // Only the final straight mouth can cross the room's external wall.
     // Interior branches and the return remain within this room, even at an L-shaped corner.
     if(legs.some(l=>!rvContainsFoot(rvCorners(l.box),room.poly)))return null;
     if(partitions.some(w=>boxes.some(b=>D.overlap(rvCorners(b),w)>.005)))return null;
     if(flat&&(rvHasIsland(boxes)||rvWalls().some(w=>legs.some(l=>D.overlap(rvCorners(l.box),w)>.005))))return null;
     return {network,members,boxes}
    }
    const runs=pair?[route(wc,center,leader.en,leader.en,'Klozet'),
     route(wash,center+flip*(leader.en/2+info.gap+greyWidth/2),greyWidth,greyWidth,wash.length===1?wash[0].label:'Duş / lavabo')]:
     [route(group,center,leader.en,greyWidth,'Tek çıkış')];
    if(runs.some(r=>!r)||pair&&runs[0].boxes.some(a=>runs[1].boxes.some(b=>meets(a,b))))continue;
    const check=rvSetout(poly,runs.map(({network:n,members})=>({...members[0],network:n,box:n.box,end:n.end,side,len:n.len,en:n.en,unrouted:false})));
    if(check.items.length!==runs.length||check.items.some(a=>!a.normal||a.hit.e!==check.items[0].hit.e))continue;
    candidates.push({runs,cost:hit.len+Math.max(...group.map(reach))*.001})
   }
  }
  const best=candidates.sort((a,b)=>a.cost-b.cost)[0];
  if(!best){reject('Uygun geçiş bulunamadı. Yönü ve aralığı kontrol edin.');continue}
  for(const {network,members} of best.runs){
   const {side,end,len,box,en}=network;
   const agreed=members.every(r=>(r.depth??null)===(members[0].depth??null));
   const depth=agreed?members[0].depth:null;
   for(const r of members){
    if(!agreed)r.warn.push('Kol derinlikleri farklı. Ortak derinliği kontrol edin');
    Object.assign(r,{network,side,end,len,box,en,dir,depth,unrouted:false})
   }
  }
 }
}
function rvRuns(rows){
 return rows.filter(r=>!r.skip&&!r.unrouted&&(!r.network||r.key===r.network.key)).map(r=>r.network?{...r,p:r.network.start,label:r.network.title||'Duş + lavabo',warn:[...new Set(rows.filter(q=>q.network===r.network).flatMap(q=>q.warn))]}:r)
}
const rvBoxes=r=>r.network?[r.box,...r.network.legs.map(q=>q.box)]:[r.box];
const rvDrains=r=>r.network?r.network.pts:[{key:r.key,code:r.code,p:r.p,reach:r.len,offset:0,label:r.label}];

// Trace the outside of a union of axis-aligned cuts without drawing seams at its junctions.
function rvRim(r){
 const ring=r.network?.ring;
 if(ring)return ring.map((p,i)=>{const q=ring[(i+1)%ring.length];return [p.x,p.y,q.x,q.y]});
 const boxes=rvBoxes(r),xs=[...new Set(boxes.flatMap(q=>[q.x,q.x+q.w]))].sort((a,b)=>a-b);
 const ys=[...new Set(boxes.flatMap(q=>[q.y,q.y+q.h]))].sort((a,b)=>a-b);
 const lines=[];
 const filled=(i,j)=>i>=0&&j>=0&&i+1<xs.length&&j+1<ys.length&&boxes.some(q=>rvContains(q,{x:(xs[i]+xs[i+1])/2,y:(ys[j]+ys[j+1])/2}));
 for(let i=0;i+1<xs.length;i++)for(let j=0;j+1<ys.length;j++){
  if(!filled(i,j))continue;
  const x=xs[i],y=ys[j],u=xs[i+1],v=ys[j+1];
  if(!filled(i-1,j))lines.push([x,y,x,v]);
  if(!filled(i+1,j))lines.push([u,y,u,v]);
  if(!filled(i,j-1))lines.push([x,y,u,y]);
  if(!filled(i,j+1))lines.push([x,v,u,v])
 }
 return lines
}
// Route adjustments belong to a group of real drains and a room. Dimensions
// are clear distances to the inside wall face, never screen or drain offsets.
// A branch must not wrap back onto itself, leaving an isolated island inside
// the opening. Test the complement on the exact strip edges, not a pixel grid.
function rvHasIsland(boxes){
 if(boxes.length<4)return false;
 const cuts=(axis,len)=>[...new Set(boxes.flatMap(b=>[b[axis],b[axis]+b[len]]))].sort((a,b)=>a-b);
 const xs=cuts('x','w'),ys=cuts('y','h'),w=xs.length-1,h=ys.length-1,open=new Set(),outside=[];
 for(let i=0;i<w;i++)for(let j=0;j<h;j++){
  const p={x:(xs[i]+xs[i+1])/2,y:(ys[j]+ys[j+1])/2};
  if(boxes.some(b=>rvContains(b,p)))continue;
  const k=j*w+i;open.add(k);
  if(!i||!j||i===w-1||j===h-1)outside.push(k)
 }
 while(outside.length){
  const k=outside.pop();if(!open.delete(k))continue;
  if(k%w)outside.push(k-1);
  if(k%w!==w-1)outside.push(k+1);
  outside.push(k-w,k+w)
 }
 return open.size>0
}
let rvPicked=null;
const rvFaceNames={left:'Sol',right:'Sağ',top:'Üst',bottom:'Alt'};
const rvOtherAxis=a=>a==='x'?'y':'x';
const rvDirSign=d=>d==='left'||d==='top'?-1:1;
const rvRouteId=(r,room)=>JSON.stringify([room.id,r.bath?.mode||'base',rvDrains(r).map(q=>q.key).sort()]);
function rvWallFaces(mid,axis,room,walls){
 const result={},cross=rvOtherAxis(axis);
 for(const dir of axis==='x'?['left','right']:['top','bottom']){
  const hit=rvExit(mid,room.poly,dir);
  if(!hit)continue;
  const wall=walls.find(({a,b})=>Math.abs(a[axis]-b[axis])<.001&&Math.abs(a[axis]-hit.end[axis])<.001&&
   mid[cross]>=Math.min(a[cross],b[cross])-.001&&mid[cross]<=Math.max(a[cross],b[cross])+.001);
  if(wall)result[dir]=hit.end[axis]-rvDirSign(dir)*wall.k/2
 }
 return result
}
function rvHandle(part,axis,c,low,high,half,room,walls,setting){
 const cross=rvOtherAxis(axis),mid={[cross]:(low+high)/2,[axis]:c};
 const faces=rvWallFaces(mid,axis,room,walls);
 const distance=dir=>(faces[dir]-c)*rvDirSign(dir)-half;
 const dir=setting?.dir||Object.keys(faces).sort((a,b)=>distance(a)-distance(b))[0];
 if(!dir||faces[dir]==null)return null;
 return {part,axis,c,lo:low,hi:high,half,faces,dir,gap:Math.max(0,rvCm(distance(dir))),set:!!setting}
}
// In diagonal mode the mouth projects from the real shower drain, not
// from the old orthogonal datum. Return to the stored datum in square mode.
function rvSlant({r,auto,pts,room,walls,allFaces,partitions,other,posts,poly,loc,half,floor,axis,cross}){
 const [a,b]=pts,A=a.p,B=b.p,t=A[cross],opening=rvExit(A,poly,r.side);
 if(!opening||Math.abs(opening.end[axis]-r.end[axis])>.001)return;
 const entry=opening.end,lip=floor-half;
 const vector=(p,q)=>{const dx=q.x-p.x,dy=q.y-p.y,len=Math.hypot(dx,dy);return {x:dx/len,y:dy/len,len}};
 const u=vector(entry,A),v=vector(A,B);
 if(!(v.len>.001&&u.len>.001&&a.reach>=floor-.001&&b.reach>lip))return;
 const dot=u.x*v.x+u.y*v.y;
 if(dot<-.95)return;
 const shift=(p,n,s)=>({x:p.x+s*half*n.x,y:p.y+s*half*n.y});
 const bevel={x:-(u.y+v.y)/(1+dot),y:(u.x+v.x)/(1+dot)};
 const normal={x:-v.y,y:v.x},sign=cross==='x'?-u.y:u.x;
 const plus=shift(A,bevel,1),minus=shift(A,bevel,-1);
 const P=loc(0,t+sign*half),Q=loc(0,t-sign*half);
 if([plus,minus].some(p=>(p[axis]-entry[axis])*u[axis]<lip-.001))return;
 // Where a terminal drain is close to a wall, trim only the end cap.
 let body=[plus,shift(B,normal,1),shift(B,normal,-1),minus];
 for(const ax of ['x','y']){
  for(const [dir,face] of Object.entries(rvWallFaces(B,ax,room,walls))){
   const side=rvDirSign(dir),newLoop=[];
   if([plus,minus].some(p=>(p[ax]-face)*side>.001))continue;
   body.forEach((p,i)=>{
    const q=body[(i+1)%body.length],a=(p[ax]-face)*side,b=(q[ax]-face)*side;
    if(a<=0)newLoop.push(p);
    if(a*b<0)newLoop.push({x:p.x+(q.x-p.x)*a/(a-b),y:p.y+(q.y-p.y)*a/(a-b)})
   });
   body=newLoop
  }
 }
 const connector=[P,plus,minus,Q];
 const advance=(p,q,u)=>(q.x-p.x)*u.x+(q.y-p.y)*u.y;
 if(body.length<3||advance(P,plus,u)<.001||advance(Q,minus,u)<.001||advance(plus,B,v)<.001||advance(minus,B,v)<.001)return;
 const shape=poly=>{const d=extents(poly);return {x:d.l,y:d.t,w:d.r-d.l,h:d.b-d.t,poly}};
 const mouth=shape(connector),strip=shape(body),boxes=[mouth,strip];
 if(!rvContainsFoot(body,room.poly)||allFaces.some(w=>D.overlap(body,w)>.005)||
    partitions.some(w=>D.overlap(connector,w)>.005)||D.overlap(connector,body)>.005||
    boxes.some(box=>!rvContainsFoot(rvCorners(box),poly)||other.some(z=>rvOverlap(box,z)))||
    pts.some(pt=>!boxes.some(box=>rvContains(box,pt.p))))return;
 for(const p of posts){
  const w=p.flange?p.flange.widthMm/10:p.w,h=p.flange?p.flange.depthMm/10:p.d;
  if(boxes.some(box=>rvOverlap(box,{x:p.x-w/2,y:p.y-h/2,w,h})))return
 }
 const ring=[P,...body,Q],len=Math.max(a.reach,b.reach);
 return {handles:[],network:{...auto,diagonal:true,ring,slantLength:v.len,editedLine:true,wallOffsets:[],bend:null,
  title:'Duş + lavabo · çapraz',box:mouth,pts:pts.map(p=>({...p,offset:Math.abs(t-p.p[cross])})),len,start:loc(len,t),end:entry,
  legs:[{p:A,end:B,len:v.len,box:strip}]}};
}
function rvTrackLayout(rows,cfg,rooms,poly,posts){
 if(!rooms.length||!rows.length)return;
 const walls=fdWalls().filter(w=>!w.ver),allFaces=rvWalls(),partitions=rvWalls(true);
 const saved=Array.isArray(cfg.tracks)?cfg.tracks:[];
 for(const r of rows){
  if(!r.f||r.fixed||r.skip||!r.len||r.unrouted||r.network&&r.network.key!==r.key||r.bath?.issue)continue;
  const room=rvRoom(r.f,rooms);if(!room)continue;
  const key=rvRouteId(r,room),auto=r.network,original=rvDrains(r);
  const group=auto?rows.filter(q=>q.network===auto):[r];
  const entry=saved.find(q=>q.id===key&&q.side===r.side);
  const axis=['left','right'].includes(r.side)?'x':'y',cross=rvOtherAxis(axis);
  const dir=rvDirSign(r.side),edge=r.end[axis],t=r.end[cross],half=(auto?.branchEn||r.en)/2;
  const loc=(d,u)=>({[axis]:edge-dir*d,[cross]:u});
  const rect=(a,b,c,d)=>{const p=loc(a,c),q=loc(b,d);return {x:Math.min(p.x,q.x),y:Math.min(p.y,q.y),w:Math.abs(q.x-p.x),h:Math.abs(q.y-p.y)}};
  const pts=original.map(q=>{
   const item=group.find(i=>i.key===q.key),p=rvAxes(item.f,item.dx,item.dy);
   return {...q,p,reach:dir*(edge-p[axis]),offset:Math.abs(t-p[cross])}
  });
  const shifted=pts.some((p,i)=>Math.hypot(p.p.x-original[i].p.x,p.p.y-original[i].p.y)>.0001);
  // The WC in a combined run has its own grip and width.
  const anchored=auto?.bath&&pts.length>1&&rvToilet(r)&&(auto.flat||Math.abs(original[0].p[cross]-t)<.001);
  const branches=anchored?pts.slice(1):pts;
  const far=branches.reduce((p,q)=>p.reach>=q.reach?p:q);
  const farD=far.reach,minD=Math.min(...branches.map(q=>q.reach));
  const outer=rvWallFaces(far.p,axis,room,walls)[r.side];
  if(outer==null||farD<.001)continue;
  const floor=(edge-outer)*dir+half;
  const elbow=Math.max(floor,auto?.bend??Math.min(minD-half,farD*.35));
  const baseLine=auto?.bath||pts.length===1?far.p[cross]:t;
  const desc={key,side:r.side,handles:[],adjusted:false};
  const handle=(part,ax,c,a,b,pref)=>rvHandle(part,ax,c,Math.min(a,b),Math.max(a,b),half,room,walls,pref);
  const place=(h,s)=>s&&h&&h.faces[s.dir]!=null?h.faces[s.dir]-rvDirSign(s.dir)*(half+s.gap):null;
  function geometry(setting){
   const main=setting?.run,turn=setting?.turn,head=setting?.head;
   const lead=pts[0],leadWidth=r.en/2;
   if(auto?.flat){
    const last=loc(auto.len,t)[axis];
    const grip=rvHandle('run',cross,t,Math.min(last,outer),Math.max(last,outer),leadWidth,room,walls,main);
    if(!grip)return null;
    const gap=(grip.faces[grip.dir]-t)*rvDirSign(grip.dir)-leadWidth;
    if(gap<-.001||main&&Math.abs(gap-main.gap)>.001)return null;
    grip.gap=Math.max(0,wpRound(gap));
    return {handles:[grip],network:{...auto,editedLine:!!main,wallOffsets:[{dir:grip.dir,gap:grip.gap}]}}
   }
   if(setting?.diagonal&&auto&&!auto.bath&&pts.length===2){
    const other=rvRuns(rows.filter(q=>!group.includes(q))).flatMap(rvBoxes);
    return rvSlant({r,auto,pts,room,walls,allFaces,partitions,other,posts,poly,loc,rect,half,t,floor,axis,cross})
   }
    // Nearby drains along the same wall share a single spine. Run the WC
    // width to its drain, the wash width beyond it and use short side arms.
    // Keep older independent head/turn edits on the general routing path.
    if(!auto&&r.pan&&shifted&&!setting){
     const s=rvSpine(pts,cross,t,t,leadWidth,half,loc,rect);
     const grip=handle('run',cross,t,outer,lead.p[axis]);
     const short=finish(s.mouth,s.legs,[grip].filter(Boolean),s.extent,null);
     if(short)return short
    }
    const compact=anchored&&r.bath.mode==='one'&&!head&&!turn&&rvCloseBath([r,...group.filter(q=>q!==r)],original,cross,t,leadWidth,half);
    if(compact){
     const wcDepth=lead.reach,last=Math.max(farD,wcDepth);
     const makeGrip=(c,lip)=>rvHandle('run',cross,c,Math.min(lip,loc(last,c)[axis]),Math.max(lip,loc(last,c)[axis]),leadWidth,room,walls,main);
     const fixed=makeGrip(t,outer),c=main?fixed?.faces[main.dir]-rvDirSign(main.dir)*(leadWidth+main.gap):t;
     if(!Number.isFinite(c))return null;
     const jog=Math.abs(t-c)>.001,via=(edge-outer)*dir+leadWidth;
     const grip=makeGrip(c,jog?loc(via,c)[axis]:outer);
     if(!grip||main&&grip.gap!==main.gap||jog&&wcDepth<via+leadWidth-.001)return null;
     const {mouth,legs,extent}=rvSpine(pts,cross,t,c,leadWidth,half,loc,rect,via);
     const compactRun=finish(mouth,legs,[grip],extent,jog?via:null);
     if(compactRun){compactRun.network.bendWidth=2*leadWidth;return compactRun}
     if(main)return null
    }
   function wcHandle(c,pivot){
    return rvHandle('head',cross,c,Math.min(pivot,lead.p[axis]),Math.max(pivot,lead.p[axis]),leadWidth,room,walls,head)
   }
   const wc=anchored&&wcHandle(lead.p[cross],edge-dir*elbow);
   const wcLine=head?wc?.faces[head.dir]-rvDirSign(head.dir)*(leadWidth+head.gap):lead.p[cross];
   if(!Number.isFinite(wcLine))return null;
   const autoRun=handle('run',cross,baseLine,far.p[axis],edge-dir*elbow,main);
   const y=main?place(autoRun,main):baseLine;
   if(!Number.isFinite(y))return null;
   const levels=main||auto&&!auto.bath?[y]:branches.map(p=>p.p[cross]);
   if(anchored)levels.push(wcLine);
   const bottom=Math.max(t,...levels),top=Math.min(t,...levels);
   const autoTurn=handle('turn',axis,edge-dir*elbow,top,bottom,turn);
   const pivot=turn?place(autoTurn,turn):edge-dir*elbow;
   if(!Number.isFinite(pivot))return null;
   const d=(edge-pivot)*dir;
   const visible=branches.filter(p=>main||Math.abs(p.p[cross]-y)<=half).map(p=>p.p[axis]);
   const limit=bottom-top<.001?outer:pivot;
   const run=handle('run',cross,y,Math.min(limit,...visible),Math.max(limit,...visible),main);
   const spine=bottom-top>.001?handle('turn',axis,pivot,top,bottom,turn):null;
   const headGrip=anchored&&wcHandle(wcLine,pivot);
   const handles=[run,spine,headGrip].filter(Boolean);
   if(!setting&&!shifted)return {handles};
   if(main&&(!run||run.gap!==main.gap)||turn&&spine&&spine.gap!==turn.gap||head&&(!headGrip||headGrip.gap!==head.gap))return null;
   if(d<floor-.001||d+half>farD+.001&&(turn||pts.length>1))return null;
   const legs=[],add=(a,b,box,along)=>{if(box.w>.0001&&box.h>.0001)legs.push({p:a,end:b,len:Math.hypot(a.x-b.x,a.y-b.y),box,along})};
   const straight=pts.length===1&&bottom-top<.001&&Math.abs(y-lead.p[cross])<.001;
   const trunk=straight?lead.reach:Math.max(anchored&&Math.abs(wcLine-t)<.001?lead.reach:0,d+half);
   const mouth=rect(0,trunk,t-r.en/2,t+r.en/2);
   if(anchored&&Math.abs(wcLine-t)>.001){
    const v=lead.reach,old=lead.p[cross],h=leadWidth;
    add(lead.p,loc(d,wcLine),rect(Math.min(d-half,v),Math.max(d+half,v+(Math.abs(wcLine-old)>h?h:0)),wcLine-h,wcLine+h),true);
    if(Math.abs(wcLine-old)>h)add(lead.p,loc(v,wcLine),rect(v-h,v+h,Math.min(old,wcLine),Math.max(old,wcLine)),false)
   }
   // The transverse turn and the mouth are already part of the drain path.
   // In the common shower/basin run, span the row once, then connect only
   // drains outside its footprint. All distances are in the outlet's local axes.
   const bent=bottom-top>.001;
   if(bent&&auto&&!auto.bath){
    const eps=.0001,near=(u,v)=>Math.abs(u-v)<=half+eps;
    let lo=top,hi=bottom,inlet=trunk,tail=farD;
    const returns=[],served=[];
    const span=u=>{lo=Math.min(lo,u);hi=Math.max(hi,u)};
    for(const pt of branches){
     const x=pt.p[cross],v=pt.reach;
     // A drain on the turn uses that same strip, even when it is a few
     // millimetres off the centreline. Extend its end, never its thickness.
     if(near(v,d)){
      if(x<lo-half-eps)lo=x+half;else if(x>hi+half+eps)hi=x-half;
      continue
     }
     if(near(x,t)&&v<=trunk+eps)continue;
     if(v>d&&near(x,y)){served.push(pt.key);continue}
     if(pt!==far&&near(x,t)){inlet=Math.max(inlet,v);continue}
     // A return within one width of the turn would draw two parallel
     // overlapping cuts. Use a perpendicular stub into the turn instead.
     if(Math.abs(v-d)<2*half-eps){
      const adjacent=v<d?t:y;
      if(Math.abs(x-adjacent)<2*half-eps)return null;
      span(x);
      returns.push([pt,x,true]);
      continue
     }
     const join=v<d?t:y;
     if(join===y){tail=Math.max(tail,v+half);served.push(pt.key)}
     returns.push([pt,join,false])
    }
    Object.assign(mouth,rect(0,inlet,t-half,t+half));
    add(loc(d,lo),loc(d,hi),rect(d-half,d+half,lo-half,hi+half),false);
    add(loc(farD,y),loc(d,y),rect(d-half,tail,y-half,y+half),true);
    legs.at(-1).members=served;
    for(const [pt,x,stub] of returns){
     const v=pt.reach,u=pt.p[cross];
     if(stub)add(pt.p,loc(d,x),rect(Math.min(v,d-half),Math.max(v,d+half),x-half,x+half),true);
     else add(pt.p,loc(v,x),rect(v-half,v+half,Math.min(u,x),Math.max(u,x)),false)
    }
    if(spine){spine.lo=lo;spine.hi=hi}
   }else{
    if(bent)add(loc(d,top),loc(d,bottom),rect(d-half,d+half,top-(top<t?half:0),bottom+(bottom>t?half:0)),false);
    for(const p of straight?[]:branches){
     if(rvContains(mouth,p.p)||legs.some(l=>!l.along&&rvContains(l.box,p.p)))continue;
     const old=p.p[cross],u=main||auto&&!auto.bath?y:old,v=p.reach;
     const reach=v+(Math.abs(old-u)>half?half:0);
     add(loc(v,u),loc(d,u),rect(Math.min(d-half,v),Math.max(d+half,reach),u-half,u+half),true);
      if(Math.abs(old-u)>half)add(p.p,loc(v,u),rect(v-half,v+half,Math.min(old,u),Math.max(old,u)),false)
     }
    }
   return finish(mouth,legs,handles,Math.max(trunk,...pts.map(q=>q.reach)),bent?d:null)
  }
  function finish(mouth,legs,handles,len,bend){
   const boxes=[mouth,...legs.map(l=>l.box)];
   const hit=(b,w)=>rvOverlap(b,w)||!w.poly&&Math.min(b.x+b.w,w.x+w.w)>=Math.max(b.x,w.x)-.0001&&Math.min(b.y+b.h,w.y+w.h)>=Math.max(b.y,w.y)-.0001;
   if(legs.some(l=>!rvContainsFoot(rvCorners(l.box),room.poly)||allFaces.some(w=>D.overlap(rvCorners(l.box),w)>.005)))return null;
   if(partitions.some(w=>D.overlap(rvCorners(mouth),w)>.005))return null;
   const other=rvRuns(rows.filter(q=>!group.includes(q))).flatMap(rvBoxes);
   for(const p of posts){
    const w=p.flange?p.flange.widthMm/10:p.w,h=p.flange?p.flange.depthMm/10:p.d;
    other.push({x:p.x-w/2,y:p.y-h/2,w,h})
   }
   if(boxes.some(b=>!rvContainsFoot(rvCorners(b),poly)||other.some(v=>hit(b,v))))return null;
   if(pts.some(pt=>!boxes.some(b=>rvContains(b,pt.p)))||rvHasIsland(boxes))return null;
   const network={...auto,key:r.key,codes:auto?.codes||r.code,start:loc(len,t),end:r.end,
    box:mouth,side:r.side,en:r.en,branchEn:2*half,legs,pts:pts.map(p=>({...p,offset:Math.abs(t-p.p[cross])})),len,bend,
    title:auto?.title||(auto?'Duş + lavabo':r.label),editedLine:true,
    wallOffsets:handles.filter(h=>h.set).map(h=>({dir:h.dir,gap:h.gap}))};
   return {handles,network}
  }
  let shape=geometry(entry);
  if(!shape){
   if(shifted)return false;
   shape=geometry(null);
   if(!shape)shape={handles:[]};
   desc.issue='Hat konumu uygun değil. Otomatik güzergâh gösteriliyor.';
   group.forEach(q=>q.warn.unshift(desc.issue))
  }
  desc.handles=shape.handles;desc.adjusted=!!entry;
  for(const q of group){
   q.route=desc;
   if(shape.network)Object.assign(q,{network:shape.network,end:shape.network.end,box:shape.network.box,len:shape.network.len,p:pts.find(p=>p.key===q.key).p})
  }
 }
}
// The rear of a floor-standing pan is local -depth. Measure to the
// inside face only if a real wall exists, including any gap behind the pan.
function rvPanRef(f,rooms){
 const rot=((f.angle||0)%360+360)%360;
 const dir=['top','right','bottom','left'][rot/90],axis=rot%180?'x':'y';
 const room=dir&&rvRoom(f,rooms);
 const face=room?rvWallFaces(f,axis,room,fdWalls().filter(w=>!w.ver))[dir]:null;
 const gap=face==null?null:rvRound((face-f[axis])*rvDirSign(dir)-f.d/2);
 const backed=gap!=null&&gap>=-.001,extra=backed?Math.max(0,gap):0;
 return {side:BathPorts.name(f,'left'),extra,backed,
  label:backed?'Arka duvardan':'Arka kenardan',
  from:o=>[rvRound(f.w/2+o.x),rvRound(extra+f.d/2+o.y)],
  at:(a,b)=>({x:rvRound(a-f.w/2),y:rvRound(b-extra-f.d/2)})}
}
function rvPanText(r){
 if(r.wcBack)return 'Arkadan · '+(r.wcHeight==null?'Yükseklik girin':'Bitmiş zeminden '+numTR(r.wcHeight)+' cm');
 return 'Alttan · '+r.pan.label+' '+numTR(r.pan.from({x:r.dx,y:r.dy})[1])+' cm'
}
function rvPanDelta(r,a,b){
 if(!Number.isFinite(a)||a<0||a>r.f.w)throw Error('Yanal ölçüyü klozet eni içinde girin.');
 if(r.wcBack)return {wcLateral:rvRound(a-r.f.w/2)};
 const p=r.pan.at(a,b);
 if(!Number.isFinite(b)||Math.abs(p.y)>r.f.d/2+.0001)throw Error('Gider klozet içinde kalmalı. Arka boşluğu kontrol edin.');
 const result=rvDrainDraft(r,p);
 if(!result)throw Error(rvPanBlocked(r));
 return result.offset
}
function rvPanBlocked(r){
 return r.bath?.canPair&&r.bath.mode!=='one'?'Ayrı kanallar burada çakışabilir. Önce Tek çıkış seçin, sonra gideri taşıyın.':'Gider sığmıyor. Ürün sınırını ve kanal yönünü kontrol edin.'
}
function rvModel(fixtures,data,poly,posts,rooms=[]){
 const rows=[],cfg=data.reservations||{},custom=cfg.linked||[];
 for(const f of fixtures){
  if(!rvKinds.has(f.kind))continue;
  const key='f:'+f.id,user=custom.find(v=>v.id===f.id&&v.kind===f.kind)||{};
  const fixed=data.points.find(p=>p.source===f.id&&(p.method!=='Aday'||/Elle/.test(p.origin||'')));
  const pan=f.kind==='wc'?rvPanRef(f,rooms):null;
  const wcBack=!!pan&&!fixed&&user.wcOutlet==='back';
  const wcHeight=Number.isFinite(user.wcHeight)&&user.wcHeight>0?user.wcHeight:null;
  const off=rvDefault(f),dx=wcBack?Math.max(-f.w/2,Math.min(f.w/2,user.wcLateral??user.dx??off.x)):user.dx??off.x,dy=wcBack?-f.d/2:user.dy??off.y;
  const base=!wcBack&&!fixed&&!user.hide&&user.datum;
  const p=base?rvAxes(f,base.x,base.y):rvAxes(f,dx,dy),en=user.en??(/wc|squat/i.test(f.kind)?20:15),dir=user.dir||'auto';
  const warn=[],exit=rvExit(p,poly,dir),skip=wcBack||(user.hide??!!fixed);
  const foot=rvFoot(f);
  if(fixtures.some(q=>q.id!==f.id&&rvBody(q.kind)&&D.overlap(foot,rvFoot(q))>.01))warn.push('Vitrifiye çakışması');
  if(['sink','sinkDouble'].includes(f.kind)&&G.counters?.length&&CounterCut.difference(foot,G.counters.map(c=>c.points)).area>.05)warn.push('Evye tezgâh dışında');
  if(rooms.length&&(!rvRoom(f,rooms)||!rvContainsFoot(foot,rvRoom(f,rooms).poly)||rvWalls().some(w=>D.overlap(foot,w)>.005)))warn.push('Ürün duvar veya oda sınırında. İçeri taşıyın');
  if(foot.some(v=>!rvInside(v,poly)))warn.push('Ürün beton sınırını aşıyor');
  if(!rvInside(p,poly))warn.push('Gider beton dışında');
  if(!exit)warn.push('Çıkış kenarını seçin');
  const end=exit?.end||p;
  const row={key,f,label:wpKinds[f.kind],dx,dy,dir,en,p,end,warn,pan,wcBack,wcHeight,skip,fixed:!!fixed,side:exit?.side,depth:user.depth,len:exit?.len||0,box:rvRect(p,end,en),edited:!!user.id};
  if(wcBack){
   if(wcHeight==null)warn.push('Bitmiş zeminden gider yüksekliğini girin.');
   if(!pan.backed||pan.extra>.1)warn.push('Klozet arkasındaki duvar bağlantısını kontrol edin.')
  }
  if(fixed)warn.push('Mevcut tesisat noktası korunuyor');
  if(['prefWallWC','wallwc'].includes(f.kind))warn.push('Duvar çıkışını teyit edin');
  if(['bathDouble','sinkDouble'].includes(f.kind))warn.push('Ortak gideri teyit edin');
  rows.push(row)
 }
 for(const v of cfg.manual||[]){
  const p={x:v.x,y:v.y},end={x:v.x+(v.dir==='right'?v.len:v.dir==='left'?-v.len:0),y:v.y+(v.dir==='bottom'?v.len:v.dir==='top'?-v.len:0)};
  rows.push({...v,key:'m:'+v.id,side:v.dir,p,end,manual:true,box:rvRect(p,end,v.en),label:'Elle çizim',warn:[]})
 }
 const codes=cfg.codes||[],used=new Set(codes.map(q=>q.n));
 let serial=1;
 rows.forEach(r=>{
  let n=codes.find(q=>q.key===r.key)?.n;
  if(!n){while(used.has(serial))serial++;n=serial++;used.add(n)}
  r.code='B'+String(n).padStart(2,'0');
 });
 rvConnect(rows,rooms,poly,custom);
 const baths=rvBathrooms(rows,rooms,cfg);
 rvRouteBaths(baths,rows,poly,posts,cfg);
 const ok=rvTrackLayout(rows,cfg,rooms,poly,posts);
 const stale=rows.filter(q=>q.f&&!q.skip&&!q.fixed&&Math.hypot(q.p.x-rvAxes(q.f,q.dx,q.dy).x,q.p.y-rvAxes(q.f,q.dx,q.dy).y)>.001);
 if(ok===false||stale.length){
  const ids=stale.map(q=>q.f.id);
  const linked=custom.map(q=>ids.includes(q.id)?{...q,datum:null}:q);
  if(linked.some((q,i)=>q!==custom[i]&&custom[i].datum)){
   const fresh=rvModel(fixtures,{...data,reservations:{...cfg,linked}},poly,posts,rooms);
   for(const q of fresh)if(ids.includes(q.f?.id)){
    q.warn.unshift('Önceki çıkışa bağlanamıyor. Otomatik konumu kontrol edin.');
    if(q.route)q.route.issue=q.warn[0]
   }
   return fresh
  }
 }
 rows.forEach(r=>{
  if(r.skip||!r.len)return;
  for(const rect of rvBoxes(r)){
  if(rvCorners(rect).some(p=>!rvInside(p,poly))||poly.some(p=>p.x>rect.x+.001&&p.x<rect.x+rect.w-.001&&p.y>rect.y+.001&&p.y<rect.y+rect.h-.001))r.warn.push('Sınır geçişini kontrol edin');
  if(posts.some(q=>{const w=q.flange?q.flange.widthMm/10:q.w,h=q.flange?q.flange.depthMm/10:q.d;return rvOverlap(rect,{x:q.x-w/2,y:q.y-h/2,w,h})}))r.warn.push('Direk / flanş kesişimi');
  if(r.depth>=draft.height)r.warn.push('Derinlik beton yüksekliğine ulaşıyor');
  if(r.depth&&data.detail?.slab&&r.depth*10>=data.detail.slab)r.warn.push('Döşeme kalınlığını kontrol edin');
  if(rows.some(a=>a!==r&&!a.skip&&(!r.network||a.network!==r.network)&&rvBoxes(a).some(box=>rvOverlap(box,rect))))r.warn.push('Ayrı hatlar kesişiyor. Çıkış yönünü kontrol edin')
  }
  r.warn=[...new Set(r.warn)]
 });
 return rows
}
function rvChoices(m,fixtures=m.fixtures){
 const devices=fixtures.filter(f=>f.kind==='washer').map((f,i)=>{
  const drain=m.points.find(p=>p.source===f.id),water=m.points.find(p=>p.source===feedId(f));
  return {key:'machine:'+f.id,f,device:true,label:'Çamaşır makinesi',code:'ÇM'+(i+1),skip:true,p:drain||f,drain,water,
   warn:[BathPorts.issue(f),...[water,drain].filter(p=>p&&(!/Aday/.test(p.method)||/Elle/.test(p.origin))).map(p=>(p===water?'Su girişi':'Gider')+' ('+p.id+') sabit. Makineden ayrı kalır.')].filter(Boolean)};
 });
 return m.reservations.concat(devices);
}
function rvCurrent(){return serviceModel&&rvChoices(serviceModel).find(r=>r.key===rvKey)}
function fixtureDrain(f,data=G.building?.active>0?null:G.foundation?.plumbing){
 const fixed=data?.points?.find(p=>p.source===f.id&&(p.method!=='Aday'||/Elle/.test(p.origin||'')));
 if(fixed)return {...rvAxes(f,fixed.x-f.x,fixed.y-f.y,true),fixed:true};
 const user=data?.reservations?.linked?.find(a=>a.id===f.id&&a.kind===f.kind),base=rvDefault(f);
 if(f.kind==='wc'&&user?.wcOutlet==='back')return {x:Math.max(-f.w/2,Math.min(f.w/2,user.wcLateral??user.dx??base.x)),y:-f.d/2,wcBack:true,wcHeight:Number.isFinite(user.wcHeight)?user.wcHeight:null,fixed:true};
 return {x:user?.dx??base.x,y:user?.dy??base.y};
}
// Keep manual coordinates, pipe links and notes when a fitting changes in place.
function syncFitting(f,prior){
 const data=G.building?.active>0?null:G.foundation?.plumbing;
 if(!data)return;
 const point=data.points.find(p=>p.source===f.id);
 if(point?.label===wpKinds[prior.kind])point.label=wpKinds[f.kind];
 const owned=data.points.filter(p=>p.source===f.id||feed(f)&&p.source===feedId(f));
 if(!owned.length)return;
 const o=fixtureDrain(f,data);
 rvAlign({points:owned},[{f,p:rvAxes(f,o.x,o.y),fixed:o.fixed}],[f]);
}
function saveDrain(f,o){
 const d=G.building?.active>0?null:G.foundation?.plumbing;
 if(fixtureDrain(f,d).fixed)throw Error('Elle sabitlenen bağlantıyı su tesisatı ekranından düzenleyin.');
 const link=d?.reservations?.linked?.find(v=>v.id===f.id&&v.kind===f.kind);
 if(link){
  link.dx=o.x;link.dy=o.y;delete link.datum;
  if(Number.isFinite(f.bathPort?.dx))Object.assign(f.bathPort,{dx:o.x,dy:o.y});
 }else f.bathPort={...f.bathPort,dx:o.x,dy:o.y};
}
const feed=f=>f.kind==='shower'||f.kind==='washer';
const hotMixer=p=>p.system==='Temiz su'&&G.fixtures?.some(f=>f.kind==='shower'&&p.source===feedId(f));
const feedId=f=>'water:'+f.id;
const feedStamp=f=>JSON.stringify([wpStamp(f),f.bathPort?.side,f.bathPort?.axis]);
const wpSource=(list,p)=>list.find(f=>f.id===p.source)||list.find(f=>feed(f)&&feedId(f)===p.source);
function rvAlign(data,rows,all=rvFixtures()){
 for(const p of data.points){
  if(!p.source||p.method!=='Aday'||/Elle/.test(p.origin||''))continue;
  const owner=wpSource(all,p);
  if(owner&&feedId(owner)===p.source){
   const info=BathPorts.connection(owner);
   Object.assign(p,info.pos,{stamp:feedStamp(owner),origin:info.title});
   if(/^(Duş bataryası|Makine su girişi)/.test(p.label))p.label=info.title;
   continue;
  }
  if(owner?.kind==='washer'||owner?.kind==='dishwasher'){
   const o=fixtureDrain(owner,data);
   Object.assign(p,rvAxes(owner,o.x,o.y),{stamp:wpStamp(owner),origin:'Makine · gider önerisi'});
   continue;
  }
  const row=rows.find(r=>r.f?.id===p.source);
  if(row&&!row.fixed)Object.assign(p,row.p,{stamp:wpStamp(row.f),origin:'Ürün · gider önerisi'})
 }
}
function rvNumber(data,rows){
 if(!rows.length)return;
 const cfg=data.reservations??={},codes=cfg.codes??=[];
 for(const r of rows)if(!codes.some(q=>q.key===r.key))codes.push({key:r.key,n:+r.code.slice(1)})
}
function rvCommit(next){
 for(const m of rvMoves){
  const f=G.fixtures.find(a=>a.id===m.id);
  if(!f||f.locked)throw Error('Kat planındaki ürün kilidini veya kaydını kontrol edin.');
  const issue=rvConstraint(f,wpRooms(wpData()),next?D.boundary(next):null,rvFixtures(),f)(m);
  if(issue)throw Error(issue);
  const moved=rvShift(f,m);
  if(moved.bathPort)f.bathPort=moved.bathPort;
  f.x=m.x;f.y=m.y;if(m.angle!=null)f.angle=m.angle
 }
 if(next?.plumbing){
  const rows=rvModel(G.fixtures||[],next.plumbing,D.boundary(next),posts,wpRooms(next.plumbing));
  rvAlign(next.plumbing,rows);rvNumber(next.plumbing,rows)
 }
}
function rvManualBox(v){
 const end={x:v.x+(v.dir==='right'?v.len:v.dir==='left'?-v.len:0),y:v.y+(v.dir==='bottom'?v.len:v.dir==='top'?-v.len:0)};
 return rvRect(v,end,v.en)
}
function rvIntersects(v){return D.overlap(rvCorners(rvManualBox(v)),basePoly)>.0001}
function rvSave(row,values,reset=false,pos=null){
 if(row.manual&&!reset&&!rvIntersects({...row,...values})){fdNotice('Boşluk betonla kesişmeli.');return false}
 return wpEdit(d=>{
  if(pos)rvMoves=rvMoves.filter(m=>m.id!==row.f.id).concat(pos);
  const cfg=d.reservations??={};
  if(row.manual){
   const entry=cfg.manual.find(a=>a.id===row.id);
   if(reset)cfg.manual=cfg.manual.filter(a=>a.id!==row.id);
   else Object.assign(entry,values)
  }else{
   const ref=values.mouthRef;
   delete values.mouthRef;
   const pref=row.bath?.mode!=='base'&&cfg.baths?.find(b=>b.id===row.bath?.id);
   if(pref&&(reset||Object.hasOwn(values,'dir'))){
    pref.dir=reset?null:values.dir;
    delete values.dir
   }
   // Opening width belongs to the WC, lateral branch width to the wash group.
   // The user's previous width must survive switching profiles.
   const shared=row.network?.bath&&row.bath.mode==='one';
   if(shared){
    const rows=serviceModel.reservations.filter(q=>q.network===row.network);
    const anchor=rows.find(q=>q.key===row.network.key);
    const list=cfg.linked??=[];
    for(const item of rows){
     const widthKey=rvToilet(anchor)&&rvWash(item)?'branchWidth':'en';
     if(!Object.hasOwn(values,widthKey))continue;
     let link=list.find(v=>v.id===item.f.id&&v.kind===item.f.kind);
     if(!link){link={id:item.f.id,kind:item.f.kind};list.push(link)}
     link.en=values[widthKey]
    }
    delete values.en;delete values.branchWidth
   }
   const list=cfg.linked??=[];
   const old=list.find(a=>a.id===row.f.id&&a.kind===row.f.kind);
   cfg.linked=list.filter(a=>a.id!==row.f.id);
   if(!reset)cfg.linked.push({...old,id:row.f.id,kind:row.f.kind,...values});
   rvSetMouth(cfg,ref);
   if(row.network)for(const q of serviceModel.reservations.filter(q=>q!==row&&(q.network===row.network||(row.network.bath&&q.network?.bath&&q.bath.id===row.bath.id)))){
    const props=(q.network===row.network?['dir','depth','en']:['dir']).filter(k=>reset||Object.hasOwn(values,k));
    if(!props.length)continue;
    let rec=cfg.linked.find(a=>a.id===q.f.id&&a.kind===q.f.kind);
    if(!rec){rec={id:q.f.id,kind:q.f.kind};cfg.linked.push(rec)}
    for(const key of props)if(reset)delete rec[key];else rec[key]=values[key]
   }
  }
 })
}
function rvBodyHit(row,p){
 const f=row.f;
 if(!f||!p)return false;
 const a=rvAxes(f,p.x-f.x,p.y-f.y,true);
 return Math.abs(a.x)<=f.w/2&&Math.abs(a.y)<=f.d/2
}
function rvMove(row,x,y){
 if(!Number.isFinite(x+y)||Math.max(Math.abs(x),Math.abs(y))>1e7)return fdNotice('Konumu kontrol edin.');
 if(row.manual)return rvSave(row,{x,y});
 if(row.f.locked)return fdNotice('Önce kat planındaki yerleşim kilidini açın.');
 if(row.fixed)return fdNotice('Bağlantı elle sabitlenmiş.');
 if(row.f.x===x&&row.f.y===y)return paint();
 const err=rvValidate(row.f,{x,y});if(err){paint();return fdNotice(err)}
 mutate(()=>{rvMoves=rvMoves.filter(m=>m.id!==row.f.id);rvMoves.push({id:row.f.id,x:rvRound(x),y:rvRound(y),...(row.device?{angle:row.f.angle}:{})})})
}
function rvEnd(p){const a=rvFirst;p={x:a.x+rvCm(p.x-a.x),y:a.y+rvCm(p.y-a.y)};return Math.abs(p.x-a.x)>Math.abs(p.y-a.y)?{x:p.x,y:a.y}:{x:a.x,y:p.y}}
// Moving a highlighted drain is a different gesture from moving a line.
// Reuse the fixture's local offsets (including mirroring and rotation).
function rvDrainTargets(rows,display=false){
 if(rvNext)return [];
 return rows.filter(r=>r.f&&!r.fixed&&(r.wcBack||r.route&&!r.skip))
}
function rvGrabDrain(p){
 const distance=r=>Math.hypot(r.p.x-p.x,r.p.y-p.y)*view.scale;
 const row=rvDrainTargets(serviceModel.reservations).filter(r=>distance(r)<Math.max(6,Math.min(10,view.scale*8)))
  .sort((a,b)=>distance(a)-distance(b))[0];
 if(!row)return false;
 rvKey=row.key;rvFree='';
 rvPicked=null;
 drag={water:true,drain:true,start:p,row};
 refresh();return true
}
function rvDragDrain(p){
 const d=drag,row=d.row,f=row.f;
 if(Math.hypot(p.x-d.start.x,p.y-d.start.y)<.5){d.preview=d.offset=null;d.error=false;paint();return}
 const q={x:row.p.x+rvCm(p.x-d.start.x),y:row.p.y+rvCm(p.y-d.start.y)};
 if(row.wcBack){
  const dx=rvAxes(f,q.x-f.x,q.y-f.y,true).x;
  d.preview=null;d.error=Math.abs(dx)>f.w/2+.001;
  if(!d.error&&Math.abs(dx-row.dx)>.001){
   d.offset={wcLateral:dx};
   d.preview=serviceModel.reservations.map(r=>r.key===row.key?{...r,dx,p:rvAxes(f,dx,-f.d/2)}:r)
  }
  paint();return
 }
 const h=row.route.handles.find(h=>h.part===(rvToilet(row)&&row.route.handles.some(t=>t.part==='head')?'head':'run')&&h.set);
 if(h&&Math.abs(q[h.axis]-h.c)<.0001)q[h.axis]=h.c;
 const delta=rvAxes(f,q.x-f.x,q.y-f.y,true);
 d.preview=null;d.error=true;
 if(Math.abs(delta.x)<=f.w/2+.001&&Math.abs(delta.y)<=f.d/2+.001){
  const result=rvDrainDraft(row,delta);
  if(result){d.offset=result.offset;d.preview=result.preview;d.error=false}
 }
 paint()
}
function rvFinishDrain(){
 const d=drag;drag=null;mouse=null;
 if(d.error)fdNotice(d.row.pan?rvPanBlocked(d.row):'Gider burada bağlanamıyor. Ürün içinde bir yer seçin. Beton çıkışı ve önceki konum korundu.');
 if(d.preview)rvSave(d.row,d.offset);else paint()
}
function rvDrainMark(rows){
 const targets=rvDrainTargets(rows,true);
 ctx.save();
 for(const q of targets){
  const p=at(q.p);
  ctx.beginPath();ctx.arc(p.x,p.y,Math.max(3.5,Math.min(7,view.scale*5.5)),0,Math.PI*2);
  ctx.fillStyle=q.wcBack?'#c6b2ff':'#ffdc4b';ctx.fill();ctx.strokeStyle=q.wcBack?'#542c8c':'#66440e';ctx.lineWidth=1.8;ctx.stroke();
  ctx.beginPath();ctx.arc(p.x,p.y,2,0,Math.PI*2);ctx.fillStyle='#422d05';ctx.fill();
  if(mouse&&!drag?.reserve&&Math.hypot(mouse.x-q.p.x,mouse.y-q.p.y)*view.scale<10)cv.style.cursor='move'
 }
 ctx.restore()
}
function rvHandleAt(p){
 if(rvNext||!p||!serviceModel)return null;
 const rows=serviceModel.reservations;
 if(rows.some(r=>r.f&&Math.hypot(p.x-r.p.x,p.y-r.p.y)*view.scale<7))return null;
 const hits=[];
 for(const r of rows){
  if(!r.route||r.network&&r.key!==r.network.key)continue;
  for(const h of r.route.handles){
   const u=p[rvOtherAxis(h.axis)],delta=Math.abs(p[h.axis]-h.c);
   if(u<h.lo-h.half||u>h.hi+h.half||delta>Math.max(h.half,5/view.scale))continue;
   if(!rvBoxes(r).some(b=>rvContains(b,p))&&view.scale*h.half>=5)continue;
   hits.push({key:r.route.key,id:r.key,h,delta})
  }
  // The short end at the slab belongs to its adjoining movable leg.
  // Its outside opening remains the datum, including at a shared WC outlet.
  const inMouth=rvContains(r.box,p);
  if(inMouth||r.network?.legs.some(l=>rvContains(l.box,p))){
   const hs=r.route.handles;
   // A short return follows the leg it joins. Highlight that leg before dragging.
   const h=inMouth?(hs.find(u=>u.part==='head')||hs.find(u=>u.part==='turn')||hs.find(u=>u.part==='run')):
    hs.filter(u=>u.part!=='turn').sort((a,b)=>Math.abs(p[a.axis]-a.c)-Math.abs(p[b.axis]-b.c))[0];
   if(h)hits.push({key:r.route.key,id:r.key,h,delta:Infinity})
  }
 }
 return hits.sort((a,b)=>a.delta-b.delta)[0]
}
function rvChosen(row){
 return row?.route?.key===rvPicked?.key?row?.route?.handles.find(h=>h.part===rvPicked?.part):null
}
// Two overlapping outside openings cannot be separated by moving only an
// inside leg. Re-seat the wash datum only on a deliberate edit of that group.
// A later move keeps this new mouth. No saved plan is changed on opening.
function rvConflict(row,rows=serviceModel.reservations){
 if(!row?.network||row.network.bath||row.network.diagonal||row.bath?.mode!=='base'||!row.route||row.fixed||row.skip)return;
 const axis=['top','bottom'].includes(row.side)?'x':'y',along=rvOtherAxis(axis);
 const wc=rows.find(q=>rvToilet(q)&&q.bath?.id===row.bath.id&&!q.fixed&&!q.skip&&q.side===row.side&&
  Math.abs(q.end[along]-row.end[along])<.001&&Math.abs(q.end[axis]-row.end[axis])<(q.en+row.en)/2-.001);
 const lead=rows.find(q=>q.key===row.network.key),h=row.route.handles.find(g=>g.part==='run');
 if(wc&&lead?.f.kind==='shower'&&h&&h.axis===axis)return {wc,lead,h}
}
function rvFreeMouth(row,setting){
 const conflict=rvConflict(row);
 if(!conflict)return;
 const {lead,h,wc}=conflict,axis=h.axis;
 const dir=setting?.dir||h.dir,face=h.faces[dir],sign=rvDirSign(dir);
 if(face==null)return;
 const gap=setting?.gap??0;
 const p={...lead.p,[axis]:face-sign*(gap+h.half)};
 if(Math.abs(p[axis]-wc.end[axis])<=(row.en+wc.en)/2+.001)return;
 const f=lead.f,datum=rvAxes(f,p.x-f.x,p.y-f.y,true);
 if(Math.abs(datum.x)>f.w/2+.001||Math.abs(datum.y)>f.d/2+.001)return;
 return {link:{id:f.id,kind:f.kind,datum,dx:lead.dx,dy:lead.dy},run:{dir,gap},key:row.route.key,side:row.side}
}
function rvSetMouth(cfg,change,anchor=true){
 if(!change)return;
 const {link:ref,key,run,side}=change;
 if(anchor){
  const tracks=cfg.tracks||[];
  cfg.tracks=tracks.filter(t=>t.id!==key||t.side!==side).concat({...tracks.find(t=>t.id===key&&t.side===side),id:key,side,run})
 }
 const list=cfg.linked||[],old=list.find(a=>a.id===ref.id);
 cfg.linked=list.filter(a=>a.id!==ref.id).concat({...ref,...old,datum:ref.datum})
}
function rvConflictTip(row){
 return rvConflict(row)?'Duş ve klozet çıkışları üst üste. Duvara yaslayın veya tek çıkış seçin.':''
}
function rvWriteTrack(data,row,h,value){
 const cfg=data.reservations??={},items=cfg.tracks||[],{key,side}=row.route;
 const ref=h?.part==='run'&&value?rvFreeMouth(row,value):null;
 rvSetMouth(cfg,ref,false);
 const item={...items.find(q=>q.id===key&&q.side===side),id:key,side};
 cfg.tracks=items.filter(q=>q.id!==key||q.side!==side);
 if(h?.part==='diagonal'){
   if(value)item.diagonal=true;else delete item.diagonal;
   if(item.diagonal||item.run||item.turn||item.head)cfg.tracks.push(item)
  }else if(value){
   if(h.part==='run'&&row.network?.compact)item.full=true;
   item[h.part]=value;cfg.tracks.push(item)
  }
 return !!ref
}
function rvTrial(row,h,value){
 const data=wpData(),test={...data,reservations:{...data.reservations}};
 const freed=rvWriteTrack(test,row,h,value);
 const rows=rvModel(serviceModel.fixtures,test,basePoly,posts,serviceModel.rooms);
 const next=rows.find(q=>q.key===row.key);
 const whole=row.network?.compact&&h?.part==='run';
 if(whole&&value&&(!next?.network?.flat||next.route?.handles[0]?.dir!==value.dir||Math.abs(next.route.handles[0].gap-value.gap)>.001))return null;
 if(!next?.route||next.route.issue||next.route.key!==row.route.key||next.side!==row.side||
    rows.some((a,i)=>{const b=serviceModel.reservations[i];return a.key!==b.key||a.route?.issue&&!b.route?.issue||
     Math.hypot(a.p.x-b.p.x,a.p.y-b.p.y)>.001||
     !((freed||whole||h?.part==='diagonal')&&b.route?.key===row.route.key&&a.side===b.side&&a.route?.key===row.route.key)&&Math.hypot(a.end.x-b.end.x,a.end.y-b.end.y)>.001}))return null;
 return rows
}
function rvApplyTrack(value,row=rvCurrent(),h=rvChosen(row),checked=false){
 if(!row?.route||value&&!h)return false;
 if(h?.part==='diagonal'){
  const preview=rvTrial(row,h,value),q=preview?.find(a=>a.key===row.key);
  if(!q||!!q.network?.diagonal!==!!value){fdNotice('Bu kanal sığmıyor. Duvarı, direği ve diğer çıkışları kontrol edin. Önceki hat korundu.');return false}
  checked=true
 }
 if(value&&!checked&&!rvTrial(row,h,value)){
  fdNotice(rvConflictTip(row)||'Bu konumda duvar, direk veya başka bir hat var. Önceki hat korundu.');return false
 }
 return wpEdit(d=>rvWriteTrack(d,row,h,value))
}
function rvStartTrack(p){
 const item=rvHandleAt(p);
 if(!item)return false;
 rvKey=item.id;rvFree='';rvPicked={key:item.key,part:item.h.part};
 drag={water:true,track:true,start:p,h:item.h,row:rvCurrent()};
 refresh();$('wp').parentElement.scrollTop=0;return true
}
function rvDragTrack(p){
 const d=drag,h=d.h,delta=p[h.axis]-d.start[h.axis];
 if(Math.abs(delta)<.5){
  d.preview=d.value=null;d.error=false;paint();return
 }
 const c=h.c+delta;
 const dist=dir=>(h.faces[dir]-c)*rvDirSign(dir)-h.half;
 const dir=Object.keys(h.faces).sort((a,b)=>dist(a)-dist(b))[0];
 const gap=dist(dir)<=Math.min(3,7/view.scale)?0:Math.max(0,rvCm(dist(dir)));
 if(d.value?.gap===gap&&d.value.dir===dir)return;
 d.value={dir,gap};
 d.preview=rvTrial(d.row,h,d.value);d.error=!d.preview;
 paint()
}
function rvFinishTrack(){
 const d=drag;drag=null;mouse=null;
 if(d.error){fdNotice(rvConflictTip(d.row)||'Hat burada duvara, direğe veya başka bir boşluğa denk geliyor. Önceki hat korundu.');paint();return}
 if(d.preview)rvApplyTrack(d.value,d.row,d.h,true);
 else paint()
}
// Keep the wall-side edge and every drain fixed. Offer a wider cut only
// after checking the full proposed strip against the rest of the floor.
function rvBandWidth(r,h){
 if(!r.network?.flat||!r.network.legs.length||!h?.set)return;
 const sign=rvDirSign(h.dir),a=h.c+sign*h.half;
 const offsets=r.network.pts.map(q=>(a-q.p[h.axis])*sign);
 if(Math.min(...offsets)<-.0001)return;
 const en=Math.ceil(Math.max(...offsets)-.0001);
 if(en<=r.en)return;
 const wc=serviceModel.reservations.find(q=>q.key===r.network.key);
 if(!wc?.f||wc.skip||wc.fixed)return;
 const data=wpData(),cfg=data.reservations||{},list=cfg.linked||[];
 const linked=list.filter(q=>q.id!==wc.f.id).concat({id:wc.f.id,kind:wc.f.kind,...list.find(q=>q.id===wc.f.id),en});
 const trial=rvModel(serviceModel.fixtures,{...data,reservations:{...cfg,linked}},basePoly,posts,serviceModel.rooms);
 const candidate=trial.find(q=>q.key===r.key),grip=candidate?.route?.handles[0];
 if(!candidate?.network?.flat||candidate.network.legs.length||candidate.en!==en||grip?.dir!==h.dir||grip.gap!==h.gap)return;
 if(trial.some((v,i)=>{
  const b=serviceModel.reservations[i];
  return v.key!==b.key||v.side!==b.side||v.route?.key!==b.route?.key||v.route?.issue&&!b.route?.issue||
   Math.hypot(v.p.x-b.p.x,v.p.y-b.p.y)>.001||b.network!==r.network&&Math.hypot(v.end.x-b.end.x,v.end.y-b.end.y)>.001
 }))return;
 return en
}
function rvBandInfo(r){
 const n=r.network;
 if(!n?.flat)return 'Duvara yasla ile dış çıkış da hizalanır. Giderler yerinde kalır.';
 return (n.legs.length?'Ana kanal '+n.en+' cm · '+n.legs.length+' yan kol.':'Düz kanal · Baştan sona '+n.en+' cm.')+' Dış çıkış kanalla taşınır. Sarı noktalar yerinde kalır.'
}
function rvTrackPanel(r,button){
 const h=rvChosen(r);
 if(!h)return '';
 const face=rvFaceNames[h.dir],wider=rvBandWidth(r,h);
 return '<div class="rv-track"><strong>'+(h.axis==='y'?'Yatay':'Düşey')+' hat</strong><span>'+face+' duvar · net mesafe</span>'+
 '<div><label><input id="rvDistance" '+(r.network?.compact?'inputmode="decimal"':'type="number" min="0" step="1"')+' aria-label="'+face+' duvardan net mesafe (cm)" value="'+(r.network?.compact?numTR(h.gap):h.gap)+'">cm</label>'+
 button('Place','Taşı')+'</div><div>'+button('Against','Duvara yasla',true)+button('AutoTrack',r.network?.compact?'Giderlere hizala':'Kanalı sıfırla')+'</div>'+
 (r.network?.compact?'<small id="rvBandInfo">'+rvBandInfo(r)+'</small>':r.route?.adjusted?'<small>Kanalı sıfırlayınca dış ağız yerinde kalır.</small>':'')+
 (wider?'<button id="rvWiden" style="grid-column:1/-1;width:100%;height:auto;white-space:normal">Düz kanal için '+wider+' cm’ye genişlet</button>':'')+
 '</div>'
}
function rvTrackBind(){
 const n=$('rvDistance');
 if(n){
  n.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();rvFlush()}};
  $('rvPlace').onclick=()=>rvFlush(true);
  $('rvAgainst').onclick=()=>{
   if(!rvFlush())return;
   const h=rvChosen(rvCurrent());
   if(h)rvApplyTrack({dir:h.dir,gap:0})
  }
 }
 if($('rvAutoTrack'))$('rvAutoTrack').onclick=()=>{
  if(!rvFlush())return;
  const r=rvCurrent();
  if(r.network?.compact){
   const next=rvTrial(r,rvChosen(r),null)?.find(q=>q.key===r.key);
   if(!next?.network?.flat){fdNotice('Giderler tek bir düz kanala sığmıyor. Kanal enini veya gider yerlerini kontrol edin.');return}
  }
  rvApplyTrack(null)
 }
}
function rvTrackMark(rows,note,k){
 if(rvNext)return;
 const row=rows.find(q=>q.key===rvKey),selected=rvChosen(row);
 const hover=!drag&&rvHandleAt(mouse);
 const h=hover?.h||selected;
 cv.style.cursor=h?(h.axis==='y'?'ns-resize':'ew-resize'):'';
 if(!h)return;
 const pt=t=>at({[h.axis]:h.c,[rvOtherAxis(h.axis)]:t});
 const a=pt(h.lo),b=pt(h.hi),c=pt((h.lo+h.hi)/2);
 const color=drag?.track&&drag.error?'#a63423':'#006bc1';
 ctx.save();ctx.lineCap='round';ctx.strokeStyle=color;ctx.lineWidth=3;
 ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
 ctx.translate(c.x,c.y);if(h.axis==='x')ctx.rotate(Math.PI/2);
 ctx.fillStyle=color;ctx.beginPath();ctx.arc(0,0,11,0,Math.PI*2);ctx.fill();
 ctx.strokeStyle='white';ctx.lineWidth=1.6;ctx.beginPath();
 for(const s of [-1,1]){ctx.moveTo(-3,3*s);ctx.lineTo(0,6*s);ctx.lineTo(3,3*s)}
 ctx.moveTo(0,-5);ctx.lineTo(0,5);ctx.stroke();ctx.restore();
 if(drag?.track){
  const text=drag.error?'Geçiş uygun değil':rvFaceNames[h.dir]+' duvar · '+h.gap+' cm';
  const clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
  const shift=(h.half*k+23)*-rvDirSign(h.dir);
  note({x:clamp(c.x+(h.axis==='x'?shift:0),76,width-76),y:clamp(c.y+(h.axis==='y'?shift:0),15,height-15)},text,color)
 }
}
function rvDown(p){
 if(!rvFlush())return;
 if(rvNext){
  p=rvGrid(p);if(!rvFirst){rvFirst=p;refresh();return}
  const a=rvFirst,b=rvEnd(p),len=rvRound(Math.hypot(b.x-a.x,b.y-a.y));
  if(len<.1)return fdNotice('İkinci noktayı daha uzağa yerleştirin.');
  const v={...a,id:crypto.randomUUID(),en:rvWidth,len,dir:b.x>a.x?'right':b.x<a.x?'left':b.y>a.y?'bottom':'top'};
  if(!rvIntersects(v)){rvFirst=null;refresh();return fdNotice('Boşluk betonla kesişmeli. Başlangıcı yeniden seçin.')}
  rvNext=false;rvFirst=null;rvKey='m:'+v.id;
  wpEdit(d=>{const cfg=d.reservations??={};(cfg.manual??=[]).push(v)});return
 }
 // A machine body may cover a reserved channel. Let the user grab it.
 const machine=rvChoices(serviceModel).find(a=>a.device&&rvBodyHit(a,p));
 if(machine){
  rvPicked=null;rvKey=machine.key;rvFree=machine.f.locked?'':rvKey;
  if(rvFree)drag={water:true,reserve:machine,start:p};
  refresh();$('wp').parentElement.scrollTop=0;return
 }
 if(rvGrabDrain(p)||rvStartTrack(p))return;
 const slant=serviceModel.reservations.find(q=>q.network?.diagonal&&rvBoxes(q).some(b=>rvContains(b,p)));
 if(slant){rvKey=slant.key;rvFree='';rvPicked={key:slant.route.key,part:'diagonal'};refresh();return}
 rvPicked=null;
 const rows=rvChoices(serviceModel);
 const hit=rows.find(r=>rvBodyHit(r,p))||[...rows].reverse().find(r=>!r.skip&&rvBoxes(r).some(b=>rvContains(b,p)));
 if(!hit){
  const room=rvRoom(p,serviceModel.rooms),row=room&&rows.find(q=>q.bath?.id===room.id);
  if(row){rvKey=row.key;rvFree='';refresh();$('wp').parentElement.scrollTop=0}
  return
 }
 rvFree=hit.f&&!hit.f.locked&&!hit.fixed?hit.key:'';
 rvKey=hit.key;
 if(hit.manual||hit.f&&!hit.f.locked&&!hit.fixed&&rvBodyHit(hit,p))drag={water:true,reserve:hit,start:p};
 refresh();$('wp').parentElement.scrollTop=0
}
function rvDelta(){
 const {reserve:r,start:a,next:b}=drag,pt=r.manual?r.p:r.f;
 return rvLimit(r,{x:pt.x+b.x-a.x,y:pt.y+b.y-a.y})
}
function rvUp(){
 const r=drag.reserve,pt=drag.next&&rvDelta();drag=null;mouse=null;
 if(pt)rvMove(r,pt.x,pt.y);else paint()
}
function rvZones(rows){
 const map=new Map();
 for(const r of rows){
  const key=r.device?'washer':r.bath?'b:'+r.bath.id:rvKitchen(r)?'kitchen':r.manual?'manual':'other';
  const name=r.device?'Çamaşır makinesi':r.bath?.title||(rvKitchen(r)?'Mutfak · bağımsız':r.manual?'Elle çizilenler':'Diğer ürünler');
  if(!map.has(key))map.set(key,{key,name,rows:[]});
  map.get(key).rows.push(r)
 }
 return [...map.values()].sort((a,b)=>Number(!a.rows[0].bath)-Number(!b.rows[0].bath)||a.name.localeCompare(b.name,'tr',{numeric:true}))
}
function rvBathPanel(rows,r,button){
 const zones=rvZones(rows),selected=zones.find(z=>z.rows.some(a=>a.key===r.key)),bath=r.bath;
 const tabs={base:'M20 2V22 M4 4H20V8H4Z M4 16H20V20H4Z',one:'M20 2V22 M4 4H20V8H13V20H4V16H9V8H4Z',pair:'M20 2V22 M4 3H20V7H4Z M4 17H9V11H20V15H13V21H4Z'};
 const total=rvRuns(rows).filter(q=>q.f&&q.len).length;
 let html='<div class="rv-baths"><div class="rv-title"><strong>Çıkış düzeni</strong>'+(rows.some(q=>!q.skip)?button('Paper','Plan / PDF'):'')+'<span class="rv-count">'+total+' çıkış</span></div>'+
 '<select id="rvArea" aria-label="Banyo veya mutfak seç">'+wpOption(zones.map(z=>[z.key,z.name+(z.rows[0].bath?' · '+(z.rows[0].bath.issue?'Kontrol':rvBathMode[z.rows[0].bath.mode]):'')]),selected.key)+'</select>';
 if(bath){
  html+='<div class="rv-switch" role="group" aria-label="Bu banyonun çıkış düzeni">'+Object.entries(rvBathMode).map(([id,label])=>{
   const disabled=id==='pair'&&!bath.canPair||id==='one'&&!bath.count;
   return '<button type="button" data-bath-mode="'+id+'" aria-pressed="'+(bath.mode===id)+'" '+(disabled?'disabled':'')+'><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+tabs[id]+'"/></svg>'+label+'</button>'
  }).join('')+'</div>';
  let explain=bath.mode==='one'?'Bu banyodaki giderler için tek beton ağzı.':bath.mode==='pair'?'Klozetin yanına duş ve lavabo için ayrı bir çıkış açılır.':'Duş ve lavabo birlikte, klozet ayrı çıkar.';
  if(bath.mode==='one'&&r.network?.bath)explain=r.network.codes+' · Tek beton çıkışı. Sarı noktalar ayrı kalır. Boru bağlantıları ayrıca planlanır.';
  if(bath.mode!=='one'&&!bath.canPair)explain='Yan yana için bu odada bir klozet ve bir duş veya lavabo gerekir.';
  if(selected.rows.some(q=>q.wcBack))explain='Arkadan çıkışlı klozet duvara bağlanır. Çıkış düzeni kalan zemin giderleri içindir.';
  if(selected.rows.some(q=>q.fixed||q.skip&&!q.wcBack))explain+=' Sabit ve kapalı ürünler düzenin dışında.';
  html+='<p class="'+(bath.issue?'wp-alert':'rv-info')+'">'+safe(bath.issue||explain)+'</p>';
  if(bath.mode==='pair')html+='<label class="rv-gap">Net aralık · cm<input id="rvGap" type="number" min="1" max="40" step="1" value="'+bath.gap+'"></label>';
  const all=zones.filter(z=>z.rows[0].bath);
  if(all.length>1)html+='<button id="rvAll">Tüm banyolara uygula</button>';

 }else if(rvKitchen(r))html+='<p class="rv-info">Evye, banyo ayarlarından bağımsızdır. Yeri değişince boşluğu da güncellenir.</p>';
 else if(!r.manual&&!r.device)html+='<p class="rv-info">Otomatik gruplama için ürünü kapalı bir banyo mahalline yerleştirin.</p>';
 return html+'</div>'
}
function rvFocusArea(r){
 if(!r)return;
 const rows=rvChoices(serviceModel),zone=rvZones(rows).find(z=>z.rows.some(a=>a.key===r.key));
 const pts=zone.rows.flatMap(q=>[...(q.f?rvFoot(q.f):[q.p]),...(!q.skip?[q.end,...rvBoxes(q).flatMap(rvCorners)]:[])]);
 if(r.device){
  const room=rvRoom(r.f,serviceModel.rooms);
  if(room)pts.push(...room.poly);
 }
 const {l,t,b,r:right}=extents(pts);
 view.scale=Math.min(Math.max(1,width-270)/Math.max(right-l,120),Math.max(1,height-165)/Math.max(b-t,130),4);
 view.x=(width-(l+right)*view.scale)/2;view.y=(height-(b+t)*view.scale)/2;paint()
}
function rvSetBath(mode,gap,all=false){
 const current=rvCurrent()?.bath;
 if(!current)return false;
 const rows=serviceModel.reservations;
 const baths=rvZones(rows).map(z=>z.rows[0].bath).filter(b=>b&&(all||b.id===current.id));
 const chosen=baths.filter(b=>mode==='base'||mode==='one'&&b.count||mode==='pair'&&b.canPair);
 if(!chosen.length)return false;
 const ok=wpEdit(d=>{
  const cfg=d.reservations??={};
  const list=Array.isArray(cfg.baths)?cfg.baths:[];
  cfg.baths=list.filter(a=>!chosen.some(b=>b.id===a.id));
  for(const b of chosen)cfg.baths.push({id:b.id,mode,gap:mode==='pair'?gap:b.gap,dir:b.dir})
 });
 if(ok&&all){
  const issues=rvZones(serviceModel.reservations).filter(z=>chosen.some(b=>b.id===z.rows[0].bath?.id)&&z.rows[0].bath?.issue).length;
  const skipped=baths.length-chosen.length+issues;
  fdNotice((chosen.length-issues)+' banyoya uygulandı.'+(skipped?' '+skipped+' banyoyu kontrol edin.':'')+' Mutfak ayrı kaldı.')
 }
 return ok
}
function rvBathBind(){
 const area=$('rvArea');
 if(area)area.onchange=()=>{
  const key=area.value;
  if(!rvFlush()){area.value=area.dataset.initial;return}
  const row=rvZones(rvChoices(serviceModel)).find(z=>z.key===key)?.rows[0];
  if(!row)return;
  rvPicked=null;rvKey=row.key;rvFree='';refresh();rvFocusArea(rvCurrent());$('wp').parentElement.scrollTop=0
 };
 $('rv').querySelectorAll('[data-bath-mode]').forEach(btn=>btn.onclick=()=>{
  if(!rvFlush())return;
  const b=rvCurrent()?.bath;
  if(b&&rvSetBath(btn.dataset.bathMode,b.gap)){
    rvPicked=null;rvFree='';refresh();
    const row=rvCurrent();rvFocusArea(row);
    if(row.bath?.issue)fdNotice(row.bath.issue);
    else if(row.network?.bath&&row.bath.mode==='one')fdNotice(row.network.codes+' · Tek beton çıkışı. Gider merkezleri korundu.')
   }
 });
 if($('rvAll'))$('rvAll').onclick=()=>{
  if(!rvFlush())return;
  const b=rvCurrent()?.bath;
  if(b)rvSetBath(b.mode,b.gap,true)
 };
 const gap=$('rvGap');
 if(gap){
  gap.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();rvFlush()}};
  gap.onchange=()=>{if(!gap.validity.valid||!gap.value){gap.value=gap.dataset.initial;fdNotice('1–40 cm arasında tam sayı girin.');return}
   // Keep the next button clickable while the numeric field loses focus.
   if(document.activeElement===gap)rvFlush();
   else setTimeout(()=>{if(gap.isConnected)rvFlush()},180)
  }
 }
}
function rvSummary(r,items){

 let s='';
 const line=items.find(q=>q.r.key===(r.network?.key||r.key));
 const v=rvDrains(r).find(p=>p.key===r.key),cm=rvMeasure;
 if(line?.normal&&r.network?.bath){
  const siblings=items.filter(q=>q.r.network?.bath&&q.r.bath.id===r.bath.id&&q.normal).sort((a,b)=>a.hit.lo-b.hit.lo);
  s+='<div class="rv-stat"><b>'+safe(line.face)+'</b>'+siblings.map(q=>'<br>'+safe(q.r.label.split(' · ').pop())+' &nbsp; '+cm(q.hit.lo)+' – '+cm(q.hit.hi)).join('')+'</div>'
 }else if(line?.normal){
  const h=line.hit;
  s+='<div class="rv-stat"><b>'+safe(line.face)+'</b><br>Başlangıç '+cm(h.lo)+' &nbsp; Bitiş '+cm(h.hi)+' &nbsp; En '+cm(h.hi-h.lo)+'<br>'+
   (r.network?.diagonal?'Çapraz '+rvMeasure(r.network.slantLength):r.network?.pts.length>1?'Ortak kol '+cm(r.len)+' · '+r.code+' kenardan '+cm(v.reach)+(v.offset>r.en/2?'<br>Yan kol '+cm(v.offset):''):'Kenardan içeri '+cm(r.len))+'</div>'
 }else if(r.len)s+='<div class="rv-stat"><b>'+cm(r.en)+' × '+cm(r.len)+'</b> &nbsp; '+(rvDirections[r.side]||'')+'</div>';
 return s
}
let livePanel;
function rvLiveFields(m,rows,fixtures,layout){
 const panel=$('rv');
 if(!panel)return;
 const active=drag?.reserve||drag?.drain||drag?.track;
 if(!active&&panel!==livePanel){livePanel=null;return}
 livePanel=active?panel:null;
 const r=rows.find(a=>a.key===rvKey)||rvChoices(m,fixtures).find(a=>a.key===rvKey);
 if(!r)return;
 const set=(id,value,caption)=>{
  const n=$('rv'+id);
  if(!n)return;
  const s=String(value);
  if(n.value!==s)n.value=s;n.dataset.initial=s;
  if(caption&&n.parentNode.firstChild.nodeType===3)n.parentNode.firstChild.data=caption
 };
 const h=rvChosen(r);
 if(h&&$('rvDistance')){
  const face=rvFaceNames[h.dir];
  set('Distance',r.network?.compact?numTR(h.gap):h.gap);
  if($('rvBandInfo'))$('rvBandInfo').textContent=rvBandInfo(r);
  if($('rvWiden'))$('rvWiden').hidden=!!active;
  panel.querySelector('.rv-track span').textContent=face+' duvar · net mesafe';
  $('rvDistance').setAttribute('aria-label',face+' duvardan net mesafe (cm)')
 }
 if(r.f&&$('rvX')){
  const [a,b]=rvClearance(r.f);
  set('X',numTR(a.value),a.caption);set('Y',numTR(b.value),b.caption)
 }
 if(r.skip&&!r.wcBack)return;
 if(r.pan&&$('rvEdgeX')){
  const [a,b]=r.pan.from({x:r.dx,y:r.dy});
  set('EdgeX',numTR(a),r.pan.side+' kenardan');
  if(!r.wcBack)set('EdgeY',numTR(b),r.pan.label)
 }else if(r.f&&$('rvEdgeX')){
  const corner=BathPorts.corner(r.f),[a,b]=corner.from({x:r.dx,y:r.dy});
  set('EdgeX',numTR(a),corner.x+' kenardan');set('EdgeY',numTR(b),corner.y+' kenardan')
 }
 const stat=panel.querySelector('.rv-stat');
 if(stat){
  const content=rvSummary(r,layout.items);
  if(content&&stat.dataset.shown!==content){
   stat.outerHTML=content;
   panel.querySelector('.rv-stat').dataset.shown=content
  }
 }
}
// Use offsets from an actual inside wall face to an actual product edge.
// Keep the same reference until another product is selected, including during drags.
let rvReference=null;
function rvClearance(f){
 const b=extents(rvFoot(f)),room=rvRoom(f,serviceModel.rooms),walls=fdWalls().filter(w=>!w.ver);
 const faces=room?{...rvWallFaces(f,'x',room,walls),...rvWallFaces(f,'y',room,walls)}:{};
 const options=([a,z])=>[a,z].map(d=>{
  const key=d[0],to=faces[d]??bounds[key],sign=rvDirSign(d);
  return {d,sign,value:rvRound((to-b[key])*sign),caption:rvFaceNames[d]+(faces[d]!=null?' duvar':' beton kenarı')}
 }).sort((u,v)=>u.value-v.value);
 const pairs=[options(['left','right']),options(['top','bottom'])];
 const key=JSON.stringify([f.id,room?.id,f.angle]);
 if(rvReference?.key!==key)rvReference={key,sides:pairs.map(q=>q[0].d)};
 return pairs.map((pair,i)=>pair.find(q=>q.d===rvReference.sides[i]))
}
function rvDrainDraft(row,delta){
 const f=row.f,data=wpData(),cfg=data.reservations||{},linked=cfg.linked||[];
 const old=linked.find(a=>a.id===f.id&&a.kind===f.kind);
 const datum=old?.datum||{x:row.dx,y:row.dy};
 const offset={dx:delta.x,dy:delta.y,datum:Math.hypot(datum.x-delta.x,datum.y-delta.y)<.001?null:datum};
 const rec={...old,id:f.id,kind:f.kind,...offset};
 const test={...data,reservations:{...cfg,linked:linked.filter(a=>a.id!==f.id).concat(rec)}};
 const ref=rvFreeMouth(row);
 rvSetMouth(test.reservations,ref);
 const preview=rvModel(serviceModel.fixtures,test,basePoly,posts,serviceModel.rooms);
 const moved=preview.find(a=>a.key===row.key),q=rvAxes(f,delta.x,delta.y);
 if(moved?.route?.key===row.route.key&&!moved.route.issue&&Math.hypot(moved.p.x-q.x,moved.p.y-q.y)<.01&&preview.every((a,i)=>{
  const b=serviceModel.reservations[i];
  return a.key===b.key&&(!a.route?.issue||!!b.route?.issue)&&
    ((ref||row.network?.compact&&(a.network?.flat||b.network?.flat))&&b.route?.key===row.route.key?a.route?.key===row.route.key&&a.side===b.side:b.network?.diagonal&&b.route?.key===row.route.key?a.network?.diagonal&&a.side===b.side:Math.hypot(a.end.x-b.end.x,a.end.y-b.end.y)<.001)
 }))return {preview,offset:ref?{...offset,mouthRef:ref}:offset}
}
function rvSetPort(row,delta){
 const result=rvDrainDraft(row,delta);
 if(!result){fdNotice(row.pan?rvPanBlocked(row):'Gider bu noktaya bağlanamıyor. Önceki yer korundu.');return false}
 return rvSave(row,result.offset)
}
function rvEditFields(r){
 if(!r?.f||rvNext)return [];
 const h=rvChosen(r);
 if(h)return [['Distance',rvFaceNames[h.dir]+' duvar']];
 if($('rvX'))return rvClearance(r.f).map((d,i)=>[i?'Y':'X',d.caption]);
 if(!$('rvEdgeX'))return [];
 if(r.pan)return [['EdgeY',r.wcBack?'Yerden yükseklik':r.pan.label],['EdgeX',r.pan.side+' kenar']];
 const c=BathPorts.corner(r.f);
 return [['EdgeX',c.x+' kenar'],['EdgeY',c.y+' kenar']]
}
function rvInputKey(e){
 const el=e.target,inline=el.closest('#rvInline'),id=el.dataset.link||el.id.slice(2);
 if(e.key==='Escape'){
  e.preventDefault();el.value=$('rv'+id).dataset.initial;el.blur();cv.focus({preventScroll:true})
 }else if(e.key==='Enter'||e.key==='Tab'){
  e.preventDefault();
  const order=rvEditFields(rvCurrent()).map(f=>f[0]),next=e.key==='Tab'&&order[order.indexOf(id)+(e.shiftKey?-1:1)];
  if(inline)$('rv'+id).value=el.value;
  if(rvFlush()){
   const other=next&&$(inline?'rvOn'+next:'rv'+next);
   if(other){other.focus({preventScroll:true});other.select()}else cv.focus({preventScroll:true})
  }else{
   const n=$('rv'+id);n.value=n.dataset.initial;el.value=n.value;el.select()
  }
 }
 e.stopImmediatePropagation();return true
}
function rvOnDrawing(r,avoid){
 const el=$('rvInline'),fields=rvEditFields(r);
 if(!fields.length||fields.some(([id])=>!$('rv'+id))){el.hidden=true;return}
 const h=rvChosen(r),title=h?'Kanal':$('rvX')?r.label:r.label+' gideri';
 const key=JSON.stringify([r.key,fields,title]);
 if(el.dataset.key!==key){
  el.dataset.key=key;
  el.innerHTML='<b>'+safe(title)+'</b>'+fields.map(([id,caption])=>'<label>'+caption+'<input data-link="'+id+'" id="rvOn'+id+'" aria-label="'+safe(title+' · '+caption)+' (cm)" inputmode="decimal" autocomplete="off"><span>cm</span></label>').join('');
   if(r.device){
    const turn=document.createElement('button');turn.id='rvOnTurn';turn.type='button';turn.textContent='↻ 90°';turn.title='Makineyi sağa döndür (R)';
    turn.setAttribute('aria-label',turn.title);turn.onclick=()=>$('rvTurn')?.click();el.append(turn);
   }
  el.querySelectorAll('input').forEach(n=>{
   n.onfocus=()=>n.select();n.onclick=()=>n.select();
   n.onblur=()=>{
    const target=$('rv'+n.dataset.link);
    if(!target||el.hidden||el.dataset.key!==key||target.value===n.value)return;
    target.value=n.value;
    if(!rvFlush()){target.value=target.dataset.initial;n.value=target.value}
   }
  })
 }
 for(const [id] of fields){
  const n=$('rvOn'+id);
  if(document.activeElement!==n)n.value=$('rv'+id).value
 }
 const b=extents(rvFoot(r.f).map(p=>at(p)));
 const mid=h?at({[h.axis]:h.c,[rvOtherAxis(h.axis)]:(h.lo+h.hi)/2}):at(r.f);
 el.hidden=false;
 const w=el.offsetWidth,z=el.offsetHeight;
 const clamp=(n,size,total)=>Math.max(8,Math.min(total-size-8,n));
 const offsets=[[b.l-w-22,mid.y-z/2],[8,mid.y-z/2],[width-w-10,mid.y-z/2],[b.r+22,mid.y-z/2],[mid.x-w/2,b.b+22],[mid.x-w/2,b.t-z-20]];
 if(h)offsets.push([mid.x-w/2,mid.y+59],[mid.x-w/2,mid.y-z-50]);
 const blocked=serviceModel.fixtures.filter(f=>f.id!==r.f.id).map(f=>extents(rvFoot(f).map(p=>at(p))));
 const overlaps=(x,y,b)=>x+w>b.l-8&&x<b.r+8&&y+z>b.t-8&&y<b.b+8;
 const reserved=serviceModel.reservations.flatMap(q=>q.skip?[]:rvBoxes(q).map(b=>extents(rvCorners(b).map(p=>at(p)))));
 blocked.push(b,...avoid.map(t=>({l:t.x-t.w,r:t.x+t.w,t:t.y-t.h,b:t.y+t.h})));
 const more=[];
 for(let x=9;x+w<width-6;x+=Math.max(24,Math.round(width/24)))for(let y=10;y+z<height-20;y+=40)more.push([x,y]);
 more.sort((a,b)=>Math.hypot(a[0]+w/2-mid.x,a[1]+z/2-mid.y)-Math.hypot(b[0]+w/2-mid.x,b[1]+z/2-mid.y));
 const best=offsets.concat(more).find(([x,y])=>x>7&&x+w<width-7&&y>7&&y+z<height-30&&![...reserved,...blocked].some(t=>overlaps(x,y,t)));
 const alt=best||more.find(([x,y])=>!blocked.some(t=>overlaps(x,y,t)));
 const [x,y]=alt||more.find(([x,y])=>!avoid.some(t=>Math.abs(t.x-x-w/2)<t.w+w/2&&Math.abs(t.y-y-z/2)<t.h+z/2))||offsets[4];
 el.style.left=clamp(x,w,width)+'px';el.style.top=clamp(y,z,height)+'px';
}
function rvPanel(m){
 const rows=rvChoices(m),r=rvCurrent()||rows.find(r=>r.bath)||rows[0];
 rvKey=r?.key||'';
 const button=(id,t,on=false)=>'<button id="rv'+id+'" class="'+(on?'active':'')+'">'+t+'</button>';
 const field=(id,t,n)=>'<label>'+t+'<input id="rv'+id+'" inputmode="decimal" placeholder="Teyit bekliyor" value="'+(n==null?'':(['X','Y','EdgeX','EdgeY'].includes(id)?numTR(n):rvFmt(n)))+'"></label>';
 const pair=(a,b)=>'<div class="fd-row">'+a+b+'</div>';

 let s='<div id="rv">';
 if(rvNext)s+='<div class="rv-title"><strong>Elle boşluk çiz</strong>'+button('Draw','İptal',true)+'</div>';
 if(!r&&!rvNext)s+=button('Draw','＋ Boşluk çiz');
 if(rvNext)return s+field('Pen','Kol eni · cm',rvWidth)+'<p class="rv-info">'+(rvFirst?'Boy için ikinci noktayı seçin.':'Başlangıç noktasını seçin.')+' Yatay veya düşey çizilir.</p></div>';
 if(!r)return s+'<p>Zemin kat planına klozet, lavabo, duş, çamaşır makinesi veya evye ekleyin. Kapalı odalardaki ürünler burada otomatik gruplanır. Elle de boşluk çizebilirsiniz.</p></div>';
 const tabs=(pairs)=>'<div class="rv-modes">'+pairs.map(([id,title,active])=>button(id,title,active)).join('')+'</div>';
 s+='<div class="rv-pick"><select aria-label="Ürünü seç" id="rvChoose">'+wpOption(rows.map(q=>[q.key,q.code+' · '+(q.wcBack?'Klozet · Arkadan':q.label+(q.skip&&!q.device?' · Kapalı':''))]),r.key)+'</select>'+(r.f?button('Zoom','Yakınlaş'):'')+'</div>';
 const alerts=r.warn.filter(w=>!r.bath?.issue||!w.includes(r.bath.issue));
 const conflictWC=rvToilet(r)&&rows.some(q=>rvConflict(q,rows)?.wc===r);
 if(rvConflict(r)){
  s+='<div class="wp-alert">Çıkışlar örtüşüyor. Kanalı sürükleyince dış ağız da taşınır. Sarı noktayı sürükleyince kanal duvara yanaşır.</div>'+button('Merge','Klozetle birleştir · Tek çıkış',true);
  for(let i=alerts.length-1;i>=0;i--)if(alerts[i].startsWith('Ayrı hatlar'))alerts.splice(i,1);
 }else if(conflictWC){
  s+='<div class="wp-alert">Klozet çıkışı duş kanalıyla örtüşüyor.</div>'+button('Merge','Duş ve lavabo ile birleştir',true);
  for(let i=alerts.length-1;i>=0;i--)if(alerts[i].startsWith('Ayrı hatlar'))alerts.splice(i,1);
 }
 const canPort=r.f&&!r.fixed&&(r.wcBack||!r.skip&&r.route);
 const free=!!r.f&&!r.f.locked&&!r.fixed;
 const h=rvChosen(r),body=free&&(rvFree===r.key||!canPort&&!h);
 const line=!!h||r.network?.diagonal&&rvPicked?.key===r.route?.key;
 const joint=r.route&&r.network&&!r.network.bath&&r.network.pts.length===2;
 if(r.f&&!r.device){
  const t=[['Lock','Ürün',body]];
  if(canPort)t.push(['Drain','Gider',!body&&!line]);
  if(r.route?.handles.length||joint)t.push(['Channel','Kanal',!!line]);
  s+=tabs(t)
 }
 if(r.pan&&!r.fixed){
  s+=tabs([['PanFloor','Alttan çıkış',!r.wcBack],['PanBack','Arkadan çıkış',r.wcBack]]);
  if(!r.wcBack&&!r.skip&&r.bath?.canPair&&r.bath.mode!=='one'&&!conflictWC)s+=button('Merge','Duş ve lavabo ile birleştir')
 }
 if(!r.manual&&!r.device){
  const d=rvTurnDepth(r,basePoly);
  if(d)s+='<div class="wp-depth"><strong>'+({top:'Üst',bottom:'Alt',left:'Sol',right:'Sağ'})[d.dir]+' beton kenarından · '+safe(d.code)+'</strong><div>Kanalın yakın kenarı <b>'+rvExactCm(d.near)+'</b></div><div>Gider merkezi <b>'+rvExactCm(d.center)+'</b></div></div>'
 }

 if(body){
  rvFree=r.key;
  if(r.device)s+='<div class="fd-row">'+button('Turn','↻ 90° döndür')+button('Dock','Duvara yasla')+'</div>';
  const [a,b]=rvClearance(r.f);
  s+='<strong>Duvar ile ürün arası · cm</strong>'+pair(field('X',a.caption,a.value),field('Y',b.caption,b.value))+button('Move','Ürünü taşı',true)
 }else if(line){
  s+=rvTrackPanel(r,button)
 }else if(canPort&&r.pan){
  const [a,b]=r.pan.from({x:r.dx,y:r.dy}),rear=r.wcBack;
  s+='<strong>'+(rear?'Duvardaki gider merkezi':'Zemindeki gider merkezi')+' · cm</strong>'+
   pair(field('EdgeY',rear?'Bitmiş zeminden':r.pan.label,rear?r.wcHeight:b),field('EdgeX',r.pan.side+' kenardan',a))+
   pair(button('PanExample',rear?'Örnek · 18 cm':'Örnek · 21 cm'),button('PanAxis','Eni ortala'))+
   button('DrainApply',rear?'Duvar ölçüsünü uygula':'Gideri taşı',true)+
   '<p class="rv-info">'+(rear?'Mor nokta arka bağlantıdır. Zeminde klozet kanalı açılmaz. ':'Sarı noktayı sürükleyin. '+(r.pan.extra?'Klozetin arkasında '+numTR(r.pan.extra)+' cm boşluk var. ':''))+
   'Ölçüyü seçtiğiniz klozetin teknik çizimiyle doğrulayın.</p>'
 }else if(canPort){
  const c=BathPorts.corner(r.f),[a,b]=c.from({x:r.dx,y:r.dy});
  s+='<strong>Ürün kenarından gider merkezine · cm</strong>'+pair(field('EdgeX',c.x+' kenardan',a),field('EdgeY',c.y+' kenardan',b));
  s+=(r.f.kind==='shower'?pair(button('Near','Köşeye al'),button('Center','Ortala')):button('Center','Ortala'))+button('DrainApply','Gideri taşı',true)
 }
 if(joint){
  s+='<div class="rv-joint"><strong>Duş – lavabo bağlantısı</strong>'+tabs([['Square','Köşeli',!r.network.diagonal],['Slant','Çapraz',!!r.network.diagonal]])+'</div>';
  if(r.network.diagonal)s+='<p>Çıkış duş gideriyle aynı hizada.</p>'+'<p>Giderler arası '+rvMeasure(r.network.slantLength)+' · En '+numTR(r.en)+' cm</p>'
 }
 if(r.route?.issue&&!h)s+=button('AutoTrack','Otomatiğe dön');
 if(r.f?.locked)s+='<p class="rv-info">Ürün kat planında kilitli.</p>';
 if(alerts.length)s+='<p class="wp-alert">'+safe(alerts.join(' · '))+'</p>';
 if(r.device){
  const line=(p,key,label)=>p?'<div class="fd-row">'+button(key+'Point',p.id+' · '+label)+button(key+'Line','Hat çiz')+'</div>':'';
  const note=(p,id,label)=>p?'<label>'+label+'<input id="rv'+id+'" maxlength="130" placeholder="Ürün veya tesisat notu" value="'+safe(p.note||'')+'"></label>':'';
  s+='<p class="rv-info">Mavi su girişi, turuncu gider. Makineye bağlı noktalar birlikte döner ve taşınır.</p>';
  s+='<strong>Makine bağlantıları</strong>';
  if(free)for(const [p,id,label] of [[r.water,'In','Su girişini'],[r.drain,'Out','Gideri']]){
   if(!p||p.method!=='Aday'||/Elle/.test(p.origin||''))s+=button('Link'+id,label+' makineye bağla',true);
  }
  s+=line(r.water,'In','Su girişi')+line(r.drain,'Out','Gider');
  s+=note(r.water,'InNote','Su girişi notu')+note(r.drain,'OutNote','Gider notu')+button('Save','Notları uygula',true);
  return s+'</div>';
 }

 let adjust='';if(!r.manual&&!r.wcBack)adjust+='<label class="rv-check"><input type="checkbox" id="rvShow" '+(r.skip?'':'checked')+'> Boşluğu göster</label>';
 if(!r.skip){
  adjust+=rvSummary(r,rvSetout(basePoly,rows).items);
 adjust+='<label>'+(r.network?.bath?'Banyonun çıkış yönü':r.network?'Ortak çıkış yönü':'Çıkış yönü')+'<select id="rvSide">'+wpOption(Object.entries(rvDirections).filter(([k])=>!r.manual||k!=='auto'),r.bath?.mode!=='base'&&r.bath?.dir||r.dir)+'</select></label>';
 const combined=r.network?.bath&&r.bath.mode==='one';
 adjust+=pair(field('Width',combined?(r.network.flat?'Kanal eni · cm':'Ağız eni · cm'):'Boşluk eni · cm',r.en),field('Depth',combined?'Ortak derinlik · cm':'Derinlik · cm',r.depth));
 if(combined&&r.bath.canPair)adjust+=field('BranchWidth',r.network.flat?'Yan kol gerekirse eni · cm':'Duş / lavabo kol eni · cm',r.network.branchEn);
 if(r.manual)adjust+=field('Len','Kol boyu · cm',r.len);

 adjust+=button('Save','Ölçüleri uygula',true);
 if(r.manual)adjust+=button('Continue','Ucundan devam et');
 }
 adjust+=button('Clear',r.manual?'Elle çizimi sil':'Ürün önerisine dön');
 s+=rvBathPanel(rows,r,button);
 s+=r.manual?adjust:'<details class="rv-tools" id="rvAdvanced" '+($('rvAdvanced')?.open?'open':'')+'><summary>Çıkış ölçüleri, yön ve derinlik</summary><div class="rv-more">'+adjust+'</div></details>';
 return s+button('Draw','＋ Elle boşluk çiz')+'</div>';
}
function rvFlush(forceDistance=false){
 if(!rvActive()||!$('rv')||rvNext)return true;
 const dirty=id=>{const n=$('rv'+id);return n&&n.dataset.initial!==n.value};
 const r=rvCurrent();if(!r)return true;
 const n=(id,signed=false,nullable=false)=>{
  const t=$('rv'+id).value.trim();if(!t&&nullable)return null;
  const v=digits(t,signed);
  if(!t||!Number.isFinite(v)||Math.abs(v)>100000||!signed&&v<=0)throw Error('Ölçüyü kontrol edin.');
  if(r.device||id==='Dx'||id==='Dy')return rvRound(v);
  if(!signed&&rvCm(v)<1)throw Error('En az 1 cm girin.');return rvCm(v)
 };
 try{
  if($('rvDistance')&&(forceDistance||dirty('Distance'))){
   const n=$('rvDistance'),h=rvChosen(r);
   const gap=r.network?.compact?digits(n.value):n.valueAsNumber;
   if(!h||!n.value||!n.validity.valid||!Number.isFinite(gap)||gap<0||Math.abs(wpRound(gap)-gap)>.00001||!r.network?.compact&&!Number.isInteger(gap)){
    n.value=n.dataset.initial;throw Error(r.network?.compact?'Mesafeyi en fazla iki ondalıkla cm olarak girin.':'Duvar mesafesini sıfır veya pozitif tam cm girin.')
   }
   if(!rvApplyTrack({dir:h.dir,gap})){n.value=n.dataset.initial;return false}
  }
  const gap=dirty('Gap')?n('Gap'):null;
  if(gap!==null&&(!$('rvGap').validity.valid||gap>40))throw Error('Net aralık 1–40 cm olmalı.');
  let pos=null;const v={};
  if(dirty('X')||dirty('Y')){
   if(!r.f||r.f.locked||r.fixed||rvFree!==r.key)throw Error('Ürün kilitli.');
   const [a,b]=rvClearance(r.f);
   const target=(val,side,id)=>dirty(id)?rvRound(val-side.sign*(digits($('rv'+id).value)-side.value)):val;
   const x=target(r.f.x,a,'X'),y=target(r.f.y,b,'Y');
   const issue=rvValidate(r.f,{x,y});if(issue)throw Error(issue);
   pos={id:r.f.id,x,y}
  }
  if(r.device){
   if(!pos&&!dirty('InNote')&&!dirty('OutNote'))return true;
   return wpEdit(d=>{
    if(pos)rvMoves=rvMoves.filter(a=>a.id!==r.f.id).concat({...pos,angle:r.f.angle});
    for(const [id,p] of [['InNote',r.water],['OutNote',r.drain]])if(p&&dirty(id)){
     const a=d.points.find(q=>q.id===p.id);if(a)a.note=$('rv'+id).value.trim();
    }
   });
  }
  if(dirty('Side'))v.dir=$('rvSide').value;
  for(const [id,field] of [['Width','en'],['BranchWidth','branchWidth'],['Depth','depth'],['Len','len'],['Dx','dx'],['Dy','dy']]){
   if(dirty(id))v[field]=n(id,id==='Dx'||id==='Dy',id==='Depth')
  }
  if(dirty('EdgeX')||dirty('EdgeY')){
   const a=digits($('rvEdgeX').value),b=digits($('rvEdgeY').value);
   if(r.pan){
    Object.assign(v,rvPanDelta(r,a,b));
    if(r.wcBack&&dirty('EdgeY')){
     if(!Number.isFinite(b)||b<=0||b>300)throw Error('Yüksekliği bitmiş zeminden cm olarak girin.');
     v.wcHeight=rvRound(b)
    }
   }else{
   if(a>r.f.w||b>r.f.d)throw Error('Gider ürünün içinde kalmalı.');
   const p=BathPorts.corner(r.f).at(a,b),result=rvDrainDraft(r,p);
   if(!result)throw Error('Bu ölçüyle bağlantı kurulamıyor. Önceki gider yeri korundu.');
   Object.assign(v,result.offset)
   }
  }
  if((Object.keys(v).length||pos)&&!rvSave(r,v,false,pos))return false;
  return gap===null||rvSetBath('pair',gap)
 }catch(e){fdNotice(e.message);return false}
}
function rvBind(){
 rvBathBind();rvTrackBind();
 $('rv').querySelectorAll('input,select').forEach(n=>n.dataset.initial=n.value);
 if($('rvLock')&&(rvCurrent()?.f?.locked||rvCurrent()?.fixed))$('rvLock').disabled=true;
 const r=rvCurrent(),on=(key,fn,type='onclick')=>{const n=$('rv'+key);if(n)n[type]=()=>{try{if(key!=='Clear'&&!rvFlush())return;fn(n)}catch(e){fdNotice(e.message)}}};
 const get=(id,allowNegative=false,optional=false)=>{
  const v=$('rv'+id).value.trim();if(!v&&optional)return null;
  const x=digits(v,allowNegative);
  if(!v||!Number.isFinite(x)||(!allowNegative&&x<=0)||Math.abs(x)>100000)throw Error('Ölçüleri kontrol edin.');
  return x
 };
 on('Machine',()=>{
  const target=rvCurrent()?.device?rvCurrent():rvChoices(serviceModel).find(a=>a.device);
  if(!target)return;
  rvPicked=null;rvKey=target.key;rvFree='';refresh();rvFocusArea(target);$('wp').parentElement.scrollTop=0;
 });
 on('Widen',()=>{
  const row=rvCurrent(),en=rvBandWidth(row,rvChosen(row));
  if(en)rvSave(row,{en})
 });
 on('Merge',()=>$('rv').querySelector('[data-bath-mode="one"]')?.click());
 on('Choose',n=>{rvPicked=null;rvKey=n.value;rvFree='';refresh();if(view.scale>1.25)rvFocusArea(rvCurrent())},'onchange');
 on('Draw',()=>{rvPicked=null;rvFirst=null;rvFree='';rvNext=!rvNext;refresh()});
 on('Pen',n=>{try{rvWidth=Math.max(1,rvCm(get('Pen')))}finally{n.value=numTR(rvWidth)}},'onchange');
 on('Lock',()=>{rvPicked=null;rvFree=r.key;refresh()});
 on('Drain',()=>{rvPicked=null;rvFree='';refresh()});
 on('Channel',()=>{rvPicked={key:r.route.key,part:r.route.handles[0]?.part||'diagonal'};rvFree='';refresh()});
 for(const [id,flag] of [['Square',false],['Slant',true]])on(id,()=>{
  const row=rvCurrent();if(flag===!!row.network?.diagonal)return;
  if(rvApplyTrack(flag||null,row,{part:'diagonal'})){rvPicked=null;rvFree='';refresh()}
 });
 on('Zoom',()=>rvFocusArea(r));
 for(const [id,water] of [['LinkIn',true],['LinkOut',false]])on(id,()=>{
  const row=rvCurrent(),q=row?.f;if(!row?.device||q.locked)return;
  const old=water?row.water:row.drain;
  if(old&&old.method!=='Aday'&&!confirm('Bu noktaya ait '+old.method+' tanımı kaldırılacak. Bağlantı numarası, hatları ve notu korunacak. Makineye bağlansın mı?'))return;
  wpEdit(d=>{
   let point=d.points.find(a=>a.source===(water?feedId(q):q.id));
   if(!point){
    point={id:wpId(d),label:water?'Makine su girişi':'Makine gideri',system:water?'Temiz su':'Atık su',source:water?feedId(q):q.id};
    d.points.push(point)
   }
   point.method='Aday';point.origin='Makine';
   rvAlign(d,[],rvFixtures())
  })
 });
 on('Dock',()=>{
  const q=rvCurrent()?.f;if(!q||q.locked)return;
  const room=rvRoom(q,serviceModel.rooms),walls=fdWalls().filter(w=>!w.ver);
  if(!room)return fdNotice('Önce makineyi odanın içine taşıyın.');
  const faces={...rvWallFaces(q,'x',room,walls),...rvWallFaces(q,'y',room,walls)};
  const options=['top','right','bottom','left'].flatMap((d,i)=>{
   if(faces[d]==null)return [];
   const ax=i%2?'x':'y',a={id:q.id,x:q.x,y:q.y,angle:i*90};
   a[ax]=rvRound(faces[d]-rvDirSign(d)*q.d/2);
   if(rvValidate(q,a)||BathPorts.connection({...q,...a}).issue)return [];
   return [{a,distance:Math.abs(a[ax]-q[ax]),keep:(q.angle||0)===a.angle}]
  }).sort((a,b)=>a.distance-b.distance||Number(b.keep)-Number(a.keep));
  if(!options.length)return fdNotice('Bu hizada uygun duvar yok. Makineyi kaydırıp tekrar deneyin.');
  const a=options[0].a;
  mutate(()=>{rvMoves=rvMoves.filter(t=>t.id!==q.id).concat(a)})
 });
 on('Turn',()=>{
  const q=rvCurrent().f;
  if(q.locked||rvFree!==r.key)return;
  const a={id:q.id,x:q.x,y:q.y,angle:((q.angle||0)+90)%360};
  // Keep a touching side flush on a quarter turn of a rectangular model.
  const u=extents(rvFoot(q)),v=extents(rvFoot({...q,...a}));
  for(const m of rvClearance(q))if(Math.abs(m.value)<.001){
   const k=m.d[0],ax=['l','r'].includes(k)?'x':'y';a[ax]=rvRound(a[ax]+u[k]-v[k])
  }
  const issue=rvValidate(q,a);if(issue)return fdNotice(issue);
  mutate(()=>{rvMoves=rvMoves.filter(t=>t.id!==q.id).concat(a)});
 });
 for(const [id,point] of [['In',r?.water],['Out',r?.drain]])if(point){
  for(const via of ['Point','Line'])on(id+via,()=>{
   wpSel=point.id;wpTool='';rvReset();wpTab=via==='Point'?'Noktalar':'Hatlar';
   wpLink=via==='Line'?{system:point.system,from:id==='Out'?point.id:'',to:id==='In'?point.id:''}:null;
   refresh();$('wp').parentElement.scrollTop=0;
  });
 }
 for(const [key,back] of [['PanFloor',false],['PanBack',true]])on(key,()=>{
  const q=rvCurrent();if(!q.pan||q.fixed)return;
  rvPicked=null;rvFree='';
  if(back===q.wcBack)return refresh();
  rvSave(q,{wcOutlet:back?'back':'floor'});
  fdNotice(back?'Arkadan çıkış seçildi. Duvardaki giderin yüksekliğini girin.':'Alttan çıkış seçildi. Zemin giderini kontrol edin.')
 });
 on('PanAxis',()=>{const q=rvCurrent();if(q.wcBack)rvSave(q,{wcLateral:0});else rvSetPort(q,{x:0,y:q.dy})});
 on('PanExample',()=>{
  const q=rvCurrent();
  if(q.wcBack)return rvSave(q,{wcHeight:18});
  const value=rvPanDelta(q,q.f.w/2+q.dx,21);rvSave(q,value)
 });
 on('Near',()=>rvSetPort(rvCurrent(),BathPorts.near(r.f)));
 on('Center',()=>rvSetPort(rvCurrent(),{x:0,y:0}));
 on('DrainApply',()=>fdNotice('Gider taslağı güncellendi.'));
 on('Move',()=>fdNotice('Taslak konumu güncellendi.'));
 on('Show',n=>rvSave(r,{hide:!n.checked}),'onchange');
 on('Clear',()=>{rvFree='';rvSave(r,{},true)});
 on('Paper',()=>wpDialog(true,true));
 on('Continue',()=>{rvWidth=rvCurrent().en;rvFirst={...rvCurrent().end};rvNext=true;refresh()});
 on('Save',()=>{
  if($('rvWiden'))$('wp').parentElement.scrollTop=0;
  fdNotice(r.device?'Notlar taslağa kaydedildi.':'Taslak ölçüleri güncellendi.')
 });

}
function rvSymbol(c,f,x,y,k,opacity,drainOverlay=false){
 c.save();c.globalAlpha=opacity;
 if(f.paths){
  c.strokeStyle='#345568';c.lineWidth=1;
  for(const pts of f.paths){c.beginPath();pts.forEach(([a,b],i)=>c[i?'lineTo':'moveTo'](x+(a-f.x)*k,y+(b-f.y)*k));c.stroke()}
 }else{
  c.translate(x,y);c.rotate((f.angle||0)*Math.PI/180);c.scale(f.mirror?-k:k,k);c.translate(-f.w/2,-f.d/2);
  c.lineWidth=1.45/k;c.strokeStyle='#234256';
  PlanLibraryCore.draw(c,f,{fixture:'#fff',wood:'#edf1f3',fabric:'#f3f7f9',ink:'#264f64',shadow:false},{technical:true,drainOverlay})
 }
 c.restore()
}
// Common set-out geometry in plan cm. Measure real slab edges from their left/lower endpoint.
function rvSetout(poly,rows){
 const eps=.00001,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const pts=poly.filter((a,i)=>{
  const b=poly[(i+1)%poly.length],p=poly[(i+poly.length-1)%poly.length];
  return Math.abs((a.x-p.x)*(b.y-a.y)-(a.y-p.y)*(b.x-a.x))>eps
 });
 const edges=pts.map((p,i)=>{
  const q=pts[(i+1)%pts.length],len=dist(p,q),dx=q.x-p.x,dy=q.y-p.y,vert=Math.abs(dx)<eps,horiz=Math.abs(dy)<eps;
  const [a,b]=(vert?dy<0:dx>0)?[p,q]:[q,p];
  const origin=vert?'alttan':'soldan';
  return {a,b,i,len,vert,horiz,origin,tag:'K'+(i+1),vx:(b.x-a.x)/len,vy:(b.y-a.y)/len}
 });
 const axisRect=edges.length===4&&edges.every(e=>e.horiz||e.vert);
 // Two crossing checks, using actual nonadjacent vertices instead of the site's bounding box.
 const cross=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
 const spans=[];
 const step=Math.max(1,Math.ceil(pts.length/96));
 for(let i=0;i<pts.length;i+=step)for(let j=i+2;j<pts.length;j+=step){
  if(!i&&j===pts.length-1)continue;
  const a=pts[i],b=pts[j],len=dist(a,b);
  spans.push({a,b,len})
 }
 spans.sort((p,q)=>q.len-p.len);
 const diags=[];
 if(spans.length){
  const d=spans[0];diags.push(d);
  const cut=spans.find(({a,b})=>cross(d.a,d.b,a)*cross(d.a,d.b,b)<-eps&&cross(a,b,d.a)*cross(a,b,d.b)<-eps);
  if(cut)diags.push(cut)
 }
 const items=rvRuns(rows).map(r=>{
  const dx=r.end.x-r.p.x,dy=r.end.y-r.p.y;
  const hits=[];
  if(r.len>eps)for(const e of edges){
   const det=dx*e.vy-dy*e.vx;
   if(Math.abs(det)<eps)continue;
   const ox=e.a.x-r.p.x,oy=e.a.y-r.p.y;
   const t=(ox*e.vy-oy*e.vx)/det,mid=(ox*dy-oy*dx)/det;
   if(t< -eps||t>1+eps||mid< -eps||mid>e.len+eps)continue;
   // Clip the edge to the actual hatched rectangle. An oblique cut can have a different mouth width.
   let lo=0,hi=e.len;
   for(const [x,v,min,w] of [[e.a.x,e.vx,r.box.x,r.box.w],[e.a.y,e.vy,r.box.y,r.box.h]]){
    if(Math.abs(v)<eps)continue;
    const m=(min-x)/v,n=(min+w-x)/v;
    lo=Math.max(lo,Math.min(m,n));hi=Math.min(hi,Math.max(m,n))
   }
   if(hi-lo>eps)hits.push({e,t,mid,lo,hi})
  }
  const hit=hits.sort((a,b)=>b.t-a.t)[0],e=hit?.e;
  const normal=!!hit&&(e.horiz||e.vert)&&Math.abs(hit.hi-hit.lo-r.en)<eps&&Math.abs(hit.t-1)<eps&&hits.length===1;
  const side=e=>e.vert?(e.a.x===Math.min(...pts.map(v=>v.x))?'Sol':'Sağ'):(e.a.y===Math.min(...pts.map(v=>v.y))?'Üst':'Alt');
  for(const h of hits)h.label=axisRect?side(h.e):h.e.tag;
  const ts=[0,...hits.map(h=>Math.min(1,Math.max(0,h.t))),1].sort((a,b)=>a-b);
  let inside=0;
  for(let i=1;i<ts.length;i++){
   const t=(ts[i-1]+ts[i])/2;
   if(ts[i]>ts[i-1]&&rvInside({x:r.p.x+t*dx,y:r.p.y+t*dy},poly))inside+=(ts[i]-ts[i-1])*r.len
  }
  const partial=hit&&Math.abs((hit.hi-hit.lo)*Math.abs(dx*e.vy-dy*e.vx)/r.len-r.en)>eps;
  const face=hits.length>1?hits.length+' kenar kesişimi':e?hit.label+(axisRect?' kenar · ':' kenarı · ')+e.origin:'O noktasından';
  return {r,hit,hits,normal,face,partial,inside}
 });
 return {edges,diags,axisRect,items}
}
function rvChains(items){
 const chains=[];
 for(const {hits} of items)for(const hit of hits){
  const {lo,hi,e}=hit;
  let q=chains.find(v=>v.e===e);
  if(!q){q={e,spans:[]};chains.push(q)}
  q.spans.push([lo,hi])
 }
 for(const q of chains){
  const merged=[];
  for(const [lo,hi] of q.spans.sort((a,b)=>a[0]-b[0])){
   const last=merged.at(-1);
   if(last&&lo<=last[1]+.00001)last[1]=Math.max(last[1],hi);else merged.push([lo,hi])
  }
  q.spans=merged;
  q.ticks=[0,...merged.flat(),q.e.len].filter((v,i,a)=>!i||v-a[i-1]>.00001)
 }
 return chains
}
// Intersect the actual exposed cut at the level of each terminal drain.
// Starting at the end of that section avoids double-counting a half-width.
function rvSiteDimensions(r,poly){
 if(!r.f||r.skip||r.unrouted||!r.len)return [];
 const dims=[],along=['left','right'].includes(r.side)?'x':'y',across=rvOtherAxis(along);
 const far=rvDrains(r).reduce((a,b)=>a.reach>b.reach?a:b);
 if(r.network&&r.network.pts.length>=2){
  const dirs=across==='x'?['left','right']:['top','bottom'];
  const p=far.p,spans=[];
  for(const box of rvBoxes(r)){
   const points=rvCorners(box),hits=[];
   points.forEach((a,i)=>{
    const b=points[(i+1)%points.length],u=a[along]-p[along],v=b[along]-p[along];
    if(Math.abs(u)<.00001)hits.push(a[across]);
    if(u*v<0)hits.push(a[across]+(b[across]-a[across])*u/(u-v))
   });
   if(hits.length)spans.push([Math.min(...hits),Math.max(...hits)])
  }
  let low=p[across],high=low;
  for(let i=0;i<spans.length;i++)for(const [a,b] of spans)if(a<=high+.001&&b>=low-.001){low=Math.min(low,a);high=Math.max(high,b)}
  if(high-low>.001)for(const [i,dir] of dirs.entries()){
   const start={...p,[across]:i?high:low},hit=rvExit(start,poly,dir);
   if(hit&&rvInside({...start,[across]:start[across]+rvDirSign(dir)*.01},poly))dims.push({start,end:hit.end,dir,code:far.code,length:hit.len,kind:'edge'})
  }
 }
 if(dims.length===2){
  const [a,b]=dims,first=a.end[across],last=b.end[across],total=rvCm(last-first);
  a.length=across==='x'?rvCm(a.start[across]-first):total-rvCm(last-a.start[across]);
  b.length=across==='x'?total-rvCm(b.start[across]-first):rvCm(last-b.start[across])
 }
 return dims
}
// Reference both readings to the same exposed slab edge, using the actual
// terminal strip. A diagonal or a drain on a straight trunk has no such face.
function rvTurnDepth(r,poly){
 if(!r.network||r.network.diagonal||r.skip||r.unrouted||!r.len||r.network.pts.length<2)return null;
 const far=rvDrains(r).reduce((a,b)=>a.reach>b.reach?a:b),p=far.p,dir=r.side;
 const ax=['left','right'].includes(dir)?'x':'y',cr=rvOtherAxis(ax),sign=rvDirSign(dir);
 const size=a=>a==='x'?'w':'h',lo=(b,a)=>b[a],hi=(b,a)=>b[a]+b[size(a)];
 const candidates=r.network.legs.filter(l=>!l.along&&l.box&&Math.abs(l.p[cr]-l.end[cr])>.001
   &&[ax,cr].every(a=>p[a]>=lo(l.box,a)-.001&&p[a]<=hi(l.box,a)+.001));
 const leg=candidates.sort((a,b)=>b.box[size(cr)]-a.box[size(cr)])[0];
 if(!leg)return null;
 const b=leg.box,face=sign<0?lo(b,ax):hi(b,ax);
 const center=rvExit(p,poly,dir),near=rvExit({...p,[ax]:face},poly,dir);
 if(!center||!near||Math.abs(center.end[ax]-near.end[ax])>.001||near.len>=center.len-.001)return null;
 const elbow=Math.abs(leg.p[cr]-p[cr])>Math.abs(leg.end[cr]-p[cr])?leg.p:leg.end;
 const side=Math.sign(p[cr]-elbow[cr]),anchor=elbow[cr];
 return {dir,ax,cr,anchor,side,code:far.code,center:center.len,near:near.len,edge:center.end[ax],p,face,half:r.en/2}
}
const rvExactCm=n=>numTR(wpRound(n))+' cm';
function rvDepthMarks(r,poly){
 const d=rvTurnDepth(r,poly);
 if(!d)return [];
 return ['center','near'].map((key,i)=>({
  kind:'depth',key,dir:d.dir,code:d.code,length:d[key],text:(i?'Kanal kenarı ':'Gider merkezi ')+rvExactCm(d[key]),
  start:{...d.p,[d.ax]:i?d.face:d.p[d.ax]},end:{...d.p,[d.ax]:d.edge},
  anchor:d.anchor,side:i?d.side:-d.side,half:d.half
 }))
}
function rvSetoutLabels(rows,poly){
 const dims=[];
 for(const r of rvRuns(rows))dims.push(...rvSiteDimensions(r,poly),...rvDepthMarks(r,poly));
 for(const r of rows)if(rvToilet(r)&&!r.skip&&!r.unrouted&&r.len){
  const hit=rvExit(r.p,poly,r.side);
  if(hit)dims.push({start:r.p,end:hit.end,dir:r.side,code:r.code,length:hit.len,kind:'wc',half:r.en/2})
 }
 return dims
}

function rvFieldMarks(rows,note,labels,shown){
 ctx.save();
 const color=document.body.classList.contains('at-light')?'#b5332b':'#ff9b85';
 ctx.strokeStyle=color;ctx.lineWidth=1.2;
 const line=(a,b)=>{ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke()};
 const tick=p=>line({x:p.x-4,y:p.y+4},{x:p.x+4,y:p.y-4});
 const places=[];
 const marks=rvSetoutLabels(rows,basePoly).sort((a,b)=>Number(b.kind==='wc')-Number(a.kind==='wc'));
  for(const dim of marks){
  const a=at(dim.start),b=at(dim.end),wc=dim.kind==='wc',vert=a.x===b.x;
  const axis=vert?'y':'x',cross=vert?'x':'y',side=rvDirSign(dim.dir),size=vert?height:width;
  const depth=dim.kind==='depth';
  const offset=depth?(dim.anchor-dim.start[cross])*view.scale+dim.side*(dim.half*view.scale+(vert?view.scale<.9&&dim.key==='near'?155:77:43)):wc?dim.half*view.scale+(view.scale<.8?62:24):0;
  const pos=a[cross]+offset;
  if(pos<0||pos>(vert?width:height))continue;
  const u={...a,[cross]:pos},v={...b,[cross]:pos};
  if(Math.min(a[axis],b[axis])>size||Math.max(a[axis],b[axis])<0)continue;
  if(depth){
   const distance=Math.abs(b[axis]-a[axis]);
   const stop=dim.key==='near'&&Math.abs(a[cross]-pos)>10&&Math.sign(a[cross]-pos)===dim.side?u:a;
   line(stop,u);if(distance>4)line(b,v)
  }else if(wc){line(a,u);line(b,v)}
  line(u,v);tick(u);tick(v);
  const low=Math.max(0,Math.min(a[axis],b[axis])),high=Math.min(size,Math.max(a[axis],b[axis]));
  const txt=depth?(view.scale<.9?(dim.key==='center'?'Merkez ':'Kenar ')+rvExactCm(dim.length):dim.text):rvMeasure(dim.length),cut=b[axis]<0||b[axis]>size;
  const words=cut?(side<0?(vert?'↑ ':'← '):'')+txt+(side>0?(vert?' ↓':' →'):''):txt;
  const w=words.length*3.6+9;
  const center=depth?low+(high-low)*(dim.key==="near"?.55:.69):wc&&high-low<36?Math.max(a[axis],b[axis])+13:(low+high)/2;
  let p={[axis]:center,[cross]:pos};
  if(!depth&&!wc&&high-low<2*w+8)p[cross]+=23;
  p.x=Math.max(w+4,Math.min(width-w-4,p.x));p.y=Math.max(14,Math.min(height-16,p.y));
  if(p.x-w<440&&p.y>height-52)p.y=height-54;
  const blocked=[...labels,...shown,...places,...rows.filter(v=>!v.skip&&v.p).map(v=>({...at(v.p),w:10}))];
  const clash=pt=>blocked.some(q=>Math.abs(q.x-pt.x)<(q.w||17)+w&&Math.abs(q.y-pt.y)<(q.h||11)+11);
  if(clash(p)){
   const t=p;
   const step=vert?24:2*w+6;
   for(const delta of [step,-step,step*2,-2*step,3*step,-3*step,4*step,-4*step,5*step,-5*step]){
    const n={...t,[axis]:t[axis]+delta};
    if(n.x<w+4||n.y<15||n.x>width-w-4||n.y>height-16||clash(n))continue;
    if(n[axis]<low||n[axis]>high)line(n[axis]<low?(u[axis]<v[axis]?u:v):(u[axis]>v[axis]?u:v),n);
    p=n;break
   }
  }
  places.push({...p,w,words})
 }
 for(const item of places)note(item,item.words,color);
 ctx.restore()
}
function rvPaint(m){
 let rows=drag?.preview||m.reservations,fixtures=m.fixtures;
 if(drag?.reserve&&drag.next){
  const r=drag.reserve,q=rvDelta();
  if(r.f){
   fixtures=fixtures.map(f=>f.id===r.f.id?rvShift(f,q):f);
   rows=rvModel(fixtures,wpData(),basePoly,posts,m.rooms)
  }else rows=rows.map(a=>a===r?{...a,p:q,end:{x:a.end.x+q.x-a.p.x,y:a.end.y+q.y-a.p.y},box:{...a.box,x:a.box.x+q.x-a.p.x,y:a.box.y+q.y-a.p.y}}:a)
 }
 const light=document.body.classList.contains('at-light'),k=view.scale;
 const tint=light?'#0a655d':'#77eed7',rust=light?'#a7470c':'#ffbf70';
 const shown=[];
 const note=(p,s,c)=>{shown.push({x:p.x,y:p.y,w:String(s).length*4.1+9,h:13});ctx.save();ctx.font='600 12px Segoe UI';ctx.textAlign='center';ctx.textBaseline='middle';const w=ctx.measureText(s).width+12;ctx.fillStyle=light?'#fffffff2':'#183348f0';ctx.fillRect(p.x-w/2,p.y-10,w,20);ctx.fillStyle=c;ctx.fillText(s,p.x,p.y);ctx.restore()};
 ctx.save();
 const measured=[],fieldMarks=rvSetoutLabels(rows,basePoly);
 const layout=rvSetout(basePoly,rows);
 rvLiveFields(m,rows,fixtures,layout);

 if(!rvNext&&!rows.find(r=>r.key===rvKey)?.network?.bath)for(const [i,d] of layout.diags.entries()){
  let a=at(d.a),b=at(d.b);
  if(a.x>b.x)[a,b]=[b,a];
  ctx.save();ctx.strokeStyle=light?'#567286aa':'#b5cfdf99';ctx.lineWidth=1;ctx.setLineDash([6,5]);ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
  const choices=[.27,.72,.38,.63,.2,.8,.14,.86].map(t=>{
   const x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t;
   const clearance=Math.min(99,...layout.items.flatMap(q=>rvBoxes(q.r)).map(box=>{
    const ring=rvCorners(box).map(a=>at(a)),p={x,y};
    if(rvInside(p,ring))return 0;
    return Math.min(...ring.map((a,i)=>{const b=ring[(i+1)%ring.length],q=D.projection(p,a,b);return Math.hypot(x-q.x,y-q.y)}))
   }),...fixtures.map(f=>{
    const b=extents(rvFoot(f).map(p=>at(p)));
    return Math.hypot(Math.max(b.l-x,0,x-b.r),Math.max(b.t-y,0,y-b.b))
   }),...fieldMarks.map(g=>{const a=at(g.start),b=at(g.end);if(g.kind==='depth'){
     const col=a.x===b.x?'x':'y',n=a[col]+(g.anchor-g.start[col])*k+g.side*(g.half*k+(col==='x'?k<.9&&g.key==='near'?155:77:43));
     return Math.abs((col==='x'?x:y)-n)
    }return a.x===b.x?Math.abs(x-a.x):Math.abs(y-a.y)}),...layout.items.map(q=>Math.hypot(at(q.r.p).x-x,at(q.r.p).y-y)));
   return {t,clearance:x>54&&x<width-54&&y>44&&y<height-44?clearance:-1}
  });
  const best=choices.sort((a,b)=>b.clearance-a.clearance)[0],pos=best.t;
  if(best.clearance>=45&&k*d.len>195){
   measured.push({x:a.x+(b.x-a.x)*pos,y:a.y+(b.y-a.y)*pos,w:45,h:42});
   ctx.translate(a.x+(b.x-a.x)*pos,a.y+(b.y-a.y)*pos);ctx.rotate(Math.atan2(b.y-a.y,b.x-a.x));
   note({x:0,y:0},'Ç'+(i+1)+'  '+rvMeasure(d.len),light?'#425e73':'#b5cfdf');shown.pop();shown.push(measured.at(-1))
  }
  ctx.restore()
 }
 for(const f of fixtures){const a=at(f);rvSymbol(ctx,f,a.x,a.y,k,.46,rows.some(r=>r.f?.id===f.id&&!r.skip&&r.len))}
 ctx.save();path(basePoly);ctx.clip();
 ctx.beginPath();
 for(const {r} of layout.items)for(const box of rvBoxes(r)){
  if(box.poly){
   const loop=box.poly.slice();
   if(loop.reduce((s,p,i)=>{const q=loop[(i+1)%loop.length];return s+p.x*q.y-p.y*q.x},0)<0)loop.reverse();
   loop.forEach((p,i)=>{const a=at(p);if(i)ctx.lineTo(a.x,a.y);else ctx.moveTo(a.x,a.y)});ctx.closePath()
  }else{const a=at(box);ctx.rect(a.x,a.y,box.w*k,box.h*k)}
 }
 ctx.fillStyle='#f5a43745';ctx.fill();ctx.clip();ctx.beginPath();
 for(let i=-height;i<width;i+=7){ctx.moveTo(i,height);ctx.lineTo(i+height,0)}
 ctx.strokeStyle=rust;ctx.lineWidth=1;ctx.stroke();ctx.restore();
 const labels=[];
 for(const r of rows.concat(rvChoices(m,fixtures).filter(a=>a.device))){
  const a=at(r.p),active=r.key===rvKey,c=active?tint:rust;
  if(r.device){
   const o=at(r.f);
   note(o,r.code,tint);
   if(active){
    const d=fixtureDrain(r.f,wpData());
    for(const [p,color] of [[r.drain&&(r.drain.method!=='Aday'||/Elle/.test(r.drain.origin))?r.drain:rvAxes(r.f,d.x,d.y),'#c27227'],[r.water&&(r.water.method!=='Aday'||/Elle/.test(r.water.origin))?r.water:BathPorts.connection(r.f).pos,'#1471bf']]){
     const t=at(p);ctx.beginPath();ctx.arc(t.x,t.y,5,0,2*Math.PI);ctx.fillStyle=color;ctx.fill();ctx.strokeStyle='white';ctx.lineWidth=1;ctx.stroke();
    }
   }
  }
  if(!r.skip&&r.len){
   if(!r.network||r.key===r.network.key){
     const on=active||r.network?.pts.some(p=>p.key===rvKey);
     ctx.strokeStyle=on?tint:rust;ctx.lineWidth=on?2:1;ctx.beginPath();
     for(const [x,y,u,v] of rvRim(r)){
      const p=at({x,y}),q=at({x:u,y:v});ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y)
     }
     ctx.stroke()
    }
   ctx.fillStyle=c;ctx.beginPath();ctx.arc(a.x,a.y,4,0,2*Math.PI);ctx.fill();
   let x=a.x+(r.p.x>(bounds.l+bounds.r)/2?-32:32),y=a.y-18;
   if(k<.9&&!rvToilet(r)&&['top','bottom'].includes(r.side)&&Math.abs(a.y-at(r.end).y)<45){x=a.x-32;y=a.y+14}
   if(rvToilet(r)){
    if(['top','bottom'].includes(r.side)){x=a.x+(k<.9?1:-1)*(r.en*k/2+25);y=a.y+(r.side==='top'?(k<.9?25:17):-17)}
    else {y=a.y-r.en*k/2-19;x=a.x+(r.side==='left'?23:-23)}
   }
   const grip=rvChosen(r);
   if(grip){
    const pos=at({[grip.axis]:grip.c,[rvOtherAxis(grip.axis)]:(grip.lo+grip.hi)/2});
    if(grip.axis==='x'&&Math.abs(x-pos.x)<25)x=pos.x+(x<pos.x?-28:28);
    if(grip.axis==='y'&&Math.abs(y-pos.y)<15)y=pos.y+(y<pos.y?-20:20)
   }
   for(let i=0;i<10;i++){
    if(!labels.some(n=>Math.abs(n.x-x)<41&&Math.abs(n.y-y)<22)&&!rows.some(n=>!n.skip&&n.p&&Math.abs(at(n.p).x-x)<22&&Math.abs(at(n.p).y-y)<17))break;
    y+=23
   }
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a.x,a.y);ctx.stroke();labels.push({x,y,s:r.code,c})
  }
  if(active&&r.f){
   const o=at(r.f);ctx.save();ctx.translate(o.x,o.y);ctx.rotate((r.f.angle||0)*Math.PI/180);ctx.strokeStyle=tint;ctx.lineWidth=1.6;ctx.setLineDash(rvFree===r.key?[]:[4,3]);ctx.fillStyle='#0ba28b1a';ctx.fillRect(-r.f.w*k/2,-r.f.d*k/2,r.f.w*k,r.f.d*k);ctx.strokeRect(-r.f.w*k/2,-r.f.d*k/2,r.f.w*k,r.f.d*k);ctx.restore()
  }
 }

 const r=rows.find(v=>v.key===rvKey);
 if(r&&!r.skip&&!rvNext){
  const q=layout.items.find(t=>t.r.key===(r.network?.key||r.key));
  const a=at(r.p),b=at(r.end);
  const line=(p,d)=>{ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(d.x,d.y);ctx.stroke()};
  ctx.strokeStyle=tint;ctx.lineWidth=1.25;
  const clamp=(p,min,max)=>Math.max(min,Math.min(max,p));
  const lineNote=(x,y,s)=>{
   ctx.save();ctx.font='600 12px Segoe UI';const w=ctx.measureText(s).width/2+7;ctx.restore();
   const p={x:clamp(x,w,width-w),y:clamp(y,13,height-13)};
   if(rows.some(v=>!v.skip&&v.p&&Math.abs(at(v.p).x-p.x)<w+9&&Math.abs(at(v.p).y-p.y)<20)){
     p.x=clamp(p.x+(p.x<width/2?-1:1)*(w+23),w,width-w);
     line({x,y},p)
    }
    measured.push({...p,w,h:12,s});note(p,s,tint)
  };
  const f=rvMeasure;
  if(q?.hit&&q.normal){
   const {e,lo,hi}=q.hit,vert=e.vert;
   const anchor=at(e.a),sign=r.side==='right'||r.side==='bottom'?1:-1;
   const space=vert?(sign>0?width-anchor.x:anchor.x):(sign>0?height-anchor.y:anchor.y);
   const dir=sign*(space<(vert?75:31)?-1:1);
   const pos=(n,h)=>({x:anchor.x+e.vx*n*k+(vert?h*dir:0),y:anchor.y+e.vy*n*k+(vert?0:h*dir)});
   const tick=p=>line({x:p.x-3.5,y:p.y+3.5},{x:p.x+3.5,y:p.y-3.5});
   const within=p=>p.x>0&&p.x<width&&p.y>0&&p.y<height;
   const drawNote=(p,s)=>{if(within(p))lineNote(p.x,p.y,s)};
   const visible=vert?anchor.x>0&&anchor.x<width:anchor.y>0&&anchor.y<height;
   const linked=r.network?.bath&&layout.items.filter(t=>t.normal&&t.hit.e===e&&t.r.network?.bath&&t.r.bath.id===r.bath.id).sort((a,b)=>a.hit.lo-b.hit.lo);
   if(visible&&linked&&space>(vert?122:80)){
    const low=linked[0].hit,high=linked.at(-1).hit;
    const points=linked.flatMap(t=>[t.hit.lo,t.hit.hi]);
    const spacing=vert?26:66;
    const center=(low.hi+high.lo)/2;
    const gap=linked.length===2;
    const base=gap?[Math.min(low.lo,center-2*spacing/k),Math.min(low.hi,center-spacing/k),Math.max(high.lo,center+spacing/k),Math.max(high.hi,center+2*spacing/k)]:
     [Math.min(low.lo,center-spacing/(2*k)),Math.max(low.hi,center+spacing/(2*k))];
    ctx.save();
    for(const [i,t] of points.entries()){
     const p=pos(t,0),u=pos(t,10),v=pos(base[i],vert?46:39);
     line(p,u);line(u,v);tick(p);drawNote(pos(base[i],vert?78:55),f(t))
    }
    if(gap){
     ctx.strokeStyle=rust;ctx.setLineDash([3,2]);line(pos(center,0),pos(center,vert?39:32));
     note(pos(center,vert?79:49),f(high.lo-low.hi)+' net',rust)
    }
    ctx.restore()
   }else if(visible){
    const chain=rvChains(layout.items).find(t=>t.e===e),d=vert?36:space<52&&space>=31?10:18;
    const ts=chain?.ticks||[0,lo,hi,e.len];
    ctx.save();
    ctx.strokeStyle=light?'#537181':'#a7c4d3';ctx.lineWidth=.9;
    line(pos(0,d),pos(e.len,d));
    for(const [i,t] of ts.entries()){
     line(pos(t,0),pos(t,d+6));tick(pos(t,d));
     if(!i)continue;
     const pre=ts[i-1],mid=pos((pre+t)/2,d);
     if(!chain?.spans.some(([l,h])=>l===pre&&h===t)&&(t-pre)*k>(vert?39:76)&&within(mid)&&Math.abs((pre+t-lo-hi)*k/2)>(vert?27:72)){
      const s=f(rvCm(t)-rvCm(pre));if(!rows.some(w=>!w.skip&&Math.abs(at(w.p).x-mid.x)<30&&Math.abs(at(w.p).y-mid.y)<16))note(mid,s,light?'#395367':'#d4e8f2')
     }
    }
    ctx.restore();
    const mid=pos((lo+hi)/2,d+(vert?32:space<52&&space>=31?12:22));
    line(pos(lo,0),pos(lo,d+6));line(pos(hi,0),pos(hi,d+6));
    tick(pos(lo,d));tick(pos(hi,d));
    drawNote(mid,f(rvCm(hi)-rvCm(lo)));
    if(chain)for(const [l,h] of chain.spans){
     const p=pos((h+l)/2,d+(vert?32:22));
     if(h<=lo||l>=hi){
      if(!vert&&k<.9&&Math.abs(p.x-mid.x)<56){
        p.x=mid.x+(p.x<mid.x?-56:56);p.y=mid.y;line(pos((l+h)/2,d),p)
       }
       if(!measured.some(a=>Math.abs(a.x-p.x)<a.w+28&&Math.abs(a.y-p.y)<22))drawNote(p,f(rvCm(h)-rvCm(l)))
     }
    }
    const origin=pos(0,vert?68:40);
    if(space>(vert?86:54)&&lo*k>(vert?45:90))drawNote(origin,vert?'0 cm ↑':'0 cm →')
   }
   const start=at(r.network?.flat?r.network.start:r.network?rvDrains(r).reduce((p,q)=>p.reach>q.reach?p:q).p:q.r.p),end=at(r.end);
   const lengths=rvTurnDepth(r,basePoly)||rvToilet(r)&&(!r.network||Math.abs(r.len-Math.hypot(r.p.x-r.end.x,r.p.y-r.end.y))<.001)?[]:[{a:start,b:r.network?(vert?{x:end.x,y:start.y}:{x:start.x,y:end.y}):end,val:r.len}];
   if(r.network){
    const v=rvDrains(r).find(u=>u.key===rvKey);
    if(!rvToilet(r)&&Math.abs(v.reach-r.len)>.5&&v.reach*k>=47)lengths.push({a,b:end,val:v.reach});
    if(!r.network.diagonal)for(const leg of r.network.legs)if(!leg.along&&leg.len*k>=42)lengths.push({a:at(leg.p),b:at(leg.end),val:leg.len,branch:true})
   }
   for(const [j,l] of lengths.entries()){
    const horiz=l.branch?!vert:vert,ax=horiz?'x':'y',tr=horiz?'y':'x';
    const span=l.b[ax]-l.a[ax],pad=r.en*k/2+23;
    if(Math.abs(span)<.01)continue;
    let best;
    for(const dz of [pad,-pad,pad+28,-pad-28,pad+55,-pad-55]){
     const z=l.b[tr]+dz,v={...l.a,[tr]:z},u={...l.b,[tr]:z};
     const t={...v,[ax]:Math.abs(span)<64?v[ax]-Math.sign(span)*32:v[ax]+span/2};
     let cost=Math.abs(dz)+(dz<0?j?0:7:j?7:0);
     if(!within(t))cost+=10000;
     if(r.network?.flat&&!l.branch){
      // Leave the positive side clear for the red WC set-out dimension.
      const wc=rows.find(q=>rvToilet(q)&&q.network===r.network);
      if(wc){
       const pos=at(wc.p)[tr]+wc.en*k/2+(k<.8?62:24);
       if(Math.abs(z-pos)<(horiz?26:66))cost+=4200
      }
     }
     for(const {r:other} of layout.items)for(const box of rvBoxes(other)){
      const b=at(box);
      if(t.x>=b.x-18&&t.x<=b.x+box.w*k+18&&t.y>=b.y-12&&t.y<=b.y+box.h*k+12)cost+=2000
     }
     for(const o of [...labels,...measured,...shown])if(Math.abs(t.x-o.x)<(o.w||18)+30&&Math.abs(t.y-o.y)<22)cost+=3000;
     if(!best||cost<best.cost)best={cost,u,v,t}
    }
    const {u,v,t}=best;
    ctx.save();ctx.lineWidth=.85;line(l.a,v);line(l.b,u);ctx.lineWidth=1.3;line(v,u);tick(v);tick(u);
    if(Math.abs(span)<64)line(v,t);
    drawNote(t,f(l.val));ctx.restore()
   }
  }else{
   lineNote(clamp(a.x,90,width-90),a.y-44,'Boy '+f(r.len))
  }
 }
 if(!rvNext)rvFieldMarks(rows,note,labels,shown);
 for(const p of measured)if(p.s)note(p,p.s,tint);
 rvTrackMark(rows,note,k);
 for(const l of labels)note(l,l.s,l.c);
 if(drag?.reserve?.f){
  cv.style.cursor='grabbing';
  if(drag.next){
   const f=drag.reserve.f,to=fixtures.find(v=>v.id===f.id);
   const dx=rvCm(to.x-f.x),dy=rvCm(to.y-f.y);
   const delta=[dx&&(dx<0?'Sola ':'Sağa ')+Math.abs(dx)+' cm',dy&&(dy<0?'Yukarı ':'Aşağı ')+Math.abs(dy)+' cm'].filter(Boolean);
   note({x:width/2,y:27},[drag.reserve.label,...(delta.length?delta:['0 cm'])].join('  ·  '),tint)
  }
 }else if(!drag&&!rvNext&&mouse&&!cv.style.cursor&&rvChoices(m,fixtures).some(a=>a.f&&!a.f.locked&&!a.fixed&&rvBodyHit(a,mouse)))cv.style.cursor='grab';
 for(const d of fieldMarks){const a=at(d.start),b=at(d.end);
  if(d.kind==='depth'){
   const cross=a.x===b.x?'x':'y';
   a[cross]=b[cross]=a[cross]+(d.anchor-d.start[cross])*k+d.side*(d.half*k+(cross==='x'?k<.9&&d.key==='near'?155:77:43))
  }measured.push({x:(a.x+b.x)/2,y:(a.y+b.y)/2,w:Math.abs(a.x-b.x)/2+36,h:Math.abs(a.y-b.y)/2+12})}
 rvOnDrawing(rows.find(a=>a.key===rvKey)||rvChoices(m,fixtures).find(a=>a.key===rvKey),measured.concat(shown));
 for(const row of rows)if(row.wcBack){
  const p=at(row.p),side=p.x>width-155?-1:1;
  note({x:p.x+side*70,y:p.y-23},row.code+' · Duvar '+(row.wcHeight==null?'?':numTR(row.wcHeight)+' cm'),'#794498')
 }
 rvDrainMark(rows);
 if(drag?.drain&&drag.preview){
  const r=rows.find(a=>a.key===drag.row.key);
  if(r){
   const p=at(r.p),s=r.pan?rvPanText(r)+' · '+r.pan.side+' kenardan '+numTR(r.f.w/2+r.dx)+' cm':DrainEditor.caption(r.f,{x:r.dx,y:r.dy});
   ctx.save();ctx.font='600 13px Segoe UI';const w=ctx.measureText(s).width+24;
   const x=Math.max(4,Math.min(width-w-4,p.x-w/2)),y=p.y<56?p.y+18:p.y-48;
   ctx.fillStyle='#0b4f49';ctx.beginPath();ctx.roundRect(x,y,w,29,6);ctx.fill();
   ctx.textBaseline='middle';ctx.textAlign='center';ctx.fillStyle='#fff';ctx.fillText(s,x+w/2,y+14);ctx.restore();
  }
 }
 if(drag?.drain&&drag.error)note({x:width/2,y:30},drag.row.pan?rvPanBlocked(drag.row):'Gider burada bağlanamıyor. Başka bir yer seçin.','#aa3713');
 if(rvFirst&&rvNext&&mouse){
  const b=rvEnd(mouse),q=rvRect(rvFirst,b,rvWidth),a=at(q);
  ctx.fillStyle='#2779df45';ctx.strokeStyle='#2276c8';ctx.fillRect(a.x,a.y,q.w*k,q.h*k);ctx.strokeRect(a.x,a.y,q.w*k,q.h*k);
  note({x:at(b).x,y:at(b).y-17},rvMeasure(Math.hypot(rvFirst.x-b.x,rvFirst.y-b.y)),tint)
 }
 ctx.restore()
}
function resetWaterUI(){swReset(true);rvReset();wpSel=wpRoom=wpTool='';wpTab='Noktalar';wpLink=null;wpTargets=[]}


// Clean water editing uses the same draft, change history and ground floor as the slab.
const SW=window.SupplyPlan,swActive=()=>mode==='water'&&wpTab==='TemizSu';
const swNames={c:'Soğuk',h:'Sıcak'},swColors={c:'#066fc1',h:'#cc4132'};
let swFilter='',swTab='edit',swSel=null,swTool='',swPath=[],swGhost=null,swPreview=null,swPrinting=false,swMemo=null;
const swNum=v=>v==null?'—':v.toLocaleString('tr-TR',{maximumFractionDigits:2});
const swM=v=>(v/100).toLocaleString('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2})+' m';
const swBox=document.createElement('div');swBox.id='swBox';swBox.hidden=true;cv.parentElement.appendChild(swBox);
function swReset(full=false){
 swPlacing='';swPath=[];swTool='';swGhost=null;swPreview=null;swSel=null;swMemo=null;swBox.hidden=true;
 if(drag?.sw)drag=null;
 if(full){swTab='edit';swFilter=''}
}
function swInput(m){
 return {walls:m.walls,openings:G.elemanlar,joints:reference.joints,rooms:m.rooms,outline:draft.outline,fixtures:m.fixtures.map(f=>{
  const p=m.points.find(p=>p.source===feedId(f));
  const fixed=p&&(p.method!=='Aday'||/Elle/.test(p.origin||''));
  return {...f,feed:p|| (feed(f)?BathPorts.connection(f).pos:null),fixed}
 })}
}
function swGet(){
 if(swPreview)return swPreview;
 const s=wpData().supply;if(!s)return null;
 if(swMemo?.m!==serviceModel||swMemo?.s!==s)swMemo={m:serviceModel,s,o:SW.sync(s,swInput(serviceModel))};
 return swMemo.o
}
function swReport(s){
 const result=SW.bom(s,swInput(serviceModel));
 const cautions=new Set();
 for(const net of ['c','h']){
  const g=s[net];
  for(const e of g.e){
   const [a,b]=SW.edge(g,e),k=SW.axis(a,b),q=SW.across(k);
   const near=(p,gap)=>Math.abs(a[q]-p[q])<gap&&p[k]>=Math.min(a[k],b[k])-gap&&p[k]<=Math.max(a[k],b[k])+gap;
   if(reference.joints.some(j=>/^H/.test(j.kind)&&near(j,5)))cautions.add('H profiline yakın geçiş var. Yükseklik ve geçiş yerini doğrulayın.');
   if(reference.posts.some(j=>j.poly?.some(p=>near(p,5))))cautions.add('Direk yakınındaki boru yolunu kontrol edin.');
   for(const d of doorList){
    const r=SW.bounds([d.a,d.b]),u=SW.bounds([a,b]);
    if(r.l<=u.r&&r.r>=u.l&&r.t<=u.b&&r.b>=u.t)cautions.add('Kapı geçişi var. Döşeme ve kot detayını doğrulayın.')
   }
  }
 }
 result.cautions=[...cautions];return result
}
function swSave(s,manual=true){
 swPreview=null;swMemo=null;if(manual)s.manual=true;
 const issue=SW.overlap(s);if(issue){refresh();fdNotice(issue);return false}
 return wpEdit(d=>{d.supply=s;d.supplyOptions=copy(s.cfg)})
}
function swAuto(){
 try{
  const old=swGet();if(old?.manual&&!confirm('Elle düzenlediğiniz temiz su hatları yeniden çizilecek. Devam edilsin mi?'))return;
  const s=SW.layout(swInput(serviceModel),old?.cfg||wpData().supplyOptions||{});
  swReset(true);swSave(s,false);swZoom('all')
 }catch(e){fdNotice(e.message)}
}
function swZoom(area){
 const s=swGet();if(!s)return fit();
 const points=area==='all'?[...draft.outline,...D.parts(draft).flatMap(v=>v.poly)]:[];
 for(const net of ['c','h'])for(const p of Object.values(s[net].p)){
  const kitchen=['dish','sink'].includes(p.type);
  if(area==='all'||p.tag&&(area==='kitchen'?kitchen||p.side==='left':!kitchen&&p.side!=='left'))points.push(p)
 }
 if(area==='bath'){
  const b=SW.bathBox(swInput(serviceModel));points.push({x:b.l,y:b.t},{x:b.r,y:b.b})
 }
 if(!points.length)return swZoom('all');
 const b=SW.bounds(points),w=b.r-b.l,h=b.b-b.t;
 view.scale=Math.min(4,(width-105)/(w+105),(height-96)/(h+100));
 view.x=width/2-(b.l+b.r)*view.scale/2;view.y=height/2-(b.t+b.b)*view.scale/2;
 paint()
}
function swChosen(s){
 if(!swSel||!s)return;
 const {net,id}=swSel,g=s[net],p=g.p[id],e=g.e.find(t=>t.id===id);
 if(!(p||e))return;
 return {net,id,g,p,e}
}
function swRef(g,e){
 if(SW.run(g,e).anchor)return;
 const [a,b]=SW.edge(g,e),k=SW.axis(a,b),q=SW.across(k),n=a[q],t=(a[k]+b[k])/2;
 let best;
 for(const w of serviceModel.walls){
  if(w.ver||SW.axis(w.a,w.b)!==k||t<Math.min(w.a[k],w.b[k])||t>Math.max(w.a[k],w.b[k]))continue;
  const sign=w.a[q]>n?-1:1,base=w.a[q]+sign*w.k/2,v=(n-base)*sign;
  if(!best||Math.abs(v)<Math.abs(best.v))best={v,base,sign,q,title:(q==='x'?(sign>0?'Sol':'Sağ'):(sign>0?'Üst':'Alt'))+' duvardan'}
 }
 return best
}
function swUpdate(fn){
 try{const s=copy(swGet());fn(s);swSave(s)}catch(e){fdNotice(e.message)}
}
function swPosition(t){
 const o=swChosen(swGet());if(!o?.e)return;
 const r=swRef(o.g,o.e),v=Number(String(t).trim().replace(',','.'));
 if(!r||!String(t).trim()||!Number.isFinite(v)||v<0||v>5000)return fdNotice('Geçerli bir duvar mesafesi girin.');
 swUpdate(s=>{s[o.net]=SW.move(o.g,o.id,r.base+r.sign*v)})
}
function swTable(r,pack){
 return '<table class="sw-table"><thead><tr><th>Malzeme</th><th>Plan</th>'+(pack?'<th>Örnek sevk</th><th>Fark</th>':'')+'</tr></thead><tbody>'+
 r.rows.map(row=>'<tr data-item="'+row.id+'"><th>'+row.label+'</th><td>'+swNum(row.q)+'</td>'+(pack?'<td>'+swNum(row.ship)+'</td><td class="'+(row.diff<0?'sw-short':'')+'">'+(row.diff>0?'+':'')+swNum(row.diff)+'</td>':'')+'</tr>').join('')+'</tbody></table>'
}
let swLabel;
let swPlacing='';
function swOutletNote(s){
 const list=[];
 for(const id of s.cfg.flipPairs||[]){
  const c=Object.values(s.c.p).find(p=>p.unit===id),h=Object.values(s.h.p).find(p=>p.unit===id);
  if(!c||!h)continue;
  const order=c.vertical?(c.y<h.y?'üstte soğuk, altta sıcak':'üstte sıcak, altta soğuk'):
   (c.x<h.x?'solda soğuk, sağda sıcak':'solda sıcak, sağda soğuk');
  list.push(c.name+' · '+order)
 }
 return list.length?'Planda '+list.join(' / ')+'. Batarya uçlarını ürünle doğrulayın.':''
}
function swInfo(s){
 const h=s.cfg.heater,feed=s.cfg.feed;
 const sources=(feed==='split'?'Banyo üstten, mutfak soldan ayrı':feed==='left'?'Ev girişi soldan':'Ev girişi üstten');
 const off=SW.ports(swInput(serviceModel),{...s.cfg,off:[]}).filter(p=>s.cfg.off?.includes(p.tag));
 return sources+' · '+(h?'Veito Flow '+(h.model==='E9'?'E9':'E7')+' · Uçlar şematik. Giriş '+swNum(h&&s.cfg.heights?.heaterIn!=null?s.cfg.heights.heaterIn:120)+' cm, çıkış '+swNum(s.cfg.heights?.heaterOut??120)+' cm.':'Harici besleme')+
  (off.length?' · Kapalı hatlar / '+off.map(p=>p.name+' '+swNames[p.net].toLowerCase()).join(', '):'')+
  (swOutletNote(s)?' · '+swOutletNote(s):'')
}
function swSources(s,b){
 const cfg=s.cfg,h=cfg.heater,model=swPlacing||h?.model,active=ok=>ok?'active':'';
 const ps=SW.ports(swInput(serviceModel),{...cfg,off:[]}),kitchen=ps.some(p=>p.type==='sink');
 const feed=cfg.feed||'top';
 let html='<div class="sw-line">'+b('Bath','Banyo')+b('Kitchen','Mutfak')+b('All','Tüm plan')+'</div>'+
 '<div class="sw-field"><h4>Sıcak su kaynağı</h4><div class="sw-line">'+b('External','Dışarıdan',active(!model))+b('E7','Flow E7',active(model==='E7'))+b('E9','Flow E9',active(model==='E9'))+'</div>';
 if(model){
  html+='<div class="sw-line">'+b('LeftWall','Sol duvar')+b('RightWall','Sağ duvar')+b('Pick',swPlacing?'Vazgeç':'Planda seç',active(swPlacing))+'</div>';
  html+=swPlacing?'<p class="sw-hint">Duvarın iç tarafına tıklayın veya banyo duvarını seçin. Esc ile vazgeçin.</p>':
  '<p>Isıtıcıyı veya adını sürükleyin. Kaldırmak için Dışarıdan seçin.</p>';
  html+='<details><summary>Veito Flow · Cihaz bilgisi</summary><p>23,5 × 39 × 9,4 cm · En, boy, derinlik. Bağlantı yerleri şematik. İki uç için başlangıç yüksekliği 120 cm. Düzenle bölümünde Bağlantılar ve yükseklikler üzerinden değiştirin. Montaj yeri, elektrik ve kapasite kontrolü gerekir.</p></details>'
 }else html+='<p>Isıtıcı eklemek için bir Flow modeli seçin.</p>';
 html+='</div>';
 if(kitchen)html+='<div class="sw-field"><h4>Dışarıdan giriş</h4><div class="sw-line">'+b('Top','Üstten',active(feed==='top'))+b('Left','Soldan',active(feed==='left'))+b('Split','Mutfak ayrı',active(feed==='split'))+'</div><p>'+
 (feed==='split'?'Mutfak sol duvardan ayrı beslenir. '+(h?'Isıtıcı yalnız banyoyu besler.':'Banyo girişi üstte kalır.'):(h?'Soğuk su '+(feed==='left'?'evye yanından':'üstten')+' girer. Sıcak suyu cihaz verir.':'Açık hatlar '+(feed==='left'?'evye yanından':'üst duvardan')+' girer.'))+'</p></div>';
 html+='<div class="sw-field"><h4>Ürün bağlantıları</h4>';
 const count={};
 for(const p of ps.filter(p=>p.net==='h')){
  const name=p.name+(ps.filter(q=>q.net==='h'&&q.type===p.type).length>1?' '+(count[p.type]=(count[p.type]||0)+1):'');
  html+='<div class="sw-tap"><b>'+safe(name)+'</b>'+ps.filter(q=>q.unit===p.unit).map(q=>{
   const on=!cfg.off?.includes(q.tag),t=swNames[q.net];
   return '<button data-sw-toggle="'+ps.indexOf(q)+'" aria-label="'+safe(name)+' '+t+' su" aria-pressed="'+on+'" class="'+(on?(q.net==='h'?'sw-hot':'sw-cold'):'sw-muted')+'">'+t+' '+(on?'açık':'kapalı')+'</button>'
  }).join('')+'</div>'
 }
 const note=swOutletNote(s);
 return html+'<p>'+(note?safe(note):'Açıp kapatmak için düğmeye basın. Giderler değişmez.')+'</p></div>'
}
function swConfigure(values,area){
 const s=swGet();
 try{
  const next=SW.layout(swInput(serviceModel),{...s.cfg,...values});
  const issue=SW.overlap(next);if(issue)throw Error(issue);
  if(s.manual&&!confirm('Bu seçim temiz su hatlarını yeniden çizer. Elle yaptığınız boru düzenlemeleri değişecek. Devam edilsin mi?'))return;
  swReset();swTab='sources';swFilter='';swSave(next,false);
  if(area)swZoom(area)
 }catch(err){fdNotice(err.message)}
}
function swPlace(p,model,side){
 try{
  const input=swInput(serviceModel),h=SW.heaterAt(input,p,model,side);
  swConfigure({heater:h},side?'bath':null)
 }catch(e){fdNotice(e.message)}
}
function swSwitch(tag){
 const s=swGet(),off=new Set(s.cfg.off||[]);
 if(off.has(tag))off.delete(tag);else{
  const next=SW.closePort(s,swInput(serviceModel),tag);
  if(next){swReset();swTab='sources';swFilter='';return swSave(next)}
  off.add(tag)
 }
 swConfigure({off:[...off]})
}
function swSourceEvents(on){
 const s=swGet();if(!s)return;
 const h=s.cfg.heater;
 for(const model of ['E7','E9'])on(model,()=>{
  if(h){if(h.model!==model){const next=copy(s);next.cfg.heater.model=model;swReset();swSave(next,false)}return}
  swReset();swPlacing=model;swFilter='';refresh()
 });
 on('External',()=>{if(h)swConfigure({heater:null});else{swReset();refresh()}});
 on('Pick',()=>{const model=swPlacing?'':h?.model;swReset();swPlacing=model;refresh()});
 for(const side of ['left','right'])on(side==='left'?'LeftWall':'RightWall',()=>{
  const r=SW.bathBox(swInput(serviceModel)),l=side==='left';
  swPlace({x:l?r.l+8:r.r-8,y:Math.round(r.t+(r.b-r.t)*(l ? .663 : .87))},swPlacing||h?.model,side)
 });
 for(const feed of ['top','left','split'])on(feed[0].toUpperCase()+feed.slice(1),()=>{
  if((s.cfg.feed||'top')!==feed)swConfigure({feed},'all')
 });
 const ps=SW.ports(swInput(serviceModel),{...s.cfg,off:[]});
 $('wp').querySelectorAll('[data-sw-toggle]').forEach(b=>b.onclick=()=>swSwitch(ps[+b.dataset.swToggle].tag));
 on('Disable',()=>{const p=swEndpoint(swChosen(s));if(p)swSwitch(p.tag)})
}
function swEndpoint(o){
 if(!o)return;
 return (o.p?[o.p]:SW.edge(o.g,o.e)).find(p=>p.unit&&['shower','basin','sink'].includes(p.type))
}
function swOnHeater(p){
 const h=swGet()?.cfg.heater;if(!h)return false;
 const r=SW.heaterBox(h),a=at(p);
 if(swLabel&&a.x>=swLabel.x&&a.x<=swLabel.x+swLabel.w&&a.y>=swLabel.y&&a.y<=swLabel.y+20)return true;
 return Math.abs(p.x-h.x)<=Math.max(5/view.scale,r.w/2)&&Math.abs(p.y-h.y)<=Math.max(5/view.scale,r.d/2)
}

function swAxisHint(g,id){
 const runs=SW.adj(g,id).map(e=>SW.run(g,e));
 if(!runs.some(r=>r.anchor))return '';
 const free=runs.find(r=>!r.anchor);
 return free?'Çıkış sabit. Bu bağlantıyı '+(free.q==='x'?'sağa veya sola':'yukarı veya aşağı')+' kaydırabilirsiniz.':'Bu bağlantı sabit uçlara bağlı.'
}
function swDrive(g,e){
 const {anchor,k,ids}=SW.run(g,e);
 if(!anchor)return;
 for(const i of ids)for(const t of SW.adj(g,i)){
  const r=SW.run(g,t);
  if(r.k!==k&&!r.anchor)return t
 }
}
function swPanel(){
 const s=swGet(),b=(id,t,cls='')=>'<button id="sw'+id+'" class="'+cls+'">'+t+'</button>';
 if(!s)return '<section class="sw"><h3>Temiz su tesisatı</h3><p>Duş, lavabo ve evyeye iki hat, rezervuar ve makinelere soğuk su çizilir. Sonra Bağlantılar bölümünden giriş yerini ve su ısıtıcısını seçebilirsiniz.</p>'+b('Auto','Otomatik çiz','fd-primary')+'<p>Ön çizim · 20 mm, 4 m boy. Girişleri ve ürün yüksekliklerini kontrol edin.</p></section>';
 const r=swReport(s),o=swChosen(s),pack=s.cfg.pack;
 const rows=['c','h'].map(net=>'<button data-sw-net="'+net+'" aria-pressed="'+(swFilter===net)+'"><i style="background:'+swColors[net]+'"></i>'+swNames[net]+' <b>'+swM(r.totals[net].sum)+'</b></button>').join('');
 let html='<section class="sw"><div class="sw-total"><h3>Temiz su</h3><strong>'+swM(r.total)+'</strong></div><div class="sw-bars">'+rows+'</div>'+
 '<div class="sw-line sw-tabs">'+b('Edit','Düzenle',swTab==='edit'?'active':'')+b('Sources','Bağlantılar',swTab==='sources'?'active':'')+b('List','Malzeme',swTab==='list'?'active':'')+'</div>';
 if(r.warnings.length)html+='<p class="wp-alert">'+safe(r.warnings.join(' '))+'</p>';
 if(!swTool&&!swPlacing)for(const [i,fix] of SW.repairs(s).entries()){
  html+='<div class="sw-hint"><b>'+safe(fix.name)+' · '+fix.nets.map(n=>swNames[n]).join(' ve ')+'</b>'+
   '<p>Çıkışta '+fix.count+' kısa dönüş var. Düzeltince '+fix.count+' dirsek kalkar. Ürün yerinde kalır.</p>'+
   '<button data-sw-fix="'+i+'" class="fd-primary">Bağlantıyı düzelt</button></div>'
 }
 if(swTab==='sources')html+=swSources(s,b);else if(swTab==='list'){
  html+='<p>'+(pack?'74 m² · İki sevkiyatın ortak adetleri. Fark = sevk − plan. Eksi değer eksik miktardır.':'Çizimden hesaplanan ön ihtiyaç')+'</p>'+swTable(r,pack)+
  '<p>20 mm varsayımı · '+r.bins.length+' boy × 4 m. Brüt kalan '+swM(r.bins.length*400-r.total)+'.</p>'+
  '<div class="sw-line">'+b('CSV','Excel için CSV')+b('Print','Plan / PDF','fd-primary')+'</div>'+
  '<details><summary>Hesap ve kesim</summary>'+['c','h'].map(k=>'<p>'+swNames[k]+' · Yatay '+swM(r.totals[k].flat)+' + düşey '+swM(r.totals[k].rise)+'</p>').join('')+
  '<p>4 m boyların kullanılan kısmı (cm)</p><p>'+r.bins.map(swNum).join(' · ')+'</p><p>Ön hesapta düz hatlar ve düşeyler boylara yerleştirilir. Tek parça 4 m’yi aşarsa manşon sayılır. Ek ve kaynak payları, fire ve vanalar dahil değildir.</p><p>Her yükselen uçta bir dirsek ve duvar çıkışında bir kulaklı dirsek varsayıldı. T tipi ve atlama elle seçilir. Çizgilerin kesişmesi bağlantı oluşturmaz. — işareti sayımı belirsiz kalemlerdir. Sevkiyattaki tapa tipi teyit bekliyor.</p></details>'
 }else{
  html+='<div class="sw-line">'+b('Bath','Banyo')+b('Kitchen','Mutfak')+b('All','İki hat')+'</div>';
  if(swTool){
   html+='<p class="sw-hint">'+swNames[swTool]+' hat · '+(swPath.length?'Köşelere, ardından hedefe tıklayın.':'Başlangıç için boruya veya boş alana tıklayın.')+'</p><div class="sw-line">'+b('Cancel','Vazgeç')+b('Finish','Bitir','fd-primary')+'</div>'
  }else{
   html+='<div class="sw-line">'+b('Cold','+ Soğuk çiz','sw-cold')+b('Hot','+ Sıcak çiz','sw-hot')+'</div>';
   if(!o)html+='<p class="sw-hint">Boruyu veya köşeyi tutup sürükleyin. Ölçü girmek için boruya tıklayın.</p>';
   if(o){
    const {net,p,e,g,id}=o;
    html+='<div class="sw-choice"><b>'+swNames[net]+' · ';
    if(e){
     const ref=swRef(g,e);
     html+='Boru '+swNum(SW.length(g,e))+' cm</b>';
     const anchor=SW.run(g,e).anchor;
     if(anchor){
      html+='<p>'+safe(g.p[anchor].name||'Bağlantı')+' ucu sabit. Bu kol düz kalır.</p>';
      if(swDrive(g,e))html+='<div class="sw-line">'+b('Drive','Ana boruyu seç')+'</div>'
     }
     if(ref)html+='<label>'+ref.title+' boru merkezine · cm</label><div class="sw-line"><input aria-label="'+ref.title+'" inputmode="decimal" id="swGap" value="'+swNum(ref.v)+'">'+b('Place','Taşı','fd-primary')+'</div>';
     html+='<div class="sw-line">'+b('Bridge',e.bridge?'Atlamayı kaldır':'Atlama ekle')+b('Delete','Hattı sil')+'</div>';
    }else{
     const n=SW.adj(g,id).length;
     html+=safe(p.name||(n===3?'T bağlantısı':n===2?'Dirsek':p.cap?'Kör tapa':'Açık uç'))+'</b>';
     if(p.unit||p.type?.startsWith('heater'))html+='<label>Yerden çıkış yüksekliği · cm</label><div class="sw-line"><input id="swRise" aria-label="Çıkış yüksekliği" inputmode="decimal" value="'+swNum(p.height)+'">'+b('SetRise','Uygula')+'</div>';
     else if(p.type==='in')html+='<p>Girişi '+(p.side==='left'?'yukarı veya aşağı':'sağa veya sola')+' sürükleyin.</p>';
     else if(n===3)html+='<div class="sw-line">'+b('Thread',p.thread?'Düz T kullan':'İç dişli T kullan')+'</div><p>'+(swAxisHint(g,id)||'Birleşimi sürükleyerek kaydırabilirsiniz.')+'</p>';
     else if(n===1)html+='<div class="sw-line">'+b('Cap',p.cap?'Tapayı kaldır':'Kör tapa ekle')+'</div>';
     else html+='<p>'+(swAxisHint(g,id)||'Köşeyi tutup taşıyın. İki boru birlikte değişir.')+'</p>';
    }
    const end=swEndpoint(o);
    if(end)html+='<div class="sw-line">'+b('Disable',safe(end.name)+' · '+swNames[net]+' suyu kapat')+'</div>';
    html+='</div>'
   }
  }
  html+='<details><summary>Bağlantılar ve yükseklikler</summary><p>Referans zemin bitmiş döşemedir. Yükseklikleri üründen doğrulayın.</p>';
  for(const net of ['c','h'])for(const [id,p] of Object.entries(s[net].p))if(p.unit||p.type?.startsWith("heater")){
   html+='<button class="sw-point" data-sw-port="'+net+id+'"><i style="background:'+swColors[net]+'"></i>'+safe(p.name)+'<b>'+swNum(p.height)+' cm</b></button>'
  }
  html+='</details><details><summary>Otomatik yerleşim</summary><p>'+safe(swInfo(s))+'. T bağlantıları, tek girişli makineler ve 15 cm batarya aralığı varsayılır.</p><div class="sw-line">'+b('Spray',s.cfg.spray===false?'Taharet ekle':'Tahareti çıkar')+b('Auto','Yeniden çiz')+'</div>'+b('Empty','Sadece uçları bırak, elle çiz')+'</details>'
 }
 html+='<details><summary>Saha kontrolü'+(r.cautions.length?' · '+r.cautions.length:'')+'</summary><p>'+safe(r.cautions.join(' '))+'</p><p>Dış girişleri, vasistası, H profillerini, kapı geçişlerini, yalıtımı ve donma riskini kontrol edin. Gerçek geçiş, debi, basınç ve boru sınıfı doğrulanmalıdır. '+safe(swInfo(s))+'</p></details><p>Ön çalışma · 20 mm, 4 m boy. Ölçüler cm.</p></section>';
 return html
}

function swBind(){
 const on=(id,fn)=>{const el=$('sw'+id);if(el)el.onclick=fn};
 on('Auto',swAuto);swSourceEvents(on);
 on('Drive',()=>{
  const o=swChosen(swGet()),t=o?.e&&swDrive(o.g,o.e);if(!t)return;
  swSel={net:o.net,id:t.id};refresh()
 });
 $('wp').querySelectorAll('[data-sw-fix]').forEach(b=>b.onclick=()=>{
  const fix=SW.repairs(swGet())[+b.dataset.swFix];if(!fix)return;
  swReset(true);
  if(swSave(fix.plan))fdNotice(fix.name+' bağlantısı düzeltildi. '+fix.count+' dirsek kaldırıldı. Geri almak için Ctrl Z.')
 });
 on('Empty',()=>{
  if(!confirm('Boru çizgileri temizlenecek. Girişler ve ürün uçları kalacak. Devam edilsin mi?'))return;
  const s=copy(swGet());
  for(const net of ['c','h']){
   s[net].e=[];for(const [i,p] of Object.entries(s[net].p))if(!p.tag)delete s[net].p[i]
  }
  swReset(true);swSave(s)
 });
 for(const [id,group] of [['Bath','bath'],['Kitchen','kitchen'],['All','all']])on(id,()=>{const placing=swPlacing;swReset();swPlacing=placing;swFilter='';swZoom(group);renderWater()});
 $('wp').querySelectorAll('[data-sw-net]').forEach(b=>b.onclick=()=>{swReset();swFilter=swFilter===b.dataset.swNet?'':b.dataset.swNet;refresh()});
 $('wp').querySelectorAll('[data-sw-port]').forEach(b=>b.onclick=()=>{const key=b.dataset.swPort;swReset();swSel={net:key[0],id:key.slice(1)};swFilter='';const p=swChosen(swGet()).p;swZoom(['dish','sink'].includes(p.type)?'kitchen':'bath');refresh()});
 for(const name of ['Edit','Sources','List'])on(name,()=>{swReset();swFilter='';swTab=name.toLowerCase();refresh()});
 for(const id of ['Cold','Hot'])on(id,()=>{swReset();swFilter=swTool=id[0].toLowerCase();refresh()});
 on('Cancel',()=>{swReset(true);refresh()});on('Finish',swFinish);
 on('Delete',swDelete);on('Print',swPrint);on('CSV',swCSV);
 on('Bridge',()=>swUpdate(s=>{const {e}=swChosen(s);e.bridge=!e.bridge}));
 for(const [id,field] of [['Thread','thread'],['Cap','cap']])on(id,()=>swUpdate(s=>{const {p}=swChosen(s);p[field]=!p[field]}));
 on('Spray',()=>{
  const old=swGet();if(old.manual&&!confirm('Taharet seçimini değiştirirken hatlar yeniden çizilecek. Devam edilsin mi?'))return;
  try{const s=SW.layout(swInput(serviceModel),{...old.cfg,spray:old.cfg.spray===false});swReset(true);swSave(s,false)}catch(e){fdNotice(e.message)}
 });
 on('Place',()=>swPosition($('swGap').value));
 on('SetRise',()=>{
  const t=$('swRise').value.trim(),v=Number(t.replace(',','.'));
  if(!t||!Number.isFinite(v)||v<0||v>500)return fdNotice('0 ile 500 cm arasında bir yükseklik girin.');
  const s=copy(swGet()),{p}=swChosen(s);p.height=v;(s.cfg.heights??={})[p.tag]=v;swSave(s,false)
 });
 for(const [id,to] of [['swGap','swPlace'],['swRise','swSetRise']])if($(id))$(id).onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$(to).click()}}
}
function swDelete(){
 const o=swChosen(swGet());if(!o?.e)return;
 const s=copy(swGet());s[o.net]=SW.remove(o.g,o.id);swReset();swSave(s)
}
function swNearest(p,net=swFilter){
 const s=swGet();if(!s)return;
 let best;
 for(const n of net?[net]:['c','h']){
  const g=s[n];
  for(const [id,v] of Object.entries(g.p)){
   const d=SW.dist(p,v)*view.scale;
   if(d<8&&(!best||d<best.d))best={net:n,id,pos:v,d,point:true}
  }
 }
 if(best)return best;
 for(const n of net?[net]:['c','h']){
  const g=s[n];
  for(const e of g.e){
   const [a,b]=SW.edge(g,e),k=SW.axis(a,b);
   const v={x:a.x,y:a.y};v[k]=Math.max(Math.min(a[k],b[k]),Math.min(p[k],Math.max(a[k],b[k])));
   const d=SW.dist(v,p)*view.scale;
   if(d<9&&(!best||d<best.d))best={net:n,id:e.id,pos:v,d}
  }
 }
 return best
}
function swNew(p,hit){
 const a=swPath.at(-1),v=hit?SW.pt(hit.pos.x,hit.pos.y):SW.pt(Math.round(p.x),Math.round(p.y));
 if(!a||SW.axis(a,v))return [v];
 const dx=Math.abs(v.x-a.x),dy=Math.abs(v.y-a.y);
 if(hit){
  if(!hit.point){
   const g=swGet()[hit.net],k=SW.axis(...SW.edge(g,g.e.find(e=>e.id===hit.id)));
   return [{...a,[k]:v[k]},v]
  }
  return [dx>dy?SW.pt(v.x,a.y):SW.pt(a.x,v.y),v]
 }
 return [dx>dy?SW.pt(v.x,a.y):SW.pt(a.x,v.y)]
}
function swFinish(){
 if(swPath.length<2)return fdNotice('Önce başlangıca, sonra bir bitişe tıklayın.');
 try{
  const s=copy(swGet());s[swTool]=SW.manual(s[swTool],swPath);swReset(true);swSave(s)
 }catch(e){swPath.pop();swGhost=null;paint();fdNotice(e.message)}
}
function swDown(p){
 if(!swGet())return;
 if(swPlacing)return swPlace({x:Math.round(p.x),y:Math.round(p.y)},swPlacing);
 const hit=swNearest(p);
 if(!swTool&&swOnHeater(p)&&!(hit?.point&&hit.pos.type?.startsWith('heater')&&hit.d<4)){
  swReset();swTab='sources';swFilter='';
  drag={water:true,sw:true,heater:true,from:p,s:swGet()};renderWater();paint();return
 }
 if(swTool){
  const add=swNew(p,hit);
  if(swPath.length&&SW.dist(add.at(-1),swPath.at(-1))<.1)return swFinish();
  swPath.push(...add);swGhost=null;if(hit&&swPath.length>1)return swFinish();
  renderWater();paint();return
 }
 swBox.hidden=true;swSel=hit?{net:hit.net,id:hit.id}:null;
 if(hit){
  swTab='edit';
  const s=swGet(),o=swChosen(s);
  drag={water:true,sw:true,from:p,s,o};
 }
 renderWater();paint()
}
function swMove(p){
 if(!swGet())return;
 if(swPlacing){cv.style.cursor='crosshair';return}
 if(drag?.sw&&drag.heater){
  swPreview=null;drag.err='';
  const {s,from}=drag,h=s.cfg.heater;
  if(SW.dist(from,p)*view.scale>3)try{
   const input=swInput(serviceModel),heater=SW.heaterAt(input,{x:Math.round(h.x+p.x-from.x),y:Math.round(h.y+p.y-from.y)},h.model);
   const next=SW.layout(input,{...s.cfg,heater}),issue=SW.overlap(next);
   if(issue)drag.err=issue;else swPreview=next
  }catch(err){drag.err=err.message}
  paint();return
 }
 if(swTool){swGhost=swNew(p,swNearest(p));cv.style.cursor='crosshair';paint();return}
 if(!drag?.sw){
  if(swOnHeater(p)){cv.style.cursor='grab';return}
  const hit=swNearest(p),e=hit&&swGet()[hit.net].e.find(e=>e.id===hit.id);
  const r=e&&SW.run(swGet()[hit.net],e);
  cv.style.cursor=r?(r.anchor?'pointer':r.k==='x'?'ns-resize':'ew-resize'):hit?'grab':'default';return
 }
 const {from,s,o}=drag,{net,g,e,id}=o,dx=Math.round(p.x-from.x),dy=Math.round(p.y-from.y);
 swPreview=null;drag.err='';if(!dx&&!dy){paint();return}
 try{
  const next={...s};
  if(e){
   const q=SW.across(SW.axis(...SW.edge(g,e))),n=q==='x'?dx:dy;
   if(n){
    next[net]=SW.move(g,id,g.p[e.a][q]+n);
    if(next[net]===g)drag.err='Çıkış sabit. Mesafeyi değiştirmek için ana boruyu sürükleyin.'
   }
  }else if(o.p.type==='in'){
   const out=copy(g),edge=SW.adj(out,id)[0],near=edge&&(edge.a===id?edge.b:edge.a);
   const k=o.p.side==='left'?'y':'x',delta=k==='x'?dx:dy;
   out.p[id][k]+=delta;if(near)out.p[near][k]+=delta;
   next[net]=SW.validate(out)
  }else if(o.p.type?.startsWith('heater')){drag.err='Taşımak için ısıtıcının gövdesini tutun.'}
  else if(o.p.unit){drag.err='Ürünün yerini Beton boşlukları ekranında değiştirin.'}
  else{
   next[net]=SW.moveCorner(g,id,{x:o.p.x+dx,y:o.p.y+dy});
   if(next[net]===g)drag.err=swAxisHint(g,id)
  }
  if(next[net]!==g){const warning=SW.overlap(next);if(warning)drag.err=warning;else swPreview=next}
 }catch(err){drag.err=err.message}
 paint()
}
function swUp(){
 if(drag.heater){
  const next=swPreview,err=drag.err;drag=null;swPreview=null;paint();
  if(next)swConfigure({heater:next.cfg.heater});else if(err)fdNotice(err);
  return
 }
 const changed=swPreview,err=drag.err;drag=null;swPreview=null;if(changed)swSave(changed);else paint();
 if(err)fdNotice(err)
}
function swInline(o){
 if(!o?.e||swPrinting||swTool){swBox.hidden=true;return}
 const r=swRef(o.g,o.e);if(!r){swBox.hidden=true;return}
 const [a,b]=SW.edge(o.g,o.e).map(at),x=(Math.max(0,Math.min(a.x,b.x))+Math.min(width,Math.max(a.x,b.x)))/2,y=(Math.max(0,Math.min(a.y,b.y))+Math.min(height,Math.max(a.y,b.y)))/2;
 if(Math.max(a.x,b.x)<0||Math.min(a.x,b.x)>width||Math.max(a.y,b.y)<0||Math.min(a.y,b.y)>height){swBox.hidden=true;return}
 swBox.hidden=false;swBox.style.left=Math.min(Math.max(6,x+20),width-202)+'px';swBox.style.top=Math.min(Math.max(6,y+20),height-56)+'px';
 if(swBox.dataset.edge!==o.net+o.id||!swBox.firstChild){
  swBox.dataset.edge=o.net+o.id;
  swBox.innerHTML='<label><span></span><input inputmode="decimal" aria-label="Duvara mesafe"> cm</label><button aria-label="Ölçüyü uygula">✓</button>';
  const el=swBox.querySelector('input');el.onfocus=()=>el.select();el.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();swPosition(el.value)}};
  swBox.querySelector('button').onclick=()=>swPosition(el.value)
 }
 swBox.querySelector('span').textContent=r.title;
 const el=swBox.querySelector('input');if(document.activeElement!==el)el.value=swNum(r.v);
 if(drag?.sw&&$('swGap'))$('swGap').value=swNum(r.v)
}

function swPaint(m){
 const s=swGet();swLabel=null;ctx.save();
 for(const f of m.fixtures){const a=at(f);rvSymbol(ctx,f,a.x,a.y,view.scale,.68)}
 if(!s){ctx.restore();return}
 const o=swChosen(s),taken=[],light=document.body.classList.contains('at-light');
 const nets=swFilter&&!swPrinting?[swFilter]:['c','h'];
 const stroke=(pts,color,w)=>{path(pts,false);ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke()};
 const disc=(p,r,c)=>{const a=at(p);ctx.beginPath();ctx.arc(a.x,a.y,r,0,Math.PI*2);ctx.fillStyle=c;ctx.fill()};
 const band=(text,p,color,side=1,pad=13)=>{
  ctx.font='600 12px Segoe UI';ctx.textAlign='center';ctx.textBaseline='middle';
  const a=at(p),w=ctx.measureText(text).width+14;
  if(a.x<-6||a.x>width+6||a.y<-6||a.y>height+6)return;
  const x=Math.max(4,Math.min(width-w-4,a.x+(side>0?pad:-pad-w)));
  let y=a.y-10;
  for(const delta of [0,24,-24,48,-48,72,-72,96,-96]){
   y=a.y-10+delta;
   if(y>0&&y<height-20&&!taken.some(b=>b.x<x+w&&b.x+b.w>x&&Math.abs(y-b.y)<22))break
  }
  taken.push({x,y,w});
  ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(x+w/2,y+10);ctx.lineWidth=1;ctx.strokeStyle=color;ctx.stroke();
  ctx.fillStyle=light?'#fffffffa':'#172732';ctx.beginPath();ctx.roundRect(x,y,w,20,4);ctx.fill();
  ctx.fillStyle=light?color:'#f4f8fc';ctx.fillText(text,x+w/2,y+10);
  if(p===s.cfg.heater)swLabel={x,y,w}
 };
 ctx.lineCap='round';ctx.lineJoin='round';
 for(const n of nets){
  const g=s[n],color=swColors[n];
  for(const e of g.e){
   const ab=SW.edge(g,e);
   const sel=!swPrinting&&n===o?.net&&e===o.e;
   if(sel)stroke(ab,'#1bb59f65',14);
   stroke(ab,'#fffffff5',7);stroke(ab,color,sel?5:3.4);
   if(e.bridge){const [a,b]=ab;disc({x:(a.x+b.x)/2,y:(a.y+b.y)/2},5,'#f7b833')}
  }
 }
 for(const n of nets){
  const g=s[n],color=swColors[n];
  if(n===nets[0]&&s.cfg.heater){
   const h=s.cfg.heater,a=at(h),r=SW.heaterBox(h),w=r.w*view.scale,d=r.d*view.scale;
   ctx.beginPath();ctx.roundRect(a.x-w/2,a.y-d/2,w,d,Math.min(4,w/3,d/3));
   ctx.fillStyle='#e7f8f6';ctx.fill();ctx.lineWidth=2;ctx.strokeStyle='#115f5a';ctx.stroke();
   disc(h,Math.min(w,d)*.21,'#115f5a')
  }
  for(const [id,p] of Object.entries(g.p)){
   const deg=SW.adj(g,id).length,sel=!swPrinting&&n===o?.net&&id===o.id;
   if(sel)disc(p,11,'#18af9180');
   const r=p.tag?5.8:deg===3?4.8:3;
   disc(p,r+1.4,'white');disc(p,r,!p.tag&&deg===1&&!p.cap?'#cc6707':color);
   if(p.tag||deg===3)disc(p,p.thread?3:2,p.thread?'#f8c65d':'white')
  }
 }
 if(s.cfg.heater){
  const h=s.cfg.heater;band('Flow '+(h.model==='E9'?'E9':'E7'),h,'#115f5a',h.face==='left'?-1:1)
 }
 for(const n of nets){
  const g=s[n];
  for(const p of Object.values(g.p)){
   if(p.type==='in')band(p.name,p,swColors[n],p.side==='left'||n==='h'?-1:1);
   else if(p.unit&&!(n==='h'&&nets.length===2&&Object.values(s.c.p).some(c=>c.unit===p.unit))&&!swTool){
    const mid=(SW.bounds(m.poly).l+SW.bounds(m.poly).r)/2;
    const side=['sink','dish'].includes(p.type)&&s.cfg.feed&&s.cfg.feed!=='top'?1:p.x<mid?-1:1;
    if(view.scale<1.35&&p.type==='spray')continue;
    band(view.scale<1.35&&p.type==='wc'&&s.cfg.spray!==false?'Rezervuar + taharet':p.name,p,light?'#173f53':'#a4e3de',side,side===1&&['sink','dish'].includes(p.type)?Math.min(90,view.scale*28+12):13)
   }
  }
 }
 if(swTool&&swPath.length){
  ctx.setLineDash([6,4]);stroke([...swPath,...(swGhost||[])],swColors[swTool],3.5);ctx.setLineDash([]);
  for(const p of swPath)disc(p,5,swColors[swTool]);
  if(swGhost)band(swNum(SW.dist(swPath.at(-1),swGhost[0]))+' cm',swGhost.at(-1),swColors[swTool])
 }
 if(o&&!swPrinting&&o.e){
  const [a,b]=SW.edge(o.g,o.e);band(swNum(SW.length(o.g,o.e))+' cm',{x:(a.x+b.x)/2,y:(a.y+b.y)/2},swColors[o.net],-1)
 }else if(o&&drag?.sw&&swPreview){
  for(const e of SW.adj(o.g,o.id)){
   const [a,b]=SW.edge(o.g,e);band(swNum(SW.length(o.g,e))+' cm',{x:(a.x+b.x)/2,y:(a.y+b.y)/2},swColors[o.net],-1)
  }
 }
 if(!swPrinting)swInline(o);
 ctx.restore()
}
function swCSV(){
 const s=swGet(),r=swReport(s);
 const lines=[['Temiz su ön hesabı','Plan','Örnek sevk','Örnek sevk eksi plan','Birim'],...r.rows.map(x=>[x.label,swNum(x.q),swNum(x.ship),swNum(x.diff),x.u]),
 [],['Hat','Yatay (cm)','Düşey (cm)','Toplam (cm)'],...['c','h'].map(n=>[swNames[n],...['flat','rise','sum'].map(k=>swNum(r.totals[n][k]))]),
 [],['Ürün','Hat','Yükseklik (cm)'],...['c','h'].flatMap(n=>Object.values(s[n].p).filter(p=>p.unit||p.type?.startsWith('heater')).map(p=>[p.name,swNames[n],swNum(p.height)])),
 [],[swInfo(s)],['20 mm varsayımı · 4 m boy. Tapa türü, atlama ve stok kesimleri teyit bekliyor.'],...[...r.warnings,...r.cautions].map(t=>[t])];
 const url=URL.createObjectURL(new Blob(['\uFEFF'+lines.map(a=>a.map(t=>'"'+String(t).replaceAll('"','""')+'"').join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
 const a=document.createElement('a');a.href=url;a.download='Temiz-su-on-hesabi.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),3000)
}
function swPrint(){
 const s=swGet();if(!s)return fdNotice('Önce otomatik çizimi başlatın.');
 const r=swReport(s),orig={...view},was=swPrinting;let img;
 const oldWidth=width,oldHeight=height,light=document.body.classList.contains('at-light');
 try{
  swPrinting=true;document.body.classList.add('at-light');width=1120;height=1160;cv.width=width*2;cv.height=height*2;ctx.setTransform(2,0,0,2,0,0);
  swZoom('all');img=cv.toDataURL('image/png')
 }finally{
  if(!light)document.body.classList.remove('at-light');
  swPrinting=was;width=oldWidth;height=oldHeight;Object.assign(view,orig);resize()
 }
 const win=window.open('','_blank');if(!win)return fdNotice('Paftayı açmak için yeni pencereye izin verin.');
 win.document.write('<!doctype html><html lang="tr"><meta charset="utf-8"><title>Temiz su · Ön hesap</title><style>@page{size:A3 landscape;margin:11mm}body{font:15px Segoe UI,Arial;color:#183847}main{display:grid;grid-template-columns:2fr 1fr;gap:26px}img{width:100%;max-height:225mm;object-fit:contain}table{width:100%;border-collapse:collapse}th,td{text-align:right;border-bottom:1px solid #c8d9dc;padding:7px}th:first-child{text-align:left}b{color:#066fc1}strong,.sw-short{color:#cc4132}p{line-height:1.42}</style><h2>'+safe(serviceModel.name)+' · Zemin kat · Temiz su ön hesabı</h2><main><div><img src="'+img+'"><p><b>Soğuk su '+swM(r.totals.c.sum)+'</b>　<strong>Sıcak su '+swM(r.totals.h.sum)+'</strong>　Toplam '+swM(r.total)+' · Şematik, ölçeksiz</p></div><div>'+swTable(r,s.cfg.pack)+'<p>'+safe(swInfo(s))+'</p><p>20 mm · 4 m boy varsayımı. Fark = sevk − plan. — miktarı teyit edilecek kalemler. Tapa tipi ve geçişler doğrulanmalı.</p><p>'+safe([...r.warnings,...r.cautions].join(' '))+'</p><p>Toplam yuvarlamadan önce hesaplanır. Düşeyler dahil, fire ve kaynak payları hariç. Basınç, çap, kot ve bağlantılar sahada doğrulanmalıdır. Uygulama onayı içermez.</p></div></main></html>');
 win.document.close();win.document.querySelector('img').decode().then(()=>win.print())
}


function wpData(){return draft?.plumbing||{version:1,points:[],rooms:[],lines:[],seq:0,note:''}}
function wpEdit(fn){const aside=$('wp').parentElement,pos=aside.scrollTop;const ok=mutate(()=>{draft.plumbing??=wpData();fn(draft.plumbing)});aside.scrollTop=pos;return ok}
function wpId(d){let id;do{id='N'+String(++d.seq).padStart(2,'0')}while(d.points.some(p=>p.id===id));return id}
const wpStamp=f=>JSON.stringify([f.kind,f.x,f.y,f.w,f.d,f.angle||0,!!f.mirror]);
function wpCad(f){
 const s=cadCenters[f.id];
 return s&&f.kind===s.kind&&Math.abs(f.x-s.fx)<.01&&Math.abs(f.y-s.fy)<.01&&f.w===s.w&&f.d===s.d&&(f.angle||0)===s.angle&&!!f.mirror===s.mirror?s:null;
}
function portMissing(f,d){
 return wpKinds[f.kind]&&(!d.points.some(a=>a.source===f.id)||(feed(f)&&!d.points.some(a=>a.source===feedId(f))));
}
function wpImport(){
 wpTab='Noktalar';wpTool='';let count=0;
 wpEdit(d=>{
  for(const f of rvFixtures()){
   if(!wpKinds[f.kind]||d.points.some(p=>p.source===f.id))continue;
   const o=fixtureDrain(f,d),xy=rvAxes(f,o.x,o.y),match=!!wpCad(f);
   const point={id:wpId(d),...xy,label:feed(f)?(f.kind==='washer'?'Makine gideri':'Duş gideri'):wpKinds[f.kind],system:feed(f)?'Atık su':'Temiz + atık',method:'Aday',source:f.id,stamp:wpStamp(f),origin:match?'DWG sembolü':'Ürün · gider önerisi'};
   d.points.push(point);if(!count++)wpSel=point.id;
  }
  // Keep pre-existing point IDs, pipe references and manual coordinates.
  for(const f of rvFixtures().filter(feed)){
   if(d.points.some(p=>p.source===feedId(f)))continue;
   const a=BathPorts.connection(f);
   const point={id:wpId(d),...a.pos,label:a.title,system:'Temiz su',method:'Aday',source:feedId(f),stamp:feedStamp(f),origin:a.title};
   d.points.push(point);if(!count++)wpSel=point.id;
  }
 });if(!count)fdNotice('Yeni armatür bulunmadı. Manuel nokta ekleyebilirsiniz.')
}
function wpHeadroom(r){
 if(!r?.required||r.finish==null)return 'Kot ve toplam ihtiyaç ölçüsü bekleniyor';
 const low=r.decision==='Düşük döşeme';
 if(low&&!r.depth)return 'Kaba kot düşümü bekleniyor';
 const available=r.finish+(low?r.depth:0),diff=available-r.required;
 return 'Mevcut '+fmt(available)+' mm · ihtiyaç '+fmt(r.required)+' mm · '+(diff<0?fmt(-diff)+' mm eksik':fmt(diff)+' mm pay');
}
// Remove zero-area out-and-back partitions before polygon intersection.
// Keep actual wall bodies as separate obstacles in rvWalls().
function wpBoundary(ids){
 const a=ids.slice();
 while(a.length>3){
  const i=a.findIndex((v,i)=>v===a[(i+2)%a.length]);
  if(i===-1)break;
  if(i+2>=a.length)a.unshift(...a.splice(i));
  a.splice(i+2>=a.length?0:i,2)
 }
 return a
}
function wpRooms(data){
 const map=new Map(G.nodes.map(n=>[n.id,n]));
 return G.rooms.map(r=>{
  const name=typeof roomLabel==='function'?roomLabel(r):r.ozelAd||r.ad||r.tip,poly=wpBoundary(r.nodeIds).map(id=>map.get(id)).filter(Boolean),rec=data.rooms.find(a=>a.id===r.id),stamp=JSON.stringify(poly.map(a=>[a.x,a.y]));
  const wet=!!rec||['banyo','mutfak','wc'].includes(r.tip)||/çamaşır|duş|wc\b|tuvalet|ıslak|banyo|mutfak/i.test(name)||rvFixtures().some(f=>wpKinds[f.kind]&&D.inside(f,poly));
  return {id:r.id,name,veranda:r.tip==='veranda'||/açık veranda/i.test(name),x:r.cx,y:r.cy,poly,wet,stamp,stale:!!rec&&rec.stamp!==stamp,required:rec?.required??null,clearance:wpHeadroom(rec),decision:rec?.decision||wpDecisions[0],depth:rec?.depth??null,finish:rec?.finish??null,slope:rec?.slope??null}
 }).filter(r=>r.poly.length>=3)
}
const wpRound=n=>+n.toFixed(2),wpXY=p=>({X:wpRound((p.x-bounds.l)*10),Y:wpRound((bounds.b-p.y)*10)});
function waterReadout(){return ''}
function waterModel(){
 if(!draft||!closed||check())throw Error('Önce su basmanı sınırını kapatın.');
 const data=copy(wpData()),rooms=wpRooms(data),walls=fdWalls(),warnings=[],outside=posts.filter(p=>p.out).length;
 const fixtures=rvFixtures().filter(f=>wpKinds[f.kind]).map(f=>({...f,paths:wpCad(f)?.paths}));
 const reservations=rvModel(fixtures,data,basePoly,posts,rooms);
 rvAlign(data,reservations,fixtures);
 for(const f of fixtures){
  Object.defineProperty(f,'_outlet',{value:fixtureDrain(f,data)});
  if(BathPorts.wc(f)&&!f.wcException&&BathPorts.issue(f))warnings.push(wpKinds[f.kind]+' · '+BathPorts.issue(f));
 }
 for(const r of reservations)if(!r.skip)warnings.push(r.code+' · '+r.label+' · Ölçü ve gider teyidi'+(r.depth?'':' · Derinlik eksik')+(r.warn.length?' · '+r.warn.join(' · '):''));
 const points=data.points.map(p=>{
  const source=wpSource(fixtures,p),room=rooms.find(r=>D.inside(p,r.poly)),round=p.method==='Kılıf'||p.method==='Tam geçiş'&&p.shape!=='Dikdörtgen',size=round||['Cep','Tam geçiş'].includes(p.method);
  const rw=size?(p.width||0)/10:0,rh=round?rw:size?(p.height||0)/10:0;
  const warn=[],spec=[];
  const wc=source&&reservations.find(q=>q.pan&&!q.fixed&&q.f.id===p.source);
  if(wc){spec.push(rvPanText(wc));if(wc.wcBack&&wc.wcHeight==null)warn.push('Duvar çıkış yüksekliği eksik')}
  const supply=source&&feedId(source)===p.source;
  if(p.source&&(!source||p.stamp!==(supply?feedStamp(source):wpStamp(source))))warn.push('Cihaz değişti');
  if(supply){
   const a=BathPorts.connection(source);
   if(a.issue)warn.push(a.issue);
   spec.push(BathPorts.name(source,a.side)+' duvar · '+fmt(a.axis)+' cm');
   if(Math.hypot(a.pos.x-p.x,a.pos.y-p.y)>.01)warn.push('Sabit nokta ve ürün aksı farklı');
  }
  if(p.method!=='Dış hat'&&(!D.inside(p,basePoly)||rw&&rh&&[-1,1].some(a=>[-1,1].some(b=>!D.inside({x:p.x+a*rw/2,y:p.y+b*rh/2},basePoly)))))warn.push('Sınır dışında');
  if(p.method==='Aday')warn.push('Aks teyidi');
  else if(p.z==null)warn.push('Kot eksik');
  if(!p.note&&p.method!=='Aday')warn.push('Referans eksik');
  if(p.pipe)spec.push('Boru Ø'+fmt(p.pipe));
  if(p.method==='Kılıf'){
   if(p.sleeveZ==null)warn.push('Kılıf üst kotu eksik');else {spec.push('Kılıf üst kotu '+fmt(p.sleeveZ));if(room?.finish!=null&&p.sleeveZ<=room.finish)warn.push('Kılıf üstünü kontrol et')}
   if(!p.inner||!p.outer||!p.pipe)warn.push('Kılıf / boru ölçüsü');
   else spec.push('Kılıf '+fmt(p.inner)+'/'+fmt(p.outer));
  }
  if(size){
   if(!p.pipe)warn.push('Boru çapı eksik');
   if(rw&&rh&&p.pipe&&Math.min(rw,rh)*10<p.pipe)warn.push('Boşluk borudan küçük');
   if(!rw||!rh)warn.push('Boşluk eksik');
   else spec.push((round?'Ø'+fmt(p.width):fmt(p.width)+'×'+fmt(p.height))+(p.method==='Cep'?' h'+(p.depth?fmt(p.depth):'?'):''));
   if(p.method==='Cep'&&(!p.depth||p.depth>=draft.height*10||p.depth>=data.detail?.slab))warn.push('Cep derinliği');
   if(posts.some(q=>Math.abs(q.x-p.x)<(q.w+rw)/2&&Math.abs(q.y-p.y)<(q.d+rh)/2))warn.push('Direkle çakışma');
   if(walls.some(q=>D.projection(p,q.a,q.b).distance<=.5*(q.k+Math.hypot(rw,rh))))warn.push('Duvarı kontrol et');
  }
  return {...p,...wpXY(p),room:room?.name||'Dış alan',roomId:room?.id,z:p.z??null,datum:p.datum||'Eksen',note:p.note||'',color:wpTypes[p.system]||'#495d72',spec:spec.join(' · '),warn:warn.join(' · '),rw,rh,round};
 });
 for(const p of points)if(points.some(q=>p!==q&&(Math.hypot(p.x-q.x,p.y-q.y)<.01||p.rw&&q.rw&&Math.abs(p.x-q.x)<(p.rw+q.rw)/2&&Math.abs(p.y-q.y)<(p.rh+q.rh)/2)))p.warn=[p.warn,'Çakışma'].filter(Boolean).join(' · ');
 const lines=data.lines.map((l,index)=>{
  const a=points.find(p=>p.id===l.from),b=points.find(p=>p.id===l.to);
  if(!a||!b)return null;
  const length=wpRound(10*Math.hypot(a.x-b.x,a.y-b.y)),gravity=l.system==='Atık su',slope=gravity&&a.z!=null&&b.z!=null&&length&&a.datum==='Taban'&&b.datum==='Taban'?100*(a.z-b.z)/length:null;
  const label=l.from+' → '+l.to+' · '+fmt(length)+' mm'+(slope!=null?' · %'+fmt(slope):'');
  if(gravity&&(slope==null||slope<=0))warnings.push(label+' · Hat yönünü ve iki boru taban kotunu doğrulayın.');
  return {index,a,b,label,color:wpTypes[l.system],system:l.system}
 }).filter(Boolean);
 if(draft.landings.some(entryPostClash))warnings.push('Sahanlık veya basamak direkle çakışıyor.');
 warnings.push(...A.warnings(draft));
 if(outside)warnings.push(outside+' direk ana beton dışına taşıyor. Mesnet ve ayrı temel kararını doğrulayın.');
 if(D.unsupported(draft,G.nodes,G.segs).length)warnings.push('Duvar veya veranda ana beton sınırını aşıyor.');
 const missing=(G.fixtures||[]).filter(f=>portMissing(f,data));
 if(missing.length)warnings.push(missing.length+' cihazın tesisat işareti yok.');
 const wet=rooms.filter(r=>r.wet),empty=wet.filter(r=>!points.some(p=>p.roomId===r.id));
 if(empty.length)warnings.push('Noktası olmayan mahal · '+empty.map(r=>r.name).join(', '));
 if(wet.some(r=>r.stale)||data.rooms.some(r=>!wet.some(q=>r.id===q.id)))warnings.push('Mahal değişti. Islak hacim kararlarını tekrar kontrol edin.');
 for(const r of wet){
  if(r.clearance.endsWith('eksik'))warnings.push(r.name+' · '+r.clearance+'. Ürün, hat kotu, yerel cep veya düşük döşeme kesitini yeniden değerlendirin.');
  if(r.decision==='Yerel rezervasyon'&&!points.some(q=>q.roomId===r.id&&q.method==='Cep'))warnings.push(r.name+' · Yerel rezervasyon seçildi. Planda cebi tanımlayın.');
 }
 if(wet.some(r=>!r.required))warnings.push('Ürün ve boru hattı dahil toplam yükseklik ihtiyacı tanımsız mahal var.');
 if(wet.some(r=>r.decision==='Düşük döşeme'&&!r.depth))warnings.push('Düşük döşeme için kaba kot düşümünü girin.');
 if(wet.some(r=>r.finish==null||r.slope==null))warnings.push('Bitmiş kotu veya yüzey eğimi tanımsız mahal var. Süzgeç ve yalıtım detayını doğrulayın.');
 if(wet.some(r=>r.decision===wpDecisions[0]))warnings.push('Döşeme kararı bekleyen mahal var. Sifon, şap, yalıtım ve bitmiş kotları kontrol edin.');
 let swNet=null;
 if(data.supply){
  const si=swInput({fixtures,points,walls,rooms});
  swNet=SW.sync(data.supply,si);
  const sr=SW.bom(swNet,si);
  warnings.push(...sr.warnings);
  if(lines.some(l=>l.system!=='Atık su'))warnings.push('Boru şemasındaki ek temiz su çizgileri ön hesaba dahil edilmez.');
 }
 if(!Object.values(swNet?.c.p||{}).some(p=>p.type==='in')&&!points.some(p=>p.label==='Temiz su girişi'))warnings.push('Ana temiz su girişi işaretlenmedi.');
 if(!points.some(p=>p.label==='Atık su çıkışı')||!points.some(p=>p.label==='Rögar'&&p.z!=null&&p.datum==='Taban'))warnings.push('Atık su çıkışı ve rögar bağlantı kotunu doğrulayın.');
 if(points.some(p=>p.warn))warnings.push('Nokta cetvelindeki ürün, aks, ölçü ve kot uyarılarını kontrol edin.');
 for(const sys of ['Temiz su','Atık su','Sıcak su']){
  if(swNet&&sys!=='Atık su')continue;
  const sewer=sys==='Atık su',relevant=points.filter(q=>wpAccept(q,sys)),set=lines.filter(l=>l.system===sys);
  if(!relevant.length)continue;
  if(!set.length){warnings.push(sys+' hattı çizilmedi.');continue}
  const targets=sewer?['Rögar']:sys==='Temiz su'?['Temiz su girişi']:[],linked=new Set(relevant.filter(p=>targets.includes(p.label)).map(p=>p.id));
  for(let i=0;i<set.length;i++)for(const l of set){const [from,to]=sewer?[l.b,l.a]:[l.a,l.b];if(linked.has(from.id))linked.add(to.id)}
  const missing=relevant.filter(p=>!set.some(l=>l.a.id===p.id||l.b.id===p.id)||targets.length&&!linked.has(p.id));
  if(missing.length)warnings.push(sys+' · Yönü veya bağlantısı eksik '+missing.map(p=>p.id).join(', '));
 }
 if(!lines.length&&!data.supply)warnings.push('Boru güzergâhı tanımlanmadı.');else warnings.push('Hatlar şematiktir. Kot, eğim, kesişim, taşıyıcılar ve altyapı bağlantısı proje müellifince kontrol edilmelidir.');
 const landings=D.parts(draft).filter(v=>v.poly&&v.poly.length).map(v=>v.poly).slice(1);
 const doors=doorList.map(({a,b,thickness})=>({a,b,thickness}));

 const site=siteBuild(data,points,warnings),loops=siteLoops(walls);
 if(!loops.length)warnings.push('Dış duvar çevrimi kapalı değil. Yapı dış yüzünü doğrulayın.');
 for(const r of rooms)if(/çamaşır/i.test(r.name)&&!points.some(p=>p.roomId===r.id))warnings.push(r.name+' · Tesisat noktası tanımlanmadı.');
 return {...site,loops,doors,fixtures,reservations,name:Studio.state().projectName||'Proje',height:draft.height,poly:basePoly,walls,posts,rooms,points,lines,landings,warnings,note:data.note||''};
}
function wpHint(){if(swActive())return swPlacing?'Duvarın oda tarafına tıklayın · Esc iptal':swTab==='sources'?'Isıtıcıyı veya adını sürükleyin · Sağdan ürünlerin suyunu açıp kapatın':swTool?'Köşeleri seçin · Enter bitirir · Esc vazgeçer':'Boruyu sürükleyin · 1 cm adım · Ölçü için tıklayın · Ctrl Z geri alır';if(rvActive())return rvNext?'İki nokta seçin · Esc ile iptal':'Gövde, sarı gider ve turuncu hat ayrı ayrı sürüklenir · 1 cm adım · Esc iptal';if(wpTab==='Hatlar')return 'Önce başlangıcı, sonra bitişi seçin · Esc seçimi temizler';return wpTool?wpTool+' için plana tıkla · Esc ile iptal':wpTab==='Noktalar'?'Nokta seçin · Üründen ayırmak için önce sabitleyin':wpTab==='Mahaller'?'Planda bir oda seçin':'Uyarıları kontrol edin'}
function wpDown(p){if(swActive())return swDown(p);
 if(rvActive())return rvDown(p);
 if(wpTool){const label=wpTool;wpTool='';wpTab='Noktalar';wpEdit(d=>{const id=wpId(d);d.points.push({id,x:+p.x.toFixed(3),y:+p.y.toFixed(3),label,system:wpManual[label],method:['Rögar','Atık su çıkışı','Temiz su girişi'].includes(label)?'Dış hat':'Aday',origin:'Elle'});wpSel=id});return}
 const q=wpTargets.map(q=>({...q,dist:Math.hypot(q.x-p.x,q.y-p.y)*view.scale})).sort((a,b)=>a.dist-b.dist)[0];
 if(wpTab==='Hatlar'){
  if(!q||q.dist>15)return fdNotice('Bir N işaretine veya yanındaki numaraya dokunun.');
  const a=serviceModel.points.find(t=>t.id===q.id);
  if(!wpAccept(a,wpLink.system))return fdNotice(q.id+' için '+wpLink.system.toLocaleLowerCase('tr')+' bağlantısı yok. Boru türünü değiştirin.');
  if(wpLink.from&&wpLink.to){wpLink.from='';wpLink.to=''}
  if([wpLink.from,wpLink.to].includes(q.id))return fdNotice('Diğer uç için farklı bir nokta seçin.');
  wpLink[wpLink.from?'to':'from']=q.id;
  refresh();cv.focus({preventScroll:true});return
 }
 if(wpTab==='Noktalar'&&q?.dist<=14){
  const point=serviceModel.points.find(t=>t.id===q.id);
  wpSel=q.id;drag=wpAttached(point)?null:{water:true,start:p,base:point};refresh();return
 }
 if(wpTab==='Mahaller'){const room=serviceModel.rooms.find(r=>D.inside(p,r.poly));if(room){wpRoom=room.id;refresh()}}
}
function wpMove(p){if(swActive())return swMove(p);mouse=p;if(drag?.drain)return rvDragDrain(p);if(drag?.track)return rvDragTrack(p);if(drag?.reserve)drag.next=Math.hypot(p.x-drag.start.x,p.y-drag.start.y)>=.5?p:null;
 else if(drag?.water)drag.next=Math.hypot(drag.start.x-p.x,drag.start.y-p.y)*view.scale<=3?null:{x:drag.base.x+Math.round(p.x-drag.start.x),y:drag.base.y+Math.round(p.y-drag.start.y)};paint()}
function wpUp(){if(drag?.sw)return swUp();if(drag?.drain)return rvFinishDrain();if(drag?.track)return rvFinishTrack();if(drag?.reserve)return rvUp();const n=drag.next;drag=null;if(n)wpEdit(d=>{const a=d.points.find(q=>q.id===wpSel);a.x=+n.x.toFixed(3);a.y=+n.y.toFixed(3);a.origin='Elle taşındı'});else paint()}
function paintWater(m){if(swActive())return swPaint(m);
 if(rvActive())return rvPaint(m);
 wpTargets=[];ctx.save();ctx.lineWidth=1;
 for(const r of m.rooms.filter(r=>r.wet||r.id===wpRoom)){
  path(r.poly);ctx.fillStyle=r.id===wpRoom&&wpTab==='Mahaller'?'#22ad9750':r.depth?'#e99e4848':'#138bc918';ctx.fill();
  if(r.depth){ctx.save();ctx.clip();ctx.strokeStyle='#b4682570';ctx.beginPath();for(let x=-height;x<width;x+=10){ctx.moveTo(x,height);ctx.lineTo(x+height,0)}ctx.stroke();ctx.restore()}
 }
 for(const f of m.fixtures){const a=at(f);rvSymbol(ctx,f,a.x,a.y,view.scale,.4)}
 const here=p=>drag?.water&&p.id===wpSel&&drag.next||p;
 const chosen=id=>wpTab==='Hatlar'&&[wpLink?.from,wpLink?.to].includes(id);
 const pipe=(a,b,color,preview=false)=>{
  const pa=at(a),pb=at(b),angle=Math.atan2(pb.y-pa.y,pb.x-pa.x);
  ctx.save();path([a,b],false);ctx.strokeStyle=color;ctx.lineWidth=preview?2:2.5;
  if(preview)ctx.setLineDash([6,5]);ctx.stroke();
  if(!preview&&Math.hypot(pb.x-pa.x,pb.y-pa.y)>35){
   ctx.translate((pa.x+pb.x)/2,(pa.y+pb.y)/2);ctx.rotate(angle);
   ctx.beginPath();ctx.moveTo(-5,-5);ctx.lineTo(5,0);ctx.lineTo(-5,5);ctx.stroke()
  }ctx.restore()
 };
 for(const l of m.lines)pipe(here(l.a),here(l.b),l.color);
 if(wpTab==='Hatlar'&&wpLink?.from&&wpLink.to&&!wpLinkError(m,wpLink)){
  pipe(m.points.find(p=>p.id===wpLink.from),m.points.find(p=>p.id===wpLink.to),wpTypes[wpLink.system],true)
 }
 const used=[];ctx.textAlign='center';ctx.font='bold 11px Segoe UI';
 for(const p of m.points.slice().sort((a,b)=>(a.id===wpSel?-1:0)-(b.id===wpSel?-1:0))){
  const here=drag?.water&&p.id===wpSel&&drag.next||p,s=at(here),active=wpTab==='Hatlar'?chosen(p.id):p.id===wpSel;
   if(wpTab==='Hatlar'&&!wpAccept(p,wpLink?.system)){ctx.globalAlpha=.43}else ctx.globalAlpha=1;
  wpTargets.push({...here,id:p.id});ctx.strokeStyle=p.color;ctx.lineWidth=1.5;
  if(p.rw&&p.rh){const w=p.rw*view.scale,h=p.rh*view.scale;ctx.beginPath();if(p.round)ctx.arc(s.x,s.y,w/2,0,Math.PI*2);else ctx.rect(s.x-w/2,s.y-h/2,w,h);ctx.fillStyle=p.color+'50';ctx.fill();ctx.stroke()}
  ctx.beginPath();ctx.arc(s.x,s.y,active?7:4,0,Math.PI*2);ctx.fillStyle=p.method==='Aday'?'#fff':p.color;ctx.fill();ctx.stroke();
  for(let i=0;i<28;i++){const ang=Math.PI*(2*i-1)/4,dist=21+Math.floor(i/4)*19,x=s.x+Math.cos(ang)*dist,y=s.y+Math.sin(ang)*dist;
   if(x<18||x>width-18||y<10||y>height-10||used.some(q=>Math.abs(q.x-x)<35&&Math.abs(q.y-y)<19)||m.points.some(a=>Math.abs(at(a).x-x)<20&&Math.abs(at(a).y-y)<13))continue;
   ctx.beginPath();ctx.moveTo(s.x,s.y);ctx.lineTo(x,y);ctx.stroke();ctx.fillStyle=active?'#10354c':'white';ctx.fillRect(x-15,y-8,30,16);ctx.strokeRect(x-15,y-8,30,16);ctx.fillStyle=active?'white':p.color;ctx.fillText(p.id,x,y+4);used.push({x,y});wpTargets.push({...world({x,y}),id:p.id});break
  }
 }
 ctx.restore();
}

function wpOption(list,value){return list.map(item=>{const [v,s]=Array.isArray(item)?item:[item,item];return '<option value="'+safe(v)+'"'+(v===value?' selected':'')+'>'+safe(s)+'</option>'}).join('')}
function wpField(id,label,value,list){
 const html=list?'<select id="w'+id+'">'+wpOption(list,value)+'</select>':'<input type="text" id="w'+id+'" '+(['note','label','planNote'].includes(id)?'maxlength="130"':'inputmode="decimal"')+' value="'+safe(value==null?'':typeof value==='number'?numTR(value):value)+'">';
 return '<label>'+label+html+'</label>'
}
function wpBind(id,fn){const e=$('w'+id);if(e)e.onchange=()=>{try{fn(e.value)}catch(err){refreshAfterError(err)}}}
function refreshAfterError(e){renderWater();fdNotice(e.message)}
function wpSetMeasure(id,record,value){
 const v=value.trim()===''?null:digits(value,['z','finish','sleeveZ'].includes(id));
 if(v!=null&&(Math.abs(v)>10000000||!['finish','sleeveZ','z'].includes(id)&&v<=0))throw Error('Ölçü aralık dışında.');
 record[id]=v;
}
function wpWarnings(m){
 const groups=[['Beton boşlukları',[]],['Oda ve tesisat',[]],['Yapı ve kesit',[]]];
 for(const s of m.warnings){
  const group=/^B[0-9]+/.test(s)?0:/boru|bağlant|tesisat|^N[0-9]|kot|mahal|su |hatlar|ürün|cihaz/i.test(s)?1:2;
  groups[group][1].push(s)
 }
 return groups.map(([title,list],i)=>!list.length?'':'<details class="wp-more" '+(i===0||i===2?'open':'')+'><summary>'+title+' · '+list.length+'</summary>'+list.map(q=>'<p class="wp-alert">'+safe(q)+'</p>').join('')+'</details>').join('')
}
const wpAttached=p=>p?.source&&p.method==='Aday'&&!/Elle/.test(p.origin||'');
function wpAccept(p,s){return !!p&&(p.system===s||p.system==='Temiz + atık'&&s!=='Sıcak su'||s==='Sıcak su'&&hotMixer(p))}
function wpLinkError(m,{from,to,system}){
 const a=m.points.find(q=>q.id===from),b=m.points.find(q=>q.id===to);
 if(!a||!b)return !a?'Başlangıcı seçin.':'Bitişi seçin.';
 if(from===to)return 'Başlangıç ve bitiş aynı. Başka bir nokta seçin.';
 if(!wpAccept(a,system)||!wpAccept(b,system))return 'Bu iki nokta seçilen boru türüne uygun değil.';
 if(Math.hypot(a.x-b.x,a.y-b.y)<.001)return 'Noktalar üst üste. Önce yerlerini ayırın.';
 const old=m.lines.find(l=>l.system===system&&[l.a.id,l.b.id].includes(from)&&[l.a.id,l.b.id].includes(to));
 if(old)return old.a.id+' → '+old.b.id+' zaten çizili. Yönü değiştirmek için listedeki oku kullanın.';
 return ''
}
function wpLinePanel(m,btn,row){
 const link=wpLink??={from:'',to:'',system:'Atık su'},sys=link.system;
 const pts=m.points.filter(p=>wpAccept(p,sys));
 for(const k of ['from','to'])if(!pts.some(p=>p.id===link[k]))link[k]='';
 const opts=[['','Plandan veya listeden seçin'],...pts.map(q=>[q.id,q.id+' · '+q.label+' / '+q.room])];
 const problem=wpLinkError(m,link);
 let html='<h3>Boru şeması</h3><p>Otomatik dağıtım ve malzeme listesi için Temiz su sekmesine geçin. Buradaki çizgiler ayrı tutulur.</p><p>Bu çizim isteğe bağlıdır. Beton kanalını değiştirmez.</p>'+
  wpField('net','Boru türü',sys,['Atık su','Temiz su','Sıcak su'])+
  '<div class="wp-guidebar">'+(sys==='Atık su'?'Giderden çıkışa doğru':'Su kaynağından ürüne doğru')+' iki N işareti seçin. Kesikli çizgi önizlemedir.</div>'+
  wpField('from','1 · Başlangıç',link.from,opts)+wpField('to','2 · Bitiş',link.to,opts);
 if(pts.length<2)html+='<p class="wp-alert">Bu tür için iki uygun nokta gerekli.</p>'+btn('wpNeed','Nokta ekle');
 else{
  html+='<p role="status" class="'+(problem&&link.from&&link.to?'wp-alert':'rv-info')+'">'+safe(problem||link.from+' → '+link.to+' · '+sys)+'</p>'+
   row(btn('wpResetLink','Seçimi temizle'),btn('wpConnect','Hat ekle','fd-primary'));
 }
 html+='<h3 class="wp-saved">Çizilen hatlar · '+m.lines.length+'</h3>';
 for(const l of m.lines)html+='<div class="wp-connection" style="border-color:'+l.color+'"><div><b>'+safe(l.a.id+' → '+l.b.id)+'</b> · '+safe(l.system)+'<br>'+safe(l.a.label+' → '+l.b.label)+'<br>'+safe([rvExactCm(Math.hypot(l.a.x-l.b.x,l.a.y-l.b.y)),...l.label.split(' · ').slice(2)].join(' · '))+'</div><button data-flip="'+l.index+'" title="Yönü ters çevir" aria-label="Yönü ters çevir">⇄</button><button data-cut="'+l.index+'">Sil</button></div>';
 return html+'<p>Dirsek için Noktalar bölümünden ara nokta ekleyip iki ayrı hat çizin. Atık su eğimi için iki uçta da boru taban kotunu girin.</p>'
}
function renderWater(){
 const m=serviceModel,root=$('wp'),tabs=['Noktalar','Mahaller','Hatlar','Kontrol',rvTab],pts=m.points;
 const p=pts.find(p=>p.id===wpSel)||pts[0],sorted=m.rooms.slice().sort((a,b)=>Number(b.wet)-Number(a.wet)),room=sorted.find(r=>r.id===wpRoom)||sorted[0];
 wpSel=p?.id||'';wpRoom=room?.id||'';
 const fld=(id,label,opts)=>wpField(id,label,p?.[id],opts),row=(...s)=>'<div class="fd-row">'+s.join('')+'</div>',btn=(id,t,c='')=>'<button id="'+id+'" class="'+c+'">'+t+'</button>';
 const names={TemizSu:'Temiz su',Boşluklar:'Beton boşlukları',Noktalar:'Noktalar',Hatlar:'Boru şeması',Mahaller:'Oda kotları',Kontrol:'Kontrol'};
 let html='<nav class="wp-tabs" aria-label="Su tesisatı">'+[rvTab,'TemizSu','Noktalar','Hatlar','Mahaller','Kontrol'].map(v=>'<button '+(v==='Noktalar'?'id="wpPorts" ':'')+'data-wtab="'+v+'" aria-pressed="'+(wpTab===v)+'" class="'+(wpTab===v?'active':'')+'">'+names[v]+'</button>').join('')+'</nav>';
 if(wpTab!==rvTab&&$('rvInline'))$('rvInline').hidden=true;
 if(wpTab!==tabs[3]&&m.posts.some(p=>p.out))html+='<p class="wp-alert">'+m.posts.filter(p=>p.out).length+' direk veya flanş beton dışına taşıyor.</p>';
 if(wpTab===rvTab){
  if(m.fixtures.some(f=>f.kind==='washer'))html+='<div class="wp-shortcut">'+btn('rvMachine','Çamaşır makinesine git')+'</div>';
  html+=rvPanel(m)
 }else if(swActive()){html+=swPanel()}else if(wpTab===tabs[0]){
  html+='<h3>Bağlantı noktaları · '+pts.length+'</h3><div class="wp-colors"><span>Su girişi</span><span>Gider</span><span>İkisi</span><span>Sıcak su</span></div>'+
   '<p>N işareti bir bağlantı yeridir. Halka önerilen yeri gösterir. Merkezini ürünle kontrol edin.</p>'+
   row('<select id="wpManual" aria-label="Yeni nokta türü">'+wpOption(Object.keys(wpManual),wpTool)+'</select>',btn('wpAdd',wpTool?'İptal':'+ Ekle'));
  if(wpTool)html+='<p class="wp-alert">'+safe(wpHint())+'</p>';
  if(p){
   const source=wpSource(m.fixtures,p),attached=wpAttached(p)&&source;
   html+='<select aria-label="Nokta seç" id="wpChoose">'+wpOption(pts.map(q=>[q.id,q.id+' · '+q.label+' / '+q.room]),p.id)+'</select>'+
    '<div class="wp-guidebar"><b>'+safe(p.system)+'</b> · '+(attached?'Ürüne bağlı':source?'Sabit nokta':'Elle eklenen nokta')+'<br>'+
    (attached?'Ürünle birlikte taşınır. Gövdeyi Beton boşlukları bölümünden sürükleyin.':source?'Ürünü taşısanız da burada kalır. Noktayı planda sürükleyebilirsiniz.':'Planda 1 cm adımlarla sürükleyin.')+'</div>'+
    row(btn('wpZoom','Noktaya git'),btn('wpStart','Boru çiz','fd-primary'))+
    (source&&!attached?btn('wpRestore','Ürüne yeniden bağla'):'')+
    fld('note','Tesisat notu')+'<details class="wp-more" id="wpAdvanced" '+($('wpAdvanced')?.open?'open':'')+'><summary>Boru, kot ve geçiş bilgileri</summary>'+
    (p.warn?'<p>'+safe(p.warn)+'</p>':'')+(attached?btn('wpDetach','Üründen ayır ve sabitle'):'')+
    row(fld('system','Tesisat',Object.keys(wpTypes)),fld('method','Bağlantı',wpMethods))+
    row(fld('z','Yükseklik · mm'),wpField('datum','Kot referansı',p.datum||'Eksen',['Eksen','Taban','Üst']))+'<small>Beton üstü sıfır kabul edilir. Yukarı artı, aşağı eksi.</small>';
   html+=row(fld('pipe','Boru dış Ø · mm'),fld('label','Nokta adı'));
   if(p.method==='Kılıf')html+=row(fld('inner','Kılıf iç Ø · mm'),fld('outer','Kılıf dış Ø · mm'));
   if(p.method==='Tam geçiş')html+=wpField('shape','Boşluk biçimi',p.shape||'Daire',['Daire','Dikdörtgen']);
   if(p.method==='Kılıf')html+=fld('sleeveZ','Kılıf üst kotu · mm');
   if(p.round)html+=fld('width','Rezervasyon Ø · mm');
   else if(p.method==='Cep'||p.method==='Tam geçiş')html+=row(fld('width','En · mm'),fld('height','Boy · mm'));
   if(p.method==='Cep')html+=fld('depth','Beton üstünden derinlik · mm');
   html+=btn('wpRemove','Noktayı sil','fd-danger')+'</details>';
  }
  html+='<details class="wp-more"><summary>Eksik ürünler</summary><p>Yeni ürünlerin su ve gider noktalarını ekler. Mevcut numaralar ve notlar korunur.</p>'+btn('wpImport','Eksik noktaları getir')+'</details>';
 }else if(wpTab===tabs[1]){
  html+='<h3>Oda kotları</h3><p>Odayı seçin. Şap payının sifon ve boruya yetip yetmediğini karşılaştırın. Bu hesap 3B betonu değiştirmez.</p>';
  if(room)html+='<select id="wpRoom" aria-label="Mahal seç">'+wpOption(sorted.map(r=>[r.id,r.name+(r.wet?' · '+r.decision:'')]),room.id)+'</select>'+
   wpField('decision','Döşeme çözümü',room.decision,wpDecisions)+(room.decision==='Düşük döşeme'?wpField('depth','Kaba kot düşümü · mm',room.depth):'')+
   row(wpField('finish','Bitmiş zemin kotu · mm',room.finish),wpField('slope','Yüzey eğimi · %',room.slope))+
   wpField('required','Kesitte toplam yükseklik ihtiyacı · mm',room.required)+
   '<small>Bitmiş yüzeyden en alt elemanın altına kadar, ürün, eğimli hat ve katmanları aynı kesitte ölçün.</small><p class="'+(room.clearance.endsWith('eksik')?'wp-alert':'')+'"><b>'+safe(room.clearance)+'</b></p>'+
   '<p>Beton üstü sıfırdır. Eksik pay çıkarsa kesiti kontrol edin. Yerel cep için Noktalar bölümünü kullanın.</p>'+
   (room.stale?btn('wpRoomReset','Değişen mahali yeniden değerlendir'):'')+
   '<h3>Bu odada</h3><p>'+safe(pts.filter(q=>q.roomId===room.id).map(q=>q.id+' '+q.label).join(' · ')||'Nokta bulunamadı')+'</p>';
  else html+='<p>Kapalı mahal bulunamadı.</p>';
 }else if(wpTab===tabs[2]){
  html+=wpLinePanel(m,btn,row);
 }else{
  html+='<h3>Döküm öncesi kontrol</h3>'+wpSection(m.detail)+wpField('planNote','Proje referansı / not',m.note)+wpWarnings(m)+'<p>Öneriler, hatlar ve kot kararları koordinasyon içindir. 3D ve beton metrajı tesisat düşülmeden hesaplanır.</p>';
 }
 root.innerHTML=html;
 if(swActive())swBind();if(wpTab===rvTab)rvBind();if(wpTab==='Kontrol')wpSectionBind();
 root.querySelectorAll('[data-wtab]').forEach(b=>b.onclick=()=>{if(siteBlock())return;rvReset();swReset(true);wpTab=b.dataset.wtab;wpTool='';wpLink=null;refresh();root.parentElement.scrollTop=0});
 const act=(k,f)=>{if($(k))$(k).onclick=f};
 act('wpStart',()=>{
  const inlet=p.system==='Temiz su'||p.system==='Sıcak su';
  wpLink={system:p.system==='Temiz + atık'?'Atık su':p.system,from:inlet?'':p.id,to:inlet?p.id:''};
  wpTab='Hatlar';wpTool='';refresh();root.parentElement.scrollTop=0
 });
 act('wpDetach',()=>{
  if(!confirm('Nokta sabit kalacak ve ilgili otomatik beton boşluğu devre dışı kalabilir. Üründen ayrı taşımak istiyor musunuz?'))return;
  wpEdit(d=>Object.assign(d.points.find(a=>a.id===p.id),{x:p.x,y:p.y,origin:'Elle sabitlendi'}))
 });
 act('wpRestore',()=>{
  if(p.method!=='Aday'&&!confirm('Özel geçiş tanımı kaldırılacak. Numara, boru hatları ve not korunacak. Ürüne bağlansın mı?'))return;
  wpEdit(d=>{
   const a=d.points.find(q=>q.id===p.id);
   a.method='Aday';a.origin='Ürün';
   for(const key of ['width','height','depth','inner','outer','sleeveZ','shape'])delete a[key];
   rvAlign(d,rvModel(m.fixtures,d,basePoly,posts,m.rooms),m.fixtures)
  })
 });
 act('wpImport',wpImport);act('wpAdd',()=>{wpTool=wpTool?'':$('wpManual').value;refresh()});
 if($('wpManual'))$('wpManual').onchange=e=>{if(wpTool){wpTool=e.target.value;refresh()}};
 if($('wpChoose'))$('wpChoose').onchange=e=>{wpSel=e.target.value;wpTool='';refresh()};
 act('wpZoom',()=>{view.scale=Math.max(view.scale,Math.min(width,height)/340);view.x=width/2-p.x*view.scale;view.y=height/2-p.y*view.scale;paint()});
 act('wpRemove',()=>{if(!confirm('Bu nokta ve bağlı boru çizgileri silinsin mi? Ürün planda kalır.'))return;wpEdit(d=>{d.points=d.points.filter(a=>a.id!==wpSel);d.lines=d.lines.filter(l=>l.from!==wpSel&&l.to!==wpSel)})});
 if($('wpRoom'))$('wpRoom').onchange=e=>{wpRoom=e.target.value;refresh()};
 if(wpTab==='Noktalar')for(const id of ['label','z','datum','note','method','system','pipe','inner','outer','sleeveZ','shape','width','height','depth'])wpBind(id,v=>wpEdit(d=>{
  const a=d.points.find(q=>q.id===wpSel);
  if(a.method==='Aday'&&a.source&&!/Elle/.test(a.origin||'')&&p?.id===a.id){
   Object.assign(a,{x:p.x,y:p.y,stamp:p.stamp,origin:p.origin})
  }
  if(['label','datum','note','method','system','shape'].includes(id)){
   if(id==='system'&&d.lines.some(l=>(l.from===a.id||l.to===a.id)&&v!==l.system&&!(v==='Temiz su'&&l.system==='Sıcak su'&&hotMixer(a))&&(v!=='Temiz + atık'||l.system==='Sıcak su')))throw Error('Önce bağlı hattı kaldırın.');
   if(id==='method'||id==='shape')for(const k of ['width','height','depth','inner','outer','sleeveZ'])delete a[k];
   a[id]=v.trim()||a[id];
  }else wpSetMeasure(id,a,v);
  if((a.method==='Tam geçiş'||a.method==='Cep')&&a.pipe&&((a.width&&a.width<a.pipe)||(a.height&&a.height<a.pipe)))throw Error('Rezervasyon boru dış çapından küçük olamaz.');
  if(a.method==='Kılıf'&&(a.inner&&a.pipe&&a.inner<=a.pipe||a.inner&&a.outer&&a.outer<=a.inner||a.outer&&a.width&&a.width<a.outer))throw Error('Boru dış çapı, kılıf iç ve dış çapları ile rezervasyon sırasını kontrol edin.');
  if(a.method==='Cep'&&a.depth>=draft.height*10)throw Error('Cep derinliği beton yüksekliğine ulaşamaz. Tam geçiş için ayrı detay seçin.');
 }));
 if(wpTab==='Mahaller')for(const id of ['decision','depth','finish','slope','required'])wpBind(id,v=>wpEdit(d=>{
  let a=d.rooms.find(q=>q.id===wpRoom);if(!a){a={id:wpRoom,stamp:room.stamp};d.rooms.push(a)}
  if(id==='decision'){a.decision=v;a.depth=null}else wpSetMeasure(id,a,v);
 }));
 act('wpRoomReset',()=>wpEdit(d=>d.rooms=d.rooms.filter(r=>r.id!==wpRoom)));
 wpBind('planNote',v=>wpEdit(d=>d.note=v));
 if(wpTab==='Hatlar'){
  const current=()=>({from:$('wfrom').value,to:$('wto').value,system:$('wnet').value});
  const redraw=link=>{wpLink=link;renderWater();paint();cv.focus({preventScroll:true})};
  for(const k of ['from','to','net'])wpBind(k,()=>redraw(current()));
  const clear=()=>redraw({from:'',to:'',system:$('wnet').value});
  act('wpResetLink',clear);act('wpNeed',()=>{$('wpPorts').click()});
  act('wpConnect',()=>{
   const entry=current(),problem=wpLinkError(m,entry);
   if(problem){redraw(entry);return fdNotice(problem)}
   wpLink={from:'',to:'',system:entry.system};
   if(!wpEdit(d=>d.lines.push(entry)))redraw(entry)
  });
  root.querySelectorAll('[data-cut]').forEach(b=>b.onclick=()=>wpEdit(d=>d.lines.splice(+b.dataset.cut,1)));
  root.querySelectorAll('[data-flip]').forEach(b=>b.onclick=()=>wpEdit(d=>{const l=d.lines[+b.dataset.flip];[l.from,l.to]=[l.to,l.from]}))
 }
}
$('fdWater').onclick=()=>{
 if(G.building?.active>0)return fdNotice('Su basmanı için önce zemin katı açın.');
 if(!closed&&!draft)$('fdAuto').click();if(draft&&closed&&!check()&&(!draft.plumbing||rvFixtures().some(f=>portMissing(f,wpData()))))wpImport()
 if(!draft||!closed||check())return fdNotice('Önce beton sınırını kapatın.');
 mode=mode==='water'?'edit':'water';rvReset();swReset(true);wpTab=rvTab;wpLink=null;wpTool='';selected=-1;selectedLanding=null;refresh();$('wp').parentElement.scrollTop=0;fit()
};
function wpDialog(printing,onlyReserves=false){if(printing&&siteBlock())return;
 const modal=document.createElement('dialog');modal.className='wp-guide'+(printing?' wp-preview':'');
 modal.innerHTML='<div class="wp-head"><strong>'+(printing?'Ölçülü su basmanı · A3 yatay · Taslak':'Su basmanı · Kesit ve saha rehberi')+'</strong>'+(printing?'<button class="fd-primary" id="wpPrint">Yazdır / PDF kaydet</button>':'')+'<button id="wpClose">Kapat</button></div>'+
 (printing?'<iframe title="Su basmanı paftaları"></iframe>':'<div class="wp-doc">'+waterGuide()+'<h3>Uygulama videoları</h3><p>Şantiyeler farklı taşıyıcı sistemler kullanıyor. Görüntüler uygulama örneğidir.</p><p><a target="_blank" rel="noopener noreferrer" href="https://www.youtube.com/watch?v=1YLJdNzBtuc&t=66s">Döküm öncesi pis su hattı</a> · <a target="_blank" rel="noopener noreferrer" href="https://www.youtube.com/watch?v=Jqx-eyW21G8&t=62s">Radye ve PVC hattı</a> · <a target="_blank" rel="noopener noreferrer" href="https://www.youtube.com/watch?v=aFbVWjtyMmc&t=388s">Çelik taban örneği</a></p></div>');
 panel.appendChild(modal);modal.onclose=()=>modal.remove();$('wpClose').onclick=()=>modal.close();modal.showModal();
 if(printing){if(!(G.building?.active>0)&&(!draft.plumbing||rvFixtures().some(f=>portMissing(f,wpData()))))wpImport();const fr=modal.querySelector('iframe');$('wpPrint').disabled=true;fr.onload=()=>{$('wpPrint').disabled=false};fr.srcdoc=withMoves(()=>waterSheet(waterModel(),onlyReserves));$('wpPrint').onclick=()=>fr.contentWindow.print()}
}
$('wpGuide').onclick=()=>wpDialog(false);$('wpSheet').onclick=()=>swActive()?swPrint():wpDialog(true);


function waterGuide(){
  return `<div class="water-guide" lang="tr">
  <style>
  .water-guide{--wg-ink:#173549;--wg-dim:#476377;--wg-green:#086953;--wg-rule:#d6e3e7;background:#fff;color:var(--wg-ink);font:14px/1.48 "Segoe UI",Arial,sans-serif;text-align:left;padding:0 2px;container-type:inline-size}
  .water-guide *{box-sizing:border-box}
  .water-guide .wg-intro,.water-guide .wg-note,.water-guide .wg-info p,.water-guide .wg-info h3,.water-guide .wg-check h3{margin:0}
  .water-guide .wg-intro{padding:11px 15px;background:#ecf6f3;border-left:3px solid #13816a;border-radius:4px 9px 9px 4px;color:#194d44;font-size:13px}
  .water-guide .wg-section{display:grid;grid-template-columns:minmax(0,1.19fr) minmax(0,1fr);gap:clamp(14px,3cqw,28px);align-items:center;padding:18px 0;border-bottom:1px solid var(--wg-rule)}
  .water-guide svg.wg-cut{display:block;width:100%;max-width:510px;margin:auto;height:auto;min-height:0;max-height:none;background:#f7fafb;border-radius:10px;border:1px solid #e1eaee}
  .water-guide .wg-cut text{font:600 12.5px "Segoe UI",Arial,sans-serif;fill:#203f51;letter-spacing:0}
  .water-guide .wg-cut .wg-green{fill:#076d5d}
  .water-guide .wg-cut .wg-copper{fill:#914d17}
  .water-guide .wg-info{min-width:0}
  .water-guide .wg-question{display:block;color:var(--wg-green);font:600 13px/1.38 "Segoe UI",Arial,sans-serif}
  .water-guide .wg-info h3,.water-guide .wg-check h3{color:var(--wg-ink);font:700 17px/1.28 "Segoe UI",Arial,sans-serif;letter-spacing:-.2px;margin:5px 0 8px}
  .water-guide .wg-info p{font-size:13.5px;color:var(--wg-dim);line-height:1.49}
  .water-guide .wg-info p+p{margin-top:7px}
  .water-guide .wg-info strong{color:var(--wg-ink);font-weight:600}
  .water-guide .wg-check{padding:15px 0}
  .water-guide .wg-check ol{display:grid;grid-template-columns:1fr 1fr;gap:9px 25px;list-style:none;margin:11px 0 0;padding:0;counter-reset:wg}
  .water-guide .wg-check li{display:flex;gap:9px;font-size:13px;align-items:flex-start;color:var(--wg-dim);margin:0;padding:0;counter-increment:wg}
  .water-guide .wg-check li:before{content:counter(wg);display:block;flex:none;text-align:center;background:#e4f2ef;color:#086953;font-weight:700;width:22px;line-height:22px;border-radius:6px}
  .water-guide .wg-ref{border-top:1px solid var(--wg-rule);padding:12px 0 6px;color:var(--wg-dim);font-size:13px}
  .water-guide .wg-ref summary{cursor:pointer;color:var(--wg-green);font-size:13px;font-weight:600}
  .water-guide .wg-ref a{display:block;width:fit-content;color:#095d77;text-decoration:underline;text-underline-offset:3px;line-height:1.45;margin:9px 0}
  .water-guide .wg-ref a:hover{color:#063b47}
  .water-guide .wg-ref a:focus-visible,.water-guide .wg-ref summary:focus-visible{outline:2px solid #078571;outline-offset:3px}
  @container (max-width:670px){.water-guide .wg-section,.water-guide .wg-check ol{grid-template-columns:1fr}.water-guide .wg-info{grid-row:1}.water-guide .wg-section{gap:12px}}
  </style>
  <p class="wg-intro"><strong>Kesitler ölçeksizdir.</strong> Önce borunun ve gider gövdesinin betona göre yerini belirleyin. Ölçüleri seçilen ürünün montaj çiziminden ve ilgili proje kesitinden alın.</p>

  <div class="wg-section">
    <svg class="wg-cut" viewBox="0 0 440 222" role="img" aria-label="Kılıflı geçiş kesiti. Boru, kılıfın içinden betonun tamamını geçer. Islak yüzdeki manşet su yalıtımına bağlanır.">
      <defs>
        <pattern id="wg-k-beton" width="34" height="26" patternUnits="userSpaceOnUse">
          <rect width="34" height="26" fill="#dce5e9"/>
          <path d="M5 7l5 2-4 3zM22 18l4-3 2 4z" fill="none" stroke="#a4b6c1" stroke-width=".8"/>
          <path d="M17 4h2M6 22h1M30 7h1" stroke="#95aebc" stroke-width="1.5"/>
        </pattern>
      </defs>
      <g stroke="#4c6b7d" stroke-width="1.25" stroke-linejoin="round" fill="url(#wg-k-beton)">
        <path d="M20 100H169V164H20M420 100H271V164H420"/>
        <path d="M20 80H169V100H20M420 80H271V100H420" fill="#eee4d5"/>
        <path d="M20 70H169V80H20M420 70H271V80H420" fill="#fffdf9"/>
        <path d="M20 80H165V62M420 80H275V62" fill="none" stroke="#058e83" stroke-width="3"/>
        <path d="M139 80H165V53M301 80H275V53" fill="none" stroke="#066b62" stroke-width="5"/>
        <path d="M169 44H180V164H169ZM260 44H271V164H260Z" fill="#e7b178" stroke="#9a5422"/>
        <path d="M180 77H201V97H180ZM239 77H260V97H239Z" fill="#728997"/>
        <path d="M201 16V184H208V16M239 16V184H232V16" fill="#75bfb4" stroke="#076a62"/>
      </g>
      <path d="M220 7V192" stroke="#729aab" stroke-dasharray="7 3 1 3"/>
      <g fill="none" stroke="#567789" stroke-linecap="round" stroke-width="1.1">
        <path d="M64 28H142L172 49M333 25H284L237 38M79 48H123L152 80M346 121H324L310 70"/>
        <path d="M169 171V202M271 171V202M169 194H271M164 199L174 189M266 199L276 189"/>
      </g>
      <g fill="#3c6171"><circle cx="172" cy="49" r="2.5"/><circle cx="237" cy="38" r="2.5"/><circle cx="152" cy="80" r="2.5"/><circle cx="310" cy="70" r="2.5"/></g>
      <text x="21" y="32" class="wg-copper">Kılıf</text>
      <text x="21" y="52" class="wg-green">Manşet</text>
      <text x="339" y="29">Boru</text>
      <text x="350" y="124">Bitmiş</text><text x="350" y="139">döşeme</text>
      <text x="31" y="137">Beton</text>
      <text x="220" y="214" text-anchor="middle">Kılıf dış çapı</text>
    </svg>
    <div class="wg-info">
      <span class="wg-question">Boru döşemenin altına geçiyor mu?</span>
      <h3>Kılıflı geçiş</h3>
      <p>Boru eksenini iki sabit akstan ölçülendirin. <strong>Boru çapı, kılıf çapı ve bırakılacak boşluk</strong> ayrı ölçülerdir. Kılıfın üst kotunu bitmiş döşemeye göre tarif edin.</p>
      <p>Islak hacimde geçişi su yalıtımına manşetle bağlayın. Kat geçişinde yangın ve duman yalıtımı detayını da kontrol edin.</p>
    </div>
  </div>

  <div class="wg-section">
    <svg class="wg-cut" viewBox="0 0 440 205" role="img" aria-label="Kısmi cep kesiti. Beton üstünden yerel boşluk bırakılır. Cep tabanının altında beton devam eder.">
      <defs>
        <pattern id="wg-c-beton" width="34" height="26" patternUnits="userSpaceOnUse">
          <rect width="34" height="26" fill="#dce5e9"/>
          <path d="M5 7l5 2-4 3zM22 18l4-3 2 4z" fill="none" stroke="#a4b6c1" stroke-width=".8"/>
          <path d="M17 4h2M6 22h1M30 7h1" stroke="#95aebc" stroke-width="1.5"/>
        </pattern>
      </defs>
      <path d="M18 57H129V116H278V57H422V166H18Z" fill="url(#wg-c-beton)"/>
      <path d="M18 57H129V116H278V57H422M18 166H422" fill="none" stroke="#46667a" stroke-width="1.6"/>
      <path d="M129 57H278V116H129Z" fill="#e1f3ef"/>
      <path d="M129 57V116H278V57" fill="none" stroke="#087361" stroke-width="2.5"/>
      <path d="M129 57H278" stroke-dasharray="6 4" stroke="#6d8f94"/>
      <g fill="none" stroke="#567789" stroke-width="1.1">
        <path d="M129 48V23M278 48V23M129 30H278M124 35L134 25M273 35L283 25"/>
        <path d="M300 57V166M294 62L306 52M294 121L306 111M294 171L306 161M281 116H307"/>
        <path d="M49 38H82L99 57M80 184H104L129 166"/>
      </g>
      <circle cx="99" cy="57" r="2.6" fill="#3f5f6f"/><circle cx="129" cy="166" r="2.6" fill="#3f5f6f"/>
      <text x="204" y="21" text-anchor="middle">Cep genişliği</text>
      <text x="19" y="31">Beton üstü</text>
      <text x="204" y="91" text-anchor="middle" class="wg-green">Yerel boşluk</text>
      <text x="311" y="90">Cep derinliği</text>
      <text x="311" y="145">Kalan kesit</text>
      <text x="19" y="188">Beton altı</text>
    </svg>
    <div class="wg-info">
      <span class="wg-question">Gövde için yalnız üstten yer mi gerekiyor?</span>
      <h3>Kısmi cep</h3>
      <p>Planda en ve boyu, kesitte <strong>beton üstünden cep tabanına kadar derinliği</strong> gösterin. Kalan kesiti ve donatıyla ilişkisini statik proje müellifiyle doğrulayın.</p>
      <p>Giderin alttan çıkışı varsa o geçişi ayrıca işaretleyin. Cep ile geçişin ortak hacmini metrajda bir kez sayın.</p>
    </div>
  </div>

  <div class="wg-section">
    <svg class="wg-cut" viewBox="0 0 440 230" role="img" aria-label="Islak hacim kesiti. Solda aynı beton kotunda eğim şapı, sağda yerel olarak alçaltılmış beton ve tesisat boşluğu. Suyun akışı iki kesitte de süzgece doğru.">
      <defs>
        <pattern id="wg-d-beton" width="33" height="24" patternUnits="userSpaceOnUse">
          <rect width="33" height="24" fill="#dce5e9"/>
          <path d="M5 7l5 2-4 3zM22 18l4-3 2 4z" fill="none" stroke="#a4b6c1" stroke-width=".8"/>
          <path d="M17 4h2M6 21h1M30 7h1" stroke="#95aebc" stroke-width="1.5"/>
        </pattern>
      </defs>
      <text x="108" y="21" text-anchor="middle">Eğim şapı</text>
      <text x="329" y="21" text-anchor="middle">Düşük döşeme</text>
      <path d="M220 12V215" stroke="#c2d5db" stroke-dasharray="3 4"/>
      <g stroke="#4a6b7b" stroke-width="1.2">
        <path d="M13 65L146 80H206V115H13ZM234 65L367 80H427V115H234Z" fill="#efe3d1"/>
        <path d="M13 115H206V165H13M234 115H265V160H427V210H246V165H234" fill="url(#wg-d-beton)"/>
        <path d="M13 57L146 72H206V80H146L13 65ZM234 57L367 72H427V80H367L234 65Z" fill="#fff"/>
        <path d="M13 65L146 80H206M234 65L367 80H427" fill="none" stroke="#038878" stroke-width="3"/>
        <path d="M146 72H176V104H146ZM367 72H397V104H367Z" fill="#c1d4d9"/>
        <path d="M176 91L206 94V104L176 101M380 104V140L427 144V134L391 131V104" fill="#abc6ce"/>
        <path d="M142 72H180M363 72H401" stroke="#193e50" stroke-width="4"/>
      </g>
      <path d="M43 46L125 55L118 50M125 55L117 58M264 46L346 55L339 50M346 55L338 58" fill="none" stroke="#087361" stroke-width="2" stroke-linecap="round"/>
      <text x="43" y="40" class="wg-green">Akış</text><text x="264" y="40" class="wg-green">Akış</text>
      <text x="139" y="39">Süzgeç</text><text x="360" y="39">Süzgeç</text>
      <path d="M161 44V65M382 44V65M265 115H427" fill="none" stroke="#486c7c" stroke-dasharray="3 3"/>
      <path d="M281 115V160M276 120L286 110M276 165L286 155" stroke="#476c7a" stroke-width="1.3"/>
      <text x="295" y="141">Kot farkı</text>
      <text x="108" y="144" text-anchor="middle">Beton</text>
      <text x="335" y="189" text-anchor="middle">Beton</text>
      <text x="108" y="188" text-anchor="middle" class="wg-green">Beton üst kotu sabit</text>
    </svg>
    <div class="wg-info">
      <span class="wg-question">Islak hacim boyunca daha fazla derinlik mi gerekiyor?</span>
      <h3>Eğim şapı veya düşük döşeme</h3>
      <p>Bitmiş yüzeyi süzgece yönlendirin. Süzgeç gövdesi ve gider hattı şapta kalabiliyorsa beton kotu korunabilir. Derinlik yetmiyorsa alçaltılacak bölgeyi ve kot farkını proje ekibiyle belirleyin.</p>
      <p><strong>Yüzey eğimi ve boru eğimi</strong> ayrı gösterilir. Düşük döşemede alt kotu ve beton kalınlığını da kesitte belirtin.</p>
    </div>
  </div>

  <div class="wg-check">
    <h3>Döküm öncesi saha kontrolü</h3>
    <ol>
      <li>Her çıkışın numarasını, kullanımını, yönünü ve iki aksa uzaklığını paftayla karşılaştırın.</li>
      <li>Beton üstü, bitmiş döşeme, süzgeç ve boru taban kotlarını aynı referanstan okuyun.</li>
      <li>Giderin bağlanacağı rögar kotunu ve akış yönünü doğrulayın. Yağmur suyunu ayrı izleyin.</li>
      <li>Direk, ankraj, kiriş ve donatı çakışmalarını kontrol edin. Kılıfları sabitleyip açık boru uçlarını kapatın.</li>
    </ol>
  </div>
  <details class="wg-ref">
    <summary>Teknik dayanaklar ve örnek kesitler</summary>
    <a target="_blank" rel="noopener noreferrer" href="https://webdosya.csb.gov.tr/db/yfk/icerikler/m6---musterek-tes-sat-elemanlari-borular-vanalar-pompalar-ve-aksesuarlari-donanim-tecr-t-boya-v.b.-isler--20190412135235.pdf#page=5">Yüksek Fen Kurulu · Boru kılıfları, 6.4.4</a>
    <a target="_blank" rel="noopener noreferrer" href="https://webdosya.csb.gov.tr/db/yfk/icerikler/sartname-mgtts-02-sihhi-tesisat-20201026120312.pdf#page=6">Yüksek Fen Kurulu · Temiz su tesisatı ve taşıyıcı geçişleri, 2.3.1</a>
    <a target="_blank" rel="noopener noreferrer" href="https://webdosya.csb.gov.tr/db/yfk/icerikler/sartname-mgts-02-sihhi-tesisat-20201026120845.pdf#page=20">Yüksek Fen Kurulu · Pis su tesisatı ve bağlantı kotları, 2.4.1, s. 20–21</a>
    <a target="_blank" rel="noopener noreferrer" href="https://www.mevzuat.gov.tr/anasayfa/MevzuatFihristDetayIframe?MevzuatNo=24025&amp;MevzuatTertip=5&amp;MevzuatTur=7">Binalarda Su Yalıtımı Yönetmeliği · Madde 19–22</a>
    <a target="_blank" rel="noopener noreferrer" href="https://www.mevzuat.gov.tr/mevzuatmetin/21.5.200712937.pdf#page=16">Binaların Yangından Korunması Hakkında Yönetmelik · Madde 26/5</a>
    <a target="_blank" rel="noopener noreferrer" href="https://megep.meb.gov.tr/mte_program_modul/moduller_pdf/Bilgisayarla%20%C4%B0%C3%A7%20Mek%C3%A2n%20Detay%20%C3%87izimi.pdf#page=15">MEB · Düşük döşeme örneği, 1.1.2</a>
  </details>
  </div>`;
}

function waterSheet(model,onlyReserves=false) {
  // The drawing is in cm. All annotation and table values are in mm unless marked.
  const {name,poly,height,landings,walls,posts,rooms,points,warnings,note,lines}=model;
  const ink='#17354a', teal='#086655', muted='#496779', faint='#cbdadd', rust='#a64020';
  const safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const color=c=>/^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(c)?c:ink;
  const fmt=n=>n==null || !Number.isFinite(+n)?'—':(+n).toLocaleString('tr-TR',{maximumFractionDigits:3});
  const id=n=>String(n).padStart(2,'0');
  const dim=n=>fmt(n*10);
  const rect=(x,y,w,h,f='none',c='none',s=1)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" stroke="${c}" stroke-width="${s}"/>`;
  const seg=(x,y,u,v,c=ink,s=1,d='')=>`<line x1="${x}" y1="${y}" x2="${u}" y2="${v}" stroke="${c}" stroke-width="${s}" stroke-dasharray="${d||'none'}"/>`;
  const txt=(x,y,value,size=15,c=ink,weight=400,anchor='start',extra='')=>`<text x="${x}" y="${y}" font-size="${size}" fill="${c}" font-weight="${weight}" text-anchor="${anchor}" ${extra}>${safe(value)}</text>`;
  const circle=(x,y,r,c,s,f)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${c}" stroke-width="${s}"/>`;
  const ctx=typeof document!=='undefined'?document.createElement('canvas').getContext('2d'):null;
  const width=(s,size=15,bold=false)=>{
    if(!ctx)return String(s).length*size*.67;
    ctx.font=(bold?'bold ':'')+size+'px Arial';
    return ctx.measureText(String(s)).width;
  };
  function wrap(value,max,size=15,bold=false){
    const a=[];
    for(const p of String(value??'').split(/\r?\n/)){
      let l='';
      for(const w of p.trim().split(/\s+(?!(?:cm|mm)\b)/)){
        if(l&&width(l+' '+w,size,bold)>max){a.push(l);l=''}
        if(width(w,size,bold)>max){
          for(const c of w){if(l&&width(l+c,size,bold)>max){a.push(l);l=''}l+=c;}
        }else l+=(l?' ':'')+w;
      }
      if(l)a.push(l);
    }
    return a.length?a:['—'];
  }
  const limits=arr=>{
    let x=Infinity,y=Infinity,u=-Infinity,v=-Infinity;
    for(const p of arr){x=Math.min(x,p.x);y=Math.min(y,p.y);u=Math.max(u,p.x);v=Math.max(v,p.y)}
    return arr.length?{x,y,u,v,w:u-x,h:v-y}:{x:0,y:0,u:1,v:1,w:1,h:1};
  };
  const wet=rooms.filter(r=>r.wet), box=limits(poly);
  const pages=[];
  const wetName=r=>'I'+id(wet.indexOf(r)+1);
  const includes=(p,b,t=0)=>p.x>=b.x-t&&p.x<=b.u+t&&p.y>=b.y-t&&p.y<=b.v+t;
  const all=limits([...poly,...landings.flat(),...posts.flatMap(p=>[{x:p.x-p.w/2,y:p.y-p.d/2},{x:p.x+p.w/2,y:p.y+p.d/2}]),...walls.flatMap(w=>[w.a,w.b]),...points,...lines.flatMap(l=>[l.a,l.b])]);
  const halo='stroke="white" stroke-width="4" paint-order="stroke" stroke-linejoin="round"';
  // Fit a plan, retaining paper-space lettering and symbols as the drawing scale changes.
  function plan(bounds,group){
    const detail=!!group, clip='ws'+pages.length;
    const scale=Math.min(1360/Math.max(bounds.w,1),665/Math.max(bounds.h,1));
    const X=x=>840+(x-(bounds.x+bounds.u)/2)*scale;
    const Y=y=>516+(y-(bounds.y+bounds.v)/2)*scale;
    const shape=(p,fill,stroke,w=1)=>p.length>=3?`<polygon points="${p.map(t=>X(t.x)+','+Y(t.y)).join(' ')}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`:'';
    const subset=detail?points.filter(p=>includes(p,bounds)):points;
    let svg=`<defs><clipPath id="${clip}">${rect(41,121,1598,797,'white')}</clipPath></defs>`;
    svg+=rect(40,120,1600,799,'white',faint)+`<g clip-path="url(#${clip})">`;
    svg+=shape(poly,'#f2f8f5',teal,2.6);
    for(const p of landings)svg+=shape(p,'#f8eddd','#995e20',1.7);
    // One clipped vector hatch for all the rooms keeps A3 exports compact.
    const areas=group||wet;
    for(const r of areas)svg+=shape(r.poly,'#e5f2f7','#7ca9bd',1.1);
    if(areas.length){
      const hatch=Array.from({length:241},(_,i)=>'M'+(i*10-760)+' 920l800 -800').join('');
      svg+=`<defs><clipPath id="${clip}h">${areas.map(r=>shape(r.poly,'white','none')).join('')}</clipPath></defs><path d="${hatch}" clip-path="url(#${clip}h)" fill="none" stroke="#9bc7d2" stroke-width=".9"/>`;
    }
    for(const w of walls)svg+=seg(X(w.a.x),Y(w.a.y),X(w.b.x),Y(w.b.y),'#5d7582',Math.max(1.6,w.k*scale));
    for(const d of model.doors||[]){
      const x=X(d.a.x),y=Y(d.a.y),u=X(d.b.x),v=Y(d.b.y);
      svg+=seg(x,y,u,v,'#fff',Math.max(2,d.thickness*scale+.3))+seg(x,y,u,v,'#9a744a',1.25,'4 3');
    }
    for(const f of model.fixtures||[]){
      if(!includes(f,bounds))continue;
      const c='#527684',weight=detail?1.25:.8;
      if(f.paths){
        const d=f.paths.map(path=>path.map(([x,y],i)=>(i?'L':'M')+X(x).toFixed(2)+' '+Y(y).toFixed(2)).join('')).join('');
        svg+='<path stroke="'+c+'" stroke-width="'+weight+'" d="'+d+'" fill="none"/>';
      }else{
        const w=f.w*scale,h=f.d*scale;
        svg+='<g transform="translate('+X(f.x)+' '+Y(f.y)+')rotate('+(Number(f.angle)||0)+')">'+rect(-w/2,-h/2,w,h,'none',c,weight)+'</g>';
      }
    }
    for(const p of posts){
      const w=Math.max(p.w*scale,5),h=Math.max(p.d*scale,5),x=X(p.x),y=Y(p.y);
      svg+=rect(x-w/2,y-h/2,w,h,p.out?rust:ink,'white',1);
      if(p.out)svg+=circle(x,y,Math.max(w,h)/2+3,rust,1.4,'none');
    }
    const busy=subset.map(p=>({x:X(p.x),y:Y(p.y),w:14,h:14}));
    if(!detail&&poly.length>2){
      busy.push({x:(X(box.x)+X(box.u))/2,y:Y(bounds.y)-46,w:X(box.u)-X(box.x)+30,h:32},
                {x:X(bounds.u)+49,y:(Y(box.y)+Y(box.v))/2,w:41,h:Y(box.v)-Y(box.y)+30},
                {x:X(box.x)+20,y:Y(box.v)-21,w:96,h:90});
    }
    function label(x,y,value,c,size,badge,offsets){
      const w=width(value,size,true)+10,h=size+7;
      for(const [a,b] of offsets){
        const u=x+a,v=y+b;
        if(u-w/2<48||u+w/2>1632||v-h/2<129||v+h/2>911)continue;
        if(busy.some(l=>Math.abs(u-l.x)<(w+l.w)/2+1.5&&Math.abs(v-l.y)<(h+l.h)/2+1.5))continue;
        busy.push({x:u,y:v,w,h});
        if(badge)svg+=seg(x,y,u,v,c,1.3)+rect(u-w/2,v-h/2,w,h,'white',c,1.1);
        svg+=txt(u,v+size*.35,value,size,c,700,'middle',badge?'':halo);
        return true;
      }
      return false;
    }
    for(const l of lines)svg+=seg(X(l.a.x),Y(l.a.y),X(l.b.x),Y(l.b.y),color(l.color),2.1,'7 4');
    const dirs=[[1,-1],[-1,-1],[1,1],[-1,1],[0,-1],[0,1],[1,0],[-1,0]];
    for(const p of subset){
      const x=X(p.x),y=Y(p.y),c=color(p.color);
      if(p.rw&&p.rh)svg+=p.round?circle(x,y,p.rw*scale/2,c,1.7,'white'):rect(x-p.rw*scale/2,y-p.rh*scale/2,p.rw*scale,p.rh*scale,'white',c,1.7);
      const d=width(p.id,13,true)/2+14;
      const offsets=[0,1,2,3,4,5].flatMap(i=>dirs.map(([a,b])=>[a*(d+i*31),b*(20+i*23)]));
      // A crowded label can move to free paper space. Its point always stays in place.
      if(!label(x,y,p.id,c,13,true,offsets)){
        const more=[];
        for(let v=157;v<887;v+=24)for(let u=58+d;u<1622-d;u+=d*2)more.push([u-x,v-y]);
        more.sort((a,b)=>Math.hypot(...a)-Math.hypot(...b));
        label(x,y,p.id,c,13,true,more);
      }
    }
    for(const l of lines)if(l.label)label(X((l.a.x+l.b.x)/2),Y((l.a.y+l.b.y)/2),l.label,color(l.color),13,false,[[0,-13],[0,13],[0,-30],[0,30]]);
    for(const r of rooms){
      if(detail&&!group.includes(r))continue;
      const b=limits(r.poly),x=X(r.x),y=Y(r.y);
      const offsets=[[0,0],[0,-17],[0,17],[0,-32],[0,32],[-27,0],[27,0]];
      for(let t=44;t<b.h*scale/2;t+=7)offsets.push([0,-t],[0,t]);
      const opts=(value,size=14)=>offsets.filter(([a,d])=>{
        if(!r.poly.length)return true;
        const pad=width(value,size,true)/2+3;
        return x+a-pad>X(b.x)&&x+a+pad<X(b.u)&&y+d-10>Y(b.y)&&y+d+10<Y(b.v);
      });
      const name=r.wet?wetName(r)+' · '+r.name:r.name;
      if(width(name,14,true)<b.w*scale-4||!r.poly.length){
        if(label(x,y,name,ink,14,false,opts(name)))continue;
      }
      if(r.wet)label(x,y,wetName(r),ink,13,false,opts(wetName(r),13));
      else if(width(name,12,true)<b.w*scale+8)label(x,y,name,ink,12,false,opts(name,12));
    }
    for(const p of subset){
      const x=X(p.x),y=Y(p.y);
      svg+=p.method==='Aday'?circle(x,y,4.8,color(p.color),2.2,'white'):circle(x,y,5.2,'white',1.5,color(p.color))+circle(x,y,1.3,'none',0,'white');
      if(p.warn)svg+=circle(x,y,7,rust,1.5,'none');
    }
    if(!detail&&poly.length>=3){
      const l=X(box.x),r=X(box.u),t=Y(box.y),b=Y(box.v),top=Y(bounds.y)-34,right=X(bounds.u)+40;
      for(const x of [l,r])svg+=seg(x,t-5,x,top-9,muted,1)+seg(x-6,top+6,x+6,top-6,muted,1.7);
      for(const y of [t,b])svg+=seg(r+5,y,right+9,y,muted,1)+seg(right-6,y+6,right+6,y-6,muted,1.7);
      const m=(b+t)/2;
      svg+=seg(l,top,r,top,muted,1.3)+txt((l+r)/2,top-8,dim(box.w),17,ink,700,'middle',halo);
      svg+=seg(right,t,right,b,muted,1.3)+txt(right+19,m,dim(box.h),17,ink,700,'middle',`transform="rotate(-90 ${right+19} ${m})" ${halo}`);
      svg+=seg(l,b,l+48,b,teal,2.4)+seg(l,b,l,b-48,teal,2.4)+circle(l,b,4.5,teal,2,'white');
      svg+=`<path d="M${l+49} ${b}l-10 -5v10Z M${l} ${b-49}l-5 10h10Z" fill="${teal}"/>`;
      svg+=txt(l-9,b+19,'O',17,teal,700,'end',halo)+txt(l+53,b+5,'X',15,teal,700,'start',halo)+txt(l-5,b-54,'Y',15,teal,700,'start',halo);
    }
    svg+='</g>';
    const bar=[500,200,100,50,20,10,5,2,1].find(n=>n*scale<=195)||1;
    const w=bar*scale;
    svg+=seg(1626-w,954,1626,954,ink,2)+seg(1626-w,948,1626-w,960,ink,2)+seg(1626,948,1626,960,ink,2)+txt(1626-w/2,944,dim(bar)+' mm',13,ink,600,'middle');
    svg+=seg(44,948,69,948,teal,3)+txt(78,953,'Ana beton')+rect(212,941,17,13,'#f8eddd','#995e20')+txt(238,953,'Giriş')+rect(331,941,14,14,ink)+txt(355,953,'Direk');
    svg+=circle(448,948,9,rust,1.4,'none')+rect(443,943,10,10,rust)+txt(466,953,'Beton dışında')+rect(613,940,22,16,'#e5f2f7','#7ca9bd')+seg(613,954,627,940,'#9bc7d2')+seg(621,956,635,942,'#9bc7d2')+txt(645,953,'Islak hacim');
    if(points.length)svg+=circle(798,948,5,teal,2,'white')+txt(815,953,'Aday')+circle(909,948,5,teal,1,teal)+txt(926,953,'Tesisat noktası')+circle(1084,948,7,rust,1.5,'none')+txt(1100,953,'Kontrol gerekli');
    if(lines.length)svg+=seg(1253,948,1281,948,ink,2,'7 4')+txt(1290,953,'Hat');
    return svg;
  }
  const outside=posts.filter(p=>p.out).length;
// A3 setting-out drawings. Layout coordinates in cm, dimensions in mm.
function sitePaper(){
 const base='#172f40',blue='#00769d',red='#bc4b27',gray='#4e616b',beige='#af6319';
 const {detail={},loops=[]}=model;
 const field=limits([...poly,...landings.flat(),...loops.flat(),...posts,...points,...walls.flatMap(w=>[w.a,w.b])]);
 const unit=v=>fmt(+Number(v*10).toFixed(2)),lon=p=>unit(p.x-box.x),lat=p=>unit(box.v-p.y);
 const dist=(a,b)=>unit(Math.hypot(a.x-b.x,a.y-b.y));
 const shape=(x,y,w,h)=>[{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}];
 const postBox=q=>shape(q.x-q.w/2,q.y-q.d/2,q.w,q.d);
 const low=rooms.filter(r=>r.wet&&r.decision==='Düşük döşeme'&&r.depth>0);
 const veranda=rooms.filter(r=>r.veranda&&!/kapalı/i.test(r.name));
 const clips=loops.flat(),bodyBox=clips.length?limits(clips):null;
 const uniq=arr=>[...new Set(arr.map(a=>+a.toFixed(5)))].sort((a,b)=>a-b);
 const perimeter=posts.length?limits(posts.flatMap(postBox)):null;
 const faces=perimeter&&[perimeter.x-box.x,box.u-perimeter.u,box.v-perimeter.v,perimeter.y-box.y];
 const regular=poly.length===4&&poly.every((p,i)=>p.x===poly[(i+1)%4].x||p.y===poly[(i+1)%4].y);
 const both=regular&&faces?.every(p=>Math.abs(p-20)<.0001)&&bodyBox&&[bodyBox.x-box.x,box.u-bodyBox.u,bodyBox.y-box.y,box.v-bodyBox.v].every(q=>Math.abs(q-(bodyBox.x-box.x))<.0001);
 function layoutPosts(){
  if(!posts.length)return;
  const {a,X,Y,L,R,U,B,origin,rule}=panel('P',137,131);
  const g=perimeter;
  let art=a;
  if(regular){
   for(const [x,u,p,v] of [[L,X(g.x),'first',faces[0]],[X(g.x),X(g.u),'',g.w],[X(g.u),R,'last',faces[1]]])
    art+=rule(x,U,u,U,U-38,false,unit(v),teal,15,p||'coord');
   for(const [y,v,p,d] of [[U,Y(g.y),'first',faces[3]],[Y(g.y),Y(g.v),'',g.h],[Y(g.v),B,'last',faces[2]]])
    art+=rule(R,y,R,v,R+46,true,unit(d),teal,15,p||'coord');
   art+=rule(L,U,R,U,U-87,false,unit(box.w),red,18)+rule(L,U,L,B,L-90,true,unit(box.h),red,18)
  }
  const marks=posts.map(q=>({x:X(q.x),y:Y(q.y)}));
  const occupied=[...marks,{x:L+8,y:B-32},{x:L+12,y:B-18},{x:L+55,y:B-8}];
  for(const [i,q] of marks.entries()){
   const {x,y}=q;
   const dx=x<(L+R)/2?1:-1,dy=y<(U+B)/2?1:-1;
   const opts=[[0,dy],[dx,0],[dx,dy],[-dx,dy],[dx,-dy],[0,-dy],[-dx,0],[-dx,-dy]];
   place:for(const len of [32,56,80])for(const [u,v] of opts){
    const xx=x+len*u,yy=y+len*v;
    if(xx<L-57||xx>R+16||yy<U-14||yy>B+58||occupied.some(p=>Math.abs(p.x-xx)<38&&Math.abs(p.y-yy)<22))continue;
    art+=seg(x,y,xx,yy,teal,.9)+label(xx,yy+5,'P'+id(i+1),teal,14);
    occupied.push({x:xx,y:yy});break place
   }
  }
  art+=origin+title(144,'01    Direk dış yüzleri')+row(190,'Direk sayısı',posts.length)+row(222,'Beton dışında',outside,outside?rust:teal);
  art+=title(282,'02    Beton kenarına mesafe');
  if(regular)faces.forEach((v,i)=>art+=row(329+i*38,['Sol','Sağ','Alt','Üst'][i]+' kenar',unit(v)+' mm',v<19.999?rust:teal));
  else art+=noteAt(330,'Kırıklı beton sınırında her direği yerel beton kenarına göre kontrol edin.',rust,4);
  art+=title(509,'03    Ölçü okuma')+noteAt(555,regular?'Yeşil ölçü çizgileri en dış direk yüzlerini, kırmızı ölçüler betonun toplam boyunu gösterir.':'Direk konumları için merkezin kenarlara uzaklığını kullanın.',muted,4)+noteAt(662,'P kodlarının kenar ölçüleri, profil kesitleri ve yüz payları sonraki cetveldedir.',muted,4)+noteAt(768,'Siyah kareler direk kesitleridir. Kesikli çizgi yapının dış yüzünü izler.',muted,3);
  art+=title(885,'04    Uygulama öncesi')+noteAt(930,'Taban plakası, ankraj ve temel kesiti için onaylı statik detayı kontrol edin.',rust,4);
  art+=T(64,984,'P   Direk numarası       /       Direk merkezi   Soldan ve alttan       /       Pay   Profilin dış yüzünden beton kenarına',15,ink,true,'start',1140);
  pages.push({title:'Direk yerleşimi ve beton payları',art})
 }
 const T=(x,y,s,size=15,c=ink,bold=false,anchor='start',max=342)=>txt(x,y,s,size,c,bold?700:400,anchor,width(s,size,bold)>max?'textLength="'+max+'" lengthAdjust="spacingAndGlyphs"':'');
 const title=(y,s)=>rect(1266,y-23,374,35,'#e7efef')+T(1282,y,s,16,teal,true);
 const row=(y,k,v,c=ink)=>T(1282,y,k,14,muted,false,'start',154)+T(1623,y,v,15,c,true,'end',183);
 const noteAt=(y,s,c=muted,n=2)=>wrap(s,337,14).slice(0,n).map((v,i)=>txt(1282,y+i*19,v,14,c)).join('');
 function panel(tag,mx,my){
  const sc=Math.min((1200-2*mx)/Math.max(1,field.w),(810-2*my)/Math.max(1,field.h));
  const X=x=>640+(x-(field.x+field.u)/2)*sc,Y=y=>530+(y-(field.y+field.v)/2)*sc;
  const polyline=(q,fill,stroke,sw=1,ds='none')=>'<polygon points="'+q.map(a=>X(a.x)+','+Y(a.y)).join(' ')+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'" stroke-dasharray="'+ds+'"/>';
  const L=X(box.x),R=X(box.u),U=Y(box.y),B=Y(box.v);
  let a=rect(40,121,1200,919,'white',faint)+rect(1266,121,374,919,'white',faint);
  a+='<defs><pattern id="ver'+tag+'" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M0 10L10 0" stroke="#81969b" stroke-width="1"/></pattern></defs>';
  a+=polyline(poly,'white',base,2.4);
  for(const v of veranda){
   const nearest=(z,k)=>clips.reduce((a,p)=>Math.abs(z-p[k])<Math.abs(z-a)?p[k]:a,z+1e8);
   const align=(z,k)=>{const a=nearest(z,k);return Math.abs(z-a)<=7.5001?a:z};
   const face=v.poly.map(p=>({x:align(p.x,'x'),y:align(p.y,'y')}));
   a+=polyline(face,'url(#ver'+tag+')','#7c8b8e',1.2)}
  for(const p of landings)a+=polyline(p,'#f7ecdb',beige,1.2);
  if(tag!=='A')for(const w of walls)if(!w.ver)a+=seg(X(w.a.x),Y(w.a.y),X(w.b.x),Y(w.b.y),'#bdcbcf',Math.max(1.4,sc*w.k));
  for(const r of low)a+=polyline(r.poly,'#b6c1c7','#61737b',1.4);
  for(const q of loops)a+=polyline(q,'none',base,1.7,'9 5');
  if(!loops.length)for(const w of walls)a+=seg(X(w.a.x),Y(w.a.y),X(w.b.x),Y(w.b.y),gray,1.1,'4 3');
  for(const q of posts){
   const x=X(q.x),y=Y(q.y),w=Math.max(q.w*sc,4),h=Math.max(q.d*sc,4);
   a+=rect(x-w/2,y-h/2,w,h,q.out?rust:base,base,.6);if(q.out)a+=circle(x,y,6,rust,1.3,'none')
  }
  const origin=seg(L,B,L+58,B,teal,1.8)+seg(L,B,L,B-43,teal,1.8)+circle(L,B,4,teal,1.8,'white')+
   txt(L+12,B-13,'O',15,teal,700,'start',halo)+txt(L+56,B-8,'X',13,teal,700,'middle',halo)+txt(L+8,B-32,'Y',13,teal,700,'start',halo);
  // Dimension line with slashes, end witnesses and rotated paper-space lettering.
  function rule(x1,y1,x2,y2,pos,vert,val,c,fs=14,prefix=''){
   let a=vert?y1:x1,b=vert?y2:x2;if(Math.abs(b-a)<.001)return '';
   const n1=vert?x1:y1,n2=vert?x2:y2;
   const mid=(a+b)/2,short=width(val,fs,true)+10>Math.abs(b-a),side=pos<(vert?640:530)?-1:1;
   const line=(i,j,k,l,sw=.85,col=c)=>vert?seg(j,i,l,k,col,sw):seg(i,j,k,l,col,sw);
   let r=line(a,n1,a,pos+side*6,.55)+line(b,n2,b,pos+side*6,.55)+line(a,pos,b,pos,1);
   for(const x of [a,b])r+=line(x-4,pos+4,x+4,pos-4,1.3);
   const direct=prefix==='coord'?(vert?-1:1):prefix==='last'?1:-1;
   const shift=short&&prefix?direct*(Math.abs(b-a)/2+width(val,fs,true)/2+9):0;
   if(shift)r+=line(mid,pos,mid+shift+direct*(width(val,fs,true)/2+4),pos,1);
   const tx=vert?pos-5:mid+shift,ty=vert?mid+shift:pos-5;
   return r+txt(tx,ty,val,fs,c,700,'middle',halo+(vert?' transform="rotate(-90 '+tx+' '+ty+')"':''))
  }
  function diagonal(p,q,frac){
   const x=X(p.x),y=Y(p.y),u=X(q.x),v=Y(q.y),ang=Math.atan2(v-y,u-x)*180/Math.PI;
   const clear=t=>points.every(o=>Math.abs(X(o.x)-x-(u-x)*t)>62||Math.abs(Y(o.y)-y-(v-y)*t)>42);
   const pos=[frac,.39,.61,.29,.71,.2,.8].find(clear)??frac,cx=x+(u-x)*pos,cy=y+(v-y)*pos;
   return seg(x,y,u,v,red,1,'10 5')+txt(cx,cy-4,dist(p,q),16,red,700,'middle',halo+' transform="rotate('+ang+' '+cx+' '+cy+')"')
  }
  return {a,X,Y,L,R,U,B,sc,polyline,origin,rule,diagonal}
 }
 const label=(x,y,s,col=ink,size=14)=>txt(x,y,s,size,col,700,'middle',halo);
 const center=(arr)=>{const z=limits(arr);return {x:(z.x+z.u)/2,y:(z.y+z.v)/2}};
 function main(){
  const {a,X,Y,L,R,U,B,sc,polyline,origin,rule,diagonal}=panel('A',114,128);
  let art=a;
  // Use real turning vertices for cross-checks. Do not dimension empty bounding-box corners.
  const xs=uniq(poly.map(p=>p.x)),ys=uniq(poly.map(p=>p.y));
  const corner=(x,y)=>poly.some(p=>Math.abs(p.x-x)<.0001&&Math.abs(p.y-y)<.0001);
  const combos=arr=>arr.flatMap((a,i)=>arr.slice(i+1).map(b=>[a,b]));
  const axes=arr=>arr.length<=24?arr:[arr[0],arr[arr.length-1]];
  let core=null;
  for(const [x,u] of combos(axes(xs)))for(const [y,v] of combos(axes(ys))){
   if((u-x)*(v-y)<=(core?.area||0))continue;
   if(![x,u].every(a=>[y,v].every(b=>corner(a,b))))continue;
   if(poly.some(p=>p.x>x&&p.x<u&&p.y>y&&p.y<v))continue;
   core={x,y,u,v,area:(u-x)*(v-y)}
  }
  if(core){
   const {x,y,u,v}=core;
   art+=diagonal({x,y},{x:u,y:v},.33)+diagonal({x,y:v},{x:u,y},.67)
  }
  if(bodyBox){
   const b=bodyBox;
   art+=rule(X(b.x),Y(b.y),X(b.u),Y(b.y),U-40,false,'Oturum  '+unit(b.w),blue,15);
   art+=rule(X(b.u),Y(b.y),X(b.u),Y(b.v),R+44,true,unit(b.h),blue,15);
   for(const [x1,x2,y,dir] of [[L,X(b.x),U,'first'],[X(b.u),R,U,'last']])art+=rule(x1,y,x2,y,U-40,false,unit((x2-x1)/sc),blue,13,dir);
   for(const [y1,y2,k] of [[U,Y(b.y),'first'],[Y(b.v),B,'last']])art+=rule(R,y1,R,y2,R+44,true,unit((y2-y1)/sc),blue,13,k)
  }
  art+=rule(L,U,R,U,U-84,false,unit(box.w),red,19)+rule(L,U,L,B,L-80,true,unit(box.h),red,19);
  function chain(values,vertical,offset){
   if(values.length<3)return;
   let last=-Infinity;
   for(let i=1;i<values.length;i++){
    const f=values[i-1],g=values[i],str=unit(g-f),a=vertical?Y(f):X(f),b=vertical?Y(g):X(g);
    const mid=(a+b)/2;if(mid-width(str,14,true)/2<last+7)continue;
    art+=vertical?rule(L,Y(f),L,Y(g),L-offset,true,str,blue):rule(X(f),B,X(g),B,B+offset,false,str,blue);
    last=mid+width(str,14,true)/2
   }
  }
  chain(xs,false,81);chain(ys,true,42);
  if(clips.length){
   const rx=uniq(clips.map(p=>p.x)),ry=uniq(clips.map(p=>p.y));
   chain(rx,false,43);
   if(ys.length===2)chain(ry,true,40)
  }
  for(const [i,p] of poly.entries())if(poly.length<=14)art+=label(X(p.x)+(p.x<box.x+box.w/2?-15:15),Y(p.y)+(p.y<box.y+box.h/2?-11:19),'K'+id(i+1),base,12);
  for(const v of veranda){const t=center(v.poly);art+=label(X(t.x),Y(t.y),'Veranda',ink,14)}
  for(const q of points){
   const x=X(q.x),y=Y(q.y);
   if(q.method==='Aday')art+=circle(x,y,4,beige,2,'white');
   else if(q.rw&&q.rh)art+=q.round?circle(x,y,sc*q.rw/2,teal,2,'white'):polyline(shape(q.x-q.rw/2,q.y-q.rh/2,q.rw,q.rh),'white',teal,2)
  }
  art+=origin;
  if(regular&&bodyBox&& !both&&[bodyBox.x-box.x,box.u-bodyBox.u,bodyBox.y-box.y,box.v-bodyBox.v].every(v=>Math.abs(v-20)<.0001))art+=T(64,893,'Duvar dış yüzü – beton kenarı   200 mm  ·  Dört kenar',16,teal,true,'start',1140);
  if(both&&bodyBox)art+=T(64,893,'Duvar dış yüzü – beton kenarı   '+unit(bodyBox.x-box.x)+' mm        /        En dış direk yüzü – beton kenarı   200 mm  ·  Dört kenar',16,teal,true,'start',1140);
  if(points.some(p=>p.method==='Aday'))art+=circle(108,924,4,beige,2,'white')+T(125,929,'Turuncu halkalar önerilen bağlantı yerleridir. Beton geçişlerini boşluk planından kontrol edin.',15,beige,true,'start',1080);
  art+=title(144,'01    Beton ve yapı oturumu')+row(184,'Beton dış ölçüsü',unit(box.w)+' × '+unit(box.h),red)+
   row(213,'Yapı dış ölçüsü',bodyBox?unit(bodyBox.w)+' × '+unit(bodyBox.h):'Teyit gerekli',blue)+
   row(242,'Beton yüksekliği',unit(height))+
   row(271,'Ana dikdörtgen çaprazı',core?unit(Math.hypot(core.u-core.x,core.v-core.y)):'Köşe cetveli')+
   row(300,'Direk / dışarı taşan',posts.length+' / '+outside,outside?rust:teal);
  const explain=(y,mark,t)=>mark+txt(1340,y,t,15,ink);
  art+=title(347,'02    Çizgi ve alanlar')+
   explain(387,seg(1282,382,1322,382,base,2.5),'Beton dış sınırı')+
   explain(417,seg(1282,412,1322,412,base,1.8,'9 5'),loops.length?'Yapının dış yüzü':'Duvar aksı · yüz doğrulanmadı')+
   explain(447,rect(1283,432,38,17,'url(#verA)',gray),'Açık veranda')+
   explain(507,rect(1296,493,10,10,base,base),'Direk dış yüzü')+
   explain(537,seg(1282,532,1322,532,red,1.2,'9 4'),'Beton köşegen kontrolü');
  art+=title(586,'03    Hatıl ve döşeme kesiti');
  if(detail.bw&&detail.bh&&detail.slab){
   const f=Math.min(116/detail.bw,112/detail.bh,112/detail.slab),w=f*detail.bw,h=f*detail.bh,t=f*detail.slab;
   art+=rect(1330,642,w,h,'#dae1e4',base)+rect(1330+w,642,202-w,t,'#e7eef1',base)+
    rule(1330,642,1330+w,642,619,false,fmt(detail.bw),blue)+rule(1330,642,1330,642+h,1308,true,fmt(detail.bh),blue)+rule(1532,642,1532,642+t,1570,true,fmt(detail.slab),blue);
   art+=noteAt(782,'Donatı · '+(detail.rebar||'Belirtilmedi'))+noteAt(826,'Referans · '+(detail.ref||'Statik detay eksik'),rust)
  }else{
   art+=noteAt(631,'Hatıl eni, yüksekliği ve döşeme kalınlığı için statik detay bekleniyor. Beton yüksekliği döşeme kalınlığı olarak kullanılmadı.',rust,4)+noteAt(732,detail.ref||'Kesit referansı girilmedi.')+
   noteAt(797,points.some(q=>q.rw&&q.rh)?'Tanımlanan boşlukları ve kotları sonraki paftalarda kontrol edin.':'Geçiş ölçüsü henüz tanımlanmadı. Cihaz konumlarını delik merkezi olarak kullanmayın.',muted,3)
  }
  art+=title(881,'04    Sahaya bağlama')+noteAt(923,detail.datum||'Sabit saha röperi ve beton üst kotu tanımlanmadı.',detail.datum?ink:rust,3)+noteAt(996,model.short?'200 mm taşma koşulunu kontrol edin.':outside?'Direk dış yüzleri beton sınırını aşıyor.':'O noktası yerel ölçü başlangıcıdır.',model.short||outside?rust:teal,2);
  art+=T(64,968,model.note||'Köşe ölçüleri ve kenar boyları sonraki cetveldedir.',15,ink,true,'start',1150)+T(64,1005,points.filter(p=>p.method==='Aday').length+' tesisat adayı     /     '+low.length+' düşük mahal     /     '+landings.length+' sahanlık ve basamak parçası',15,muted,false,'start',1140);
  pages.push({title:'Beton aplikasyonu ve köşegenler',art})
 }
 main();
 const rows=[];
 const addOutline=(arr,key,name)=>{
  arr.forEach((p,i)=>{
   const q=arr[(i+1)%arr.length];
   rows.push({c:key==='K'?red:blue,cells:[key+id(i+1),name,lon(p),lat(p),key+id((i+1)%arr.length+1),dist(p,q),unit(q.x-p.x),unit(p.y-q.y)]})
  })
 };
 addOutline(poly,'K','Ana beton');
 loops.forEach((p,i)=>addOutline(p,loops.length>1?'Y'+(i+1)+'.':'Y','Yapı dış yüzü'));
 landings.forEach((p,i)=>addOutline(p,'S'+(i+1)+'.','Sahanlık / basamak'));
 table('Kalıp ve oturum · Köşe ölçüleri',['Köşe','Sınır','Soldan','Alttan','Sonraki köşe','Kenar boyu','Yatay fark','Düşey fark'],[135,313,194,190,190,206,186,186],rows);
 function measured(group,index){
  const {a,X,Y,L,R,U,B,polyline,origin,rule}=panel('S'+index,164,185);
  let art=a;
  const taken=group.map(q=>({x:X(q.x),y:Y(q.y),point:true})),mark=(p,key,c)=>{
   const x=X(p.x),y=Y(p.y);
   for(const radius of [27,54,80,105])for(const [dx,dy] of [[1,-1],[-1,-1],[1,1],[-1,1],[0,-1],[0,1],[1,0],[-1,0]]){
    const xx=x+dx*radius,yy=y+dy*radius;
    if(xx<L-40||xx>R+90||yy<U-90||yy>B-8||taken.some(t=>Math.abs(t.x-xx)<(t.point?32:48)&&Math.abs(t.y-yy)<(t.point?23:27)))continue;
    taken.push({x:xx,y:yy});art+=seg(x,y,xx,yy,c,1.15)+rect(xx-21,yy-12,42,24,'white',c)+txt(xx,yy+5,key,14,c,700,'middle');return
   }
   art+=label(x,y-14,key,c)
  };
  art+=title(144,'Tesisat · Merkez ölçüleri');
  art+=noteAt(184,'Adaylar cihaz yerleridir. Açık halka için beton boşluğu tanımlanmamıştır.',rust,3);
  for(const axis of ['x','y']){
   const vert=axis==='y',groups=new Map();
   for(const pt of group){const v=vert?lat(pt):lon(pt);if(!groups.has(v))groups.set(v,[]);groups.get(v).push(pt)}
   [...groups.values()].sort((a,b)=>vert?b[0].y-a[0].y:a[0].x-b[0].x).forEach((list,i)=>{
    const q=list.reduce((a,b)=>vert?a.x>b.x?a:b:a.y<b.y?a:b);
    const ids=list.length===group.length&&list.length>1?list[0].id+'–'+list.at(-1).id:list.map(o=>o.id).join(' / ');
    art+=rule(L,B,X(q.x),Y(q.y),vert?L-28-i*28:B+30+i*31,vert,ids+(vert?'   Alttan '+lat(q):'   Soldan '+lon(q)),blue,14,'coord')
   })
  }
  for(const [i,q] of group.entries()){
   const x=X(q.x),y=Y(q.y),yy=247+i*132,c=q.method==='Aday'?beige:teal;
   if(q.rw&&q.rh)art+=q.round?circle(x,y,q.rw*.5*(R-L)/box.w,c,1.7,'white'):polyline(shape(q.x-q.rw/2,q.y-q.rh/2,q.rw,q.rh),'white',c,1.5);
   art+=circle(x,y,5,c,1.8,q.method==='Aday'?'white':c)+seg(x-9,y,x+9,y,c,1.1)+seg(x,y-9,x,y+9,c,1.1);
   mark(q,q.id,c);
   art+=seg(1280,yy-21,1625,yy-21,faint)+T(1282,yy,q.id+'   '+(q.label+' · '+q.room),16,c,true)+
    T(1282,yy+25,'Sol '+lon(q)+'   Alt '+lat(q),15,blue,true)+
    T(1282,yy+50,q.method+'   /   '+(q.z==null?'Kot bekleniyor':q.datum+' kotu '+fmt(q.z)),14,ink,true)+
    T(1282,yy+73,(q.spec||q.system),14,gray)+T(1282,yy+96,q.warn||'Proje detayına göre kontrol edin.',14,q.warn?rust:muted)
  }
  art+=origin+title(923,'Saha kontrolü')+noteAt(967,'N kodları bağlantı noktalarını gösterir. Boru şeması ile beton boşluklarının ölçülerini ayrı kontrol edin.',muted,3);
  art+=T(64,1008,group.some(q=>q.method==='Aday')?'Aday N kodları cihaz konumlarını gösterir. Bağlantı aksı ve beton geçişi için tesisat projesi bekleniyor.':'Çap, kılıf ve geçiş ölçülerini nokta cetvelinden kontrol edin.',15,ink,true,'start',1140);
  pages.push({title:('Tesisat aplikasyonu')+' · '+group[0].id+(group.length>1?' – '+group.at(-1).id:''),art})
 }
 let index=0;
 for(let i=0;i<points.length;i+=5)measured(points.slice(i,i+5),++index);
 layoutPosts();
 table('Direk aksları ve beton kenarları',['Direk','Soldan','Alttan','En × boy','Sol pay','Sağ pay','Alt pay','Üst pay','Kontrol'],[120,172,172,175,165,165,165,165,301],posts.map((q,i)=>{
  const b=limits(postBox(q)),gap=[b.x-box.x,box.u-b.u,box.v-b.v,b.y-box.y],regular=poly.length===4&&poly.every((p,i)=>p.x===poly[(i+1)%4].x||p.y===poly[(i+1)%4].y);
  return {c:base,flag:q.out,cells:['P'+id(i+1),lon(q),lat(q),unit(q.w)+' × '+unit(q.d),...gap.map(s=>regular?unit(s):'—'),q.baseOut?'Flanş beton dışı':q.out?'Beton dışı':!regular?'Yerel sınırı inceleyin':Math.min(...gap)<19.999?'Pay 200 mm altında':'Dış yüzden pay']}
 }));
 const flanged=posts.map((p,i)=>({...p,index:i+1})).filter(p=>p.flange);
 if(flanged.length)table('Taban flanşları ve beton kenarları',['Direk','Soldan','Alttan','Flanş (mm)','Sol pay','Sağ pay','Alt pay','Üst pay','Kontrol'],[120,172,172,175,165,165,165,165,301],flanged.map(q=>{
  const f=q.flange,b=limits(postBox({...q,w:f.widthMm/10,d:f.depthMm/10})),regular=poly.length===4&&poly.every((p,i)=>p.x===poly[(i+1)%4].x||p.y===poly[(i+1)%4].y);
  return {c:base,flag:q.baseOut,cells:['P'+id(q.index),lon(q),lat(q),[f.widthMm,f.depthMm,f.thicknessMm].join(' × '),...[b.x-box.x,box.u-b.u,box.v-b.v,b.y-box.y].map(v=>regular?unit(v):'—'),q.baseOut?'Flanş beton dışı':regular?'Flanş dış yüzü':'Yerel sınırı inceleyin']};
 }));
}
sitePaper();

  const noteLines=wrap(note,1040);
  const brief=note?noteLines[0]+(noteLines.length>1?'…':''):'Dış ölçüler ana beton sınırını gösterir. Sahanlıklar ayrıca çizilmiştir.';
  pages.push({title:'Su basmanı ve tesisat planı',art:plan(all)+
    txt(40,1001,'Ana beton  '+dim(box.w)+' × '+dim(box.h)+' mm     /     Yükseklik  '+(height==null?'—':dim(height))+' mm',18,teal,700)+
    txt(40,1030,brief,15,muted)+
    txt(1640,1001,wet.length+' ıslak hacim     /     '+points.length+' nokta · '+points.filter(q=>q.method==='Aday').length+' aday',17,ink,700,'end')+
    txt(1640,1030,outside?outside+' direk beton sınırını aşıyor. Mesnet kararını kontrol edin.':points.length?'Nokta ölçüleri için ölçü cetvelini kullanın.':'Bu planda tesisat noktası tanımlanmamış.',15,outside?rust:muted,outside?700:400,'end')});
  const remaining=wet.filter(r=>r.poly.length>2);
  while(remaining.length){
    const group=[remaining.shift()];
    for(let i=0;i<group.length;i++){
      const b=limits(group[i].poly);
      for(let j=remaining.length-1;j>=0;j--){
        const a=limits(remaining[j].poly);
        if(a.x<=b.u+50&&a.u>=b.x-50&&a.y<=b.v+50&&a.v>=b.y-50)group.push(...remaining.splice(j,1));
      }
    }
    group.sort((a,b)=>wet.indexOf(a)-wet.indexOf(b));
    const b=limits(group.flatMap(r=>r.poly)),pad=32;
    const bounds={x:b.x-pad,y:b.y-pad,u:b.u+pad,v:b.v+pad,w:b.w+2*pad,h:b.h+2*pad};
    const caption=group.map(r=>wetName(r)+'  '+r.name).join('    /    ');
    const names=wrap(caption,1570,17,true);
    const codes=group.map(wetName).join(', ');
    pages.push({title:'Islak hacimler · '+codes,
      art:plan(bounds,group)+txt(40,1001,names.length===1?caption:'Mahaller ve kotlar ıslak hacim cetvelinde listelenmiştir.',17,teal,700)+
      txt(40,1030,'Büyütmede de soldan ve alttan ölçün. Başlangıç ana betonun sol alt köşesidir.',15,muted)});
  }
  // Variable-height rows, with continuation pages even for notes longer than a sheet.
  function table(title,headers,sizes,rows){
    if(!rows.length)return;
    let art,y,index=0;
    function start(){
      art=rect(40,120,1600,43,teal);y=163;
      let x=40;
      headers.forEach((v,i)=>{art+=txt(x+12,147,v,15,'white',700);x+=sizes[i]});
    }
    const end=()=>pages.push({title,art});
    start();
    for(const row of rows){
      const parts=row.cells.map((s,i)=>wrap(s,sizes[i]-28,15,i===0));
      const n=Math.max(...parts.map(a=>a.length));
      for(let pos=0;pos<n;){
        if(y+18+20*Math.min(n-pos,42)>1045&&y>163){end();start()}
        const count=Math.min(n-pos,42),h=18+20*count;
        art+=rect(40,y,1600,h,index%2?'#f0f5f7':'white')+seg(40,y+h,1640,y+h,faint);
        let x=40;
        parts.forEach((p,i)=>{
          if(i>0)art+=seg(x,y,x,y+h,faint);
          let chunk=p.slice(pos,pos+count);
          if(!i&&pos&&!chunk.length)chunk=[p[0]];
          chunk.forEach((s,j)=>{art+=txt(x+12,y+24+j*20,s,15,!i?color(row.c):row.flag&&i===parts.length-1?rust:ink,i?400:700)});
          x+=sizes[i];
        });
        y+=h;pos+=count;
      }
      index++;
    }
    end();
  }
  table('Tesisat noktaları · Kenar ölçüleri',
    ['Kod','Nokta / mahal','Sistem','Soldan','Alttan','Kot / referans','Uygulama','Boru ve rezervasyon','Kaynak / not / kontrol'],
    [88,215,155,106,106,135,145,274,376],
    points.map(p=>{
      const r=p.roomId!=null&&wet.find(r=>r.id===p.roomId);
      const datum=p.z==null?'':p.datum||'Eksen';
      return {c:p.color,flag:p.warn,cells:[p.id,[p.label,r?wetName(r)+' · '+r.name:p.room].filter(Boolean).join('\n'),p.system,fmt(p.X),fmt(p.Y),[fmt(p.z),datum].filter(Boolean).join('\n'),p.method,p.spec,[p.origin,p.note,p.warn].filter(Boolean).join('\n')]};
    }));
  table('Islak hacimler · Kot ve karar cetveli',
    ['Kod','Mahal','Döşeme kararı','Düşüm (mm)','Bitmiş kot (mm)','Eğim (%)'],
    [100,380,480,210,240,190],
    wet.map(r=>({c:teal,cells:[wetName(r),r.name,r.decision+(r.required?'\n'+r.clearance:''),fmt(r.depth),fmt(r.finish),fmt(r.slope)]})));
  table(lines.length?'Tesisat hatları ve proje notları':'Proje notları ve kontrol konuları',['Kayıt','Açıklama'],[180,1420],[
    ...(note?[{c:teal,cells:['Proje notu',note]}]:[]),
    ...lines.map((l,i)=>({c:l.color,cells:[l.system||'Hat '+id(i+1),l.label]})),
    ...warnings.map((w,i)=>({c:rust,cells:['Kontrol '+id(i+1),w]}))
  ]);
function rvPages(){
 const {edges,diags,axisRect,items}=rvSetout(poly,model.reservations||[]);
 if(!items.length)return;
 const redInk='#a82722',gray='#6a7b81',edge='#183941',paint='#973e13',dimInk='#132d34',diagInk='#53676c';
 const m=rvMeasure;
 const call=(x,y,s,anchor='start',size=16,c=ink,bold=500)=>txt(x,y,s,size,c,bold,anchor);
 const rot=(x,y,deg,s)=>'<g transform="translate('+x+' '+y+') rotate('+deg+')">'+s+'</g>';
 const tick=(x,y,c=dimInk)=>seg(x-5,y+5,x+5,y-5,c,1.6);
 const field=limits([...poly,...landings.flat(),...items.flatMap(({r})=>[r.p,r.end])]);
 const chains=rvChains(items),tall=axisRect&&chains.every(t=>t.e.vert);
 const multi=chains.length>1||items.some(q=>!q.normal||rvDrains(q.r).length>2)||items.length>4||items.reduce((n,q)=>n+(q.hit?.e.horiz||q.r.network?2:1),0)>4;
 const k=Math.min((tall?548:536)/Math.max(.1,field.w),(tall?(multi?640:670):(multi?464:506))/Math.max(.1,field.h));
 const X=x=>454+(x-(field.x+field.u)/2)*k,Y=y=>(tall?(multi?570:586):(multi?555:574))+(y-(field.y+field.v)/2)*k;
 const L=X(box.x),R=X(box.u),T=Y(box.y),B=Y(box.v);
 const outline=(p,c,w,fill='none',dash='none')=>'<polygon points="'+p.map(a=>X(a.x)+','+Y(a.y)).join(' ')+'" fill="'+fill+'" stroke="'+c+'" stroke-width="'+w+'" stroke-dasharray="'+dash+'"/>';
 const fit=(x,y,s,w,sz=15,c=muted,bold=500)=>txt(x,y,s,sz,c,bold,'start',width(s,sz,bold>=600)>w?'textLength="'+w+'" lengthAdjust="spacingAndGlyphs"':'');
 // Every normal sheet has one physical edge and one tape origin.
 // Keep interior coordinates, crossings and partial mouths on separate sheets.
 const byEdge=new Map(),groups=[];
 const projected=items.flatMap(q=>rvBoxes(q.r).map(b=>({l:X(b.x),r:X(b.x+b.w),t:Y(b.y),b:Y(b.y+b.h)})));
 const overCut=(x,y,w,h)=>projected.some(b=>x+w>b.l&&x-w<b.r&&y+h>b.t&&y-h<b.b);
 const weight=q=>q.focus?4:q.normal&&(q.hit.e.horiz||q.r.network)?2:1;
 for(const item of items){
  const key=item.normal?item.hit.e:null;
  if(!byEdge.has(key))byEdge.set(key,[]);
  // Up to two labelled drains per view. The underlying single opening never changes.
  const pts=rvDrains(item.r);
  if(item.normal&&pts.length>2){
   for(let i=0;i<pts.length;i+=4)byEdge.get(key).push({...item,source:item,focus:pts.slice(i,i+4)})
  }else byEdge.get(key).push(item)
 }
 for(const e of [...edges,null]){
  const batch=byEdge.get(e);
  if(!batch)continue;
  if(e)batch.sort((a,b)=>a.hit.lo-b.hit.lo||a.hit.hi-b.hit.hi);
  let list=[],used=0;
  for(const item of batch){
   const slots=weight(item);
   const pairStart=item.r.network?.bath&&item.r.bath.mode==='pair'&&batch.some(other=>other!==item&&other.r.bath===item.r.bath&&!list.includes(other));
   if(used+slots>4||used&&pairStart){groups.push(list);list=[];used=0}
   list.push(item);used+=slots
  }
  groups.push(list)
 }
 const originFor=e=>!axisRect?e.tag+' başlangıcı':e.vert?(e.a.x===box.x?'Sol alt':'Sağ alt'):(e.a.y===box.y?'Sol üst':'Sol alt');
 const sideTitle=e=>axisRect?(e.vert?(e.a.x===box.x?'Sol':'Sağ'):(e.a.y===box.y?'Üst':'Alt'))+' kenar':e.tag+' kenarı';
 for(const [page,list] of groups.entries()){
  const highlighted=new Set(list.map(q=>q.source||q));
  const selectedEdge=list[0].normal?list[0].hit.e:null;
  const pageEdges=new Set(list.flatMap(q=>q.hits.map(h=>h.e)));
  const edgeTitle=selectedEdge?sideTitle(selectedEdge):'İç kollar ve geçişler';
  // Keep physically merged mouths as one opening. Split a dense edge at clear spans.
  const pageChains=chains.filter(q=>pageEdges.has(q.e)).map(q=>{
   if(!selectedEdge||q.spans.length<=list.length)return q;
   const spans=q.spans.filter(([a,b])=>list.some(v=>v.hit.lo>=a-.00001&&v.hit.hi<=b+.00001));
   return {...q,spans,ticks:[0,...spans.flat(),q.e.len].filter((v,i,a)=>!i||v-a[i-1]>.00001)}
  });
  const heading=selectedEdge?(axisRect?originFor(selectedEdge)+' köşeden ':selectedEdge.tag+' · 0 cm işaretinden ')+(selectedEdge.vert?'yukarı':'sağa'):'O noktasından ölçün';
  const h='rvH'+page,cut='rvP'+page;
  let art='<defs><pattern id="'+h+'" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="#fff1dc"/><path d="M0 8L8 0" stroke="'+paint+'" stroke-width="1.5"/></pattern><clipPath id="'+cut+'">'+outline(poly,'none',0,'white')+'</clipPath></defs>';
  art+=rect(40,120,840,920,'white',faint)+rect(903,120,737,920,'white',faint);
  art+=rect(40,120,840,49,edge)+call(60,151,'Beton planı','start',19,'white',700)+call(858,151,edgeTitle,'end',17,'white',700);
  art+=rect(903,120,737,49,edge)+call(922,151,'Tesisat boşlukları','start',19,'white',700)+call(1619,151,selectedEdge?(selectedEdge.vert?'Alttan yukarı ↑':'Soldan sağa →'):'Sol alt referansı','end',16,'white',600);
  art+=landings.map(p=>outline(p,'#9aaeaf',1.3,'#f2f5f6')).join('')+outline(poly,edge,2.8,'white');
  art+='<g clip-path="url(#'+cut+')">';
  for(const loop of model.loops||[])art+=outline(loop,gray,1.3,'none','9 6');
  art+='</g>';
  for(const {a,b} of diags)art+=seg(X(a.x),Y(a.y),X(b.x),Y(b.y),diagInk,1,'10 5');
  const occupied=[];
  // Mark a measurable exterior face only on an unambiguous rectangular footprint.
  if(axisRect&&tall&&model.loops?.length===1&&model.loops[0].length===4){
   const footprint=model.loops[0],wall=limits(footprint);
   if(footprint.every(p=>(p.x===wall.x||p.x===wall.u)&&(p.y===wall.y||p.y===wall.v))&&wall.x>=box.x&&wall.y>=box.y&&wall.u<=box.u&&wall.v<=box.v){
    const ax=X(wall.x),ay=Y(wall.y),sx=wall.x-box.x,sy=wall.y-box.y;
    if(ax-L>5&&R-L>245&&Y(wall.v)-ay>142&&!chains.some(q=>q.e.a.x===box.x&&q.e.vert)){
     const y=ay+120;
     art+=seg(L-11,y,ax+25,y,gray,1.2)+tick(L,y)+tick(ax,y)+txt(ax+32,y+6,m(sx),17,dimInk,700,'start',halo);
     occupied.push({x:ax+47,y})
    }
    if(ay-T>5&&R-L>245&&Y(wall.v)-ay>142){
     const x=ax+101;
     art+=seg(x,T-10,x,ay+25,gray,1.2)+tick(x,T)+tick(x,ay)+txt(x,ay+43,m(sy),17,dimInk,700,'middle',halo);
     occupied.push({x,y:ay+38})
    }
   }
  }
  if(axisRect&&tall&&landings.length){
   const entry=limits(landings.flat());
   if(entry.y>=box.v-.001&&entry.x>=box.x&&entry.u<=box.u&&entry.w*k>86&&entry.h*k>24)art+=txt(X((entry.x+entry.u)/2),Y((entry.y+entry.v)/2)+5,'GİRİŞ',16,muted,700,'middle',halo)
  }
  for(const [n,{a,b,len}] of diags.entries()){
   let x=X(a.x),y=Y(a.y),u=X(b.x),v=Y(b.y);
   if(x>u){[x,u]=[u,x];[y,v]=[v,y]}
   const ang=Math.atan2(v-y,u-x)*180/Math.PI;
   const dw=width('Ç'+(n+1)+'   '+m(len),19,true)/2+6,theta=ang*Math.PI/180;
   // Score the complete, rotated text box against all channels, including inactive ones.
   const poses=[.36,.64,.32,.68,.26,.74,.38,.62,.21,.79,.42,.58,.16,.84,.28,.72,.35,.65];
   let best=null;
   for(const [j,t] of poses.entries())for(const side of [-1,1]){
    const px=x+(u-x)*t,py=y+(v-y)*t;
    const cx=px-side*14*Math.sin(theta),cy=py+side*14*Math.cos(theta);
    let cost=j+(t>.5?24:0)+(side>0?5:0)+(t>.48&&t<.52?10:0);
    for(let f=-1;f<=1.001;f+=.2){
     const ax=cx+f*dw*Math.cos(theta),ay=cy+f*dw*Math.sin(theta);
     if(overCut(ax,ay,15,15))cost+=3000;
     if(ax<L+12||ax>R-12||ay<T+14||ay>B-14)cost+=700;
     if(occupied.some(o=>Math.hypot(o.x-ax,o.y-ay)<(o.w?65:36)))cost+=480;
     if((model.loops||[]).some(p=>{
      const b=limits(p);
      return Math.min(Math.abs(X(b.x)-ax),Math.abs(X(b.u)-ax),Math.abs(Y(b.y)-ay),Math.abs(Y(b.v)-ay))<12
     }))cost+=90;
     if(items.some(({r})=>Math.hypot(X(r.p.x)-ax,Y(r.p.y)-ay)<72))cost+=18
    }
    if(!best||cost<best.cost)best={cost,cx,cy}
   }
   const {cx,cy}=best;occupied.push({x:cx,y:cy,w:2*dw*Math.abs(Math.cos(theta))+23,h:dw*Math.abs(Math.sin(theta))+13});
   art+=rot(cx,cy,ang,txt(0,6,'Ç'+(n+1)+'   '+m(len),19,diagInk,600,'middle',halo))
  }
  art+='<g clip-path="url(#'+cut+')">';
  for(const v of [...items].sort((a,b)=>Number(highlighted.has(a))-Number(highlighted.has(b))||b.r.len-a.r.len)){
   const {r}=v;
   if(r.len){
    for(const shape of rvBoxes(r))art+=outline(rvCorners(shape),'none',0,highlighted.has(v)?'url(#'+h+')':'#e3e9ea');
    for(const [x,y,u,w] of rvRim(r))art+=seg(X(x),Y(y),X(u),Y(w),highlighted.has(v)?paint:gray,1.6);
    if(highlighted.has(v))for(const pt of rvDrains(r))art+=circle(X(pt.p.x),Y(pt.p.y),4,paint,1.8,'white')
   }
  }
  art+='</g>';
  const outward=(x,y,dir)=>'<path d="M'+x+' '+y+' l'+dir*9+' -2.8 v5.6 z" fill="'+dimInk+'"/>';
  const dim=(s,t,z)=>seg(s,z,t,z,dimInk,1.4)+(t-s>=23?outward(s,z,1)+outward(t,z,-1):tick(s,z)+tick(t,z));
  // Distances on a formwork edge are read consecutively, between two real faces.
  art+='<g data-setout="edges">';
  for(const e of edges){
   const q=pageChains.find(z=>z.e===e);
   const x=X(e.a.x),y=Y(e.a.y),u=X(e.b.x),v=Y(e.b.y),l=e.len*k;
   const ang=Math.atan2(v-y,u-x)*180/Math.PI;
   const pos=((x+u)/2-X((box.x+box.u)/2))*(-e.vy)+((y+v)/2-Y((box.y+box.v)/2))*e.vx;
   const sign=pos>=0?1:-1;
   const full=!axisRect||!!q||(!pageChains.some(o=>o.e.vert===e.vert)&&(e.vert?x===(selectedEdge?.horiz?R:L):y===T));
   let a='';
   if(q){
    const z=45*sign,labels=[],outside=[];
    // Keep small distances in tape order. Fan their leaders out between the
    // dimension lines instead of stacking labels over one another's extensions.
    for(const [j,t] of q.ticks.entries()){
     const b=t*k;
     a+=seg(b,0,b,z+5*sign,gray,1);
     if(!j)continue;
     const pre=q.ticks[j-1],s=m(rvCm(t)-rvCm(pre)),cx=(t+pre)*k/2;
     const cut=q.spans.some(([lo,hi])=>pre>=lo-.00001&&t<=hi+.00001);
     const sz=cut?17:19,w=width(s,sz,true),out=cut||(t-pre)*k<w+14;
     const d={x:pre*k,b,s,cx,cut,sz,w,out,at:cx};
     labels.push(d);
     if(out)outside.push(d)
    }
    const required=outside.reduce((sum,d)=>sum+d.w+12,0);
    const ratio=Math.min(1,Math.max(.1,l-6)/Math.max(1,required));
    const pools=[];
    let used=0;
    for(const d of outside){
     const span=(d.w+12)*ratio;
     d.delta=used+span/2;used+=span;
     pools.push({members:[d],origin:d.cx-d.delta});
     while(pools.length>1&&pools.at(-1).origin<pools.at(-2).origin){
      const b=pools.pop(),a=pools.pop();
      pools.push({members:a.members.concat(b.members),origin:(a.origin*a.members.length+b.origin*b.members.length)/(a.members.length+b.members.length)})
     }
    }
    for(const group of pools){
     const start=Math.max(3,Math.min(group.origin,l-used-3));
     for(const d of group.members)d.at=start+d.delta
    }
    for(const {x,b,s,cx,cut,sz,w,out,at} of labels){
     const dy=z+(out?sign*41:-sign*18);
     a+='<g data-interval="'+(cut?'cut':'gap')+'">'+dim(x,b,z);
     if(out)a+=seg(cx,z+sign*6,at,dy-sign*13,gray,1.2);
     const attr=out&&ratio<1?halo+' textLength="'+(w*ratio)+'" lengthAdjust="spacingAndGlyphs"':halo;
     a+=txt(at,dy+6,s,sz,cut?paint:dimInk,700,'middle',attr)+'</g>'
    }
   }
   if(full){
    const z=(q?115:40)*sign,label=(axisRect?'':e.tag+'  ')+m(e.len);
    a+=seg(0,0,0,z+6*sign,gray)+seg(l,0,l,z+6*sign,gray)+dim(0,l,z);
    a+=txt(l/2,z+(sign>0?24:-9),label,axisRect?22:16,dimInk,700,'middle',halo)
   }
   if(e===selectedEdge)art+=seg(x,y,u,v,teal,3.2);
   art+=rot(x,y,ang,a)
  }
  art+='</g>';
  // Place the tape zero on the actual corner used by this edge. It is distinct from project coordinates.
  if(selectedEdge){
   const e=selectedEdge,x=X(e.a.x),y=Y(e.a.y);
   const sx=x===L?-1:1,sy=y===T?-1:1,xx=x+(e.vert?sx*26:-48),yy=y+(e.vert?sy*31:sy*26);
   art+='<g data-tape-origin="'+safe(originFor(e))+'">'+circle(x,y,6,teal,2,'white')+seg(x,y,xx,yy,teal,2)+'<rect x="'+(xx-28)+'" y="'+(yy-14)+'" width="56" height="28" rx="14" fill="'+teal+'"/>'+txt(xx,yy+5.5,m(0),16,'white',700,'middle')+'</g>'
  }else if(items.some(q=>!q.normal)){
   art+='<g data-coordinate-origin="Sol alt">'+circle(L,B,4,teal,1.5,'white')+txt(L-8,B+22,'O',18,teal,700,'end',halo)+'</g>'
  }
  const itemCode=q=>q.focus?q.r.code+' · ortak çıkış':q.r.network?.codes||q.r.code;
  let variants=[{cost:0,labels:[]}];
  const orient=(a,b,p)=>(b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x);
  const crosses=(a,b,c,d)=>orient(a,b,c)*orient(a,b,d)<0&&orient(c,d,a)*orient(c,d,b)<0;
  const blocks=(p,d,o)=>{
   const a=o.w/2+3,b=o.h??17;
   let lo=0,hi=1;
   for(const [x,v,h] of [[p.x-o.x,d.x-p.x,a],[p.y-o.y,d.y-p.y,b]]){
    if(!v){if(Math.abs(x)>h)return false;continue}
    const f=(-h-x)/v,g=(h-x)/v;
    lo=Math.max(lo,Math.min(f,g));hi=Math.min(hi,Math.max(f,g))
   }
   return lo<hi
  };
  for(const q of list){
   const r=q.r;
   const point=r.network?rvDrains(r).reduce((p,q)=>p.reach>q.reach?p:q).p:r.p;
   const p={x:X(point.x),y:Y(point.y)};
   const code=itemCode(q);
   const s=!selectedEdge||r.manual||q.focus||list.length>3||r.network?.bath||list.some(q=>q.r.network?.diagonal)?code:items.filter(q=>q.r.label===r.label).length===1?r.label:code+' · '+r.label,w=width(s,17,true)+17;
   const dx=p.x>455?-1:1,dy=p.y>578?-1:1;
   const candidates=[];
   for(const yy of [0,32,-33,66,-67,101,-102,137,-138,173,-174,215,-216])for(const xx of [1,-1,1.7,-1.7,0,2.6,-2.6,.5,-.5]){
    const x0=p.x+dx*xx*(w/2+(r.network?55:26)),y0=p.y+dy*yy;
    const x=axisRect&&R-L>w+12?Math.min(R-w/2-6,Math.max(L+w/2+6,x0)):x0;
    const y=axisRect&&B-T>40?Math.min(B-20,Math.max(T+20,y0)):y0,t={x,y,w,p,s};
    if(x-w/2<51||x+w/2>868||y<193||y>961)continue;
    let cost=Math.hypot(x-p.x,y-p.y)+Math.abs(yy)*.4+Math.max(0,Math.abs(yy)-80)*12+(!xx?(r.network?190:27):0);
    if(yy!==0&&selectedEdge&&q.normal&&(selectedEdge.vert?Math.abs(x-p.x)<w/2+8:Math.abs(y-p.y)<18))cost+=1450;
     if(yy===0&&(!selectedEdge?.vert||!q.normal||Math.abs(x-p.x)<w/2+25))cost+=3000;
    for(const d of diags){
     const u=X(d.a.x),v=Y(d.a.y),dx=X(d.b.x)-u,dy=Y(d.b.y)-v;
     if(Math.abs((y-v)*dx-(x-u)*dy)<(18*Math.abs(dx)+w*Math.abs(dy)/2))cost+=215
    }
    if(r.network&&x+w/2>p.x-13&&x-w/2<p.x+13+Math.max(0,X(r.end.x)-p.x))cost+=380;
    if(x-w/2<L+1||x+w/2>R-1||y<T+17||y>B-17)cost+=2000;
    if(Math.abs(x-(L+R)/2)<w/2+14&&Math.abs(y-(T+B)/2)<20)cost+=245;
    for(const o of occupied)if(Math.abs(x-o.x)<w/2+51&&Math.abs(y-o.y)<57)cost+=400;
    for(const {r:v} of items){
     if(v!==r&&rvBoxes(v).some(b=>blocks(p,t,{x:X(b.x+b.w/2),y:Y(b.y+b.h/2),w:k*b.w+4,h:k*b.h/2+2})))cost+=18000;
      if(Math.abs(x-X(v.p.x))<w/2+8&&Math.abs(y-Y(v.p.y))<21)cost+=9000;
     if(rvBoxes(v).some(b=>x+w/2>X(b.x)-9&&x-w/2<X(b.x+b.w)+9&&y+15>Y(b.y)-8&&y-15<Y(b.y+b.h)+8))cost+=5500
    }
    if(!candidates.some(v=>Math.abs(v.x-x)<3&&Math.abs(v.y-y)<3))candidates.push({...t,cost})
   }
   // Retain alternative placements so a later leader can displace an earlier crowded label.
   const next=[];
   for(const t of candidates)for(const prior of variants){
    const {x,y}=t;
    let cost=t.cost+prior.cost;
    for(const o of prior.labels){
     if(Math.abs(x-o.x)<(w+o.w)/2+4&&Math.abs(y-o.y)<33)cost+=50000;
     if(crosses(p,t,o.p,o))cost+=4000;
     if(blocks(p,t,o)||blocks(o.p,o,t))cost+=9000
    }
    next.push({cost,labels:[...prior.labels,t]})
   }
   if(next.length)variants=next.sort((a,b)=>a.cost-b.cost).slice(0,48)
  }
  const tags=variants[0].labels;
  for(const {p,x,y,w} of tags)art+=seg(p.x,p.y,x+Math.sign(p.x-x)*Math.min(w/2-6,Math.abs(p.x-x)*.7),y,paint,1.5)+circle(p.x,p.y,4.5,paint,2,'white');

  const used=[];
  for(const item of list){
   const {r,normal}=item;
   if(!normal||rvTurnDepth(r,poly))continue;
   const far=r.network?rvDrains(r).reduce((p,q)=>p.reach>q.reach?p:q).p:r.p;
   const vert=item.hit.e.vert,dx=X(r.end.x)-X(far.x),dy=Y(r.end.y)-Y(far.y),tx=X(far.x),ty=Y(far.y);
   const len=vert?dx:dy,ang=vert?0:90;
   let best;
   const tw=width(m(r.len),18,true),pad=tw/2+5;
    const positions=Math.abs(len)<2*pad?[-Math.sign(len)*pad,len/2]:[.5,.36,.64,.23,.77].map(t=>t*len).filter(v=>Math.abs(v)>=pad&&Math.abs(v-len)>=pad);
    if(!positions.length)positions.push(len/2);
   for(const off of [-34,34,-57,57,-80,80,-110,110,-23,23,...(r.network?.diagonal?[-142,142,-171,171,-198,198,-224,224]:[])])for(const z of positions){
    const x=tx+(vert?z:11-off),y=ty+(vert?off-11:z);
    const minX=Math.min(tx,tx+dx),minY=Math.min(ty,ty+dy);
    const collision=overCut(x,y,vert?pad:14,vert?14:pad)||items.some(({r:v})=>rvBoxes(v).some(b=>vert?
     y-10<=Y(b.y+b.h)&&y+17>=Y(b.y)&&minX-4<X(b.x+b.w)&&minX+Math.abs(dx)+4>X(b.x):
     x+10>=X(b.x)&&x-17<=X(b.x+b.w)&&minY-4<Y(b.y+b.h)&&minY+Math.abs(dy)+4>Y(b.y)));
    const throughTag=tags.some(t=>vert?Math.abs(ty+off-t.y)<14&&minX-t.w/2<t.x&&minX+Math.abs(dx)+t.w/2>t.x:Math.abs(tx-off-t.x)<t.w/2+4&&minY-14<t.y&&minY+Math.abs(dy)+14>t.y);
    const lineHits=tags.some(t=>vert?
     (Math.abs(tx-t.x)<t.w/2+6&&t.y>=Math.min(ty,ty+off)-14&&t.y<=Math.max(ty,ty+off)+14):
     (Math.abs(ty-t.y)<15&&t.x+t.w/2>=Math.min(tx,tx-off)-4&&t.x-t.w/2<=Math.max(tx,tx-off)+4));
    const leaderHit=tags.some(t=>blocks(t.p,{x:t.x+Math.sign(t.p.x-t.x)*Math.min(t.w/2-6,Math.abs(t.p.x-t.x)*.7),y:t.y},{x,y,w:vert?tw:27,h:vert?14:pad}));
    const nearZero=selectedEdge&&(vert?Math.abs(ty+off-Y(selectedEdge.a.y))<13:Math.abs(tx-off-X(selectedEdge.a.x))<82&&Math.abs(ty-Y(selectedEdge.a.y))<Math.abs(dy)+8);
    const throughOther=items.some(({r:v})=>v!==r&&rvBoxes(v).some(b=>vert?
     tx>=X(b.x)-3&&tx<=X(b.x+b.w)+3&&Math.min(ty,ty+off)<Y(b.y+b.h)+2&&Math.max(ty,ty+off)>Y(b.y)-2:
     ty>=Y(b.y)-3&&ty<=Y(b.y+b.h)+3&&Math.min(tx,tx-off)<X(b.x+b.w)+2&&Math.max(tx,tx-off)>X(b.x)-2));
    const intersectsStrip=r.network?.diagonal&&rvBoxes(r).some(box=>{
     const pts=rvCorners(box).map(p=>({x:X(p.x),y:Y(p.y)}));
     return rvInside({x,y},pts)||pts.some((p,i)=>blocks(p,pts[(i+1)%pts.length],{x,y,w:vert?tw+8:26,h:vert?14:pad}))
    });
    const cost=(intersectsStrip?65000:0)+(throughOther?20000:0)+(Math.abs(len)<2*pad&&z===len/2?580:0)+(nearZero?1400:0)+(leaderHit?14500:0)+(lineHits?3200:0)+(axisRect&&(x-(vert?pad:12)<L||x+(vert?pad:12)>R||y-(vert?12:pad)<T||y+(vert?12:pad)>B)?1400:0)+(throughTag?1100:0)+(Math.abs(off)<30?36:0)+(collision?3000:0)+Math.abs(off)+Math.abs(z-len/2)*.16+tags.reduce((s,t)=>s+(Math.abs(t.x-(vert?tx:x))<t.w/2+14&&Math.abs(t.y-(vert?y:ty))<21?800:0),0)+[...tags,...used,...occupied].reduce((sum,p)=>sum+(Math.abs(x-p.x)<(p.w||105)/2+(vert?pad:14)&&Math.abs(y-p.y)<(p.h||14)+(vert?14:pad)?12000:0),0);
    if(!best||cost<best.cost)best={cost,x,y,off,z,w:vert?tw:24,h:vert?12:pad}
   }
   const {off,z}=best;used.push(best);
   art+=rot(tx,ty,ang,seg(0,0,0,off,gray)+seg(len,0,len,off,gray)+seg(Math.min(0,len,z),off,Math.max(0,len,z),off,rvToilet(r)&&!r.network?redInk:dimInk,1.4)+tick(0,off)+tick(len,off)+txt(z,off-6,m(r.len),18,rvToilet(r)&&!r.network?redInk:dimInk,700,'middle',halo))
  }
  const marks=rvSetoutLabels(model.reservations||[],poly);
  const red='#a82722',gapGroups=new Map();
  for(const dim of marks){
   const owner=list.find(q=>rvDrains(q.r).some(p=>p.code===dim.code));
   if(!owner)continue;
   if(dim.kind==='depth'){
    const vertical=dim.start.x===dim.end.x,axis=vertical?X:Y,depth=vertical?Y:X;
    const cross=vertical?'x':'y',along=vertical?'y':'x';
    const a=depth(dim.start[along]),b=depth(dim.end[along]),off=axis(dim.anchor)+dim.side*(Math.abs(axis(dim.anchor+dim.half)-axis(dim.anchor))+35);
    const xy=(u,v)=>vertical?[v,u]:[u,v],u=xy(a,off),v=xy(b,off),p=axis(dim.start[cross]);
    const near=dim.key==='near',z=(a+b)/2,turn=vertical?-90:0;
    const title=dim.text,span=Math.abs(a-b),s=span>width(title,15,true)+12?title:rvExactCm(dim.length);
    art+='<g data-turn-depth="'+dim.key+'" data-cm="'+rvRound(dim.length)+'">'+
     (near&&(p-off)*dim.side>0?'':seg(...xy(a,p),...u,red,.9))+seg(...xy(b,p),...v,red,.9)+
     seg(...u,...v,red,1.3)+tick(...u,red)+tick(...v,red)+rot(...xy(z,off),turn,txt(0,-5,s,15,red,700,'middle',halo))+'</g>';
    continue
   }
   if(dim.kind==='wc'){
    if(!owner.r.network)continue;
    const horiz=dim.start.y===dim.end.y,delta=horiz?[0,-32]:[32,0],a=dim.start,b=dim.end;
    const x=X(a.x)+delta[0],y=Y(a.y)+delta[1],u=X(b.x)+delta[0],v=Y(b.y)+delta[1];
    art+='<g data-toilet-gap="'+dim.code+'">'+seg(X(a.x),Y(a.y),x,y,red)+seg(X(b.x),Y(b.y),u,v,red)+seg(x,y,u,v,red,1.25)+tick(x,y,red)+tick(u,v,red)+txt(x+(horiz?0:10),y+(horiz?-10:17),m(dim.length),15,red,700,horiz?'middle':'start',halo)+'</g>';
    continue
   }
   const a=dim.start,b=dim.end,u=X(a.x),v=Y(a.y),x=X(b.x),y=Y(b.y);
   const length=Math.hypot(x-u,y-v),vertical=a.x===b.x;
   const s=rvMeasure(dim.length);
   const xx=(u+x)/2,yy=(v+y)/2;
   const pair=gapGroups.get(dim.code)||{markup:'',count:0,labels:0};
   gapGroups.set(dim.code,pair);
   pair.count++;
   pair.markup+='<g data-concrete-gap="'+safe(dim.dir)+'" data-cm="'+rvRound(dim.length)+'">'+seg(u,v,x,y,red,1.25)+tick(u,v,red)+tick(x,y,red);
   if(length>width(s,15,true)+12){
    pair.markup+=rot(xx,yy,vertical?-90:0,txt(0,-6,s,15,red,650,'middle',halo));
    pair.labels++
   }
   pair.markup+='</g>'
  }
  // Only the print layout needs these dimensions. Slice the actual strip,
  // excluding the turn, short drain returns and the fixed mouth on the slab.
  const innerSpans=new Map(),reserved=[];
  function markInner(item,leg,keys){
   const {r,hit,normal}=item;
   if(!normal||!r.network?.legs.length)return;
   const vertical=hit.e.vert,along=vertical?'x':'y',across=vertical?'y':'x';
   const run=vertical?'w':'h',thick=vertical?'h':'w',P=vertical?X:Y,Q=vertical?Y:X;
   const words=vertical?['Üstten','Alttan']:['Soldan','Sağdan'];
   const boxes=rvBoxes(r),eps=.00001;
   const strips=[];
   {
    const b=leg.box,lo=b[across],hi=lo+b[thick];
    // Several drains can share a single physical strip. Avoid extending its
    // width over a bend by measuring on an exposed part of both long faces.
    const same=boxes.filter(a=>Math.abs(a[across]-lo)<eps&&Math.abs(a[across]+a[thick]-hi)<eps);
    const cuts=[...new Set(boxes.flatMap(a=>[a[along],a[along]+a[run]]))].sort((a,b)=>a-b);
    for(let i=1;i<cuts.length;i++){
     const start=cuts[i-1],end=cuts[i],c=(start+end)/2;
     const covers=a=>c>a[along]&&c<a[along]+a[run];
     if(end-start<eps||!same.some(covers))continue;
     if(boxes.some(a=>covers(a)&&a[across]<=hi+eps&&a[across]+a[thick]>=lo-eps&&
       (a[across]<lo-eps||a[across]+a[thick]>hi+eps)))continue;
     strips.push({start,end,lo,hi})
    }
   }
   if(!strips.length)return;
   // Choose a readable section of the longest inner run. At a re-entrant
   // corner use the first concrete edge reached in each direction.
   const obstacles=[...tags,...used,...reserved,...occupied.map(t=>({...t,w:t.w||72}))];
   const avoid=(x,y,w,h)=>overCut(x,y,w/2,h)||obstacles.some(t=>Math.abs(x-t.x)<(w+t.w)/2+6&&Math.abs(y-t.y)<h+(t.h||15)+4);
   let best;
   for(const strip of strips.sort((a,b)=>(b.end-b.start)-(a.end-a.start))){
    const {start,end,lo,hi}=strip;
    const a=Q(lo),b=Q(hi);
    for(const fraction of [.28,.72,.42,.58,.5,.18,.82,.09,.91]){
     const at=start+(end-start)*fraction,datum=P(at);
     if(!axisRect&&poly.some(p=>Math.abs(p[along]-at)<eps))continue;
     const p={[along]:at,[across]:(lo+hi)/2};
     const neg=rvExit(p,poly,vertical?'top':'left'),pos=rvExit(p,poly,vertical?'bottom':'right');
     if(!neg||!pos)continue;
     const first=neg.end[across],last=pos.end[across];
     if(first>lo+eps||last<hi-eps)continue;
     const A=Q(first),B=Q(last);
     // Read successive centimetre positions from the same tape origin as
     // the edge chain. The two clearances plus the width close on the total.
     const total=rvCm(last-first);
     const d0=vertical?total-rvCm(last-lo):rvCm(lo-first);
     const d1=vertical?rvCm(last-hi):total-rvCm(hi-first);
     const en=total-d0-d1;
     if(Math.min(d0,d1)<0||en<=0)continue;
     const sign=['right','bottom'].includes(r.side)?-1:1;
     const tip=P(sign<0?start:end);
     const positions=[datum];
     if(axisRect&&Math.abs(datum-tip)<Math.max(10,(end-start)*k*.3)){
      for(const gap of [15,24,37,51,68,86,114,139])positions.push(tip+sign*gap)
     }
     for(const line of positions){
     const shifted=line!==datum;
     if(shifted&&(line<(vertical?L:T)+16||line>(vertical?R:Y(box.v))-16))continue;
     const xy=(d,t)=>vertical?{x:d,y:t}:{x:t,y:d};
     const pt=t=>xy(line,t);
     const x=pt(A),y=pt(B);
     const badLine=obstacles.some(o=>blocks(x,y,o))||projected.some(s=>{
      const z=vertical?s.t:s.l,v=vertical?s.b:s.r;
      return line>(vertical?s.l:s.t)-2&&line<(vertical?s.r:s.b)+2&&z<B&&v>A&&(z<a-.1||v>b+.1)
     })||rvDrains(r).some(q=>Math.abs(P(q.p[along])-line)<8);
     if(shifted&&[a,b].some(t=>obstacles.some(o=>blocks(xy(tip,t),pt(t),o))))continue;
     const labels=[];
     let cost=badLine?1e5:0;
     for(const [s,t,word,dist] of [[A,a,words[0],d0],[b,B,words[1],d1]]){
      let choice;
      for(const compact of [false,true]){
      const label=compact?m(dist):word+' '+m(dist),size=17,length=width(label,size,true)+10;
      for(const f of [.5,.35,.65,.24,.76]){
       const c=s+(t-s)*f;
       if(Math.min(c-s,t-c)<length/2+8)continue;
       const {x,y}=pt(c),w=vertical?26:length,h=vertical?length/2:13;
       if(avoid(x,y,w,h))continue;
       const collision=diags.some(d=>{
        const u=X(d.a.x),v=Y(d.a.y),dx=X(d.b.x)-u,dy=Y(d.b.y)-v;
        return Math.abs((y-v)*dx-(x-u)*dy)<Math.abs(dx)*(h+4)+Math.abs(dy)*(w/2+4)
       });
       const penalty=Math.abs(f-.5)*16+(collision?16:0)+(compact?27:0);
       if(!choice||penalty<choice.penalty)choice={x,y,w,h,label,size,penalty}
      }
      if(choice)break
      }
      // A short gap has no room between the arrows. Give it a short leader.
      if(!choice&&t-s>1){
       const label=m(dist),size=17,w=width(label,size,true)+12,h=12;
       const center=pt((s+t)/2);
       for(const sign of [-1,1])for(const delta of [0,19,-19,33,-33]){
        const x=center.x+sign*(w/2+20),y=center.y+delta;
        if(x-w/2<L+4||x+w/2>R-4||y<T+15||y>Y(box.v)-15||avoid(x,y,w,h))continue;
        if(obstacles.some(o=>blocks(center,{x,y},o)))continue;
        const penalty=47+Math.abs(delta)*.25;
        if(!choice||penalty<choice.penalty)choice={x,y,w,h,label,size,penalty,center}
       }
      }
      if(choice){labels.push(choice);cost+=choice.penalty}
      else cost+=125
     }
     cost+=Math.abs(fraction-.5)*5+(shifted?6+Math.abs(line-tip)*.16:0);
     if(!best||cost<best.cost)best={line,A,a,b,B,labels,cost,words,d0,d1,en,vertical,tip,shifted}
     }
    }
    if(best&&best.cost<100)break
   }
   if(!best)return;
   const spans=innerSpans.get(r)||[];
   spans.push({...best,keys});innerSpans.set(r,spans);
   const {line,A,a,b,B,labels,cost,d0,d1}=best;
   const matched=rvSiteDimensions(r,poly);
   if(matched.length===2&&matched[0].length===d0&&matched[1].length===d1&&keys.includes(matched[0].code)){
    const pair=gapGroups.get(matched[0].code);
    if(pair&&pair.labels===2){
     pair.branch=keys.join('+');return
    }
   }
   if(cost>=1e5||!labels.length)return; // Tight plan: use the same figures in the detail.
   const arrows=(s,t)=>t-s<6?'':rot(vertical?line:s,vertical?s:line,vertical?90:0,
     seg(0,0,t-s,0,teal,1.5)+(t-s<24?tick(0,0,teal)+tick(t-s,0,teal):
     '<path d="M0 0l10 -3v6z M'+(t-s)+' 0l-10 -3v6z" fill="'+teal+'"/>'));
   art+='<g data-branch-plan="'+safe(keys.join('+'))+'">'+arrows(A,a)+arrows(b,B);
   if(best.shifted){
    const finish=line+Math.sign(line-best.tip)*5;
    for(const z of [a,b])art+=vertical?seg(best.tip,z,finish,z,teal,1.2):seg(z,best.tip,z,finish,teal,1.2)
   }
   for(const t of labels){
    const angle=vertical&&!t.center?-90:0;
    if(t.center)art+=seg(t.center.x,t.center.y,t.x,t.y,teal,1.3);
    const len=angle?2*t.h:t.w;
    art+=rot(t.x,t.y,angle,rect(-len/2,-11,len,22,'white')+txt(0,6,t.label,t.size,teal,700,'middle'));
    reserved.push(t)
   }
   reserved.push(vertical?{x:line,y:(A+B)/2,w:12,h:(B-A)/2}:{x:(A+B)/2,y:line,w:B-A,h:7});
   art+='</g>'
  }
  // A combined outlet can have several different parallel runs. A detail
  // must name the actual products served by each measured section.
  for(const item of list){
   const {r,normal,hit}=item;
   if(!normal||!r.network?.legs.length)continue;
   const axis=hit.e.vert?'x':'y',trans=hit.e.vert?'y':'x',w=hit.e.vert?'w':'h',h=hit.e.vert?'h':'w';
   const groups=new Map();
   const runs=r.network.legs.filter(l=>l.along);
   for(const p of item.focus||rvDrains(r)){
    const leg=runs.filter(l=>l.members?l.members.includes(p.key):Math.abs(l.p[axis]-p.p[axis])<.001)
     .sort((a,b)=>Math.abs(a.p[trans]-p.p[trans])-Math.abs(b.p[trans]-p.p[trans]))[0];
    if(!leg)continue;
    const b=leg.box;
    if(Math.abs(b[trans]+b[h]/2-r.end[trans])<.00001)continue;
    const key=b[trans]+'|'+b[h];
    if(!groups.has(key))groups.set(key,{leg,keys:[]});
    groups.get(key).keys.push(p.code)
   }
   for(const {leg,keys} of [...groups.values()].sort((a,b)=>b.leg.box[w]-a.leg.box[w]))markInner(item,leg,keys)
  }
  for(const pair of gapGroups.values())art+=(pair.branch?'<g data-branch-plan="'+safe(pair.branch)+'">'+pair.markup+'</g>':pair.markup);
  function innerNote(item){
   const {r,focus}=item;
   const values=rvSiteDimensions(r,poly);
   if(values.length===2&&!(innerSpans.get(r)||[]).length){
    const [a,b]=values,mid=r.network.diagonal?'Çapraz '+rvMeasure(r.network.slantLength):a.code+' · Gider hizası';
    return '<g data-net-gaps="'+a.code+'">'+rect(18,46,701,38,'#fdf2ee')+fit(28,71,rvFaceNames[a.dir]+' pay '+rvMeasure(a.length),201,16,red,650)+fit(249,71,mid,225,16,ink,650)+fit(487,71,rvFaceNames[b.dir]+' pay '+rvMeasure(b.length),217,16,red,650)+'</g>'
   }
   const spans=(innerSpans.get(r)||[]).filter(v=>!focus||focus.some(p=>v.keys.includes(p.code)));
   if(!spans.length)return '';
   const addTerminal=spans.length===1&&values.length===2&&(Math.abs(values[0].length-spans[0].d0)>.01||Math.abs(values[1].length-spans[0].d1)>.01);
   const dense=spans.length>1||addTerminal,sz=dense?15:17;
   return rect(18,46,701,40,'#eaf5f1')+spans.map(({words,d0,d1,en,vertical,keys},i)=>{
    const y=dense?61+i*19:72;
    const title=(vertical?'Yatay':'Düşey')+' kol'+(dense||focus||keys.length<rvDrains(r).length?' · '+keys.join(' + '):'');
    return '<g data-branch-span="'+safe(keys.join('+'))+'" data-axis="'+(vertical?'y':'x')+'">'+
     fit(29,y,title,188,sz,teal,650)+
     call(227,y,words[0]+' '+m(d0),'start',sz,ink,700)+
     call(418,y,'En '+m(en),'start',sz,ink,700)+
     call(705,y,words[1]+' '+m(d1),'end',sz,ink,700)+'</g>'
   }).join('')+(addTerminal?'<g data-net-gaps="'+values[0].code+'">'+fit(29,80,values[0].code+' · Gider hizası',188,15,red,650)+
    call(227,80,rvFaceNames[values[0].dir]+' pay '+rvMeasure(values[0].length),'start',15,red,700)+
    call(705,80,rvFaceNames[values[1].dir]+' pay '+rvMeasure(values[1].length),'end',15,red,700)+'</g>':'')
  }
  for(const {w,s,x,y} of tags)art+=txt(x,y+6,s,17,paint,700,'middle',halo);
  if(groups.length>1&&multi){
   const ranges=[];
   for(const [i,group] of groups.entries()){
    const e=group[0].normal?group[0].hit.e:null,prev=ranges.at(-1);
    if(prev&&prev.e===e)prev.last=i;
    else ranges.push({e,first:i,last:i})
   }
   if(ranges.length<=5)for(const [i,{e,first,last}] of ranges.entries()){
    const x=60+i*802/ranges.length,w=802/ranges.length-6,on=page>=first&&page<=last;
    const s='TB–'+id(first+1)+(first===last?'':'–'+id(last+1))+'   '+(e?sideTitle(e):'İç kollar');
    art+=rect(x,938,w,32,on?teal:'#edf3f4')+fit(x+10,960,s,w-19,16,on?'white':ink,on?700:550)
   }
  }
  art+=seg(60,981,862,981,faint)+seg(72,1011,108,1011,edge,3)+call(119,1017,'Beton sınırı','start',17)+seg(265,1011,305,1011,gray,1.3,'9 6')+call(317,1017,'Bina izi','start',17)+rect(438,1002,38,17,'url(#'+h+')',paint)+call(488,1017,'Boşluk','start',17)+call(850,1017,groups.length>1?'Gri  ·  diğer paftalar':'Ölçüler cm','end',17,ink,700);
  // Keep neighbouring openings in one true projection of their common vertical edge.
  // Use individual dimensioned details when a bend, short spacing or a second edge needs more room.
  function edgeDetail(){
   if(!axisRect||!selectedEdge?.vert||list.length<2||!list.every(q=>q.normal&&!q.r.network?.bath&&!q.r.network?.editedLine&&!q.r.network?.legs.length&&rvDrains(q.r).length<=2))return '';
   const ordered=list.slice().sort((a,b)=>a.hit.lo-b.hit.lo),first=ordered[0],last=ordered.at(-1);
   const H=last.hit.hi-first.hit.lo,scale=Math.min(491/H,364/Math.max(...list.map(q=>q.r.len)));
   const Y=v=>597+(first.hit.lo+H/2-v)*scale;
   if(ordered.some(t=>t.r.manual||width(t.r.warn.join(' · '),15)>217))return '';
   if(scale<k*1.25||ordered.some((t,i)=>t.r.en*scale<17||i&&(t.hit.lo-ordered[i-1].hit.hi)*scale<139))return '';
   if(ordered.some(t=>rvDrains(t.r).some(p=>p.reach*scale<47)))return '';
   const right=first.r.side==='right',dir=right?-1:1,anchor=right?'start':'end',side=right?'Sağ':'Sol',b=right?1390:1153;
   const X=d=>b+dir*d*scale;
   const top=Y(last.hit.hi)-70,bottom=Y(first.hit.lo)+70;
   let out='<g data-edge-detail="'+first.r.side+'">';
   out+=txt(934,207,side+' alt köşeden yukarı ölçün.',23,ink,700);
   out+=txt(934,238,'Metrenin ucunu köşede sabit tutup başlangıç ve bitişleri işaretleyin.',18,muted,500);
   out+=seg(b,top,b,bottom,edge,3.5);
   for(const y of [top,bottom])out+=seg(b-7,y+6,b+7,y-6,edge,2)+seg(b-7,y+12,b+7,y,edge,2);
   for(const item of ordered){
    const {r,hit}=item;
    const high=Y(hit.hi),low=Y(hit.lo),mid=(high+low)/2;
    const start=X(r.len),left=Math.min(b,start),rightX=Math.max(b,start);
    const name=r.network?.title||(r.network?'Duş + lavabo':r.label);
    const label=(r.network?.codes||r.code)+'    ·    Aks '+m(hit.mid);
    const info=(r.depth?'Derinlik '+m(r.depth):'')+(r.warn.length?(r.depth?' · ':'')+r.warn.join(' · '):'');
    out+='<g data-opening="'+safe(r.code)+'">';
    out+=rect(left,high,rightX-left,low-high,'url(#'+h+')',paint,2);
    const labelX=right?936:1608;
    const align=Math.abs(start-labelX)>Math.max(width(name,22,true),width(label,15,true))+108&&!r.network,ty=align?mid-6:high-73;
    out+=txt(labelX,ty,name,22,ink,700,anchor)+txt(labelX,ty+23,label,15,muted,600,anchor);
    const pts=rvDrains(r).slice().sort((a,b)=>b.reach-a.reach);
    for(const [i,p] of pts.entries()){
     const xx=X(p.reach),z=i?low+33:high-29;
     const ax=Math.min(xx,b),bx=Math.max(xx,b),len=m(p.reach);
     const cy=Y(hit.mid+r.end.y-p.p.y);
     out+=seg(xx,cy,xx,z+(i?6:-6),gray)+dim(ax,bx,z)+'<g data-drain="'+safe(p.code)+'">'+circle(xx,cy,4.8,paint,2,'white')+'</g>';
     const s=(r.network?.bath||r.network?.editedLine?p.label+'  ':r.network?(p.code===r.code?'Duş  ':'Lavabo  '):'')+len;
     const cx=width(s,19,true)>bx-ax-10?b+dir*(width(s,19,true)/2+6):(xx+b)/2;
     out+=txt(cx,z+(i?21:-7),s,19,dimInk,700,'middle',halo);
     if(rvCm(Math.abs(r.end.y-p.p.y))>0)out+=txt(labelX,low+31,(p.code===r.code?'Duş':'Lavabo')+' gideri akstan '+m(Math.abs(r.end.y-p.p.y))+' '+(r.end.y>p.p.y?'yukarıda':'aşağıda'),15,muted,500,anchor);
    }
    // Printed values are attached to their faces, with enough space for a pencil mark.
    for(const [v,label,at,dy] of [[hit.hi,'Bitiş',high,-1],[hit.lo,'Başlangıç',low,1]]){
     const y=mid+dy*Math.max(32,(low-high)/2),e=b-dir*38;
     out+=seg(b,at,b-dir*23,at,gray,1.5)+seg(b-dir*23,at,e,y,gray,1.5)+tick(b,at);
     out+=txt(e-dir*9,y+7,m(v),21,ink,700,anchor)+txt(e-dir*105,y+6,label,16,muted,500,anchor)
    }

    const x=start+dir*26;
    out+=seg(start,low,x+dir*5,low,gray)+seg(start,high,x+dir*5,high,gray)+seg(x,low,x,high,dimInk,1.3)+tick(x,low)+tick(x,high)+txt(x+dir*12,mid+6,m(r.en),19,ink,700,right?'end':'start',halo);
    if(info)out+=fit(right?labelX:labelX-220,Math.max(ty+47,low+(r.network?68:27)),info,220,15,r.warn.length?rust:muted);
    out+='</g>'
   }
   const depth=list.some(q=>!q.r.depth)?'Döküm öncesi boşluk derinliklerini doğrulayın.':'Boşluk derinlikleri cm cinsindendir.';
   out+=seg(931,953,1610,953,faint,1.4)+txt(934,984,depth,18,rust,600);
   out+=txt(934,1015,'Gider merkezlerini ürün üzerinden, geçişleri taşıyıcı plana göre kontrol edin.',17,ink,500);
   return out+'</g>'
  }
  const zoomEdge=edgeDetail();
  if(zoomEdge)art+=zoomEdge;
  else{
  // Each enlarged detail reads from the named edge, irrespective of the plan orientation.

  const views=list.flatMap(q=>q.focus?.length>2?[{...q,focus:q.focus.slice(0,2)},{...q,focus:q.focus.slice(2)}]:[q]);
  const row=824/views.reduce((sum,q)=>sum+weight(q),0);
  let nextY=171;
  // The uppermost outlet is at the top of a vertical sheet.
  const ordered=selectedEdge?.vert&&!list[0].focus?views.slice().reverse():views;
  for(const item of ordered){
   const {r,hit,hits,normal,face,partial,inside}=item;
   const y=nextY,dh=selectedEdge?weight(item)*row:206;nextY+=dh;
   art+='<g data-opening="'+safe(r.code)+'" transform="translate(903 '+y+')">';
   const code=item.focus?item.focus.map(p=>p.code).join(' + '):r.network?.codes||r.code,cw=r.network?132:57;
   art+=rect(18,13,cw,28,paint)+fit(27,33,code,cw-16,16,'white',700)+call(30+cw,33,item.focus?(r.network.bath?r.bath.name+' · Aynı çıkış '+r.code:'Aynı çıkış · '+r.code):r.label,'start',19,ink,700);
   const peer=items.find(q=>q!==(item.source||item)&&q.hit&&hit&&hit.e===q.hit.e&&q.hit.lo<hit.hi&&q.hit.hi>hit.lo);
   const depth=r.depth?'Derinlik  '+m(r.depth):'Derinlik teyitsiz';
   art+=call(715,32,normal?heading:face,'end',17,teal,700);
   if(normal){
    const note=innerNote(item),extra=note?(r.side==='bottom'?65:42):0;
    if(note)art+=note+'<g transform="translate(0 '+extra+')">';
    // Project the true plan footprint without rotating or reflecting the text.
    const vertical=hit.e.vert,right=r.side==='right',top=r.side==='top';
    const dir=vertical?(right?-1:1):(top?1:-1);
    const axis=vertical?'x':'y',trans=vertical?'y':'x';
    const all=rvDrains(r),pts=(item.focus||all).slice().sort((a,b)=>a.p[trans]-b.p[trans]||b.reach-a.reach);
    const half=r.en/2,off=p=>p.p[trans]-r.end[trans];
    const footprint=r.network?.editedLine?rvBoxes(r).flatMap(rvCorners).map(p=>p[trans]-r.end[trans]):[];
    const lo=Math.min(Math.min(0,...all.map(off))-half,...footprint),hi=Math.max(Math.max(0,...all.map(off))+half,...footprint);
    const room=dh-extra-139,span=hi-lo;
    const extent=r.network?.editedLine?Math.max(r.len,...rvBoxes(r).flatMap(rvCorners).map(p=>Math.abs(p[axis]-r.end[axis]))):r.len;
    const scale=Math.min((vertical?305:room-112)/Math.max(1,extent+(!vertical&&r.network?.legs.length?half:0)), (vertical?room-(r.network?108:8):285)/span, (vertical?74:100)/r.en);
    const spare=vertical?0:Math.max(0,(room-112-scale*(extent+(r.network?.legs.length?half:0)))/2);
    const base=vertical?(right?495:242):(top?154+spare:dh-extra-164-spare);
    const mid=(vertical?(dh-extra-6)/2:368)-(lo+hi)*scale/2;
    const uv=(x,y)=>{
     const p={x,y},a=base+(p[axis]-r.end[axis])*scale,b=mid+(p[trans]-r.end[trans])*scale;
     return vertical?[a,b]:[b,a]
    };
    const start=mid-half*scale,end=mid+half*scale;
    art+='<g data-outlet-side="'+safe(r.side)+'">';
    for(const box of rvBoxes(r)){
     if(box.poly){art+='<polygon points="'+box.poly.map(p=>uv(p.x,p.y).join(',')).join(' ')+'" fill="url(#'+h+')"/>';continue}
     const [x,y]=uv(box.x,box.y),[u,v]=uv(box.x+box.w,box.y+box.h);
     art+=rect(Math.min(x,u),Math.min(y,v),Math.abs(u-x),Math.abs(v-y),'url(#'+h+')')
    }
    for(const [x,y,u,v] of rvRim(r))art+=seg(...uv(x,y),...uv(u,v),paint,1.8);
    if(vertical){
     const align=right?'start':'end',outer=right?710:27;
     const v= Math.max(91,Math.min(dh-extra-86,mid)),dy=Math.max(28,half*scale);
     art+=seg(base,Math.min(v-dy,start)-16,base,Math.max(v+dy,end)+16,edge,3);
     for(const [a,y,label,num] of [[start,v-dy,'Bitiş',hit.hi],[mid,v,'Aks',hit.mid],[end,v+dy,'Başlangıç',hit.lo]]){
      const c=label==='Aks'?paint:ink;
      art+=seg(base,a,base-dir*17,a,gray)+seg(base-dir*17,a,base-dir*37,y,gray)+tick(base,a);
      art+=txt(base-dir*44,y+6,label,16,c,550,align)+txt(outer,y+6,m(num),18,c,700,right?'end':'start')
     }
     const mouth=r.network?.bath||r.network?.editedLine?(vertical?r.box.w:r.box.h):r.len;
     const x=base+dir*(mouth*scale+22);
     art+=seg(x,start,x,end,dimInk)+tick(x,start)+tick(x,end);
     for(const z of [start,end])art+=seg(x+dir*5,z,base+dir*mouth*scale,z,gray);
     art+=txt(x+dir*11,mid+6,m(r.en),17,ink,700,right?'end':'start',halo);
    }else{
     art+=seg(54,base,683,base,edge,3);
     const y=base-dir*32;
     for(const [a,x,label,num] of [[start,111,'Başlangıç',hit.lo],[mid,mid,'Aks',hit.mid],[end,626,'Bitiş',hit.hi]]){
      const c=label==='Aks'?paint:ink;
      art+=seg(a,base,a,base-dir*13,gray)+seg(a,base-dir*13,x,y,gray)+tick(a,base);
      art+=txt(x,y-dir*21+6,label,16,c,550,'middle')+txt(x,y-dir*44+6,m(num),20,c,700,'middle')
     }
     const mouth=r.network?.bath||r.network?.editedLine?r.box.h:r.len;
     const y1=base+dir*(r.len*scale+25+(r.network?.legs.length?half*scale:0));
     art+=dim(start,end,y1)+txt(mid,y1+dir*20+6,(note?'Ağız ':'En ')+m(r.en),17,ink,700,'middle',halo);
     for(const x of [start,end])art+=seg(x,base+dir*mouth*scale,x,y1+dir*5,gray);
    }
    if(item.focus)for(const p of all)if(!pts.includes(p))art+=circle(...uv(p.p.x,p.p.y),4,gray,1.4,'#eef3f4');
    for(const [idx,p] of pts.entries()){
     const [x,y]=uv(p.p.x,p.p.y),label=r.network?p.code+' · '+p.label+'  ':'';
     const diff=rvCm(Math.abs(off(p))),sign=idx%2?1:-1;
     const delta=diff?m(diff)+(vertical?(off(p)>0?' aşağıda':' yukarıda'):(off(p)>0?' sağda':' solda')):'';
     art+='<g data-drain="'+safe(p.code)+'">'+circle(x,y,4.5,paint,2,'white')+'</g>';
     const reach=m(p.reach)+'  içeri';
     if(vertical){
      const z=mid+(sign<0?lo:hi)*scale+sign*17;
      const center=base+dir*154;
      art+=seg(x,y,x,z,gray)+dim(Math.min(x,base),Math.max(x,base),z);
      art+=txt(center,z+sign*14+5,label+reach,16,ink,700,'middle',halo);
      if(delta)art+=txt(center,z+sign*35+5,'Akstan '+delta,15,muted,550,'middle',halo);
     }else{
      const xx=sign<0?179:558;
      art+=seg(x,y,xx,y,gray)+seg(xx,base,xx,y,dimInk,1.4)+tick(xx,y)+tick(xx,base);
      const cy=base+dir*Math.max(54,Math.abs(y-base)/2);
      const tx=sign<0?95:642;
      if(label)art+=txt(tx,cy-17,label,16,ink,700,'middle',halo);
      art+=txt(tx,cy+5,reach,17,ink,700,'middle',halo);
      if(delta)art+=txt(tx,cy+29,'Çıkış aksından',15,muted,500,'middle',halo)+txt(tx,cy+50,delta,16,muted,600,'middle',halo)
     }
    }
    art+=note?'</g></g>':'</g>';
   }else{
    const pos=p=>'Sol '+m(p.x-box.x)+'   Alt '+m(box.v-p.y);
    art+=rect(135,86,440,36,'url(#'+h+')',paint,1.7)+circle(135,104,5,paint,2,'white')+circle(575,104,5,paint,2,'white');
    art+=seg(135,57,135,86,gray)+seg(575,57,575,86,gray)+seg(135,64,575,64,edge,1.4)+tick(135,64)+tick(575,64);
    art+=txt(355,69,'Boy '+m(r.len)+'   ·   '+(rvDirections[r.side]||'Kontrol'),17,ink,700,'middle',halo);
    art+=call(121,109,'Başlangıç','end',16,paint,700)+call(591,109,'Bitiş','start',16,paint,700)+call(25,148,pos(r.p),'start',16,ink,700)+call(712,148,pos(r.end),'end',16,ink,700);
    art+=txt(355,109,'En  '+m(r.en),17,ink,700,'middle',halo);
    if(hits.length===1)art+=call(355,148,(partial?'Kısmi ağız  ':'Ağız  ')+m(hit.lo)+' – '+m(hit.hi),'middle',15,teal,700);
    if(hits.length>1)art+=call(355,148,'Beton içinde '+m(inside),'middle',16,teal,700)
   }
   const warn=r.warn.slice();
   const actual=normal&&rvTurnDepth(r,poly);
   if(actual)warn.unshift(actual.code+' · '+({top:'Üst',bottom:'Alt',left:'Sol',right:'Sağ'})[actual.dir]+' kenardan · Kanalın yakın kenarı '+rvExactCm(actual.near)+' / merkez '+rvExactCm(actual.center));
   if(r.network?.editedLine)for(const w of r.network.wallOffsets)warn.unshift(rvFaceNames[w.dir]+' duvar · net '+m(w.gap));
   if(r.network?.bath){
    if(r.network.bend!=null)warn.unshift('Dönüş aksı '+m(r.network.bend)+' içeride · kol eni '+m(r.network.bendWidth??r.network.branchEn));
    if(r.network.flat&&!r.network.legs.length)warn.unshift('Düz kanal · Baştan sona '+m(r.en));
    warn.unshift(r.bath.mode==='pair'?'Yan yana · net '+m(r.bath.gap):'Tek beton ağzı')
   }
   if(peer){
    const span=chains.find(q=>q.e===hit.e).spans.find(([a,b])=>a<=hit.lo&&b>=hit.hi);
    const gap=Math.abs(hit.mid-peer.hit.mid);
    const count=items.filter(q=>q.hits.some(h=>h.e===hit.e&&h.lo>=span[0]&&h.hi<=span[1])).length;
    warn.unshift(count>2?count+' kol · ortak ağız '+m(span[1]-span[0]):peer.r.code+' ile ortak ağız '+m(span[1]-span[0])+'  ·  Aks farkı '+m(gap))
   }
   if(hit&&!normal){
    if(hits.length<2&&inside<r.len-.001)warn.unshift('Beton içinde '+m(inside));
    if(hits.length>1)warn.unshift(hits.slice().reverse().map(h=>h.label+' '+h.e.origin+' '+m(h.lo)+' – '+m(h.hi)).join('  /  '));
    if(partial)warn.unshift('Kısmi ağız · kenar boyunca '+m(hit.hi-hit.lo))
   }
   art+=call(19,dh-19,depth,'start',15,r.depth?teal:rust,600);
   const notes=wrap(warn.join('  ·  '),532,15);
   if(notes.length>1)art+=fit(179,dh-31,notes[0],535,14,rust)+fit(179,dh-13,notes.slice(1).join(' '),535,14,rust);
   else art+=fit(179,dh-19,warn.join('  ·  ')||'Gider yerini ürün üzerinden doğrulayın.',535,15,warn.length?rust:muted);
   art+=seg(16,dh-1,721,dh-1,faint)+'</g>'
  }
  art+=call(923,1022,'Ölçeksiz detay  ·  Döküm öncesi gider, hatıl ve donatı geçişlerini doğrulayın.','start',15,muted,600);
  }
  pages.push({title:'Tesisat boşluk planı · Zemin kat'+(groups.length>1?' · '+edgeTitle+'   '+(page+1)+' / '+groups.length:''),art,rv:true})
 }
}
rvPages();
  const project=name||'Adsız proje';
  if(onlyReserves&&pages.some(q=>q.rv))pages.splice(0,pages.findIndex(q=>q.rv));
  const panNotes=(model.reservations||[]).filter(r=>r.pan&&!r.fixed&&(!r.skip||r.wcBack)).map(r=>r.code+' '+rvPanText(r)).join('    /    ');
  const firstReserve=pages.findIndex(q=>q.rv);
  const body=pages.map(({title,art,rv},i)=>{
    const code=rv?'TB–'+id(i+1-firstReserve):'ZB–'+id(i+1);
    const f=Math.max(10,Math.min(22,22*720/Math.max(1,width(project,22,true))));
    const fit=width(project,f,true)>720?'textLength="720" lengthAdjust="spacingAndGlyphs"':'';
    return `<section class="ws-page"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1680 1188" role="img" aria-label="${safe(title)}">
      ${rect(0,0,1680,1188,'white')+seg(40,39,1640,39,teal,4)+txt(40,87,title,29,ink,700,'start',width(title,29,true)>690?'textLength="690" lengthAdjust="spacingAndGlyphs"':'')+txt(1480,86,project,f,ink,700,'end',fit)+
      txt(1640,87,code,24,teal,700,'end')+art+
      seg(40,1061,1640,1061,teal,2)+txt(40,1093,rv&&panNotes&&width(panNotes,16,true)<1180?panNotes:rv?(art.includes('data-tape-origin')?'0 cm   Metrenin başlangıç köşesi      /      Taralı yerler tesisat için ayrılan boşluklardır.':art.includes('data-coordinate-origin')?'Ölçüler ana betonun sol ve alt kenarlarından      /      Ölçüler cm':'Düşey kenarları alttan yukarı, yatay kenarları soldan sağa ölçün.    /    Ölçüler cm'):'Ölçüler ana betonun sol ve alt kenarlarından      Kot   beton üstü ±0 mm, yukarı (+) ve aşağı (−)',16,ink,700)+
      txt(40,1125,rv&&model.previousLevels?'Eski bölgesel kot kaydı bu paftada gösterilmiyor. Önceki paftayı kontrol edin. Brüt beton değişmez.':rv?'Kanal kenarı ve gider merkezi küsuratlı olabilir. Diğer ölçüler tam cm’ye yuvarlanmıştır. Tarama öneridir. Brüt beton değişmez. Kesin ölçüyü projede doğrulayın.':title.startsWith('Tesisat noktaları')?'Kot referansı borunun ekseni, tabanı veya üstüdür. Tüm ölçüler mm. “—” girilmemiş değeri gösterir.':'Ölçü birimi mm. Yazılı ölçüleri esas alın. “—” girilmemiş değeri gösterir.',14,model.previousLevels&&rv?rust:muted)+
      txt(1640,1093,'Taslak · İmalat ve uygulama için onaysız',18,rust,700,'end')+
      txt(1640,1125,'Plan Studio     /     A3     /     '+id(i+1)+' / '+id(pages.length),15,ink,700,'end')}
    </svg></section>`;
  }).join('');
  return `<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>${safe(project)} · Su basmanı ve tesisat planı</title>
    <style>@page{size:A3 landscape;margin:0}html,body{margin:0;padding:0;background:#dbe4e7}
    .ws-page{margin:18px auto;width:min(100%,420mm);background:white;box-shadow:0 1px 8px #0e29382a}
    .ws-page svg{display:block;width:100%;font-family:Arial,sans-serif;font-variant-numeric:tabular-nums}.ws-page text{white-space:pre}
    @media print{html,body{background:white;-webkit-print-color-adjust:exact;print-color-adjust:exact}
    .ws-page{width:420mm;height:296.8mm;margin:0;box-shadow:none;break-inside:avoid;page-break-inside:avoid}
    .ws-page+.ws-page{break-before:page;page-break-before:always}.ws-page svg{height:100%}}</style></head><body>${body}</body></html>`;
}


// Entrance properties are part of the existing foundation draft and history.
const A=FoundationAccess,E=EntryShape,entrancePanel=$('fdEntrances').closest('section');
entrancePanel.id='fdEntrySection';
entrancePanel.querySelector('p').remove();
$('fdSuggest').insertAdjacentHTML('beforebegin',`
 <div id="fdNewGap"><label>Veranda geçişi<select id="fdGap"></select></label>
 <button class="fd-primary" id="fdFromGap">Veranda girişi ekle</button></div>`);
$('fdSuggest').classList.remove('fd-primary');
const more=document.createElement('details');
more.id='fdMore';more.innerHTML='<summary>Giriş ekle</summary>';
$('fdNewGap').before(more);
more.append($('fdNewGap'),$('fdSuggest'),$('fdSuggest').nextElementSibling,$('fdSuggestions'));
const fields=$('fdEntranceFields');
fields.insertAdjacentHTML('afterbegin',`<label>Girişi hizala<select id="fdLink"></select></label>
 <div id="fdLinkInfo"></div><button id="fdAlign" type="button">Geçişe yeniden ortala</button>
 <div class="fd-row"><label id="fdCenterBox">Merkez · cm<input id="fdCenter" type="number" step="any" min="0"></label>
 <label>Biçim<select id="fdShape"><option value="straight">Düz</option><option value="wrap">Üç yana</option><option value="flat">Sahanlık</option></select></label></div>`);
$('fdStairInfo').insertAdjacentHTML('beforebegin',`
 <div class="fd-row" id="fdOver"><label>Sola taşma · cm<input type="number" id="fdLeft" min="0" max="500" step="any"></label><label>Sağa taşma · cm<input type="number" id="fdRight" min="0" max="500" step="any"></label></div>
 <label id="fdEndBox">Yan basamak ucu<select id="fdEnd"><option value="long">Uzat</option><option value="level">Sahanlıkla hizala</option><option value="short">Geri çek</option></select></label>
 <details id="fdDatum"><summary>Dış zemin kotu</summary><label>Beton altından · cm<input id="fdOutside" type="number" min="0" step="any"></label></details>
 <div id="fdSection"></div>`);
$('fdSize').insertAdjacentHTML('afterend','<label id="fdFollowBox"><input type="checkbox" id="fdFollow"> Sınır duvar ve direkleri izlesin</label>');
$('fdLanding').insertAdjacentHTML('afterend','<button id="fdZoom" hidden>Giriş detayı</button>');
$('fdPrompt').parentElement.insertAdjacentHTML('beforebegin','<div id="fdChain" hidden></div>');
let options=[];
const hasLink=(a,b)=>A.equal(a?.follow,b?.follow)&&(a.follow.kind!=='center'||a.edge===b.edge);
function focusEntrance(){
 const l=current();
 if(!l||!closed||check())return;
 const r=E.facing(draft,l.edge),pp=E.parts(draft,l).flatMap(p=>p.poly);
 pp.push(r.a,r.b,r.pt(0,-150),r.pt(r.len,-150));
 const z=extents(pp);
 view.scale=Math.max(.04,Math.min(6,(width-(width<650?68:155))/(z.r-z.l+40),(height-(height<400?92:160))/(z.b-z.t+40)));
 view.x=width/2-view.scale*(z.l+z.r)/2;view.y=height/2-view.scale*(z.t+z.b)/2;
 paint();
}
function reveal(){
 const side=entrancePanel.parentElement;side.scrollTop+=entrancePanel.getBoundingClientRect().top-side.getBoundingClientRect().top;
}
function advanced(l){
 if(!l.shape)Object.assign(l,{shape:'straight',left:40,right:40,endStyle:'long',outside:0});
 return l;
}
function startGap(){
 const target=options[+$('fdGap').value];
 if(!target||target.follow.kind!=='gap')return;
 const existing=draft.landings.find(l=>hasLink(l,target));
 if(existing){selectedLanding=existing.id;mode='edit';refresh();focusEntrance();reveal();return}
 const ok=mutate(()=>{
  const r=E.facing(draft,target.edge),w=Math.min(320,r.len);
  const l=advanced({id:'entry-'+crypto.randomUUID(),width:w,depth:50,tread:40,risers:Math.max(1,Math.min(40,Math.round(draft.height/15)))});
  l.shape='wrap';A.assign(draft,l,target);draft.landings.push(l);selectedLanding=l.id;
  if(A.rectangle(draft)&&!draft.fixedBorder)draft.autoBorder=true;
 });
 if(ok){mode='edit';refresh();focusEntrance();reveal()}
}
$('fdFromGap').onclick=startGap;
$('fdZoom').onclick=focusEntrance;
$('fdFollow').onchange=()=>mutate(()=>{if($('fdFollow').checked)draft.autoBorder=true;else{delete draft.autoBorder;delete draft.facePads;draft.fixedBorder=true}if(draft.autoBorder)delete draft.fixedBorder});
function describe(l){
 const host=$('fdChain');
 if(!l||mode==='water'||!l.shape){host.hidden=true;return}
 const g=E.geometry(draft,l),{upper,lower}=g.dims;
 host.hidden=false;
 const row=(q,title)=>{
  let s='<b>'+title+'</b><span>Sol '+fmt(q.left)+'</span><span>Ön '+fmt(q.front)+'</span><span>Sağ '+fmt(q.right)+'</span>';
  for(const k of ['left','right'])if(q.rear[k]!==null)s+='<span>'+(k==='left'?'Sol':'Sağ')+' dönüş '+fmt(q.returns[k])+' · Arkaya '+fmt(q.rear[k])+'</span>';
  return '<div>'+s+'</div>'
 };
 host.innerHTML=row(upper,'Sahanlık')+(g.count?row(lower,'Alt basamak'):'')+'<small>cm</small>';
 const t=D.totals(draft),vol=t.volume;

 const rise=(draft.height-(l.outside||0))/(g.N||1);
 $('fdStairInfo').textContent=(g.N?g.N+' rıht × '+fmt(rise)+' cm · '+g.count+' ara basamak':'Eş kot · Ara basamak yok')+' · Dıştan '+fmt(g.x1-g.x0)+' × '+fmt(g.reach)+' cm'+(g.maxL||g.maxR?' · Köşe dolgusu dahil':'');
 const X=74,sx=162/g.reach,Y=25,dy=48/draft.height;
 const steps=g.sections.map((q,i)=>'H'+(X+q.d*sx)+'V'+(Y+dy*(draft.height-(g.sections[i+1]?.z??(l.outside||0))))).join('');
 $('fdSection').innerHTML='<svg viewBox="0 0 260 89" aria-label="Giriş ön kesiti" role="img"><path d="M6 73V25H74'+steps+'V73Z" fill="#94bde755" stroke="#377cb0" stroke-width="1.4"/><path d="M6 73V25H74V73Z" fill="#9ccabd" stroke="#317566"/><path d="M5 73H253" stroke="#69889a"/><g font-size="11" fill="currentColor"><text x="5" y="15">+'+fmt(draft.height)+'</text><text x="78" y="15">'+fmt(l.depth)+' cm</text><text x="5" y="86">Kesit · cm</text><text x="250" y="86" text-anchor="end">Dış kot +'+fmt(l.outside||0)+'</text></g></svg><strong>Toplam beton · '+vol.toLocaleString('tr-TR',{minimumFractionDigits:3,maximumFractionDigits:3})+' m³</strong>';
}
function showEntry(valid,l){
 const ok=valid&&draft&&closed&&mode!=='water';
 $('fdFollowBox').hidden=!ok||!A.rectangle(draft);
 $('fdFollow').checked=!!draft?.autoBorder;
 $('fdZoom').hidden=!ok||!l;
 $('fdChain').hidden=true;
 options=ok?A.options(draft):[];
 more.open=!l||mode==='landing'||showSuggestions;
 more.querySelector('summary').textContent=l?'Başka giriş ekle':'Giriş ekle';
 const gap=$('fdGap'),old=gap.value;
 gap.replaceChildren();options.forEach((t,i)=>{if(t.follow.kind==='gap')gap.add(new Option(t.label,i))});
 if([...gap.options].some(v=>v.value===old))gap.value=old;
 $('fdNewGap').hidden=!gap.options.length;
 const target=()=>options[+gap.value];
 gap.onchange=()=>$('fdFromGap').textContent=draft?.landings.some(s=>hasLink(s,target()))?'Girişi seç':'Veranda girişi ekle';gap.onchange();
 if(!ok||!l)return;
 const r=E.facing(draft,l.edge),g=l.shape&&E.geometry(draft,l),sel=$('fdLink');
 sel.replaceChildren(new Option('Elle · Serbest','free'),new Option('Beton kenarının ortası','center'));
 options.forEach((v,i)=>sel.add(new Option(v.label,i)));
 const t=options.find(v=>hasLink(v,l));
 if(l.orphan)sel.add(new Option('Kopuk bağlantı · Yeniden seçin','lost'));
 sel.value=l.orphan?'lost':l.follow?.kind==='center'?'center':t?String(options.indexOf(t)):'free';
 $('fdOffset').parentElement.hidden=!!g;$('fdCenterBox').hidden=!g;
 $('fdEdge').parentElement.hidden=!!l.follow;
 $('fdCenterBox').firstChild.textContent=(Math.abs(r.u.x)>=Math.abs(r.u.y)?'Soldan':'Üstten')+' merkez · cm';
 $('fdCenter').value=+r.center(l).toFixed(4);$('fdCenter').max=r.len;
 $('fdShape').value=l.shape||'straight';$('fdRisers').disabled=l.shape==='flat';
 $('fdTread').disabled=l.risers===1||l.shape==='flat'||g&&g.N===0;
 $('fdLeft').value=l.left??40;$('fdRight').value=l.right??40;
 $('fdOutside').value=l.outside??0;$('fdOutside').max=draft.height;$('fdDatum').hidden=!g;
 $('fdOver').hidden=l.shape!=='wrap'||!g.count;
 $('fdEnd').value=l.endStyle||'long';$('fdEndBox').hidden=$('fdOver').hidden||!(g.maxL||g.maxR);
 $('fdMergeLanding').hidden=$('fdMergeLanding').nextElementSibling.hidden=!!l.shape;
 $('fdSection').hidden=!g;
 const info=$('fdLinkInfo');
 const shift=l.follow?.shift||0;
 const notice=A.caution(l,t);
 info.classList.toggle('error',!!notice);
 info.textContent=l.orphan?'Bağlantı değişti. Son konum korundu. Yeni bir geçiş seçin.':(t?.clear?'Net '+fmt(t.net)+' cm · Flanş arası '+fmt(t.clear)+' cm. ':'')+(l.follow?(shift?'Merkezden '+(shift>0?'+':'')+fmt(shift)+' cm. ':'Merkeze bağlı. '):'')+notice;
 info.hidden=!info.textContent;
 $('fdAlign').hidden=!l.follow||!shift||l.orphan;
 describe(l);
}
$('fdAlign').onclick=()=>{const l=current();if(l?.follow&&mutate(()=>{l.follow.shift=0;A.track(draft)}))focusEntrance()};
function setAxis(l,x){
 const r=E.facing(draft,l.edge);
 if(l.follow)l.follow.shift=+(l.follow.shift+x-r.center(l)).toFixed(6);
 r.set(l,x);
}
$('fdLink').onchange=e=>{
 const v=e.target.value,l=current();if(!l||v==='lost')return;
 if(mutate(()=>{
  if(v==='free'){A.assign(draft,l,null);return}
  const t=v==='center'?{edge:l.edge,axis:D.frame(draft,l.edge).len/2,follow:{kind:'center'}}:options[+v];
  if(draft.landings.some(other=>other!==l&&hasLink(other,t)))throw Error('Bu geçişe bağlı bir giriş zaten var.');
  A.assign(draft,advanced(l),t);
  if(t.follow.kind==='gap'&&A.rectangle(draft)&&!draft.fixedBorder)draft.autoBorder=true;
 }))focusEntrance()
};
for(const [id,k] of [['Shape','shape'],['Left','left'],['Right','right'],['End','endStyle'],['Outside','outside'],['Center','center']]){
 $('fd'+id).onchange=e=>{
  const l=current();if(!l)return;
  const v=['shape','endStyle'].includes(k)?e.target.value:e.target.valueAsNumber;
  mutate(()=>{advanced(l);if(k==='center')setAxis(l,v);else l[k]=v})
 }
}
function entryGeometry(l,key,value){
 const r=E.facing(draft,l.edge),cx=r.center(l);
 l[key]=value;
 if(l.shape&&key==='width')r.set(l,cx);
 if(l.shape&&key==='edge'){const next=E.facing(draft,value);next.set(l,next.len/2)}
}
function slide(e,p){
 const l=current(),r=E.facing(draft,l.edge);
 const dx=r.x(p)-drag.last;
 if(!drag.changed&&Math.abs(dx)*view.scale<2)return;
 const saved=copy(l);advanced(l);
 const axis=Math.max(0,Math.min(r.len,drag.axis+dx)),wrap=l.shape==='wrap';
 const g=E.geometry(draft,l),snap=e.altKey?null:CornerEntry.snapAxis(axis,r.len,l.width,g.count,wrap?l.left:0,wrap?l.right:0,Math.min(2.5,4/view.scale));
 try{
  setAxis(l,snap?.axis??axis);D.validate(draft);
  mouse=p;drag.changed=true;describe(l);
  $('fdCenter').value=+r.center(l).toFixed(3);
  $('fdPrompt').textContent=snap?'Köşeye hizalı · Alt ile serbest':l.follow?'Bağlantı korunuyor · Merkez farkı '+fmt(l.follow.shift)+' cm':'Giriş merkezi '+fmt(r.center(l))+' cm';
  paint();
 }catch(err){draft.landings[draft.landings.indexOf(l)]=saved;message(err.message,true)}
}
function paintSite(){
 if(mode==='water')return;
 ctx.save();
 for(const r of window.VerandaArea?.model().active||[]){
  path(r.poly||[{x:r.x0,y:r.y0},{x:r.x1,y:r.y0},{x:r.x1,y:r.y1},{x:r.x0,y:r.y1}]);
  ctx.fillStyle='#dcaa5b24';ctx.fill();
  if(r.depth*view.scale>28)label('Veranda · '+fmt(r.area)+' m²',r,document.body.classList.contains('at-light')?'#815720':'#fae2ac');
 }
 for(const line of A.walls()){path(line,false);ctx.strokeStyle='#c7893d';ctx.lineWidth=Math.max(2,view.scale*8);ctx.stroke()}
 ctx.restore();
}
function paintEntry(l,i){
 const focus=l.id===selectedLanding&&mode!=='water',g=l.shape?E.geometry(draft,l):null;
 const r=g?.r||E.facing(draft,l.edge),v=view.scale;
 const tint=document.body.classList.contains('at-light')?'#135c99':'#a8dbff';
 const parts=g?.parts||E.parts(draft,l);
 ctx.save();
 if(focus){
  for(const q of [...parts].reverse()){
   path(q.poly);ctx.fillStyle=q===parts[0]?'#6dabe28c':'#9ac7f459';ctx.fill();ctx.strokeStyle=tint;ctx.lineWidth=1.6;ctx.stroke()
  }
 }
 const mid=g?g.cutX:r.center(l),u=r.u,n=r.n;
 const name='G'+(i+1)+' · +'+fmt(draft.height);
 if(l.depth*v>16&&l.width*v>56&&rails().every(p=>PostLayout.len(p,r.pt(mid,l.depth/2))*v>28))label(name,r.pt(mid,l.depth/2),tint);
 if(!focus||!g){ctx.restore();return}
 const shade=document.body.classList.contains('at-light')?'#006f5d':'#a5e7cf';
 const textAt=(x,y,str,c,rot=false)=>{
  const p=at(r.pt(x,y));ctx.save();ctx.translate(p.x,p.y);
  let a=Math.atan2(u.y,u.x)+(rot?Math.PI/2:0);if(a>Math.PI/2-.001)a-=Math.PI;
  ctx.rotate(a);ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='600 12px Segoe UI, sans-serif';
  ctx.fillStyle=document.body.classList.contains('at-light')?'#f7fbfd':'#172633';ctx.fillRect(-ctx.measureText(str).width/2-2,-7,ctx.measureText(str).width+4,14);
  ctx.fillStyle=c;ctx.fillText(str,0,0);ctx.restore();
 };
 const line=(x,y,a,b,c)=>{path([r.pt(x,y),r.pt(a,b)],false);ctx.strokeStyle=c;ctx.lineWidth=1;ctx.stroke()};
 const q=g.sections.at(-1),h=q.d+22/v;
 for(const [a,b,c] of [[0,q.a,shade],[q.a,q.b,tint],[q.b,r.len,shade]]){
  if(b-a<.001)continue;
  line(a,h,b,h,c);
  for(const x of [a,b]){line(x,h-4/v,x,h+4/v,c);line(x-3/v,h+3/v,x+3/v,h-3/v,c)}
  const str=fmt(b-a)+' cm';
  if((b-a)*v>=str.length*6.6+5)textAt((a+b)/2,h+12/v,str,c);
  else if((b-a)*v>15)textAt((a+b)/2,h-11/v,str,c);
 }
 const d=g.dims;
 for(const [k,s,x] of [['left',-1,0],['right',1,r.len]]){
  const w=d.shoulders[k];
  if(w>0&&!q[k+'Turn']&&w*v>=23&&l.depth*v>=20)textAt(k==='left'?q.a+w/2:q.b-w/2,l.depth/2,fmt(w),tint);
  const extent=Math.max(...g.sections.map(o=>o[k]));
  if(!extent)continue;
  const X=x+s*(q.d+19/v),limit=k==='left'?r.backL:r.backR;
  line(X,0,X,-limit,shade);
  for(const y of [0,-extent,-limit])line(X-4/v,y,X+4/v,y,shade);
  if(extent*v>65)textAt(X,-extent/2,fmt(extent)+' cm',tint,true);
  if((limit-extent)*v>72)textAt(X,-extent- Math.min(55/v,(limit-extent)/2),fmt(limit-extent)+' cm',shade,true);
  if(g.count&&l.depth*v>16&&d.upper.returns[k]*v>61)textAt(x+s*l.depth/2,-d.upper.returns[k]/2,fmt(d.upper.returns[k])+' cm',tint,true);
 }
 ctx.restore();
}
 function rebuildReference(){reference=FoundationReference.build({nodes:G.nodes,segs:G.segs,prefab:isPref()?pfAnaliz():null,postRect:pfKoseRect});doorList=FoundationEntrances.doors(G.nodes,G.segs,G.elemanlar,G.rooms);}
 // Slide intermediate posts on their own beam. Draft edits are only written in fdApply.
let moves=[],inPreview=false;
function withMoves(fn){
 if(!moves.length||inPreview)return fn();
 const saved=new Map();
 inPreview=true;
 try{
  for(const {i,j,p} of moves){
   const row=PostLayout.rows()[i];if(!row||j>=row.count)continue;
   if(!saved.has(row))saved.set(row,row.postPoints);
   const pts=PostLayout.positions(row);pts[j]={...p};row.postPoints=pts;
  }
  return fn()
 }finally{
  for(const [row,pts] of saved)if(pts)row.postPoints=pts;else delete row.postPoints;
  inPreview=false;
 }
}
function rails(){
 const rows=PostLayout.rows();
 return PostLayout.list().filter(p=>p.j>0&&p.j<rows[p.i].count-1&&rows[p.i].beam&&!PostLayout.broken(rows[p.i]));
}
function handlePost(p){
 const target=withMoves(()=>rails().find(t=>PostLayout.len(t,p)*view.scale<=Math.max(10,t.side*view.scale*.65)));
 if(!target)return false;
 const track=withMoves(()=>PostLayout.track(target));
 if(!track)return false;
 drag={post:target,before:snapshot(),start:p,track};
 return true;
}
function dragPost(p){
 const t=drag.post,{a,b,L}=drag.track;
 if(PostLayout.len(p,drag.start)*view.scale<2&&!drag.changed)return;
 const v={x:t.x+p.x-drag.start.x,y:t.y+p.y-drag.start.y};
 const dist=Math.max(t.foot+.01,Math.min(L-t.foot-.01,PostLayout.along(v,a,b).u));
 const q=PostLayout.at(a,b,dist/L),backup=copy(moves),was=copy(draft);
 moves=moves.filter(m=>m.i!==t.i||m.j!==t.j);
 moves.push({i:t.i,j:t.j,p:{x:+q.x.toFixed(4),y:+q.y.toFixed(4)}});
 try{
  withMoves(()=>{PostLayout.check();A.track(draft);D.validate(draft)});
  mouse=q;drag.changed=true;
  refresh();$('fdPrompt').textContent=t.code+' · Sol / üst aks '+fmt(dist)+' cm · Sağ / alt aks '+fmt(L-dist)+' cm · Uygula ile kaydet';
 }catch(e){draft=was;moves=backup;message(e.message,true)}
}
function drawGrips(){
 if(!closed||mode!=='edit'||!draft)return;
 for(const p of rails()){
  const a=at(p);
  ctx.save();ctx.strokeStyle='#007c68';ctx.fillStyle='#007c68';ctx.lineWidth=1.5;
  ctx.setLineDash([3,2]);ctx.beginPath();ctx.arc(a.x,a.y,Math.max(10,p.foot/2*view.scale+3),0,Math.PI*2);ctx.stroke();
  ctx.fillRect(a.x-3.5,a.y-3.5,7,7);ctx.restore();
 }
}
function commitMoves(){
 for(const {i,j,p} of moves){
  const target=PostLayout.list().find(t=>t.i===i&&t.j===j);
  if(!target)throw Error('Direk değişti. Su basmanını tekrar açın.');
  PostLayout.update(target,p,target.side*10,target.top)
 }
 if(moves.length)PostLayout.check();
}
 function snapshot(){return copy({draft,closed,moves,selectedLanding,rvMoves});}
 function remember(){history.push(snapshot());if(history.length>60)history.shift();future=[];}
 function restore(s){const sw=swActive();if(sw)swReset();rvMoves=copy(s.rvMoves||[]);rvReset();moves=copy(s.moves||[]);draft=copy(s.draft);closed=s.closed;selected=-1;selectedLanding=s.selectedLanding||null;mode=closed?(mode==='water'?'water':'edit'):'draw';refresh();if(!sw)fit();}
 function undo(){if(!history.length)return;future.push(snapshot());restore(history.pop());}
 function redo(){if(!future.length)return;history.push(snapshot());restore(future.pop());}
 function message(t,bad=false){$('fdValidation').textContent=t;$('fdValidation').classList.toggle('error',bad);if(bad)fdNotice(t);}
 function check(){if(!draft)return null;try{if(!closed)throw Error('Sınırı ilk köşeye tıklayarak veya Enter ile kapatın.');D.validate(draft);return null;}catch(e){return e.message;}}
 function mutate(fn){const before=snapshot();try{withMoves(()=>{fn();if(draft&&closed&&JSON.stringify(before.draft?.outline)!==JSON.stringify(draft.outline))A.track(draft)});if(closed&&draft)D.validate(draft);history.push(before);future=[];refresh();return true;}catch(e){rvMoves=before.rvMoves;draft=before.draft;closed=before.closed;selectedLanding=before.selectedLanding;refresh();message(e.message,true);return false;}}
 function current(){return draft?.landings.find(l=>l.id===selectedLanding);}
 function refresh(){return withMoves(refreshScene)}
 function refreshScene(){
  const valid=!check(),l=current();if(draft){$('fdHeight').value=draft.height;$('fdMargin').value=draft.margin||0;}$('fdApply').disabled=!!draft&&!valid;$('fd3D').disabled=!!draft&&!valid;
  $('fdUndo').disabled=!history.length;$('fdRedo').disabled=!future.length;$('fdDrawFields').hidden=mode!=='draw';$('fdEntranceFields').hidden=!l;
  $('fdLanding').disabled=!draft||!closed;$('fdInsert').disabled=!draft||!closed;$('fdDeletePoint').disabled=selected<0;$('fdRemove').disabled=!draft;
  for(const [id,m]of [['fdDraw','draw'],['fdEdit','edit'],['fdLanding','landing'],['fdInsert','insert']])$(id).classList.toggle('active',mode===m);
  const ref=extents(draft?.outline||[]);
  $('fdPoints').replaceChildren();
  if(draft?.outline.length)$('fdPoints').innerHTML='<p>Betonun sol ve üst kenarından · cm</p>';
  (draft?.outline||[]).forEach((p,i)=>{
   const row=document.createElement('div');row.className='fd-point';
   row.innerHTML='<button type="button">'+(i+1)+'</button><label>Soldan<input type="number" step="any"></label><label>Üstten<input type="number" step="any"></label>';
   row.querySelector('button').onclick=()=>{selected=i;mode='edit';paint()};
   row.querySelectorAll('input').forEach((el,j)=>{
    const side=j?'y':'x',base=j?ref.t:ref.l;
    el.value=rvRound(p[side]-base);
    el.onchange=()=>{if(!Number.isFinite(el.valueAsNumber)){el.value=rvRound(p[side]-base);return}mutate(()=>p[side]=base+el.valueAsNumber)}
   });$('fdPoints').append(row)
  });
  refreshConcrete(valid);
  showEntry(valid,l);
  const entrances=$('fdEntrances');entrances.replaceChildren();entrances.add(new Option(draft?.landings.length?'Giriş seçin':'Henüz giriş yok',''));draft?.landings.forEach((v,i)=>{const labels=D.doorIds(v).map(id=>doorList.find(d=>d.id===id)?.label||'Kapı');entrances.add(new Option((labels.length>1?'Ortak giriş ':'Giriş ')+(i+1)+(labels.length?' · '+labels.join(' + '):'')+' · Kenar '+(v.edge+1),v.id));});entrances.value=l?.id||'';
  const edge=$('fdEdge');edge.replaceChildren();if(draft&&closed)draft.outline.forEach((p,i)=>edge.add(new Option('Kenar '+(i+1)+' · '+fmt(D.frame(draft,i).len)+' cm',i)));
  if(l){edge.value=l.edge;for(const [id,k]of [['Offset','offset'],['Width','width'],['Depth','depth'],['Risers','risers'],['Tread','tread']])$('fd'+id).value=k==='risers'&&l.shape==='flat'?1:l[k];if(!l.shape)$('fdStairInfo').textContent=l.risers+' rıht × '+fmt(draft.height/l.risers)+' cm · '+(l.risers-1)+' basamak + sahanlık. Üst kot +'+fmt(draft.height)+' cm.';}
  renderSuggestions();const err=check();message(err||'Önizleme · Uygula ile projeye kaydedilir.',!!err);let summary='Beton yok · Yapı başlangıcı ±0,00 m.';
  if(draft&&valid){const t=D.totals(draft);summary=fmt(t.area)+' m² beton · '+fmt(t.landingArea)+' m² ilave sahanlık\n'+fmt(t.volume)+' m³ beton · tesisat düşülmedi\nAlt ±0,00 m → Üst +'+fmt(draft.height/100)+' m\nDuvar üstü +'+fmt((draft.height+(+G.opt.h||250))/100)+' m';}
  $('fdTotals').textContent=summary;
  const bad=draft&&valid?D.unsupported(draft,G.nodes,G.segs):[];$('fdSupport').textContent=bad.length?bad.length+' duvar / veranda hattının bir kısmı beton dışında. Sınırı kontrol edin.':'';$('fdSupport').classList.toggle('error',!!bad.length);
  const notes=valid&&closed?A.warnings(draft,options):[];if(notes.length){$('fdSupport').textContent+=' '+notes.join(' ');$('fdSupport').classList.add('error')}
  $('fdPrompt').textContent=mode==='draw'?'Köşeleri seç · İlk köşe / Enter: kapat · Backspace: geri · Esc: seç':mode==='landing'?'Giriş için beton kenarına tıkla.':mode==='insert'?'Yeni köşeyi ekleyeceğin beton kenarına tıkla.':'Köşeyi sürükle veya sayısal düzenle · Sahanlığa tıkla: giriş ayarları';if(l&&mode==='edit')$('fdPrompt').textContent='Girişi veya yeşil ara direkleri sürükleyin · Alt ile serbest';if(mode==='water')$('fdPrompt').textContent=wpHint();paint();
 }
 function resize(){if(panel.hidden)return;panel.style.top=document.querySelector('.workspace-bar').getBoundingClientRect().bottom+'px';const r=cv.parentElement.getBoundingClientRect();width=r.width;height=r.height;const d=devicePixelRatio||1;cv.width=Math.round(width*d);cv.height=Math.round(height*d);ctx.setTransform(d,0,0,d,0,0);paint();}
 const at=p=>({x:p.x*view.scale+view.x,y:p.y*view.scale+view.y}),world=p=>({x:(p.x-view.x)/view.scale,y:(p.y-view.y)/view.scale});
 function fit(){const pts=[...G.nodes,...(draft?.plumbing?.points||[]),...posts,...(window.OutsideStair?.corners(G.building)||[]),...reference.corners,...(draft?.outline||[])];if(draft&&closed&&!check())pts.push(...D.parts(draft).flatMap(p=>p.poly));if(!pts.length)pts.push({x:0,y:0},{x:1000,y:800});const xs=pts.map(p=>p.x),ys=pts.map(p=>p.y),minX=Math.min(...xs)-70,maxX=Math.max(...xs)+70,minY=Math.min(...ys)-70,maxY=Math.max(...ys)+70;view.scale=Math.min(Math.max(100,width-(rvActive()?28:closed?(width<650?36:226):0))/(maxX-minX),Math.max(90,height-(rvActive()?16:closed?(height<400?50:158):0))/(maxY-minY));view.x=width/2-(minX+maxX)/2*view.scale;view.y=height/2-(minY+maxY)/2*view.scale;paint();}
 function path(poly,close=true){ctx.beginPath();poly.map(at).forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));if(close)ctx.closePath();}
 function label(text,p,color=(document.body.classList.contains('at-light')?'#2f4c5c':'#cbd6df')){const s=at(p);ctx.font='12px Segoe UI';ctx.textAlign='center';ctx.fillStyle=(document.body.classList.contains('at-light')?'#ffffffee':'#16222de8');ctx.fillRect(s.x-ctx.measureText(text).width/2-4,s.y-12,ctx.measureText(text).width+8,17);ctx.fillStyle=color;ctx.fillText(text,s.x,s.y);}
 function paint(){return withMoves(drawScene)}
 function drawScene(){if(panel.hidden||!width)return;if(!rvActive()||rvNext||!serviceModel) $("rvInline").hidden=true;ctx.clearRect(0,0,width,height);ctx.fillStyle=(document.body.classList.contains('at-light')?'#f9fbfc':'#101923');ctx.fillRect(0,0,width,height);ctx.lineWidth=1;ctx.strokeStyle=(document.body.classList.contains('at-light')?'#e3ebee':'#20303e');const step=(view.scale<.3?100:50)*view.scale;for(let x=view.x%step;x<width;x+=step){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,height);ctx.stroke();}for(let y=view.y%step;y<height;y+=step){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(width,y);ctx.stroke();}
  if(draft&&closed&&!check()){const solid=D.solid(draft);ctx.beginPath();for(const p of solid.patches){p.poly.map(at).forEach((q,i)=>i?ctx.lineTo(q.x,q.y):ctx.moveTo(q.x,q.y));ctx.closePath();}ctx.fillStyle=(document.body.classList.contains('at-light')?'#9fbfbc44':'#81949360');ctx.fill();for(const side of solid.sides){path([side.a,side.b],false);ctx.strokeStyle=(document.body.classList.contains('at-light')?'#1b927d':'#7dbaaa');ctx.lineWidth=1;ctx.stroke();}}
  paintSite();
  // The same nominal panel faces and actual corner-post footprint supply both paint and snap.
  window.OutsideStair?.paint(ctx,G.building,at,document.body.classList.contains('at-light'));
  ctx.fillStyle=(document.body.classList.contains('at-light')?'#637d8d':'#9eafbf');for(const poly of reference.bodies){path(poly);ctx.fill();}
  for(const v of reference.verandas){path(v.poly);ctx.fillStyle='#c7aa7630';ctx.fill();ctx.strokeStyle=(document.body.classList.contains('at-light')?'#926224':'#c7aa76');ctx.lineWidth=1;ctx.setLineDash([6,5]);ctx.stroke();ctx.setLineDash([]);}
  for(const post of reference.posts){path(post.poly);ctx.fillStyle=(document.body.classList.contains('at-light')?'#c5d8e2':'#c8d8df');ctx.fill();ctx.strokeStyle='#526e80';ctx.lineWidth=1;ctx.stroke();}
  for(const j of reference.joints){ctx.strokeStyle='#334b5e';ctx.lineWidth=1;const p=at(j);if(j.kind==='H'||j.kind==='H3'&&j.ux!==undefined){const h=j.k/2,u={x:j.ux,y:j.uy},n={x:-j.uy,y:j.ux},local=(along,across)=>({x:j.x+u.x*along+n.x*across,y:j.y+u.y*along+n.y*across});for(const line of [[local(0,-h),local(0,h)],[local(-1.4,-h),local(1.4,-h)],[local(-1.4,h),local(1.4,h)]]){path(line,false);ctx.stroke();}}else{ctx.strokeRect(p.x-3,p.y-3,6,6);if(view.scale>.75){ctx.font='9px Segoe UI';ctx.textAlign='left';ctx.fillStyle='#bad1dd';ctx.fillText(j.kind==='H3'?'3':j.kind==='X'?'4':j.kind==='ozelB'?'B':j.kind,p.x+5,p.y-5);}}}

  for(const d of doorList){path([d.a,d.b],false);ctx.strokeStyle='#21343d';ctx.lineWidth=Math.max(3,d.thickness*view.scale);ctx.stroke();ctx.strokeStyle=d.exterior?(document.body.classList.contains('at-light')?'#a65900':'#edbf80'):'#718c9d';ctx.lineWidth=2;ctx.stroke();for(const p of [d.a,d.b]){const n={x:-d.u.y*d.thickness/2,y:d.u.x*d.thickness/2};path([{x:p.x+n.x,y:p.y+n.y},{x:p.x-n.x,y:p.y-n.y}],false);ctx.stroke();}if(d.exterior||d.uncertain){const q={x:d.p.x+d.n.x*(d.thickness/2+14/view.scale),y:d.p.y+d.n.y*(d.thickness/2+14/view.scale)};label(d.label,q,(document.body.classList.contains('at-light')?'#a65900':'#edbf80'));}}
  if(draft){let poly=draft.outline;if(closed){try{poly=D.boundary(draft);}catch{}path(draft.outline,true);ctx.setLineDash([4,5]);ctx.strokeStyle='#6b8492';ctx.lineWidth=1;ctx.stroke();ctx.setLineDash([]);}path(poly,closed);ctx.strokeStyle=(document.body.classList.contains('at-light')?'#006e57':'#8ad3b7');ctx.lineWidth=closed&&draft.landings.length?1:2;if(closed&&draft.landings.length)ctx.setLineDash([4,5]);ctx.stroke();ctx.setLineDash([]);draft.outline.forEach((p,i)=>{const a=at(p);ctx.fillStyle=i===selected?(document.body.classList.contains('at-light')?'#a34b00':'#ffd17c'):(document.body.classList.contains('at-light')?'#006e57':'#8ad3b7');ctx.fillRect(a.x-4,a.y-4,8,8);ctx.font='11px Segoe UI';ctx.textAlign='left';ctx.fillText(i+1,a.x+7,a.y-8);if(!closed&&i<poly.length-1){const q=poly[(i+1)%poly.length],v=poly[i];label(fmt(Math.hypot(q.x-v.x,q.y-v.y))+' cm',{x:(v.x+q.x)/2,y:(v.y+q.y)/2-9/view.scale});}});
   if(closed&&!check())draft.landings.forEach(paintEntry);
   if(mode==='draw'&&mouse&&poly.length){const a=poly.at(-1);path([a,mouse],false);ctx.setLineDash([6,5]);ctx.strokeStyle=(document.body.classList.contains('at-light')?'#a34b00':'#ffd17c');ctx.stroke();ctx.setLineDash([]);label(fmt(Math.hypot(mouse.x-a.x,mouse.y-a.y))+' cm',{x:(a.x+mouse.x)/2,y:(a.y+mouse.y)/2-10/view.scale},(document.body.classList.contains('at-light')?'#a34b00':'#ffd17c'));}
  }
  paintConcrete();drawGrips();if(!mouse)$('fdLive').textContent='';
  if(mouse&&mode==='water'){$("fdLive").textContent=waterReadout(mouse);}else if(mouse){const p=at(mouse);ctx.strokeStyle=mouse.snap?(document.body.classList.contains('at-light')?'#a34b00':'#ffd17c'):(document.body.classList.contains('at-light')?'#186856':'#7b96ac');ctx.lineWidth=1;ctx.strokeRect(p.x-5,p.y-5,10,10);$('fdLive').textContent=mouse.snap||'';}
 }
 function snap(raw,alt=false){return FoundationReference.snap(raw,{reference,scale:view.scale,anchor:mode==='draw'?draft?.outline.at(-1):null,ortho:$('fdOrtho').checked&&!alt,enabled:$('fdSnap').checked,points:(draft?.outline||[]).filter((n,i)=>i!==drag?.index)});}
 function edgeAt(p){if(!draft||!closed)return null;const poly=D.boundary(draft);return poly.map((a,i)=>({edge:i,...D.projection(p,a,poly[(i+1)%poly.length])})).sort((a,b)=>a.distance-b.distance)[0];}
 function closeBoundary(){if(!draft||closed)return;try{D.outline(draft.outline);remember();closed=true;siteFit(draft,draft.margin,false);mode='edit';refresh();fit();}catch(e){message(e.message,true);}}
 function addPoint(p){if(!draft){draft={version:1,height:+$('fdHeight').value||30,margin:Number($('fdMargin').value.replace(',','.'))||0,outline:[],landings:[]};closed=false;}if(closed)return;remember();draft.outline.push({x:p.x,y:p.y});refresh();}
 function selectPoint(p){if(!draft)return-1;let best=-1,dist=12;draft.outline.forEach((n,i)=>{const d=Math.hypot(n.x-p.x,n.y-p.y)*view.scale;if(d<dist){best=i;dist=d;}});return best;}
 function placeLanding(edge){
  const r=E.facing(draft,edge.edge),w=Math.min(150,Math.floor(r.len));
  const l=advanced({id:'entry-'+crypto.randomUUID(),edge:edge.edge,width:w,depth:100,risers:Math.max(1,Math.min(40,Math.round(draft.height/15))),tread:30});
  r.set(l,r.len*(r.rev?1-edge.t:edge.t));
  if(mutate(()=>{draft.landings.push(l);selectedLanding=l.id})){mode='edit';refresh();reveal();fit()}
 }
 function suggestions(){const list=FoundationEntrances.suggest(draft,doorList,G.nodes,G.segs,G.rooms,{side:+$('fdSuggestSide').value,depth:+$('fdSuggestDepth').value,risers:+$('fdSuggestRisers').value,tread:+$('fdSuggestTread').value});return list.map(q=>q.status==='ready'&&entryPostClash(q.landing)?{...q,status:'clash',message:'Direk, sahanlığa veya basamağa denk geliyor. Girişi ve beton sınırını düzenleyin.'}:q);}
 function renderSuggestions(){const root=$('fdSuggestions');root.hidden=!showSuggestions;$('fdSuggest').disabled=!draft||!closed||!!check();if(!showSuggestions)return;root.replaceChildren();let entries;try{entries=suggestions();}catch(e){root.textContent=e.message;return;}if(!entries.length){root.textContent='Dış kapı bulunamadı. Sahanlık + merdiven ile elle yerleştirebilirsin.';return;}
  const all=document.createElement('button');all.textContent='Uygun önerileri ekle';all.disabled=!entries.some(r=>r.status==='ready');all.onclick=()=>addSuggested();root.append(all);
  for(const r of entries){const row=document.createElement('div');row.className='fd-suggestion';const title=document.createElement('strong');title.textContent=r.door.label+' · '+fmt(r.door.width)+' cm';const note=document.createElement('small');note.textContent=r.message;row.append(title,note);if(r.status==='ready'||r.existing){const b=document.createElement('button');b.textContent=r.existing?'Düzenle':r.merges?.length?'Ortak sahanlık yap':'Ekle';b.dataset.doorId=r.door.id;b.onclick=()=>{if(r.existing){selectedLanding=r.existing;refresh();$('fdEntranceFields').scrollIntoView({block:'nearest'});}else addSuggested(r.door.id);};row.append(b);}root.append(row);}
 }
 function addSuggested(doorId){let count=0,merged=0;const ok=mutate(()=>{const entries=suggestions().filter(r=>r.status==='ready'&&(!doorId||r.door.id===doorId));for(const r of entries){const added=D.addLanding(draft,r.landing);draft=added.foundation;selectedLanding=added.landing.id;count++;if(added.mergedIds.length)merged++;}});if(ok)message(count+' kapı önerisi uygulandı.'+(merged?' '+merged+' öneri ortak sahanlıkla birleştirildi.':'')+' Ortak beton bir kez hesaplanır. Uygula ile kaydet.');}
 $('fdSuggest').onclick=()=>{showSuggestions=true;renderSuggestions();paint();};for(const id of ['Side','Depth','Risers','Tread'])$('fdSuggest'+id).onchange=renderSuggestions;
 function projectKey(){return JSON.stringify([Studio.documents().active,G.nodes,G.segs,G.elemanlar,G.rooms,G.fixtures,G.opt.frameLines,G.opt.postWalls,G.building?.levels?.[G.building.active]?.id,G.foundation||null]);}
 function open(){if(G.building?.active>0){BuildingStudio.activate(0);if(G.building?.active>0)return Studio.toast('Zemin katına geçin.',true)}SingleStorey.show('plan');rebuildReference();resetWaterUI();mouse=null;const saved=projectKey();showSuggestions=false;$('fdSuggestRisers').value=Math.max(1,Math.min(40,Math.round((G.foundation?.height||30)/15)));if(source!==saved||!draft){rvMoves=[];moves=[];if(!G.foundation){$("fdMargin").value=sitePad;$("fdHeight").value=30}draft=copy(G.foundation||null);closed=!!draft;history=[];future=[];source=saved;}mode=draft?(closed?'edit':'draw'):'draw';selected=-1;selectedLanding=draft?.landings[0]?.id||null;panel.hidden=false;document.querySelectorAll('[data-single-view]').forEach(b=>{b.classList.toggle('active',b===tab);b.setAttribute('aria-pressed',String(b===tab));});refresh();resize();fit();if(selectedLanding)reveal();}
 function hide(discard=false){panel.hidden=true;tab.classList.remove('active');tab.setAttribute('aria-pressed','false');if(discard){rvMoves=[];moves=[];draft=null;source='';}SingleStorey.show('plan');}
 function apply(){if(rvActive()&&!rvFlush())return false;if(G.building?.active>0){message("Önce zemin katını açın.",true);return false}if(siteBlock())return false;if(projectKey()!==source){message('Proje değişti. Zemin betonu sekmesini yeniden açın.',true);return false;}const err=check();if(err){message(err,true);return false;}const next=copy(draft);
 if(!next&&G.foundation){
  const f=G.foundation,n=f.plumbing?.points?.length||0;
  const note=[f.landings.length?f.landings.length+' giriş':'',n?n+' tesisat noktası':'',f.plumbing?'Betona bağlı tesisat ve kanal kayıtları da kaldırılacak.':''].filter(Boolean).join(' · ');
  if(!confirm('Zemin betonunu kaldırmak istiyor musunuz?'+(note?'\n'+note:'')))return false;
 }
 if(next?.plumbing?.supply)next.plumbing.supply=SW.sync(next.plumbing.supply,swInput(withMoves(waterModel)));withMoves(()=>A.remember(next));if(rvMoves.length||moves.length||JSON.stringify(next)!==JSON.stringify(G.foundation||null)){const ok=Studio.edit(()=>{A.stamp(next);commitMoves();rvCommit(next);G.foundation=next;},{preserveLayout:true});if(ok===false)return false;}rvMoves=[];moves=[];draft=copy(G.foundation||null);source=projectKey();history=[];future=[];refresh();syncLevel();Studio.flush();message('Kaydedildi · Beton ve yapı kotu birlikte güncellendi.');return true;}
 document.addEventListener('click',e=>{if(!panel.hidden&&e.target.closest('#projectTabs,.header-actions'))panel.hidden=true;},true);
 tab.onclick=open;nav.addEventListener('click',e=>{if(!panel.hidden&&e.target.closest('button')!==tab){panel.hidden=true;}} ,true);
 $('fdCancel').onclick=()=>hide(true);$('fdApply').onclick=()=>{if(apply())hide()};$('fd3D').onclick=()=>{if(apply()){panel.hidden=true;SingleStorey.show('model');}};
 $('fdDraw').onclick=()=>{if(draft?.outline.length){mode=closed?'insert':'draw';refresh();message(closed?'Mevcut sınır korunur. Kenara köşe ekle veya köşeleri düzenle. Baştan çizmek için Zemin betonunu kaldır kullan.':'Çizime devam et.');return;}mode='draw';refresh();};
 $('fdEdit').onclick=()=>{mode='edit';refresh();};$('fdLanding').onclick=()=>{mode='landing';refresh();reveal();message('Veranda geçişini seçin veya beton kenarına tıklayın.')};$('fdInsert').onclick=()=>{mode='insert';refresh();};$('fdFit').onclick=()=>swActive()?swZoom('all'):fit();$('fdUndo').onclick=undo;$('fdRedo').onclick=redo;$('fdClose').onclick=closeBoundary;
 $('fdMeasured').onclick=()=>{const a=draft?.outline.at(-1);if(!a){message('Önce ilk köşeyi yerleştirin.',true);return;}const n=+$('fdLength').value,t=+$('fdAngle').value*Math.PI/180;if(!Number.isFinite(n)||n<1||!Number.isFinite(t)){message('Geçerli boy ve açı girin.',true);return;}addPoint({x:Math.round((a.x+n*Math.cos(t))*1000)/1000,y:Math.round((a.y+n*Math.sin(t))*1000)/1000});};
 $('fdHeight').onchange=e=>{if(draft)mutate(()=>draft.height=+e.target.value);};
  $('fdMargin').onchange=e=>setCommon(false);
 $('fdDeletePoint').onclick=()=>{if(selected<0)return;const i=selected;mutate(()=>{if(draft.landings.some(l=>l.edge===i||l.edge===(i+draft.outline.length-1)%draft.outline.length))throw Error('Bu köşeye bağlı giriş var; önce girişi kaldırın veya başka kenara bağlayın.');draft.outline.splice(i,1);draft.edgeMargins?.splice(i,1);draft.landings.forEach(l=>{if(l.edge>i)l.edge--;});selected=-1;});};
 $('fdEntrances').onchange=e=>{selectedLanding=e.target.value;refresh();};
 for(const [id,k]of [['Edge','edge'],['Offset','offset'],['Width','width'],['Depth','depth'],['Risers','risers'],['Tread','tread']])$('fd'+id).onchange=e=>{const l=current();if(l)mutate(()=>entryGeometry(l,k,e.target.valueAsNumber??+e.target.value));};
 $('fdMergeLanding').onclick=()=>{const l=current();if(!l)return;let count=0;const ok=mutate(()=>{const added=D.addLanding({...draft,landings:draft.landings.filter(v=>v.id!==l.id)},l);count=added.mergedIds.length;draft=added.foundation;selectedLanding=added.landing.id;});if(ok)message(count?'Sahanlıklar tek girişte birleştirildi. Uygula ile kaydet.':'Aynı kenarda ve aynı basamak düzeninde bitişik sahanlık bulunamadı.');};
 $('fdDeleteLanding').onclick=()=>mutate(()=>{draft.landings=draft.landings.filter(l=>l.id!==selectedLanding);selectedLanding=null;});
 $('fdRemove').onclick=()=>{remember();moves=[];rvMoves=[];draft=null;closed=false;selected=-1;selectedLanding=null;mode='draw';refresh();message('Beton kaldırılacak. Uygula ile onayla veya ↶ ile geri al.');};
 cv.oncontextmenu=e=>e.preventDefault();
 cv.addEventListener('pointerdown',e=>{e.preventDefault();cv.focus({preventScroll:true});cv.setPointerCapture(e.pointerId);const r=cv.getBoundingClientRect(),p=world({x:e.clientX-r.left,y:e.clientY-r.top});if(e.button===1||e.button===2||e.shiftKey){drag={pan:true,x:e.clientX,y:e.clientY};return;}if(mode==='water'){wpDown(p);return;}mouse=snap(p,e.altKey);
  if(mode==='draw'){if(draft?.outline.length>=3&&Math.hypot(mouse.x-draft.outline[0].x,mouse.y-draft.outline[0].y)*view.scale<12){closeBoundary();return;}addPoint(mouse);return;}
  if(mode==='landing'){const ed=edgeAt(p);if(ed&&ed.distance*view.scale<16)placeLanding(ed);else message('Beton kenarına tıklayın.',true);return;}
  if(mode==='insert'){const ed=edgeAt(p);if(!ed||ed.distance*view.scale>16)return;mutate(()=>{if(draft.landings.some(l=>l.edge===ed.edge))throw Error('Bu kenarda giriş var; önce girişi başka kenara bağlayın.');const q=D.projection(p,draft.outline[ed.edge],draft.outline[(ed.edge+1)%draft.outline.length]);draft.outline.splice(ed.edge+1,0,{x:q.x,y:q.y});draft.edgeMargins?.splice(ed.edge+1,0,draft.edgeMargins[ed.edge]);draft.landings.forEach(l=>{if(l.edge>ed.edge)l.edge++;});});mode='edit';refresh();return;}
  if(draft&&closed&&mode==='edit'&&handlePost(p))return;
  selected=selectPoint(p);if(selected>=0){drag={index:selected,before:snapshot()};refresh();return;}
  selectedLanding=draft&&closed&&!check()?draft.landings.find(l=>EntryShape.parts(draft,l).some(v=>D.inside(p,v.poly)))?.id:null;
  const l=current();
  if(l){const r=E.facing(draft,l.edge);drag={entry:true,last:r.x(p),axis:r.center(l),before:snapshot()}}
  refresh();if(l)reveal();
 });
 cv.addEventListener('pointermove',e=>{const r=cv.getBoundingClientRect(),p=world({x:e.clientX-r.left,y:e.clientY-r.top});if(drag?.post){dragPost(p);return}if(drag?.entry){slide(e,p);return}if(drag?.pan){view.x+=e.clientX-drag.x;view.y+=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;paint();return;}if(mode==='water'){wpMove(p);return;}mouse=snap(p,e.altKey);if(drag?.index!==undefined){draft.outline[drag.index]={x:mouse.x,y:mouse.y};paint();return;}if(mode==='draw'&&draft?.outline.length){const a=draft.outline.at(-1);if(document.activeElement!==$('fdLength'))$('fdLength').value=Math.hypot(mouse.x-a.x,mouse.y-a.y).toFixed(2);if(document.activeElement!==$('fdAngle'))$('fdAngle').value=(Math.atan2(mouse.y-a.y,mouse.x-a.x)*180/Math.PI).toFixed(2);}paint();});
 cv.addEventListener('pointerup',()=>{if(drag?.entry||drag?.post){const d=drag;mouse=null;drag=null;if(d.changed){history.push(d.before);if(history.length>60)history.shift();future=[]}refresh();return}if(drag?.water){wpUp();return;}if(drag?.before){if(closed&&draft&&!check())withMoves(()=>A.track(draft));const err=check();if(err){draft=drag.before.draft;closed=drag.before.closed;refresh();message(err,true);}else{history.push(drag.before);future=[];refresh();}}drag=null;paint();});
 cv.addEventListener('pointercancel',()=>{if(drag?.sw)swReset();if(drag?.before){moves=drag.before.moves||[];draft=drag.before.draft;closed=drag.before.closed;}drag=null;refresh();});
 cv.addEventListener('wheel',e=>{e.preventDefault();const r=cv.getBoundingClientRect(),p={x:e.clientX-r.left,y:e.clientY-r.top},q=world(p);view.scale=Math.max(.03,Math.min(10,view.scale*(e.deltaY<0?1.15:1/1.15)));view.x=p.x-q.x*view.scale;view.y=p.y-q.y*view.scale;paint();},{passive:false});
 function workspaceKey(e){if(panel.hidden)return;if(!panel.contains(e.target)&&e.target!==document.body&&!e.target.matches('html')){e.stopImmediatePropagation();return}if(fdKeys(e))return;if(e.ctrlKey&&e.key.toLowerCase()==='s'){e.preventDefault();e.stopImmediatePropagation();if(apply()){hide();planKaydet()}return;}if(e.target.matches('input,select,textarea')){e.stopPropagation();return;}e.stopImmediatePropagation();if(e.key==='Enter'){e.preventDefault();if(mode!=='water')closeBoundary();}else if(e.key==='Escape'){e.preventDefault();mode='edit';refresh();}else if(e.key==='Backspace'||e.ctrlKey&&e.key.toLowerCase()==='z'){e.preventDefault();e.shiftKey?redo():undo();}else if(e.ctrlKey&&e.key.toLowerCase()==='y'){e.preventDefault();redo();}}
 function syncLevel(){const h=G.foundation?.height||0,el=document.querySelector('.single-level small');if(el)el.textContent=h?'+'+fmt(h/100)+' m':'±0,00 m';const note=$('foundationRoofDatum');if(note){note.hidden=!h;note.textContent='Beton üstü +'+fmt(h)+' cm. Çatı kot girişleri beton üstünden ölçülür; 3D’de bu kot yapının tamamına eklenir.';}}
 const roofNote=document.createElement('p');roofNote.id='foundationRoofDatum';roofNote.className='foundation-datum';$('roofDialog').querySelector('.roof-left').prepend(roofNote);
 const oldDraw=window.draw;window.draw=function(...args){const r=oldDraw.apply(this,args);syncLevel();return r;};
 window.addEventListener('load',syncLevel);window.addEventListener('resize',()=>{resize();if(!panel.hidden&&rvActive())fit()});
 window.FoundationUI={supplyReport:()=>swActive()&&swGet()?copy(swReport(swGet())):null,supplyPlan:()=>swActive()?copy(swGet()):null,workspaceKey,open,fixtureDrain,saveDrain,syncFitting,checkFixture:(f,others)=>rvConstraint(f,wpRooms({rooms:[]}),null,others,null)(f),allowFixture:rvAllowFixture,printSite(){
  if(G.building?.active>0)return fdNotice('Önce zemin katını açın.');
  if(!draft&&!closed){$('fdAuto').click();if(!draft)return}
  if(draft&&closed&&!check()&&(!draft.plumbing||rvFixtures().some(f=>portMissing(f,wpData()))))wpImport();
  if(!closed||check())return fdNotice('Önce beton sınırını kapatın.');
  wpDialog(true)
 },waterModel:()=>withMoves(waterModel),waterHtml:only=>withMoves(()=>waterSheet(waterModel(),only)),close:hide,getDraft:()=>copy(draft),apply,canvasPoint:at,getReference:()=>copy(reference)};
})();
