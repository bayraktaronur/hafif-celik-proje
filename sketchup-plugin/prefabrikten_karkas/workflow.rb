# encoding: UTF-8
require 'json'
require 'base64'
require_relative 'frame_core'
require_relative 'wall_core'
require_relative 'slab_core'
module Prefabrikten
  module Karkas
    DICT='PrefabriktenKarkas' unless const_defined?(:DICT)
    KINDS={'wall'=>['Duvar','D'],'roof'=>['Çatı','C'],'floor'=>['Döşeme','F']} unless const_defined?(:KINDS)
    DEFAULTS={'web'=>90,'thickness'=>1.2,'outer'=>'boardex','inner'=>'gypsum','govern'=>'auto','density'=>'seyrek','spacing'=>600,'allowance'=>5,'orientation'=>'vertical','board_width'=>1200,'board_length'=>2500,
      'bracing'=>'edges','brace_bay'=>400,'blocking'=>'continuous','header'=>'truss','header_depth'=>250,'header_spacing'=>400,'top_record'=>0,
      'limit'=>'','reference'=>'','flip'=>false,'align'=>false,'hide'=>true,'replace'=>true,'labels'=>false} unless const_defined?(:DEFAULTS)
    # Levha içindeki göz sayısını belirleyen üst sınır (mm); sonuç aks levha eninden çıkar.
    DENSITY={'seyrek'=>625.0,'sik'=>420.0,'cok_sik'=>315.0} unless const_defined?(:DENSITY)
    KIND_DEFAULTS={'wall'=>{},'roof'=>{'blocking'=>'segmented','outer'=>'osb','inner'=>'none'},
      'floor'=>{'blocking'=>'segmented','bracing'=>'none','outer'=>'betopan16','inner'=>'none','density'=>'sik'}} unless const_defined?(:KIND_DEFAULTS)
    DOOR_NAMES=/doğrama|dograma|kapı|kapi\b|pencere|door|window/i unless const_defined?(:DOOR_NAMES)

    def self.settings_for(kind)
      base=DEFAULTS.merge(KIND_DEFAULTS.fetch(kind))
      raw=Sketchup.read_default(DICT,"ayar_#{kind}")
      return base unless raw
      saved=JSON.parse(Base64.strict_decode64(raw).force_encoding('UTF-8'))
      # Eski sürümde kaydedilen başlık, döşeme levhası ve döşeme aksı yeni kuralı ezmesin.
      old=saved['surum'].to_i
      drop=old<2 ? %w[header] : []
      drop+=%w[outer] if kind=='floor' && old<2
      drop+=%w[density] if kind=='floor' && old<3
      drop.each { |k| saved.delete(k) }
      base.merge(saved.slice(*base.keys))
    rescue StandardError
      base
    end
    def self.save_settings(kind,settings)
      Sketchup.write_default(DICT,"ayar_#{kind}",Base64.strict_encode64(JSON.generate(settings.slice(*DEFAULTS.keys).merge('surum'=>3))))
    end

    def self.frame?(e)
      e.is_a?(Sketchup::Group) && e.get_attribute(DICT,'panel_schema')==1
    end
    # [karkas, model konumu] listesi; grup içine alınmış karkaslar da sayılır, kopyalanan grup her kopyada sayılır.
    def self.placed_frames
      empty={}
      walk=lambda do |entities,t,depth|
        entities.each_with_object([]) do |e,out|
          next unless e.is_a?(Sketchup::Group) || e.is_a?(Sketchup::ComponentInstance)
          next out << [e,t*e.transformation] if frame?(e)
          d=e.definition
          next if depth>8 || empty[d]
          found=walk.call(d.entities,t*e.transformation,depth+1)
          found.empty? ? empty[d]=true : out.concat(found)
        end
      end
      walk.call(Sketchup.active_model.entities,Geom::Transformation.new,0)
    end
    def self.frames
      placed_frames.map(&:first)
    end
    # Her alt grup ayrı katıdır; iç içe kapı/pencere bileşenleri duvar sayılmaz.
    # skipped: atlanan kapı/pencerelerin model orta noktaları (mm).
    def self.solids_of(source,skipped=[])
      solids=[];count=0
      walk=lambda do |entities,t,depth|
        raise 'Grup çok derin iç içe; duvar gruplarını tek tek seçin.' if depth>8
        faces=[]
        entities.each do |e|
          next if e.hidden?
          if e.is_a?(Sketchup::Face)
            count+=1
            raise 'Grup çok ayrıntılı (20.000 yüzden fazla); yalnız duvar grubunu seçin.' if count>20000
            faces << [e.outer_loop,*e.loops.reject(&:outer?)].map { |l| l.vertices.map { |v| v.position.transform(t).to_a.map { |c| c.to_f*25.4 } } }
          elsif e.is_a?(Sketchup::Group) || e.is_a?(Sketchup::ComponentInstance)
            d=e.definition
            if e.is_a?(Sketchup::ComponentInstance) ? d.behavior.cuts_opening? || d.name=~DOOR_NAMES : e.name=~DOOR_NAMES && e.name !~ /duvar|wall/i
              skipped << e.bounds.center.transform(t).to_a.map { |c| c.to_f*25.4 }
              next
            end
            walk.call(d.entities,t*e.transformation,depth+1)
          end
        end
        solids << faces unless faces.empty?
      end
      walk.call(source.definition.entities,source.transformation,0)
      solids
    end

    # Şase kenarının, üstünde duran duvar karkasının dış yüzüne uzaklığı (en çok 80 mm). Cephe kaplaması şasenin önünden düz insin diye şase bu kadar içeri alınır.
    def self.wall_inset
      walls=placed_frames.filter_map do |g,t|
        d=layout_of(g);next unless (d['kind'] || 'wall')=='wall'
        [0,d['width_mm'].to_f].product([0,d['web_mm'].to_f]).map { |x,y| Geom::Point3d.new(x.mm,y.mm,0).transform(t).to_a.map { |v| v.to_f*25.4 } }
      end
      dot=lambda { |u,v| u.zip(v).sum { |p,q| p*q } }
      lambda do |mid,along,out,len|
        next 0.0 if out[2].abs>0.01
        edge=dot.call(mid,out);at=dot.call(mid,along)
        walls.filter_map do |ps|
          next if (ps[0][2]-mid[2]).abs>60
          far=ps.map { |p| dot.call(p,out) }.max;gap=edge-far
          next unless gap.between?(-0.5,80.0)
          lo,hi=ps.select { |p| dot.call(p,out)>far-1 }.map { |p| dot.call(p,along) }.minmax
          gap if [hi,at+len/2].min-[lo,at-len/2].max>=[len,90.0].min*0.5
        end.min.to_f.then { |v| v<0.5 ? 0.0 : v }
      end
    end

    def self.scan(sources,kind,web,flip=false,align=false)
      owner=[];solids=[];skipped=[]
      sources.each_with_index { |s,i| solids_of(s,skipped).each { |faces| solids << faces;owner << i } }
      found=kind=='wall' ? WallCore.extract(solids,web) : SlabCore.extract(solids,web,kind,flip,align && kind=='floor' ? wall_inset : nil)
      found.each { |d| blind_openings(d,skipped,web) } if kind=='wall'
      found.map { |d| d.merge(source:owner[d[:solid]]) }
    end

    # SketchUp'ta kendiliğinden delik açan bileşen duvar yüzünde gerçek boşluk bırakmaz; dikme oradan geçer.
    def self.blind_openings(d,centres,web)
      return if d[:error]
      n=centres.count do |c|
        v=(0..2).map { |k| c[k]-d[:origin][k] };x,y,z=[:x,:y,:z].map { |a| v.zip(d[a]).sum { |p,q| p*q } }
        (y-web/2.0).abs<=d[:thickness]/2.0+30 && x.between?(0,d[:width]) && z.between?(0,d[:profile].map(&:last).max) &&
          d[:openings].none? { |o| x.between?(o[:x]-1,o[:x]+o[:width]+1) && z.between?(o[:z]-1,o[:z]+o[:height]+1) }
      end
      d[:warnings] << "#{n} kapı/pencere duvarda delik açmamış; dikmeler oradan geçer. Yerini duvardan kesip yeniden dönüştürün." if n>0
    end

    def self.layout_options(kind,s,item)
      o={kind:kind,cladding:s['outer'],inner_cladding:s['inner'],govern:s['govern'],spacing_slack:s['density']=='elle' ? 0 : [625.0-spacing_cap(s),RULES['section']['flange']/2.0].min,orientation:s['orientation'],bracing:s['bracing'],brace_min_bay:number(s['brace_bay'].to_s.strip.empty? ? FrameCore::BRACE_BAY : s['brace_bay']),blocking_mode:s['blocking'],header_type:s['header'],
        top_record_offset:FrameCore.numeric(s['top_record'].to_s.empty? ? 0 : s['top_record'],'Üst ilave kayıt',true),
        structural_reference:s['reference'].to_s,openings:item[:openings],top_profile:item[:profile],junctions:item[:junctions],backing:s['inner']=='none' ? [] : item[:backing].to_a}
      o.merge!(header_depth:number(s['header_depth']),header_web_spacing:number(s['header_spacing'])) if s['header']=='lattice'
      o.merge!(board_width:number(s['board_width']),board_length:number(s['board_length'])) if [s['outer'],s['inner']].include?('custom')
      o[:structural_max_spacing]=number(s['limit']) unless s['limit'].to_s.strip.empty?
      o
    end
    def self.spacing_cap(s)
      s['density']=='elle' ? number(s['spacing']) : DENSITY.fetch(s['density']) { raise ArgumentError,'Dikme sıklığı geçersiz.' }
    end
    # Pencerede gösterilen aks sonucu; yerleşimle aynı hesaptan gelir.
    def self.grid_text(kind,s)
      cap=spacing_cap(s);cap=[cap,number(s['limit'])].min unless s['limit'].to_s.strip.empty?
      o={kind:kind,cladding:s['outer'],inner_cladding:s['inner'],govern:s['govern'],orientation:s['orientation']}
      o.merge!(board_width:number(s['board_width']),board_length:number(s['board_length'])) if [s['outer'],s['inner']].include?('custom')
      g=PanelCore.grid(100000.0,2500.0,cap,o)
      cm=lambda { |v| (v/10.0).round(1).to_s.sub(/\.0\z/,'').tr('.',',') }
      head="#{kind=='wall' ? 'Dikme' : 'Kiriş'} aksı #{cm.call(g[:pitch])} cm"
      head+=" (#{cm.call(g[:x])} cm levhada #{(g[:x]/g[:pitch]).round} göz)" if g[:x]
      {head:head,notes:g[:notes]}
    end
    def self.plan(kind,s,item)
      return FrameCore.box(item[:width],item[:height],number(s['web']),number(s['thickness']),RULES,kind) if item[:box]
      FrameCore.layout(item[:width],item[:profile].map(&:last).max,spacing_cap(s),number(s['web']),number(s['thickness']),RULES,layout_options(kind,s,item))
    end
    def self.placement(item)
      Geom::Transformation.axes(Geom::Point3d.new(item[:origin].map(&:mm)),*[item[:x],item[:y],item[:z]].map { |v| Geom::Vector3d.new(v) })
    end

    def self.layout_of(frame)
      JSON.parse(frame.get_attribute(DICT,'layout_json') || '{}')
    end
    def self.previous_frames(sources,kind)
      pids=sources.map(&:persistent_id)
      placed_frames.select { |g,_| d=layout_of(g);d['kind']==kind && pids.include?(d['source_pid']) }
    end
    # İki panel aynı düzlemdeyse küçüğün ne kadarı örtüşüyor (0..1).
    def self.overlap(a,b)
      dot=lambda { |u,v| u.zip(v).sum { |p,q| p*q } }
      return 0.0 if dot.call(a[:y],b[:y]).abs<0.999
      mid=lambda { |i| (0..2).map { |k| i[:origin][k]+i[:y][k]*i[:web]/2.0 } }
      from=mid.call(a);v=(0..2).map { |k| mid.call(b)[k]-from[k] }
      return 0.0 if dot.call(v,a[:y]).abs>60
      sides=[:x,:z].map do |axis|
        at=[0,1].product([0,1]).map { |i,j| dot.call((0..2).map { |k| v[k]+b[:x][k]*b[:width]*i+b[:z][k]*b[:height]*j },a[axis]) }.minmax
        [[at[1],axis==:x ? a[:width] : a[:height]].min-[at[0],0].max,0].max
      end
      sides.reduce(:*)/[a[:width]*a[:height],b[:width]*b[:height]].min
    end
    # Yalnız yeniden çizilen parçaların eski karkasını ayırır; işaretsiz veya yapılamayanlarınki kalır.
    def self.replacements(sources,kind,items,chosen,web)
      old=previous_frames(sources,kind)
      counts=old.each_with_object(Hash.new(0)) { |(g,_),h| h[g]+=1 }
      shared,old=old.partition { |g,_| counts[g]>1 }
      pairs=old.map do |g,t|
        [g,item_of(items,placed_at(g,t).merge(web:web))]
      end
      everything=chosen.length==items.length
      doomed=pairs.select { |_,i| everything || chosen.include?(i) }
      {doomed:doomed.map(&:first),labels:doomed.each_with_object({}) { |(g,i),h| h[i]||=g.get_attribute(DICT,'label') if i },
        lost:everything ? [] : pairs.select { |_,i| i.nil? }.map(&:first),shared:shared.map(&:first).uniq}
    end
    def self.edited?(frame)
      parts=frame.entities.grep(Sketchup::Group).select { |g| g.get_attribute(DICT,'part_json') }
      parts.length!=frame.get_attribute(DICT,'expected_part_count') || !parts.all? { |g| part_intact?(g) }
    end
    def self.next_number(prefix)
      frames.filter_map { |g| g.get_attribute(DICT,'label').to_s[/\A#{prefix}(\d+)\z/,1]&.to_i }.max.to_i+1
    end

    # Pencereden bağımsız dönüşüm; tek "Geri Al" adımıdır. Blok verilirse elle değiştirilmiş eski karkaslar için onay sorar.
    def self.convert(sources,kind,settings,skip=[],chain=false)
      s=DEFAULTS.merge(settings)
      title,prefix=KINDS.fetch(kind)
      items=scan(sources,kind,number(s['web']),s['flip'],s['align'])
      raise "Seçimde #{title.downcase} bulunamadı." if items.empty?
      failed=[];plans=[]
      items.each_with_index do |item,i|
        next if skip.include?(i)
        begin
          raise ArgumentError,item[:error] if item[:error]
          plans << [i,item,plan(kind,s,item)]
        rescue ArgumentError=>e
          failed << {index:i,message:e.message}
        end
      end
      return {created:[],failed:failed,warnings:[],parts:0,metres:0.0,kg:0.0} if plans.empty?
      model=Sketchup.active_model
      created=[];notes=[]
      old=s['replace'] ? replacements(sources,kind,items,plans.map(&:first),number(s['web'])) : {doomed:[],labels:{},lost:[],shared:[]}
      edited=old[:doomed].select { |g| edited?(g) }
      raise 'İptal edildi; mevcut karkaslara dokunulmadı.' if edited.any? && block_given? && !yield(edited)
      names=lambda { |list| list.map { |g| g.get_attribute(DICT,'label') || g.name }.join(', ') }
      notes << "#{names.call(old[:lost])}: hangi parçaya ait olduğu anlaşılamadı, silinmedi. Eskiyse elle silin." if old[:lost].any?
      notes << "#{names.call(old[:shared])}: kopyalanmış grubun içinde olduğu için silinmedi." if old[:shared].any?
      model.start_operation("#{title} karkası",true,false,chain)
      begin
        old[:doomed].each(&:erase!)
        tag=model.layers.add("Karkas - #{title}")
        no=[next_number(prefix),*old[:labels].values.map { |l| l.to_s[/\d+\z/].to_i+1 }].max
        plans.each do |i,item,data|
          source=sources[item[:source]]
          data[:source_pid]=source.persistent_id;data[:labels]=s['labels'];data[:label]=old[:labels][i]
          (data[:label]=format('%s%02d',prefix,no);no+=1) unless data[:label]
          data[:warnings]=item[:warnings]+data[:warnings]
          frame=build_frame(data,placement(item),"#{data[:label]} — #{title} #{item[:width].round}×#{data[:height_mm].round}")
          frame.set_attribute(DICT,'birlikte',JSON.generate(sources.map(&:persistent_id)))
          frame.set_attribute(DICT,'ayar',JSON.generate(s.slice(*DEFAULTS.keys)))
          frame.layer=tag
          created << {index:i,label:data[:label],pid:frame.persistent_id,parts:data[:parts].length}
        end
        # İşareti kaldırılan parçalar kaynağa yazılır; güncelleme onları sonradan eklemez.
        drawn=previous_frames(sources,kind).map { |g,t| item_of(items,placed_at(g,t)) }
        sources.each_with_index do |e,j|
          left=skip.select { |i| items[i] && items[i][:source]==j && items[i][:profile] && !drawn.include?(i) }.map { |i| centre_of(items[i]) }
          e.set_attribute(DICT,'atlanan',JSON.generate(left)) if left.any? || e.get_attribute(DICT,'atlanan')
        end
        if s['hide']
          plans.map { |_,item,_| sources[item[:source]] }.uniq.each { |e| e.set_attribute(DICT,'kaynak',true);e.hidden=true }
        end
        model.commit_operation
      rescue StandardError
        model.abort_operation
        raise
      end
      parts=plans.flat_map { |p| p[2][:parts] }
      {created:created,failed:failed,warnings:notes+plans.flat_map { |p| p[2][:warnings] }.uniq,parts:parts.length,
        metres:parts.sum { |p| p[:length_mm] }/1000.0,kg:parts.sum { |p| weight(p[:section],p[:length_mm]) }}
    end
    # Karkasın çizildiği ayarlar; eski sürümle çizilende son kullanılan ayarlar ve karkasın kendi ölçüleri.
    def self.settings_of(frame)
      d=layout_of(frame);kind=d['kind'] || 'wall'
      saved=JSON.parse(frame.get_attribute(DICT,'ayar') || '{}')
      saved={'web'=>d['web_mm'],'thickness'=>d['thickness_mm'],'outer'=>d['cladding'],'inner'=>d['inner_cladding'],'orientation'=>d['orientation'],'header'=>d['header_type'],'blocking'=>d['blocking_mode'],'align'=>false}.compact if saved.empty?
      settings_for(kind).merge(saved)
    end
    def self.near?(a,b)
      return a.length==b.length && a.zip(b).all? { |p,q| near?(p,q) } if a.is_a?(Array) && b.is_a?(Array)
      return a.keys.all? { |k| near?(a[k],b[k]) } if a.is_a?(Hash) && b.is_a?(Hash)
      a.is_a?(Numeric) && b.is_a?(Numeric) ? (a-b).abs<1.0 : a==b
    end
    # Karkasın modeldeki yeri; overlap ile parçaya eşlenir.
    def self.placed_at(g,t)
      d=layout_of(g)
      {origin:t.origin.to_a.map { |v| v.to_f*25.4 },x:t.xaxis.to_a,y:t.yaxis.to_a,z:t.zaxis.to_a,width:d['width_mm'].to_f,height:d['height_mm'].to_f,web:d['web_mm'].to_f}
    end
    # Karkasın karşılığı olan parçanın sırası; yoksa nil.
    def self.item_of(items,at)
      best=items.each_index.select { |i| items[i][:profile] && items[i][:origin] }.map { |i| [overlap(items[i].merge(web:at[:web],height:items[i][:profile].map(&:last).max),at),i] }.max
      best && best[0]>0.5 ? best[1] : nil
    end
    def self.centre_of(i)
      (0..2).map { |k| (i[:origin][k]+i[:x][k]*i[:width]/2.0+i[:z][k]*i[:profile].map(&:last).max/2.0).round }
    end
    # Çizimdeki parça ile karkas aynı mı: yer, en, üst çizgi, açıklıklar ve birleşimler.
    def self.same_frame?(kind,s,item,g,at)
      return false if item[:error]
      d=JSON.parse(JSON.generate(plan(kind,s,item).reject { |k,_| k==:parts }));o=layout_of(g)
      hole=lambda { |list| list.to_a.map { |h| h.slice('x','z','width','height') } }
      near?(at[:origin],item[:origin].map(&:to_f)) && [:x,:z].all? { |k| at[k].zip(item[k]).all? { |p,q| (p-q).abs<0.001 } } && near?(hole.call(d['openings']),hole.call(o['openings'])) &&
        %w[width_mm web_mm top_profile_mm junctions_mm backing_mm].all? { |k| o[k].nil? || near?(d[k],o[k]) }
    rescue ArgumentError
      false
    end
    # Kaynak çizimi değişen karkasları yeniden çizer; değişmeyene dokunmaz. force: her durumda yenilenecek kaynak kimlikleri, extra: onlara eklenecek ayar.
    # Blok, elle değiştirilmiş karkaslar için onay sorar. Bütün iş tek "Geri Al" adımıdır.
    def self.update_from_sources(force=[],extra={},&ask)
      model=Sketchup.active_model
      model.close_active while model.active_path
      out={updated:[],removed:[],same:0,missing:[],kept:[],nested:[],failed:[],warnings:[],notes:[],chain:false}
      if revise_state
        out[:notes]=finish_revise;out[:chain]=true
      end
      # Duvarlar önce: şase hizası onlara göre bulunur.
      %w[wall floor roof].each do |kind|
        all=placed_frames.select { |g,_| (layout_of(g)['kind'] || 'wall')==kind }
        counts=all.map(&:first).tally;shared,all=all.partition { |g,_| counts[g]>1 }
        out[:kept].concat(shared.map { |g,_| label_of(g) }.uniq)
        by=all.group_by { |g,_| layout_of(g)['source_pid'] };src={}
        by.each do |pid,list|
          e=pid && model.find_entity_by_persistent_id(pid)
          next out[:missing].concat(list.map { |g,_| label_of(g) }) unless e && e.valid? && (e.is_a?(Sketchup::Group) || e.is_a?(Sketchup::ComponentInstance))
          # Kutu bir grubun içindeyse yeri dıştaki grupla kaymış olabilir; karkas yanlış yere çizilmesin.
          next out[:nested].concat(list.map { |g,_| label_of(g) }) unless e.parent.is_a?(Sketchup::Model)
          src[pid]=e
        end
        # Birlikte dönüştürülen gruplar yine birlikte taranır; aralarındaki birleşim dikmeleri korunur.
        sets=src.keys.to_h { |pid| [pid,by[pid].map { |g,_| g.get_attribute(DICT,'birlikte') }.tally.max_by(&:last)[0]] }
        old=sets.select { |_,v| v.nil? }.keys
        if old.length>1
          hits=lambda do |pids,among|
            items={};by.values_at(*pids).flatten(1).count { |g,t| s=settings_of(g);list=(items[[s['web'],s['flip']]]||=scan(src.values_at(*among),kind,number(s['web']),s['flip']));at=placed_at(g,t);i=item_of(list,at);i && same_frame?(kind,s,list[i],g,at) }
          end
          alone=old.sum { |pid| hits.call([pid],[pid]) } rescue 0
          joint=(hits.call(old,old) rescue 0)
          old.each { |pid| sets[pid]=JSON.generate(joint>alone ? old : [pid]) }
        end
        src.keys.group_by { |pid| (JSON.parse(sets[pid] || 'null') || [pid]).map { |q| src[q] || model.find_entity_by_persistent_id(q) }.select { |e| e && e.valid? }.uniq }.each do |sources,pids|
          begin
            update_set(kind,sources,pids,by.values_at(*pids).flatten(1),force,extra,out,&ask)
          rescue StandardError=>e
            out[:failed] << "#{pids.flat_map { |q| by[q].map { |g,_| g.valid? ? label_of(g) : nil } }.compact.join(', ')}: #{e.message}"
          end
        end
      end
      out
    end
    def self.label_of(g)
      g.get_attribute(DICT,'label') || g.name
    end
    def self.update_set(kind,sources,pids,placed,force,extra,out)
      scans=Hash.new { |h,s| h[s]=scan(sources,kind,number(s[0]),s[1],s[2]) }
      key=lambda { |s| s.values_at('web','flip','align') }
      taken={};gone=[];same=placed.map { |g,_| [layout_of(g)['source_pid'],label_of(g)] }.tally
      placed.each do |g,t|
        s=settings_of(g);at=placed_at(g,t);must=force.include?(layout_of(g)['source_pid'])
        i=item_of(scans[key.call(s)],at)
        # Kopyalanan evin karkası asıl kutuyu gösterir ama yeri başkadır; silinmez.
        next (same[[layout_of(g)['source_pid'],label_of(g)]]>1 ? out[:kept] << label_of(g) : gone << g) unless i
        # Eski sürüm kiriş yönünü yazmamış; karkasın kendisinden okunur.
        s['flip']=!s['flip'] if kind=='floor' && !g.get_attribute(DICT,'ayar') && scans[key.call(s)][i][:x].zip(at[:x]).sum { |p,q| p*q }.abs<0.5
        fresh=!must && same_frame?(kind,s,scans[key.call(s)][i],g,at)
        s=s.merge(extra) if must
        (taken[i]||=[]) << [g,s,fresh]
      end
      base=placed.group_by { |g,_| layout_of(g)['source_pid'] }.transform_values { |l| s=settings_of(l[0][0]);force.include?(layout_of(l[0][0])['source_pid']) ? s.merge(extra) : s }
      jobs=[]
      taken.each { |i,list| list.all? { |x| x[2] } ? out[:same]+=list.length : jobs << [i,list.find { |x| !x[2] }[1],list.map(&:first)] }
      items=scans[key.call(base.values.first)]
      items.each_with_index do |item,i|
        pid=sources[item[:source]].persistent_id
        next if taken[i] || !pids.include?(pid) || item[:profile].nil?
        left=JSON.parse(sources[item[:source]].get_attribute(DICT,'atlanan') || '[]')
        jobs << [i,base[pid],[]] unless left.any? { |c| c.zip(centre_of(item)).all? { |p,q| (p-q).abs<100 } } # kullanıcının işaretini kaldırdığı parça
      end
      edited=(jobs.flat_map(&:last)+gone).select { |g| edited?(g) }
      if edited.any? && !(block_given? && yield(edited))
        out[:kept].concat(edited.map { |g| label_of(g) });gone-=edited;jobs=jobs.reject { |j| (j[2] & edited).any? }
      end
      if gone.any?
        out[:removed].concat(gone.map { |g| label_of(g) })
        model=Sketchup.active_model
        model.start_operation('Karkası güncelle',true,false,out[:chain]);gone.each(&:erase!);model.commit_operation;out[:chain]=true
      end
      jobs.group_by { |j| j[1] }.each do |s,list|
        r=convert(sources,kind,s.merge('replace'=>true),(0...items.length).to_a-list.map(&:first),out[:chain])
        out[:chain]=true if r[:created].any?
        out[:updated].concat(r[:created].map { |c| c[:label] });out[:warnings].concat(r[:warnings])
        r[:failed].each { |f| out[:failed] << "#{list.find { |j| j[0]==f[:index] }&.last&.first&.then { |g| g.valid? ? label_of(g) : nil } || 'Yeni parça'}: #{f[:message]}" }
      end
    end
    # Kaplama eklentisi için: döşeme karkaslarının plandaki dört köşesi ve kotları (mm).
    def self.floor_rims
      placed_frames.filter_map do |g,t|
        d=layout_of(g);next unless d['kind']=='floor'
        w,h,b=d.values_at('width_mm','height_mm','web_mm').map(&:to_f)
        at=lambda { |x,y,z| Geom::Point3d.new(x.mm,y.mm,z.mm).transform(t).to_a.map { |v| (v.to_f*25.4).round(1) } }
        zs=[at.call(0,0,0)[2],at.call(0,b,0)[2]].minmax
        {'poly'=>[[0,0],[w,0],[w,h],[0,h]].map { |x,z| at.call(x,0,z)[0,2] },'z0'=>zs[0],'z1'=>zs[1],'src'=>d['source_pid'],'label'=>g.get_attribute(DICT,'label')}
      end
    end
    def self.update_text(r)
      t=[];gone=r[:removed]-r[:updated]
      t << "Yenilenen karkas: #{r[:updated].join(', ')}." if r[:updated].any?
      t << "Çizimden silindiği için kaldırılan: #{gone.join(', ')}." if gone.any?
      t << 'Çizimde değişiklik yok; karkaslar güncel.' if t.empty? && [:kept,:nested,:failed,:missing].all? { |k| r[k].empty? }
      t << "Çizimi modelde bulunamadığı için dokunulmayan: #{r[:missing].join(', ')}." if r[:missing].any?
      t << "Ana kutusu bir grubun içinde olduğu için dokunulmayan: #{r[:nested].join(', ')}. Dıştaki grubu patlatıp yeniden deneyin." if r[:nested].any?
      t << "Elle değiştirildiği ya da kopyalandığı için bırakılan: #{r[:kept].uniq.join(', ')}." if r[:kept].any?
      t << "Yapılamayan: #{r[:failed].join(' · ')}" if r[:failed].any?
      t+r[:notes].to_a
    end
    def self.ask_edited(edited)
      UI.messagebox("#{edited.map(&:name).join("\n")}\n\nBu karkaslar elle değiştirilmiş. Silinip çizimden yeniden oluşturulsun mu?",MB_YESNO)==IDYES
    end
    def self.update_command
      raise 'Modelde karkas yok. Önce duvar, çatı veya döşemeyi dönüştürün.' if frames.empty?
      # Kaplama Metraj kuruluysa karkası o yeniler ve ardından değişen kaplamaları çizer.
      k=defined?(Prefabrikten::Kaplama) ? Prefabrikten::Kaplama : nil
      return k.guard { k.update_all } if k && k.respond_to?(:update_all) && k.claddings.any?
      UI.messagebox(update_text(update_from_sources { |e| ask_edited(e) }).join("\n\n"))
    rescue StandardError=>e
      UI.messagebox(e.message)
    end

    # Modeldeki bütün karkasların net çelik ağırlığı.
    def self.steel_summary(allowance=0)
      all=frames
      rows=KINDS.map do |kind,(title,_)|
        list=all.map { |g| [g,JSON.parse(g.get_attribute(DICT,'layout_json') || '{}')] }.select { |_,d| (d['kind'] || 'wall')==kind }
        next if list.empty?
        kg=list.sum { |g,_| recorded_parts(g).sum { |p| weight(p['section'],p['length_mm']) } }
        area=list.sum { |_,d| d['width_mm'].to_f*(d['top_profile_mm'] ? d['top_profile_mm'].each_cons(2).sum { |a,b| (b[0]-a[0])*(a[1]+b[1])/2.0 }/d['width_mm'].to_f : d['height_mm'].to_f)/1e6 }
        {kind:kind,title:title,count:list.length,kg:kg,m2:area}
      end.compact
      net=rows.sum { |r| r[:kg] };floor=rows.find { |r| r[:kind]=='floor' }
      {rows:rows,net:net,allowance:allowance,total:net*(1+allowance/100.0),floor_kg_m2:floor && floor[:m2]>0 ? net/floor[:m2] : nil,
        edited:all.uniq.select { |g| edited?(g) }.map { |g| g.get_attribute(DICT,'label') || g.name }}
    end
    # Kilo özeti için parçaların kayıtlı boyları; elle değiştirilen karkas özeti durdurmaz, ayrıca bildirilir.
    def self.recorded_parts(frame)
      frame.entities.grep(Sketchup::Group).filter_map { |g| raw=g.get_attribute(DICT,'part_json');raw && JSON.parse(raw) }
    end
    def self.allowance_of(s)
      s['allowance'].to_s.strip.empty? ? 0.0 : FrameCore.numeric(s['allowance'],'Fire ve bağlantı payı',true)
    end
    def self.summary_text(sum)
      n=lambda { |v,d=0| format("%.#{d}f",v).tr('.',',') }
      lines=sum[:rows].map { |r| "#{r[:title]}: #{n.call(r[:kg])} kg (#{r[:count]} karkas, #{n.call(r[:m2],1)} m², #{n.call(r[:kg]/r[:m2],1)} kg/m²)" }
      lines << "Net çelik: #{n.call(sum[:net])} kg"
      lines << "%#{n.call(sum[:allowance],sum[:allowance]%1==0 ? 0 : 1)} fire ve bağlantı payıyla yaklaşık #{n.call(sum[:total])} kg" if sum[:allowance]>0
      lines << "Döşeme alanına göre #{n.call(sum[:floor_kg_m2],1)} kg/m²" if sum[:floor_kg_m2]
      lines << "Elle değiştirilmiş: #{sum[:edited].join(', ')}. Kilosu ilk çizildiği boylarla hesaplandı." if sum[:edited].to_a.any?
      lines
    end
    def self.show_steel_summary
      raise 'Modelde karkas yok. Önce duvar, çatı veya döşemeyi dönüştürün.' if frames.empty?
      UI.messagebox("Modeldeki çelik (yaklaşık)\n\n"+summary_text(steel_summary(allowance_of(settings_for('wall')))).join("\n"))
    rescue StandardError=>e
      UI.messagebox(e.message)
    end
    def self.weight(section,length)
      w,f,l,t=%w[web_mm flange_mm lip_mm thickness_mm].map { |k| (section[k] || section[k.to_sym]).to_f }
      t*(w+2*f+2*l-4*t)*length*7.85e-6
    end

    def self.build_new(settings)
      s=DEFAULTS.merge(settings)
      left=number(s['height']);right=s['height_right'].to_s.strip.empty? ? left : number(s['height_right']);width=number(s['width'])
      openings=s['openings'].to_s.split(';').map(&:strip).reject(&:empty?).map do |line|
        v=line.split('/')
        raise ArgumentError,'Açıklık biçimi: soldan/yerden/en/boy — örnek 600/0/900/2100' unless v.length==4
        [:x,:z,:width,:height].zip(v.each_with_index.map { |n,i| FrameCore.numeric(n.strip,'Açıklık',i<2) }).to_h
      end
      data=plan('wall',s,{width:width,profile:[[0.0,left],[width,right]],openings:openings,junctions:[]})
      model=Sketchup.active_model
      at=model.entities.length==0 ? 0 : model.bounds.max.x+1000.mm
      data[:labels]=s['labels'];data[:label]=format('D%02d',next_number('D'))
      model.start_operation('Yeni duvar karkası',true)
      begin
        frame=build_frame(data,Geom::Transformation.new(Geom::Point3d.new(at,0,0)),"#{data[:label]} — Duvar #{width.round}×#{data[:height_mm].round}")
        frame.layer=model.layers.add('Karkas - Duvar')
        model.commit_operation
      rescue StandardError
        model.abort_operation
        raise
      end
      model.selection.clear;model.selection.add(frame)
      model.active_view.zoom(model.selection)
      {created:[{index:0,label:data[:label],pid:frame.persistent_id,parts:data[:parts].length}],failed:[],warnings:data[:warnings],parts:data[:parts].length,
        metres:data[:fabrication_summary][:total_length_m],kg:data[:parts].sum { |p| weight(p[:section],p[:length_mm]) }}
    end

    # ---- Pencere ----
    def self.describe(items,sources)
      items.map do |d|
        hs=d[:profile] ? d[:profile].map(&:last) : [d[:height]]
        {source:sources[d[:source]].name.to_s,width:d[:width].round,low:hs.min.round,high:hs.max.round,thickness:d[:thickness]&.round,
          openings:d[:openings].to_a.map { |o| "#{o[:z]<20 ? 'Kapı' : 'Pencere'} #{o[:width].round}×#{o[:height].round}" },error:d[:error],warnings:d[:warnings]}
      end
    end
    def self.show_dialog(mode,kind,sources=[])
      @dialog.close if @dialog && @dialog.visible?
      model=Sketchup.active_model
      d=UI::HtmlDialog.new(dialog_title:'Prefabrikten Karkas',preferences_key:'PrefabriktenKarkasPencere',width:560,height:760,min_width:460,min_height:480,resizable:true,style:UI::HtmlDialog::STYLE_DIALOG)
      send=lambda { |fn,value| d.execute_script("#{fn}(#{JSON.generate(value).gsub('</','<\\/')})") }
      guard=lambda do |&work|
        begin
          raise 'Pencere başka bir model için açılmıştı; kapatıp yeniden açın.' unless Sketchup.active_model==model
          raise 'Grup düzenlemesinden çıkın.' if model.active_path
          raise 'Kaynak grup artık modelde yok; yeniden seçin.' unless sources.all?(&:valid?)
          work.call
        rescue StandardError=>e
          send.call('failed',e.message)
        end
      end
      d.add_action_callback('ready') do |_|
        guard.call do
          s=settings_for(kind)
          s['align']||=previous_frames(sources,kind).any? { |g,_| settings_of(g)['align'] } if mode!='new'
          send.call('init',{mode:mode,kind:kind,title:KINDS[kind][0],settings:s,boards:PanelCore::CLADDING['boards'].map { |k,b| [k,b['name']] },webs:RULES['section']['webWidths'],sheets:RULES['section']['thicknessOptions'],
            items:mode=='new' ? [] : describe(scan(sources,kind,number(s['web']),s['flip'],s['align']),sources)})
        end
      end
      d.add_action_callback('build') do |_,json|
        guard.call do
          input=JSON.parse(json);s=input['settings']
          pay=allowance_of(s)
          save_settings(kind,s)
          if mode=='new'
            result=build_new(s)
          else
            result=convert(sources,kind,s,input['skip']) do |edited|
              UI.messagebox("#{edited.map(&:name).join("\n")}\n\nBu karkaslar elle değiştirilmiş. Silinip yeniden oluşturulsun mu?",MB_YESNO)==IDYES
            end
          end
          # Karkas çizildikten sonra özet çıkmasa da sonuç bildirilir.
          result[:summary]=begin
            summary_text(steel_summary(pay))
          rescue StandardError=>e
            ["Toplam hesaplanamadı: #{e.message}"]
          end
          send.call('done',result)
        end
      end
      d.add_action_callback('grid') do |_,json|
        begin
          send.call('gridInfo',grid_text(kind,JSON.parse(json)))
        rescue StandardError=>e
          send.call('gridInfo',{head:e.message,notes:[],bad:true})
        end
      end
      d.add_action_callback('close') { |_| d.close }
      d.set_file(File.join(__dir__,'dialog.html'))
      d.center unless Sketchup.read_default(DICT,'pencere_acildi')
      Sketchup.write_default(DICT,'pencere_acildi',true)
      d.show
      @dialog=d
    end

    def self.convert_selection(kind='wall')
      model=Sketchup.active_model
      raise 'Grup düzenlemesinden çıkıp grubu dışarıdan seçin.' if model.active_path
      title=KINDS.fetch(kind)[0].downcase
      picked=model.selection.to_a
      sources=picked.select { |e| (e.is_a?(Sketchup::Group) || e.is_a?(Sketchup::ComponentInstance)) && !frame?(e) && !(e.is_a?(Sketchup::ComponentInstance) && (e.definition.behavior.cuts_opening? || e.definition.name=~DOOR_NAMES)) }
      if sources.empty?
        raise picked.any? { |e| e.is_a?(Sketchup::Face) || e.is_a?(Sketchup::Edge) } ? 'Seçim gruplanmamış yüz/çizgi. Önce hepsini seçip sağ tık > Make Group yapın.' : "Önce #{title} grubunu seçin. Dört duvarı tek grup olan odalar da olur."
      end
      raise 'Bir işlemde en fazla 40 grup seçin.' if sources.length>40
      items=scan(sources,kind,number(settings_for(kind)['web']))
      raise "Seçilen grupta #{title} bulunamadı. Kalınlığı 50–400 mm olan düz #{title} aranır." if items.empty?
      used=items.map { |i| i[:source] }.uniq
      show_dialog('convert',kind,sources.values_at(*used))
    rescue StandardError=>e
      UI.messagebox("#{e.message}")
    end
    def self.create_frame
      raise 'Grup düzenlemesinden çıkın.' if Sketchup.active_model.active_path
      show_dialog('new','wall')
    rescue StandardError=>e
      UI.messagebox(e.message)
    end

    # ---------- ana kutuya dön ----------
    # Çalışma sürerken modelde saklanır: gizlenenler, ana kutular, önceden açık duran kutular ve o anki bütün nesneler.
    def self.revise_state
      raw=Sketchup.active_model.get_attribute(DICT,'revize')
      raw.to_s.empty? ? nil : JSON.parse(raw)
    end
    def self.top_objects
      Sketchup.active_model.entities.select { |e| e.is_a?(Sketchup::Group) || e.is_a?(Sketchup::ComponentInstance) || e.is_a?(Sketchup::Image) }
    end
    # Karkasın çizildiği kutuları gösterir, kalan her şeyi gizler.
    def self.start_revise
      model=Sketchup.active_model
      model.close_active while model.active_path
      boxes=placed_frames.map { |g,_| layout_of(g)['source_pid'] }.compact.uniq.filter_map { |q| model.find_entity_by_persistent_id(q) }.select { |e| e.valid? && (e.is_a?(Sketchup::Group) || e.is_a?(Sketchup::ComponentInstance)) }
      raise 'Karkasın çizildiği ana kutu modelde bulunamadı. Silinmiş ya da patlatılmış olabilir.' if boxes.empty?
      boxes=boxes.select { |e| e.parent.is_a?(Sketchup::Model) }
      raise 'Ana kutular bir grubun içinde. Önce dıştaki grubu patlatın, sonra yeniden deneyin.' if boxes.empty?
      hide=top_objects.reject { |e| e.hidden? || boxes.include?(e) }
      tags=boxes.map(&:layer).compact.uniq.reject(&:visible?)
      state={'gizli'=>hide.map(&:persistent_id),'kutu'=>boxes.map(&:persistent_id),'acik'=>boxes.reject(&:hidden?).map(&:persistent_id),'hepsi'=>top_objects.map(&:persistent_id),'etiket'=>tags.map(&:name)}
      model.start_operation('Ana kutuya dön',true)
      begin
        model.set_attribute(DICT,'revize',JSON.generate(state))
        hide.each { |e| e.hidden=true }
        boxes.each { |e| e.hidden=false }
        tags.each { |l| l.visible=true }
        model.selection.clear
        model.commit_operation
      rescue StandardError
        model.abort_operation
        raise
      end
      # Kaplama'nın boyama aracı açık kalırsa kutuya çift tıklama duvarı boyar.
      model.select_tool(nil)
      boxes.length
    end
    # Kutuları gizler, gizlenenleri geri açar. Silinen kutunun karkasını sorarak kaldırır; söylenecekleri döndürür.
    def self.finish_revise
      model=Sketchup.active_model;state=revise_state
      return [] unless state
      model.close_active while model.active_path
      find=lambda { |q| e=model.find_entity_by_persistent_id(q);e && e.valid? ? e : nil }
      lost=state['kutu'].reject { |q| find.call(q) }
      doomed=placed_frames.map(&:first).uniq.select { |g| lost.include?(layout_of(g)['source_pid']) }
      doomed=[] unless doomed.empty? || ask_lost(doomed)
      fresh=top_objects.reject { |e| state['hepsi'].include?(e.persistent_id) || e.hidden? || frame?(e) }
      names=doomed.map { |g| label_of(g) }
      model.start_operation('Ana kutudan çık',true)
      begin
        state['gizli'].each { |q| (e=find.call(q)) && e.hidden=false }
        (state['kutu']-state['acik']).each { |q| (e=find.call(q)) && e.hidden=true }
        state['etiket'].to_a.each { |n| (l=model.layers[n]) && l.visible=false }
        doomed.each(&:erase!)
        model.set_attribute(DICT,'revize','') # Model#delete_attribute kaydı silmiyor
        model.selection.clear;model.selection.add(fresh) if fresh.any?
        model.commit_operation
      rescue StandardError
        model.abort_operation
        raise
      end
      notes=[]
      notes << "Kutusu silindiği için kaldırılan karkas: #{names.join(', ')}." if names.any?
      notes << "Yeni çizdiğiniz #{fresh.length} kutu henüz karkas değil; seçili duruyor. \"Seçili duvarları (çatıyı, döşemeyi) çeliğe dönüştür\"e basın." if fresh.any?
      notes
    end
    def self.ask_lost(list)
      UI.messagebox("#{list.map(&:name).join("\n")}\n\nBu karkasların ana kutusunu sildiniz. Karkasları da silinsin mi?",MB_YESNO)==IDYES
    end
    def self.revise_command
      if revise_state
        notes=finish_revise
        Sketchup.status_text='Ana kutudan çıkıldı. Kutuları değiştirdiyseniz "Güncelle"ye basın.'
        UI.messagebox(notes.join("\n\n")) if notes.any?
      else
        raise 'Modelde karkas yok. Önce duvar, çatı veya döşemeyi dönüştürün.' if frames.empty?
        start_revise
        text='Ana kutular açıldı. Kutuya çift tıklayıp istediğiniz değişikliği yapın, sonra "Güncelle"ye basın.'
        Sketchup.status_text=text
        UI.messagebox(text)
      end
    rescue StandardError=>e
      UI.messagebox(e.message)
    end

    def self.toggle_sources
      model=Sketchup.active_model
      return revise_command if revise_state
      list=model.entities.select { |e| e.get_attribute(DICT,'kaynak') }
      return UI.messagebox('Karkasa dönüştürülmüş kaynak grup yok.') if list.empty?
      hide=list.none?(&:hidden?)
      model.start_operation(hide ? 'Kaynakları gizle' : 'Kaynakları göster',true)
      list.each { |e| e.hidden=hide }
      model.commit_operation
    end

    ROLE_NAMES={'dikme'=>'Dikme','yardimci_dikme'=>'Açıklık yan dikmesi','alt_kayit'=>'Alt kayıt','ust_kayit'=>'Üst kayıt','ara_kayit'=>'Ara kayıt','capraz'=>'Çapraz',
      'aciklik_basligi'=>'Açıklık başlığı','denizlik'=>'Denizlik','baslik_ust_kusak'=>'Başlık üst kuşak','baslik_caprazi'=>'Başlık çaprazı'} unless const_defined?(:ROLE_NAMES)
    def self.cut_rows(parts)
      parts.group_by { |p| s=p['section']; [p['role'],s['web_mm'],s['thickness_mm'],p['length_mm'].round] }.map do |key,ps|
        [ROLE_NAMES.fetch(key[0],key[0]),"C#{key[1].to_i}x45x12.5",key[2],key[3],ps.length,(ps.sum { |p| p['length_mm'] }/1000.0).round(2),ps.sum { |p| weight(p['section'],p['length_mm']) }.round(2)]
      end.sort_by { |r| [r[1],r[2],r[0],-r[3]] }
    end
    def self.export_cut_list
      picked=Sketchup.active_model.selection.to_a.select { |e| frame?(e) }
      parts=panel_parts(picked.empty? ? frames : picked)
      rows=cut_rows(parts)
      path=UI.savepanel('Kesim listesi (Excel ile açılır)','','karkas-kesim-listesi.csv') or return
      path+='.csv' if File.extname(path).empty?
      num=lambda { |v| v.is_a?(Float) ? v.to_s.tr('.',',') : v }
      csv=CSV.generate(col_sep:';') do |out|
        out << ['Tür','Profil','Sac (mm)','Boy (mm)','Adet','Toplam (m)','Ağırlık (kg)']
        rows.each { |r| out << r.map(&num) }
        out << ['TOPLAM','','','',rows.sum { |r| r[4] },num.call(rows.sum { |r| r[5] }.round(2)),num.call(rows.sum { |r| r[6] }.round(1))]
        out << ['Yaklaşık metraj: vida, ankraj, bağlantı sacı ve fire dahil değildir. Statik hesap yapılmadı.']
      end
      File.write(path,"\uFEFF"+csv,mode:'w:UTF-8')
      UI.messagebox("#{picked.empty? ? 'Modeldeki bütün' : 'Seçili'} karkasların kesim listesi kaydedildi: #{parts.length} parça.")
    rescue StandardError=>e
      UI.messagebox("Kesim listesi kaydedilemedi: #{e.message}")
    end
  end
end
