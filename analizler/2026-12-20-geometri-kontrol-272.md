# Çatı geometrisi ile yükleme hesabını karşılaştırma

20 Aralık 2026 · DEV-GEOMETRI-KONTROL272 · Plan Studio 5.9.272 · Kaynak 2801f52

## Aşık yerleşimi

- İmalat paftasındaki omega bloklarını makas tipine göre ayır. İlk, tekrarlı ve son aralıkları eğim boyunca ölç. Ana makas ve özel baş makas aynı sıranın iki ucunu temsil edebileceğinden bunları ayrı sıra olarak toplama.
- Uygulamanın gerçek çatı konturu için verdiği sonucu önce kaydet. Özel konturda purlinRuns yerleşimi incelemeye bırakıyor. Boş adet, malzeme gerekmediği anlamına gelmiyor.
- Yalnız karşılaştırma amacıyla ana bölümü ve çıkmayı aynı açıklık, eğim, saçak ve OSB ayarıyla ayrı dikdörtgenler halinde dene. Bu denemede uygulamanın ara adımı imalat detayından farklı çıktı. Aynı sıra sayısı, aynı konumları garanti etmiyor.
- Makas aksları, dış kaplama kenarı ve aşık bitişi ayrı referanslar. Stok miktarıyla uyum, uç konumunu veya ek payını tek başına doğrulamıyor. Sıradaki karar ara adımın hangi kaplama tipine bağlı olduğu.

## Kesim ve sevk

- Katman kesimlerinde her parçanın gerçek enini kesim poligonundan al. Tam enli parçaları ve dar şeritleri ayır. Aynı levhaya yerleştirmede toplam en ile birlikte her parçanın boyunu ve testere payını kontrol et. Ek fireyi yerleşimden sonra ayrıca göster.
- Baş makas Z sacı için programın yatay omega adedini, imalat detayındaki üst eğimlerden çıkarılan toplamı ve izin verilen eklerle kesilebilir adedi ayrı tut. Alın V ile kapama U arasındaki adet bağını koru. Henüz yeni kural onaylanmadı.
- Montaj noktası belli olmayan sipariş eklerini varsayımla yerleştirme. Alıcı tarafından sağlanan takım ile açıklık panosunu ayrı takip et.

## Kontroller

Çalışan sürümün çatı hesapları yeniden çağrıldı. Gerçek kontur ile iki dikdörtgen denemesi, imalat bloklarının aralıkları ve dar şeritlerin ortak levhada yerleşimi kontrol edildi. Yerel 3B karşılaştırmada 20 konu, üç görüş, katman değişimi, fareyle döndürme ve dar ekran sınandı. Çizim, sipariş, hesap motoru ve sevk kuralları değişmedi. Müşteri dosyaları ve ayrıntılı sayısal sonuçlar yerelde kaldı.
