# Proje seçenekleri · Plan Studio 5.9.309

24 Aralık 2026 · DEV-PROJE-SECENEK-309

[Programı aç](../taslaklar/odak-atolyesi/prefabrik-309.html) · [PROJELER.dwg karşılaştırması](2026-12-24-projeler-dwg-karsilastirma.md) · [Deneme](../tests/job-options-309.cjs)

## Kullanım

Plan ekranında soldan **Proje seçenekleri** bölümüne girin. İmalat veya Montaj üzerinden de aynı pencereye ulaşabilirsiniz. Önizleme için İmalat ve montaj sekmesini seçin. Yazdır / PDF ile kat bazında ek pafta alın. Projeye uygula düğmesi seçimleri etkin projeye yazar. Kaydet ile proje dosyasını saklayın. Yeni projelerde mevcut varsayılanlar geçerlidir.

- Duvar ve kapı seçimleri bütün katlarda geçerlidir. 1,2 mm sac ve bütün H’lerin dübelli olması iki ayrı tercihtir. Kapalı seçimde otomatik kural sürer. Kulak kararı, köşe direkleri ve çektirme U profilleri bu tercihten etkilenmez. Maliyet için ölçüsüne göre komple H birim bedeli girilir. Bağlantı başına dübel adedi ve çapı verilmediğinden bağımsız dübel stoğu türetilmez.
- Duvar taş yünü seçilirse dolgusuz panel fiyatı ve m² başına yalıtım bedeli ayrı girilir. Modeldeki panel kesim eni ve yüksekliği kullanılır. Net alan hesabında açıklıkların kesim ölçüsü düşülür. Düşey karkas ve fire dikkate alınmaz. İç boşluk değeri modelden gelir. Ürün kalınlığı ve yoğunluğu siparişten önce doğrulanmalıdır. Çatı ve ara kat seçenekleri bağımsızdır.
- Barelli kilit seçimi Amerikan ve melamin iç kapılarının reçetesini ve fiyat anahtarını değiştirir. Alıcı tedarikli kapılar mevcut tedarik kuralına uyar. Kapı ve pencere ölçü listesindeki ek kısa yollar 72 × 198, 80 × 200, 80 × 210, 160 × 220 ve sabit 60 × 180 cm ölçülerini aynı doğrama tipleriyle kullanır. Kasa, eşik ve kanat kesimlerini ayrıca kontrol edin.
- Servis açıklığı için kat planına pencere yerleştirin. **Açıklıklar** bölümünde ilgili konumu seçin, yüksekliği ve alt kotu girin. 100 cm başlangıç eni düzenlenebilir. Doğrama takımı ve cam eklenmez. Pencereye dönüş eski ölçüyü merkezde geri getirir. Ferforje aynı bölümde seçilen pencereye ve yüze uygulanır. Motif temsilîdir.
- Kolon ve kiriş hatları aktif katla kaydolur. Eşit aralık için ilk ve son kolon merkezleri ile adet girilir. Farklı aralıklar için tekil kolonlar eklenebilir. Kare kolon kesiti başlangıçta 100 mm, ayarlanabilir. Kiriş isteğe bağlıdır. Kesit ölçüleri mm, plan koordinatları ve alt kot cm kullanır.
- **Travers** sekmesinde çatı bölümünü seçin. Mesafe, makas uçlarındaki en küçük X veya Y değerinden başlar. Kat tabanından alt kot, profil tarifi ve kesiti girilir. Her sırada X veya Y doğrultusundaki komşu makasların ortak açıklıkları kullanılır. Çatı değişirse yerleşim yeniden hesaplanır. Montaj → Makas ve aşık paftaları içinde seçilebilir kodlar ve mm tablosu bulunur. Geçersiz hatları düzeltin veya kaldırın.
- Boyanabilen çatı için RAL 9002 seçimi çatı paletindedir. Sac kapı RAL 9001 kalır. Tefrişe alaturka WC taşı, şömine ve baca, sekiz ve on kişilik masa eklendi. Plan ve model simgeleri yerleşim amaçlıdır. Masa ölçüleri değiştirilebilir başlangıç ölçüleridir. Baca geçişi otomatik delinmez.
- **İş kapsamı** üzerinden saha giderlerini kapsam dışı, firma veya alıcı olarak seçin. Nakliye, vinç, ekip yemeği, konaklama ve beton hazırlığı zeminde bir kez hesaplanır. Tefriş ve ferforje için firma veya alıcı tedariki ayrı seçilir. Alıcı kalemlerinde firma bedeli ve sevk miktarı oluşmaz.
- **Maliyet** sekmesinde kat bazında fiyat girin. Ara toplam sadece fiyatı girilmiş proje eklerini gösterir. Genel giderler ve atölye reçeteleri ana maliyet hesabındadır. Fiyatı bilinmeyen ürün için bedel uydurulmaz. İmalat veya mesnet onayı bekleyen satırların maliyet miktarı taslaktır. Sürekli direk bağlantısı kullanılan çok katlı projelerde eski bina toplamı kısıtı korunur.

## Kontrol ve sınırlar

H seçimlerinin dört kombinasyonu, üçlü H ve dörtlü dönüş, eski listeye dönüş, yeni belge, kayıt ve açma, atölye reçetesi, altı kolonlu hat, açıklık ve alıcı tedariki, tek ve iki katlı hesap denetlendi. Çelik makas denemesinde dört çatı yönü, kaydırılan makas, çoklu çatı ve pafta verisi kontrol edildi. İki katlı yerel örnekte 8 makas için bir test sırasında 7 travers, tek nakliye ve firmaya yansımayan vinç sınandı. Deneme fiyatları veya profilleri dağıtıma yazılmadı.

Gösterilen en, boy ve kotlar proje verisidir. Taşıyıcı yeterliliği, bağlantı, kaynak, ankraj, yangın geçişi veya net kesim onayı verilmez. Çeliğin et kalınlığı ve birleşim payları onaylı detay gerektirir. Kaynak DWG içindeki çakışan bloklar, elle yazılan ölçüler, S.K etiketi veya soğuk hava deposu adı otomatik ürün siparişine dönüştürülmedi. Orijinal dosya değiştirilmedi.

Yerel genel dağıtım dosyası Plan-Studio-309.zip için SHA-256 değeri 2dce74b7a8adc7e5348d432a9e80a702e400ef9341286ffc5f69baf9598a78d0
