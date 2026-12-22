# Plan Studio 5.9.291 · İç merdiven korkuluğu

**DEV-KAT-KORKULUK** · [Plan Studio](../taslaklar/odak-atolyesi/prefabrik-291.html) · [Testler](../tests/building-291.cjs)

## Kullanım

1. Katlar → Ara kat şasesi bölümünden boşluğu tanımlayın. Merdiven sekmesinde kat çiftini ve boşluğu seçin.
2. Merdiven yerleştir ile alt kolun yönünü belirleyin. Önceden eklenen tip için Korkuluğu düzenle düğmesini kullanın.
3. İç alt kol B ve iç üst kol C, M orta dikmesini paylaşır. Üst boşluk koruması A ile D ve E duvar küpeştelerini ayrıca inceleyin. Bu detaylar fotoğraflardan doğrulanamadığı için otomatik açılmaz.
4. Ölçüleri mm olarak girin. Her kol için üst hat, alt kayıt, uç dikme ve ara çubuk ayrı tutulur. Ara çubukların sayısı için iki yüz arasındaki yatay net eni ve çubuk enini girin. Profil ve düşüm bilinmiyorsa boş bırakın. Sıfır, pay alınmayacağını belirtir.
5. İmalat paftası bölümü A3 PDF, eksen DXF ve CSV taslağı verir. Projeye uygula, ardından Kaydet ile iki katın çizimini ve tüm ayarları aynı proje JSON dosyasına alın. Katlar → Malzeme ve imalat ekranı bina Excel’ine de aktarılır.

## Geometri ve sınırlar

U483 tipinde 4 düz, 8 döner ve 3 düz basamak bulunur. Çıkış üst kata hizalanır. İlk basamak yalnız alt kat planında görünür. Bu tip tek bir kat farkı için modellenmiştir. Uymayan projelerde otomatik esnetilmez. Eski şematik tip, kullanıcı seçim yapana kadar korunur. Yön değiştiğinde şase açıklığının karşı yüzüne hizalanır. Açık yan yüzler, döşeme kenarı ve baş yüksekliği yerinde kontrol edilmelidir.

Şase kesimleri ve alanı boşluk sınırına bağlıdır. Korkuluk eklemek açıklığı değiştirmez. İki eğimli kol için bir ortak dikme sayılır. Aks boyu yatay boy ve kot farkının hipotenüsüdür. Alt kayıt paralel kabul edilir. Uç kesimleri ayrıca ölçülür. Net aralık, yatay net enden toplam çubuk enini çıkarıp aralık sayısına bölerek hesaplanır. Sınır 100 mm’den kullanıcı tarafından ayrılan pay düşülerek denenir. Bu kontrol düşey ve üçgen boşlukları ya da yük altındaki esnemeyi doğrulamaz. Görseldeki örnek çubuklar, varsayılan kesitler ve yükseklikler malzeme siparişi oluşturmaz. Sevk alanları boş kalır.

## İmalat öncesi

Bu sürüm mevcut geometrinin karşılaştırma modelidir. Türkiye’de [Planlı Alanlar İmar Yönetmeliği](https://www.mevzuat.gov.tr/anasayfa/MevzuatFihristDetayIframe?MevzuatNo=23722&MevzuatTertip=5&MevzuatTur=7) geçerliyse örnek tip madde 31’deki kol eni, rıht ve basış ölçülerini karşılamaz. 38. maddedeki koruma yüksekliği ve yük altında geçiş kontrolü ayrıca yapılmalıdır. [Bakanlık kılavuzu](https://www.aile.gov.tr/media/161634/erisilebilirlik_-kilavuzu_binalar_2024.pdf#page=30) tutunma küpeştesini ele alır. Üst koruma kotu ile tutunma kotu ayrı incelenir.

[Çelik kutu profil kataloğu](https://borusanboru.com/media/2911/konstru-ksiyon-profiller-2025-dijital.pdf#page=3) ve [ferforje örnekleri](https://www.sahbanlar.com/dovme-motifli-demirler) yalnız örnek boyut araştırmasına kaynak oldu. Atölye kesiti, çelik kalitesi, kaynak, et kalınlığı, profil boyu, yükler ve ankrajlar yetkili proje ve atölye kontrolü gerektirir.

## Doğrulama ve devir

286–291 bina testleri, iki yönde yerleşim, ortak dikme, açıklık, ölçü saklama ve dört katalog tipinin eski şematik davranışı kontrol edildi. Yerel çalışma paketi outputs/PlanStudio-291 dizininde. Kaynak yolları ve SHA-256 özetleri aynı klasördeki Kaynaklar.txt dosyasında. Siparişe özgü çizimler, proje JSON dosyaları, görseller ve Excel çıktıları ortak depoya dahil edilmedi.
