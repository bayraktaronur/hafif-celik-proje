(function(){
 'use strict';
 const $=id=>document.getElementById(id),D=DeskGeometry;
 const fmt=x=>Number.isFinite(x)?(Math.round(x*1e8)/1e8).toLocaleString('tr-TR',{maximumFractionDigits:state?.mode==='plan'?2:4,useGrouping:false}):'—';
 const screen=()=>$('foundationCanvas')?.getClientRects().length?'foundation':$('roofDialog').open?RoofStudio.currentMode():'plan';
 let frame=null,index=null,state=null,overlay,pane;
 const is3=()=>state?.mode==='3d';
 const canvas=()=>$(state.mode==='plan'?'cv':state.mode==='foundation'?'foundationCanvas':'roofCanvas');
 function remember(scene,project,w,h){frame={scene,project,w,h};index=null;window.PlanDesk?.schedule();}
 function project(p){
  if(is3())return frame?.project(p);
  if(state.mode==='plan')return toCv(p.x,p.y);
  return state.mode==='foundation'?FoundationUI.canvasPoint(p):RoofStudio.canvasPoint(p);
 }
 function candidates(mode){
  const list=[],add=(p,label)=>{if(D.xy(p))list.push({x:p.x,y:p.y,label});};
  function line(p,q,label){
   add(p,label);add(q,label);
   if(D.xy(p)&&D.xy(q))add({x:(p.x+q.x)/2,y:(p.y+q.y)/2},label+' · orta');
  }
  function ring(poly,label){poly?.forEach((p,i)=>line(p,poly[(i+1)%poly.length],label));}
  if(mode==='plan'){
   for(const p of PlanDimensions.candidates())add(p,p.label);
   for(const w of G.segs){
    const a=getNode(w.n1),b=getNode(w.n2);
    if(!a||!b)continue;
    line(a,b,'Duvar aksı');
    const d=D.between(a,b);
    if(!d?.plan)continue;
    for(const el of G.elemanlar||[]){
     if(el.segId!==w.id)continue;
     const ends=D.opening(a,b,el);
     if(ends)line(...ends,(el.tip_==='pencere'?'Pencere ':'Kapı ')+el.id+' · aks');
    }
   }
   for(const p of G.nodes)add(p,'Nokta '+p.id);
   for(const a of G.annotations||[]){
    if(!a.shape)continue;
    const t=(a.angle||0)*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
    const at=(x,y)=>({x:a.x+x*c-y*s,y:a.y+x*s+y*c});
    const w=a.w,h=a.h;
    if(a.shape==='line')line(at(0,0),at(w,0),a.dimKind?(window.AtelierMap?.linkedMeasure(a)?'Bağlı ölçü':'Sabit ölçü'):'Çizgi');
    else if(a.shape==='circle'){
     add(at(w/2,h/2),'Çember merkezi');
     for(const [dx,dy] of [[0,1],[1,0],[0,-1],[-1,0]])add(at(w/2+dx*w/2,h/2+dy*w/2),'Çember çeyreği');
    }else if(a.shape==='triangle')ring([at(w/2,0),at(w,h),at(0,h)],'Üçgen');
    else if(a.shape==='rect')ring([at(0,0),at(w,0),at(w,h),at(0,h)],'Dikdörtgen');
   }
  }else if(mode==='foundation'){
   const f=FoundationUI.getDraft();
   if(f){ring(f.outline,'Beton taslağı');
    if(f.outline?.length>=3){ring(FoundationData.boundary(f),'Beton sınırı');
     for(const l of f.landings||[])for(const [i,q] of EntryShape.parts(f,l).entries())ring(q.poly,i?'Basamak':'Sahanlık');}}
  }else if(mode==='ceiling'){
   const c=CeilingPanels.build();
   for(const s of c.surfaces)ring(s.poly,'Tavan');
   for(const l of c.lines)line(l.p,l.q,'Tavan kaydı');
  }else if(mode==='planRoof'){
   const model=RoofStudio.model();
   for(const e of model.edges)line(e.p,e.q,'Çatı izdüşümü');
   for(const f of model.faces)ring(f.poly,'Çatı izdüşümü');
  }
  return list;
 }
 function current(){const m=screen();return m==='plan'&&$('roofDialog').open?'planRoof':m;}
 function pick(clientX,clientY,free=false){
  const rect=canvas().getBoundingClientRect(),x=clientX-rect.left,y=clientY-rect.top;
  if(is3()){
   if(!frame||frame.scene.sheetView||frame.scene.purlinDetail)return null;
   if($('psAxis')?.checked){
    const t=window.PlanDesk?.project();
    if(!t)return null;
    const row=CompoundGable.frame(t,1).find(r=>r.trussKind==='head'),z=t.base+(+G.foundation?.height||0);
    return [row.p,row.q,row.extension].map((p,i)=>({...p,z:i===2?z-t.drop:z,label:['Sağ alın · başlangıç','Sağ alın · gövde sonu','Veranda · ön değer'][i]}))
     .map(p=>{const a=project(p);return {p,d:Math.hypot(a.x-x,a.y-y)};}).sort((a,b)=>a.d-b.d).find(s=>s.d<13)?.p;
   }
   index??=D.indexScene(frame.scene,frame.project,frame.w,frame.h);
   return index.pick(x,y);
  }
  if(planActive())return planPick(x,y,free);
  const near=[];
  for(const p of state.points){
   const q=project(p),ds=Math.hypot(q.x-x,q.y-y);
   if(ds<=12)near.push({p,ds});
  }
  near.sort((a,b)=>a.ds-b.ds);
  const seen=new Set();
  state.near=near.filter(({p})=>{
   const key=p.x.toFixed(6)+'/'+p.y.toFixed(6);
   if(seen.has(key))return false;
   seen.add(key);return true;
  });
  if(!state.cursor||Math.hypot(x-state.cursor.x,y-state.cursor.y)>2){state.cursor={x,y};state.cycle=0;}
  return state.near[state.cycle%(state.near.length||1)]?.p;
 }
 function close(){
  if(!state)return;
  state=null;index=null;overlay.remove();pane.remove();
  document.body.classList.remove('ps-measuring');$('psMeasure').setAttribute('aria-pressed','false');
 }
 function show(){
  const {a,b}=state;
  const text=p=>p?PlanOffset.label(p)+(is3()?' · Kot '+fmt(p.z):''):'—';
  for(const [key,p] of [['A',a],['B',b]]){
   $('psPoint'+key).textContent=key+'   '+text(p);
   $('psLabel'+key).textContent=p?.label||'';
  }
  const d=D.between(a,b);
  $('psDistance').textContent=d?fmt(d.length)+' cm':a?'B noktasını seç':'A noktasını seç';
  $('psDelta').textContent=d?'Yatay '+fmt(d.dx)+'   Düşey '+fmt(d.dy)+(is3()?'   Kot farkı '+fmt(d.dz)+'\nYatay '+fmt(d.plan)+' cm':'')+(d.angle===null?'':'   Plan açısı '+fmt(d.angle)+'°'):'';
  $('psNext').disabled=!b;
  if($('psKeep'))$('psKeep').disabled=!d||d.plan<.01;
  $('psReference').value='';$('psDifference').textContent='';
  $('psHover').textContent='Bir köşeye yaklaşın';
  for(const [key,p] of [['A',a],['B',b]])for(const k of is3()?'xyz':'xy')$('ps'+key+k).value=p?String(PlanOffset.show(k,p[k])).replace('.',','):'';
  state.dirty=true;if(planActive())updatePlan();
 }
 function accept(p){if(planActive())return planAccept(p);if(!state.a||state.b){state.a=p;state.b=null;}else state.b=p;show();}
 function paint(){
  if(!state)return;
  if(current()!==state.mode||state.nodes!==G.nodes||!canvas().getClientRects().length||document.querySelector('dialog:modal')||is3()&&!physical()){close();return;}
  const r=canvas().getBoundingClientRect(),{a,b,hover}=state;
  const pts=[a,b,hover].map(p=>p&&project(p));
  const sig=JSON.stringify([r.left,r.top,r.width,r.height,pts]);
  if($('psAxis')?.checked&&!$('psDim')?.checked){close();return;}
  if(state.dirty||sig!==state.sig){
   state.sig=sig;state.dirty=false;
   Object.assign(overlay.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'});
   if(planActive()){paintPlan(r);requestAnimationFrame(paint);return;}
   const [p,q]=pts;
   const mark=(v,name,col)=>!v?'':'<circle cx="'+v.x+'" cy="'+v.y+'" r="5.5" fill="'+col+'" stroke="white" stroke-width="2"/><text x="'+(v.x+8)+'" y="'+(v.y-8)+'" fill="'+col+'">'+name+'</text>';
   let s='';
   if(p&&q){
    const line='<line x1="'+p.x+'" y1="'+p.y+'" x2="'+q.x+'" y2="'+q.y+'" ';
    s=line+'stroke="white" stroke-width="5"/>'+line+'stroke="#0a6ccb" stroke-width="2.5"/><text text-anchor="middle" x="'+(p.x+q.x)/2+'" y="'+((p.y+q.y)/2-10)+'" fill="#054c8c">'+fmt(D.between(a,b).length)+' cm</text>';
   }
   overlay.innerHTML=s+mark(p,'A','#0d6cc8')+mark(q,'B','#bf4d09')+mark(pts[2],!a||b?'A':'B','#087755');
  }
  requestAnimationFrame(paint);
 }
 function physical(){
  const mode=$('bMode')?.value;
  return (!mode||mode==='all'||mode==='level'||!$('bMode').getClientRects().length)&&!frame?.scene.sheetView&&!frame?.scene.purlinDetail;
 }
 // The plan uses physical surfaces. The other views keep their own XYZ pickers.
 const modes={clear:'Net aralık',smart:'Köşe ve yüz',axis:'Aks · H / U',free:'İki nokta',panel:'Tek pano',opening:'Kapı / pencere'};
 const guides={smart:'Köşe, ürün kenarı, merkez veya gider seçin.',clear:'Duvar yüzü veya ürün kenarı seçin.',axis:'Duvar aksı, H veya çektirme U merkezi seçin.',panel:'Boyunu görmek için bir pano seçin.',opening:'Bir kapı veya pencere boşluğunu seçin.',free:'Planda herhangi iki noktayı seçin.'};
 const planActive=()=>state?.mode==='plan';
 const cm=v=>fmt(v*(state.mm?10:1))+(state.mm?' mm':' cm');
 const direction=()=>state.orient||'auto';
 function planPick(x,y,free=false){
   const q=toCm(x,y),type=free&&['smart','axis'].includes(state.type)?'free':state.type;
   if(!state.cursor||Math.hypot(x-state.cursor.x,y-state.cursor.y)>2){state.cursor={x,y};state.cycle=0;}
   state.near=PlanRuler.nearest(state.model,q,sc(),type,state.b?null:state.a,state.extra);
   state.inOpening=type==='clear'&&!state.near.length&&PlanRuler.inOpening(state.model,q,sc());
   return state.near[state.cycle%(state.near.length||1)]?.p||null;
 }
 function measured(a,b,orient){
   const d=D.between(a,b);if(!d)return null;
   const kind=orient==='auto'?Math.abs(d.dy)<.000001?'horizontal':Math.abs(d.dx)<.000001?'vertical':'aligned':orient;
   const value=kind==='horizontal'?Math.abs(d.dx):kind==='vertical'?Math.abs(d.dy):d.plan;
   return {...d,kind,value,title:{horizontal:'Yatay',vertical:'Düşey',aligned:'Doğrudan'}[kind]};
 }
 function single(p){
   const row=p.row,opening=p.kind==='opening';
   const mk=(pos,name)=>({...pos,label:row.label+' · '+name,ids:row.ids,kind:p.kind+'End',edge:row});
   return {a:mk(row.a,'başlangıç'),b:mk(row.b,'bitiş'),row,title:opening?row.label:'Pano yerleşimi',orientation:'auto'};
 }
 function pair(p){
   if(p?.row&&['panel','opening'].includes(state.type))return single(p);
   if(!state.a||state.b||!p)return null;
   if(state.type==='clear'){
     const c=PlanRuler.clearance(state.a,p,state.model);if(!c)return null;
     c.title=c.alongWall?'Duvar boyunca':c.blocked||c.between?.length?'Seçili yüzler arası':!c.shared?'Net · izdüşüm':c.product?'Kenardan kenara':'İçten içe net';return c;
   }
   return {a:state.a,b:p};
 }
 function result(pending=false){
   const z=state.b?{a:state.a,b:state.b,...state.info}:pending?pair(state.hover):null;if(!z)return null;
   return {...z,d:measured(z.a,z.b,z.orientation||direction())};
 }
 function planReset(){
   Object.assign(state,{a:null,b:null,hover:null,near:[],cycle:0,info:null,chain:[],placing:false});show();
 }
 function planAccept(p){
   const z=pair(p);
   if(z){
     const {a,b,...info}=z;
     if(PlanRuler.dist(a,b)<.00001){$('psHover').textContent='Aynı noktayı seçtiniz. Farklı bir uç seçin.';return;}
     Object.assign(state,{a,b,info});
   }else if(state.a&&!state.b&&state.type==='clear'){
     $('psHover').textContent='Paralel bir kenar veya aynı yüz üzerinde başka bir nokta seçin.';return;
   }else Object.assign(state,{a:p,b:null,info:null,chain:[]});
   show();
 }
 function updatePlan(pending=false){
   const z=result(pending),d=z?.d,t=state.type,quick=t==='panel'||t==='opening';
   const endpoints=[z?.a||state.a,z?.b||state.b];
   $('qrResult').classList.toggle('qr-blocked',!!(z?.blocked||z?.between?.length));
   for(let i=0;i<2;i++){
     const k=i?'B':'A',p=endpoints[i];
     $('psPoint'+k).textContent=p?.label||(!i?'Başlangıç':'Bitiş');
     $('psLabel'+k).textContent='';
   }
   $('psDistance').textContent=d?cm(d.value):quick?(t==='panel'?'Pano seçin':'Açıklık seçin'):state.a?'İkinci yeri seçin':'Başlangıcı seçin';
   $('qrTitle').textContent=d?(!state.b?'Önizleme · ':'')+(z.title||d.title):guides[t];
   const details=[];
   if(d){
     if(z.axis!=null)details.push('Aks '+cm(z.axis),z.blocked?'Arada duvar var':z.shared?'Karşılıklı yüzler':d.title+' izdüşüm');
     else if(z.product||z.alongWall)details.push(z.blocked?'Arada duvar var':d.title+(z.shared===false?' izdüşüm':' mesafe'));
     else if(z.row&&t==='panel'){
       details.push(z.row.label,'Kalınlık '+cm(z.row.k));
       if(!z.row.acik&&z.row.clear>0)details.push('Net '+cm(z.row.clear),'Aks '+cm(z.row.axis));
       if(z.row.acik)details.push('Boşluk için Kapı / pencere seçin');
       if(!z.row.acik)details.push(z.row.cut!=null?'Katalog kesimi '+fmt(z.row.cut)+' mm':'Kesim teyit bekliyor');
     }else if(t!=='opening'){
       details.push('Yatay '+cm(Math.abs(d.dx)),'Düşey '+cm(Math.abs(d.dy)));
       if(d.kind!=='aligned'&&Math.abs(d.plan-d.value)>.00001)details.push('Doğrudan '+cm(d.plan));
       if(d.kind==='aligned'&&d.angle!==null)details.push(fmt(d.angle)+'°');
     }
     if(z.between?.length)details.push('Arada '+z.between.join(', ')+' var');
     if(d.value<.01)details.push('Bu yönde mesafe yok');
   }
   $('psDelta').textContent=details.join('  ·  ');
   const chained=state.chain.length;
   $('qrTotal').textContent=chained?'Zincir · '+(chained+(state.b?1:0))+' ölçü · '+cm(state.chain.reduce((sum,t)=>sum+t,0)+(state.b?d.value:0)):'';
   $('psKeep').disabled=!state.b||!d||d.value<.01;
   $('qrPlacement').hidden=$('psKeep').disabled;
   $('psNext').disabled=$('psKeep').disabled||!!z?.orientation;
   $('qrOrientation').hidden=quick||t==='clear';
   $('qrManual').hidden=quick||t==='clear';
   for(const b of pane.querySelectorAll('[data-ruler]'))b.setAttribute('aria-pressed',String(b.dataset.ruler===t));
   for(const b of pane.querySelectorAll('[data-direction]'))b.setAttribute('aria-pressed',String(b.dataset.direction===direction()));
   $('qrUnit').textContent=state.mm?'mm':'cm';
   if(!pending){
     $('psHover').textContent=state.b?'Yeni ölçü için başka bir noktaya tıklayın.':'Tab ile hedef değiştirin.'+(['smart','axis'].includes(t)?' Alt ile serbest seçin.':'');
     if($('psReference').value)$('psReference').oninput();
   }
   state.dirty=true;
 }
 function planHover(p){
   if(!state.b)updatePlan(true);
   if(state.inOpening){$('psHover').textContent='Burada açıklık var. Dolu yüzü veya Kapı / pencere seçeneğini kullanın.';return;}
   $('psHover').textContent=p?p.label+(state.near.length>1?' · Tab '+(state.cycle+1)+'/'+state.near.length:''):guides[state.type];
   if(p&&state.a&&!state.b&&state.type==='clear'&&!pair(p))$('psHover').textContent='Aynı yüz boyunca veya karşı kenara ölçün.';
 }
 function planPane(){
   state.model=PlanRuler.collect();
   state.extra=state.points.filter(p=>/Çizgi|Çember|Üçgen|Dikdörtgen|Sabit ölçü|Bağlı ölçü/.test(p.label));
   state.type='smart';state.orient='auto';state.chain=[];
   pane.classList.add('qr-plan');
   pane.querySelector('header b').textContent='Planda ölç';
   $('psMove').insertAdjacentHTML('beforebegin','<button id="qrUnit" title="Sonucu cm veya mm göster">cm</button>');
   const button=(key,value,text)=>'<button data-'+key+'="'+value+'" type="button">'+text+'</button>';
   const switches='<div id="qrModes">'+Object.entries(modes).filter(([k])=>k!=='panel'||state.model.pref).map(([k,v])=>button('ruler',k,v)).join('')+'</div>'+
     '<div id="qrOrientation">'+Object.entries({auto:'Oto',horizontal:'Yatay',vertical:'Düşey',aligned:'Çapraz'}).map(([k,v])=>button('direction',k,v)).join('')+'</div>';
   pane.querySelector('header').insertAdjacentHTML('afterend',switches+'<div id="qrResult"><div id="qrTitle"></div></div><div id="qrEnds"></div>');
   $('qrResult').append($('psDistance'),$('psDelta'));
   $('qrResult').insertAdjacentHTML('beforeend','<div id="qrTotal"></div>');
   const caption=pane.querySelector('header ~ small');caption.hidden=true;caption.style.display='none';
   for(const k of ['A','B']){
     const row=document.createElement('div'),badge=document.createElement('b'),group=document.createElement('div');
     badge.textContent=k;group.append($('psPoint'+k),$('psLabel'+k));row.append(badge,group);$('qrEnds').append(row);
   }
   $('qrEnds').before(caption);
   $('psKeep').textContent='Ölçüyü plana ekle';
   $('psReset').textContent='Yeni ölçü';
   $('psEnd').setAttribute('aria-label','Ölçümü kapat');
   $('psMove').setAttribute('aria-label','Ölçü panelini karşı tarafa al');
   $('qrUnit').setAttribute('aria-label','Santimetre ve milimetre arasında geç');
   const actions=$('psNext').parentElement;actions.id='qrActions';
   actions.prepend($('psKeep'));$('psHover').after(actions);
   actions.insertAdjacentHTML('beforebegin','<div id="qrPlacement" hidden><label>Çizgi aralığı <input type="number" id="qrGap" min="1" max="1000" step="any" value="32"> cm</label><button type="button" id="qrFlip">Tarafı değiştir</button></div>');
   state.offset=32;
   const gap=$('qrGap');
   gap.oninput=()=>{if(gap.valueAsNumber>=1&&gap.valueAsNumber<=1000){state.offset=Math.sign(state.offset)*gap.valueAsNumber;state.dirty=true}};
   gap.onchange=()=>{gap.value=Math.abs(state.offset)};
   $('qrFlip').onclick=()=>{state.offset*=-1;state.dirty=true};
   const details=pane.querySelectorAll('details');details[0].id='qrManual';
   details[0].querySelector('summary').textContent='Kenardan ölçü gir · cm';
   pane.lastElementChild.textContent='Esc ile çık · Yalnız plana eklediğiniz ölçüler kaydedilir.';
   $('qrUnit').onclick=()=>{state.mm=!state.mm;updatePlan(true);};
   for(const b of pane.querySelectorAll('[data-ruler]'))b.onclick=()=>{state.type=b.dataset.ruler;state.orient='auto';planReset();};
   for(const b of pane.querySelectorAll('[data-direction]'))b.onclick=()=>{state.orient=b.dataset.direction;updatePlan();};
 }
 function paintPlan(r){
   const z=result(true),d=z?.d,hover=state.hover;
   const s=[],a=z?.a||state.a,b=z?.b||state.b;
   const line=(p,q,col,w,extra='')=>'<line x1="'+p.x+'" y1="'+p.y+'" x2="'+q.x+'" y2="'+q.y+'" stroke="'+col+'" stroke-width="'+w+'" '+extra+'/>';
   function highlight(e){
     if(e)s.push(line(project(e.a),project(e.b),'#008874',4,'opacity=".72" stroke-linecap="round"'));
   }
   if(hover?.edge)highlight(hover.edge);
   if(hover?.part&&!z)highlight(hover.part);
   if(hover?.row&&hover.kind!=='clear')highlight(hover.row);
   if(a?.edge)highlight(a.edge);
   if(b?.edge&&a?.edge!==b.edge)highlight(b.edge);
   const dot=(n,k,color)=>{
     if(!n)return;
     const p=project(n);
     s.push('<circle cx="'+p.x+'" cy="'+p.y+'" r="5" fill="'+color+'" stroke="#fff" stroke-width="2"/><text x="'+(p.x+8)+'" y="'+(p.y-9)+'" fill="'+color+'">'+k+'</text>');
   };
   if(d&&d.value>.000001){
     const p=project(a),q=project(b);
     const geom=PlanDimensions.geometry(planDimension(a,b,d)),u=project(geom.u),v=project(geom.v);
     for(const [m,n] of [[p,u],[q,v]])s.push(line(m,n,'#246294',1.2,'stroke-dasharray="4 3"'));
     s.push(line(u,v,'white',5),line(u,v,'#0962aa',2.3));
     const length=Math.hypot(v.x-u.x,v.y-u.y),nx=-(v.y-u.y)/length,ny=(v.x-u.x)/length;
     for(const c of [u,v])s.push(line({x:c.x-5*nx,y:c.y-5*ny},{x:c.x+5*nx,y:c.y+5*ny},'#0962aa',2));
     const label=cm(d.value),w=Math.max(62,label.length*8+14),m=PlanRuler.mid(u,v);
     if(length<w+15)m.y-=22;
     const x=Math.min(r.width-w/2-3,Math.max(w/2+3,m.x)),y=Math.min(r.height-15,Math.max(15,m.y));
     s.push('<rect x="'+(x-w/2)+'" y="'+(y-12)+'" width="'+w+'" height="24" rx="5" fill="#074979"/><text text-anchor="middle" x="'+x+'" y="'+(y+4.5)+'" fill="white" style="stroke:none">'+label+'</text>');
   }
   dot(a,'A','#0d6cc8');dot(b,'B','#bf4d09');
   if(hover&&(!z||state.b)&&(!b||PlanRuler.dist(hover,b)>.001))dot(hover,state.a&&!state.b?'B':'A','#087755');
   overlay.innerHTML=s.join('');
 }
 function planDimension(a,b,d){
   return {shape:'line',dimKind:d.kind,dimOffset:state.offset,divide:false,x:a.x,y:a.y,w:d.plan,h:0,angle:(d.angle+360)%360,size:12,text:'',style:'solid',color:'#a9dce8',showDims:true};
 }
 function keepPlan(){
   const z=result();if(!z||z.d.value<.01)return;
   const {a,b,d}=z;
   const note={...planDimension(a,b,d),id:'dim-'+crypto.randomUUID()};
   window.AtelierMap?.bind(note,a,b,G);
   if(!Studio.edit(()=>G.annotations.push(note)))return;
   close();setTool('sec');draw();
   Studio.toast(window.AtelierMap?.linkedMeasure(note)?'Ölçü ürüne bağlandı. Taşıdığınızda güncellenir.':'Ölçü eklendi · '+fmt(d.value)+' cm.');
 }

 function open(){
  if(state)return close();
  const mode=current();
  if(!['foundation','plan','planRoof','ceiling','3d'].includes(mode)||mode==='3d'&&(!frame||!physical())){
   alert('Ölçmek için planı veya 3D’de tüm binayı açın. Ayrılmış katlar ve detay görünümleri montaj konumunu değiştirebilir.');return;
  }
  if(mode==='plan'&&G.tool!=='sec')setTool('sec');
  const points=candidates(mode);
  state={mode,nodes:G.nodes,points};
  pane=document.createElement('section');pane.className='ps-box ps-meter';pane.id='psMeter';
  overlay=document.createElementNS('http://www.w3.org/2000/svg','svg');overlay.id='psRuler';
  const keys=is3()?'xyz':'xy';
  pane.innerHTML='<header><b>İki nokta · '+(is3()?'3D':'Planda')+'</b><button id="psMove" title="Diğer tarafa al">⇄</button><button id="psEnd">Kapat</button></header>'+
    '<small>'+'Sol ve üst akstan · cm'+(is3()?' · Sahne kotu':'')+'</small>'+
    (is3()&&$('psDim')?.checked&&document.body.classList.contains('ps-simple')?'<label><input id="psAxis" type="checkbox" checked> Sağ alın aksına yakala</label><small>Kaplamayı ölçmek için kapatın.</small>':'')+
    '<div id="psPointA"></div><small id="psLabelA"></small><div id="psPointB"></div><small id="psLabelB"></small>'+
    '<strong id="psDistance" aria-live="polite"></strong><div id="psDelta"></div><div id="psHover"></div>'+
    '<details><summary>Kenardan ölçü gir</summary><form>'+['A','B'].map(n=>'<label>'+n+[...keys].map(k=>'<input id="ps'+n+k+'" inputmode="decimal" required aria-label="'+n+' '+({x:'Soldan',y:'Üstten',z:'Kot'})[k]+'" placeholder="'+({x:'Soldan',y:'Üstten',z:'Kot'})[k]+'">').join('')+'</label>').join('')+'<button>Hesapla</button></form></details>'+
    '<details><summary>Paftayla karşılaştır</summary><input id="psReference" aria-label="Pafta ölçüsü" placeholder="Pafta ölçüsü (cm)" inputmode="decimal"><div id="psDifference"></div></details>'+
    (mode==='plan'?'<button id="psKeep">Plana ölçü ekle</button>':'')+
    '<div><button id="psNext" >B’den devam</button> <button id="psReset">Sıfırla</button></div>'+
    '<small>Model ölçüsü · İmalat teyidi ayrıca gerekir. Esc ile çık.</small>';
  document.body.append(overlay,pane);document.body.classList.add('ps-measuring');$('psMeasure').setAttribute('aria-pressed','true');
  if(planActive())planPane();
  if($('psAxis'))$('psAxis').onchange=()=>$('psReset').click();
  $('psReference').oninput=()=>{
   const m=planActive()?result()?.d:D.between(state.a,state.b),ref=D.decimal($('psReference').value);
   $('psDifference').textContent=!m?'Önce iki nokta seçin.':ref===null||ref<0?'Pafta uzunluğunu girin.':'Model − pafta   '+fmt((m.value??m.length)-ref)+' cm'+(is3()?' · Yatay fark '+fmt(m.plan-ref)+' cm':'');
  };
  if($('psKeep'))$('psKeep').onclick=()=>{
   if(planActive())return keepPlan();
   const {a,b}=state,d=D.between(a,b);
   if(!d||d.plan<.01)return;
   const note={id:'dim-'+crypto.randomUUID(),shape:'line',dimKind:'aligned',dimOffset:32,divide:false,x:a.x,y:a.y,w:d.plan,h:0,angle:(d.angle+360)%360,size:12,text:'',style:'solid',color:'#a9dce8',showDims:true};
   window.AtelierMap?.bind(note,a,b,G);
   Studio.edit(()=>G.annotations.push(note));close();setTool('sec');draw();
   Studio.toast('Ölçü eklendi. Duvarı taşırsanız bu sabit ölçüyü yeniden kontrol edin.');
  };
  $('psMove').onclick=()=>pane.classList.toggle('other');
  $('psEnd').onclick=close;
  $('psNext').onclick=()=>{if(planActive()){state.chain.push(result().d.value);state.info=null;state.hover=null;}state.a=state.b;state.b=null;show();};
  $('psReset').onclick=()=>{if(planActive())return planReset();state.a=state.b=state.hover=null;show();};
  pane.querySelector('form').onsubmit=e=>{
   e.preventDefault();
   const [a,b]=['A','B'].map(n=>Object.fromEntries([...keys].map(k=>[k,PlanOffset.read(k,D.decimal($('ps'+n+k).value))])));
   if(!D.between(a,b)){$('psHover').textContent='Her kutuya geçerli bir sayı girin.';return;}
   if(planActive()){state.chain=[];state.info=null;state.hover=null;}a.label=b.label='Elle girildi';state.a=a;state.b=b;show();
  };
  show();paint();
 }
 window.addEventListener('pointerdown',e=>{
  if(state&&!pane.contains(e.target)&&e.target!==canvas()&&!e.target.closest('#psMeasure'))close();
 },true);
 function hoverHint(p){
  if(planActive()){state.dirty=true;return planHover(p);}
  const tip=!is3()&&state.near?.length>1?' · Tab ile değiştir':'';
  $('psHover').textContent=p?p.label+' · '+PlanOffset.label(p)+(is3()?' · Kot '+fmt(p.z):'')+tip:'Yakalama yok · Yaklaşın veya mesafe yazın';
 }
 function pointer(e){
  if(state&&e.type==='pointermove'&&e.target!==canvas()&&state.hover){state.hover=null;state.dirty=true;if(planActive())updatePlan(true);$('psHover').textContent=planActive()?guides[state.type]:'Bir köşeye yaklaşın';}
  if(!state||e.target!==canvas()||e.button>0||(e.buttons&4))return;
  e.stopImmediatePropagation();
  if(e.type==='pointerdown'||e.type==='pointermove'){
   const p=pick(e.clientX,e.clientY,e.altKey);
   state.hover=p;
   if(p&&e.type==='pointerdown'){accept(p);state.hover=null;state.cycle=0;}
   if(e.type==='pointermove'||(!p&&planActive()))hoverHint(p);
  }
  if(e.cancelable)e.preventDefault();
 }
 for(const event of ['pointerdown','pointermove','pointerup','mousedown','mousemove','mouseup','click','dblclick'])window.addEventListener(event,pointer,true);
 window.addEventListener('keydown',e=>{
  if(!state)return;
  if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();close();}
  else if(e.key==='Tab'&&!is3()&&state.hover&&state.near?.length>1&&!e.target.matches('input,textarea,select')){
   e.preventDefault();e.stopImmediatePropagation();
   state.cycle=(state.cycle+(e.shiftKey?-1:1)+state.near.length)%state.near.length;
   state.hover=state.near[state.cycle].p;hoverHint(state.hover);
  }
  else if(pane.contains(e.target))e.stopImmediatePropagation();
  else if(e.key!=='Shift'&&e.key!=='Control'&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&e.key!=='Tab'&&!e.target.closest('input,select,textarea,button')){
   e.stopImmediatePropagation();e.preventDefault();
  }
 },true);
 window.PSMeasure={get pending(){return planActive()&&!!(state.a||state.b)},frame:remember,scenePoint:p=>frame?.project(p),open,close,current,candidates,project,pick,fmt,get result(){const z=planActive()?result():null;return z?{...z.d,length:z.d.value,axis:z.axis,shared:z.shared,blocked:z.blocked}:state&&D.between(state.a,state.b);}};
})();
