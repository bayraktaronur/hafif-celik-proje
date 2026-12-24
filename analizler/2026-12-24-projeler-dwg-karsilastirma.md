# PROJELER.dwg karşılaştırması · Plan Studio 5.9.308

24 Aralık 2026 · DEV-PROJELER-308 · İnceleme tamamlandı. Uygulama, proje ayarları ve CAD kaynağı değiştirilmedi. Bu kayıt malzeme kontrolü içindir. Kesim ve bağlantı onayı içermez.

## Kaynak ve yöntem

Masaüstündeki PROJELER.dwg dosyasının kopyası AutoCAD 2026 ile DXF’e çevrildi. Orijinalin işlem öncesi ve sonrasındaki SHA-256 değerleri aynı. Modelde 3.215 ana nesne, 1.145 blok yerleşimi, 434 ana yazı ve 121 ölçü var. Yerleştirilmiş bloklarda ayrıca 113 yazı okundu. Boş kağıt alanları, kullanılmayan blok tanımları ve beş paftanın dışındaki dört ferforje bloğu ürün sayımından ayrıldı.

Dosyanın birim bayrağı mm. Ana modelde tam pano 125,5 × 10 birim, yarım pano 62,75 × 10 birim ve antette duvar 100 mm olduğundan 1 birim 1 cm yorumlandı. Geometriye bakmadan otomatik ölçek uygulamayın. Antet toplamı 1.591 m². Alanlar yeniden hesaplanmadı.

## Ortak şartlar ve program davranışı

- Beş antette de iç ve dış duvar 100 mm ve karkaslı panel. Dosyaya özgü bu şart diğer projelerin 60 mm iç bölme seçimini değiştirmez. 250 ve 300 cm yükseklikler, karkaslı pano, beşik çatı, boyalı sac, OSB, nem bariyeri ve membran seçenekleri mevcut.
- Beş paftada iç ve dış H’ler 1,2 mm ve dübelli. [İç H sınıflandırması](../taslaklar/odak-atolyesi/single-engine.js#L1704) dübelsiz döndü. Bazı dış dönüşler de dübelsiz olabiliyor. Proje koşulu, sac kalınlığı, kulak ve dübel ayrı veri olmalı. Makasa oturma koşulu korunmalı.
- Tüm iç kapılar barelli. [Amerikan kapı reçetesi](../taslaklar/odak-atolyesi/single-engine.js#L8883) takıma genel iç kapı kilidi ekliyor. Barel seçimi doğrulanamadı. Hazır Amerikan 80 × 205 cm. [Maliyet eşlemesi](../taslaklar/odak-atolyesi/single-engine.js#L9292) belirli 2800 mm pano ve 205 cm kapı durumlarını kapsıyor. Özel ölçülerde maliyet satırı ve birim fiyat ayrıca kontrol edilmeli.
- [Pano üretim ayarları](../taslaklar/odak-atolyesi/panel-production.js), [çatı renkleri](../taslaklar/odak-atolyesi/roof-project-finish.js), [tefriş](../taslaklar/odak-atolyesi/plan-library-core.js), [makaslar](../taslaklar/odak-atolyesi/steel-truss.js), [montaj paftaları](../taslaklar/odak-atolyesi/roof-mount.js) ve aktif sürümün 88 bağlı betiği tarandı. Stok deposu veya saha mevcudiyeti araştırılmadı.
- Antette nakliye ve vinç ile montaj ekibinin yemek ve yatak giderleri alıcıya ait. Kapıda alıcı seçimi var. Aynı mantık iş kalemine genişletilebilir. Beton hazırlık alanında iki seçenek birden yazılı. Durum varsayılmadı.

## Proje bazında bulgular

Aşağıdaki kimlikler AutoCAD nesne numaralarıdır. Bir satırda aynı konuyu gösteren birden fazla nesne olabilir. Adet ve maliyet listesi olarak kullanılmamalı.

### İşçi yatakhanesi · 470 m²

- **Makas arası travers** · Eksik — Paftada travers açıkça isteniyor. Çatıdaki iki makası birbirine bağlayan parça için ayrı yerleşim, parça kodu ve metraj bulamadım. Profil, bağlantı ve adet belirtilmemiş. (511F32C)
- **10 adet 72 × 198 cm etiketi** · Kısmi — WC ve duşta beşer kapı var. Genel not “standart” diyor. Özel ölçü girilebiliyor. Kanat, kasa ve boşluk ölçüsü ile barel tipi ayrı teyit edilmeli. (511B46C 511B46D 511B46E 511B46F 511B470 511B4B5 511B4B6 511B4B7 511B4B8 511B4B9)
- **5 alaturka WC taşı** · Eksik — WC bölümünde beş yer taşı bloğu var. Kütüphanede klozet ve asma klozet var. Alaturka taş için ayrı plan simgesi bulamadım. (51053C1 51053C2 51053C3 51053C4 51053C5)
- **Elle yazılmış üç ölçü** · Teyit — Çizgilerin ölçüsü 130,5 / 125,5 / 125,5 cm. Etiketler 131 / 126 / 126. Pano hesabına yuvarlanan değerleri taşımayın. (5105659 510565D 5105662)
- **Çatı rengi RAL 9002** · Eksik — Bu kod boyalı çatı sacına ait. Programın hazır çatı paletinde 9002 yok. 9016 farklı bir kod. Sac kapının RAL 9001 rengi korunmalı. (51052A4 511F365)
- **H profili ve kilit şartı** · Teyit — Hem iç hem dış H için 1,2 mm sac ve dübel isteniyor. İç kapılarda barel şartı var. İki koşulu da siparişte kontrol edin. (511F32A 511F328)
- H ve kilit şartı için DWG kayıtları 511F32A 511F328.

### Yemekhane · 181 m²

- **İdari yemekhaneye servis** · Eksik — 125,5 cm pano içinde planda 100 cm açıklık ve iki tarafta 12,75 cm pay var. Alt kot ve yükseklik belirtilmemiş. Üst üste duran tam pano bloğunu ayrıca saymayın. (511D17F 511D182 511D185 511D193)
- **İşçi yemekhanesine servis** · Eksik — İkinci açıklık da 100 cm. İki açıklığın kotu ve kasa detayı netleşmeden cam, kanat ya da tam pano siparişi üretilmemeli. (511D18E 511D190 511D191 511D17D)
- **Aynı hatta 6 kolon** · Kısmi — 6 adet 10 × 10 cm kolon bloğu var. Veranda direği tanımlı. İç mekândaki hattı, kolonları ve bağlantılarını birlikte yöneten ayrı bir araç bulamadım. Et kalınlığı yazmıyor. (5109CB9 5109CBA 5109CBC 5109CBD 5109CE7 5109CE8)
- **Soğuk hava deposu · 8 m²** · Teyit — Bu bir mahal adı. Özel panel, soğuk oda kapısı ya da soğutma cihazı tarifi yok. Yalnız isimden ürün ve maliyet çıkarılamaz. (5109DF5)
- **Çift kanatlı sac kapı** · Var — İki adet 160 × 200 cm notu var. Bu tip ve ölçü zaten mevcut. Çatı RAL 9002, kapıdaki 9001 seçimiyle karıştırılmamalı. (511D3D1 511D3D2 511D3D3 511D3D4)
- **4 adet on kişilik masa** · Kısmi — Masa ve sandalyeler ayrı çizilebilir. Hazır dört ve altı kişilik yemek masalarının yanına sekiz ve on kişilik takım eklenebilir. (5109DF9 5109DFB 510A0D5 510A0D6)
- H ve kilit şartı için DWG kayıtları 511F33D 511F33B.

### Misafirhane · 316 m²

- **8 üst üste pano çifti** · Teyit — Sekiz konumda “100 LÜK T.PANO 1” ve “100 LÜK TAM PANEL” aynı dikdörtgeni kaplıyor. 16 blok, 8 farklı konum. İkisini ayrı sipariş saymak hatalı olabilir. (511AEED 511AEEE 511AEF6 511AEF7 511AF13 511AF14 511AF33 511AF34 511AF3C 511AF4B 511AF73 511AF74 511AFC6 511AFC7 511AFD0 511AFD1)
- **3 adet 200 × 210 cm S.K** · Teyit — İki veranda ve salon çevresinde bu etiket görülüyor. Blok adı 200X210YEN. Kısaltma tek başına sürgü tipini, malzemeyi veya kanat düzenini kanıtlamıyor. (511B057 511B059 511B05B 511B058 511B05A 511B05C)
- **2 sabit pencere · 60 × 180 cm** · Kısmi — P5 sabit pencere başlangıçta 50 × 180 cm. Özel ölçüyle 60 × 180 girilebiliyor. Aynı ürün için ikinci bir sistem kurmak gerekmiyor. (511AF17 511AF18)
- **Karkaslı panel ve taş yünü** · Kısmi — Taş yünü panel türü sütununda. Programda karkaslı pano mevcut. Bu malzemeyi bütün duvar panolarına bağlayan seçim yok. Kalınlık ve yoğunluk belirtilmemiş. (511F171 511AEDE 511F16E 511F316)
- **Şömine ve baca işverene ait** · Kısmi — Şömine, baca, tuğla ve yalıtım işverene bırakılmış. Planda gösterilip teklif ve sevkten ayrılabilmeli. Baca geçiş ölçüsü ve detayı verilmemiş. (511B229)
- **160 × 210 cm çift kanat** · Teyit — Plan çift kapı gösteriyor. Dış kapı sütununda alüminyum ve PVC birlikte yazıyor. Hangi açıklığa hangi sistemin uygulanacağı teyit edilmeli. (511B015 511B014)
- H ve kilit şartı için DWG kayıtları 511F31B 511F319.

### Kontrollük binası · 370 m²

- **160 × 220 cm çift alüminyum** · Kısmi — Hazır çift alüminyum kapı 160 × 200 cm. Yükseklik 220 cm olarak girilebilir. Kasa, kanat ve cam kesimi için teyit gerekir. (511EDF2 511EDF1)
- **Ön görünüşteki ölçü** · Teyit — Geometri 41 cm, ölçü yazısı elle 40 cm yapılmış. Onaylı ölçü bilinmeden imalat değerine çevrilmemeli. (510B129)
- **Yan görünüşteki ölçü** · Teyit — Yan cephede de çizgi 41 cm, etiket 40 cm. Yuvarlanmış pano değerlerinden farklı olarak burada 1 cm fark var. (51102C2)
- **Ferforje detayı** · Eksik — Yan görünüşte “120x200 ferforje” adlı bir blok var. Aynı motifi ve ölçüyü yöneten ürün kartı bulamadım. Çerçevelerin dışındaki 200 × 200 bloklar hesaba katılmadı. (51077E2)
- **Panel dolgusu ve çatı** · Kısmi — Panel türü altında taş yünü var. Çatıdaki boyalı sac, OSB, nem bariyeri ve “MEBRAN” notlarını ayrı okudum. Katman sırası ve birlikte kullanım teyit edilmeli. (511F170 511F317 511F318 51019BC)
- **H profili ve kilit şartı** · Teyit — Hem iç hem dış H için 1,2 mm sac ve dübel isteniyor. İç kapılarda barel şartı var. İki koşulu da siparişte kontrol edin. (511F326 511F324)
- H ve kilit şartı için DWG kayıtları 511F326 511F324.

### Personel yatakhanesi · 254 m²

- **21 kapıda 80 × 200 cm** · Kısmi — İç kapı notu “standart”, bloklarda 80 × 200 cm yazıyor. Amerikan kapı varsayılanı 80 × 205 cm. Ölçü değişebilir. Siparişte 205 cm kendiliğinden kabul edilmemeli. (511E6BA 511E6BB 511E6BC 511E6BD 511E6BE 511E6BF 511E6C0 511E7C7 511E7C8 511E8CF 511E8D0 511E9D7 511E9D8 511EADF 511EAE0 511EBE7 511EBE8 511EBE9 511EBEA 511ECF1 511ECF2)
- **160 × 200 cm çift sac kapı** · Var — Lokal çıkışındaki çift kanatlı sac kapının tipi ve ölçüsü programda mevcut. Tek kanatlı kapı ayrıca değerlendirilir. (511D168 511D169 511D3D5)
- **RAL 9002 çatı sacı** · Eksik — Boyalı sac ve nem bariyeri var. RAL 9002 hazır çatı renklerine eklenmeli. Kapı rengi için yeni bir şart yazmıyor. (5105C10 511F363)
- **Cephede tekrarlanan bloklar** · Teyit — Ön görünüşte üç yerde 250 cm tam pano bloğu aynı sınırlar içinde tekrarlanıyor. Cephe blokları plandaki adede eklenmemeli. (5108C43 510A9B6 510A9B7 510A9BB 510A9BC 510A9C0)
- **Sahadaki sorumluluklar** · Kısmi — Nakliye ve vinç ile montaj ekibinin yemek ve yatak giderleri alıcıya bırakılmış. Kapıda mevcut olan tedarik ayrımı bu işler için bulunmuyor. (5105C07 5105C08 5105C0B 5105C40)
- **H profili ve kilit şartı** · Teyit — Hem iç hem dış H için 1,2 mm sac ve dübel isteniyor. İç kapılarda barel şartı var. İki koşulu da siparişte kontrol edin. (511F32F 511F32D)
- H ve kilit şartı için DWG kayıtları 511F32F 511F32D.

## Test ve önerilen sıra

Plan Studio 5.9.308 açıldı. İç H denemesi ve dış mesnet örneği karşılaştırıldı. Çatı rengi listesi denetlendi. Doğrama listesinde 72 × 198, 80 × 200, 80 × 210 Amerikan kapı, 160 × 220 çift alüminyum, 160 × 200 çift sac, 60 × 180 sabit pencere, 120 × 180 P4 ve 60 × 40 vasistas açıklıkları sınandı. Bunlar liste hesaplarıdır. Her plan yerleşimi, gerçek kasa düşümleri ve kesimler doğrulanmadı.

Öncelik proje şartlarının H ile kilit siparişine aktarılması, servis boşluklarında çift sayım denetimi, makas arası travers için onaylı detay ve duvar dolgusu seçimi. Ardından RAL 9002, iş kapsamı ve tefriş. Kullanıcı analiz istedi. Geliştirme başlatılmadı.

Yerelde outputs/Projeler-Inceleme altında interaktif karşılaştırma ve yedi sayfalık A3 PDF hazırlandı. 30 bulgu bağlantısı, masaüstü ve 390 piksel ekran görünümü kontrol edildi. Plan ve cephe özetleri vektör olarak çizildi. Tarama ve eksen etiketleri sadeleştirildi. Müşteri çizimleri ile görsel raporlar yerelde tutuldu.

## SHA-256

- projeler.dwg · f4823d16443e7cc068ebcccf72ef07f7ad2bbff53cc44d53c9d9d9c31b99e976
- Projeler-Karsilastirma.html · b92a5bef0d3523e998164ab7a95d982bd4a500b5f0a394e9d4b4f59a8923130f
- Projeler-Karsilastirma.pdf · 23115856488863e48cb925b28b213eae698eb478c87eef29c5eb9b2da8365778
