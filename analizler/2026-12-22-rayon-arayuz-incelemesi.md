# Plan Studio • Çizim ekranı incelemesi

22 Aralık 2026 · Mevcut sürüm 5.9.294 · Tasarım önerisi

## Öneri

Çizim alanını büyütmek için üstte tek satır bırakın. Sol taraf hangi çizime baktığınızı, sağ taraf seçtiğiniz parçanın ne olduğunu ve alttaki araçlar ne yapabileceğinizi göstersin. Bir malzemeyi incelerken kat, seçili parça ve yakınlık korunmalı. Açık zemin ilk seçenek olsun. Mevcut koyu görünüm ve klasik düzene dönüş korunmalı.

Önceki düzen üç çalışma alanını ayırmıştı. Buna rağmen bir kat planında başlık, görünüm seçimi, araç grubu ve araç düğmeleri üst üste yer kaplıyor. İmalat listesini tam ekranda açmak, çizimdeki yerle liste arasındaki ilişkiyi görmeyi zorlaştırıyor. Ölçü ve uyarılar bazı durumlarda aynı alanı paylaşıyor. Hedef, sık kullanılan işleri tek bakışta izlemeyi kolaylaştırmak.

## Beş programdan alınabilecek kararlar

| Program ve incelenen kaynak | Gözlem | Plan Studio için kullanım |
| --- | --- | --- |
| [Rayon editörü](https://docs.rayon.design/introduction/rayons-basics/creating-a-new-project) ve [tasarım gerekçeleri](https://www.rayon.design/blog/rayon-v2) | Solda kaynaklar, sağda özellikler, altta araçlar. [Etkin komut satırı](https://academy.rayon.design/video/how-to-draw-lines-shapes-and-curves-in-rayon) uzunluk ve açı girişi sunuyor. | Üç bölge sabit kalsın. Duvar çizildiği sırada uzunluk, açı ve panel modülü tek satırda görünsün. |
| [Snaptrude](https://help.snaptrude.com/en/articles/17761284-the-snaptrude-interface-modes-panels-and-toolbars) | Kat, görünüm ve katmanlar solda. Sağ panel seçime göre değişiyor. Çoklu seçimde ortak olmayan özellikler belirtiliyor. | Kat değiştirirken görünümle birlikte seçimi koruyun. Farklı panel kalınlıkları seçilirse tek bir kalınlık göstermeyin. |
| [Shapr3D](https://support.shapr3d.com/hc/en-us/articles/7874465678236-Measure) | Ölçüler sabitlenebiliyor ve eksen farkları görülebiliyor. [Seçimle araç önerileri](https://support.shapr3d.com/hc/en-us/articles/7378907587484-Accessing-tools) değişiyor. | Yatay uzantı, eğimli boy ve kot farkını ayrı tutun. Sabit ölçülerin referansı değiştiğinde kullanıcıya bildirin. |
| [SketchUp for Web](https://help.sketchup.com/en/sketchup-web/sketchup-web-main-toolbar) | Araç çubuğunda arama ve klavye kısayolları bulunuyor. | Mevcut komut aramasını koruyun. Makas, omega, çektirme ve kasa gibi atölye adlarıyla arama ekleyin. |
| [Revit](https://help.autodesk.com/view/RVT/2026/ENU/?guid=GUID-73090B70-8A13-4E12-909C-F25D724D5BA7) | Çizelge model özelliklerinden geliyor ve modelle birlikte güncelleniyor. | Modelle yükleme listesi arasında iki yönlü seçim kurun. Birleşim sayısı, stok hesabı ve sevk yedeğini ayrı gösterin. |

[Rayon'un pafta düzeni](https://academy.rayon.design/video/how-to-use-canvases-views-and-pages-in-rayon) ayrıca incelendi. Aynı modelden müşteri sunumu ve imalat paftası için farklı görünümler üretmek, iki ayrı geometriyi güncel tutma sorununu azaltabilir.

## Denenebilen yerel taslak

Yerel dosya `outputs/Plan-Studio-Acik-Atolye.html`. Deneme çizim verisini değiştirmez. Bir pencereyi seçin, Listede göster ile aynı tipin diğer konumlarını bulun. Plan düğmesiyle aynı pencereye dönün. Metal birleşimlerinden bir satırı açın. Yedek, planda fazladan bir nokta olarak gösterilmemeli. Yakınlaştırmayı ve iki nokta arasını ölçmeyi deneyin.

Kullanılan kayıtlar `outputs/122-m2/P532/P532.json` ve `work/p122/finalload.json`. Kaynak kod incelemesi `taslaklar/odak-atolyesi/desk.js`, `desk.css`, `desk-measure.js` ve `desk-review.js`. Yerel taslak, veri ve ekran görüntüleri ortak depoya eklenmedi.

- Taslak SHA-256 `BA8873AD90160B9BB58EE4508A6B5A574D132352130C71911D508A479C2E6698`
- Plan SHA-256 `DC42933C642444BBF4846C31974442751940E30A26F8C6A03D6EF30EFBF8FF72`
- Malzeme kaydı SHA-256 `A3B95F35F4B416996E280DA7E840E463B4A93C6CB9FCAF253A282784D929F090`

## Sınırlar ve devreye alma

İnceleme yayımlanan ürün belgeleri ve kendi yazılımımızdaki denemelerle sınırlı. İnsan tasarımcı görüşü veya kullanıcı araştırması yapılmadı. Taslakta 2D seçim, görünüm, ölçü ve belirli malzeme satırları örneklendi. Bütün imalat hesapları yeniden çalıştırılmıyor. 3D, mevcut programda açılır. Yeni görünüm üretime aktarılmadı.

İlk uygulamada kullanıcı aynı planı eski ve önerilen düzende açarak şu işleri deneyebilir. Bir pencereyi bulup adedini kontrol etmek, bir çektirme yerini yedekten ayırmak, iki aks arasını ölçmek ve bir önceki seçime dönmek. Her iki düzende süre, yanlış seçim ve kaybolan yakınlık kaydedilmeli. Uygulama öncesinde eski projelerdeki nokta, duvar, açıklık ve yükleme kayıtları kontrol edilmeli.
