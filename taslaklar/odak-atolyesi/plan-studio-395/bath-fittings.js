// Bathroom fixtures use the placement, local axes and dimensions of the plan.
(()=>{
 'use strict';
 const wc=['prefWallWC','wallwc','wc'],bowls=['prefPedestal','basin','vanity','bathDouble'];
 const types=[...wc,...bowls,'shower','bathtub','bathScreen','squat','washer'];
 const metals={chrome:['Krom','#94a4ac'],black:['Mat siyah','#323b41'],brass:['Fırçalı pirinç','#b48a53']};
 const woods={oak:['Meşe','#c19769'],walnut:['Ceviz','#885e46'],sage:['Adaçayı','#778e83'],white:['Beyaz','#eeeae3']};
 const titles={washer:'Çamaşır makinesi',prefWallWC:'Asma klozet',wallwc:'Asma klozet',wc:'Ayaklı klozet',prefPedestal:'Ayaklı lavabo',basin:'Lavabo',vanity:'Lavabolu dolap',bathDouble:'Çift lavabo',shower:'Duş',bathtub:'Küvet',bathScreen:'Duş camı',squat:'Alaturka WC'};
 function models(k){
  if(k==='washer')return {front:'Önden yüklemeli'};
  if(k==='shower')return {tray:'Tekneli · kabinsiz',corner:'Teknesiz · kabinli',open:'Teknesiz · yalnız batarya',walk:'Teknesiz · sabit cam'};
  if(k==='bathScreen')return {clear:'Şeffaf',smoke:'Füme'};
  if(k==='squat')return {plain:'Seramik'};
  if(k==='vanity'||k==='bathDouble')return {soft:'Entegre lavabo',oval:'Çanak lavabo'};
  return {soft:'Yumuşak köşe',oval:'Oval'};
 }
 function choice(list,x){return typeof x==='string'&&Object.hasOwn(list,x)?x:Object.keys(list)[0]}
 function spec(f){
  const b=f.bathFinish||{};
  return {model:choice(models(f.kind),b.model),metal:choice(metals,b.metal),wood:choice(woods,b.wood)};
 }
 const tau=Math.PI*2;
 const oval=(x,y,a,b,n=24)=>Array.from({length:n},(_,i)=>[x+a*Math.cos(i*tau/n),y+b*Math.sin(i*tau/n)]);
 function rect(x,y,X,Y,r=0,front=r){
  if(!r&&!front)return [[x,y],[X,y],[X,Y],[x,Y]];
  const cap=Math.max(0,Math.min((X-x)/2-.0001,Y-y-.001));
  r=Math.min(cap,r);front=Math.min(cap,Y-y-r-.0001,front);
  const pts=[];
  for(const [i,a,b,d] of [[0,X-front,Y-front,front],[1,x+front,Y-front,front],[2,x+r,y+r,r],[3,X-r,y+r,r]]){
   for(let j=0;j<=5;j++){const t=(i+j/5)*Math.PI/2;pts.push([a+Math.cos(t)*d,b+Math.sin(t)*d])}
  }
  return pts;
 }
 const mix=(col,t)=>'#'+[1,3,5].map(i=>Math.min(255,Math.round(parseInt(col.slice(i,i+2),16)*t)).toString(16).padStart(2,'0')).join('');
 function shape(f){
  const k=f.kind,w=f.w,d=f.d,p=spec(f),round=p.model==='oval';
  const m=Math.min(w,d),half=w/2,n=k==='bathDouble'?2:1,a=w/n;
  const toilet=k==='wc'?d*.22:0;
  const seat=(s=0,t=0)=>rect(w*s,toilet+d*t,w*(1-s),d-w*s,w*.115,w*(round?.49:.29));
  const lip=(i,s=0)=>{const x=(i+.5)*a;
   if(k==='vanity'||k==='bathDouble')return round?oval(x,d*.575,a*(.365-s),d*(.365-s)):rect(i*a+a*(.105+s),d*(.225+s),i*a+a*(.895-s),d*(.92-s),m*.1);
   return rect(i*a+a*s,d*s,i*a+a*(1-s),d*(1-s),m*.115,m*(round?.49:.19));
  };
  const basin=(i,s=0)=>{
   if(k==='vanity'||k==='bathDouble')return lip(i,s+.035);
   return round?oval(half,d*.57,w*(.41-s),d*(.356-s)):rect(w*(.072+s),d*(.215+s),w*(.928-s),d*(.925-s),m*.145);
  };
  const tub=s=>round?oval(half,d/2,w*(.5-s),d*(.5-s*.62)):rect(w*s,w*s,w*(1-s),d-w*s,w*.24);
  return {k,w,d,p,m,n,a,half,seat,lip,basin,tub,toilet};
 }
 const inward=side=>({back:[0,1],front:[0,-1],left:[1,0],right:[-1,0]})[side];
 function paint(c,f,palette={},opt={}){
  if(!types.includes(f.kind))return false;
  const {k,w,d,p,m,n,a,half,seat,lip,basin,tub,toilet}=shape(f);
  const vector=typeof c.setLayer==='function',tech=opt.technical||vector;
  const ink=opt.selected?c.strokeStyle:palette.ink||'#294352',body=tech?'#fff':'#fefefd',well=tech?'#fff':'#e1ecee',metal=tech?ink:metals[p.metal][1];
  c.save();c.lineJoin='round';c.lineCap='round';c.strokeStyle=ink;
  const pen=c.lineWidth||1;
  function path(a,fill,weight=1,open=false){
   c.beginPath();a.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
   if(!open)c.closePath();
   if(fill&&!vector){c.fillStyle=fill;c.fill()}
   c.lineWidth=pen*weight;c.stroke();
  }
  const line=(x,y,X,Y,t=.77)=>path([[x,y],[X,Y]],null,t,true);
  const drain=(x,y,r)=>{if(!opt.drainOverlay)path(oval(x,y,r,r,14),metal,.7)};
  const tap=(x,y)=>{path(oval(x,y,m*.037,m*.037,12),metal,.72);path(rect(x-m*.023,y,x+m*.023,y+d*.20),body,.76)};
  if(wc.includes(k)){
   if(toilet){path(rect(0,0,w,toilet,w*.08),body);path(oval(half,toilet/2,w*.085,w*.045),metal,.6)}
   path(seat(),body,1.12);path(seat(.048,.121),body,.78);path(seat(.139,.19),well,.88);
   path(oval(half,d*.53,w*.156,d*.105),body,.6);
   for(const x of [.28,.72])path(oval(w*x,toilet+d*.072,m*.031,m*.031,10),metal,.7);
  }else if(bowls.includes(k)){
   if(['vanity','bathDouble'].includes(k)){
    path(rect(0,0,w,d,1),body);path(rect(0,d*.932,w,d),tech?body:woods[p.wood][1],.64);
   }
   for(let i=0;i<n;i++){
    const x=(i+.5)*a;path(lip(i),body);path(basin(i),well,.8);
    if(n===1){const o=BathPorts.drain(f);drain(half+o.x,d/2+o.y,m*.037)}else drain(x,d*.5,m*.037);tap(x,d*.103);
   }
  }else if(k==='washer'){
   path(rect(0,0,w,d,1.8),body);path(rect(2,2,w-2,d-8,1.4),well,.6);
   path(rect(1,d-8,w-1,d-1,.7),body,.75);line(4,d-5,w*.33,d-5);
   path(oval(w*.5,d-4.5,2,2),metal,.7);path(rect(w*.68,d-6,w-4,d-3),ink,.6);
   const o=BathPorts.drain(f);drain(half+o.x,d/2+o.y,1.7);
  }else if(k==='shower'){
   const cfg=BathPorts.connection(f),o=BathPorts.drain(f),g=BathPorts.glass(f);
   if(p.model==='tray'){
    path(rect(0,0,w,d,m*.033),body);path(rect(w*.037,d*.037,w*.963,d*.963,m*.04),well,.72);
   }else if(p.model!=='open'||opt.selected||opt.guide){
    c.save();c.setLineDash?.([3,2]);path(rect(0,0,w,d),null,.55);c.restore();
   }
   if(!opt.drainOverlay){
    const r=Math.min(4,m*.04),x=half+o.x,y=d/2+o.y;
    if(x>=0&&x<=w&&y>=0&&y<=d)path(rect(Math.max(0,x-r),Math.max(0,y-r),Math.min(w,x+r),Math.min(d,y+r),r*.2),metal,.68);
   }
   if(['corner','walk'].includes(p.model)){
    c.save();c.translate(g.flipX?w:0,g.flipY?d:0);c.scale(g.flipX?-1:1,g.flipY?-1:1);
    const end=p.model==='walk'?.62:.996;
    path(rect(w*.973,0,w*.998,d*end),metal,.84);
    if(p.model==='corner'){
     path(rect(0,d*.974,w,d*.998),metal,.84);
     for(const r of [.47,.95]){line(w*r,d*.925,w*r,d,1.1);line(w*.925,d*r,w,d*r,1.1)}
    }
    c.restore();
   }
   const x=half+cfg.local.x,y=d/2+cfg.local.y,[u,v]=inward(cfg.side);
   const a=Math.min(12,cfg.axis,cfg.length-cfg.axis),l=Math.min(24,m*.27),r=Math.min(8,m*.09,a);
   line(x-a*v+u*3,y+a*u+v*3,x+a*v+u*3,y-a*u+v*3,2);
   line(x,y,x+u*l,y+v*l,1.4);path(oval(x+u*l,y+v*l,r,r),metal,.8);
  }else if(k==='bathtub'){path(tub(0),body);path(tub(.075),well,.88);const o=BathPorts.drain(f);drain(half+o.x,d/2+o.y,m*.03);tap(half,d*.049)}
  else if(k==='bathScreen'){path(rect(0,0,w,d),well);line(0,d/2,w,d/2)}
  else {path(rect(0,0,w,d,m*.09),body);path(oval(half,d*.51,w*.155,d*.38),well);
   for(let i=2;i<9;i++)for(const x of [.07,.69])line(w*x,i*d*.1,w*(x+.24),i*d*.1,.67)}
  c.restore();return true;
 }
 function mesh(f,items,detail=true){
  if(!types.includes(f.kind))return false;
  const {k,w,d,p,m,n,a,half,seat,lip,basin,tub,toilet}=shape(f);
  const angle=(f.angle||0)*Math.PI/180,C=Math.cos(angle),S=Math.sin(angle);
  const id='display:'+f.id;
  function world([x,y,z]){
   const u=(x-half)*(f.mirror?-1:1),v=y-d/2;
   return {x:f.x+u*C-v*S,y:f.y+u*S+v*C,z};
  }
  const face=(points,color,alpha=1)=>items.push({kind:'presentationFixture',partId:id,fixtureId:f.id,schematic:true,shade:1,color,poly:points.map(world),...(alpha<1?{alpha,material:'glass'}:{})});
  const white='#f9faf9',edge='#dee5e4',inner='#dce6e7',dark='#48575a',metal=metals[p.metal][1],wood=woods[p.wood][1];
  const up=(a,z)=>a.map(([x,y])=>[x,y,z]);
  const join=(a,b,col)=>{
   for(let i=0;i<a.length;i++){const j=(i+1)%a.length;
    face([a[i],a[j],b[j],b[i]],col)}
  };
  function cap(poly,col){
   if(poly.length===4)return face(poly,col);
   const mid=poly.reduce((v,b)=>v.map((x,i)=>x+b[i]/poly.length),[0,0,0]);
   for(let j=0;j<poly.length;j++)face([mid,poly[j],poly[(j+1)%poly.length]],col);
  }
  function loft(rows,col,top=true,bottom=false){
   const rings=rows.map(([z,b])=>up(b,z));
   for(let i=1;i<rings.length;i++)join(rings[i-1],rings[i],rows[i][2]||col);
   if(top)cap(rings.at(-1),rows.at(-1)[3]||col);
   if(bottom)cap(rings[0],col);
  }
  const prism=(b,z,Z,col)=>loft([[z,b],[Z,b]],col);
  const box=(x,y,X,Y,z,Z,col)=>prism(rect(x,y,X,Y),z,Z,col);
  const post=(x,y,r,z,Z,col=metal)=>prism(oval(x,y,r,r,detail?16:10),z,Z,col);
  const pane=(x,y,X,Y,z,Z)=>face([[x,y,z],[X,Y,z],[X,Y,Z],[x,y,Z]],p.model==='smoke'?'#54696d':'#a3cdd0',p.model==='smoke'?.42:.21);
  function tap(x,y,z,h,b){
   const r=m*.032;
   post(x,y,r*1.35,z,z+1);
   post(x,y,r,z+1,z+h);
   box(x-r*.86,y,x+r*.86,y+b,z+h-2.9,z+h-.8,metal);
   post(x,y+b-r*.7,r*.73,z+h-3.7,z+h-2.8,dark);
   box(x-r*.75,y-r*.65,x+r*.75,y+b*.48,z+h+.15,z+h+1.15,metal);
  }
  if(wc.includes(k)){
   if(toilet)prism(rect(w*.03,0,w*.97,toilet,m*.07),32,77,white);
   const stand=k==='wc',base=stand?0:15;
   loft([[base,seat(.17,.01)],[base+3,seat(.141,.01)],[31,seat(.032,.01)],[36.6,seat()],[37.5,seat(.018),edge],
    [37.5,seat(.12,.176)],[33,seat(.165,.225),edge],[26,oval(half,d*.54,w*.18,d*.115),inner,'#adcbcd']],white,true,true);
   const back=toilet+d*.078;
   for(const a of [.29,.71])post(w*a,back,m*.043,37.5,39.9);
   loft([[38.5,seat(.033,.13)],[40.6,seat(.033,.13)],[41.2,seat(.055,.14)],[41.2,seat(.145,.202)],[38.5,seat(.14,.195),edge]],white,false);
   if(!stand){
    box(.225*w,.09,.775*w,.92,91,103,metal);
    for(const [x,r] of [[.415,3.9],[.614,2.65]])face(oval(w*x,97,r*w/36,r,20).map(([a,b])=>[a,1,b]),mix(metal,1.24));
   }else post(half,toilet/2,w*.063,77,77.7);
  }else if(bowls.includes(k)){
   const cabinet=k==='vanity'||k==='bathDouble',vessel=cabinet&&p.model==='oval';
   const z=vessel?73:84;
   if(cabinet){
    // Keep the ceramic bowl clear of the cabinet top.
    const capHeight=vessel?z-2:73;
    box(.035*w,0,.965*w,d*.89,30,capHeight,wood);
    if(!vessel){
     for(const x of [.035*w,.947*w])box(x,0,x+.018*w,d*.89,capHeight,z-2,wood);
     box(.035*w,0,.965*w,d*.025,capHeight,z-2,wood);
    }
    box(.01*w,d*.929,.99*w,d*.935,31,z-1,'#504a43');
    for(let j=0;j<n;j++)for(let u=0;u<2;u++){
     const lo=30+(z-32)*u/2,hi=30+(z-32)*(u+1)/2-1.25;
     box(j*a+.45,d*.92,(j+1)*a-.45,d*.994,lo,hi,wood);
     box(j*a+.45,d*.977,(j+1)*a-.45,d*.998,hi-1.65,hi,metal);
     if(detail&&p.wood!=='white')for(let q=0;q<20;q++){
      const t=lo+.38+(hi-lo-2)*q/20;
      face([[j*a+.5,d*.995,t],[(j+.98)*a,d*.995,t+.5],[(j+.98)*a,d*.995,t+.69],[j*a+.5,d*.995,t+.15]],mix(wood,.92+Math.sin(q*5)*.042));
     }
    }
    if(vessel)box(0,0,w,d,z-2,z,white);
    else{
     // Countertop surrounds the inset bowls. Keep the recesses open.
     for(let i=0;i<n;i++)join(up(rect(i*a,0,(i+1)*a,d,.3),86),up(lip(i),86),white);
     join(up(rect(0,0,w,d,.3),z-2),up(rect(0,0,w,d,.3),86),white);
    }
   }else if(k==='prefPedestal'){
    const column=r=>oval(half,d*.374,w*r,d*(r+.041));
    loft([[0,column(.175)],[4,column(.165)],[51,column(.132)],[69,column(.18)],[76,column(.295)]],white);
   }
   for(let i=0;i<n;i++){
    const x=(i+.5)*a,y=d*(k==='prefPedestal'?.57:k==='bathDouble'?.5:.55);
    const outer=lip(i),b=basin(i),bottom=vessel?74:75;
    const rings=[[86,outer],[86,b],[84,basin(i,.02),edge],[bottom+2,basin(i,.125),inner],[bottom,oval(x,y,a*.115,d*.113),inner,inner]];
    if(!cabinet||vessel)rings.unshift([vessel?73:70,lip(i,.16)],[81,lip(i,.027)],[85.4,outer]);
    loft(rings,white,true,!cabinet||vessel);
    const o=BathPorts.drain(f);
    const radius=n===1?Math.min(m*.036,half-Math.abs(o.x),d/2-Math.abs(o.y)):m*.036;
    if(radius>.001)post(n===1?half+o.x:x,n===1?d/2+o.y:y,radius,bottom,bottom+.54,metal);
    tap(x,d*.10,vessel?73:86,vessel?24:13,d*.265);
   }
  }else if(k==='washer'){
   const h=85;
   box(1,1,w-1,d-3,1,6,dark);box(0,0,w,d-2.6,5,h-2,white);box(0,0,w,d-.5,h-2,h,edge);
   box(0,d-2.6,w,d-1.8,72,82.8,white);
   box(3,d-1.8,20,d-1,76,78,edge);box(39,d-1.8,56,d-1,75,80,dark);
   box(41,d-1,46,d-.9,77,78,'#94e1d7');
   function disc(x,z,r,y,Y,col){
    const ring=j=>oval(x,z,r,r,detail?36:18).map(([a,b])=>[a,j,b]);
    join(ring(y),ring(Y),col);cap(ring(Y),col);
   }
   disc(29,77.5,3.7,d-1.8,d-.4,metal);
   disc(half,42,21,d-2.6,d-1.6,edge);disc(half,42,19,d-1.6,d-1,dark);
   disc(half,42,15,d-1,d-.5,'#36474f');disc(half,42,13,d-.5,d-.3,'#526871');
   box(half+15,d-1,half+19,d,38,46,metal);
  }else if(k==='shower'){
   const rim=Math.min(3,m*.028),tray=p.model==='tray';
   if(tray)loft([[.4,rect(0,0,w,d,rim)],[4.3,rect(0,0,w,d,rim)],[4.3,rect(rim,rim,w-rim,d-rim,rim)],[2.5,rect(2*rim,2*rim,w-2*rim,d-2*rim,rim),edge,'#e8edec']],white);
   const o=BathPorts.drain(f),cx=half+o.x,cy=d/2+o.y,base=tray?2.51:.31;
   const r=Math.min(4,.044*m),X0=n=>Math.max(0,Math.min(w,n)),Y0=n=>Math.max(0,Math.min(d,n));
   if(r>0&&cx>=0&&cx<=w&&cy>=0&&cy<=d){
    const z=tray&&Math.min(cx,w-cx,cy,d-cy)<2*rim?4.31:base;
    box(X0(cx-r),Y0(cy-r),X0(cx+r),Y0(cy+r),z,z+.22,metal);
    for(let i=-2;i<=2;i++)if(Y0(cy+r*i/3)<Y0(cy+r*(i+.22)/3))box(X0(cx-r*.75),Y0(cy+r*i/3),X0(cx+r*.75),Y0(cy+r*(i+.22)/3),z+.22,z+.28,dark);
   }
   const h=202,s=Math.min(1.55,m*.016);
   if(p.model==='corner'||p.model==='walk'){
    const g=BathPorts.glass(f),X=x=>g.flipX?w-x:x,Y=y=>g.flipY?d-y:y;
    const bar=(a,b,c,d,z,Z)=>box(X(a),Y(b),X(c),Y(d),z,Z,metal);
    const cubicle=p.model==='corner',end=cubicle?d-s:d*.62;
    pane(X(w-s),Y(0),X(w-s),Y(end),.3,h);
    for(const y of [0,end-s])bar(w-2*s,y,w,y+s,.3,h);
    if(cubicle){
     pane(X(0),Y(d-s),X(w-s),Y(d-s),.3,h);
     for(const x of [0,.48*w])bar(x,d-2*s,x+s,d,.3,h);
     bar(w-2*s,d*.48,w,d*.48+s,.3,h);
     for(const z of [.3,h-1.6]){
      bar(0,d-2*s,w,d,z,z+1.6);bar(w-2*s,0,w,d,z,z+1.6);
     }
     for(const [x,y,side] of [[w*.89,d-4*s,false],[w-4*s,d*.89,true]]){
      post(X(x),Y(y),s*.62,88,118);
      for(const z of [89,116])bar(x-s*.5,y-s*.5,x+s*.5+(side?3*s:0),y+s*.5+(side?0:3*s),z,z+1.2);
     }
    }
   }
   const cfg=BathPorts.connection(f),[u,v]=inward(cfg.side);
   const x=half+cfg.local.x,y=d/2+cfg.local.y,a=Math.min(12,cfg.axis,cfg.length-cfg.axis);
   const reach=Math.min(24,m*.27),head=Math.min(m*.105,9,a),inset=Math.min(4,m*.045);
   const at=(i,j)=>[x+i*u-j*v,y+i*v+j*u];
   const bar=(i,j,b,z,Z)=>box(...at(i,-Math.min(b,a)),...at(j,Math.min(b,a)),z,Z,metal);
   post(...at(inset,0),Math.min(1.1,m*.012,a),105,210);
   bar(inset,reach,s,208.5,210.3);
   post(...at(reach,0),head,205.5,207.25);post(...at(reach,0),Math.min(s,a),207.25,209);
   bar(inset*.4,inset*2,a,103,108);
   for(const z of [113,187])bar(0,inset,s,z,z+3);
  }else if(k==='bathScreen'){
   pane(0,d*.5,w,d*.5,0,200);box(0,0,w*.016,d,0,200,metal);box(w*.984,0,w,d,0,200,metal);
  }else if(k==='bathtub'){
   loft([[0,tub(.052)],[54,tub(0)],[56,tub(.012)],[56,tub(.074)],[52,tub(.088),edge],[9,tub(.144),inner,inner]],white);
   const o=BathPorts.drain(f);const radius=Math.min(m*.026,half-Math.abs(o.x),d/2-Math.abs(o.y));if(radius>.001)post(half+o.x,d/2+o.y,radius,9,9.6);tap(half,d*.024,56,11,d*.15);
  }else{
   prism(rect(0,0,w,d,m*.072),.5,3,white);prism(oval(half,d*.51,w*.166,d*.38),3,3.2,dark);
   for(let i=2;i<9;i++)for(const x of [.07,.69])box(w*x,d*i*.1,w*(x+.24),d*(i*.1+.03),3,3.6,edge);
  }
  return true;
 }
 function furnish(items){for(const f of G.fixtures||[])mesh(f,items,false)}
 window.BathFittings={paint,mesh,types,metals,woods,titles,spec,models,furnish};
})();
