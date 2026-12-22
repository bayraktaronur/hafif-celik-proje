# Açıklıklı pano ve sevk miktarı kontrolü

22 Aralık 2026 · DEV-SEVK-PANO · [Plan Studio 5.9.295](../taslaklar/odak-atolyesi/prefabrik-295.html) · [Önceki sevk taraması](2026-12-22-sevk-bosluklari-295.md)

## Kontrol sonucu

Tek katlı bir örnekte programın pano yerleri ile AutoCAD'in dışa aktardığı montaj planındaki dikdörtgenler tek tek eşleşti. Pencere karkası, vasistas oyma, çelik kapı karkası ve kör kasalı iç kapı panolarının yerleşim adetleri, orijinal malzeme listesindeki ilgili dört satırla aynı. Bu dört satır için hesaplanan yerleşim adedi var. Sevk miktarı boş ve durum “Kural bekliyor”. Dolu parçalardan hesaplanan stok adedi de kaynak liste ile eşleşti. Programda sevk veya çizim değişikliği yapılmadı.

Aynı 19 kayıt ve 25 katın taramasında 89 pencereli ve 71 kapılı pano satırında sevk miktarı yok. Bunlar önceki 675 satırın içindeki 160 satırdır. Adet karşılaştırması yalnız incelenen örnek için doğrulandı.

## Ortak neden

- [single-engine.js](../taslaklar/odak-atolyesi/single-engine.js#L13460) yerleşimdeki her parçayı kaydediyor. Dolu stok dönüşümünü yalnız açıklığı olmayan ve stok enini aşmayan parçalara atıyor. Açıklıklı panolara bu aşamada ayrı bir kural verilmiyor.
- [Aynı dosyada miktar hesabı](../taslaklar/odak-atolyesi/single-engine.js#L1543) bütün kaynaklarda desteklenen bir kural veya geçerli manuel miktar arıyor. Açıklıklı pano sevki bu yüzden boş. Bir doğramanın takım kuralı, onu taşıyan panoya uygulanmıyor.
- Doğrama için ayrıca her açıklığa takım ekleniyor. Sipariş notlarında tedarik sorumluluğu farklıysa bu yöntem fazla sevk üretebilir. Kör kasa, kanat, aksesuar ve pano ayrı kapsamlar olarak kalmalı.
- [Pencere kotu](../taslaklar/odak-atolyesi/single-engine.js#L9812) tek bir üst kota bağlı. İncelenen örnekte montaj kotu ve imalat boşluğu nominal doğrama ile birebir örtüşmüyor. [Hazır kapı modelinin](../taslaklar/odak-atolyesi/steel-door-3d.js#L27) pano eni de liste ile uyuşmayabiliyor. Bu geometri sorunları sevk alanının boş kalmasından bağımsız.

## Kontrol ve sınırlar

Yerel DWG, DXF ve Excel özetleri önceki kaynak kayıtlarıyla eşleşti. Ağ sürücüsündeki olası yeni revizyon doğrulanmadı. Programın güncel dağıtımında kayıt tekrar açıldı ve yüzeyler ile yükleme listesi yeniden okundu. Bir görünüş için doğrudan imalat boşluğu bulunamadı. O ölçü yalnız sipariş etiketi olarak gösterildi. İnteraktif karşılaştırmada her konum, imalat ölçüleriyle yeniden kurulan görünüm, 3D program yüzeyleri, üst görünüş, takım katmanı, döndürme, yakınlaştırma ve dar ekran kontrol edildi.

Özel kaynakların yol ve SHA-256 bilgileri, satır ve çizim kodları yerel karşılaştırmanın “Ölçülerin dayanağı ve kaynak denetimi” bölümünde. Projeye ait dosyalar ve ölçülü karşılaştırma paylaşılmadı. Diğer bilgisayarda kullanılabilirlik doğrulanmadı.

| Kaynak | SHA-256 |
| --- | --- |
| taslaklar/odak-atolyesi/single-engine.js | 05600175fd06fbfb6b4c8a10899c6a553f9d8c05bb4415d550f80167c38d4a2c |
| taslaklar/odak-atolyesi/steel-door-3d.js | a9802220621a6635aa1fa990bed20b9a700b6a0f9f3fc6008a9372ab44fe4161 |
| Yerel karşılaştırma | 5e7aedbafd7067cafe1f335e216be3b7986dba5c64bbba3e4d77e36e1a8b091b |

## DEV-IMALAT-TEYIT açık

Açıklıklı panoyu doğrulanmış imalat tipi ve pano kimliğiyle saymayı diğer örneklerle sınamak gerekiyor. Tek doğramanın birden çok panoya yayıldığı örneklerde doğrama sayısını pano sayısına kopyalamamak gerekir. Oyma panonun dolu stokta ikinci kez sayılıp sayılmadığı ve sevki kimin üstlendiği ayrıca kontrol edilmeli. Kapsam belirlenmeden sipariş özelindeki seçim varsayılan yapılmamalı. İmalat boşluğu, sipariş ölçüsü, yerleşim ve model boyutlarına bağımsız denetim eklenmesi öneriliyor.
