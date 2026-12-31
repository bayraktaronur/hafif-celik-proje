# encoding: UTF-8
# Günlük kullanım: yeniden çizme, elle değiştirme, gruplama, kopyalama, L döşeme, köşe dikmeleri.
# Gerçek workflow.rb çalışır; SketchUp yerine küçük bir taklit kullanılır (konumlar gerçek matrisle taşınır).
require 'json'
class Numeric; def mm; self/25.4 end end
class Pt
  attr_reader :a
  def initialize(*a) @a=a.flatten.map(&:to_f) end
  def to_a; @a end
  def length; Math.sqrt(@a.sum { |v| v*v }) end
  def dot(o) @a.zip(o.a).sum { |x,y| x*y } end
  def transform(t) t.point(self) end
end
module Geom
  Point3d=Pt;Vector3d=Pt
  class Transformation
    attr_reader :o,:r
    def initialize(o=[0.0]*3,r=[[1.0,0,0],[0,1.0,0],[0,0,1.0]]) @o=o.is_a?(Pt) ? o.a : o;@r=r end
    def self.axes(o,x,y,z) new(o.a,[x.a,y.a,z.a]) end
    def turn(v) (0..2).map { |k| (0..2).sum { |i| @r[i][k]*v[i] } } end
    def point(p) Pt.new(turn(p.a).zip(@o).map(&:sum)) end
    def *(t) Transformation.new(point(Pt.new(t.o)).a,t.r.map { |v| turn(v) }) end
    def origin; Pt.new(@o) end
    def xaxis; Pt.new(@r[0]) end
    def yaxis; Pt.new(@r[1]) end
    def zaxis; Pt.new(@r[2]) end
  end
end
module Sketchup
  $id=0;$defaults={}
  class Entity
    attr_accessor :layer,:name,:hidden,:parent;attr_reader :persistent_id
    def initialize; @persistent_id=($id+=1);@at={};@name='' end
    def hidden?; !!@hidden end
    def valid?; true end
    def get_attribute(_,k,v=nil) @at.fetch(k,v) end
    def set_attribute(_,k,v) @at[k]=v end
    def erase!; parent.delete_if { |e| e.equal?(self) } end
  end
  class Edge<Entity;end
  Lp=Struct.new(:pts,:first) { def vertices; pts.map { |q| Struct.new(:position).new(Pt.new(q.map { |c| c/25.4 })) } end; def outer?; first end }
  class Face<Entity
    def initialize(ls) super();@l=ls.each_with_index.map { |p,i| Lp.new(p,i==0) } end
    def loops; @l end
    def outer_loop; @l[0] end
  end
  class Ents<Array
    def add_group; put(Group.new) end
    def put(e) e.parent=self;self << e;e end
  end
  class Defn; attr_accessor :entities,:name; def initialize; @entities=Ents.new;@name='Group#1' end; def behavior; Struct.new(:x) { def cuts_opening?; false end }.new end end
  class Group<Entity
    attr_accessor :definition,:transformation
    def initialize; super;@definition=Defn.new;@transformation=Geom::Transformation.new end
    def entities; @definition.entities end
    # taklit: yalnız doğrudan yüzlerden orta nokta
    def bounds; q=entities.grep(Face).flat_map { |f| f.outer_loop.vertices.map { |v| v.position.transform(@transformation).a } };Struct.new(:center).new(Pt.new((0..2).map { |k| q.map { |p| p[k] }.minmax.sum/2 })) end
  end
  class ComponentInstance<Group;end
  class Image<Entity;end
  class Model
    attr_reader :entities,:selection,:commits;attr_accessor :active_path
    def initialize; @entities=Ents.new;@selection=Ents.new;@commits=0 end
    def get_attribute(_,k,v=nil) (@at||={}).fetch(k,v) end
    def set_attribute(_,k,v) (@at||={})[k]=v end
    def layers; Class.new { def add(n) n end;def [](n) end }.new end
    def select_tool(*) end
    def start_operation(*) end
    def commit_operation; @commits+=1 end
    def abort_operation; end
  end
  M=Model.new
  def self.active_model; M end
  def self.read_default(_,k,v=nil) $defaults.fetch(k,v) end
  def self.write_default(_,k,v) $defaults[k]=v end
end
MB_YESNO=4;IDYES=6
module UI
  $answer=6
  def self.messagebox(m,*) ($asked||=[]) << m;$answer end
  class HtmlDialog
    STYLE_DIALOG=1
    def initialize(*) @c={} end
    def add_action_callback(n,&b) @c[n]=b end
    def call(n,*a) @c[n].call(nil,*a) end
    def execute_script(s) $js=s end
    def set_file(*) end
    def center; end
    def show; $dlg=self end
    def visible?; false end
  end
end
require_relative 'prefabrikten_karkas/workflow'
K=Prefabrikten::Karkas
module Prefabrikten
  module Karkas
    RULES=JSON.parse(File.read(File.join(__dir__,'profile-rules.json')))
    def self.number(v) n=Float(v.to_s.tr(',','.'),exception:false);raise ArgumentError,"ölçü #{v}" unless n && n>0;n end
    def self.part_intact?(g) g.get_attribute(0,'now','ok')==g.get_attribute(0,'geometry_signature') end
    def self.build_frame(data,t,name)
      p=Sketchup.active_model.entities.add_group;p.name=name;p.transformation=t
      p.set_attribute(0,'panel_schema',1);p.set_attribute(0,'label',data[:label])
      data[:parts].each { |q| g=p.entities.add_group;g.set_attribute(0,'part_json',JSON.generate(q));g.set_attribute(0,'geometry_signature','ok') }
      p.set_attribute(0,'expected_part_count',data[:parts].length);p.set_attribute(0,'layout_json',JSON.generate(data.reject { |k,_| k==:parts }));p
    end
  end
end
M=Sketchup::M
M.entities.define_singleton_method(:is_a?) { |c| c==Sketchup::Model || super(c) }
M.selection.define_singleton_method(:add) { |l| concat(Array(l)) }
def ok(v,m) raise m unless v end
def set(kind,h={}) K::DEFAULTS.merge(K::KIND_DEFAULTS[kind]).merge(h) end
def prism(poly,z0,z1)
  poly=poly.map { |q| q.map(&:to_f) }
  [[poly.map { |x,y| [x,y,z0] }],[poly.map { |x,y| [x,y,z1] }],*poly.each_with_index.map { |a,i| b=poly[(i+1)%poly.length];[[[*a,z0],[*b,z0],[*b,z1],[*a,z1]]] }]
end
def ring(w,l,t,h)
  o=[[0,0],[w,0],[w,l],[0,l]];i=[[t,t],[w-t,t],[w-t,l-t],[t,l-t]]
  [0.0,h].map { |z| [o,i].map { |q| q.map { |x,y| [x.to_f,y.to_f,z] } } }+[o,i].flat_map { |q| prism(q,0.0,h).drop(2) }
end
def group(faces,at=[0,0,0],into=M.entities) g=into.add_group;faces.each { |f| g.entities.put(Sketchup::Face.new(f)) };g.transformation=Geom::Transformation.new(at.map { |v| v/25.4 });g end
def labels; K.frames.map { |f| f.get_attribute(0,'label') }.sort end
def go(src,kind,s,skip=[])
  K.show_dialog('convert',kind,[src].flatten);$dlg.call('build',JSON.generate('settings'=>s,'skip'=>skip))
  fn,raw=$js.match(/\A(\w+)\((.*)\)\z/m).captures;[fn,JSON.parse(raw)]
end
pid=lambda { |l| K.frames.find { |f| f.get_attribute(0,'label')==l }&.persistent_id }

room=group(ring(6000,4000,100,2700.0),[20000,5000,0])
fn,r=go(room,'wall',set('wall'));ok(fn=='done' && labels==%w[D01 D02 D03 D04],"ilk çizim #{r}")
before=labels.to_h { |l| [l,pid.call(l)] }
# 1) Tek duvar: yalnız o yenilenir, etiketi değişmez. Her duvar için denenir.
4.times do |i|
  old=labels.to_h { |l| [l,pid.call(l)] }
  fn,r=go(room,'wall',set('wall'),[0,1,2,3]-[i]);ok(fn=='done' && labels==%w[D01 D02 D03 D04],"tek duvar #{i}: #{labels}")
  ok(labels.count { |l| pid.call(l)!=old[l] }==1 && r['created'][0]['label']==format('D%02d',i+1),"yalnız #{i}. duvar yenilenmeli")
end
# Profil ve yükseklik değişse de doğru duvar bulunur.
go(room,'wall',set('wall','web'=>70),[1,2,3]);ok(labels==%w[D01 D02 D03 D04],'gövde değişince')
# Yapılamayan duvarın eski karkası durur.
real=K.method(:plan);K.define_singleton_method(:plan) { |k,s,i| raise ArgumentError,'deneme' if i[:width]<5000;real.call(k,s,i) }
fn,r=go(room,'wall',set('wall'));ok(r['failed'].length==2 && labels==%w[D01 D02 D03 D04],"yapılamayan duvar #{labels}")
K.define_singleton_method(:plan) { |k,s,i| real.call(k,s,i) }
# Hepsi yeniden: çoğalmaz.
go(room,'wall',set('wall'));ok(labels==%w[D01 D02 D03 D04],'hepsi yeniden')
# Kaynak taşındıysa: kısmi çizimde eskiler sessizce silinmez, bildirilir; tamında temizlenir.
room.transformation=Geom::Transformation.new([0,0,0]);fn,r=go(room,'wall',set('wall'),[1,2,3])
ok(labels.length==5 && r['warnings'].any? { |w| w.include?('silinmedi') },"taşınmış #{labels}")
go(room,'wall',set('wall'));ok(K.frames.length==4,"taşınınca tam yenileme #{labels}")

# 2) Başka karkas elle değiştirilmişse ve pay boşsa da sonuç bildirilir.
solo=group(prism([[9000,0],[13000,0],[13000,100],[9000,100]],0.0,2700.0))
hand=K.frames.first;hand.entities[0].set_attribute(0,'now','x')
fn,r=go(solo,'wall',set('wall','allowance'=>''));ok(fn=='done' && r['created'].length==1 && r['summary'].any? { |t| t.start_with?('Elle değiştirilmiş') },"sonuç #{r['summary']}")
# Elle değiştirilen silinecekse sorulur; hayırda hiçbir şey değişmez. Dokunulmayan duvar için sorulmaz.
$asked=[];$answer=7;old=K.frames.map(&:persistent_id);fn,r=go(room,'wall',set('wall'));ok(fn=='failed' && $asked.length==1 && K.frames.map(&:persistent_id)==old,'hayır yanıtı')
items=K.scan([room],'wall',90.0);hits=(0..3).select { |i| K.replacements([room],'wall',items,[i],90.0)[:doomed].include?(hand) };ok(hits.length==1,"karkas tek duvara ait olmalı #{hits}");other=([0,1,2,3]-hits).first
$asked=[];n=K.frames.length;go(room,'wall',set('wall'),[0,1,2,3]-[other]);ok($asked.empty? && K.frames.length==n,'ilgisiz duvar için sorulmamalı')
$answer=6;hand.entities[0].set_attribute(0,'now','ok')
fn,r=go(solo,'wall',set('wall','allowance'=>'abc'));n2=K.frames.length;ok(fn=='failed' && n2==n,'geçersiz pay hiçbir şey çizmeden bildirilir')

# 3) Gruplanan ve kopyalanan karkas kiloya girer.
net=K.steel_summary[:net];house=M.entities.add_group
K.frames.first(2).each { |f| f.erase!;house.entities.put(f) }
ok((K.steel_summary[:net]-net).abs<1e-6,"gruplama kiloyu değiştirdi #{net} #{K.steel_summary[:net]}")
labels_before=labels;go(room,'wall',set('wall'));ok(labels==labels_before && (K.steel_summary[:net]-net).abs<1e-6,"gruptaki karkas yenileme #{labels}")
two=K.previous_frames([room],'wall').map(&:first).first(1);two.each { |f| f.erase!;house.entities.put(f) };one=K.steel_summary[:net]
copy=Sketchup::Group.new;copy.definition=house.definition;copy.transformation=Geom::Transformation.new([500.0,0,0]);M.entities.put(copy)
inside=K.recorded_parts(two[0]).sum { |p| K.weight(p['section'],p['length_mm']) }
ok((K.steel_summary[:net]-one-inside).abs<1e-6,'kopya iki kez sayılmalı')
fn,r=go(room,'wall',set('wall'));ok(fn=='done' && r['warnings'].any? { |w| w.include?('kopyalanmış') } && K.frames.count { |f| f.equal?(two[0]) }==2,'ortak kopya silinmemeli')
M.entities.clear

# 4) Döşeme: her parça kısa yönünde, sıra ve konum yön çevirince değişmez, karkas alanın içinde.
{'L6x7'=>[[0,0],[6000,0],[6000,3500],[2500,3500],[2500,7000],[0,7000]],'U'=>[[0,0],[9000,0],[9000,6000],[6000,6000],[6000,3000],[3000,3000],[3000,6000],[0,6000]],'dik'=>[[0,0],[8000,0],[8000,3000],[0,3000]]}.each do |name,poly|
  g=group(prism(poly,0.0,200.0));a=K.scan([g],'floor',150.0,false);b=K.scan([g],'floor',150.0,true)
  box=lambda { |d| [0,1].map { |k| [0,1].product([0,1]).map { |i,j| d[:origin][k]+d[:x][k]*d[:width]*i+d[:z][k]*d[:height]*j }.minmax.map { |v| v.round(3) } } }
  ok(a.all? { |d| d[:height]<=d[:width]+1 },"#{name}: kiriş uzun yönde #{a.map { |d| [d[:width],d[:height]] }}")
  ok(b.all? { |d| d[:height]>=d[:width]-1 } && a.map(&box)==b.map(&box),"#{name}: çevirince parça sırası/konumu değişti")
  area=poly.each_with_index.sum { |p,i| q=poly[(i+1)%poly.length];p[0]*q[1]-q[0]*p[1] }.abs/2
  ok((a.sum { |d| d[:width]*d[:height] }-area).abs<1,"#{name}: alan")
  (a+b).each { |d| c=K::SlabCore.cross(d[:y],d[:z]);ok(c.zip(d[:x]).all? { |p,q| (p-q).abs<1e-9 },"#{name}: eksen yönü") }
  go(g,'floor',set('floor','web'=>150));f0=labels;go(g,'floor',set('floor','web'=>150,'flip'=>true),(1...a.length).to_a);ok(labels==f0,"#{name}: çevrilen tek parça #{labels}")
  M.entities.clear
end

# 5) İç köşe ve T: levha kenarının arkasında dikme var; iç levha yoksa eklenmez.
count=0;warned=0;extra=[]
[60, 80, 90, 100, 120, 140, 150].each do |web|
  [100,120,150,200].each do |t|
    next if web>t
    [%w[boardex gypsum],%w[osb1250 gypsum],%w[osb osb]].each do |outer,inner|
      [%w[seyrek],%w[sik]].flatten.each do |density|
        room=group(ring(6000,4000,t,2700.0));part=group(prism([[2500,t],[2500+t,t],[2500+t,4000-t],[2500,4000-t]],0.0,2700.0))
        s=set('wall','web'=>web,'outer'=>outer,'inner'=>inner,'density'=>density);items=K.scan([room,part],'wall',web.to_f)
        ok(items.length==5 && items.sum { |i| i[:backing].length }==14,"birleşim sayısı #{items.map { |i| i[:backing].length }}") if t<=100
        items.each do |it|
          d=K.plan('wall',s,it);full=d[:parts].select { |p| p[:role]=='dikme' && p[:length_mm]>2690 }.map { |p| p[:centreline_mm][0][0] }
          it[:backing].each do |b|
            next if b[:x]<22.5 || b[:x]>it[:width]-22.5
            hold=full.any? { |c| ((c-b[:x])*b[:side]).between?(-12.51,37.51) };ok(hold || d[:warnings].any? { |w| w.start_with?('Köşe/birleşimde') },"destek yok web#{web} t#{t} #{outer} #{b} #{full.map(&:round)}")
            (warned+=1;next) if !hold && t>=150 # kalın duvarda üç dikme sığmayabilir; uyarı verilir
            ok(hold,"yer bulunamadı web#{web} t#{t} #{outer}/#{inner}/#{density} #{b} #{full.map(&:round)}");count+=1
          end
          full.sort.each_cons(2) { |p,q| ok(q-p>44.99,"iç içe dikme #{p} #{q}") }
          d[:required_x_mm].each { |x| ok(d[:support_audit][:missing_x_mm].empty?,"levha eki boşta #{d[:support_audit]}") }
          plain=K.plan('wall',s,it.merge(backing:[]));w=lambda { |q| q[:parts].sum { |p| K.weight(p[:section],p[:length_mm]) } };extra << w.call(d)/w.call(plain)-1
        end
        none=K.plan('wall',s.merge('inner'=>'none'),items[0]);ok(none[:backing_mm].empty?,'iç levha yokken köşe dikmesi eklenmemeli')
        M.entities.clear
      end
    end
  end
end
# Kapı adlı grup duvar sayılmaz, duvar adlı grup sayılır.
w=group(prism([[0,0],[4000,0],[4000,100],[0,100]],0.0,2700.0));d=group(prism([[1000,20],[1900,20],[1900,80],[1000,80]],0.0,2100.0),[0,0,0],w.entities);d.name='Kapı'
r=K.scan([w],'wall',90.0);ok(r.length==1 && r[0][:warnings].any? { |t| t.include?('delik açmamış') },"kapı grubu #{r}");d.name='Kapı duvarı';ok(K.scan([w],'wall',90.0).length==2,'duvar grubu atlandı')
# 6) Çizimi değiştirip güncelleme: yalnız değişen parça yenilenir.
module Sketchup; class Model; def find_entity_by_persistent_id(q) entities.find { |e| e.persistent_id==q } end end end
M.entities.clear
ids=lambda { labels.to_h { |l| [l,pid.call(l)] } }
swap=lambda { |g,faces| g.entities.clear;faces.each { |f| g.entities.put(Sketchup::Face.new(f)) } }
l=[[0,0],[3940,0],[3940,140],[3800,140],[3800,2950],[0,2950]];sq=[[0,0],[3800,0],[3800,2950],[0,2950]]
f=group(prism(sq,0.0,160.0));go(f,'floor',set('floor','web'=>150));ok(labels==%w[F01],'döşeme');x=ids.call
r=K.update_from_sources;ok(r[:updated].empty? && r[:same]==1 && ids.call==x,"değişmeyen döşeme #{r}")
swap.call(f,prism(l,0.0,160.0));r=K.update_from_sources
ok(r[:updated]==%w[F02] && ids.call['F01']==x['F01'],"çıkıntı eklenince yalnız kutu çizilmeli #{r}")
box=K.frames.find { |g| K.layout_of(g)['box'] };ps=K.recorded_parts(box);ok(ps.length==4 && ps.map { |q| q['length_mm'].round(1) }.sort==[137.6,137.6,140.0,140.0].map { |v| v==137.6 ? (140-2*ps[0]['section']['thickness_mm']).round(1) : v }.sort,"kutu parçaları #{ps.map { |q| q['length_mm'] }}")
swap.call(f,prism(sq,0.0,160.0));r=K.update_from_sources;ok(r[:removed]==%w[F02] && ids.call==x,"silinen çıkıntının karkası kalkmalı #{r}")
# Eski sürüm karkası (kayıtlı ayarsız) çizimde duran çıkıntıyı güncellemede alır.
swap.call(f,prism(l,0.0,160.0));K.frames.each { |g| %w[ayar birlikte].each { |k| g.set_attribute(0,k,nil) } }
r=K.update_from_sources;ok(r[:updated]==%w[F02] && ids.call['F01']==x['F01'],"eski sürüm karkası #{r}")
# İşareti kaldırılan parça güncellemede geri gelmez.
M.entities.clear;f=group(prism(l,0.0,160.0));go(f,'floor',set('floor','web'=>150),[1]);r=K.update_from_sources;ok(r[:updated].empty? && labels==%w[F01],"atlanan parça #{r}")
# Duvarlar: birlikte dönüştürülen iki grup; biri uzayınca öbürü ve elle değiştirilen kalır, kapı açılınca o duvar yenilenir.
M.entities.clear
a=group(ring(6000,4000,100,2700.0));b=group(prism([[2500,100],[2600,100],[2600,3900],[2500,3900]],0.0,2700.0))
go([a,b],'wall',set('wall'));ok(labels.length==5,"beş duvar #{labels}");x=ids.call
r=K.update_from_sources;ok(r[:updated].empty? && r[:same]==5 && ids.call==x,"birlikte taranan duvar değişmiş sayıldı #{r}")
K.frames.each { |g| %w[ayar birlikte].each { |k| g.set_attribute(0,k,nil) } };r=K.update_from_sources;ok(r[:updated].empty? && r[:same]==5,"eski sürüm duvarları #{r}")
b.transformation=Geom::Transformation.new([800/25.4,0,0]);r=K.update_from_sources;moved=x.keys.select { |k| ids.call[k]!=x[k] }
ok(r[:updated].length==3 && moved.length==3 && labels.length==5 && r[:failed].empty?,"bölme kayınca kendisi ve bağlandığı iki duvar yenilenmeli #{r}")
M.entities.delete(b);r=K.update_from_sources;ok(r[:missing].length==1 && labels.length==5,"kaynağı silinen karkasa dokunulmaz #{r}")
# Ana kutuya dön: kutular açılır, kalan her şey gizlenir; güncelleme eski görünürlüğü geri getirir.
M.entities.clear
w=group(ring(6000,4000,140,2700.0),[0,0,160]);f=group(prism([[0,0],[6000,0],[6000,4000],[0,4000]],0.0,160.0));go(w,'wall',set('wall'));go(f,'floor',set('floor','web'=>150))
süs=M.entities.add_group;gizli=M.entities.add_group;gizli.hidden=true;n=K.frames.length
K.start_revise;ok(!w.hidden? && !f.hidden? && süs.hidden? && K.frames.all?(&:hidden?) && K.revise_state,'kutular açık, kalanı gizli olmalı')
r=K.update_from_sources;ok(w.hidden? && f.hidden? && !süs.hidden? && gizli.hidden? && K.frames.none?(&:hidden?) && K.revise_state.nil?,'çıkınca eski görünürlük dönmeli')
ok(r[:updated].empty? && r[:notes].empty? && K.frames.length==n,"değişiklik yoksa karkas yenilenmez #{r}")
K.start_revise;M.entities.delete(f);yeni=M.entities.add_group;$answer=7;r=K.update_from_sources;ok(K.frames.length==n && r[:missing].length==1,"hayır denince karkas kalmalı #{r}")
ok(!yeni.hidden? && M.selection.include?(yeni) && r[:notes].length==1,"yeni kutu söylenmeli #{r[:notes]}");$answer=6
M.entities.clear
w=group(ring(6000,4000,140,2700.0),[0,0,160]);f=group(prism([[0,0],[6000,0],[6000,4000],[0,4000]],0.0,160.0));go(w,'wall',set('wall'));go(f,'floor',set('floor','web'=>150));n=K.frames.length
K.start_revise;M.entities.delete(f);r=K.update_from_sources;ok(K.frames.length<n && r[:missing].empty? && r[:notes][0]=~/kaldırılan karkas: F/,"silinen kutunun karkası kalkmalı #{r}")
# Kopyalanan evin karkası asıl kutuya bağlı görünür; güncelleme onu silmez.
M.entities.clear
w=group(ring(6000,4000,140,2700.0),[0,0,160]);go(w,'wall',set('wall'));n=K.frames.length
K.frames.each { |g| c=M.entities.add_group;c.definition=g.definition;c.name=g.name;%w[panel_schema label expected_part_count layout_json ayar birlikte].each { |k| v=g.get_attribute(0,k);c.set_attribute(0,k,v) if v };c.transformation=Geom::Transformation.new([20000/25.4,0,0])*g.transformation }
r=K.update_from_sources;ok(K.frames.length==2*n && r[:kept].length==n && r[:removed].empty?,"kopya ev silinmemeli #{r}")
# Kutu bir grubun içine alınmışsa karkasa dokunulmaz.
M.entities.clear
w=group(ring(6000,4000,140,2700.0),[0,0,160]);go(w,'wall',set('wall'));w.parent=Sketchup::Ents.new;n=K.frames.length;r=K.update_from_sources;ok(K.frames.length==n && r[:nested].length==n,"gruptaki kutu #{r}")
M.selection.clear
# Şase hizası: zemin duvar çeliğinden 25 mm taşıyorsa içeri alınır.
M.entities.clear
w=group(ring(6000,4000,140,2700.0),[0,0,160]);f=group(prism([[0,0],[6000,0],[6000,4000],[0,4000]],0.0,160.0))
go(w,'wall',set('wall'));go(f,'floor',set('floor','web'=>150));rim=lambda { K.floor_rims.flat_map { |q| q['poly'] }.transpose.map(&:minmax) };r0=rim.call
faces=K.placed_frames.select { |g,_| (K.layout_of(g)['kind'] || 'wall')=='wall' }.flat_map { |g,t| d=K.layout_of(g);[0,d['width_mm']].product([0,d['web_mm']]).map { |p,q| Geom::Point3d.new(p.mm,q.mm,0).transform(t).to_a.first(2).map { |v| v*25.4 } } }.transpose.map(&:minmax)
ok(r0==[[0.0,6000.0],[0.0,4000.0]] && (faces[0][0]-25).abs<0.1,"hizasız şase #{r0} #{faces}")
r=K.update_from_sources([f.persistent_id],{'align'=>true});ok(r[:updated].length==1 && rim.call.flatten.zip(faces.flatten).all? { |p,q| (p-q).abs<0.2 },"hizalı şase #{rim.call} #{faces}")
r=K.update_from_sources;ok(r[:updated].empty?,"hizalı şase güncel sayılmalı #{r}")
puts "PASS: yeniden çizim, elle değişiklik, gruplama/kopya, döşeme yönü, çizimden güncelleme, ana kutuya dön, şase hizası; #{count} köşe/T kenarı destekli, #{warned} kalın duvar kenarı uyarılı, duvar çeliği ortalama %#{(extra.sum/extra.length*100).round(1)} artar."
