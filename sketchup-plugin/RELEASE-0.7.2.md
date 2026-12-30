# Prefabrikten Karkas 0.7.2

## Değişenler

- Döşeme varsayılanı: 16 mm betopan 1250×2500, kiriş 416,7 mm (1250/3), ara kayıt 1250 mm. Üretici tablosunda bu aksta 16 mm levha 500 kg/m² taşır; konut örneği 314 kg/m² ister ([araştırma](../analizler/2026-12-30-karkas-baslik-dosema.md)).
- 0.7.1 ve öncesinde kaydedilmiş döşeme sıklığı yeni varsayılanı ezmez. 0.7.2'de yapılan seçim korunur.

## Kontroller

- Yeni `settings-qa.rb`: eski kayıtların birleşmesi. `opening-truss-qa.rb` içine 416,7 döşeme denetimi eklendi. Diğer Ruby testleri ve `verify.cjs` geçti.
- SketchUp 2026, model kopyası, kurulu 0.7.2: döşeme C150, duvar C80, çatı C120. 295 / 682 / 293 kg, net 1269 kg. 625 mm aksta döşeme 245 kg idi.

## Sınırlar

Statik hesap yapılmaz; döşeme mesneti, kaplama yükü ve profil kalınlığı statikçi tarafından belirlenmelidir. Diğer sınırlar 0.7.1 ile aynıdır.
