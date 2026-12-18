# Zey · Kulaklı üçlü H için makas aksı kontrolü

19 Aralık 2026 · SP-202600263 · Plan Studio 5.9.263

## Kapsam ve sonuç

Kullanıcı kulaklı üçlü H’yi yeniden incelemek istedi. [Önceki konum kararındaki](2026-12-19-zey-uclu-h-karar.md) dübeller 1, 3 ve 4’te korundu. 2 ve iki iç birleşim dübelsiz kaldı. İki iç birleşimde kulak yok. Dört numaralı konumun her biri için kulaklı ve kulaksız seçenekleri denendi.

K1-280-10-10 sayfasında D20 kulaklı ve dübelli 1, D21 kulaksız ve dübelli 2, D22 kulaksız 3 adettir. Kulaklı ve dübelsiz için ayrı satır yoktur. Excel’deki üç satırı birlikte sağlayan üç olasılık vardır. Yalnız 1, yalnız 3 veya yalnız 4 kulaklı seçilebilir. Adet eşitliği tek başına konumu belirlemez.

## AutoCAD yerleşimi

| No | Aks konumu, cm | Makas ile ilişkisi | 5.9.263 kulak seçimi |
| --- | --- | --- | --- |
| 1 | 313,75 / 0 | 251 ve 376,5 eksenlerinin tam ortasında. İki aksa da 62,75 cm uzaklıkta. | Kulaksız |
| 2 | 627,5 / 318,75 | Uzun makas girişteki iç köşenin üzerinden devam ediyor. Programda bu noktada veranda duvarı üzerine dik gelen orta makas koşulu sağlanmıyor. | Kulaksız |
| 3 | 0 / 318,75 | Baş makas alın duvarı boyunca uzanıyor. Bu nokta duvarın ara birleşiminde. | Kulaksız |
| 4 | 502 / 0 | Orta makas ile saçak duvarı aksı burada kesişiyor. Sacın veya makasın dış ucu ile duvarın oturum hattı ayrı. Makas çizgisi duvar aksından 65 cm daha uzuyor. | Kulaklı |

Programın kulak seçimiyle kullanıcının verdiği dübel konumlarını birleştiren **yalnız 4 denemesi** Excel’deki üç adedi sağlıyor. Otomatik hesap D20–D22 sırasıyla 1, 3, 2 üretiyor. Denemede 2 numaranın dübeli kaldırıldığında aynı sırayla 1, 2, 3 elde ediliyor. Kullanıcı henüz kulak denemesini kabul etmedi. Önceki dört kulaklı tarif, maliyet, imalat, yükleme ve program kuralları değiştirilmedi.

Çizimde altı uzun ve iki kısa makas aksı okundu. Excel’deki ikinci cumba orta makası için ek konum doğrulanmadı. Denemede bu makas için varsayımsal eksen eklenmedi. Çizimde kulak tipini konumlara bağlayan açık bir işaret bulunmadı. Bu kayıt malzeme sayımını karşılaştırır. Bağlantının taşıyıcılığı hakkında hüküm vermez.

## Çapraz kontrol

İlk Excel sayfaları ile kaydedilmiş 5.9.263 hesabı tekrar karşılaştırıldı. Burada yalnız kulaklı üçlü H adetleri karşılaştırılıyor.

| Proje | Excel | Program | Saçak duvarında makas oturumu | Veranda duvarını dik kesen orta makas |
| --- | --- | --- | --- | --- |
| Limit | D24 · 1 | 1 | 1 | 0 |
| Yapı | D28 · 5 | 5 | 4 | 1 |
| Zey | D20 · 1 | 1 | 1 | 0 |
| Çavuşoğulları | D25 · 2 | 2 | 1 | 1 |

## Kaynaklar ve doğrulama

- [Dosya adları, SHA-256 ve ilk sayımlar](2026-12-19-h-263.md) ile [Zey proje kaynakları](2026-12-19-zey-uclu-h.md). SP - 202600263 - Zey Engineering 54m².dwg ve aynı adlı Excel’in özgün kopyalarının SHA-256 değerleri bu kontrolde yerel dosyalarla tekrar eşleşti.
- Yerel klasör · Documents/Codex/2026-11-17/files-mentioned-by-the-user-codex/work. Karşılaştırma için sp263.dxf, h263-v263.json ve diğer üç projenin 5.9.263 çıktıları kullanıldı. ear-review263.py · SHA-256 134E99A213E082027B11EC78A9959319728ADF0EEFA7B9B3F77DF3B76F312CB5.
- DWG’den aktarılan yerleşimle 16 kulak seçeneği hesaplandı. Ayrıca ze-views.cjs ile 16 seçim, önceki tarif, yalnız 4, makas görünürlüğü, döndürme, üstten görünüm ve iki ekran genişliği doğrulandı. Çalışma kopyaları ile müşteri dosyaları yerelde.
