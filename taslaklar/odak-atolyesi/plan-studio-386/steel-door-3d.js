/* Supplied door assemblies. Only the prototype renderer calls this adapter. */
(function(){
 'use strict';
 const colors={steelFrame:'#675c53',steelLeaf:'#8a7664',steelInset:'#b19a83',hardware:'#bcc4ca'};
 // Display swatch only. The finish code for the order is RAL 9001.
 const sheetFinish={tone:'RAL 9001',hex:'#efebdc'};
 // Use the supplied sheet assembly as the datum, in cm. Only the centre
 // span stretches. Keep the folds, jambs and all fittings at source scale.
 function fittedSheet({o,r,height,style,surfaces,parts,warnings,original}){
  const e=o.e,W=original?.width||o.b-o.a,H=+e.yuk,pair=style==='double',panic=style==='panic';
  const sources=(window.OtherDoorSTLModels||[]).filter(m=>m.family==='sheet');
  const m=sources.find(x=>x.height===height)||sources[0];
  const wall=Number(r.items.find(i=>i.seg.id===e.segId)?.seg.k)||10;
  const reverse=!!r.items.find(i=>i.seg.id===e.segId)?.rev;
  const swing=kapiYan(e)*(reverse?-1:1);
  const flip=(e.mentese?kapiMen(e)==='b':(e.hand||e.catalogId?.split('-').pop())==='sag')!==reverse;
  const meta=original?.meta||{kind:'opening',doorFamily:'sheet',doorStyle:style,partId:'opening:'+e.id,openingId:e.id,
   finish:sheetFinish.tone,frontSide:panic?-swing:swing,hingeSide:flip?1:-1,
   source:m?.source,schematic:true,productionReady:false};
  if(!m||W<(pair?50:26)||H<55){
   warnings.add('Sac kapı ölçüsünü ve kaynak modeli kontrol edin.');return false
  }
  const world=([u,z,d])=>{
   const x=(o.a+o.b)/2+(flip?-1:1)*(u-W/2),y=d*swing;
   return {x:r.ax+r.ux*x-r.uy*y,y:r.ay+r.uy*x+r.ux*y,z:o.z+z}
  };
  function face(material,detail,pts,color=sheetFinish.hex,leafIndex=null){
   surfaces.push({...meta,poly:pts.map(world),material,detail,leafIndex,color,alpha:1})
  }
  function box(mat,detail,x,X,z,Z,y,Y,color){
   const plane=d=>[[x,z,d],[X,z,d],[X,Z,d],[x,Z,d]],a=plane(y),b=plane(Y);
   face(mat,detail,a,color);face(mat,detail,b,color);
   a.forEach((p,i)=>{const j=(i+1)%4;face(mat,detail,[p,a[j],b[j],b[i]],color)})
  }
  const leaf=m.parts.find(p=>p.material==='doorLeaf');
  const frame=m.parts.find(p=>p.material==='doorFrame');
  const sourceW=m.frameWidth,sourceH=m.frameHeight;
  const left=leaf.min[0]-m.frameMinX,right=leaf.max[0]-m.frameMinX;
  const end=pair?W/2-.15:W-left,inside=original?m.wallCenterY-frame.max[1]:wall/2,bottom=leaf.min[2],top=H-(sourceH-leaf.max[2]);
  const atDepth=y=>inside+frame.max[1]-y;
  const back=atDepth(leaf.max[1]),front=atDepth(leaf.min[1]);
  const stretch=(x,a,b,pad)=>x<pad?x:x>a-pad?b-(a-x):pad+(x-pad)*(b-2*pad)/(a-2*pad);
  const hardware='#879298',dark='#37434a';
  const verts=m.vertices;
  for(let i=0;i<verts.length;i+=9){
   const id=m.partIds[i/9],part=m.parts[id],mat=part.material;
   if(mat==='panel')continue;
   const casing=mat==='doorFrame',fitting=mat==='hardware',hinge=fitting&&part.max[0]<m.centerX;
   if(original&&(!fitting||hinge))continue;
   const pts=[];
   for(let j=i;j<i+9;j+=3){
    const x=verts[j]-m.frameMinX,z=verts[j+2];
    const u=casing?stretch(x,sourceW,W,6):fitting?x+(hinge?0:end-right):
     left+stretch(x-left,right-left,end-left,5);
    const v=fitting?z+part.heightAnchor*(H/sourceH-1):stretch(z,sourceH,H,9);
    pts.push([u,v,atDepth(verts[j+1])])
   }
   const detail=casing?'frame':hinge?'hinge':fitting?'handle':'leaf';
   if(!original)face(mat,detail,pts,fitting?hardware:sheetFinish.hex,casing?null:0);
   if(pair&&!casing&&(!fitting||hinge))
    face(mat,detail,pts.map(([x,z,y])=>[W-x,z,y]),fitting?hardware:sheetFinish.hex,1);
   if(!panic&&fitting&&!hinge)
    face(mat,'handle',pts.map(([x,z,y])=>[x,z,back+front-y]),hardware,0);
  }
  // Lining joins the front casing to the rear face of the panel.
  for(const x of [0,W-left+.12])box('doorFrame','lining',x,x+left-.12,0,H,-inside,inside);
  box('doorFrame','lining',left-.12,W-left+.12,top+.1,H,-inside,inside);
  box('doorFrame','sill',left-.12,W-left+.12,0,bottom-.1,-inside,inside);
  // A narrow shadow gap keeps the leaf edges legible on a light finish.
  const trim=(x,X,z,Z)=>box('hardware','rebate',x,X,z,Z,front-.35,front-.06,'#696654');
  trim(left-.36,left,bottom,top);trim(W-left,W-left+.36,bottom,top);
  trim(left-.36,W-left+.36,top,top+.33);
  if(original)return true;
  if(pair){
   box('doorTrim','meeting',W/2-1.2,W/2+1.2,bottom+.15,top-.15,back-.23,back+.01);
   box('hardware','seal',W/2-.14,W/2+.14,bottom+.15,top-.15,back,front-.02,dark);
   box('doorTrim','overlap',W/2+.17,W/2+2.6,bottom+.1,top-.1,front,front+.38);
   box('hardware','joint',W/2-.35,W/2+.19,bottom+.15,top-.15,front+.01,front+.34,'#645f4d');
   box('hardware','rearJoint',W/2-1.55,W/2-1.01,bottom+.15,top-.15,back-.27,back-.05,'#645f4d');
  }
  if(panic){
   // The push bar is on the side opposite the direction of the swing.
   const z=H*.5,L=left+5.7,R=end-5.7;
   const hbox=(name,l,r,b,t,d,D,c)=>box('hardware',name,l,r,z+b,z+t,back-D,back-d,c);
   for(const x of [L,R]){
    hbox('panicMount',x-4.15,x+4.15,-7.7,7.7,0,1.5,dark);
    hbox('panicMount',x-3.8,x+3.8,-6.9,6.9,1.5,6.1,'#52616b')
   }
   hbox('panicBar',L,R,-3.35,3.35,4.3,7,'#b1bcc2');
   hbox('panicPad',L+4,R-4,-2.1,2.1,7,7.25,dark);

  }
  parts.push({...meta,widthMm:W*10,heightMm:H*10,hinges:(pair?2:1)*3,leaves:pair?2:1});
  warnings.add('Sac kapı görünümü tek kanatlı modelden uyarlandı. Özel ölçü ve donanımı tedarikçiyle doğrulayın.');
  return true
 }
 function clip(poly,bound,above){const out=[];for(let i=0;i<poly.length;i++){const p=poly[i],q=poly[(i+1)%poly.length],pin=above?p.x>=bound:p.x<=bound,qin=above?q.x>=bound:q.x<=bound;if(pin)out.push(p);if(pin!==qin){const t=(bound-p.x)/(q.x-p.x);out.push({x:bound,y:p.y+(q.y-p.y)*t,z:p.z+(q.z-p.z)*t});}}return out;}
// The supplied 90/205 aluminium assembly uses centimetres before doorHeightScale.
// Reuse the frame, hand set, hinges and glass stops. Extend the upper glazing
// through the transom to the bottom rebate. These are display coordinates only.
function fullGlazing(part,zs){
 if([2,3,10,11,12,15,16].includes(part))return null;
 if(part===0){
  if(Math.min(...zs)>97&&Math.max(...zs)<108)return null;
  return z=>z>97&&z<108?102.65:z
 }
 if([4,5,6,7,8,9,13,14].includes(part))return z=>z<153?z-95.5:z;
 return z=>z
}

 // Adapt only the display mesh. Coordinates are cm in the 90 × 205 source.
 // Move the stiles together with the lock and hinges. Leave the centre hardware
 // and the lower 147 cm untouched. Both stretch bands must remain monotone.
 function steelFit(mesh,e,height){
   if(!mesh||!(e.en>0&&e.yuk>0&&e.yuk<=height))return null;
   const dw=e.en-mesh.nominalWidth,dh=e.yuk-mesh.nominalHeight;
   if((!dw&&!dh)||dw<=-34||dh<=-32)return null;
   const clamp=t=>Math.min(1,Math.max(0,t));
   return {
     width:mesh.frameWidth+dw,
     x:u=>u+Math.sign(u)*dw/2*clamp((Math.abs(u)-4)/17),
     z:z=>z+dh*clamp((z-147)/32),
     note:mesh.nominalWidth+' × '+mesh.nominalHeight+' cm çelik kapı modeli '+e.en+' × '+e.yuk+' cm açıklığa görsel olarak uyarlandı. Özel ölçüyü imalat öncesi doğrulayın.'
   };
 }
 function append({r,holes,models,height,prefab,surfaces,parts,warnings,panelColor}){
  if(!prefab)return;
  for(const o of holes){
   const e=o.e,cat=window.OpeningCatalog?.find(c=>c.id===e.catalogId);
   // Legacy imported exterior doors predate catalogue IDs. Use the supplied
   // steel assembly, subject to the same size/panel/overlap checks below.
   const style=cat?.style||e.style||(e.kapiTip==='dis'?'steel':e.kapiTip),family=({steel:'steel',sheet:'sheet',al:'al-pvc','al-full':'al-pvc',pvc:window.Joinery&&isPref()?null:'al-pvc'})[style];
   if(e.tip_!=='kapi')continue;
   if(style==='panic'||(style==='double'&&cat?.material!=='al')){
    if(fittedSheet({o,r,height,style,surfaces,parts,warnings}))models.push({o,a:0,b:0});
    continue;
   }
   if(!family)continue;
   const list=family==='steel'?(window.SteelDoorSTLModels||[]):(window.OtherDoorSTLModels||[]).filter(m=>m.family===family);
   const mesh=list.find(m=>m.height===height),template=mesh||list[0],reasons=[],label=({steel:'Çelik kapı',sheet:'Sac kapı',al:'Yarım camlı alüminyum kapı','al-full':'Tam camlı alüminyum kapı',pvc:'PVC kapı'})[style];
   if(!mesh)reasons.push('pano yüksekliği 250, 280 veya 300 cm olmalı');
   const fit=family==='steel'&&steelFit(mesh,e,height);
   if(template&&!fit&&(Number(e.en)!==template.nominalWidth||Number(e.yuk)!==template.nominalHeight))reasons.push('kaynak model '+template.nominalWidth+'/'+template.nominalHeight+' katalog kapısı içindir');
   if(!template){warnings.add(label+': '+reasons.join('; ')+'. Şematik gösteriliyor.');continue;}
   const item=r.items.find(it=>it.seg.id===e.segId),direction=item?.rev?-1:1;
   // Match the actual plan hinge, including reversed/merged wall segments and mirrored doors.
   const hinge=((e.mentese?kapiMen(e)==='b':(e.hand||cat?.hand)==='sag')?1:-1)*direction,xFlip=hinge/template.hingeSide;
   const center=(o.a+o.b)/2,ends=[template.panelMinX??0,template.panelMaxX??template.width].map(x=>center+(x-template.centerX)*xFlip);
   const frameWidth=fit?fit.width:template.frameWidth;
   if(fit){ends[0]=center-frameWidth/2;ends[1]=center+frameWidth/2}
   const a=Math.max(Math.min(...ends),Math.min(...r.slots.map(p=>p.a))),b=Math.min(Math.max(...ends),Math.max(...r.slots.map(p=>p.b)));
   if(r.slots.some(p=>p.b>a&&p.a<b&&Number(p.k)!==10))reasons.push('kaynak pano 10 cm duvar içindir');
   if(!r.slots.length||a>center-frameWidth/2+.001||b<center+frameWidth/2-.001)reasons.push('kapı kasası duvar sınırına sığmıyor');
   if(holes.some(q=>q!==o&&q.b>a&&q.a<b)||models.some(m=>m.b>a&&m.a<b))reasons.push('kapı panosu başka açıklıkla çakışıyor');
   if(reasons.length&&family==='sheet'&&fittedSheet({o,r,height,style,surfaces,parts,warnings})){
    models.push({o,a:0,b:0});continue
   }
   if(reasons.length){warnings.add(label+': '+reasons.join('; ')+'. Şematik gösteriliyor.');continue;}
   const mid={x:r.ax+r.ux*center,y:r.ay+r.uy*center};
   const rooms=(G.rooms||[]).filter(q=>q.tip!=='veranda').map(q=>(q.nodeIds||[]).map(getNode)).filter(q=>q.length>=3&&q.every(Boolean));
   const inside=side=>rooms.some(poly=>ptInPolygon(mid.x-r.uy*side*6,mid.y+r.ux*side*6,poly));
   const plus=inside(1),minus=inside(-1),insideSide=plus!==minus?(plus?1:-1):null;
   // Decorative face looks outside. For an unclosed wall, infer from the plan's swing side.
   const frontSide=family==='sheet'?kapiYan(e)*direction:insideSide==null?-kapiYan(e)*direction*(e.kapiYon==='dis'?-1:1):-insideSide;
   const yFlip=frontSide/mesh.frontSide;
   const meta={kind:family==='steel'?'steelDoorSTL':'doorSTL',doorFamily:family,doorStyle:style,...(family==='sheet'?{finish:sheetFinish.tone}:{}),partId:'opening:'+e.id,openingId:e.id,source:mesh.source,modelKey:mesh.key,
    schematic:!!fit||style==='al-full',...(fit?{adapted:true,jobDetail:fit.note,sourceNominalWidthMm:mesh.nominalWidth*10,sourceNominalHeightMm:mesh.nominalHeight*10}:{}),sourceHeightMm:height*10,extensionMm:0,insideSide,frontSide,hingeSide:hinge};
   // Keep the true casing, leaf and hardware. Build the board from its own slot
   // when a different slot width or an explicit shop cut supersedes the stock mesh.
   const slot=r.slots.find(p=>p.el?.id===e.id);
   const boardWidth=slot&&window.PanelProduction?LoadingCore.stockWidth(slot.w,Modular.cutMm(slot.w))?.cutMm:null;
   if(fit)warnings.add(fit.note);
   const separate=!!fit||!!boardWidth&&(e.production?.widthMm!=null||e.production?.heightMm!=null||
     (family==='steel'&&(Math.abs(boardWidth-(b-a)*10)>.05||Math.abs((a+b-slot.a-slot.b)/2)>.01)));
   models.push({o,a:separate?0:a,b:separate?0:b});parts.push({...meta,widthMm:separate?frameWidth*10:(b-a)*10,sourceWidthMm:mesh.width*10,heightMm:height*10,frameWidthMm:frameWidth*10,nominalWidthMm:Number(e.en)*10,nominalHeightMm:Number(e.yuk)*10});
   if(family==='sheet')fittedSheet({o,r,height,style,surfaces,parts,warnings,original:{meta,width:mesh.frameWidth}});
   for(let i=0;i<mesh.vertices.length;i+=9){
    const triangle=i/9,material=mesh.materials[mesh.materialIds[triangle]],component=mesh.partIds?mesh.parts[mesh.partIds[triangle]]:null,scale=mesh.doorHeightScale||1;
    if(separate&&material==='panel')continue;
    const resize=style==='al-full'?fullGlazing(mesh.partIds[triangle],[mesh.vertices[i+2],mesh.vertices[i+5],mesh.vertices[i+8]]):null;
    if(style==='al-full'&&!resize)continue;
    const doorZ=fit?fit.z:z=>material==='panel'?z:material==='hardware'?z+(component?.heightAnchor||0)*(scale-1):(resize?resize(z):z)*scale;
    // Match the aluminium/PVC board cutout to its own casing (the supplied board uses the steel opening).
    const boardX=x=>material!=='panel'||family!=='al-pvc'?x:Math.abs(x-mesh.panelOpeningX[0])<.001?mesh.frameMinX:Math.abs(x-mesh.panelOpeningX[1])<.001?mesh.frameMaxX:x;
    let local=[];
    for(let j=0;j<9;j+=3){
      const u=boardX(mesh.vertices[i+j])-mesh.centerX;
      local.push({x:center+(fit?fit.x(u):u)*xFlip,y:(mesh.vertices[i+j+1]-mesh.wallCenterY)*yFlip,z:doorZ(mesh.vertices[i+j+2])});
    }
    // At a wall end, crop only the surrounding board; never crop the door assembly.
    if(material==='panel')local=clip(clip(local,a,true),b,false);if(local.length<3)continue;
    const poly=local.map(p=>({x:r.ax+r.ux*p.x-r.uy*p.y,y:r.ay+r.uy*p.x+r.ux*p.y,z:p.z}));
    const u=[poly[1].x-poly[0].x,poly[1].y-poly[0].y,poly[1].z-poly[0].z],v=[poly[2].x-poly[0].x,poly[2].y-poly[0].y,poly[2].z-poly[0].z];
    const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],len=Math.hypot(...n);
    const finish=family==='sheet'?sheetFinish.hex:(window.ProjectSpecs?.windowHex()||'#ffffff');
    const color=material==='panel'?panelColor:material==='glass'?'#85b9cb':colors[material]||finish;
    if(len>1e-8)surfaces.push({...meta,poly,material,...(component?{componentId:mesh.partIds[triangle]}:{}),color,alpha:material==='glass'?.18:1,shade:Math.abs(n[2])/len>.9?1:.78+.18*Math.abs(n[1])/len});
   }
  }
 }
 window.SteelDoor3D={append,sheetFinish};
})();
