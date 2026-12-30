# encoding: UTF-8
# Eğimli üstlü, dört duvarlı oda kutusu + rastgele duvarlar. Yerleşimi bağımsız olarak ölçer.
require 'json'
require_relative 'prefabrikten_karkas/frame_core'
require_relative 'prefabrikten_karkas/wall_core'
require_relative 'prefabrikten_karkas/slab_core'
K=Prefabrikten::Karkas
RULES=JSON.parse(File.read(File.join(__dir__,'profile-rules.json')))
def ok(v,m) raise m unless v end

# Yerel panel düzleminde her parçanın dört köşesi.
def corners(p,f=45.0)
  a,b=p[:centreline_mm];l=p[:length_mm];ux=(b[0]-a[0])/l;uz=(b[1]-a[1])/l
  [a,b].flat_map { |q| [1,-1].map { |s| [q[0]-uz*s*f/2,q[1]+ux*s*f/2] } }
end
def audit(d,label)
  prof=d[:top_profile_mm];w=d[:width_mm]
  top=lambda { |x| K::WallCore.height_at(prof,x) }
  d[:parts].each do |p|
    corners(p).each { |x,z| ok(x>=-0.05 && x<=w+0.05 && z>=-0.05 && z<=top.call(x)+0.05,"#{label}: #{p[:role]} panel dışına taşıyor #{[x,z].inspect} top=#{top.call(x)}") }
    a,b=p[:centreline_mm]
    n=[(p[:length_mm]/10).ceil,2].max
    (0..n).each do |i|
      x=a[0]+(b[0]-a[0])*i/n;z=a[1]+(b[1]-a[1])*i/n
      ok(d[:openings].none? { |o| x>o[:x]+1 && x<o[:x]+o[:width]-1 && z>o[:z]+1 && z<o[:z]+o[:height]-1 },"#{label}: #{p[:role]} açıklığa giriyor")
    end
  end
  studs=d[:parts].select { |p| %w[dikme yardimci_dikme].include?(p[:role]) }.map { |p| [p[:centreline_mm][0][0],*p[:centreline_mm].map(&:last).minmax] }
  studs.combination(2) { |a,b| ok(!((a[0]-b[0]).abs<44.99 && [a[1],b[1]].max<[a[2],b[2]].min-0.05),"#{label}: dikmeler iç içe #{a} #{b}") }
  rails=d[:parts].select { |p| %w[ara_kayit aciklik_basligi denizlik alt_kayit].include?(p[:role]) }.map { |p| [p[:centreline_mm][0][1],*p[:centreline_mm].map(&:first).minmax,p[:role]] }
  rails.combination(2) { |a,b| ok(!((a[0]-b[0]).abs<44.9 && [a[1],b[1]].max<[a[2],b[2]].min-0.05 && d[:top_record_offset_mm]==0 && (d[:blocking_rows_mm] & [a[0],b[0]]).length<2),"#{label}: yataylar iç içe #{a} #{b}") }
  # Açıklık içinde yalnız levha hatları kalır; orada bir flanşlık fark araya dikme koydurmaz.
  d[:stud_centres_mm].each_cons(2) { |a,b| inside=d[:openings].any? { |o| (a+b)/2>o[:x] && (a+b)/2<o[:x]+o[:width] }
    ok(b-a<=d[:requested_max_spacing_mm]+(inside ? 45.01 : 0.01),"#{label}: aks") }
  braces(d,label)
end
# Çapraz yalnız gerçek dikme gözünde olur: iki yanında boydan boya dikme, arada dikme/açıklık yok, dar göz yok.
def braces(d,label)
  list=d[:parts].select { |p| p[:role]=='capraz' }.map { |p| p[:centreline_mm].sort_by(&:last) }
  studs=d[:parts].select { |p| p[:role]=='dikme' }.map { |p| [p[:centreline_mm][0][0],*p[:centreline_mm].map(&:last).minmax] }
  list.group_by { |c| c.map(&:first).minmax.map { |v| v.round(1) } }.each do |(l,r),group|
    a,b=l-11.25,r+11.25
    ok(b-a>=(d[:warnings].any? { |w| w.include?('göz bulunmadı') } ? 299.8 : 399.8),"#{label}: çapraz #{(b-a).round} mm dar gözde")
    ok(studs.none? { |x,*| x>a+1 && x<b-1 },"#{label}: çapraz gözünün içinde dikme var")
    ok(d[:openings].none? { |o| a<o[:x]+o[:width]-1 && b>o[:x]+1 },"#{label}: çapraz açıklık hizasında")
    [a,b].each { |c| s=studs.find { |x,*| (x-c).abs<0.2 }; ok(s && s[1]<46 && s[2]>K::WallCore.height_at(d[:top_profile_mm],c)-60,"#{label}: çapraz yanındaki dikme boydan boya değil") }
    group.sort_by { |c| c[0][1] }.each_cons(2) { |p,q| ok((p[1][0]-q[0][0]).abs<0.2 && q[0][1]-p[1][1]<60,"#{label}: çapraz zikzağı kopuk") }
    high=group.flatten(1).max_by(&:last)
    ok(group.map { |c| c[0][1] }.min<60 && K::WallCore.height_at(d[:top_profile_mm],high[0])-high[1]<60,"#{label}: çapraz alt kayıttan üst kayda ulaşmıyor")
  end
  # Çapraz gövdesi ile ara kayıt iç içe geçmez (düğümdeki uçlar dışında).
  d[:parts].select { |p| p[:role]=='ara_kayit' }.each do |p|
    z=p[:centreline_mm][0][1];lo,hi=p[:centreline_mm].map(&:first).minmax
    list.each do |(x0,z0),(x1,z1)|
      next unless z>z0+25 && z<z1-25
      x=x0+(x1-x0)*(z-z0)/(z1-z0);w=22.4*Math.hypot(x1-x0,z1-z0)/(z1-z0)
      ok(hi<=x-w || lo>=x+w,"#{label}: ara kayıt çaprazın içinden geçiyor z=#{z}")
    end
  end
  ok(d[:bracing]=='none' || list.any? || d[:warnings].any? { |w| w.start_with?('Çapraz konmadı') },"#{label}: çapraz yok ama uyarı da yok")
end
def box(x0,y0,x1,y1,z0,z1)
  p=[[x0,y0],[x1,y0],[x1,y1],[x0,y1]]
  [[p.map { |q| [*q,z0] }],[p.map { |q| [*q,z1] }]]+4.times.map { |i| a,b=p[i],p[(i+1)%4]; [[[*a,z0],[*b,z0],[*b,z1],[*a,z1]]] }
end
# w×l oda; y ile alçalan üst; önde kapı, sağda pencere. turn: plan dönüşü (derece)
def room(w,l,t,front,back,door,window,turn=0,floor=true)
  h=lambda { |y| front+(back-front)*y/l }
  o=[[0,0],[w,0],[w,l],[0,l]];i=[[t,t],[w-t,t],[w-t,l-t],[t,l-t]]
  dx0,dx1,dh=door;wy0,wy1,wz0,wz1=window
  faces=[]
  # taban: kapı yerinde kesik halka
  faces << [[[dx0,0,0],[0,0,0],[0,l,0],[w,l,0],[w,0,0],[dx1,0,0],[dx1,t,0],[w-t,t,0],[w-t,l-t,0],[t,l-t,0],[t,t,0],[dx0,t,0]]] if floor
  faces << [o.map { |x,y| [x,y,h.call(y)] },i.map { |x,y| [x,y,h.call(y)] }]
  [[0,0,w],[t,t,w-t]].each { |y,a,b| faces << [[[a,y,0],[dx0,y,0],[dx0,y,dh],[dx1,y,dh],[dx1,y,0],[b,y,0],[b,y,h.call(y)],[a,y,h.call(y)]]] }
  [[l,0,w],[l-t,t,w-t]].each { |y,a,b| faces << [[[a,y,0],[b,y,0],[b,y,h.call(y)],[a,y,h.call(y)]]] }
  [[0,0,l],[t,t,l-t]].each { |x,a,b| faces << [[[x,a,0],[x,b,0],[x,b,h.call(b)],[x,a,h.call(a)]]] }
  hole=lambda { |x| [[x,wy0,wz0],[x,wy1,wz0],[x,wy1,wz1],[x,wy0,wz1]] }
  [[w,0,l],[w-t,t,l-t]].each { |x,a,b| faces << [[[x,a,0],[x,b,0],[x,b,h.call(b)],[x,a,h.call(a)]],hole.call(x)] }
  [dx0,dx1].each { |x| faces << [[[x,0,0],[x,t,0],[x,t,dh],[x,0,dh]]] }
  faces << [[[dx0,0,dh],[dx1,0,dh],[dx1,t,dh],[dx0,t,dh]]]
  [wz0,wz1].each { |z| faces << [[[w-t,wy0,z],[w,wy0,z],[w,wy1,z],[w-t,wy1,z]]] }
  [wy0,wy1].each { |y| faces << [[[w-t,y,wz0],[w,y,wz0],[w,y,wz1],[w-t,y,wz1]]] }
  a=turn*Math::PI/180;c=Math.cos(a);s=Math.sin(a)
  faces.map { |ls| ls.map { |lp| lp.map { |x,y,z| [x*c-y*s+5000,x*s+y*c-2000,z+160.0] } } }
end
def footprint(w,web=90.0)
  o=w[:origin];[[0,0],[w[:width],0],[w[:width],web],[0,web]].map { |a,b| [o[0]+w[:x][0]*a+w[:y][0]*b,o[1]+w[:x][1]*a+w[:y][1]*b] }
end
def overlap(p,q)
  [p,q].each do |poly|
    poly.each_with_index do |a,i|
      b=poly[(i+1)%4];n=[b[1]-a[1],a[0]-b[0]];l=Math.hypot(*n);n=n.map { |v| v/l }
      r=[p,q].map { |s| s.map { |v| v[0]*n[0]+v[1]*n[1] }.minmax }
      gap=[r[0][0],r[1][0]].max-[r[0][1],r[1][1]].min
      return -gap if gap>-0.01
    end
  end
  Float::INFINITY
end

count=0
[0,90,37].each do |turn|
  [true,false].each do |floor|
    walls=K::WallCore.extract([room(3300.0,3100.0,140.0,2500.0,2200.0,[750.0,2550.0,2200.0-150],[900.0,1700.0,900.0,2000.0],turn,floor)],90)
    ok(walls.length==4,"4 duvar beklenirdi: #{walls.length}")
    ok(walls.none? { |w| w[:error] },walls.map { |w| w[:error] }.inspect)
    opens=walls.flat_map { |w| w[:openings] }.map { |o| [o[:width],o[:height]].map(&:round) }.sort
    ok(opens==[[800,1100],[1800,2050]],"açıklıklar #{opens}")
    ok(walls.map { |w| w[:width].round }.sort==[2870,2870,3250,3250],"boylar #{walls.map { |w| w[:width] }}")
    ok(walls.count { |w| (w[:profile].first[1]-w[:profile].last[1]).abs>200 }==2,'iki yan duvar eğimli olmalı')
    walls.combination(2) { |a,b| ok(overlap(footprint(a),footprint(b))<=0.01,'köşede karkaslar iç içe') }
    walls.each do |w|
      [90,60].product(%w[continuous segmented],%w[edges all none],%w[gypsum osb betopan]).each do |web,mode,brace,board|
        d=K::FrameCore.layout(w[:width],w[:profile].map(&:last).max,600,web,1.2,RULES,{openings:w[:openings],top_profile:w[:profile],junctions:w[:junctions],backing:w[:backing],blocking_mode:mode,bracing:brace,cladding:board})
        audit(d,"oda #{turn}° #{mode}/#{brace}/#{board}");count+=1
      end
    end
  end
end
# Ayrı ayrı çizilmiş, uç uca gelen iki duvar da köşe olarak bitirilir.
two=K::WallCore.extract([box(0.0,0.0,3000.0,140.0,0.0,2500.0),box(2860.0,140.0,3000.0,2500.0,0.0,2500.0)],90)
ok(two.length==2 && two.map { |w| w[:ends] }.flatten.sort==%w[köşe-dayanır köşe-geçer serbest serbest],"ayrı duvar köşesi #{two.map { |w| w[:ends] }}")
ok(overlap(footprint(two[0]),footprint(two[1])).abs<=0.01,'ayrı duvarlar dayanmıyor')
# Uçta 15-20 cm'lik birleşim/yan dikme arası çapraz almaz; içerideki ilk normal göze geçer.
%w[left edges all].each do |brace|
  d=K::FrameCore.layout(3600,2500,600,90,1.2,RULES,{junctions:[180,3420],bracing:brace});audit(d,"dar uç #{brace}")
  ok(d[:stud_centres_mm].include?(180.0) && d[:stud_centres_mm].include?(3420.0),'birleşim dikmeleri')
  ok(d[:brace_bays_mm].first[0]>=179 && d[:brace_bays_mm].last[1]<=3421 && d[:brace_bays_mm].length==(brace=='left' ? 1 : d[:brace_bays_mm].length),"dar uçta çapraz #{d[:brace_bays_mm]}")
end
# 2500 mm kaydın hemen üstünde dar bant: çapraz kaydı geçip üst kayda ulaşır, kayıt yalnız o gözde kesilir.
%w[continuous segmented].each do |mode|
  a,b=[2570,3600].map { |w| K::FrameCore.layout(w,2660,600,90,1.2,RULES,{bracing:'edges',blocking_mode:mode}) }
  [a,b].each { |x| audit(x,"dar bant #{mode}");ok(x[:parts].count { |p| p[:role]=='capraz' }==4 && x[:warnings].any? { |w| w.include?('kesildi') },'dar bant çaprazı') }
  row=b[:parts].select { |p| p[:role]=='ara_kayit' && p[:centreline_mm][0][1]==2500 }.map { |p| p[:centreline_mm].map(&:first).minmax }
  ok([900,1500,2100,2700].all? { |x| row.any? { |u,v| x>u && x<v } },"orta gözlerde levha eki desteği kayboldu #{row}")
end
d=K::FrameCore.layout(250,2500,600,90,1.2,RULES,{bracing:'edges'})
ok(d[:parts].none? { |p| p[:role]=='capraz' } && d[:warnings].any? { |w| w.start_with?('Çapraz konmadı') },'dar duvar uyarısı')
# Beşik: üst çizgide tepe.
d=K::FrameCore.layout(4000,3300,600,90,1.2,RULES,{top_profile:[[0,2500],[2000,3300],[4000,2500]]})
audit(d,'beşik');ok(d[:parts].count { |p| p[:role]=='ust_kayit' }==2,'iki eğimli üst kayıt')

# Rastgele duvarlar: reddedilmeyen her yerleşim denetimden geçmeli.
rng=Random.new(20261230);made=0;refused=Hash.new(0);missing=0
(ENV["KARKAS_FUZZ"]||700).to_i.times do |i|
  w=rng.rand(800.0..7000.0).round(1);a=rng.rand(2100.0..3200.0).round(1);b=rng.rand<0.3 ? a : a+rng.rand(-600.0..600.0).round(1)
  ops=[];x=rng.rand(30.0..900.0)
  while x<w-500 && ops.length<3
    ow=rng.rand(400.0..2000.0);door=rng.rand<0.4;z=door ? 0.0 : rng.rand(300.0..1200.0)
    ops << {x:x,z:z,width:ow,height:door ? 2000.0 : rng.rand(400.0..1100.0)} if x+ow<w-20
    x+=ow+rng.rand(60.0..1200.0)
  end
  opt={openings:ops,top_profile:[[0,a],[w,b]],junctions:rng.rand<0.4 ? [rng.rand(0..w)] : [],backing:rng.rand<0.6 ? [[95.0,1],[w-95,-1],[t=rng.rand(0..w),-1],[t+115,1]].map { |v,q| {x:v,side:q} } : [],blocking_mode:%w[continuous segmented].sample(random:rng),bracing:%w[none left edges all].sample(random:rng),cladding:%w[gypsum osb boardex betopan].sample(random:rng),orientation:%w[vertical horizontal].sample(random:rng),header_type:rng.rand<0.2 ? 'lattice' : (i.even? ? 'truss' : 'single'),header_depth:200,header_web_spacing:400}
  begin
    d=K::FrameCore.layout(w,[a,b].max,[400,600].sample(random:rng),90,1.2,RULES,opt)
  rescue ArgumentError=>e
    raise "rastgele #{i}: #{e.message} #{opt}" if e.message.start_with?('Bağlantısız')
    refused[e.message.gsub(/\d+/,'N')]+=1;next
  end
  audit(d,"rastgele #{i} #{[w,a,b,opt].inspect}") unless opt[:header_type]=='lattice'
  missing+=1 unless d[:support_audit][:missing_x_mm].empty?
  made+=1
end

# Döşeme: küçük çıkıntılı L; çatı: %9.7 eğimli plak; boşluklu döşeme reddi.
l=[[0,0],[3940,0],[3940,140],[3800,140],[3800,2950],[0,2950]]
slab=[[l.map { |x,y| [x.to_f,y.to_f,0.0] }],[l.map { |x,y| [x.to_f,y.to_f,160.0] }]]
s=K::SlabCore.extract([slab],90,'floor')
ok(s.length==2 && [s[0][:width],s[0][:height]].map(&:round)==[3800,2950] && s[1][:box] && [s[1][:width],s[1][:height]].map(&:round)==[140,140],"L döşeme #{s}")
ok((s[0][:origin][2]-125).abs<0.01,"döşeme derinliği #{s[0][:origin]}")
big=[[0,0],[5000,0],[5000,2000],[3000,2000],[3000,4000],[0,4000]]
ok(K::SlabCore.extract([[[big.map { |x,y| [x.to_f,y.to_f,160.0] }],[big.map { |x,y| [x.to_f,y.to_f,0.0] }]]],90,'floor').length==2,'büyük L iki panel')
r=[0.0,100.0].map { |t| [[[0.0,0.0,300.0+t],[4000.0,0.0,300.0+t],[4000.0,3500.0,t],[0.0,3500.0,t]]] }
s=K::SlabCore.extract([r],90,'roof')
ok(s.length==1 && s[0][:z][1].abs>0.9 && (s[0][:height]-Math.hypot(3500,300)+100*300/Math.hypot(3500,300)).abs<0.1,"çatı mertekleri eğim yönünde olmalı #{s}")
hole=[[1000.0,1000.0],[2000.0,1000.0],[2000.0,2000.0],[1000.0,2000.0]]
sq=[[0.0,0.0],[4000.0,0.0],[4000.0,3000.0],[0.0,3000.0]]
s=K::SlabCore.extract([[0.0,160.0].map { |z| [sq,hole].map { |lp| lp.map { |x,y| [x,y,z] } } }],90,'floor')
ok(s.length==1 && s[0][:error],'boşluklu döşeme reddedilmeli')
puts JSON.generate({passed:true,house_layouts:count,random_ok:made,random_with_reported_gap:missing,refused:refused})
