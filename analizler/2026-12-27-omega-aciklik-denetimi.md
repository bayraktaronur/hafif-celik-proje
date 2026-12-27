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

## DEV-OMEGA-MINIH · 27 Aralık 2026

Tavan açıklığını geçen 60 mm duvar omegası ile Tavan H’ı aynı siparişte bulunuyor mu? Dokuz örnekte AutoCAD model alanındaki ilgili omega paftasının akslarını, aynı siparişin Excel ürün adları ve adetleriyle karşılaştırdım. Kaynaklar yalnız okundu. Program veya imalat kuralı değişmedi.

60 mm profil genişliğidir. Aşağıdaki aralık, paftada ölçülen paralel hatların örnek aks aralığıdır. Kenar payları ve mahal geçişleri farklı olabilir. Tavan H’ı, kullanıcının Mini H dediği ürüne karşılık gelen kalem olarak ele alındı. Belgelerde ürünün adı Tavan H’ı olarak geçiyor. PVC plastik H, H kapak, duvar birleşim H’ları ve omega aşık bu kapsama alınmadı.

| Sipariş | Örnek aks | Excel’de 60 mm özel boylar | Tavan H’ı |
|---|---|---|---|
| SP185 | 125,5 cm | K1-280-10-6 B31:D32 | 125 cm × 90 adet, B105:D105 |
| SP246 | 125,5 cm | Sevkiyat B25:D25 | 120 cm × 40 adet, B85:D85 |
| SP251 | 125,5 cm | Sevkiyat B29:D31 | 120 cm × 75 adet, B108:D108 |
| SP259 | 125,5 cm | Sevkiyat B36:D36 | 120 cm × 80 adet, B102:D102 |
| SP263 | 50 cm | K1-280-10-10 B25:D27 | Kayıt bulunamadı |
| SP264 | 60 cm | Sevkiyat B28:D34 | Kayıt bulunamadı |
| SP269 | 60 cm | Sevkiyat B35:D39 | Kayıt bulunamadı |
| SP271 | 60 cm | K1-250-10-6 B38:D42 | Kayıt bulunamadı |
| SP272 | 60 cm | Sevkiyat B31:D33 | Kayıt bulunamadı |

SP251 aynı sipariş numarasıyla hem Duvar Omegası Yerleşim Planı hem Tavan H'ı Yerleşim Planı içeriyor. Birinci paftada 305,75 ve 617,50 cm net boylu düşey hat çiftlerinin aks aralığı 125,50 cm. İkinci paftada yatay H hatları 62,75 cm arayla çizilmiş. Planda iki doğrultu birbirine dik. H adedi K1 satır 116 ve Sevkiyat satır 108 üzerinde aynı. SP264’teki 303,75 cm boylu sekiz paralel hat 60 cm aralıklı. İki yerleşim ayrılmalı.

SP272 K1 ve Sevkiyat başlıkları AutoCAD ile eşleşiyor. İmalat başlığında SP240 yazdığı için o sekme dışarıda tutuldu. SP255 ve SP245 adlı dosyaların Excel başlıkları SP252 ve SP216 olduğundan bu iki örnek sayılmadı. Diğer kontrollerde de yalnız omega paftası ve karşılık gelen sipariş kaydı belirlenebilen örnekler alındı. Satır bulunmaması sıfır adet veya sahada kullanılmadığı anlamına gelmez. Alaplı için proje özelinde onaylı tavan detayı hâlâ gerekli. Örnekler otomatik seçim kuralına dönüştürülmedi.

### Kaynak kontrolü

Yerel work klasöründeki DWG ve AutoCAD DXF kopyalarıyla Excel sipariş kayıtlarının SHA-256 değerleri aşağıda. SP185 Excel'i yerel referans arşivinin referanslar/tuna-84m2 klasöründedir. Diğer bilgisayardaki kopyalar doğrulanmadı. Kaynak belgeler ortak depoya eklenmedi.

| Sipariş | Yerel kaynak | SHA-256 |
|---|---|---|
| SP185 | work/t84.dwg | 7f0ac72fce090585d14e87fc77c44787c43f76e5b3eee6896a1f3c33b38465e2 |
| SP185 | work/t84.dxf | 7ef11d76dba181e773a4d3a1b5c53ab091acd64e80c3fabec95ae8fd7956bd39 |
| SP185 | referanslar/tuna-84m2/SP - 202600185 - Tuna Pref. 84m².xlsx | a9b2946ca5ae6476b8334016a2a3c107e1d6d0bd0d3e4f870e2f76639beb0803 |
| SP246 | work/tuna40/source.dwg | cd6016540025d12e980fbc7ee8fc49007724aa7922e221c12197e4090601a919 |
| SP246 | work/tuna40/source.dxf | 654388e194f510f14afe3b9536bcc45bea4f09ad412c0341d369412baafde46b |
| SP246 | work/tuna40/source.xlsx | 5b2ccf821cd67ceb4c0949703e46adf77adb9a1c8f84eed9ce35f3fd3b39991b |
| SP251 | work/sp251.dwg | 104a329fb208f5538b2937ce577f184ecf5b2cc4b5d708efab40258534065eec |
| SP251 | work/sp251.dxf | f37d6e2357fe1c1a8bf24d3ba4793ac1ce64eeb0725653f38f745e746ce69803 |
| SP251 | work/sp251.xlsx | fc12bcd7308dc3d92c4283db3f7dd9855f0973a1680d016ea8e17c71475ba947 |
| SP259 | work/tuna74/source.dwg | 8d2873b59c00adffe9d1d53a3ccc06376c5539635bc193e591d36a86ecc40d8f |
| SP259 | work/tuna74/source.dxf | 65874c068b2cfcab4bfd28ca156e7a23b7b2ec326b678a2296fb00530a049ae1 |
| SP259 | work/tuna74/source.xlsx | 1070ae72a89f770ae40d38cf6a040d62fab3bbc044d6ae4c8948e26615488ae3 |
| SP263 | work/sp263.dwg | eeadcd89971c6410aad731034feec9b932def381ad2bf84e5dd02fbc5280caeb |
| SP263 | work/sp263.dxf | de890ccf7ade760b1aa4865b5f9a4c8930f8709e2f07b7c6937189fa7b3b1129 |
| SP263 | work/sp263.xlsx | b41f1082756266760fe81b317916d2c69c8dbae0f61f190f85c1f25cc59d061e |
| SP264 | work/c264.dwg | 4f12cf58f8c4b014450825fdf600dd4f48c761f40935c46d592139908f412946 |
| SP264 | work/c264.dxf | 318b8592bdfdd6e2a3c9c1f9b8641e016d4514c0e3f85faed6476738af978eaa |
| SP264 | work/c264.xlsx | 124333e50570de54ca3e5622c81a66ceb71a3ac85c86c7220802e5cb9055ea20 |
| SP269 | work/sp269.dwg | 81a19592010d396d091c30c1ac7f5e2355b0b75b245ab23e1066fa22e7b8f3a3 |
| SP269 | work/sp269.dxf | e4207e77b31842d569e6a79b3a60a12c22793eb27e2c60d7a7d504704f7fe2e4 |
| SP269 | work/sp269.xlsx | 446946edc72f688ffad2fcc14b1c9d97a770f9be04d4ad80c07e63a4ddd2f423 |
| SP271 | work/sp271.dwg | 3b1ce7196144b2cbc43cef14bcf541b065c1792ab3e3bcce8df39a632ab6e94d |
| SP271 | work/sp271.dxf | b8fc48c72b10e12ec8862c7a0329a36a50b44d8460d91eec015549367660e027 |
| SP271 | work/sp271.xlsx | 63cea0c9f1f2d837c9f823e6ecc36e7ef6541c3c6f64ab60e6359d0d32d226e1 |
| SP272 | work/sp272.dwg | 4541d08edc494de3ac781aa613d217bf99978f30fe796c9e990bb1fb5adf18fe |
| SP272 | work/sp272.dxf | 5c314287d882a85c3dd250431a7feaf0c1d0d8a12241dac4966742a80f86ac5f |
| SP272 | work/sp272.xlsx | 79d8774386cc5e674b45822ff9dfa646f1b438f6d91d943f7dd96cb8356d7848 |
