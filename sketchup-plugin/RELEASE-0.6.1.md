# Prefabrikten Karkas 0.6.1

Kullanıcı, duvar uçlarındaki 15–20 cm'lik gözlere atılan dik çaprazları bildirdi. Kural [program ve üretici araştırmasına](../analizler/2026-12-30-karkas-capraz-yerlesimi.md) göre yeniden yazıldı.

## Değişenler

- Çapraz yalnız boydan boya iki dikme arasındaki, en az 400 mm'lik açıklıksız göze konur. Dar uçta içerideki ilk uygun göze geçer.
- Çapraz aynı gözde alt kayıttan üst kayda zikzak gider.
- "Çapraz için en dar göz" ayarı eklendi (Diğer ayarlar).
- 400 mm göz yoksa 300 mm'ye uyarıyla inilir. Uygun göz hiç yoksa çapraz konmaz ve nedeni yazılır.

## Kontroller

- `house-qa.rb` çapraz gözünün genişliğini, iki yanındaki dikmeleri ve zikzağın sürekliliğini bağımsız ölçer. 864 oda yerleşimi ve 3000 rastgele duvar (2746 yerleşim, 254 gerekçeli ret) geçti. Diğer Ruby testleri ve `verify.cjs` geçti.
- SketchUp 2026, model kopyası, kurulu 0.6.1: 12 duvar (195 parça, 378,7 m), 3 döşeme, 3 çatı. Bütün parçalar kapalı katı, taşma 0,0 mm. 11 duvarda çapraz gözü 408–600 mm, birinde uyarıyla 300 mm.

## Sınırlar

Statik hesap yapılmaz; çapraz adedi ve türü hesaplanmaz. Ara kaydın hemen üstünde kalan dar banda (2500 mm kaydı olan yaklaşık 2,66 m duvarlar gibi) çapraz sığmaz, uyarı yazılır. Diğer sınırlar [0.6.0 notundaki](RELEASE-0.6.0.md) gibidir.
