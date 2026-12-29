/* Plan Studio | active floor, all measurements in cm. */
window.ProjectTools=(()=>{
'use strict';
const by=id=>document.getElementById(id),id=()=>crypto.randomUUID(),fmt=n=>+n.toFixed(3),esc=v=>String(v??'').replace(/[&"<>]/g,x=>({'&':'&amp;','"':'&quot;','<':'&lt;','>':'&gt;'}[x])),
name=r=>r.ozelAd||r.ad||'Mahal',geom=r=>odaIcGeometri(r)?.poly||[],inside=(p,P)=>ptInPolygon(p.x,p.y,P);
const rect=(x,y,w,d,a=0)=>{
 const r=a*Math.PI/180,l=(Math.abs(w*Math.cos(r))+Math.abs(d*Math.sin(r)))/2,h=(Math.abs(w*Math.sin(r))+Math.abs(d*Math.cos(r)))/2;
 return {l:x-l,t:y-h,r:x+l,b:y+h}
};
const hit=(u,v,g=0)=>u.l<v.r+g-.001&&u.r>v.l-g+.001&&u.t<v.b+g-.001&&u.b>v.t-g+.001;
const bounds=p=>({l:Math.min(...p.map(q=>q.x)),t:Math.min(...p.map(q=>q.y)),r:Math.max(...p.map(q=>q.x)),b:Math.max(...p.map(q=>q.y))});
const box=f=>rect(f.x,f.y,f.w,f.d,f.angle),corners=b=>[{x:b.l,y:b.t},{x:b.r,y:b.t},{x:b.r,y:b.b},{x:b.l,y:b.b}];
const kinds={kitchen:'Tezgâh, evye ve ocak',bath:'Duş, klozet ve lavabo',wet:'Duş ve lavabo',wc:'Alaturka WC ve lavabo',wc2:'Klozet ve lavabo'};
const dims={wc:PlanLibraryCore.items.wc.sizes[0],prefWallWC:[36,54],prefPedestal:[45,39],shower:[90,90],squat:[60,50],hob:[60,50],sink:[46,46]};
const suggest=r=>/mutfak/i.test(name(r))?'kitchen':/banyo|duş/i.test(name(r))?'bath':/wc|tuvalet/i.test(name(r))?(isPref()?'wc2':'wc'):'';
const unit=[[1,0],[0,1],[-1,0],[0,-1]];
function walls(){
 return G.segs.map(s=>{
  const a=getNode(s.n1),b=getNode(s.n2),dx=b.x-a.x,dy=b.y-a.y,L=Math.hypot(dx,dy),ux=dx/L,uy=dy/L,k=s.k/2;
  const at=(v,d=0)=>({x:a.x+ux*v-uy*d,y:a.y+uy*v+ux*d});
  const cuts=G.elemanlar.filter(e=>e.segId===s.id).map(e=>{
   const t=e.t*L,w=e.en,side=e.yan===-1?-1:1,door=e.tip_==='kapi',hinge=at(t+(e.mentese==='b'?w:0)),u=at(t),v=at(t+w);
   return {u,v,door,vas:!door&&(e.penTip==='vasistas'||e.catalogId==='v'),seg:s.id,handle:e.mentese==='b'?u:v,exterior:s.dis||e.kapiTip==='dis',sliding:e.kapiTip==='surme',hinge,w,tip:at(t+(e.mentese==='b'?w:0),side*w),gap:bounds([at(t,k+16),at(t,-k-16),at(t+w,k+16),at(t+w,-k-16)]),sweep:bounds([u,v,at(t,side*w),at(t+w,side*w)])}
  });
  return {a,b,s,L,k,cuts,body:bounds([at(0,k),at(0,-k),at(L,k),at(L,-k)])};
 })
}
function env(){
 const list=walls(),cuts=list.flatMap(w=>w.cuts),fixed=[...(G.fixtures||[]).map(box),...(G.counters||[]).flatMap(c=>c.runs.map(r=>rect(r.x,r.y,r.length,60,r.angle)))];
 return {list,fixed,doors:cuts.filter(c=>c.door),windows:cuts.filter(c=>!c.door)}
}
function swing(b,c){
 if(hit(b,c.gap,1))return true;
 if(c.sliding||!hit(b,c.sweep,6))return false;
 const x=Math.max(b.l,Math.min(b.r,c.hinge.x)),y=Math.max(b.t,Math.min(b.b,c.hinge.y));
 return Math.hypot(x-c.hinge.x,y-c.hinge.y)<c.w+6;
}
function options(P,E,kind,length,side,settings={}){
 const kitchen=kind==='kitchen',[w,d]=kitchen?[length,60]:dims[kind],B=bounds(P),ans=[],seen=new Set();
 for(const {a,b,s,k,body} of E.list){
  if(s.tip==='veranda'||!hit(B,body,1))continue;
  const hor=Math.abs(a.y-b.y)<.001;
  if(!hor&&Math.abs(a.x-b.x)>.001)continue;
  for(const angle of hor?[0,180]:[90,270]){
   if(side!=null&&side!==''&&+side!==angle)continue;
   const [ux,uy]=unit[angle/90],nx=-uy,ny=ux;
   const lo=(hor?B.l:B.t)+w/2,hi=(hor?B.r:B.b)-w/2;
   const steps=[];
   if((kind==='wc'||kind==='prefWallWC')&&s.dis)for(const c of E.windows.filter(c=>c.seg===s.id&&c.vas)){
    const mid=hor?(c.u.x+c.v.x)/2:(c.u.y+c.v.y)/2;
    if(mid>=lo&&mid<=hi)steps.push(mid);
   }
   if(kitchen&&settings.center!==''&&Number(settings.center)>=0&&lo+Number(settings.center)<=hi)steps.push(lo+Number(settings.center));
    for(let z=lo;z<=hi+.001;z+=5)steps.push(z);
   for(const z of steps){
    const x=hor?z:a.x+nx*(k+d/2),y=hor?a.y+ny*(k+d/2):z;
    if(z<Math.min(hor?a.x:a.y,hor?b.x:b.y)-.01||z>Math.max(hor?a.x:a.y,hor?b.x:b.y)+.01)continue;
    const key=[x,y,angle].join();if(seen.has(key))continue;seen.add(key);
    const f={kind,x,y,w,d,angle},r=box(f);
    if(!corners(r).every(p=>inside({x:p.x*.9999+x*.0001,y:p.y*.9999+y*.0001},P))||E.list.some(w=>hit(w.body,r))||E.fixed.some(o=>hit(o,r,1))||E.doors.some(c=>swing(r,c)))continue;
    const back=E.list.filter(t=>t.s.tip!=='veranda'&&(hor?Math.abs(t.a.y-a.y)+Math.abs(t.b.y-a.y):Math.abs(t.a.x-a.x)+Math.abs(t.b.x-a.x))<.01&&t.k<=k&&k-t.k<=2);
    if([-.48,0,.48].some(j=>!back.some(o=>z+w*j>=Math.min(hor?o.a.x:o.a.y,hor?o.b.x:o.b.y)&&z+w*j<=Math.max(hor?o.a.x:o.a.y,hor?o.b.x:o.b.y))))continue;
    const front=rect(x+nx*(d/2+18),y+ny*(d/2+18),Math.min(38,w),36,angle);
    if(E.list.some(o=>hit(o.body,front))||E.fixed.some(o=>hit(o,front)))continue;
    let score=Math.min(z-lo,hi-z)*(kind==='shower'?1:.1)+E.windows.filter(t=>hit(t.gap,r)).length*(kind==='shower'?300:12);
    if((kind==='wc'||kind==='prefWallWC')){
     const h=BathPorts.wall(f,'back');
     if(h?.s.dis)score-=BathPorts.vas(h.cut)?2000-Math.abs(h.delta)*5:500;
    }
    if(kitchen){
     const place=(kind,offset)=>({kind,x:x+ux*offset,y:y+uy*offset,w:dims[kind][0],d:dims[kind][1],angle});
     for(const sign of [1,-1]){
      const hob=place('hob',sign*(w/2-46)),sink=place('sink',-sign*(w/2-42));
      if(E.windows.some(c=>hit(c.gap,box(hob))))continue;
      const near=G.rooms.filter(r=>['bath','wc','wc2'].includes(suggest(r))).map(r=>Math.hypot(r.cx-sink.x,r.cy-sink.y));
      const bias=settings.center!=null&&settings.center!==''?2*Math.abs(z-lo-Number(settings.center)):0;
      ans.push({score:score+bias+.09*Math.min(800,...near)-w*1.5,f,r,front,items:[sink,hob]})
     }
    }else ans.push({score,f,r,front,items:[f]})
   }
  }
 }
 return ans.sort((a,b)=>a.score-b.score)
}
function plan(r,type,settings={},E=env()){
 const P=geom(r),result={fixtures:[],counters:[],room:name(r),type};
 if(!P.length)return {...result,error:'Kapalı mahal bulunamadı.'};
 const kitchen=type==='kitchen',existing=(G.fixtures||[]).filter(f=>inside(f,P)&&Object.hasOwn(dims,f.kind));
 if(existing.length||(G.counters||[]).some(c=>c.runs.some(q=>inside(q,P))))return {...result,error:'Mevcut yerleşim korundu.'};
 const lists=kitchen?[(settings.length?[+settings.length]:[250,220,190,160]).filter(l=>l>=160&&l<=900).flatMap(l=>options(P,E,type,l,settings.side,settings)).sort((a,b)=>a.score-b.score)]:
 ({bath:['shower',isPref()?'wc':'prefWallWC','prefPedestal'],wet:['shower','prefPedestal'],wc:['squat','prefPedestal'],wc2:[isPref()?'wc':'prefWallWC','prefPedestal']}[type]||[]).map((k,i)=>options(P,E,k,0,i?null:settings.side));
 if(type==='bath')lists.unshift(lists.splice(1,1)[0]);
 function fit(i,used,g){
  if(i===lists.length)return used;
  for(const q of lists[i].slice(0,160)){
   if(used.some(o=>hit(o.r,q.r,g)||hit(o.r,q.front)||hit(o.front,q.r)))continue;
   const a=fit(i+1,[...used,q],g);if(a)return a;
  }
 }
 const selected=lists.length&&(fit(0,[],12)||fit(0,[],5)||fit(0,[],1));
 if(!selected)return {...result,error:'Uygun yer bulunamadı. Yönü veya ürünleri değiştirin.'};
 for(const q of selected){
  if(kitchen){
   const {x,y,angle,w:length}=q.f;
   if(settings.flip){
    const [sink,hob]=q.items,t={x:hob.x,y:hob.y};
    const moved={...hob,x:sink.x,y:sink.y};
    if(E.windows.some(c=>hit(c.gap,box(moved))))return {...result,error:'Ocak pencere önüne geliyor.'};
    Object.assign(sink,t);Object.assign(hob,moved);
   }
   result.counters.push({id:'counter-'+id(),points:corners(q.r),runs:[{x,y,angle,length}]})
  }
  for(const f of q.items)result.fixtures.push({...f,...(f.kind==='shower'?{bathPort:{nearCorner:true},bathFinish:{model:'corner',metal:'chrome',wood:'oak'}}:{}),id:'fixture-'+id(),locked:false,mirror:false})
 }
 return result;
}
function preview(choices){
 const E=env(),all=[];
 for(const c of choices){
  const r=G.rooms[c.index];if(!r||!c.type)continue;
  const p=plan(r,c.type,c,E);all.push(p);
  E.fixed.push(...p.fixtures.map(box),...p.counters.map(t=>bounds(t.points)))
 }
 return all;
}
function apply(all){
 if(!all.some(p=>p.fixtures.length))throw Error('Eklenecek ürün bulunamadı.');
 return Studio.edit(()=>{for(const p of all){(G.fixtures??=[]).push(...p.fixtures);(G.counters??=[]).push(...p.counters)}},{preserveLayout:true})
}

const types={L:'Aydınlatma',A:'Anahtar',P:'Priz',C:'Cihaz noktası',D:'Dağıtım panosu',T:'TV / veri'};
function checkPower(p){
 const valid=x=>typeof x==='string'&&/^[\w-]{1,80}$/.test(x),ids=new Set();
 if(!p||!Array.isArray(p.points)||p.points.length>600||!Array.isArray(p.links)||p.links.length>900)throw Error('Elektrik planı okunamadı.');
 for(const q of p.points){
  if(!q||!valid(q.id)||ids.has(q.id)||typeof q.kind!=='string'||!Object.hasOwn(types,q.kind)||![q.x,q.y].every(v=>Number.isFinite(v)&&Math.abs(v)<=1e7))throw Error('Elektrik noktası geçersiz.');
  ids.add(q.id)
 }
 for(const a of p.links)if(!Array.isArray(a)||a.length!==2||!a.every(x=>ids.has(x))||a[0]===a[1])throw Error('Elektrik bağlantısı geçersiz.');
 return true;
}
function lights(p,holes=[]){
 const b0=bounds(G.nodes),D=Math.max(b0.r-b0.l+100,b0.b-b0.t+100)/62*2.3+12;
 const free=(v,P)=>inside(v,P)&&!holes.some(h=>hit(rect(v.x,v.y,D,D),{l:h.x,t:h.y,r:h.x+h.w,b:h.y+h.h}))&&!G.segs.some(s=>hit(rect(v.x,v.y,D,D),bounds([getNode(s.n1),getNode(s.n2)])));
 for(const r of G.rooms){
  const P=geom(r);if(!P.length||/veranda|balkon|teras/i.test(name(r))||p.points.some(q=>q.kind==='L'&&inside(q,P)))continue;
  const b=bounds(P),x=(b.l+b.r)/2,y=(b.t+b.b)/2,places=[{x,y}];
  for(let i=1;i<10;i++)for(let j=1;j<10;j++)places.push({x:b.l+i*(b.r-b.l)/10,y:b.t+j*(b.b-b.t)/10});
  const v=places.sort((u,v)=>Math.hypot(u.x-x,u.y-y)-Math.hypot(v.x-x,v.y-y)).find(q=>free(q,P));
  if(v&&p.points.length<600)p.points.push({id:id(),kind:'L',x:fmt(v.x),y:fmt(v.y)})
 }
 return p
}
// Draft diagram for dry living and sleeping rooms only. No circuits or protection inferred.
function dry(p,holes=[]){
 lights(p,holes);
 const E=env(),b=bounds(G.nodes),radius=Math.max(b.r-b.l+100,b.b-b.t+100)/62*1.13;
 const taken=v=>p.points.some(t=>Math.hypot(t.x-v.x,t.y-v.y)<radius*2+7)||E.fixed.some(o=>hit(o,rect(v.x,v.y,2*radius,2*radius)));
 for(const r of G.rooms){
  if(!['salon','yatak'].includes(r.tip)||suggest(r))continue;
  const P=geom(r),lamp=p.points.find(v=>v.kind==='L'&&inside(v,P));if(!lamp)continue;
  const candidates=[],sides=odaIcGeometri(r).kenar;
  const doors=E.doors.filter(c=>sides.some(t=>t.e.seg?.id===c.seg)),interior=doors.filter(c=>!c.exterior&&!c.sliding);
  const entries=interior.length?interior:doors;
  for(const t of sides){
   const e=t.e;if(!e.seg||e.seg.tip==='veranda')continue;
   for(let j=30;j<e.L-24;j+=10){
    const q={x:fmt(e.ox+j*e.ux+e.nx*(radius+4)),y:fmt(e.oy+j*e.uy+e.ny*(radius+4))},m=rect(q.x,q.y,radius*2+4,radius*2+4);
    if(taken(q)||!corners(m).every(v=>inside(v,P))||E.doors.some(c=>swing(m,c))||E.windows.some(c=>hit(m,c.gap,15))||E.list.some(t=>hit(t.body,m))||holes.some(h=>hit(m,{l:h.x,t:h.y,r:h.x+h.w,b:h.y+h.h})))continue;
    const dist=Math.min(1e5,...E.doors.flatMap(c=>[c.u,c.v].map(v=>Math.hypot(v.x-q.x,v.y-q.y))));
    const reach=Math.min(1e5,...entries.map(c=>Math.hypot(q.x-c.handle.x,q.y-c.handle.y)));
    candidates.push({q,dist,reach})
   }
  }
  candidates.sort((t,u)=>t.reach-u.reach);
  for(const kind of ['A','P']){
   if(p.points.length>=600||p.points.some(q=>q.kind===kind&&inside(q,P)))continue;
   const pick=(kind==='P'?candidates.slice().sort((a,b)=>b.dist-a.dist):candidates).find(t=>!taken(t.q)&&(kind!=='A'||t.reach<125));
   if(!pick)continue;
   const q={...pick.q,kind,id:id()};p.points.push(q);
   if(kind==='A'&&p.links.length<900)p.links.push([q.id,lamp.id])
  }
 }
 return p;
}
function power(p){checkPower(p);return Studio.edit(()=>{G.electricPlan=structuredClone(p)},{preserveLayout:true})}
const empty=()=>({points:[],links:[]});
const labels={wc:'Ayaklı klozet',prefWallWC:'WC',prefPedestal:'Lav.',shower:'Duş',squat:'WC',sink:'Evye',hob:'Ocak'};
const line=(a,b,color,width,dash='')=>'<line x1="'+a.x+'" y1="'+a.y+'" x2="'+b.x+'" y2="'+b.y+'" stroke="'+color+'" stroke-width="'+width+'" stroke-dasharray="'+dash+'"/>';
const tx=(x,y,t,size,color='#254552')=>'<text x="'+x+'" y="'+y+'" fill="'+color+'" font-weight="600" font-size="'+size+'" text-anchor="middle" paint-order="stroke" stroke="#fff" stroke-width="3">'+esc(t)+'</text>';
function svg(p,extra=[],selected,holes=[]){
 const nodes=G.nodes.length?G.nodes:[{x:0,y:0},{x:600,y:600}],b=bounds([...nodes,...(p?.points||[])]),W=b.r-b.l+100,H=b.b-b.t+100,S=Math.max(W,H)/62;
 let html='<svg xmlns="http://www.w3.org/2000/svg" font-family="Segoe UI,Arial,sans-serif" viewBox="'+[b.l-50,b.t-50,W,H].join(' ')+'">';
 for(const r of G.rooms){
  const P=geom(r);if(!P.length)continue;
  html+='<polygon fill="'+(suggest(r)?'#e4f2f1':'#f5f6f3')+'" points="'+P.map(q=>[q.x,q.y].join()).join(' ')+'"/>';
 }
 for(const h of holes.filter(h=>h.stair||h.kit))html+='<rect x="'+h.x+'" y="'+h.y+'" width="'+h.w+'" height="'+h.h+'" fill="#dbe1e6" stroke="#657785" stroke-dasharray="7 6"/>'+tx(h.x+h.w/2,h.y+h.h/2,'Boşluk',S);
 for(const w of walls()){
  html+=line(w.a,w.b,'#344e59',w.s.k,w.s.tip==='veranda'?'9 7':'');
  for(const c of w.cuts)html+=line(c.u,c.v,c.door?'#fff':'#89bfcd',w.s.k+.6)+(c.sliding?line(c.u,c.v,'#619aa9',3):c.door?line(c.hinge,c.tip,'#a67a57',2.4):'');
 }
 const objs=[...(G.counters||[]),...extra.flatMap(q=>q.counters),...(G.fixtures||[]),...extra.flatMap(q=>q.fixtures)];
 for(const f of objs){
  const r=f.points||corners(box(f));
  html+='<polygon points="'+r.map(q=>[q.x,q.y].join()).join(' ')+'" fill="'+(f.points?'#e7d5b9':'#fff')+'" stroke="#658183" stroke-width="1.8"/>';
  if(labels[f.kind])html+=tx(f.x,f.y+4,labels[f.kind],Math.min(12,S));
 }
 for(const r of G.rooms){
  const P=geom(r);if(!P.length)continue;
  const b=bounds(P),center={x:r.cx,y:r.cy},q=p?.points.find(v=>v.kind==='L'&&inside(v,P));
  const size=Math.min(S,(b.r-b.l)*1.48/name(r).length),anchor=q||center;
  const v=[2.45,-2.1,3.6,-3.5,4.8,-4.8,6,-6,0].map(z=>({x:anchor.x,y:anchor.y+S*z})).find(t=>{
   const area=rect(t.x,t.y-size*.3,name(r).length*size*.56,size*1.15);
   return corners(area).every(k=>inside(k,P))&&!objs.some(f=>hit(area,f.points?bounds(f.points):box(f)))&&!(p?.points||[]).some(v=>hit(area,rect(v.x,v.y,S*2.5,S*2.5)))&&!G.segs.some(s=>hit(area,bounds([getNode(s.n1),getNode(s.n2)]),s.k/2))
  });
  if(v)html+=tx(v.x,v.y,name(r),size,'#557077')
 }
 if(p){
  for(const [a,b] of p.links)html+=line(p.points.find(v=>v.id===a),p.points.find(v=>v.id===b),'#bc6815',2.5,'7 4');
  const total={};
  for(const q of p.points){
   const col=q.id===selected?'#ba4b19':q.kind==='L'?'#026c66':'#244980';
   html+='<g data-point="'+q.id+'" style="cursor:move"><circle cx="'+q.x+'" cy="'+q.y+'" r="'+S*1.13+'" fill="'+col+'"/><text x="'+q.x+'" y="'+(q.y+S*.32)+'" fill="white" text-anchor="middle" font-weight="700" font-size="'+S*.94+'">'+q.kind+(total[q.kind]=(total[q.kind]||0)+1)+'</text></g>';
  }
 }
 return html+'</svg>';
}
const warning='Ön yerleşim. Kesikli çizgi yalnızca bağlantı ilişkisini gösterir. Kablo güzergâhı, kesit, koruma, ıslak hacim uygunluğu ve uygulama için yetkili elektrik projesi gerekir.';
function legend(p){return Object.entries(types).map(([k,v])=>[k,v,p.points.filter(q=>q.kind===k).length]).filter(r=>r[2]).map(([k,v,n])=>'<span><b>'+k+'</b> '+v+' · '+n+'</span>').join('')}
function sheet(p,title,holes=[]){
 checkPower(p);
 return '<!doctype html><html lang="tr"><meta charset="utf-8"><title>'+esc(title)+'</title><style>@page{size:A3 landscape;margin:0}*{box-sizing:border-box}body{margin:0;color:#183b48;font:16px Segoe UI,Arial}article{padding:10mm;height:100vh;display:flex;flex-direction:column;break-after:page}article:last-child{break-after:auto}h2{margin:0 0 3mm;padding-bottom:4mm;border-bottom:2px solid #126864}svg{width:100%;flex:1;min-height:0}span{margin-right:20px}b{color:teal}footer{margin-top:3mm;border-top:1px solid #86a5aa;padding-top:3mm}button{float:right;padding:8px 15px}@media print{article{height:296mm}button{display:none}}</style><article><h2><button onclick="window.print()">Yazdır / PDF</button>'+esc(title)+' · Elektrik ön yerleşimi</h2>'+svg(p,[],null,holes)+'<div>'+legend(p)+'</div><footer>'+warning+'</footer></article></html>'
}
function axes(text,special=false,offset=null){
 const lines=text.trim().split(/\r?\n/).map((l,i)=>{
  const a=l.trim().replace(/,/g,'.').split(/[\s;]+/),[x,y,u,v]=a.slice(0,4).map(Number),k={'iç':6,'dış':10,veranda:10}[a[4]]||+a[4];
  if(a.length!==5||![x,y,u,v].every(z=>Number.isFinite(z)&&Math.abs(z)<=1e6)||![6,10,15].includes(k)||Math.hypot(x-u,y-v)<1)throw Error((i+1)+'. satırda duvar ölçüsü veya kalınlığı hatalı.');
  if(offset)return [x+offset.left,y+offset.top,u+offset.left,v+offset.top,k,a[4]==='veranda'?'veranda':undefined];
  return [x,y,u,v,k,a[4]==='veranda'?'veranda':undefined]
 });
 if(lines.length>400)throw Error('Bir defada en fazla 400 duvar girin.');
 if(special&&G.segs.length)throw Error('Özel aks aktarımı boş katta yapılır.');
 const ok=Studio.edit(()=>{
  for(const [x,y,u,v,k,t] of lines)addSeg(addNode(x,y,true),addNode(u,v,true),k,t,true);
  detectRooms();
  if(special&&isPref()){
   const bays=new Set(AutoBay.detect(G).flatMap(b=>b.segs));
   if(G.segs.some(s=>{const a=getNode(s.n1),b=getNode(s.n2);return Math.abs(a.x-b.x)>.001&&Math.abs(a.y-b.y)>.001&&!bays.has(s.id)}))throw Error('Eğik duvar yalnız tanınan cumba içinde eklenebilir.');
  }
 },{geometry:true,preserveLayout:special});
 if(ok){Studio.fit();if(special)Studio.toast('Özel akslar eklendi. Aks sapmaları ile pano birleşimlerini kontrol edin.')}
 return ok
}
const runs=()=>pfAnaliz().runs.filter(r=>r.owner.tip!=='veranda');
function panels(run,text){
 const a=text.trim().replace(/,/g,'.').split(/[\s;+]+/).map(Number),start=run.s0||0,len=run.L-start-(run.s1||0);
 if(!a.length||a.length>500||a.some(w=>!Number.isFinite(w)||w<1)||Math.abs(a.reduce((x,y)=>x+y,0)-len)>.001)throw Error('Toplam yerleşim eni '+fmt(len)+' cm olmalı.');
 let c=start;
 for(const w of a.slice(0,-1)){
  c+=w;
  for(const it of run.items)for(const e of G.elemanlar.filter(e=>e.segId===it.seg.id)){
   const mid=it.off+(it.rev?it.L-e.t*it.L-e.en/2:e.t*it.L+e.en/2);
   if(Math.abs(c-mid)<e.en/2-.001)throw Error('Birleşim, açıklığın içinden geçiyor. '+fmt(c-start)+' cm konumunu değiştirin.')
  }
 }
 return Studio.edit(()=>{run.owner.pnlCfg={dizi:a,explicit:true}},{preserveLayout:true})
}

const dlg=document.createElement('dialog');dlg.id='pt368';
const opts=(o,v)=>Object.entries(o).map(([k,t])=>'<option value="'+esc(k)+'" '+(String(v)===k?'selected':'')+'>'+esc(t)+'</option>').join('');
const tabs={place:'Mutfak ve banyo',power:'Elektrik',axes:'Duvar aksları',panels:'Pano dizisi'};
function holes(){
 const b=G.building;if(!b)return [];
 return [b.active-1,b.active].flatMap(i=>{
  const m=b.spans[i];if(!m)return [];
  const box=m.box||BuildingCore.bounds(i+1===b.active?Studio.state():b.levels[i+1].plan);
  return box?m.holes.filter(h=>i<b.active||h.stair||h.kit).map(h=>({...h,x:h.x+box.x,y:h.y+box.y})):[];
 });
}
function open(tab='place'){
 const title=Studio.state().projectName+' · '+(G.building?.levels[G.building.active]?.name||'Zemin kat');
 dlg.innerHTML='<header><div><b>Proje araçları</b><small>'+esc(title)+'</small></div><button id="ptClose">Kapat ×</button></header><nav>'+Object.entries(tabs).map(([k,t])=>'<button data-tab="'+k+'" class="'+(tab===k?'go':'')+'">'+t+'</button>').join('')+'</nav><main><div id="ptPic"></div><section id="ptData"></section></main><footer><span id="ptMsg"></span><button id="ptOk" class="go">Uygula</button></footer>';
 const data=by('ptData'),pic=by('ptPic'),msg=by('ptMsg'),ok=by('ptOk'),H=holes();
 const warn=t=>{msg.textContent=t},guard=f=>()=>{try{if(f()===false)throw Error(by('toast')?.textContent||'İşlem yapılamadı.');dlg.close()}catch(e){warn(e.message)}};
 by('ptClose').onclick=()=>dlg.close();dlg.querySelectorAll('[data-tab]').forEach(t=>t.onclick=()=>{if(t.dataset.tab!==tab&&(!dlg.dirty||confirm('Uygulanmayan değişiklikler bırakılsın mı?')))open(t.dataset.tab)});
 dlg.dirty=false;dlg.oninput=()=>dlg.dirty=true;pic.innerHTML=svg(null,[],null,H);
 if(tab==='place'){
  data.innerHTML='<h3>Mahallere ürün yerleştir</h3><p>İlk ürünün dayanacağı duvarı seçebilirsiniz. Planda ürünleri sonradan taşıyabilir, döndürebilir veya silebilirsiniz.</p>'+G.rooms.map((r,i)=>'<div class="ptRoom"><b>'+esc(name(r))+'</b><select aria-label="Ürün grubu">'+opts({'':'Ekleme',...kinds},suggest(r))+'</select><div><select aria-label="Duvar">'+opts({'':'Otomatik yön',0:'Üst duvar',90:'Sağ duvar',180:'Alt duvar',270:'Sol duvar'},'')+'</select><input aria-label="Tezgâh boyu" type="number" placeholder="Boy (cm)" min="160" max="900"></div><div><input type="number" placeholder="Uç payı (cm)" title="Tezgâhın başlangıcı, duvarın sol veya üst ucundan"><select aria-label="Evye ve ocak"><option value="">Evye otomatik</option><option value="1">Yer değiştir</option></select></div><small></small></div>').join('')+
  '<p>Giderler için uyguladıktan sonra zemin katta Su basmanı → Su tesisatı bölümünü açın. Üst katta düşey bağlantıları ayrıca kontrol edin.</p>';
  let plans=[];
  function update(){
   plans=[];const rows=[...data.querySelectorAll('.ptRoom')];
   const choices=rows.map((row,index)=>{
    const [type,side,length,center,flip]=row.querySelectorAll('select,input');side.parentNode.hidden=!type.value;center.parentNode.hidden=length.hidden=type.value!=='kitchen';row.querySelector('small').textContent='';
    return {index,type:type.value,side:side.value,length:length.value,center:center.value,flip:!!flip.value}
   });
   plans=preview(choices);
   let j=0;
   choices.forEach(c=>{if(!c.type)return;const a=plans[j++];rows[c.index].querySelector('small').textContent=a.error||[a.counters.length?fmt(a.counters[0].runs[0].length)+' cm tezgâh':'',...a.fixtures.map(f=>labels[f.kind]),...a.fixtures.filter(BathPorts.wc).map(f=>BathPorts.issue(f)||'Vasistas aksında')].filter(Boolean).join(' · ')});
   pic.innerHTML=svg(null,plans,null,H);const count=plans.filter(a=>!a.error).length;
   warn(count+' mahal eklenecek. Kapı açılışını ve geçişleri kontrol edin.');ok.disabled=!count;
  }
  data.onchange=update;update();ok.onclick=guard(()=>apply(plans))
 }else if(tab==='power'){
  const p=structuredClone(G.electricPlan||empty());
  data.innerHTML='<h3>Elektrik ön yerleşimi</h3><p>Türü seçip plana dokunun. Noktayı sürükleyin veya oda kenarından mesafe girin. Bağlantı için iki noktaya sırayla dokunun.</p><select id="ptKind">'+opts({pick:'Seç / taşı',...types,link:'Bağlantı ekle / kaldır'},'pick')+'</select><button id="ptLights">Boş odalara ışık öner</button> <button id="ptDry">Salon ve yatak odasına örnek ekle</button><small>Kapalı kuru odalarda birer anahtar ve priz önerir. Noktaları projeye göre düzenleyin.</small><div id="ptXY"><label>Soldan (cm)<input type="number" id="ptX"></label><label>Üstten (cm)<input type="number" id="ptY"></label></div><button id="ptRemove">Seçili noktayı kaldır</button><div id="ptLegend"></div><p>'+warning+'</p><button id="ptPrint">Yazdır / PDF</button> <button id="ptDownload">Planı indir</button>';
  ok.before(by('ptPrint'),by('ptDownload'));
  const k=by('ptKind'),X=by('ptX'),Y=by('ptY');let selected,drag;
  function paint(){
   pic.innerHTML=svg(p,[],selected,H);
   by('ptLegend').innerHTML=legend(p);const q=p.points.find(v=>v.id===selected);
   const insideRoom=q&&G.rooms.map(geom).find(loop=>loop.length>2&&inside(q,loop));
   const walls=insideRoom||G.nodes;
   for(const [k,n,label] of [['x',X,'Soldan'],['y',Y,'Üstten']]){
    n.parentElement.firstChild.data=label+(insideRoom?' · oda':' · plan')+' (cm)';
    n.dataset.face=PlanOffset.from(k,walls);n.step='any';n.value=q?PlanOffset.show(k,q[k],walls):''
   }X.disabled=Y.disabled=by('ptRemove').disabled=!q;
   warn(p.points.length+' nokta · '+p.links.length+' bağlantı'+(q?' · '+types[q.kind]+' seçili':'')+' · Kaydetmek için Uygula')
  }
  function pos(e){const v=new DOMPoint(e.clientX,e.clientY).matrixTransform(pic.firstChild.getScreenCTM().inverse());return {x:fmt(v.x),y:fmt(v.y)}}
  k.onchange=()=>{selected=null;paint()};
  pic.onpointerdown=e=>{
   const hit=e.target.closest('[data-point]')?.dataset.point;
   if(k.value==='link'){
    if(!hit)return;
    if(!selected||hit===selected)selected=hit;
    else{
     const i=p.links.findIndex(a=>a.includes(hit)&&a.includes(selected));
     if(i>=0)p.links.splice(i,1);else if(p.links.length<900)p.links.push([selected,hit]);selected=null;dlg.dirty=true
    }
   }else if(hit){selected=hit;drag=p.points.find(q=>q.id===hit);pic.setPointerCapture(e.pointerId)}
   else if(Object.hasOwn(types,k.value)&&p.points.length<600){
    selected=id();p.points.push({id:selected,kind:k.value,...pos(e)});dlg.dirty=true
   }else selected=null;
   paint()
  };
  pic.onpointermove=e=>{if(drag&&e.buttons){Object.assign(drag,pos(e));dlg.dirty=true;paint()}};
  pic.onpointerup=pic.onpointercancel=()=>drag=null;
  X.onchange=Y.onchange=()=>{if(selected&&X.value&&Y.value){Object.assign(p.points.find(q=>q.id===selected),{x:+X.value+Number(X.dataset.face),y:+Y.value+Number(Y.dataset.face)});paint()}};
  by('ptDry').onclick=()=>{dry(p,H);dlg.dirty=true;paint()};
  by('ptLights').onclick=()=>{lights(p,H);dlg.dirty=true;paint()};
  by('ptRemove').onclick=()=>{p.points=p.points.filter(q=>q.id!==selected);p.links=p.links.filter(a=>!a.includes(selected));selected=null;dlg.dirty=true;paint()};
  function file(){return URL.createObjectURL(new Blob([sheet(p,title,H)],{type:'text/html;charset=utf-8'}))}
  by('ptPrint').onclick=()=>{const url=file(),win=window.open(url);if(win)win.onload=()=>win.print();else warn('Yazdırma penceresi açılmadı. Planı indirip yazdırabilirsiniz.');setTimeout(()=>URL.revokeObjectURL(url),60000)};
  by('ptDownload').onclick=()=>{const a=document.createElement('a');a.href=file();a.download=title+' - Elektrik.html';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)};
  paint();ok.onclick=guard(()=>power(p));
 }else if(tab==='axes'){
  const offset={left:PlanOffset.from('x'),top:PlanOffset.from('y')};
  const lengths=p=>[fmt(p.x-offset.left),fmt(p.y-offset.top)];
  data.innerHTML='<h3>Duvar ekle</h3><p>Katın en sol ve en üst duvar aksından ölçün. Boş katta ilk köşeyi sıfır alın. Ölçüler cm.</p>'+
   ['Başlangıç','Bitiş'].map((title,i)=>'<strong>'+title+'</strong><div style="display:flex;gap:10px">'+['Soldan','Üstten'].map((label,j)=>'<label style="flex:1;min-width:0">'+label+'<input id="ptEnd'+i+j+'" inputmode="decimal" aria-label="'+title+' '+label+'" value="0"></label>').join('')+'</div>').join('')+
   '<label>Kalınlık<select id="ptThick"><option value="10">10 cm</option><option value="6">6 cm</option><option value="15">15 cm</option><option value="veranda">Veranda</option></select></label><button id="ptAppend">Listeye ekle</button>'+
   '<h3>Yeni duvarlar</h3><p>Her satırda başlangıç ve bitiş için soldan, üstten ölçüler ve en sonda kalınlık bulunur.</p><textarea id="ptLines" rows="4" placeholder="0 0 502 0 10"></textarea><button id="ptExample">Örnek dikdörtgen doldur</button>'+
   '<p><label><input type="checkbox" id="ptSpecial" style="width:auto"> Özel aks ve cumba aktarımı</label><small>Yalnız boş katta kullanın. Standart modül dışı ölçüler korunur. Aks sapmaları, birleşimler ve özel boylar imalat öncesi teyit gerektirir.</small></p>'+
   '<details><summary>Mevcut akslar</summary><textarea readonly rows="7">'+walls().map(w=>[...lengths(w.a),...lengths(w.b),w.s.tip==='veranda'?'veranda':w.s.k].join(' ')).join('\n')+'</textarea></details>';
  const fields=['00','01','10','11'].map(s=>by('ptEnd'+s));
  const row=()=>{
   const values=fields.map(n=>n.value.trim().replace(',','.'));
   if(values.some(t=>!t||!Number.isFinite(Number(t))))throw Error('Başlangıç ve bitiş ölçülerini doldurun.');
   return values.concat(by('ptThick').value).join(' ')
  };
  let pending=false;
  fields.forEach(n=>n.oninput=()=>pending=true);
  by('ptAppend').onclick=()=>{
   try{
    const v=row(),n=by('ptLines');
    if(Math.hypot(fields[0].value.replace(',','.')-fields[2].value.replace(',','.'),fields[1].value.replace(',','.')-fields[3].value.replace(',','.'))<1)throw Error('En az 1 cm uzunluk girin.');
    n.value=(n.value.trim()+'\n'+v).trim();
    fields[0].value=fields[2].value;fields[1].value=fields[3].value;pending=false;dlg.dirty=true;
    warn('Duvar listeye eklendi. Yeni duvar bu uçtan başlar.')
   }catch(e){warn(e.message)}
  };
  by('ptExample').onclick=()=>{pending=false;dlg.dirty=true;by('ptLines').value='0 0 502 0 10\n502 0 502 376,5 10\n502 376,5 0 376,5 10\n0 376,5 0 0 10';
  };
  warn('Akslar etkin kata eklenir. Kapı ve pencereyi planda yerleştirin.');ok.onclick=guard(()=>axes(by('ptLines').value+(pending?'\n'+row():''),by('ptSpecial').checked,offset))
 }else{
  const items=runs();ok.disabled=!items.length;
  data.innerHTML='<h3>Pano yerleşim enleri</h3><p>Hattı seçin. Her pano enini cm olarak boşlukla ayırın. Standart tam 125,50 ve yarım 62,75 cm.</p><select id="ptRun">'+items.map((r,i)=>'<option value="'+i+'">Hat '+(i+1)+' · '+fmt(r.L-(r.s0||0)-(r.s1||0))+' cm</option>').join('')+'</select><textarea id="ptWidths" rows="4"></textarea><p>Yerleşim eni atölye net kesimi yerine geçmez. Özel boyları imalat kontrolünde doğrulayın.</p>';
  const update=()=>{const r=items[by('ptRun').value];if(!r)return;
   by('ptWidths').value=r.slots.map(t=>fmt(t.b-t.a)).join(' ');
   pic.innerHTML=svg(null).replace('</svg>',r.items.map(it=>line(getNode(it.seg.n1),getNode(it.seg.n2),'#dd7615',10)).join('')+'</svg>');
   warn('Hat uzunluğu '+fmt(r.L)+' cm · Uç payları '+fmt(r.s0||0)+' ve '+fmt(r.s1||0)+' cm')};
  by('ptRun').onchange=update;update();ok.onclick=guard(()=>panels(items[by('ptRun').value],by('ptWidths').value));
 }
 if(!dlg.open)dlg.showModal()
}
function mount(){
 if(!dlg.isConnected)document.body.append(dlg);
 const parent=by('atNavigation');if(!parent||by('ptLaunch'))return;
 const group=document.createElement('div');group.id='ptLaunch';
 for(const [k,t] of [['place','Mutfak ve banyo'],['power','Elektrik planı'],['axes','Duvar ve pano']]){
  const btn=document.createElement('button');btn.textContent=t;btn.onclick=()=>open(k);group.append(btn)
 }
 const ref=parent.querySelector('[data-at=foundation]');if(ref)ref.before(group);else parent.append(group)
}
window.addEventListener('load',mount);mount();
return {open,plan,preview,apply,suggest,lights,dry,empty,power,checkPower,svg,sheet,axes,panels,runs,holes,env,swing,box,hit}
})();
