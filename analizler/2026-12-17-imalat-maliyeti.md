# İmalat maliyetinin siparişle karşılaştırılması

17 Aralık 2026 · DEV-COST256 · Plan Studio 5.9.256

## Kapsam

Metraj içinden İmalat maliyeti açılır. Birim dosyası farklı projelerde kullanılabilir. Sipariş Excel’i aç düğmesi numaralı malzeme tablosu ve genel toplam içeren ilk sayfanın kayıtlı değerlerini okur. Orijinal dosya değiştirilmez. Projeye kaydet komutu sipariş referansını ve maliyet girdilerini proje verisine alır. Fiyat dosyası yalnız maliyet girdilerini taşır.

Malzeme tüketiminde stok kesimi ve sevk miktarı kullanılır. Sevk bekleyen satırda plan adedi taslak sayılır. Girdi bedelleri, tanımlanan fire ve işçilik üzerine işletme payı ve görünmez gider sırasıyla uygulanır. Sipariş fiyatları, KDV, kâr ve teklif alanları imalat hesabına girmez. Doğramada hazır takım tanımlanırsa alt parçalar tekrar sayılmaz. Fiyatı eksik ürünün bilinen parçaları reçetede görünür.

## Karşılaştırma

Deneme projesinde 54 plan grubunun 41'inde tutar üretildi. 13 grup açık kaldı. 125 numaralı sipariş kalemi genel toplamla doğrulandı. 24 ortak grupta miktar ve birim bedel etkileri ayrı hesaplandı. İki farklı boydaki omega aşıklar metreye çevrildi. En büyük mutlak fark bu grupta görüldü. 60 mm duvar omegalarında yedi boyun tamamı adet bazında eşleşti.

Miktar etkisi, plan miktarı ile sipariş miktarı farkının sipariş birim bedeliyle çarpımıdır. Kalan fark birim bedel etkisidir. Bu ayrıştırma yalnız karşılaştırmada yapılır. Kısmi toplam ile bütün siparişin farkı kullanılmaz.

## Sınırlar ve kontroller

Fıratpen bedelleri kullanıcının tercihiyle boş. Melamin kapı kol ve kilit takımı ile menteşeler sayıldı. Kasa, kanat, pervaz ve süre açık. Farklı ölçüde hazır kapı alımı ayrı senaryodur. Pencereli panel, beyaz duvar vidası, belirsiz mesnetler ve düz mahya bekliyor. Kapılı panel karkası, kutu profil et kalınlığı, çatı kaplaması, makas açıklığı ve genel işçilik kontrol edilecek. Plan ve siparişte farklı çatı kaplamaları birbiriyle fiyatlanmadı.

[Otomatik kontrol](../tests/prefab-cost-256.cjs) teklif ve sipariş fiyatını değiştirerek maliyetin sabit kaldığını, miktarın etkisini, işçilik ve fire hesabını, eksik bedelleri ve XLSX okumasını sınar. Yerelde oluşturulan sekiz sayfalı rapor yeniden okundu. İkinci siparişte malzeme eşlemesi ve işçilik teyidi gerekiyor.

## Kaynaklar

- G sürücüsü, 2025 - SİSTEM PREFABRİK / Maliyet Malzeme Listesi.xlsx. SHA-256 f59ab42a26849e3903ba93c355f133ef0409b734c3491c01bc72462b433c7a34
- Aynı sürücüde 2026 siparişleri, Aralık, sevk edilen siparişler, SP-202600264, Fiyatlı.xlsx. SHA-256 124333e50570de54ca3e5622c81a66ceb71a3ac85c86c7220802e5cb9055ea20
- Yerel outputs/SP264-Maliyet-256.json. SHA-256 c49eb4e3c460c49e1d78b1b1495a17d94ab6cbf1a947efeac19219fb0bf4c909
- Çizim ve birim fiyatlar ile SP264-Imalat-Karsilastirma-256.xlsx yerelde tutuldu. Diğer bilgisayardaki çizim sürümü doğrulanmadı.
