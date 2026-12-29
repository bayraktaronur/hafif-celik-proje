// Fixture coordinates are in cm from the centre. +x follows the product, +y faces the user.
window.BathPorts=(()=>{
 'use strict';
 const sides=['back','right','front','left'],labels=['Üst','Sağ','Alt','Sol'];
 const wc=f=>['prefWallWC','wallwc','wc'].includes(f.kind);
 const wet=f=>wc(f)||['shower','washer','prefPedestal','basin','vanity','bathDouble','squat'].includes(f.kind);
 const round=x=>+x.toFixed(4);
 function coords(f,x,y,inverse=false){
  const a=(f.angle||0)*Math.PI/180,c=Math.cos(a),s=Math.sin(a),m=f.mirror?-1:1;
  if(inverse)return {x:round(m*((x-f.x)*c+(y-f.y)*s)),y:round((y-f.y)*c-(x-f.x)*s)};
  return {x:round(f.x+c*x*m-s*y),y:round(f.y+c*y+s*x*m)};
 }
 const name=(f,side)=>labels[((Math.round((f.angle||0)/90)+sides.indexOf(side)*(f.mirror?-1:1))%4+4)%4];
 const span=(f,side)=>['back','front'].includes(side)?f.w:f.d;
 function edge(f,side,axis){
  const x=axis-f.w/2,y=axis-f.d/2;
  return side==='back'?{x,y:-f.d/2}:side==='front'?{x,y:f.d/2}:side==='left'?{x:-f.w/2,y}:{x:f.w/2,y};
 }
 function wall(f,side,axis=span(f,side)/2){
  const p=edge(f,side,axis),at=coords(f,p.x,p.y);
  for(const s of G.segs||[]){
   if(s.tip==='veranda')continue;
   const a=getNode(s.n1),b=getNode(s.n2);if(!a||!b)continue;
   const len=Math.hypot(b.x-a.x,b.y-a.y);if(!len)continue;
   const ux=(b.x-a.x)/len,uy=(b.y-a.y)/len;
   const v=(at.x-a.x)*ux+(at.y-a.y)*uy,dist=(at.y-a.y)*ux-(at.x-a.x)*uy;
   if(v<-.01||v>len+.01||Math.abs(Math.abs(dist)-s.k/2)>.06)continue;
   const l=edge(f,side,0),r=edge(f,side,span(f,side)),u=coords(f,l.x,l.y),z=coords(f,r.x,r.y);
   if(Math.abs((z.y-u.y)*ux-(z.x-u.x)*uy)>.02)continue;
   if(Math.abs((f.y-a.y)*ux-(f.x-a.x)*uy)<Math.abs(dist)+.01)continue;
   const cut=G.elemanlar?.find(o=>o.segId===s.id&&v>=o.t*len-.01&&v<=o.t*len+o.en+.01);
   return {s,at,cut,v,delta:cut?round(v-cut.t*len-cut.en/2):null};
  }
  return null;
 }
 const vas=o=>o?.tip_==='pencere'&&(o.penTip==='vasistas'||o.catalogId==='v');
 function connection(f){
  const wash=f.kind==='washer',raw=f.bathPort||{};
  const side=!wash&&sides.includes(raw.side)?raw.side:'back',length=span(f,side);
  const axis=Number.isFinite(raw.axis)?raw.axis:length*(wash?.25:.35);
  const local=edge(f,side,axis),w=wall(f,side,axis);
  const label=wash?'Makine su girişi':'Duş bataryası';
  return {side,length,axis,local,pos:coords(f,local.x,local.y),wall:w,label,
   title:label+' · '+name(f,side)+' duvar',issue:!w?'Seçili kenar duvara dayanmıyor.':w.cut?'Bağlantı kapı veya pencere açıklığında.':''};
 }
 function issue(f){
  if(wc(f)){
   const h=wall(f,'back');
   if(!h?.s.dis)return 'Klozet için önce dış duvarı ve vasistas altını kontrol edin.';
   if(!vas(h.cut))return 'Klozet dış duvarda. Vasistas altı yerleşimini kontrol edin.';
   if(Math.abs(h.delta)>.05)return 'Klozet vasistas aksından '+Math.abs(h.delta).toLocaleString('tr-TR')+' cm kayık.';
  }
  if(['shower','washer'].includes(f.kind))return connection(f).issue;
  return '';
 }
 function drain(f){
  const o=f._outlet??window.FoundationUI?.fixtureDrain(f);
  return o||{x:0,y:0};
 }
 function resize(f,w,d){
  const x=(w-f.w)/2,y=(d-f.d)/2;
  const left=wall(f,'left'),right=wall(f,'right'),rear=wall(f,'back'),front=wall(f,'front');
  const center=coords(f,left?x:right?-x:0,rear?y:front?-y:0);
  return {...f,...center,w,d};
 }
 // Keep the glass opposite the service walls, even if the mixer switches sides.
 function glass(f){
  if(f._glass)return f._glass;
  const side=connection(f).side;
  return {flipX:side==='right'||(side!=='left'&&!wall(f,'left')&&!!wall(f,'right')),
   flipY:side==='front'||(side!=='back'&&!wall(f,'back')&&!!wall(f,'front'))};
 }
 function corner(f){
  // A selected corner follows the product when rotated or mirrored.
  const ax=wall(f,'right')&&!wall(f,'left')?1:-1,ay=wall(f,'front')&&!wall(f,'back')?1:-1;
  const sx=f.bathPort?.cornerX||ax,sy=f.bathPort?.cornerY||ay;
  const xside=sx===1?'right':'left',yside=sy===1?'front':'back';
  const x=name(f,xside),y=name(f,yside);
  return {sx,sy,x,y,dual:!!wall(f,xside)&&!!wall(f,yside),
   at:(a,b)=>({x:round(sx*(f.w/2-a)),y:round(sy*(f.d/2-b))}),
   from:o=>[round(f.w/2-sx*o.x),round(f.d/2-sy*o.y)]};
 }
 function near(f){
  return corner(f).at(Math.min(20,f.w/2),Math.min(20,f.d/2));
 }
 return {corner,near,wc,wet,coords,name,sides,span,wall,vas,connection,issue,drain,resize,glass};
})();
