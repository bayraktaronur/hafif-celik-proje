# Yapı Prefabrik 108 m² · Üçlü H üzerindeki makaslar

19 Aralık 2026 · Plan Studio 5.9.262 · DEV-UCLU-H-KONUM

## Aks karşılaştırması

Kullanıcı önceki iskelette işaretli iki üçlü H üzerinde hangi makasın bulunduğunu görmek istedi. Numaralar önceki görünümdeki H işaretlerine aittir. Kaynak çizimin Makas Yerleşim Planı bölümünde sol üst dış duvar akslarının kesişimi başlangıç alındı. X sağa, Y aşağıya artıyor. Tüm değerler cm.

| İşaret | H merkezi (X / Y) | Makas | Yanal fark | Konum |
| --- | --- | --- | --- | --- |
| 1 | 878,5 / 695,25 | Orta | 0 | Verandaya bakan duvarı dik kesiyor. Ön kirişin aksı Y = 888,5. Aradaki mesafe 193,25. |
| 2 | 0 / 381,5 | Baş | 0 | Alın duvarı boyunca uzanıyor. İç duvar bu noktada dış duvarla birleşiyor. |

AutoCAD yerleşim çizimindeki 11 makas hattı Y = −24 ile 912,5 arasında. X değerleri 0 / 125,5 / 251 / 376,5 / 502 / 627,5 / 753 / 878,5 / 1004 / 1129,5 / 1192,25. Plan Studio'nun 11 yerleşim aksı bunlarla eşleşiyor. Birinci H için 10 cm duvarın yüzleri Y = 690,25 ve 700,25. İç duvarın X aralığı 875,5–881,5. İkinci H için dış duvarın X aralığı −5–5 ve iç duvarın Y aralığı 378,5–384,5. Bu ölçüler iki H merkezini bağımsız doğruluyor.

## Açık karar

Plan Studio yerleşim kaydında 1 numaranın makası Y = 0–893,5 arasında ve karşı uç desteği teyitsiz. 2 numaranın makası Y = 0–888,5 arasında. Bu kayıtlar yerleşim hesabına aittir. Çatı kenarı, ön kiriş aksı ve saçak dahil çizilen makasın uçları farklı konumlardır. 193,25 cm değeri iki aks arasındadır.

Mevcut motor makas ucunu kontrol ediyor. İki H de ara noktada olduğu için uç eşleşme listeleri boş. 1’de duvar omegası, 2’de baş makas omegası bulunuyor. Her iki H de kulaksız ve dübelli sayılıyor. K1-250-10-6 sayfasındaki 28 ve 29. satırlarda 5 kulaklı ve 1 kulaksız dübelli üçlü H bulunuyor. Programın aynı sıradaki sonucu 4 ve 2. Excel konum belirtmiyor. Aksların çakışması tek başına montajdaki kulak tipini belirlemiyor. DEV-H262-UCLU için imalat teyidi bekleniyor. [Önceki H kuralı](2026-12-19-h-262.md) değiştirilmedi.

## Kaynaklar ve kontrol

Yerel klasör · Documents/Codex/2026-11-17/files-mentioned-by-the-user-codex. Orijinal DWG ve revize Excel dosyalarıyla yerel kopyaların SHA-256 değerleri karşılaştırıldı ve eşleşti.

- SP - 202600255 - Yapı Prefabrik 108m².dwg · work/sp255.dwg · 412826419de1a73a98a28e3ce30e042a90838afe195fc2f358482307f610c0a0
- AutoCAD dışa aktarımı · work/sp255.dxf · 45d52ce3deac55a698fb14b21888f4cbe22211fbaee3e5e68c6362035b961e29
- SP - 202600255 - Yapı Prefabrik 108m² - Revize.xlsx · work/sp255.xlsx · 5e253fd005f1f969fcd5c8a748886a7fef68dcfdc3d3ee461b598fc622bc9402
- outputs/SP255-Proje-262.json · d289870ce1579b5438c7e01e72fc38733fc2e0983b9ea5aef8b2c3766ea8eabd
- work/h255-v262.json · 8cce6aa8c6c3355bda5f2f4877262317bb2be935e0de7e06b60ed20d1a445d6a

Yerel Metal-Iskelet-Atolyesi.html dosyasında iki makas, tüm makaslar, gizleme, üstten bakış ve projeler arasında geçiş denendi. outputs/SP255-Uclu-H-Makas-3D.png, SP255-Uclu-H-Makas-Ustten.png ve SP255-Uclu-H-Makas-Tum.png görsel olarak kontrol edildi. Ayrı kesit görünümleri dar ve geniş ekranda denendi. Makas iç örgüsü ve bağlantılar temsilidir. Çizimler, yerel inceleme ekranı ve müşteri dosyaları depoya eklenmedi.
