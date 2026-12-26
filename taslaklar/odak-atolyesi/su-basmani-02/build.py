from pathlib import Path
import re, json, hashlib
w=Path(__file__).resolve().parent
base=w.parent
src=base/'plan-studio-352'
def read(p): return p.read_text('utf-8-sig')
manifest=json.loads(read(src/'assets.json'))
def asset(k):
 m=manifest[k]
 s=read((base if m['source']=='common' else base/('plan-studio-'+m['source']))/k)
 assert hashlib.sha256(s.encode()).hexdigest()==m['sha256']
 return s
s=asset('single-engine.js')
start=s.index('(function(root,factory){const api=factory();if(typeof module===')
while 'root.RoofCore=api;' not in s[start:start+180]:
 start=s.index('(function(root,factory){const api=factory();if(typeof module===',start+1)
roof=s[start:s.index('\n});',s.index('return {SHINGLE_COLORS,shinglePaint,subtract,roofLayerView',start))+4]
engine='\n'.join([roof,asset('foundation-solid.js'),asset('foundation-core.js'),asset('foundation-entrances.js')])
assert '</script' not in engine
# Generic fixture only. No customer drawing or uploaded reference.
data=json.loads(read(w/'example.json'))
html=(read(w/'layout.html')
      .replace('/*CORE*/',engine)
      .replace('/*CORNER*/',read(w/'corner.js'))
      .replace('/*DATA*/',json.dumps(data,ensure_ascii=False))
      .replace('/*APP*/',read(w/'app.js'))
      .replace('<!--GUIDE-->',read(w/'guide.html')))
(w/'index.html').write_text(html,'utf-8',newline='\n')
