// Positions are centimetres in a continuous run. The caller supplies the
// same rough opening that the shop drawing uses, including reversed walls.
(function(root){
 'use strict';
 const eps=.01;
 const inside=(h,x)=>x>h.a+eps&&x<h.b-eps;
 function inspect(slots,holes){
  const problems=new Map(),panels=new Map();
  const mark=(h,message)=>problems.set(h.e.id,message);
  for(const h of holes){
   if(!slots.some(s=>h.a>=s.a-eps&&h.b<=s.b+eps))
    mark(h,'Açıklık veya imalat boşluğu pano sınırını aşıyor.');
  }
  for(const s of slots){
   const hits=holes.filter(h=>h.a<s.b-eps&&h.b>s.a+eps);
   if(hits.length>1)for(const h of hits)mark(h,'Aynı panoda birden fazla açıklık var.');
   const messages=[...new Set(hits.map(h=>problems.get(h.e.id)).filter(Boolean))];
   if(messages.length)panels.set(s,messages.join(' '));
  }
  return {holes,problems,panels};
 }
 function at(check,x){return check.holes.find(h=>inside(h,x))?.e}
 root.OpeningCheck={inspect,at};
})(typeof window==='undefined'?module.exports:window);
