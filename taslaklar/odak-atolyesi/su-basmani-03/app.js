'use strict';
const $=id=>document.getElementById(id), D=FoundationData, F=model.f, P=model.frame.postPoints, half=model.frame.side/20, door=FoundationEntrances.doors(model.n,model.s,model.e,model.r).find(d=>d.exterior&&d.id===model.e.find(o=>o.tip_==='kapi'&&o.segId===model.frame.verandaFace).id);
const [tl,tr,br,bl]=D.boundary(F),L=tl.x,W=tr.x-L,wall=F.outline[2].y,post=P[0].y,face=post+half,base=br.y-face,doorX=door.p.x-L;
const initial={on:true,kind:'wrap',endStyle:'long',anchor:'gap',x:W/2,w:320,d:50,n:2,t:40,left:40,right:40,margin:base,h:F.height,g:0,a:P[1].x-L,b:P[2].x-L};
let state={...initial},view='detail',historyStack=[],drag=null,chart=null,before=null;
const fmt=(v,k=2)=>Number(v.toFixed(k)).toLocaleString('tr-TR',{maximumFractionDigits:k}),fx=(v,k=2)=>v.toLocaleString('tr-TR',{minimumFractionDigits:k,maximumFractionDigits:k}),cm=x=>fmt(x)+' cm',volume=x=>fx(x,3)+' m³',sign=x=>(x>0?'+':x===0?'±':'−')+fmt(Math.abs(x)),set=(k,v)=>$(k).textContent=v;
const specs=[['padFields','w','En',10,2400],['padFields','d','Derinlik',10,250],['stairs','n','Rıht sayısı',1,6,'adet'],['stairs','t','Basamak derinliği',10,100],['sides','left','Sola taşma¹',0,150],['sides','right','Sağa taşma¹',0,150],['levelFields','h','Beton üst kotu',1,120],['levelFields','g','Dış zemin kotu',-80,120],['edgeFields','margin','Ön pay · Direk dış yüzünden',0,250],['postFields','a','Sol orta direk',45,W-45],['postFields','b','Sağ orta direk',45,W-45]];
for(const [box,key,name,min,max,unit='cm'] of specs) $(box).insertAdjacentHTML('beforeend','<label>'+name+'<span class="field"><input id="'+key+'" type="number" required aria-label="'+name+'" min="'+min+'" max="'+max+'" step="'+(key==='n'?1:'any')+'">'+unit+'</span></label>');
$('x').required=true;$('x').max=W;
const inputKeys=['x',...specs.map(s=>s[1])],code=v=>JSON.stringify(v);
function push(old){if(code(old)===code(state))return;historyStack.push({...old});if(historyStack.length>60)historyStack.shift()}
function update(change){let old=state;state={...state,...change};push(old);refresh()}
function calc(s){
 const f=D.copy(F); f.height=s.h; f.edgeMargins[2]=face+s.margin-wall;
 const y=D.boundary(f)[2].y,top=tl.y-y,py=post-y,wy=wall-y,posts=[P[0].x-L,s.a,s.b,P[3].x-L],mid=(s.a+s.b)/2,net=s.b-s.a-2*half,axis={gap:mid,door:doorX,center:W/2,left:0,right:W,free:s.x}[s.anchor];
 const rise=s.h-s.g;
 const geom=CornerEntry.layout({width:W,axis,span:s.w,depth:s.d,rise:Math.max(rise,0),top:s.h,risers:s.kind==='flat'?1:s.n,tread:s.t,
  left:s.kind==='wrap'?s.left:0,right:s.kind==='wrap'?s.right:0,endStyle:s.endStyle});
 const {start,end,maxL,maxR}=geom;
 const sections=s.on&&rise>=0?geom.sections:[];
 const bend=!!sections.length&&(maxL>0||maxR>0);
 const fault=[],warn=[];
 if(s.b-s.a<=20)fault.push('Orta direklerin flanşları için açık aralık kalmadı. Direkleri ayırın.');
 if(s.margin<10-half)fault.push('Ön flanş beton sınırının dışına çıktı. Ön payı artırın.');
 else if(s.margin<F.margin)warn.push('Ön pay, projenin '+cm(F.margin)+' genel payından küçük. Özel ölçüyü kontrol edin.');
 if(s.on&&rise<0)fault.push('Dış zemin beton üstünden yüksek. Bu yönde çıkış hesaplanamaz.');
 if(bend&&Math.max(maxL,maxR)>-top+.0001)fault.push('Dönüş yan cepheyi aşıyor. Eni veya taşmayı azaltın.');
 if(s.on&&(start>=s.b-10||end<=s.a+10))(bend?warn:fault).push('Sahanlık, flanşlar arasındaki geçişle kesişmiyor. Giriş yolunu kontrol edin.');
 else if(s.on&&(start>s.a+half+.001||end<s.b-half-.001))warn.push('Sahanlık, direkler arasındaki geçişin tamamını karşılamıyor.');
 if(s.on&&(doorX-door.width/2<s.a+10||doorX+door.width/2>s.b-10))warn.push('K1’in düz izdüşümü tabandaki geçişe sığmıyor. Giriş yolunu inceleyin.');
 if(s.on&&s.g!==0)warn.push('Dış kot değişti. Dolgu ve alt kot belirlenene kadar giriş hacmi beklemede.');
 const solids=D.parts(f);
 if(!fault.length&&s.g===0)solids.push(...CornerEntry.parts(sections,{x:L,y}));
 const mesh=FoundationSolid.build(solids),vol=kind=>mesh.patches.reduce((total,p)=>total+(p.kind===kind?D.area(p.poly)*p.height/1e6:0),0);
 const body=vol('foundation'),landing=vol('foundationLanding'),steps=vol('foundationStep'),valid=!fault.length&&(!s.on||s.g===0);
 return {...s,f,y,top,py,wy,posts,mid,net,axis,rise,...geom,sections,dist:CornerEntry.dimensions(sections,W,-top),bend,reach:sections.length?geom.reach:0,fault,warn,body,landing,steps,valid,total:body+landing+steps};
}
function showDistances(m){
 const host=$('distances'),d=m.dist;
 host.hidden=!d;
 if(!d){host.replaceChildren();return}
 const cell=(tag,text,cls='')=>'<'+tag+' class="'+cls+'">'+text+'</'+tag+'>';
 const fields=[['Ölçüler · cm',''],['Sol boşluk','left'],['Ön boy','front'],['Sağ boşluk','right']];
 const active=['left','right'].filter(k=>d.rows.some(q=>q.rear[k]!==null));
 for(const k of active){
  const side=k==='right'?'Sağ':'Sol';
  fields.push([side+' dönüş',k,'returns'],[side+' arka pay',k,'rear']);
 }
 const parts=[['Sahanlık',d.upper]];
 if(m.count)parts.push(['Alt basamak',d.lower]);
 const render=(q,[title,key,sub])=>{
  if(sub&&q.rear[key]===null)return '—';
  return fmt(sub?q[sub][key]:q[key]);
 };
 const row=(tag,fn)=>'<tr>'+fields.map((f,i)=>cell(tag,fn(f,i),f[2]?'extra':'')).join('')+'</tr>';
 const small=active.map(k=>(k==='right'?'Sağ':'Sol')+' dönüş / arka pay · '+parts.map(([name,q])=>name+' '+(q.rear[k]===null?'—':fmt(q.returns[k])+' / '+cm(q.rear[k]))).join(' · '));
 host.innerHTML='<table aria-label="Beton kenarlarına göre giriş ölçüleri, santimetre"><thead>'+row('th',f=>f[0])+'</thead><tbody>'+parts.map(([name,q])=>row('td',(f,i)=>i?render(q,f):name)).join('')+'</tbody></table>'+small.map(s=>'<small class="narrow">'+s+'</small>').join('');
}
function refresh(sync=true){
 if(sync){for(const k of inputKeys)$(k).value=+state[k].toFixed(3);$('anchor').value=state.anchor;$('endStyle').value=state.endStyle;$('on').checked=state.on}
 let m=calc(state);chart=m;showDistances(m);
 $('undo').disabled=!historyStack.length;$('reset').disabled=code(state)===code(initial);
 for(let b of document.querySelectorAll('[data-view]'))b.setAttribute('aria-pressed',b.dataset.view===view);
 for(let b of document.querySelectorAll('[data-kind]'))b.setAttribute('aria-pressed',b.dataset.kind===m.kind);
 $('align').hidden=$('pad').hidden=!m.on;$('manual').hidden=m.anchor!=='free';$('stairs').hidden=m.kind==='flat'||m.rise<=0;$('t').disabled=!m.count;$('t').closest('label').hidden=!m.count;
 $('sides').hidden=!m.count||m.kind!=='wrap';
 const pad=m.sections[0],outer=m.sections.at(-1);
 $('cornerSettings').hidden=$('sides').hidden||!pad||!(pad.left||pad.right);
 const dims=q=>['Ön '+cm(q.b-q.a),q.leftTurn?'sol dönüş '+cm(q.left):'',q.rightTurn?'sağ dönüş '+cm(q.right):''].filter(Boolean).join(' · ');
 const trace=m.bend?'Sahanlık · '+dims(pad)+(m.count?' / Alt basamak · '+dims(outer):''):'';
 $('turnNote').hidden=!m.bend;set('turnNote',trace);
 set('clearText',m.net>10?'Direk yüzleri arası '+cm(m.net)+' · Flanşlar arası '+cm(m.b-m.a-20):'Direkleri birbirinden uzaklaştırın.');
 set('marginText',cm(m.margin)+' ön pay');set('limits','Beton altı ±0 cm. Duvarın önünden '+cm(-m.wy)+', flanş dışından '+cm(m.margin+half-10)+'. Diğer kenarlar 20 cm. Ana beton '+fmt(W)+' × '+cm(-m.top)+'.');
 set('footprint',(m.bend?'Toplam en '+cm(m.x1-m.x0)+' · Ön derinlik '+cm(m.reach):'Dıştan dışa '+fmt(m.x1-m.x0)+' × '+cm(m.reach))+($('sides').hidden?'':'. ¹ Her ara kademede.'));
 const ok=m.valid;set('mainVol',volume(m.body));set('landVol',ok?volume(m.landing):'Bekliyor');set('stepVol',ok?volume(m.steps):'Bekliyor');set('sumVol',ok?volume(m.total):'—');
 set('qtyNote',ok?'Dolu beton varsayımı · Boşluklar düşülmedi.':'Giriş hacmi toplama alınmadı.');
 let reason=m.fault.length?m.fault.join(' '):m.warn.length?m.warn.join(' '):!m.on?'Giriş önerisi kapalı. Ana beton ve veranda görünür.':m.anchor==='gap'?'Sahanlık geçişin ortasında. K1 ekseni '+(Math.abs(m.mid-doorX)<.001?'aynı hizada.':cm(Math.abs(m.mid-doorX))+(m.mid>doorX?' solda.':' sağda.')):'Geçiş merkezine göre '+(Math.abs(m.axis-m.mid)<.001?'ortada.':cm(Math.abs(m.axis-m.mid))+(m.axis<m.mid?' solda.':' sağda.'));
 set('info',reason);$('info').hidden=!m.fault.length&&!m.warn.length&&m.bend;$('info').className=m.fault.length?'fail':m.warn.length?'warn':'';
 set('cutTitle',m.on?'A–A kesiti':'Ön kenar kesiti');
 set('riseLabel',!m.on?'Ana beton • '+cm(m.h):m.rise<0?'Kotları kontrol edin':m.N?m.N+' rıht × '+(Math.abs(m.rise/m.N*100-Math.round(m.rise/m.N*100))>1e-6?'≈ ':'')+cm(m.rise/m.N)+' · '+m.count+' ara basamak':'Eş kot · Basamak yok');
 set('shortDims',(view==='iso'&&m.bend?(m.maxL>m.maxR?'Sol ön köşe · ':'Sağ ön köşe · '):'')+'Ön pay '+cm(m.margin)+(m.on?' · Giriş derinliği '+cm(m.reach):''));set('hint',view==='detail'?'Orta direkleri veya sahanlığı sürükleyin.':view==='all'?'Giriş detayını açmak için verandaya tıklayın.':(m.bend?(m.maxL>m.maxR?'Sol ön köşe':'Sağ ön köşe'):'Ön cephe')+' · Şematik 3B görünüm');
 $('printBtn').disabled=!!m.fault.length;
 if(view==='detail'){
  const snap=drag?.snap;
  const note=snap?(snap.level?'Basamak':'Sahanlık')+(snap.side==='left'?' sol':' sağ')+' köşeye hizalı · Alt ile serbest':m.bend?'Dönüşte köşe dolgusu da çizilir.':'';
  if(note){set('hint',note);set('shortDims',note)}
 }
 set('printNote','Tasarım taslağı · Tüm ölçüler cm · Beton altı ±0 · Dış kot '+sign(m.g)+' · Ön pay '+fmt(m.margin)+' · '+(m.on?(trace||'Sahanlık '+fmt(m.w)+' × '+fmt(m.d))+' · '+$('anchor').selectedOptions[0].text+' · '+reason:'Sahanlık önerisi kapalı.')+' Direkler arası '+cm(m.net)+' · Flanşlar arası '+cm(m.b-m.a-20)+'.'+' Ölçekli imalat paftası değildir.');
 paint(m)
}
const teal='#006956',steel='#435f70',blue='#205e9a',warm='#9f5723',ink='#183443',paper='#f8fbfc',muted='#567583';
const rect=(x,y,w,h,fill,c='none',t=1,attrs='')=>'<rect x="'+x+'" y="'+y+'" width="'+Math.max(0,w)+'" height="'+Math.max(0,h)+'" fill="'+fill+'" stroke="'+c+'" stroke-width="'+t+'" '+attrs+'/>';
const ln=(x,y,a,b,c,t=1,d='')=>'<path d="M'+x+' '+y+'L'+a+' '+b+'" fill="none" stroke="'+c+'" stroke-width="'+t+'" '+(d?'stroke-dasharray="'+d+'"':'')+'/>';
const path=(pts,c,b='none',t=1)=>'<polygon points="'+pts.map(v=>v.join(',')).join(' ')+'" fill="'+c+'" stroke="'+b+'" stroke-width="'+t+'" stroke-linejoin="round"/>';
const txt=(x,y,s,c=ink,size=12,weight=600,anchor='middle',bg='none',a=0)=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" dominant-baseline="central" fill="'+c+'" font-size="'+size+'" font-weight="'+weight+'" stroke="'+bg+'" stroke-width="4" stroke-linejoin="round" paint-order="stroke" transform="rotate('+a+' '+x+' '+y+')">'+s+'</text>';
const act=(key,label,svg)=>'<g data-act="'+key+'" role="button" tabindex="0" aria-label="'+label+'"><title>'+label+'</title>'+svg+'</g>';
function measure(x,b,y,label,fs,c=muted,under=false){
 let d=Math.min(4,fs*.27);return ln(x,y,b,y,c,.85)+[x,b].map(a=>ln(a,y-5,a,y+5,c,.8)+ln(a-d,y+d,a+d,y-d,c,1.5)).join('')+txt((x+b)/2,y+(under?1:-1)*fs*.85,label,c,fs,620,'middle',paper);
}
function defs(){return '<defs><pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><path d="M0 0V7" stroke="#5690c0" stroke-width="1.4" opacity=".45"/></pattern></defs>'}
function frontMeasures(m,y,fs,tone){
 const {lower:q,shoulders}=m.dist,outer=m.sections.at(-1);
 const tick=x=>ln(x,y-4,x,y+4,tone)+ln(x-3,y+3,x+3,y-3,tone,1.4);
 let s='<g class="dimension" data-dim="front">';
 for(const [a,b,c] of [[0,outer.a,teal],[outer.a,outer.b,tone],[outer.b,W,teal]]){
  if(b-a<.001)continue;
  const label=cm(b-a),small=b-a<(label.length*.53+.55)*fs;
  s+=ln(a,y,b,y,c,.95);
  const x=Math.min(W-2.2*fs,Math.max((a+b)/2,2.2*fs));
  s+=txt(x,y+(small?-.9:.96)*fs,label,c,fs,650,'middle',paper);
 }
 for(const x of new Set([0,outer.a,outer.b,W])){
  const begin=(x===0||x===W)&&x!==outer.a&&x!==outer.b?3:m.reach+3;
  s+=ln(x,begin,x,y-5,'#8daaba',.7,'3 3')+tick(x)
 }
 for(const k of ['left','right']){
  const v=shoulders[k];
  if(v<.01||!m.count||outer[k+'Turn'])continue;
  const a=k==='left'?q.left:W-q.right-v,b=a+v,cy=m.d/2;
  if(m.d<fs*1.5)continue;
  const label=fmt(v);
  if(v>(label.length*.58+.6)*fs){
   s+=ln(a+1,cy,b-1,cy,tone,1.15)+ln(a+1,cy-4,a+1,cy+4,tone)+ln(b-1,cy-4,b-1,cy+4,tone)+txt((a+b)/2,cy,label,tone,fs,700,'middle','#e1edfb');
  }else if(m.d>(label.length*.6+.4)*fs&&v>fs*1.15)s+=txt((a+b)/2,cy,label,tone,fs,650,'middle','#e1edfb',-90);
 }
 return s+'</g>';
}
function sideMeasures(m,k,fs,tone,all,top){
 const {upper,lower}=m.dist,sign=k==='right'?1:-1,base=sign===1?W:0;
 const len=k==='right'?m.maxR:m.maxL;
 if(!len)return '';
 let s='<g class="dimension" data-dim="'+k+'">'+ln(base,0,base,-len,teal,1.7);
 const band=(q,x,width,bg)=>{
  const run=q.returns[k],rem=q.rear[k],cy=-run,back=all?m.top:Math.max(m.top,top+fs*1.1);
  if(rem===null||width<fs*1.25)return '';
  let t='';
  if(run>(cm(run).length*.54+1)*fs)t+=txt(x,cy/2,cm(run),tone,fs,670,'middle',bg,-90);
  if(rem<=0)return t;
  const clipped=back>m.top+.01,label=(clipped?'Arkaya ':'')+cm(rem);
  t+=ln(x,cy-2,x,back,teal,.9,'4 2')+ln(x-5,cy,x+5,cy,teal,1.2);
  if(clipped)t+=path([[x,back],[x-3.7,back+8],[x+3.7,back+8]],teal);
  else t+=ln(x-5,back,x+5,back,teal,1.2);
  const freeTo=Math.min(cy,-len);
  if(freeTo-back>(label.length*.52+1.35)*fs)t+=txt(x,(freeTo+back+6)/2,label,teal,fs,630,'middle',paper,-90);
  return t;
 };
 s+=band(upper,base+sign*m.d/2,m.d,'#d7eaf9');
 if(m.count&&lower.returns[k]!==upper.returns[k])s+=band(lower,base+sign*(m.reach-m.t/2),m.t,'#e1edfb');
 return s+'</g>';
}
function plan(m,all,mobile){
 const pad=m.sections[0],outer=m.sections.at(-1),side=Math.max(m.maxL,m.maxR);
 const fs=all?18:mobile?21:13;
 // Fit both possible turns in advance so the pointer and drawing stay aligned during a drag.
 const reserve=m.on?m.reach:0,possible=m.w/2+(m.kind==='wrap'?m.count*Math.max(m.left,m.right):0);
 const y0=all?m.top-54:Math.min(m.wy-(mobile?55:65),m.on?-Math.min(-m.top,Math.max(side,possible))-fs*11.9:0);
 const Y=m.reach+(m.on?(mobile?110:all?79:73):40);
 const left=all?-reserve-68:-reserve-(mobile?15:26),right=W+reserve+(mobile?28:46);
 const rectBody=rect(0,m.top,W,-m.top,'#e4f1ef',teal,2.3);
 let s=defs()+rectBody+rect(20,m.top+20,W-40,m.wy-m.top-20,'#f5f8f9')+rect(m.posts[0],m.wy,m.posts[3]-m.posts[0],m.py-m.wy,'#f7efde');
 let nodes=Object.fromEntries(model.n.map(p=>[p.id,p]));
 for(let wall of model.s){
  const a=nodes[wall.n1],b=nodes[wall.n2],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy),t=wall.k;
  s+='<g transform="translate('+(a.x-L)+' '+(a.y-m.y)+') rotate('+Math.atan2(dy,dx)*180/Math.PI+')">'+rect(-t/2,-t/2,len+t,t,wall.dis?'#567281':'#849ba6');
  for(let op of model.e.filter(o=>o.segId===wall.id)){
   let x=op.t*len;s+=rect(x,-t/2-.2,op.en,t+.4,op.tip_==='kapi'?'#fff':'#e4f2ff');
   if(op.tip_==='pencere')s+=ln(x,0,x+op.en,0,'#427298',2)+ln(x,-5,x+op.en,-5,steel,1)+ln(x,5,x+op.en,5,steel,1);
  }s+='</g>'
 }
 if(all){for(let room of model.r)s+=txt(room.lx-L,room.ly-m.y,room.tip==='banyo'?'Banyo':room.ad,muted,fs,500);
  s+=measure(0,W,m.top-18,cm(W),fs)+ln(left+30,m.top,left+30,0,muted)+txt(left+17,m.top/2,cm(-m.top),muted,fs,600,'middle',paper,-90)}
 const leftD=doorX-door.width/2,rightD=doorX+door.width/2;
 s+=act('door','K1 kapısına hizala',rect(leftD,m.wy-10,door.width,10,'#fff8e8')+ln(leftD,m.wy-5,rightD,m.wy-5,warm,3)+txt(doorX,m.wy-26,'K1 · '+cm(door.width),warm,fs,650,'middle',paper)+rect(leftD,m.wy-38,door.width,45,'transparent'));
 const a=m.posts[0],b=m.posts[3],l=m.a,r=m.b,py=m.py;
 s+=act('veranda','Veranda geçişine hizala',rect(a+5,m.wy+2,b-a-10,py-m.wy-4,'transparent')+txt(mobile?W*.25:W*.29,m.wy+61,'Veranda',ink,fs+2,670)+(!all&&!mobile?txt(W*.29,m.wy+82,'Balkon duvarı  ·  '+cm(model.balcony[0].h),warm,fs-1,500):''));
 s+=ln(a,m.wy,a,py,'#c08344',9)+ln(b,m.wy,b,py,'#c08344',9)+ln(a,py,l,py,'#c08344',9)+ln(r,py,b,py,'#c08344',9);
 if(!all){
  s+=ln(doorX,m.wy+2,doorX,m.wy+31,warm,1.3,'4 3');
  if(m.net>30)s+=act('gap','Direklerin arasına ortala',measure(l+half,r-half,py-28,fmt(m.net)+(mobile?' net':' cm net'),fs,teal)+rect(l,py-53,r-l,40,'transparent'));
  if(!m.bend||!m.maxR){
   s+=act('margin','Ön beton payını düzenle',ln(W-5,py+half,W+28,py+half,muted,.85)+ln(W,0,W+28,0,muted,.85)+ln(W+19,py+half,W+19,0,muted)+txt(W+22,(py+half)/2,cm(m.margin),teal,fs,650,'middle',paper,-90)+rect(W+2,py,45,-py,'transparent'));
  }
  if(!mobile&&m.cutX>118&&m.margin>33)s+=txt(10,-22,'Ön beton kenarı',teal,fs,600,'start','#e4f1ef');
 }
 if(m.on&&m.sections.length){
  let tone=m.fault.length?'#b13e2d':blue;
  let z='';
  for(const q of m.sections.slice().reverse()){
   z+=path(q.poly,q===pad?'#bcd8f1':'#e1edfb',tone,1.6);
   if(q===pad)z+=path(q.poly,'url(#hatch)');
  }
  s+=act('drag','Sahanlığı kaydır veya konum gir',z)+ln(0,0,W,0,teal,1.7);
  if(m.bend)for(const k of ['left','right'])s+=sideMeasures(m,k,fs,tone,all,y0);
  s+=frontMeasures(m,m.reach+(mobile?33:23),fs,tone);
  if(!all){
   const front=m.end-m.start,mid=m.cutX;
   let name=m.bend?'Ön '+cm(front):m.w>205?'Sahanlık  ·  '+fmt(m.w)+' × '+fmt(m.d):fmt(m.w)+' × '+fmt(m.d);
   if(m.d>fs*1.5&&front>Math.max(5.5,name.length*.54)*fs)s+=txt(mid,m.d/2,name,ink,fs+1,680,'middle','#dcebf8');
   if(m.count&&m.t>fs*1.5&&front>7*fs)s+=txt(mid,m.reach-m.t/2,'Basamak  '+sign(outer.z),tone,fs-1,650,'middle','#e1edfb');
   if(m.reach>26&&!mobile)s+=ln(m.x1+15,0,m.x1+15,m.reach,tone,.85)+ln(m.x1+9,0,m.x1+20,0,tone)+ln(m.x1+9,m.reach,m.x1+20,m.reach,tone)+txt(m.x1+27,m.reach/2,cm(m.reach),tone,fs,650,'middle',paper,-90);
   let ay=m.wy+36,by=m.reach+(mobile?84:56);
   s+=ln(m.cutX,ay+fs,m.cutX,py-2.4*fs-28,tone,1,'8 4 2 4')+ln(m.cutX,py-23,m.cutX,0,tone,1,'8 4 2 4')+ln(m.cutX,m.reach,m.cutX,m.reach+17,tone,1,'8 4 2 4')+[ay,by].map(y=>'<circle cx="'+m.cutX+'" cy="'+y+'" r="'+(fs*.85)+'" fill="'+tone+'"/>'+txt(m.cutX,y,'A','white',fs*.94,650)).join('');
   if(m.end-m.start>Math.max(145,fs*8+52)&&m.reach>=30&&(!mobile||m.end-m.start>255)){let xx=m.start+22;s+=ln(xx,m.reach-6,xx,10,tone,1.7)+path([[xx-5,17],[xx,6],[xx+5,17]],tone)}
  }
 } else if(!m.on&&!all)s+=measure(0,W,17,cm(W),fs,teal,true);
 m.posts.forEach((x,i)=>{
  let active=i===1||i===2,tone=active?teal:steel;
  let mark=rect(x-10,py-10,20,20,'#fdfefe',tone,1.4)+rect(x-5,py-5,10,10,tone);
  if(!all&&m.margin>=18){mark+=txt(x,py+(mobile?29:25),'D'+(i+1),tone,fs-1,650,'middle','#e4f1ef');if(active)mark+='<circle cx="'+x+'" cy="'+py+'" r="17" fill="transparent" stroke="'+teal+'" stroke-width="1.1" stroke-dasharray="2.5 3"/>'}
  s+=active?act(i===1?'postA':'postB','D'+(i+1)+' direğini taşı',mark):mark;
 });
 return {s,box:[left,y0,right-left,Y-y0]};
}

function iso(m){
 const mirror=m.bend&&m.maxL>m.maxR,local=x=>mirror?W-x:x;
 const p=(x,y,z)=>[(mirror?-1:1)*(.91*local(x)-y*.57),.30*local(x)+.47*y-z*.91],border='#445f6b',A=m.posts[0],B=m.posts[3],Y=m.py,H=m.h,G=m.g;
 let s='';
 function solid(x,y,X,T,z,Z,c,side,front,line=border){
  if(mirror)[x,X]=[X,x];
  const a=p(x,y,Z),b=p(X,y,Z),d=p(x,T,Z),e=p(X,T,Z);
  s+=path([d,e,p(X,T,z),p(x,T,z)],front,line,.95)+path([b,e,p(X,T,z),p(X,y,z)],side,line,.95)+path([a,b,e,d],c,line,.95);
 }
 const back=Math.min(m.wy-64,m.bend?-Math.max(m.maxL,m.maxR)-25:0);
 const cells=CornerEntry.cells(m.sections,G);
 function tier(q){
  const {y,Y,z}=q,x=mirror?q.X:q.x,X=mirror?q.x:q.X;
  const side=mirror?q.left:q.right,far=mirror?q.right:q.left;
  const a=p(x,y,z),b=p(X,y,z),c=p(X,Y,z),d=p(x,Y,z),stroke=m.fault.length?'#aa3d20':'#255884';
  const line=(a,b)=>ln(a[0],a[1],b[0],b[1],stroke,1.1);
  const fill=q.i?'#c6ddf4':'#96c7f2';
  s+=path([a,b,c,d],fill,fill,.7);
  if(q.front<z)s+=path([d,c,p(X,Y,q.front),p(x,Y,q.front)],'#719dc2',stroke,.9);
  if(side<z)s+=path([b,c,p(X,Y,side),p(X,y,side)],'#548bba',stroke,.9);
  if(far!==z)s+=line(a,d);
  if(q.back!==z)s+=line(a,b);
  if(q.front!==z)s+=line(d,c);
  if(side!==z)s+=line(b,c);
 }
 const byDepth=(a,b)=>a.y-b.y+(mirror?b.X-a.X:a.x-b.x);
 cells.sort(byDepth);
 for(const q of cells)if(q.y<0&&(mirror?q.x>=W:q.X<=0))tier(q);
 solid(0,back,W,0,0,H,'#deece9','#6b878b','#92abae');
 for(const [x1,x2] of [[A-5,doorX-door.width/2],[doorX+door.width/2,B+5]])solid(x1,m.wy-10,x2,m.wy,H,H+14,'#6b8292','#425b68','#556f7c');
 const tag=p(doorX,m.wy-8,H+9);
 s+=txt(tag[0],tag[1],'K1',warm,14,650,'middle',paper);
 const bal=model.balcony[0].h;
 solid(A-5,m.wy,A+5,Y,H,H+bal,'#f7dfb7','#d6a86d','#bb8648');
 solid(B-5,m.wy,B+5,Y,H,H+bal,'#f7dfb7','#d6a86d','#bb8648');
 for(let [x,x2] of [[A,m.a],[m.b,B]])solid(x+5,Y-5,x2-5,Y+5,H,H+bal,'#f6d2a5','#bd8d4b','#e4bf89');
 for(let x of m.posts){
  solid(x-10,Y-10,x+10,Y+10,H,H+.5,'#b2c5c7','#5c7279','#688689');
  solid(x-5,Y-5,x+5,Y+5,H+.5,H+model.frame.postTopCm,'#ebf6f3','#476975','#71909a');
 }
 for(const cell of cells)if(cell.y>=0||(mirror?cell.X<=0:cell.x>=W))tier(cell);
 const q=p(m.mid,Y,H+173);
 s+=txt(q[0],q[1],m.net>0?cm(m.net):'Çakışma',teal,15,700,'middle',paper);
 const bounds=[p(0,back,0),p(W,back,0),p(0,0,0),p(W,0,0),...m.posts.map(x=>p(x,Y,H+model.frame.postTopCm+15)),...m.sections.flatMap(q=>q.poly.flatMap(([x,y])=>[p(x,y,q.z),p(x,y,G)]))];
 const xs=bounds.map(v=>v[0]),ys=bounds.map(v=>v[1]),left=Math.min(...xs)-24,top=Math.min(...ys)-22;
 let box=[left,top,Math.max(...xs)-left+24,Math.max(...ys)-top+22];
 return {s,box}
}
function cut(m){
 const box=$('section'),width=Math.max(330,box.clientWidth),height=box.clientHeight||135,small=width<480,
 h=m.h,ground=m.g,low=Math.min(0,ground),high=Math.max(h,ground),x0=small?44:66,xMax=width-(small?40:56),f=small?11:12;
 const len=m.reach,ratio=Math.min((height-61)/(high-low||1),(xMax-x0)/(len+Math.max(70,m.margin+12))),X=x=>xMax-12+(x-len)*ratio,Y=z=>height-24-(z-low)*ratio,edge=X(0),t=Y(h),b=Y(0),yG=Y(ground);
 let s='<defs><pattern id="con" width="15" height="12" patternUnits="userSpaceOnUse"><path d="M3 2l2 3h-4zM10 9h1" fill="none" stroke="#7d9e9b" stroke-width=".7"/></pattern></defs>';
 s+=ln(6,b,width-10,b,'#76939b',.8,'5 4')+rect(x0,t,edge-x0,b-t,'#dfede9',teal,1.2)+rect(x0,t,edge-x0,b-t,'url(#con)');
 if(m.on&&m.rise>0){
  for(let i=m.sections.length-1;i>=0;i--){let q=m.sections[i],Z=Y(q.z);s+=rect(edge,Z,q.d*ratio,yG-Z,i?'#dceafd':'#bbd9f1',blue,1.4)}
  if(m.d*ratio>45)s+=measure(edge,X(m.d),t-12,cm(m.d),f,blue);
  if(m.count&&m.t*ratio>37)s+=measure(X(m.reach-m.t),X(m.reach),Y(m.sections.at(-1).z)-12,cm(m.t),f,blue)
 }
 const align=m.on?m.reach:0;
 s+=ln(m.rise<0?edge:X(align),yG,width-5,yG,steel,1.3);
 if(edge-x0>90)s+=txt(x0+10,t-14,'Beton üstü '+sign(h),teal,f,650,'start',paper);
 else s+=txt(x0,t-15,sign(h),teal,f,650,'middle',paper);
 s+=txt(x0-2,height-10,'Beton altı ±0',muted,f,520,'start',paper)+txt(width-7,height-10,'Dış kot '+sign(ground),ink,f,600,'end',paper);
 if(m.on&&m.N>0&&m.rise>0)s+=ln(X(align)+8,t,X(align)+8,yG,blue)+ln(X(align)+4,t,X(align)+12,t,blue)+ln(X(align)+4,yG,X(align)+12,yG,blue)+txt(X(align)+19,(t+yG)/2,cm(m.rise),blue,f,650,'middle',paper,-90);
 if(!m.on)s+=txt((x0+edge)/2,t+(b-t)/2,'Ana beton',teal,f,650,'middle','#dfede9');
 if(m.on&&m.rise===0)s+=ln(edge,t,X(align),t,blue,3)+txt((edge+X(align))/2,t-12,cm(m.d)+' · Eş kot',blue,f,650,'middle',paper);
 box.setAttribute('viewBox',[0,0,width,height].join(' '));box.innerHTML=s;
}
function paint(m){
 let canvas=$('drawing'),mobile=$('canvas').clientWidth<=510,plot=view==='iso'?iso(m):plan(m,view==='all',mobile);
 canvas.setAttribute('viewBox',drag?.frame||plot.box.join(' '));canvas.innerHTML=plot.s;cut(m);
}
function pick(key){
 if(key==='veranda'&&view==='all'){view='detail';refresh();return}
 if(key==='veranda'||key==='door'||key==='gap'){update({on:true,anchor:key==='door'?'door':'gap'});return}
 if(key==='margin'){$('concrete').open=true;$('margin').focus();return}
 if(key==='drag'){update({x:chart.axis,anchor:'free'});$('x').select();return}
 $('posts').open=true;$(key==='postA'?'a':'b').focus()
}
const canvas=$('drawing');
function point(e){return new DOMPoint(e.clientX,e.clientY).matrixTransform(drag?.matrix??canvas.getScreenCTM().inverse()).x}
canvas.addEventListener('pointerdown',e=>{
 const k=e.target.closest('[data-act]')?.dataset.act;
 if(!k||e.button!==0||drag)return;
 if(view==='all'){view='detail';refresh();return}
 if(!['postA','postB','drag'].includes(k)){pick(k);return}
 drag={k,frame:canvas.getAttribute('viewBox'),last:point(e),matrix:canvas.getScreenCTM().inverse(),s:{...state},axis:chart.axis,id:e.pointerId,moved:false};canvas.setPointerCapture(e.pointerId);e.preventDefault()
});
canvas.addEventListener('pointermove',e=>{
 if(!drag||drag.id!==e.pointerId)return;
 const dx=point(e)-drag.last;if(Math.abs(dx)<1&&!drag.moved)return;drag.moved=true;
 const clamp=(v,a,b)=>Math.min(b,Math.max(a,+v.toFixed(2)));
 if(drag.k==='drag'){
  const x=clamp(drag.axis+dx,0,W),wrap=state.kind==='wrap';
  drag.snap=e.altKey?null:CornerEntry.snapAxis(x,W,state.w,chart.count,wrap?state.left:0,wrap?state.right:0,Math.min(2.5,3*drag.matrix.a));
  state.x=drag.snap?.axis??x;state.anchor='free'
 }
 else if(drag.k==='postA')state.a=clamp(drag.s.a+dx,45,state.b-21);
 else state.b=clamp(drag.s.b+dx,state.a+21,W-45);
 refresh();
});
function finish(e){
 if(!drag||drag.id!==e.pointerId)return;
 let d=drag;drag=null;
 if(e.type==='pointercancel'){state=d.s;refresh();return}
 if(!d.moved)pick(d.k);else{push(d.s);refresh()}
}
for(let ev of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(ev,finish);
canvas.addEventListener('keydown',e=>{const k=e.target.closest('[data-act]')?.dataset.act;if(k&&['Enter',' '].includes(e.key)){e.preventDefault();if(view==='all'){view='detail';refresh()}else pick(k)}});
for(let key of inputKeys){
 const input=$(key);
 input.addEventListener('focus',()=>before={...state});
 input.addEventListener('input',()=>{
  if(!input.checkValidity()){$('info').hidden=false;set('info','Geçersiz değer. Çizim son geçerli ölçüyü gösteriyor.');$('info').className='fail';$('printBtn').disabled=true;return}
  state[key]=input.valueAsNumber;refresh(false)
 });
 input.addEventListener('blur',()=>{if(before)push(before);before=null;refresh()});
 input.addEventListener('keydown',e=>{if(e.key==='Escape'&&before){state={...before};input.blur()}else if(e.key==='Enter'){input.blur()}});
}
for(let b of document.querySelectorAll('[data-view]'))b.onclick=()=>{view=b.dataset.view;refresh()};
for(let b of document.querySelectorAll('[data-kind]'))b.onclick=()=>update({kind:b.dataset.kind});
$('on').onchange=()=>update({on:$('on').checked});
$('endStyle').onchange=()=>update({endStyle:$('endStyle').value});
$('anchor').onchange=()=>update({anchor:$('anchor').value,x:chart.axis});
$('undo').onclick=()=>{if(historyStack.length){state=historyStack.pop();refresh()}};
$('reset').onclick=()=>{view='detail';update(initial)};
$('guideBtn').onclick=()=>$('guide').showModal();
$('closeGuide').onclick=()=>$('guide').close();
$('printGuide').onclick=()=>window.print();
$('printBtn').onclick=()=>window.print();
let printedGuide=false;
window.addEventListener('beforeprint',()=>{printedGuide=$('guide').open;if(printedGuide){$('guide').close();document.body.classList.add('printplan')}else paint(chart)});
window.addEventListener('afterprint',()=>{if(printedGuide){document.body.classList.remove('printplan');$('guide').showModal();printedGuide=false}paint(chart)});
new ResizeObserver(()=>paint(chart)).observe($('canvas'));
window.addEventListener('resize',()=>paint(chart));
refresh();
