# SP251 · Zemin kat · Veranda 2 ön şeridinde ara omega

**[377 güncellemesi](2026-12-28-plan-studio-377.md)** · Üç uç dış yüzde. 125,50 cm adım korundu. Aşağıdaki 178,25 cm, iç yüzler arası açıklıktır. Yeni yerleşim 188,25 cm. O27 birleşimi ve kesim açık.

28 Aralık 2026 · DESKTOP-C19QNV8 · SP251-VERANDA-10 · Plan Studio 5.9.376 (`781436c`)

## 28 Aralık 2026 · Kullanıcı kararı ve sağ ara kiriş

**SP251-VERANDA-AKS kapandı.** Kullanıcı standart 125,50 cm ile devam edilmesini istedi. Veranda 2 ön şeridi X507, X632,50, X758 olarak kalır. DXF’teki X763 ve 130,50 cm son aralık kaynak farkıdır. Bu projede son hattı sağa kaydırma. İlk aksın net yüzden mesafesi solda 120,50 cm, sağda 125,50 cm. Soldan 125,50 cm ilk aks girmek bütün diziyi 5 cm kaydırır. Otomatik düzeni koru. Diğer projelere bu başlangıç koordinatlarını taşıma.

**SP251-KIRIS-19 açık.** Kullanıcının işaretlediği sağ yatay hat Veranda 1 ile Veranda 2 arasındaki tek ara kiriştir. Y376,50 üzerinde b4 (X763) ile b16 (X888,50) arasındaki wall19, iki mahalde de aynı kimlikle beam=true ve inner=false. Ortak kenar duvar panosu veya duvar birleşimi sayılmaz. Çizim karşılaştırmasındaki nötr gri sınırlar eleman türünü ayırt ettirmiyordu. Ön kenardaki wall22 ve bu ara kiriş ayrıdır.

- Standart hesapta aks 125,50 cm. Duvar ve direk taraflarında 5’er cm ile net 115,50 cm. Yükleme hesabı beam:wall19 için bir kere 100 × 100 × 1.255 mm veranda kirişi üretiyor. 100 mm sevk payı bu kirişe aittir. Ara omeganın ucuna uygulanmaz. Aynı hattın üst profili için omega:wall19 yön kontrolü ayrıca açıktır.
- Plan Studio 376’ta ilgili iki veranda da ayrı çatı bölgelerine bağlı. PlanVerandaBeams.build bu mahalleri atlıyor. Çatı bölgelerinde verandaMembers için kiriş seçimleri etkin değil. İki yol da ayrı ara kiriş gövdesi üretmiyor. 3B montaj parça türlerinde beam kaydı yok. Bu durum doğru olan aks kararıyla kapanmaz. Sonraki kontrol, gerçek mesnet kotu ve yönünü kaynakla karşılaştırıp 3B, montaj ve metrajda aynı kirişin yalnız bir kez oluşmasını doğrulamak.
- [Ortak hesap testi](../tests/plan-studio-376-veranda.cjs) L biçimli veranda, ortak ara kiriş ve komşu mahalde ilk aksın iki yönde bağımsızlığını denetler. 376 ana testi ile birlikte geçti. Yerel SP251’in altı mahali ve 11 gerçek koordinatıyla da denendi. Sadece verandanın ilk aksı denemede değiştirildiğinde diğer sekiz hat sabit kaldı. İçeride ilk aks değiştirildiğinde veranda dizisi değişmedi. Özgün projeye kayıt yapılmadı. Yerleşim zaten istenen biçimde olduğundan 376 uygulama dosyaları değişmedi.
- SP251-VERANDA-10 kapsamında ön ara omeganın 10 cm uç farkı, kiriş üstüne oturma ve kesin kesim teyit edilmeli. 125,50 cm kararı yalnız aks aralığı içindir. Arşivdeki stok listesiyle model arasındaki 3.800 / 3.660 mm ve 2.500 mm boy adedi farkları ayrıca incelenmeli. İmalat veya montaj onayı verilmedi.

## İlk karşılaştırma

Veranda önündeki üç omega çizgisini AutoCAD ve Plan Studio’da yan yana inceleyip 10 cm farkı açıklamak. Bu inceleme kaynak projeyi, programı, metrajı veya imalat kuralını değiştirmedi. İncelenen dosya 266 kayıtlı proje kopyasıdır. Güncel müşteri revizyonu olduğu varsayılmadı.

## Sonuç

Her üç çizgi salonun dış yüzünde başlıyor. AutoCAD, veranda dış sınırına kadar uzanıyor. Program, ön kenarı 10 cm genişliğinde bir kiriş olarak hesaplayıp iç yüzünde duruyor. Farkın tümü ön uçta. Üçüncü hattın 5 cm yatay farkı ayrıca incelenmeli. Diğer sekiz omega hattının aksları ve iki ucu eşleşiyor.

| Soldan hat | DXF çizgi / ölçü kimliği | X CAD / 376 | Ortak Y başlangıcı | Y bitiş CAD / 376 | Boy CAD / 376 |
|---|---|---|---|---|---|
| 1 | 39DFA8 / 39DFA9 | 507 / 507 | 632,50 | 820,75 / 810,75 | 188,25 / 178,25 |
| 2 | 39DFC1 / 39DFC2 | 632,50 / 632,50 | 632,50 | 820,75 / 810,75 | 188,25 / 178,25 |
| 3 | 39DFD1 / 39DFD2 | 763 / 758 | 632,50 | 820,75 / 810,75 | 188,25 / 178,25 |

## Tekrar kontrol edilecek veriler

1. DXF model alanında Duvar Omegası Yerleşim Planı paftası. Birim etiketi milimetre olsa da tam pano 125,50 ve duvar 10 çizim birimi. Ölçüleri gerçek pano geometrileri ile kontrol edip 1 çizim birimini 1 cm al. Plan yerel koordinatlarında X = DXF X − 145785,95026 ve Y = −DXF Y − 207836,90381. Bu, paftayı üstten aşağı okuma dönüşümüdür. Yatay ayna veya uzatma yok. 11 LINE ve eşleşen DIMENSION uçlarını karşılaştır. 39DFE1 çapraz ölçüyü bu gruba katma.
2. Ön veranda dış çizgisi 39DAFF ve sağ ön köşe direği 39DB02. Direğin iç ve dış sınırları 810,75 ve 820,75. İki sınırın ortası 815,75. Montaj ve Elektrik, Makas Yerleşim ve Tavan H paftalarında da aynı dış kontur ve köşe direği var. DXF’te kirişin ayrı birleşim kesiti bu paftadan çıkarılamıyor.
3. 376’da projeyi aç. Tavan planı → 60 mm omega yerleşimi → Standart. 10 cm kalınlığındaki wall5 aksı 627,50 ve dış yüzü 632,50. wall22, b7 ile b17 arasında 815,75 aksında, 10 cm genişlikte. PrefabOmega60 içe doğru yarım genişlik düşüyor. Sonuç 815,75 − 5 = 810,75. Dış sınır 815,75 + 5 = 820,75. Programın omega önizlemesi ile 3B denetimindeki 11 çizginin koordinatları aynı çıktı. Ön kenar için O27 saçak omegası da 815,75 aksında.
4. Program sağ kenardaki 888,50 aksından 5 cm içerideki 883,50 yüzünden başlayarak 125,50 cm adımla 758, 632,50 ve 507 akslarını buluyor. AutoCAD’de sağdaki çizgi 763’te, sağ duvar ekseninde. Son aralık 130,50 cm. İlk iki çizgiyi kaydırmak farkı çözmez.
5. Mimar, mühendis ve yapı kontrolü incelemeleri aynı üç ucu ve son aks farkını doğruladı. Yerel karşılaştırmada DXF pano ve dış sınırları, 11 gerçek LINE, programın omega önizlemesindeki duvar ve hat koordinatları kullanıldı. Kesik iç yüz, karşılaştırma kılavuzudur. Tüm kat ve ön şerit 320–1024 pikselde kontrol edildi. Görseller ve müşteriye ait dosyalar yerelde kaldı.

## İlk incelemedeki açık karar

Programda net 1.782,5 mm ve yuvarlanmış 1.780 mm kesim görünüyor. Eski CSV’de de 6–8 sıra numaraları aynı. İmalat listesindeki stok boyları bu üç hattın atölye kesimini tek tek doğrulamıyor. DXF’teki 188,25 cm yerleşim ölçüsü ile kesim boyunu ayrı tut. Profilin ön kiriş üzerindeki oturmasını ve üçüncü hattın duvar eksenine bağlanma biçimini ölçülü detayla doğrula. Toplu 10 cm ekleme veya otomatik aks kaydırması yapma.

## Yerel kaynaklar ve SHA-256

- `work/sp251.dwg`　`104a329fb208f5538b2937ce577f184ecf5b2cc4b5d708efab40258534065eec`
- `work/sp251.dxf`　`f37d6e2357fe1c1a8bf24d3ba4793ac1ce64eeb0725653f38f745e746ce69803`
- `work/sp251.xlsx`　`fc12bcd7308dc3d92c4283db3f7dd9855f0973a1680d016ea8e17c71475ba947`
- `outputs/SP251-Proje-266.json`　`daa013e5c9d3d6f35a9e8398f217953a8c845978572d0bc267353ca18fc0464e`
- `outputs/SP251-Omega-266.csv`　`a0b272793f806b31142826347d8257df01e19be8f8b9e46da338166de1babd4d`
- `outputs/Plan-Studio-376/Plan-Studio-376.html`　`9c36a5e24ae26c634e6927c397c59e269b0ca53d049040953957cb39e7b4b450`
