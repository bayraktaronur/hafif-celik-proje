# Prefabrikten Karkas 0.7.4

## Düzeltilen

- Kaydedilip yeniden açılan çizimde dokunulmamış karkaslar "elle değiştirilmiş" sayılıyordu. Yeniden çizimde gereksiz onay isteniyor, pafta ve parça listesi verilmiyordu. Sebep: geometri imzası 1e-8 inç hassasiyetteydi ve dosya kaydedilince son basamaklar değişiyordu.
- Parça artık kendi kayıtlı ölçüsü ve yeriyle 0,02 mm payla karşılaştırılır. Eski sürümle kaydedilmiş çizimlerde de geçerlidir.

## Kontroller

- SketchUp 2026, model kopyası: 13 duvar, kaydedip yeniden açınca eski kod 13, yeni kod 0 duvarı değişmiş saydı.
- Kaydırma (0,5 mm), döndürme, uzatma, ölçekleme, gövdeye çizim ve parça silme hâlâ yakalanıyor. Duvarı bütün olarak taşımak veya kopyalamak değişiklik sayılmıyor.
- Yeniden çizim sonucu aynı kaldı (aynı panel sayısı ve kilo). Diğer testler geçti.
