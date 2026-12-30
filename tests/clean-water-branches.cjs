// Bağımsız, temsili duvar güzergâhı. Proje veya müşteri verisi gerekmez.
const assert = require('node:assert/strict');
const plan = require('../taslaklar/odak-atolyesi/clean-water-branches.js');
const entries = {cold:200,hot:180};
const fixtures = [
  {id:'d',kind:'shower',cold:-30,hot:-45},
  {id:'k',kind:'wc',tank:97,spray:125},
  {id:'l',kind:'basin',cold:470,hot:455},
  {id:'m',kind:'washer',cold:320}
];
const full = plan(entries,fixtures);
assert.deepEqual(full,plan(entries,[...fixtures].reverse()));
assert.deepEqual(full.cold.taps.map(t=>t.port),['cold','tank','spray','cold','cold']);
assert.deepEqual(full.hot.taps.map(t=>t.id),['d','l']);
assert.deepEqual(full.cold.tees.map(t=>t.at),[200,125,97,320]);
assert.deepEqual(full.hot.tees,[{at:180,port:'feed'}]);
assert.deepEqual(full.cold.spans.filter(s=>s.uses.includes('l')),[
  {from:200,to:320,uses:['m','l']},{from:320,to:470,uses:['l']}
]);
const moved=structuredClone(fixtures);
moved[3].cold=350;
const shifted=plan(entries,moved);
assert.deepEqual(shifted.hot,full.hot);
assert.equal(shifted.cold.tees.at(-1).at,350);
assert.equal(shifted.cold.spans.at(-1).from,350);
assert.equal(shifted.cold.spans.at(-1).to,470);
assert.deepEqual(plan(entries,fixtures),full);
const noWasher=plan(entries,fixtures.slice(0,3));
assert.deepEqual(noWasher.hot,full.hot);
assert.deepEqual(noWasher.cold.spans.at(-1),{from:200,to:470,uses:['l']});
assert.equal(noWasher.cold.tees.length,3);
assert.equal(noWasher.cold.taps.length,4);
const wcOnly=plan({cold:10},[{id:'k',kind:'wc',tank:60}]);
assert.deepEqual(wcOnly.hot,{entry:null,taps:[],spans:[],tees:[]});
assert.equal(wcOnly.cold.tees.length,0);
const end=plan({cold:-90,hot:-75},fixtures);
assert.ok(!end.cold.tees.some(t=>t.port==='feed'));
assert.deepEqual(end.hot.spans.map(s=>s.to),[-45,455]);
assert.throws(()=>plan(entries,[...fixtures,fixtures[0]]),/kimlik/);
assert.throws(()=>plan(entries,[{...fixtures[3],cold:NaN}]),/yerini/);
assert.throws(()=>plan({},fixtures),/besleme/);
assert.throws(()=>plan(entries,[{...fixtures[3],cold:200}]),/hizadaki/);
assert.throws(()=>plan(entries,[{...fixtures[3],cold:470},fixtures[2]]),/hizadaki/);
console.log('OK · İki ayrı ana boru, T dalları, sıra, ortak yol, taşıma, silme, geçersiz bağlantı');
