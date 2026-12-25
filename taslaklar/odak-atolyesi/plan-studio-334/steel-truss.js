/* Geometry is in cm in the plan, mm in the drawings. A corner half-width is
   part of the end interval. Only use allowances attested by both eave runs. */
window.SteelTruss=(()=>{
 'use strict';
 const near=(a,b)=>Math.abs(a-b)<.01;
 let reading=false;
 function grid(axis,start,end,left,right,zone){
  if(reading||!isPref()||end-start<62.75||!Number.isFinite(left+right)||near(left,right))return;
  if(zone&&(zone.childJoin||zone.compound||zone.outline?.length>4||zone.autoBay))return;
  const x=axis==='x';
  let rails;
  reading=true;
  try{
   rails=pfAnaliz().runs.filter(r=>r.dis&&near(x?r.ux:r.uy,1)&&near(x?r.ax:r.ay,start)&&near(r.L,end-start));
  }finally{reading=false}
  const at=v=>rails.find(r=>near(x?r.ay:r.ax,v)),a=at(left),b=at(right);
  if(!a||!b||!near(a.s0,b.s0)||!near(a.s1,b.s1))return;
  const p=a.s0,q=a.s1,len=end-start-p-q;
  if(p<0||q<0||len<62.74||!near(Math.round(len/62.75)*62.75,len))return;
  const fromHigh=a.trussFromHigh&&b.trussFromHigh;
  if(!(p+q>.01)&&!fromHigh&&(!a.makasParalel||!b.makasParalel))return;
  const xs=[start],first=fromHigh&&Math.round(len/62.75)%2?62.75:125.5;
  // Both opposite eaves must agree before following an intermediate half bay.
  if(a.matchedBays&&a.matchedBays===b.matchedBays&&a.slots.length===b.slots.length&&
     a.slots.every((s,i)=>near(s.a,b.slots[i].a)&&near(s.b,b.slots[i].b))){
    for(const s of a.slots.slice(1))xs.push(start+s.a);
  }else for(let n=first;n<len-.01;n+=125.5)xs.push(start+p+n);
  xs.push(end);
  const overrides=(G.trussOverrides||[]).filter(e=>e.axis===axis&&(!e.zoneId||e.zoneId===zone?.id)&&e.from>=start-.01&&e.from<=end+.01);
  // A manually positioned axis from an earlier layout must not disappear.
  if(overrides.some(e=>!xs.some(v=>near(v,e.from))))return;
  const nearEdges=(v,cross)=>{
   const r=at(cross),p=v-start;
   const sl=r?.slots.find(k=>p>k.a+.01&&p<k.b-.01);
   return sl?[sl.a,sl.b].map(u=>Math.round((u-p)*10000)/1000):null;
  };
  const atJoint=(r,v)=>r.ekler.find(h=>near(h.pos+start,v))?.tip||'';
  const check=(v,cross)=>{
   const r=at(cross);
   if(!r)return '';
   if(near(v,start)||near(v,end))return 'uç';
   const joint=atJoint(r,v);
   if(joint)return joint;
   const pos=v-start;
   const slot=r.slots.find(s=>pos>s.a&&pos<s.b);
   return slot?(slot.acik==='pencere'?'pencere':slot.el?'açıklık':'pano'):'kontrol';
  };
  return {xs,check,nearEdges,pay:[p,q],net:len};
 }
 // The individual web axes were read on both halves of the 9360 mm CAD
 // drawing. Axis proportions are for the visual reference only. They are
 // never supplied to cutting, stock, costing or connection calculations.
 const stations=[[340.0, 340.0], [998.61, 486.04], [1200.0, 1200.0], [1323.66, 1832.55], [1965.0, 1965.0], [2608.62, 2078.18], [2730.0, 2730.0], [2841.59, 3383.18], [3495.0, 3495.0], [4149.2, 3600.55], [4260.0, 4260.0], [4359.39, 4552.32], [9020.0, 9020.0], [8361.39, 8873.96], [8160.0, 8160.0], [8036.34, 7527.45], [7395.0, 7395.0], [6751.38, 7281.82], [6630.0, 6630.0], [6518.41, 5976.82], [5865.0, 5865.0], [5210.8, 5759.45], [5100.0, 5100.0], [5000.61, 4807.68]];
 const channel=[[-14.5,-54.44782],[-14.5,-58.44782],[-14.56815,-58.96546],[-14.76795,-59.44782],[-15.08579,-59.86203],[-15.5,-60.17987],[-15.98236,-60.37967],[-16.5,-60.44782],[-23.5,-60.44782],[-24.01764,-60.37967],[-24.5,-60.17987],[-24.91421,-59.86203],[-25.23205,-59.44782],[-25.43185,-58.96546],[-25.5,-58.44782],[-25.5,-49.42582],[-25.47706,-49.12378],[-25.40877,-48.82866],[-25.29669,-48.54724],[-25.14339,-48.28597],[-24.9524,-48.05086],[-24.72809,-47.84728],[-18.27191,-42.82445],[-18.0476,-42.62087],[-17.85661,-42.38575],[-17.70331,-42.12449],[-17.59123,-41.84307],[-17.52294,-41.54795],[-17.5,-41.2459],[-17.5,-19.20191],[-17.52294,-18.89987],[-17.59123,-18.60475],[-17.70331,-18.32333],[-17.85661,-18.06206],[-18.0476,-17.82695],[-18.27191,-17.62337],[-24.72809,-12.60054],[-24.9524,-12.39696],[-25.14339,-12.16185],[-25.29669,-11.90058],[-25.40877,-11.61916],[-25.47706,-11.32404],[-25.5,-11.022],[-25.5,-2],[-25.43185,-1.48236],[-25.23205,-1],[-24.91421,-0.58579],[-24.5,-0.26795],[-24.01764,-0.06815],[-23.5,0],[23.5,0],[24.01764,-0.06815],[24.5,-0.26795],[24.91421,-0.58579],[25.23205,-1],[25.43185,-1.48236],[25.5,-2],[25.5,-11.022],[25.47706,-11.32404],[25.40877,-11.61916],[25.29669,-11.90058],[25.14339,-12.16185],[24.9524,-12.39696],[24.72809,-12.60054],[18.27191,-17.62337],[18.0476,-17.82695],[17.85661,-18.06206],[17.70331,-18.32333],[17.59123,-18.60475],[17.52294,-18.89987],[17.5,-19.20191],[17.5,-41.2459],[17.52294,-41.54795],[17.59123,-41.84307],[17.70331,-42.12449],[17.85661,-42.38575],[18.0476,-42.62087],[18.27191,-42.82445],[24.72809,-47.84728],[24.9524,-48.05086],[25.14339,-48.28597],[25.29669,-48.54724],[25.40877,-48.82866],[25.47706,-49.12378],[25.5,-49.42582],[25.5,-58.44782],[25.43185,-58.96546],[25.23205,-59.44782],[24.91421,-59.86203],[24.5,-60.17987],[24.01764,-60.37967],[23.5,-60.44782],[16.5,-60.44782],[15.98236,-60.37967],[15.5,-60.17987],[15.08579,-59.86203],[14.76795,-59.44782],[14.56815,-58.96546],[14.5,-58.44782],[14.5,-54.44782]];
 const inner=[[-1,15],[-13,15],[-15,13],[-15,-13],[-13,-15],[13,-15],[15,-13],[15,13],[13,15],[1,15]];
 function shape(z,t,faces,skin){
  if(z.type!=='besik'||z.childJoin||z.autoBay||z.compound||z.outline?.length>4||(!t.supported&&!t.bodyLocated)||Math.abs((z.ridge??50)-50)>.01)return;
  const C=RoofCore,a=C.untransform(z,t.p),b=C.untransform(z,t.q);
  const over=t.postSeat?.over??(PrefabGable.plans(z).length&&Math.abs(a.y)<10?-a.y:0);
  if(!near(a.y,-over)||!near(b.y,z.d+over)||!near(a.x,b.x)||!(z.pitch>0))return;
  const regions=faces.filter(f=>f.zoneId===z.id);
  if(regions.length!==2)return;
  const at=y=>C.transform(z,{x:a.x,y}),span=(b.y-a.y)*10;
  const h=y=>{
   const f=regions.find(f=>C.pointIn(f.poly,at(y))||C.pointIn(f.poly,at(y+.001))||C.pointIn(f.poly,at(y-.001)));
   return f?C.height(f,at(y)):NaN;
  };
  const left=h(z.d*.25),right=h(z.d*.75),tip=h(z.d*.500001);
  if(!near(left,right)||!Number.isFinite(tip))return;
  const slope=(tip-left)/(z.d*.249999);
  if(!(slope>0)||!Number.isFinite(z.wallTop??z.h))return;
  const seat=(z.wallTop??z.h)*10,crest=(tip+slope*z.d*.000001-skin)*10-seat-36.3*Math.hypot(1,slope);
  const heel=crest-span/2*slope,depth=60.44782,base=depth;
  if(heel<0||!Number.isFinite(crest))return;
  const chord=y=>heel+Math.min(y,span-y)*slope;
  const webs=stations.map(([lo,hi])=>{
   const y=hi*span/9360;
   return [lo*span/9360,base,y,chord(y)-depth*Math.hypot(1,slope)];
  });
  if(webs.some(v=>v[3]<=v[1]+1))return;
  return {seat,span,heel,crest,depth,slope,webs,offset:a.y};
 }
 function members(out,z,t,faces,skin,part){
  const g=shape(z,t,faces,skin);
  if(!g)return;
  const C=RoofCore,x=C.untransform(z,t.p).x,id=z.id+'-'+x;
  function beam(y,z0,Y,Z,path,color,kind){
   const len=Math.hypot(Y-y,Z-z0),u=(Y-y)/len,v=(Z-z0)/len;
   const pt=(d,w,h)=>({...C.transform(z,{x:x+w/10,y:g.offset+(y+d*u-h*v)/10}),z:(g.seat+z0+d*v+h*u)/10});
   const idx=out.length;
   part(out,path,0,0,len,pt,color,'trussU',id);
   for(let i=idx;i<out.length;i++){out[i].steelWeb=kind;out[i].referenceOnly=true}
  }
  beam(0,0,g.span,0,channel.map(([w,h])=>[w,-h]),'#48647a','lower');
  for(const [y,h,Y,H] of g.webs)beam(y,h,Y,H,inner,y===Y?'#477991':'#668ba1',y===Y?'post':'brace');
 }
 return {grid,shape,members,channel,inner};
})();
