// Plan coordinates are local to the actual fixture. The grid moves with its original drain.
window.DrainEditor=(()=>{
 'use strict';
 const J=BathPorts;
 const fmt=n=>Number(n.toFixed(4)).toLocaleString('tr-TR',{maximumFractionDigits:4});
 const bound=(x,min,max)=>Math.max(min,Math.min(max,x));
 const kitchen=f=>['sink','sinkDouble','dishwasher'].includes(f.kind);
 const wet=f=>J.wet(f)||kitchen(f)||f.kind==='bathtub';
 const title=f=>({sink:'Evye',sinkDouble:'Çift evye',dishwasher:'Bulaşık makinesi'})[f.kind]||BathFittings.titles[f.kind];
 function offset(f,start,dx,dy){
  // A 1 cm step must not erase a fractional measurement entered by hand.
  const shift=(old,delta,half)=>+(old+bound(Math.round(delta),Math.ceil(-half-old-1e-7),Math.floor(half-old+1e-7))).toFixed(4);
  return {x:shift(start.x,dx,f.w/2),y:shift(start.y,dy,f.d/2)};
 }
 function measures(f,o){
  const ref=f.kind==='shower'?J.corner(f):null;
  const [a,b]=ref?ref.from(o):[f.w/2+o.x,f.d/2+o.y];
  const sides=[{side:ref?.x||J.name(f,'left'),n:a},{side:ref?.y||J.name(f,'back'),n:b}];
  if(['Üst','Alt'].includes(sides[0].side))sides.reverse();
  return sides;
 }
 const caption=(f,o)=>measures(f,o).map(({side,n})=>side+' '+fmt(n)+' cm').join('  ·  ');
 function dot(c,x,y,r,color){
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);
  c.fillStyle=color;c.fill();c.strokeStyle='#fff';c.lineWidth=2;c.stroke();
 }
 function dimension(c,a,b,v,guide,n,vertical){
  c.save();if(vertical)c.transform(0,1,1,0,0,0);
  c.lineWidth=1;c.strokeStyle='#33726b';c.beginPath();
  c.moveTo(a,v);c.lineTo(b,v);
  for(const x of [a,b]){c.moveTo(x-3,v+3);c.lineTo(x+3,v-3)}
  c.stroke();c.beginPath();c.moveTo(b,v);c.lineTo(b,guide);
  c.strokeStyle='#376d6db0';c.setLineDash([4,3]);c.stroke();c.setLineDash([]);
  c.translate((a+b)/2,v);
  if(vertical)c.transform(-1,0,0,1,0,0);
  const text=fmt(n)+' cm';
  c.font='600 12px "Segoe UI", sans-serif';c.textAlign='center';c.textBaseline='middle';
  const w=c.measureText(text).width+12;
  if(Math.abs(a-b)<w+10)c.translate((vertical?-1:1)*(b>=a?1:-1)*(Math.abs(a-b)/2+w/2+6),0);
  c.fillStyle='#f9fffe';c.strokeStyle='#c0dad4';c.beginPath();c.roundRect(-w/2,-10,w,20,5);c.fill();c.stroke();
  c.fillStyle='#095c51';c.fillText(text,0,0);c.restore();
 }
 function draw(canvas,f,paint,active){
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return;
  canvas.width=w*2;canvas.height=h*2;
  const c=canvas.getContext('2d'),a=(f.angle||0)*Math.PI/180,C=Math.cos(a),S=Math.sin(a);
  const ww=Math.abs(f.w*C)+Math.abs(f.d*S),hh=Math.abs(f.w*S)+Math.abs(f.d*C);
  const padX=Math.min(48,w*.17),padY=Math.min(43,h*.23);
  const s=Math.max(.01,Math.min((w-2*padX)/ww,(h-2*padY)/hh));
  const o=J.drain(f),p=J.coords(f,o.x,o.y),x=w/2+(p.x-f.x)*s,y=h/2+(p.y-f.y)*s;
  const r=bound(.037*s*Math.min(f.w,f.d),7,13);
  c.scale(2,2);c.save();c.translate(w/2,h/2);c.rotate(a);c.scale(f.mirror?-s:s,s);c.translate(-f.w/2,-f.d/2);
  c.strokeStyle='#294556';c.lineWidth=1.4/s;paint(c);c.restore();
  if(!wet(f))return;
  const [u,v]=measures(f,o),left=(w-ww*s)/2,top=(h-hh*s)/2;
  const locked=o.fixed||f.locked;
  if(!o.fixed&&w>176&&h>125){
   dimension(c,u.side==='Sol'?left:w-left,x,top-17,y,u.n,false);
   dimension(c,v.side==='Üst'?top:h-top,y,left-18,x,v.n,true);
  }
  if(['shower','washer'].includes(f.kind)){
   const t=J.connection(f).pos;
   dot(c,w/2+(t.x-f.x)*s,h/2+(t.y-f.y)*s,r*.83,'#0078a3');
  }
  if(active){c.fillStyle='#d979212b';c.beginPath();c.arc(x,y,r+7,0,Math.PI*2);c.fill()}
  dot(c,x,y,r,locked?'#707b82':'#d67219');
  dot(c,x,y,1,'#fff');
  return {f,x,y,s,r,locked};
 }
 function bind(canvas,active,changed){
  let marker,drag;
  const inside=(e,m)=>{
   const b=canvas.getBoundingClientRect();
   return m&&Math.hypot(e.clientX-b.left-m.x,e.clientY-b.top-m.y)<=Math.max(e.pointerType==='touch'?22:14,m.r+4);
  };
  function move(e){
   const d=drag;
   if(!d||e.pointerId!==d.id||!active(d.f))return;
   const delta=J.coords(d.f,d.f.x+(e.clientX-d.x)/d.s,d.f.y+(e.clientY-d.y)/d.s,true);
   const p=offset(d.f,d.o,delta.x,delta.y),old=J.drain(d.f);
   if(p.x===old.x&&p.y===old.y)return;
   if(p.x===d.o.x&&p.y===d.o.y)restore(d);else d.f._outlet=p;
   changed(d.f,true);
  }
  function restore(d){if(d.before)d.f._outlet=d.before;else delete d.f._outlet}
  function finish(cancel){
   if(!drag)return;
   const d=drag;drag=null;
   if(cancel)restore(d);
   if(canvas.hasPointerCapture(d.id))canvas.releasePointerCapture(d.id);
   if(active(d.f))changed(d.f,false);
  }
  canvas.addEventListener('pointerdown',e=>{
   if(drag||e.button!==0||!marker||!active(marker.f)||marker.locked||!inside(e,marker))return;
   e.preventDefault();canvas.focus({preventScroll:true});
   drag={id:e.pointerId,x:e.clientX,y:e.clientY,f:marker.f,s:marker.s,o:J.drain(marker.f),before:marker.f._outlet};
   canvas.setPointerCapture(e.pointerId);canvas.style.cursor='grabbing';
  });
  canvas.addEventListener('pointermove',e=>{
   if(drag)return move(e);
   if(marker&&active(marker.f))canvas.style.cursor=inside(e,marker)?marker.locked?'not-allowed':'grab':'default';
  });
  canvas.addEventListener('pointerup',e=>{if(e.pointerId===drag?.id){move(e);finish(false)}});
  for(const type of ['pointercancel','lostpointercapture'])canvas.addEventListener(type,e=>{if(e.pointerId===drag?.id)finish(true)});
  canvas.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&drag){e.preventDefault();e.stopPropagation();finish(true);return}
   const t={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowDown:[0,1],ArrowUp:[0,-1]}[e.key];
   if(!marker||!t||drag||marker.locked||!active(marker.f))return;
   e.preventDefault();e.stopPropagation();
   const f=marker.f,v=J.coords(f,f.x+t[0],f.y+t[1],true),o=J.drain(f),p=offset(f,o,v.x,v.y);
   if(o.x!==p.x||o.y!==p.y){f._outlet=p;changed(f,false)}
  });
  return {render(f,paint){marker=draw(canvas,f,paint,!!drag);canvas.tabIndex=marker&&!marker.locked?0:-1;
   canvas.style.cursor=drag?'grabbing':'default';
  },cancel(){finish(true);marker=null}};
 }
 return {kitchen,wet,title,measures,offset,caption,bind};
})();
