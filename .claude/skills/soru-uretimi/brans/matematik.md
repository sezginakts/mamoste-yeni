# Matematik (8) — LGS 20 soru

## Kapsam ve sınav
- **Konular (yıllık plan kodları):** çarpanlar–katlar, EBOB-EKOK `M.8.1.1` · üslü ifadeler, bilimsel gösterim `M.8.1.2` · kareköklü ifadeler `M.8.1.3` · veri, grafik `M.8.4` · olasılık `M.8.5` · cebirsel ifadeler, özdeşlik, çarpanlara ayırma `M.8.2.1` · doğrusal denklem, eğim `M.8.2.2` · eşitsizlik `M.8.2.3` · üçgenler, Pisagor `M.8.3.1` · dönüşüm geometrisi `M.8.3.2` · eşlik, benzerlik `M.8.3.3` · geometrik cisimler `M.8.3.4`
- **Görsel ağırlığı:** LGS 2025'te 20 sorunun yaklaşık 15'i şekil, kareli zemin ya da grafik istiyor. Bunlar uygulamaya ancak görsel desteği gelince girer.

## Sık kurgular (LGS 2025)
- Günlük hayat bağlamı (millî uçaklar, turşucu, beyaz eşya mağazası, gübreleme makinesi, tren vagonu) ve birden çok adımlı akıl yürütme. Tek işlemli soru çok az.
- Cebirsel ifade, şeklin çevre/alan bilgisinden kurulur (`M.8.2.1`).
- Üslü ifade bir problemin içinde verilir; şıklar üslü biçimdedir (3·2³ gibi).
- Kareköklü uzunluk (Pisagor + karekök); şıklar a√b biçimindedir.
- Eşitsizlik: koşullu aralık (her iki noktaya en az 35 m) → eşitsizlik şıkları (`M.8.2.3.1`).
- Olasılık: grafik ya da tablodan sayı bul, sonra olasılık hesapla (`M.8.5.1.5`).
- Üçgen eşitsizliği: uzunluk ilişkilerinden hangileri üçgen oluşturur (`M.8.3.1.2`).

## Yazıyla üretim kuralları (görsel yokken)
- Şekil gerekmeyen bağlamlar seç: problem cümlesi, tablo (metinle), koordinatı sayıyla verilen noktalar.
- Her sorunun cevabını programla hesapla. Her çeldiriciyi de bir hatalı yolu programla çalıştırarak üret (bkz. Güçlü çeldirici).
- Bir soruda ölçülen tek bir ana çıktı olsun; ara işlemler başka konudan olabilir.

## Şekilli soru denetimi — HER soru ayrı; bir madde geçmezse soru atılır ya da baştan yazılır
Hedef: hatalı soru ≈ 0. Şekil SVG değil sayıyla yazılır (`sekil: { kalip, ...değerler }`); kök ve şekil AYNI değerlerden üretilir, sayı elle iki kez yazılmaz.
1. **Birebir eşleşme:** kökteki her sayı, harf, birim şekilde aynen var; şekilde kökle çelişen ya da gereksiz etiket yok.
2. **Şekil mümkün mü (kodla):** üçgen eşitsizliği; açı toplamları (üçgen 180°, dörtgen 360°, doğru açı 180°); Pisagor; paralelde yöndeş/iç ters açılar eşit; daire grafiği %100 = 360°; sütun değeri eksen ölçeğinde; nokta eksen aralığında; benzerlik oranı tutarlı.
3. **Cevap kodla:** doğru cevap şekil değerlerinden hesaplanır ve `a` ile karşılaştırılır; her çeldirici adı konmuş bir hata yolundan kodla çıkar; şıklar birbirinden ve doğru cevaptan farklı.
4. **Tek cevap:** sorulan açı/kenar/nokta şekilde tek anlamlı işaretli; ikinci bir okuma başka cevap vermez.
5. **Cevap şekilden okunmaz:** bilinmeyen `?` ya da harf; cetvelle ölçülebilecek çizimde "Şekil ölçekli değildir".
6. **Görsel kontrol:** PNG'ye çevrilip bakılır — yazı taşması, üst üste binme, yazının üstünden çizgi, telefonda (~360 px) okunurluk; renk tek başına anlam taşımaz.
7. **Bağımsız ikinci çözüm:** soru cevaba bakmadan bir kez daha çözülür; sonuç farklıysa soru girmez.
Sunumda her soruya tek satır: `✓ 1–7` ya da takıldığı madde. Bir maddede hata çıktıysa nedeni genel kural olarak bu dosyaya yazılır.
Olgu tuzakları (Yedek hata listesine ek): bilimsel gösterimde 1 ≤ a < 10 · eğim = dikey / yatay değişim.

## Güçlü çeldirici (MEB LGS soru havuzu 1–6. ünite, ~15 soru çözülerek incelendi, 2026-11-07)
MEB'de yanlış şık rastgele sayı değildir. Kökteki bir koşulu atlayan, yarıda duran ya da kolay yolu seçen öğrencinin bulduğu sayıdır. Gözlenen türler:
1. **Koşulu atlama:** Kök bir sınır koyar ("18 cm'den fazla olmamalı", "1000 TL'den az", "360–400 cm arası"). Çeldirici, sınırı yok sayan çözümdür. Örnek: EBOB sınırı aşıyor; sınırı aşan değerle bulunan basamak sayısı yine de şıkta.
2. **Ara sonucu cevap sanma:** Basamak sayısı sorulur; basamak yüksekliği de şıktadır.
3. **Geçerli ama en iyi değil:** "En az / en çok" sorusunda koşulları sağlayan ikinci çözüm şıktadır (başka bir ortak bölen; k=2 için bulunan değer).
4. **Koşulların bir kısmını sağlama:** "5 ve 7 cm'lik kareler taşmadan" sorusunda 35'in katı olan ama aralıktaki uzunluğu bölmeyen kenarlar çeldiricidir. Öğrenci "35'in katı olmalı" der ve durur.
5. **Bir kalemi unutma:** Tasarruf sorusunda yıllık bakım ücretini unutan öğrencinin bulduğu ay şıktadır.
6. **Kavramı yanlış uygulama:** "Kareköke en yakın tam sayı" yerine tam kısmı almak. Son basamağı 6 olan kareyi bulup "her hanede bir rakam" koşulunu unutmak.
7. **Örnekle kurulan sezgi:** Kökteki örnek bir sezgi kurar ("büyük sayı söyleyen kazanır"). Şıklarda o sezgiye uyan büyük, bol bölenli sayılar vardır; doğru cevap hesapla çıkar.
MEB örneklerinde görülmeyen ama aynı mantıkla çalışan üç tür (ADAY, kullanıcının getirdiği reçeteden): 8. **Birim:** cm↔m, L↔mL, saat↔dakika dönüşümünü atlamak. 9. **Yön:** indirim/zam, kalan/harcanan tersine işlem. 10. **Sıra:** üst üste yüzdeleri toplamak (%20 + %10 indirim ≠ %30).
- **Yazım sırası:** Önce doğru çözüm. Sonra kökteki her koşul ve her adım için "bu atlanırsa ya da burada durulursa ne çıkar?" diye sor. Bu sonuçlardan, HATA YOLLARI FARKLI olan üçünü şık yap (iki şık aynı hatadan doğmaz: iki "uç değer", iki "rol karışması", iki "üs kuralı" olmaz). Hatası söylenemeyen sayı şık olamaz.
- **Örnek model (kargo):** "2 kg'a kadar 40 TL, 2 kg'ı aşan her kilogram için 12 TL; 5 kg kaç TL?" → 60 (5·12: taban ücreti unutma) · 64 (40+2·12: "aşan"ı 2 sanma) · **76** (40+3·12) · 100 (40+5·12: koşulu atlama). Dört şık da metnin sayılarından doğar.
- **Kökün yapısı:** Gerçek yaşam bağlamı + gereken formül kökün başında hatırlatılır ("çemberin çevresi 2πr'dir") + yeni bir işlem ya da oyun örnekle anlatılır + en az bir sınır koşulu. Formülü bilmek değil, koşulları birlikte kullanmak ölçülür.
- **Şık düzeni:** Sayısal şıklar HER ZAMAN küçükten büyüğe; konum dengesi, hangi hatanın küçük, hangisinin büyük sonuç verdiğine göre kurulur. Dört şık aynı biçimde (aynı ondalık basamak, birim, kök/kesir/tam sayı biçimi); yalnız doğru cevap tam sayı ya da yalnız o köklü olursa biçimden bulunur. Ara sonuç doğru cevaba yakın büyüklükte olur. Düzenli artan şıklarda (15–30–45–60) çeldiriciler cevabın katı ya da kesridir.
- **Yasak:** bağlama oturmayan sayı (negatif uzunluk, sıfır, gruptaki kişi sayısını aşan sonuç: metni okumadan elenir) · iki yorumla iki cevap veren metin.
- **Yedek hata listesi:** işlem önceliği · −2⁴ ↔ (−2)⁴ · √(a+b) = √a+√b · (a+b)² = a²+b² · (a−b)² ile a²+b² karışması · EBOB ↔ EKOK · olasılıkta sıralı ↔ sırasız · eğimde Δx/Δy · yuvarlama yönü (koli sorusunda yukarı yuvarlama).

## Kaynaklar
- Kullanıcının getirdiği "Matematik — Güçlü Çeldirici Reçeteleri" (2026-11-07): 1–7 bu dosyayla aynı; birim/yön/sıra, kargo örneği, biçim ve yasak maddeleri alındı.
- MEB LGS matematik soru havuzu, 6 ünite PDF (≈300 soru, cevap anahtarı yok). Çeldirici çıkarımı için 1, 2 ve 4. üniteden ~15 soru çözüldü. Şekilli sorular metne çıkmadığı için atlandı. 2026-11-07.
- LGS 2025 sayısal bölüm kitapçığı (A), Matematik 1–20; şekiller metne çıkmadı, yapı metinden çıkarıldı. İncelenme tarihi 2026-11-07.
