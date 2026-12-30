// 1080 x 1920 customer pages. Plan drawing uses 400 x 448 logical pixels.
// The build embeds the Poppins files and their license in this module.
window.PhoneTypography=(()=>{
 'use strict';
 const family='"Poppins", sans-serif',assets=/* FONT_DATA */{};
 const units=2.5, name=26/units,area=20/units,opening=19/units;
 const font=(size,weight=500)=>weight+' '+size+'px '+family;
 let loading;
 function ready(){
  if(!loading)loading=Promise.all(Object.entries(assets).map(async ([weight,src])=>{
   const face=new FontFace('Poppins','url('+src+')',{weight});
   await face.load();return face;
  })).then(faces=>{for(const face of faces)document.fonts.add(face)}).catch(()=>{
   loading=null;throw Error('Telefon yazı tipi yüklenemedi. Sunumu yeniden hazırlayın.');
  });
  return loading;
 }
 // SVG images do not inherit the editor's document fonts.
 function svgFont(){
  return '<style>@font-face{font-family:Poppins;font-weight:600;src:url('+assets[600]+')}</style>';
 }
 function openName(){
  const titles=G.rooms.filter(r=>r.tip==='veranda'&&!AreaRegions.has(r.id)).map(r=>roomLabel(r));
  for(const r of AreaRegions.build())if(r.tip==='veranda')titles.push(r.name||'Veranda');
  if(VerandaArea.model().active.length)titles.push('Veranda');
  const count=titles.filter(s=>/(?:^|\s)balkon(?:$|\s|\d)/iu.test(s)).length;
  return !count?'Veranda':count===titles.length?'Balkon':'Veranda + balkon';
 }
 function rows(area,plans){
  const values=PlanAreas.rows(area);
  const kinds=new Set(plans.filter(p=>p.areas.verandaArea>0).map(p=>p.openName));
  if(kinds.has('Veranda + balkon')||kinds.size>1)values[1][0]='Veranda + balkon';
  else if(kinds.has('Balkon'))values[1][0]='Balkon';
  return values;
 }
 function plan(){
  const drawing=document.createElement('canvas'),g=drawing.getContext('2d');
  const w=(drawing.width=1000)/units,h=(drawing.height=1120)/units;
  let lo=0,hi=32,b;
  for(let i=0;i<22;i++){
   const s=(lo+hi)/2,t=PlanExport.clientBounds(s,true);
   if(t.maxX-t.minX<=w-12&&t.maxY-t.minY<=h-16){lo=s;b=t}else hi=s;
  }
  if(!b||!Number.isFinite(b.minX))throw Error('Kat planı telefon sayfasına yerleştirilemedi.');
  g.scale(units,units);
  const labels=PlanExport.clientPaint(g,lo,{x:(w-b.minX-b.maxX)/2,y:(h-b.minY-b.maxY)/2},true);
  return {drawing,openName:openName(),inkHeight:(b.maxY-b.minY)*units,narrow:labels.narrow,areas:PlanAreas.current(),frame:PlanExport.clientPosts(),spec:CustomerSpecs.collect(),detail:CustomerSpecs.detail()};
 }
 const box=(x,y,w,h)=>[x-w/2,y-h/2,x+w/2,y+h/2];
 const overlap=(a,b)=>Math.max(0,Math.min(a[2],b[2])-Math.max(a[0],b[0]))*
                         Math.max(0,Math.min(a[3],b[3])-Math.max(a[1],b[1]));
 function localBox(x,y,w,h,angle){
  const c=Math.abs(Math.cos(angle)),s=Math.abs(Math.sin(angle));
  return box(x,y,w*c+h*s,h*c+w*s);
 }
 function fits(r,pts){
  const [x,y,X,Y]=r;
  if(!ptInPolygon(x,y,pts)||!ptInPolygon(X,y,pts)||!ptInPolygon(X,Y,pts)||!ptInPolygon(x,Y,pts))return false;
  // A corner of a concave room can pass between four valid label corners.
  return !pts.some(p=>p.x>x&&p.x<X&&p.y>y&&p.y<Y);
 }
 function candidates(ctx,item){
  const {title,value}=item;
  ctx.font=font(area);
  const aw=ctx.measureText(value).width;
  ctx.font=font(name,600);
  const options=[];
  function add(lines){
   const w=Math.max(aw,...lines.map(s=>ctx.measureText(s).width))+2;
   const h=lines.length*name*1.12+area+2;
   options.push({w,h,lines});
  }
  add([title]);
  const words=title.trim().split(/\s+/);
  for(let i=1;i<words.length;i++)add([words.slice(0,i).join(' '),words.slice(i).join(' ')]);
  const best=options.slice(1).sort((a,b)=>a.w-b.w)[0];
  const first=options[0],out=[first];
  if(best&&best.w<first.w)out.push(best);
  if(item.porch)out.push({...first,w:first.h,h:first.w,rotate:true});
  return out;
 }
 // Try a full-size label, then a word break or a vertical label on a narrow
 // side porch. A numbered reference is preferable to tiny or compressed type.
 function locate(item,style,hard,soft,marker=false){
  const {pts,x,y}=item,{w,h}=style;
  const xs=pts.map(p=>p.x),ys=pts.map(p=>p.y);
  const l=Math.min(...xs)+w/2+1.2,r=Math.max(...xs)-w/2-1.2;
  const t=Math.min(...ys)+h/2+1.2,b=Math.max(...ys)-h/2-1.2;
  if(!marker&&(r<l||b<t))return;
  let best,score=Infinity;
  function test(u,v){
   const dist=Math.hypot(x-u,y-v);
   if(dist>=score)return;
   const rect=box(u,v,w+2,h+2);
   if(!fits(rect,pts))return;
   if(hard.some(q=>overlap(q,rect)))return;
   let cost=dist;
   for(const q of soft){
    const a=overlap(q,rect);
    if(a&&!marker)return;
    cost+=a*2;
   }
   if(cost<score){score=cost;best={...style,x:u,y:v,rect}}
  }
  test(x,y);
  for(let i=0;i<=24&&score;i++)for(let j=0;j<=24;j++)test(l+(r-l)*i/24,t+(b-t)*j/24);
  return best;
 }
 function draw(ctx,item,p){
  ctx.save();ctx.translate(p.x,p.y);if(p.rotate)ctx.rotate(-Math.PI/2);
  ctx.textBaseline='middle';ctx.textAlign='center';
  if(item.code){
   ctx.fillStyle='#165969';ctx.strokeStyle='#fff';ctx.lineWidth=.9;
   ctx.beginPath();ctx.arc(0,0,7.6,0,2*Math.PI);ctx.fill();ctx.stroke();
   ctx.font=font(8,600);ctx.fillStyle='white';ctx.fillText(item.code,0,0);
  }else{
   const w=p.rotate?p.h:p.w,h=p.rotate?p.w:p.h;
   if(item.hatch){ctx.fillStyle='rgba(255,255,255,.92)';ctx.fillRect(-w/2,-h/2,w,h)}
   ctx.font=font(name,600);ctx.fillStyle='#143444';
   p.lines.forEach((s,i)=>ctx.fillText(s,0,-h/2+name*(.56+1.12*i)));
   ctx.font=font(area);ctx.fillStyle='#36596a';ctx.fillText(item.value,0,h/2-area/2);
  }
  ctx.restore();
 }
 // Opening tags share the same collision map with dimensions, notes and rooms.
 function drawOpenings(ctx,openings,items,hard,soft,reserved){
  ctx.save();ctx.font=font(opening);ctx.textAlign='center';ctx.textBaseline='middle';
  // Place the long straight bay windows before their short diagonal returns.
  openings.sort((a,b)=>Number(b.external)-Number(a.external)||Number(a.diag)-Number(b.diag));
  for(const {p,ux,uy,side,angle,text,half,span,external,diag} of openings){
   const w=ctx.measureText(text).width+3,h=opening+2;
   let best,score=Infinity;
   for(const sign of [1,-1])for(const row of [0,1,2])for(const shift of [0,.22,-.22,.43,-.43]){
    const offset=(half+7+row*(h+1))*sign*side,d=Math.min(26,span)*shift;
    const x=p.x-uy*offset+ux*d,y=p.y+ux*offset+uy*d;
    const rect=localBox(x,y,w,h,angle);
    if(rect[0]<1||rect[1]<1||rect[2]>399||rect[3]>447)continue;
    const collides=hard.reduce((t,r)=>t+overlap(rect,r),0);
    const into=items.find(r=>ptInPolygon(x,y,r.pts));
    const busy=soft.reduce((t,r)=>t+overlap(rect,r),0);
    const lost=reserved.some(r=>overlap(r,rect)>0);
    const cost=collides*1000+(lost?45:0)+row*(diag?6:15)+Math.abs(d)+
     (sign<0?(external?14:2):0)+(external&&into?(into.porch?3:12):0)+Math.min(10,busy*.1);
    if(cost<score){best={x,y,rect};score=cost}
   }
   if(!best)throw Error('Kapı veya pencere ölçüsü telefon sayfasına sığmadı.');
   hard.push(best.rect);
   ctx.save();ctx.translate(best.x,best.y);ctx.rotate(angle);
   ctx.fillStyle='#fff';ctx.fillRect(-w/2,-h/2,w,h);
   ctx.fillStyle='#536273';ctx.fillText(text,0,0);
   ctx.restore();
  }
  ctx.restore();
 }
 function layout(measure){
  const items=[],openings=[],hard=[],soft=[],narrow=PlanExport.shortRooms();
  function queue(room,pts,x,y,title){
   if(measure)return;
   const code=room.id==null?null:narrow.find(r=>r.id===room.id)?.code;
   items.push({pts,x,y,title,code,value:PlanAreas.square(room.area),porch:room.openFrame||room.tip==='veranda',
    hatch:['banyo','ebanyo','wc','veranda'].includes(room.tip)&&!room.openFrame});
  }
  function finish(ctx){
   if(measure)return;
   // Permit an opening tag on the inside of a shallow balcony if it would
   // otherwise displace its entire name and area from the plan.
   const reserved=[];
   for(const item of items.filter(i=>i.porch)){
    for(const style of candidates(ctx,item)){
     const spot=locate(item,style,hard,soft);
     if(spot){reserved.push(spot.rect);break}
    }
   }
   drawOpenings(ctx,openings,items,hard,soft,reserved);
   for(const item of items){
    let point;
    if(!item.code)for(const style of candidates(ctx,item)){
     point=locate(item,style,hard,soft);if(point)break;
    }
    if(!point){
     if(!item.code){
      item.code=String(narrow.length+1).padStart(2,'0');
      narrow.push({code:item.code,name:item.title,area:item.value.slice(0,-3)});
     }
     point=locate(item,{w:15.2,h:15.2},hard,soft,true);
     if(!point)point=locate(item,{w:15.2,h:15.2},[],hard.concat(soft),true);
     if(!point)point={x:item.x,y:item.y,rect:box(item.x,item.y,16,16)};
    }
    draw(ctx,item,point);hard.push(point.rect);
   }
   return {narrow};
  }
  return {queue,openings,hard,soft,finish};
 }
 // Downloaded sheets must carry the same Turkish glyphs and license offline.
 function sheetFonts(){
  const license=/* FONT_LICENSE */'';
  return '/*'+license+'*/'+Object.entries(assets).map(([w,src])=>
   '@font-face{font-family:Poppins;font-style:normal;font-weight:'+w+';src:url('+src+') format("truetype")}').join('');
 }
 return {ready,font,name,plan,layout,localBox,svgFont,openName,rows,sheetFonts};
})();
