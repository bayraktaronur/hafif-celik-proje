# Hafif çelik duvarda çapraz: programlar nasıl yerleştiriyor

30 Aralık 2026. Prefabrikten Karkas 0.6.1 kuralının dayanağı. Yerleşim araştırmasıdır, statik hesap değildir.

## Sorun

0.6.0 çaprazı duvarın en dış iki gözüne koyuyordu. Tek ölçüsü gözün 135 mm'den geniş olmasıydı. Köşe, birleşim ve kapı yan dikmeleri uçta 15–20 cm göz bırakınca neredeyse dik, işe yaramayan çapraz çıktı.

## Programlar

| Program | Kural | Kaynak |
|---|---|---|
| Vertex BD | K çaprazı duvarın iki ucuna otomatik koyar. Varsayılan dikme aralığı 400 mm. Uç göz darsa çapraz, 400 mm veya daha geniş sonraki göze geçer. | [Eğitim sayfası, senaryo 2 ve 3](https://kben.vertex.fi/bd/4-5-edit-frames) |
| FRAMECAD Steelwise | Auto Brace: duvar tipine göre çapraz sıklığı, en az duvar yüksekliği, çaprazın geçebileceği göz sayısı. Varsayılan değerler yazmıyor. | [Komutlar](https://knowledgehub.framecad.com/wall-framing-commands) · [Ayarlar](https://knowledgehub.framecad.com/panel-settings-command) |
| FRAMECAD FC-W11 | K çapraz tek dikme gözünde, alt kayıttan üst kayda zikzak gider. Uçları ara kaydın dikmeyle buluştuğu yere gelir. "Her bağlantı için mühendise danışın" notu var. | [Detay](https://knowledgehub.framecad.com/hubfs/Knowledge%20Base%20Assets/Software%20and%20Tools/Design%20library/Wall%20details%20files/fc-w11-wall-framing-details---adding-k-bracing.pdf) |
| StrucSoft MWF | Başlangıç dikmesi, 1–5 bölüm, tekrar. Başka bir çapraz türünde en az ve en çok açı sınırı. | [2018 kılavuzu](https://strucsoftsolutions.com/wp-content/uploads/2018/09/mwf_wall_manual.pdf) |
| AGACAD | En az ve en çok açı sınırı; sabit aralık, açı veya adet. | [Çapraz ayarları](https://docs.besmart.software/3d-modeling-and-design/wood-framing/common/wood-metal-framing/framing-configuration/brace) |
| Howick | Çaprazı kullanıcı elle ekler. Sayısal sınır yazmıyor. | [Panel yazılımı](https://www.howickltd.com/howick-panel-software) |

Makine tarafı: rollform hattı çaprazı da dikme gibi kesilmiş, delinmiş ve numaralanmış C parça olarak verir. Nereye konacağına makine değil, tasarım programı karar verir. Uç işlemleri [önceki profil araştırmasında](2026-10-12-rollform-duvar-profilleri.md).

## Dayanım ve sınırlar

- Scottsdale'in 2,4 × 2,4 m duvar karşılaştırmasında 450 mm K çapraz 2,4 kN'da aktı, 150 mm şerit çapraz 15,3 kN'da kırıldı. 450 mm'nin neyin ölçüsü olduğu sayfada açıklanmıyor. [BuildSteel](https://buildsteel.org/framing-products/connections/k-bracing/)
- FRAMECAD K çaprazı düşük yatay yük için önerir. [Çapraz türleri](https://framecad.com/blog/bracing-the-future-bracing-and-hold-down-brackets-for-steel-framing)
- Scottsdale X çapraz için 30–60° aralığını, yer darsa K çaprazı önerir. [Öneriler](https://www.scottsdalesteelframes.com/software/best-practices-and-advice-for-bracing-using-steel-framing-machines)
- Şerit çaprazlı duvarda yükseklik/genişlik 2:1'e ulaşınca uç dikmelere ek moment hesabı gerekir. [AISI S240-20, B5.3.1](https://www.steelframing.org/assets/Library/Standards/AISI-S240-20.pdf)

## Bulunamayanlar

K çapraz için standartta yazılı açı aralığı veya en dar göz bulunamadı. 400 mm bir program varsayılanıdır, yönetmelik şartı değildir. Türk firmalarının program ayarları ile FRAMECAD, MWF ve AGACAD varsayılan sayıları yayımlanmış kaynaklarda bulunamadı. Zeynalian ve Pourabdollah deneylerinin tam metni açılamadı.

## 0.6.1 kararı

1. Çapraz gözü: boydan boya iki dikme arası, içinde açıklık veya başka dikme yok, en az 400 mm. Değer pencereden değişir.
2. Uç göz uymuyorsa içerideki ilk uygun göze geçilir.
3. Duvarda 400 mm göz yoksa 300 mm'ye inilir ve açı uyarısı yazılır. O da yoksa çapraz konmaz, neden yazılır. 300 mm eklentinin kendi kabulüdür.
4. Çapraz aynı gözde zikzak sürer.

Adet, profil, vida, ankraj ve K yerine şerit veya levha perde seçimi statik projeye bağlıdır.

## 0.6.2 eki: üst kayda yakın ara kayıt

- FRAMECAD ara kaydı alt ve üst kayıt arasına eşit dağıtır; 2798 mm'ye kadar bir sıra koyar. Üstte dar bant bu yüzden oluşmaz. [Structure kılavuzu](https://knowledgehub.framecad.com/hubfs/Knowledge%20Base%20Assets/Manuals/FRAMECAD%20Structure%20Reference%20Guide.pdf)
- SCI P402 (şekil 2.1) ve FRAMECAD FC-W9/W11 çizimlerinde çapraz alt ve üst kayda ulaşır. [SCI P402](https://www.steelconstruction.info/images/2/23/SCI_P402.pdf)
- AGACAD'de çaprazın ara kaydı kesme türü ayrı bir ayardır; hangi parçanın kesildiği sayfada açık değil. [Ayar](https://docs.besmart.software/3d-modeling-and-design/metal-framing/common/wood-metal-framing/framing-configuration/brace)
- Düğüm olmayan ara kaydın çaprazla kesişmesi ve kaydın üst kayda en az uzaklığı için yazılı kural bulunamadı.

Karar: bizde 2500 mm kaydı levha ekini taşıdığı için kaldırılmadı ve kaydırılmadı. Çapraz üst kayda uzatıldı, kayıt çaprazın geçtiği yerde kesildi. Bağlantı detayı mühendis onayı ister.
