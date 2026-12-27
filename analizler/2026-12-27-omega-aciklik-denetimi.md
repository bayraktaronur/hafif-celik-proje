# DEV-OMEGA-365 · Duvarsız açıklıklardaki 60 mm hatların kontrolü

27 Aralık 2026 · 5.9.364 ve 5.9.365 · İmalat teyidi açık

Kullanıcı, seçili örnekle sınırlamadan duvar üzerinde olmayan bütün ara hatların gerekçesini sordu. Bu incelemede program, proje, hesap, varsayılan aralık ve sevk miktarları değiştirilmedi.

## Doğrulananlar

- Tek katlı prefabrik denemede tüm duvarlar 100 mm. Girdide 60 mm ara omega yönü ve aks aralığı seçimi yok. PrefabOmega60.build mahalin iç yüzlerini mahya yönüne paralel hatlarla tarıyor. Bu dosyada 60 **cm** aks aralığı ve 5.000 mm tek parça sınırı varsayılan. 60 **mm** profil enidir. Duvar üstü metrajı omegaProfilesForPlan hesabından ayrı geliyor. 60 mm ara hatlar, aynı ürün adıyla tavan montajı ve malzeme listesine giriyor.
- İki sürümün 23 hattı, 46 uç koordinatı, oda dağılımı, yönü, metrajı ve ilgili profil grupları aynı. Dört mahalde sırasıyla 10, 5, 5 ve 3 ara hat var. Akslar boyunca altta duvar yok. Uçlar plandaki duvar iç yüzü hizalarına geliyor. 40 ara makas kesişimi var. Bu geometrik kesişimlerin hiçbiri bağlama biçimini ispatlamıyor. Betonun tek adıma alınmasıyla ilgisi yok.
- Toplam 66.725 mm net açıklık, yuvarlanmış kesim toplamı 66.700 mm. Listede 22 stok boyu var. İki kısa kesim aynı stoktan geliyor. Bu dağılımın imalat onayı yok. Açıklıkları sahada kesilecek uzunluk diye kullanmayın.
- Montajda 60 mm hatlar makastan önce gösteriliyor. Temsili profillerde alt kıvrımların uçta ortak alanları var. Özellikle ıslak hacimde O12'nin aksı duvar iç yüzünden 32,5 mm ötede. Temsili yarı genişlik kenar kıvrımı ile 42 mm olduğundan profil kenarı duvar yüzünün 9,5 mm ötesine geçiyor. O20 ve O22 ile yan yana gelen alt kıvrımlarda örtüşme var. Gerçek parçada çentik, kesim, bağlantı ya da montaj sırası bu temsilden çıkarılamaz.
- Levha derzleri için mini H aksları diğer başlangıçtan çiziliyor. Boyuna ekler ile 23 omega aksı birebir örtüşmüyor. Böyle bir örtüşmenin zorunlu olduğu belgelenmedi. Girişteki açık veranda bu dört mahalin haricinde.

## Karşılaştırma ve açık işler

Arşivde [SP264 özel boy incelemesinin](2026-12-17-omega60.md) dayandığı DXF kopyasında Duvar Omegası Yerleşim Planı yeniden okundu. 54 ölçüden bir grupta duvar arası 303,75 cm uzunluğunda, 60 cm adımla çizilmiş sekiz paralel hat var. [SP255 holünde](2026-12-18-omega-259.md) 125,5 cm adım ve dönüş aksı kullanılmış. Bu iki örnek, ürün adından hareketle bütün ara hatların silinmesi veya her plana tek bir aralık verilmesi için dayanak oluşturmaz.

İlgili işin onaylı omega yerleşimi ve makas altı bağlantı detayı bulunamadı. Üreticinin proje paftasıyla gereklilik, doğrultu, ilk aks, aralık, uç detayı, kesim, açık veranda ve montaj sırası karşılaştırılmalı. İnceleme sonucu üretim veya saha onayı verilemez. Mimar, mühendis ve bağımsız yapı kontrolü görüşleriyle karşılaştırıldı. Müşteri belgeleri, kişisel kayıtlar ve sipariş dosyaları depoya eklenmedi.

## İzlenebilirlik

Proje dosyalarının tam adları ve doğrulama çıktıları yalnız bu bilgisayarda work/alapli-omega altında tutuldu. İkinci bilgisayarda proje kaynağı doğrulanmadı. Kodun ve referansın SHA-256 değerleri aşağıdadır.

- taslaklar/odak-atolyesi/plan-studio-364/single-engine.js · e90cd5de56ae20de2a841e4de6d7d37396719bdfe4b9611f55dc907d2bcddf0e
- taslaklar/odak-atolyesi/plan-studio-363/project-review.js · 31d8d2d19ba9d1ea4039f9fe0950d4932de540ad65a2e02925d6e2eaf6f9503d
- taslaklar/odak-atolyesi/plan-studio-365/project-review.js · 2b7660e2bbffd6ddc7c62be49b2404a4225bd6326cd5c32b02cbad7b83ff0557
- work/c264.dxf · 318b8592bdfdd6e2a3c9c1f9b8641e016d4514c0e3f85faed6476738af978eaa
