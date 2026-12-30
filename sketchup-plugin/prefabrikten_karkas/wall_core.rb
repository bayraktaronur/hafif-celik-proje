# encoding: UTF-8
module Prefabrikten
  module Karkas
    # Bir katı gruptan (tek duvar, L/T/U birleşim veya dört duvarlı oda kutusu)
    # duvarları tek tek çıkarır. SketchUp'tan bağımsızdır; bütün ölçüler mm.
    # solid = [face, ...], face = [dış döngü, iç döngüler...], döngü = [[x,y,z], ...]
    module WallCore
      THICKNESS=(50.0..400.0)
      MIN_LENGTH=300.0
      MIN_HEIGHT=600.0
      STEP=30.0
      BOARD=12.5
      class Unsupported < StandardError; end

      def self.newell(loop)
        n=[0.0,0.0,0.0]
        loop.each_with_index do |a,i|
          b=loop[(i+1)%loop.length]
          n[0]+=(a[1]-b[1])*(a[2]+b[2]);n[1]+=(a[2]-b[2])*(a[0]+b[0]);n[2]+=(a[0]-b[0])*(a[1]+b[1])
        end
        len=Math.sqrt(n.sum { |v| v*v })
        len<1e-6 ? nil : n.map { |v| v/len }
      end
      # Çift-tek kuralı: iç döngüler kendiliğinden boşluk sayılır.
      def self.inside?(x,y,loops)
        hit=false
        loops.each do |poly|
          j=poly.length-1
          poly.each_with_index do |a,i|
            b=poly[j]
            hit=!hit if (a[1]>y)!=(b[1]>y) && x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0]
            j=i
          end
        end
        hit
      end
      def self.uniq_sorted(values,tol)
        values.sort.each_with_object([]) { |v,out| out << v if out.empty? || v-out.last>tol }
      end

      class Solid
        attr_reader :vertical,:flat,:base,:points
        def initialize(faces)
          @vertical=[];@flat=[]
          faces.each do |loops|
            n=WallCore.newell(loops.first) or next
            if n[2].abs<0.02
              h=Math.hypot(n[0],n[1]);n=[n[0]/h,n[1]/h]
              n=n.map(&:-@) if n[0]< -1e-6 || (n[0].abs<=1e-6 && n[1]<0)
              t=[-n[1],n[0]]
              @vertical << {n:n,t:t,d:n[0]*loops[0][0][0]+n[1]*loops[0][0][1],
                loops:loops.map { |l| l.map { |p| [p[0]*t[0]+p[1]*t[1],p[2]] } }}
            else
              p=loops[0][0]
              @flat << {n:n,k:n[0]*p[0]+n[1]*p[1]+n[2]*p[2],loops:loops}
            end
          end
          @points=faces.flatten(2)
          @base=@points.map { |p| p[2] }.min
        end
        def z_on(face,x,y)
          (face[:k]-face[:n][0]*x-face[:n][1]*y)/face[:n][2]
        end
        # Plan noktasından geçen düşey doğrunun katı içindeki aralıkları.
        def material(x,y)
          hits=@flat.select { |f| WallCore.inside?(x,y,f[:loops]) }.map { |f| [z_on(f,x,y),f] }.sort_by(&:first)
          hits=hits.each_with_object([]) { |h,out| out << h if out.empty? || h[0]-out.last[0]>0.5 }
          # Altı açık çizilmiş duvarlarda taban yüzü yoktur; grup tabanı kabul edilir.
          hits.unshift([@base,nil]) if hits.length.odd? && hits.first[0]-@base>5
          return nil if hits.length.odd?
          hits.each_slice(2).to_a
        end
        # Yatay ışının bir yöndeki ilk düşey yüze uzaklığı.
        def distance(x,y,z,dir)
          best=nil
          @vertical.each do |f|
            c=f[:n][0]*dir[0]+f[:n][1]*dir[1]
            next if c.abs<1e-6
            s=(f[:d]-f[:n][0]*x-f[:n][1]*y)/c
            next if s<0.01 || (best && s>=best)
            u=(x+dir[0]*s)*f[:t][0]+(y+dir[1]*s)*f[:t][1]
            best=s if WallCore.inside?(u,z,f[:loops])
          end
          best
        end
      end

      def self.directions(solid)
        solid.vertical.each_with_object([]) do |f,out|
          found=out.find { |d| (d[:n][0]*f[:n][0]+d[:n][1]*f[:n][1]).abs>0.999995 }
          if found
            sign=found[:n][0]*f[:n][0]+found[:n][1]*f[:n][1]>0 ? 1 : -1
            found[:offsets] << sign*f[:d]
          else
            out << {n:f[:n],offsets:[f[:d]]}
          end
        end
      end

      def self.breakpoints(solid,n,u,offsets,lo,hi)
        us=solid.points.select { |p| d=p[0]*n[0]+p[1]*n[1]; d>lo-1 && d<hi+1 }.map { |p| p[0]*u[0]+p[1]*u[1] }
        solid.flat.each do |f|
          f[:loops].each do |loop|
            loop.each_with_index do |a,i|
              b=loop[(i+1)%loop.length]
              da=a[0]*n[0]+a[1]*n[1];db=b[0]*n[0]+b[1]*n[1]
              offsets.each do |o|
                next if (da-o)*(db-o)>=0
                r=(o-da)/(db-da)
                us << (a[0]+(b[0]-a[0])*r)*u[0]+(a[1]+(b[1]-a[1])*r)*u[1]
              end
            end
          end
        end
        uniq_sorted(us,1.0)
      end

      def self.columns(solid,n,u,mid,thickness,web)
        half=[web/2.0,thickness/2.0-1].min
        offsets=[mid,mid-half,mid+half]
        us=breakpoints(solid,n,u,offsets,mid-thickness/2,mid+thickness/2)
        us.each_cons(2).map do |a,b|
          m=(a+b)/2;x=u[0]*m+n[0]*mid;y=u[1]*m+n[1]*mid
          mat=solid.material(x,y)
          col={a:a,b:b,state: :empty}
          next col if mat.nil? || mat.empty?
          own=mat.any? do |lo,hi|
            z=(lo[0]+hi[0])/2
            [n,n.map(&:-@)].all? { |dir| d=solid.distance(x,y,z,dir); d && (d-thickness/2).abs<1.0 }
          end
          col[:state]=own ? :own : :junction
          col[:material]=mat.map { |lo,hi| [lo[0],hi[0]] }
          col[:tilted]=mat[0...-1].map(&:last).concat(mat.drop(1).map(&:first)).concat(mat.first(1).map(&:first)).any? do |z,f|
            f && ((f[:n][0]*u[0]+f[:n][1]*u[1])/f[:n][2]).abs>0.01 && z
          end
          e=[0.2,(b-a)/4].min
          col[:top]=[a+e,b-e].map do |s|
            offsets.filter_map do |o|
              t=solid.material(u[0]*s+n[0]*o,u[1]*s+n[1]*o)
              t.last.last[0] if t && !t.empty?
            end.min || mat.last.last[0]
          end
          col
        end
      end

      def self.runs(columns)
        groups=columns.chunk_while do |a,b|
          a[:state]!=:empty && b[:state]!=:empty && (a[:top][1]-b[:top][0]).abs<STEP
        end
        groups.flat_map do |g|
          next [] if g.first[:state]==:empty
          # Uçtaki birleşim bölgeleri dik duvara aittir; ortadakilerden duvar kesintisiz geçer.
          parts=[[]]
          g.chunk { |c| c[:state] }.each do |state,cs|
            parts << [] if state==:junction && cs.last[:b]-cs.first[:a]>THICKNESS.end*1.2
            parts.last.concat(cs) unless state==:junction && parts.last.empty?
          end
          parts.map { |p| p.pop while p.any? && p.last[:state]==:junction; p }.reject(&:empty?)
        end
      end

      def self.openings(cols,base)
        list=[]
        cols.each do |c|
          mat=c[:material];gaps=[]
          gaps << [base,mat.first[0]] if mat.first[0]-base>5
          mat.each_cons(2) { |p,q| gaps << [p[1],q[0]] if q[0]-p[1]>5 }
          raise Unsupported,'Eğik veya kemerli açıklık var; dikdörtgen açıklık gerekir.' if gaps.any? && c[:tilted]
          gaps.each do |lo,hi|
            same=list.find { |o| (o[:b]-c[:a]).abs<1.5 && (o[:lo]-lo).abs<2 && (o[:hi]-hi).abs<2 }
            if same
              same[:b]=c[:b]
            else
              raise Unsupported,'Bitişik, farklı yükseklikte açıklıklar var; aralarında dikme payı bırakın.' if list.any? { |o| (o[:b]-c[:a]).abs<1.5 && lo<o[:hi] && hi>o[:lo] }
              list << {a:c[:a],b:c[:b],lo:lo,hi:hi}
            end
          end
        end
        list.partition { |o| o[:b]-o[:a]>=150 && o[:hi]-o[:lo]>=150 }
      end

      def self.simplify(points,tol)
        return points if points.length<3
        a,b=points.first,points.last
        far,dist=points[1...-1].each_with_index.map do |p,i|
          [i+1,(p[1]-(a[1]+(b[1]-a[1])*(p[0]-a[0])/(b[0]-a[0]))).abs]
        end.max_by(&:last)
        return [a,b] if dist<=tol
        simplify(points[0..far],tol)[0...-1]+simplify(points[far..],tol)
      end
      def self.height_at(profile,x)
        a,b=profile.each_cons(2).find { |_,q| x<=q[0] } || profile.last(2)
        a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0])
      end
      def self.top_profile(cols)
        raw=cols.flat_map { |c| [[c[:a],c[:top][0]],[c[:b],c[:top][1]]] }
        raw=raw.each_with_object([]) do |p,out|
          if out.any? && p[0]-out.last[0]<0.5
            out.last[1]=[out.last[1],p[1]].min
          else
            out << p.dup
          end
        end
        line=simplify(raw,6.0)
        # Karkas duvarın üst yüzeyini hiçbir noktada aşmasın.
        over=raw.map { |x,z| height_at(line,x)-z }.max
        line.map { |x,z| [x,z-[over,0].max] }
      end

      def self.walls_of(solid,web)
        found=[]
        directions(solid).each do |dir|
          n=dir[:n];u=[n[1],-n[0]]
          uniq_sorted(dir[:offsets],0.5).combination(2).each do |lo,hi|
            thickness=hi-lo
            next unless THICKNESS.cover?(thickness)
            mid=(lo+hi)/2
            runs(columns(solid,n,u,mid,thickness,web)).each do |cols|
              a=cols.first[:a];b=cols.last[:b]
              base=cols.map { |c| c[:material].first[0] }.min
              top=cols.flat_map { |c| c[:top] }.max
              next if b-a<[MIN_LENGTH,thickness*1.5].max || top-base<MIN_HEIGHT
              wall={n:n,u:u,mid:mid,thickness:thickness,a:a,b:b,base:base,top:top,profile:top_profile(cols),warnings:[]}
              begin
                wall[:openings],small=openings(cols,base)
                wall[:warnings] << "#{small.length} küçük boşluk (150 mm altı) dikkate alınmadı." if small.any?
              rescue Unsupported=>e
                wall[:openings]=[];wall[:error]=e.message
              end
              found << wall
            end
          end
        end
        found
      end

      def self.point(w,s,offset=0)
        [w[:u][0]*s+w[:n][0]*(w[:mid]+offset),w[:u][1]*s+w[:n][1]*(w[:mid]+offset)]
      end
      # Dik gelen duvar w ucuna değiyorsa: kesişim konumu ve karşı duvarda köşe mi T mi olduğu.
      def self.meeting(w,e,o)
        return if (w[:n][0]*o[:n][0]+w[:n][1]*o[:n][1]).abs>0.02
        return if [w[:base],o[:base]].max>=[w[:top],o[:top]].min-100
        p=point(w,e)
        dist=p[0]*o[:n][0]+p[1]*o[:n][1]-o[:mid]
        return if dist.abs>o[:thickness]/2+5
        s=p[0]*o[:u][0]+p[1]*o[:u][1]
        reach=w[:thickness]/2+5
        return if s<o[:a]-reach || s>o[:b]+reach
        along=(o[:mid]-w[:mid]*(w[:n][0]*o[:n][0]+w[:n][1]*o[:n][1]))/(w[:u][0]*o[:n][0]+w[:u][1]*o[:n][1])
        corner=[(s-o[:a]).abs,(s-o[:b]).abs].min<=reach
        {wall:o,at:along,other_at:s,corner:corner}
      end

      # Uçları karkas eksenlerine göre bitirir: köşede uzun duvar geçer, kısa duvar ona dayanır.
      def self.join(walls,web)
        walls.each { |w| w[:junctions]=[];w[:backing]=[] }
        ends=walls.each_with_index.map do |w,i|
          [[w[:a],-1],[w[:b],1]].map do |e,sign|
            hit=walls.each_with_index.filter_map { |o,j| i==j ? nil : meeting(w,e,o)&.merge(index:j) }.min_by { |h| (h[:at]-e).abs }
            unless hit
              inset=[(w[:thickness]-web)/2,0].max
              next [e-sign*inset,'serbest']
            end
            o=hit[:wall]
            through=hit[:corner] && ([w[:b]-w[:a],-i] <=> [o[:b]-o[:a],-hit[:index]])>0
            # İç levha dik duvarın yüzünde (ya da onun levhasında) başlar; kenarın arkasında dikme ister.
            edge=lambda { |q| [q[:thickness]/2.0,web/2.0+BOARD].max }
            w[:backing] << {x:hit[:at]-sign*edge.call(o),side:-sign}
            unless hit[:corner]
              o[:junctions] << hit[:other_at]
              [-1,1].each { |side| o[:backing] << {x:hit[:other_at]+side*edge.call(w),side:side} }
            end
            [hit[:at]+sign*(through ? 1 : -1)*web/2.0,hit[:corner] ? (through ? 'köşe-geçer' : 'köşe-dayanır') : 'T-dayanır']
          end
        end
        walls.each_with_index { |w,i| w[:start],w[:finish]=ends[i].map(&:first);w[:ends]=ends[i].map(&:last) }
      end

      # solids -> yerleştirmeye hazır duvar tarifleri
      def self.extract(solids,web)
        walls=solids.each_with_index.flat_map do |faces,i|
          walls_of(Solid.new(faces),web.to_f).each { |w| w[:solid]=i }
        end
        join(walls,web.to_f)
        walls.sort_by { |w| [w[:solid],w[:n][0].abs>0.7 ? 1 : 0,w[:mid],w[:a]] }.map do |w|
          s=w[:start];length=w[:finish]-s
          xs=[s,*w[:profile][1...-1].map(&:first).select { |x| x>s+1 && x<w[:finish]-1 },w[:finish]]
          x,y=point(w,s,-web/2.0)
          w[:warnings] << "C gövde (#{web.round} mm) duvar kalınlığından (#{w[:thickness].round} mm) büyük." if web>w[:thickness]+0.5
          {solid:w[:solid],width:length,thickness:w[:thickness],ends:w[:ends],
            profile:xs.map { |v| [v-s,height_at(w[:profile],v)-w[:base]] },
            openings:w[:openings].map { |o| {x:o[:a]-s,z:o[:lo]-w[:base],width:o[:b]-o[:a],height:o[:hi]-o[:lo]} }.sort_by { |o| [o[:x],o[:z]] },
            junctions:w[:junctions].map { |v| v-s }.sort,
            backing:w[:backing].map { |b| {x:b[:x]-s,side:b[:side]} }.sort_by { |b| [b[:x],b[:side]] },
            origin:[x,y,w[:base]],x:[w[:u][0],w[:u][1],0.0],y:[w[:n][0],w[:n][1],0.0],z:[0.0,0.0,1.0],
            warnings:w[:warnings],error:w[:error]}
        end
      end
    end
  end
end
