# Sevk alanı boş kayıtlar · Plan Studio 5.9.295

22 Aralık 2026 · DEV-SEVK-675

İmalat kontrolünün önceki sayımında kullanılan 19 proje kaydı 5.9.295 ile yeniden açıldı. 25 katta 1.663 satır incelendi. 988 satırda sevk değeri var. 13 tek katlı dosyadaki 267 ve 6 çift katlı dosyadaki 408 satırda sevk miktarı boş. Bunlar malzeme adedi değildir. Bina toplamları yeniden eklenmedi.

## Nedenler

| Grup | Satır | Ayrım |
| --- | ---: | --- |
| Çatı | 259 | 128 trapez ve 11 sandviç panel kesimi, 61 baş ve 55 orta makas yerleşimi, 3 eğik ve 1 özel mahya |
| Panel | 173 | 89 pencereli ve 71 kapılı pano, stok enini geçen 9 dolu pano, sistem seçimi bekleyen 4 stok pano |
| Metal | 165 | 76 kısa aşık hattı, 30 aşık dizilimi, 17 omega yönü, 8 duvar omegası kesimi, 32 ara kat mesnedi, 1 H mesnedi ve 1 vida tüketim kuralı |
| Şase | 54 | 24 en ve boy, 20 boy, 2 kademe, 8 montaj kontrolü. Bina hesabı tüm katın mesnet ve boşluk denetimine bağlı. |
| Merdiven korkuluğu | 18 | 14 taslak eleman ve 4 ara çubuk satırı. Son dördünde net açıklık ile çubuk eni bekleniyor. |
| Katman | 6 | Taban kaplaması net alanı var. Stok levha ve fire hesabı bekliyor. |

- 547 satır ön miktar, kesim veya yerleşim içeriyor. 124 satır yalnız kısa hat, çatı bölümü, yön veya tüketim kontrolünü sayıyor. Dört satırda hesap değeri de boş. Hesap ile sevk arasına bu ayrım konmalı.
- Alt listede sevk miktarı olan 34 satır bina raporunda bekliyor. 30 satır zemin kat mesnedi, 4 satır pano sistemi nedeniyle bekletildi. 32 mesnet satırının diğer ikisi alt listede de belirsiz. Pano sistemi ayrı kopyada seçilince dört stok satırı açıldı. Açıklıklı panolardaki diğer eksikler devam etti.
- 413 açıklık kimliği kat bazında 413 doğramaya ve 439 açıklıklı pano parçasına bağlandı. 19 pencere ve 7 kapıda açıklık iki pano üzerinde. Ortak uç koordinatları açıklık üzerinde doğrulandı. Stok kesiminde doğrama tekilleştirmesi ile pano yerleşimi ayrı ele alınmalı.
- Kısa hatların tamamı kesimsiz yöntem sınırının altında. Kesimli yöntem her birine ayrı ayrı çözüm verdi. Ortak kesim, çatı kesişimi ve kullanılabilir artık doğrulanmadan her hatta yeni stok yazılmamalı.

## Yöntem ve açık işler

DeskReview.collect satırlarında qty alanı boş olanlar seçildi. BuildingStudio.report ile her katın LoadingList.calculate sonucu ayrı karşılaştırıldı. 675 satırın tümü filtreli yerel rapor ve CSV ile denetlendi. 423 satırda işaretlenebilir konum var. Panel, makas ve kısa hat öncelikli. Boş sevk otomatik sıfırlanmadı. Hesap kuralları değiştirilmedi. Bu denetim özgün sipariş Excel’i, DWG revizyonu ve atölye teyidinin yerini tutmaz. Açılan miktarlar da imalat onayı sayılmaz.

## Kaynaklar

Sürüm 85a36a87d775a937d6bb33e92d9bd1a10eaf4b56. Aşağıdaki SHA-256 değerleri yerel dosya baytlarından alındı.

| Kaynak | SHA-256 |
| --- | --- |
| taslaklar/odak-atolyesi/desk-review.js | 380547B3509D622CAD557CCC88481AC9741DF3C403D73E941AE3CA73318D3593 |
| taslaklar/odak-atolyesi/single-engine.js | 05600175FD06FBFB6B4C8A10899C6A553F9D8C05BB4415D550F80167C38D4A2C |
| taslaklar/odak-atolyesi/building-model.js | 6A9FEFCD18C0FBB6C4698EF22818CA7A8E72706935F8B4CCD7BC2659D68C2C99 |
| outputs/Sevk-Kontrol-295.html | 8A33524C68BD1C75D36081A52B909FE8024DE1E4EDB16A7E20BE6F79D8DE61F2 |
| outputs/Sevk-Kontrol-295.csv | 4BE3410D2194E86ACE3145A0635B6E84F7B45ED50DA92EDD3A29DFF895CB2FCB |

Kişisel proje kayıtları, her birinin dosya adı ve özeti ile ayrıntılı HTML ve CSV yalnız denetimin yapıldığı bilgisayardadır. Diğer bilgisayar için bu belge anonim sonuçları taşır.
