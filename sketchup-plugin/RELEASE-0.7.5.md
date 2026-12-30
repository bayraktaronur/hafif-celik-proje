# Prefabrikten Karkas 0.7.5

## Düzeltilen

- Döşeme ve çatıda 20 cm'den dar çıkıntılar karkasa katılmıyor, yalnızca sonuç penceresinde küçük bir not düşülüyordu. 9 cm ve üstü çıkıntılar artık ayrı kutu olarak çizilir.

## Yeni

- **Karkası güncelle (çizimi değiştirdim):** kaynak çizimi değişen karkasları yeniden çizer, değişmeyene dokunmaz. Çizimden silinen parçanın karkasını kaldırır, yeni parçayı ekler. Elle değiştirilmiş karkas için onay ister. Birlikte dönüştürülen duvar grupları yine birlikte hesaplanır.
- **Şaseyi duvar çeliğiyle hizala:** döşeme penceresindeki seçenek. Şase kenarı, üstündeki duvar karkasının dış yüzüne (en çok 80 mm) çekilir; cephe kaplaması şasenin önünden düz inebilir. Önce duvarlar dönüştürülmelidir.
- Menüdeki "Kaynak duvarları göster / gizle" artık "Çizdiğim duvar, zemin ve çatıyı göster / gizle".

## Bilinmesi gereken

- Küçük kutu taslaktır; ana panele bağlantısı ve taşıması hesaplanmamıştır.
- 0.7.4 ve öncesiyle çizilen karkaslarda dikme sıklığı kayıtlı değildir; güncellemede son kullanılan ayar geçerli olur.

## Kontroller

- Otomatik testler: çıkıntı ekleme/silme, işareti kaldırılan parça, birlikte dönüştürülen duvarlar, kayan bölme, silinen kaynak, şase hizası.
- SketchUp 2026, model kopyası: 18 karkastan hiçbiri gereksiz yenilenmedi, yalnızca eksik kutu eklendi; ikinci güncellemede değişiklik olmadı.
