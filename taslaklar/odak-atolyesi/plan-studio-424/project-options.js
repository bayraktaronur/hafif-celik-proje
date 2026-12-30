// Local gable axes are measured from the first truss support, in mm.
// The drawing grid is explicitly independent of the wall panel module.
window.GableVents=(()=>{
 'use strict';
 const defaults={placement:'balanced',w:400,h:1400,bottom:100,tint:'wall',color:'#ecece7',reviewed:false};
 const pitch=1250,fmt=n=>n.toLocaleString('tr-TR',{maximumFractionDigits:2}),esc=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 const current=()=>G.opt?.gableVents;
 function validate(o,fail){
  const c=o.gableVents;if(c===undefined)return;
  const valid=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b;
  if(!c||!valid(c.w,80,1200)||!valid(c.h,80,4000)||!valid(c.bottom,0,4000)||!['wall','eave','custom'].includes(c.tint)||!/^#[a-f0-9]{6}$/i.test(c.color)||typeof c.reviewed!=='boolean')fail('Baş makas menfezinin ölçüsünü ve renk seçimini kontrol edin.');

  if(c.placement!==undefined&&!['balanced','legacy'].includes(c.placement))fail('Menfez düzeni tanınmadı.');
  if(c.heads!==undefined){
   if(!Array.isArray(c.heads)||c.heads.length>1000)fail('Baş makas listesi geçersiz.');
   const set=new Set();
   for(const head of c.heads){
    if(!head||!['number','string'].includes(typeof head.zone)||![-1,1].includes(head.side)||!Array.isArray(head.items)||head.items.length>120)fail('Baş makas seçimi geçersiz.');
    const key=JSON.stringify([head.zone,head.side]);if(set.has(key))fail('Aynı baş makas iki defa girilmiş.');set.add(key);
    for(const p of head.items)if(!p||!Number.isFinite(p.at)||p.at<0||!valid(p.w,80,1200)||!valid(p.h,80,4000)||!valid(p.bottom,0,4000))fail('Menfez ölçü ve konumlarını kontrol edin.');
   }
  }
 }
 const paint=(z,c)=>c.tint==='custom'?c.color:c.tint==='eave'?window.Paint3D?.paintEdge({kind:'fascia',zone:z.id})||'#d8dedc':window.Paint3D?.paintEdge({kind:'cladding',mountedGable:true,zone:z.id})||G.paint3D?.exterior?.hex||G.opt.woodFacade?.wood||window.Wall3D?.panelColor||'#e3dac8';
 function clip(poly,dist){
  const out=[];
  for(let i=0;i<poly.length;i++){
   const a=poly[i],b=poly[(i+1)%poly.length],x=dist(a),y=dist(b);
   if(x>=0)out.push(a);
   if(x*y<0){const t=x/(x-y);out.push({x:a.x+t*(b.x-a.x),y:a.y+t*(b.y-a.y),z:a.z+t*(b.z-a.z)})}
  }
  return out
 }
 const area=p=>Math.abs(p.reduce((sum,v,i)=>{const q=p[(i+1)%p.length];return sum+v.y*q.z-v.z*q.y},0))/2;
 function subtract(poly,box){
  const outside=[];let inside=poly;
  for(const dist of [p=>p.y-box.left,p=>box.right-p.y,p=>p.z-box.bottom,p=>box.top-p.z]){
   if(!inside.length)break;
   const part=clip(inside,p=>-dist(p));if(area(part)>.001)outside.push(part);
   inside=clip(inside,dist);
  }
  return {outside:area(inside)>.001?outside:[poly],overlap:area(inside)}
 }
 // Axis projection only. Do not infer section depth or modify reference steel.
 function projected(segment,at,c){
  const [x,y,X,Y]=segment;
  let lo=0,hi=1;
  for(const [start,delta,min,max] of [[x,X-x,at-c.w/2,at+c.w/2],[y,Y-y,c.bottom,c.bottom+c.h]]){
   if(Math.abs(delta)<1e-8){if(start<min||start>max)return false;continue}
   const a=(min-start)/delta,b=(max-start)/delta;
   lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));
   if(lo>hi)return false;
  }
  return true;
 }
 // All public dimensions and head-local positions are in mm.
 const round=n=>Math.round(n*100)/100;
 const plain=({at,w,h,bottom})=>({at,w,h,bottom});
 function errors(meta, v, list=[]){
  const {span,chord,envelope}=meta,{at,w,h,bottom}=v;
  if(![at,w,h,bottom].every(Number.isFinite)||w<80||w>1200||h<80||h>4000||bottom<0||bottom>4000)return 'Ölçü aralığını kontrol edin.';
  const half=w/2,top=bottom+h,left=at-half,right=at+half;
  if(left<0||right>span)return 'Kasa A ve B uçları arasında kalmalı.';
  if(chord){
   const max=chord.heel+chord.slope*(Math.min(at,span-at)-half)-chord.depth*Math.hypot(1,chord.slope);
   if(bottom<chord.depth)return 'Alt başlıkla çakışıyor. Alt kotu en az '+fmt(Math.ceil(chord.depth))+' mm yapın.';
   if(top>max+.00001)return max-bottom<80?'Başlığa çok yakın. Ortaya taşıyın.':'Üst başlıkla çakışıyor. Bu noktada boy en fazla '+fmt(Math.floor(max-bottom))+' mm.';
  }
  const clearance={left:left-10,right:right+10,bottom,top:top+10};
  if(Math.abs(envelope.reduce((s,r)=>s+subtract(r.map(p=>({x:0,y:p.x,z:p.y})),clearance).overlap,0)-(w+20)*(h+10))>2)return 'Kasa alın yüzeyine sığmıyor.';
  if(list.some(p=>p!==v&&Math.abs(at-p.at)<(p.w+w)/2+10&&bottom<p.bottom+p.h+10&&top+10>p.bottom))return 'Kasalar çakışıyor. Çizimde en az 10 mm boşluk bırakın.';
  return '';
 }
 function inspect(meta,rows){
  return rows.map((v,i)=>({...plain(v),key:'V'+String(i+1).padStart(2,'0'),error:errors(meta,v,rows),overlap:meta.webs.some(web=>projected(web,v.at,v))}));
 }
 function arrange(meta,c,mode){
  const mid=meta.span/2,make=at=>plain({...c,at:round(at)});
  const atGrid=[];
  for(let x=pitch;x<meta.span-.001;x+=pitch)atGrid.push(make(x));
  if(mode==='legacy')return atGrid.filter(v=>!errors(meta,v));
  const single=[make(mid)];
  const options=[];
  for(let x=pitch;x<=mid-pitch/2;x+=pitch){
   const group=mode==='three'?[make(x),make(mid),make(meta.span-x)]:[make(x),make(meta.span-x)];
   if(group.length===3&&mid-x<pitch)continue;
   const check=inspect(meta,group);
   if(!check.some(v=>v.error))options.push({group,hits:check.filter(v=>v.overlap).length,gap:Math.abs(mid-x-(mode==='three'?pitch*1.35:pitch))});
  }
  options.sort((a,b)=>a.hits-b.hits||a.gap-b.gap);
  if(mode==='two'||mode==='three'){
   // If no mirrored corner grid fits, offer a centred group of the requested size.
   const radius=mode==='three'?pitch:pitch/2;
   const centred=[make(mid-radius),...(mode==='three'?single:[]),make(mid+radius)];
   const check=inspect(meta,centred);
   if(!check.some(p=>p.error)&&(!options.length||check.filter(p=>p.overlap).length<options[0].hits))return centred;
   return options[0]?.group||[];
  }
  if(mode==='balanced'&&options[0]?.hits===0)return options[0].group;
  return single;
 }


 function layout(c=current(),skins){
  const heads=[],issues=[];
  if(!c||!G.roofs?.length||!window.RoofStudio)return {heads,issues,total:0};
  const C=RoofCore;
  skins=skins||RoofStudio.planStructure();
  for(const z of G.roofs){
   if(z.type!=='besik'||z.parapet||z.sourceRoomId||z.autoBay)continue;
   if(z.outline||z.childJoin||z.compound||z.attachment){issues.push((z.name||z.id)+' · Birleşik veya özel alın için menfez akslarını ayrıca kontrol edin.');continue}
   const trusses=RoofWorkflow.trusses(z);
   const axis=trusses.length&&Math.abs(trusses[0].q.x-trusses[0].p.x)<Math.abs(trusses[0].q.y-trusses[0].p.y)?'x':'y';
   const sorted=trusses.slice().sort((a,b)=>a.p[axis]-b.p[axis]);
   const planes=skins.filter(f=>f.mountedGable&&!f.stepSkin&&f.zone===z.id).map(f=>({f,poly:f.poly.map(p=>({...C.untransform(z,p),z:p.z}))})).filter(a=>a.poly.every(p=>Math.abs(p.x-a.poly[0].x)<.002)&&area(a.poly)>1);
   for(const [i,f] of sorted.entries()){
    if(f.trussKind!=='head')continue;
    const a=C.untransform(z,f.p),b=C.untransform(z,f.q),side=a.x<z.w/2?-1:1;
    const span=Math.round(10000*Math.hypot(f.p.x-f.q.x,f.p.y-f.q.y))/1000;
    const matches=planes.filter(r=>{const dx=(r.poly[0].x-a.x)*side;return dx>0&&dx<15});
    const key='M'+String(i+1).padStart(2,'0'),title=(z.name||z.id)+' · '+key;
    if(!matches.length||b.y<=a.y){issues.push(title+' · Dış alın yüzü belirlenemedi.');continue}
    const front=Math.max(...matches.map(r=>side*r.poly[0].x))*side;
    const sheets=matches.filter(r=>Math.abs(r.poly[0].x-front)<.01);
    const level=z.wallTop??z.h;
    const envelope=sheets.map(r=>r.poly.map(p=>({x:(p.y-a.y)*10,y:(p.z-level)*10})));
    const profile=window.PurlinAssembly?.profile?.(z,f,RoofStudio.model());
    const webs=profile?.webs||[],blocked=[];
    const chord=profile?{depth:profile.depth,heel:profile.heel,crest:profile.crest,slope:profile.slope}:null;
    const meta={zone:z.id,side,span,webs,chord,envelope};
    const saved=c.heads?.find(h=>h.zone===z.id&&h.side===side);
    const rows=saved?saved.items:arrange(meta,c,c.placement||'legacy');
    const checks=inspect(meta,rows),parts=[];
    for(const p of checks){
     if(p.error){issues.push(title+' · '+p.key+' · '+p.error);continue}
     const y=a.y+p.at/10,base=level+p.bottom/10;
     const point=C.transform(z,{x:a.x,y});
     const box={left:y-p.w/20,right:y+p.w/20,bottom:base,top:base+p.h/10};
     parts.push({...p,point,box});
    }
    const info={...meta,key,level:level*10,title,parts,rows:checks,skipped:[],blocked:[],origin:{x:f.p.x*10,y:f.p.y*10},end:{x:f.q.x*10,y:f.q.y*10},color:paint(z,c),w:c.w,h:c.h,bottom:c.bottom,reviewed:c.reviewed&&checks.every(p=>!p.error),manual:!!saved};
    heads.push({info,side,front,matches,z});
    const over=parts.filter(p=>p.overlap);
    if(over.length)issues.push(title+' · '+over.map(p=>p.key).join(', ')+' arkasında referans makas profili görünüyor. Montaj derinliğini kontrol edin.');
    else if(parts.length&&!webs.length)issues.push(title+' · Makas iç profil çizimi olmadığı için izdüşüm kontrolü yapılamadı.');
    if(!parts.length&&!saved&&!rows.length)issues.push(title+' · Seçilen ölçüde menfez sığmıyor.');
   }
  }
  if(!heads.length&&!issues.length)issues.push('Dışa bakan beşik çatı baş makası bulunamadı.');
  return {heads,issues,total:heads.reduce((s,h)=>s+h.info.parts.length,0)}
 }
 function spec(c,color){return fmt(c.w)+' × '+fmt(c.h)+' mm · Sabit açık · '+color}
 function append(add,issues){
  const c=current();if(!c)return;
  const plan=layout(c);issues.push(...plan.issues);
  if(plan.total&&!c.reviewed)issues.push('Menfez ölçüsü ve kotu taslak. Ürün ve karkas uyumunu kontrol edin.');
  for(const {info:h} of plan.heads)for(const p of h.parts){
   const code=h.key+':'+p.key;
   add('Baş makas menfezi',spec(p,h.color),'adet',1,{id:'vent:'+h.zone+':'+code,point:p.point,code,ventDraft:!h.reviewed||!h.webs.length||p.overlap,extra:h.title+' · A’dan '+fmt(p.at)+' mm · Alt kot '+fmt(p.bottom)+' mm'+(p.overlap?' · Profil izdüşümünü kontrol edin':'')},(c.reviewed?'':'Taslak ölçü. ')+'Sabit açık, yatay lamelli. Makas ve açıklık detayını teyit edin.');
  }
 }
 function model(items){
  const c=current();if(!c)return;
  const {heads}=layout(c,items),replace=new Map(),vents=[];
  for(const {info:h,z,side,front,matches} of heads){
   const world=(x,y,height)=>({...RoofCore.transform(z,{x,y}),z:height});
   for(const {f,poly} of matches){
    let pieces=[poly];
    for(const p of h.parts)pieces=pieces.flatMap(t=>subtract(t,p.box).outside);
    if(h.parts.length)replace.set(f,pieces.map(t=>({...f,poly:t.map(a=>world(a.x,a.y,a.z))})));
   }
   for(const p of h.parts){
    const {left:l,right:r,bottom:b,top:t}=p.box;
    const meta={kind:'gableVent',partId:'vent:'+z.id+':'+h.key+':'+p.key,zone:z.id,jobLabel:h.key+' · '+p.key+' · Baş makas menfezi',jobDetail:spec(p,h.color)+' · A’dan '+fmt(p.at)+' mm · Alt kot '+fmt(p.bottom)+' mm · '+(h.reviewed?'Ölçü kontrol edildi':'Taslak')+(p.overlap?' · Profil izdüşümü, montajı kontrol edin':'')};
    const v=(y,height,d)=>world(front+side*d,y,height);
    const face=(color,shade,...poly)=>vents.push({...meta,poly,color,shade});
    const rim=Math.min(2.4,(r-l)*.14,(t-b)*.14),color=h.color;
    const bar=(y1,y2,z1,z2)=>face(color,.91,v(y1,z1,1.65),v(y2,z1,1.65),v(y2,z2,1.65),v(y1,z2,1.65));
    bar(l,l+rim,b,t);bar(r-rim,r,b,t);bar(l+rim,r-rim,b,b+rim);bar(l+rim,r-rim,t-rim,t);
    for(const [i,j,depth] of [[l,l+rim,.68],[r,r-rim,.56]]){
     face(color,depth,v(i,b,0),v(i,t,0),v(i,t,1.65),v(i,b,1.65));
     face(color,depth,v(j,b+rim,-.8),v(j,t-rim,-.8),v(j,t-rim,1.65),v(j,b+rim,1.65));
    }
    for(const [top,bottom] of [[t,t-rim],[b,b+rim]]){
     face(color,.65,v(l,top,0),v(r,top,0),v(r,top,1.65),v(l,top,1.65));
     face(color,.67,v(l+rim,bottom,-.8),v(r-rim,bottom,-.8),v(r-rim,bottom,1.65),v(l+rim,bottom,1.65))
    }
    const count=Math.max(2,Math.round((t-b-2*rim)/6)),step=(t-b-2*rim)/count;
    for(let n=0;n<count;n++){
     const a=b+rim+n*step;
     face(color,.85,v(l+rim,a+.19*step,1.4),v(r-rim,a+.19*step,1.4),v(r-rim,a+.93*step,-.55),v(l+rim,a+.93*step,-.55));
     face('#46514f',.72,v(l+rim,a+.16*step,1.39),v(r-rim,a+.16*step,1.39),v(r-rim,a+.24*step,1.39),v(l+rim,a+.24*step,1.39));
    }
   }
  }
  if(vents.length){
   for(let i=items.length-1;i>=0;i--){const p=replace.get(items[i]);if(p)items.splice(i,1,...p)}
   items.push(...vents)
  }
 }


function ventFigure(h,active=-1){
 const fmt=n=>n.toLocaleString('tr-TR',{maximumFractionDigits:2});
 const points=h.envelope.flat(),min=Math.min(...points.map(p=>p.x)),max=Math.max(...points.map(p=>p.x)),top=Math.max(1,...points.map(p=>p.y));
 const k=Math.min(758/(max-min),222/top),X=n=>425+(n-(max+min)/2)*k,Y=n=>277-n*k;
 const ink='#17374a',color='#007562',muted='#627684';
 const line=(x1,y1,x2,y2,c,width=1,dash='')=>'<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+c+'" stroke-width="'+width+'" stroke-dasharray="'+dash+'"/>';
 const txt=(x,y,s,c=ink,size=16)=>'<text text-anchor="middle" x="'+x+'" y="'+y+'" fill="'+c+'" font-size="'+size+'" font-weight="600">'+s+'</text>';
 const viewTop=active>=0?Math.max(0,Math.floor(Y(top)-44)):0;
 let s='<svg data-k="'+k+'" data-mid="'+((max+min)/2)+'" viewBox="0 '+viewTop+' 850 '+(389-viewTop)+'" role="img" aria-label="A ucundan itibaren menfez yerleşimi" style="display:block;width:100%;font-family:Segoe UI,sans-serif">';
 for(const poly of h.envelope)s+='<polygon fill="#edf2f4" stroke="#7f98a5" points="'+poly.map(p=>X(p.x)+','+Y(p.y)).join(' ')+'"/>';
 if(h.chord){
  const {heel,crest,depth,slope}=h.chord,mid=depth*Math.hypot(1,slope)/2;
  s+=line(X(0),Y(heel-mid),X(h.span/2),Y(crest-mid),'#527284',depth*k)+line(X(h.span/2),Y(crest-mid),X(h.span),Y(heel-mid),'#527284',depth*k);
  s+=line(X(0),Y(depth/2),X(h.span),Y(depth/2),'#527284',depth*k);
 }
 for(const [x,y,u,v] of h.webs||[])s+=line(X(x),Y(y),X(u),Y(v),'#8ba1ac',2.1);
 s+=line(X(0),277,X(h.span),277,ink,3);
 for(const [x,side] of [[0,'A'],[h.span,'B']]){
  s+=line(X(x),277,X(x),357,muted)+txt(X(x),305,side,ink,17);
 }
 for(const x of h.skipped)s+=line(X(x),282,X(x),291,'#91a6b2',1.6);
 const small=h.parts.some((p,i)=>h.parts.some((t,j)=>j!==i&&Math.abs(t.at-p.at)*k<66));
 if(active>=0){
  s+=line(X(h.span/2),Y(top)-12,X(h.span/2),279,'#59878f',1.25,'6 5');
  for(let ax=1250;ax<h.span;ax+=1250)s+=line(X(ax),278,X(ax),285,'#8fa4ac',1.5)
 }
 for(const [i,p] of h.parts.entries()){
  const chosen=active===i,tone=p.error?'#ba243b':p.overlap?'#ad4a08':color;
  const x=X(p.at),y=Y(p.bottom+p.h),w=p.w*k,b=Y(p.bottom);
  if(active>=0)s+='<g data-v="'+i+'" style="cursor:grab" aria-label="'+p.key+'"><rect fill="transparent" x="'+(x-Math.max(w/2,15))+'" y="'+(y-34)+'" width="'+Math.max(w,30)+'" height="'+(b-y+40)+'"/>';
  if(chosen)s+='<rect x="'+(x-w/2-5)+'" y="'+(y-5)+'" width="'+(w+10)+'" height="'+(b-y+10)+'" rx="4" fill="none" stroke="#1264ad" stroke-width="2.5"/>';
  s+=line(x,y-13,x,293,color,1,'4 4');
  s+='<rect x="'+(x-w/2)+'" y="'+y+'" width="'+w+'" height="'+(b-y)+'" fill="'+(p.error?'#ffdedb':p.overlap?'#ffddad':'#c2e6dd')+'" fill-opacity=".8" stroke="'+tone+'" stroke-width="2"/>';
  for(let u=y+5;u<b;u+=5)s+=line(x-w/2,u,x+w/2,u,tone);
  if(!small||chosen||active<0&&i%2===0)s+=txt(x,y-20,p.key,tone,17);
  if((!small||chosen)&&p.at>h.span*.05&&p.at<h.span*.95)s+=txt(x,316,fmt(p.at),chosen?'#1264ad':color,15);
  if(chosen)s+='<g data-height="1" style="cursor:ns-resize"><title>Boyu değiştirmek için yukarı veya aşağı sürükleyin</title><rect x="'+(x-16)+'" y="'+(y-15)+'" width="32" height="22" fill="transparent"/><rect x="'+(x-9)+'" y="'+(y-10)+'" width="18" height="10" rx="4" fill="#1264ad" stroke="white" stroke-width="2"/></g>';
  if(active>=0)s+='</g>';
 }
 s+=line(X(0),347,X(h.span),347,muted)+txt(425,373,'A – B   ·   '+fmt(h.span)+' mm',ink,18);
 return s+'</svg>'
}


 function open(){
  const d=document.createElement('dialog'),saved=current(),init={...defaults,...saved};
  const setup=layout(saved||defaults),heads=setup.heads.map(t=>t.info);
  let groups=heads.map(h=>h.rows.map(plain)),ix=0,sel=0,drag=null,history=[],hint='';
  const meta=()=>heads[ix],list=()=>groups[ix]||[],item=()=>list()[sel];
  d.id='ventDialog';d.setAttribute('aria-label','Baş makas menfezleri');
  d.style.cssText='margin:auto;position:fixed;inset:0;width:min(1180px,97vw);height:fit-content;min-height:0;max-height:96vh;border-radius:15px;border:1px solid #c6d6dd;background:white;padding:0;overflow:auto;box-shadow:0 14px 80px #122e4766;color:#18384e';
  document.body.append(d);d.onclose=()=>d.remove();
  const host=document.createElement('div');d.append(host);const root=host.attachShadow({mode:'open'});
  const field=(id,label,min,max,step=1)=>'<label>'+label+'<input required type="number" name="'+id+'" min="'+min+'" max="'+max+'" step="'+step+'" inputmode="decimal" autocomplete="off"></label>';
  root.innerHTML='<style>*{box-sizing:border-box}form{margin:0;color:#18384e;font:14px/1.38 "Segoe UI",Arial,sans-serif}header,footer,.row,.tools,#chips{display:flex;align-items:center;gap:8px;justify-content:space-between} header,footer{padding:13px 20px;position:sticky;background:white;z-index:2}header{border-bottom:1px solid #d7e3e6;top:0}header .check{margin-left:auto;padding:0 9px}footer{bottom:0;border-top:1px solid #d7e3e6}h2{font-size:21px;margin:0}p,figure{margin:0}small,.help,#other,.tools span{color:#476170;font-size:13px}b{color:#076452}main{display:grid;grid-template-columns:minmax(0,1fr) 300px}aside,section{padding:17px 20px;display:grid;align-content:start;min-width:0;gap:12px}aside{background:#f6faf9;border-left:1px solid #dbe6e9}fieldset{display:grid;border:0;margin:0;padding:0;gap:11px;min-width:0} label{display:grid;gap:5px;font-size:14px;flex:1;min-width:0}.check{display:flex;align-items:center;gap:7px;cursor:pointer;flex:none;font-size:13px} input,select,button{font:inherit;border:1px solid #bed0d6;border-radius:7px;padding:8px 10px;color:#18384e;min-width:0;background:white;width:100%} input[type=checkbox]{margin:1px 0;height:17px;width:17px;flex:none;accent-color:#006b55}input[type=color]{width:44px;height:36px;padding:3px}input:invalid{border-color:#bf3b28}.color{align-items:end;border-top:1px solid #cfdedc;padding-top:10px}button,select{cursor:pointer} button{width:auto;padding:7px 12px;font-weight:600}button[type=submit],button[aria-pressed=true]{background:#006956;color:white;border-color:transparent}button[type=submit]{padding:9px 24px}button:disabled,fieldset:disabled{opacity:.55;cursor:default}button:hover:enabled{border-color:#006b55}button:focus-visible,input:focus-visible,select:focus-visible,figure:focus-visible{outline:2px solid #1b819f;outline-offset:2px} #remove{color:#aa3d2c}#add{color:#006956;background:#e7f6f2;border-color:#9bcabe}#position{font-size:13px;color:#275675;font-variant-numeric:tabular-nums}.tools,#chips{justify-content:flex-start;flex-wrap:wrap}.tools span{margin-right:4px}#undo{margin-left:auto} figure{border:1px solid #cfdee3;background:#fcfdfd;border-radius:10px;touch-action:none;user-select:none;overflow:hidden}figure svg{height:clamp(215px,37vh,374px)}#msg{color:#395b62;background:#f2f6f6;padding:9px 12px;border-radius:7px;font-size:13px;min-height:52px}#msg.warn{color:#844004;background:#fff4de}#msg.bad,.bad{color:#a62523;background:#fff0ed}#scope{max-width:56%}#sum{margin-right:auto}#chips{max-height:86px;overflow:auto}#chips button{padding:5px 11px}#close{border:none}button[aria-pressed=true].bad{background:#aa3734;color:white} @media(max-height:780px){header,footer{padding:8px 16px}main{grid-template-columns:minmax(0,1fr) 276px}aside,section{gap:8px;padding:11px 14px}fieldset{gap:7px}input,select,button{padding:6px 8px}figure svg{height:clamp(164px,33vh,260px)}}@media(max-width:840px){main{grid-template-columns:1fr}header,.row,.tools,footer{flex-wrap:wrap}section,aside{padding:12px}.row label{min-width:90px}#sum{font-size:12px}header small{display:none}#scope{max-width:100%}figure svg{height:auto}h2{font-size:17px}}[hidden]{display:none!important}</style>'+
  '<form><header><div><h2>Baş makas menfezleri</h2><small>'+esc(Studio.state().projectName)+'　·　Sabit açık, yatay lamelli</small></div><label class="check"><input type="checkbox" name="use" '+(saved?'checked':'')+'>Bu projede kullan</label><button id="close" aria-label="Kapat" type="button">✕</button></header>'+
  '<main><section><div class="row"><select id="scope" aria-label="Düzenlenecek baş makas"></select><b id="count"></b></div>'+
  '<div class="tools"><span>Düzen</span><button type="button" data-set="one">Tek</button><button type="button" data-set="two">İkili</button><button type="button" data-set="three">Üçlü</button><button type="button" id="add">+ Ekle</button><button type="button" id="undo">Geri al</button></div>'+
  '<figure tabindex="0" aria-label="Menfezi seçip sürükleyin. Yön tuşları 1 mm, Shift ile 10 mm taşır."></figure>'+
  '<div class="row help"><span>Gövdeyi taşıyın, mavi tutamaçla boyu ayarlayın.</span><label class="check"><input type="checkbox" name="snap">125 cm akslarına yakala</label></div>'+
  '<div id="msg" role="status"></div><div class="row sub"><button type="button" id="copy">Karşı alına kopyala</button><span id="other"></span></div></section>'+
  '<aside><div class="row"><b>Seçili menfez</b><small>Ölçüler mm</small></div><div id="chips"></div><fieldset id="piece">'+
  '<div class="row">'+field('w','En',80,1200)+field('h','Boy (L)',80,4000)+'</div>'+
  '<div class="row">'+field('bottom','Alt kot',0,4000)+field('dist','Mesafe',0,1000000,'any')+'</div>'+
  '<label>Mesafe referansı<select name="ref" title="Mesafe seçili menfezin merkezine ölçülür"><option value="A">A ucundan</option><option value="B">B ucundan</option></select></label>'+
  '<div id="position"></div><div class="row"><button type="button" id="center">Ortala</button><button type="button" id="remove">Seçileni sil</button></div></fieldset>'+
  '<div class="row color"><label>Proje menfez rengi<select name="tint"><option value="wall">Alın yüzeyiyle aynı</option><option value="eave">Saçak sacıyla aynı</option><option value="custom">Özel renk</option></select></label><input type="color" name="color" aria-label="Özel renk"></div>'+
  '<label class="check"><input name="reviewed" type="checkbox">Kasa ölçülerini ve kotları kontrol ettim.</label></aside></main>'+
  '<footer><b id="sum" aria-live="polite"></b><button type="button" id="cancel">Vazgeç</button><button type="submit">Uygula</button></footer></form>';
  const $=s=>root.querySelector(s),form=$('form'),q=form.elements,scope=$('#scope'),fig=$('figure'),apply=$('button[type=submit]');
  q.tint.value=init.tint;q.color.value=init.color;q.reviewed.checked=init.reviewed;
  scope.replaceChildren(...heads.map((h,i)=>new Option(h.title,i)));
  const other=()=>heads.findIndex(h=>h.zone===meta()?.zone&&h.side!==meta()?.side);
  function remember(){
   if(history.length>39)history.shift();
   history.push({groups:structuredClone(groups),ix,sel,review:q.reviewed.checked});
   q.reviewed.checked=false;hint='';
  }
  function valueFrom(v){
   const r=q.ref.value;
   return r==='A'?v.at:r==='B'?meta().span-v.at:Math.abs(list()[Number(r)].at-v.at);
  }
  function fields(reset=false){
   const v=item(),r=reset?'A':q.ref.value;
   q.ref.replaceChildren(new Option('A ucundan','A'),new Option('B ucundan','B'));
   list().forEach((_,i)=>{if(i!==sel)q.ref.add(new Option('V'+String(i+1).padStart(2,'0')+' merkezinden',i))});
   q.ref.value=r;if(!q.ref.value)q.ref.value='A';
   for(const name of ['w','h','bottom'])q[name].value=v?v[name]:'';
   q.dist.value=v?round(valueFrom(v)):'';
  }
  function draw(sync=false){
   const h=meta(),v=item(),on=q.use.checked,enabled=on&&!!h;
   if(sync)fields();
   const all=groups.map((g,i)=>inspect(heads[i],g)),rows=all[ix]||[],a=rows[sel];
   const errors=all.flatMap((g,i)=>g.filter(p=>p.error).map(p=>({ix:i,p})));
   const total=all.reduce((n,g)=>n+g.length,0),oid=other();
   scope.disabled=!enabled;scope.selectedIndex=h?ix:-1;
   $('#piece').disabled=!enabled||!v;
   q.tint.disabled=q.color.disabled=q.reviewed.disabled=q.snap.disabled=!enabled;
   q.color.hidden=q.tint.value!=='custom';
   $('#count').textContent=h?h.key+' · '+fmt(h.span)+' mm · '+(on?rows.length:0)+' adet':'Alın bulunamadı';
   for(const b of root.querySelectorAll('.tools button'))b.disabled=!enabled;
   $('#undo').disabled=!enabled||!history.length;
   $('#copy').disabled=!enabled||oid<0||!!errors.find(t=>t.ix===ix);
   $('#other').textContent=enabled&&oid>=0?'Karşı alın '+heads[oid].key+' · '+groups[oid].length+' adet':'';
   fig.innerHTML=h?ventFigure({...h,parts:on?rows:[]},on?sel:-1):'';
   $('#chips').innerHTML=enabled&&rows.length?rows.map((p,i)=>'<button type="button" data-id="'+i+'" aria-pressed="'+(i===sel)+'" class="'+(p.error?'bad':'')+'">'+p.key+'</button>').join(''):'<small>Menfez seçilmedi</small>';
   $('#position').textContent=a&&on?'A’dan '+fmt(a.at)+'　·　B’den '+fmt(round(h.span-a.at)):'';
   let message=hint,flag=false;
   if(!on)message='Bu projede menfez kullanılmayacak. Düzenlemek için üstteki kutuyu işaretleyin.';
   else if(!h)message=setup.issues.join(' ')||'Önce beşik çatı ve baş makas oluşturun.';
   else if(v&&!form.checkValidity()){flag=true;message='Ölçüyü girin. En, boy ve alt kot tam milimetre olmalı.'}
   else if(errors.length){
    flag=true;
    const f=errors.find(e=>e.ix===ix&&e.p.key===a?.key)||errors[0];
    message=heads[f.ix].key+' · '+f.p.key+'　'+f.p.error;
   }
   else if(!message&&!rows.length)message='Bu alında menfez yok. Tek, İkili, Üçlü veya Ekle ile başlayın.';
   if(on&&h&&!flag){
    const overlap=rows.filter(p=>p.overlap).map(p=>p.key);
    if(overlap.length)message+=(message?' ':'')+overlap.join(', ')+' arkasında referans profil var. Montaj derinliğini ve hava geçişini kontrol edin.';
    else if(!h.webs.length)message+=' Makas iç profilleri bilinmiyor. Yerleşimi kontrol edin.';
    else if(!message)message=q.reviewed.checked?'Ölçüler kontrol edildi. Bağlantı detayı ayrıca doğrulanmalı.':'Taslak yerleşim. Kasa ölçülerini ve bağlantı detayını doğrulayın.';
   }
   $('#msg').textContent=message;$('#msg').className=flag?'bad':on&&rows.some(p=>p.overlap)?'warn':'';
   $('#sum').textContent=on?heads.length+' baş makas　·　Toplam '+total+' menfez'+(errors.length?'　·　'+errors.length+' geçersiz':''):'Menfez kapalı';
   apply.disabled=on&&(!heads.length||!!errors.length||!form.checkValidity());
  }
  function select(i,focus=true){
   sel=Math.max(0,i);hint='';fields(true);draw();if(focus)fig.focus({preventScroll:true});
  }
  scope.onchange=()=>{ix=scope.selectedIndex;select(0,false)};
  $('#chips').onclick=e=>{if(e.target.dataset.id!=null)select(+e.target.dataset.id)};
  $('#undo').onclick=()=>{
   const prev=history.pop();if(!prev)return;
   groups=prev.groups;ix=prev.ix;q.reviewed.checked=prev.review;select(prev.sel);
  };
  $('#copy').onclick=()=>{
   const j=other();if(j<0)return;
   if(inspect(heads[j],list()).some(p=>p.error)){hint='Bu yerleşim karşı alına sığmıyor.';draw();return}
   remember();groups[j]=list().map(plain);hint='Yerleşim '+heads[j].key+' alın yüzüne kopyalandı.';draw();
  };
  for(const b of root.querySelectorAll('[data-set]'))b.onclick=()=>{
   const row=arrange(meta(),item()||init,b.dataset.set);
   if(!row.length){hint='Bu ölçü ve aks aralığında seçilen düzen sığmıyor. Boyu veya alt kotu değiştirin.';draw();return}
   remember();groups[ix]=row;select(0);
  };
  $('#add').onclick=()=>{
   const m=meta(),rows=list(),ref=item()||init;
   if(rows.length>=120){hint='Bu alın için menfez sınırına ulaşıldı.';draw();return}
   const candidates=[m.span/2];
   for(let k=pitch;k<m.span;k+=pitch)candidates.push(k,m.span-k);
   for(const p of rows)candidates.push(p.at-pitch,p.at+pitch);
   for(let x=0;x<=m.span/2&&x<100000;x+=25)candidates.push(m.span/2-x,m.span/2+x);
   let best,score=Infinity;
   for(const at of candidates){
    const v=plain({...ref,at:round(at)});
    if(errors(m,v,rows))continue;
    const dist=rows.length?Math.abs(Math.min(...rows.map(t=>Math.abs(v.at-t.at)))-pitch):Math.abs(at-m.span/2);
    const s=dist+Math.abs(at-m.span/2)*.04+(m.webs.some(web=>projected(web,v.at,v))?m.span:0);
    if(s<score){best=v;score=s}
   }
   if(!best){hint='Aynı boyda bir kasa daha sığmıyor. Mevcut menfezi taşıyın veya ölçüsünü değiştirin.';draw();return}
   remember();rows.push(best);select(rows.length-1);
  };
  $('#center').onclick=()=>{remember();item().at=round(meta().span/2);draw(true)};
  $('#remove').onclick=()=>{remember();list().splice(sel,1);select(Math.min(sel,list().length-1))};
  q.ref.onchange=()=>{q.dist.value=round(valueFrom(item()));draw()};
  for(const n of ['tint','color','use','reviewed'])q[n].oninput=()=>{hint='';draw()};
  for(const n of ['dist','w','h','bottom']){
   const el=q[n];let dirty=false;
   el.onfocus=()=>{dirty=false};
   el.oninput=()=>{
    const v=item();if(!v||el.value===''){draw();return}
    if(!dirty){remember();dirty=true}
    q.reviewed.checked=false;hint='';
    const x=+el.value;if(n==='dist'){
     const r=q.ref.value,base=list()[+r]?.at;
     v.at=round(r==='A'?x:r==='B'?meta().span-x:base+(v.at>=base?1:-1)*x);
    }else v[n]=x;
    draw();
   };
   el.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();if(el.checkValidity())el.blur();else el.reportValidity()}};
  }
  const svgPoint=(e,m)=>new DOMPoint(e.clientX,e.clientY).matrixTransform(m);
  fig.onpointerdown=e=>{
   const target=e.target.closest('[data-v]');
   if(!q.use.checked||!target||drag||e.button!==0)return;
   e.preventDefault();const svg=fig.querySelector('svg'),m=svg.getScreenCTM().inverse(),k=+svg.dataset.k;
   const before=svgPoint(e,m);fig.setPointerCapture(e.pointerId);
   const resize=!!e.target.closest('[data-height]');
   if(sel!==+target.dataset.v)select(+target.dataset.v);else fig.focus({preventScroll:true});
   drag={resize,pid:e.pointerId,m,k,before,review:q.reviewed.checked,original:plain(item()),changed:false};
  };
  fig.onpointermove=e=>{
   if(!drag||e.pointerId!==drag.pid)return;
   const {m,k,before,original}=drag,v=item(),p=svgPoint(e,m);
   const dx=(p.x-before.x)/k,dy=(before.y-p.y)/k;
   if(!drag.changed&&Math.max(Math.abs(dx),Math.abs(dy))*k<2.5)return;
   if(!drag.changed){remember();drag.changed=true}
   if(drag.resize){
    v.h=Math.min(4000,Math.max(80,original.h+Math.round(dy)));
    draw(true);return
   }
   const x=original.at+dx,mid=meta().span/2;
   let at=Math.abs(dx)*k<3?original.at:Math.round(x);
   if(Math.abs(dx)*k>=3&&q.snap.checked&&!e.altKey){
    const n=Math.floor((meta().span-.001)/pitch);
    if(n>0){
     const fromB=q.ref.value==='B',u=fromB?meta().span-x:x;
     at=pitch*Math.min(n,Math.max(1,Math.round(u/pitch)));
     if(fromB)at=meta().span-at;
    }
   }else if(Math.abs(x-mid)*k<5&&!e.altKey&&Math.abs(dx)*k>=3)at=mid;
   v.at=round(Math.max(v.w/2,Math.min(meta().span-v.w/2,at)));
   v.bottom=Math.max(0,Math.min(4000,original.bottom+(Math.abs(dy)*k<5?0:Math.round(dy))));
   draw(true);
  };
  fig.onlostpointercapture=fig.onpointerup=fig.onpointercancel=e=>{
   if(!drag||e.pointerId!==drag.pid)return;
   const v=item(),old=drag;drag=null;
   if(old.changed&&(e.type==='pointercancel'||errors(meta(),v,list()))){
    const msg=errors(meta(),v,list());Object.assign(v,old.original);
    history.pop();q.reviewed.checked=old.review;hint=(msg||'Taşıma iptal edildi.')+' Önceki konum korundu.';draw(true)
   }
  };
  fig.onkeydown=e=>{
   if(!item()||!q.use.checked||drag)return;
   if(e.key==='Delete'){e.preventDefault();$('#remove').click();return}
   const delta={ArrowRight:[1,0],ArrowLeft:[-1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key];
   if(!delta)return;
   e.preventDefault();const step=e.shiftKey?10:1;remember();const v=item();
   v.at=round(v.at+delta[0]*step);v.bottom+=delta[1]*step;draw(true);
  };
  $('#cancel').onclick=$('#close').onclick=()=>d.close();
  form.onsubmit=e=>{
   e.preventDefault();if(apply.disabled||drag)return;
   const c={...init,tint:q.tint.value,color:q.color.value,reviewed:q.reviewed.checked,
    placement:saved?.placement||(saved?'legacy':'balanced'),
    heads:[...(init.heads||[]).filter(r=>!heads.some(h=>h.zone===r.zone&&h.side===r.side)),...heads.map((h,i)=>({zone:h.zone,side:h.side,items:groups[i].map(plain)}))]};
   const ok=Studio.edit(()=>{if(q.use.checked)G.opt.gableVents=c;else delete G.opt.gableVents},{preserveLayout:true});
   if(ok){d.close();Studio.flush();RoofStudio.repaint();Studio.toast('Menfez yerleşimi güncellendi.')}
   else{$('#msg').textContent='Değerler kaydedilemedi. Ölçüleri kontrol edin.'}
  };
  fields(true);draw();d.showModal();
 }
 return {defaults,validate,layout,append,model,open}
})();


window.PostPlan=(()=>{
 'use strict';
 const round=n=>Math.round(n*1000)/1000,fmt=n=>round(n).toLocaleString('tr-TR',{maximumFractionDigits:3}),no=i=>String(i+1).padStart(2,'0');
 const key=(i,j)=>'K'+no(i)+'-'+no(j),close=(a,b)=>Math.abs(a-b)<.01;
 function expand(lines){
  const out=[];
  lines.forEach((l,i)=>{for(let j=0;j<l.count;j++){
   out.push({i,j,k:key(i,j),...PostLayout.point(l,j),side:l.side,z:l.z+(l.beam?l.h/10:0)});
  }});return out;
 }
 function open(dwg){
  if(document.getElementById('postPlan'))return;
  const C=RoofCore,doc=Studio.state(),host=document.createElement('div');host.id='postPlan';
  document.body.append(host);
  const root=host.attachShadow({mode:'open'}),$=s=>root.getElementById(s);
  root.innerHTML=`<style>
  *{box-sizing:border-box}dialog{width:calc(100vw - 24px);height:calc(100dvh - 24px);max-width:none;max-height:none;position:fixed;inset:0;margin:auto;padding:0;border:1px solid #ccdadd;border-radius:13px;background:white;color:#173446;font:14px/1.45 'Segoe UI',system-ui;overflow:hidden;box-shadow:0 16px 50px #122e4133}
  dialog[open]{display:grid;grid-template-rows:auto 1fr auto}dialog::backdrop{background:#182c3960}header,footer,.tools,.row,nav{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
  header,footer{padding:12px 18px;border-bottom:1px solid #dae4e8}footer{border:0;border-top:1px solid #dae4e8;color:#4f6472;font-size:13px}
  h2,h3,p{margin:0}h2{font-size:20px}h3{font-size:16px}small,.sub{font-size:12px;color:#4b697a;line-height:1.45}
  .space{flex:1}.pill{padding:4px 9px;border-radius:7px;background:#e2f3ed;color:#076b54;font-size:13px}
  input,button,select{min-width:0;font:inherit;color:inherit;padding:8px 10px;border:1px solid #cbdadd;border-radius:7px;background:white}input,select{width:100%;height:38px;margin-top:4px;font-variant-numeric:tabular-nums}
  input[type=checkbox]{width:16px;height:16px;margin:0;accent-color:#006853}label{font-size:13px;color:#344f5e}.check{display:flex;align-items:center;gap:6px;cursor:pointer}
  button{cursor:pointer;font-weight:550;font-size:13px;min-height:35px;line-height:1.2}
  button:hover,:focus-visible{outline:2px solid #7cbcad;outline-offset:-1px}button[aria-pressed=true]{background:#e0f3ed;border-color:#8ec4b7;color:#00674f}button:disabled{opacity:.45;cursor:default}
  .main{background:#056953;color:white;border-color:#056953;padding-inline:20px}
  .warn{color:#914600!important;background:#fff3e2!important}.bad{color:#a33a28;border-color:#edcabc}#msg{flex:1;min-width:170px;padding:5px}
  main{display:grid;grid-template-columns:minmax(0,1fr) clamp(288px,25vw,348px);min-height:0}
  section{display:flex;flex-direction:column;min-height:0;background:#f5f9fa}.tools{padding:10px;background:#fff;border-bottom:1px solid #dae4e8}
  .tools .check{margin-left:6px}.tools button{padding:7px 10px}
  #surface{position:relative;flex:1;overflow:hidden;background:radial-gradient(#d5e1e6 .8px,transparent 1px) 0 0/21px 21px}
  svg{width:100%;height:100%;display:block;touch-action:none;user-select:none}svg [data-pt]{cursor:grab}svg [data-pt]:hover .circle{stroke:#006651;stroke-width:3px}
  #tip{position:absolute;top:10px;left:12px;pointer-events:none;background:#ffffffed;border-radius:6px;padding:6px 9px;border:1px solid #ccdde1;font-size:12px}
  nav{color:#314d5b;padding:10px 14px;background:#fff;border-top:1px solid #dae4e8;font-size:12px;gap:15px}nav b{margin-right:5px}
  aside{overflow:auto;border-left:1px solid #d8e2e5;padding:16px;display:flex;flex-direction:column;gap:13px}
  .grid{display:grid;grid-template-columns:1fr 1fr;gap:9px}.grid input,.grid select{display:block}
  #info{border-radius:8px;padding:12px;font-size:13px;background:#eaf4f1;color:#065941;white-space:pre-line}
  #edit,.stack{display:grid;gap:11px}summary{font-weight:600;cursor:pointer;padding:8px 0;color:#145560}details{border-top:1px solid #dae4e8}#stats{padding:8px 0;line-height:1.65}
  [hidden]{display:none!important}
  @media(max-width:850px){header,footer,.tools{padding:6px}aside{padding:10px}main{grid-template-columns:minmax(0,1fr) 245px}#project,nav{display:none}dialog{height:100dvh;width:100vw;border-radius:0}.tools button{padding:5px}}
  </style>
  <dialog aria-label="Direk yerleşimi">
   <header><h2>Direk yerleşimi</h2><span class="pill" id="count"></span><span class="sub" id="project"></span><div class="space"></div><button id="dwg">DWG işaretleri</button><button id="cancel">Vazgeç</button><button class="main" id="save">Uygula</button></header>
   <main><section><div class="tools"><button id="pick">Seç / taşı</button><button id="one">＋ Tek direk</button><button id="row">＋ Eşit aralıklı sıra</button>
    <button id="undo" title="Son işlemi geri al">↶ Geri al</button><label class="check"><input type="checkbox" id="snap" checked>Aksa yakala</label><div class="space"></div>
    <button id="less" aria-label="Uzaklaştır">−</button><button id="more" aria-label="Yakınlaştır">＋</button><button id="fit">Sığdır</button>
   </div><div id="surface"><svg id="map"></svg><span id="tip"></span></div>
   <nav><span><b style="color:#10745e">●</b>Direk</span><span><b style="color:#1b73b6">━</b>Baş makas</span><span><b style="color:#728998">┄</b>Saçak</span><span><b style="color:#b7631a">●</b>Kot farkı</span><span class="space"></span><span>Ölçüler cm</span></nav></section>
   <aside>
    <div class="stack"><h3 id="heading">Direkler</h3><select aria-label="Direk seç" id="which"></select><p id="info"></p></div>
    <div id="edit">
    <div class="grid" id="pos"><label>Soldan · cm<input id="x"></label><label>Üstten · cm<input id="y"></label></div>
    <div id="end" class="grid"><label>Son uç · soldan<input id="x2"></label><label>Son uç · üstten<input id="y2"></label></div>
    <label id="amount">Adet · iki uç dahil<input id="n"></label>
    <div class="grid"><label>Kare kesit · mm<input id="side"></label><label>Boy · cm<input id="z"></label></div>
    <label>Profil / et kalınlığı<input id="post" maxlength="60"></label>
    <button id="align">En yakın baş makasa hizala</button>
    <div class="row" id="acts"><button id="copy">Kopyala</button><button id="remove" class="bad">Direği sil</button></div>
    </div>
    <details id="head" open><summary>Baş makaslar</summary><div id="stats"></div>
    <div class="stack" id="setup"><label>Çatı bölümü<select id="zone"></select></label>
    <button id="bind">Dış direklere hizala</button><button id="reset">Duvar akslarına döndür</button>
    <small id="hint"></small></div></details>
    <details><summary>Kullanım</summary><p class="sub">Direği seçip sürükleyin veya ölçüsünü değiştirin. Sıranın uçları aralığı belirler. Ortasından sürükleyerek sırayı birlikte taşıyın. Alt tuşu yakalamayı geçici olarak kapatır. Tekerlekle yakınlaşın, boşluğu sürükleyerek kaydırın. Başlangıç, planın sol ve üst duvar akslarıdır.</p></details>
   </aside></main>
   <footer><span id="msg" role="status"></span><span class="sub">Geometrik yerleşim kontrolü · Kesit ve bağlantılar için statik onay gerekir.</span></footer>
  </dialog>`;
  const d=root.querySelector('dialog'),svg=$('map'),nodes=new Map(G.nodes.map(n=>[n.id,n])),original=JSON.stringify([doc.opt.frameLines,doc.roofs]);
  const auto=[...new Set(RoofStudio.planVerandaPosts().map(f=>f.sourceNodeId))].map(id=>nodes.get(id)).filter(Boolean).map((p,i)=>({x:p.x,y:p.y,k:'V'+no(i),side:100}));
  if(auto.length){
   const n=document.createElement('span');n.innerHTML='<b style="color:#9351ae">◆</b>Veranda · otomatik';
   root.querySelector('nav').prepend(n);
  }
  let lines=structuredClone(doc.opt.frameLines||[]),zones=structuredClone(doc.roofs||[]),selection=null,mode='pick',first=null,drag=null,view=null,ghost=null;
  const undo=[],snapshots=()=>structuredClone({lines,zones,selection}),push=(v=snapshots())=>{undo.push(v);if(undo.length>60)undo.shift()};
  const supported=z=>z.type==='besik'&&!z.outline&&!z.sourceRoomId&&!z.attachment&&!z.childJoin&&!z.compound&&!z.autoBay&&!z.parapet&&z.angle%90===0;
  const outline=z=>C.footprint(z).map(p=>C.transform(z,p)),level=z=>z.wallTop??z.h;
  const zone=()=>zones.find(z=>z.id===$('zone').value);
  const template={side:100,z:level(zone()||{})||+G.opt.h||280,n:4,post:'Kutu · et teyidi'};
  const heads=()=>zones.flatMap(z=>!z.endPostSeat?[]:[0,z.w].map((x,i)=>{
   const v=z.endPostSeat.over||0;
   return {z,i,x,p:C.transform(z,{x,y:-v}),q:C.transform(z,{x,y:z.d+v}),span:z.d+2*v,at:p=>{const b=C.untransform(z,p);return {dx:Math.abs(b.x-x),a:b.y+v}}}
  }));
  function hit(t){
   return heads().map(h=>({...h,...h.at(t)})).filter(h=>h.a>=-.01&&h.a<=h.span+.01).sort((a,b)=>a.dx-b.dx)[0];
  }
  function message(s,bad=false){$('msg').textContent=s;$('msg').className=bad?'warn':''}
  function fit(){
   const all=G.nodes.concat(expand(lines),...zones.map(outline));
   const xs=all.map(t=>t.x),ys=all.map(t=>t.y),a=all.length?Math.min(...xs):0,b=all.length?Math.min(...ys):0,c=all.length?Math.max(...xs):1000,e=all.length?Math.max(...ys):700;
   view={x:(a+c)/2,y:(b+e)/2,s:Math.max(.016,Math.min(Math.max(120,svg.clientWidth-140)/Math.max(120,c-a),Math.max(120,svg.clientHeight-160)/Math.max(120,e-b),3))};draw()
  }
  const screen=p=>({x:(p.x-view.x)*view.s+svg.clientWidth/2,y:(p.y-view.y)*view.s+svg.clientHeight/2});
  const world=(x,y)=>({x:(x-svg.clientWidth/2)/view.s+view.x,y:(y-svg.clientHeight/2)/view.s+view.y});
  const finger=e=>{const r=svg.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top}};
  function location(e,offset={x:0,y:0}){
   const cursor=finger(e),p=world(cursor.x,cursor.y),s=$('snap').checked&&!e.altKey;
   const guides=[...heads().flatMap(h=>[h.p,h.q]),...auto,...G.nodes,...expand(lines).filter(f=>f.i!==drag?.pt?.i),...(first?[first]:[])];
   const side=(mode==='pick'?lines[selection?.i]?.side:template.side)||100;
   for(const z of zones.filter(supported))for(const x of [-z.eaves[0]+side/20,z.w+z.eaves[1]-side/20])
    for(const y of [-z.eaves[2]+side/20,z.d+z.eaves[3]-side/20,0,z.d])guides.push(C.transform(z,{x,y}));
   const caught=[];
   for(const k of ['x','y']){
    const v=p[k]+offset[k];p[k]=round(Math.round(v*10)/10);
    if(!s)continue;
    let best=10/view.s;
    for(const q of guides)if(Math.abs(q[k]-v)<best){p[k]=round(q[k]);best=Math.abs(q[k]-v)}
    if(best<10/view.s)caught.push(k.toUpperCase())
   }
   $('tip').textContent=PlanOffset.label(p)+(caught.length?'  ·  '+caught.join(' / ')+' aksında':'');return p;
  }
  const pts=()=>expand(lines),selected=()=>pts().find(f=>f.i===selection?.i&&f.j===selection?.j);
  function draw(){
   if(!view)return;
   let html='';
   const line=(p,q,c,w=1,dash='')=>{html+=`<line x1="${p.x}" y1="${p.y}" x2="${q.x}" y2="${q.y}" stroke="${c}" stroke-width="${w}" stroke-dasharray="${dash}"/>`};
   const text=(p,t,c='#185567')=>{html+=`<text x="${p.x}" y="${p.y}" font-size="12" font-weight="600" text-anchor="middle" paint-order="stroke" stroke="#f5f9fa" stroke-width="4" fill="${c}">${t}</text>`};
   for(const z of zones)html+='<polygon fill="#e9f1f6" fill-opacity=".55" stroke="#728998" stroke-width="1.5" stroke-dasharray="6 4" points="'+outline(z).map(screen).map(p=>p.x+','+p.y).join(' ')+'"/>';
   for(const s of G.segs){const a=nodes.get(s.n1),b=nodes.get(s.n2);if(!a||!b)continue;line(screen(a),screen(b),s.tip==='veranda'?'#c7a96b':'#658195',Math.max(2,s.k*view.s||2),s.tip==='veranda'?'6 4':'')}
   for(const e of G.elemanlar){
    const s=G.segs.find(s=>s.id===e.segId);if(!s)continue;
    const a=nodes.get(s.n1),b=nodes.get(s.n2),len=Math.hypot(a.x-b.x,a.y-b.y)||1;
    const pos=t=>screen({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
    line(pos(e.t),pos(e.t+e.en/len),e.tip_==='kapi'?'#d09946':'#90cfe0',Math.max(3,view.s*(s.k||10)+1));
   }
   for(const h of heads()){
    const p=screen(h.p),q=screen(h.q);
    line(p,q,'#257ab9',3);text({x:(p.x+q.x)/2,y:Math.min(p.y,q.y)-22},'Baş '+(h.i+1),'#1b649f');
   }
   for(const l of lines)if(l.count>1||l.count===0&&l.beam){
    const body=PrefabGable.beamBody(l);
    if(body)for(const part of body.parts)line(screen(part.p),screen(part.q),'#238e80',4,'');
    else line(screen(l),screen({x:l.x2,y:l.y2}),'#238e80',l.beam?4:1.4,l.beam?'':'5 4');
   }
   const all=pts(),sel=selected();
   for(const t of auto){
    const p=screen(t);
    html+='<g data-v="'+t.k+'" transform="translate('+p.x+' '+p.y+')"><title>Otomatik veranda direği · '+t.k+'</title><rect x="-5" y="-5" width="10" height="10" transform="rotate(45)" fill="#9351ae" stroke="#fff"/></g>';
    text({x:p.x,y:p.y+22},t.k,'#7a389a')
   }
   if(sel){
    const p=screen(sel);
    for(const k of ['x','y']){
     const a=k==='x'?'y':'x';
     const same=all.filter(f=>close(f[a],sel[a])).sort((u,v)=>u[k]-v[k]),i=same.findIndex(f=>f.k===sel.k);
     for(const other of [same[i-1],same[i+1]].filter(Boolean)){
      const q=screen(other),b={...p,[a]:p[a]-29},c={...q,[a]:q[a]-29};
      line(p,b,'#799eb4');line(q,c,'#799eb4');line(b,c,'#12629c');
      if(Math.abs(b[k]-c[k])>33)text({x:(b.x+c.x)/2,y:(b.y+c.y)/2-4},fmt(Math.abs(other[k]-sel[k])),'#095f9a');
     }
    }
   }
   for(const f of all.sort((a,b)=>+(a.k===sel?.k)-+(b.k===sel?.k))){
    const p=screen(f),h=hit(f),warning=h&&h.dx<.01&&!close(f.z,level(h.z)),active=sel?.k===f.k,sz=Math.max(9,view.s*f.side/10);
    html+=`<g data-pt="${f.k}" transform="translate(${p.x} ${p.y})"><title>${f.k} · ${PlanOffset.label(f)}</title><circle class="circle" r="${Math.max(11,sz*.74)}" fill="${active?'#c7e9ff':'transparent'}" stroke="${active?'#1676c0':'none'}"/><rect x="${-sz/2}" y="${-sz/2}" width="${sz}" height="${sz}" fill="${warning?'#b7631a':active?'#166daf':'#0b715b'}" stroke="#fff" stroke-width="1.3"/></g>`;
    if(active||view.s>.65||all.length<30&&view.s>.23)text({x:p.x,y:p.y+Math.max(24,sz/2+15)},f.k,active?'#105e98':'#275466')
   }
   if(ghost){
    const p=screen(ghost);
    line({x:0,y:p.y},{x:svg.clientWidth,y:p.y},'#48a899',1,'5 5');line({x:p.x,y:0},{x:p.x,y:svg.clientHeight},'#48a899',1,'5 5');
    const a=first?screen(first):p,n=first?template.n:1;
    if(first)line(a,p,'#087e65',2);
    for(let i=0;i<n;i++){const t=i/Math.max(n-1,1);html+=`<circle cx="${a.x+(p.x-a.x)*t}" cy="${a.y+(p.y-a.y)*t}" r="5" fill="#138a70"/>`}
   }
   svg.innerHTML=html;
  }
  function issues(){
   const err=PrefabGable.placementIssue(lines);if(err)return err;
   const pp=pts().concat(auto);
   if(lines.length>80)return 'En fazla 80 bağımsız direk veya sıra eklenebilir.';
   for(const l of lines)if(!l.post.trim()||l.side<=0||l.z<=0||l.count<(l.beam?0:1)||l.count>200||!Number.isInteger(l.count))return 'Direk kesiti, profil, adedi ve boyunu kontrol edin.';
   const ordered=pp.sort((u,v)=>u.x-v.x),r=ordered.reduce((v,t)=>Math.max(t.side/20,v),0);
   for(let i=0;i<ordered.length;i++){
    const a=ordered[i];
    for(let j=i+1;j<ordered.length&&ordered[j].x-a.x<2*r;j++){
     const b=ordered[j],w=(a.side+b.side)/20;
     if(Math.abs(b.x-a.x)<w-.001&&Math.abs(b.y-a.y)<w-.001)return a.k+' ve '+b.k+' çakışıyor. Direkleri ayırın.'
    }
   }
   return '';
  }
  function refresh(){
   const t=selected(),l=lines[t?.i],all=pts(),edit=mode==='pick'&&!!t,group=edit?l.count>1:mode==='row';
   $('which').replaceChildren(new Option('Plandan veya listeden seçin',''),...all.map(f=>new Option(f.k+'   ·   '+PlanOffset.label(f)+' cm',f.k)));
   $('which').value=t?.k||'';$('count').textContent=all.length+' direk'+(auto.length?' + '+auto.length+' otomatik veranda':'');
   $('which').hidden=mode!=='pick'||!all.length;$('edit').hidden=mode==='pick'&&!t;
   $('heading').textContent=edit?t.k+(group?' · Sıra':''):mode==='one'?'Yeni direk':mode==='row'?'Yeni sıra':'Direk seçimi';
   $('undo').disabled=!undo.length;$('acts').hidden=!edit;$('end').hidden=!edit||!group;$('amount').hidden=!group;$('pos').hidden=!edit;
   $('remove').textContent=group?'Sırayı sil':'Direği sil';$('copy').textContent=group?'Sırayı kopyala':'Kopyala';
   for(const k of ['x','y','x2','y2','n','side','post','z']){
    const val=edit?(k==='n'?l.count:k==='z'?PrefabGable.postHeight(l):l[k]):template[k];
    $(k).value=typeof val==='number'?round(PlanOffset.show(k,val)):val??'';
    $(k).disabled=edit&&k==='n'&&l.beam;
   }
   for(const k of ['pick','one','row'])$(k).setAttribute('aria-pressed',String(mode===k));
   const h=edit?hit(t):null;let info,warning=false;
   svg.style.cursor=mode==='pick'?'default':'crosshair';
   if(edit){
    info=h&&h.dx<.01?'Baş makas '+(h.i+1)+' · Aksta\nÜst kot '+fmt(t.z)+' cm'+(close(t.z,level(h.z))?' · Kot farkı 0 mm':' · Fark '+fmt((t.z-level(h.z))*10)+' mm'):h?'En yakın baş makas aksına '+fmt(h.dx)+' cm.':'Baş makas hattı dışında.';
    warning=h&&h.dx<.01&&!close(t.z,level(h.z));
    if(group&&l.postPoints)info+='\nTekil direk konumları · Planda düzenleyin.';else if(group)info+='\nAks aralığı '+fmt(Math.hypot(l.x-l.x2,l.y-l.y2)/(l.count-1))+' cm · İlk ve son direk ölçüleri';
    const body=PrefabGable.beamBody(l);
    if(body)info+='\nKiriş aksı '+fmt(body.axisMm/10)+' cm · '+(body.parts.map(p=>fmt(p.netMm/10)).join(' + ')||'Bağlantı eksik')+' cm net';
    else if(l.beam)info+='\nÜst kiriş dahil. Kiriş ayrıntıları proje kartında.';
   }else info=mode==='one'?'Planda direğin merkezine tıklayın.':mode==='row'?first?'Şimdi son direğin merkezini seçin.':'Adedi belirleyip ilk ve son direğin yerini tıklayın.':all.length?'Bir direğe tıklayın. Taşımak için sürükleyin veya ölçüsünü girin.':'Tek direk ekleyin veya iki nokta arasında eşit aralıklı bir sıra oluşturun.';
   $('info').textContent=info;$('info').className=warning?'warn':'';
   $('align').hidden=!edit||group||!h||h.dx<.01&&close(t.z,level(h.z));
   $('align').textContent=h&&h.dx<.01?'Boyu makas kotuna eşitle':'Baş makasa hizala · '+fmt(h?.dx||0)+' cm';
   const selectedZone=zone(),hs=heads().filter(a=>a.z===selectedZone);
   $('setup').hidden=!selectedZone;
   $('zone').parentNode.hidden=zones.filter(supported).length<2;
   $('reset').hidden=!hs.length;
   $('bind').textContent=hs.length?'Aksları direklerden güncelle':'Baş makasları dış direklere al';
   $('hint').textContent='İki alın yönünde duvarın dışında kalan en uç direk sıraları kullanılır. Çatı dış sınırı sabit kalır.';
   let miss=false;
   $('stats').replaceChildren();
   if(!hs.length)$('stats').textContent=selectedZone?'Makaslar duvar akslarında.':'Direğe hizalama için dikdörtgen bir beşik çatı gerekir.';
   for(const a of hs){
    const list=all.map(p=>({...a.at(p),z:p.z})).filter(b=>b.dx<.01&&b.a>=-.01&&b.a<=a.span+.01);
    const ends=list.some(b=>close(b.a,0))&&list.some(b=>close(b.a,a.span)),dz=list.filter(b=>!close(b.z,level(a.z))).length;
    const tag=document.createElement('div');
    tag.textContent='Baş '+(a.i+1)+' · '+list.length+' direk · '+(!ends?'Uçta direk eksik':dz?dz+' kot farkı':'Aks ve kot uyumlu');
    if(!ends||dz){tag.className='warn';miss=true}
    $('stats').append(tag);
   }
   const error=issues();$('save').disabled=!!error;
   message(error||(miss?'Baş makasların uçlarını ve kotlarını kontrol edin.':first?'İkinci noktayı seçin.':undo.length?'Değişiklikler Uygula ile plana, 3B modele ve metraja aktarılır.':'Tekerlekle yakınlaştırın. Boş alanda sürükleyerek kaydırın.'),!!error||miss);
   draw()
  }
  function select(t=null,tool='pick'){selection=t?{i:t.i,j:t.j}:null;mode=tool;first=ghost=null;refresh()}
  function restore(s){lines=s.lines;zones=s.zones;select(s.selection)}
  function applyPoint(l,p){l.x=l.x2=p.x;l.y=l.y2=p.y}
  function move(l,p,t,base){
   if(l.count>1){PostLayout.move(l,t.j,p);return;}
   if(l.count===1)applyPoint(l,p);
   else if(t.j===0){l.x=p.x;l.y=p.y}
   else if(t.j===l.count-1){l.x2=p.x;l.y2=p.y}
   else for(const k of ['x','y'])for(const suffix of ['','2'])l[k+suffix]=round(base[k+suffix]+p[k]-t[k]);
  }
  const changes=(l,fn)=>{push();fn(l);refresh()};
  for(const k of ['x','y','x2','y2','side','z','n','post']){
   $(k).onchange=()=>{
    const raw=$(k).value.trim(),val=k==='post'?raw:PlanOffset.read(k,Number(raw.replace(',','.')));
    if(!raw||k!=='post'&&(!Number.isFinite(val)||Math.abs(val)>1e6||['side','z','n'].includes(k)&&val<=0||k==='n'&&(!Number.isInteger(val)||val>200||val<2))){
     refresh();message('Geçerli bir değer girin. Sıra adedi 2 ile 200 arasında olmalı.',true);return
    }
    if(mode!=='pick'){template[k]=val;refresh();return}
    const p=selected(),l=lines[p.i];push();l[k==='n'?'count':k]=k==='z'&&(l.gableOwner||l.planFrame)?round(val-l.h/10):val;
    if(l.count===1)applyPoint(l,l);
    selection.j=Math.min(selection.j,l.count-1);
    if(!l.beam)l.w=l.h=l.side;refresh()
   }
  }
  $('which').onchange=()=>select(pts().find(f=>f.k===$('which').value));$('zone').onchange=refresh;
  $('align').onclick=()=>{
   const t=selected(),h=hit(t),v=C.untransform(h.z,t),p=C.transform(h.z,{x:h.x,y:v.y});
   changes(lines[t.i],l=>{applyPoint(l,{x:round(p.x),y:round(p.y)});l.z=level(h.z)})
  };
  $('copy').onclick=()=>{
   const t=selected(),l=lines[t.i];Object.assign(template,{side:l.side,z:l.z,n:l.count>1?l.count:4,post:l.post});
   if(l.count>1){
    const a=structuredClone(l);delete a.planKey;delete a.verandaFace;delete a.balconyWalls;delete a.postPoints;delete a.gableOwner;delete a.gableMode;const axis=Math.abs(a.x-a.x2)>Math.abs(a.y-a.y2)?'y':'x';
    a[axis]+=62.75;a[axis+'2']+=62.75;delete a.dwgRef;push();lines.push(a);select({i:lines.length-1,j:0});message('Kopya 62,75 cm ötede. Sürükleyerek konumunu ayarlayın.')
   }else select(null,'one')
  };
  $('remove').onclick=()=>{const t=selected();if(!t)return;push();lines.splice(t.i,1);select()};
  $('undo').onclick=()=>{if(undo.length)restore(undo.pop())};
  for(const k of ['pick','one','row'])$(k).onclick=()=>select(null,k);
  function unbound(z){
   const u=z.endPostSeat;if(!u)return structuredClone(z);
   const core={...z,...C.transform(z,{x:u.start,y:0}),w:z.w-u.start-u.end,eaves:[z.eaves[0]+u.start,z.eaves[1]+u.end,...z.eaves.slice(2)]};
   delete core.endPostSeat;return core;
  }
  function adjust(reset){
   const prev=zone(),z=unbound(prev),idx=zones.indexOf(prev);
   if(!reset){
    const points=pts().map(p=>({...C.untransform(z,p),level:p.z}));
    const groups=[points.filter(p=>p.x<-.01&&p.x>=-z.eaves[0]-.01),points.filter(p=>p.x>z.w+.01&&p.x<=z.w+z.eaves[1]+.01)];
    const axes=groups.map((g,i)=>g.length?(i?Math.max:Math.min)(...g.map(p=>p.x)):NaN);
    const ends=groups.map((g,i)=>g.filter(p=>close(p.x,axes[i])).sort((a,b)=>a.y-b.y));
    if(ends.some(g=>g.length<2))return message('Her iki alında, duvar ile saçak arasında aynı aksa en az iki direk yerleştirin.',true);
    const over=round(-ends[0][0].y);
    if(over<0||over>Math.min(z.eaves[2],z.eaves[3])||ends.some(g=>!close(g[0].y,-over)||!close(g.at(-1).y,z.d+over)))return message('İki sıranın uçları aynı hizada olmalı. Her iki uçta duvar akslarını veya eşit taşmaları kullanın.',true);
    if(ends.some(g=>g.some(p=>!close(p.level,level(z)))))return message('Dış sıradaki direk üst kotlarını '+fmt(level(z))+' cm değerine getirin.',true);
    const start=round(-axes[0]),end=round(axes[1]-z.w);
    const xy=C.transform(z,{x:-start,y:0});Object.assign(z,{x:round(xy.x),y:round(xy.y),w:round(z.w+start+end),eaves:[round(z.eaves[0]-start),round(z.eaves[1]-end),...z.eaves.slice(2)],endPostSeat:{start,end,over}});
   }
   push();zones[idx]=z;refresh();message(reset?'Baş makaslar duvar akslarına alındı. Direkler yerinde kaldı.':'Baş makasların yeni konumları mavi çizgilerle gösteriliyor.')
  }
  $('bind').onclick=()=>adjust(false);$('reset').onclick=()=>adjust(true);
  function add(p){
   if(mode==='row'&&!first){first=p;refresh();return}
   const a=first||p,{side,z,post,n}=template;
   push();lines.push({x:a.x,y:a.y,x2:p.x,y2:p.y,z,side,post,count:first?n:1,beam:false,w:side,h:side,profile:'—'});
   const err=issues();if(err){lines.pop();undo.pop();message(err,true);return}
   select({i:lines.length-1,j:0})
  }
  svg.onpointerdown=e=>{
   if(e.button>1)return;
   if(e.target.closest('[data-v]')){message('Bu direk veranda sınırından otomatik oluşur. Konumunu veranda köşesinden düzenleyin.');return}
   const pt=pts().find(p=>p.k===e.target.closest('[data-pt]')?.dataset.pt);
   const at=finger(e),w=world(at.x,at.y);
   if(mode!=='pick'&&e.button===0){add(location(e));return}
   svg.setPointerCapture(e.pointerId);
   if(pt&&e.button===0){select(pt);drag={pt,at,offset:{x:pt.x-w.x,y:pt.y-w.y},snapshot:snapshots()}}
   else drag={at,from:{...view}};
  };
  svg.onpointermove=e=>{
   if(!drag){const p=location(e);if(mode!=='pick'){ghost=p;draw()}return}
   const at=finger(e),dx=at.x-drag.at.x,dy=at.y-drag.at.y;
   if(Math.hypot(dx,dy)<3&&!drag.moved)return;
   drag.moved=true;
   if(drag.pt){
    const t=drag.pt,p=location(e,drag.offset);
    move(lines[t.i],p,t,drag.snapshot.lines[t.i]);draw();
   }else{view.x=drag.from.x-dx/view.s;view.y=drag.from.y-dy/view.s;draw()}
  };
  svg.onpointerup=()=>{if(drag?.pt&&drag.moved){push(drag.snapshot);refresh()}drag=null};
  svg.onpointercancel=()=>{if(drag?.snapshot)restore(drag.snapshot);drag=null};
  svg.onpointerleave=()=>{if(!drag){ghost=null;draw()}};
  function zoom(f,p={x:svg.clientWidth/2,y:svg.clientHeight/2}){
   const before=world(p.x,p.y);view.s=Math.min(18,Math.max(.015,view.s*f));const after=world(p.x,p.y);view.x+=before.x-after.x;view.y+=before.y-after.y;draw()
  }
  svg.onwheel=e=>{e.preventDefault();zoom(e.deltaY<0?1.2:1/1.2,finger(e))};
  $('more').onclick=()=>zoom(1.25);$('less').onclick=()=>zoom(.8);$('fit').onclick=fit;
  $('project').textContent=doc.projectName;$('tip').textContent='Duvar aksından direk merkezine';
  for(const z of zones.filter(supported))$('zone').add(new Option(z.name,z.id));
  $('dwg').hidden=!doc.opt.dwgPoints?.length;
  $('dwg').onclick=()=>{if(undo.length)return message('Önce değişiklikleri uygulayın veya geri alın.',true);d.close();dwg()};
  const observer=new ResizeObserver(()=>draw());observer.observe(svg);
  d.onclose=()=>{observer.disconnect();host.remove()};
  $('cancel').onclick=()=>d.close();
  d.oncancel=e=>{if(mode!=='pick'){e.preventDefault();select()}};
  d.onkeydown=e=>{
   e.stopPropagation();
   if(e.key==='Enter'&&e.target.tagName==='INPUT'){e.preventDefault();e.target.blur();return}
   if(e.target.tagName==='INPUT')return;
   if(e.ctrlKey&&e.key.toLowerCase()==='z'){e.preventDefault();$('undo').click()}
   if(e.key==='Delete'&&selection)$('remove').click()
  };
  $('save').onclick=()=>{
   try{
    const err=issues();if(err)return message(err,true);
    const fresh=Studio.state();
    if(JSON.stringify([fresh.opt.frameLines,fresh.roofs])!==original)return message('Plan değişti. Direk yerleşimini yeniden açın.',true);
    if(!undo.length){d.close();return}
    for(const l of lines)if(l.dwgRef&&!fresh.opt.dwgPoints?.some(p=>p.handle===l.dwgRef&&close(l.x,p.x)&&close(l.y,p.y)))delete l.dwgRef;
    for(const l of lines)if(l.gableOwner)PrefabGable.keepLink((fresh.opt.frameLines||[]).find(o=>o.gableOwner===l.gableOwner),l);
    if(!BalconyWall.approveChange(fresh.opt.frameLines,lines))return;
    fresh.opt.frameLines=lines;fresh.roofs=zones;
    if(!Studio.applyTransaction(fresh))return message('Uygulanamadı. Direk ve çatı ölçülerini kontrol edin.',true);
    d.close();Studio.flush();RoofStudio.repaint();Studio.toast(pts().length+' direk · Yerleşim güncellendi.');
   }catch(e){message(e.message,true)}
  };
  d.showModal();fit();refresh();
 }
 return {open};
})();

/* Prefabricated exterior. Geometry in cm, entries in mm. No guessed fastener counts. */
window.FacadeWood=(()=>{
 'use strict';
 const defaults={mode:'panel',thick:8,width:60,depth:20,stock:3000,grain:'horizontal',windows:4,doors:3,wood:'#bc946d',trim:'#f4f0e4',match:true,shared:true,confirmed:false,accent:false,accentColor:'#9f5c31'};
 const cfg=()=>G.opt.woodFacade;
 // Reuse the model's outermost window trim surface for the schematic guard.
 const skinDepth=(c,k)=>k/2+c.thick/10-(c.mode==='panel'?1:0);
 const battenDepth=(c,k,shared)=>Math.max(k/2+.06,skinDepth(c,k))+(shared?0:c.depth/10);
 const trimDepth=k=>battenDepth(cfg(),k,cfg().shared)+cfg().depth/10;
 const fmt=n=>n.toLocaleString('tr-TR',{maximumFractionDigits:3});
 const round=n=>Math.round(n*1e5)/1e5;
 const validate=(o,fail)=>{
  const c=o.woodFacade;if(c==null)return;
  const num=(k,l,h)=>Number.isFinite(c[k])&&c[k]>=l&&c[k]<=h;
  if(!['panel','overlay'].includes(c.mode)||!['vertical','horizontal'].includes(c.grain)||![3,4].includes(c.windows)||![3,4].includes(c.doors)||
     !num('thick',4,32)||!num('width',30,250)||!num('depth',4,80)||!num('stock',300,9000)||
     !['wood','trim'].every(k=>typeof c[k]==='string'&&/^#[0-9a-f]{6}$/i.test(c[k]))||
     !['match','shared','confirmed'].every(k=>typeof c[k]==='boolean'))fail('Ahşap desenli cephe seçeneklerini kontrol edin.');
  if(c.accent!==undefined&&(typeof c.accent!=='boolean'||typeof c.accentColor!=='string'||!/^#[0-9a-f]{6}$/i.test(c.accentColor)))fail('Dış pano rengi geçersiz.');
  if(o.hCover||o.cephe&&o.cephe!=='yok')fail('Ahşap desenli cephe kendi H latasını ve dış yüzünü içerir. Önce Dış cephe seçimini kapatın.');
 };
 const at=(r,x,y,z=0)=>({x:r.ax+r.ux*x-r.uy*y,y:r.ay+r.uy*x+r.ux*y,z});
 function cells(a,b,h,holes){
  const xs=[a,b,...holes.flatMap(q=>[q.a,q.b]).filter(n=>n>a&&n<b)].sort((x,y)=>x-y),list=[];
  for(let i=1;i<xs.length;i++){
   const l=xs[i-1],u=xs[i];if(u-l<.001)continue;
   let z=0;
   for(const o of holes.filter(o=>o.a<u&&o.b>l).sort((a,b)=>a.z-b.z)){
    if(o.z>z)list.push([l,u,z,Math.min(o.z,h)]);z=Math.max(z,o.top)
   }
   if(h>z)list.push([l,u,z,h])
  }
  return list.filter(s=>s[3]-s[2]>.001)
 }
 function calculate(c=cfg(),A){
  const parts=[],faces=[],sides=[],issues=new Set(),empty={parts,faces,sides,area:0,metres:0,shared:0,windows:0,doors:0,issues:[]};
  if(!c||!isPref())return empty;
  A=A||pfAnaliz();
  const rooms=G.rooms.filter(r=>r.tip!=='veranda').map(r=>(r.nodeIds||[]).map(getNode)).filter(p=>p.length>=3&&p.every(Boolean));
  const inside=p=>rooms.some(poly=>ptInPolygon(p.x,p.y,poly));
  const heights=window.AutoBay?.levels(G)?.seg,bayWalls=AutoBay.windowSegments(G);
  const W=c.width/10,T=c.depth/10,stats={windows:0,doors:0,shared:0};
  if(!rooms.length)issues.add('Kapalı oda oluşunca dış cephe hesaplanır.');
  for(const run of A.runs){
   const {ax,ay,ux,uy}=run,r={ax,ay,ux,uy},seg=run.owner.id,H=heights?.get(seg)??Number(G.opt.h);
   const all=run.items.flatMap(it=>G.elemanlar.filter(e=>e.segId===it.seg.id).map(e=>{
    const a=it.off+(it.rev?it.L-e.t*it.L-e.en:e.t*it.L),z=PanelProduction.sill(e);
    return PanelProduction.cut({a,b:a+e.en,e,z,top:z+e.yuk})
   }));
   for(const side of [-1,1]){
    const ext=(x,k)=>!inside(at(r,x,side*(k/2+.35)))&&inside(at(r,x,-side*(k/2+.35)));
    const slots=run.slots.filter(v=>ext((v.a+v.b)/2,+v.k));
    if(!slots.length)continue;
    const tag='C'+String(sides.length+1).padStart(2,'0');
    const holes=all.filter(o=>slots.some(p=>p.a<(o.a+o.b)/2&&p.b>(o.a+o.b)/2));
    const wall={tag,seg,H,holes:holes.map(o=>({a:o.a,b:o.b,z:o.z,top:o.top,kind:o.e.tip_})),a:Math.min(...slots.map(v=>v.a)),b:Math.max(...slots.map(v=>v.b)),side,r};
    sides.push(wall);
    const depth=k=>skinDepth(c,k);
    for(const p of slots){
     const w=(LoadingCore.panelCutMm(p,run,heights?.has(seg))||p.w*10)/10;
     const a=(p.a+p.b-w)/2,b=a+w,filled=cells(a,b,H,all),area=filled.reduce((n,[l,u,z,Z])=>n+(u-l)*(Z-z),0)/10000;
     if(!area)continue;
     faces.push({tag,r,seg,a,b,side,depth:depth(+p.k),filled,area,blind:!all.some(t=>t.a<b-.001&&t.b>a+.001),code:p.no||'',id:'panel:'+seg+':'+p.a+':'+p.b})
    }
    const ties=[],taken=[];
    const add=(type,a,b,z,Z,k,ref,vertical)=>{
     if(b-a<.01||Z-z<.01)return;
     const length=round(10*(vertical?Z-z:b-a)),width=round(10*(vertical?b-a:Z-z));
     const code='L'+String(parts.length+1).padStart(3,'0');
     const obj={code,id:'wood:'+code,tag,r,seg,type,a,b,z,Z,k,ref,side,depth:battenDepth(c,k,c.shared||type==='H latası'),length,width,vertical};
     parts.push(obj);taken.push(obj);return obj
    };
    const onSlot=x=>slots.find(p=>x>=p.a-.02&&x<=p.b+.02);
    for(const j of A.bag.filter(k=>k.run===run).sort((a,b)=>a.pos-b.pos)){
     if(!['H','H3','X'].includes(j.tip)||j.run!==run)continue;
     const x=j.pos,k=parseFloat(j.k)||10;
     if(!onSlot(x)||!ext(x,k))continue;
     if(ties.some(t=>Math.abs(t.x-x)<.01))continue;
     const cuts=all.filter(o=>o.a<x-.01&&o.b>x+.01).sort((a,b)=>a.z-b.z);
     const tie={x,items:[]};ties.push(tie);
     let z=0;
     for(const o of [...cuts,{z:H,top:H}]){
      const item=add('H latası',x-W/2,x+W/2,z,Math.min(o.z,H),k,j.tip,true);
      if(item)tie.items.push(item);
      z=Math.max(z,o.top)
     }
    }
    for(const o of holes){
     if(o.e.service)continue;
     const door=o.e.tip_==='kapi',name=door?'Kapı':'Pencere',ref=(door?'K':'P')+String(++stats[door?'doors':'windows']).padStart(2,'0');
     if(!door&&bayWalls.has(o.e.segId))continue;
     const k=+(onSlot((o.a+o.b)/2)?.k||10),sill=(door?c.doors:c.windows)===4;
     const low=Math.max(0,o.z),high=Math.min(H,o.top),Z=Math.min(H,high+W),z=sill?Math.max(0,low-W):low;
     const edge=(x,dir)=>{
      const tie=c.shared&&ties.find(t=>Math.abs(t.x-x)<W&&dir*(t.x-x)>=-.01&&t.items.some(i=>i.z<=low+.01&&i.Z>=high-.01));
      if(tie){
       const bar=tie.items.find(i=>i.z<=low+.01&&i.Z>=high-.01);bar.ref+=' / '+ref;stats.shared++;
       if(Math.abs(x-tie.x)<W/2-.5)issues.add(tag+' · '+ref+' doğrama kenarında H lata genişliğini kontrol edin.');
       return tie.x-dir*W/2
      }
      const lower=Math.min(x,x+dir*W),upper=Math.max(x,x+dir*W);
      const prior=taken.find(p=>p.vertical&&p.a<upper-.01&&p.b>lower+.01&&p.z<Z&&p.Z>z);
      if(prior&&c.shared&&prior.z<=z+.01&&prior.Z>=Z-.01){
       prior.ref+=' / '+ref;stats.shared++;return dir===1?prior.a:prior.b
      }
      if(prior&&c.shared)issues.add(tag+' · '+ref+' yan lata birleşimini kontrol edin.');
      add(name+' yan',lower,upper,z,Z,k,ref,true);
      return x
     };
     const left=edge(o.a,-1),right=edge(o.b,1);
     function cross(type,bottom,top){
      if(top-bottom<.01)return;
      if(top-bottom<W-.01)issues.add(tag+' · '+ref+' söve eni daralıyor.');
      let ranges=[[left,right]];
      if(c.shared)for(const t of taken.filter(p=>p.vertical&&p.z<top&&p.Z>bottom)){
       ranges=ranges.flatMap(([a,b])=>t.b<=a||t.a>=b?[[a,b]]:[[a,t.a],[t.b,b]])
      }
      for(const [a,b] of ranges)add(name+' '+type,a,b,bottom,top,k,ref,false)
     }
     cross('üst',high,Z);
     if(sill){
      if(low===0)issues.add(tag+' · '+ref+' eşiği sıfır kotta. Alt lata hesaplanmadı.');
      else cross('alt',z,low)
     }
    }
   }
  }
  const area=round(faces.reduce((n,f)=>n+f.area,0)),metres=round(parts.reduce((n,p)=>n+p.length,0)/1000);
  const stock=[],long=parts.filter(p=>p.length>c.stock+.01);
  if(long.length)issues.add(long.length+' parça stok boyunu aşıyor. Ek yerleri belirlenmeli.');
  for(const p of [...parts].sort((a,b)=>b.length-a.length)){
   if(p.length>c.stock+.01)continue;
   let bar=stock.find(s=>s.left>=p.length-.001);if(!bar){bar={left:c.stock,codes:[]};stock.push(bar)}
   bar.left-=p.length;bar.codes.push(p.code)
  }
  return {parts,faces,sides,area,metres,...stats,stock,long:long.length,issues:[...issues]}
 }
 const board=c=>(c.mode==='panel'?'Dış pano yüzü · desen farkı':'İlave dış kaplama')+' · ahşap desenli Betopan';
 const size=c=>fmt(c.thick)+' mm · '+(c.grain==='horizontal'?'yatay':'düşey')+' damar';
 const section=c=>fmt(c.width)+' × '+fmt(c.depth)+' mm';
 function items(a,c){
  return [[board(c),size(c),'m²',a.area,c.mode==='panel'?'Mevcut dış levha yerine. Sadece desen fiyat farkını girin.':'İkinci kat. Net kaplama birim bedelini girin.'],
   ['Betopan lata · H ve söve',section(c),'m',a.metres,'Tek kesit. H ve yan sövenin ortak parçaları bir defa sayılır. Fire ve işçilik için birim fiyatı kontrol edin.']].filter(t=>t[3]>0)
 }
 function append(add,issues){
  const c=cfg();if(!c)return;
  const a=calculate();
  for(const [name,s,u,n,note] of items(a,c))add(name,s,u,n,{id:'wood:'+u},note);
  issues.push(...a.issues);if(!c.confirmed)issues.push('Ahşap desenli cephe · ölçüler ve birleşimler ön kabul.')
 }
 function bill(){
  const c=cfg();if(!c)return [];
  const a=calculate();
  return items(a,c).map(([kalem,olcu,birim,miktar])=>({grup:'Dış cephe',kalem,olcu,birim,miktar}))
 }
 function tint(hex,k){return '#'+[1,3,5].map(i=>Math.min(255,Math.round(parseInt(hex.slice(i,i+2),16)*k)).toString(16).padStart(2,'0')).join('')}
 function model(A,surfaces,rect,parts,warnings,finish){
  const c=cfg();if(!c)return;
  const a=calculate(c,A),wood=G.paint3D?.exterior?.hex||c.wood,trim=c.match?tint(wood,1.025):c.trim;
  for(const msg of a.issues)warnings.add(msg);
  // Keep the wall centreline and the original panel ID. The grain lies only on cut exterior faces.
  const sheet=new Map(a.faces.map(f=>[f.id,f]));
  for(const item of surfaces)if(sheet.has(item.partId))item.jobDetail=[item.jobDetail,'Ahşap desenli dış yüz',size(c)].filter(Boolean).join(' · ');
  let seed=345;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  for(const f of a.faces){
   const {r,side,depth}=f;
   const d=side*(depth+.032),col=tint(f.blind&&c.accent?c.accentColor:wood,.992+.016*rand());
   const meta={kind:'wallPanel',partId:f.id,segmentId:f.seg,panelLabel:f.code,woodSkin:true,jobDetail:'Ahşap desenli Betopan · '+size(c)};
   const end=finish?.panels.get(f.id),wall=end&&a.sides.find(s=>s.tag===f.tag);
   const list=end?cells(end.left!=null?0:f.a,end.right!=null?end.L:f.b,wall.H,wall.holes):f.filled;
   for(const [x,X,z,Z] of list){
    const map=end?finish.offset(f.id,x,X):null;
    const corners=(points,y)=>points.map(([l,t])=>{
     if(!map)return at(r,l,y,t);
     const start=map(x,y),stop=map(X,y);
     return at(r,start+(stop-start)*(l-x)/(X-x),y,t);
    });
    if(c.mode==='overlay')rect(r,x,X,side*(depth-c.thick/10),side*depth,z,Z,col,meta);
    surfaces.push({...meta,poly:corners([[x,z],[X,z],[X,Z],[x,Z]],d),shade:.9,color:col});
    const vertical=c.grain==='vertical',len=vertical?Z-z:X-x,breadth=vertical?X-x:Z-z;
    if(len<4||breadth<2)continue;
    const pt=(u,v)=>vertical?[x+u,z+v]:[x+v,z+u];
    // Tapered fibres follow the selected orientation. They never pass over a window opening.
    const count=Math.min(9,Math.max(4,Math.ceil(len/17))),wave=rand()*7;
    for(let u=2.2;u<breadth-1;u+=7+rand()*11){
     const knot=.21+rand()*.58,heave=rand()>.5?1:-1,n=2+Math.floor(4*rand());
     for(let j=0;j<n;j++){
      const base=u+j*(.88+rand()*.31);if(base>breadth-1.2)break;
      const shade=tint(col,j%2?.925+rand()*.04:1.04+rand()*.04);
      let past;
      for(let i=0;i<=count;i++){
       const t=i/count,dx=t-knot;
       const bend=heave*(.65+1.55*Math.cos(j*1.3))*Math.exp(-dx*dx*38);
       const along=Math.max(.01,Math.min(breadth-.48,base+.38*Math.sin(5*t+u*.12+wave)+bend+rand()*.21));
       const v=len*t,bar=[pt(along,v),pt(along+(.12+.29*rand())*(.4+.6*Math.sin(Math.PI*t)),v)];
       if(past)surfaces.push({...meta,fibre:true,poly:corners([past[0],past[1],bar[1],bar[0]],d+side*.024),shade:.9,color:shade});
       past=bar
      }
     }
    }
   }
  }
  for(const p of a.parts){
   const meta={kind:'woodTrim',partId:p.id,jobLabel:p.code+' · '+p.type+' · '+p.tag,jobDetail:p.ref+' · '+fmt(p.width)+' × '+fmt(c.depth)+' × '+fmt(p.length)+' mm',steelSolid:true};
   rect(p.r,p.a,p.b,p.side*(p.depth-.25),p.side*(p.depth+c.depth/10),p.z,p.Z,trim,meta);
   parts.push({...meta,widthMm:p.width,depthMm:c.depth,lengthMm:p.length})
  }
 }
 const esc=s=>String(s).replace(/[&<>"]/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[x]));
 const numbers=(a,c)=>[fmt(a.area)+' m² dış yüz',fmt(a.metres)+' m lata',a.parts.length+' parça',a.shared+' ortak kenar'].join('   ·   ');
 function preview(a,c,s){
  if(!s)return '<p>Kapalı oda oluşunca görünüş hazırlanır.</p>';
  const w=s.b-s.a,H=s.H,scale=Math.min(865/w,285/H),W=w*scale,h=H*scale,x0=(925-W)/2;
  const rect=(x,X,z,Z,fill,stroke='none')=>'<rect x="'+(x0+(x-s.a)*scale)+'" y="'+(45+(H-Z)*scale)+'" width="'+Math.max(0,(X-x)*scale)+'" height="'+Math.max(0,(Z-z)*scale)+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width=".8"/>';
  const wood=c===cfg()?(G.paint3D?.exterior?.hex||c.wood):c.wood,trim=c.match?wood:c.trim;
  let g='<defs><pattern id="fibre" width="34" height="34" patternUnits="userSpaceOnUse" patternTransform="rotate('+(c.grain==='vertical'?0:90)+')"><rect width="34" height="34" fill="'+wood+'"/><path d="M4 0Q6 13 4 34 M15 0Q14 11 15 34 M28 0Q24 19 28 34 M9 3L9.5 22 M18 11L18 33" stroke="#5c3a21" stroke-opacity=".17" fill="none"/></pattern></defs>';
  g+='<defs><pattern id="fibreB" width="34" height="34" patternUnits="userSpaceOnUse" patternTransform="rotate('+(c.grain==='vertical'?0:90)+')"><rect width="34" height="34" fill="'+(c.accentColor||defaults.accentColor)+'"/><path d="M6 0Q10 19 6 34 M9 0Q14 18 9 34 M23 2Q20 11 23 32" stroke="white" stroke-opacity=".13" fill="none"/></pattern></defs>';
  for(const x of a.faces.filter(f=>f.tag===s.tag))for(const cell of x.filled)g+=rect(...cell,x.blind&&c.accent?'url(#fibreB)':'url(#fibre)','#907155');
  for(const o of s.holes){
   g+=rect(o.a,o.b,o.z,o.top,o.kind==='kapi'?'#576e76':'#d2e6ed','#355a6c');
   if(o.kind==='pencere')g+=rect((o.a+o.b)/2-1,(o.a+o.b)/2+1,o.z,o.top,'#fcfcfd')
  }
  for(const p of a.parts.filter(p=>p.tag===s.tag)){
   g+='<g><title>'+esc(p.code+' · '+p.type+' · '+p.ref+' · '+fmt(p.length)+' mm')+'</title>'+rect(p.a,p.b,p.z,p.Z,trim,'#596266')+'</g>';
   if(p.type==='H latası')g+='<text fill="#19574f" font-size="12" x="'+(x0+((p.a+p.b)/2-s.a)*scale)+'" y="33" text-anchor="middle">'+p.code+'</text>'
  }
  const a0=at(s.r,s.a,0),b0=at(s.r,s.b,0),pt=p=>fmt(p.x*10)+' / '+fmt(p.y*10);
  return '<svg viewBox="0 0 925 '+(h+92)+'" style="width:100%;display:block" role="img" aria-label="Aks yönünde cephe açılımı">'+g+
   '<text font-size="14" fill="#39576d" x="'+x0+'" y="'+(h+69)+'">A</text><text font-size="14" text-anchor="end" fill="#39576d" x="'+(x0+W)+'" y="'+(h+69)+'">B</text></svg><div>'+s.tag+' · Aks yönünde açılım &nbsp; A ('+pt(a0)+') → B ('+pt(b0)+') mm &nbsp; · &nbsp; '+fmt(w*10)+' × '+fmt(H*10)+' mm</div>'
 }
 function schedule(c=cfg(),a=calculate(c),project=G.projectName||Studio.state().projectName){
  const table=(cols,rows)=>'<table><thead><tr>'+cols.map(t=>'<th>'+esc(t)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(t=>'<td>'+esc(t)+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
  const title='<header><b>PLAN STUDIO &nbsp; / &nbsp; DIŞ CEPHE</b><span>'+esc(project)+'</span></header>';
  const start='<section>'+title+'<h1>Ahşap desenli Betopan</h1><h2>'+numbers(a,c)+'</h2><p>'+esc(board(c))+' · '+size(c)+' &nbsp; / &nbsp; Lata '+section(c)+' &nbsp; / &nbsp; Stok '+fmt(c.stock)+' mm</p>';
  const status=(c.confirmed?'Proje ayarı':'Ön kabul · ölçüler teyit bekliyor')+' · Net boylar. Testere payı, bağlantı elemanları, köşe ve alın detayları hariç.';
  const counts=new Map();
  for(const p of a.parts){const k=p.type+' / '+fmt(p.width)+' × '+fmt(c.depth)+' × '+fmt(p.length);counts.set(k,(counts.get(k)||0)+1)}
  let body=start+table(['Kesim türü ve ölçü (mm)','Adet'],[...counts.entries()])+'<p>'+status+'</p><p>'+a.windows+' pencere · '+a.doors+' kapı. '+(c.shared?'Ortak düşey lata bir kere sayılır. ':'Söve ve H lataları ayrı katmanlar. ')+'Üst ve alt parçalar iki yanın arasında düz kesimdir.</p><p>'+esc(a.issues.join(' '))+'</p></section>';
  for(const s of a.sides){
   const bars=a.parts.filter(p=>p.tag===s.tag);
   for(let i=0;i<Math.max(1,bars.length);i+=15){
    body+='<section>'+title+'<h1>'+s.tag+' · Cephe açılımı</h1>'+preview(a,c,s)+
     '<p>Konumlar A ucundan parça merkezine ölçülür. Kot duvar tabanına göredir. Tüm ölçüler mm.</p>'+
     table(['Kod','Kullanım','Birleşim','A’dan','Alt kot','Üst kot','En','Boy'],bars.slice(i,i+15).map(p=>[p.code,p.type,p.ref,fmt(((p.a+p.b)/2-s.a)*10),fmt(p.z*10),fmt(p.Z*10),fmt(p.width),fmt(p.length)]))+'<p>'+status+'</p></section>'
   }
  }
  if(!a.long&&a.stock?.length)for(let i=0;i<a.stock.length;i+=30)body+='<section>'+title+'<h1>Lata boy dağılımı · '+a.stock.length+' stok</h1><p>'+fmt(c.stock)+' mm · Testere kesim payı ve fire eklenmeden örnek dağılım.</p>'+table(['Stok no.','Parçalar','Kalan mm'],a.stock.slice(i,i+30).map((r,k)=>[i+k+1,r.codes.join('  ·  '),fmt(r.left)]))+'</section>';
  return '<!doctype html><html lang="tr"><meta charset="utf-8"><title>'+esc(project)+' · Cephe</title><style>*{box-sizing:border-box}body{font:14px/1.4 Segoe UI,Arial,sans-serif;background:#edf3f4;color:#15314a;margin:0}section{background:white;max-width:1000px;padding:36px;margin:18px auto;break-after:page}section:last-child{break-after:auto}header{color:#006859;display:flex;justify-content:space-between;border-bottom:2px solid;padding-bottom:12px}h1{font-size:24px}h2{font-size:18px;color:#0a705c}table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}th,td{text-align:left;padding:6px 10px;border-bottom:1px solid #d9e3ea}th{background:#e9f5f1;color:#06584d}tr{break-inside:avoid}p{color:#4d6472}button{cursor:pointer;background:#006859;color:white;border:none;border-radius:6px;padding:12px 18px;display:block;margin:18px auto}@page{size:A4 portrait;margin:12mm}@media print{body{background:white;font-size:10px;print-color-adjust:exact}button{display:none}section{padding:0;margin:0}h1{font-size:17px}th,td{padding:4px 6px}}</style><button onclick="print()">Yazdır / PDF</button>'+body+'</html>'
 }
 function open(){
  const initial={...defaults,...cfg()},d=document.createElement('dialog');
  d.id='woodDialog';
  const input=(k,label,min,max)=>'<label>'+label+'<input type="number" step="any" required min="'+min+'" max="'+max+'" name="'+k+'" value="'+initial[k]+'"></label>';
  const select=(k,name,pairs)=>'<label>'+name+'<select name="'+k+'">'+pairs.map(([value,label])=>'<option value="'+value+'" '+(String(initial[k])===String(value)?'selected':'')+'>'+label+'</option>').join('')+'</select></label>';
  const tick=(k,label,state)=>'<label class="tick"><input type="checkbox" name="'+k+'" '+(state?'checked':'')+'>'+label+'</label>';
  const style='<style>#woodDialog{position:fixed;inset:0;width:min(1000px,95vw);max-height:93vh;background:#fff;color:#15334a;border:1px solid #bfd4d4;border-radius:14px;padding:0;margin:auto;font:14px/1.45 Segoe UI,Arial,sans-serif;box-shadow:0 18px 68px #12263a36;overflow:auto}#woodDialog::backdrop{background:#10273680}#woodDialog *{box-sizing:border-box}#woodDialog header,#woodDialog footer{display:flex;align-items:center;gap:12px;justify-content:space-between;padding:16px 22px;border-bottom:1px solid #d3e2e3}#woodDialog h2{font-size:21px;margin:0;color:#143345}#woodDialog section{padding:12px 22px}#woodDialog footer{position:sticky;bottom:0;background:#fff;border-top:1px solid #d3e2e3;justify-content:flex-end}#woodDialog .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px}#woodDialog input:not([type=checkbox]),#woodDialog select,#woodDialog button{display:block;background:#fff;color:#173147;border:1px solid #bfd1d6;padding:6px 9px;min-height:36px;font:inherit;border-radius:6px;width:100%}#woodDialog input[type=color]{padding:2px}#woodDialog input[type=checkbox]{width:16px;height:16px;accent-color:#036751}#woodDialog label{display:flex;flex-direction:column;color:#355267;font-size:13px;gap:4px}#woodDialog .tick{align-items:center;flex-direction:row;gap:7px}#woodDialog p{margin:5px 0;color:#3c586b}#woodDialog button{cursor:pointer;width:auto}#woodDialog button:hover{border-color:#028164}#woodDialog button[type=submit]{background:#086958;color:#fff}#woodDialog .box{background:#f1f7f6;border-radius:9px;padding:14px;margin:14px 0}#woodDialog .result{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;font-weight:600;color:#075546}#woodDialog .result select{width:170px}#woodDialog #wfig{text-align:center;color:#527087;font-size:12px}#woodDialog #wfig svg{max-height:240px}#woodDialog #warning{color:#994600;font-size:13px}#woodDialog [hidden]{display:none!important}#woodDialog footer span{margin-right:auto}</style>';
  d.innerHTML=style+'<form><header><h2>Dış cephe · Ahşap desenli Betopan</h2><button type="button" id="wclose">Kapat</button></header><section>'+
   tick('on','Bu projede dış pano, H latası ve söveleri birlikte uygula',!!cfg())+
   '<div id="wbody"><div class="box"><div class="result"><span id="wtotal"></span><select aria-label="Cephe seç" id="wside"></select></div><div id="wfig"></div></div>'+
   '<div class="grid">'+select('mode','Dış yüz',[['panel','Panelin dış levhası'],['overlay','İlave tam levha']])+input('thick','Levha · mm',4,32)+select('grain','Damar yönü',[['vertical','Düşey'],['horizontal','Yatay']])+
   '<label>Levha rengi<input type="color" name="wood" value="'+(G.paint3D?.exterior?.hex||initial.wood)+'"></label>'+
   input('width','Lata eni · mm',30,250)+input('depth','Lata kalınlığı · mm',4,80)+input('stock','Stok boyu · mm',300,9000)+
   '<label>H latası ve söve rengi<input type="color" name="trim" value="'+initial.trim+'"></label>'+
   select('windows','Pencere sövesi (cumba hariç)',[[4,'Dört kenar'],[3,'İki yan ve üst']])+select('doors','Kapı sövesi',[[3,'İki yan ve üst'],[4,'Dört kenar · kot uygunsa']])+
   tick('shared','H ve yan söve ortak',initial.shared)+tick('match','Lata cephe renginde',initial.match)+tick('accent','Dolu panolar farklı renkte',initial.accent)+'<label>Dolu pano rengi<input type="color" name="accentColor" value="'+initial.accentColor+'"></label></div>'+
   '<p id="wcount"></p><p id="warning"></p><p>Üst ve alt parçalar yanların arasında düz kesilir. Renk ve damar temsili. Köşe, alın üçgeni, tespit ve testere payı ayrıca değerlendirilir.</p>'+
   '<p>Fiyatları Proje seçenekleri bölümünden girin. Panelde yalnız desen farkı, ilave levhada kaplama bedeli hesaplanır.</p>'+
   tick('confirmed','Ölçüleri ve birleşimleri bu proje için kontrol ettim',initial.confirmed)+'</div>'+
   '<p id="woff">Standart dış duvar ayarları kullanılacak.</p></section><footer><span id="werror" role="alert"></span><button type="button" id="wfile">Cephe paftası indir</button><button type="submit">Uygula</button></footer></form>';
  document.body.append(d);d.onclose=()=>d.remove();
  const $=k=>d.querySelector('#'+k),form=d.querySelector('form'),q=form.elements;
  const read=()=>Object.fromEntries(Object.keys(defaults).map(k=>[k,typeof defaults[k]==='boolean'?q[k].checked:typeof defaults[k]==='number'?Number(q[k].value):q[k].value]));
  let data;
  function draw(){
   $('wbody').hidden=$('wfile').hidden=!q.on.checked;$('woff').hidden=q.on.checked;
   $('werror').textContent='';
   if(!q.on.checked)return;
   q.trim.disabled=q.match.checked;q.accentColor.disabled=!q.accent.checked;
   const c=read();
   try{validate({woodFacade:c},s=>{throw Error(s)})}catch(e){$('werror').textContent=e.message;data=null;return}
   data=calculate(c);const a=data,old=$('wside').value;
   $('wside').replaceChildren(...a.sides.map(s=>new Option(s.tag+' · '+fmt((s.b-s.a)/100)+' m',s.tag)));
   const s=a.sides.find(t=>t.tag===old)||a.sides[0];if(s)$('wside').value=s.tag;
   $('wtotal').textContent=numbers(a,c);$('wfig').innerHTML=preview(a,c,s);
   $('wcount').textContent=a.windows+' pencere · '+a.doors+' dış kapı · '+a.parts.filter(t=>t.type==='H latası').length+' H parçası'+(a.long?'':' · '+(a.stock?.length||0)+' boy lata (ön hesap)');
   $('warning').textContent=[!c.confirmed?'Ön kabul · ölçüleri ve kesimi teyit edin.':'',G.opt.cephe&&G.opt.cephe!=='yok'||G.opt.hCover?'Bu seçim mevcut kaplama ve H kapak ayarının yerini alır.':'',...a.issues].filter(Boolean).join(' ')
  }
  $('wclose').onclick=()=>d.close();
  form.oninput=e=>{if(e.target.id==="wside")return;if(!['confirmed','wood','trim','match'].includes(e.target.name)&&e.target.name)q.confirmed.checked=false;draw()};
  $('wside').onchange=()=>{$('wfig').innerHTML=preview(data,read(),data.sides.find(t=>t.tag===$('wside').value))};
  $('wfile').onclick=()=>{
   if(!data||!form.reportValidity())return;
   const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([schedule(read(),data)],{type:'text/html;charset=utf-8'}));
   link.download=Studio.state().projectName+' - Cephe.html';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),60000)
  };
  form.onsubmit=e=>{
   e.preventDefault();const c=read();
   if(q.on.checked&&!data)return;
   const ok=Studio.edit(()=>{
    const o=G.opt;
    if(q.on.checked){
     if(!o.woodFacade)o.oldWoodFinish={cephe:o.cephe||'yok',hCover:!!o.hCover};
     o.woodFacade=c;o.cephe='yok';o.hCover=false;
     if(G.paint3D?.exterior&&G.paint3D.exterior.hex!==c.wood)delete G.paint3D.exterior
    }else if(o.woodFacade){
     delete o.woodFacade;o.cephe=o.oldWoodFinish?.cephe||'yok';o.hCover=!!o.oldWoodFinish?.hCover;delete o.oldWoodFinish
    }
   },{preserveLayout:true});
   if(ok){d.close();Studio.flush();RoofStudio.repaint();Studio.toast('Dış cephe güncellendi.')}else $('werror').textContent='Cephe kaydedilemedi.'
  };
  draw();d.showModal()
 }
 return {calculate,validate,append,model,open,bill,schedule,section,defaults,trimDepth};
})();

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
  if(o.dwgPoints!==undefined){
   const a=o.dwgPoints;
   if(!Array.isArray(a)||a.length>80||a.some(p=>!p||!num(p.x,-1e6,1e6)||!num(p.y,-1e6,1e6)||typeof p.handle!=='string'||!/^[0-9a-f]{1,16}$/i.test(p.handle))||new Set(a.map(p=>p.handle)).size!==a.length)fail('DWG referans noktaları geçersiz.');
  }
  GableVents.validate(o,fail);
  FacadeWood.validate(o,fail);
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
    if(l.planFrame!=null)check(k==='frameLines'&&l.planFrame===true&&l.beam&&l.count>=2,'Direkli kiriş hattı geçersiz.');
    if(l.balconyWalls!=null)check(k==='frameLines'&&l.gableOwner&&Array.isArray(l.balconyWalls)&&l.balconyWalls.length<=201&&
     l.balconyWalls.every(v=>v&&/^(front[0-9]{1,3}|side[01](?:_[0-9]{1,3})?)$/.test(v.key)&&num(v.heightCm,.1,1000)&&num(v.from,0)&&num(v.to,0)&&typeof v.remainderFirst==='boolean')&&
     new Set(l.balconyWalls.map(v=>v.key)).size===l.balconyWalls.length,'Balkon duvarı ölçülerini ve konumlarını kontrol edin.');
    if(k==='tieLines')check(num(l.offset,0)&&typeof l.zone==='string'&&l.zone.length<=180,'Travers konumunu kontrol edin.');
    else check([l.x,l.y,l.x2,l.y2].every(n=>num(n,-1000000,1000000))&&Number.isInteger(l.count)&&num(l.count,l.beam===true?0:1,200)&&num(l.side)&&l.z>0&&profileOk(l.post)&&
     (l.count===1?!l.beam:Math.hypot(l.x2-l.x,l.y2-l.y)*10>Math.max(0,l.count-1)*l.side),'Kolon aralığını, kesitini ve adedini kontrol edin. Tek kolon için kirişi kapatın.');
   }
  }
  PostLayout.valid(o,fail);
  for(const e of d.e||[]){
   if(e.guard)check(!e.service&&e.tip_==='pencere'&&num(e.guard.w,5,5000)&&num(e.guard.h,5,5000)&&(e.guard.face==null||['auto','inside','plus','minus'].includes(e.guard.face)),'Ferforje ölçüsünü ve yüzünü kontrol edin.');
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
  const own=frames||RoofWorkflow.trusses(z);
  const bearing=own.find(t=>t.bayOuter)?.bayOuter;
  const list=bearing?[...own,bearing]:own;
  const a=list[0],axis=a&&Math.abs(a.p.x-a.q.x)<.001?'x':'y',span=axis==='x'?'y':'x';
  if(list.length<2||list.some(m=>Math.abs(m.p[axis]-m.q[axis])>.001)){
   issues.push((z.name||z.id)+' · Travers için en az iki paralel, yatay veya düşey doğrultuda makas gerekiyor.');return out;
  }
  const sorted=list.map((m,i)=>({...m,index:i})).sort((m,n)=>m.p[axis]-n.p[axis]);
  const origin=Math.min(...sorted.flatMap(m=>[m.p[span],m.q[span]]));
  let index=0;
  const codes=sorted.map(m=>bearing&&m.index===own.length?'Özel baş':'M'+no(index++));
  lines.forEach((l,j)=>{
   const v=round(origin+l.offset);
   for(let i=1;i<sorted.length;i++){
    const A=sorted[i-1],B=sorted[i],code='TR'+no(j)+'-'+no(i-1),pair=codes[i-1]+'–'+codes[i];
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
  const err=PrefabGable.placementIssue(G.opt.frameLines||[]);if(err)issues.push(err);
  BalconyWall.issues(issues);
  const res=[],seen=new Set(),bases=[],posts=[],sockets=[],sides=[],fronts=[];
  const flange=PrefabGable.flange,baseH=flange.thicknessMm/10;
  const key=(kind,p,q,z)=>JSON.stringify([kind,...[p,q].map(a=>[round(a.x),round(a.y)].join(',')).sort(),z]);
  function unique(kind,p,q,z,code){
   const k=key(kind,p,q,z);
   if(seen.has(k)){issues.push(code+' · Çakışan hat veya kolon ikinci kez sayılmadı.');return false;}
   seen.add(k);return true;
  }
  const add=(kind,code,p,q,z,w,h,profile,extra='')=>{
   if(!unique(kind,p,q,z,code))return;
   const mm=kind==='post'?round(h*10):round(length(p,q)*10);
   const name=({post:'İç kolon',beam:'İç kiriş',tie:'Makas arası travers'})[kind];
   const size=profile+' · '+fmt(w*10)+' × '+fmt((kind==='post'?w:h)*10)+' mm · '+(kind==='post'?'boy ':'aks ')+fmt(mm)+' mm'+(kind==='post'?'':' · alt kot '+fmt(z)+' cm');
   res.push({kind,code,name,size,p,q,z,w,h,extra,mm});
  };
  function addPost(v,w,code,fc,l,top,porch=null){
    if(!unique('post',v,v,0,code))return;
    const links=[code];
    if(w>flange.widthMm/10||w>flange.depthMm/10||l.side<l.w)issues.push(code+' · Direk, kiriş ve flanş enlerini kontrol edin.');
    bases.push({kind:'plate',code:fc,name:'Direk taban flanşı',p:v,q:v,z:0,w:flange.widthMm/10,h:baseH,mm:flange.widthMm,
     joint:{role:'base',links,code:fc},size:flange.widthMm+' × '+flange.depthMm+' × '+flange.thicknessMm+' mm · 4 delik',extra:code+' · Delik çapı ve konumu temsili.'});
    posts.push({kind:'post',code,name:l.sideAnchor?'Yan kiriş ara direği':l.planFrame?'Kiriş direği':l.freePost?'Serbest direk':'Baş makas direği',p:v,q:v,z:baseH,w,h:round(top-baseH),mm:round((top-baseH)*10),nominalMm:round(top*10),joint:{role:'post',links,code},
     size:l.post+' · '+fmt(l.side)+' × '+fmt(l.side)+' mm · üst kot '+fmt(top)+' cm · gövde '+fmt((top-baseH)*10)+' mm',extra:'Flanş dahil model kotu. Profil kesim boyunu doğrulayın.'});
    if(porch){
     bases.at(-1).verandaJoint=true;
     posts.at(-1).size=posts.at(-1).size.split(' · gövde ')[0];
     posts.at(-1).extra=fmt((top-baseH)*10)+' mm gövde + '+fmt(flange.thicknessMm)+' mm flanş = '+fmt(top*10)+' mm toplam. Kesim boyunu doğrulayın.';
     Object.assign(posts.at(-1),{verandaJoint:true,pickMember:porch.pickMember,materialId:'veranda:'+porch.node.id,name:'Veranda serbest direği'});
    }
  }
  const shipped=isPref()?window.LoadingList?.beamShipments?.():null;
  function beam(code,p,q,mm,w,h,z,links,axisMm,plan=false,porch=null){
   const side=porch?links.length===1:code.startsWith('YK'),role=side?'side':'front';
   if(!unique('beam',p,q,z,code))return;
   const custom=porch&&shipped?.get('beam:'+porch.seg.id),ship=custom?.shipLengthMm??(mm+100);
   const size=fmt(w*10)+' × '+fmt(h*10)+' mm · net '+fmt(mm)+' mm · sevk '+fmt(ship)+' mm';
   const unit=length(p,q),dir=[(q.x-p.x)/unit,(q.y-p.y)/unit];
   const a={kind:'beam',code,name:side?'Yan kiriş':plan?'Plan kirişi':'Baş makas kirişi',p,q,z,w,h,mm,netMm:mm,axisMm,sideReturn:side,shipLengthMm:ship,
    joint:{role,links,code,dir},size,extra:'Direk yüzüne geçme U · Kesim boyu teyit bekliyor.'};
   if(custom)a.extra+=' '+custom.warning;
   if(porch)Object.assign(a,{verandaJoint:true,verandaRooms:porch.group,pickMember:porch.pickMember,
     materialId:'beam:'+porch.seg.id,name:side?'Veranda yan kirişi':'Veranda kirişi'});
    (side?sides:fronts).push(a);
   links.forEach((id,i)=>{
    if(!posts.some(post=>post.code===id)){issues.push(code+' · U için bağlı direği kontrol edin.');return;}
    const end=links.length===1||i>0,u=end?q:p,v=end?p:q,L=Math.min(5,unit/links.length);
    const name='Kiriş bağlantı U’su',tag='U-'+code+(links.length===1?'':i?'-B':'-A');
    const vector=end?dir.map(x=>-x):dir;
    sockets.push({kind:'socket',code:tag,name,...(porch?{verandaJoint:true}:{}),p:u,q:point(u,v,L/unit),z,w,h,mm:null,size:fmt(w*10)+' × '+fmt(h*10)+' mm kutu için · ölçüler temsili',
     joint:{role:'u',links:[id],code:tag,to:code,dir:vector},extra:id+' → '+code+' · Gövde, kanat ve sac ölçüsü teyit bekliyor.'});
    if(unit<=10)issues.push(code+' · Kısa kirişte U boyları kontrol edilmeli.');
   });
  }
  for(const [i,l] of (G.opt.frameLines||[]).entries()){
   const p={x:l.x,y:l.y},q={x:l.x2,y:l.y2},body=PrefabGable.beamBody(l),K=j=>'K'+no(i)+'-'+no(j);
   if((l.planFrame||l.count===0)&&PostLayout.wallConflict(l))issues.push('B'+no(i)+' · Kiriş duvarı kesiyor. Kot ve birleşim kontrolü gerekli.');
   if(l.count===0&&l.planKey&&l.beam)issues.push('B'+no(i)+' · Bağımsız kirişin mesnet ve uç bağlantılarını kontrol edin.');
   if((l.planFrame||l.count===0&&l.planKey)&&Math.min(Math.abs(p.x-q.x),Math.abs(p.y-q.y))>.001)issues.push(l.count===0?'B'+no(i)+' · Eğik kirişin boyunu ve birleşim açısını doğrulayın.':K(0)+' · Eğik kirişin U bağlantısı ve boyu temsili. Birleşim açısını doğrulayın.');
   if(PostLayout.broken(l))issues.push(K(0)+' · Direk sırası değişti. Makas mesnedini ve kiriş bağlantılarını yeniden kontrol edin.');
   if((l.gableOwner||l.planFrame)&&!body){issues.push(K(0)+' · Direk yüzleri arasındaki kiriş açıklığını kontrol edin.');continue;}
   for(let j=0;j<l.count;j++){
    const v=PostLayout.point(l,j),code=K(j),w=l.side/10;
    if(l.openingPost){
     if(!unique('post',v,v,0,code))continue;
     const {wallEnd,warning,note:extra}=PostLayout.openingJoint(l),mm=round(l.z*10);
     if(warning)issues.push(code+' · '+warning);
     res.push({kind:'post',code,p:v,q:v,z:0,w,h:l.z,mm,openingPost:true,wallEnd,
      name:wallEnd?'Kutu profil · Tek tarafı U':'Kutu profil · Açıklık direği',
      size:fmt(l.side)+' × '+fmt(l.side)+' × '+String(mm)+' mm',extra});
     continue;
    }
    if(!body&&!l.freePost){add('post',code,v,v,0,w,l.z,l.post);continue;}
    addPost(v,w,code,'F'+no(i)+'-'+no(j),l,PrefabGable.postHeight(l));
   }
   if(body)body.parts.forEach((t,j)=>{j=t.index??j;beam('B'+no(i)+'-'+no(j),t.p,t.q,t.netMm,l.w/10,l.h/10,l.z,[K(j),K(j+1)],t.axisMm,!!l.planFrame)});
   else if(l.beam){
    const start=res.length;
    add('beam','B'+no(i),p,q,l.z,l.w/10,l.h/10,l.profile);
    if(!l.count&&l.planKey&&res.length>start){
     const part=res.at(-1);part.size=part.size.replace(' · aks ',' · net yerleşim ');
     part.extra='Bağımsız kiriş. Uç bağlantısı ve kesim boyu teyit bekliyor.';
    }
   }
  }
  for(const z of G.roofs||[])for(const t of PrefabGable.returns(z,G.opt.frameLines||[],issues)){
   beam(t.code,t.a,t.b,t.netMm,10,10,t.level-10,t.links||[t.postCode],round(t.axisCm*10));
  }
  // Derive the connectors on demand. Nothing is written back to the plan.
  if(isPref()&&G.segs.some(s=>s.tip==='veranda')){
   const layout=PlanVerandaBeams.standard(G,issues),codes=new Map();
   for(const [i,t] of layout.posts.entries()){
    const code='VD'+no(i),p={x:t.node.x,y:t.node.y};
    codes.set(t.node.id,code);
    addPost(p,10,code,'VF'+no(i),{side:100,w:100,post:'Kutu profil'},t.top,t);
   }
   for(const [i,t] of layout.beams.entries()){
    let {p,q}=t;
    // A single receiver is always at q. Two receivers follow the actual endpoints.
    if(t.anchors.length===1&&t.anchors[0].id===t.seg.n1)[p,q]=[q,p];
    beam('VK'+no(i),p,q,t.netMm,10,10,round(t.top-10),t.anchors.map(n=>codes.get(n.id)),t.axisMm,false,t);
   }
  }
  res.push(...bases,...posts,...sockets,...sides,...fronts);
  for(const l of G.opt.tieLines||[])if(!(G.roofs||[]).some(z=>z.id===l.zone))issues.push('Traversin bağlı olduğu çatı silinmiş. Hattı yeniden seçin.');
  if(G.opt.tieLines?.length)for(const [i,z] of (G.roofs||[]).entries())for(const l of ties(z,issues))add('tie','Ç'+no(i)+'-'+l.code,l.p,l.q,l.z,l.w/10,l.h/10,l.profile,l.pair+' · '+l.span.toUpperCase()+' +'+fmt(l.offset)+' cm');
  return res;
 }
 function pane(e){
  const s=G.segs.find(s=>s.id===e.segId);if(!s)return;
  const a=getNode(s.n1),b=getNode(s.n2),L=length(a,b),p=point(a,b,e.t+e.en/(2*L));
  return {p,r:{ax:p.x,ay:p.y,ux:(b.x-a.x)/L,uy:(b.y-a.y)/L},k:s.k};
 }
 // Positive Y in window space is the left normal (-uy, ux) in plan.
 // Sample beside this opening, since a single wall can serve different rooms.
 function guardPlacement(e,a=pane(e),guard=e.guard){
  const {r,p,k}=a, probe=k/2+.35;
  const at=d=>({x:p.x-r.uy*d,y:p.y+r.ux*d});
  const inside=sign=>{const q=at(sign*probe);return pointInAnyRoom(q.x,q.y,true)};
  const pos=inside(1),neg=inside(-1);
  const outer=pos===neg?0:pos?-1:1;
  // Old "other face" was an explicit wall-local negative side, not "inside".
  const face=guard?.face||(guard?.flip?'minus':'auto');
  const side=face==='minus'?-1:face==='plus'?1:face==='inside'?-(outer||1):outer||1;
  const direction=n=>{
   const x=-r.uy*n,y=r.ux*n;
   return 'Planda '+[Math.abs(y)>.382?(y>0?'alt':'üst'):'',Math.abs(x)>.382?(x>0?'sağ':'sol'):''].filter(Boolean).join(' ');
  };
  const choices={auto:outer?'Dış cephe · Otomatik':'Otomatik · Yüzü kontrol et'};
  if(outer||face==='inside')choices.inside='İç yüz';
  if(!outer||face==='plus'||face==='minus'){
   for(const [id,n] of [['plus',1],['minus',-1]])choices[id]=direction(n)+(outer?(n===outer?' · Dış':' · İç'):'');
  }
  const uncertain=!outer&&(face==='auto'||face==='inside');
  const label=outer?(side===outer?'Dış cephe':'İç yüz'):direction(side);
  const trim=side===outer&&G.opt.woodFacade&&!AutoBay.windowSegments(G).has(e.segId)?FacadeWood.trimDepth(k):k/2;
  const offset=side*(trim+3);
  return {outer,face,choices,label,uncertain,offset,center:at(offset)};
 }
 function guardSpec(opt){
  if(!num(opt.w,5,5000)||!num(opt.h,5,5000))throw Error('Ferforje eni ve yüksekliğini cm olarak girin.');
  const face=opt.face||(opt.flip?'minus':'auto');
  if(!['auto','inside','plus','minus'].includes(face))throw Error('Korkuluk yüzünü seçin.');
  return {w:opt.w,h:opt.h,face,flip:face==='minus'};
 }
 function setGuard(e,face){
  if(!isPref()||!G.elemanlar.includes(e)||e.tip_!=='pencere'||e.service)return false;
  return Studio.edit(()=>{
   if(face==='none')delete e.guard;
   else e.guard=guardSpec({w:e.guard?.w??e.en,h:e.guard?.h??e.yuk,face});
  },{preserveLayout:true});
 }
// Use the installed runs and the same support spacing as the 3D mesh.
let computingRain=false;
function rainMaterials(add,issues){
 if(computingRain||!G.roofs?.length||!window.RainDrainage||!window.RoofStudio)return;
 computingRain=true;
 try{
  const plan=RainDrainage.layout(RoofStudio.model(),G.roofs,RoofCore,G.rainDrainage);
  for(const warn of plan.warnings)issues.push('Yağmur sistemi · '+warn);
  for(const r of plan.runs.filter(r=>r.active)){
   const tint=kind=>window.Paint3D?.paintEdge({kind,zone:r.zoneId})||plan.cfg.color;
   const row=(kind,label,code,p,unit,qty,detail)=>{
    const key=kind==='rainGutter'?'gutter':'pipe';
    const paint=G.paint3D?.[key],selected=paint?.follow?G.paint3D?.roof:paint;
    const color=tint(kind);
    const name=selected?.hex?.toLowerCase()===color?.toLowerCase()?selected.code:'';
    const size=[name,color].filter(Boolean).join(' · ');
    add(label,size,unit,qty,{id:code,point:p,code,extra:detail},'Yerleşimden hesaplandı. '+detail+' Stok, fire ve bağlantı payları teyit edilmeli.');
   };
   row('rainGutter','Yağmur deresi','gutter:'+r.key,r.p,'m',r.len/100,'Net saçak hattı.');
   row('rainGutter','Dere askısı','hangers:'+r.key,r.p,'adet',RainDrainage.hangers(r),'Modeldeki askı sayısı.');
   for(const p of r.pipes){
    const point={x:r.p.x+r.u.x*p.offset,y:r.p.y+r.u.y*p.offset},code=r.key+':'+p.offset;
    row('rainDownpipe','Yağmur inişi · boru ve dirsek','pipe:'+code,point,'tk',1,'Alt ve üst bağlantı dahil, kelepçeler ayrı. Düşey kot farkı '+fmt(p.top-plan.cfg.outlet)+' cm.');
    row('rainDownpipe','İniş kelepçesi','clamp:'+code,point,'adet',RainDrainage.clamps(p,plan.cfg),'Modeldeki kelepçe sayısı.');
   }
  }
 }finally{computingRain=false}
}


 function append(result){
  const rows=new Map(),issues=[];
  function add(name,size,unit,q,src,note,buyer=false,jobCost=false){
   const group=jobCost?'Saha işi':buyer?'Alıcı':'Proje',key=JSON.stringify([group,name,size]);
   if(!rows.has(key))rows.set(key,{key,group,name,size,unit,calculated:0,job:true,buyer,jobCost,warning:note,sources:[],spare:0});
   const r=rows.get(key);r.calculated+=q;r.sources.push({segIds:[],...src,amount:round(q)});
  }
  WallFill.append(result,issues);
  for(const a of structure(issues)){
   // The original loading entries own post stock and beam allowance.
   if(a.sideReturn||a.materialId)continue;
   add(a.name,a.size,'adet',1,{id:'job:'+a.code,point:a.p,code:a.code,extra:a.extra,...(a.netMm?{beamRule:{rule:'beam-net-plus100-v1',netMm:a.netMm}}:{}),run:['tie','beam'].includes(a.kind)?segRun(a.p,a.q,a.code):undefined},a.openingPost?a.extra+' Profil et kalınlığını ve taşıma yeterliliğini ayrıca doğrulayın.':'Yerleşim metrajı. Net kesim, et kalınlığı ve bağlantı detayı onaylanmalı.');
  }
  for(const e of G.elemanlar)if(e.guard&&!e.service){
   const center=PanelProduction.sill(e)+e.yuk/2;if(center-e.guard.h/2<0||center+e.guard.h/2>G.opt.h)issues.push('Ferforje '+e.id+' kat sınırını geçiyor. Koruma boyunu teyit edin.');
   const a=pane(e);if(!a)continue;
   const g=guardPlacement(e,a);
   if(g.uncertain)issues.push('Ferforje '+e.id+' · Dış yüz belirlenemedi. Plandaki yönü seçin.');
   add(supply.guard,fmt(e.guard.w)+' × '+fmt(e.guard.h)+' cm','adet',1,{id:e.id,point:g.center,segIds:[e.segId]},g.label+' · Şematik gösterim. Motifi ve montaj payını teyit edin.',isBuyer('guard'));
  }
  for(const f of G.fixtures||[])if(Object.hasOwn(fixtures,f.kind)){
   add(fixtures[f.kind],fmt(f.w)+' × '+fmt(f.d)+' cm','tk',1,{id:f.id,point:{x:f.x,y:f.y}},f.kind==='hearth'?'Baca geçişi ve yalıtım detayı ayrıca teyit edilmeli.':'Yerleşim ölçüsü. Ürün detayını teyit edin.',isBuyer(f.kind));
  }
  for(const [k,v] of Object.entries(G.opt.jobCosts||{}))add(services[k],'Proje toplamı','iş',1,{id:'scope:'+k},'Proje genelinde bir defa. Sevk malzemesi içermez.',v==='buyer',true);
  FacadeWood.append(add,issues);
  window.ProjectSpecs?.appendCovers(add,issues);
  rainMaterials(add,issues);
  GableVents.append(add,issues);
  for(const r of rows.values()){
   if(r.sources[0]?.beamRule){
    r.netMm=r.sources[0].beamRule.netMm;r.cutAllowanceMm=100;r.shipLengthMm=r.netMm+r.cutAllowanceMm;
    r.warning='Direk yüzleri arası net boy. Sevk payı parça başına bir kez 100 mm. Kesim ve U detayı teyit bekliyor.';
   }
   r.calculated=round(r.calculated);r.qty=r.buyer||r.jobCost?null:r.calculated;
   r.basis=LoadingCore.fingerprint(JSON.stringify(r.sources));r.status=r.buyer?'Alıcıya ait':r.jobCost?'Hizmet':'Proje seçimi';
   r.reason=(r.buyer?'Alıcıya ait · firma maliyeti ve sevk dışı. ':'')+r.warning;
   if(r.sources.some(s=>s.ventDraft)){
    r.qty=null;r.status='Taslak · menfez ve karkas kontrolü';
    r.reason+=' Sevk teyit bekliyor. Alın levhası brüt hesaplanır.';
   }
   result.rows.push(r);
  }
  result.jobIssues=issues;
 }

 // Hollow profiles and receivers share the same mesh in 3D and the assembly file.
 // Tube walls, U folds and hole pattern are visual placeholders only.
 function frameMesh(a,r,d,rect,box,meta){
  const {p,z,h,w}=a,Z=z+h,B=w/2,col='#87969f',light='#c9d3d7';
  const bar=(x,y,u,v,b=z,t=Z,c=col)=>rect(r,x,y,u,v,b,t,c,meta);
  if(a.kind==='plate'){
   const R=PrefabGable.flange.depthMm/20;
   for(const sx of [-1,1])for(const sy of [-1,1]){
    const X=sx*(B-2.5),Y=sy*(R-2.5);
    const ray=t=>{
     const u=Math.cos(t)||1e-16,v=Math.sin(t)||1e-16;
     const m=Math.min(((u>0?Math.max(0,sx*B):Math.min(0,sx*B))-X)/u,((v>0?Math.max(0,sy*R):Math.min(0,sy*R))-Y)/v);
     const at=k=>({x:p.x+X+u*k,y:p.y+Y+v*k});
     return [at(.82),at(m)];
    };
    const ang=Array.from({length:20},(_,i)=>i*Math.PI/10);
    for(const x of [0,sx*B])for(const y of [0,sy*R])ang.push((Math.atan2(y-Y,x-X)+2*Math.PI)%(2*Math.PI));
    const ring=ang.sort((a,b)=>a-b).map(ray);
    ring.forEach(([u,v],i)=>{const [b,c]=ring[(i+1)%ring.length];box([u,v,c,b],z,Z,col,meta);});
   }
  }else if(a.kind==='post'){
   const t=Math.min(.25,B/3);
   for(const s of [-1,1]){
    bar(-B,B,s*B-(s>0?t:0),s*B+(s<0?t:0));
    bar(s*B-(s>0?t:0),s*B+(s<0?t:0),-B+t,B-t);
   }
  }else{
   const t=Math.min(.25,B/3,h/6);
   if(a.kind==='beam'){
    bar(0,d,-B,B,z,z+t);bar(0,d,-B,B,Z-t,Z);
    bar(0,d,-B,-B+t,z+t,Z-t);bar(0,d,B-t,B,z+t,Z-t);
   }else{
    const v=B-1.2*t,b=z+1.2*t,c=Z-1.2*t,e=Math.min(.16,t,d/3);
    bar(0,e,-v,v,b,c,light);bar(e,d,-v,-v+e,b,c,light);bar(e,d,v-e,v,b,c,light);
   }
  }
 }
 function model(rect,box,parts,warnings){
  const issues=[];
  for(const a of structure(issues)){
   const d=length(a.p,a.q),r={ax:a.p.x,ay:a.p.y,ux:d?(a.q.x-a.p.x)/d:1,uy:d?(a.q.y-a.p.y)/d:0};
   const meta={kind:a.kind==='tie'?'jobTie':'jobFrame',partId:'job:'+a.code,jobLabel:a.code+' · '+(a.kind==='post'?'Direk':a.name),jobDetail:a.size+' '+a.extra,steelSolid:true,schematic:true,roof:a.kind==='tie'};
   if(a.verandaJoint)Object.assign(meta,{verandaJoint:true,verandaRooms:a.verandaRooms,partId:a.materialId||meta.partId,...(a.pickMember?{pickMember:a.pickMember}:{})});
   if(a.openingPost)frameMesh(a,r,d,rect,box,{...meta,jobLabel:a.code+' · '+a.name,openingPost:true});
   else if(a.joint)frameMesh(a,r,d,rect,box,{...meta,joint:a.joint});
   else rect(r,d?0:-a.w/2,d||a.w/2,-a.w/2,a.w/2,a.z,a.z+a.h,a.kind==='tie'?'#227d86':'#526676',meta);
   parts.push({...meta,lengthMm:a.mm});
  }
  for(const issue of issues)warnings.add(issue);
  for(const e of G.elemanlar)if(e.guard&&!e.service){
   const a=pane(e);if(!a)continue;
   const {w,h}=e.guard,u=-w/2,v=w/2,z=PanelProduction.sill(e)+(e.yuk-h)/2;
   const g=guardPlacement(e,a);
   if(g.uncertain)warnings.add('Ferforje '+e.id+' · Dış yüz belirlenemedi. Plandaki yönü seçin.');
   const meta={kind:'jobGuard',guardFor:e.id,partId:'guard:'+e.id,jobLabel:supply.guard,jobDetail:fmt(w)+' × '+fmt(h)+' cm · '+g.label+' · Şematik'+(isBuyer('guard')?' · Alıcıya ait':''),schematic:true};
   const y=g.offset;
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
  if(!G.opt.frameLines?.length&&!G.opt.postWalls?.length)return;
  c.save();
  for(const a of structure().filter(a=>!a.verandaJoint&&a.kind!=='tie').reverse()){
   const p=to(a.p.x,a.p.y),q=to(a.q.x,a.q.y),w=Math.max(5,a.w*s);
   if(a.kind==='socket')continue;
   if(a.kind==='plate'){
    c.save();c.setLineDash([3,2]);c.strokeStyle='#536d79';c.lineWidth=1;c.strokeRect(p.x-w/2,p.y-w/2,w,w);c.restore();
   }else if(a.kind==='post'){
    c.fillStyle='#17546b';c.fillRect(p.x-w/2,p.y-w/2,w,w);
    c.strokeStyle='#fff';c.lineWidth=1;c.strokeRect(p.x-w/2+1,p.y-w/2+1,w-2,w-2);
    if(s>1.1&&!(a.openingPost&&document.body.classList.contains('pd-on'))){c.font='bold 11px Segoe UI';c.textAlign='center';c.fillText(a.code,p.x,p.y-w/2-4)}
   }else{
    c.save();c.setLineDash([8,3]);c.beginPath();c.moveTo(p.x,p.y);c.lineTo(q.x,q.y);c.strokeStyle='#18877eaa';c.lineWidth=w;c.stroke();c.restore();
   }
  }
  c.restore();
  if(G.opt.postWalls?.length||G.opt.frameLines?.some(l=>l.balconyWalls?.length))for(const seg of BalconyWall.segments())if(seg.bay)BalconyWall.plan(seg,c,false,to,s);
 }
 function windowMark(c,e,s,k,sel){
  const w=e.en*s,d=k*s/2;
  c.save();c.lineWidth=sel?2:1.5;c.strokeStyle=sel?'#1169df':'#067062';
  if(e.service){
   c.fillStyle='#fffdf3';c.fillRect(0,-d,w,d*2);c.setLineDash([4,3]);c.strokeRect(0,-d,w,d*2);
   if(w>48){c.font='bold 11px Segoe UI';c.textAlign='center';c.fillStyle='#066554';c.fillText('SERVİS',w/2,-d-4)}
  }else{
   const width=e.guard.w*s,y=guardPlacement(e).offset*s;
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
   e.guard=guardSpec(opt);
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
    const previous=o.jobSpec;
    o.jobSpec=structuredClone(config.spec);
    for(const k of ['density','wool'])if(previous?.[k]!=null)o.jobSpec[k]=previous[k];
    if(i===0)o.jobCosts={...config.costs};else delete o.jobCosts;
    if(i!==b.active)continue;
    const err=PrefabGable.placementIssue(config.frames);if(err)throw Error(err);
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
    if(r.inPanel||r.group==='Panel')continue;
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
  return '<p>Hazır panoları diğer ürünlerle birlikte İmalat → Birim fiyatlar bölümünde fiyatlandırın. Bu tablo sadece proje eklerini gösterir. Boş fiyatlar tamamlanana kadar toplam kısmidir. Hazır takım fiyatı girilmezse kapının atölye reçetesi kullanılır. Genel giderler tam maliyet ekranında hesaplanır.</p><div id="jobRates"></div>';
 }
 const field=(key,label,v,txt=false)=>'<label>'+esc(label)+'<input name="'+key+'" type="'+(txt?'text" maxlength="70':'number" step="any')+'" value="'+esc(v)+'"></label>';
 const tick=(key,label,v)=>'<label><input name="'+key+'" type="checkbox" '+(v?'checked':'')+'>'+esc(label)+'</label>';
 const select=(k,list,v)=>'<select aria-label="'+esc(k==='face'?'Korkuluk yüzü':k)+'" name="'+k+'">'+Object.entries(list).map(([a,b])=>'<option value="'+esc(a)+'" '+(String(v)===a?'selected':'')+'>'+esc(b)+'</option>').join('')+'</select>';
 const btn=(k,label,cls='')=>'<button type="button" class="'+cls+'" data-job="'+k+'">'+label+'</button>';
 const card=(head,body)=>'<article><h3>'+head+'</h3>'+body+'</article>';
 const fields=(...list)=>'<div class="fields">'+list.join('')+'</div>';
 const table=(cols,rows)=>'<table><thead><tr>'+cols.map(k=>'<th>'+k+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
 const xy=p=>fmt(PlanOffset.show('x',p.x))+' / '+fmt(PlanOffset.show('y',p.y));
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
   const c=e.service?'#037963':'#7b477b',p=e.service?a.p:guardPlacement(e,a).center;
   tag(p,(e.service?'S':'F')+no(i),c);openings+='<circle cx="'+X(p)+'" cy="'+Y(p)+'" r="4" fill="'+c+'"/>';
  }
  return '<svg viewBox="0 0 870 300" role="img" aria-label="Kat planı ve özel imalat hatları">'+segs.map(([a,b])=>line(a,b,'#99abb5',3)).join('')+
   extra.filter(a=>a.kind==='beam'||a.kind==='tie').map(a=>line(a.p,a.q,a.kind==='tie'?'#b36432':'#087768',3)).join('')+
   extra.filter(a=>a.kind==='post').map(a=>'<rect x="'+(X(a.p)-4)+'" y="'+(Y(a.p)-4)+'" width="8" height="8" fill="#0f4052"/>').join('')+openings+labels.join('')+'</svg><p>Sol ve üst akstan · İlk köşe '+xy({x,y})+' cm &nbsp; · &nbsp; Sağ alt = '+xy({x:x+w,y:y+h})+' cm &nbsp; · &nbsp; X sağa, Y aşağı</p>';
 }
 function report(b=BuildingStudio.current()){
  return b.levels.map(l=>BuildingStudio.inPlan(l.plan,()=>{
   const data=LoadingList.calculate(),stock=data.rows.filter(r=>priced(r)||r.name.includes('Barelli'));
   const geo=structure(),addr=geo.map(a=>[a.code,a.name,a.size,xy(a.p),a.kind==='post'?'—':xy(a.q),a.extra]);
   const extras=G.elemanlar.filter(e=>e.service||e.guard).map((e,i)=>[(e.service?'S':'F')+no(i),e.service?'Servis boşluğu':'Ferforje',e.service?fmt(e.en)+' × '+fmt(e.yuk)+' cm · alt kot '+fmt(PanelProduction.sill(e))+' cm':fmt(e.guard.w)+' × '+fmt(e.guard.h)+' cm',pane(e)?xy(e.service?pane(e).p:guardPlacement(e).center):'—','—',e.service?'Doğramasız':pane(e)?guardPlacement(e).label:'—']);
   return card(esc(l.name)+' · Proje ekleri','<p>'+esc(data.roofFinish||'')+'</p>'+diagram(geo)+
    (data.jobIssues||[]).map(t=>'<p>'+esc(t)+'</p>').join('')+
    (stock.length?table(['İmalat / tedarik','Özellik','Hesap','Sevk','Durum'],stock.map(r=>[r.name,r.size,(r.calculated==null?'—':fmt(r.calculated))+' '+r.unit,r.inPanel?'Pano içinde':r.qty==null?'—':fmt(r.qty),r.status])):'<p>Bu katta ek malzeme seçilmedi.</p>')+
    ((addr.length+extras.length)?'<h3>Montaj konumları</h3>'+table(['Kod','Parça','Özellik','Soldan / üstten · cm','Uç · cm','Konum'],[...addr,...extras]):'')+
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
   card('Duvar yalıtımı','<p>'+esc(WallFill.summary())+'</p><p>Malzemeyi Plan → Ayarlar → Teknik özellikler ekranından seçin. Yalıtım, pano bedeline dahildir.</p>')+
   card('İç kapı',tick('lock','Amerikan ve melamin kapılarda barelli kilit takımı kullan',s.lock)+'<p>Yeni takım için mevcut genel kilit fiyatı kullanılmaz. Hazır takım veya parça fiyatlarını maliyet ekranından girin.</p>'))+
   section(1,card('Pencere ve servis açıklıkları','<p>'+esc(name)+' · Planda bir pencere yerleştirin. Aşağıda merkezin kenarlara mesafesine göre seçin. Servis boşluğu cam ve doğrama siparişine girmez. Pencereye döndüğünüzde eski ölçüleri geri gelir.</p>')+
    windows.map((e,i)=>'<article data-win="'+i+'"><div class="row"><b>'+(i+1)+'. '+(e.service?'Servis':'Pencere')+' · '+fmt(e.en)+' × '+fmt(e.yuk)+' cm</b><span>'+esc(e.id)+' &nbsp; Soldan / üstten '+(pane(e)?xy(pane(e).p):'—')+'</span>'+select('type',{normal:'Pencere',guard:'Ferforje koruma',service:'Servis boşluğu'},e.service?'service':e.guard?'guard':'normal')+'</div><div class="details"></div></article>').join(''))+
   section(2,card('Kolon ve kiriş hatları','<p>'+esc(name)+' · İlk ve son kolonun merkezini sol ve üst akstan ölçerek girin. Kolonlar eşit aralıklı yerleşir. Farklı aralıklar için tek kolon ekleyebilirsiniz.</p><div class="map"></div>'+btn('frame','+ Kolon hattı'))+'<div id="jobFrames"></div>')+
   section(3,card('Makas arası travers','<p>Bu kattaki çatının sıralı makasları arasına bir sıra ekler. Mesafe, makas açıklığı doğrultusunda sol veya üst uçtan ölçülür. Kot, kat tabanından profilin altına kadardır. Profil bilgilerini onaylı detaydan girin.</p><div class="map"></div>'+(G.roofs.length?btn('tie','+ Travers sırası'):'<p>Bu katta çatı yok. Önce çatı planını oluşturun.</p>'))+'<div id="jobTies"></div>')+
   section(4,card('Saha giderleri','<p>Her iş proje genelinde bir kez, zemin kat hesabında yer alır. Firma seçilirse toplam iş bedelini maliyet ekranından girin. Alıcı işlerinde sevk ve firma bedeli oluşmaz.</p>'+scope(services,true))+
    card('Ürün tedariki','<p>Yalnızca planda kullanılan ürünler sayılır. Tefriş kütüphanesinden ekleyin. Alıcı ürünleri montaj listesinde görünür.</p>'+scope(supply,false)))+
   section(5,btn('print','Yazdır / PDF')+'<p>Seçimlerin önizlemesi · Tüm katlar. Kayıt için Projeye uygula düğmesini kullanın.</p><div id="jobReport"></div>')+
   section(6,card('Ek ürün ve işlerin birim maliyetleri',rateTable()))+
   '</main><footer><output role="alert"></output>'+btn('check','Yerleşimi göster')+'<button type="submit" class="primary">Projeye uygula</button></footer></form>';
  document.body.append(d);
  const $=sel=>d.querySelector(sel),all=sel=>[...d.querySelectorAll(sel)],el=(par,k)=>par.querySelector('[name="'+k+'"]'),val=(par,k)=>el(par,k)?.value,number=(p,k)=>el(p,k)?.valueAsNumber;
  const error=m=>$('output').textContent=m;
  function details(p){
   const e=windows[p.dataset.win],t=val(p,'type'),slot=p.querySelector('.details'),g=t==='guard'?guardPlacement(e):null;
   slot.innerHTML=t==='normal'?'':t==='guard'?fields(field('w','Koruma eni · cm',e.guard?.w??e.en),field('h','Yükseklik · cm',e.guard?.h??e.yuk))+'<label>Korkuluk yüzü '+select('face',g.choices,g.face)+'</label><small>'+(!g.outer?'Dış yüz belirlenemedi. Plandaki yönü seçin.':'Otomatik seçimde korkuluk dışarıya bakar. Veranda dış alan sayılır.')+'</small>':
    fields(field('w','Boşluk eni · cm',e.service?e.en:100),field('h','Yükseklik · cm',e.service?e.yuk:''),field('sill','Alt kot · cm',e.service?PanelProduction.sill(e):''))+'<small>125,5 cm pano aksında ortalı 100 cm açıklık iki yanda 12,75 cm bırakır. Gerçek kesim için pano kenarlarını kontrol edin.</small>';
   p.dataset.dirty='1';
  }
  for(const p of all('[data-win]')){details(p);delete p.dataset.dirty;el(p,'type').onchange=()=>{details(p);p.scrollIntoView({block:'nearest'})};p.oninput=()=>p.dataset.dirty='1';}
  function add(kind,l={}){
   const tie=kind==='tie',p=document.createElement('article');p.dataset.line=kind;if(l.gableOwner||l.planKey||l.postPoints||l.freePost)p.originalGable=structuredClone(l);
   p.innerHTML='<div class="row"><b>'+(tie?'Travers':l.gableOwner?'Baş makas altı':l.planFrame?'Direkli kiriş':l.count===0?'Bağımsız kiriş':'İç kolon')+'</b>'+btn('delete','Kaldır','del')+'</div>'+
   (tie?'<label>Çatı bölümü '+select('zone',{'':'Bölüm seçin',...zones},l.zone??G.roofs[0]?.id)+'</label>'+fields(field('offset','Mesafe · cm',l.offset),field('z','Alt kot · cm',l.z)):
    fields(field('x','İlk uç · soldan',PlanOffset.show('x',l.x)),field('y','İlk uç · üstten',PlanOffset.show('y',l.y)),field('x2','Son uç · soldan',PlanOffset.show('x2',l.x2)),field('y2','Son uç · üstten',PlanOffset.show('y2',l.y2)))+
    fields(field('count','Kolon adedi',l.count??1),field('side','Kare kesit · mm',l.side??100),field('z',l.count===0?'Kiriş alt kotu · cm':(l.gableOwner||l.planFrame)?'Direk üst kotu · cm':'Kolon boyu · cm',PrefabGable.postHeight(l)??G.opt.h),field('post','Profil / et kalınlığı',l.post,true))+tick('beam',l.count===0?'Bağımsız kiriş':l.gableOwner?'Direkler arası kiriş':'Kolon üstüne kiriş ekle',l.beam))+
   '<div class="cross">'+fields(field('profile',tie?'Travers profili':'Kiriş profili',l.profile,true),field('w','Kesit eni · mm',l.w),field('h','Kesit yüksekliği · mm',l.h))+'</div>';
   if(!tie){
    const sync=()=>{p.querySelector('.cross').hidden=!el(p,'beam').checked;for(const k of ['x2','y2'])el(p,k).disabled=number(p,'count')===1};
    el(p,'count').oninput=el(p,'beam').onchange=sync;sync();
   }
   $(tie?'#jobTies':'#jobFrames').append(p);return p;
  }
  (G.opt.frameLines||[]).forEach(l=>{const p=add('frame',l);if(l.dwgRef)p.dataset.ref=l.dwgRef;});(G.opt.tieLines||[]).forEach(l=>add('tie',l));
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
   for(const k of ['h12','allAnchored','lock'])spec[k]=el(d,k).checked;
   for(const k in services)if(val(d,k))costs[k]=val(d,k);
   for(const k in supply)spec.supply[k]=val(d,k);
   for(const p of all('[data-line]')){
    const n=k=>PlanOffset.read(k,number(p,k)),t=k=>val(p,k)?.trim(),base={profile:t('profile'),w:n('w'),h:n('h'),z:n('z')};
    if(p.dataset.line==='tie'){if(!t('zone'))throw Error('Travers için bir çatı bölümü seçin.');ties.push({...base,zone:t('zone'),offset:n('offset')});}
    else{
     const count=n('count'),beam=el(p,'beam').checked;
     frames.push({...base,...(p.dataset.ref?{dwgRef:p.dataset.ref}:{}),count,beam,post:t('post'),side:n('side'),x:n('x'),y:n('y'),x2:count===1?n('x'):n('x2'),y2:count===1?n('y'):n('y2'),...(!beam?{profile:'—',w:n('side'),h:n('side')}:{})});
     if(p.originalGable){
      const row=frames.at(-1);PrefabGable.keepLink(p.originalGable,row);
      if(row.gableOwner||row.planFrame)row.z=round(row.z-row.h/10);
     }
    }
   }
   for(const p of all('[data-win][data-dirty]'))changes.push({id:windows[p.dataset.win].id,type:val(p,'type'),w:number(p,'w'),h:number(p,'h'),sill:number(p,'sill'),face:val(p,'face')});
   return {spec,costs,frames,ties,windows:changes,rates:[...rateChanges.values()]};
  }
  function map(){
   const data=read(),plan=structuredClone(b.levels[b.active].plan);
   const err=PrefabGable.placementIssue(data.frames);if(err)throw Error(err);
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
  $('form').onsubmit=e=>{e.preventDefault();try{const data=read();if(!BalconyWall.approveChange(G.opt.frameLines,data.frames))return;apply(data);d.close()}catch(e){error(e.message)}};
  d.onkeydown=e=>e.stopPropagation();d.onclose=()=>d.remove();d.showModal();tab(page);
  if(page===1){const i=windows.findIndex(e=>G.secili?.id===e.id);if(i>=0){const target=$('[data-win="'+i+'"]');target.style.borderColor='#00816b';
    target.querySelector('b').prepend('Seçili · ');
    const first=$('[data-win]');
    if(first!==target)first.before(target);
    el(target,'type').focus({preventScroll:true});
    target.scrollIntoView({block:'nearest'})}}
 }
 return {open,apply,validate,prepare,append,ties,structure,windowMark,plan,model,report,spec,guardPlacement,setGuard};
})();
