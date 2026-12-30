require_relative 'panel_core'
module Prefabrikten
  module Karkas
    module FrameCore
      # Yerleşim kabulü, taşıma hesabı değildir. K çapraz gözü en az 400 mm aks
      # (Vertex BD varsayılanı); duvarda hiç yoksa 300 mm'ye kadar uyarıyla inilir.
      BRACE_BAY=400.0 unless const_defined?(:BRACE_BAY)
      BRACE_BAY_FLOOR=300.0 unless const_defined?(:BRACE_BAY_FLOOR)
      # Üst kayda kadar kafes yapılan en büyük boşluk; fazlasında bu derinlikte üst kuşak.
      TRUSS_FREE=700.0 unless const_defined?(:TRUSS_FREE)
      TRUSS_DEPTH=400.0 unless const_defined?(:TRUSS_DEPTH)
      def self.numeric(value, label, zero=false)
        v=Float(value.to_s.tr(',', '.'), exception: false)
        raise ArgumentError, "#{label}: geçersiz ölçü." unless v && v.finite? && (zero ? v>=0 : v>0)
        v
      end
      def self.subtract(a,b,cuts)
        cuts.sort_by(&:first).reduce([[a,b]]) do |ranges,(lo,hi)|
          ranges.flat_map { |x,y| hi<=x || lo>=y ? [[x,y]] : [[x,[lo,y].min],[[hi,x].max,y]].select { |u,v| v-u>0.01 } }
        end
      end
      # Birbirine giren dikmeleri ayırır; kenar dikmesi korunur, levha derzi flanşta kalır.
      def self.spread(centres,width,f,fixed)
        edges=[f/2,width-f/2]
        centres.sort.uniq.each_with_object([]) do |x,out|
          near=(edges+fixed).find { |e| (e-x).abs>0.001 && (e-x).abs<f-0.001 }
          if near && !edges.include?(x) && !fixed.include?(x)
            next if (near-x).abs<=f/2+0.001
            x=x<near ? near-f : near+f
          end
          out << x if out.empty? || out.none? { |o| (o-x).abs<f-0.001 }
        end
      end
      # İç köşe ve T birleşiminde levha kenarının arkasına gelecek dikmeler.
      # Kenar [x, side yönü]; dikme flanşı levhaya en az 10 mm basmalı ve kenardan en çok 15 mm uzak başlamalı.
      def self.back_edges(edges,studs,width,f,openings)
        added=[];missing=[]
        edges.each do |e|
          x,side=e.values_at(:x,:side)
          next if x<f/2 || x>width-f/2 || openings.any? { |o| x>o[:x]-0.001 && x<o[:x]+o[:width]+0.001 }
          holds=lambda { |c| ((c-x)*side).between?(10-f/2-0.001,f/2+15.001) }
          all=studs+added
          next if all.any?(&holds)
          want=x+side*(17.5-f/2)
          place=[want,*all.flat_map { |c| [c-f,c+f] }].select do |c|
            c>=f/2-0.001 && c<=width-f/2+0.001 && holds.call(c) && all.none? { |s| (s-c).abs<f-0.001 } &&
              openings.none? { |o| c+f/2>o[:x]+0.001 && c-f/2<o[:x]+o[:width]-0.001 }
          end.min_by { |c| (c-want).abs }
          place ? added << place : missing << x
        end
        [added,missing]
      end
      # Dikme ızgarası sığmayan küçük çıkıntı: iki uzun kenarda C, araya yer kalıyorsa iki ucunda birer C.
      def self.box(width,height,web,thickness,rules,kind)
        s=rules['section'];f=s['flange'].to_f
        raise ArgumentError,'Desteklenmeyen kesit veya sac.' unless s['webWidths'].include?(web) && s['thicknessOptions'].include?(thickness)
        raise ArgumentError,"Çıkıntı en az #{(2*f).round} mm olmalı." if [width,height].min<2*f-1
        parts=[{role:'alt_kayit',length_mm:width,origin_mm:[width,0,0],axes:[[0,0,1],[0,1,0],[-1,0,0]],centreline_mm:[[width,f/2],[0.0,f/2]]},
               {role:'ust_kayit',length_mm:width,origin_mm:[0,0,height],axes:[[0,0,-1],[0,1,0],[1,0,0]],centreline_mm:[[0.0,height-f/2],[width,height-f/2]]}]
        if height>2*f+15
          len=height-2*thickness
          parts << {role:'dikme',length_mm:len,origin_mm:[0,0,thickness],axes:[[1,0,0],[0,1,0],[0,0,1]],centreline_mm:[[f/2,thickness],[f/2,height-thickness]]}
          parts << {role:'dikme',length_mm:len,origin_mm:[width,web,thickness],axes:[[-1,0,0],[0,-1,0],[0,0,1]],centreline_mm:[[width-f/2,thickness],[width-f/2,height-thickness]]}
        end
        parts.each { |p| p.merge!(status:'draft_not_for_manufacture',operations:[],placement_reason:'small_projection_box',section:{web_mm:web,flange_mm:f,lip_mm:s['lip'],thickness_mm:thickness,dimension_basis:'outside'}) }
        {schema:4,width_mm:width,height_mm:height,web_mm:web,thickness_mm:thickness,kind:kind,box:true,top_profile_mm:[[0.0,height],[width,height]],junctions_mm:[],backing_mm:[],openings:[],parts:parts,warnings:[],
          fabrication_summary:{piece_count:parts.length,total_length_m:parts.sum { |p| p[:length_mm] }/1000.0,nominal_end_faces:2*parts.length,stud_pass_locations:0,machine_cut_count:'not_calculated'}}
      end
      def self.layout(width,height,spacing,web,thickness,rules,options={})
        kind=options.fetch(:kind,'wall')
        raise ArgumentError,'Panel türü geçersiz.' unless %w[wall roof floor].include?(kind)
        limit=options[:structural_max_spacing]
        if limit
          limit=numeric(limit,'Statik azami aks')
          raise ArgumentError,'Statik sınır için proje/hesap referansı girin.' if options.fetch(:structural_reference,'').strip.empty?
          spacing=[spacing,limit].min
        end
        openings=options.fetch(:openings,[]).map do |o|
          h=o.transform_keys(&:to_sym)
          {x:numeric(h.fetch(:x),'Açıklık x',true),z:numeric(h.fetch(:z),'Açıklık kotu',true),
            width:numeric(h.fetch(:width),'Açıklık eni'),height:numeric(h.fetch(:height),'Açıklık yüksekliği')}
        end
        raise ArgumentError,'Çatı/döşeme açıklıkları ayrı mühendislik detayı gerektiriyor.' if kind!='wall' && !openings.empty?
        f=rules['section']['flange'].to_f
        # Üst çizgi: [[x,z],...]. Verilmezse düz panel.
        profile=(options[:top_profile] || [[0.0,height],[width,height]]).map { |x,z| [x.to_f,z.to_f] }
        raise ArgumentError,'Üst çizgi panel boyunca soldan sağa verilmeli.' unless profile.length>=2 && profile.first[0].abs<0.01 && (profile.last[0]-width).abs<0.01 && profile.each_cons(2).all? { |a,b| b[0]-a[0]>0.01 } && profile.all? { |_,z| z.finite? && z>2*f }
        height=profile.map(&:last).max
        sloped=profile.any? { |_,z| (z-height).abs>0.01 }
        segment=lambda { |x| profile.each_cons(2).find { |_,b| x<=b[0]+0.001 } || profile.last(2) }
        top_at=lambda { |x| a,b=segment.call(x); a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]) }
        # Eğimli üst kaydın düşey kalınlık çarpanı (1/cos).
        tilt=lambda { |x| a,b=segment.call(x); Math.hypot(b[0]-a[0],b[1]-a[1])/(b[0]-a[0]) }
        top_min=lambda { |a,b| a=[a,0].max;b=[b,width].min; ([a,b]+profile.map(&:first).select { |x| x>a && x<b }).map(&top_at).min }
        blocking=options.fetch(:blocking_mode,kind=='wall' ? 'continuous' : 'segmented')
        header=options.fetch(:header_type,'single')
        raise ArgumentError,'Kayıt düzeni geçersiz.' unless %w[continuous segmented].include?(blocking)
        raise ArgumentError,'Başlık tipi geçersiz.' unless %w[single lattice truss].include?(header)
        depth=header=='lattice' ? numeric(options.fetch(:header_depth,500),'Kafes başlık yüksekliği') : f
        pitch=header=='lattice' ? numeric(options.fetch(:header_web_spacing,600),'Başlık göz aralığı') : nil
        raise ArgumentError,'Kafes başlık yüksekliği en az4kanat olmalı.' if header=='lattice' && depth<4*f
        raise ArgumentError,'Başlık göz aralığı en az3kanat olmalı.' if pitch && pitch<3*f
        openings.each do |o|
          if o[:z]>0.01 && o[:z]<f
            o[:height]+=o[:z];o[:z]=0.0
          end
          side=[o[:x],width-o[:x]-o[:width]].min
          raise ArgumentError,"Açıklık duvar ucuna #{side.round} mm; yan dikme için en az #{f.round} mm gerekir." if side<f-0.001
          head=top_min.call(o[:x]-2*f,o[:x]+o[:width]+2*f)-o[:z]-o[:height]
          raise ArgumentError,"Açıklık üstünde #{head.round} mm var; en az #{(f*1.05).ceil} mm gerekir." if head<f*1.02
          # Üstte ayrı başlığa yer yoksa duvarın üst kaydı başlık görevi görür.
          o[:rail_header]=header!='lattice' && head<2*f
          raise ArgumentError,'Kafes başlık duvar üst sınırını aşıyor; yüksekliği azaltın.' if header=='lattice' && depth>head+0.001
        end
        # Her yanda tam boy (king) dikmeye yer varsa eklenir; yoksa kenar dikmesi tam boy olur.
        openings.each do |o|
          l,r=o[:x],o[:x]+o[:width]
          others=openings.reject { |q| q.equal?(o) }
          left=[l,*others.filter_map { |q| d=l-q[:x]-q[:width]; d if d>=2*f-0.001 }.map { |d| d>=4*f-0.001 ? d : (d>=3*f-0.001 ? [:mid,d] : 0) }]
          right=[width-r,*others.filter_map { |q| d=q[:x]-r; d if d>=2*f-0.001 }.map { |d| d>=4*f-0.001 ? d : (d>=3*f-0.001 ? [:mid,d] : 0) }]
          pick=lambda do |gaps,jamb,sign|
            next nil if gaps.any? { |g| g==0 }
            mid=gaps.find { |g| g.is_a?(Array) }
            next jamb+sign*mid[1]/2.0 if mid
            next nil if gaps[0]<2*f-0.001
            # Uca yakın açıklıkta tam boy dikme panel ucuna oturur; başlık ona uzatılır.
            gaps[0]<3*f ? jamb+sign*(gaps[0]-f/2) : jamb+sign*1.5*f
          end
          o[:king_l]=pick.call(left,l,-1);o[:king_r]=pick.call(right,r,1)
        end
        # Kafes başlık (FRAMECAD "webbed header"): üst kayıt ile açıklık başlığı zikzak
        # çaprazlarla birleşir. Üstte çok yer varsa ayrı üst kuşak konur.
        openings.each do |o|
          o[:hl]=o[:king_l] ? o[:king_l]+f/2 : o[:x];o[:hr]=o[:king_r] ? o[:king_r]-f/2 : o[:x]+o[:width]
          next unless header=='truss'
          free=top_min.call(o[:hl],o[:hr])-o[:z]-o[:height]
          over=openings.any? { |q| !q.equal?(o) && q[:x]-2*f<o[:hr] && q[:x]+q[:width]+2*f>o[:hl] && q[:z]>o[:z]+o[:height]-0.01 }
          next if o[:rail_header] || free<4*f || over || o[:hr]-o[:hl]<6*f
          o[:truss]=free<=TRUSS_FREE ? 'rail' : 'chord'
          o[:truss_top]=o[:truss]=='rail' ? height : o[:z]+o[:height]+TRUSS_DEPTH
        end
        openings.combination(2).each do |a,b|
          gap=[b[:x]-a[:x]-a[:width],a[:x]-b[:x]-b[:width]].max
          raise ArgumentError,"İki açıklık arasında #{gap.round} mm var; iki dikme için en az #{(2*f).round} mm gerekir." if gap>=0 && gap<2*f-0.001
          if a[:x]<b[:x]+b[:width]+2*f && a[:x]+a[:width]+2*f>b[:x] && a[:z]<b[:z]+b[:height]+2*f && a[:z]+a[:height]+2*f>b[:z]
            raise ArgumentError,'Yakın/çakışan açıklıklar birleşik detay gerektiriyor.'
          end
          if header=='lattice' && [[a,b],[b,a]].any? { |o,n| o[:x]-f<n[:x]+n[:width] && o[:x]+o[:width]+f>n[:x] && o[:z]+o[:height]+depth>n[:z]+0.001 && o[:z]+o[:height]<n[:z]+n[:height]-0.001 }
            raise ArgumentError,'Kafes başlık diğer açıklığa giriyor; birleşik mühendislik detayı gerekli.'
          end
        end
        engine=options.dup
        data=PanelCore.layout(width,height,spacing,web,thickness,rules,engine.merge(bracing:'none'))
        centres=data[:stud_centres_mm]
        jambs=openings.flat_map { |o| [o[:king_l],o[:x]-f/2,o[:x]+o[:width]+f/2,o[:king_r]].compact }.uniq
        # Dik duvarın bağlandığı yerler ve üst çizgi kırıkları dikme ister.
        wanted=(options.fetch(:junctions,[])+profile[1...-1].map(&:first)).map(&:to_f)
        backing,unbacked=back_edges(options.fetch(:backing,[]),spread(centres.reject { |x| jambs.any? { |j| (x-j).abs<f-0.001 } }+jambs,width,f,jambs),width,f,openings)
        centres+=backing
        wanted.each do |x|
          # Dik duvarın ucu iki yandaki kenar dikmelerine bağlanıyorsa ortaya üçüncü dikme gerekmez.
          reach=(web+f)/2.0-10
          next if backing.any? && (centres+jambs).any? { |c| c<x && x-c<=reach } && (centres+jambs).any? { |c| c>x && c-x<=reach }
          x=[[x,f/2].max,width-f/2].min
          near=(jambs+centres).min_by { |c| (c-x).abs }
          if jambs.any? { |j| (j-x).abs<f-0.001 } || openings.any? { |o| x>o[:x]-f/2 && x<o[:x]+o[:width]+f/2 }
            next
          elsif near && (near-x).abs<f-0.001
            next if (near-x).abs<=f/2 || near<=f/2+0.001 || near>=width-f/2-0.001
            x=near+(x>=near ? f : -f)
          end
          centres << x
        end
        # Existing support lines can move only if their whole target remains on a flange.
        centres=centres.reject { |x| jambs.any? { |j| (x-j).abs<f-0.001 } }+jambs
        centres=spread(centres,width,f,jambs+backing)
        # Levha eki dikme flanşında kaldıkça küçük kayma için araya fazladan dikme konmaz.
        slack=limit ? 0.0 : numeric(options.fetch(:spacing_slack,0),'Aks payı',true)
        extra=[]
        centres.each_cons(2) do |a,b|
          # Kapı/pencere üstünde ve altında yalnız levha hatları kalır, araya dikme sıkıştırılmaz.
          room=openings.any? { |o| (a+b)/2>o[:x] && (a+b)/2<o[:x]+o[:width] } ? f : 0
          count=((b-a-0.005)/(spacing+[slack,room].max)).ceil
          (1...count).each { |i| extra << a+(b-a)*i/count }
        end
        centres=(centres+extra).sort.uniq
        rows=data[:blocking_rows_mm]
        top=options.fetch(:top_record_offset,0).to_f
        raise ArgumentError,'Üst kayıt mesafesi sonlu ve sıfır veya pozitif olmalı.' unless top.finite? && top>=0
        if top>0
          raise ArgumentError,'Üst ilave kayıt panel dışında.' unless top>f && top<height-f
          rows=(rows+[height-top]).sort.uniq
        end
        parts=[]
        add=lambda do |role,a,b|
          dx=b[0]-a[0];dz=b[1]-a[1];len=Math.sqrt(dx*dx+dz*dz)
          next if len<=0.01
          ux=dx/len;uz=dz/len
          parts << {role:role,length_mm:len,origin_mm:[a[0]-uz*f/2,0,a[1]+ux*f/2],
            axes:[[uz,0,-ux],[0,1,0],[ux,0,uz]],centreline_mm:[a,b]}
        end
        doors=openings.select { |o| o[:z]<0.01 }.map { |o| [o[:x],o[:x]+o[:width]] }
        subtract(0,width,doors).each { |a,b| add.call('alt_kayit',[b,f/2],[a,f/2]) }
        profile.each_cons(2) do |p,q|
          len=Math.hypot(q[0]-p[0],q[1]-p[1]);c=(q[0]-p[0])/len;s=(q[1]-p[1])/len
          # Düz kesilmiş uçlar panel dışına taşmasın diye eğim payı kısaltılır.
          cut=s.abs*f/c;a0=s<0 ? cut : 0;b0=len-(s>0 ? cut : 0)
          add.call('ust_kayit',[p[0]+c*a0+s*f/2,p[1]+s*a0-c*f/2],[p[0]+c*b0+s*f/2,p[1]+s*b0-c*f/2])
        end
        centres.each do |x|
          cuts=openings.select { |o| x+f/2>o[:x]+0.001 && x-f/2<o[:x]+o[:width]-0.001 }.map { |o| [[o[:z]-f,0].max,o[:rail_header] ? height : o[:truss_top] || o[:z]+o[:height]+depth] }
          # Jack studs stop beneath the header. King studs continue to the top rail.
          jack=openings.find { |o| !o[:rail_header] && ((o[:king_l] && (x-(o[:x]-f/2)).abs<0.01) || (o[:king_r] && (x-(o[:x]+o[:width]+f/2)).abs<0.01)) }
          finish=jack ? jack[:z]+jack[:height] : top_min.call(x-f/2,x+f/2)-thickness*tilt.call(x)
          subtract(thickness,finish,cuts).each { |lo,hi| add.call(jack ? 'yardimci_dikme' : 'dikme',[x,lo],[x,hi]) }
        end
        openings.each do |o|
          hl=o[:king_l] ? o[:king_l]+f/2 : o[:x];hr=o[:king_r] ? o[:king_r]-f/2 : o[:x]+o[:width]
          add.call('aciklik_basligi',[hr,o[:z]+o[:height]+f/2],[hl,o[:z]+o[:height]+f/2]) unless o[:rail_header]
          add.call('denizlik',[o[:x]+o[:width],o[:z]-f/2],[o[:x],o[:z]-f/2]) if o[:z]>f
          if o[:truss]
            low=o[:z]+o[:height]+f/2;chord=o[:truss_top]-f/2
            add.call('baslik_ust_kusak',[hr,chord],[hl,chord]) if o[:truss]=='chord'
            upper=lambda { |x| (o[:truss]=='chord' ? chord : top_at.call(x)-f/2*tilt.call(x))-f/4 }
            rise=upper.call((hl+hr)/2)-low
            # Çift sayıda çapraz: iki ucu aynı, ortada başlığı tutan simetrik V'ler.
            count=2*[((hr-hl)/(2*(rise*1.2).clamp(300.0,600.0))).round,1].max
            (0...count).each do |j|
              a=hl+(hr-hl)*j/count+(j==0 ? f/4 : f*0.5)
              b=hl+(hr-hl)*(j+1)/count-(j==count-1 ? f/4 : f*0.5)
              add.call('baslik_caprazi',*(j.even? ? [[a,upper.call(a)],[b,low+f/4]] : [[a,low+f/4],[b,upper.call(b)]]))
              parts.last[:placement_reason]='webbed_header_not_structurally_sized'
            end
          end
          if header=='lattice'
            low=o[:z]+o[:height]+f/2;high=o[:z]+o[:height]+depth-f/2
            # Reuse the top rail when it already serves as the upper chord.
            add.call('baslik_ust_kusak',[hr,high],[hl,high]) if high<top_min.call(hl,hr)-f/2-0.001
            count=((o[:width]+f)/pitch).ceil
            raise ArgumentError,'Başlık en fazla100göz içerebilir.' if count>100
            (0...count).each do |j|
              a=o[:x]-f/2+(o[:width]+f)*j/count
              b=o[:x]-f/2+(o[:width]+f)*(j+1)/count
              p1,p2=j.even? ? [[a,low+f/4],[b,high-f/4]] : [[a,high-f/4],[b,low+f/4]]
              add.call('baslik_caprazi',p1,p2)
              parts.last[:placement_reason]='opening_header_web_not_wall_bracing_not_structurally_sized'
            end
          end
        end
        # A jack supports a board edge only below its header. Restore only the
        # uncovered solid-wall intervals, not a redundant full-height stud.
        unfit=[]
        data[:required_x_mm].each do |target|
          x=[[target,f/2].max,width-f/2].min
          covered=parts.filter_map do |p|
            # Dikme alt/üst rayın içine oturur; ray desteği dikmeyi kısaltmaz.
            next if %w[alt_kayit ust_kayit].include?(p[:role])
            a,b=p[:centreline_mm]
            if (a[0]-b[0]).abs<0.01 && (a[0]-target).abs<=f/2+0.001
              [a[1],b[1]].minmax
            elsif (a[1]-b[1]).abs<0.01 && target>=[a[0],b[0]].min-0.001 && target<=[a[0],b[0]].max+0.001
              [a[1]-f/2,a[1]+f/2]
            end
          end
          voids=openings.select { |o| target>o[:x]+0.001 && target<o[:x]+o[:width]-0.001 }.map { |o| [o[:z],o[:z]+o[:height]] }
          voids+=openings.select { |o| o[:truss] && target>=o[:hl]-f/2 && target<=o[:hr]+f/2 }.map { |o| [o[:z]+o[:height],o[:truss_top]] }
          subtract(thickness,top_min.call(x-f/2,x+f/2)-thickness*tilt.call(x),covered+voids).each do |lo,hi|
            next if hi-lo<(sloped ? f : 0.05)
            # Komşu dikmeye girmeden, derz flanş üzerinde kalacak en yakın konum.
            beside=parts.select { |p| a,b=p[:centreline_mm]; (a[0]-b[0]).abs<0.01 && [a[1],b[1]].min<hi-0.01 && [a[1],b[1]].max>lo+0.01 }.map { |p| p[:centreline_mm][0][0] }
            place=[x,*beside.flat_map { |c| [c-f,c+f] }].select { |c| c>=f/2-0.001 && c<=width-f/2+0.001 && (c-target).abs<=f/2+0.001 && beside.none? { |b| (b-c).abs<f-0.001 } }.min_by { |c| (c-x).abs }
            unless place
              unfit << target
              next
            end
            hi=[hi,top_min.call(place-f/2,place+f/2)-thickness*tilt.call(place)].min
            add.call('dikme',[place,lo],[place,hi])
            parts.last[:placement_reason]='cladding_support_uncovered_interval_at_opening'
          end
        end
        verticals=parts.select { |p| %w[dikme yardimci_dikme].include?(p[:role]) }
        active_centres=lambda do |lo,hi|
          verticals.select { |p| a,b=p[:centreline_mm]; a[1]<=lo+0.01 && b[1]>=hi-0.01 }.map { |p| p[:centreline_mm][0][0] }.sort.uniq
        end
        rows.each do |z|
          active=active_centres.call(z-f/2,z+f/2)
          cuts=openings.select { |o| z+f/2>o[:z] && z-f/2<o[:z]+o[:height] }.map { |o| [o[:x],o[:x]+o[:width]] }
          # Başlık/denizlik ile aynı kotta ikinci bir yatay oluşturma.
          openings.each do |o|
            hl=o[:king_l] ? o[:king_l]+f/2 : o[:x];hr=o[:king_r] ? o[:king_r]-f/2 : o[:x]+o[:width]
            cuts << [hl,hr] if !o[:rail_header] && (z-o[:z]-o[:height]-f/2).abs<f-0.01
            cuts << [hl,hr] if o[:truss] && z+f/2>o[:z]+o[:height] && z-f/2<o[:truss_top]
            cuts << [o[:x],o[:x]+o[:width]] if o[:z]>f && (z-o[:z]+f/2).abs<f-0.01
          end
          bays=active.each_cons(2).select { |a,b| top_min.call(a,b)-f*tilt.call(a)>=z+f/2-0.01 }
          ranges=if blocking=='continuous'
            bays.chunk_while { |p,q| p[1]==q[0] }.map { |g| [g.first[0]+f/2,g.last[1]-f/2] }.select { |a,b| b-a>0.01 }
          else
            bays.filter_map { |a,b| [a+f/2,b-f/2] if b-a>f }
          end
          ranges.each do |a,b|
            subtract(a,b,cuts).each do |lo,hi|
              add.call('ara_kayit',[hi,z],[lo,z])
              if blocking=='continuous'
                parts.last[:pass_through_studs_mm]=active.select { |x| x>lo+0.01 && x<hi-0.01 }
              end
            end
          end
        end
        brace=options.fetch(:bracing,'edges')
        raise ArgumentError,'Çapraz düzeni geçersiz.' unless %w[none left edges all].include?(brace)
        # K çapraz (FRAMECAD FC-W11): tek bir normal dikme gözünde, alt kayıttan
        # üst kayda kesintisiz zikzak. Kapı/pencere yan dikmesi, köşe ve birleşim
        # dikmesi araları dar olduğundan göz sayılmaz; içeriye doğru ilk uygun göz seçilir.
        rail=lambda { |x| top_at.call(x)-f/2*tilt.call(x) }
        full=verticals.select { |p| u,v=p[:centreline_mm]; u[1]<=f+0.01 && v[1]>=rail.call(u[0])-f/2-(sloped ? 10 : 0.01) }.map { |p| p[:centreline_mm][0][0] }.sort.uniq
        brace_min=numeric(options.fetch(:brace_min_bay,BRACE_BAY),'En dar çapraz gözü')
        raise ArgumentError,"En dar çapraz gözü #{(4*f).round} mm'den küçük olamaz." if brace_min<4*f
        clear=full.each_cons(2).select do |a,b|
          verticals.none? { |p| x=p[:centreline_mm][0][0]; x>a+0.01 && x<b-0.01 } &&
            openings.none? { |o| a<o[:x]+o[:width] && b>o[:x] }
        end
        bays=clear.select { |a,b| b-a>=brace_min-0.01 }
        narrow=bays.empty? && brace!='none'
        bays=clear.select { |a,b| b-a>=[BRACE_BAY_FLOOR,brace_min].min-0.01 } if narrow
        chosen=case brace
          when 'none' then []
          when 'left' then [bays.first]
          when 'edges' then [bays.first,bays.last]
          else bays
        end.compact.uniq
        brace_angles=[];brace_gaps=0;cut_rows=[];rows_cut=false
        chosen.each_with_index do |(a,b),i|
          l=a+f/4;r=b-f/4
          right_end=brace=='edges' && i==1
          # Yataya yakın çapraz iş görmez. Altında/üstünde dar bant bırakan kayıt
          # düğüm sayılmaz: çapraz onu geçip üst kayda ulaşır, kayıt orada kesilir.
          least=[3*f,0.4*(b-a)].max
          crossing=rows.select { |z| z>f && top_min.call(a,b)-f*tilt.call(a)>=z+f/2-0.01 }.sort
          nodes=crossing.each_with_object([]) { |z,out| out << z if z-(out.last || f/2)>=least && [rail.call(l),rail.call(r)].min-z>=least }
          levels=[f/2]+nodes+[nil]
          levels.each_cons(2).with_index do |(lo,hi),j|
            left_top=hi || rail.call(l);right_top=hi || rail.call(r)
            if [left_top,right_top].min-lo<least
              brace_gaps+=1
              next
            end
            # Small overlap with real stud/rail envelopes; end tooling is separate.
            low=lo+f/4
            rising=right_end ? j.odd? : (brace=='all' ? i+j : j).even?
            a1,b1=rising ? [[l,low],[r,right_top-f/4]] : [[l,left_top-f/4],[r,low]]
            brace_angles << Math.atan2((b1[1]-a1[1]).abs,r-l)*180/Math::PI
            add.call('capraz',a1,b1)
            (crossing-nodes).each do |z|
              next unless z>lo && (hi.nil? || z<hi)
              cut_rows << [z,a,b,a1,b1]
            end
          end
        end
        cut_rows.each do |z,a,b,p,q|
          len=Math.hypot(q[0]-p[0],q[1]-p[1]);x=p[0]+(q[0]-p[0])*(z-p[1])/(q[1]-p[1])
          half=f/2*(len+(q[0]-p[0]).abs)/(q[1]-p[1]).abs
          # Dikmeyle çapraz arasında bağlanamayacak kadar kısa parça bırakılmaz.
          from=x-half-(a+f/2)<2*f ? a-f/2 : x-half
          to=(b-f/2)-x-half<2*f ? b+f/2 : x+half
          parts.select { |r| r[:role]=='ara_kayit' && (r[:centreline_mm][0][1]-z).abs<0.01 }.each do |r|
            lo,hi=r[:centreline_mm].map(&:first).minmax
            next if hi<=from+0.01 || lo>=to-0.01
            parts.delete_if { |v| v.equal?(r) }
            rows_cut=true
            subtract(lo,hi,[[from,to]]).each do |u,v|
              add.call('ara_kayit',[v,z],[u,z])
              parts.last[:cut_at_brace]=true if (v-from).abs<0.01 || (u-to).abs<0.01
              parts.last[:pass_through_studs_mm]=r[:pass_through_studs_mm].select { |s| s>u+0.01 && s<v-0.01 } if r[:pass_through_studs_mm]
            end
          end
        end
        raise ArgumentError,'En fazla2000parça oluşturulabilir.' if parts.length>2000
        parts.each_with_index do |p,i|
          p.merge!(id:format('P01-%04d',i+1),status:'draft_not_for_manufacture',operations:[],
            section:{web_mm:web,flange_mm:f,lip_mm:rules['section']['lip'],thickness_mm:thickness,dimension_basis:'outside'})
          p[:placement_reason] ||= {'dikme'=>'stud_or_cladding_support','yardimci_dikme'=>'header_bearing_jack_not_structurally_sized','alt_kayit'=>'panel_boundary_excluding_door','ust_kayit'=>'panel_boundary','aciklik_basligi'=>'opening_header_not_structurally_sized','baslik_ust_kusak'=>'opening_header_upper_chord_not_structurally_sized','denizlik'=>'window_sill'}.fetch(p[:role],'explicit_layout')
          Array(p[:pass_through_studs_mm]).each { |x| p[:operations] << {type:'stud_pass_through',position_mm:p[:centreline_mm][0][0]-x,status:'notch_geometry_not_applied'} }
        end
        standing=parts.select { |p| %w[dikme yardimci_dikme].include?(p[:role]) }.map { |p| p[:centreline_mm][0][0] }
        missing_x=(unfit+data[:required_x_mm].reject { |x| standing.any? { |c| (c-x).abs<=f/2+0.001 } || openings.any? { |o| x>o[:x]-0.001 && x<o[:x]+o[:width]+0.001 } }).uniq.sort
        endpoints=[]
        parts.each_with_index do |p,i|
          next unless %w[ara_kayit capraz baslik_caprazi baslik_ust_kusak].include?(p[:role])
          p[:centreline_mm].each_with_index do |point,which|
            supported=parts.each_with_index.any? do |q,j|
              at_brace=p[:cut_at_brace] && q[:role]=='capraz'
              next false if i==j || (%w[capraz baslik_caprazi].include?(q[:role]) && !at_brace)
              a,b=q[:centreline_mm];dx=b[0]-a[0];dz=b[1]-a[1];len=q[:length_mm]
              along=((point[0]-a[0])*dx+(point[1]-a[1])*dz)/len
              across=((point[0]-a[0])*dz-(point[1]-a[1])*dx).abs/len
              along>=-0.01 && along<=len+0.01 && across<=(at_brace ? f : f/2)+0.01
            end
            endpoints << {part_index:i,endpoint:which,point_mm:point} unless supported
          end
          p[:placement_reason]=blocking=='continuous' ? 'continuous_cladding_support_stud_passes_require_notches' : 'cladding_support_between_present_studs' if p[:role]=='ara_kayit'
          p[:placement_reason]="selected_#{brace}_bracing_between_present_members" if p[:role]=='capraz'
        end
        raise ArgumentError,"Bağlantısız kayıt/çapraz ucu: #{endpoints.length}" unless endpoints.empty?
        warnings=data[:grid][:notes]+['Sunum ve yaklaşık metraj içindir; statik hesap ve imalat çizimi değildir.']
        warnings << "Açıklık başlığı #{header=='single' ? 'tek C' : 'kafes'} taslağıdır; mühendislik boyutlandırması gerekli." unless openings.empty?
        warnings << 'Kapı/pencere üstündeki kafeste dikme yoktur; levha eki oraya gelirse yalnız alt ve üst raya vidalanır. Eki açıklık üstüne getirmeyin.' if openings.any? { |o| o[:truss] && data[:required_x_mm].any? { |x| x>o[:x]+f && x<o[:x]+o[:width]-f } }
        warnings << 'Çatı/döşeme: panel düzleminde kiriş ızgarası; otomatik makas çözümü değildir.' if kind!='wall'
        warnings << 'Üstünde yer olmayan açıklıkta duvarın üst kaydı başlık olarak kullanıldı; mühendislik kontrolü gerekli.' if openings.any? { |o| o[:rail_header] }
        warnings << "Desteksiz levha hatları: #{missing_x.map { |v| v.round(1) }.join(', ')} mm" unless missing_x.empty?
        warnings << "Köşe/birleşimde levha kenarının arkasına dikme sığmadı: #{unbacked.map { |v| v.round }.join(', ')} mm" unless unbacked.empty?
        warnings << "Çapraz konmadı: boydan boya iki dikme arasında en az #{[BRACE_BAY_FLOOR,brace_min].min.round} mm açıklıksız göz yok. Rijitlik için şerit çapraz veya perde levha mühendisçe çözülmeli." if brace!='none' && chosen.empty?
        warnings << "#{brace_min.round} mm göz bulunmadı; çapraz #{chosen.map { |a,b| b-a }.min.round} mm gözde ve dik (#{brace_angles.max.round}°), etkisi azdır. Mühendis kontrolü gerekli." if narrow && !brace_angles.empty?
        warnings << 'Çapraz, yüksekliği yetmeyen banda konmadı; bu bant ayrıca çözülmeli.' if brace_gaps>0
        warnings << 'Üst kayda yakın ara kayıt çaprazın geçtiği yerde kesildi; kaydın çapraza bağlantısı detaylandırılmalı.' if rows_cut
        warnings << 'Yakın dikmelerde çakışma var.' if centres.each_cons(2).any? { |a,b| b-a<f-0.001 }
        data.merge(schema:4,height_mm:height,top_profile_mm:profile,junctions_mm:options.fetch(:junctions,[]),kind:kind,requested_max_spacing_mm:spacing+slack,cladding:options.fetch(:cladding,'gypsum'),parts:parts,openings:openings,
          stud_centres_mm:centres,blocking_rows_mm:rows,bracing:brace,brace_min_bay_mm:brace_min,brace_bays_mm:chosen,brace_angles_deg:brace_angles.map { |v| v.round(1) },warnings:warnings,
          actual_centre_spacing_mm:centres.each_cons(2).map { |a,b| b-a }.max,
          structural:{status:limit ? 'input_limit_applied_not_calculated' : 'not_calculated',max_spacing_mm:limit,reference:options[:structural_reference]},
          backing_mm:options.fetch(:backing,[]),support_audit:{missing_x_mm:missing_x,unbacked_edges_mm:unbacked,unsupported_endpoints:endpoints,endpoint_check:'2d_member_envelope_contact_not_fastener_design'},top_record_offset_mm:top,
          quantity_audit:{roles:parts.group_by { |p| p[:role] }.transform_values(&:length),bracing_selection:brace,structural_minimum:'not_calculated'},
          blocking_mode:blocking,header_type:header,header_depth_mm:depth,header_web_spacing_mm:pitch,
          fabrication_summary:{piece_count:parts.length,total_length_m:parts.sum { |p| p[:length_mm] }/1000.0,nominal_end_faces:2*parts.length,stud_pass_locations:parts.sum { |p| Array(p[:pass_through_studs_mm]).length },machine_cut_count:'not_calculated'},
          cladding_thickness_mm:PanelCore::CLADDING['boards'].dig(options[:cladding],'thickness'))
      end
    end
  end
end
