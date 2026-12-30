# Prefabrikten Karkas 0.7.0

Amaç müşteri sunumu, kaplamaya uygun karkas düzeni ve yaklaşık çelik ağırlığıdır. Dayanak: [kaplama ve aks araştırması](../analizler/2026-12-30-karkas-kaplama-aks.md).

## Değişenler

- Dış ve iç yüz levhası ayrı seçilir: BoardeX, OSB 1220 ve 1250, betopan ve alçıpan (2500/2800/3000), özel ölçü, yok.
- Aks levha eninden hesaplanır ve pencerede anında yazılır. Dikme sıklığı Normal, Sık, Çok sık veya elle girilen sınırdır.
- İki yüz farklıysa düzeni dar levha belirler. Kesilecek levha ve fire oranı yazılır.
- OSB ve betopanda aralığın ikiye bölünmesi giderildi. Eski kural 5 m duvarda OSB'de %33, betopanda %46 fazla çelik veriyordu.
- Ara kayıt yatay eklere ve en çok 1350 mm'de bir konur. Yatay levhada levha ortasına fazladan kayıt konmaz.
- Duvar, çatı ve döşemenin ayrı varsayılanları var. Döşeme aksı 417 mm oldu.
- İşlem sonunda ve menüdeki "Çelik kilosu" komutunda duvar, çatı, döşeme ve toplam ağırlık yazılır. Fire ve bağlantı payı değiştirilebilir (%5).
- Ezme, dudak kesimi ve geçiş kesimi uyarıları kaldırıldı; bu işler kullanıcı kararıyla kapsam dışı.

## Kontroller

- Yeni `cladding-grid-qa.rb`: elle yazılmış 20 aks değeri ve 1500 rastgele kaplama yerleşimi. Her levha ekinin dikmeye geldiği bağımsız ölçülür.
- Diğer Ruby testleri, `house-qa.rb` (3000 rastgele duvar) ve `verify.cjs` geçti.
- SketchUp 2026, model kopyası, kurulu 0.7.0: 12 duvar 728 kg, 3 çatı 254 kg, 3 döşeme 227 kg, toplam net 1209 kg. Katıların hacminden ölçülen ağırlık 728,0 / 254,4 / 226,5 kg. Taşma 0,0 mm.

## Sınırlar

Ağırlık keskin köşeli kesitten hesaplanır; büküm yarıçapı ve sac toleransı dahil değildir. Vida, ankraj ve bağlantı sacı yalnız pay oranındadır. Statik hesap yapılmaz. Çatı panel ızgarasıdır, makas değildir. K çapraz yönetmelikteki tek parça çapraz tanımına uymaz. Levhalar modele çizilmez.
