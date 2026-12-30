# T74-417-04 · Tuna 74 zemin katı ve çatı birleşimi

30 Aralık 2026 · Plan Studio 5.9.417 · Ölçülü inceleme

**Sonuç.** Salonun ön duvarını sola, açık verandaya doğru uzatan Y = 753 cm aksında AutoCAD bir uzun makas çizgisi gösteriyor. Plan Studio aynı sıraya iki makas yerleştiriyor. Cumba önündeki kısa makas ise Y = 878,5 cm’de ayrıca var. Yerleşim sayısı, sevk adedi ve imalat boyu ayrı kavramlardır.

## Yerleşim planı · cm

Kaynak, DWG’den AutoCAD ile dışa aktarılmış source.dxf içindeki Makas Yerleşim Planı. Yerleşim planı, imalat detayı ve montaj planı farklı çizim bölgelerinde. Aşağıdaki koordinatlar makas yerleşim planındaki sol üst duvar aksı kesişimine göre sağa X ve aşağıya Y. Ölçek kontrolü 125,5 cm sıra aralığı ve 10 cm dış duvar üzerinden yapıldı.

| Sıra | AutoCAD nesnesi | Y | Plan Studio |
|---|---|---:|---|
| Arka baş ve beş orta | 39B059–39B05E | 0–627,5 | Ana çatıda 6 konum |
| Salon önü ve veranda üstü | 39B05F | 753 | Ç01 / M07 ile Ç02 / M01, montajda 159 ve 160 |
| Veranda dış başı | 39B060 | 878,5 | Ç02 / M02, montajda 161 |

- Ortak bölgede programın mesnet aksları X 0–888,5 cm ve X 0–381,5 cm. İzdüşümleri 381,5 cm boyunca ortak. Öndeki kısa makas 125,5 cm ileride ve korunmalı.
- AutoCAD’de 39B05F çizgisi X −34 ile 922,5 arasında. 39B060 çizgisi X −34 ile 415,5 arasında. CAD plan ölçüleri 39B142 ve 39B12A tam sırasıyla 956,5 ve 449,5 cm. Bu değerler mesnet açıklığı veya imalat ölçüsü yerine kullanılmadı. Çizimdeki saçak uçlarıyla mesnet uçları arasında fark var.
- Karşılaştırmada aynı AutoCAD duvarları üzerinde 417 mesnet aksları ve DXF makas çizgileri gösterildi. Renkler ve kod etiketleri açıklama için eklendi.

## İmalat detayları · mm

39B8E1 ile 39C178’in ikisi de “Cumba Baş Makas 1 Ad.” başlığını taşıyor. Ölçüleri ve çizgi yapıları farklı.

- **39B8E1.** Genişlik 9560 ve yükseklik 1504,44 (39B7D1, 39B8C5). 39C180–39C185, küçük beşiğin içte kalan eğimini tam boy makasa ekliyor. Soldan 2250 mm’deki tepe bölgesinden 4500 mm’ye iner. 39B797 ile 39B870 ölçülerinde 4500 + 5060 birleşim konumunu tarif ediyor. İki ayrı kesim boyu olarak alınamaz.
- **39C178.** Ayrı kısa beşik 4500 × 775,32 (39BED3 ve 39BF58). 39B6DC ve 39B6DD ise bir standart baş ve beş orta makası tarif ediyor.
- **Excel.** K1-250-10-6 B66:D69’da bir özel baş 956 × 150, bir baş 956 × 150, beş orta 956 × 150 ve bir cumba baş 450 × 77 yer alıyor. Toplam sekiz. 417’de iki ana baş, beş orta, iki cumba baş olmak üzere dokuz yerleşim var. Makas sevk adetleri henüz boş. Dokuz makas sevk edildiği sonucu çıkarılamaz.

## 3B denetimi

417’de ortak akstaki üst U profilini dışa aktarılan yüz koordinatlarıyla karşılaştırdık. ana74-753 içinde tam sol üst U ile ayrıca aynı eğimin üst kesimi, cumba74-0 içinde alt kesimi var. Tam profilin her dörtgen yüzünün başlangıç ve bitiş kenarları, kısa parçaların dış kenarlarıyla çakışıyor. Ara kenarları da birbirine eşit. 13 yüzün 13’ünde aynı gösterim tekrarlanıyor. 381,5 cm yatay aks mesafesini eğimli U uzunluğu olarak kullanma. Bu inceleme alt başlığa, bağlantı ayrıntısına veya tüm makas elemanlarına genellenemez.

## Karar bekleyen nokta

39B8E1’in Y 753 cm’deki özel baş ve 39C178’in Y 878,5 cm’deki dış cumba başı olması konum, eğim, ölçü ve adede dayanarak güçlü olasılık. Çizimde özel baş adı bu aksa açıkça bağlanmıyor. Firmadan bu yorumu teyit et. Sonrasında ortak üst U, cumba eğimi, aşık bağlantıları, mesnetler, montaj ve metrajı birlikte sınamak gerekir. Bu aşamada program, müşteri planı ve sevk hesabı değiştirilmedi. Statik veya imalat onayı verilmedi.

## Kanıt ve kapsam

Önceki [417 denetimi](2026-12-30-plan-studio-417.md) sürüyor. Bu incelemenin kapsamı tek yapının zemin ve çatı birleşimi. Ön görünüş ve planı karşılaştıran ekran 340, 736 ve 1024 pikselde denendi. Mimar, mühendis ve yapı kontrolü incelemeleri yapıldı. Yerel kaynaklar çalışma alanına göre aşağıda. Çizim, kişisel dosya veya müşteri arşivi depoya eklenmedi.

- work/tuna74/source.dwg · 8d2873b59c00adffe9d1d53a3ccc06376c5539635bc193e591d36a86ecc40d8f
- work/tuna74/source.dxf · 65874c068b2cfcab4bfd28ca156e7a23b7b2ec326b678a2296fb00530a049ae1
- work/tuna74/source.xlsx · 1070ae72a89f770ae40d38cf6a040d62fab3bbc044d6ae4c8948e26615488ae3
- outputs/Tuna74-proje.json · 424b8ad3b8c1bbbe4307141948dd2c8580722da815f1c62e155f4cebcd3dc5b9
- outputs/Plan-Studio-417/Plan-Studio-417.html · edcd24be6df313e5d3d198c5372abbcebc76d8f66af104b5e7101e4cbe23b2c2
- work/ps417/makasGeo.json · 648b2dcdf8f25e312f6e0d4fd9be898a3691777e12caae386ab0a44b9e61530e
