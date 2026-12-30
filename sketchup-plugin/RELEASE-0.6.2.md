# Prefabrikten Karkas 0.6.2

Yaklaşık 2,66 m'lik duvarlarda 2500 mm'deki levha eki kaydı üst kayda çok yakın kalıyordu. Çapraz bu kayıtta duruyor, üstteki dar bant boş kalıyordu.

## Değişenler

- Altında veya üstünde çapraza yetmeyen bant bırakan ara kayıt artık çapraz düğümü sayılmaz. Çapraz onu geçip üst kayda ulaşır.
- Ara kayıt kotunda kalır, yalnız çaprazın geçtiği yerde kesilir. Dikme ile çapraz arasında 90 mm'den kısa parça bırakılmaz.
- Kayıt kesilen duvarda bağlantı uyarısı yazılır.

Bu çözüm eklentinin kararıdır. [İncelenen kaynaklarda](../analizler/2026-12-30-karkas-capraz-yerlesimi.md) çapraz alt ve üst kayda kadar gider, ama düğüm olmayan bir kaydı geçmesi için yazılı kural bulunamadı.

## Kontroller

- `house-qa.rb` çaprazın iki kayda ulaştığını ve ara kaydın çaprazla iç içe geçmediğini de ölçer. Eski kod bu denetimden kalıyor, yeni kod geçiyor. 864 oda yerleşimi, 3000 rastgele duvar (2746 yerleşim, 254 gerekçeli ret), diğer Ruby testleri ve `verify.cjs` geçti.
- 0.6.1 ile 2500 rastgele duvar karşılaştırıldı. Dar bandı olmayan 1992 duvar aynı kaldı, dar bandı olan 508 duvarda çapraz tamamlandı.
- SketchUp 2026, model kopyası, kurulu 0.6.2: 12 duvar (199 parça, 378,7 m), 3 döşeme, 3 çatı. Bütün parçalar kapalı katı, taşma 0,0 mm. Yenileme, geri alma, pencere, pafta ve kesim listesi denendi.

## Sınırlar

Kesilen kaydın çapraza bağlantısı (vida, klips) modellenmez. Statik hesap yapılmaz. Diğer sınırlar [0.6.0 notundaki](RELEASE-0.6.0.md) gibidir.
