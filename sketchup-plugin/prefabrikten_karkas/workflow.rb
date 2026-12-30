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
      'limit'=>'','reference'=>'','flip'=>false,'hide'=>true,'replace'=>true,'labels'=>false} unless const_defined?(:DEFAULTS)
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
    def self.frames
      Sketchup.active_model.entities.grep(Sketchup::Group).select { |g| frame?(g) }
    end
    # Her alt grup ayrı katıdır; iç içe kapı/pencere bileşenleri duvar sayılmaz.
    def self.solids_of(source)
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
            next if e.is_a?(Sketchup::ComponentInstance) && (d.behavior.cuts_opening? || d.name=~DOOR_NAMES)
            walk.call(d.entities,t*e.transformation,depth+1)
          end
        end
        solids << faces unless faces.empty?
      end
      walk.call(source.definition.entities,source.transformation,0)
      solids
    end

    def self.scan(sources,kind,web,flip=false)
      owner=[];solids=[]
      sources.each_with_index { |s,i| solids_of(s).each { |faces| solids << faces;owner << i } }
      found=kind=='wall' ? WallCore.extract(solids,web) : SlabCore.extract(solids,web,kind,flip)
      found.map { |d| d.merge(source:owner[d[:solid]]) }
    end

    def self.layout_options(kind,s,item)
      o={kind:kind,cladding:s['outer'],inner_cladding:s['inner'],govern:s['govern'],spacing_slack:s['density']=='elle' ? 0 : [625.0-spacing_cap(s),RULES['section']['flange']/2.0].min,orientation:s['orientation'],bracing:s['bracing'],brace_min_bay:number(s['brace_bay'].to_s.strip.empty? ? FrameCore::BRACE_BAY : s['brace_bay']),blocking_mode:s['blocking'],header_type:s['header'],
        top_record_offset:FrameCore.numeric(s['top_record'].to_s.empty? ? 0 : s['top_record'],'Üst ilave kayıt',true),
        structural_reference:s['reference'].to_s,openings:item[:openings],top_profile:item[:profile],junctions:item[:junctions]}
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
      FrameCore.layout(item[:width],item[:profile].map(&:last).max,spacing_cap(s),number(s['web']),number(s['thickness']),RULES,layout_options(kind,s,item))
    end
    def self.placement(item)
      Geom::Transformation.axes(Geom::Point3d.new(item[:origin].map(&:mm)),*[item[:x],item[:y],item[:z]].map { |v| Geom::Vector3d.new(v) })
    end

    def self.previous_frames(sources,kind)
      pids=sources.map(&:persistent_id)
      frames.select do |g|
        d=JSON.parse(g.get_attribute(DICT,'layout_json') || '{}')
        d['kind']==kind && pids.include?(d['source_pid'])
      end
    end
    def self.edited?(frame)
      parts=frame.entities.grep(Sketchup::Group).select { |g| g.get_attribute(DICT,'part_json') }
      parts.length!=frame.get_attribute(DICT,'expected_part_count') || parts.any? { |g| g.get_attribute(DICT,'geometry_signature')!=frame_signature(g) }
    end
    def self.next_number(prefix)
      frames.filter_map { |g| g.get_attribute(DICT,'label').to_s[/\A#{prefix}(\d+)\z/,1]&.to_i }.max.to_i+1
    end

    # Pencereden bağımsız dönüşüm; tek "Geri Al" adımıdır.
    def self.convert(sources,kind,settings,skip=[])
      s=DEFAULTS.merge(settings)
      title,prefix=KINDS.fetch(kind)
      items=scan(sources,kind,number(s['web']),s['flip'])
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
      created=[]
      model.start_operation("#{title} karkası",true)
      begin
        model.entities.erase_entities(previous_frames(sources,kind)) if s['replace']
        tag=model.layers.add("Karkas - #{title}")
        no=next_number(prefix)
        plans.each do |i,item,data|
          source=sources[item[:source]]
          data[:source_pid]=source.persistent_id;data[:labels]=s['labels'];data[:label]=format('%s%02d',prefix,no);no+=1
          data[:warnings]=item[:warnings]+data[:warnings]
          frame=build_frame(data,placement(item),"#{data[:label]} — #{title} #{item[:width].round}×#{data[:height_mm].round}")
          frame.layer=tag
          created << {index:i,label:data[:label],pid:frame.persistent_id,parts:data[:parts].length}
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
      {created:created,failed:failed,warnings:plans.flat_map { |p| p[2][:warnings] }.uniq,parts:parts.length,
        metres:parts.sum { |p| p[:length_mm] }/1000.0,kg:parts.sum { |p| weight(p[:section],p[:length_mm]) }}
    end
    # Modeldeki bütün karkasların net çelik ağırlığı.
    def self.steel_summary(allowance=0)
      rows=KINDS.map do |kind,(title,_)|
        list=frames.map { |g| [g,JSON.parse(g.get_attribute(DICT,'layout_json') || '{}')] }.select { |_,d| (d['kind'] || 'wall')==kind }
        next if list.empty?
        kg=panel_parts(list.map(&:first)).sum { |p| weight(p['section'],p['length_mm']) }
        area=list.sum { |_,d| d['width_mm'].to_f*(d['top_profile_mm'] ? d['top_profile_mm'].each_cons(2).sum { |a,b| (b[0]-a[0])*(a[1]+b[1])/2.0 }/d['width_mm'].to_f : d['height_mm'].to_f)/1e6 }
        {kind:kind,title:title,count:list.length,kg:kg,m2:area}
      end.compact
      net=rows.sum { |r| r[:kg] };floor=rows.find { |r| r[:kind]=='floor' }
      {rows:rows,net:net,allowance:allowance,total:net*(1+allowance/100.0),floor_kg_m2:floor && floor[:m2]>0 ? net/floor[:m2] : nil}
    end
    def self.summary_text(sum)
      n=lambda { |v,d=0| format("%.#{d}f",v).tr('.',',') }
      lines=sum[:rows].map { |r| "#{r[:title]}: #{n.call(r[:kg])} kg (#{r[:count]} karkas, #{n.call(r[:m2],1)} m², #{n.call(r[:kg]/r[:m2],1)} kg/m²)" }
      lines << "Net çelik: #{n.call(sum[:net])} kg"
      lines << "%#{n.call(sum[:allowance],sum[:allowance]%1==0 ? 0 : 1)} fire ve bağlantı payıyla yaklaşık #{n.call(sum[:total])} kg" if sum[:allowance]>0
      lines << "Döşeme alanına göre #{n.call(sum[:floor_kg_m2],1)} kg/m²" if sum[:floor_kg_m2]
      lines
    end
    def self.show_steel_summary
      raise 'Modelde karkas yok. Önce duvar, çatı veya döşemeyi dönüştürün.' if frames.empty?
      UI.messagebox("Modeldeki çelik (yaklaşık)\n\n"+summary_text(steel_summary(FrameCore.numeric(settings_for('wall')['allowance'],'Pay',true))).join("\n"))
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
          send.call('init',{mode:mode,kind:kind,title:KINDS[kind][0],settings:s,boards:PanelCore::CLADDING['boards'].map { |k,b| [k,b['name']] },webs:RULES['section']['webWidths'],sheets:RULES['section']['thicknessOptions'],
            items:mode=='new' ? [] : describe(scan(sources,kind,number(s['web']),s['flip']),sources)})
        end
      end
      d.add_action_callback('build') do |_,json|
        guard.call do
          input=JSON.parse(json);s=input['settings']
          save_settings(kind,s)
          if mode=='new'
            result=build_new(s)
          else
            edited=s['replace'] ? previous_frames(sources,kind).select { |g| edited?(g) } : []
            if edited.any? && UI.messagebox("#{edited.map(&:name).join("\n")}\n\nBu karkaslar elle değiştirilmiş. Silinip yeniden oluşturulsun mu?",MB_YESNO)!=IDYES
              next send.call('failed','İptal edildi; mevcut karkaslara dokunulmadı.')
            end
            result=convert(sources,kind,s,input['skip'])
          end
          result[:summary]=summary_text(steel_summary(FrameCore.numeric(s['allowance'],'Fire ve bağlantı payı',true)))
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

    def self.toggle_sources
      model=Sketchup.active_model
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
