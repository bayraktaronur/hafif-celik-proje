// A veranda defined on an existing frame is a spatial classification.
// It has no wall, post, stock, roof or room graph of its own.
window.VerandaArea=(()=>{
 'use strict';
 const eps=.001,near=(x,y)=>Math.abs(x-y)<eps;
 const number=n=>Number(n.toFixed(4)).toLocaleString('tr-TR',{maximumFractionDigits:4,useGrouping:false});
 const square=n=>n.toLocaleString('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2})+' m²';
 const contains=(v,p)=>p.x>v.x0&&p.x<v.x1&&p.y>v.y0&&p.y<v.y1;
 const overlaps=(a,b)=>a.x1>b.x0+eps&&b.x1>a.x0+eps&&a.y1>b.y0+eps&&b.y1>a.y0+eps;
 function cuts(a,b,r){
  // Test for a crossing of the open rectangle. A wall along its edge is allowed.
  let lo=0,hi=1;
  for(const k of ['x','y']){
   const d=b[k]-a[k],min=r[k+'0']+eps,max=r[k+'1']-eps;
   if(Math.abs(d)<eps){if(a[k]<=min||a[k]>=max)return false;continue;}
   const u=(min-a[k])/d,v=(max-a[k])/d;
   lo=Math.max(lo,Math.min(u,v));hi=Math.min(hi,Math.max(u,v));
  }
  return hi>lo;
 }
 function candidates(g,l,i,walls,rooms){
  if(!l.beam||l.sideAnchor)return [];
  const u=near(l.y,l.y2)?'x':near(l.x,l.x2)?'y':null;
  if(!u)return [];
  const v=u==='x'?'y':'x',start=Math.min(l[u],l[u+'2']),end=Math.max(l[u],l[u+'2']),height=l[v];
  const trace=PostLayout.positions(l).sort((a,b)=>a[u]-b[u]);
  const custom=PostLayout.broken(l);
  if(custom&&(!l.verandaFace||trace.length<2||trace.some((p,i)=>i&&p[u]-trace[i-1][u]<eps)))return [];

  if(!(end-start>eps))return [];
  const runs=[];
  for(const {a,b,s} of walls){
   if(!s.dis||s.tip==='veranda'||!near(a[v],b[v])||near(a[v],height))continue;
   const from=Math.max(start,Math.min(a[u],b[u])),to=Math.min(end,Math.max(a[u],b[u]));
   if(to-from<=eps)continue;
   let row=runs.find(q=>near(q.pos,a[v]));
   if(!row){row={pos:a[v],edges:[]};runs.push(row)}
   row.edges.push({from,to,id:s.id});
  }
  const out=[];
  for(const {pos,edges} of runs){
   let at=start;
   for(const e of edges.sort((a,b)=>a.from-b.from)){if(e.from>at+eps)break;at=Math.max(at,e.to);}
   if(at<end-eps)continue;
   const depth=Math.abs(height-pos);
   const r={i,normal:v,sign:Math.sign(height-pos),face:edges[0].id,faces:edges.map(e=>e.id),width:end-start,depth,area:(end-start)*depth/10000,tip:'veranda'};
   r[u+'0']=start;r[u+'1']=end;r[v+'0']=Math.min(pos,height);r[v+'1']=Math.max(pos,height);
   r.x=(r.x0+r.x1)/2;r.y=(r.y0+r.y1)/2;
   if(walls.some(({a,b})=>cuts(a,b,r))||rooms.some(poly=>ptInPolygon(r.x,r.y,poly)))continue;
   r.assigned=r.faces.includes(l.verandaFace);
   if(custom){
    if(!r.assigned||trace.some(p=>(p[v]-pos)*r.sign<=eps||p[u]<start-eps||p[u]>end+eps))continue;
    r.poly=[{[u]:trace[0][u],[v]:pos},...trace,{[u]:trace.at(-1)[u],[v]:pos}];
    r.area=FoundationData.area(r.poly)/10000;
    r[u+'0']=trace[0][u];r[u+'1']=trace.at(-1)[u];
    r[v+'0']=Math.min(pos,...trace.map(q=>q[v]));r[v+'1']=Math.max(pos,...trace.map(q=>q[v]));
    r.width=r[u+'1']-r[u+'0'];r.depth=r[v+'1']-r[v+'0'];
    r[u]=(r[u+'0']+r[u+'1'])/2;r[v]=pos+r.sign*r.area*5000/r.width;
   }
   out.push(r);
  }
  return out;
 }
 function model(g=G,preview=false){
  const lines=g.opt?.frameLines||[],active=[],available=[],missing=[];
  if(!preview&&!lines.some(l=>l.verandaFace!=null))return {active,available,missing};
  const nodes=new Map(g.nodes.map(n=>[n.id,n]));
  const walls=g.segs.map(s=>({a:nodes.get(s.n1),b:nodes.get(s.n2),s})).filter(w=>w.a&&w.b);
  const rooms=g.rooms.map(r=>r.nodeIds.map(id=>nodes.get(id)).filter(Boolean)).filter(poly=>poly.length>=3);
  lines.forEach((l,i)=>{
   if(!preview&&l.verandaFace==null)return;
   const areas=candidates(g,l,i,walls,rooms);
   if(l.verandaFace!=null){
    const existing=areas.find(r=>r.assigned);
    if(existing&&!active.some(q=>overlaps(q,existing)))active.push(existing);else missing.push(i);
   }else available.push(...areas);
  });
  return {active,available:available.filter(r=>!active.some(q=>overlaps(q,r))),missing};
 }
 function hit(p,preview){
  const {active,available}=model(G,preview);
  const options=[...active,...available].filter(r=>contains(r,p)&&(!r.poly||FoundationData.inside(p,r.poly)));
  return options.length===1?options[0]:null;
 }
 function set(r,enabled){
  const line=G.opt.frameLines?.[r.i];
  if(!line)return false;
  if(enabled){
   const current=model(G,true).available.find(a=>a.i===r.i&&a.face===r.face);
   if(!current)return false;
  }else if(line.verandaFace==null)return false;
  return Studio.edit(()=>{if(enabled)line.verandaFace=r.face;else delete line.verandaFace;},{preserveLayout:true});
 }
 const total=()=>model().active.reduce((sum,r)=>sum+r.area,0);
 function dimClearance(seg,side,s){
  const preview=document.getElementById('pd-area')?.getAttribute('aria-pressed')==='true'&&document.getElementById('pd-area').offsetWidth>0;
  if(!seg.dis||seg.dimOff!=null||seg.dimSide||(!preview&&!G.opt.frameLines?.some(l=>l.verandaFace!=null)))return 0;
  const a=getNode(seg.n1),b=getNode(seg.n2);
  if(!a||!b)return 0;
  const {active,available}=model(G,preview);
  let gap=0;
  for(const r of [...active,...available]){
   if(!r.faces.includes(seg.id)||r.depth*s>=76)continue;
   const normal=r.normal==='y'?b.x-a.x:a.y-b.y;
   if(normal*side*r.sign>0)gap=Math.max(gap,r.depth*s+32);
  }
  return gap;
 }
 function draw(){
  for(const r of model().active){
   const pts=[[r.x0,r.y0],[r.x1,r.y0],[r.x1,r.y1],[r.x0,r.y1]].map(([x,y])=>toCv(x,y));
   const a=pts[0],b=pts[2],c=toCv(r.x,r.y);
   ctx.save();
   try{
    ctx.fillStyle=TH.verandaRoom||'#e3f1ee';if(r.poly){ctx.beginPath();r.poly.forEach((p,i)=>{const t=toCv(p.x,p.y);i?ctx.lineTo(t.x,t.y):ctx.moveTo(t.x,t.y)});ctx.closePath();ctx.fill()}else ctx.fillRect(a.x,a.y,b.x-a.x,b.y-a.y);
    if(!planVisible('rooms'))continue;
    if(TH.phone){
     const poly=r.poly?r.poly.map(p=>toCv(p.x,p.y)):pts;
     TH.phone.queue({...r,openFrame:true},poly,c.x,c.y,'Veranda');continue;
    }
    const along=r.normal==='y',span=along?b.y-a.y:b.x-a.x;
    if(span>=76&&planVisible('outerDims')){
     const extra=Math.min(span*.21,Math.max(0,48-span/2));
     c[r.normal]+=r.sign*extra;
    }
    if(span<76){
     ctx.translate(c.x,c.y);if(!along)ctx.rotate(-Math.PI/2);
     ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=TH.roomName;
     ctx.font='600 11px '+FF;ctx.fillText('Veranda · '+square(r.area),0,0,Math.max(12,(along?b.x-a.x:b.y-a.y)-8));
    }else drawRoomLabel({...r,openFrame:true},pts,c.x,c.y,'Veranda',false);
   }finally{ctx.restore()}
  }
 }
 return {model,dimClearance,hit,set,total,draw,number,square};
})();
// Plan commands use the same active floor, plan coordinates and transaction
// history as the wall tool. Only highlights and pending clicks live here.
window.PostDraw=(()=>{
 'use strict';
 const P=PostLayout,B=BalconyWall,body=document.body,get=id=>document.getElementById(id);
 const canvas=get('cv'),wrap=get('cwrap'),box=document.createElement('section');
 const $=key=>get('pd-'+key),cm=n=>Number(n.toFixed(3)).toLocaleString('tr-TR',{maximumFractionDigits:3,useGrouping:false});
 let chained=null,mode='',selected=null,first=null,ghost=null,drag=null,dwg=null,currentFloor,frame=0,chosen=null;
 const floor=()=>G.building?.levels[G.building.active]?.id;
 const layer=document.createElement('canvas');layer.id='pdLayer';layer.hidden=true;wrap.append(layer);
 const paths={pick:'M5 3l14 10-7 1-3 7z',add:'M3 3h11v11H3z M6 6h5v5H6z M17 12v10 M12 17h10',beam:'M3 4h18v4H3z M4 8v12h3V8 M17 8v12h3V8',wall:'M3 5h18v13H3z M9 5v13 M15 5v13'};
 const tools=Object.keys(paths).map((key,i)=>'<button type="button" id="pd-'+key+'"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[key]+'"/></svg>'+['Taşı','Direk','Kiriş','Balkon'][i]+'</button>').join('');
 const field=(id,name,v='')=>'<label>'+name+'<input id="pd-'+id+'" type="text" inputmode="decimal" autocomplete="off" value="'+v+'"></label>';
 box.id='pdBox';box.hidden=true;
 box.innerHTML='<div class="pd-head"><h2>Direk ve balkon</h2><button id="pd-done">Bitir ×</button></div>'+
 '<div class="pd-tools">'+tools+'<button type="button" id="pd-opening"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 3h16v16H4z M8 7h8v8H8z M18 16v6 M15 19h6"/></svg>Açıklık direği</button></div><button type="button" id="pd-area" class="pd-wide">Veranda alanı</button><p id="pd-help"></p><div id="pd-areas" hidden></div>'+
  '<div id="pd-openingSpec" hidden><strong>Kutu profil kesiti</strong><div class="pd-line"><button type="button" id="pd-60" aria-pressed="true">60 × 60 mm</button><button type="button" id="pd-100" aria-pressed="false">100 × 100 mm</button></div><p id="pd-receiver"></p></div>'+
  '<div id="pd-pos"><div id="pd-spacing">'+
 '<div class="pd-line"><strong>Mesafe · cm</strong><select aria-label="Mesafe türü" id="pd-basis"><option value="axis">Aks arası</option><option value="net">Net açıklık</option></select></div>'+
 '<div class="pd-line">'+field('left','<span id="pd-labelA"></span>')+field('right','<span id="pd-labelB"></span>')+'</div>'+
 '<button id="pd-distance" class="pd-go">Mesafeyi uygula</button>'+
 '<label class="pd-check"><input type="checkbox" id="pd-axis" checked> Kiriş boyunca taşı</label></div>'+
 '<label id="pd-which">Direk seç<select id="pd-code"></select></label>'+
 '<details id="pd-coords"><summary>Konum ve kesit</summary><div class="pd-line">'+field('x','Sol akstan (cm)')+field('y','Üst akstan (cm)')+'</div>'+
 '<div class="pd-line" id="pd-size">'+field('side','Kare kesit (cm)','10')+field('top','Üst kot (cm)','250')+'</div>'+
 '<button class="pd-go" id="pd-apply">Konumu uygula</button>'+
 '<button class="pd-wide" id="pd-reset">Eşit aralıktaki yerine dön</button></details>'+
 '<button class="pd-wide" id="pd-start">Bu direkten duvar çiz</button>'+
 '<button class="pd-wide pd-del" id="pd-remove">Direği kaldır</button></div>'+
 '<div id="pd-lineBeam"><label class="pd-check"><input type="checkbox" id="pd-support" checked> Direkleri de ekle</label><div class="pd-line">'+field('level','Üst kot (cm)','250')+field('length','Aks boyu (cm)')+'</div><p class="pd-note" id="pd-hint"></p><button class="pd-wide" id="pd-cancel">İlk noktayı değiştir</button></div>'+
 '<div id="pd-draw"><div class="pd-line">'+field('height','Duvar yüksekliği (cm)','125')+'<button id="pd-height125">125 cm</button></div>'+
 '<label class="pd-check"><input type="checkbox" id="pd-chain" checked> Çizime devam et</label>'+
 '<button id="pd-break" class="pd-wide">Hattı bitir</button></div>'+
 '<div id="pd-detail"><div class="pd-line pd-height-row">'+field('wh','Yükseklik (cm)')+
 '<button id="pd-height-all" type="button" title="Yalnızca bu kattaki mevcut balkon duvarlarının yüksekliğini değiştir">Tümüne uygula</button></div>'+
 '<div class="pd-line" id="pd-gap">'+field('from','A boşluğu (cm)')+field('to','B boşluğu (cm)')+'</div>'+
 '<button id="pd-edit" class="pd-go">Duvarı güncelle</button><button class="pd-wide pd-del" id="pd-delete">Duvarı kaldır</button></div>'+
 '<output role="status" id="pd-info"></output>'+
 '<hr><details><summary>Çizim ayarları</summary><label class="pd-check"><input id="pd-snap" type="checkbox" checked> Yakındaki hizaları yakala</label>'+
 '<p class="pd-note">Esc ile bitir<br>Alt ile serbest hareket<br>Orta tuşla kaydır · Tekerlekle yaklaş</p><button class="pd-wide" id="pd-more">Direk sırası ayarları</button></details>'+
 '<div class="pd-line"><button id="pd-undo">↶ Geri al</button><button id="pd-redo">Yinele ↷</button></div>';
 get('propertiesPane').prepend(box);
 const round=v=>Math.round(v*1000)/1000;
 const num=(key,lo,hi=1e6)=>{
  const str=$(key).value.trim(),v=Number(str.replace(',','.'));
  if(!str||!Number.isFinite(v)||v<lo||v>hi){$(key).focus();throw Error('Ölçüyü kontrol edin. '+cm(lo)+' ile '+cm(hi)+' cm arasında değer girin.')}
  return round(v);
 };
 const xy=p=>({x:round(p.x),y:round(p.y)});
 function info(msg='',err=false){$('info').textContent=msg;$('info').classList.toggle('warn',err)}
 function run(fn){try{fn()}catch(e){info(e.message,true);repaint()}}
 const current=()=>P.list().find(p=>p.i===selected?.i&&p.j===selected?.j);
 const toScreen=p=>toCv(p.x,p.y);
 const world=e=>{const r=canvas.getBoundingClientRect();return toCm(e.clientX-r.left,e.clientY-r.top)};
 const visible=()=>PSMeasure.current()==='plan'&&!document.querySelector('dialog[open],#postPlan,.mbg.open')&&isPref();
 const auto=()=>[...new Set(RoofStudio.planVerandaPosts().map(f=>f.sourceNodeId))].map(id=>getNode(id)).filter(Boolean).map(p=>({x:p.x,y:p.y,node:p.id,side:10,code:'Veranda'}));
 const nearest=(list,p,d=12)=>list.reduce((a,b)=>{const v=P.len(p,b)*sc();if(v<=d){d=v;return b}return a},null);
 function findWall(p){
  let best=9/sc(),chosen;
  for(const s of B.segments()){
   const l=B.layout(s);if(!l?.pieces.length)continue;
   const {u,v}=P.along(p,l.point(l.start),l.point(l.start+l.net));
   if(u>=0&&u<=l.net&&Math.abs(v)<=Math.max(l.thickness/2,best)){chosen=s;best=Math.abs(v)}
  }
  return chosen;
 }
 function opening(p){
  const h=P.beamAt(p,Math.max(5,7/sc()));if(!h)return;
  const pts=h.side?.pts||P.list().filter(q=>P.rows()[q.i]===h.row);
  for(let i=1;i<pts.length;i++){
   const a=pts[i-1],b=pts[i],{u,L}=P.along(h.p,a,b);
   if(u>0&&u<L&&P.span(a,b))return {a,b};
  }
 }
 const isOpening=()=>mode==='opening'||!!P.rows()[drag?.t.i]?.openingPost;
 function section(mm){
  $('side').value=String(mm/10);
  for(const k of [60,100])$(String(k)).setAttribute('aria-pressed',String(mm===k));
  ghost=null;repaint();
 }
 const chosenSide=()=>Number($('side').value)*10;
 function snap(p,free=false){
  const v=xy(p),wall=mode==='wall',pts=P.list().filter(q=>!drag||q.i!==drag.t.i||q.j!==drag.t.j);
  const candidates=pts.concat(auto());
  if(mode==='beam'&&!free&&$('snap').checked){const t=nearest(candidates,p,12);if(t)return t}
  if(wall){
   const t=nearest(candidates,p,14);
   if(t)return t;
   if(!first&&!free){const bay=opening(p);if(bay)return {...v,bay}}
  }
  if(free||!$('snap').checked)return v;
  if(isOpening()){
   const side=drag?drag.t.side*10:chosenSide();
   const end=P.openingEnd(v,side,Math.min(22,14/sc()));
   if(end)return {...xy(end),code:side+' × '+side+' mm · '+end.width+' mm çektirme U',end:true};
  }
  if(wall){
   let d=9/sc(),best;
   for(const s of G.segs){
    if(s.tip==='veranda')continue;
    const a=getNode(s.n1),b=getNode(s.n2);if(!a||!b)continue;
    const {u,v,L}=P.along(p,a,b),half=s.k/2;
    if(u<0||u>L||Math.abs(v)>d+half)continue;
    const side=first?P.along(first,a,b).v:v;
    const q=P.at(a,b,u/L),off=(side>=0?1:-1)*half/L;
    const hit={x:q.x-(b.y-a.y)*off,y:q.y+(b.x-a.x)*off};
    if(first&&Math.abs(first.x-hit.x)*sc()<7&&Math.abs(a.y-b.y)<.001)hit.x=first.x;
    if(first&&Math.abs(first.y-hit.y)*sc()<7&&Math.abs(a.x-b.x)<.001)hit.y=first.y;
    best={...xy(hit),code:'Duvar yüzü'};d=Math.abs(v);
   }
   if(best)return best;
  }
  if(mode==='add'){
   const beam=P.beamAt(v,Math.min(5,3/sc()));if(beam)return {...xy(beam.p),code:'Kirişe ara direk'};
  }
  if(first)candidates.unshift(first);
  if(drag)candidates.unshift(drag.t);
  candidates.push(...G.nodes);
  for(const k of ['x','y']){
   let d=2.5/sc();
   for(const a of candidates){const dist=Math.abs(a[k]-p[k]);if(dist<d){d=dist;v[k]=a[k];v['lock'+k]=true}}
  }
  return v;
 }
 let edited='left';
 function distances(rail,p){
  const {u}=P.along(p,rail.a,rail.b),net=$('basis').value==='net';
  return [u,rail.L-u].map((n,i)=>round(n-(net?rail.offsets[i]:0)));
 }
 function showDist(r,p){
  if(!r)return;
  const [a,b]=distances(r,p);
  $('left').value=cm(a);$('right').value=cm(b);
 }
 function adjust(){
  const t=current(),r=P.track(t);if(!r)return;
  const n=num(edited,0),right=edited==='right';
  const u=n+($('basis').value==='net'?r.offsets[+right]:0);
  if(u<=0||u>=r.L)throw Error('İki komşu arasında bir mesafe girin.');
  move(t,P.at(r.a,r.b,right?1-u/r.L:u/r.L));
 }
 for(const id of ['left','right']){
  $(id).onfocus=()=>$(id).select();
  $(id).oninput=()=>{
   edited=id;
   const t=current(),r=P.track(t),v=Number($(id).value.replace(',','.'));
   if(!r||!Number.isFinite(v))return;
   const [a,b]=distances(r,t);
   $(id==='left'?'right':'left').value=cm(a+b-v);
  };
 }
 $('basis').onchange=()=>{showDist(P.track(current()),current());repaint()};
 $('distance').onclick=()=>run(adjust);
 function mark(){
  for(const [key,id] of Object.entries({add:'post',opening:'opening',beam:'beam',wall:'wall',area:'area'}))get('t-frame-'+id)?.setAttribute('aria-pressed',String(mode===key));
 }
 const V=window.VerandaArea;
 let selectedArea=null;
 function chooseArea(r){
  choose('area');
  selectedArea=r;
  areaPanel();repaint();
 }
 function areaPanel(){
  const node=$('areas');node.hidden=mode!=='area';node.replaceChildren();
  if(node.hidden)return;
  const {active,available,missing}=V.model(G,true),all=[...active,...available];
  $('help').textContent=active.length&&!available.length?'Veranda tanımlı. Giriş açık kalır.':all.length?'Yeşil alana tıklayarak verandayı tanımlayın. Giriş açık kalır.':'Cepheye paralel bir kiriş gerekli. Yeni bir sınır çizmek için Veranda sınırı komutunu kullanın.';
  const action=(title,fn,cls='pd-wide')=>{
   const b=document.createElement('button');b.type='button';b.textContent=title;b.className=cls;
   b.onclick=()=>run(fn);node.append(b);
  };
  for(const r of all){
   const matches=selectedArea&&r.i===selectedArea.i&&r.face===selectedArea.face;
   const section=document.createElement('div');section.className='va-row'+(matches?' is-selected':'');
   const h=document.createElement('strong'),s=document.createElement('span');
   h.textContent=(r.assigned?'Veranda':'Açık alan')+' · '+V.square(r.area);
   s.textContent='K'+String(r.i+1).padStart(2,'0')+' · '+V.number(r.width)+' × '+V.number(r.depth)+' cm · aks';
   section.append(h,s);node.append(section);
   action(r.assigned?'Veranda tanımını kaldır':'Veranda olarak tanımla',()=>changeArea(r,!r.assigned),r.assigned?'pd-wide pd-del':'pd-go');
   section.append(node.lastChild);
  }
  for(const i of missing)action('K'+String(i+1).padStart(2,'0')+' · Geçersiz tanımı kaldır',()=>changeArea({i},false),'pd-wide pd-del');
  const note=document.createElement('p');note.className='pd-note';
  note.textContent='Alan, cephe ve kiriş aksları arasında ölçülür. Kapalı alana eklenmez. Direkler, kirişler ve balkon duvarları korunur.';node.append(note);
 }
 function changeArea(r,on){
  if(!V.set(r,on))throw Error('Alan değişti. Kiriş ve cepheyi yeniden kontrol edin.');
  chooseArea(on?r:null);
  info(on?'Veranda tanımlandı · '+V.square(r.area):'Veranda tanımı kaldırıldı.');
 }
 function areaPreview(c){
  const {active,available}=V.model(G,true);
  for(const r of [...active,...available]){
   const a=toScreen({x:r.x0,y:r.y0}),b=toScreen({x:r.x1,y:r.y1}),center=toScreen(r);
   const span=r.normal==='y'?b.y-a.y:b.x-a.x;
   if(span>=76&&planVisible('outerDims'))center[r.normal]+=r.sign*Math.min(span*.21,Math.max(0,48-span/2));
   const focus=selectedArea?.i===r.i&&selectedArea?.face===r.face;
   c.save();c.strokeStyle='#08765c';c.lineWidth=focus?2.5:1.75;
   if(!r.assigned)c.setLineDash([6,4]);
   c.fillStyle=r.assigned?'rgba(24,151,120,.08)':'rgba(24,151,120,.14)';
   if(r.poly){c.beginPath();r.poly.map(toScreen).forEach((p,i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));c.closePath();c.fill();c.stroke()}else{c.fillRect(a.x,a.y,b.x-a.x,b.y-a.y);c.strokeRect(a.x,a.y,b.x-a.x,b.y-a.y)}
   if(!r.assigned){
    c.fillStyle='#075f50';c.textAlign='center';c.textBaseline='middle';c.font='600 12px Segoe UI';
    const rotate=r.normal==='x'&&span<76;
    c.translate(center.x,center.y);if(rotate)c.rotate(-Math.PI/2);
    c.fillText('+ Veranda · '+V.square(r.area),0,0,Math.max(20,(rotate?b.y-a.y:b.x-a.x)-8));
   }
   c.restore();
  }
 }
 function show(){
  if(!mode)return;
  const t=current(),l=P.rows()[t?.i],add=mode==='add'||mode==='opening',wall=mode==='wall',pick=mode==='pick';
  const special=mode==='opening'||(pick&&!!l?.openingPost);
  $('opening').setAttribute('aria-pressed',String(mode==='opening'));
  $('openingSpec').hidden=!special;
  $('side').parentElement.hidden=special;
  body.classList.toggle('pd-pick',pick);
  for(const k in paths)$(k).setAttribute('aria-pressed',String(mode===k));
  const r=P.track(t);
  $('spacing').hidden=!r||!pick;
  if(r){
   $('labelA').textContent=r.a.wall?'Duvardan':r.horiz?'Soldan':'Üstten';
   $('labelB').textContent=r.b.wall?'Duvardan':r.horiz?'Sağdan':'Alttan';
   showDist(r,t);
  }
  $('coords').hidden=!t&&!add;
  $('coords').open=!!(add||t&&!r);
  mark();
  $('lineBeam').hidden=mode!=='beam';
  $('cancel').hidden=!first;
  if(mode==='beam')hint();
  $('help').textContent=mode==='beam'?(first?'Bitiş noktasını seç. Boy girersen ikinci tık yönü belirler.':'Kirişin başlayacağı noktaya tıkla.'):wall?first?'Bitiş direğine veya duvarın biteceği noktaya tıkla.':'Kirişe bir kez tıkla veya iki uç seç.':
   add?'Kirişe veya boş bir noktaya tıkla.':
   chosen?(chosen.bay?'Yüksekliği ve uç boşluklarını düzenle.':'Veranda duvarının yüksekliğini düzenle.'):r?'Direği sürükle veya bir mesafe girip Enter’a bas.':t?'Direği sürükle veya konumunu gir.':'Kirişe tıkla, direk ekle. Taşımak için direği sürükle.';
  $('pos').hidden=mode==='area'||mode==='beam'||wall||!!chosen;
  $('draw').hidden=!wall;
  $('which').hidden=!pick;
  $('break').disabled=!first;
  $('detail').hidden=!chosen;
  $('delete').hidden=!chosen?.balcony;
  $('height-all').hidden=!chosen?.balcony;
  if(chosen?.balcony)$('gap').before($('info'));else $('detail').after($('info'));
  if(box.scrollHeight>box.clientHeight&&innerWidth<=920)requestAnimationFrame(()=>{
   if(!mode)return;
   if(chosen?.balcony){
    const y=box.querySelector('.pd-height-row').getBoundingClientRect().top-box.getBoundingClientRect().top;
    if(y<0||y+125>box.clientHeight)box.scrollTop+=y-6;
   }else if(!chosen)box.scrollTop=0;
  });
  $('edit').textContent=chosen?.balcony?'Duvarı güncelle':'Duvarı ekle';
  if(chosen){
   $('wh').value=cm(chosen.balcony?.heightCm??125);
   if(chosen.balcony)$('help').textContent='Tümüne uygula yalnızca bu kattaki balkon duvarlarının yüksekliğini değiştirir.';
   $('gap').hidden=!chosen.bay;
   $('from').value=cm(chosen.balcony?.from||0);$('to').value=cm(chosen.balcony?.to||0);
  }
  $('start').hidden=!t||!pick;
  $('remove').hidden=!t||!pick||l.count!==1&&!(l.beam&&t.j>0&&t.j<l.count-1);
  $('reset').hidden=!t||!pick||!l.postPoints||!t.j||t.j===l.count-1;
  $('size').hidden=!add&&(!t||l.count!==1||!!l.sideAnchor);
  if(special){
   const joint=t&&P.openingJoint(l);
   $('receiver').classList.toggle('warn',!!joint?.warning);
   $('help').textContent=t?'Direği sürükleyin veya merkez konumunu girin.':'Duvarın boşta kalan ucuna veya planda boş bir yere tıklayın.';
   $('receiver').textContent=joint?.note||'Halkalar duvar uçlarını gösterir. Alt ile serbest yerleştirin.';
  }
  $('apply').textContent=add?'Ölçüyle yerleştir':'Konumu uygula';
  $('apply').hidden=!add&&!t;
  $('x').parentElement.parentElement.hidden=!add&&!t;
  $('code').replaceChildren(new Option('Plandan veya listeden seç',''));
  for(const p of P.list())$('code').add(new Option(p.code+' · '+cm(p.x)+' / '+cm(p.y),p.code));
  $('code').value=t?.code||'';
  for(const k of ['x','y'])$(k).value=t?cm(PlanOffset.show(k,t[k])):'';
  $('side').value=cm(t?.side||10);$('top').value=cm(t?.top||Number(G.opt.h)||250);
  if(special)section(t?l.side:60);
  info();
  $('area').setAttribute('aria-pressed',String(mode==='area'));areaPanel();
  if(t&&pick&&l.count>1&&P.broken(l))info('Direk kiriş aksından ayrıldı. Kirişleri ve makas mesnedini kontrol edin.',true);
  if(chosen?.balcony)info('Net '+cm(B.layout(chosen).net)+' cm · Yükseklik '+cm(chosen.balcony?.heightCm)+' cm');
  repaint();
 }
 function choose(next,t=null,wall=null){
  if(mode==='area'||next==='area')requestAnimationFrame(()=>draw());selectedArea=null;mode=next;selected=t;first=ghost=drag=null;chosen=wall;show();
 }
 function open(next='pick',fn){
  if(fn)dwg=fn;
  if(!isPref())return PostPlan.open(dwg);
  if(PSMeasure.current()!=='plan')get('single-plan').click();
  if(!visible())return;
  PSMeasure.close();setTool('sec');Studio.tab('properties');
  if(body.classList.contains('command-inspector-closed'))get('commandInspectorToggle')?.click();
  const fit=innerWidth<760&&!mode;body.classList.add('pd-on');if(fit)requestAnimationFrame(()=>{Studio.fit();repaint()});box.hidden=layer.hidden=false;
  currentFloor=floor();box.parentElement.parentElement.scrollTop=0;
  window.CommandUI?.syncGroup('frame');$('level').value=cm(Number(G.opt.h)||250);
  choose(next);repaint();
 }
 function close(){
  if(!mode)return;
  if(mode==='area')requestAnimationFrame(()=>draw());mode='';mark();first=selected=drag=ghost=chosen=null;
  body.classList.remove('pd-on','pd-pick');box.hidden=layer.hidden=true;
 }
 function place(p){
  const side=num('side',.1,20)*10,top=num('top',.51,2000);
  if(mode==='opening'){
   const id=P.edit(()=>P.create(xy(p),side,top,true));
   choose('pick',id);
   info(current().code+' · Açıklık direği eklendi. Üst ve alt bağlantıyı ayrıca doğrulayın.');
   return;
  }
  const beam=P.beamAt(p);
  const id=P.edit(()=>P.create(xy(p),side,top));
  if(beam){$('axis').checked=true;choose('pick',id);return}
  selected=id;ghost=null;show();
  info(current().code+' eklendi. Yeni bir noktaya tıkla veya direği sürükle.');
 }
 function move(t,p,fields=false){
  const l=P.rows()[t.i],one=l.count===1;
  const side=one&&fields&&!l.sideAnchor?num('side',.1,20)*10:t.side*10,top=one&&fields&&!l.sideAnchor?num('top',.51,2000):t.top;
  if(P.len(p,t)<.0001&&side===t.side*10&&top===t.top)return show();
  const next=structuredClone(l);P.move(next,t.j,p);
  if((l.gableOwner||l.planFrame||l.sideAnchor)&&((l.sideAnchor&&P.track(t)&&Math.abs(P.along(p,P.track(t).a,P.track(t).b).v)>.001)||P.broken(next))&&!P.broken(l)&&!confirm('Bu direk kiriş aksından ayrılacak. Aynı hizada kalmayan otomatik kirişler ve U bağlantıları kaldırılır. Makas mesnedini yeniden kontrol etmelisin. Sadece bu direk taşınsın mı?'))return show();
  P.edit(()=>P.update(t,xy(p),side,top));
  choose('pick',t);
  if(!P.broken(l))info(t.code+(l.openingPost?' güncellendi · ':' taşındı · ')+PlanOffset.label(p));
 }
 function hint(){
  $('hint').textContent=$('support').checked?'10 × 10 cm · 6 m üzerinde orta direk eklenir. Boş bırakırsan boyu çizim belirler.':'10 × 10 cm · Bağımsız kiriş. Mevcut direk yüzlerine yakalanır. Otomatik U eklenmez.';
 }
 $('support').onchange=()=>{hint();repaint()};
 $('length').oninput=repaint;
 $('cancel').onclick=finish;
 function endPoint(p){
  const L=P.len(first,p),n=Number($('length').value.replace(',','.'));
  if(!(L>0&&n>0&&Number.isFinite(n)))return p;
  return xy(P.at(first,p,n/L));
 }
 function lineBeam(p){
  const posts=$('support').checked;
  if(!first){
   if(posts&&p.side)throw Error('Burada direk var. Bağımsız kiriş için “Direkleri de ekle” seçimini kaldırın.');
   first=p;ghost=null;show();return;
  }
  const top=num('level',10.1,2000);
  if($('length').value.trim())num('length',.1,1e5);
  const span=P.span(first,endPoint(p));
  if(!span)throw Error('Farklı bir bitiş noktası seçin.');
  const a=xy(span.a),b=xy(span.b),L=P.len(a,b);
  const l={...a,x2:b.x,y2:b.y,z:round(top-10),side:100,w:100,h:100,beam:true,post:'Kutu · et teyidi',profile:'Kutu · et teyidi',count:posts?PrefabGable.count(L):0,planKey:'pl'+crypto.randomUUID()};
  if(posts){
   if(p.side&&P.len(endPoint(p),p)<.001)throw Error('Bitişte direk var. Mevcut direğe bağlanmak için bağımsız kiriş seçin.');
   l.planFrame=true;
   if(L<20)throw Error('Direk flanşları için aralığı artırın.');
   for(const t of P.positions(l))P.clearance(t,l.side);
  }
  if(P.wallConflict(l))throw Error('Kiriş bu kotta duvarın içinden geçiyor. Uç konumlarını veya üst kotu değiştirin.');
  if(P.rows().length>=80)throw Error('80 hat sınırına ulaşıldı.');
  for(const t of P.beams())if(Math.abs(t.z-l.z)<9.999&&(P.covers(a,b,t.p,t.q,5+t.w/2)||P.collision(a,b,t.p,t.q)))throw Error('Bu kotta başka bir kirişle çakışıyor.');
  P.edit(()=>{(G.opt.frameLines??=[]).push(l)});
  choose('pick');
  info('Kiriş · '+cm(round(L))+' cm'+(posts?' · '+l.count+' direk':' · Bağımsız')+(span.oblique?' · Eğik birleşimi kontrol edin.':''),span.oblique);
 }
 function split(a,p){
  const between=P.list().map(t=>({...t,...P.along(t,a,p)})).filter(t=>Math.abs(t.v)<.01&&t.u>.01&&t.u<t.L-.01).sort((a,b)=>a.u-b.u);
  return [a,...between,p];
 }
 function wall(p){
  if(p.bay&&!first){
   const heightCm=num('height',.1,+G.opt.h);
   const id=P.edit(()=>P.put(p.bay.a,p.bay.b,{heightCm}));
   ghost=null;show();
   const s=B.segments().find(q=>q.id===id);
   info(cm(B.layout(s).net)+' cm net · '+cm(heightCm)+' cm yükseklik');
   return;
  }
  if(!first){first=p;ghost=null;show();return}
  const a=first,h=num('height',.1,Number(G.opt.h));
  if(P.len(a,p)<.1)throw Error('Farklı bir bitiş noktası seçin.');
  const points=split(a,p);
  const cfg={heightCm:h};
  P.edit(()=>{
   for(let i=1;i<points.length;i++){
    const u=points[i-1],v=points[i];
    if(!P.span(u,v))throw Error('Direk yüzleri arasında yeterli yer yok.');
    P.put(u,v,cfg);
   }
  });
  chained=first=$('chain').checked?p:null;ghost=null;show();
  info((points.length-1)+' hat · '+cm(h)+' cm yükseklik. '+(first?'Devam et veya Esc ile bitir.':'Duvar eklendi.'));
 }
 function history(key){
  const active=mode;get(key+'Btn').click();if(mode)choose(active);else open(active);
 }
 function finish(){first=ghost=drag=null;show()}
 $('opening').onclick=()=>choose('opening');
 for(const mm of [60,100])$(String(mm)).onclick=()=>run(()=>{
  const t=current(),l=P.rows()[t?.i];
  if(mode!=='pick'||!l?.openingPost)return section(mm);
  if(l.side===mm)return;
  const prior=P.openingEnd(t,l.side);
  const q=prior?P.openingEnds(mm).find(e=>e.id===prior.id):t;
  P.edit(()=>P.update(t,xy(q),mm,t.top));
  choose('pick',t);
  info(t.code+' · Kesit '+mm+' × '+mm+' mm olarak güncellendi.');
 });
 $('area').onclick=()=>choose('area');
 for(const key in paths)$(key).onclick=()=>choose(key);
 $('done').onclick=close;
 $('more').onclick=()=>{close();PostPlan.open(dwg)};
 $('break').onclick=finish;
 $('height125').onclick=()=>{$('height').value='125';repaint()};
 $('start').onclick=()=>{const t=current();choose('wall');if(t)wall(t)};
 function changeWall(remove){
  const s=B.segments().find(s=>s.id===chosen?.id)||G.segs.find(s=>s.id===chosen?.id&&s.tip==='veranda');
  if(!s)throw Error('Duvarı yeniden seçin.');
  const c=remove?null:{heightCm:num('wh',.1,+G.opt.h),remainderFirst:!!s.balcony?.remainderFirst};
  if(s.bay){
   if(c){c.from=num('from',0);c.to=num('to',0)}
   B.setBay(s.id,c);
  }else P.edit(()=>{if(c)s.balcony=c;else delete s.balcony});
  choose('pick',null,remove?null:B.segments().find(v=>v.id===s.id));
 }
 $('height-all').onclick=()=>run(()=>{
  if(!chosen?.balcony||floor()!==currentFloor)throw Error('Bu katta bir balkon duvarı seçin.');
  const key=chosen.id,h=num('wh',.1,+G.opt.h);
  const message=B.applyHeight(h,key);
  chosen=B.segments().find(s=>s.id===key);
  $('wh').value=cm(h);
  $('from').value=cm(chosen.balcony.from||0);$('to').value=cm(chosen.balcony.to||0);
  info(message);repaint();
 });
 $('edit').onclick=()=>run(()=>changeWall(false));
 $('delete').onclick=()=>run(()=>changeWall(true));
 $('undo').onclick=()=>history('undo');$('redo').onclick=()=>history('redo');
 $('code').onchange=()=>choose('pick',P.list().find(t=>t.code===$('code').value));
 $('remove').onclick=()=>run(()=>{P.edit(()=>P.remove(current()));choose('pick')});
 $('reset').onclick=()=>run(()=>{const t=current();move(t,P.nominal(P.rows()[t.i],t.j))});
 $('apply').onclick=()=>run(()=>{const p={x:PlanOffset.read('x',num('x',-1e6)),y:PlanOffset.read('y',num('y',-1e6))};if(mode==='add'||mode==='opening')place(p);else move(current(),p,true)});
 box.onkeydown=e=>{if(e.key==='Enter'&&e.target.matches('input[type=text]')){e.preventDefault();e.stopPropagation();if(chosen)$('edit').click();else if(['pd-left','pd-right'].includes(e.target.id))$('distance').click();else if(mode!=='wall'&&mode!=='beam')$('apply').click();else canvas.focus()}};

 const stop=e=>{e.preventDefault();e.stopImmediatePropagation()};
 function down(e){
  if(!visible()||e.button!==0||e.target!==canvas)return;
  if(!mode&&(G.tool!=='sec'||get('psMeter')))return;
  const p=world(e),pt=nearest(P.list(),p,Math.max(9,5*sc())),wallHit=mode==='wall'?null:findWall(p);
  if(mode==='area'){
   stop(e);const r=V.hit(p,true);
   if(!r){info('Alanı listeden seçin veya yeşil bölgenin içine tıklayın.',true);return;}
   if(r.assigned)chooseArea(r);else run(()=>changeArea(r,true));
   return;
  }
  if(!mode&&!pt&&!wallHit&&!e.altKey&&!body.classList.contains('at-index')&&P.rows().some(l=>l.verandaFace)){
   const r=V.hit(p,false);
   if(r&&Math.hypot(p.x-r.x,p.y-r.y)*sc()<30&&planVisible('rooms')&&!TextNotes.hit(p)&&!Fixtures.hit(p)&&!(G.counters||[]).some(t=>Kitchen.effective(t).contains(p))){stop(e);open('area');chooseArea(r);return;}
  }
  const beam=!pt&&mode!=='opening'&&mode!=='wall'&&mode!=='beam'&&(!wallHit||mode==='add')&&!e.altKey&&P.beamAt(p,Math.max(5,7/sc()));

  if(!mode){
   if(!beam&&!pt&&!wallHit)return;
   open('pick');if(!mode)return;
  }
  stop(e);
  if(mode==='beam'){run(()=>lineBeam(snap(p,e.altKey)));return}
  if(beam){
   run(()=>{
    place(beam.p);
    const t=current();if(!t)return;
    drag={t,rail:P.track(t),x:p.x-t.x,y:p.y-t.y,at:p,id:e.pointerId};
    canvas.setPointerCapture(e.pointerId);
   });return;
  }
  if(mode==='pick'||pt&&(mode==='add'||mode==='opening')){
   if(!pt){choose('pick',null,wallHit);return}
   choose('pick',pt);
   drag={t:pt,rail:P.track(pt),x:p.x-pt.x,y:p.y-pt.y,at:p,id:e.pointerId};
   canvas.setPointerCapture(e.pointerId);
  }else run(()=>{const target=snap(p,e.altKey);if(mode==='add'||mode==='opening')place(target);else wall(target)});
 }
 function motion(e){
  if(!mode||e.target!==canvas||e.buttons&4)return;
  if(mode==='area'){stop(e);return;}
  stop(e);
  const p=world(e);
  if(drag){
   if(P.len(drag.at,p)*sc()<3&&!ghost)return;
   ghost=snap({x:p.x-drag.x,y:p.y-drag.y},e.altKey);
   const r=drag.rail;
   if(r&&$('axis').checked&&!e.altKey){
    const u=P.along(ghost,r.a,r.b).u;
    ghost=xy(P.at(r.a,r.b,u/r.L));
    showDist(r,ghost);
   }
   for(const k of ['x','y'])$(k).value=cm(PlanOffset.show(k,ghost[k]));
  }else ghost=mode==='pick'?nearest(P.list(),p):snap(p,e.altKey);
  repaint();
 }
 function up(e){
  if(!drag||drag.id!==e.pointerId)return;
  stop(e);
  const t=drag.t,p=ghost;drag=ghost=null;
  if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);
  if(p)run(()=>move(t,p));repaint();
 }
 window.addEventListener('pointerdown',down,true);
 window.addEventListener('pointermove',motion,true);
 window.addEventListener('pointerup',up,true);
 window.addEventListener('pointercancel',()=>{if(drag)finish()},true);
 canvas.addEventListener('pointerleave',()=>{if(mode&&!drag){ghost=null;repaint()}});
 for(const ev of ['mousedown','mouseup','click','dblclick','contextmenu'])window.addEventListener(ev,e=>{
  if(mode&&e.target===canvas&&e.button!==1){stop(e);if(ev==='contextmenu')first?finish():choose('pick')}
 },true);
 window.addEventListener('keydown',e=>{
  if(!mode||!visible())return;
  if(e.key==='Escape'){stop(e);if(first||drag)finish();else close();return;}
  if(e.target.matches('input,select,textarea'))return;
  if((e.ctrlKey||e.metaKey)&&['z','y'].includes(e.key.toLowerCase())){stop(e);history(e.shiftKey||e.key.toLowerCase()==='y'?'redo':'undo');return;}
  if(e.key==='Delete'){stop(e);if(current()&&mode==='pick')$('remove').click();return}
  if(e.key==='Enter'&&first){stop(e);finish()}
 },true);
 document.addEventListener('click',e=>{
  if(!mode||box.contains(e.target))return;
  if(e.target.closest('#undoBtn,#redoBtn,[data-at=undo],[data-at=redo]')){const old=mode;requestAnimationFrame(()=>{if(mode)choose(old);else if(visible())open(old)});return}
  if(e.target.closest('.tool-ribbon,#analysisTab,#commandInspectorToggle,#bOpen,#single-roof,#single-foundation,#psModel,#single-ceiling,#psClassic'))close();
 },true);
 function repaint(){if(!frame&&mode)frame=requestAnimationFrame(paint)}
 function paint(){
  frame=0;if(!mode)return;
  if(floor()!==currentFloor||PSMeasure.current()!=='plan'){close();return}
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return;
  const dpr=Math.min(2,devicePixelRatio);
  layer.width=w*dpr;layer.height=h*dpr;layer.style.width=w+'px';layer.style.height=h+'px';
  const c=layer.getContext('2d');c.scale(dpr,dpr);c.lineCap='round';
  const green='#007660',blue='#076dd1',amber='#b64c07';
  const line=(p,q,col,width,dash=[])=>{
   c.strokeStyle=col;c.lineWidth=width;c.setLineDash(dash);c.beginPath();c.moveTo(p.x,p.y);c.lineTo(q.x,q.y);c.stroke();c.setLineDash([]);
  };
  const dot=(p,r,col)=>{
   c.fillStyle=col;c.strokeStyle='white';c.lineWidth=1.8;c.beginPath();c.arc(p.x,p.y,r,0,Math.PI*2);c.fill();c.stroke();
  };
  const tag=(p,label,col,y=-30)=>{
   c.font='600 12px Segoe UI';const size=c.measureText(label).width+16,x=Math.max(3,Math.min(w-size-3,p.x-size/2)),v=Math.max(3,Math.min(h-25,p.y+y));
   c.fillStyle=col;c.beginPath();c.roundRect(x,v,size,22,5);c.fill();c.fillStyle='white';c.fillText(label,x+8,v+15);
  };
  if(mode==='area'){areaPreview(c);return;}
  const pts=P.list(),t=current(),hover=ghost&&toScreen(ghost);
  if(G.foundation?.landings.length){
   c.save();c.setLineDash([5,3]);c.lineWidth=1.35;c.strokeStyle=blue;
   for(const q of (window.FoundationAccess?.preview(drag?.t,ghost)||[]).reverse()){
    c.beginPath();q.poly.map(toScreen).forEach((v,i)=>i?c.lineTo(v.x,v.y):c.moveTo(v.x,v.y));c.closePath();
    if(q.kind==='foundationLanding'){c.fillStyle=blue+'12';c.fill()}
    c.stroke();
   }
   c.restore();
  }
  if(chosen){
   const l=B.layout(chosen);
   if(l){
    const a=toScreen(l.point(l.start)),b=toScreen(l.point(l.start+l.net));
    line(a,b,blue+'ac',Math.max(6,sc()*10));
    if(chosen.bay){
     const centers=VerandaArea.model().active.map(toScreen);
     const shift=p=>centers.some(q=>Math.abs(q.x-p.x)<66&&Math.abs(q.y-p.y+22)<29)?10:-33;
     tag(a,'A',blue,shift(a));tag(b,'B',blue,shift(b));
    }
   }
  }
  for(const row of P.rows())if(P.broken(row)){
   const ps=P.positions(row);for(let j=1;j<ps.length;j++)if([ps[j-1],ps[j]].some(p=>Math.abs(P.axis(row,p).v)>.001))line(toScreen(ps[j-1]),toScreen(ps[j]),amber,1.7,[6,5]);
  }
  if(ghost&&mode!=='pick'||ghost&&drag){
   if(ghost.lockx)line({x:hover.x,y:0},{x:hover.x,y:h},blue,1,[5,5]);
   if(ghost.locky)line({x:0,y:hover.y},{x:w,y:hover.y},blue,1,[5,5]);
  }
  if(drag&&ghost){
   const old=toScreen(t);line(old,hover,blue,2,[4,3]);
   for(const b of P.bays())if(b.links.includes(t.code)){
    const ref=b.cfg.a.line===P.rows()[t.i].planKey&&b.cfg.a.j===t.j?b.cfg.b:b.cfg.a;
    line(hover,toScreen(P.resolve(ref)),blue+'9c',Math.max(5,10*sc()));
   }
  }
  if(ghost?.bay&&!first){
   const slot=P.span(ghost.bay.a,ghost.bay.b);
   line(toScreen(slot.a),toScreen(slot.b),'#008769b0',Math.max(9,sc()*10));
   tag(toScreen(P.at(slot.a,slot.b,.5)),cm(slot.length)+' cm net',green,-42);
  }
  if(first&&mode==='beam'){
   const a=toScreen(first);dot(a,7,green);
   if(ghost){
    const slot=P.span(first,endPoint(ghost));
    if(slot){
     const b=toScreen(slot.b);line(toScreen(slot.a),b,green+'9e',Math.max(5,sc()*10));dot(b,6,green);
     tag(P.at(a,b,.5),cm(round(slot.length))+' cm',green,-33);
    }
   }
  }else if(first){
   const a=toScreen(first);
   if(ghost){
    const ps=split(first,ghost),spans=ps.slice(1).map((q,i)=>P.span(ps[i],q));
    if(spans.every(Boolean)){
     for(const s of spans)line(toScreen(s.a),toScreen(s.b),'#36c1a599',Math.max(8,sc()*10));
     line(a,hover,green,1.5,[5,4]);
     tag(P.at(a,hover,.5),(spans.length>1?spans.length+' hat · ':'')+cm(spans.reduce((n,q)=>n+q.length,0))+' cm net',green,-42);
    }
   }
   dot(a,9,blue);
  }
  for(const p of pts){
   const a=toScreen(p),hot=(p.code===t?.code||p.code===ghost?.code),col=hot?blue:green;
   dot(a,hot?8:6,col);
   if(hot||w>560&&sc()<1.05&&pts.length<16&&!pts.some(q=>q!==p&&Math.abs(q.x-p.x)*sc()<58&&Math.abs(q.y-p.y)*sc()<24))tag(a,p.code,col,P.rows()[p.i].openingPost?-37:12);
  }
  const rail=drag?.rail||P.track(t);
  if(rail){
   const center=drag&&ghost?ghost:t,mid=toScreen(center),vals=distances(rail,center);
   const endpoints=[toScreen(rail.a),toScreen(rail.b)];
   for(const [i,q] of endpoints.entries()){
    const dx=rail.horiz?0:30,dy=rail.horiz?-34:0;
    const a={x:mid.x+dx,y:mid.y+dy},b={x:q.x+dx,y:q.y+dy};
    line(mid,a,blue,1);line(a,b,blue,1.5);line(q,b,blue,1);
    const n=P.at(a,b,.5);
    if(rail.horiz)n.x=mid.x+(i?1:-1)*Math.max(44,Math.abs(n.x-mid.x));
    else n.y=mid.y+(i?1:-1)*Math.max(20,Math.abs(n.y-mid.y));
    tag(n,cm(vals[i])+' cm',blue,-11);
   }
  }
  if(isOpening()&&$('snap').checked){
   for(const e of P.openingEnds(drag?drag.t.side*10:chosenSide())){
    const v=toScreen(e);
    c.strokeStyle=green;c.lineWidth=2;c.beginPath();c.arc(v.x,v.y,10,0,Math.PI*2);c.stroke();
   }
  }
  if(hover&&!ghost.bay&&(mode!=='pick'||drag)){
   if(isOpening()){
    const d=Math.max(7,sc()*(drag?drag.t.side:chosenSide()/10));
    c.fillStyle=ghost.end?green:blue;c.fillRect(hover.x-d/2,hover.y-d/2,d,d);
    c.strokeStyle='white';c.lineWidth=1;c.strokeRect(hover.x-d/2+1,hover.y-d/2+1,d-2,d-2);
   }else dot(hover,7,blue);
   if(!rail&&(!first||!ghost.code&&mode!=='beam'))tag(hover,ghost.code||PlanOffset.label(ghost),blue,-37);
  }
 }
 window.addEventListener('resize',repaint);
 function veranda(id){
  const s=G.segs.find(s=>s.id===id&&s.tip==='veranda');if(!s)return;
  open('pick');if(mode)choose('pick',null,s);
 }
 // Selection must not call place(), which inserts an intermediate post on a left click.
 function inspectPoint(p){
  if(!visible()||drag||first)return false;
  const post=nearest(P.list(),p,Math.max(9,5*sc())),wall=findWall(p);
  const beam=!post&&!wall&&P.beamAt(p,Math.max(5,7/sc()));
  if(!post&&!wall&&!beam){
   if(TextNotes.hit(p)||Fixtures.hit(p)||(G.counters||[]).some(t=>Kitchen.effective(t).contains(p)))return false;
   const r=V.hit(p,true);
   if(!r)return false;
   if(!mode)open('area');
   if(!mode)return false;
   chooseArea(r);return true;
  }
  if(!mode)open('pick');
  if(!mode)return false;
  G.secili=null;G.seciliTip=null;G.selSegs=[];G.selPanels=[];G.panelAnchor=null;G.seciliDimRow=null;
  updateSidebar();draw();
  choose('pick',post,post?null:wall);
  if(beam){
   const bay=opening(p);
   const label=beam.side?'Yan kiriş':'Kiriş';
   info(label+(bay?' · Aks aralığı '+cm(P.len(bay.a,bay.b))+' cm':'')+' · Ara direk eklemek için kirişe sol tıklayın.');
  }
  return true;
 }
 return {open,close,inspectPoint,veranda,draw:repaint,get pending(){return !!(first&&first!==chained||drag)},get mode(){return mode}};
})();
