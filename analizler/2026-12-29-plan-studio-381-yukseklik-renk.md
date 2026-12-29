# Plan Studio 5.9.381 · Yükseklik ve renk aktarım kontrolü

29 Aralık 2026 · DESKTOP-C19QNV8 · Program 9acd39c · Değişiklik yapılmadan denetlendi.

Kullanıcı çizim ekranındaki duvar yüksekliğinin ve çatı renginin hangi çıktılara geçtiğini sordu. 381'in yerel dört direkli tek katlı veranda örneği ayrı bir tarayıcı oturumunda açıldı. Başlangıçta Pres, iç ve dış EPS, cam yünü ve RAL 7016 seçildi. Duvar yüksekliği tek başına 250 cm'den 280 cm'ye getirildi. İkinci adımda yalnız çatı rengi RAL 3009 yapıldı. Açık müşteri çizimi ve kaydedilmiş örnek değiştirilmedi.

## Zemin kat

| Denetim | İlk | Yükseklik değişince |
|---|---:|---:|
| 3D duvar panosu üst kotu, 24 dış ve 13 iç | 250 cm | 280 cm |
| Dolu, kapılı ve pencereli pano boyları | 2500 mm | 2800 mm |
| H ve üçlü H duvar yükseklikleri | 250 cm | 280 cm |
| Köşe direği boyu | 2500 mm | 2800 mm |
| Çektirme U boyu | 2440 mm | 2740 mm |
| Kat tabanından mahya | 378,74 cm | 408,74 cm |
| Veranda kısa panosu | 90 cm | 90 cm |

Pano kimlikleri 3D yüzeylerden gruplandı ve her birinin en üst noktası karşılaştırıldı. Yerleşim, kapı ve pencere ölçüleri korundu. İlgili maliyet, imalat, sevk ve montaj boyları güncellendi. Köşe ve açıklık kontrolleri yeni yükseklikte de geçerlidir. Bu kontrol kesim veya imalat onayı sağlamaz.

## DEV-RENK-SATIR-381 · Açık

RAL 7016 ve RAL 3009 arasında 3D görünüş, teknik sunum ve trapez sacın üç metraj satırı değişti. Kesim alanı 74,52 m², net yüzey 68,71 m², sipariş taslağı 20 adet olarak korundu. İmalat ve montajda kullanılan malzeme satırları ile maliyet girdileri iki renkte aynı kaldı. Yükleme listesi dışa aktarımında çatı kodu genel başlıkta yer alıyor. İki renk de kesim satırına yazılmıyor. Kaynakta RAL 9002 için özel fiyat işlemi ve satır etiketi birlikte uygulanıyor.

Sonraki denetimde görünür renk kodu ile projeye özel fiyat kuralını ayrı sınayın. Renk bilgisi için bütün ürünlere RAL 9002 fiyat şartını taşımayın. Şıngıl, galvaniz, bağımsız saçak tonları ve çatı rengini izleyen elemanlar ayrıca denetlenmeli. Kullanıcının sorusu kapsamında program değiştirilmedi.

## Kaynak

`taslaklar/odak-atolyesi/prefabrik-381.html` · SHA-256 96356061a2818e2f8fee09e71a5f90f91ba8626146ada6e9ad8138cfcc001091

`taslaklar/odak-atolyesi/plan-studio-381/single-engine.js` · SHA-256 abdfbe2ee4aff5cd0632b5869a04b3d730cf03f8cea40b77254c5e2a6ba2a893

İnceleme işlevleri Wall3D.build, CustomerSpecs.collect, metrajKalemleri, FactoryCost.calculate, LoadingList.calculate ve PlanAtelier.materials. Ham proje verileri ile örnek görseller yalnız yerelde tutuldu.
