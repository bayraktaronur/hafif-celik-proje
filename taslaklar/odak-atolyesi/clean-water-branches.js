// Ön tasarım. Her ağ için aynı kesintisiz duvar yolundaki sıra ölçüsü cm'dir.
// Gerçek boru boyu, eğim, kot, kesit veya geçiş onayı üretmez.
function cleanWaterBranches(entries, fixtures) {
  const ports = {cold: [], hot: []}, ids = new Set();
  for (const f of fixtures) {
    if (!f.id || ids.has(f.id)) throw Error('Her ürüne ayrı kimlik verin.');
    ids.add(f.id);
    const add = (water, port) => {
      const at = f[port];
      if (!Number.isFinite(at)) throw Error(f.id + ' için su bağlantı yerini kontrol edin.');
      ports[water].push({id:f.id, port, at});
    };
    switch (f.kind) {
      case 'shower': case 'basin':
        add('cold','cold'); add('hot','hot'); break;
      case 'wc':
        add('cold','tank');
        if (f.spray != null) add('cold','spray');
        break;
      case 'washer':
        add('cold','cold'); break;
      default: throw Error('Bu ürün için bağlantı türü belirlenmedi.');
    }
  }
  const result = {};
  for (const water of ['cold','hot']) {
    const taps = ports[water].sort((a,b)=>a.at-b.at);
    const start = entries[water], spans = [], tees = [];
    if (taps.length) {
      if (!Number.isFinite(start)) throw Error('Dış besleme yerini seçin.');
      if (taps.some((t,i)=>t.at===start || t.at===taps[i-1]?.at))
        throw Error('Aynı hizadaki bağlantıları kontrol edin.');
      const left=taps.filter(t=>t.at<start).reverse(), right=taps.filter(t=>t.at>start);
      if (left.length && right.length) tees.push({at:start, port:'feed'});
      for (const side of [left,right]) {
        let from=start;
        for (const [i,t] of side.entries()) {
          spans.push({from,to:t.at,uses:[...new Set(side.slice(i).map(p=>p.id))]});
          if (i+1<side.length) tees.push(t);
          from=t.at;
        }
      }
    }
    result[water]={entry:taps.length?start:null,taps,spans,tees};
  }
  return result;
}
if (typeof module !== 'undefined') module.exports = cleanWaterBranches;
