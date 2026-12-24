# PROJELER.dwg · Beş tek katlı yapının Plan Studio aktarımı

24 Aralık 2026 • DEV-RIZE-309 • Plan Studio 5.9.309

Masaüstündeki PROJELER.dwg kullanıldı. Kaynak SHA-256 kaydı f4823d16443e7cc068ebcccf72ef07f7ad2bbff53cc44d53c9d9d9c31b99e976.

| Proje | Antet m² | Duvar ve açık sınır parçaları | Pano konumu | Kapı | Pencere | Servis | Programda fiyatı açık satır |
|---|---:|---:|---:|---:|---:|---:|---:|
| Yemekhane | 181 | 16 | 64 | 8 | 12 | 2 | 2 |
| Personel yatakhanesi | 254 | 66 | 150 | 23 | 24 | 0 | 1 |
| Misafirhane | 316 | 48 | 109 | 16 | 21 | 0 | 3 |
| Kontrollük binası | 370 | 46 | 131 | 14 | 23 | 0 | 2 |
| İşçi yatakhanesi | 470 | 85 | 221 | 29 | 31 | 0 | 5 |

Beş dosya başlatıcıdan açıldı. Kaydedilen nesneler yeniden yüklendi. Duvar, pano, açıklık, oda adları ve maliyet kontrol edildi. 675 pano konumunda 203 açıklığın tüm kimlikleri bulundu. Aynı konumdaki çizimler tek pano sayıldı. Pano konumu sayısı satın alınacak stok pano adedinden farklıdır. Birleşim yüzlerinde kesim payı programdan gelir. Pano dizilim hatası kalmadı. Bu kontroller statik doğrulama veya imalat onayı sağlamaz.

## Kapsam ve belirsizlikler

- Antet alanları 1.591 m² eder. Saçak izdüşümü, duvar dış ölçüsü ve net oda alanları ayrı değerlendirilir. Duvarlar 10 cm, H’ler dübelli ve 1,2 mm, iç kapılar barelli. Çatı eğimleri görünüşlerden yaklaşık okundu. Saçaklar plandaki çizgiye göre alındı. Cephe tonu, tefriş sembolleri ve bazı doğrama detayları temsilidir.
- 181 m² yapıda iki servis açıklığı 100 cm. Yükseklik ve alt kot 100’er cm varsayıldı. Altı kolon işlendi. Soğuk hava deposu oda adı olarak korundu.
- 254 m² yapıda 8 oda, 8 banyo ve 21 iç kapı var. Duvar dönüşlerinde birleşim ve kasa açıklıkları sahaya çıkmadan kontrol edilmeli.
- 316 m² yapıda açık veranda ve kapalı balkon ayrıldı. Üç S.K sürgü olarak, çift kapı alüminyum olarak modellendi. Şömine ve baca işleri işverende.
- 370 m² yapıda ferforje örneğinin yerleşim ve adedi teyit bekliyor. İki özel dolu panonun birleşim boyu kontrol edilmeli. Çevre kolonları ve temas eden köşeler için kesit ve birleşim onayı gerekli.
- 470 m² yapının 14,4325 m açıklığı referans maliyet tablosunun 12 m sınırını geçiyor. İki baş ve 25 orta makas ile makas arası travers bedeli açık. Traversin konumu ve kesiti belirtilmediği için modelde uydurma parça oluşturulmadı. WC ve duşlarda toplam on kapı 72 × 198 cm.
- İmalat ön hesabında 14.09.2026 malzeme tablosu ve uygulama reçeteleri kullanıldı. Muadil veya oranlanan satırlar ayrıldı. Taş yünü için 2 × 40 mm, belirtilmeyen dolgu için 80 mm EPS varsayıldı. Fiyatı açık tamamlayıcı satırlar ayrıca listelendi. İşletme gideri ve görünmez gider sırasıyla %15 ve %5. Kâr, KDV ve saha işleri hariç. Mini H, OSB mahyası, ankraj ve aksesuar farkları, montaj ve diğer açık kapsamlar tamamlanmalı.
- Yerel teslim klasörü outputs/Projeler-5. Basla.html, Proje, Plan-Studio-309, Sunum ve Maliyet klasörleri bir arada kullanılmalı. Müşteri için fiyat içermeyen Sunum klasörü ayrıldı. Beş etkileşimli dosyanın plan görünümü ve telefon genişliği denendi. 15 sayfa görsel olarak incelendi. Maliyet değişiklikleri ayrı bir kopyaya indirilebilir. Değişen planın sunumu ve ön maliyeti yeniden üretilmelidir.

## Aktarım ve doğrulama

Yalnız çalışma kaydı ve teknik rapor ortak depoya aktarılır. Müşteri çizimleri, referans DWG, sunumlar ve ticari fiyat verileri yerel teslimde. Diğer bilgisayarda dosyalar doğrulanmadı. Program kaynakları ve sürüm numarası değişmedi.

Yerel paketler outputs/Rize-Plan-Studio-Tam.zip ve outputs/Rize-Musteri-Sunumlari.zip. Her iki arşivin bütünlüğü doğrulandı. Maliyet dökümünde 279 satır var. Açık kalem filtresi 31 satır getirdi. Birim fiyat değişimi, yeni kopyaya kaydetme ve yeniden açma kontrol edildi. İşçi yatakhanesinde montaj oynatımı ileri adımlara geçti.

Dosya doğrulama için SHA-256 değerleri aşağıdadır.

- 181.json · 9511e3c2d11564b6e672c5cbf1503c959d5e16ebe51870df8d9d3965d315944b
- 254.json · 3736cab26cb1bbca6a8770e527dcf930665eeee203eea1463ac36e748d69a4eb
- 316.json · 9dcba78606bce21c52bc7c553efab6131a67c8fbbf18bdc777d9759b16dd62f3
- 370.json · 5154ebcbbceeb5738c5043e9d898f70e1ea8b554a9613c0202ae4d8e996d317f
- 470.json · ad50d91d06a67e6f18a1fe2f70b9220c2318061829dcd388ba4d68a7e745d554
- Rize-Musteri-Sunumlari.zip · c0b66b40096e0d2be7b7a867d10aebf7f5f215b21dd77338942d302fdb0001fc
- Rize-Plan-Studio-Tam.zip · 233117a0ea5ad9f8ed0b2237f5f2fe83ba442c8663be8f0bed417a9af0d91d7e
