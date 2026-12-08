/* Explicit drawing dimensions, stored with annotations and exported through the plan renderer. */
(function(){
 const $=id=>document.getElementById(id);let mode=null,points=[],preview=null,editing=null;
 const button=document.createElement('button');button.id='t-dimension';button.className='t';button.textContent='↔ Ölçülendir';document.querySelector('.tool-group').append(button);
 const dialog=document.createElement('dialog');dialog.id='dimensionDialog';dialog.style.cssText='background:#192334;color:#d6e6ef;border:1px solid #40566b;border-radius:12px;padding:24px';dialog.innerHTML='<form><h3>Ölçülendir</h3><label>Ölçü türü <select id="dimensionKind"><option value="horizontal">Yatay</option><option value="vertical">Dikey</option><option value="aligned">Hizalı / çapraz</option><option value="diameter">Çap · Ø</option></select></label><p>İki nokta seçin, ardından ölçünün yerini tıklayın.<br>Çap için çemberin karşılıklı iki ucunu seçin.</p><label id="dimensionOffsetLabel">Ölçü uzaklığı · cm <input id="dimensionOffset" type="number" step="0.1" value="20"></label><p><button class="sib" type="submit">Uygula</button> <button class="sib" type="button" id="dimensionCancel">İptal</button></p></form>';document.body.append(dialog);
 function edit(a){TextNotes.cancel();mode=null;points=[];preview=null;editing=a||null;$('dimensionKind').value=a?.dimKind||'horizontal';$('dimensionOffset').value=a?.dimOffset||0;$('dimensionOffsetLabel').hidden=!a;dialog.showModal();}
 button.onclick=()=>edit();$('dimensionCancel').onclick=()=>dialog.close();dialog.querySelector('form').onsubmit=e=>{e.preventDefault();const kind=$('dimensionKind').value;if(editing){Studio.edit(()=>{editing.dimKind=kind;editing.dimOffset=+$('dimensionOffset').value;});}else{mode=kind;points=[];setTool('dimension');snap=null;cycle=0;Studio.toast('Köşe, panel ucu veya H merkezini seçin. Tab: yakın noktayı değiştir · Alt: serbest · Esc: iptal.');}dialog.close();cv.focus();};
 function geometry(a){const t=a.angle*Math.PI/180,p={x:a.x,y:a.y},q={x:a.x+a.w*Math.cos(t),y:a.y+a.w*Math.sin(t)},raw=a.dimOffset||0;let half=0;
 // Keep the same wall-face clearance as automatic dimension rows at every zoom.
 const dx=q.x-p.x,dy=q.y-p.y,L=Math.hypot(dx,dy);if(L)for(const s of G.segs){const A=getNode(s.n1),B=getNode(s.n2);if(!A||!B)continue;const cross=n=>Math.abs((n.x-p.x)*dy-(n.y-p.y)*dx)/L,along=n=>((n.x-p.x)*dx+(n.y-p.y)*dy)/L;if(cross(A)<.01&&cross(B)<.01&&Math.max(along(A),along(B))>=0&&Math.min(along(A),along(B))<=L)half=Math.max(half,s.k/2);}
 const o=Math.sign(raw||1)*Math.max(Math.abs(raw),half+16/sc());let u,v,value;
 if(a.dimKind==='horizontal'){u={x:p.x,y:p.y+o};v={x:q.x,y:p.y+o};value=Math.abs(q.x-p.x);}else if(a.dimKind==='vertical'){u={x:p.x+o,y:p.y};v={x:p.x+o,y:q.y};value=Math.abs(q.y-p.y);}else{const n={x:-Math.sin(t),y:Math.cos(t)};u={x:p.x+n.x*o,y:p.y+n.y*o};v={x:q.x+n.x*o,y:q.y+n.y*o};value=a.w;}return {p,q,u,v,value};}
 function paint(a,selected){const g=geometry(a),dx=g.v.x-g.u.x,dy=g.v.y-g.u.y,L=Math.hypot(dx,dy);if(L<.001)return;const ux=dx/L,uy=dy/L;ctx.save();ctx.strokeStyle=DIM.ext;ctx.lineWidth=1;ctx.beginPath();for(const [p,q]of [[g.p,g.u],[g.q,g.v]]){const c=toCv(p.x,p.y),d=toCv(q.x,q.y);ctx.moveTo(c.x,c.y);ctx.lineTo(d.x,d.y);}ctx.stroke();_dimLine(g.u.x,g.u.y,ux,uy,uy,-ux,0,L,0,0,(a.dimKind==='diameter'?'Ø ':'')+fmtCm(g.value),selected?DIM.sel:DIM.txt,false);ctx.restore();}
 function hit(a,p){const {u,v}=geometry(a),dx=v.x-u.x,dy=v.y-u.y,L=dx*dx+dy*dy,t=L?Math.max(0,Math.min(1,((p.x-u.x)*dx+(p.y-u.y)*dy)/L)):0;return Math.hypot(p.x-u.x-t*dx,p.y-u.y-t*dy)<8/sc();}
 let snap=null,near=[],cycle=0,lastPointer=null;
 function candidates(){
  const out=[],add=(x,y,label)=>{if(!out.some(p=>Math.hypot(p.x-x,p.y-y)<.001&&p.label===label))out.push({x,y,label});};
  if(isPref()){
   const A=pfAnaliz();
   for(const r of A.runs){
    const at=(d,label)=>add(r.ax+r.ux*d,r.ay+r.uy*d,label),limits=pfDimensionRange(r,A);
    at(limits[0],'Dış uç / birleşim');at(limits[1],'Dış uç / birleşim');
    for(const p of r.slots){at(p.a,'Panel ucu');at(p.b,'Panel ucu');}
   }
   for(const b of A.bag){
    const n=b.nid?getNode(b.nid):b.run?{x:b.run.ax+b.run.ux*b.pos,y:b.run.ay+b.run.uy*b.pos}:null;if(!n)continue;
    if(['H','H3','X'].includes(b.tip))add(n.x,n.y,b.tip==='H'?'H merkezi':b.tip==='H3'?'Üçlü H merkezi':'Dörtlü H merkezi');
    if(b.tip==='kose'){const q=pfKoseRect(b.nid,parseFloat(b.k)||10);for(const x of [q.x,q.x+q.w])for(const y of [q.y,q.y+q.h])add(x,y,'Köşe dış sınırı');add(n.x,n.y,'Köşe merkezi');}
   }
  }else for(const n of G.nodes)add(n.x,n.y,'Duvar ucu');
  return out;
 }
 function snapPoint(p,free=false,index=0){
  near=free?[]:candidates().map(q=>({...q,d:Math.hypot(q.x-p.x,q.y-p.y)})).filter(q=>q.d<=12/sc()).sort((a,b)=>a.d-b.d||Number(b.label.includes('H merkezi'))-Number(a.label.includes('H merkezi')));
  // Coincident references are one target; prefer the physical H name.
  near=near.filter((q,i)=>!near.slice(0,i).some(v=>Math.hypot(v.x-q.x,v.y-q.y)<.001));
  snap=near.length?near[index%near.length]:null;return snap?{x:snap.x,y:snap.y}:p;
 }
 function point(e){const r=cv.getBoundingClientRect(),p=toCm(e.clientX-r.left,e.clientY-r.top);if(lastPointer&&Math.hypot(p.x-lastPointer.x,p.y-lastPointer.y)*sc()>2)cycle=0;lastPointer=p;return points.length===2?p:snapPoint(p,e.altKey,cycle);}
 function make(p){const a=points[0],b=points[1]||p,dx=b.x-a.x,dy=b.y-a.y,t=Math.atan2(dy,dx);let offset=0;if(points.length===2)offset=mode==='horizontal'?p.y-a.y:mode==='vertical'?p.x-a.x:-(p.x-a.x)*Math.sin(t)+(p.y-a.y)*Math.cos(t);return {id:'dim-'+crypto.randomUUID(),shape:'line',dimKind:mode,dimOffset:offset,divide:false,x:a.x,y:a.y,w:Math.hypot(dx,dy),h:0,angle:(t*180/Math.PI+360)%360,size:12,text:'',style:'solid',color:'#a9dce8',showDims:true};}
 const stop=e=>{e.preventDefault();e.stopImmediatePropagation();};window.addEventListener('mousedown',e=>{if(e.target!==cv||e.button!==0||G.tool!=='dimension'||!mode)return;stop(e);const p=point(e);if(points.length<2){if(points.length&&Math.hypot(p.x-points[0].x,p.y-points[0].y)<.01)return;points.push(p);Studio.toast(points.length===1?'İkinci ölçü noktasını seçin.':'Ölçünün yerini tıklayın.');}else{const a=make(p);Studio.edit(()=>G.annotations.push(a));mode=null;points=[];preview=null;setTool('sec');draw();}},true);
 window.addEventListener('mousemove',e=>{if(e.target===cv&&G.tool==='dimension'&&mode){const p=point(e);if(points.length)preview=make(p);draw();}},true);
 window.addEventListener('keydown',e=>{if(e.key==='Tab'&&mode&&points.length<2&&lastPointer&&near.length){stop(e);cycle++;const p=snapPoint(lastPointer,false,cycle);if(points.length)preview=make(p);draw();return;}if(e.key==='Escape'&&mode){stop(e);mode=null;points=[];preview=null;setTool('sec');draw();}},true);
 const drawBase=drawElemanlar;window.drawElemanlar=function(){drawBase();if(!TH.export&&G.tool==='dimension'){if(preview)paint(preview,true);if(snap&&points.length<2){const p=toCv(snap.x,snap.y);ctx.save();ctx.strokeStyle='#70e0db';ctx.fillStyle='#70e0db';ctx.lineWidth=1.5;ctx.strokeRect(p.x-5,p.y-5,10,10);ctx.font='12px sans-serif';ctx.fillText(snap.label+(near.length>1?' · Tab: diğer nokta':''),p.x+12,p.y-12);ctx.restore();}}};
 window.PlanDimensions={edit,paint,hit,geometry,candidates,snapPoint};
})();
