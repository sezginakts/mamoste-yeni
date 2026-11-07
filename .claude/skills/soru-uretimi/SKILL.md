---
name: soru-uretimi
description: Okul uygulaması için kaliteli çoktan seçmeli (LGS tarzı) soru üretme ve denetleme defteri. Herhangi bir dersten soru, test, deneme ya da ödev sorusu üretirken; soru denetlerken; öğretmenin attığı örnek soru PDF'lerini incelerken MUTLAKA kullan. Yeni bir ders öğrenildiğinde bu defteri güncelle.
---

# Soru Üretim Defteri

Bu dosya bütün derslerde ortak kurallardır. Dersin farkları `brans/<ders>.md` içindedir; yalnızca üretilen dersin dosyasını oku. Örnek soru metni saklanmaz (telif ve boyut), yalnızca genellenebilir kural saklanır.

## Akış
1. Dersin dosyasını oku → soruları yaz (biçim aşağıda).
2. `node .claude/skills/soru-uretimi/denetle.mjs <sorular.json>` → uyarı kalmayana kadar düzelt.
3. Kendi kendini denetle (aşağıdaki "Elle kontrol").
4. Öğretmene cevap anahtarıyla sun. Doğrulanmamış olgu/tarih varsa açıkça söyle.

Biçim: `[{ "no": 1, "tur": "normal"|"oncul", "olumsuz": true?, "stem": "metin + öncüller", "q": "soru cümlesi", "opts": [4 şık], "a": 0-3, "ders": "inkilap", "sinif": 8, "unite": 2, "cikti": "İTA.8.2.3", "zorluk": 1-3 }]`

- `cikti`: yıllık plandaki öğrenme çıktısı kodu (`src/data/yearPlans/<ders>.json`). Kodu olmayan derslerde (Din, İngilizce) yalnızca `unite` verilir.
- Havuz dosyaları: `soru-atolyesi/sorular/<ders>/<sınıf>-<ad>.json`.
Uygulamaya giden test biçimi `{id, q, opts, a, not?}` (yalnızca yazı). Görsel gerektiren soruyu `"gorsel": "ne çizilecek"` ile işaretle; haritayı yazıyla betimleyip LGS sorusu gibi sunma.

## Kök
- Kaynaklı kök: metin, tablo, alıntı (söz, mektup, hatıra, rapor, gazete), kronoloji şeridi, harita. Ortalama okuma yükü 500–700 harf.
- "Bu bilgilere göre / metne göre" diyorsa cevap YALNIZCA metinden bulunmalı. Dış bilgi gerekiyorsa kök bunu belli etmeli. (Yapılmış hata: öncül, Atatürk'ün ölüm tarihini bilmeyi gerektiriyordu, kök "bu bilgilere göre" diyordu.)
- Olumsuz kök vurgulanır: **ulaşılamaz, söylenemez, değildir, gösterilemez**.
- Tek ve tartışmasız doğru cevap. "Ortak amaç / ortak özellik" sorusunda doğru şık bütün maddelere uymalı.

## Şıklar
- Dört şık; dil bilgisi yapısı aynı (hepsi mastar, hepsi yargı cümlesi…), kökle uyumlu.
- Uzunluk dengeli: doğru şık / çeldirici ortalaması 0,8–1,2. Sette doğru şık en uzun şık olma oranı ≈ %25'i geçmez.
- Kesin ifade (yalnızca, sadece, tamamen, hiçbir, asla, tüm, her, kesinlikle) şıklarda kullanılmaz; zorunluysa doğru ve yanlış şıklara dengeli dağıtılır. MEB sorularında bile bu ipucu bulunur (yanlış şıklarda "yalnızca/sadece", "tamamını"); biz daha sıkı uygularız. Not: "toprak bütünlüğü" gibi terimler kesin ifade değildir.
- Kökteki kelime yalnızca doğru şıkta tekrar etmez; eş anlamlısı ya da üst kavramı yazılır. Kalıp tekrarı da ipucudur (kökte "X'e karşı" → doğru şıkta "Y'ye karşı").
- "Hepsi / hiçbiri" şıkkı yok. Saçma, elenmesi bedava şık yok.
- Çeldirici kaynakları:
  (a) metinle çelişen;
  (b) doğru bilgi ama metinden çıkmaz;
  (c) maddelerden yalnızca birine uyan ("ortak" sorularında);
  (d) karıştırılan olay/kavram (bilinen yanılgı);
  (e) sözün tersi ya da yüzeysel okuma tuzağı.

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
- **Kökte sık kullanılan kalıplar:**
  - "aşağıdakilerden hangisine ulaşılabilir / söylenebilir"
  - "kesinlikle doğrudur / kesinlikle söylenir": çıkarım kesinliğini ölçer, bu kökte kullanılabilir
  - "hangisi ile açıklanır"
  - "hipotezlerden hangisine destek sağlayamaz"
  - İngilizcede olumsuz kökler büyük harfle yazılır: **NOT**, **DEFINITELY NOT**, **false**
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

## Elle kontrol (denetleyicinin göremediği)
- Kök–şık dil bilgisi uyumu; her çeldiricinin hangi yanılgıya dayandığı söylenebiliyor mu?
- Kök "metne göre" diyor da dış bilgi mi istiyor?
- Olgular ve tarihler doğru mu? Emin olunmayan tarih soruda kullanılmaz.
- Benzerlik: yayınevi veya MEB sorusunun metni ya da şıkları aynen kullanılmaz. Konu ve kurgu benzerliği kaçınılmazdır, metin benzerliği yasak.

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
- 2026-11-07: Madde yazım ilkeleri + denetleyici kuruldu. İlk 10 İnkılap sorusunda kök tekrarı (2), "en uzun şık = doğru" (4/8) ve öncüllerde "I, II ve III" eksikliği bulundu.
- 2026-11-07: MEB İnkılap ünite soru havuzu (1–6. ünite, 160 soru) incelendi → set dengesi oranları, öncül kümesi kuralı, soru türleri listesi.
- 2026-11-07: LGS 2025 sözel ve sayısal kitapçıkları (90 soru, cevap anahtarıyla) incelendi → LGS biçimi, öncül kuralı yumuşatıldı, Türkçe/Matematik/Fen/Din/İngilizce branş dosyaları açıldı.
- 2026-11-07: İlk 90 soruluk deneme üretildi (`havuz/8.json`, `havuz/deneme-lgs1.json`).
  - Denetleyicide sık yakalanan hata: doğru şıkta kökün kelimesi tekrar ediyor ("kapsamlı" → "kapsar", "uygulama" → "uygulamasına").
  - Denetleyiciye eklenenler: ders bazlı hedef oranlar; kısa şık (sayı, ad, kavram) ve "bilgi bulma" soruları için yanlış uyarı düzeltmesi.
