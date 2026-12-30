/* Plan Studio • length units are cm. Yön describes the row of trusses, never their span. */
const TrussDirection = (() => {
  const cm=n=>n.toLocaleString('tr-TR',{maximumFractionDigits:2});
  function bounds(points){
    const xs=points.map(p=>p.x),ys=points.map(p=>p.y);
    const x=Math.min(...xs),y=Math.min(...ys);
    return {x,y,w:Math.max(...xs)-x,d:Math.max(...ys)-y};
  }
  function decide(w,d,preference='auto'){
    if(!(Number.isFinite(w)&&Number.isFinite(d)&&w>0&&d>0))throw Error('İki açıklık da sıfırdan büyük olmalı.');
    const best=Math.abs(w-d)<.005?null:w>d?'yatay':'dikey';
    const dir=['yatay','dikey'].includes(preference)?preference:best;
    const row=dir==='yatay';
    return {w,d,best,dir,square:!best,long:!!best&&dir!==best,
      span:!dir?null:row?d:w,length:!dir?null:row?w:d,
      gutters:!dir?'Seçim gerekli':row?'Ön ve arka':'Sol ve sağ',
      sequence:!dir?'Seçim gerekli':row?'Yatay →':'Dikey ↓',
      crossing:!dir?'Seçim gerekli':row?'Ön ↔ arka':'Sol ↔ sağ'};
  }
  function assess(body,porches=[],preference='auto'){
    const parts=porches.filter(p=>p.main);
    const main=bounds(body.concat(...parts.map(p=>p.points)));
    const children=porches.filter(p=>!p.main).map(p=>{
      const {w,d}=bounds(p.points);
      return {id:p.id,...decide(w,d,p.preference)};
    });
    return {...main,...decide(main.w,main.d,preference),children,ids:parts.map(p=>p.id)};
  }
  // Simple uninterrupted modular facades for the training model only.
  function stations(length){
    const marks=[0];
    for(let t=125.5;t<length-.005;t+=125.5)marks.push(t);
    marks.push(length);
    return marks;
  }
  function panels(length,k,parallel){
    const a=stations(length),end=parallel?0:k/2;
    a[0]+=end;a[a.length-1]-=end;
    return a.slice(1).map((b,i)=>({a:a[i],b,w:b-a[i]}));
  }
  function corner(x,y,k,row,sx,sy){
    return row?{x:x-(sx>0?k/2:0),y:y-k/2,w:k/2,h:k}:
               {x:x-k/2,y:y-(sy>0?k/2:0),w:k,h:k/2};
  }
  return Object.freeze({decide,assess,bounds,stations,panels,corner,cm});
})();
window.TrussDirection=TrussDirection;
