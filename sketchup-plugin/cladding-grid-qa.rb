# encoding: UTF-8
# Kaplama → aks kuralı. Beklenen sayılar elle yazıldı; yerleşim levha levha bağımsız ölçülür.
require 'json'
require_relative 'prefabrikten_karkas/frame_core'
K=Prefabrikten::Karkas;F=K::FrameCore;P=K::PanelCore
R=JSON.parse(File.read(File.join(__dir__,'profile-rules.json')))
def ok(v,m) raise m unless v end
def pitch(o,i,cap,dir='vertical',govern='auto') P.grid(5000.0,2500.0,cap,{cladding:o,inner_cladding:i,orientation:dir,govern:govern})[:pitch].round(1) end
{ ['boardex','gypsum',625]=>600, ['osb','none',625]=>610, ['osb1250','none',625]=>625, ['betopan','none',625]=>625,
  ['osb','gypsum',625]=>600, ['betopan','gypsum',625]=>600, ['none','gypsum',625]=>600, ['none','none',625]=>625,
  ['boardex','gypsum',420]=>400, ['osb','none',420]=>406.7, ['betopan','none',420]=>416.7, ['betopan','gypsum',420]=>400,
  ['boardex','gypsum',315]=>300, ['betopan','none',315]=>312.5,
  # 600 sınırında OSB ve betopan ikiye bölünmez; levha 1200'e kesilir.
  ['osb','none',600]=>600, ['betopan','none',600]=>600 }.each { |(o,i,cap),want| got=pitch(o,i,cap);ok((got-want).abs<0.06,"#{o}+#{i}/#{cap}: #{got}, beklenen #{want}") }
ok(pitch('osb','gypsum',625,'horizontal')==600 && pitch('betopan','none',625,'horizontal')==625,'yatay levha')
ok(pitch('betopan','gypsum',625,'vertical','outer')==625 && pitch('betopan','gypsum',625,'vertical','inner')==600,'düzeni belirleyen yüz')
ok(P.grid(5000.0,2500.0,625,{cladding:'betopan',inner_cladding:'gypsum',govern:'outer'})[:notes].any? { |n| n.include?('oturmaz') },'uymayan iç levha uyarısı')
begin;P.grid(5000.0,2500.0,625,{cladding:'yok-boyle'});raise 'hata bekleniyordu';rescue ArgumentError;end
rng=Random.new(70);keys=P::CLADDING['boards'].keys;n=0
1500.times do |t|
  w=rng.rand(900.0..7000.0).round(1);h=rng.rand(2100.0..3200.0).round(1);cap=[625,420,315,600,500].sample(random:rng)
  o=(keys+['none']).sample(random:rng);i=(keys+['none']).sample(random:rng);dir=%w[vertical horizontal].sample(random:rng)
  d=F.layout(w,h,cap,90,1.2,R,{cladding:o,inner_cladding:i,orientation:dir,bracing:'edges',spacing_slack:cap==625 ? 0 : 22.5})
  name="#{t}: #{o}+#{i} #{dir} #{w}×#{h}/#{cap}";g=d[:grid];c=d[:stud_centres_mm]
  [[o,g],[i,g]].each do |k,_|
    next if k=='none'
    b=P::CLADDING['boards'][k];sx,sz=b.values_at('width','length');sx,sz=sz,sx if dir=='horizontal'
    use=((sx/g[:pitch]+1e-4).floor*g[:pitch])
    x=use;while x<w-1;ok(c.any? { |s| (s-x).abs<=22.51 },"#{name}: #{k} eki #{x.round} dikmesiz");x+=use;end
    ok(g[:pitch]<=b['maxSpacing']+0.01,"#{name}: aks #{g[:pitch]} levha sınırını aşıyor")
    ok(use>=sx*0.95 || g[:notes].any?,"#{name}: kesim yazılmadı")
  end
  ok(c.each_cons(2).all? { |a,b| b-a<=[cap+22.51,625.01].min },"#{name}: aks #{c.each_cons(2).map { |a,b| b-a }.max}")
  ok(([0]+d[:blocking_rows_mm]+[h]).each_cons(2).all? { |a,b| b-a<=1350.01 },"#{name}: ara kayıt aralığı #{d[:blocking_rows_mm]}")
  n+=1
end
# Aynı duvarda levha seçimi çeliği gereksiz artırmaz (eski kuralda OSB +%33, betopan +%46).
kg=lambda { |o| F.layout(5000,2500,625,90,1.2,R,{cladding:o,bracing:'edges'})[:parts].sum { |p| p[:length_mm] } }
ok(kg['osb']<=kg['boardex']*1.01 && kg['betopan']<=kg['gypsum']*1.01,'levha seçimi çeliği şişiriyor')
puts "PASS: #{n} kaplama yerleşimi; her levha eki dikmede, aks ve kayıt sınırları içinde."
