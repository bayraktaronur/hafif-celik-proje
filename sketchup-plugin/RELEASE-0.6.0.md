# Prefabrikten Karkas 0.6.0

0.5.0 gerçek bir müşteri modelinin kopyasında denendi. Üç odanın 12 duvarından yalnız biri dönüştü. Odalar dört duvarı tek grup olarak çizilmişti ve duvar üstleri eğimliydi. Eklenti grubu tek duvar sayıyor, eğimli üstü reddediyordu. Karkas da duvarın içine değil 200 mm yanına konuyordu.

## Değişenler

- Seçilen gruptaki bütün duvarlar ayrı ayrı bulunur (`wall_core.rb`). Oda kutusu, L/T birleşim, döndürülmüş plan ve ayrı ayrı çizilmiş duvarlar desteklenir. Kapı ve pencere duvardaki gerçek boşluktan okunur.
- Eğimli ve beşik üst desteklenir. Üst kayıt eğimi izler, dikme boyları tek tek hesaplanır.
- Karkas duvar kalınlığının ortasına yerleşir. Köşede uzun duvar geçer, kısa duvar ona dayanır. T birleşimde dikme eklenir.
- Çatı ve döşemede karkas plağın içine yerleşir. Çatı elemanları eğim yönünde, döşeme kirişleri kısa açıklıkta dizilir. L döşeme panellere ayrılır (`slab_core.rb`).
- 20 alanlı pencerenin yerine bulunan duvarları listeleyen tek pencere geldi. Ayarlar hatırlanır. Bir duvardaki sorun diğerlerini durdurmaz, nedeni satırında yazar.
- Aynı grup yeniden dönüştürülünce önceki karkas yenilenir. Elle değiştirilmiş karkas için önce sorulur. Kaynak grup silinmez, istenirse gizlenir.
- Kesim listesi (CSV): profil, sac, boy, adet, metre ve yaklaşık ağırlık.
- İç içe giren dikmeler, başlıkla çakışan ara kayıtlar ve yataya yakın çaprazlar giderildi.

## Kontroller

- `house-qa.rb`: dört duvarlı eğimli oda, üç plan açısı, 864 yerleşim ve rastgele duvarlar. Panel dışına taşma, açıklığa girme, iç içe dikme ve köşede çakışma bağımsız ölçülür. 3000 rastgele duvarda 2746 yerleşim geçti, 254 giriş nedeni yazılarak reddedildi. Uzun deneme: `KARKAS_FUZZ=3000`.
- Önceki beş Ruby testi ve `verify.cjs` geçti.
- SketchUp 2026 (26.1.189), model kopyası: 12 duvar, 3 döşeme, 3 çatı. Bütün parçalar kapalı katı, kaynak sınırından taşma 0,0 mm. Pencere, geri alma, yenileme, SVG/JSON/CSV çıktıları denendi.

## Sınırlar

Statik hesap yapılmaz. Başlık ve profil yeterliliği doğrulanmaz. Uç kesme/ezme ve ara kaydın dikmeden geçiş kesimi modellenmez, bu noktalarda katılar kesişir. Boylar taslaktır, makine çıktısı yoktur. Eğik/kemerli açıklık, dik olmayan duvar köşesi ve boşluklu döşeme desteklenmez. Çatı bir panel ızgarasıdır, makas değildir.
