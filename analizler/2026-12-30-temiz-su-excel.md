# Temiz su malzemeleri ve sevkiyat karşılaştırması

30 Aralık 2026 · [Dağıtım taslağı](2026-12-30-temiz-su-dallanma.md) · [397](2026-12-30-plan-studio-397.md)

## Excel bulguları

Kasım ve Aralık 2026 siparişleri, teklifleri, paket listeleri, iki teklif şablonu ve maliyet tablosunda tesisat satırları incelendi. Aynı işin maliyet, sevkiyat ve tesisat sayfaları ayrı sipariş sayılmadı. Çalışma kitapları değiştirilmedi.

- Paket bina listesinde J22:K24 aralığında Fıratpen pencereye ait. Sıhhi tesisat ve vitrifiye aynı satırda Kalde, Plastem, Pelicam ve İdevit olarak verilmiş. Hangi borunun satın alındığı bu satırdan anlaşılamıyor.
- Prefabrik konut şablonunun TEKLİF sayfasında F191:G192 hücreleri temiz ve pis su için aynı Fırat PVC tarifini kullanıyor. Aralıkta bir prefabrik teklifte aynı metin var. Başka bir örnekte iki kalem alıcıya ait. Çelik bina teklif şablonunun Sayfa1 sayfasında B109:E110 aralığı temiz suyu PPRC-FIRAT, kirli suyu PVC-FIRAT-GEDİZ olarak ayırıyor. Çelik bina tarifini prefabrikte otomatik kullanma. Teklif metni satın alma kaydı değildir.
- Maliyet dosyasında Sıhhi Tesisat Grubu, A6:E14, grup 57 altında 20 mm temiz su borusu 4000 mm boy ve ekleri adet birimiyle tanımlanmış. 20 mm kör tapa C33:D33'te grup 58 pis su altında kalmış. Fiyat formüllerini miktar sayma. Boru serisi, basınç sınıfı ve ek parçaların diş ölçüleri belirlenemedi.

## Bir banyo ve mutfak için karşılaştırma

İki farklı 74 m² örneğinin Sevkiyat ve su tesisatı sayfaları aşağıdaki adetlerde uyuşuyor. İlk yedi kalem, ayrıca bulunan tek banyo ve mutfak şablonunda da aynı. Diğer siparişlerde farklı miktarlar var. Bu bir paket örneğidir. Kesin tüketim, Ev-74 metrajı veya her 74 m² yapı için sipariş kuralı sayılamaz.

| Kalem | Paket örneği | Çizimden sayım önerisi |
|---|---:|---|
| Temiz su borusu | 10 boy × 4 m | Sıcak ve soğuk hatları ayrı ölç. Ortak kısmı aynı hatta bir kez say. Düşey boyları ekle. Kesim planıyla stok boyuna çevir. |
| Normal dirsek | 20 | Gerçek dönüşe göre 45° ve 90° ayrı sayılır. Excel açıyı belirtmiyor. |
| Kulaklı dirsek | 12 | Sabit duvar çıkışında seçilen parçaya göre say. |
| Düz T | 12 | Aynı hatta gerçek üç yollu ayrım. |
| İç dişli T | 5 | Dişli çıkışla süren hat. Aynı birleşimde ikinci bir düz T sayma. |
| Atlama parçası | 5 | L 250 mm. Yalnız çözümde bu parça varsa say. Planda kesişmek yeterli değil. |
| Manşon | 5 | Excel'deki Maşon. İki düz uç ekle birleştirildiğinde say. |
| Kör tapa | 18 | İki siparişte ölçü belirtilmemiş. Kullanım yeri ve tipi teyide kadar ayrı tut. |

## Plan Studio için öneri

397'de Boru şeması ekranında uygun iki nokta seçilip Hat ekle ile bağlanır. Dirsek için ara nokta ve iki hat gerekir. Şema beton kanalını etkilemez. Serbest hat kaydırma ve otomatik malzeme dökümü henüz öneridir.

Önce su türünü seç, başlangıca ve dönüşlere tıkla, hedefe bağla. Hat ortası sürüklenince komşu kolları uzat veya kısalt. Duvara mesafeyi planda cm olarak göster. Birleşme ile üst üste geçişi ayrı işle. Elle sabitlenen kısımları otomatik öneride koru. Üç yollu ayrımların hangi tip T olacağı ürün bağlantısına bağlıdır.

Listeyi çizim ihtiyacı, sevk paketi ve fark olarak ayır. Proje kapsamı alıcıya aitse çizimde göster, teslim miktarına kendiliğinden katma. Yedek ve geçici kapatmaları ayrı tut. Aynı ölçü ve serideki borunun stok ihtiyacını kesim ve kalan parça paylaşımına göre hesapla. 40 m sevk edilen stok ile döşenen uzunluğu ayır. Yükseklik veya ürün ölçüsü eksikse kesin miktar verme.

Ev-74 zemin örneğindeki iki giriş, duş, lavabo, rezervuar, ayrı taharet ve tek girişli makine birlikte 4 soğuk ve 1 sıcak T oluşturuyor. [Dağıtım testi](../tests/clean-water-branches.cjs) yeniden geçti. Test boru sınıfını veya paket adetlerini doğrulamaz. Uygulama 5.9.397'de kaldı.

**Açık kontrol** Prefabrik temiz su borusu için etiket veya satın alma satırından marka, seri, çap ve sıcaklık/basınç uygunluğunu, ayrıca kör tapanın görevini doğrula. Projedeki çap seçiminde [Bakanlığın sıhhi tesisat şartnamesi, bölüm 2.3](https://webdosya.csb.gov.tr/db/yfk/icerikler/sartname-mgts-02-sihhi-tesisat-20201026120845.pdf#page=6) ve [üreticinin PP-R kataloğu](https://www.firat.com/cmsfiles/certificates/firatboru-genel-urun-katalogu.pdf?v=99#page=38) esaslarını değerlendir. Sabit marka veya çap kararı alınmadı.

## Kaynak kayıtları

Ortak işletme arşivi altındaki göreli konumlar ile SHA-256 özetleri aşağıdadır. Müşteri adları ve dosyaları depoya alınmadı. Müşteri dosyaları klasör ve özetle eşleştirilebilir.

~~~
F59AB42A26849E3903BA93C355F133EF0409B734C3491C01BC72462B433C7A34  Maliyet Malzeme Listesi.xlsx
8BEB091548FB92208F115CDC6D682A3C785B2444637730ABF0D6CB9B4960912F  SİSTEM PREFABRİK MALZEME VE PAKET FİYAT LİSTELERİ/PAKET BİNA FİYAT LİSTELERİ/SİSTEM PREFABRİK PAKET BİNA MALZEME FİYATLARI (23.10..2026).xlsx
8553D5E9B2E1213B88B6B1558994D866EFE7CD12C427F46671D345C7EC971377  TEKLİF ŞABLONLARI/PREFABRİK KONUT TEKLİFİ FORMU.xlsx
1FE317EB34289DC209DFB7CAE2AEC17361D6B3CD706ED3075CB480C1EBD13A95  TEKLİF ŞABLONLARI/ÇELİK BİNA FİYAT TEKLİFİ (TÜRKÇE) resimli (1).xlsx
FC12BCD7308DC3D92C4283DB3F7DD9855F0973A1680D016EA8E17C71475BA947  SİPARİŞLER/2026 - SİPARİŞLER/11 - KASIM/Sevk Edilen Binalar/…74m².xlsx  Sevkiyat B110:D126 · Su Tesisatı B9:D25
97A4DC3D5AB641CF25C97D99D33B22076193E5F3898DC1A1286D08ACB2F62459  SİPARİŞLER/2026 - SİPARİŞLER/11 - KASIM/Sevk Edilen Binalar/…74m².xlsx  Sevkiyat B104:D120 · SuTesisatı B9:D25
B30DBE1335D9FD61F6580F6F45E0FCC0F26ECF5FA60D16FD947728ABB052796B  SİPARİŞLER/2026 - SİPARİŞLER/12 - ARALIK/…57m².xlsx  1 Wc Dus A3:D10
C4022AE4FFEBCD8E885F930953B36EA9C7A300A95DAC114A557A041DE3B4E5B3  TEKLİFLER/2026 - TEKLİFLER/12 - ARALIK/…/181m² - Prefabrik Malzeme Fiyat Teklifi.xlsx  F188:G189
F3A2240919E35A1C6C6B03A6C51A431290A725E007AA16B7450F21618831C643  TEKLİFLER/2026 - TEKLİFLER/12 - ARALIK/…/211m² - Prefabrik Bina Malzeme Teklif Formu.xlsx  F190:G191
~~~
