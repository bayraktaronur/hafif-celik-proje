# encoding: UTF-8
require_relative 'wall_core'
module Prefabrikten
  module Karkas
    # Çatı ve döşeme gruplarından üst yüzleri bulur; L/T biçimli sınırı dikdörtgen panellere ayırır.
    module SlabCore
      MIN_SIDE=200.0
      BOX_SIDE=89.0   # bundan dar çıkıntıya iki C kanadı sığmaz
      Unsupported=WallCore::Unsupported
      def self.dot(a,b) a[0]*b[0]+a[1]*b[1]+a[2]*b[2] end
      def self.cross(a,b) [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]] end
      def self.unit(a) l=Math.sqrt(dot(a,a)); a.map { |v| v/l } end

      def self.planes(faces)
        faces.filter_map do |loops|
          n=WallCore.newell(loops.first)
          next if n.nil? || n[2].abs<0.5
          n=n.map(&:-@) if n[2]<0
          {n:n,k:dot(n,loops[0][0]),loops:loops}
        end.each_with_object([]) do |f,out|
          same=out.find { |p| dot(p[:n],f[:n])>0.999995 && (p[:k]-f[:k]).abs<0.5 }
          same ? same[:faces] << f[:loops] : out << {n:f[:n],k:f[:k],faces:[f[:loops]]}
        end
      end
      def self.frame_axes(plane,kind)
        n=plane[:n];edges=plane[:faces].flat_map { |ls| l=ls.first; l.each_with_index.map { |a,i| b=l[(i+1)%l.length]; [b[0]-a[0],b[1]-a[1],b[2]-a[2]] } }
        e=unit(edges.max_by { |v| dot(v,v) });g=unit(cross(n,e))
        slope=Math.hypot(n[0],n[1])
        z=if kind=='roof' && slope>0.01
          down=[n[0],n[1],0.0]
          [e,g].max_by { |v| dot(v,down).abs }
        else
          pts=plane[:faces].flatten(2)
          span=lambda { |v| pts.map { |p| dot(p,v) }.minmax.reverse.reduce(:-) }
          [e,g].min_by { |v| span.call(v) }
        end
        z=z.map(&:-@) if z.map { |v| v.round(6) }.find { |v| v!=0 }.to_f<0
        z
      end
      # Örtülen alandan büyükten küçüğe dikdörtgen paneller.
      def self.rectangles(loops_by_face)
        pts=loops_by_face.flatten(2)
        loops_by_face.flatten(1).each do |l|
          l.each_with_index do |a,i|
            b=l[(i+1)%l.length]
            raise Unsupported,'Eğik kenarlı sınır var; panel kenarları birbirine dik olmalı.' if (a[0]-b[0]).abs>1 && (a[1]-b[1]).abs>1
          end
        end
        xs=WallCore.uniq_sorted(pts.map(&:first),1.0);ys=WallCore.uniq_sorted(pts.map(&:last),1.0)
        nx=xs.length-1;ny=ys.length-1
        raise Unsupported,'Panel sınırı çok karmaşık.' if nx*ny>2500
        free={}
        nx.times { |i| ny.times { |j| x=(xs[i]+xs[i+1])/2;y=(ys[j]+ys[j+1])/2; free[[i,j]]=true if loops_by_face.any? { |ls| WallCore.inside?(x,y,ls) } } }
        hole=(0...nx).to_a.product((0...ny).to_a).reject { |c| free[c] }
        reach=hole.select { |i,j| i==0 || j==0 || i==nx-1 || j==ny-1 };left=hole-reach
        until reach.empty?
          i,j=reach.pop
          [[i-1,j],[i+1,j],[i,j-1],[i,j+1]].each { |c| reach << c if left.delete(c) }
        end
        raise Unsupported,'Çatı/döşeme içindeki boşluk ayrı mühendislik detayı gerektirir.' unless left.empty?
        out=[]
        until free.empty?
          best=nil
          free.each_key do |i,j|
            limit=ny
            (i...nx).each do |i2|
              break unless free[[i2,j]]
              j2=j;j2+=1 while j2+1<limit && free[[i2,j2+1]]
              limit=j2+1
              area=(xs[i2+1]-xs[i])*(ys[j2+1]-ys[j])
              best=[area,i,j,i2,j2] if best.nil? || area>best[0]
            end
          end
          _,i,j,i2,j2=best
          (i..i2).each { |a| (j..j2).each { |b| free.delete([a,b]) } }
          out << [xs[i],ys[j],xs[i2+1],ys[j2+1]]
        end
        out
      end

      # Sınırın dış kenarlarını içeri alır. inset: ->(kenar ortası, yönü, dışa bakan yön, boyu) mm döner; iki yüzün ortak kenarı yerinde kalır.
      def self.inset_loops(loops_by_face,world,x,z,inset)
        loops_by_face.map do |ls|
          l=ls.first
          l=l.each_index.reject { |i| a,b,c=l[i-1],l[i],l[(i+1)%l.length];(0..1).any? { |k| (a[k]-b[k]).abs<0.5 && (b[k]-c[k]).abs<0.5 } }.map { |i| l[i] }
          moved=l.each_index.map do |i|
            a,b=l[i],l[(i+1)%l.length];len=Math.hypot(b[0]-a[0],b[1]-a[1]);flat=(a[1]-b[1]).abs<(a[0]-b[0]).abs
            mid=[(a[0]+b[0])/2.0,(a[1]+b[1])/2.0];out=flat ? [0.0,1.0] : [1.0,0.0]
            free=[1,-1].select { |s| loops_by_face.none? { |q| WallCore.inside?(mid[0]+out[0]*s,mid[1]+out[1]*s,q) } }
            next [flat,flat ? a[1] : a[0]] unless free.length==1
            s=free.first;n=(0..2).map { |k| s*(x[k]*out[0]+z[k]*out[1]) };along=(0..2).map { |k| flat ? x[k] : z[k] }
            [flat,(flat ? a[1] : a[0])-s*inset.call(world.call(mid),along,n,len)]
          end
          corners=l.each_index.map { |i| p,q=moved[i-1],moved[i]; [(p[0] ? q : p)[1],(p[0] ? p : q)[1]] }
          [corners,*ls.drop(1)]
        end
      end

      def self.extract(solids,web,kind,flip=false,inset=nil)
        solids.each_with_index.flat_map do |faces,index|
          all=planes(faces)
          tops=all.filter_map do |p|
            pair=all.select { |q| !q.equal?(p) && dot(p[:n],q[:n])>0.9999 && (40.0..500.0).cover?((p[:k]-q[:k]).abs) }
            next if pair.any? { |q| q[:k]>p[:k] }
            under=pair.min_by { |q| p[:k]-q[:k] }
            p.merge(thickness:under && p[:k]-under[:k],under:under)
          end
          tops=tops.reject { |p| p[:thickness].nil? } if tops.any? { |p| p[:thickness] }
          tops.flat_map do |p|
            z=frame_axes(p,kind);pitched=kind=='roof' && Math.hypot(p[:n][0],p[:n][1])>0.01
            y=p[:n].map(&:-@);x=cross(y,z)
            begin
              flat=p[:faces].map { |ls| ls.map { |l| l.map { |v| [dot(v,x),dot(v,z)] } } }
              rects=rectangles(flat)
              rects=rectangles(inset_loops(flat,lambda { |q| (0..2).map { |i| x[i]*q[0]+z[i]*q[1]+p[:n][i]*p[:k] } },x,z,inset)) if inset
            rescue Unsupported=>e
              next [{solid:index,width:0.0,height:0.0,thickness:p[:thickness],warnings:[],error:e.message}]
            end
            # Kenarları düşey kesilmiş eğimli plakta alt yüz kayıktır; karkas iki yüzün ortak alanında kalır.
            if p[:under]
              low=p[:under][:faces].flatten(2).map { |v| [dot(v,x),dot(v,z)] }
              (lx0,lx1),(lz0,lz1)=low.map(&:first).minmax,low.map(&:last).minmax
              rects=rects.map { |a,b,c,d| [[a,lx0].max,[b,lz0].max,[c,lx1].min,[d,lz1].min] }
            end
            small,rects=rects.partition { |a,b,c,d| [c-a,d-b].min<MIN_SIDE }
            boxes,small=small.partition { |a,b,c,d| [c-a,d-b].min>=BOX_SIDE }
            depth=p[:thickness] ? (p[:thickness]-web)/2.0 : 0.0
            notes=[]
            notes << "#{small.length} küçük çıkıntı (#{small.map { |a,b,c,d| "#{(c-a).round}×#{(d-b).round}" }.join(', ')} mm) karkasa katılmadı." if small.any?
            notes << 'Sınır birden çok dikdörtgen panele ayrıldı.' if rects.length>1
            notes << "C gövde (#{web.round} mm) panel kalınlığından (#{p[:thickness].round} mm) büyük." if p[:thickness] && web>p[:thickness]+0.5
            (rects+boxes).map do |a,b,c,d|
              box=boxes.include?([a,b,c,d])
              # Düz döşemede her parçanın kirişi kendi kısa yönüne gider; eğimli çatıda mertek eğim yönündedir.
              turn=box ? c-a<d-b-1 : (!pitched && c-a<d-b-1)^flip
              back=x.map { |v| v.round(6) }.find { |v| v!=0 }.to_f<0
              px,pz,w,h,at=if turn
                back ? [z,x.map(&:-@),d-b,c-a,[c,b]] : [z.map(&:-@),x,d-b,c-a,[a,d]]
              else
                [x,z,c-a,d-b,[a,b]]
              end
              origin=(0..2).map { |i| x[i]*at[0]+z[i]*at[1]+p[:n][i]*(p[:k]-depth) }
              {solid:index,width:w,height:h,thickness:p[:thickness],profile:[[0.0,h],[w,h]],
                openings:[],junctions:[],backing:[],origin:origin,x:px,y:y,z:pz,box:box,error:nil,
                warnings:box ? ["#{w.round}×#{h.round} mm çıkıntı ayrı kutu olarak çizildi; ana panele vidalanır."] : notes.dup}
            end
          end
        end
      end
    end
  end
end
