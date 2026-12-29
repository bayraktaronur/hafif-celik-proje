(()=>{
 'use strict';
 const M=KitchenCabinets;
 const fmt=n=>Number(n.toFixed(3)).toLocaleString('tr-TR',{maximumFractionDigits:3});
 const icons={
  front:'M2 4h20v16H2z M2 11h20 M9 4v7 M15 11v9 M6 14h5 M6 17h5',
  model:'M2 7l10-5 10 5v10l-10 5-10-5z M2 7l10 5 10-5 M12 12v10',
  settings:'M3 7h10m4 0h4M3 17h4m4 0h10 M13 4h4v6h-4z M7 14h4v6H7z',
  expand:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',close:'M5 5l14 14M5 19L19 5',
  back:'M9 4v5H4m16-5h-5v5h5M4 15h5v5m6 0v-5h5'
 };
 const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><path d="'+icons[k]+'"/></svg>';
 const root=document.createElement('section');
 root.id='cabinetView';root.hidden=true;root.setAttribute('aria-label','Mutfak görünüşleri');
 root.innerHTML=`<div class="kcHead"><div class="kcTabs"><button data-mode="front">${icon('front')}Ön görünüş</button><button data-mode="model">${icon('model')}3B</button></div>
 <span class="kcSpace"></span><button id="kcExpand" title="Genişlet" aria-label="Genişlet">${icon('expand')}</button><button id="kcClose" aria-label="Görünüşü kapat" title="Kapat">${icon('close')}</button></div>
 <div class="kcRow"><select aria-label="Görünüş duvarı" id="kcRun"></select><span id="kcTitle"></span><span class="kcSpace"></span><span id="kcUnit"></span></div>
 <div id="kcStage"><div id="kcDrawing"></div><canvas aria-label="Mutfak 3B modeli" id="kcScene" hidden></canvas></div>
 <div id="kcAlert" role="status" hidden></div>
 <div id="kcSelection"></div><div id="kcFoot"><button id="kcSettings" aria-expanded="false">${icon('settings')}Dolap ayarları</button><span class="kcSpace"></span><span id="kcSummary"></span></div><div id="kcForm" hidden></div>`;
 document.body.append(root);
 const q=s=>root.querySelector(s),stage=q('#kcStage'),drawing=q('#kcDrawing'),canvas=q('#kcScene'),form=q('#kcForm');
 let cid=null,before,mode,run=0,expanded=false,selected='',m,row,yaw,pitch,request=0,signature='';
 const current=()=>(G.counters||[]).find(c=>c.id===cid);
 function active(c){return !!cid&&cid===c?.id}
 function controls(c,i){
  const bar=document.createElement('div');bar.className='kcActions';
  for(const [k,v] of [['front','Ön görünüş'],['model','3B'],['settings','Dolaplar']]){
   const b=document.createElement('button');b.id='kpCabinet'+k;b.type='button';b.innerHTML=icon(k)+v;
   b.onclick=()=>open(c,k==='settings'?'front':k,i,k==='settings');bar.append(b);
  }
  return bar;
 }
 function layout(){
  const b=cv.getBoundingClientRect();
  root.classList.toggle('kcShort',b.height<610);
  const wide=expanded||b.width<680;
  const w=wide?b.width-16:Math.min(b.width*.59,Math.max(410,b.width*.54));
  Object.assign(root.style,{left:(b.right-w-8)+'px',top:(b.top+8)+'px',width:Math.max(200,w)+'px',height:Math.max(220,b.height-16)+'px'});
  q('#kcExpand').hidden=b.width<680;
  q('#kcExpand').innerHTML=icon(expanded?'back':'expand');
  q('#kcExpand').title=expanded?'Planla göster':'Genişlet';
  q('#kcExpand').setAttribute('aria-label',q('#kcExpand').title);
  return wide?b.width:b.width-w-16;
 }
 function focus(){
  const c=current();if(!c)return;
  const width=layout(),height=cv.clientHeight;
  const pts=c.points.concat(...KitchenLayout.model(c).rows.map(r=>r.f?CounterCut.footprint(r.f):[]));
  const xs=pts.map(p=>p.x),ys=pts.map(p=>p.y),x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y;
  const k=Math.min((width-40)/(w+100),(height-88)/(h+80));
  if(k>0){G.zoom=k/G.scale;G.pan={x:width/2-(x+w/2)*k,y:height/2-(y+h/2)*k};draw()}
 }
 function close(){
  if(!cid)return;
  root.hidden=true;cid=null;signature='';selected='';expanded=false;
  if(before){G.zoom=before.zoom;G.pan=before.pan;before=null;draw()}
 }
 function open(c,next='front',i=0,settings=false){
  if(!c?.runs?.length)return;
  if(document.body.classList.contains('mobile-detail'))document.getElementById('compactDetail')?.click();
  if(!cid)before={zoom:G.zoom,pan:{...G.pan}};
  cid=c.id;mode=next;run=i;selected='';yaw=null;root.hidden=false;
  toggleSettings(settings);focus();render();
 }
 function toggleSettings(show){
  form.hidden=!show;q('#kcSettings').setAttribute('aria-expanded',String(show));
  if(show&&m)fields();
  if(show)requestAnimationFrame(()=>{root.scrollTop=root.scrollHeight});
 }
 function schedule(){
  if(!cid||request)return;
  request=requestAnimationFrame(()=>{
   request=0;if(!cid)return;
   const c=current();if(!c){close();return}
   if(signature!==key(c))render();
  });
 }
 function key(c){return JSON.stringify([c,G.fixtures,G.nodes,G.segs,G.elemanlar,G.opt.h])}
 const update=window.updateSidebar;
 window.updateSidebar=function(){update();schedule()};
 const drawPlan=window.drawElemanlar;
 window.drawElemanlar=function(){drawPlan();if(!TH.export)schedule()};
 function edit(change){
  const c=current();if(!c)return;
  if(c.locked){Studio.toast('Dolapları düzenlemek için önce tezgâh kilidini açın.',true);render();return}
  Studio.edit(()=>{c.cabinets={...M.settings(c),...change}});
  render();
 }
 function render(){
  const c=current();if(!c){close();return}
  signature=key(c);m=M.model(c);run=Math.min(run,m.rows.length-1);row=m.rows[run];
  const menu=q('#kcRun'),single=m.rows.length===1;
  menu.hidden=single;menu.innerHTML=m.rows.map((r,k)=>'<option value="'+k+'">'+(!k?'Ana kol':m.rows.length===2?'Dönüş':k+'. dönüş')+' · '+fmt(r.L)+' cm</option>').join('');menu.value=run;
  q('#kcTitle').textContent=single?'Düz tezgâh · '+fmt(row.L)+' cm':'';
  q('#kcUnit').textContent=mode==='front'?'Ölçüler cm':'Sürükleyerek döndür';
  const list=m.rows.flatMap(r=>r.slots).filter(s=>s.style!=='fill');
  q('#kcSummary').textContent=list.filter(s=>!s.upper).length+' alt · '+list.filter(s=>s.upper).length+' üst';
  const alert=q('#kcAlert'),notes=[...new Set(m.rows.flatMap(r=>r.alerts))];
  alert.textContent=notes.join(' ');alert.hidden=!notes.length;
  for(const b of root.querySelectorAll('[data-mode]'))b.setAttribute('aria-pressed',String(mode===b.dataset.mode));
  drawing.hidden=mode!=='front';canvas.hidden=mode!=='model';
  if(!form.hidden)fields();
  selection();
  if(mode==='front')elevation();else scene();
 }
 function selection(){
  const el=q('#kcSelection'),slot=row.slots.find(s=>s.key===selected);
  el.replaceChildren();
  if(mode==='model'){
   el.innerHTML='<span>Tüm mutfak</span><button id="kcReset">Açıyı sıfırla</button>';
   q('#kcReset').onclick=()=>{yaw=null;scene()};return;
  }
  if(!slot){el.textContent=!row.slots.some(s=>s.style!=='fill')?'Dolap ayarlarından alt veya üst dolabı açın.':'Düzenlemek için bir dolap seçin.';return}
  const text=document.createElement('strong');text.textContent=(slot.sink?'Evye altı':slot.upper?'Üst':'Alt')+' · '+fmt(slot.h-slot.l)+' cm';
  el.append(text);
  for(const v of slot.allowed){
   const b=document.createElement('button');b.textContent=({door:'Kapak',drawer:'Çekmece',shelf:'Açık raf'})[v];
   b.setAttribute('aria-pressed',String(v===slot.style));
   b.onclick=()=>{if(slot.style!==v)edit({styles:{...m.p.styles,[slot.key]:v}})};
   el.append(b);
  }
 }
 const label={bottom:'Başlangıç',height:'Yükseklik',depth:'Derinlik',width:'En sınırı'};
 function fields(){
  const p=m.p;
  form.innerHTML='<div class="kcTools">'+[['lower','Alt dolap'],['upper','Üst dolap']].map(([k,v])=>'<label><input type="checkbox" data-key="'+k+'" '+(p[k]?'checked':'')+'>'+v+'</label>').join('')+'</div>'+
   '<div class="kcColors">'+[['base','Alt'],['wall','Üst'],['top','Tezgâh']].map(([k,v])=>'<label><input type="color" data-key="'+k+'" value="'+p[k]+'">'+v+'</label>').join('')+'</div>'+
   '<div class="kcMeasures">'+['width','bottom','height','depth'].map(k=>'<label>'+label[k]+'<input type="number" aria-label="'+(k==='width'?'En fazla modül eni':'Üst dolap '+label[k])+'" min="'+M.ranges[k][0]+'" max="'+M.ranges[k][1]+'" step="any" data-key="'+k+'" value="'+p[k]+'" '+(k!=='width'&&!p.upper?'disabled':'')+' required></label>').join('')+'</div><small>En sınırı serbest modüller için geçerli. Üst dolap ölçüleri cm cinsindedir.</small>';
  form.onchange=e=>{
   const input=e.target,k=input.dataset.key;
   if(!input.reportValidity())return;
   const value=input.type==='checkbox'?input.checked:input.type==='number'?input.valueAsNumber:input.value;
   if(p[k]!==value){selected='';edit({[k]:value})}
  };
 }
 function elevation(){
  const r=row,H=r.height,a=r.from,b=r.to;
  const upper=r.slots.find(s=>s.upper);
  const view=[a-19,upper?-55:-32,b-a+75,H+(upper?96:76)].join(' ');
  let out=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${view}" role="group" aria-label="Ölçülü mutfak ön görünüşü">
   <defs><linearGradient id="kcWall" x2="0" y2="1"><stop stop-color="#f0eee7"/><stop offset="1" stop-color="#faf8f4"/></linearGradient>
   <linearGradient id="kcGlass" x2="0.35" y2="1"><stop stop-color="#c4dbe2"/><stop offset="1" stop-color="#edf5f3"/></linearGradient>
   <pattern id="kcGrain" width="8" height="36" patternUnits="userSpaceOnUse"><path d="M1 0v20m0 2v14M4 8v22M7 22v14M7 0v5" fill="none" stroke="#794c26" stroke-width=".4" opacity=".22"/></pattern></defs>
   <rect x="${a}" width="${b-a}" height="${H}" fill="url(#kcWall)" stroke="#d8dcda" stroke-width=".65"/>`;
  const rect=(l,h,z,t,fill,attrs='')=>`<rect x="${l}" y="${H-t}" width="${h-l}" height="${t-z}" fill="${fill}" ${attrs}/>`;
  for(const s of r.slots)if(s.upper)out+=rect(s.l,s.h,s.z-6,s.z,'#3944391a');
  for(const e of r.boxes.slice().sort((u,v)=>u.d-v.d)){
   const {l,h,z,end,color,slot}=e;
   const opaque=h-l>3&&end-z>3;
   const fill=color==='#bbd3d9'?'url(#kcGlass)':color;
   out+=rect(l,h,z,end,fill,opaque?'stroke="#26372f" stroke-opacity=".42" stroke-width=".45"':'');
   if(opaque&&slot&&color==='#d9b995')out+=rect(l,h,z,end,'url(#kcGrain)');
  }
  out+=rect(a-5,b+5,-2,0,'#516561');
  const dim=(x,y,len,v=false,offset=0)=>{
   if(len<.01)return;
   const caption=len>=15?fmt(len):'';
   const size=Math.min(10.6,len/Math.max(1,caption.length*.6));
   out+=`<g transform="translate(${x} ${y}) rotate(${v?90:0})"><path d="M0 0h${len}M0 -4v8M${len} -4v8M-2 2l4 -4M${len-2} 2l4 -4" stroke="#6f8685" stroke-width=".72"/><text x="${len/2}" y="${offset||-5}" text-anchor="middle" font-size="${size}" font-weight="550" fill="#365052">${caption}</text></g>`;
  };
  const level=upper?-31:-10;
  dim(0,level,r.L);
  if(a<0)dim(a,level,-a);
  if(b>r.L)dim(r.L,level,b-r.L);
  if(upper){
   const edges=[...new Set([0,r.L,...r.slots.filter(s=>s.upper).flatMap(s=>[s.l,s.h])])].sort((v,w)=>v-w);
   for(let j=1;j<edges.length;j++)dim(edges[j-1],-9,edges[j]-edges[j-1]);
  }
  dim(b+13,H-86,86,true);
  if(upper){dim(b+13,H-upper.end,upper.end-upper.z,true);dim(b+13,H-upper.z,upper.z-86,true)}
  dim(b+37,0,H,true);
  const stops=[...new Set([0,r.L,...r.slots.filter(s=>!s.upper).flatMap(s=>[s.l,s.h]),...r.devices.filter(e=>['oven','dishwasher'].includes(e.f.kind)||e.f.kind==='hob'&&CounterFit.partner(e.f)).flatMap(e=>[e.l,e.h])].map(t=>+t.toFixed(4)))].sort((v,w)=>v-w);
  for(let i=1;i<stops.length;i++)dim(stops[i-1],H+13,stops[i]-stops[i-1],false,15);
  for(const s of r.slots)if(s.style!=='fill'){
   const name=(s.upper?'Üst dolap':'Alt dolap')+' · '+fmt(s.h-s.l)+' cm';
   out+='<g tabindex="0" role="button" aria-label="'+name+'" data-slot="'+s.key+'" class="kcBay" aria-pressed="'+(selected===s.key)+'"><title>'+name+'</title>'+rect(s.l,s.h,s.z,s.end,'transparent')+'</g>';
  }
  drawing.innerHTML=out+'</svg>';
 }
 function scene(moving=false){
  if(!m||mode!=='model'||!cid)return;
  if(yaw==null){
   const main=m.rows[0],u=m.rows.length===3;
   const angle=u?(run===0 ? .14 : row.v.x*main.v.y-row.v.y*main.v.x>0 ? -.33 : .33):m.rows.length===2?(row.left ? -.55 : .55):.42;
   const base=u?main:row;
   yaw=Math.atan2(-base.v.x,base.v.y)+angle;pitch=u ? .81 : m.rows.length===2 ? .5 : .33;
  }
  const items=[];M.faces(m,items,true);
  const A=Math.cos(yaw),B=Math.sin(yaw),C=Math.cos(pitch),S=Math.sin(pitch);
  // Room-side context only. Never add additional walls to the building.
  const ground=[];
  for(const r of m.rows){
   const point=(s,d,z)=>({...r.world(s,d),z});
   const left=r.from-(r.left?0:9),right=r.to+(r.right?0:9);
   ground.push(point(left,-4,-.2),point(right,r.D+25,-.2));
   if(r.v.y*A-r.v.x*B>.01){
    const background=(z,t,shade)=>items.push({color:'#f1eee6',shade,poly:[point(left,-4,z),point(right,-4,z),point(right,-4,t),point(left,-4,t)]});
    background(0,86,.97);background(86,Math.min(m.p.bottom,r.height),1);background(Math.min(m.p.bottom,r.height),r.height,.99);
   }
  }
  const main=m.rows[0],ts=ground.map(main.t),ds=ground.map(main.z);
  const x=Math.min(...ts),y=Math.min(...ds),X=Math.max(...ts),Y=Math.max(...ds);
  if(pitch>0)items.push({color:'#e0ded6',shade:1,poly:[[x,y],[X,y],[X,Y],[x,Y]].map(([s,d])=>({...main.world(s,d),z:-.2}))});
  const ratio=moving?1:Math.min(2.5,Math.max(2,devicePixelRatio));
  const w=canvas.width=Math.round(stage.clientWidth*ratio),h=canvas.height=Math.round(stage.clientHeight*ratio);
  if(!items.length||w<=1||h<=1)return;
  const cam=({x,y,z})=>({x:x*A+y*B,y:(y*A-x*B)*S-z*C,depth:(y*A-x*B)*C+z*S});
  let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
  for(const f of items)for(const p of f.poly){
   const v=cam(p);x0=Math.min(x0,v.x);x1=Math.max(x1,v.x);y0=Math.min(y0,v.y);y1=Math.max(y1,v.y);
  }
  const k=.89*Math.min(w/(x1-x0),h/(y1-y0));
  function project(p){
   const v=cam(p);return {x:w/2+(v.x-(x0+x1)/2)*k,y:h/2+(v.y-(y0+y1)/2)*k,depth:v.depth};
  }
  RoofStudio.raster3D(canvas.getContext('2d'),w,h,items,[],project,moving,{background:'white',studio:{light:'soft',shadows:false,textures:false,outlines:0}});
 }
 let grab;
 canvas.onpointerdown=e=>{grab={x:e.clientX,y:e.clientY,yaw,pitch};canvas.setPointerCapture(e.pointerId)};
 canvas.onpointermove=e=>{
  if(!grab)return;
  yaw=grab.yaw+(e.clientX-grab.x)*.009;pitch=Math.max(-.5,Math.min(1.49,grab.pitch+(e.clientY-grab.y)*.009));scene(true);
 };
 canvas.onlostpointercapture=()=>{grab=null;scene()};
 drawing.onclick=e=>{const s=e.target.closest('[data-slot]');selected=s&&s.dataset.slot!==selected?s.dataset.slot:'';selection();elevation()};
 drawing.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();drawing.onclick(e)}};
 q('#kcSettings').onclick=()=>toggleSettings(form.hidden);
 root.addEventListener('keydown',e=>{
  if(e.key==='Escape'){e.stopPropagation();if(!form.hidden)toggleSettings(false);else close()}
 });
 q('#kcExpand').onclick=()=>{expanded=!expanded;focus()};
 q('#kcClose').onclick=close;
 q('#kcRun').onchange=e=>{run=+e.target.value;selected='';yaw=null;render()};
 for(const b of root.querySelectorAll('[data-mode]'))b.onclick=()=>{mode=b.dataset.mode;render()};
 new ResizeObserver(()=>{if(cid&&mode==='model')scene()}).observe(stage);
 new ResizeObserver(()=>{if(cid&&cv.clientWidth)layout()}).observe(cv);
 window.addEventListener('resize',()=>{if(cid)layout()});
 new MutationObserver(()=>{
  if(cid&&document.body.matches('.at-index,.at-show'))close();
 }).observe(document.body,{attributes:true,attributeFilter:['class']});
 window.KitchenCabinetUI={controls,open,close,active,focus};
})();
