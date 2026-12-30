# Temiz su dağıtımı · Ön tasarım

30 Aralık 2026 · [Ortak hesap](../taslaklar/odak-atolyesi/clean-water-branches.js) · [Bağımsız test](../tests/clean-water-branches.cjs)

## Kapsam ve karar

Kullanıcı ekibin kolektör kullanmadığını belirtti. Her beslemede ana boruyu devam ettir, tüketiciye T ile ayrıl. Ürün çıkarmak geri kalan yolun bağlantısını kesmemeli. Sıcak ve soğuk fiziksel olarak ayrı ağlardır. Bir ürünün vanası başka bir ürünü beslemez. Kesişimler ortak düğüm oluşturmaz.

İki dış giriş, sıcak suyun yapı dışında sağlandığı örnek içindir. Kaynak bina içindeyse sıcak hat cihazdan başlatılmalıdır. Bağlantı tipi ürün föyünden doğrulanır. [MEB temiz su tesisatı](https://megep.meb.gov.tr/mte_program_modul/moduller_pdf/Temiz%20Su%20Tesisat%C4%B1.pdf) ve [Arçelik tek girişli makine kılavuzu](https://download.arcelik.com.tr/LongUserManualHtml/tr-TR/7249229984943243.html) ürünlerin besleme türü için incelendi.

## Ev-74 zemin kat

Zemin kat banyosu 245 × 305,75 cm net. Duş sol duvar bataryasından, lavabo sağ duvardan sıcak ve soğuk alıyor. Ayaklı klozetin rezervuarı, isteğe bağlı ayrı taharet musluğu ve tek girişli çamaşır makinesi soğuk su alıyor. Makine, ayrı taharet ve iki dış giriş açıkken toplam beş soğuk ve iki sıcak tüketim bağlantısı var. Örnekte iki besleme de iki yana ayrıldığından toplam beş T çiziliyor. Bunlar bu geometriye ait taslak sayılardır.

Üst duvarda sağ iç köşeden 59,75 cm mesafede H aksı var. Yalnız görsel deneme için dış giriş aralığı 20 cm ve giriş ortası 41 cm seçildi. Orta nokta 50 cm yapılınca sıcak su çizgisi ile H aksı arasında 0,25 cm kalıyor. Sağ duvardaki lavabo sıcak su sembolü H aksına 2,25 cm uzaklıkta. Profil eni ve gerçek armatür ölçüleri bilinmeden bu noktalarda geçiş kesinleştirilemez. Klozet beslemesinin vasistas altındaki yüksekliği ayrıca kontrol edilmeli. Makine ve lavabo arasında başlangıçta 40,5 cm kalıyor.

## Denetim ve sınırlar

Ortak hesap tek bir kesintisiz duvar yolunda girişten iki yana sıralar, ortak parçaları bir kez kurar ve hangi ürünün hangi parçadan beslendiğini tutar. Duvar arama ve engel aşma henüz uygulanmadı. 397 programı değişmedi. Bu aşama kullanıcının çalışma biçimini doğrulayan bağımsız bir öneridir.

Mimar, mühendis ve yapı kontrolü zemin kat taslağını inceledi. H aksları, seçili yol, geçişler, 1 cm adım, sürükleme, makinenin silinmesi ve lavabo sürekliliği denetlendi. Dar ve geniş ekran ile açık ve koyu tema incelendi. Ortak hesap testi ve 397 üzerinde yeni proje ve taşıma kontrolü geçti. Tesisat önerisi onaylı uygulama projesi değildir.

Sonraki adımda sıcak su kaynağını, iç duvar yüzünü, kılıf ve yalıtım ile vana erişimini, açıklık ve taşıyıcıları denetle. Duvar geçişini, basınç, debi ve boru çapı hesabını mühendislik kontrolü olmadan kesinleştirme. [Bakanlık sıhhi tesisat tasarım şartnamesi, bölüm 2.3](https://webdosya.csb.gov.tr/db/yfk/icerikler/sartname-mgts-02-sihhi-tesisat-20201026120845.pdf#page=6)

## SHA-256

~~~
a54d982b4bc05c4a9d1ca540511810f6fda3c9b2a667f472599dc026cb198232  taslaklar/odak-atolyesi/clean-water-branches.js
fa2d2db5331a5463a3fe02fd0700776ca68cc34c57287c9cb700cd00802b64ae  tests/clean-water-branches.cjs
526df92f4ea535d55e8506894fabe8799697b05f128c4e6ad85206b72d74aa17  outputs/Banyo/Ev-74-Banyo-397.html (yalnız yerel)
46bc1f00e355cd680bcd22ce3c56c9702636744a97d32813138dc77c0cea4f26  taslaklar/odak-atolyesi/prefabrik-397.html
~~~
