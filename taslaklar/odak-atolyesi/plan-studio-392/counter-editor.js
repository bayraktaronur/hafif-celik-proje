/* Countertop grip editing. Geometry is the persisted source of truth. */
(()=>{
 'use strict';
 const $=id=>document.getElementById(id),copy=o=>structuredClone(o);
 let drag=null;
 function params(c){
  const a=c.runs[0].angle*Math.PI/180,u={x:Math.cos(a),y:Math.sin(a)},o={...c.points[0]},q=c.points.at(-1),sign=((q.x-o.x)*-u.y+(q.y-o.y)*u.x)>=0?1:-1,v={x:-u.y*sign,y:u.x*sign};
  const local=p=>({x:(p.x-o.x)*u.x+(p.y-o.y)*u.y,y:(p.x-o.x)*v.x+(p.y-o.y)*v.y});
  const ps=c.points.map(local),side=ps.length===8?'u':ps.length===4?'none':local(c.runs[1]).x<c.runs[0].length/2?'start':'end';
  return {o,u,v,side,L:c.runs[0].length,R:c.runs[1]?.length||0,R2:c.runs[2]?.length||180,D:ps.length===8?ps[4].y:ps.length===4?ps[2].y:side==='start'?ps[2].y:ps[1].x-ps[3].x};
 }
 // Preserve the *outer back edge* of the selected run. Rebuilding a return
 // around its centre would move its back away from the wall on depth edits.
 function straight(c,index){
  const p=params(c);
  const right=index===2||(index===1&&p.side==='end');
  const a=index?p.v:p.u,b=index?{x:p.u.x*(right?-1:1),y:p.u.y*(right?-1:1)}:p.v;
  const o=right?c.points[1]:p.o,r=c.runs[index];
  const world=(t,n)=>({x:o.x+a.x*t+b.x*n,y:o.y+a.y*t+b.y*n});
  const result={...copy(c),points:[world(0,0),world(r.length,0),world(r.length,p.D),world(0,p.D)],runs:[copy(r)]};
  for(const field of ['styles','details','widths','hoods','towers','corners']){
   if(!result.cabinets?.[field])continue;
   if(field==='corners'){delete result.cabinets.corners;continue}
   const kept=Object.entries(result.cabinets[field]).filter(([k])=>k.startsWith(index+'-'));
   result.cabinets[field]=Object.fromEntries(kept.map(([k,v])=>['0'+k.slice(k.indexOf('-')),v]));
  }
  return result;
 }
 function preferred(c){
  const items=(G.fixtures||[]).filter(f=>CounterFit.appliance(f)&&CounterFit.inside(f,c));
  const rank=i=>{
   const top=straight(c,i);
   return items.reduce((score,f)=>score+(CounterFit.inside(f,top)?1+(f.locked?100:0)+(['sink','sinkDouble'].includes(f.kind)?10:0):0),0);
  };
  return c.runs.map((r,i)=>({i,score:rank(i)})).sort((a,b)=>b.score-a.score)[0].i;
 }
 function make(c,values){
  if(values.side==='none'&&c.runs.length>1&&values.keep!=null){
   const next=make(straight(c,+values.keep),{...values,keep:null});
   CounterFit.checkCounter(c,next);
   return next;
  }
  const p=params(c),L=Number(values.L??p.L),R=Number(values.R??p.R),D=Number(values.D??p.D),side=values.side??p.side,R2=Number(values.R2??p.R2);
  if(![L,R,D].every(Number.isFinite)||D<20||D>150||L<Math.max(60,D)||L>10000||(side!=='none'&&(R<=D||R>10000))||(side==='u'&&(!Number.isFinite(R2)||R2<=D||R2>10000||L<=2*D)))throw Error('Derinlik 20–150 cm; kollar derinlikten kısa olamaz.');
  const o={...p.o};if(p.side==='end'){o.x+=p.u.x*(p.L-L);o.y+=p.u.y*(p.L-L);}
  const world=([x,y])=>({x:o.x+p.u.x*x+p.v.x*y,y:o.y+p.u.y*x+p.v.y*y});
  const ps=side==='u'?[[0,0],[L,0],[L,R2],[L-D,R2],[L-D,D],[D,D],[D,R],[0,R]]:side==='none'?[[0,0],[L,0],[L,D],[0,D]]:side==='start'?[[0,0],[L,0],[L,D],[D,D],[D,R],[0,R]]:[[0,0],[L,0],[L,R],[L-D,R],[L-D,D],[0,D]];
  const out={...copy(c),points:ps.map(world),runs:[{...world([L/2,D/2]),angle:c.runs[0].angle,length:L}]};
  if(side!=='none')out.runs.push({...world([side==='end'?L-D/2:D/2,R/2]),angle:(Math.atan2(p.v.y,p.v.x)*180/Math.PI+360)%360,length:R});
  if(side==='u')out.runs.push({...world([L-D/2,R2/2]),angle:(Math.atan2(p.v.y,p.v.x)*180/Math.PI+360)%360,length:R2});
  CounterFit.checkCounter(c,out);
  return out;
 }
 function selected(){return G.seciliTip==='counter'&&(G.counters||[]).find(c=>c.id===G.secili?.id);}
 function handles(c){
  const m=window.KitchenLayout?.model(c);
  if(m?.linked&&m.flat)return [{...m.world(m.side<0?0:m.L,m.D/2),key:'L',dock:true}];
  const p=params(c),world=(x,y)=>({x:p.o.x+p.u.x*x+p.v.x*y,y:p.o.y+p.u.y*x+p.v.y*y});return [{...world(p.side==='end'?0:p.L,p.D/2),key:'L'},...(p.side==='none'?[]:[{...world(p.side==='end'?p.L-p.D/2:p.D/2,p.R),key:'R'}]),...(p.side==='u'?[{...world(p.L-p.D/2,p.R2),key:'R2'}]:[])];}
 function commit(c,next){const id=c.id;Studio.edit(()=>{const i=G.counters.findIndex(x=>x.id===id);if(i>=0){KitchenLayout.resize(c,next);G.counters[i]=next;G.secili=next;G.seciliTip='counter';}});updateSidebar();draw();}
 function start(e,p){const c=selected();if(!c||G.tool!=='sec')return false;const h=handles(c).find(h=>Math.hypot(h.x-p.x,h.y-p.y)*sc()<12);if(!h)return false;drag={c:copy(c),h,p:params(c),next:copy(c),error:''};e.preventDefault();e.stopImmediatePropagation();return true;}
 function mouse(e){const r=cv.getBoundingClientRect();return toCm(e.clientX-r.left,e.clientY-r.top);}
 window.addEventListener('mousemove',e=>{if(!drag)return;const m=mouse(e),p=drag.p,axis=drag.h.key==='L'?p.u:p.v,sign=drag.h.key==='L'&&p.side==='end'?-1:1,base=p[drag.h.key];
  let length=Math.round((base+sign*((m.x-drag.h.x)*axis.x+(m.y-drag.h.y)*axis.y))*10)/10;
  if(drag.h.dock){
   const info=KitchenLayout.model(drag.c);
   const target={x:info.f.x+m.x-drag.h.x,y:info.f.y+m.y-drag.h.y};
   const fit=KitchenLayout.move(info,target);
   drag.next=fit?.c||null;drag.error=fit?'':'Duvar veya ürün sınırı';
   draw();e.preventDefault();e.stopImmediatePropagation();return;
  }
  length=window.KitchenSnap?.length(drag.c,drag.h.key,length,e.altKey)??length;
  try{drag.next=make(drag.c,{[drag.h.key]:length});drag.error='';}catch(err){drag.error=err.message;drag.next=null;}draw();e.preventDefault();e.stopImmediatePropagation();},true);
 window.addEventListener('mouseup',e=>{if(!drag)return;const d=drag;drag=null;if(d.next&&JSON.stringify(d.next)!==JSON.stringify(d.c))commit(d.c,d.next);else draw();if(d.error)Studio.toast(d.error,true);e.preventDefault();e.stopImmediatePropagation();},true);
 window.addEventListener('keydown',e=>{if(drag&&e.key==='Escape'){drag=null;draw();e.preventDefault();e.stopImmediatePropagation();}},true);
 window.addEventListener('blur',()=>{if(drag){drag=null;draw();}});
 const base=window.drawElemanlar;window.drawElemanlar=function(){base();if(TH.export)return;const c=drag?.next||selected();if(!c)return;ctx.save();ctx.strokeStyle=drag?.error?'#ed8585':'#88d9c3';ctx.fillStyle='#162733';ctx.lineWidth=2;
  if(drag?.next){ctx.beginPath();c.points.forEach((p,i)=>{const q=toCv(p.x,p.y);i?ctx.lineTo(q.x,q.y):ctx.moveTo(q.x,q.y);});ctx.closePath();ctx.stroke();}
  ctx.font='13px sans-serif';for(const h of handles(c)){const q=toCv(h.x,h.y);ctx.fillRect(q.x-6,q.y-6,12,12);ctx.strokeRect(q.x-6,q.y-6,12,12);const text=(h.key==='L'?(c.runs.length===1?'Uzunluk ':'Ana kol '):h.key==='R2'?'İkinci dönüş ':'Dönüş ')+fmtCm(params(c)[h.key]).replace('.',',')+' cm';
  ctx.save();ctx.lineJoin='round';ctx.lineWidth=3;ctx.strokeStyle='#fff';ctx.strokeText(text,q.x+12,q.y-12);ctx.fillStyle='#103d3a';ctx.fillText(text,q.x+12,q.y-12);ctx.restore();ctx.fillStyle='#162733';}ctx.restore();};
 const sidebar=window.updateSidebar;
 window.updateSidebar=function(){
  sidebar();
  const c=selected();if(!c)return;
  $('sbSel').style.display='block';
  const p=params(c),host=$('sbSelIc'),multi=c.runs.length>1;
  const cm=v=>Number(v.toFixed(4)).toLocaleString('tr-TR',{maximumFractionDigits:4});
  const label=(r,i)=>{
   const direction=Math.abs(Math.cos(r.angle*Math.PI/180))>.7?'Yatay':'Dikey';
   return direction+' · '+cm(r.length)+' cm ('+['ana kol','dönüş','ikinci dönüş'][i]+')';
  };
  const input=(id,n)=>'<input id="'+id+'" type="number" step="any" min="0" value="'+Number(n.toFixed(6))+'" required>';
  host.innerHTML='<div class="sb-t">Mutfak tezgâhı · '+(p.side==='none'?'Düz':p.side==='u'?'U':'L')+'</div>'+
   '<form id="counterEdit"><label>Biçim<select id="ceSide"><option value="none">Düz</option><option value="start">L · başlangıç</option><option value="end">L · bitiş</option><option value="u">U · iki dönüş</option></select></label>'+
   '<label id="ceKeepBox">Kalacak kol<select id="ceKeep">'+c.runs.map((r,i)=>'<option value="'+i+'">'+label(r,i)+'</option>').join('')+'</select></label>'+
   '<label><span id="ceName">Ana kol</span> · cm'+input('ceL',p.L)+'</label>'+
   '<label id="ceReturn">Dönüş kolu · cm'+input('ceR',p.R||180)+'</label>'+
   '<label id="ceReturn2">İkinci dönüş · cm'+input('ceR2',p.R2)+'</label>'+
   '<label>Derinlik · cm'+input('ceD',p.D)+'</label>'+
   '<p id="ceError" role="alert" style="color:#af3917"></p><button class="sib" type="submit">Ölçüleri uygula</button></form>'+
   '<p id="ceHelp"></p><button class="sib" id="ceDelete">Tezgâhı sil</button>';
  const side=$('ceSide'),keep=$('ceKeep'),length=$('ceL'),ret=$('ceR'),second=$('ceR2'),err=$('ceError');
  side.value=p.side;keep.value=String(multi?preferred(c):0);
  let straightMode=false,mainValue=length.value;
  function update(){
   const flat=side.value==='none';
   if(flat&&multi&&!straightMode){
    mainValue=length.value;
    if(mainValue==='0'&&p.side!=='u')keep.value='1';
    if(ret.value==='0'&&p.side!=='u')keep.value='0';
   }
   if(multi&&flat)length.value=Number(c.runs[+keep.value].length.toFixed(6));
   if(multi&&!flat&&straightMode)length.value=+mainValue>0?mainValue:p.L;
   straightMode=flat;
   $('ceName').textContent=flat?'Uzunluk':'Ana kol';
   $('ceKeepBox').hidden=keep.disabled=!flat||!multi;
   $('ceReturn').hidden=ret.disabled=flat;
   $('ceReturn2').hidden=second.disabled=side.value!=='u';
   $('ceHelp').textContent=flat&&multi?'Seçtiğiniz kol aynı duvarda kalır. Diğer koldaki ürünleri önce bu kola taşıyın.':'Uzunluğu değiştirmek için uçtaki kareyi sürükleyin. Esc ile iptal edebilirsiniz.';
   err.textContent='';
  }
  side.onchange=keep.onchange=update;update();
  host.querySelectorAll('input,select').forEach(i=>i.style.cssText='display:block;width:100%;box-sizing:border-box;padding:10px;margin:6px 0 12px;border:1px solid #40566b;border-radius:6px;background:#111d27;color:#dfebf3');
  $('counterEdit').onsubmit=e=>{
   e.preventDefault();
   try{
    let which=side.value,L=+length.value,k=+keep.value;
    // A zero leg on an L is a removal gesture, not a zero-length run.
    if(multi&&p.side!=='u'&&which!=='u'){
     if(!L){which='none';k=1;L=p.R;}
     else if(which!=='none'&&!+ret.value){which='none';k=0;}
    }
    commit(c,make(c,{side:which,keep:k,R2:+second.value,L,R:+ret.value,D:+$('ceD').value}));
   }catch(ex){err.textContent=ex.message;}
  };
  $('ceDelete').onclick=()=>Studio.edit(()=>{G.counters=G.counters.filter(x=>x.id!==c.id);G.secili=null;G.seciliTip=null;});
 };
 const stepBox=document.createElement('label');stepBox.textContent='Duvar taşıma adımı';const step=document.createElement('select');step.id='wallMoveStep';step.innerHTML='<option value="62.75">Yarım panel · 62,75 cm</option><option value="125.5">Tam panel · 125,5 cm</option><option value="0">Serbest</option><option value="0.1">1 mm</option><option value="1">1 cm</option><option value="5">5 cm</option><option value="10">10 cm</option>';const defaultStep=isPref()?62.75:1;let stored=defaultStep;try{stored=Number(window.tabMemory.getItem('prefabrikten.odak.wallMoveStep.v2.'+draftSystem)??defaultStep);}catch{}step.value=[0,.1,1,5,10,62.75,125.5].includes(stored)?stored:defaultStep;step.onchange=()=>{try{window.tabMemory.setItem('prefabrikten.odak.wallMoveStep.v2.'+draftSystem,step.value);}catch{}};step.style.cssText='display:block;width:100%;padding:8px;margin:8px 0';stepBox.append(step);$('singleWallMove').prepend(stepBox);
 window.CounterEditor={params,make,handles,start};window.WallMoveStep={round:n=>+step.value?Math.round(n/+step.value)*+step.value:n,
  constrain(W,raw,off){
   const unit=+step.value;if(!isPref()||![62.75,125.5].includes(unit)||W.groupIds.some(id=>getSeg(id)?.tip==='veranda'))return off;
   // The delta is measured from the original wall, preserving its corner allowances.
   // Existing H/centre magnets must not replace an explicit full/half panel step.
   const lo=Math.ceil((W.lo-.000001)/unit),hi=Math.floor((W.hi+.000001)/unit);
   const count=lo<=hi?Math.max(lo,Math.min(hi,Math.round(raw/unit))):0,value=count*unit;
   W.alignNode=null;W.moduler=0;W.makasEk=value?{off:value,kind:'H',tam:unit===125.5,label:Math.abs(count)+' × '+fmtCm(unit)+' cm panel'}:null;
   return value;
  }};
})();
