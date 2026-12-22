(function(){
 'use strict';
 const $=id=>document.getElementById(id),D=DeskGeometry;
 const fmt=x=>Number.isFinite(x)?x.toLocaleString('tr-TR',{maximumFractionDigits:4,useGrouping:false}):'—';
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
    if(a.shape==='line')line(at(0,0),at(w,0),a.dimKind?'Sabit ölçü':'Çizgi');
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
     for(const l of f.landings||[])ring(FoundationData.rect(f,l,0,l.depth),'Sahanlık');}}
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
 function pick(clientX,clientY){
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
  const text=p=>p?[p.x,p.y,...(is3()?[p.z]:[])].map(fmt).join('  /  '):'—';
  for(const [key,p] of [['A',a],['B',b]]){
   $('psPoint'+key).textContent=key+'   '+text(p);
   $('psLabel'+key).textContent=p?.label||'';
  }
  const d=D.between(a,b);
  $('psDistance').textContent=d?fmt(d.length)+' cm':a?'B noktasını seç':'A noktasını seç';
  $('psDelta').textContent=d?'ΔX '+fmt(d.dx)+'   ΔY '+fmt(d.dy)+(is3()?'   ΔZ '+fmt(d.dz)+'\nYatay '+fmt(d.plan)+' cm':'')+(d.angle===null?'':'   Plan açısı '+fmt(d.angle)+'°'):'';
  $('psNext').disabled=!b;
  if($('psKeep'))$('psKeep').disabled=!d||d.plan<.01;
  $('psReference').value='';$('psDifference').textContent='';
  $('psHover').textContent='Bir köşeye yaklaşın';
  for(const [key,p] of [['A',a],['B',b]])for(const k of is3()?'xyz':'xy')$('ps'+key+k).value=p?String(p[k]).replace('.',','):'';
  state.dirty=true;
 }
 function accept(p){if(!state.a||state.b){state.a=p;state.b=null;}else state.b=p;show();}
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
    '<small>'+keys.toUpperCase().split('').join(' / ')+' · cm'+(is3()?' · Sahne kotu':' · İzdüşüm · +Y aşağı')+'</small>'+
    (is3()&&$('psDim')?.checked&&document.body.classList.contains('ps-simple')?'<label><input id="psAxis" type="checkbox" checked> Sağ alın aksına yakala</label><small>Kaplamayı ölçmek için kapatın.</small>':'')+
    '<div id="psPointA"></div><small id="psLabelA"></small><div id="psPointB"></div><small id="psLabelB"></small>'+
    '<strong id="psDistance" aria-live="polite"></strong><div id="psDelta"></div><div id="psHover"></div>'+
    '<details><summary>Koordinat gir</summary><form>'+['A','B'].map(n=>'<label>'+n+[...keys].map(k=>'<input id="ps'+n+k+'" inputmode="decimal" required aria-label="'+n+' '+k+'" placeholder="'+k.toUpperCase()+'">').join('')+'</label>').join('')+'<button>Hesapla</button></form></details>'+
    '<details><summary>Paftayla karşılaştır</summary><input id="psReference" aria-label="Pafta ölçüsü" placeholder="Pafta ölçüsü (cm)" inputmode="decimal"><div id="psDifference"></div></details>'+
    (mode==='plan'?'<button id="psKeep">Plana ölçü ekle</button>':'')+
    '<div><button id="psNext" >B’den devam</button> <button id="psReset">Sıfırla</button></div>'+
    '<small>Model ölçüsü · İmalat teyidi ayrıca gerekir. Esc ile çık.</small>';
  document.body.append(overlay,pane);document.body.classList.add('ps-measuring');$('psMeasure').setAttribute('aria-pressed','true');
  if($('psAxis'))$('psAxis').onchange=()=>$('psReset').click();
  $('psReference').oninput=()=>{
   const m=D.between(state.a,state.b),ref=D.decimal($('psReference').value);
   $('psDifference').textContent=!m?'Önce iki nokta seçin.':ref===null||ref<0?'Pafta uzunluğunu girin.':'Model − pafta   '+fmt(m.length-ref)+' cm'+(is3()?' · Yatay fark '+fmt(m.plan-ref)+' cm':'');
  };
  if($('psKeep'))$('psKeep').onclick=()=>{
   const {a,b}=state,d=D.between(a,b);
   if(!d||d.plan<.01)return;
   const note={id:'dim-'+crypto.randomUUID(),shape:'line',dimKind:'aligned',dimOffset:32,divide:false,x:a.x,y:a.y,w:d.plan,h:0,angle:(d.angle+360)%360,size:12,text:'',style:'solid',color:'#a9dce8',showDims:true};
   window.AtelierMap?.bind(note,a,b,G);
   Studio.edit(()=>G.annotations.push(note));close();setTool('sec');draw();
   Studio.toast('Ölçü eklendi. Duvarı taşırsanız bu sabit ölçüyü yeniden kontrol edin.');
  };
  $('psMove').onclick=()=>pane.classList.toggle('other');
  $('psEnd').onclick=close;
  $('psNext').onclick=()=>{state.a=state.b;state.b=null;show();};
  $('psReset').onclick=()=>{state.a=state.b=state.hover=null;show();};
  pane.querySelector('form').onsubmit=e=>{
   e.preventDefault();
   const [a,b]=['A','B'].map(n=>Object.fromEntries([...keys].map(k=>[k,D.decimal($('ps'+n+k).value)])));
   if(!D.between(a,b)){$('psHover').textContent='Her kutuya geçerli bir sayı girin.';return;}
   a.label=b.label='Elle girildi';state.a=a;state.b=b;show();
  };
  show();paint();
 }
 window.addEventListener('pointerdown',e=>{
  if(state&&!pane.contains(e.target)&&e.target!==canvas()&&!e.target.closest('#psMeasure'))close();
 },true);
 function hoverHint(p){
  const tip=!is3()&&state.near?.length>1?' · Tab ile değiştir':'';
  $('psHover').textContent=p?p.label+' · '+[p.x,p.y,...(is3()?[p.z]:[])].map(fmt).join(' / ')+tip:'Yakalama yok · Yaklaşın veya koordinat girin';
 }
 function pointer(e){
  if(state&&e.type==='pointermove'&&e.target!==canvas()&&state.hover){state.hover=null;$('psHover').textContent='Bir köşeye yaklaşın';}
  if(!state||e.target!==canvas()||e.button>0||(e.buttons&4))return;
  e.stopImmediatePropagation();
  if(e.type==='pointerdown'||e.type==='pointermove'){
   const p=pick(e.clientX,e.clientY);
   state.hover=p;
   if(p&&e.type==='pointerdown'){accept(p);state.hover=null;state.cycle=0;}
   if(e.type==='pointermove')hoverHint(p);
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
 window.PSMeasure={frame:remember,scenePoint:p=>frame?.project(p),open,close,current,candidates,project,pick,fmt,get result(){return state&&D.between(state.a,state.b);}};
})();
