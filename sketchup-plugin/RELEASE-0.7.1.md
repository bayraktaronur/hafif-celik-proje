# Prefabrikten Karkas 0.7.1

Dayanak: [açıklık başlığı ve betopan döşeme araştırması](../analizler/2026-12-30-karkas-baslik-dosema.md).

## Değişenler

- Kapı ve pencere üstünde varsayılan başlık simetrik zikzak çapraz oldu. Çaprazlar başlık ile üst kaydı birleştirir. Üstte 700 mm'den çok yer varsa 400 mm derinlikte ayrı üst kuşak konur; 180 mm'den az yer varsa çapraz konmaz.
- Kafesin içinde dikme ve ara kayıt yok. Aks sınırı birkaç milimetre aşıldığında araya sıkıştırılan düzensiz kısa dikme kaldırıldı. Açıklık içinde aks en çok bir flanş (45 mm) geçebilir.
- Döşeme varsayılanı 16 mm betopan 1250×2500: kiriş 625, ara kayıt 1250 mm. Bu aksta üretici tablosundaki yük pencerede uyarı olarak yazılır.
- Eski kayıtlı başlık ve döşeme levhası ayarı yeni varsayılanı ezmez.

## Kontroller

- Yeni `opening-truss-qa.rb`: 1151 rastgele zikzak başlıkta simetri, taşma ve kafes içinde parça denetimi; 16 mm betopan döşeme düzeni.
- Diğer Ruby testleri, `house-qa.rb` (3000 rastgele duvar, yarısına yakını zikzak başlıklı) ve `verify.cjs` geçti.
- SketchUp 2026, model kopyası, kurulu 0.7.1: döşeme C150, duvar C80, çatı C120 aynı modelde. 3 döşeme 245, 12 duvar 682, 3 çatı 293 kg; net 1220 kg.

## Sınırlar

16 mm betopan 625 mm aksta üretici tablosunda 220 kg/m² taşır; aynı tablonun konut örneği 314 kg/m² ister. Başlık kafesi hesaplanmış değildir. Levha eki açıklık üstüne gelirse arkasında dikme yoktur. Diğer sınırlar 0.7.0 ile aynıdır.
