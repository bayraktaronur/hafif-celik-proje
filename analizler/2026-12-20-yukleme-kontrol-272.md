# Plan Studio 5.9.272 yükleme kontrolü

20 Aralık 2026 · DEV-YUKLEME-KONTROL272

Kaynaklar uygulamanın single-engine.js dosyasındaki LoadingList.calculate ve RoofStudio.billRows çıktıları, kayıtlı proje, orijinal siparişin miktarlı kalemleri ve imalat çizimidir. Çalışma sürümü 7bfe0cb. Yerel müşteri raporunun tam dosya adları ve kaynak özetleri çalışma klasöründe tutuldu. Bu kayda müşteri bilgileri eklenmedi.

## Bulgular ve sıradaki adım

- Baş makas omegasının adedi Z sacına geçici olarak taşınıyor. İmalat resmindeki eğimli üst kenarların toplamına göre hesaplanan alt sınır siparişle uyumlu. Stok boyları arasında kısa artık kullanımı ve izin verilen ek sayısı bilinmeden bu değer otomatik kesim kuralına dönüştürülmemeli.
- Özel baş makasın ayrı gösterilmesi, cumba orta makası için çizim ile sipariş uyuşmazlığı ve menfez sayım kuralı açık. Önceki Alın V ve ona bağlı kapama U kuralı korundu.
- Alıcıya ait kapılar için takımı, kör kasalı panoyu ve aksesuar satırlarını ayrı değerlendirmek gerekiyor. Müşteri talebiyle eklenen kalemler, onaylı yedekler ve siparişten girilmiş şeritler otomatik hesap doğrulamasından ayrıldı.
- Kesim taslağı, net metraj, sipariş boyu ve sevk satırı ayrı kontrol edildi. Bir satırın yüklemede görünmemesi, fiziksel ihtiyacın sıfır olduğunu göstermiyor.

Kaynak program özeti SHA-256 · taslaklar/odak-atolyesi/single-engine.js · 4b505644689deb5f2ad2c2d5836c15502dbbfd1797e77910661b7ba796886880

Yalnız inceleme yapıldı. Uygulama davranışı, proje ve sipariş değiştirilmedi.
