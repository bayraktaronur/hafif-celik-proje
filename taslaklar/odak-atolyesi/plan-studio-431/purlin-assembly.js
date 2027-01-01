/* Plan Studio | Omega aşık. Input section coordinates and cuts in mm,
   scene in cm. This module builds surfaces for RoofStudio, not a second viewer. */
(function(){
 'use strict';
 const {P,U}={"P":[[-48,0],[-33.08597,0],[-32.72232,0.02212],[-32.36403,0.08816],[-32.01639,0.19715],[-31.68452,0.34747],[-31.37332,0.5369],[-31.08738,0.76267],[-30.83092,1.02143],[-30.60771,1.30937],[-30.42105,1.62225],[-30.27369,1.95544],[-30.18653,2.19012],[-29.18319,10.15622],[-25.31192,15.31407],[-24.30858,23.28017],[-20.43731,28.43802],[-18.72631,33.04456],[-18.57895,33.37775],[-18.39229,33.69063],[-18.16908,33.97857],[-17.91262,34.23733],[-17.62668,34.4631],[-17.31548,34.65253],[-16.98361,34.80285],[-16.63597,34.91184],[-16.27768,34.97788],[-15.91403,35],[-10.5,35],[-10.18911,34.65693],[-9.82028,34.37707],[-9.40618,34.17001],[-8.96099,34.04287],[-8.5,34],[-8.03901,34.04287],[-7.59382,34.17001],[-7.17972,34.37707],[-6.81089,34.65693],[-6.5,35],[6.5,35],[6.81089,34.65693],[7.17972,34.37707],[7.59382,34.17001],[8.03901,34.04287],[8.5,34],[8.96099,34.04287],[9.40618,34.17001],[9.82028,34.37707],[10.18911,34.65693],[10.5,35],[15.91403,35],[16.27768,34.97788],[16.63597,34.91184],[16.98361,34.80285],[17.31548,34.65253],[17.62668,34.4631],[17.91262,34.23733],[18.16908,33.97857],[18.39229,33.69063],[18.57895,33.37775],[18.72631,33.04456],[20.43731,28.43802],[24.30858,23.28017],[25.31192,15.31407],[29.18319,10.15622],[30.18653,2.19012],[30.27369,1.95544],[30.42105,1.62225],[30.60771,1.30937],[30.83092,1.02143],[31.08738,0.76267],[31.37332,0.5369],[31.68452,0.34747],[32.01639,0.19715],[32.36403,0.08816],[32.72232,0.02212],[33.08597,0],[48,0]],"U":[[-14.5,-54.44782],[-14.5,-58.44782],[-14.56815,-58.96546],[-14.76795,-59.44782],[-15.08579,-59.86203],[-15.5,-60.17987],[-15.98236,-60.37967],[-16.5,-60.44782],[-23.5,-60.44782],[-24.01764,-60.37967],[-24.5,-60.17987],[-24.91421,-59.86203],[-25.23205,-59.44782],[-25.43185,-58.96546],[-25.5,-58.44782],[-25.5,-49.42582],[-25.47706,-49.12378],[-25.40877,-48.82866],[-25.29669,-48.54724],[-25.14339,-48.28597],[-24.9524,-48.05086],[-24.72809,-47.84728],[-18.27191,-42.82445],[-18.0476,-42.62087],[-17.85661,-42.38575],[-17.70331,-42.12449],[-17.59123,-41.84307],[-17.52294,-41.54795],[-17.5,-41.2459],[-17.5,-19.20191],[-17.52294,-18.89987],[-17.59123,-18.60475],[-17.70331,-18.32333],[-17.85661,-18.06206],[-18.0476,-17.82695],[-18.27191,-17.62337],[-24.72809,-12.60054],[-24.9524,-12.39696],[-25.14339,-12.16185],[-25.29669,-11.90058],[-25.40877,-11.61916],[-25.47706,-11.32404],[-25.5,-11.022],[-25.5,-2],[-25.43185,-1.48236],[-25.23205,-1],[-24.91421,-0.58579],[-24.5,-0.26795],[-24.01764,-0.06815],[-23.5,0],[23.5,0],[24.01764,-0.06815],[24.5,-0.26795],[24.91421,-0.58579],[25.23205,-1],[25.43185,-1.48236],[25.5,-2],[25.5,-11.022],[25.47706,-11.32404],[25.40877,-11.61916],[25.29669,-11.90058],[25.14339,-12.16185],[24.9524,-12.39696],[24.72809,-12.60054],[18.27191,-17.62337],[18.0476,-17.82695],[17.85661,-18.06206],[17.70331,-18.32333],[17.59123,-18.60475],[17.52294,-18.89987],[17.5,-19.20191],[17.5,-41.2459],[17.52294,-41.54795],[17.59123,-41.84307],[17.70331,-42.12449],[17.85661,-42.38575],[18.0476,-42.62087],[18.27191,-42.82445],[24.72809,-47.84728],[24.9524,-48.05086],[25.14339,-48.28597],[25.29669,-48.54724],[25.40877,-48.82866],[25.47706,-49.12378],[25.5,-49.42582],[25.5,-58.44782],[25.43185,-58.96546],[25.23205,-59.44782],[24.91421,-59.86203],[24.5,-60.17987],[24.01764,-60.37967],[23.5,-60.44782],[16.5,-60.44782],[15.98236,-60.37967],[15.5,-60.17987],[15.08579,-59.86203],[14.76795,-59.44782],[14.56815,-58.96546],[14.5,-58.44782],[14.5,-54.44782]]};
 const C=RoofCore,R=RoofStudio,L=LoadingCore,$=id=>document.getElementById(id);
 const fmt=n=>n.toLocaleString('tr-TR',{maximumFractionDigits:3});
 const blue='#3689cf',orange='#df8136',grey='#abb7be';
 const lightP=P.filter((p,i)=>i===0||i===P.length-1||Math.hypot(p[0]-P[i-1][0],p[1]-P[i-1][1])>2||i+1<P.length&&Math.hypot(p[0]-P[i+1][0],p[1]-P[i+1][1])>2);
 // Shell thickness follows the bisector at each fold; short arcs retain their tangents.
 function skin(path,thick){
  return path.map(([y,z],i)=>{
   const a=path[Math.max(i-1,0)],b=path[Math.min(i+1,path.length-1)];
   const u=i?Math.atan2(z-a[1],y-a[0]):Math.atan2(b[1]-z,b[0]-y),v=i+1===path.length?u:Math.atan2(b[1]-z,b[0]-y);
   const k=thick/(2*(1+Math.cos(u-v)));
   return [y-(Math.sin(u)+Math.sin(v))*k,z+(Math.cos(u)+Math.cos(v))*k];
  });
 }
 function sheet(out,path,t,a,b,at,color,meta){
  const top=skin(path,t),bottom=t?skin(path,-t):null;
  function face(poly,shade){out.push({...meta,color,shade,poly})}
  function side(p,q,shade){
   const A=at(a,...p),B=at(a,...q),D=at(b,...p),E=at(b,...q);
   face([A,B,E,D],shade);
  }
  for(let i=1;i<top.length;i++){
   const p=top[i-1],q=top[i],cos=Math.abs(q[0]-p[0])/Math.hypot(q[0]-p[0],q[1]-p[1]);
   side(p,q,.72+.28*cos);
   if(!bottom)continue;
   const h=bottom[i-1],k=bottom[i];
   side(k,h,.64+.2*cos);
   for(const x of [a,b])face([at(x,...p),at(x,...h),at(x,...k),at(x,...q)],.52);
  }
  if(bottom)for(const i of [0,path.length-1])side(top[i],bottom[i],.55);
 }
 function part(out,path,width,len0,len1,at,color,kind,asikId){
  sheet(out,path,width,len0,len1,at,color,{kind,asikId});
 }
 function box(out,at,x0,x1,y0,y1,z0,z1,color,kind){
  const pts=[z0,z1].flatMap(z=>[[x0,y0],[x1,y0],[x1,y1],[x0,y1]].map(([x,y])=>at(x,y,z)));
  for(const ids of [[0,1,2,3],[4,7,6,5],[0,4,5,1],[1,5,6,2],[2,6,7,3],[3,7,4,0]])out.push({kind,color,poly:ids.map(i=>pts[i]),shade:ids[0]===4?1:.83});
 }
 function screw(out,at,z){
  const pos=(r,a,h)=>at(r*Math.cos(a),40+r*Math.sin(a),z+h);
  function ring(n,h1,h2,r1,r2){
   for(let j=0;j<n;j++){
    const a=2*Math.PI*j/n,b=2*Math.PI*(j+1)/n;
    const poly=[pos(r1,a,h1),pos(r2,a,h2),pos(r2,b,h2),pos(r1,b,h1)];
    if(!r2)poly.splice(2,1);
    out.push({poly,kind:'purlinScrew',color:'#83919b',shade:.94});
   }
  }
  ring(12,-25,-20,.12,2.2);ring(12,-20,0,2.2,2.2);
  for(let h=-19;h<0;h+=1.6){ring(12,h,h+.45,2.24,2.75);ring(12,h+.45,h+.8,2.75,2.24)}
  ring(24,0,.8,5.65,5.65);ring(24,.8,.8,5.65,0);ring(6,.8,4.3,4.55,4.55);ring(6,4.3,4.3,4.55,0)
 }
 function example(run,kind,lift,board,fastener){
  const out=[],a=-Math.atan(Math.abs(run.slope)),c=Math.cos(a),s=Math.sin(a);
  const pos=(x,y,z)=>({x:x/10,y:(y*c-z*s)/10,z:12+(y*s+z*c)/10});
  if(kind==='joint'){
   // Isolated cut ends. Span of superposition is 200 mm, with no claim
   // about the field location, nested fit or which end is placed on top.
   const rise=lift?84:41;
   part(out,P,.8,-214,100,pos,blue,'purlinA');
   part(out,P,.8,-100,214,(x,y,z)=>pos(x,y,z+rise),orange,'purlinB');
   for(const x of [-100,100])for(let z=1;z<rise-2;z+=8)box(out,pos,x-.6,x+.6,44,45,z,z+4,'#425365','lapGuide');
   return out;
  }
  const level=lift?54:0;
  part(out,U,1,-112,112,(y,x,z)=>pos(x,y,z-.5),grey,'trussU');
  part(out,P,.8,-74,175,(x,y,z)=>pos(x,y,z+.4+level),blue,'omegaPurlin');
  if(board){const bottom=level+35.8+(lift?34:0);box(out,pos,87,175,-89,89,bottom,bottom+12,'#c7a672','purlinOSB')}
  if(fastener)screw(out,pos,level+.8+(lift?31:0));
  return out;
 }
 // The model uses centimetres, the section and head normal are in millimetres.
 const chordNormalMm=36.3;
 function seatDepth(z,slope){
  return layerDepth(z)+chordNormalMm/10*Math.hypot(1,slope);
 }
 function layerDepth(z){
  return C.layers(z,!!G.opt.osb).reduce((d,l)=>d+(l.id==='osb'?1.2:.08),.12)
 }
 // Use a point on the unextended portion: the recessed return can sit
 // under a higher neighbouring roof. Never infer the plane from that return.
 function frame(run,z,faces){
  const dx=(run.q.x-run.p.x)*10/run.lengthMm,dy=(run.q.y-run.p.y)*10/run.lengthMm;
  const slope=run.slope,cos=1/Math.hypot(1,slope),sin=slope*cos;
  let f=null;
  for(const t of [.5,.1,.9,.01,.99]){
   const p={x:run.p.x+t*(run.q.x-run.p.x),y:run.p.y+t*(run.q.y-run.p.y)};
   // A zero-offset station may lie exactly on the polygon boundary.
   // Probe 0.01 mm uphill for membership only. Keep the actual centreline.
   const step=.001*Math.sign(slope);
   const inside={x:p.x-dy*step,y:p.y+dx*step};
   f=faces.find(v=>v.zoneId===run.zoneId&&Math.abs(-dy*v.a+dx*v.b-slope)<.00001&&
    (C.pointIn(v.poly,p)||C.pointIn(v.poly,inside)));
   if(f)break;
  }
  if(!f)return null;
  const top=C.height(f,run.p)-layerDepth(z);
  return (x,y,h)=>{
   const q=h-35.4,side=cos*y-sin*q;
   return {x:run.p.x+(x*dx-side*dy)/10,y:run.p.y+(x*dy+side*dx)/10,z:top+(y*sin+q*cos)/10};
  };
 }
 function upperChords(out,z,faces){
  const corner=[2,3,4].includes(z.compound?.version)||z.porch?.type==='single';
  const local=(corner?C.zoneFaces(z):faces.filter(f=>f.zoneId===z.id)).map(f=>({f,points:f.poly.map(p=>C.untransform(z,p))}));
  const trusses=RoofWorkflow.trusses(z),seen=new Set();
  for(const truss of trusses){
   const x=C.untransform(z,truss.p).x;
   // The outside head is dimensioned to its outer face.
   const center=z.compound?.version===3?(Math.abs(x)<.001?2.55:Math.abs(x-z.w)<.001?z.w-2.55:x):x;
   if(corner&&truss.role!=='Yavru'){
    const ends=[truss.p,truss.q].map(p=>C.untransform(z,p).y),start=Math.min(...ends),end=Math.max(...ends);
    // The axis span is retained in the schedule. Clip the lower U at the finished wall.
    const limit=z.porch?.type==='single'?Math.min(end,z.d-(z.porch.band||0)):end;
    const pt=(d,w,h)=>({...C.transform(z,{x:center+w/10,y:start+d/10}),z:z.wallTop+h/10});
    part(out,[[-25.5,60],[-25.5,0],[25.5,0],[25.5,60]],0,0,(limit-start)*10-(truss.role==='Ana'||truss.crossing?25.5:0),pt,grey,'trussU',z.id+'-'+x);
   }
   if(window.SteelTruss)SteelTruss.members(out,z,truss,faces,layerDepth(z),part);
   // A shared head is continuous beneath the clipped cover. Keep the two
   // full main chords and add only the inward slope of the smaller gable.
   const chords=truss.bayJoin||truss.bayOuter||(G.roofs.length===2&&trusses.some(t=>t.bayJoin||t.bayOuter))
    ?C.zoneFaces(z).map(f=>({f,points:f.poly.map(p=>C.untransform(z,p))})):local.slice();
   if(truss.bayJoin){
    const join=truss.bayJoin;
    chords.push({f:join.plane,points:[{x,y:join.from},{x,y:join.to}],join});
   }
   if(truss.returnChord){
    const [a,b]=truss.returnChord,up=truss.p.x>z.x+z.compound.t.left+z.compound.t.wall;
    const slope=(up?1:-1)*z.pitch/100;
    // Only the inner half is additional. The outer slope belongs to both spans.
    chords.push({f:{a:0,b:slope,c:z.h+z.fasciaDepth-slope*(z.y+(up?a:b))},points:[{x,y:a},{x,y:b}]});
   }
   for(const {f,points,join} of chords){
    const yy=[];
    points.forEach((p,i)=>{
     const q=points[(i+1)%points.length];
     if(Math.abs(x-p.x)<1e-5)yy.push(p.y);
     if((p.x-x)*(q.x-x)<0)yy.push(p.y+(x-p.x)*(q.y-p.y)/(q.x-p.x));
    });
    if(yy.length<2)continue;
    let a=Math.min(...yy),b=Math.max(...yy);
    if(corner){
     const ends=[truss.p,truss.extension||truss.q].map(p=>C.untransform(z,p).y);
     a=Math.max(a,Math.min(...ends));
     // Stop against the inner face of the crossing 51 mm U.
     if(z.porch?.type==='single')b=Math.min(b,z.d-(z.porch.band||0));
     b=Math.min(b,Math.max(...ends)-(truss.role==='Ana'||truss.crossing?2.55:0));
    }
    if(b-a<.001)continue;
    const key=[x,a,b].map(n=>n.toFixed(3)).join('/');
    if(seen.has(key))continue;seen.add(key);
    const p=C.transform(z,{x,y:a}),q=C.transform(z,{x,y:b}),slope=(C.height(f,q)-C.height(f,p))/(b-a);
    const cos=1/Math.hypot(1,slope),sin=slope*cos,top=C.height(f,p)-layerDepth(z);
    const pt=(d,w,h)=>{
     const n=h-chordNormalMm;
     if(join){
      // End the internal U at the underside of the continuous U. This
      // clips the displayed section, not a workshop cut-length allowance.
      const end=10*(b-a)/cos;
      const peak=join.atStart?0:end;
      const atPeak=C.transform(z,{x,y:a+(peak*cos-n*sin)/10});
      const above=(top-C.height(join.common,atPeak)+layerDepth(z))*10+peak*sin+n*cos+(chordNormalMm+60)/cos;
      const trim=Math.min(end,Math.max(0,above/(2*Math.abs(sin))));
      d=join.atStart?Math.max(trim,d):Math.min(end-trim,d);
     }
     if(corner)return {...C.transform(z,{x:center+w/10,y:a+d*cos/10}),z:top+(d*sin+n/cos)/10};
     return {...C.transform(z,{x:x+w/10,y:a+(d*cos-n*sin)/10}),z:top+(d*sin+n*cos)/10};
    };
    part(out,[[-14,-60],[-25.5,-60],[-25.5,-48],[-17.5,-41],[-17.5,-19],[-25.5,-12],[-25.5,0],[25.5,0],[25.5,-12],[17.5,-19],[17.5,-41],[25.5,-48],[25.5,-60],[14,-60]],0,0,10*(b-a)/cos,pt,grey,'trussU',z.id+'-'+x);
   }
  }
 }
 function overview(layout,m,which){
  const out=[],faces=m.structureFaces??m.faces,used=new Set();let missing=0;
  const zones=new Map(G.roofs.map(z=>[z.id,z]));
  for(const r of layout.runs){
   const zone=zones.get(r.zoneId),pos=frame(r,zone,faces);
   if(!pos){missing++;continue}
   used.add(zone);
   if(which!==r.id){
    part(out,lightP,0,0,r.lengthMm,pos,'#899fae','omegaPurlin',r.id);continue;
   }
   const plan=L.purlinLap20(r.lengthMm);
   if(!plan){missing++;continue}
   let start=0,visible=0;
   for(let j=0;j<plan.pieces;j++){
    const end=start+(j===plan.pieces-1?plan.lastMm:j<plan.n4200?4200:3000);
    const cut=j<plan.joints?end-plan.lapMm:end;
    // In overview show the shared interval once, without coplanar skins.
    part(out,P,.8,visible,cut,pos,blue,'omegaPurlin',r.id);
    if(cut<end)part(out,P,.8,cut,end,pos,orange,'overlap',r.id);
    start=cut;visible=end;
   }
  }
  // A missing purlin schedule must not hide an existing rectangular gable's trusses.
  if(which===null)for(const z of G.roofs){
   if(z.type==='besik'&&(!z.outline||z.outline.length===4)&&!z.autoBay&&!z.attachment&&
      !z.childJoin&&faces.some(f=>f.zoneId===z.id))used.add(z);
  }
  for(const z of zones.values())if([2,3,4].includes(z.compound?.version)||z.porch?.type==='single')used.add(z);
  for(const z of used)upperChords(out,z,faces);
  return {items:out,missing};
 }
 const parent=$('roof-panel-model'),wrap=document.createElement('section');
 wrap.id='omegaAssembly';wrap.className='roof-task-section';wrap.hidden=true;
 wrap.innerHTML=`
 <button type="button" id="omegaInspect" aria-pressed="false" aria-expanded="false" aria-controls="omegaBody">Omega aşık · 3D incele</button>
 <div id="omegaBody" hidden>
  <div class="oa-modes"><button type="button" data-oa="roof">Çatıda</button><button type="button" data-oa="seat">Montaj</button><button type="button" data-oa="joint">Ek yeri</button></div>
  <label for="oaRun">Aşık hattı</label><select id="oaRun"></select>
  <div class="oa-legend" id="oaLegend"></div>
  <div id="oaDetail">
   <label><input type="checkbox" id="oaLift"> Parçaları ayır</label>
   <label id="oaBoardBox"><input type="checkbox" id="oaBoard"> OSB</label>
   <label id="oaFixBox"><input type="checkbox" id="oaFix"> Vida örneği</label>
  </div>
  <div id="oaDrawing" aria-live="polite" hidden></div>
  <div id="oaLine" aria-live="polite"></div>
  <div id="oaTotals"></div>
  <small id="oaScope"></small>
  <details id="oaSection"><summary>Kesit · 96 × 35 × 0,8 mm</summary>
    <svg viewBox="-58 -44 116 55" role="img" aria-label="96 milimetre en, 35 milimetre yükseklik, üstte iki kanal">
      <path d="M-48 5H48 M-48 3V7 M48 3V7 M52 0V-35 M50 0H54 M50 -35H54" stroke="#91a9b7" stroke-width=".5" fill="none"/>
      <polyline points="${P.map(([y,z])=>y+','+(-z)).join(' ')}" fill="none" stroke="#68bafa" stroke-width=".8"/>
      <text x="0" y="-13" fill="currentColor" text-anchor="middle" font-size="6">35 mm</text>
      <text x="0" y="3" fill="currentColor" text-anchor="middle" font-size="5">96 mm</text>
    </svg>
    <small>Galvaniz sac · Kanal eksenleri arası 17 mm</small>
  </details>
 </div>`;
 const css=document.createElement('style');
 css.textContent=`
 #roofDialog #omegaAssembly{padding:12px 16px;margin:0;display:grid;grid-template-columns:minmax(0,1fr);gap:10px;border-bottom:1px solid #344958}
 #omegaAssembly #omegaInspect{width:100%;border-color:#4a7d92;color:#bae7fa;background:#1b3545;font-weight:600}
 #omegaAssembly #omegaBody{display:grid;gap:9px;font-size:12px;font-variant-numeric:tabular-nums}
 #omegaAssembly .oa-modes{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}
 #omegaAssembly .oa-modes button{padding:7px 2px;font-size:12px}
 #omegaAssembly .oa-modes button[aria-pressed=true]{background:#245575;color:#fff;border-color:#65b3e9}
 #omegaAssembly #oaRun{width:100%;min-width:0;font-size:12px}
 #omegaAssembly #oaDetail,#omegaAssembly .oa-legend{display:flex;align-items:center;gap:7px 12px;flex-wrap:wrap}
 #omegaAssembly #oaDetail label{display:flex;flex-direction:row;align-items:center;gap:4px;font-size:12px}
 #omegaAssembly #oaDetail input{width:auto;margin:0;padding:0;min-height:0;accent-color:#70baa7}
 #omegaAssembly .oa-legend span:before{content:'';display:inline-block;width:14px;height:3px;background:#5db4fe;margin:0 5px 3px 0}
 #omegaAssembly .oa-legend span+span:before{background:#f49042}
 #omegaAssembly .oa-legend span.frame:before{background:#a7bac3}
 #omegaAssembly #oaDrawing{padding:9px 10px;background:#122531;border-radius:8px;display:grid;gap:5px;color:#c1d6e5}
 #omegaAssembly #oaDrawing strong{font-size:12px;color:#eef6ff}
 #omegaAssembly .oa-distance{color:#91dfc8}
 #omegaAssembly .oa-check{color:#ffd090;line-height:1.45}
 #omegaAssembly #oaLine{color:#e3eef5;line-height:1.6;overflow-wrap:anywhere}
 #omegaAssembly #oaTotals{display:grid;grid-template-columns:1fr auto;gap:5px;padding:9px 0;border-top:1px solid #334756;border-bottom:1px solid #334756}
 #omegaAssembly #oaTotals b{text-align:right;color:#91dfc8}
 #omegaAssembly small{line-height:1.45;font-size:11px;color:#accaD9}
 #omegaAssembly summary{color:#bde1f0;cursor:pointer}
 #omegaAssembly svg{width:100%;display:block;max-height:126px}
 #omegaAssembly[hidden],#omegaAssembly [hidden]{display:none!important}`;
 document.head.append(css);parent.querySelector('header').after(wrap);
 let active='',saved=null,scene=null,currentRun='',lastModel=null,layout=null,keyNo=0;
 const buttons=[...wrap.querySelectorAll('[data-oa]')];
 function leave(){
  if(saved)R.assemblyCamera(saved);
  active='';scene=saved=null;
  $('omegaInspect').setAttribute('aria-expanded','false');$('omegaInspect').setAttribute('aria-pressed','false');
  $('omegaInspect').textContent='Omega aşık · 3D incele';$('omegaBody').hidden=true;
 }
 function planCamera(){
  const zone=G.roofs.find(z=>z.id===layout?.runs.find(r=>r.id===currentRun)?.zoneId)||G.roofs[0];
  return {yaw:(395-(zone?.angle||0))%360,pitch:39,projection:'parallel',panX:0,panY:0,zoom:1}
 }
 function show(kind){
  if(!kind){leave();R.render();return}
  if(!saved)saved=R.getCamera();
  active=kind;
  R.assemblyCamera(kind==='roof'?planCamera():{yaw:kind==='seat'?303:322,pitch:19,projection:'parallel',panX:0,panY:0,zoom:1});
  R.render();
 }
 // Local station numbers differ from project-wide run numbers. Shared
 // runs keep both station references; an unmeasured slope is labelled.
 function renderDrawing(run){
  const host=$('oaDrawing');
  host.replaceChildren();host.hidden=!run?.drawingRefs?.length;
  if(host.hidden)return;
  const z=G.roofs.find(t=>t.id===run.zoneId),spans=z.purlinDrawing.spans;
  const add=(tag,text,cls='')=>{
   const el=document.createElement(tag);el.className=cls;el.textContent=text;host.append(el);return el;
  };
  const mm=n=>n.toLocaleString('tr-TR',{maximumFractionDigits:2})+' mm';
  add('strong','Makas üzerinde aşık aksları');
  for(const {band,index,side} of run.drawingRefs){
   const s=spans[band],a=s.stationsMm,mirror=s.measured!=='both'&&s.measured!==side;
   const span=(s.hi-s.lo)*5*Math.hypot(1,z.pitch/100);
   const x=d=>13+210*d/span,y=d=>49-36*d/span;
   add('div',(s.label||'Kesit '+(band+1))+' · '+(mirror?'Karşı eğimden simetri':'AutoCAD ölçüsü')+' · '+(index+1)+' / '+a.length);
   const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
   svg.setAttribute('viewBox','0 0 236 70');svg.setAttribute('role','img');
   svg.setAttribute('aria-label','Saçaktan '+mm(a[index])+' uzaklıktaki aşık aksı');
   const draw=(type,attr,label)=>{
    const el=document.createElementNS(svg.namespaceURI,type);
    for(const [k,v] of Object.entries(attr))el.setAttribute(k,v);
    if(label)el.textContent=label;svg.append(el);
   };
   draw('path',{d:'M10 49 L223 13 L230 15',stroke:'#95aebf','stroke-width':3,fill:'none'});
   for(const [i,d] of a.entries())if(i!==index)draw('circle',{cx:x(d),cy:y(d)-3,r:2.5,fill:'#bed2e1',stroke:'#1b3545'});
   const u=x(a[index]),h=y(a[index])-3;
   draw('circle',{cx:u,cy:h,r:5,fill:'#67d5ff',stroke:'#102732','stroke-width':1.4});
   draw('path',{d:'M'+u+' '+(h+5)+'V55 H13',fill:'none',stroke:'#67d5ff','stroke-dasharray':'3 2'});
   const style={fill:'#c9dae7','font-size':10};
   draw('text',{...style,x:3,y:67},'Saçak');
   draw('text',{...style,x:229,y:8,'text-anchor':'end'},'Mahya');
   draw('text',{...style,x:119,y:67,'text-anchor':'middle',fill:'#91dfc8'},mm(a[index]));
   host.append(svg);
   add('div',index?'Önceki akstan '+mm(a[index]-a[index-1]):'İlk aks · saçaktan '+mm(a[0]),'oa-distance');
  }
  if(run.headReachMm>0)add('small','Özel baş aksına kadar '+mm(run.headReachMm)+' hat boyuna dahil.');
  if(run.returnMm>0)add('div','Duvara dönüş '+mm(run.returnMm)+' net boya dahil. Aşık ucu ayrıca ölçülmemiş, montaj öncesi teyit edin.','oa-check');
  if(run.continuous)add('small','Ortak aks · metrajda tek hat');
 }

 function sync(mode,m,prefab){
  const eligible=mode==='3d'&&prefab&&G.roofs.length>0;
  wrap.hidden=!eligible;
  if(!eligible){leave();return}
  if(!active)return;
  const osb=!!G.opt.osb;
  if(lastModel!==m){
   layout=C.purlinRuns(G.roofs,m,osb,true);lastModel=m;
   $('oaRun').replaceChildren(...layout.runs.map(r=>new Option(r.label+' · '+fmt(r.lengthMm/10)+' cm',r.id)));
   if(!layout.runs.some(r=>r.id===currentRun)){
    const front=layout.runs.filter(r=>r.lengthMm>4200&&!r.continuous&&r.slope<0);
    currentRun=(front[Math.floor(front.length/2)]||layout.runs.find(r=>r.lengthMm>4200)||layout.runs[0])?.id||'';
    if(active==='roof')R.assemblyCamera(planCamera());
   }
  }
  const r=layout.runs.find(t=>t.id===currentRun);
  renderDrawing(r);
  $('oaRun').value=currentRun;$('oaRun').disabled=!r;
  $('omegaInspect').setAttribute('aria-pressed','true');$('omegaInspect').setAttribute('aria-expanded','true');
  $('omegaInspect').textContent='Yapı modeline dön';$('omegaBody').hidden=false;
  const plan=r&&L.purlinSchedule(layout.runs,true).get(r.id);
  if(!plan||(!plan.joints&&active==='joint')){active='roof';R.assemblyCamera(planCamera())}
  for(const b of buttons){b.disabled=!plan||b.dataset.oa==='joint'&&!plan.joints;b.setAttribute('aria-pressed',String(active===b.dataset.oa))}
  $('oaDetail').hidden=active==='roof';$('oaFixBox').hidden=active!=='seat';
  const hasBoard=r&&C.layers(G.roofs.find(z=>z.id===r.zoneId),osb).some(l=>l.id==='osb');
  $('oaBoardBox').hidden=active!=='seat'||!hasBoard;
  const seat=active==='seat',joint=active==='joint',isRoof=active==='roof';
  $('oaLegend').innerHTML=seat?'<span>Omega aşık</span><span class="frame">Makas dış U</span>':joint?'<span>Parça A</span><span>Parça B</span>':'<span>Seçili hat</span><span>Örnek ek</span>';
  $('oaLegend').hidden=!plan;
  if(!plan){scene=null;$('oaLine').textContent='Bu çatıda otomatik aşık yerleşimi yok.';$('oaTotals').hidden=true;$('oaScope').textContent=layout.pending[0]?.reason||'Hat boyunu kontrol edin.';return}
  const cut=[];
  if(plan.n4200>(plan.n3000?0:1))cut.push((plan.n4200-(plan.n3000?0:1))+' × 420');
  if(plan.n3000>1)cut.push((plan.n3000-1)+' × 300');
  cut.push(fmt(plan.lastMm/10));
  $('oaLine').textContent=plan.half?L.halfText(plan):fmt(plan.lengthMm/10)+' cm net · '+(plan.joints?plan.joints+' ek × 20 cm':'Eksiz')+' · Kesim '+cut.join(' + ')+' cm';
  const sums=L.purlinLapSummary(layout.runs);
  const key=JSON.stringify([active,r.id,$('oaLift').checked,$('oaBoard').checked,$('oaFix').checked,G.trussOverrides,G.nodes,G.segs]);
  if(!scene||scene.model!==m||scene.signature!==key){
   const view=isRoof?overview(layout,m,r.id):{items:example(r,active,$('oaLift').checked,hasBoard&&$('oaBoard').checked,$('oaFix').checked),missing:0};
   const hint=seat?'Omega aşık · 96 × 35 × 0,8 mm · Örnek oturma ve bağlantı':joint?'İki kesim ucu · 20 cm ortak uzunluk · Parçalar karşılaştırma için ayrıldı':'Çelik makas iç düzeni referanstır · Omega aşık · '+r.label+' · '+fmt(r.lengthMm/10)+' cm · Turuncu ek konumları örnek';
   scene={...view,model:m,signature:key,key:++keyNo,close:!isRoof,hint};
  }
  const missing=layout.pending.length+sums.invalid;
  $('oaTotals').hidden=false;
  $('oaTotals').innerHTML=[[(missing?'Kısmi · ':'')+sums.lines+' hat',fmt(sums.lengthMm/1000)+' m'],[sums.joints+' ek','+ '+fmt(sums.overlapMm/1000)+' m'],...(sums.shortMm?[['Cumba kesim farkı','− '+fmt(sums.shortMm/1000)+' m']]:[]),['Bindirmeli',fmt(sums.requiredMm/1000)+' m'],['Stok',fmt(sums.totalMm/1000)+' m'],['420 / 300 cm',sums.n4200+' / '+sums.n3000+' boy']].map(([k,v])=>'<span>'+k+'</span><b>'+v+'</b>').join('');
  $('oaScope').textContent=(layout.pending.find(p=>p.zoneId===r.zoneId)?.reason||'')+' '+(missing?'Kontrol bekleyen bölüm var. ':'')+(scene.missing?scene.missing+' hat görüntülenemedi. ':'')+(G.opt.purlinLap20?'20 cm yükleme hesabı açık. ':'20 cm deneme · Yükleme listesinde açılabilir. ')+(plan.half?'Model hat boyunu gösterir. Cumba için bir boydan iki parça kesilir.':'Artanlar başka hatlarda kullanılmadı.')+(seat&&$('oaFix').checked?' 5,5 × 25 mm vida temsili.':'');
 }
 $('omegaInspect').onclick=()=>show(active?'':'roof');
 for(const b of buttons)b.onclick=()=>show(b.dataset.oa);
 function pick(id){
  if(!active||!layout.runs.some(r=>r.id===id))return;
  currentRun=id;
  if(active==='joint'&&!L.purlinLap20(layout.runs.find(r=>r.id===id).lengthMm).joints)show('roof');else R.render();
 }
 $('oaRun').onchange=e=>pick(e.target.value);
 for(const id of ['oaLift','oaBoard','oaFix'])$(id).onchange=()=>R.render();
 for(const id of ['roofCutaway','roofHide','roofStrips'])$(id).addEventListener('click',leave,true);
 $('roofDialog').addEventListener('close',leave);
 function profile(z,t,m){
  const data=window.SteelTruss?.shape(z,t,m.structureFaces??m.faces,layerDepth(z));
  return data&&{...data,channel:SteelTruss.channel,inner:SteelTruss.inner};
 }
 window.PurlinAssembly={seatDepth,layerDepth,sectionMm:()=>lightP.map(a=>a.slice()),widthMm:Math.max(...P.map(p=>p[0]))-Math.min(...P.map(p=>p[0])),profile,overview,sync,leave,pick,current:()=>scene};
})();
