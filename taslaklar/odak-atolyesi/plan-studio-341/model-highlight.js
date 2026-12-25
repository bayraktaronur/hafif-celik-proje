/* A temporary screen-space ID buffer. Neither the model nor the render
   target is recoloured. One projection is shared by all pointer moves. */
(function(){
 'use strict';
 const $=id=>document.getElementById(id),stage=$('roofStage'),view=$('roofCanvas'),R=RoofStudio;
 const cm=n=>Number(n).toLocaleString('tr-TR',{maximumFractionDigits:2});
 const layer=document.createElement('div');
 layer.id='modelHighlight';layer.setAttribute('aria-hidden','true');stage.append(layer);
 function element(name,cls,parent=layer){
   const e=document.createElement(name);e.className=cls;parent.append(e);return e;
 }
 function overlay(cls){
   const canvas=element('canvas','mh-shape '+cls);
   canvas.hidden=true;return {canvas};
 }
 const chosen=overlay('mh-selected'),over=overlay('mh-hover');
 let current=null,geometry=null,buffer=null,selection=null,hover=null,mouse=null,raf=0,nav='orbit',muted=false;
 const panelOf=f=>f.reviewSlot||f;
 function key(f,i){
   const slot=panelOf(f),floor=f.storey||'';
   const raw=slot.partId,id=floor&&raw?.startsWith(floor+'/')?raw.slice(floor.length+1):raw;
   let k;
   if(f.openingId&&!f.reviewSlot&&f.material!=='panel')k='opening/'+f.openingId;
   else if(f.foundationSurface&&['foundationSide','foundation'].includes(f.kind))k='slab';
   else if(f.pickEdge)k='edge/'+f.zone+'/'+f.pickEdge;
   else if(f.pickMember)k='member/'+f.pickMember;
   else if(f.pickRoof||f.kind==='trapezProfile'||f.reviewCover||f.roof&&f.zone)k='roof/'+(f.pickRoof||f.zone);
   else if(id)k='part/'+id;
   else if(f.asikId)k='purlin/'+f.asikId;
   else if(f.sourceSegmentId)k=f.kind+'/segment/'+f.sourceSegmentId;
   else if(f.sourceNodeId)k='node/'+f.sourceNodeId;
   else if(f.gableEdge!=null)k='gable/'+f.zone+'/'+f.gableEdge;
   else if(f.kind==='ceiling'&&f.cell)k='ceiling/'+f.areaId+'/'+f.cell.xmin+'/'+f.cell.ymin;
   else if(f.segmentId)k=(f.kind||'wall')+'/'+f.segmentId+'/'+(f.part||'');
   else k='face/'+(f.kind||'')+'/'+(f.zone||'')+'/'+i;
   return floor+'|'+k;
 }
 function describe(f){
   const slot=panelOf(f),k=slot.kind,p=slot.reviewPanel;
   const level=f.storey&&G.building?.levels.find(l=>l.id===f.storey);
   if(level&&level.id!==G.building.levels[G.building.active]?.id)return {name:level.name,size:'Diğer kat'};
   if(f.openingId&&!f.reviewSlot&&f.material!=='panel'){
     const e=G.elemanlar.find(e=>e.id===f.openingId);
     if(e&&!e.service)return {name:(e.tip_==='kapi'?'Kapı ':'Pencere ')+Joinery.ordinal(e),size:cm(e.en)+' × '+cm(e.yuk)+' cm'};
   }
   if(k==='wallPanel')return {name:(slot.woodSkin?'Cephe panosu':'Duvar panosu')+(slot.panelLabel?' '+slot.panelLabel:''),size:p?cm(p.b-p.a)+' cm':'',panel:p};
   if(f.pickRoof||k==='trapezProfile'||f.reviewCover||f.roof&&f.zone){
     const z=G.roofs.find(r=>r.id===(f.pickRoof||f.zone));
     return {name:z?.name||'Çatı örtüsü',size:z?'%'+cm(z.pitch)+' eğim':''};
   }
   const names={foundationSide:'Zemin betonu',foundation:'Zemin betonu',rainDownpipe:'Yağmur inişi',rainGutter:'Yağmur deresi',
     vergeLip:'Alın V',vergeTrim:'Alın V',vergeFold:'Alın V',gableCornerClosure:'Alın köşesi',canopyCladding:'Veranda alnı'};
   return {name:f.jobLabel||names[k]||window.ProjectReview?.partName(slot)||(f.segmentId?'Duvar':'Yapı parçası'),size:''};
 }
 // Allocate one integer per visible sample. IDs are scoped by floor and physical
 // part, so a panel can contain many patches and exclude its entire window.
 function pack(items){
   const keys=new Map(),parts=[null],groups=new Uint32Array(items.length),offsets=new Uint32Array(items.length+1);
   let n=0;
   for(let i=0;i<items.length;i++){
     const f=items[i],k=key(f,i);let part=keys.get(k);
     if(!part){
       part={id:parts.length,key:k,f};keys.set(k,part);parts.push(part);
     }
     groups[i]=part.id;offsets[i]=n;n+=3*f.poly.length;
   }
   offsets[items.length]=n;
   const xyz=new Float64Array(n);let o=0;
   for(const f of items)for(const q of f.poly){xyz[o++]=q.x;xyz[o++]=q.y;xyz[o++]=q.z||0;}
   return {items,keys,parts,groups,offsets,xyz};
 }
 // Horizontal spans avoid visiting the full bounding rectangle of a long
 // diagonal edge. Interpolated depth matches Camera3D in both projections.
 function raster(g,c,w,h,scale,focusId){
   const {parts,groups,offsets,xyz}=g;
   const W=Math.ceil(w*scale),H=Math.ceil(h*scale),N=W*H;
   if(!buffer||buffer.ids.length<N)buffer={ids:new Uint32Array(N),depth:new Float32Array(N)};
   const {ids,depth}=buffer;
   ids.fill(0,0,N);depth.fill(-Infinity,0,N);
   for(let j=1;j<parts.length;j++){
     const p=parts[j];p.x0=W;p.y0=H;p.x1=p.y1=-1;
   }
   const {ca,sa,cb,sb,dist,perspective,c:center}=c;
   const sx=c.ox*scale-.5,sy=c.oy*scale-.5,pix=c.scale*scale;
   let ax,ay,az,bx,by,bz;
   let minX=0,maxX=W-1,minY=0,maxY=H-1;
   // While orbiting, only depth-test the region around the current part.
   if(focusId){
     minX=W;maxX=-1;minY=H;maxY=-1;
     for(let i=0;i<groups.length;i++)if(groups[i]===focusId){
       for(let j=offsets[i];j<offsets[i+1];j+=3){
         const x=xyz[j]-center.x,y=xyz[j+1]-center.y,z=xyz[j+2]-center.z,d=x*sa+y*ca;
         const k=pix*(perspective?dist/(dist-d*cb-z*sb):1);
         const a=sx+(x*ca-y*sa)*k,b=sy+(d*sb-z*cb)*k;
         minX=Math.min(minX,a);maxX=Math.max(maxX,a);minY=Math.min(minY,b);maxY=Math.max(maxY,b);
       }
     }
     minX=Math.max(0,Math.floor(minX)-1);maxX=Math.min(W-1,Math.ceil(maxX)+1);
     minY=Math.max(0,Math.floor(minY)-1);maxY=Math.min(H-1,Math.ceil(maxY)+1);
   }
   for(let i=0;i<groups.length;i++){
     const id=groups[i],part=parts[id],end=offsets[i+1],start=offsets[i];
     for(let j=start;j<end;j+=3){
       const x=xyz[j]-center.x,y=xyz[j+1]-center.y,z=xyz[j+2]-center.z,
         d=x*sa+y*ca,Z=d*cb+z*sb,F=perspective?dist/(dist-Z):1,
         cx=sx+(x*ca-y*sa)*pix*F,cy=sy+(d*sb-z*cb)*pix*F,cz=F*Z;
       if(j===start){ax=cx;ay=cy;az=cz;continue;}
       if(j>start+3)span(part,id,ax,ay,az,bx,by,bz,cx,cy,cz);
       bx=cx;by=cy;bz=cz;
     }
   }
   function span(p,id,x0,y0,z0,x1,y1,z1,x2,y2,z2){
     if(y1<y0){let t=x1;x1=x0;x0=t;t=y1;y1=y0;y0=t;t=z1;z1=z0;z0=t;}
     if(y2<y1){let t=x2;x2=x1;x1=t;t=y2;y2=y1;y1=t;t=z2;z2=z1;z1=t;}
     if(y1<y0){let t=x1;x1=x0;x0=t;t=y1;y1=y0;y0=t;t=z1;z1=z0;z0=t;}
     const from=Math.max(minY,Math.ceil(y0)),to=Math.min(maxY,Math.floor(y2));
     if(from>to||Math.max(x0,x1,x2)<minX||Math.min(x0,x1,x2)>maxX)return;
     const dy=y2-y0,dx=x2-x0,det=(x1-x0)*dy-dx*(y1-y0);
     if(Math.abs(det)<1e-8)return;
     const l=dx/dy,t=(x1-x0)/(y1-y0||1),b=(x2-x1)/(y2-y1||1);
     const zx=((z1-z0)*dy-(z2-z0)*(y1-y0))/det,zy=((x1-x0)*(z2-z0)-dx*(z1-z0))/det;
     for(let y=from;y<=to;y++){
       const a=x0+l*(y-y0),q=y<y1?x0+t*(y-y0):x2+b*(y-y2);
       const left=Math.max(minX,Math.ceil(Math.min(a,q))),right=Math.min(maxX,Math.floor(Math.max(a,q)));
       if(left>right)continue;
       if(left<p.x0)p.x0=left;if(right>p.x1)p.x1=right;if(y<p.y0)p.y0=y;if(y>p.y1)p.y1=y;
       let z=z0+zy*(y-y0)+zx*(left-x0);
       for(let k=y*W+left,end=y*W+right;k<=end;k++,z+=zx){
         if(z>depth[k]){depth[k]=z;ids[k]=id;}
       }
     }
   }
   return {ids,W,H,scale};
 }
 function atlas(motion=false){
   if(!current)return null;
   if(!current.map||current.map.fast&&!motion){
     if(geometry?.items!==current.items)geometry=pack(current.items);
     const {camera,w,h}=current;
     const focusId=motion&&geometry.keys.get(selection)?.id;
     const scale=focusId?Math.min(.85,Math.sqrt(470000/(w*h))):Math.min(2,Math.sqrt(2100000/(w*h)));
     current.map=raster(geometry,camera,w,h,scale,focusId);
     current.map.fast=!!focusId;
   }
   return current.map;
 }
 function hide(o){
   o.canvas.hidden=true;o.id=0;o.bounds=null;
 }
 function silhouette(o,part){
   hide(o);
   if(!part||part.x1<part.x0)return;
   const {W,H,scale,ids}=current.map,selected=o===chosen,id=part.id;
   const stroke=Math.max(1,Math.round((selected?1.45:1)*scale)),pad=1;
   const left=part.x0-pad,top=part.y0-pad,w=part.x1-left+1+pad,h=part.y1-top+1+pad;
   const im=new ImageData(w,h),rgba=new Uint32Array(im.data.buffer);
   const color=(r,g,b,a)=>((a<<24)|(b<<16)|(g<<8)|r)>>>0;
   const fill=selected?color(4,138,255,155):color(255,173,23,102);
   const edge=selected?color(0,94,221,234):color(255,151,6,213);
   let x0=W,x1=-1,y0=H,y1=-1;
   for(let y=part.y0;y<=part.y1;y++){
     let k=y*W+part.x0,t=(y-top)*w+pad;
     for(let x=part.x0;x<=part.x1;x++,t++,k++){
       if(ids[k]!==id)continue;
       if(!current.map.fast&&panelOf(part.f).kind==='wallPanel'&&part.x1-part.x0>15&&part.y1-part.y0>15){
         // Tiny slits through a corrugated covering should not acquire large outlines.
         if(!((ids[k-1]===id||ids[k+1]===id)&&(ids[k-W]===id||ids[k+W]===id)))continue;
       }
       if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;
       let boundary=false;
       for(let d=1;d<=stroke;d++){
         if(x<d||x+d>=W||ids[k-d]!==id||ids[k+d]!==id||ids[k-d*W]!==id||ids[k+d*W]!==id){boundary=true;break;}
       }
       rgba[t]=boundary?edge:fill;
     }
   }
   if(x1<0)return;
   const cv=o.canvas;
   if(cv.width!==w)cv.width=w;if(cv.height!==h)cv.height=h;
   cv.getContext('2d').putImageData(im,0,0);
   cv.style.cssText='left:'+left/scale+'px;top:'+top/scale+'px;width:'+w/scale+'px;height:'+h/scale+'px';
   o.id=id;o.bounds={x0:x0/scale,x1:x1/scale,y0:y0/scale,y1:y1/scale};
   cv.hidden=false;
 }
 function dropHover(){
   mouse=null;hover=null;hide(over);view.classList.remove('mh-point');
 }
 function unavailable(){
   return !current||!$('roofDialog').open||R.currentMode()!=='3d'||window.ModelInspector?.suspended()||
     current.special||!!document.querySelector('dialog[open]:not(#roofDialog)');
 }
 function update(moving=false){
   raf=0;
   if(unavailable()){dropHover();return;}
   if(selection&&current.refresh&&!muted){
     atlas(moving);
     const part=geometry.keys.get(selection);
     if(!part){window.ModelInspector?.close();return;}
     silhouette(chosen,part);current.refresh=false;
     if($('mi-focus'))$('mi-focus').disabled=!chosen.bounds;
   }
   if(!mouse)return;
   const {x,y}=mouse,{ids,W,H,scale}=atlas(),u=Math.floor(x*scale),v=Math.floor(y*scale);
   const part=u>=0&&v>=0&&u<W&&v<H&&geometry.parts[ids[v*W+u]];
   if(!part||part.f.asikId||part.key===selection){dropHover();return;}
   if(hover!==part.key){
     silhouette(over,part);hover=part.key;view.classList.add('mh-point');
   }
 }
 function schedule(){if(!raf)raf=requestAnimationFrame(()=>update());}
 let movingTimer=0,lastFrame=0;
 function frame(scene,project,w,h){
   if(!project.camera||w<2||h<2)return;
   const signature=w+'|'+h+'|'+project.matrix.join(',');
   if(current?.items===scene.items&&current.signature===signature){if(current.refresh&&selection)schedule();return;}
   dropHover();
   const time=performance.now(),moving=geometry?.items===scene.items&&time-lastFrame<135;
   lastFrame=time;
   if(geometry?.items!==scene.items)geometry=null;
   current={items:scene.items,camera:project.camera,w,h,signature,refresh:true,special:!!(scene.sheetView||scene.purlinDetail||window.PurlinAssembly?.current())};
   if(selection){
     if(current.special)window.ModelInspector?.close();
     else if(moving&&!muted){
       cancelAnimationFrame(raf);update(true);
       clearTimeout(movingTimer);
       movingTimer=setTimeout(()=>{if(current?.map?.fast&&selection){current.refresh=true;schedule();}},125);
     }else schedule();
   }
 }
 function clear(){
   clearTimeout(movingTimer);selection=null;muted=false;layer.classList.remove('mh-muted');dropHover();hide(chosen);
 }
 function release(){
   clear();current=geometry=buffer=null;
   cancelAnimationFrame(raf);raf=0;
   for(const o of [over,chosen])o.canvas.width=o.canvas.height=1;
 }
 function choose(f,scene){
   clear();
   selection=key(f,scene.items.indexOf(f));
   if(current){current.refresh=true;schedule();}
   return selection;
 }
 function cachedHit(scene,project,x,y){
   if(!current?.map||current.special||current.map.fast||current.items!==scene.items||
      current.signature!==current.w+'|'+current.h+'|'+project.matrix.join(','))return;
   const {ids,W,H,scale}=current.map,u=Math.floor(x*scale),v=Math.floor(y*scale);
   if(u<0||v<0||u>=W||v>=H)return;
   return geometry.parts[ids[v*W+u]]?.f;
 }
 function tool(id){nav=id;dropHover();}
 function focus(){
   if(muted&&current?.refresh){
     atlas();silhouette(chosen,geometry.keys.get(selection));current.refresh=false;
   }
   const b=chosen.bounds;
   if(!b||!current)return;
   const {w,h}=current,c=R.getCamera(),dx=(b.x0+b.x1-w)/2,dy=(b.y0+b.y1-h)/2;
   const factor=Math.min(12/c.zoom,.68*w/Math.max(1,b.x1-b.x0),.67*h/Math.max(1,b.y1-b.y0));
   R.setCamera({...c,zoom:Math.max(.15,c.zoom*factor),panX:(c.panX-dx)*factor,panY:(c.panY-dy)*factor});
 }
 function toggle(){
   dropHover();muted=!muted;layer.classList.toggle('mh-muted',muted);
   if(!muted&&current?.refresh)schedule();
   return muted;
 }
 view.addEventListener('pointermove',e=>{
   if(muted||e.buttons||e.pointerType==='touch'||e.shiftKey||e.altKey||e.ctrlKey||e.metaKey||!['orbit','pick'].includes(nav)||unavailable())return dropHover();
   mouse={x:e.offsetX,y:e.offsetY};schedule();
 },{passive:true});
 for(const type of ['pointerleave','pointercancel','pointerdown','wheel'])view.addEventListener(type,dropHover,{passive:true});
 window.addEventListener('blur',dropHover);
 document.addEventListener('close',()=>{if(selection&&current?.refresh)schedule();},true);
 window.ModelHighlight={frame,choose,clear,cachedHit,tool,describe,focus,toggle,release,dropHover,get muted(){return muted}};
})();
