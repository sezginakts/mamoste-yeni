---
name: soru-uretimi
description: Okul uygulaması için kaliteli çoktan seçmeli (LGS tarzı) soru üretme ve denetleme defteri. Herhangi bir dersten soru, test, deneme ya da ödev sorusu üretirken; soru denetlerken; öğretmenin attığı örnek soru PDF'lerini incelerken MUTLAKA kullan. Yeni bir ders öğrenildiğinde bu defteri güncelle.
---

# Soru Üretim Defteri

Bu dosya bütün derslerde ortak kurallardır. Dersin farkları `brans/<ders>.md` içindedir; yalnızca üretilen dersin dosyasını oku. Örnek soru metni saklanmaz (telif ve boyut), yalnızca genellenebilir kural saklanır.

## Akış
1. Dersin dosyasını oku → soruları yaz (biçim aşağıda).
2. `node .claude/skills/soru-uretimi/denetle.mjs <sorular.json>` → uyarı kalmayana kadar düzelt.
3. Kendi kendini denetle (aşağıdaki "Kalite kapısı").
4. Öğretmene cevap anahtarıyla sun. Doğrulanmamış olgu/tarih varsa açıkça söyle.

Biçim: `[{ "no": 1, "tur": "normal"|"oncul", "olumsuz": true?, "stem": "metin + öncüller", "q": "soru cümlesi", "opts": [4 şık], "a": 0-3, "ders": "inkilap", "sinif": 8, "unite": 2, "cikti": "İTA.8.2.3", "zorluk": 1-4, "celd": ["yem … → kilit …" her yanlış şık için, doğru şıkta ""] }]` (`celd` zorunlu, sunucuya gitmez; `yama-uygula` gibi araçlar boş gerekçeyi reddeder). Bir sorunun metni aynı dosyadaki başka bir sorunun cevabını veriyorsa `"catisir": [no, …]` yazılır; havuz aracı iki yönlü yapar, seçiciler (test, deneme, otomatik tekrar) ikisini aynı teste koymaz.

- `cikti`: yıllık plandaki öğrenme çıktısı kodu (`src/data/yearPlans/<ders>.json`). Kodu olmayan derslerde (Din, İngilizce) yalnızca `unite` verilir.
- Havuz dosyaları: `soru-atolyesi/sorular/<ders>/<sınıf>-<ad>.json`.
Uygulamaya giden test biçimi `{id, q, opts, a, not?}` (yalnızca yazı). Görsel gerektiren soruyu `"gorsel": "ne çizilecek"` ile işaretle; haritayı yazıyla betimleyip LGS sorusu gibi sunma.

## Kök
- Kaynaklı kök: metin, tablo, alıntı (söz, mektup, hatıra, rapor, gazete), kronoloji şeridi, harita. Ortalama okuma yükü 500–700 harf.
- **Ayrıcı sözcük:** Kök neyin, hangi kapsamda sorulduğunu söyler: "bu bilgilere göre", "asıl", "en kapsamlı", "nedeni", "amacı", "…den sonra". Ayrıcı sözcük yoksa öğrenci haklı olarak "bu da olabilir" der.
- **Katman uyumu:** Metin hem ayrıntı hem ana fikir taşır. "Asıl anlatılmak istenen" ana fikri, "bu bilgilere göre" ayrıntıyı sorar. Katmanı söylemeyen kök, "iki doğru"nun en sık nedenidir.
- "Bu bilgilere göre / metne göre" diyorsa cevap YALNIZCA metinden bulunur; dış bilgi gerekiyorsa kök bunu belli eder. (Yapılmış hata: öncül Atatürk'ün ölüm tarihini bilmeyi gerektiriyordu.)
- Olumsuz kök vurgulanır: **ulaşılamaz, söylenemez, değildir, gösterilemez**. Olumsuzluk kökte durur, şıkta durmaz; dört şık aynı kategoridedir, üçü metinle desteklenir.
- Tek ve tartışmasız doğru: her şık için "metnin hangi cümlesi bunu çürütür?" cevaplanabilmeli. "Ortak" sorusunda doğru şık bütün maddelere uyar.

## Şıklar
- Dört şık; dil bilgisi kalıbı, kesinlik ("kesin / olabilir"), kapsam dili ("bazı / bütün") ve soyutlama düzeyi aynı; kökle uyumlu.
- Uzunluk: doğru şık / çeldirici ortalaması 0,8–1,2; sette doğru şıkkın en uzun olma oranı ≈ %25'i geçmez.
- Kesin ifade (yalnızca, sadece, tamamen, hiçbir, asla, tüm, her, kesinlikle) şıkta yok; zorunluysa doğru ve yanlış şıklara dengeli dağıtılır. ("toprak bütünlüğü" gibi terimler kesin ifade değildir.)
- Kökün sözcüğü ya da kalıbı yalnız doğru şıkta tekrar etmez ("X'e karşı" → "Y'ye karşı" de ipucudur).
- **Ayna yok:** Doğru cevabın tam tersi şık olamaz (doğru "uzaklaştıkça azaldı", şık "yaklaştıkça azaldı"); öğrenci ikilemden okumadan eler. Başka bir olguyu ters çeviren çeldirici serbesttir (MEB İngilizce broşür sorusu).
- "Hepsi / hiçbiri" yok. Sayısal şıklar küçükten büyüğe.

## ÇELDİRİCİ: TEMEL İLKE (EN ÖNEMLİ KURAL; kullanıcı geri bildirimi + MEB incelemesi, 2026-11-07)
- **Yüzey ve ilişki:** Metin iki katman taşır. Yüzey: sözcük, sayı, ad, tarih. İlişki: kim, kime, ne zaman, ne kadar, hangi koşulda, hangi yönde, hangi kapsamda. **Çeldirici = doğru yüzey + kaymış ilişki. Doğru şık = doğru ilişki + değişmiş yüzey** (eş anlamlı, yeniden ifade). Yüzeyi eşleştiren öğrenci çeldiriciye, ilişkiyi kuran doğruya gider.
- **Her çeldiricinin üç parçası** `celd`'de yazılır: **yem** (gözün takıldığı metin ögesi) · **kilit** (şıkkı düşüren, metinde ya da kökte duran ilişki sözcüğü) · **hata yolu** (öğrencinin o şıkka varan gerçek okuma ya da işlem hatası). Biri yazılamıyorsa şık süstür, silinir.
- **Sağduyu testi:** Konuyu bilmeyen ama dikkatli bir okuyucu metni okumadan 1'den fazla şık eliyorsa çeldiricileri yeniden yaz.
- **Yasak çeldiriciler:** ilgisiz alan ("tarım teknikleri"), saçma ya da olumsuz değer ("kıskançlık"), herkesin bildiğine aykırı ("galip olarak çekilmesi"), tarafın çıkarına ters amaç.
- **Kutup homojen (zıt şık yok):** Dört şıkkın değer yönü ve tonu aynı; üç olumlu bir olumsuz, ayrık olanı ele verir. Orta ve zor sorularda hiç bozulmaz.
- Uzunluk dolgu sözcükle değil yeniden yazarak dengelenir. Kavram şıkları aynı türden ve aynı dönemden.

## SORU BİR DÜZENEKTİR: metin + kök + şıklar birlikte — BÜTÜN BRANŞLARDA
Güçlü çeldiriciyi metin hazırlar (yem), kök ayırır (kilit). Öğrenci dört şıkta da "bu da olabilir" der.
### Sürçme eksenleri: her çeldirici birine oturur; iki çeldirici aynı eksende olmaz
| Eksen | Ne kayar | MEB'de görülen |
|---|---|---|
| Zaman | önce/sonra, dönem | Sakarya sonrası: dört gerçek antlaşma; Sivas sonrası görevde "Başkomutanlık" |
| Aktör | kim, kime | Rusya'daki sonuç İngiltere'ye yazılır; anlatıcı ↔ çiftçi |
| Kapsam | bazı/bütün, yerel/ulusal | "bir hat çizdi" → "varlığına son verdi"; "bugünkü şeklini aldı" |
| Koşul | koşulu atlama, kısmi koşul | "18 cm'den fazla olmamalı", "aşan", "en az", "35'in katı" deyip durma |
| Yön | artış/azalış, ters karşılaştırma | broşürde saat sırası çevrilir |
| Kategori | tanım/örnek, komşu kavram | hürriyet ↔ millî tarih; infak ↔ zekât; dönüşlü ↔ edilgen |
| Modalite | kesin/olası, zorunlu/gönüllü | "kesinlikle söylenir" kökünde aşırı çıkarım |
Matematikte **nicelik** (ara sonuç, birim, yuvarlama) sekizinci eksendir; sözelde karşılığı "kısmen doğru yargı"dır. `celd` gerekçesi eksenle başlar: `[aktör] yem … → kilit …`.
### Deneyim kuralları (ders reçeteleri `brans/<ders>.md` → "Güçlü çeldirici")
- **K1** Hata yolu olmayan şık yazma; sayısal çeldirici hesaplanır.
- **K2** Çeldiricilerin çoğu kendi başına DOĞRU olsun; yanlışlığı yalnız bu metne, koşula ya da kategoriye göre olsun. Bütünüyle yanlış şık en kolay elenen şıktır.
- **K3** Yemi metne koy: metnin sözcükleri çeldiricilerde yankılansın, doğru şık eş anlamlıyla yazılsın.
- **K4** Metinde ikilik kur (iki kişi, iki yön, iki koşul, iki adım); çeldirici öbürüne ait olsun, kök hangisini sorduğunu söylesin.
- **K5** Kök ya da örnek bir sezgi kursun, çeldirici o sezgiyi ödüllendirsin; doğru cevap ancak tam okuma ya da tam işlemle çıksın.
- **K6** Yarıda durmayı yakala: ara sonuç, ilk koşulu sağlayan değer, geçerli ama en iyi olmayan çözüm, maddelerden yalnız birine uyan yargı şıkta olsun.
- **K7** Aynı malzeme, farklı bağlantı: şıklar aynı sözcük ya da sayıları taşısın, fark ilişkide olsun; biçimden eleme yapılamasın.
- **K8** Her çeldirici farklı eksende düşsün.
- **K9** Kilit tek sözcük olabilir ama metinde ya da kökte ve görünür olmalı. Dış bilgi yem olabilir, kilit olamaz (İnkılap ve Din'de dönem/kavram bilgisi bilinçli yemdir; ayıran sözcük yine metindedir).
- **K10** Görünürde çelişen iki doğru: "söylenemez" sorusunda iki doğru yargı birbirine zıt görünür (bölgesel toplanış ↔ ulusal karar); asıl yanlış, metindeki bir şart cümlesinin yanlış yorumudur.
- Öncüllü sorularda her öncül metnin bir cümlesine bağlanır; yanlış öncül de bir eksende kayar.
### Üretim sırası
1. Kazanım: ölçülen tek işlem.
2. Hata yolları: öğrencinin bu konuda yaptığı üç gerçek yanlış. Çeldiriciler bunlardan doğar. (Matematikte önce doğru çözüm hesaplanır, sonra her adım ve koşul için "burada durulursa ya da atlanırsa ne çıkar?")
3. Metin: kilitleri (sayı, aktör, zaman, koşul, kapsam) yerleştir, yemleri serp.
4. Kök: işlem sözcüğü + ayrıcı sözcük + katman.
5. Doğru şık: birkaç cümlenin birleşimi, kendi sözcükleriyle.
6. Çeldiriciler: her biri bir hata yolundan, ayrı eksende; `celd` yazılır.
Önce doğru şıkkı yazıp sonra yanlış uydurmak süs çeldirici üretir.
### Zorluk (ADAY kural; öğrenci verisiyle sınanacak)
Kolay: tek kilit, yem şart değil. Orta: iki kilit (biri metinde, biri kökte), güçlü yem. Zor ve çok zor: üç kilit; en az iki çeldiricinin yemi metinde; yem ile kilit metnin farklı yerlerinde. Kelime bilgisi, görünmez ayrıntı ya da uzun metinle kurulan zorluk sahtedir. Doğru şık metnin bir cümlesini aynen tekrar ediyorsa soru kolaydır.

## Öncüllü sorular
- Şık kümesi örnekleri: `Yalnız I | I ve II | II ve III | I, II ve III` · `Yalnız II | Yalnız III | I ve II | II ve III` · dört öncülde ikililer `I ve II | I ve IV | II ve III | III ve IV`.
- "I, II ve III" bazı sorularda bulunmalı ama her soruda değil:
  - MEB havuzunda 68 öncüllü sorunun 61'inde var.
  - LGS 2025'te İnkılap'ta 2/2, Din'de 0/1, Fen'de yaklaşık 1/6 soruda var.
  - Kural: sette hiç olmaması ya da hep olması ipucudur; set içinde karıştır, bazen doğru cevap da o olsun.
- Cevap set boyunca çeşitlenir: kimi "Yalnız…", kimi ikili, kimi üçlü. Ara sıra dört öncül (I–IV) olur; dört öncülde şıklar ikilidir.

## LGS biçimi
- **Sözel bölüm:** 50 soru, 75 dk (Türkçe 20, İnkılap 10, Din 10, İngilizce 10).
- **Sayısal bölüm:** 40 soru, 80 dk (Matematik 20, Fen 20).
- Dört şık. Net = doğru − yanlış/3. Boş bırakılabilir.
- **Sık kök kalıpları:** "hangisine ulaşılabilir / söylenebilir" · "kesinlikle söylenir" (çıkarım kesinliğini ölçer) · "hangisi ile açıklanır" · "hipotezlerden hangisine destek sağlayamaz" · İngilizcede olumsuz kök büyük harfle: **NOT**, **DEFINITELY NOT**, **false**.
- **Görsel ağırlığı (LGS 2025):**
  - Matematik: 20 sorunun yaklaşık 15'i şekil, kareli zemin ya da grafik ister.
  - Fen: yaklaşık 13'ü model, şema ya da deney düzeneği ister.
  - Uygulamada görsel desteği yokken yazıyla çözülebilen kurgular seçilir (deneyi ya da tabloyu cümleyle anlat). Bu fark sunumda açıkça söylenir.
- Öncül cümlelerinde de kesin ifade ve kök tekrarı kuralları geçerlidir.

## Set dengesi (10 soruluk test hedefi; MEB İnkılap havuzundan ölçüldü)
- Öncüllü yaklaşık %40, olumsuz kök %30–40, tablo/harita/görsel yaklaşık %25, alıntı yaklaşık %30, kavram şıklı birkaç soru.
- Doğru şık A/B/C/D'ye dengeli; aynı harf art arda en çok 2 kez.
- Soru türleri karışık olmalı: çıkarım · amaç · neden · sonuç · ortak özellik · ilişkilendirme (ilke/kavram) · kişilik özelliği · en uygun başlık · değinilmeyen alan (siyasi/sosyal/dinî/askerî/ekonomik) · tablo karşılaştırma · kronoloji · harita · alıntıdan yargı.

## Havuzlar ve zorluk (kullanıcı kararı, 2026-11-07)
- **Üç ayrı havuz** (`amac`): `deneme` (aylık LGS denemesi) · `test` (haftalık / konu testi) · `tekrar` (ders sonrası). Bir soru yalnız bir havuzdadır; deneme sorusu teste ya da tekrara çıkmaz. Üretirken havuzu baştan belirle.
- **Zorluk 4 düzey:** 1 kolay (doğrudan bilgi/tek adım) · 2 orta (iki adım, çıkarım) · 3 zor (çok adım, dikkat isteyen çeldirici) · 4 çok zor (yeni durum, birleştirme; derste öğretmenle çözülecek düzey).
- **Tekrar testi (haftalık, 10 soru):** 3 kolay + 4 orta + 2 zor + 1 çok zor, KOLAYDAN ZORA sıralı. Amaç öğrenmeyi pekiştirmek ve motive etmek; kolaylar gerçekten kolay olmalı. Tekrar havuzunda her öğrenme çıktısına bu dağılımın en az iki katı soru gerekir.
- **Deneme:** LGS biçimi, sıra KARIŞIK. MEB resmî zorluk oranı yayımlamıyor; başlangıç varsayımı %25 kolay, %45 orta, %25 zor, %5 çok zor (`bank.js → DENEME_ORAN`). Öğrenci sonuçlarındaki doğru oranıyla (madde güçlüğü p) düzeltilecek; düzeltince bu satırı güncelle.
- **Kim gönderir (kullanıcı kararı, 2026-11-07):** tekrar testi HAFTALIK OTOMATİK (haftanın son dersinden sonra, haftanın öğrenme çıktılarından) · test öğretmen istediğinde (konu ağacı) · aylık deneme öğretmen gönderir, yalnız İŞLENEN konulardan.

## Kalite kapısı (elle; denetleyici göremez). Her orta ve zor soruda 0/1 puan; geçme: 10/12 ve 1, 3, 6, 7 tam
1. Sağduyu: bilmeyen dikkatli okuyucu en fazla 1 şık eliyor.
2. Her çeldiricinin yem, kilit ve hata yolu `celd`'de yazılı.
3. Kutup homojen; ayrık olumsuz ya da aykırı şık yok.
4. Ayna çeldirici yok.
5. Uzunluk 0,8–1,2; kalıp, kesinlik ve kapsam dili paralel.
6. Tek doğru: her şık metnin bir cümlesiyle çürütülüyor, ikinci savunulabilir şık yok.
7. Kilit metinde ya da kökte; kökte cevap yazılı değil ("Selanik'te doğdu … hangi şehirde?"); "metne göre" deyip dış bilgi istemiyor.
8. Çeldiriciler farklı eksenlerde.
9. Olgu ve tarihler doğru; emin olunmayan tarih kullanılmıyor.
10. Sayısal şıklar sıralı; sette doğru şık konumu dengeli, aynı eksen art arda gelmiyor.
11. Madde bağımsızlığı: bir sorunun metni aynı havuzdaki başka bir sorunun cevabını vermiyor (aynı kişi ya da olay iki soruda geçiyorsa kilitler çakışmıyor).
12. Benzerlik: MEB ya da yayınevi sorusunun metni veya şıkları aynen yok.

## Denetim hattı
1. `denetle.mjs`: uzunluk, kesin ifade, kök örtüşmesi, iç içe şık, öncül kümesi, set dengesi.
2. Kör çözme: şıklar kök olmadan, cevabı bilmeyen ayrı bir çözücüye verilir. Şans düzeyinin (%25) belirgin üstünde bulunursa soru atılır.
3. Bağımsız çözme: ayrı çözücü cevabı bulmalı, ikinci savunulabilir şık olmamalı.
4. Öğretmen onayı: olgu, tarih, düzey.
5. Yayından sonra madde analizi:
   - güçlük p (önerilen 0,3–0,8);
   - ayırt edicilik = üst %27 doğru oranı − alt %27 doğru oranı (0,3 altı gözden geçirilir, eksi çıkarsa soru atılır);
   - hiç seçilmeyen ya da üst grubun çok seçtiği çeldirici düzeltilir.

## Defteri güncelleme (her yeni PDF, öğretmen geri bildirimi, bulunan hata sonrası)
- Yalnızca genellenebilir kuralı yaz; ders özelini `brans/<ders>.md`'ye, ortak olanı buraya.
- Önce var olan maddeyi güncelle ya da birleştir, sonra ekle. Sayı varsa kaynağını yaz.
- Sınırlar: bu dosya 150 satırı, branş dosyası 60 satırı geçmez. Aşınca sadeleştir.
- Yeni ders dosyası başlıkları: Kapsam ve sınav · Sık kurgular · Kavram şıkları · Olgu tuzakları · Yapılan hatalar · Kaynaklar.
- En alttaki öğrenme kaydına tek satır ekle; 15 satırı aşınca eskileri sil.

## Öğrenme kaydı
- 2026-11-07: Kullanıcının getirdiği "Çeldirici Mühendisliği" belgesiyle karşılaştırıldı. Eklenenler: yüzey/ilişki ilkesi, hata yolu, ayna yasağı, 7 eksen, ayrıcı sözcük, katman uyumu, madde bağımsızlığı, üretim sırası, 12 maddelik kalite kapısı. Belgenin zorluk kalibrasyonu (orta = 2 kilit) MEB ile sınanmadığı için ADAY.
- 2026-11-07: 190 soru K1–K9'a göre gözden geçirildi: 82'si değişti (47'sinin metni), her çeldiriciye `celd` gerekçesi yazıldı. Sözcük örtüşmesi ölçütü yalnız %50 → %55 arttı; asıl ölçüm kör çözme ve öğrenci madde analizi.
- 2026-11-07 (çeldirici): Kullanıcı üç kez uyardı: sağduyuyla elenen şık → zıt şık → "kök ve şık birlikte çalışmalı, her branşta". MEB İnkılap havuzu, LGS 2025, MEB matematik havuzu (≈15 soru çözüldü) ve 2024-2025 sözel örnekleri (25) incelendi → "Soru bir düzenektir" + Deneyim kuralları K1–K9 + branş "Güçlü çeldirici" bölümleri.
- 2026-11-07 (kuruluş): Madde yazım ilkeleri + denetleyici kuruldu. İlk sorularda bulunanlar: kök tekrarı, "en uzun şık = doğru", öncüllerde "I, II ve III" yok, kökte cevabı söyleyen soru. MEB İnkılap havuzu (160) ve LGS 2025 (90) → set dengesi, LGS biçimi, branş dosyaları.
