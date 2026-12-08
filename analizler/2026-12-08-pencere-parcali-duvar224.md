# Pencere yerleşimi — 224

Kaynak: kullanıcının ekran görüntüleri ve Maltepe-Ofis-aks223.json yerel kopyası. SHA256: be06293bf20c22be4a80b95075d7eba1edb41a1bb18132635cbce5d9d1efea8d. Canlı sekmeye erişilmedi; test ayrı tarayıcıda dosya kopyasıyla yapıldı.

## Neden ve değişiklik
Studio.modalOk açıklığı tek graph segmentine göre sınırlıyordu. 125,5 cm panelin altında iki ayrı çizim segmenti bulunabiliyor; 120 cm pencere bu yüzden reddediliyordu. Prefab ekleme işlemi, aynı tip/kalınlıkta düz devam eden yalnız derece-iki düğümleri birleştirir. Köşe, T/X ve kalınlık değişimi sınırdır. Panel dizilimi açık ölçülerle korunur; mevcut açıklıkların dünya konumu korunur. Bütün işlem tek geri alma adımıdır; başarısız ekleme önceki grafiği geri getirir. Panel yerleşim işleminin kendi doğrulaması korunur; dış işlem yalnız çizim dikişini kaldırdığı için aynı modül kontrolünü ikinci kez uygulamaz. Bu, katalogdaki166 cm pano ve yan kesimler için mevcut izin yolunu korur.

## Kontroller
-120 cm pencereyi eski çizim dikişinin iki yanından ekleme: aynı125,5 cm panoya yerleşir; bütün panel ölçü/konum ve bağlantı adetleri korunur.
-Çakışan ikinci pencere reddedilir.
-Geri al/yinele, kaydet ve yeniden aç geçer.
-160 cm açıklık /166 cm pano, ters segment yönünde de geçer.
-400 cm açıklık gerçek duvar bölümünü aşar: reddedilir, çizim korunur.
-223 dört sağ/sol tam/yarım ekleme regresyonu geçer.

## Kapsam ve açık işler
Bu sürüm pencere/kapı eklerken yapay çizim sınırı hatasını giderir. Kullanıcının panel dizilimini serbestçe değiştirme ve panel türüne göre kesim kuralları isteği ayrı açık iştir; bu teslimle tamamlanmış sayılmaz. Kaynak ve224 yerel kayıtlı; önceki otomatik GitHub gönderim reddi nedeniyle gönderim tekrar denenmedi.
