/* Folded steel U stair. Only the reviewed 4 + 8 + 3 pattern fits this template.
   Plan and mesh use cm. Fabrication inputs, local rail axes and reports use mm.
   A kit stores choices per floor opening, never a second copy of the floor plan. */
(function(root){
'use strict'
const W=182.25, EXIT=183.25, RISE=302
function fit(h,rise){
 if(Math.abs(rise-RISE)>.001)return 'Bu tip 302 cm bitmiş kat farkı içindir. Mevcut kot farkına göre yeniden çizilmeli.'
 if(h.w<W||h.h<EXIT)return 'Boşluk en az 182,25 × 183,25 cm olmalı. Merdiven küçültülmedi.'
 return ''
}
function pattern(turn){
 // Four corner treads per half about the shared central upright.
 const [a,b,c]=turn||[108.25-91.125*Math.tan(Math.PI/8),17.125,91.125-108.25*Math.tan(Math.PI/8)]
 const step=(n,t,p)=>({n,t,p,z:(215+187*(n-1))/10})
 const half=[
  [[0,a],[0,108.25],[86.125,108.25],[86.125,103.25]],
  [[0,a],[86.125,103.25],[86.125,98.25],[0,b]],
  [[0,b],[86.125,98.25],[89.125,98.25],[c,0],[0,0]],
  [[c,0],[89.125,98.25],[91.125,98.25],[91.125,0]]
 ]
 return [
  ...Array.from({length:4},(_,i)=>step(i+1,0,rect(4,183.25-i*25,82.125,25))),
  ...half.map((p,i)=>step(5+i,i+1,p)),
  ...half.slice().reverse().map((p,i)=>step(9+i,4-i,p.map(([x,y])=>[W-x,y]))),
  ...Array.from({length:3},(_,i)=>step(i+13,0,rect(96.125,108.25+25*i,82.125,25)))
 ]
}
const rect=(x,y,w,d)=>[[x,y],[x+w,y],[x+w,y+d],[x,y+d]]
const empty=(s=0)=>({type:'U483',s,lines:[]})
function requireValue(ok){if(!ok)throw Error('Merdiven yönü, ölçüsü veya hat verisi geçersiz.')}
function system(kit,editor=false){
 requireValue(kit?.type==='U483'&&[0,1].includes(kit.s)&&Array.isArray(kit.lines)&&kit.lines.length<=25)
 if(kit.turn!==undefined)requireValue(Array.isArray(kit.turn)&&kit.turn.length===3&&kit.turn.every((v,i)=>Number.isFinite(v)&&v>=[48,1,15][i]&&v<=[95,45,75][i]))
 const D={steps:pattern(kit.turn)}
 const cv=editor?document.querySelector('canvas'):null,ctx=cv?.getContext('2d'),$=q=>document.querySelector(q)
 let side=kit.s,slab=false,axes=true,selected=0,yaw=-.63,tilt=.57,zoom=1,dx=0,dy=0,faces=[],markers=[],hits,size=1,renderPending=false
 let part='Gövde'


const rgb=h=>[h>>16,(h>>8)&255,h&255],sq=(x,y,a,b)=>[[x,y],[x+a,y],[x+a,y+b],[x,y+b]]
const colors=[0x79605a,0xd5c4aa,0xddcdb1,0xd5c4aa,0xddcdb1]
function add(points,c,id=0,tone=1){faces.push({points,part,c:rgb(c).map(a=>Math.max(0,Math.min(255,Math.round(a*tone)))),id})}
function prism(p,z,h,c,id=0){
 add(p.map(([x,y])=>[x,y,z]),c,id,.66)
 let s=p.reduce((v,[x,y],i)=>{const [a,b]=p[(i+1)%p.length];return v+x*b-y*a},0)>0?1:-1
 for(let i=0;i<p.length;i++){
  const [x,y]=p[i],[a,b]=p[(i+1)%p.length],d=Math.hypot(a-x,b-y)||1
  add([[x,y,z],[x,y,z+h],[a,b,z+h],[a,b,z]],c,id,.78+s*((x-a)*.09-(b-y)*.13)/d)
 }
 add(p.map(([x,y])=>[x,y,z+h]),c,id)
}
function box(x,y,z,w,l,h,c,id=0){prism(sq(x,y,w,l),z,h,c,id)}
function stair(which,X,Y,far){
 const flip=x=>X+(which?182.25-x:x),Q=p=>p.map(([x,y])=>[flip(x),Y+y])
 const steel=0x514d4c
 function beam(x,n,w){
  const p=n.map(([y,z])=>[flip(x),Y+y,z]),q=n.map(([y,z])=>[flip(x+w),Y+y,z])
  add(p,steel);add(q,steel,0,.95)
  p.forEach((v,i)=>{let j=(i+1)%p.length;add([v,p[j],q[j],q[i]],steel,0,.79)})
 }
 for(const x of [0,86.125]){
  beam(x,[[213.041796,17.915736],[108.25,96.3],[103.458204,89.893855],[208.25,11.509592]],4)
  beam(x,[[208.25,0],[208.25,13],[200.25,19],[200.25,0]],4)
 }
 for(const x of [92.125,178.25]){
  beam(x,[[103.458204,242.315736],[183.25,302],[188.041796,295.593855],[108.25,235.909592]],4)
  beam(x,[[108.25,227.2],[108.25,237],[116.25,243],[116.25,227.2]],4)
 }
 const post=(x,y,w,l,z,h,c)=>prism(Q(sq(x,y,w,l)),z,h,c)
 if(!scope().some(o=>o.enabled&&inner(o)))post(88.125,100.25,6,6,0,246,steel)
 if(!scope().some(o=>o.enabled&&inner(o)))post(86.125,98.25,10,10,92.3,142,steel)
 for(const t of D.steps){
  const c=selected===t.n?0xeab51c:colors[t.t],th=t.t?1.1:.2
  const poly=t.t?t.p:t.p.map(([x,y])=>[x+(x<50||x>94&&x<140?.0625:-.0625),y])
  prism(Q(poly),t.z-th,th,c,t.n)
  if(!t.t){
   const first=t.n<5, edge=first?208.25-(t.n-1)*25:108.25+(t.n-13)*25
   post(first?4.0625:96.1875,edge-(first?.2:0),82,.2,t.z-18.7,18.7,c)
   post(first?4.0625:96.1875,edge-(first?2.5:0),82,2.5,t.z-18.7,.2,c)
  }
  if(t.n===selected){
   const x=t.p.reduce((a,b)=>a+b[0]/t.p.length,0),y=t.p.reduce((a,b)=>a+b[1]/t.p.length,0)
   markers.push([flip(x),Y+y,t.z,'B'+String(t.n).padStart(2,'0')+'   +'+(t.z/100).toFixed(3).replace('.',',')+' m',0, -45])
  }
 }
 if(far)markers.push([X+91,Y+58,242,which?'Sağ':'Sol',which?38:-38,-48])
 if(!far&&!selected){
  markers.push([flip(45),Y+203,21.5,'01   +0,215 m',which?64:-64,-30])
  markers.push([flip(137),Y+183.25,302,'Üst kat   +3,020 m',which?-53:53,-40])
 }
}
function landing(x,y,i){
 const a=x+(i?0:92.125)
 box(x,y+183.25,280,182.25,6,20,0x24867e)
 box(x,y+237.25,280,182.25,6,20,0x24867e)
 for(const X of [x,x+88.125,x+176.25])box(X,y+189.25,280,6,48,20,0x31877d)
 box(x,y+183.25,300,182.25,60,2,0xa8dad0)
 box(a,y+183.25,301.99,90.125,3,.08,0x108276)
}
const by=q=>document.getElementById(q),fmt=(v,d=2)=>Number(v.toFixed(d)).toLocaleString('tr-TR',{maximumFractionDigits:d}),esc=v=>String(v).replace(/[&<>"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c])),flip=(p,s,b)=>[s?1822.5-p[0]:p[0],p[1],p[2]],hand=['Alt kol solda','Alt kol sağda']
const base=[
 ['A','Üst boşluk',[0,1832.5,3020],[921.25,1832.5,3020]],
 ['B','Alt iç kenar',[881.25,2082.5,215],[881.25,1082.5,963]],
 ['C','Üst iç kenar',[941.25,1082.5,2459],[941.25,1832.5,3020]],
 ['D','Alt duvar',[0,2082.5,215],[0,1082.5,963]],
 ['E','Üst duvar',[1822.5,1082.5,2459],[1822.5,1832.5,3020]],
]
function make(s,k,n,a,e){return {s,k,n,a,e,enabled:['B','C'].includes(k),kind:['D','E'].includes(k)?'hand':'guard',height:'',count:'',profile:'',post:'',deduct:'',trim:'',clear:'',barW:'',bars:'',reserve:'',barSpec:'',barTrim:'',mastSpec:'',mastH:'',bottomSpec:'',bottomTrim:''}}
let rows=base.map(([k,n,a,e])=>make(side,k,n,flip(a,side),flip(e,side)))
let cur=rows[0],solo=false,picking=false,start=null,customNo=0
const scope=()=>rows.filter(o=>o.s===side),active=()=>rows.filter(o=>o.enabled),fields=['kind','height','count','profile','post','deduct','trim','clear','barW','bars','reserve','barSpec','barTrim','mastH','mastSpec','bottomSpec','bottomTrim']
function number(s){return /^\s*\d+(?:[.,]\d+)?\s*$/.test(s)?Number(String(s).replace(',','.')):NaN}
function metrics(o){
 const [x,y,z]=o.a,[xx,yy,zz]=o.e,run=Math.hypot(xx-x,yy-y),rise=zz-z,L=Math.hypot(run,rise),angle=Math.atan2(rise,run)*180/Math.PI
 const ht=number(o.height),v=ht>0&&ht<=5000,h=v?ht:1100,guard=o.kind==='guard',nc=number(o.count),ok=Number.isInteger(nc)&&nc>=2&&nc<=100,cnt=inner(o)?1:guard&&ok?nc:0
 const long=number(o.deduct),trim=number(o.trim),cut=v&&o.profile.trim()&&long>=0&&long<L?L-long:null,postCut=v&&o.post.trim()&&cnt&&trim>=0&&trim<h?h-trim:null
 const bottom=number(o.bottomTrim)
 const bottomCut=inner(o)&&o.bottomSpec.trim()&&bottom>=0&&bottom<L?L-bottom:null
 return {run,rise,L,angle,h,v,cnt,guard,cut,postCut,bottomCut,valid:run>=1&&run<=16000}
}
const warn=o=>{let m=metrics(o);return !m.valid?'İki ayrı nokta seçin.':!m.v?'1100 mm yalnız önizleme örneği. Bu hat için üst yüksekliği girin.':m.cut==null?'Küpeşte kesiti ve toplam düşüm gerekli. Pay yoksa 0 girin.':m.guard&&!m.cnt?'Uçlar dahil dikme adedini girin.':m.guard&&m.postCut==null?'Dikme kesiti ve bağlantı düşümü eksik.':'Geometrik taslak. Bağlantı, dolgu ve uç detayları ayrıca kontrol edilmeli.'}
const label=o=>hand[o.s]+' / '+o.k+' · '+o.n
function at(o,t){return o.a.map((v,i)=>(v+(o.e[i]-v)*t)/10)}
function guard3(o){
 const m=metrics(o);if(!m.valid)return
 const a=at(o,0),b=at(o,1),h=m.h/10,u=(b[0]-a[0])*10/m.run,v=(b[1]-a[1])*10/m.run
 const col=editor&&o===cur?0xdd7b36:0x3c585e,width=1.75,rise=3.4
 const edge=(w,dh)=>[[a[0]+w*v,a[1]-w*u,a[2]+h+dh-rise/2],[b[0]+w*v,b[1]-w*u,b[2]+h+dh-rise/2]]
 const [p,q]=edge(width,rise/2),[r,t]=edge(-width,rise/2),[P,Q]=edge(width,-rise/2),[R,T]=edge(-width,-rise/2)
 ;[[p,q,t,r],[P,Q,T,R],[p,q,Q,P],[r,t,T,R],[p,r,R,P],[q,t,T,Q]].forEach((f,i)=>add(f,col,0,i===0?1:i===1?.6:i===2?.8:.88))
 const n=m.cnt||2
 if(inner(o))photoPanel(o,col);else if(m.guard)for(let i=0;i<n;i++){
  const [x,y,z]=at(o,i/(n-1)),w=m.cnt?3.3:.95
  if(m.cnt)box(x-w/2,y-w/2,z,w,w,h,col)
  else for(let j=0;j<10;j++)box(x-.5,y-.5,z+h*j/10,1,1,h*.054,0x81999c)
 }
 if(editor&&o===cur)markers.push([...(at(o,.5).slice(0,2)),at(o,.5)[2]+h,o.k+'   '+fmt(m.L)+' mm',o.k==='B'?(side?-80:80):0,-35])
}
const inner=o=>['B','C'].includes(o.k)&&o.kind==='guard'
const firstMain=o=>inner(o)&&!active().some(q=>q.s===o.s&&inner(q)&&q.k<o.k)
const mast=o=>rows.find(q=>q.s===o.s&&q.k==='B')
const mastTop=o=>{
 let m=number(mast(o).mastH)
 return m>0&&m<=6000?m:2459+metrics(rows.find(q=>q.s===o.s&&q.k==='C')).h+80
}
function spacing(o){
 const d=number(o.barW),clear=number(o.clear),margin=number(o.reserve),a=number(o.bars),n=Number.isInteger(a)&&a>=0&&a<=100?a:null,lim=100-(Number.isFinite(margin)?margin:0)
 const ok=(o.reserve===''||Number.isFinite(margin))&&clear>0&&clear<=metrics(o).run&&d>0&&d<clear&&lim>0
 const min=ok?Math.max(0,Math.ceil((clear-lim)/(d+lim))):null
 const gap=ok&&n!=null?(clear-d*n)/(n+1):null
 const cut=number(o.barTrim),m=metrics(o)
 return {n,gap,min,lim,barLen:m.v&&o.barSpec.trim()&&n!=null&&n>0&&gap>0&&gap<=lim&&cut>=0&&cut<m.h?m.h-cut:null}
}
// B meets the mast at the end and C starts at its face. Given the net width,
 // place each bar by its actual centre instead of distributing axes over the full run.
function barAxis(o,i,n){
 const {gap}=spacing(o),run=metrics(o).run,d=number(o.barW)
 if(!(gap>0))return i/(n+1)
 const offset=o.k==='B'?run-number(o.clear):0
 return (offset+i*(d+gap)-d/2)/run
}
function checkSpace(o){
 const {min,gap,lim}=spacing(o)
 if(min==null)return 'Net aralığı hesaplamak için iki destek arasındaki yatay iç açıklığı ve çubuk enini girin.'
 if(gap==null)return 'Geometrik alt sınır '+min+' ara çubuk. Yük altındaki açıklık ayrıca kontrol edilmeli.'
 return 'Net aralık '+fmt(gap)+' mm. '+(gap<=0?'Çubuklar sığmıyor.':gap>lim?'Hedef aşılıyor. En az '+min+' ara çubuk gerekiyor.':'Yüksüz geometri hedef içinde. Deformasyon ve alt boşluk ayrıca kontrol edilmeli.')
}
function underframes(which){
 const col=0x565451
 for(const t of D.steps.filter(a=>a.t)){
  const p=t.p.map(([x,y])=>[which?182.25-x:x,y])
  const cx=p.reduce((sum,P)=>sum+P[0]/p.length,0),cy=p.reduce((sum,P)=>sum+P[1]/p.length,0)
  p.forEach(([x,y],i)=>{
   const [a,b]=p[(i+1)%p.length],d=Math.hypot(a-x,b-y)
   if(d<.1)return
   let dx=-(b-y)*1.9/d,dy=(a-x)*1.9/d
   if(dx*(cx-x)+dy*(cy-y)<0){dx*=-1;dy*=-1}
   const bound=(u,v)=>[Math.min(182.25,Math.max(0,u)),Math.min(108.25,Math.max(0,v))]
   prism([[x,y],[a,b],bound(a+dx,b+dy),bound(x+dx,y+dy)],t.z-4.2,3.1,col)
   if(t.n>5){
    const last=D.steps[t.n-2].p.map(([v,w])=>[which?182.25-v:v,w])
    if(last.some(([v,w])=>Math.hypot(x-v,y-w)<.01)&&last.some(([v,w])=>Math.hypot(a-v,b-w)<.01)&&d>34){
     for(const u of [.14,.83])box(Math.min(180.25,Math.max(0,x+(a-x)*u-1)),Math.min(106.25,Math.max(0,y+(b-y)*u-1)),t.z-18.7,2,2,14.5,col)
    }
   }
  })
 }
}
function sharedPost(){
 const z=mastTop(cur)/10
 box(88.125,100.25,0,6,6,z,0x696463)
 box(86.125,98.25,92.1,10,10,Math.max(1,z-93),0x595653)
 box(86.025,98.15,z-.9,10.2,10.2,.9,0x716d69)
}
function photoPanel(o,col){
 const m=metrics(o),t=spacing(o),count=t.n??(o.k==='B'?5:4),n=count+1,H=m.h/10
 const end=o.k==='B'?0:1,[ex,ey,ez]=at(o,end)
 box(ex-1.65,ey-1.65,ez,3.3,3.3,H,col)
 const a=at(o,0),b=at(o,1)
 function band(z0,z1,wide,mat){
  let P=[]
  for(const x of [-wide/2,wide/2])P.push([a,b,b,a].map(([u,v,w],i)=>[u+x,v,w+(i<2?z0:z1)]))
  const [p,q]=P;add(p,mat,0,.85);add(q,mat,0,.95)
  for(let i=0;i<4;i++){const j=(i+1)%4;add([p[i],p[j],q[j],q[i]],mat,0,i===2?1:.8)}
 }
 band(-2.5,.25,3.3,0x544f4c)
 const d=number(o.barW),w=d>0&&d<120?d/10:1.65
 for(let i=1;i<n;i++){
  const [x,y,z]=at(o,barAxis(o,i,n-1))
  box(x-w/2,y-w/2,z,w,w,H-1.7,col)
  if(n<=16&&w>1.15)for(let j=1.8;j<H-3;j+=4.6)box(x-w*.55,y-w*.55,z+j,w*1.1,w*1.1,.4,col)
 }
}
function notice(o){
 const m=metrics(o);if(!inner(o)){
  if(m.guard&&m.v&&m.h<1100)return 'Koruma kotu 1100 mm kontrol değerinin altında.'
  return warn(o)
 }
 if(!m.v)return '1100 mm görsel örnek. M ve çubuklar taslak. Üst döşeme koruması ayrıca çözülmeli.'
 if(m.h<1100)return '1100 mm kontrol değerinin altında. Proje mevzuatını ve bitmiş kotu doğrulayın.'
 if(m.cut===null||!o.post.trim()||m.postCut===null||m.bottomCut===null)return 'Üst hat, alt kayıt ve uç dikme profilleri ile bağlantı düşümlerini girin. Ortak M ayrıca sayılır.'
 return checkSpace(o)
}
function hydrate(){
 const seen=new Set()
 for(const q of kit.lines){
  requireValue(q&&typeof q.k==='string'&&!seen.has(q.k)&&typeof q.enabled==='boolean'&&['guard','hand'].includes(q.kind))
  seen.add(q.k)
  let o=rows.find(t=>t.k===q.k)
  if(!o){
   requireValue(/^K[1-9]\d{0,3}$/.test(q.k)&&[q.a,q.e].every(p=>Array.isArray(p)&&p.length===3&&p.every((v,j)=>Number.isFinite(v)&&v>=0&&v<=[1822.5,2357.5,5500][j])))
   o=make(side,q.k,'Özel hat',q.a.slice(),q.e.slice())
   customNo=Math.max(customNo,+q.k.slice(1))
   rows.push(o)
  }
  for(const k of fields){
   const v=q[k]??''
   requireValue(typeof v==='string'&&v.length<=36&&!/[\u0000-\u001f]/.test(v))
   if(!['profile','barSpec','mastSpec','post','bottomSpec','kind'].includes(k)&&v!=='')requireValue(number(v)>=0&&number(v)<=20000)
   o[k]=v
  }
  o.enabled=q.enabled
  requireValue(metrics(o).valid)
 }
}
function saveKit(){
 return {type:'U483',s:side,...(kit.turn?{turn:kit.turn.slice()}:{}),lines:rows.map(o=>({
  k:o.k,enabled:o.enabled,...(o.k.startsWith('K')?{a:o.a.slice(),e:o.e.slice()}:{}),
  ...Object.fromEntries(fields.filter(k=>o[k]!=='').map(k=>[k,o[k]]))
 }))}
}
function mirror(){
 const t=saveKit()
 t.s=1-t.s
 for(const o of t.lines)if(o.a)for(const p of [o.a,o.e])p[0]=1822.5-p[0]
 return t
}
function place(h){
 // Align the last riser to the slab. The lower flight projects one tread.
 return [h.x+(side?0:h.w-W),h.y+h.h-EXIT]
}
function mesh(h,z0,key){
 const [X,Y]=place(h)
 faces=[];markers=[];part='Gövde'
 stair(side,0,0,false);underframes(side)
 if(active().some(inner)){part='M';sharedPost()}
 for(const o of active()){part=o.k;guard3(o)}
 return faces.map(f=>({poly:f.points.map(([x,y,z])=>({x:X+x,y:Y+y,z:z0+z})),
  color:'#'+f.c.map(v=>v.toString(16).padStart(2,'0')).join(''),kind:'stair',partId:key+'/'+(f.id?'T'+f.id:f.part)}))
}
function outlines(upper){
 return D.steps.filter(t=>!upper||t.n!==1).map(t=>({...t,p:t.p.map(([x,y])=>[side?W-x:x,y])}))
}
function paint(c,x,y,sc,upper){
 c.save();c.translate(x,y);c.scale(sc,sc);c.setLineDash([])
 c.lineWidth=1/sc;c.strokeStyle='#7dabbc';c.fillStyle='rgba(106,162,180,.13)'
 for(const t of outlines(upper)){
  c.beginPath();t.p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();c.stroke()
 }
 const trace=(p,col,w)=>{c.strokeStyle=col;c.lineWidth=w/sc;c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke()}
 const path=[[45,upper?177:203],[45,86],[52,66],[73,49],[109,49],[130,66],[137,86],[137,179],[130,166],[137,179],[144,166]]
 trace(path.map(([x,y])=>[side?W-x:x,y]),'#71ddc6',1.7)
 for(const o of active())trace([at(o,0),at(o,1)],o.k==='B'?'#ff9953':o.k==='C'?'#61bfff':'#e9c271',2.6)
 c.fillStyle='#f6d06e';c.fillRect(86.125,98.25,10,10)
 c.restore()
}
function records(){
 const lines=[],checks=[]
 const mm=v=>v==null?'bekliyor':fmt(v)+' mm'
 function item(key,title,qty,profile,length,cut,extra=''){
  lines.push({key,title,qty,size:[profile||'Kesit bekliyor',length!=null?'Aks '+mm(length):''].filter(Boolean).join(' · '),
   note:['Taslak',qty==null?'Adet bekliyor':qty+' adet','Kesim '+mm(cut),extra].filter(Boolean).join(' · ')})
 }
 for(const o of active()){
  const m=metrics(o)
  const key=o.k
  item(key,m.guard?'Üst hat':'Duvar küpeştesi',1,o.profile,m.L,m.cut,o.n+' · Yatay '+mm(m.run)+' · ΔZ '+mm(m.rise))
  if(m.guard)item(key,inner(o)?'Uç dikme':'Dikme',m.cnt||null,o.post,m.v?m.h:null,m.postCut)
  if(inner(o)){
   const p=spacing(o),M=mast(o)
   item(key,'Alt kayıt',1,o.bottomSpec,m.L,m.bottomCut,'Eğimli alt hat · Uçlar ve birleşimler teyit edilmeli.')
   item(key,'Ara çubuk',p.n,o.barSpec,m.v?m.h:null,p.barLen,checkSpace(o))
   if(firstMain(o))item('M','Ortak orta dikme',1,M.mastSpec,M.mastH&&number(M.mastH)>0?number(M.mastH):null,null,'İki kol için tek dikme. Taban ve birleşim teyidi gerekli.')
  }
  checks.push(key+' · '+notice(o))
 }
 if(!active().some(o=>o.k==='A'&&o.kind==='guard'))checks.push('A · Üst boşluk koruması çözülmedi. Açık kenarı kontrol edin.')
 if(!['B','C'].every(k=>active().some(o=>o.k===k&&inner(o))))checks.push('İç kol koruması eksik. B ve C hatlarını kontrol edin.')
 if(active().some(inner)){
  const M=mast(cur),top=number(M.mastH)
  const required=Math.max(...active().filter(inner).map(o=>(o.k==='B'?o.e[2]:o.a[2])+metrics(o).h))
  if(!M.mastSpec.trim()||!(top>=required))checks.push('M · Kesit, iki kola erişim ve taban bağlantısı doğrulanmalı.')
 }
 if(active().some(o=>inner(o)&&spacing(o).min!=null&&!(spacing(o).gap>0&&spacing(o).gap<=spacing(o).lim)))checks.push('Ara çubuk adedini ve net açıklığı kontrol edin.')
 checks.push('Üretim onayı yok. Kol eni, rıht, basış, baş yüksekliği, açıklıklar, yük ve ankraj kontrolü gerekli.')
 return {lines,checks}
}
hydrate()
cur=rows.find(o=>o.k==='B')
if(!editor)return {saveKit,mirror,place,mesh,paint,outlines,records}


function draw(){
 renderPending=false;buildScene()
 const ratio=Math.min(2,devicePixelRatio||1),w=cv.width=Math.round(cv.clientWidth*ratio),h=cv.height=Math.round(cv.clientHeight*ratio)
 if(!w||!h)return
 size=ratio
 const cs=Math.cos(yaw),sn=Math.sin(yaw),ct=Math.cos(tilt),st=Math.sin(tilt)
 function rotate([x,y,z]){let a=x*cs+y*sn,b=-x*sn+y*cs;return [a,b*st-z*ct,b*ct+z*st]}
 let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity
 for(const f of faces){f.v=f.points.map(rotate);for(const [x,y]of f.v){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}}
 let scale=Math.min((w-(w/ratio>600?105:40)*ratio)/(x1-x0),(h-112*ratio)/(y1-y0))*zoom
 function proj([x,y,z]){return [w/2+dx*ratio+(x-(x1+x0)*.5)*scale,h/2+dy*ratio+(y-(y1+y0)*.5)*scale,z]}
 const img=ctx.createImageData(w,h),buf=img.data,zbuf=new Float32Array(w*h).fill(-1e6),groups=new Uint32Array(w*h);hits=new Uint8Array(w*h)
 let group=0
 function tri(a,b,c,col,id){
  let x0=Math.max(0,Math.ceil(Math.min(a[0],b[0],c[0]))),x1=Math.min(w-1,Math.floor(Math.max(a[0],b[0],c[0]))),y0=Math.max(0,Math.ceil(Math.min(a[1],b[1],c[1]))),y1=Math.min(h-1,Math.floor(Math.max(a[1],b[1],c[1])))
  const ax=b[0]-a[0],ay=b[1]-a[1],bx=c[0]-a[0],by=c[1]-a[1],det=(ax*by-ay*bx)
  if(Math.abs(det)<.0001)return
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
   const u=((x-a[0])*by-(y-a[1])*bx)/det,v=((y-a[1])*ax-(x-a[0])*ay)/det
   if(u<-.00001||v<-.00001||u+v>1.00001)continue
   const j=y*w+x,z=a[2]+u*(b[2]-a[2])+v*(c[2]-a[2])
   if(z>=zbuf[j]){zbuf[j]=z;groups[j]=group;hits[j]=id;buf[j*4]=col[0];buf[j*4+1]=col[1];buf[j*4+2]=col[2];buf[j*4+3]=255}
  }
 }
 for(const f of faces){group++;const p=f.v.map(proj);for(let i=1;i<p.length-1;i++)tri(p[0],p[i],p[i+1],f.c,f.id)}
 for(let j=0;j<w*h;j++)if(groups[j]&&(groups[j+1]!==groups[j]||groups[j+w]!==groups[j]))for(let a=0;a<3;a++)buf[j*4+a]*=.73
 ctx.putImageData(img,0,0)
 if(axes)for(const [x,y,z,label,X,Y]of markers){
  let [a,b]=proj(rotate([x,y,z]));a/=ratio;b/=ratio;ctx.save();ctx.scale(ratio,ratio);ctx.font='600 13px Segoe UI, Arial'
  const width=ctx.measureText(label).width+22,xx=Math.min(Math.max(a+X,width/2+5),w/ratio-width/2-5),yy=Math.min(h/ratio-20,Math.max(b+Y,20))
  ctx.fillStyle='#143448';ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(xx,yy);ctx.stroke()
  ctx.beginPath();ctx.arc(a,b,4,0,7);ctx.fill();ctx.strokeStyle='#fff';ctx.stroke()
  ctx.beginPath();ctx.roundRect(xx-width/2,yy-14,width,28,5);ctx.fill();ctx.fillStyle='white';ctx.textAlign='center';ctx.fillText(label,xx,yy+4.5);ctx.restore()
 }
}
function redraw(){if(!renderPending){requestAnimationFrame(draw);renderPending=true}}

function buildScene(){
 faces=[];markers=[];axes=true
 if(!solo){
  {
   stair(side,0,0,false);underframes(side);if(slab||scope().some(z=>z.k==='A'&&z.enabled))landing(0,0,side);markers=[]
  }
 }
 if(scope().some(o=>inner(o)&&o.enabled)){sharedPost();markers.push([91.125,103.25,mastTop(cur)/10,'M  ·  Orta dikme',side?80:-80,-20])}
 scope().filter(o=>o.enabled).forEach(guard3)
 if(!faces.length)box(0,0,0,20,20,1,0xc1d6dc)
}
function camera(k='orbit'){
 zoom=1;dx=dy=0
 yaw=k==='photoView'?(side?-.30:.30):k==='face'?Math.atan2(cur.e[1]-cur.a[1],cur.e[0]-cur.a[0]):k==='top'?0:side?.91:-.91
 tilt=k==='photoView'?.21:k==='face'?0:k==='top'?Math.PI/2:.79
 for(const name of ['orbit','top','face','photoView'])by(name).classList.toggle('on',name===k)
 redraw()
}
function planPoint(o,p){
 const scale=219/2082.5
 return [54+p[0]*scale,24+p[1]*scale]
}
const pt=(x,y)=>x+','+y
function svgPlan(o,only=false){
 const q=p=>planPoint(o,p),r=(x,y,w,h,c)=>{const [a,b]=q([x,y]),[u,v]=q([x+w,y+h]);return '<rect x="'+a+'" y="'+b+'" width="'+(u-a)+'" height="'+(v-b)+'" fill="'+c+'"/>'}
 let s=''
 {
  s+=r(-60,-85,1942.5,85,'#68808b')+r(-60,0,60,1832.5,'#68808b')+r(1822.5,0,60,1832.5,'#68808b')
  for(const t of D.steps){
   const pp=t.p.map(([x,y])=>q(flip([x*10,y*10],o.s,false)))
   const [x,y]=pp.reduce(([x,y],p)=>[x+p[0]/pp.length,y+p[1]/pp.length],[0,0])
   s+='<polygon points="'+pp.join(' ')+'" stroke="#78939e" stroke-width=".85" fill="'+(t.t?'#e4ecf0':'#d2e3ee')+'"/><text x="'+x+'" y="'+(y+3.5)+'" text-anchor="middle" font-size="10" fill="#405a69">'+t.n+'</text>'
  }
  s+=r(0,1832.5,1822.5,525,'#c6e5df')+'<text x="150" y="256" text-anchor="middle" font-size="11" fill="#09554d">Üst döşeme</text>'
 }
 {const [mx,my]=q([911.25,1032.5]);s+='<circle cx="'+mx+'" cy="'+my+'" r="8" fill="#132f3d"/><text x="'+mx+'" y="'+(my+3.5)+'" font-size="10" fill="white" text-anchor="middle">M</text>'}
 const labels={A:[99,282],B:[112,189],C:[188,160],D:[20,192],E:[278,163],}
 const parts=only?[o]:scope().sort((a,b)=>Number(a===cur)-Number(b===cur))
 for(const z of parts){
  const [x,y]=q(z.a),[u,v]=q(z.e),p=labels[z.k]||[(x+u)/2,(y+v)/2],a=z.s&&labels[z.k]?300-p[0]:p[0],b=p[1],col=z.enabled?(z===o?'#c65016':'#08796e'):'#637a88',w=z===o?5:3
  const d='M'+pt(x,y)+' L'+pt(u,v)
  s+='<g data-k="'+z.k+'"><path d="'+d+'" stroke="'+col+'" stroke-width="'+w+'" '+(!z.enabled?'stroke-dasharray="5 4"':'')+'/><path d="M'+pt((x+u)/2,(y+v)/2)+' L'+pt(a,b)+'" stroke="'+col+'"/><circle cx="'+a+'" cy="'+b+'" r="11" fill="'+col+'"/><text x="'+a+'" y="'+(b+4)+'" text-anchor="middle" font-size="11" fill="white">'+z.k+'</text><path d="'+d+'" role="button" stroke="#cb5a16" stroke-opacity="0" stroke-width="12"/></g>'
 }
 if(!only&&start)s+='<circle cx="'+q(start)[0]+'" cy="'+q(start)[1]+'" r="5" fill="#ad3030"/>'
 return s
}
function form(){
 by('title').textContent=cur.k+' · '+cur.n
 by('enabled').checked=cur.enabled
 for(const k of fields)by(k).value=k.startsWith('mast')?mast(cur)[k]:cur[k]
 by('coordsbody').innerHTML=['a','e'].map((k,j)=>'<h3>'+(j?'Bitiş':'Başlangıç')+'</h3>'+[0,1,2].map(i=>'<label>'+['Soldan','Üstten','Yükseklik'][i]+'<input inputmode="decimal" data-pt="'+k+i+'" value="'+String(cur[k][i]).replace('.',',')+'" '+(cur.k.startsWith('K')?'':'readonly')+'></label>').join('')).join('')
 by('remove').hidden=!cur.k.startsWith('K')
 by('coords').open=!by('remove').hidden
 by('coordsbody').querySelectorAll('input:not([readonly])').forEach(el=>el.onchange=()=>{
  let [k,i]=el.dataset.pt,v=number(el.value),lim=[1822.5,2357.5,5500][i]
  if(v>=0&&v<=lim)cur[k][i]=v
  el.value=cur[k][i];changed()
 })
}
function refresh(){
 const m=metrics(cur)
 by('m').innerHTML=[['Plan boyu',fmt(m.run)+' mm'],['Kot farkı',fmt(m.rise)+' mm'],['Aks boyu',fmt(m.L)+' mm'],['Eğim',fmt(m.angle)+'°'],['Üst hat kesimi',m.cut===null?'Bekliyor':fmt(m.cut)+' mm']].map(([a,b])=>'<div>'+a+'<b>'+b+'</b></div>').join('')
 by('basis').textContent=m.cnt>1?'Eşit aks aralığı '+fmt(m.run/(m.cnt-1))+' mm.':'Profil boyutları 3D’de temsilidir.'+(m.guard?' Kesikli uçlar ölçü çizgisidir.':'')
 by('postlabel').hidden=by('supports').hidden=!m.guard
 by('validation').textContent=warn(cur)
 info(cur);by('plan').innerHTML=svgPlan(cur)
 by('list').innerHTML=scope().map(o=>'<button data-row="'+o.k+'" class="'+(o===cur?'on':'')+'"><b class="'+(o.enabled?'active':'')+'">'+o.k+'</b>'+o.n+'<span>'+(o.enabled?'✓':'')+'</span></button>').join('')
 by('hint').textContent=picking?(start?'Bitiş noktasını seç.':'Başlangıç noktasını seç.'):'Kesikli hat kapalı. Harfe dokunarak aç.'
 by('plan').style.cursor=picking?'crosshair':'pointer'
 by('custom').textContent=picking?'Vazgeç':'+ İki noktadan hat çiz'
 for(const [n,b]of [['left',!side],['right',side],['solo',solo]])by(n).classList.toggle('on',!!b)
 redraw()
}
function changed(){by('state').textContent='Kaydedilmemiş değişiklik';refresh()}
function choose(o){
 side=o.s;cur=o;picking=false;start=null

 form();refresh()
}
function pickKey(k){const o=scope().find(z=>z.k===k);if(o){choose(o);if(!o.enabled){o.enabled=true;by('enabled').checked=true;changed()}}}
by('list').onclick=e=>pickKey(e.target.closest('[data-row]')?.dataset.row)
by('plan').onclick=e=>{
 if(!picking){pickKey(e.target.closest('[data-k]')?.dataset.k);return}
 const a=new DOMPoint(e.clientX,e.clientY).matrixTransform(by('plan').getScreenCTM().inverse()),[ox,oy]=planPoint(cur,[0,0]),r=planPoint(cur,[1,0])[0]-ox,x=Math.round((a.x-ox)/r),y=Math.round((a.y-oy)/r)
 if(x<0||x>(1823)||y<0||y>(2358)){by('hint').textContent='Plan sınırları içinde bir nokta seç.';return}
 const p=[Math.min(x,1822.5),Math.min(y,2357.5),3020]
 if(!start){start=p;refresh();return}
 const o=make(side,'K'+(customNo+1),'Özel hat',start,p)
 if(!metrics(o).valid)return
 if(customNo>=9999||rows.length>=25){alert('En fazla 20 özel hat eklenebilir.');return}
 customNo++;o.enabled=true;rows.push(o);choose(o);changed();by('hint').textContent='İki ucun yüksekliği 3020 mm olarak açıldı. Kotları kontrol et.'
}
by('custom').onclick=()=>{picking=!picking;start=null;refresh()}
by('remove').onclick=()=>{rows=rows.filter(z=>z!==cur);choose(scope()[0]);changed()}
by('enabled').onchange=e=>{cur.enabled=e.target.checked;changed()}
for(const k of fields)by(k).oninput=e=>{(k.startsWith('mast')?mast(cur):cur)[k]=e.target.value;changed()}
for(const [name,v]of [['left',0],['right',1]])by(name).onclick=()=>{
 if(side===v)return
 side=v
 for(const o of rows){
  o.s=v;o.a=flip(o.a,1);o.e=flip(o.e,1)
 }
 choose(cur);camera('photoView');changed()
}
for(const n of ['orbit','top','face','photoView'])by(n).onclick=()=>camera(n)
by('deck').onclick=()=>{slab=!slab;by('deck').classList.toggle('on',slab);redraw()};by('fit').onclick=()=>camera();by('solo').onclick=()=>{solo=!solo;camera();refresh()}


function info(o){
 let a=inner(o)
 by('photo').hidden=!a
 by('postlabel').hidden=a||o.kind!=='guard'
 by('basis').textContent=a?'M ortak dikme iki kola bağlanır. İnce çubukların kesit ve sayıları görsel örnektir.':by('basis').textContent
 by('postname').textContent=a?'Uç dikmesi profili':'Dikme profili'
 by('validation').textContent=notice(o)
 by('result').textContent=a?checkSpace(o):''
 const count=spacing(o).min
 by('minBars').hidden=!a||count==null||count>100
 by('minBars').textContent=count+' ara çubuk dene'
 by('validation').style.color='#864016'
 if(a){
  const m=mast(o),z=number(m.mastH)
  if(Number.isFinite(z)&&z<Math.max(...scope().filter(q=>q.enabled&&inner(q)).map(q=>(q.k==='B'?963:2459)+metrics(q).h)))by('validation').textContent='M dikme boyu bağlantı kotunun altında. Kontrol edin.'
 }
}


const svgText=(x,y,t,sz=16,col='#132f3d',w=500,anchor='start')=>'<text x="'+x+'" y="'+y+'" font-size="'+sz+'" fill="'+col+'" font-weight="'+w+'" text-anchor="'+anchor+'">'+esc(t)+'</text>'
const lineSVG=(x,y,u,v,col='#78919d',w=1,d='')=>'<line x1="'+x+'" y1="'+y+'" x2="'+u+'" y2="'+v+'" stroke="'+col+'" stroke-width="'+w+'" stroke-dasharray="'+d+'"/>'
function geom(o){
 const m=metrics(o),L=m.run,Z=m.rise,H=m.h
 const arr=[[inner(o)?'ALT_KAYIT':'REFERANS',0,0,L,Z],['KUPESTE',0,H,L,Z+H]]
 if(inner(o)){
  const e=o.k==='B'?0:1, n=spacing(o).n
  arr.push(['DIKME',e*L,e*Z,e*L,e*Z+H],['OLCU',(1-e)*L,(1-e)*Z,(1-e)*L,(1-e)*Z+H])
  if(n!=null)for(let j=1;j<=n;j++){const t=barAxis(o,j,n);arr.push(['CUBUK',t*L,t*Z,t*L,t*Z+H])}
 }else for(let i=0;i<m.cnt;i++){
  const t=i/(m.cnt-1)
  arr.push(['DIKME',t*L,t*Z,t*L,t*Z+H])
 }
 if(!m.cnt)for(const t of [0,1])arr.push(['OLCU',t*L,t*Z,t*L,t*Z+H])
 return arr
}
function page(o,i){
 const m=metrics(o),t=svgText,l=lineSVG,teal='#08796e',grey='#496371',dark='#132f3d',c='#b74b12',a=m.run,z=m.rise,H=m.h
 const sc=Math.min(632/a,323/(Math.abs(z)+H)),x=800-sc*a/2,y=411+sc*(Math.abs(z)+H)/2+Math.min(0,z)*sc,X=u=>x+u*sc,Y=v=>y-v*sc
 let s='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 848" role="img"><rect width="1200" height="848" fill="white"/>'
 s+=t(39,46,'Plan Studio    /    Korkuluk kontrolü',17,teal,600)+t(1160,46,'ÇELİK U     /     K–'+String(i+1).padStart(2,'0'),17,grey,600,'end')
 s+=t(39,96,label(o),31,dark,700)+t(1160,95,'Ölçüler mm    /    Ölçeksiz    /    A3',16,grey,500,'end')+l(39,120,1161,120,dark,2)
 s+=t(39,160,'Kat planında konum',19,dark,650)+t(427,160,'Açınım  /  '+(m.guard?'Korkuluk':'Duvar küpeştesi'),19,dark,650)
 s+='<g transform="translate(34,203) scale(1.19)">'+svgPlan(o,true)+'</g>'+l(405,141,405,611,'#c8d6da')
 s+=t(426,194,'Yatay '+fmt(a)+'     /     Kot farkı '+fmt(z)+'     /     Eğim '+fmt(m.angle)+'°',16,grey,600)
 for(const [k,b,d,e,f]of geom(o)){
  s+=l(X(b),Y(d),X(e),Y(f),k==='KUPESTE'?c:k==='DIKME'?teal:grey,k==='KUPESTE'?6:k==='ALT_KAYIT'?4:k==='DIKME'?3:1.3,k==='OLCU'||k==='REFERANS'?'6 4':'')
 }
 s+=t(794,231,'Üst hat boyu   '+fmt(m.L)+' mm',18,c,650,'middle')
 const e=X(a)+24
 s+=l(e,Y(z),e,Y(z+H))+l(e-6,Y(z),e+6,Y(z))+l(e-6,Y(z+H),e+6,Y(z+H))
 s+='<g transform="translate('+(e+19)+','+Y(z+H/2)+') rotate(-90)">'+t(0,0,fmt(H)+(m.v?'':' örnek'),15,m.v?dark:c,600,'middle')+'</g>'
 s+=t(40,574,'Başlangıç  '+o.a.map(v=>fmt(v)).join('  /  '),15,grey)+t(40,600,'Bitiş           '+o.e.map(v=>fmt(v)).join('  /  '),15,grey)
 s+=t(425,600,inner(o)?(o.k==='B'?'Sağ uç M ortak dikmeye bağlanır.':'Sol uç M ortak dikmeye bağlanır.')+' Ara çubuklar teyit edilen adette gösterilir.':m.cnt?'Dikme adedi '+m.cnt+'    /    Yatay aks '+fmt(a/(m.cnt-1))+' mm    /    İki uç dahil':'Kesik çizgiler ölçü referansıdır. Dikme sayısına dahil edilmez.',15,grey)
 let grid=[['Eleman','Profil','Adet','Aks boyu','Düşüm','Taslak kesim'],[m.guard?'Üst hat':'Duvar küpeştesi',o.profile||'Bekliyor',1,fmt(m.L),o.deduct||'—',m.cut==null?'Bekliyor':fmt(m.cut)]]
 if(m.guard)grid.push([inner(o)?'Uç dikmesi':'Dikme',o.post||'Bekliyor',m.cnt||'—',m.v?fmt(H):'Örnek',o.trim||'—',m.postCut==null?'Bekliyor':fmt(m.postCut)])
 if(inner(o)){
  const p=spacing(o),M=mast(o)
  grid.push(['Alt kayıt',o.bottomSpec||'Bekliyor',1,fmt(m.L),o.bottomTrim||'—',m.bottomCut==null?'Bekliyor':fmt(m.bottomCut)])
  grid.push(['Ara çubuk',o.barSpec||'Bekliyor',p.n??'—',m.v?fmt(H):'Örnek',o.barTrim||'—',p.barLen==null?'Bekliyor':fmt(p.barLen)])
  if(firstMain(o))grid.push(['Ortak dikme M',M.mastSpec||'Bekliyor',1,M.mastH||'—','—','Teyit gerekli'])
 }
 grid.forEach((row,j)=>{s+=l(39,614+j*23,1161,614+j*23,'#c1d3d9');row.forEach((v,u)=>s+=t([40,245,675,774,909,1020][u],631+j*23,v,16,j===0?teal:dark,600))})
 s+=l(39,755,1161,755)+t(39,778,notice(o),15,c,650)
 s+=t(39,810,'İmalata verilmez. Proje kol eni, rıht ve basış ölçüleri ile profil ve bağlantılar doğrulanmalı. Türkiye için PAİY md. 31 ve 38.',15,grey)
 return s+'</svg>'
}
function showSheet(open){
 if(open&&(!active().length||active().some(o=>!metrics(o).valid))){alert('En az bir geçerli hat seçin. Başlangıç ve bitiş aynı noktada olamaz.');return}
 by('sheet').hidden=!open;$('main').hidden=open
 by('design').classList.toggle('on',!open);by('printview').classList.toggle('on',open)
 if(open)by('pages').innerHTML=active().map(page).join('')
 else redraw()
 window.scrollTo(0,0)
}
by('toSheet').onclick=by('printview').onclick=()=>showSheet(true)
by('design').onclick=by('back').onclick=()=>showSheet(false)
by('print').onclick=()=>window.print()
window.onbeforeprint=()=>{by('pages').innerHTML=active().filter(o=>metrics(o).valid).map(page).join('')}
function download(name,data,type){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([data],{type}));a.download='Celik-U-Korkuluk-'+(side?'Sag':'Sol')+''+name;document.body.appendChild(a);a.click();a.remove()
 setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
by('csv').onclick=()=>{
 const data=[['Alt kol','Hat','Hat adı','Eleman','Profil','Adet','Aks mm','Düşüm mm','Ön kesim mm','Kontrol']]
 for(const o of active()){
  const m=metrics(o),add=(...p)=>data.push([hand[o.s],o.k,o.n,...p,notice(o)])
  add(m.guard?'Üst hat':'Duvar küpeştesi',o.profile,1,fmt(m.L),o.deduct,m.cut==null?'':fmt(m.cut))
  if(m.guard)add(inner(o)?'Uç dikme':'Dikme',o.post,m.cnt||'',m.v?fmt(m.h):'',o.trim,m.postCut==null?'':fmt(m.postCut))
  if(inner(o)){
   const p=spacing(o),M=mast(o)
   add('Alt kayıt',o.bottomSpec,1,fmt(m.L),o.bottomTrim,m.bottomCut==null?'':fmt(m.bottomCut))
   add('Ara çubuk',o.barSpec,p.n??'',m.v?fmt(m.h):'',o.barTrim,p.barLen==null?'':fmt(p.barLen))
   if(firstMain(o))data.push([hand[o.s],'M','Ortak orta dikme','Orta dikme',M.mastSpec,1,M.mastH,'','','İki kol için tek dikme. Bağlantı ve taban teyidi gerekli.'])
  }
 }
 const q=v=>'"'+String(v).replace(/^([\s]*[=+@-])/,"'$1").replaceAll('"','""')+'"'
 download('.csv','\ufeff'+data.map(r=>r.map(q).join(';')).join('\r\n'),'text/csv;charset=utf-8')
}
by('dxf').onclick=()=>{
 const d=[],tag=(...p)=>d.push(...p),layers={PLAN:5,ALT_KAYIT:4,KUPESTE:30,DIKME:4,CUBUK:3,REFERANS:8,OLCU:9,NOTLAR:7}
 tag(0,'SECTION',2,'HEADER',9,'$ACADVER',1,'AC1009',0,'ENDSEC',0,'SECTION',2,'TABLES',0,'TABLE',2,'LTYPE',70,1,0,'LTYPE',2,'CONTINUOUS',70,0,3,'Solid',72,65,73,0,40,0,0,'ENDTAB',0,'TABLE',2,'LAYER',70,Object.keys(layers).length)
 for(const [k,col]of Object.entries(layers))tag(0,'LAYER',2,k,70,0,62,col,6,'CONTINUOUS')
 tag(0,'ENDTAB',0,'ENDSEC',0,'SECTION',2,'BLOCKS',0,'ENDSEC',0,'SECTION',2,'ENTITIES')
 let baseX=0
 for(const o of active()){
  const m=metrics(o),num=v=>+v.toFixed(5),b=baseX+(2600),minZ=Math.min(m.rise,0),maxZ=Math.max(m.rise,0)+m.h
  const seg=(l,x,y,u,v)=>tag(0,'LINE',8,l,10,num(x),20,num(y),30,0,11,num(u),21,num(v),31,0)
  const text=(x,y,txt)=>tag(0,'TEXT',8,'NOTLAR',10,num(x),20,num(y),30,0,40,48,1,txt)
  for(const [k,x,y,u,v]of geom(o))seg(k,b+x,y-minZ,b+u,v-minZ)
  const P=p=>[baseX+p[0],2400-p[1]]
  const shapes=D.steps.map(t=>[...t.p,t.p[0]].map(([x,y])=>flip([10*x,10*y],o.s,false)))
  for(const p of shapes)for(let j=1;j<p.length;j++)seg('PLAN',...P(p[j-1]),...P(p[j]))
  seg('KUPESTE',...P(o.a),...P(o.e))
  text(baseX,2650,(o.s?'SAG':'SOL')+' / '+o.k+' / PLAN - MM / TASLAK - KESIM ONAYI YOK')
  if(inner(o))text(b,maxZ-minZ+400,'ALT KAYIT AKS '+num(m.L)+' mm   ON KESIM '+(m.bottomCut==null?'BEKLIYOR':num(m.bottomCut)+' mm'))
  if(inner(o))text(b,maxZ-minZ+300,'M ORTA DIKME - MERDIVEN BASINA 1 / ARA CUBUK '+(spacing(o).n??'TEYITSIZ'))
  text(b,maxZ-minZ+200,'AKS '+num(m.L)+' mm   H '+m.h+(m.v?'':' ORNEK')+'   KOT FARKI '+m.rise)
  text(b,maxZ-minZ+100,'KUPESTE ON KESIM '+(m.cut===null?'BEKLIYOR':num(m.cut)+' mm')+(m.guard?'    UC DIKME '+(m.cnt||'?')+' x '+(m.postCut===null?'BEKLIYOR':num(m.postCut)+' mm'):''))
  baseX=b+Math.max(2800,m.run+900)
 }
 tag(0,'ENDSEC',0,'EOF')
 download('.dxf',d.join('\r\n')+'\r\n','application/dxf')
}
function change(k){zoom=Math.max(.3,Math.min(5,k*zoom));redraw()}
cv.onwheel=e=>{e.preventDefault();change(Math.exp(-e.deltaY*.0012))}
cv.oncontextmenu=e=>e.preventDefault()
let drag
cv.onpointerdown=e=>{drag={x:e.clientX,pan:e.shiftKey||e.button===2,y:yaw,angle:tilt,u:dx,v:dy,y0:e.clientY,moved:false};cv.setPointerCapture(e.pointerId)}
cv.onpointermove=e=>{if(!drag)return;let a=e.clientX-drag.x,b=e.clientY-drag.y0;if(Math.hypot(a,b)>3)drag.moved=true;if(!drag.moved)return;if(drag.pan){dx=drag.u+a;dy=drag.v+b}else{yaw=drag.y+a*.009;tilt=Math.max(-.5,Math.min(Math.PI/2,drag.angle+b*.008))}redraw()}
cv.onpointerup=cv.onpointercancel=()=>drag=null;new ResizeObserver(redraw).observe(cv);

 // A comparison only. Trial data must never alter a saved line or cut.
 function trial(){
  const d=by('exampleWidth').value,r=by('exampleReserve').value
  by('examples').innerHTML=rows.filter(o=>o.k==='B'||o.k==='C').map(o=>{
   const clear=metrics(o).run-20
   const test={...o,clear:String(clear),barW:d,reserve:r}
   const count=spacing(test).min
   const gap=spacing({...test,bars:String(count)}).gap
   return '<div><b>'+o.k+' · '+clear+' mm</b> · '+count+' çubuk · '+fmt(gap)+' mm net</div>'
  }).join('')
 }
 by('exampleWidth').onchange=by('exampleReserve').onchange=trial
 trial()
 by('minBars').onclick=()=>{const n=spacing(cur).min;if(n!=null&&n<=100){cur.bars=String(n);form();changed()}}
 by('save').onclick=()=>{
  try{
   const next=saveKit()
   system(next)
   parent.postMessage({action:'stair-save',kit:next},'*')
  }catch(e){alert(e.message)}
 }
 by('load').onclick=()=>parent.postMessage({action:'stair-close'},'*')
 choose(cur);camera('photoView')
}
function valid(kit){
 try{system(kit);return true}catch{return false}
}
const api={system,valid,fit,empty}
if(typeof module!=='undefined'&&module.exports)module.exports=api
else root.BuildingStairs=api
})(globalThis)
