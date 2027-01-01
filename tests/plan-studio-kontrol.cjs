// node tests/plan-studio-kontrol.cjs --version 437 [--only 327,401,412,413,414,415,416,417,418,419,420,421,422,423,424,425,426,427,428,429,430,431,432,433,434,435,436,437] [--json result.json]
// Each original regression runs in its own process. No customer data or temp test copies.
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const assert=require('node:assert/strict'),{spawnSync}=require('node:child_process');
const root=path.join(__dirname,'..'),dir=path.join(root,'taslaklar/odak-atolyesi');
const read=f=>fs.readFileSync(f,'utf8').replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const tests={
 327:'Boş proje, pano aksları, duvar sıraları',347:'Pencere ve kapı boyutları, pano, geçmiş',
 350:'İki kat, veranda alanı, kat paftaları ve metraj',351:'Ortak logo, katlar, çıktı ve kayıt',
 367:'Telefon sunumu ve yüksek çözünürlüklü çıktı',371:'Veranda, balkon, çatı araçları',
 381:'Proje ayarları, kalınlık, geri alma ve kayıt',382:'Cumba açıklığı',383:'Cumba yönü',
 384:'Dört yönde cumba ve eksik örtü',385:'Dönüşler, bölünmüş cephe',386:'Çelik birleşimleri ve yeniden açma',
 387:'Tezgâh, cihazlar ve sunum',388:'Mutfak, evye ve dönüşüm',389:'Fırın, ocak, katalog ve çakışma',390:'Mutfak ve imalat ayrımı',
 391:'Dolaplar, kesim, dönüşler',392:'Katalog, yerleşim, çarpışmada geri dönüş',
 397:'Banyo, cihazlar, tesisat ve kayıt',401:'Temiz su kaynak modülü, tesisat ve malzeme',
 402:'6 ve 10 cm duvar, CAD aksları, yön değişimi',404:'Ürün ve gider ölçüsü, pafta ve DXF',
 406:'Ortak kanal, ölçüler, eski kayıt',407:'Çatı, veranda, köşe, 3B ve sabit 407 demosu',
 408:'Makas doğrultusu, kare ve ayrık yapılar',409:'L plan, H, köşe, iptal, onay ve geri dönüş',
 410:'KDV, fiyat, sunum ve modelin korunması',411:'A3, telefon, antet ve ölçek',
 412:'Bölümler arası ölçü, mesnet, sevk, beton ve kat sınırı',
 413:'Aşık dizilimi, düz mahya, bindirme, onay, sevk ve maliyet',
 414:'Prefabrik çatı eğimi, elle değişiklik ve kayıtlı hesapların korunması',
 415:'Dolu panoda tam stok, yarım pano ve sahada kesim',
 416:'Ürün, pano kesimi, ortak ve özel pencere alt kotu, iki kat ve 3B',
 417:'Geniş pencere, iki 400 mm için bir tam pano ve 1170 mm iç pano sevki',
 418:'Tek özel başın içindeki cumba eğimi ve öndeki ayrı baş makas',
 419:'Cumba aşıklarının özel baş aksına kadar kesintisiz uzaması',
 420:'Veranda direğinde yandan geçme U, ortak üst kot ve tekil malzeme',
 421:'Elle açıklık direği, duvar yüzü, çektirme U, montaj ve kayıt',
 422:'Açıklık direğinde ara omega, 60 ve 100 mm pano boyu, veranda ve stok',
 423:'Ayrı pencere sevki, metal kasa, PVC, yalıtım ve montaj eşlemesi',
 424:'Veranda kirişlerinde net açıklık, özel sevk boyu, montaj ve maliyet',
 425:'Özel baş makas birleşiminde duvardan direğe kesintisiz saçak omegası',
 426:'Eğimli baş makas Z hattı, kot farkı, stok, manuel sevk ve 3B rehber',
 427:'Baş makas Betopanı, aşık uçları ve Alın V içinde kapama U',
 428:'Düz mahya bindirmesi, cumba ve B alt birleşimi',
 429:'Cumba alt çatısı ve alın birleşiminde kaplama sürekliliği',
 430:'Sandviç panelde Alın V payı ve iki kenardan ortak kesim',
 431:'Cumba aşıklarında ortak boy, kesim, sevk, pafta ve maliyet',
 432:'Ara omega başlangıcı, iç yüz, arşiv, mahal ve kat yalıtımı',
 433:'Makas pafta kodu, iç geçiş, yerleşim ve küsuratlı metraj',
 434:'Pencere yanları, yavru alın omegası ve çatı tarama kotu',
 435:'Üç yüzlü cumbada tek tepe, ön eğim, şingıl ve omega kotu',
 436:'Köşe direği ve çektirme U yönü, temas yüzü, 3B ve DXF',
 437:'Eş kotlu beşik çatı birleşiminde mahya, dere ve gerçek kademeler'
};
function verify(version){
 const base=path.join(dir,'plan-studio-'+version),file=path.join(dir,'prefabrik-'+version+'.html');
 const raw=fs.readFileSync(file),html=read(file);
 for(const id of ['homeCatalog','data']){
  const data=JSON.parse(html.match(new RegExp('<script id="'+id+'" type="application/json">([\\s\\S]*?)</script>'))[1]);
  assert(data===null||JSON.stringify(data)==='{}','Dağıtımda proje kaydı var');
 }
 const pack=html.match(/<script id="program" type="application\/octet-stream">([A-Za-z0-9+/=]+)<\/script>/)[1];
 assert(html.replace(pack,'@@PROGRAM@@')===read(path.join(base,'shell.html')),'Dış uygulama farklı');
 const {editor,assets}=JSON.parse(require('node:zlib').gunzipSync(Buffer.from(pack,'base64')));
 assert(editor===read(path.join(base,'editor.html'))&&editor.includes('data-release="'+version+'"'),'Editör sürümü farklı');
 const manifest=JSON.parse(read(path.join(base,'assets.json')));
 assert.deepEqual(Object.keys(manifest).sort(),Object.keys(assets).sort());
 for(const [name,m] of Object.entries(manifest)){
  assert(/^[\w.-]+$/.test(name)&&/^(common|\d+)$/.test(m.source)&&name!=='rayon-local.js');
  const src=read(path.join(dir,m.source==='common'?'':'plan-studio-'+m.source,name));
  assert(sha(src)===m.sha256,'Kaynak özeti farklı · '+name);
  if(name==='phone-type.js'){
   const fonts=path.join(dir,'plan-studio-380/poppins');
   const block=assets[name].match(/assets=(\{[^\n]+?\})/)[1];
   const license=assets[name].match(/const license=("(?:\\.|[^"\\])*")/)[1];
   assert.equal(JSON.parse(license),read(path.join(fonts,'OFL.txt')));
   const faces=JSON.parse(block);
   assert.deepEqual(Object.keys(faces),['400','500','600']);
   for(const [i,f] of ['Regular','Medium','SemiBold'].entries()){
    assert(faces[400+i*100]==='data:font/ttf;base64,'+fs.readFileSync(path.join(fonts,'Poppins-'+f+'.ttf')).toString('base64'),'Yazı tipi farklı');
   }
   assert(assets[name].replace(block,'/* FONT_DATA */{}').replace(license,"/* FONT_LICENSE */''")===src,'Telefon şablonu farklı');
  }else assert(assets[name]===src,'Dağıtım kaynaktan farklı · '+name);
 }
 return {version,sha256:sha(raw),assets:Object.keys(manifest).length};
}
function runCase(id,v){
 assert(Object.hasOwn(tests,id)&&/^\d+$/.test(v));
 const filename=path.join(__dirname,'plan-studio-'+id+'.cjs');
 let body=read(filename);
 if(id==='401'){
  const src=JSON.parse(read(path.join(dir,'plan-studio-'+v,'assets.json')))['water-supply.js'].source;
  assert(body.includes('plan-studio-401/water-supply.js')&&/^\d+$/.test(src));
  body=body.replace('plan-studio-401/water-supply.js','plan-studio-'+src+'/water-supply.js');
 }else{
  const old='prefabrik-'+id+'.html',target='prefabrik-'+v+'.html';
  assert(body.includes(old),'Test hedefi yok · '+id);
  body=body.replaceAll(old,target).replaceAll('5.9.'+id,'5.9.'+v);
  assert(body.match(/prefabrik-\d+\.html/g).every(t=>t===target));
 }
 const init=require('node:vm').compileFunction(body,['require','module','exports','__filename','__dirname'],{filename});
 init(require('node:module').createRequire(filename),module,module.exports,filename,__dirname);
}
function main(){
 const argv=process.argv.slice(2);
 if(argv[0]==='--case')return runCase(argv[1],argv[2]);
 const opts={};
 for(let i=0;i<argv.length;i+=2){
  assert(['--version','--only','--json'].includes(argv[i])&&argv[i+1],'Geçersiz parametre');
  opts[argv[i]]=argv[i+1];
 }
 const latest=Math.max(...fs.readdirSync(dir).map(n=>Number(n.match(/^prefabrik-(\d+)\.html$/)?.[1]||0)));
 const v=opts['--version']||String(latest);
 assert(/^\d+$/.test(v),'Sürümü sayı olarak verin');
 if(!opts['--only'])assert(Object.hasOwn(tests,v),'Sürüme ait testi kontrol listesine ekleyin · '+v);
 if(opts['--json'])assert(!fs.existsSync(opts['--json']),'Rapor yolu dolu, yeni bir dosya adı verin');
 const ids=opts['--only']?.split(',')||Object.keys(tests);
 assert(ids.length&&ids.every(id=>Object.hasOwn(tests,id))&&ids.length===new Set(ids).size,'Geçersiz kontrol seçimi');
 const report={...verify(v),scope:opts['--only']?'selected':'full',results:[]};
 console.log('Plan Studio '+v+' · '+report.assets+' kaynak ve dağıtım doğrulandı · '+report.sha256);
 const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>!/^PS_/i.test(k)));
 for(const id of ids){
  const child=spawnSync(process.execPath,[__filename,'--case',id,v],{env,cwd:root,timeout:180000,encoding:'utf8',windowsHide:true});
  const ok=child.status===0&&!child.error&&/^(PASS|\d+ (OK|right-click))/m.test(child.stdout);
  console.log(ok?'GEÇTİ':'KALDI',id,tests[id]);
  report.results.push({test:id,name:tests[id],ok,exit:child.status});
  if(!ok){
   process.exitCode=1;
   console.error(String(child.error||child.stderr||child.stdout||'Başarı kaydı yok').slice(-1600));
  }
 }
 const n=report.results.filter(r=>r.ok).length;
 assert(verify(v).sha256===report.sha256,'Test sırasında dağıtım değişti');
 console.log(n+'/'+ids.length+' kontrol grubu geçti.');
 if(opts['--json'])fs.writeFileSync(opts['--json'],JSON.stringify(report,null,2)+'\n',{flag:'wx'});
}
main();
