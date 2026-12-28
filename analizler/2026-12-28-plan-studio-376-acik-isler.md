# Plan Studio 5.9.376 · Açık işler ve kontrol sırası

28 Aralık 2026 · DEV-KONTROL-376 · 8 katalog yapısı, 12 kat ve ayrı SP251 zemin örneği. Kaynak sürüm 5ae0d88. İmalat ve uygulama onayı verilmedi.

[Ölçüm aracı](../tests/plan-studio-376-acik-isler.cjs) uygulamanın güncel kat ve montaj tablosunu, imalat kontrolünü, kontrol notlarını, 3B sahnedeki kiriş kimliklerini ve ayrı montaj adımlarını karşılaştırır. Eski raporun yedi yapı toplamı kullanılmadı. P531 dahildir. İstenen kapsam dışındaki 82 m² örnek hariçtir. Projeler değiştirilmedi.

**Katalog sonucu** 601 panoda 242 net kesim teyidi açık. Bunların 47 tanesine 35 satırda sevk miktarı yazılıyor. Kimlikler eşleştirildi. Liste yerleşim adedinden geliyor. Kesim veya sevk onayı çıkarılamaz. 114 makas yerleşimine 95 ayrı üst başlık adımı düşüyor. 19 farkı parça siparişi olarak yorumlamayın. 43 kirişin tümü 3B sahnede kaynak kimliğiyle bulundu, montajda 17 grup oluştu. Gruplama tek başına gövde kaybı sayılmaz.

| Yapı | Kat | Kesim bekleyen / pano | Sevk yazılı adet | Üst başlık / yerleşim | 3B kiriş / liste | Atlanan iniş | Omega kenar / merdiven |
|---|---|---:|---:|---:|---:|---:|---:|
| P511 | Zemin kat | 7 / 30 | 0 | 9 / 10 | 2 / 2 | 0 | 0 / 0 |
| P538 | Zemin kat | 13 / 52 | 2 | 13 / 13 | 3 / 3 | 0 | 0 / 0 |
| P528 | Zemin kat | 27 / 72 | 8 | 18 / 18 | 1 / 1 | 0 | 0 / 0 |
| P531 | Zemin kat | 17 / 70 | 4 | 14 / 14 | 1 / 1 | 0 | 0 / 0 |
| P717 | Zemin kat | 18 / 43 | 0 | 0 / 2 | 6 / 6 | 0 | 1 / 0 |
| P717 | 1. kat | 21 / 46 | 2 | 0 / 7 | 3 / 3 | 0 | 2 / 0 |
| P718 | Zemin kat | 9 / 36 | 3 | 3 / 3 | 6 / 6 | 0 | 1 / 1 |
| P718 | 1. kat | 12 / 43 | 3 | 9 / 10 | 3 / 3 | 4 | 0 / 0 |
| P724 | Zemin kat | 32 / 57 | 8 | 0 / 0 | 2 / 2 | 0 | 0 / 0 |
| P724 | 1. kat | 33 / 56 | 7 | 15 / 15 | 4 / 4 | 1 | 0 / 0 |
| P725 | Zemin kat | 22 / 45 | 2 | 0 / 8 | 9 / 9 | 0 | 2 / 2 |
| P725 | 1. kat | 31 / 51 | 8 | 14 / 14 | 3 / 3 | 8 | 1 / 0 |

Ara kat · net boy, net en, boşlukta duvar uyarısı sırasıyla P717 7/1/4, P718 6/1/1, P724 9/2/4, P725 9/1/1.

## Çalışma sırası

**01 · Kirişleri ve makasları aynı kaynaktan izle** (Program) Önce SP251’in beş kirişini ele al. Ayrı çatısı olan verandada açıkça kapatılmış parçayla eksik tanımı ayır. Her kaynak için bir gövde, doğru kat ve izlenebilir montaj karşılığı ara. Katalogdaki 43 eşleşmeyi koru. Makasları kimlik, aks ve çatı bölgesine göre karşılaştır. Üst başlık farkını yeni makas adedine çevirme.

**02 · Kesimi açık panoların sevk durumunu ayır** (Program) 47 açıklıklı panonun adedi yerleşimden geliyor. 35 toplu satırda 19 kapılı ve 28 pencereli pano var. Kesim ve açıklık teyidi olmadan kesin sevk izlenimi veren gösterimi ayır. Hesaplanan ihtiyacı, manuel kayıtları ve tedarik bilgisini kaybetme. Plan, imalat, montaj ve Excel’i birlikte karşılaştır.

**03 · Net kesim ve ürün eşlemesi** (Atölye) 242 kaydın 195’i dolu pano. 157 özel, 23 yarım ve 15 diğer dolu pano. Kalan 47 kayıt ikinci maddede sayıldı. Ürün ve görünen ölçü birlikte ele alındığında 129 farklı satır tipi çıkıyor. Tek bir sabit pay düşme. Açıklık boşluğu, kanat, kör kasa, et kalınlığı, EPS, birleşim tipi ve sipariş kapsamını ayrıca teyit et.

**04 · Ara kat ve merdiven** (Projeye bağlı) Dört dublekste 31 şase boyu, aynı şaselerin beşinde ayrıca en, 10 üst duvar geçiş uyarısı var. Sahanlık, rıht, baş mesafesi, boşluk, ankraj ve bağlantı ayrıntıları gerekli. Şematik merdiven ve korkulukların profil, kesim ve bağlantı bilgileri açık.

**05 · Omega uçları ve birleşimler** (Atölye) Yedi profil kenarı uyarısı ile üç merdiven kesintisi aynı parçaya ait olabilir. P528 ve P718’deki iki uzun hat için ara mesnet veya tek parça kararı, uçta hangi yüzün esas alınacağı ve stok seçimi gerekli. SP251’deki 10 cm farkı başka işe aktarma. Özel ve ters tavanda 60 cm aralık korunacak. Mini H kararını aralık değerinden çıkarma.

**06 · Çatı, sac ve yağmur suyu** (Projeye bağlı) 13 otomatik iniş atlanmış. P528’de iki iç oluğun dört aday noktası ve P531’in kısa oluğu ayrı. Çatı kaplaması, iç dere, mahya, aşık uçları, bindirme, kesim, U ve Z profiller, kiriş ucu ve makas mesnetleri tek tek doğrulanmalı. Statik yeterlilik ayrı bir inceleme.

**07 · Zemin tesisatı ve elektrik** (Projeye bağlı) Mutfak ile banyo cihazlarının kesin ürünü, çıkışları, derinlikleri, kotları, eğimleri ve beton geçişleri gerekli. Üst kat için ilave su planı istenmedi. Elektrik işaretleri örnek yerleşim. Aydınlatma adetleri, devreler, hatlar ve pano bağlantıları uygulama için doğrulanmalı.

**08 · Maliyet ve sipariş** (Atölye) Ürün fiyatları, özel pano, kapı, PVC, eşik, profil, cam, donanım ve işçilik girdileri gözden geçirilmeli. Bağlantı, vida, çatı ve fire hesaplarını gerçek siparişle karşılaştır. Eksik fiyatı sıfır kabul etme.

**09 · Arayüz ve dubleks sunumu** (Program) Üst kattan tesisata geçip vazgeçince katın korunması, Kütüphane ile Tefriş erişimlerinin ayrımı ve elle taşınmış ölçüleri sıfırlayan komutun açıklığı yeniden sınanmalı. İki katın iç yerleşim görüntüsünü aynı sunuma ayrı kameralarla ekle. Kaydetme, iptal ve eski projeyi açmayı denetle.

**10 · Çıktılar ve eğitim** (Teslim) Son tam katalog paketleri 372’de. Yeni 376 proje klasörleri uygulama ve proje verisi içeriyor. Kontrollerden sonra A3, müşteri PDF’si, telefona uygun 9∶16 sunum, imalat Excel’i ve bağımsız montajı birlikte yenile. Gerçek telefonda ve diğer bilgisayarda doğrula. Kullanım kılavuzu kullanıcı talebiyle beklemede. Süreç netleşince komut ve kural değişiklikleriyle birlikte sürdür.

## Yapı ve kat notları

SP251 sayıları katalog dışında. Aşağıdaki sayım 376 başlangıç durumudur. Son kararla üç ön omega ucunda AutoCAD dış yüzü uygulanacak. Adım ve son aks korunacak.

**SP251 · Zemin · İki veranda arasındaki ara kiriş ve çevresi** Sağ ara kiriş ile dış sınırlar aynı modelde incelendi. İmalattaki beş veranda kirişinin hiçbiri 3B gövde olarak üretilmiyor. Özellikle wall19 iki verandaya ait tek ortak kiriş. Duvar panosu ve ikinci kiriş üretme. Aksı 125,50 cm, net açıklığı 115,50 cm, sevk boyu 1.255 mm. Üst profil yönü ile duvar ve dikme tarafındaki oturma kotları teyit bekliyor.

**SP251 · Zemin · Ön kirişte üç omega ucu** Ön kenar wall22. X507 → X632,50 → X758 cm korunacak. 178,25 cm iç yüze, 188,25 cm dış yüze kadar. AutoCAD çizgisi ve atölye kesimi ayrı. 1.780 mm hesaplanan değer. Atölye detayı olmadan kesime gönderme.

**SP251 · Zemin · Çatı, stok ve ürün bilgisi** Ana çatıda 8, üç sundurmada 11 makas yerleşimi var. Ayrı üst başlık adımı yok. Dört bölgenin aşıkları, 6 dirsek açıklığı uyarısı ve pano sistemi ile yalıtım seçimi gözden geçirilecek. Arşiv listesinde 8 × 2.500 ve 2 × 3.800 mm, modelde 7 × 2.500 ve 2 × 3.660 mm var. 39 pano için üretim türü ve açıklık kontrolleri sürüyor.

**P511 · Zemin · Ön beşik ve giriş** 10 makas yerleşimine karşılık 9 ayrı üst başlık adımı var. Ön beşik ve ana çatı kesişiminde iki kaydı aynı aksa düşme açısından denetle. Sağ saçak kotunu kendi makas kesitiyle karşılaştır. Serbest bölme ucunu, veranda referansını ve 6,22 m iç dere sacının kesitini, açınımını ve bindirmesini doğrula.

**P538 · Zemin · Ölçü zinciri ve kısa makas** Üst zincir 1.047 cm, dış toplam 1.014 cm. Model toplamı esas alıyor. Kısa makas planda 449,5 cm, arşiv detayında 450 cm. Giriş uzantısı 125 cm, veranda 124 cm. Sol terasın ölçüsü, teras kapısı, giriş destekleri, aşık uçları, U başlık ve dere birleşimleri teyit bekliyor. 8 ana, 3 kısa ve 2 giriş makası yerleşimi korunuyor.

**P528 · Zemin · Cumba, geçiş ve tahliye** 1.391 / 1.390 cm ölçü zincirini, 666 / 666,5 ve 440 / 444,5 cm farklarını doğrula. İki cumba üzerindeki örtü, açılı pano, doğrama ve mesnetler açık. Öndeki iki direğe inen karga burnu korunuyor. Kiriş altı geçiş 205,40 cm. Veranda omegası 6.170 mm. İki iç oluktaki dört aday iniş alt örtüyü kesiyor. Yeni tahliye güzergâhı gerekli.

**P531 · Zemin · M10 mesnedi ve alçak geçiş** Sağ karga burnu korunuyor. M10’un tek dudak teması, kiriş altındaki 199,39 cm geçiş ve kapı hareketi birlikte kontrol edilmeli. CAD ve katalog zarfı arasında ende 5 mm, derinlikte 50 mm fark var. Cumba kısa oluğu, iç dere sacı, cumba kesimi ve giriş basamakları doğrulanmalı.

**P717 · Zemin · Sundurma ve geçiş** İki giriş makası yerleşimine karşılık ayrı üst başlık adımı yok. 763 × 846 cm zarf ile 762 × 847 cm zinciri, yaklaşık 126 cm giriş çıkmasını, platformu, basamakları ve iki kattaki 160 × 200 cm sürme kapı kabulünü doğrula.

**P717 · Üst · Kırma çatı** Yedi makas yerleşiminin üst başlık adımları, aşık yerleşimi, altı baş makas omegası ve ilgili Z sacları açık. Kenara yakın üç omega iki kata dağılmış. Bu katta iki tane var.

**P718 · Zemin · Balkon altındaki ön sundurma** Ön sundurma taşıyıcıları makas toplamına dahil edilmemiş. Sağ girişin üç makası, iki dış direği ve dışa eğimi koru. Ön kiriş altı 231,48 cm, sağda 231,54 cm. Balkon birleşimi, yan Betopan bitişleri, merdiven kenarı ve 6.175 mm net veranda omegası için mesnet ve kesim kontrolü gerekiyor. Programın yuvarladığı boy 6.180 mm.

**P718 · Üst · Makas aksları ve banyo** Ç04/M01 için ayrı üst başlık adımı yok. 758 ve 768 cm akslarını birlikte incele. Banyo bölmesinde 261 cm yerine 258 cm kabulü ve dört yağmur inişi açık. Daha önce düzeltilen örtü birleşimini ve yeşil alçıpanı değişiklik sonrası yeniden kontrol et.

**P724 · Zemin · İki katlı sol cumba** Dikdörtgen şase cumbayı kapsamıyor. Çıkma taşıyıcısı, balkon altı, örtü ve metrajı doğrula. Plandaki 75 + 5 toplamı 80 m², yazılı değer 78 m². Kiler bölmesi teyit bekliyor. Zeminde 0 / 0 makas sayımı çatının tamamlandığı anlamına gelmez.

**P724 · Üst · Özel pano ve balkon** w3 üzerinde 133,5 cm pencereli pano için fabrika teyidi gerekli. Balkonlar 10 + 5 m², yazılı toplam 11 m². Üç duvar orta noktası için şase uyarısı, açıklığa gelen bir yağmur inişi ve cumba üst örtüsünü incele.

**P725 · Zemin · Giriş ve arka çıkma** İki sundurmanın sekiz makas yerleşimi için ayrı üst başlık adımı yok. Katalogda dört ön direk, modelde altı. Giriş beton sınırı ve arka merdiven çıkması için kullanılan 126 cm ilaveyi doğrula. İki merdiven kenarı omega ucunun mesnedi açık.

**P725 · Üst · Balkon kenarı ve su aktarımı** Üst kattan alt çatılara su aktarımını, sekiz iniş yerini, kenara yakın profili ve balkon ile yan sac ve levha bitişlerini kontrol et.

## Arşivde kapanışı yeniden doğrulanacaklar

Eski kayıtlar 376’da yeniden üretilmiş hata sayımına dahil değildir. Bazıları proje kabulü, bazıları eski denetim veya ürün isteğidir.

**Örnek projeler** Tek kat örneğinde 60 cm düzende banyo dudağı 9,5 mm taşıyor. Alaplı M2 ve P2 mesnet uyarısını ayrıca doğrula. SP255 ve SP263 için ilk aks önerileri test kopyasında denendi. Arşivdeki 50 cm ve onaylı özel sevk boyları başka yapılara taşınmayacak. SP264’ün 60 cm tercihi kendi kaydında korunmalı.

**Eski pano ve mesnet kayıtları** 254 ve 316 m² örneklerinin pencere taşmaları, sekiz pano eni uyarısı, 15 cm profil ve tek panolu 115,50 cm yerleşimin kesim karşılığı. Kısa balkon panoları, giriş dolgusu, açıklık üstü makas desteği, elle dizilen cephe ve e107 mesnet kaydını ilgili örnekte tekrar sınamak gerekiyor. DEV-PENCERE-328, DEV-KESIM-327, DEV-011.

**Atölye birleşimleri** U ve flanş ölçüsü, et kalınlığı, delik, ankraj, geçme sırası, duvar ucu, aşık uç detayı, 72,4 mm makas başlık açıklığı ve ikinci cumba orta makası. Baş makas Z, açılı cumba H, dış duvar U, dikme yüzü, ekli mahya bindirmesi, ortak boy ve vida dağılımı. DEV-U-TEYIT-338, DEV-UC-335, DEV-CUMBA-MAKAS, DEV-ASIK-UC, DEV-L-CATI-Z, DEV-OZEL-MAHYA-EK.

**Eski Excel karşılaştırmaları** Çavuşoğulları düz H dağılımı ile 100 mm omega farkı, Zey dört çektirme U, Boardex şerit kaynağı ve alın V adedi, şilte paket farkı ve özel mahya stoğu arşivinde kapanış doğrulanmalı. Önceden kapatılan ortak OSB kesimi ve 311 cm cumba ölçüsünü yeniden açma.

**Ürün, teklif ve proje ayrıntıları** Fıratpen ve özel sac kapı üretici detayları, çift açılır PVC kapı, Rize 14,4325 m makas ve travers fiyatı, şömine geçişi ve ferforje ayrıntıları. Bayburt şase ve sahanlık, diğer eski işlerde revizyon ve sipariş kapsamını kendi dosyasında doğrula. DEV-JOIN256, DEV-RIZE-FIYAT-309, DEV-PROJE-DETAY-309, DEV-SASE-TEYIT-303.

**Eski arayüz ve uyumluluk** Elle girilen, eski veya çok kaynağa bağlı sabit ölçülerin güncelliği, sade planda tek aks kapatınca görünüm değişimi, yalnız görünümde kontrol sayacının yenilenmesi, AutoCAD ölçü akışı, dar ekran ve eski test uyumu kontrol edilmeli. SketchUp profil denemesi ve Rayon toplu lisansı ayrı geliştirme talepleridir. DEV-OLCU-KAYNAK, DEV-178, DEV-TEST-UYUM-305, DEV-093, DEV-184.

## Yeniden denetleme

PS_CATALOG değişkenini yerel Standart-Projeler klasörüne ayarla. İsteğe bağlı PS_EXTRA ayrı proje HTML’ini, PS_CHECK_FILE yerel özet dosyasını, BROWSER_PATH çevrimdışı tarayıcıyı ve PS_REVISION sürümü belirtir. Playwright ortamında `node tests/plan-studio-376-acik-isler.cjs` çalıştır. Test yalnız okur. Kimlik denetimi ve çalışma testi geçse de raporda açık bulgu kalabilir. Toplamları yeni sürüme sabitleme.

Yerel belge ve 372 kaynak kontrol notlarındaki tasarım kabulleri ayrıca incelendi. 372 ile 376 katalog JSON dosyaları aynı. Karşılaştırma, müşteri arşivinin son revizyonu veya diğer bilgisayardaki çizim durumu hakkında karar vermez. Yerel dosyalar Git kapsamına alınmadı. [SP251 kaydı](2026-12-28-sp251-veranda-omega.md) · [376](2026-12-28-plan-studio-376.md) · [372](2026-12-27-plan-studio-372.md).
