/* Optional project specification. All layout coordinates in cm unless marked mm.
   Quantities, drawing overlays, 3D and the assembly supplement share the same source. */
window.JobSpec=(()=>{
 'use strict';
 const spec=()=>G.opt.jobSpec||{}, round=v=>Math.round(v*10000)/10000, fmt=n=>round(n).toLocaleString('tr-TR',{maximumFractionDigits:4});
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
 const services={freight:'Nakliye',crane:'Vinç',meals:'Montaj ekibi · yemek',beds:'Montaj ekibi · konaklama',concrete:'Beton hazırlığı'};
 const fixtures={hearth:'Şömine, baca, tuğla ve yalıtım',squat:'Alaturka WC taşı',dining8:'8 kişilik masa takımı',dining10:'10 kişilik masa takımı'};
 const supply={...fixtures,guard:'Ferforje pencere koruması'};
 const isBuyer=k=>spec().supply?.[k]==='buyer';
 const num=(v,min=.01,max=50000)=>Number.isFinite(v)&&v>=min&&v<=max;
 const profileOk=v=>typeof v==='string'&&v.trim().length&&v.length<=70&&!/[<>\u0000-\u001f]/.test(v);
 function validate(d,fail){
  const o=d.opt,s=o.jobSpec||{};
  const check=(v,t)=>{if(!v)fail('Proje seçenekleri · '+t)};
  check(typeof s==='object'&&!Array.isArray(s),'Proje kartı okunamadı.');
  for(const k of ['h12','allAnchored','wool','lock'])check(s[k]===undefined||typeof s[k]==='boolean','Seçim geçersiz.');
  if(s.density!=null)check(num(s.density,1,1000),'Yoğunluğu kontrol edin.');
  for(const [k,v] of Object.entries(s.supply||{}))check(Object.hasOwn(supply,k)&&['buyer','factory'].includes(v),'Tedarik seçimi geçersiz.');
  for(const [k,v] of Object.entries(o.jobCosts||{}))check(Object.hasOwn(services,k)&&['buyer','factory'].includes(v),'İş kapsamı geçersiz.');
  for(const k of ['frameLines','tieLines']){
   const arr=o[k]??[];check(Array.isArray(arr)&&arr.length<=80,'En fazla 80 hat girilebilir.');
   for(const l of arr){
    check(l&&num(l.z,0)&&profileOk(l.profile)&&num(l.w)&&num(l.h),'Profil, kesit veya kot bilgisi eksik.');
    if(k==='tieLines')check(num(l.offset,0)&&typeof l.zone==='string'&&l.zone.length<=180,'Travers konumunu kontrol edin.');
    else check([l.x,l.y,l.x2,l.y2].every(n=>num(n,-1000000,1000000))&&Number.isInteger(l.count)&&num(l.count,1,200)&&num(l.side)&&l.z>0&&profileOk(l.post)&&
     (l.count===1?!l.beam:Math.hypot(l.x2-l.x,l.y2-l.y)*10>(l.count-1)*l.side),'Kolon aralığını, kesitini ve adedini kontrol edin. Tek kolon için kirişi kapatın.');
   }
  }
  for(const e of d.e||[]){
   if(e.guard)check(!e.service&&e.tip_==='pencere'&&num(e.guard.w,5,5000)&&num(e.guard.h,5,5000),'Ferforje ölçüsü geçersiz.');
   if(e.service)check(e.tip_==='pencere'&&e.production?.sillMm!=null&&num(e.service.en)&&num(e.service.yuk),'Servis boşluğu ölçüleri geçersiz.');
  }
 }
 function prepare(items){
  const s=spec();
  for(const a of items){
   const src=a.source,h=src.hRule;
   if(h&&(s.h12||s.allAnchored)){
    const dowel=s.allAnchored?true:h.dowel;
    const label=[s.h12?'1,2 mm sac':'',h.ear==null?'Kulak teyidi':h.ear?'Kulaklı':'Kulaksız',dowel==null?'Dübel teyidi':dowel?'dübelli':'dübelsiz'].filter(Boolean).join(' · ');
    src.hRule={...h,dowel,label,custom:true,sheetMm:s.h12?1.2:null,anchorOverride:!!s.allAnchored};
    src.referenceId='';
    a.size=a.size.split(' · Kulak')[0].replace(' · '+h.label,'')+' · '+label;
    a.warning='Proje H seçimi. '+label+'. Kulak, makas mesnedine göre belirlenir. Dübel tipi, adedi ve kesim boyu ayrıca teyit edilir.';
   }
   if(a.group==='Panel'){
    if(src.opening&&G.elemanlar.some(e=>e.id===src.opening.id&&e.service))a.name='Servis boşluklu panel';
    if(s.wool){src.jobShell=true;src.referenceId='';a.name+=' · dolgu hariç';}
   }
  }
 }
 const segRun=(p,q,label)=>({p,q,label});
 const point=(p,q,t)=>({x:round(p.x+t*(q.x-p.x)),y:round(p.y+t*(q.y-p.y))});
 const length=(p,q)=>Math.hypot(q.x-p.x,q.y-p.y);
 const no=i=>String(i+1).padStart(2,'0');
 function ties(z,issues=[],frames){
  const lines=(G.opt.tieLines||[]).filter(l=>l.zone===z.id),out=[];
  if(!lines.length)return out;
  const list=frames||RoofWorkflow.trusses(z);
  const a=list[0],axis=a&&Math.abs(a.p.x-a.q.x)<.001?'x':'y',span=axis==='x'?'y':'x';
  if(list.length<2||list.some(m=>Math.abs(m.p[axis]-m.q[axis])>.001)){
   issues.push((z.name||z.id)+' · Travers için en az iki paralel, X veya Y doğrultusunda makas gerekiyor.');return out;
  }
  const sorted=list.map((m,i)=>({...m,index:i})).sort((m,n)=>m.p[axis]-n.p[axis]);
  const origin=Math.min(...sorted.flatMap(m=>[m.p[span],m.q[span]]));
  lines.forEach((l,j)=>{
   const v=round(origin+l.offset);
   for(let i=1;i<sorted.length;i++){
    const A=sorted[i-1],B=sorted[i],code='TR'+no(j)+'-'+no(i-1),pair='M'+no(i-1)+'–M'+no(i);
    if(![A,B].every(m=>v>=Math.min(m.p[span],m.q[span])-.001&&v<=Math.max(m.p[span],m.q[span])+.001)||B.p[axis]-A.p[axis]<.01){
     issues.push((z.name||z.id)+' · '+code+' '+pair+' akslarında ortak açıklık yok.');continue;
    }
    const p={[axis]:A.p[axis],[span]:v},q={[axis]:B.p[axis],[span]:v};
    out.push({...l,p,q,code,pair,span,mm:round(length(p,q)*10)});
   }
  });
  return out;
 }
 function structure(issues=[]){
  const res=[],seen=new Set();
  const add=(kind,code,p,q,z,w,h,profile,extra='')=>{
   const k=JSON.stringify([kind,...[p,q].map(a=>[round(a.x),round(a.y)].join(',')).sort(),z]);
   if(seen.has(k)){issues.push(code+' · Çakışan hat veya kolon ikinci kez sayılmadı.');return;}
   seen.add(k);
   const mm=kind==='post'?round(h*10):round(length(p,q)*10);
   const name=({post:'İç kolon',beam:'İç kiriş',tie:'Makas arası travers'})[kind];
   const size=profile+' · '+fmt(w*10)+(kind==='post'?' × '+fmt(w*10):' × '+fmt(h*10))+' mm · '+(kind==='post'?'boy ':'aks ')+fmt(mm)+' mm'+(kind==='post'?'':' · alt kot '+fmt(z)+' cm');
   res.push({kind,code,name,size,p,q,z,w,h,extra,mm});
  };
  for(const [i,l] of (G.opt.frameLines||[]).entries()){
   const p={x:l.x,y:l.y},q={x:l.x2,y:l.y2};
   for(let j=0;j<l.count;j++){const v=point(p,q,j/Math.max(1,l.count-1));add('post','K'+no(i)+'-'+no(j),v,v,0,l.side/10,l.z,l.post);}
   if(l.beam)add('beam','B'+no(i),p,q,l.z,l.w/10,l.h/10,l.profile);
  }
  for(const l of G.opt.tieLines||[])if(!(G.roofs||[]).some(z=>z.id===l.zone))issues.push('Traversin bağlı olduğu çatı silinmiş. Hattı yeniden seçin.');
  if(G.opt.tieLines?.length)for(const [i,z] of (G.roofs||[]).entries())for(const l of ties(z,issues))add('tie','Ç'+no(i)+'-'+l.code,l.p,l.q,l.z,l.w/10,l.h/10,l.profile,l.pair+' · '+l.span.toUpperCase()+' +'+fmt(l.offset)+' cm');
  return res;
 }
 function pane(e){
  const s=G.segs.find(s=>s.id===e.segId);if(!s)return;
  const a=getNode(s.n1),b=getNode(s.n2),L=length(a,b),p=point(a,b,e.t+e.en/(2*L));
  return {p,r:{ax:p.x,ay:p.y,ux:(b.x-a.x)/L,uy:(b.y-a.y)/L},k:s.k};
 }
 function wool(add,issues){
  const heights=window.AutoBay?.levels(G)?.seg;
  for(const r of pfAnaliz().runs){
   const H=heights?.get(r.owner.id)??Number(G.opt.h);
   const openings=r.items.flatMap(it=>G.elemanlar.filter(e=>e.segId===it.seg.id).map(e=>{
    const a=it.rev?it.off+it.L-e.t*it.L-e.en:it.off+e.t*it.L,z=PanelProduction.sill(e);
    return PanelProduction.cut({e,a,b:a+e.en,z,top:z+e.yuk});
   }));
   for(const p of r.slots){
    const w=(LoadingCore.stockWidth(p.w,Modular.cutMm(p.w))?.cutMm||p.w*10)/10,a=(p.a+p.b-w)/2,b=a+w;
    // Union of rough openings clipped to the actual panel. Never deduct an overlap twice.
    const cuts=openings.filter(c=>c.b>a&&c.a<b),xs=[a,b,...cuts.flatMap(c=>[c.a,c.b]).filter(x=>x>a&&x<b)].sort((x,y)=>x-y);
    let area=w*H;
    for(let i=1;i<xs.length;i++){
     let last=0;
     for(const c of cuts.filter(c=>c.a<xs[i]&&c.b>xs[i-1]).sort((x,y)=>x.z-y.z)){
      const end=Math.min(c.top,H);area-=(xs[i]-xs[i-1])*Math.max(0,end-Math.max(last,c.z));last=Math.max(end,last);
     }
    }
    const s=spec(),depth=({6:40,10:80,15:130})[p.k],size=p.k*10+' mm pano · '+(depth?depth+' mm model boşluğu':'kalınlık teyidi')+' · '+(s.density?s.density+' kg/m³':'yoğunluk teyidi');
    if(area>0)add('Duvar taş yünü',size,'m²',area/10000,{id:'wool:'+r.owner.id+':'+p.a,point:{x:r.ax+r.ux*(p.a+p.b)/2,y:r.ay+r.uy*(p.a+p.b)/2},segIds:[r.owner.id]},'Net pano yüzeyi. Açıklıklar düşüldü. Karkas ve fire düşülmedi. Ürün kalınlığını teyit edin.');
   }
  }
 }
 function append(result){
  const rows=new Map(),issues=[];
  function add(name,size,unit,q,src,note,buyer=false,jobCost=false){
   const group=jobCost?'Saha işi':buyer?'Alıcı':'Proje',key=JSON.stringify([group,name,size]);
   if(!rows.has(key))rows.set(key,{key,group,name,size,unit,calculated:0,job:true,buyer,jobCost,warning:note,sources:[],spare:0});
   const r=rows.get(key);r.calculated+=q;r.sources.push({segIds:[],...src,amount:round(q)});
  }
  if(spec().wool){
   for(const r of result.rows)if(r.sources?.some(s=>s.jobShell)){if(!r.name.includes('dolgu hariç'))r.name+=' · dolgu hariç';r.reason='Taş yünü ayrı satır. '+(r.reason||'');}
   wool(add,issues);
  }
  for(const a of structure(issues)){
   add(a.name,a.size,'adet',1,{id:'job:'+a.code,point:a.p,code:a.code,extra:a.extra,run:a.kind==='post'?undefined:segRun(a.p,a.q,a.code)},'Yerleşim metrajı. Net kesim, et kalınlığı ve bağlantı detayı onaylanmalı.');
  }
  for(const e of G.elemanlar)if(e.guard&&!e.service){
   const center=PanelProduction.sill(e)+e.yuk/2;if(center-e.guard.h/2<0||center+e.guard.h/2>G.opt.h)issues.push('Ferforje '+e.id+' kat sınırını geçiyor. Koruma boyunu teyit edin.');
   const a=pane(e);if(a)add(supply.guard,fmt(e.guard.w)+' × '+fmt(e.guard.h)+' cm','adet',1,{id:e.id,point:a.p,segIds:[e.segId]},'Pencere merkezinde şematik gösterim. Motif, yön ve montaj payını teyit edin.',isBuyer('guard'));
  }
  for(const f of G.fixtures||[])if(Object.hasOwn(fixtures,f.kind)){
   add(fixtures[f.kind],fmt(f.w)+' × '+fmt(f.d)+' cm','tk',1,{id:f.id,point:{x:f.x,y:f.y}},f.kind==='hearth'?'Baca geçişi ve yalıtım detayı ayrıca teyit edilmeli.':'Yerleşim ölçüsü. Ürün detayını teyit edin.',isBuyer(f.kind));
  }
  for(const [k,v] of Object.entries(G.opt.jobCosts||{}))add(services[k],'Proje toplamı','iş',1,{id:'scope:'+k},'Proje genelinde bir defa. Sevk malzemesi içermez.',v==='buyer',true);
  for(const r of rows.values()){
   r.calculated=round(r.calculated);r.qty=r.buyer||r.jobCost?null:r.calculated;
   r.basis=LoadingCore.fingerprint(JSON.stringify(r.sources));r.status=r.buyer?'Alıcıya ait':r.jobCost?'Hizmet':'Proje seçimi';
   r.reason=(r.buyer?'Alıcıya ait · firma maliyeti ve sevk dışı. ':'')+r.warning;
   result.rows.push(r);
  }
  result.jobIssues=issues;
 }

 function model(rect,box,parts,warnings){
  const issues=[];
  for(const a of structure(issues)){
   const d=length(a.p,a.q),r={ax:a.p.x,ay:a.p.y,ux:d?(a.q.x-a.p.x)/d:1,uy:d?(a.q.y-a.p.y)/d:0};
   const meta={kind:a.kind==='tie'?'jobTie':'jobFrame',partId:'job:'+a.code,jobLabel:a.code+' · '+a.name,jobDetail:a.size+' '+a.extra,steelSolid:true,schematic:true,roof:a.kind==='tie'};
   rect(r,d?0:-a.w/2,d||a.w/2,-a.w/2,a.w/2,a.z,a.z+a.h,a.kind==='tie'?'#227d86':'#526676',meta);
   parts.push({...meta,lengthMm:a.mm});
  }
  for(const issue of issues)warnings.add(issue);
  for(const e of G.elemanlar)if(e.guard&&!e.service){
   const a=pane(e);if(!a)continue;
   const {w,h}=e.guard,u=-w/2,v=w/2,z=PanelProduction.sill(e)+(e.yuk-h)/2;
   const meta={kind:'jobGuard',partId:'guard:'+e.id,jobLabel:supply.guard,jobDetail:fmt(w)+' × '+fmt(h)+' cm · Şematik'+(isBuyer('guard')?' · Alıcıya ait':''),schematic:true};
   const side=e.guard.flip?-1:1,y=side*(a.k/2+3);
   const bar=(l,r,b,t)=>rect(a.r,l,r,y-1,y+1,b,t,'#394a59',meta);
   const n=Math.min(80,Math.max(1,Math.ceil(w/14)));
   for(let i=0;i<=n;i++){const x=u+1+(w-2)*i/n;bar(x-1,x+1,z,z+h)}
   for(const b of [z,z+h/2-1,z+h-2])bar(u,v,b,b+2);
   parts.push(meta);
  }
  for(const f of G.fixtures||[])if(Object.hasOwn(fixtures,f.kind)){
   const ang=f.angle*Math.PI/180,r={ax:f.x,ay:f.y,ux:Math.cos(ang),uy:Math.sin(ang)},u=f.w/2,v=f.d/2;
   const meta={kind:'jobFixture',partId:'fixture:'+f.id,jobLabel:fixtures[f.kind],jobDetail:fmt(f.w)+' × '+fmt(f.d)+' cm · Şematik'+(isBuyer(f.kind)?' · Alıcıya ait':''),schematic:true};
   const slab=(l,a,b,c,z,Z,col)=>rect(r,l,a,b,c,z,Z,col,meta);
   if(f.kind==='squat'){
    slab(-u,u,-v,v,0,3,'#f6f7f3');slab(-.3*u,.3*u,-.65*v,.65*v,3,3.2,'#889ba1');
   }else if(f.kind==='hearth'){
    slab(-u,u,-v,v,0,105,'#ad8869');slab(-u*.75,u*.75,.98*v,v+1,14,79,'#3c3430');
    slab(-u*.32,u*.32,-v,.2*v,105,Math.max(106,G.opt.h),'#988376');
   }else{
    const n=f.kind==='dining8'?4:5;
    slab(-u,u,-v*.58,v*.58,72,76,'#c69a70');
    for(const side of [-1,1]){
     for(const end of [-1,1])slab(end*.86*u-2,end*.86*u+2,side*.45*v-2,side*.45*v+2,0,72,'#715b4b');
     for(let i=0;i<n;i++){
      const x=-u+(2*i+1)*u/n,w=Math.min(20,u/n*.8),y=.76*v*side;
      slab(x-w,x+w,y-v*.22,y+v*.22,41,45,'#758b8d');slab(x-w,x+w,side*.96*v-1,side*.96*v+1,0,84,'#758b8d');
     }
    }
   }
   parts.push(meta);
  }
 }
 function plan(c,s,to){
  if(!G.opt.frameLines?.length)return;
  c.save();
  for(const a of structure().filter(a=>a.kind!=='tie').reverse()){
   const p=to(a.p.x,a.p.y),q=to(a.q.x,a.q.y),w=Math.max(5,a.w*s);
   if(a.kind==='post'){
    c.fillStyle='#17546b';c.fillRect(p.x-w/2,p.y-w/2,w,w);
    c.strokeStyle='#fff';c.lineWidth=1;c.strokeRect(p.x-w/2+1,p.y-w/2+1,w-2,w-2);
    if(s>1.1){c.font='bold 11px Segoe UI';c.textAlign='center';c.fillText(a.code,p.x,p.y-w/2-4)}
   }else{
    c.save();c.setLineDash([8,3]);c.beginPath();c.moveTo(p.x,p.y);c.lineTo(q.x,q.y);c.strokeStyle='#18877eaa';c.lineWidth=w;c.stroke();c.restore();
   }
  }
  c.restore();
 }
 function windowMark(c,e,s,k,sel){
  const w=e.en*s,d=k*s/2;
  c.save();c.lineWidth=sel?2:1.5;c.strokeStyle=sel?'#1169df':'#067062';
  if(e.service){
   c.fillStyle='#fffdf3';c.fillRect(0,-d,w,d*2);c.setLineDash([4,3]);c.strokeRect(0,-d,w,d*2);
   if(w>48){c.font='bold 11px Segoe UI';c.textAlign='center';c.fillStyle='#066554';c.fillText('SERVİS',w/2,-d-4)}
  }else{
   const width=e.guard.w*s,y=(d+3*s)*(e.guard.flip?-1:1);
   c.beginPath();c.moveTo((w-width)/2,y);c.lineTo((w+width)/2,y);c.stroke();
   for(let i=0;i<=8;i++){const x=w/2+width*(i/8-.5);c.beginPath();c.moveTo(x,y-2);c.lineTo(x,y+2);c.stroke();}
  }
  c.restore();
 }
 function updateOpening(plan,e,type,opt={}){
  const seg=plan.s.find(s=>s.id===e.segId),node=id=>plan.n.find(n=>n.id===id),L=length(node(seg.n1),node(seg.n2)),center=e.t*L+e.en/2;
  delete e.guard;
  if(e.service&&type!=='service'){
   const old=e.service;delete e.service;delete e.production;
   if(old.production)e.production=old.production;
   e.en=old.en;e.yuk=old.yuk;e.t=(center-e.en/2)/L;
  }
  if(type==='guard'){
   if(!num(opt.w,5,5000)||!num(opt.h,5,5000))throw Error('Ferforje eni ve yüksekliğini cm olarak girin.');
   e.guard={w:opt.w,h:opt.h,flip:!!opt.flip};
  }else if(type==='service'){
   if(!num(opt.w,5,5000)||!num(opt.h,5,5000)||!num(opt.sill,0)||opt.sill+opt.h>plan.opt.h)throw Error('Servis eni, yüksekliği ve alt kotu gerekli. Duvar yüksekliğini aşmayın.');
   if(!e.service)e.service={en:e.en,yuk:e.yuk,production:e.production};
   e.en=opt.w;e.yuk=opt.h;e.t=(center-e.en/2)/L;
   e.production={widthMm:round(opt.w*10),heightMm:round(opt.h*10),sillMm:round(opt.sill*10),...(e.service.production?.kind?{kind:e.service.production.kind}:{})};
  }
  if(e.t<-.000001||e.t*L+e.en>L+.0001||plan.e.some(a=>a!==e&&a.segId===e.segId&&Math.min(a.t*L+a.en,e.t*L+e.en)>Math.max(a.t*L,e.t*L)+.0001))throw Error('Açıklık duvara sığmıyor veya başka bir açıklıkla çakışıyor.');
 }
 function configure(b,config){
   setRates(b,config.rates);
   for(const [i,l] of b.levels.entries()){
    const o=l.plan.opt;
    o.jobSpec=structuredClone(config.spec);
    if(i===0)o.jobCosts={...config.costs};else delete o.jobCosts;
    if(i!==b.active)continue;
    o.frameLines=config.frames;o.tieLines=config.ties;
    for(const v of config.windows){
     const e=l.plan.e.find(e=>e.id===v.id&&e.tip_==='pencere');
     if(!e)throw Error('Pencere bulunamadı.');
     updateOpening(l.plan,e,v.type,v);
    }
    validate(l.plan,m=>{throw Error(m)});
    BuildingStudio.inPlan(l.plan,()=>{
     const issues=[];structure(issues);
     if(issues.length)throw Error(issues[0]);
    });
   }
 }
 function apply(config){BuildingStudio.transaction(b=>configure(b,config));}

 const style="#job309{width:min(1060px,96vw);max-height:94dvh;border:1px solid #c9dce1;padding:0;border-radius:16px;margin:auto;background:white;color:#173346;box-shadow:0 25px 100px #1235;font:14px/1.5 \"Segoe UI\",sans-serif;color-scheme:light}\n#job309::backdrop{background:#112b3a85}\n#job309 *{box-sizing:border-box;color:inherit;font-family:inherit}\n#job309 form{display:flex;flex-direction:column;margin:0;height:min(760px,92dvh)}\n#job309 header,#job309 footer,#job309 nav{display:flex;align-items:center;gap:8px;padding:16px 24px;background:white;flex-wrap:wrap;border:0;border-bottom:1px solid #dce7e9}\n#job309 footer{border-top:1px solid #dce7e9;border-bottom:0}\n#job309 header div,#job309 footer output{flex:1}\n#job309 footer output{font-weight:600;color:#9b4323}\n#job309 h2,#job309 h3{margin:0;font-weight:650;font-size:21px;letter-spacing:-.4px}\n#job309 h3{font-size:17px;margin:0 0 8px}\n#job309 p,#job309 small{color:#526b7b;font-size:13px;margin:4px 0 14px}\n#job309 nav{padding:6px 20px;gap:3px}\n#job309 button,#job309 input,#job309 select{font-size:14px;min-height:37px;border:1px solid #c6d8dd;padding:6px 10px;background:white;border-radius:7px;box-shadow:none;color:#173346}\n#job309 button{font-weight:600;cursor:pointer}\n#job309 nav button{border-color:transparent!important}#job309 nav button[aria-current=true]{background:#dff4ee!important;color:#075847!important}\n#job309 button:hover,#job309 button[aria-current=true]{color:#075847;background:#dff4ee}\n#job309 button.primary{background:#056c5b;color:white;border-color:#056c5b}\n#job309 main{display:block;min-height:0;flex:1;overflow:auto;background:#f3f7f8;padding:18px 24px}\n#job309 article{background:#fff;border:1px solid #d6e3e6;border-radius:10px;padding:18px;margin:0 0 12px;display:block}\n#job309 [hidden]{display:none!important}\n#job309 label{display:flex;gap:8px;align-items:center;justify-content:flex-start;margin:4px 0;font-size:14px;cursor:pointer}\n#job309 input:not([type=checkbox]),#job309 select{min-width:0;width:100%;font-variant-numeric:tabular-nums}\n#job309 input[type=checkbox]{width:17px;height:17px;min-height:0;accent-color:#046c59}\n#job309 .fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(142px,100%),1fr));gap:10px;align-items:end}\n#job309 .fields label{display:grid;gap:4px;font-size:13px;font-weight:600;grid-template-columns:100%;min-width:0}\n#job309 .row{display:flex;gap:12px;align-items:center;flex-wrap:wrap;padding:9px 0;border-bottom:1px solid #edf1f3}\n#job309 .row b{flex:1;min-width:150px}\n#job309 .row select{max-width:220px}\n#job309 .row button{margin-left:auto}\n#job309 .del{color:#a03824;font-size:13px}\n#job309 .tag{font-size:12px;color:#076453;font-weight:700;letter-spacing:1px}\n#job309 table{font-size:13px;width:100%;border-collapse:collapse;background:white;text-align:left}\n#job309 td,#job309 th{padding:8px 10px;border-bottom:1px solid #d9e6e8;vertical-align:top}\n#job309 th{background:#e9f3f2}\n#job309 svg{max-height:310px;width:100%;display:block;background:#f7fafb}\n@media(max-width:640px){#job309 header,#job309 nav,#job309 footer,#job309 main,#job309 article{padding:10px}#job309 nav{flex-wrap:nowrap;overflow:auto}#job309 nav button{white-space:nowrap}#job309 footer output{flex-basis:100%}}\n";
 const priced=r=>r.job||r.sources.some(s=>s.hRule?.custom||s.jobShell||s.jobFinish)||r.name.includes('Servis boşluklu')||r.group==='Kapı / PVC'&&/Açıklık (720 × 1980|800 × 2000|800 × 2100|1600 × 2200|600 × 1800) mm/.test(r.size);
 function rates(b){
  const rows=[];
  for(const [index,l] of b.levels.entries())BuildingStudio.inPlan(l.plan,()=>{
   const rates=G.opt.factory?.rates||{};
   for(const r of LoadingList.calculate().rows){
    if(!priced(r)||r.buyer||r.group==='Kapı / PVC')continue;
    const key=JSON.stringify(['stock',r.name,r.size,r.unit]);
    rows.push({index,level:l.name,key,name:r.name,size:r.size,qty:r.qty??r.calculated,unit:r.unit,rate:rates[key]});
   }
   for(const r of Joinery.calculate({}).rows.filter(r=>r.label.includes('Barelli')||(['american','melamine'].includes(r.kind)&&['72/198','80/200','80/210'].includes(r.W/10+'/'+r.H/10))||(r.kind==='double-al'&&r.W===1600&&r.H===2200)||(!r.door&&r.W===600&&r.H===1800))){
    const key='item:'+r.key;
    rows.push({index,level:l.name,key,name:r.label+' · hazır takım',size:r.size,qty:r.ids.length,unit:'tk',rate:rates[key]});
   }
  });
  return rows;
 }
 function setRates(b,changes){
  for(const v of changes||[]){
   const o=b.levels[v.index].plan.opt;
   o.factory??={rates:{},labels:{},params:{}};
   const f=o.factory;
   f.rates??={};f.labels??={};f.params??={};
   if(v.rate==null)delete f.rates[v.key];
   else{
    if(!num(v.rate,0,1e10))throw Error('Birim fiyatı kontrol edin.');
    f.rates[v.key]=v.rate;
   }
  }
 }
 function rateTable(){
  return '<p>Fiyatlar imalat maliyetine kaydedilir. Bu tablo sadece proje eklerini gösterir. Boş fiyatlar tamamlanana kadar toplam kısmidir. Hazır takım fiyatı girilmezse kapının atölye reçetesi kullanılır. Genel giderler tam maliyet ekranında hesaplanır.</p><div id="jobRates"></div>';
 }
 const field=(key,label,v,txt=false)=>'<label>'+esc(label)+'<input name="'+key+'" type="'+(txt?'text" maxlength="70':'number" step="any')+'" value="'+esc(v)+'"></label>';
 const tick=(key,label,v)=>'<label><input name="'+key+'" type="checkbox" '+(v?'checked':'')+'>'+esc(label)+'</label>';
 const select=(k,list,v)=>'<select aria-label="'+esc(k)+'" name="'+k+'">'+Object.entries(list).map(([a,b])=>'<option value="'+esc(a)+'" '+(String(v)===a?'selected':'')+'>'+esc(b)+'</option>').join('')+'</select>';
 const btn=(k,label,cls='')=>'<button type="button" class="'+cls+'" data-job="'+k+'">'+label+'</button>';
 const card=(head,body)=>'<article><h3>'+head+'</h3>'+body+'</article>';
 const fields=(...list)=>'<div class="fields">'+list.join('')+'</div>';
 const table=(cols,rows)=>'<table><thead><tr>'+cols.map(k=>'<th>'+k+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
 const xy=p=>fmt(p.x)+' / '+fmt(p.y);
 function diagram(extra=[]){
  const segs=G.segs.map(s=>[getNode(s.n1),getNode(s.n2)]),nodes=[...segs.flat(),...extra.flatMap(a=>[a.p,a.q])];
  if(!nodes.length)return '';
  const x=Math.min(...nodes.map(p=>p.x)),y=Math.min(...nodes.map(p=>p.y)),w=Math.max(...nodes.map(p=>p.x))-x,h=Math.max(...nodes.map(p=>p.y))-y;
  const s=Math.min(790/Math.max(w,1),250/Math.max(h,1)),X=p=>round((p.x-x-w/2)*s+435),Y=p=>round((p.y-y-h/2)*s+150);
  const line=(p,q,c,t)=>'<line x1="'+X(p)+'" y1="'+Y(p)+'" x2="'+X(q)+'" y2="'+Y(q)+'" style="stroke:'+c+';stroke-width:'+t+'"/>';
  const occupied=[],labels=[];
  function tag(p,code,color){
   const x=X(p),y=Y(p),w=code.length*6.6+8;
   for(const dy of [-15,16,-32,33,-49,50,-66,67]){
    const cy=y+dy;
    if(cy<9||cy>292||occupied.some(a=>Math.abs(a.y-cy)<16&&Math.abs(a.x-x)<(a.w+w)/2))continue;
    occupied.push({x,y:cy,w});
    labels.push('<path d="M '+x+' '+y+' V '+cy+'" stroke="'+color+'"/><rect x="'+(x-w/2)+'" y="'+(cy-7)+'" width="'+w+'" height="15" rx="3" fill="white" opacity=".95"/><text x="'+x+'" y="'+(cy+4)+'" text-anchor="middle" font-size="11" style="fill:'+color+';font-weight:bold">'+esc(code)+'</text>');
    break;
   }
  }
  for(const a of extra.filter(a=>a.kind==='post'))tag(a.p,a.code,'#0f4052');
  let openings='';
  for(const [i,e] of G.elemanlar.filter(e=>e.guard||e.service).entries()){
   const a=pane(e);if(!a)continue;
   const c=e.service?'#037963':'#7b477b',p=a.p;
   tag(p,(e.service?'S':'F')+no(i),c);openings+='<circle cx="'+X(p)+'" cy="'+Y(p)+'" r="4" fill="'+c+'"/>';
  }
  return '<svg viewBox="0 0 870 300" role="img" aria-label="Kat planı ve özel imalat hatları">'+segs.map(([a,b])=>line(a,b,'#99abb5',3)).join('')+
   extra.filter(a=>a.kind!=='post').map(a=>line(a.p,a.q,a.kind==='tie'?'#b36432':'#087768',3)).join('')+
   extra.filter(a=>a.kind==='post').map(a=>'<rect x="'+(X(a.p)-4)+'" y="'+(Y(a.p)-4)+'" width="8" height="8" fill="#0f4052"/>').join('')+openings+labels.join('')+'</svg><p>Sol üst X / Y = '+xy({x,y})+' cm &nbsp; · &nbsp; Sağ alt = '+xy({x:x+w,y:y+h})+' cm &nbsp; · &nbsp; X sağa, Y aşağı</p>';
 }
 function report(b=BuildingStudio.current()){
  return b.levels.map(l=>BuildingStudio.inPlan(l.plan,()=>{
   const data=LoadingList.calculate(),stock=data.rows.filter(r=>priced(r)||r.name.includes('Barelli'));
   const geo=structure(),addr=geo.map(a=>[a.code,a.name,a.size,xy(a.p),a.kind==='post'?'—':xy(a.q),a.extra]);
   const extras=G.elemanlar.filter(e=>e.service||e.guard).map((e,i)=>[(e.service?'S':'F')+no(i),e.service?'Servis boşluğu':'Ferforje',e.service?fmt(e.en)+' × '+fmt(e.yuk)+' cm · alt kot '+fmt(PanelProduction.sill(e))+' cm':fmt(e.guard.w)+' × '+fmt(e.guard.h)+' cm',pane(e)?xy(pane(e).p):'—','—',e.service?'Doğramasız':'Pencere merkezinde']);
   return card(esc(l.name)+' · Proje ekleri','<p>'+esc(data.roofFinish||'')+'</p>'+diagram(geo)+
    (data.jobIssues||[]).map(t=>'<p>'+esc(t)+'</p>').join('')+
    (stock.length?table(['İmalat / tedarik','Özellik','Hesap','Sevk','Durum'],stock.map(r=>[r.name,r.size,(r.calculated==null?'—':fmt(r.calculated))+' '+r.unit,r.qty==null?'—':fmt(r.qty),r.status])):'<p>Bu katta ek malzeme seçilmedi.</p>')+
    ((addr.length+extras.length)?'<h3>Montaj konumları</h3>'+table(['Kod','Parça','Özellik','X / Y · cm','Uç · cm','Konum'],[...addr,...extras]):'')+
    '<p>Yeşil hat kiriş, koyu kare kolon, turuncu hat travers. S servis boşluğunu, F ferforjeyi gösterir. Kotlar kat tabanından ölçülür. Akslar yerleşim içindir. Kesim boyları, et kalınlıkları, dübel ve birleşim detayları ayrıca onaylanmalıdır.</p>');
  })).join('');
 }
 function print(b){
  const w=window.open('','_blank');if(!w)throw Error('Yazdırma için yeni pencereye izin verin.');
  w.document.write('<!doctype html><html lang="tr"><meta charset="utf-8"><title>Proje ekleri</title><style>'+style+'#job309{border:0;box-shadow:none;width:100%;max-height:none}article+article{break-before:page}tr{break-inside:avoid}@page{size:A4;margin:12mm}</style><div id="job309"><h2>'+esc(Studio.state().projectName)+' · İmalat ve montaj</h2>'+report(b)+'</div></html>');w.document.close();w.focus();w.print();
 }
 function open(page=0){
  if(!isPref())return;
  const b=BuildingStudio.current(),s=spec(),costs=b.levels[0].plan.opt.jobCosts||{},name=b.levels[b.active].name;
  const d=document.createElement('dialog');d.id='job309';
  const windows=G.elemanlar.filter(e=>e.tip_==='pencere'),zones=Object.fromEntries(G.roofs.map(z=>[z.id,z.name||z.id]));
  const tabs=['Duvar ve kapı','Açıklıklar','Kolon ve kiriş','Travers','İş kapsamı','İmalat ve montaj','Maliyet'];
  const section=(i,html)=>'<section data-tab="'+i+'" hidden>'+html+'</section>';
  const scope=(list,work)=>Object.entries(list).map(([k,v])=>'<div class="row"><b>'+esc(v)+'</b>'+select(k,{...(work?{'':'Kapsam dışı'}:{}),factory:'Firma',buyer:'Alıcıya ait'},work?costs[k]||'':s.supply?.[k]||'factory')+'</div>').join('');
  d.innerHTML='<style>'+style+'</style><form><header><div><span class="tag">PLAN STUDIO &nbsp; / &nbsp; '+esc(name)+'</span><h2>Proje seçenekleri</h2></div>'+btn('close','Vazgeç')+'</header><nav>'+tabs.map((t,i)=>btn('tab'+i,t)).join('')+'</nav><main>'+
   section(0,card('H profilleri','<p>Tüm katlarda düz H, üçlü H ve dörtlü birleşimler için geçerlidir.</p>'+tick('h12','H profillerinde 1,2 mm sac kullan',s.h12)+tick('allAnchored','Tüm H’ler dübelli olsun',s.allAnchored)+'<p>İşaretlemezseniz mevcut iç ve dış duvar kuralları uygulanır. Kulak kararı makas mesnedine bağlı kalır. Dübel adedi ve çapı bu seçimden türetilmez.</p>')+
   card('Duvar paneli',tick('wool','Duvar dolgusunu taş yünü yap',s.wool)+'<p>Doğrama ve servis boşlukları net yüzeyden düşülür. Dolgusuz panel ile taş yünü ayrı fiyatlanır. Çatı ve ara kat yalıtımı değişmez.</p>'+fields(field('density','Yoğunluk · kg/m³ (isteğe bağlı)',s.density)))+
   card('İç kapı',tick('lock','Amerikan ve melamin kapılarda barelli kilit takımı kullan',s.lock)+'<p>Yeni takım için mevcut genel kilit fiyatı kullanılmaz. Hazır takım veya parça fiyatlarını maliyet ekranından girin.</p>'))+
   section(1,card('Pencere ve servis açıklıkları','<p>'+esc(name)+' · Planda bir pencere yerleştirin. Aşağıda merkezin X / Y konumuna göre seçin. Servis boşluğu cam ve doğrama siparişine girmez. Pencereye döndüğünüzde eski ölçüleri geri gelir.</p>')+
    windows.map((e,i)=>'<article data-win="'+i+'"><div class="row"><b>'+(i+1)+'. '+(e.service?'Servis':'Pencere')+' · '+fmt(e.en)+' × '+fmt(e.yuk)+' cm</b><span>'+esc(e.id)+' &nbsp; X / Y '+(pane(e)?xy(pane(e).p):'—')+'</span>'+select('type',{normal:'Pencere',guard:'Ferforje koruma',service:'Servis boşluğu'},e.service?'service':e.guard?'guard':'normal')+'</div><div class="details"></div></article>').join(''))+
   section(2,card('İç kolon hattı','<p>'+esc(name)+' · İlk ve son kolonun merkezini plandaki X ve Y değerleriyle girin. Kolonlar eşit aralıklı yerleşir. Farklı aralıklar için tek kolon ekleyebilirsiniz.</p><div class="map"></div>'+btn('frame','+ Kolon hattı'))+'<div id="jobFrames"></div>')+
   section(3,card('Makas arası travers','<p>Bu kattaki çatının sıralı makasları arasına bir sıra ekler. Mesafe, makas açıklığı doğrultusunda en küçük X veya Y koordinatından ölçülür. Kot, kat tabanından profilin altına kadardır. Profil bilgilerini onaylı detaydan girin.</p><div class="map"></div>'+(G.roofs.length?btn('tie','+ Travers sırası'):'<p>Bu katta çatı yok. Önce çatı planını oluşturun.</p>'))+'<div id="jobTies"></div>')+
   section(4,card('Saha giderleri','<p>Her iş proje genelinde bir kez, zemin kat hesabında yer alır. Firma seçilirse toplam iş bedelini maliyet ekranından girin. Alıcı işlerinde sevk ve firma bedeli oluşmaz.</p>'+scope(services,true))+
    card('Ürün tedariki','<p>Yalnızca planda kullanılan ürünler sayılır. Tefriş kütüphanesinden ekleyin. Alıcı ürünleri montaj listesinde görünür.</p>'+scope(supply,false)))+
   section(5,btn('print','Yazdır / PDF')+'<p>Seçimlerin önizlemesi · Tüm katlar. Kayıt için Projeye uygula düğmesini kullanın.</p><div id="jobReport"></div>')+
   section(6,card('Ek ürün ve işlerin birim maliyetleri',rateTable()))+
   '</main><footer><output role="alert"></output>'+btn('check','Yerleşimi göster')+'<button type="submit" class="primary">Projeye uygula</button></footer></form>';
  document.body.append(d);
  const $=sel=>d.querySelector(sel),all=sel=>[...d.querySelectorAll(sel)],el=(par,k)=>par.querySelector('[name="'+k+'"]'),val=(par,k)=>el(par,k)?.value,number=(p,k)=>el(p,k)?.valueAsNumber;
  const error=m=>$('output').textContent=m;
  function details(p){
   const e=windows[p.dataset.win],t=val(p,'type'),slot=p.querySelector('.details');
   slot.innerHTML=t==='normal'?'':t==='guard'?fields(field('w','Koruma eni · cm',e.guard?.w??e.en),field('h','Yükseklik · cm',e.guard?.h??e.yuk))+tick('flip','Diğer duvar yüzüne yerleştir',e.guard?.flip)+'<small>Şematik motif · Ölçüler pencere merkezine uygulanır.</small>':
    fields(field('w','Boşluk eni · cm',e.service?e.en:100),field('h','Yükseklik · cm',e.service?e.yuk:''),field('sill','Alt kot · cm',e.service?PanelProduction.sill(e):''))+'<small>125,5 cm pano aksında ortalı 100 cm açıklık iki yanda 12,75 cm bırakır. Gerçek kesim için pano kenarlarını kontrol edin.</small>';
   p.dataset.dirty='1';
  }
  for(const p of all('[data-win]')){details(p);delete p.dataset.dirty;el(p,'type').onchange=()=>details(p);p.oninput=()=>p.dataset.dirty='1';}
  function add(kind,l={}){
   const tie=kind==='tie',p=document.createElement('article');p.dataset.line=kind;
   p.innerHTML='<div class="row"><b>'+(tie?'Travers':'İç kolon')+'</b>'+btn('delete','Kaldır','del')+'</div>'+
   (tie?'<label>Çatı bölümü '+select('zone',{'':'Bölüm seçin',...zones},l.zone??G.roofs[0]?.id)+'</label>'+fields(field('offset','Mesafe · cm',l.offset),field('z','Alt kot · cm',l.z)):
    fields(field('x','Başlangıç X · cm',l.x),field('y','Başlangıç Y · cm',l.y),field('x2','Bitiş X · cm',l.x2),field('y2','Bitiş Y · cm',l.y2))+
    fields(field('count','Kolon adedi',l.count??1),field('side','Kare kesit · mm',l.side??100),field('z','Kolon boyu · cm',l.z??G.opt.h),field('post','Profil / et kalınlığı',l.post,true))+tick('beam','Kolon üstüne kiriş ekle',l.beam))+
   '<div class="cross">'+fields(field('profile',tie?'Travers profili':'Kiriş profili',l.profile,true),field('w','Kesit eni · mm',l.w),field('h','Kesit yüksekliği · mm',l.h))+'</div>';
   if(!tie){
    const sync=()=>{p.querySelector('.cross').hidden=!el(p,'beam').checked;for(const k of ['x2','y2'])el(p,k).disabled=number(p,'count')===1};
    el(p,'count').oninput=el(p,'beam').onchange=sync;sync();
   }
   $(tie?'#jobTies':'#jobFrames').append(p);return p;
  }
  (G.opt.frameLines||[]).forEach(l=>add('frame',l));(G.opt.tieLines||[]).forEach(l=>add('tie',l));
  const rateChanges=new Map();
  function draft(){const tmp=structuredClone(b);configure(tmp,read());return tmp;}
  function showRates(){
   const box=$('#jobRates'),list=rates(draft());
   box.innerHTML='<h3></h3><table><thead><tr><th>Kat / kalem</th><th>Miktar</th><th>Birim fiyat · TL</th><th>Tutar · TL</th></tr></thead><tbody>'+list.map((r,i)=>'<tr><td>'+esc(r.level)+' · <b>'+esc(r.name)+'</b><br>'+esc(r.size)+'</td><td>'+fmt(r.qty)+' '+esc(r.unit)+'</td><td><input style="min-width:96px" data-rate="'+i+'" aria-label="'+esc(r.name)+'" type="number" step="any" min="0" value="'+esc(r.rate)+'"></td><td class="amount"></td></tr>').join('')+'</tbody></table>';
   const amounts=box.querySelectorAll('.amount');const sum=()=>{
    let amount=0,missing=0;
    list.forEach((r,i)=>{
     const ok=num(r.rate,0,1e10);
     if(ok)amount+=r.qty*r.rate;else missing++;
     amounts[i].textContent=ok?fmt(r.qty*r.rate):'—';
    });
    box.querySelector('h3').textContent=list.length?fmt(amount)+' TL · '+missing+' boş fiyat':'Fiyatlanacak ek kalem yok.';
   };
   box.oninput=e=>{
    const r=list[e.target.dataset.rate];if(!r)return;
    r.rate=e.target.value===''?null:e.target.valueAsNumber;
    rateChanges.set(r.index+'|'+r.key,r);sum();
   };sum();
  }
  function read(){
   const spec={supply:{}},costs={},frames=[],ties=[],changes=[];
   for(const k of ['h12','allAnchored','lock','wool'])spec[k]=el(d,k).checked;
   if(val(d,'density')!=='')spec.density=number(d,'density');
   for(const k in services)if(val(d,k))costs[k]=val(d,k);
   for(const k in supply)spec.supply[k]=val(d,k);
   for(const p of all('[data-line]')){
    const n=k=>number(p,k),t=k=>val(p,k)?.trim(),base={profile:t('profile'),w:n('w'),h:n('h'),z:n('z')};
    if(p.dataset.line==='tie'){if(!t('zone'))throw Error('Travers için bir çatı bölümü seçin.');ties.push({...base,zone:t('zone'),offset:n('offset')});}
    else{
     const count=n('count'),beam=el(p,'beam').checked;
     frames.push({...base,count,beam,post:t('post'),side:n('side'),x:n('x'),y:n('y'),x2:count===1?n('x'):n('x2'),y2:count===1?n('y'):n('y2'),...(!beam?{profile:'—',w:n('side'),h:n('side')}:{})});
    }
   }
   for(const p of all('[data-win][data-dirty]'))changes.push({id:windows[p.dataset.win].id,type:val(p,'type'),w:number(p,'w'),h:number(p,'h'),sill:number(p,'sill'),flip:!!el(p,'flip')?.checked});
   return {spec,costs,frames,ties,windows:changes,rates:[...rateChanges.values()]};
  }
  function map(){
   const data=read(),plan=structuredClone(b.levels[b.active].plan);
   Object.assign(plan.opt,{frameLines:data.frames,tieLines:data.ties});
   validate(plan,m=>{throw Error(m)});
   BuildingStudio.inPlan(plan,()=>{
    const issues=[],geo=structure(issues);
    for(const slot of all('.map'))slot.innerHTML=diagram(geo)+'<p>'+geo.filter(a=>a.kind==='post').length+' kolon · '+geo.filter(a=>a.kind==='beam').length+' kiriş · '+geo.filter(a=>a.kind==='tie').length+' travers</p>';
    error(issues[0]||'');
   });
  }
  function tab(i){
   error('');all('[data-tab]').forEach(a=>a.hidden=+a.dataset.tab!==i);
   all('nav button').forEach((a,j)=>a.setAttribute('aria-current',String(i===j)));
   $('[data-job=check]').hidden=![2,3].includes(i);
   if(i===5){$('#jobReport').replaceChildren();$('#jobReport').innerHTML=report(draft())}
   if(i===6){$('#jobRates').replaceChildren();showRates()}
   $('main').scrollTop=0;
   if(i===2||i===3)map();
  }
  d.onclick=e=>{
   const k=e.target.closest('[data-job]')?.dataset.job;if(!k)return;
   try{
    if(k==='close')d.close();
    else if(k.startsWith('tab'))tab(+k.slice(3));
    else if(k==='delete')e.target.closest('article').remove();
    else if(k==='frame'||k==='tie')add(k).scrollIntoView({block:'nearest'});
    else if(k==='check'){map();$('main').scrollTop=0}
    else if(k==='print')print(draft());
   }catch(e){error(e.message)}
  };
  $('form').onsubmit=e=>{e.preventDefault();try{apply(read());d.close()}catch(e){error(e.message)}};
  d.onkeydown=e=>e.stopPropagation();d.onclose=()=>d.remove();d.showModal();tab(page);
  if(page===1){const i=windows.findIndex(e=>G.secili?.id===e.id);if(i>=0){const target=$('[data-win="'+i+'"]');target.style.borderColor='#00816b';target.scrollIntoView({block:'center'})}}
 }
 return {open,apply,validate,prepare,append,ties,structure,windowMark,plan,model,report,spec};
})();
