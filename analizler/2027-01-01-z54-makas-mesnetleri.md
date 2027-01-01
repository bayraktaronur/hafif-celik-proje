# Zey 54 · Üç makas ucu ve bir iç geçiş

1 Ocak 2027 · [Plan Studio 5.9.432](../taslaklar/odak-atolyesi/prefabrik-432.html) · [Geçerli kurallar](../kurallar/CIZIM-KURALLARI.md) · [Son sürüm kontrolleri](2027-01-01-plan-studio-432-test.json)

**Z54-MESNET-01 · Konum karşılaştırması tamamlandı, birleşim kararı açık.** Dört işaret aynı türde değil. Üçü dış duvar üzerindeki makas ucudur. Dördüncüsü M4’ün geçişidir. Etiket sıraları değişebildiğinden konumu makas, mahal ve aksla tarif et. Yatay ölçü soldaki ilk akstan sağa, düşey ölçü arkadaki ilk akstan öne doğru cm cinsindendir. Sol dış yüzden ölçüldüğünde X’e 5 cm eklenir.

| Makas | X | Y | Konum | Bulgular |
|---|---:|---:|---|---|
| M2 | 125,50 | 700,25 | Salon sol penceresi | 160 × 160. Karkaslı pano X 42,50–208,50. Makas panonun ortasında. |
| M4 | 376,50 | 0 | Banyo penceresi | Kayıt 40 × 60, oyma pano X 313,75–439,25. Üst taşıyıcı teyitsiz. |
| M4 | 376,50 | 193,25 | Banyo kapısı | 88 × 205. Boşluk X 335–423. Sol kenardan 41,50. İç geçiş, ara mesnet olup olmadığı belirsiz. |
| M5 | 502 | 700,25 | Salon sağ penceresi | 160 × 160. Karkaslı pano X 419–585. Makas panonun ortasında. |

## Kaynak çizim ve model

- AutoCAD DXF makas yerleşim planı 38BADD. 39AA4B pano 125,50 × 10 cm, sol arka aks yaklaşık (145537,736 / −205639,600). 39AB84, 39AB86, 39AB87 çizgileri aynı X’te. Saçak uzantısı mesnet açıklığına dahil edilmedi.
- 39AAC6 ve 39AADA panoları 166 cm. DXF pencere çizgilerinin orta noktaları 125 ve 501,50 cm. Programdaki üretim boşluklarının merkezleri 125,50 ve 502 cm. İki yerde 5 mm fark, açıklık üzerine denk gelme sonucunu değiştirmiyor. Karkas paftasında dört adet 160/160 için 80’lik karkas ifadesi var. Bu ifade üst bağlantıyı tek başına açıklamıyor.
- 39A919 etiketi 40/60. Makas planında 39AA99–39AA9A arası 60 cm. İkisinin de merkezi X 376,50. Kayıtlı 40 cm en korundu. Açıklık içine H konmadı.
- Program M4 için iç bölme geçişi bildiriyor. Kapı üzerinden geçtiği doğrudan uyarı metninde görünmüyor. Makas detayı, plan kontrolü ve sevk listesi konumu ortak referansla göstermeli.
- Üç bağımsız incelemede konumlar doğrulandı. Kullanıcıya önce salonun iki karkaslı penceresinde üstteki temas parçasını sor. Oyma vasistas ve iç kapı için aynı sonucu otomatik kullanma. Bu inceleme mühendislik, kesim, sevk veya montaj onayı vermez.

## Z54-PAFTA-01 · AutoCAD makas planı ve karkas detayı

AutoCAD 2026 ile yerel SP-202600263 zemin kat DWG kopyasından makas, karkas ve montaj paftaları alındı. M numaraları ve renkli işaretler inceleme sayfasına eklendi. Diğer üç sayfa işaretsiz. Özgün kaynak dosyanın özeti işlem öncesiyle aynı.

- Sekiz kesik çizginin altısı uzun, ikisi kısa. Salonun sol penceresindeki M2’nin yanındaki sürekli siyah çizgi 39ACB1 ölçüsüne ait. Gerçekte 830,25 cm, paftada 830. İkinci bir makas veya direk sayılmaz. Bu sayı saçak uzantılarını içerir.
- M2 ile M5'in denk geldiği 166 × 280 cm pano tipinde 160,5 cm yüksekliğindeki boşluğun üstünde tam ortada 59,5 cm düşey çizgi var (39A2BC). Altında aynı hizada 60 cm çizgi var (39A2BB). İkisi de pencere açıklığının kenarında bitiyor. 60 + 160,5 + 59,5 = 280 cm. Çizim bu düşey çizginin parça adını, yük aktarımını ve makas sabitlemesini tanımlamıyor. Bu kanıttan otomatik H veya mesnet onayı üretme.
- M4 vasistas ve iç kapı üzerinden geçiyor. Karkaslı salon penceresini burada örnek kabul etme. Z54-MESNET-01 açık kalıyor.
- Üç bağımsız kontrol yapıldı. İnceleme sayfası sağdaki 311 cm ölçüsünün iki oku görünecek biçimde genişletildi ve tekrar kontrol edildi. DWG kopyası yeniden okunarak Z54_MAKAS, Z54_SALON, Z54_BANYO ve Z54_KARKAS görünümleri doğrulandı. Kaynakta ve programda değişiklik yok. Çıktılar yalnız yerelde.

- `work/sp263.dwg` · SHA-256 `eeadcd89971c6410aad731034feec9b932def381ad2bf84e5dd02fbc5280caeb`
- `outputs/Plan-Studio-432/Zey54-Makas-Yerlesimi.dwg` · SHA-256 `25a5b1b34a78bd9a6e138cc9c364547c5815a5ac76f75a9e03b371252d7aee52`
- `outputs/Plan-Studio-432/Zey54-Makas.pdf` · SHA-256 `0d83b5071c8cfb6c0ffcd2078de154a09260db5f2e57a64e49cef2f15c27a808`
- `outputs/Plan-Studio-432/Zey54-Makas.png` · SHA-256 `5de55f0d3765f5f88474acce45148b79bbe6b56b28600af0b0d2e008406ffcde`
- `outputs/Plan-Studio-432/Zey54-AutoCAD-Makas.png` · SHA-256 `6a95003826b2287809f6f037dcc8bd2c5ff7dd064dfa214f86bc486ed5ebc594`

## Diğer örneklerde durum

Örnekler 432’de tek tek açıldı. Aşağıdaki tablo programın iki ayrı kontrolünü yan yana gösteriyor. “Teyit” çatı geometrisinde mesnedi henüz doğrulanamayan makas sayısıdır. Pencere, kapı ve diğer H sütunları plandaki dış mesnet uyarılarıdır. Bir makas iki uçta da uyarı üretebilir. “İç” aynı makasın birden fazla duvar geçişini tek mesajda toplayabilir. “Adetsiz” sevk adedi boş kalan makas yerleşimi satırlarını sayar.

| Örnek | Makas | Teyit | Pencere | Kapı | Diğer H | İç | Adetsiz |
|---|---:|---:|---:|---:|---:|---:|---:|
| Tuna 40 · zemin | 7 | 3 | 3 | 0 | 0 | 0 | 2 |
| Tuna 74 · zemin | 8 | 2 | 0 | 0 | 0 | 0 | 4 |
| Zey 54 · zemin | 8 | 3 | 3 | 0 | 0 | 1 | 4 |
| Limit 74 · zemin | 19 | 11 | 1 | 0 | 1 | 0 | 11 |
| P718 · zemin | 3 | 3 | 0 | 1 | 1 | 0 | 2 |
| P718 · 1. kat | 10 | 8 | 3 | 0 | 8 | 6 | 3 |
| R470 · zemin | 27 | 0 | 0 | 0 | 0 | 1 | 2 |
| Toplam | 82 | 30 | 10 | 1 | 10 | 8 | 28 |

21 dış uyarının 11’i açıklık üstünde. Bunlar 21 ayrı yazılım hatası değildir. Örneğin P718 üst katta 11 uyarı altı farklı makas aksına ait. R470’te uç uyarısı bulunmadığı halde sevk adedi boş. Yerleşim tek başına nihai sevk adedi oluşturmuyor.

## Bitirme sırası

1. **DEV-MESNET-330 ve Z54-MESNET-01.** Karkaslı pencere, oyma pencere, kapı ve doğrudan H birleşimini ayrı denetle. Çizimdeki gerçek üst taşıyıcıya göre uyarı veya teyit kararı ver. Zey’de ön iki pencereyle başla. Tuna 40, Limit ve P718 ile karşılaştır. R470 M2’nin sekiz iç bölme geçişini uç mesnetlerden ayır.
2. **P718 üst kat ve Limit.** P718 örneğinde ana çatı ile Ek çatı 1 örtüşme uyarısı var. Eski kaydı ve güncel oluşturma akışını ayrı kontrol et. Kat eşleşmeleri ve yardımcı çatıları çözmeden miktarları kesinleştirme. Limit M9–M10’u incele.
3. **İmalat ve sevk.** Tuna 74 özel başın 100 × 100 yan kirişe doğrudan oturması kararı korunuyor. T74-417-05’te sabitleme, Z-426’da kesit açık. Boardex, Alın V ve eski stok farklarını ayrı değerlendir. Baş, orta, özel baş ve cumba makasının hesaplanan adedini imalat ve sevk onayından ayrı izleyip otomatik listede mükerrer sayımı önle.
4. **Teslim denetimi.** Altı örnekte kayıt, yeniden açma, plan, 3B, imalat, yükleme, maliyet ve çıktı arasında parça ve ölçü eşleşmesini denetle. Mevcut 49 test grubu önceki sürümün işlev kontrolleri. Doğrulanmamış üretim ayrıntılarını tamamlanmış sayma. Bu çalışma programın tüm modüllerinin kabul testi değildir.

## Dosyalar

Aynı katın eski ve yeni kopyaları iki kez sayılmadı. T40 için 416, T74 için 431, Z54 için 432 yerel kontrol kopyası, kalan dört kat için yerel örnek arşivi kullanıldı. Kaynaklar son müşteri revizyonu olarak doğrulanmadı. Yerel proje ve CAD verileri ortak depoya eklenmedi.

- `work/sp263.dxf` · SHA-256 `de890ccf7ade760b1aa4865b5f9a4c8930f8709e2f07b7c6937189fa7b3b1129`
- `outputs/Plan-Studio-432/SP263-Proje-432.json` · SHA-256 `b0c5df058df83744b6536a99162bfbf5e7a0a2d206a8075d011fee474a515115`
- `outputs/Plan-Studio-416/Tuna40-416.html` · SHA-256 `5caea5a0372a12aa45787e6475bdcb24e436d86c04ae224a7264283446e14c2c`
- `outputs/Plan-Studio-431/Tuna74-431.html` · SHA-256 `deb477251b4dec1f596e06ee034565cd97a1eafe53ca94eb0b03154ef6c87f4a`
- `work/ps420/fixtures.json` · SHA-256 `48e00ffc111cc0f20f27d53a8be14acfc4193908dee918ef5ca2d1ddb1ea52f2`
- `outputs/Plan-Studio-432/Plan-Studio-432.html` · SHA-256 `b999e9873b705fb1f29dd498b8b67e91759669a9426f7a888bf5635d4d21501a`
