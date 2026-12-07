# WALL-CHAIN-222

Kullanıcının f9bbbea1 / 47f94b83 / 9fda9deb ekranları: bir yan kol, alt yatay, son yan kol sırası 72,75 cm hatasıyla reddediliyor. 221 yalnız önceden iki yan kol varken kapanışı kapsıyordu; bu eksiklik düzeltildi. Yerel Maltepe başlangıcından UI ile 1+Enter, dönüşte 2+Enter, mevcut karşı köşeye tıkla sırası çalıştırıldı. Düzeltmeden önce aynı 72,75 hatasıyla başarısız olduğu doğrulandı.

Yeni son kolun köşe bağlantısı henüz kayıtlı olmadığı için oda sınıflaması sonrasında yerel panel referansı kayboluyordu. pfSetNewCornerRoot yeni segmentin iki ucunu da eklenmeden önce inceler; geçerli dışa devam eden kolun kökünü atar. Önizleme, kapanış denemesi ve gerçek addSeg aynı yordamı kullanır. Üretim doğrulaması, panel kesim formülleri ve köşe payları değişmedi.

test-wall222.cjs müşteri JSON yolunu argüman alır; müşteri verisi depoya konmadı. Sol/ön/sağ ve sağ/ön/sol; son kolu alttan yukarı veya üstten aşağı kapatma: dört UI senaryosu geçti. Zincir dönüşte mevcut uç payıyla alt aks 1902,5 oldu; iki yan net kesim 125,5. Alt yatay 62,75+125,5+62,75. Önizleme bir tam panelle aynı; iki hedef H3. Eski bina panelleri aynı. Sil/yeniden çiz, undo/redo, kayıt/yeniden açma geçti.

221 iki yan/ön ve iki yarım arası kapanış kontrolleri ayrıca tekrar çalıştırıldı. 218 tam/yarım/iki panel ve corner-contact 12 üretim karşılaştırması, 40 temas, 3B/metraj, filtre/zoom/export kontrolleri geçti. İki yan kolun önceden sabit olduğu senaryo 120,5 net köşe kesimini korur; zincir dönüş senaryosu mevcut kuralla alt aksı 5 cm ilerlettiğinden net 125,5 verir. İki farklı koordinat düzeninin tüm boylarının aynı olduğu iddia edilmez.

Son canlı çizim kaydı alınmadı; kullanıcının ekranı doğrudan değiştirilmedi. 222 sürümlü giriş yerel. GitHub gönderimi önceki otomatik onay reddi nedeniyle yapılmadı. Diğer açık işler devam eder.
