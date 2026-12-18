# Zey Engineering 54 m² · Üçlü H konum kararı

19 Aralık 2026 · SP-202600263 · Plan Studio 5.9.263 · DEV-H263-ZEY ve DEV-ZEY-H3-KULAK

## Yerel kontrol

Kullanıcı [önceki 3D kontroldeki](2026-12-19-zey-uclu-h.md) numaralarla 1, 3 ve 4’ü kulaklı ve dübelli olarak düzeltti. Bir önceki sorudaki ayrım uyarınca 2 için yalnız kulak kullanılıyor. İki iç birleşim ilk hesaptaki haliyle korundu. Konumlar santimetre cinsinden proje akslarıdır.

| No | X | Y | Konum | İlk hesap | Kullanıcının tarifine göre kontrol |
| --- | --- | --- | --- | --- | --- |
| 1 | 313,75 | 0 | Banyo solu, iki makas arası | Kulaksız ve dübelli | Kulaklı ve dübelli |
| 2 | 627,5 | 318,75 | Girişin iç köşesi | Kulaksız ve dübelli | Kulaklı ve dübelsiz |
| 3 | 0 | 318,75 | Sol alın duvarı | Kulaksız ve dübelli | Kulaklı ve dübelli |
| 4 | 502 | 0 | Banyo sağı, makas ucu | Kulaklı ve dübelli | Kulaklı ve dübelli |
| İç | 313,75 | 193,25 | b10 | Kulaksız ve dübelsiz | Değişmedi |
| İç | 502 | 193,25 | b12 | Kulaksız ve dübelsiz | Değişmedi |

## 98 × 98 × 2800 mm üçlü H karşılaştırması

| Tip | K1-280-10-10 | Excel | Program | Kontrol |
| --- | --- | --- | --- | --- |
| Kulaklı ve dübelli | D20 | 1 | 1 | 3 |
| Kulaksız ve dübelli | D21 | 2 | 3 | 0 |
| Kulaksız ve dübelsiz | D22 | 3 | 2 | 2 |
| Kulaklı ve dübelsiz | Ayrı satır yok | — | 0 | 1 |
| Toplam | D20–D22 | 6 | 6 | 6 |

Excel’de görünen üç satır 3 dübelli ve 1 kulaklı üçlü H içeriyor. Kullanıcının tarifinde 3 dübelli ve 4 kulaklı üçlü H var. Dübelli ve kulaklı sayılarında aynı direk yer alabilir. Bunlar parça toplamına ayrıca eklenmez. Excel konum belirtmiyor. Satır adlarından hangi numaranın Excel’de nereye yazıldığı çıkarılamaz.

Zey’de 1 iki makas arasında, 3 ise baş makas boyunca ara noktada. Önceki Yapı kararının aksine bu iki noktaya da kulak veriliyor. Bu nedenle diğer projelere uygulanacak yeni bir koşul türetilmedi. Kulak farkının kaynağı ve tiplerin Excel’de nasıl gruplandığı açık. Otomatik hesap, fiyat, imalat ve yükleme listesi değişmedi.

## Kaynak ve kontrol kaydı

- SP - 202600263 - Zey Engineering 54m².dwg ve aynı adlı Excel dosyası. Yol ve SHA-256 bilgileri [ilk incelemede](2026-12-19-zey-uclu-h.md) kayıtlı. Excel’in K1-280-10-10 sayfası yeniden okundu.
- Yerel klasör · Documents/Codex/2026-11-17/files-mentioned-by-the-user-codex. Plan Studio 5.9.263 sayım verisi `work/h263-v263.json` · SHA-256 B660A069B0BA5FF8CDFFE4BD1AAC9FF1571CAD9A680D613D90EA4C1551761092.
- `Metal-Iskelet-Atolyesi.html#zey-uclu-h` · SHA-256 DFCFB0A7D0106429B0A41FE54806E227354DF54944EC9A2C3AB8B1FF86F787E2. Yerel görünümde Excel, program ve kontrol sütunları ayrı tutuldu. Güncel kontrolde 1, 3 ve 4 yeşil, 2 turuncu. Eski kopya `work/metal-before-zey-karar.html` altında.
- `work/zk-local.cjs` ile 6 konum, 9 tablo değeri, 3D, üstten, tüm makaslar, aynı akslar, proje geçişleri ve yanıtların korunması doğrulandı. `work/metal-test263.cjs` ile diğer proje kontrolleri geçti. Görsel kontrol çıktıları `outputs/SP263-H-Kontrol-3D.png` ve `outputs/SP263-H-Kontrol-Ustten.png` olarak kaydedildi. Ham çizim ve kontrol uygulaması bu bilgisayarda kaldı.
