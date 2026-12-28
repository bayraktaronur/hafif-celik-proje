// Local, read-only comparison. PS_CATALOG points to Standart-Projeler.
// PS_EXTRA is an optional standalone local project. No project files are stored here.
// The audit counts actual records. Known omissions are findings, never expected defaults.
const {chromium} = require('playwright');
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const {pathToFileURL} = require('node:url');
const sum = (rows,i) => rows.reduce((n,r)=>n+Number(r[i]),0);
const isPending = r => /net kesim teyit/i.test(r[3]);
function compare(id,{book,steps,floors,revision}){
  function table(title,fields) {
    const b = book.find(([name])=>name===title)?.[1];
    assert(b?.length, id+' / '+title);
    for(const [i,field] of Object.entries(fields))assert.equal(b[0][i],field);
    return b.slice(1);
  }
  const bills = table('Kat ve montaj',{1:'Grup',5:'Hesap',7:'Sevk',9:'Kaynak'});
  const cut = table('İmalat kontrolü',{1:'Kimlik',3:'Ölçü'});
  const checks = table('Kontrol',{1:'İnceleme'});
  const levels = [...new Set(cut.map(r=>r[0]))].filter(name=>!/^Ara kat/.test(name));
  assert.equal(levels.length,floors.length);
  const frames = word=>checks.reduce((n,r)=>n+Number(r[1].match(new RegExp('^(\\d+) şasenin net '+word+' teyit'))?.[1]||0),0);
  const rows = floors.map((f,i)=>{
    const level = levels[i], here = r=>r[0]===level;
    const bill = bills.filter(here);
    const panels = cut.filter(r=>here(r)&&r[1].includes('/panel:'));
    const pending = panels.filter(isPending);
    const pendingIds = new Set(pending.map(r=>r[1]));
    const marked = bill.filter(r=>r[1]==='Panel'&&isPending(r)&&Number(r[7])>0);
    const ids = marked.flatMap(r=>r[9].split(' · '));
    assert.equal(pendingIds.size,pending.length);
    assert.equal(new Set(ids).size,ids.length);
    assert(ids.every(key=>pendingIds.has(key)), id+' '+level+' / sevk kaynağı');
    const placement = sum(bill.filter(r=>r[2].includes('makas — yerleşim')),5);
    const count = kind=>steps.filter(s=>(s.level||levels[0])===level && s.kind===kind).length;
    const names = f.beamRows.map(a=>a.replace(/^beam:/,''));
    const noBody = names.filter(a=>!f.beamIds.includes(a));
    const extraBody = f.beamIds.filter(a=>!names.includes(a));
    const result = {level,panels:panels.length,pending:pending.length,marked:sum(marked,7),
      markedRows:marked.length,markedSources:ids.length,doors:pending.filter(r=>r[2].startsWith('Kapılı')).length,
      windows:pending.filter(r=>r[2].startsWith('Pencereli')).length,trusses:placement,upperSteps:count('trussU'),
      beams:names.length,modelBeamIds:f.beamIds.length,beamSteps:count('beam'),noBody,extraBody,
      rain:checks.filter(r=>here(r)&&r[1].includes('Otomatik iniş eklenmedi')).length,
      edge:f.omega.filter(p=>p.risk).length,stair:f.omega.filter(p=>p.stair).length};
    return result;
  });
  return {id,revision,rows,lengths:frames('boyu'),widths:frames('eni'),
    crossed:checks.filter(r=>r[1]==='Üst duvar boşluktan geçiyor').length};
}
async function inspect(frame) {
  return frame.evaluate(()=>{
    const report=BuildingStudio.report(), revision=Studio.state().revision;
    const book=BuildingStudio.book(report).filter(x=>['Kat ve montaj','İmalat kontrolü','Kontrol'].includes(x.title))
      .map(x=>[x.title,x.table.slice(3)]);
    const steps=ProjectReview.current().list.map(({kind,level})=>({kind,level}));
    const floors=[];
    RoofStudio.reviewScene(scene=>{
      const beams=scene.items.filter(s=>s.kind==='beam');
      const beamRows=LoadingList.calculate().rows.filter(r=>r.name==='Veranda kirişi').flatMap(r=>r.sources.map(s=>s.id));
      const omega=PrefabOmega60.build().parts.map(p=>({risk:!!p.edgeRisk,stair:!!p.stairTrim}));
      floors.push({beamRows,beamIds:[...new Set(beams.map(b=>b.sourceSegmentId))],omega});
    });
    return {book,steps,floors,revision};
  });
}
(async()=>{
  const folder=process.env.PS_CATALOG, errors=[], catalog=[];
  assert(folder, 'PS_CATALOG gerekli');
  const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_PATH||undefined});
  async function run(id,file){
    const page=await browser.newPage({offline:true,viewport:{width:1440,height:910}});
    try{
      page.on('pageerror',e=>errors.push(id+' / '+e.message));
      await page.goto(pathToFileURL(path.resolve(file)).href);
      await page.waitForFunction(()=>document.querySelector('iframe.active')?.contentWindow?.CommandUI);
      const frame=await(await page.$('iframe.active')).contentFrame();
      const input=await inspect(frame);
      assert.equal(input.revision,process.env.PS_REVISION||'5.9.376');
      return compare(id,input);
    }finally{await page.close()}
  }
  try{
    for(const id of ['P511','P538','P528','P531','P717','P718','P724','P725']){
      const dir=fs.readdirSync(folder).find(d=>d.startsWith(id+'-'));
      assert(dir,id);
      const d=await run(id,path.join(folder,dir,id+'-Plan-Studio.html'));
      assert.equal(d.rows.length,id.startsWith('P7')?2:1);
      catalog.push(d);
    }
    const all=catalog.flatMap(d=>d.rows);
    const total=Object.fromEntries(Object.keys(all[0]).filter(k=>typeof all[0][k]==='number').map(k=>[k,all.reduce((n,r)=>n+r[k],0)]));
    for(const key of ['lengths','widths','crossed'])total[key]=catalog.reduce((n,d)=>n+d[key],0);
    const extra=process.env.PS_EXTRA?await run('Ek kontrol',process.env.PS_EXTRA):null;
    assert.deepEqual(errors,[]);
    const result={catalog,total,extra};
    if(process.env.PS_CHECK_FILE)fs.writeFileSync(process.env.PS_CHECK_FILE,JSON.stringify(result,null,2)+'\n');
    console.log(JSON.stringify(total));
    if(extra)console.log(JSON.stringify(extra));
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
