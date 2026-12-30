# encoding: UTF-8
# Kapı/pencere üstü zikzak kafes: simetri, üstte dikme yok, çaprazlar başlık ile üst kayıt arasında.
require 'json'
require_relative 'prefabrikten_karkas/frame_core'
F=Prefabrikten::Karkas::FrameCore;P=Prefabrikten::Karkas::PanelCore
R=JSON.parse(File.read(File.join(__dir__,'profile-rules.json')))
def ok(v,m) raise m unless v end
rng=Random.new(71);n=0;flat=0
1200.times do |t|
  w=rng.rand(1800.0..6500.0);h1=rng.rand(2300.0..3300.0);h2=rng.rand<0.5 ? h1 : h1+rng.rand(-280.0..280.0)
  ow=rng.rand(400.0..[2600.0,w-500].min);ox=rng.rand(200.0..w-ow-200);door=rng.rand<0.5
  oz=door ? 0.0 : rng.rand(300.0..1200.0);oh=rng.rand(500.0..[2250.0,[h1,h2].min-oz-60].min)
  o={x:ox,z:oz,width:ow,height:oh}
  begin
    d=F.layout(w,[h1,h2].max,625,[80,90,120].sample(random:rng),1.2,R,{cladding:%w[osb boardex betopan].sample(random:rng),bracing:'edges',header_type:'truss',openings:[o],top_profile:[[0,h1],[w,h2]]})
  rescue ArgumentError
    next
  end
  q=d[:openings][0];name="#{t} #{w.round}×#{h1.round}/#{h2.round} #{o}"
  webs=d[:parts].select { |p| p[:role]=='baslik_caprazi' }.map { |p| p[:centreline_mm].sort_by(&:first) }
  unless q[:truss]
    ok(webs.empty?,"#{name}: kafessiz açıklıkta çapraz");flat+=1;next
  end
  ok(webs.length>=2 && webs.length.even?,"#{name}: çapraz sayısı #{webs.length}")
  mid=(q[:hl]+q[:hr])/2
  xs=webs.flat_map { |a| a.map(&:first) }.sort
  ok(xs.zip(xs.reverse).all? { |a,b| (a+b-2*mid).abs<0.01 },"#{name}: simetrik değil")
  ok(webs.flatten(1).all? { |x,z| x>=q[:hl] && x<=q[:hr] && z>q[:z]+q[:height] && z<q[:truss_top]+0.01 },"#{name}: kafes dışına taşma")
  above=d[:parts].select { |p| %w[dikme yardimci_dikme ara_kayit].include?(p[:role]) && p[:centreline_mm].all? { |x,_| x>q[:hl]-1 && x<q[:hr]+1 } && p[:centreline_mm].map(&:last).max>q[:z]+q[:height]+1 && p[:centreline_mm].map(&:last).min<q[:truss_top]-46 }
  ok(above.empty?,"#{name}: açıklık üstünde düzensiz parça #{above.map { |p| [p[:role],p[:centreline_mm]] }}")
  n+=1
end
ok(n>500,"az kafes: #{n}")
# 16 mm betopan döşeme: kirişler 625'te, kayıtlar 1250'de; levhanın dört kenarı ve ortası çelikte.
d=F.layout(3800,2950,625,150,1.2,R,{kind:'floor',cladding:'betopan16',bracing:'none',blocking_mode:'segmented'})
ok(d[:grid][:pitch]==625 && d[:blocking_rows_mm]==[1250,2500] && d[:cladding_thickness_mm]==16,"betopan döşeme #{d[:grid]} #{d[:blocking_rows_mm]}")
ok([625,1250,1875,2500,3125].all? { |x| d[:stud_centres_mm].include?(x) },'625 kirişleri')
ok(d[:warnings].any? { |v| v.include?('220 kg/m²') },'betopan yük uyarısı')
ok(P.grid(3800,2950,500,{kind:'floor',cladding:'betopan16',orientation:'horizontal'}).then { |g| g[:pitch]==500 && g[:row_pitch]==1250 && g[:notes].none? { |v| v.include?('314') } },'dik serilen levhada 500')
# Varsayılan döşeme aksı: 1250 mm levhanın üçte biri, kayıt 1250; üretici yük uyarısı çıkmaz.
d=F.layout(3800,2950,420,150,1.2,R,{kind:'floor',cladding:'betopan16',bracing:'none',blocking_mode:'segmented'})
ok((d[:grid][:pitch]-1250/3.0).abs<0.01 && d[:blocking_rows_mm]==[1250,2500],"417 döşeme #{d[:grid]} #{d[:blocking_rows_mm]}")
ok([1250,2500].all? { |x| d[:stud_centres_mm].any? { |s| (s-x).abs<0.01 } },'levha ekleri kirişte')
ok(d[:warnings].none? { |v| v.include?('314') },'417 aksta gereksiz uyarı')
puts "PASS: #{n} zikzak başlık, #{flat} dar üst bant; 16 mm betopan döşeme düzeni."
