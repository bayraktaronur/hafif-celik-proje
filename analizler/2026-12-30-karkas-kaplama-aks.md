# Dikme ve kayıtlar neye göre diziliyor: kaplama, aks, kilo

30 Aralık 2026. Prefabrikten Karkas 0.7.0 kuralının dayanağı. Amaç müşteri sunumu, kaplamaya uygun düzen ve yaklaşık çelik ağırlığıdır. Statik hesap ve imalat çizimi değildir.

## Levha belgeleri

| Levha | Aks | Kaynak |
|---|---|---|
| BoardeX, en 1200, boy en çok 2400 | 400 veya 600. Aks rüzgâr ve yüksekliğe göre seçilir. | [Sistem kitabı 2025](http://boardex.com.tr/DalsanCmsFiles/Documents/BoardeX_sistem_kitabi_tr_2025.pdf) · [Uygulama kitabı](https://boardex.com.tr/CmsFiles/Documents/BoardeX_uygulama_kitabi.pdf) |
| Alçıpan (Dalsan COREX), en 1200, boy 2000–3000 | 600; seramik/mermer altında 400 | [Uygulama kitabı](https://dalsan.com.tr/CmsFiles/Documents/corex_uygulama_kitabi_web.pdf.pdf) |
| OSB 1220×2440 veya 1250×2500 | 610 veya 625. Avrupa belgelerinde duvar için 600 sınırı da var. | [Kronospan TR ölçüleri](https://kronospan.com/en_TR/products/view/kronobuild/osb/osb-3-699/) · [Egger](https://www.egger.com/get_download/153da708-7f35-40c1-a88c-e26c88b0b289/OSB_tg_basic_installation_guideline.pdf) · [SINTEF](https://sintefcertification.no/Product/Download/11208) |
| Betopan, en 1250, boy 2500/2800/3000 | En çok 625 | [Ürün](https://www.betopan.com.tr/tr/urunler/betopan) · [2017 teknik katalog](https://www.betopan.com.tr/media/download/83ff44-teknik-katalog-eng.pdf) |
| Betopan döşeme | 18 mm levha 500 aksta konut yükünü geçiyor, 600–625'te geçmiyor | Aynı katalog |

## Firma ve standartlar

- Hafif Çelik Yapılar Yönetmeliği eki, Şekil 6.1: kaplamanın taşıyıcı sayılması için en büyük dikme aralığı 625 mm. [Resmî Gazete 17.05.2026](https://www.resmigazete.gov.tr/eskiler/2026/05/20260517-1-1.pdf). Bu sayfa gözle doğrulandı.
- 20.12.2026 değişikliği yürürlüğü 1.1.2028'e aldı ve eki yeniledi. [Yeni ek](https://www.resmigazete.gov.tr/eskiler/2026/12/20261220-1-1.pdf) okunamadı; değerler onunla karşılaştırılmalı.
- SCI P402: aks 400, 450 veya 600; levhayı verimli kullanacak şekilde seçilir. Çatı elemanı en çok 600, döşeme 400 veya 600. [P402](https://www.steelconstruction.info/images/2/23/SCI_P402.pdf)
- FRAMECAD en verimli aksı 24 inç (yaklaşık 610 mm) sayar. [Yazı](https://framecad.com/blog/your-top-10-technical-questions-on-cfs-answered)
- Ara kayıt en çok 1350 mm'de bir. [NSW](https://education.nsw.gov.au/content/dam/main-education/efsg/technical-standards/03-structure/0342-light-steel-framing/0342_light_steel_framing_v2_0.pdf)
- Çelik ağırlığı: Arkitech 20–30 kg/m² (firma beyanı). [Arkitech](https://arkitechglobal.com/lgs-technology)

## Çapraz için önemli bulgu

Yönetmelik ekinin 6. bölümü yatay yük için iki yol sayar: OSB, kontrplak, alçı levha veya sac kaplama ya da çapraz. Çapraz alt ve üst başlık arasında sürekli ve tek eleman olmalı, uçları dikmelere de bağlanmalı (Şekil 6.4). Eklentinin iki parçalı K çaprazı bu tanıma uymaz; sunum ve yaklaşık metraj içindir.

## Eski hata

0.6.2'de sınır her levhada 600 mm'ydi. OSB 610, betopan 625 istediği için aralık ikiye bölünüyordu. 5000×2500 mm duvarda OSB 10 yerine 17 dikme ve %33, betopan %46 fazla çelik verdi.

## 0.7.0 kuralı

1. Dış ve iç levha ayrı seçilir. Aks, levha eninin eşit bölünmesidir: Normal 2 göz, Sık 3 göz, Çok sık 4 göz.
2. İki yüz farklıysa dar levha düzeni belirler, geniş olan kesilir. Dar levha uzatılamaz. Bu bizim çıkarımımızdır; kaynaklarda yazılı kural bulunamadı. Pencereden değişir.
3. Levha sınırı en çok %5 aşıyorsa fazladan dikme konmaz, levha kesilir.
4. Ara kayıt levhanın yatay ekine ve en çok 1350 mm'de bir konur.
5. Varsayılanlar: duvar BoardeX + alçıpan 600; çatı OSB 610; döşeme betopan 417.

| Dış + iç | Normal | Sık |
|---|---|---|
| BoardeX + alçıpan | 600 | 400 |
| OSB 1220 + alçıpan | 600, OSB 1200'e kesilir | 400 |
| Betopan + alçıpan | 600, betopan 1200'e kesilir | 400 |
| Yalnız OSB 1220 | 610 | 407 |
| Yalnız betopan veya OSB 1250 | 625 | 417 |

## Bulunamayanlar

Kastamonu Entegre, Knauf ve Rigips Türkiye belgeleri; BoardeX yatay eki için zorunlu kayıt kuralı; bağlantı ve fire için ortak yüzde. %5 pay eklentinin kabulüdür, pencereden değişir.
