// Plan-only measurement tools. Values stay in centimetres until displayed.
(()=>{
 'use strict';
 const $=id=>document.getElementById(id),eps=1e-6;
 const units=new Intl.NumberFormat('tr-TR',{maximumFractionDigits:2,useGrouping:false});
 const fmt=n=>units.format(Math.round(n*1e8)/1e8);
 const sides=[['top','Üst','y',-1],['right','Sağ','x',1],['bottom','Alt','y',1],['left','Sol','x',-1]];
 const available=f=>!!f&&BathFittings.types.includes(f.kind);
 const title=f=>BathFittings.titles[f.kind]||'Ürün';
 function body(f){
  if(!available(f))return;
  const t=(f.angle||0)*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
  const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>({
   x:f.x+(c*i*f.w-s*j*f.d)/2,y:f.y+(s*i*f.w+c*j*f.d)/2}));
  const port=BathPorts.wet(f)&&BathPorts.drain(f);
  const drain=port?{...BathPorts.coords(f,port.x,port.y),fixed:!!port.fixed}:null;
  return {name:title(f),corners,drain};
 }
 // Follow the actual inner face under the product span. Cut away openings.
 // If the whole span is open, do not measure through it into the next room.
 function walls(){
  const list=[];
  for(const s of G.segs){
   if(s.tip==='veranda'||!(s.k>0))continue;
   const a=getNode(s.n1),b=getNode(s.n2);
   if(!a||!b)continue;
   const axis=Math.abs(a.x-b.x)<eps?'x':Math.abs(a.y-b.y)<eps?'y':null;
   if(!axis)continue;
   const other=axis==='x'?'y':'x',span=b[other]-a[other];
   if(Math.abs(span)<eps)continue;
   const lo=Math.min(a[other],b[other]),hi=Math.max(a[other],b[other]);
   const cuts=(G.elemanlar||[]).filter(e=>e.segId===s.id).map(e=>{
    const p=a[other]+e.t*span,q=p+Math.sign(span)*e.en;
    return [Math.min(p,q),Math.max(p,q)];
   }).sort((a,b)=>a[0]-b[0]);
   const pieces=[];let start=lo;
   for(const [p,q] of cuts){
    if(p>start+eps)pieces.push([start,Math.min(hi,p)]);
    start=Math.max(q,start);
   }
   if(hi>start+eps)pieces.push([start,hi]);
   list.push({axis,lo,hi,pieces,pos:a[axis],half:s.k/2,id:s.id});
  }
  return list;
 }
 function limits(pts,k){const list=pts.map(p=>p[k]);return [Math.min(...list),Math.max(...list)]}
 const onAxis=f=>Math.abs(Math.sin(2*(f.angle||0)*Math.PI/180))<eps;
 function distances(f,mode='edge'){
  const model=body(f);if(!model)return [];
  const wallList=walls(),rows=[],point=mode==='drain'?model.drain:mode==='center'?f:null;
  if(mode==='drain'&&!point)return rows;
  for(const [key,name,k,dir] of sides){
   const other=k==='x'?'y':'x',corners=model.corners;
   const edge=point?point[k]:limits(corners,k)[dir<0?0:1];
   const [low,high]=point?[point[other],point[other]]:limits(corners.filter(p=>Math.abs(p[k]-edge)<eps),other);
   const mid=(low+high)/2;
   const overlap=(a,b)=>high-low<eps?a<=mid+eps&&b>=mid-eps:Math.min(b,high)>Math.max(a,low)+eps;
   const at=(a,b)=>Math.max(Math.max(a,low),Math.min(mid,Math.min(b,high)));
   const mark=(target,line,ref,caption,adjacent=false)=>({
    key:key+(adjacent?'-near':''),name,dir,k,caption,ref,adjacent,
    a:{[k]:edge,[other]:line},b:{[k]:target,[other]:line},
    gap:Math.max(0,(target-edge)*dir),fixed:!!point?.fixed
   });
   let limit=Infinity,match=null;
   for(const wall of wallList){
    if(wall.axis!==k||!overlap(wall.lo,wall.hi)||(wall.pos-f[k])*dir<0)continue;
    const pos=wall.pos-dir*wall.half,gap=(pos-edge)*dir;
    if(gap>limit+eps)continue;
    if(gap<limit-eps){match=null;limit=gap}
    for(const [l,h] of wall.pieces){
     if(!overlap(l,h)||gap<-.001)continue;
     const line=at(l,h);
     if(!match||Math.abs(line-mid)<Math.abs(match.a[other]-mid))
      match=mark(pos,line,wall.id,name+' duvar');
    }
   }
   if(match)rows.push(match);
   if(mode!=='edge'||!onAxis(f))continue;
   let nearest=null;
   for(const o of G.fixtures||[]){
    if(o.id===f.id||!available(o)||!onAxis(o))continue;
    const pts=body(o).corners,[l,h]=limits(pts,other);
    const pos=limits(pts,k)[dir>0?0:1],gap=(pos-edge)*dir;
    if(!overlap(l,h)||gap<-.001||gap>=limit-eps||nearest&&gap>=nearest.gap)continue;
    nearest=mark(pos,at(l,h),o.id,title(o),true);
   }
   if(nearest)rows.push(nearest);
  }
  return rows;
 }
 const prefs='ps.fixture.measure.1';
 let enabled=true,reference='edge',editor=null;
 try{const stored=JSON.parse(localStorage.getItem(prefs));enabled=stored?.enabled!==false;
  if(['edge','center','drain'].includes(stored?.reference))reference=stored.reference;
 }catch{}
 const currentMode=f=>reference==='drain'&&!BathPorts.wet(f)?'edge':reference;
 function save(){
  try{localStorage.setItem(prefs,JSON.stringify({enabled,reference}))}catch{}
  closeEditor();updateSidebar();draw();
 }
 const layer=document.createElement('div');layer.id='fmOverlay';layer.hidden=true;
 document.body.append(layer);
 const displayMode={edge:'Ürün kenarı',center:'Merkez',drain:'Gider'};
 function mount(f){
  const card=$('bfPart');
  if(!available(f)||!card||$('fmControls'))return;
  const el=document.createElement('section');el.id='fmControls';
  el.innerHTML='<label><input id="fmEnabled" type="checkbox"><span>Ölçü önizlemesi</span></label>';
  const toggle=el.querySelector('input');toggle.checked=enabled;
  toggle.onchange=()=>{enabled=toggle.checked;save()};
  if(enabled){
   const modes=document.createElement('div');modes.className='fmModes';
   for(const [id,label] of Object.entries(displayMode)){
    if(id==='drain'&&!BathPorts.wet(f))continue;
    const btn=document.createElement('button');btn.type='button';btn.textContent=label;
    btn.dataset.fmMode=id;btn.setAttribute('aria-pressed',String(id===currentMode(f)));
    btn.onclick=()=>{reference=id;save()};modes.append(btn);
   }
   el.append(modes);
   const list=document.createElement('div');list.id='fmReadout';el.append(list);
   const hint=document.createElement('small');hint.id='fmHint';el.append(hint);
  }
  const before=card.querySelector('.bfPair');
  if(before)before.before(el);else card.append(el);
  if(enabled)renderSummary(f,distances(f,currentMode(f)),false);
 }
 function renderSummary(f,rows,drag){
  const list=$('fmReadout');if(!list)return;
  const fixed=rows.some(t=>t.fixed);
  const hint=f.locked?'Ürünün yeri kilitli.':fixed?'Gider sabit. Ürünle birlikte taşınmaz.':
   drag?'Bırakınca yerleşir · Esc ile vazgeç':!rows.length?'Ölçü alınabilecek bir yüz yok.':
   'Mesafeyi değiştirmek için ölçüye tıklayın.';
  $('fmHint').textContent=hint;
  const token=JSON.stringify([f.id,drag,f.locked,fixed,rows.map(v=>[v.key,v.ref,fmt(v.gap)])]);
  if(list.dataset.key===token)return;
  list.dataset.key=token;list.replaceChildren();
  for(const r of [...rows].sort((a,b)=>Number(a.adjacent)-Number(b.adjacent))){
   const btn=document.createElement('button');btn.type='button';btn.dataset.fmKey=r.key;
   btn.classList.toggle('fmNear',r.adjacent);
   const label=document.createElement('span'),value=document.createElement('b');
   label.textContent=r.caption;value.textContent=fmt(r.gap)+' cm';
   btn.append(label,value);btn.disabled=drag||f.locked||r.fixed;
   btn.onclick=()=>openEditor(f,r,btn);list.append(btn);
  }
 }
 function closeEditor(){editor?.remove();editor=null}
 function openEditor(f,r,anchor){
  if(f.locked||r.fixed||G.secili!==f||G.tool!=='sec'||Fixtures.pending)return;
  closeEditor();
  const box=document.createElement('form');editor=box;box.id='fmEdit';box.dataset.owner=f.id;
  box.innerHTML='<header><b></b><button type="button" aria-label="Kapat">×</button></header>'+
   '<div class="fmInput"><button type="button" aria-label="1 cm azalt">−</button><input inputmode="decimal" aria-label="Net mesafe" autocomplete="off"><span>cm</span><button type="button" aria-label="1 cm artır">+</button></div>'+
   '<small role="alert"></small><button type="submit">Uygula</button>';
  box.querySelector('b').textContent=r.caption+' · '+displayMode[currentMode(f)];
  const input=box.querySelector('input'),msg=box.querySelector('small');
  let proposed=r.gap;
  input.value=fmt(proposed);
  const read=()=>/^\d+(?:[.,]\d{1,4})?$/.test(input.value.trim())?Number(input.value.trim().replace(',','.')):NaN;
  input.oninput=()=>{proposed=read();msg.textContent=''};
  box.querySelector('header button').onclick=closeEditor;
  box.querySelectorAll('.fmInput button').forEach((b,i)=>b.onclick=()=>{
   proposed=Math.max(0,(Number.isFinite(proposed)?proposed:r.gap)+(i?1:-1));
   input.value=fmt(proposed);msg.textContent='';
  });
  box.onkeydown=e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();closeEditor()}};
  box.onsubmit=e=>{
   e.preventDefault();
   if(!Number.isFinite(proposed)||proposed<0||proposed>100000){msg.textContent='Geçerli bir mesafe girin.';return}
   if(G.secili!==f||f.locked||Fixtures.pending){closeEditor();return}
   const change=r.dir*(r.gap-proposed);
   if(Math.abs(change)<eps){closeEditor();return}
   const delta={x:0,y:0,[r.k]:change},next={...f,[r.k]:f[r.k]+change};
   const valid=distances(next,currentMode(f)).some(v=>v.key===r.key&&v.ref===r.ref&&Math.abs(v.gap-proposed)<.001);
   const problem=FoundationUI.checkFixture(next,G.fixtures);
   if(problem||!valid){msg.textContent=problem||'Bu ölçü seçilen yüzün dışına çıkıyor.';return}
   if(Fixtures.moveByGap(f,delta)){closeEditor();draw()}else msg.textContent='Ürünün yerini kontrol edin.';
  };
  document.body.append(box);
  const rect=anchor.getBoundingClientRect();
  const view=$('cv').getBoundingClientRect(),mid=toCv(f.x,f.y),radius=sc()*Math.hypot(f.w,f.d)/2;
  const labels=[...layer.querySelectorAll('button')].map(node=>node.getBoundingClientRect());
  const right=Math.max(view.left+mid.x+radius+36,...labels.map(l=>l.right))+12;
  const left=Math.min(view.left+mid.x-radius,...labels.map(l=>l.left))-box.offsetWidth-12;
  const x=right+box.offsetWidth<view.right?right:left>view.left?left:
    view.left+mid.x<(view.left+view.right)/2?view.right-box.offsetWidth-8:view.left+8;
  const y=x===left||x===right?rect.top-12:
    (view.top+mid.y<(view.top+view.bottom)/2?view.bottom-box.offsetHeight-14:view.top+55);
  box.style.left=Math.max(8,Math.min(innerWidth-box.offsetWidth-8,x))+'px';
  box.style.top=Math.max(8,Math.min(innerHeight-box.offsetHeight-42,y))+'px';
  input.focus();input.select();
 }


 const ns='http://www.w3.org/2000/svg';
 function drawPreview(){
  if(TH.export)return;
  const state=Fixtures.measureState,f=state?.f;
  if(editor&&(!f||editor.dataset.owner!==f.id||state.drag))closeEditor();
  const cv=$('cv');
  if(!enabled||!available(f)||TH.export||!cv.getClientRects().length||
     document.body.classList.contains('ps-measuring')||$('roofDialog')?.open||
     $('foundationCanvas')?.getClientRects().length||document.querySelector('dialog[open]')){
   layer.hidden=true;layer.dataset.key='';return;
  }
  const mode=currentMode(f),rows=distances(f,mode),rect=cv.getBoundingClientRect(),w=rect.width,h=rect.height;
  const project=p=>toCv(p.x,p.y),org=project(f);
  const token=JSON.stringify([f.id,f.kind,f.locked,f.w,f.d,f.angle,mode,org,sc(),state.drag,rect.left,rect.top,w,h,rows]);
  if($('fmReadout'))renderSummary(f,rows,state.drag);
  if(token===layer.dataset.key&&!layer.hidden)return;
  layer.dataset.key=token;layer.hidden=false;
  Object.assign(layer.style,{left:rect.left+'px',top:rect.top+'px',width:w+'px',height:h+'px'});
  const svg=document.createElementNS(ns,'svg');svg.setAttribute('width',w);svg.setAttribute('height',h);
  layer.replaceChildren(svg);
  function path(d,stroke,width,dash=''){
   const obj=document.createElementNS(ns,'path');
   for(const [name,value] of Object.entries({d,stroke,'stroke-width':width,fill:'none','stroke-dasharray':dash||'none'}))obj.setAttribute(name,value);
   svg.append(obj);
  }
  const shape=body(f);
  const pts=shape.corners.map(project);
  const outline='M'+pts.map(p=>p.x+' '+p.y).join('L')+'Z';
  const bad=state.drag&&FoundationUI.checkFixture(f,G.fixtures);
  path(outline,bad?'#b73523':'#137564',1.7,'5 3');
  const taken=[];
  // The user must still be able to grab the product and both manipulation handles.
  const radius=Math.hypot(f.w,f.d)*sc()/2;
  taken.push({l:org.x-19,r:org.x+19,t:org.y-19,b:org.y+19});
  if(!state.drag)taken.push({l:org.x+radius,r:org.x+radius+32,t:org.y-33,b:org.y+33});
  const place=(x,y,bw,bh,vertical)=>{
   for(let n=0;n<18;n++){
    const shift=Math.ceil(n/2)*(n%2?1:-1);
    const left=Math.max(4,Math.min(w-bw-4,x-bw/2+(vertical?shift*(bw+5):0)));
    const top=Math.max(4,Math.min(h-bh-4,y-bh/2+(vertical?0:shift*(bh+4))));
    if(taken.some(q=>left<q.r+4&&left+bw>q.l-4&&top<q.b+3&&top+bh>q.t-3))continue;
    taken.push({l:left,r:left+bw,t:top,b:top+bh});return {left,top};
   }
  };
  const line=(a,b)=>'M'+a.x+' '+a.y+'L'+b.x+' '+b.y;
  if(mode!=='edge'){
   const p=project(mode==='center'?f:shape.drain);
   path('M'+(p.x-6)+' '+p.y+'h12M'+p.x+' '+(p.y-6)+'v12','#b84e13',3);
  }
  const sorted=rows.filter(r=>r.gap>.001).sort((a,b)=>Number(a.adjacent)-Number(b.adjacent));
  for(const r of sorted){
   const a=project(r.a),b=project(r.b),vert=r.k==='y',t=vert?'x':'y';
   const colour=r.adjacent?'#ac510b':'#076d63';
   const p={...a},q={...b},offset=r.adjacent?(vert?-1:1)*Math.min(35,Math.min(f.w,f.d)*sc()*.25):0;
   p[t]+=offset;q[t]+=offset;
   if(offset)path(line(a,p)+line(b,q),colour,1,'3 2');
   const tick=m=>line({x:m.x-4,y:m.y+4},{x:m.x+4,y:m.y-4});
   const commands=line(p,q)+tick(p)+tick(q);
   path(commands,'white',4);path(commands,colour,1.55);
   const point={x:(p.x+q.x)/2,y:(p.y+q.y)/2},text=fmt(r.gap)+' cm';
   const bw=Math.max(55,Math.ceil(text.length*7.5+13)),bh=24;
   const short=Math.abs(q[r.k]-p[r.k])<(vert?42:bw+18);
   if(Math.max(p.x,q.x)<0||Math.max(p.y,q.y)<0||Math.min(p.x,q.x)>w||Math.min(p.y,q.y)>h)continue;
   const pos=place(point.x+(short&&vert?(r.adjacent?-1:1)*(bw/2+13):0),point.y-(short&&!vert?22:0),bw,bh,vert);
   if(!pos)continue;
   const centre={x:pos.left+bw/2,y:pos.top+bh/2};
   if(Math.hypot(centre.x-point.x,centre.y-point.y)>6){
    const start=!vert&&r.key==='right'&&!state.drag&&Math.abs(point.y-org.y)<30?{x:Math.min(q.x,Math.max(point.x,org.x+radius+34)),y:point.y}:point;
    path(line(start,centre),colour,1.1);
   }
   const btn=document.createElement('button');
   btn.style.left=pos.left+'px';btn.style.top=pos.top+'px';btn.style.width=bw+'px';
   btn.className=r.adjacent?'fmNear':'';btn.dataset.fmLabel=r.key;
   btn.textContent=text;btn.title=r.caption+' · '+displayMode[mode];
   btn.setAttribute('aria-label',btn.title+' '+text);
   btn.disabled=state.drag||!!f.locked||r.fixed;
   btn.onclick=()=>openEditor(f,r,btn);layer.append(btn);
  }
  if(bad){
   const err=document.createElement('span');err.textContent=bad;err.className='fmIssue';layer.append(err);
  }
 }
 window.FixtureMeasure={body,distances,get enabled(){return enabled}};
 const sidebar=window.updateSidebar;
 window.updateSidebar=function(...args){
  const out=sidebar.apply(this,args);
  if(G.seciliTip==='fixture')mount(G.secili);
  return out;
 };
 const prev=window.drawElemanlar;
 window.drawElemanlar=function(...args){const result=prev.apply(this,args);drawPreview();return result};
 window.addEventListener('pointerdown',e=>{if(editor&&!editor.contains(e.target))closeEditor()},true);
 window.addEventListener('keydown',e=>{
  if(!editor)return;
  if(e.key==='Escape'){e.stopImmediatePropagation();e.preventDefault();closeEditor()}
 },true);
 window.addEventListener('resize',()=>{closeEditor();requestAnimationFrame(drawPreview)});
 new MutationObserver(()=>{if(document.body.classList.contains('ps-measuring'))closeEditor();drawPreview()})
  .observe(document.body,{attributes:true,attributeFilter:['class']});
 document.addEventListener('close',()=>requestAnimationFrame(drawPreview),true);
})();
