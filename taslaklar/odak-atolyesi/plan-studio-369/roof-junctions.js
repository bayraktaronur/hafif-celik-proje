/* Match exposed gable ends and intersect planar extensions in local roof coordinates.
   Suggestions are explicit edits. Loading an existing project never changes its dimensions. */
(function(root){
 'use strict';
 const simple=z=>!z.outline&&!z.attachment&&!z.childJoin&&!z.parapet&&!z.compound&&!z.sourceRoomId&&['besik','tek'].includes(z.type);
 const fmt=n=>n.toLocaleString('tr-TR',{maximumFractionDigits:2});
 function inspect(zones,C){
  const list=[],parts=zones.filter(simple),planes=new Map(parts.map(z=>[z,C.zoneFaces(z)]));
  for(const z of parts){
   const record=(side,value,other,reason,gap=0)=>{
    const before=z.eaves[side],after=Math.ceil(value*100-1e-6)/100;
    if(after<=before+.01||after>500)return;
    const label=['Sol','Sağ','Ön','Arka'][side],message=z.name+' / '+other.name+' · '+reason+'. '+label+' saçak '+fmt(before)+' → '+fmt(after)+' cm.';
    list.push({id:z.id,other:other.id,side,before,after,message,gap});
   };
   for(const host of parts){
    if(z===host||z.group!==host.group||host.type!=='besik')continue;
    if(z.type==='besik'){
     for(const side of [0,1]){
      const end=side?z.w:0,pt=(x,y)=>C.untransform(host,C.transform(z,{x,y}));
      const a=pt(end,0),b=pt(end,z.d),inside=pt(end+(side?-1:1),0);
      if(Math.abs(a.y-b.y)>.001||Math.min(host.w,Math.max(a.x,b.x))-Math.max(0,Math.min(a.x,b.x))<1)continue;
      if(Math.abs(a.y)<.001&&inside.y>0)record(side,host.eaves[2],host,'Alın önünde sac kalıyor');
      if(Math.abs(a.y-host.d)<.001&&inside.y<host.d)record(side,host.eaves[3],host,'Alın önünde sac kalıyor');
     }
    }
    // Continue a shed's high edge or a child ridge only to the actual host slope.
    const shed=z.type==='tek';
    if(!shed&&z.production?.parentId!==host.id)continue;
    const side=shed?3:0,origin=z.eaves[side];
    const point=(t,k)=>C.transform(z,shed?{x:z.w*k,y:z.d+t}:{x:-t,y:z.d*z.ridge/100});
    const p=point(origin,.5),q=point(origin+1,.5),f=planes.get(z).find(f=>C.contains(f.poly,p));
    if(!f)continue;
    for(const h of planes.get(host)){
     const delta=p=>C.height(f,p)-C.height(h,p),gap=delta(p),rate=gap-delta(q);
     if(gap<.02||rate<.0001||!C.contains(h.poly,p))continue;
     const target=origin+gap/rate;
     if(!(shed?[.001,.5,.999]:[.5]).every(k=>{const a=point(target,k);return C.contains(h.poly,a)&&Math.abs(delta(a))<.01}))continue;
     record(side,target,host,(shed?'Üst kenar':'Mahya')+' birleşimde '+fmt(gap)+' cm yukarıda',gap);
     break;
    }
   }
  }
  return list;
 }
 function mount(form,z,zones,C){
  const notes=inspect(zones,C).filter(n=>n.id===z.id);
  if(!notes.length)return;
  const box=document.createElement('section');box.className='roof-join-check';
  const title=document.createElement('strong');title.textContent='Çatı birleşimini kontrol et';box.append(title);
  for(const n of notes){const p=document.createElement('p');p.textContent=n.message;box.append(p)}
  const button=document.createElement('button');button.type='button';button.textContent='Önerilen saçakları uygula';
  form.addEventListener('input',()=>{button.disabled=true;button.textContent='Önce formdaki değişiklikleri uygula'},{once:true});
  button.onclick=()=>{
   root.RoofStudio.commit(()=>{
    const current=G.roofs.find(r=>r.id===z.id);
    if(!current)throw Error('Çatı bölümünü yeniden seçin.');
    delete current.eaveRule;
    for(const n of notes)current.eaves[n.side]=n.after;
   });
  };
  box.append(button);form.prepend(box);
 }
 root.RoofJunctions={inspect,mount};
})(typeof window==='undefined'?globalThis:window);
