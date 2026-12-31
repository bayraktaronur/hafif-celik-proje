# Güncel sürüm: 0.8.0

Ana kutuya dönüş ve tek düğmeyle güncelleme için [0.8.0](RELEASE-0.8.0.md), küçük döşeme çıkıntıları, çizimden güncelleme ve şase hizası için [0.7.5](RELEASE-0.7.5.md), "elle değiştirilmiş" uyarısının düzeltmesi için [0.7.4](RELEASE-0.7.4.md), yeniden çizim, köşe dikmeleri ve döşeme yönü için [0.7.3](RELEASE-0.7.3.md), döşeme aksı için [0.7.2](RELEASE-0.7.2.md), zikzak kapı/pencere başlığı için [0.7.1](RELEASE-0.7.1.md), kaplamaya göre aks ve çelik kilosu için [0.7.0 sürüm notunu](RELEASE-0.7.0.md) okuyun. Dört duvarlı oda grupları, eğimli duvarlar, duvar içine yerleşim ve kesim listesi için [0.6.0](RELEASE-0.6.0.md), çapraz kuralı için [0.6.1](RELEASE-0.6.1.md) ve [0.6.2 sürüm notunu](RELEASE-0.6.2.md) okuyun. Aşağısı eski sürümlerin kaydıdır.

# SketchUp özel karkas eklentisi — başlangıç kuralları

12 Ekim 2026 kullanıcı onayı. Bu klasör henüz kurulabilir eklenti veya MCP sunucusu değildir.

profile-rules.json dıştan dışa C kesitlerini ve prototip geçme hesabını tutar. İçeri giren ve dışta kalan nominal kesit aynıdır; geçme uç kesme/ezmesiyle sağlanır.

Toplam deneme boşluğu 0,5 mm. Her yanda net daralma dışta kalan profilin sac kalınlığı + 0,25 mm'dir. 90 mm kesitte sırasıyla 0,8 / 1 / 1,2 / 1,5 / 1,8 mm dış profil sacı için hedef uç genişlikleri 87,9 / 87,5 / 87,1 / 86,5 / 85,9 mm'dir. İçeri giren profil kalınlığıyla dış profil kalınlığı karıştırılmamalıdır.

Bu değer kalıp derinliği değildir. Büküm köşeleri, tolerans ve yaylanma hesaba katılmış değildir; numune geçme testi gereklidir. Ezme derinliği/boyu henüz bilinmiyor. Çizimdeki 15 mm ezme konumları kullanıcı tarafından ölçülü olarak doğrulanmadı.

90×45×12,5 mm kesitte dudak kesme başlangıcı uçtan 50 mm; açı geçici 45°. Kesme boyu/geometrisi henüz kesin değil. Diğer kesitlere bu uç detayı otomatik genellenmez.

Sonraki iş: mevcut SketchUp modellerinin bileşen yapısını salt okunur inceleyen araç, ardından tek panel prototipi; gerçek uç işlemleri ve imalat çıktıları ayrıca doğrulanacak. Açık modeller ve Plan Studio kodu değiştirilmedi.

## 0.1.0 prototipi — 12 Ekim 2026
Kurulabilir paket: prefabrikten-karkas-0.1.0.rbz. Kaynak: prefabrikten_karkas.rb ve prefabrikten_karkas/. Kullanıcı eklenti klasörüne kopyalandı; main.rb SHA256 eşleşti. Açık projeler nedeniyle SketchUp yeniden başlatılmadı.

Extensions > Prefabrikten Karkas 0.1.0 menüsü: boş/kaydedilmemiş modelde C profil oluşturma; mevcut model için salt okunur üst seviye JSON raporu. Ölçüler mm, nokta/virgül girişi desteklenir. Profil tek geri alınabilir gruptur, boy ve kesit bilgisi özniteliklerde tutulur. Geçme hedefi dışta kalan profil kalınlığından hesaplanır; henüz geometrik ezme/kesme uygulanmaz. Keskin köşe yaklaşımıdır; büküm yarıçapı yok.

Kontrol: node sketchup-plugin/verify.cjs (depo üst klasöründen node github-calisma/sketchup-plugin/verify.cjs) 35 kesitte alan/dış ölçü ve 175 geçme hesabını doğruladı. Test betiği her çalışma dizininden çalışır. Ruby çalışma zamanı, menü yüklenmesi, modelde katı geometri ve rapor kaydı henüz canlı SketchUp'ta doğrulanmadı. Bu paket imalata hazır sürüm değildir. MCP henüz yok.


## 12 Ekim 2026 — DEV-093 / 0.1.1 boş model kontrolü düzeltmesi
Kullanıcı canlı denemede Sketchup::Entities empty? NoMethodError bildirdi. Desteklenen length == 0 kontrolüne geçildi. String path.empty? geçerlidir ve korundu. 35 kesit/175 geçme hesabı tekrar geçti. 0.1.1 RBZ üretildi; açık modeller kapatılmadan kurulu kaynak güncellendi. Profil oluşturma canlı yeniden denemesi bekleniyor. Önceki imalat/MCP/ezme-kesme açık işleri korunur; Plan Studio sürümü değişmedi.

## 0.2.0 — duvar paneli taslağı
Menüye boş modelde duvar paneli ve JSON/CSV taslak liste eklendi. Panelin dış eni/yüksekliği, azami dikme aksı, C gövde genişliği (panel derinliği) ve ortak sac kalınlığı açıkça girilir. Boş ve kaydedilmemiş model koruması sürer. Varsayılan3000×2800mm/600mm/90mm/1,2mm yalnız başlangıç değeridir. Son dikme ters çevrilerek dış sınır korunur; merkez aralıkları eşit ve istenen azami aralıktan küçüktür/eşittir. Alt ve üst kayıt aynı C kesittir.

Araştırma gereği kesit bilgisi, parça yerleşimi ve işlem listeleri ayrıldı. Dikmelerde baş/son swage ve lip_cut kayıtları vardır; uygulanmamış durumundadır. 50mm/45° dudak uç detayı yalnız90mm kesitte taşınır, diğerlerinde bilinmiyor bırakılır. Boy boyunca dudak açısı ertelendi. Profil geometrisi düz/keskin köşelidir; birleşimlerde kesişme olabilir. Dikme taslak boyu yükseklik−2×sac hesabıdır; geçme toleransının boy yönünde kesinleşmesi beklenir. Bu imalat reçetesi değildir.

Her parça oluşturulduğunda kapalı katı ve yerel dış ölçü kontrolü yapılır; başarısızlıkta işlem geri alınır. Taslak parça numaraları modelde etiketlenir. JSON işlem ayrıntılarını taşır; CSV için kayıt adını.csv ile bitirin. Elle yapılan geometri değişikliklerinin kayıtlı boylara otomatik yansımadığı her satırda belirtilir. CNC çıkışı yoktur.

Kontroller:35kesit/175geçme hesabı tekrar geçti. panel-core-qa.rb gerçek Ruby içinde35panel,5geçersiz giriş ve minimum panel için kontrol içerir; bu tur RubyStartup girişimi rapor üretmedi, bu kontroller çalışmış sayılmadı. SketchUp modelde panel/menü ve dışa aktarma canlı doğrulaması bekliyor. Açık Teoman bey çizimine dokunulmadı.
# Güncel prototip: 0.4.0

Seçili dikdörtgen duvar/çatı/döşeme panel dönüşümü, kaplama destek hatları, açıklıklar, çapraz düzenleri ve taslak pafta/metraj için [0.4.0 sürüm notunu](RELEASE-0.4.0.md) okuyun. Statik çözüm ve makine imalat çıktısı henüz yoktur. Aşağıdaki eski sürüm açıklamaları tarihsel kapsamı gösterir.
