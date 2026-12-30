# Prefabrikten Karkas 0.7.3

## Düzeltilenler

- Yeniden çizim yalnız işaretli parçanın eski karkasını değiştirir; işaretsiz veya yapılamayan duvarların karkası kalır, numaralar değişmez. Eşleme düzlem ve örtüşmeyle yapılır. Hangi parçaya ait olduğu anlaşılamayan karkas silinmez, bildirilir.
- Başka bir karkasın elle değiştirilmiş olması veya boş pay alanı, çizilmiş karkası ekranda hata gibi göstermez. Değiştirilen karkaslar toplamda adıyla belirtilir; kiloları ilk boylarla hesaplanır.
- Grup içine alınan ve grupla kopyalanan karkaslar kilo toplamına, kesim listesine ve numaralamaya girer.
- Düz döşemede her dikdörtgen parçanın kirişi kendi kısa yönüne gider. "Kiriş yönünü çevir" parça sırasını değiştirmez. Eğimli çatı aynıdır.
- İç köşe ve T birleşiminde iç levha kenarının arkasına dikme konur (yalnız iç levha seçiliyse).
- Açıklık yanındaki levha eki dikmesi üst rayın içine kadar uzar; 44 mm kısa kalmaz.
- Adı kapı/pencere olan grup duvar sayılmaz. Delik açmamış kapı/pencere bileşeni için uyarı verilir.

## Menü

Uyarılar, pafta, parça listesi, C profil denemesi ve inceleme raporu "Az kullanılanlar" altına alındı. Komut silinmedi.

## Kontroller

- Yeni `rerun-qa.rb`: tek tek yeniden çizim, elle değişiklik, gruplama/kopya, L/U döşeme, 1500 köşe/T kenarı. Denenen odalarda köşe dikmeleri duvar çeliğini ortalama %6,7 artırdı.
- `house-qa.rb` rastgele duvarları köşe dikmeleriyle de dener (ayrıca 6000 duvar geçti). Diğer testler geçti.
- SketchUp 2026, model kopyası: 12 duvar tek tek yenilendi, geri alma, gruplama ve gerçek pencere akışı denendi.

## Sınırlar

Statik hesap yapılmaz. Gövdeden çok kalın duvarda (150 mm ve üstü) bazı köşelerde üçüncü dikme sığmaz; uyarı verilir. Dış köşeden başlayan ilk dış levhanın eki dikmeye gelmeyebilir, ilk levha kesilir.
