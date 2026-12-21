# Plan Studio · İki ve üç katlı prefabrik proje düzeni

22 Aralık 2026 · DEV-KAT-PLAN-285 · 5.9.285 için araştırma ve uygulama önerisi

**Öneri** — Tek proje dosyasında katlar aynı aksları paylaşır. Her kat kendi duvarlarını, panel sistemini ve açıklıklarını taşır. İki komşu katın arasındaki şase, kaplama ve boşluklar ayrı bir montaj oluşturur. Tek katlı çizim mevcut haliyle açılır. Kullanıcı “Kat ekle” dediğinde yeni düzen devreye girer.

## Kullanıcı ne görür?

| Çalışma | Seçim sırası | Ara kat montajı |
|---|---|---|
| İki kat | Zemin → Ara kat 1 → 1. kat | Zemin ile 1. kat arasında bir takım |
| Üç kat | Zemin → Ara kat 1 → 1. kat → Ara kat 2 → 2. kat | Birbirinden bağımsız iki takım |

Sol tarafta kat listesi ve göz simgeleri, üstte aktif katın araçları bulunur. Zemin betonu zemine bağlı kalır. Her katın tavanı, omega planı ve varsa kendi sundurması açılır. Ana çatının hangi katta olduğu açıkça gösterilir. Katlara ayrılmış 3D, kesit, metraj ve çıktı aynı dosyaya bakar.

1. **Kat ekle** ile boş plan, yalnız akslar, dış duvarlar veya seçili öğeler aktarılır. Kopyalar yeni kimlik alır. Bağlı açıklıklar ilgili duvarla taşınır. Yeni panel tipi, duvar kalınlığı, yükseklik ve doğrama seçimleri gözden geçirilir.
2. **Alt katı göster** ile kilitli, soluk bir altlık açılır. Aks, direk ve duvar yüzüne ayrı yakalama sunulur. Üst katta düzenleme alt katı değiştirmez.
3. **Ara katı düzenle** ekranında alt taşıma hatları, üst kat izi ve seçilen döşeme çevresi birlikte görünür. Balkon, dışa taşan bölüm, sundurma ve merdiven boşluğu açıkça işaretlenir. İki katın kesişimi her durumda gerçek döşemeyi vermez.
4. **Katları ayır** görünümünde parça seçimi ilgili katı, kesiti ve liste satırını öne getirir. Pano ekleri, H, üçlü ve dörtlü birleşimler, çektirme U ve köşe direkleri korunur. Görünürlük ayarı sevk miktarını değiştirmez.
5. **Üretim kontrolü** ile sorunlu konuma gidilir. Program açığın hangi montaja ait olduğunu, ölçü kaynağını ve neden kontrol gerektiğini gösterir. Kullanıcı yalnız ilgili kalemin onayını bekletebilir.

## Üç uygulamadan alınan fikirler

| İncelenen özellik | Plan Studio'daki karşılığı |
|---|---|
| Revit’te [duvarın alt ve üst kot bağı](https://help.autodesk.com/cloudhelp/2026/ENU/Revit-ArchDesign/files/GUID-D69E6B7D-8D8D-40E4-A6D4-7CAF1A927894.htm) ve [başka katı altlık olarak görme](https://help.autodesk.com/cloudhelp/2026/ENU/Revit-DocumentPresent/files/GUID-77184183-E245-4F3B-8486-617E9A9FB296.htm) | Kat kotuna bağlı duvarlar ile sabit boylu imalat panolarını ayır. Kot değişiminde sabit pano kesimini değiştirmeden önce uyuşmazlığı işaretle. |
| [Rayon Academy](https://academy.rayon.design/video/how-to-model-in-3d-with-levels-sections-elevations-in-rayon) kat görünüşünü, kesiti ve 3D’yi aynı modele bağlar. Eğitimde 3D çalışma alanı beta olarak tanıtılıyor. | Bir değişiklik tüm görünümlere yansısın. Pafta notları, ölçüler ve elektrik işaretleri imalat parçasına dönüşmesin. |
| [Archicad’de katlar arası öğe türü seçimi](https://help.graphisoft.com/START/26/INT/_AC26_Help/140_UserInterfaceDialogBoxes/140_UserInterfaceDialogBoxes-34.htm) | Örneğin dış duvarları al, iç bölmeleri ve alt sundurmayı kopyalama. Silme ve yeniden sıralamada etkilenen montajları önce göster. |

## Mevcut programda dayanaklar

- [Tek katlı çalışma](../taslaklar/odak-atolyesi/single-storey.js) ile [ara kat denemesi](../taslaklar/odak-atolyesi/app.js) ayrı. İkinci çalışma örnek zemin planını iki seviyede kullanıyor. [3D önizleme](../taslaklar/odak-atolyesi/model-view.js) örnek yüzeylere ve sabit kat kimliklerine bağlı. Gerçek kat verisiyle çalışması ve kayıt zincirine girmesi gerekiyor.
- [Şase yerleşimi](../taslaklar/odak-atolyesi/frame-model.js) duvar ile oda izlerini dikdörtgenlere ayırıyor. Geçerli birim genişliğiyle soldan tekrar bölmek, kademeli parça ve yarım modül konumunu korumuyor. Dikdörtgen denemesinde en sonda, girintili denemede ortada geçersiz dar şerit oluştu. Sonuçlar yerel karşılaştırmada saklandı.
- [Önceki şase incelemesi](2026-10-25-arakat-sasesi-inceleme.md), [alternatifler](2026-10-25-arakat-alternatif-inceleme.md), [katmanlar](../taslaklar/odak-atolyesi/floor-layers.js) ve [ilk taslak](2026-10-25-taslak-arakat.md) başlangıç kaynağı. Örnek profildeki değerler ve önizleme kaplamaları yeni bir işin onaylı kesit ölçüsü sayılamaz.

## Uygulama sırası ve kabul kontrolleri

**1 · Dosya ve kat yönetimi.** Sürüm bilgili proje, ortak başlangıç ve eksen yönü, sıralı kat kimlikleri, her kata ait plan ve görünüm kaydı. Eski tek kat dosyasını değiştirmeden aç, yeni biçimde ayrı kaydet. Çizim, geri al, yedek, JSON, PDF ve Excel turunda kat kimlikleri sabit kalsın. Eski örneklerde tek kat metrajı ve bağlantı konumları değişmesin.

**2 · Kot ve birleşim.** Ara kat, alt ve üst kat kimliklerini taşır. Başlangıç kotundan alt panel üstüne, şase oturumuna ve üst panel başlangıcına kadar onaylı kesit izlenir. Sadece iki referans düzlemi arasındaki gerçek kalınlıklar eklenir. Şase içinde kalan yalıtım ve alttan tavan tekrar yüksekliğe eklenmez. Kot değişiminde üst katlar, açıklıklar ve bağlı çatılar birlikte kontrol edilir. Kat eklemede mevcut çatı için taşı, bulunduğu katta bırak veya yeniden çiz seçenekleri sunulur.

**3 · Şase ve boşluk.** Önce yerleşim aksları ile tam, yarım, kısa, kademeli ve yönlü tipleri eşleştir. Yerleşim aralığı, ölçü yazısı ve teyitli kesim ölçüsü ayrı saklanır. Boşluğu ilgili montajdan bir kez düş. Aynalı parçalar, bantlar, birleşimler ve direk boşlukları çizimle eşleştirilsin. Kalan küçük şerit otomatik özel ürün olmasın. Merdiven alt ve üst katı, döşeme boşluğu ise kestiği montajı işaret etsin. Çakışma, belirsiz oturum, açık kalan bölge ve çift sayım ayrı uyarı olsun.

**4 · İmalat ve yükleme.** Her fiziksel parça tek kimlikle bir kata, ara kata veya ortak gruba yazılır. Birden fazla katta görünen dikme için süreklilik ve ek bilgisi doğrulanır. H, kulak, dübel ve omega kararları ilgili kotun gerçek mesnet ve makas konumlarıyla sınanır. Çatı altında öğrenilen kuralı ara kata otomatik uygulama. Katların, montajların ve ortak parçaların toplamına açıkça seçilen yedekleri bir kez ekle. Kesim/fire paylaşımını, malzeme ve teslim grubu uyumluysa ayrıca hesapla. Excel yalnız bina toplamı veriyorsa kat dağılımını tahmin etme.

**5 · Sınama.** İki katlı referansta iki ayrı plan, bağımsız sundurma ve çatı, aradaki özel şaseler, görünürlükten bağımsız adetler ve kesit eşleşmesi kontrol edilir. Ardından üçüncü kat için yapay bir örnekte iki farklı ara kat, tek bir katı kesen boşluk, kat silme ve çatı taşıma denenir. Gerçek üç katlı çizim ve imalat listesiyle doğrulama açık kalır. Bu kontroller geometrik ve miktarsal tutarlılık içindir. Taşıyıcı yeterliliği hakkında onay vermez.

## Kaynak ve devir

İki katlı referansın DWG ve revize Excel dosyaları, kaynak yolları, SHA-256 değerleri ve deney sonuçları yerel KAT-REF-01 kaydında tutuluyor. Ortak sürüm yalnız anonim yöntem ve görevleri taşır. İkinci bilgisayarda kaynak erişimi doğrulanmadı. Sonraki işe başlarken net şase ölçülerini, girinti işlevlerini, gerçek kat kesitini ve katlar arası direklerin sürekliliğini teyit et. Ardından iki katlı pilotta uygulama önerisini sına.
