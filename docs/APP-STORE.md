# App Store yayını — Okul (öğretmen) ve Okul Öğrenci

Bu belge App Store Connect'te doldurulacak her alanı ve yayın sırasını içerir. Uygulamadaki uyum ayarları kodda
yapıldı (aşağıda “Uygulamada yapılanlar”).

**İki ayrı uygulama, tek kod, aynı sunucu** (`app.config.js`, `APP_VARIANT`):

| | Okul (öğretmen) | Okul Öğrenci |
|---|---|---|
| Telefonda görünen ad | Okul | Okul Öğrenci |
| Paket kimliği | `com.ingapp.cumle` | `com.ingapp.ogrenci` |
| EAS profili (deneme / mağaza) | `preview` / `production` | `ogrenci-preview` / `ogrenci-production` |
| App Store Connect kaydı (Apple ID, `eas.json → submit.ascAppId`) | 6829294277 “Okul – Öğretmen Asistanı” | 6829294611 “Okul Öğrenci” |
| Açılış | Doğrudan öğretmen (rol seçimi yok) | Doğrudan öğrenci (rol seçimi yok) |

`npm start` / `npm run web` (değişken yok): ikisi bir arada, rol seçilir — yalnız geliştirme ve web testi için.
Öğrenci uygulamasının ilk derlemesinde EAS yeni paket kimliği için Apple hesabına giriş ister (yeni App ID + imza).

Aşağıdaki bölümlerin çoğu öğretmen uygulaması içindir; öğrenci uygulamasının farkları “Okul Öğrenci” bölümünde.

## Adresler (herkese açık sayfalar)

| Alan | Adres |
|---|---|
| Gizlilik Politikası URL'si | https://sezginakts.github.io/mamoste-tahta/uygulama/gizlilik.html |
| Destek URL'si | https://sezginakts.github.io/mamoste-tahta/uygulama/destek.html |
| Pazarlama URL'si (isteğe bağlı) | https://sezginakts.github.io/mamoste-tahta/uygulama/ |
| Kullanım koşulları (Açıklamanın sonuna yazılabilir) | https://sezginakts.github.io/mamoste-tahta/uygulama/kullanim.html |

Kaynak: `tools/site/` → `node tools/tahta/uret.mjs` ile `tahta-site/uygulama/`'ya kopyalanır → tahta-site push.

## Uygulama bilgileri

| Alan | Değer |
|---|---|
| Ad | Okul – Öğretmen Asistanı (alınmışsa: “Okul: Ders ve Sınıf”) |
| Alt başlık (≤30) | Ders planı, evrak ve ödev |
| Birincil dil | Türkçe |
| Paket kimliği | com.ingapp.cumle |
| SKU | okul-ios-1 |
| Kategori | Eğitim (ikincil: Verimlilik) |
| Fiyat | Ücretsiz; uygulama içi satın alma: yıllık, otomatik yenilenen Premium abonelik (`okul_premium_yillik`, 450 TL) |
| Cihaz | Yalnız iPhone (iPad'de iPhone görünümüyle çalışır) |
| Telif | 2026 Sezgin Aktaş |

**Anahtar kelimeler (98/100):**
`öğretmen,ders programı,yıllık plan,kazanım,öğrenme çıktısı,evrak,zümre,ödev,akıllı tahta,MEB,sınıf`

**Tanıtım metni (≤170):**
Uygulamayı açtığında o saatteki dersinin öğrenme çıktısı karşında. Yıllık plan, evrak, sınıf oyunları ve ödev tek yerde.

**Açıklama:**

```
Okul, ortaokul öğretmenleri için hazırlanmış reklamsız bir ders asistanıdır.

UYGULAMAYI AÇINCA DERSİN KARŞINDA
Ders programını bir kez gir; ana sayfada o saatte gireceğin sınıf ve o dersin öğrenme çıktısı yazar. Millî Eğitim Bakanlığının yayımladığı 2026-2027 çerçeve yıllık planları hazırdır; dilersen kendi planını Excel ya da Word dosyasından yükleyebilirsin. Tatiller eğitim takviminden gösterilir.

EVRAKLAR
Zümre tutanakları, ŞÖK, veli toplantısı, sınıf rehberlik planı, kulüp dosyaları, BEP belgeleri, sınav ve ölçme evrakları okul ve sınıf bilgilerinle doldurulmuş olarak hazırlanır. Önizle, gerekirse düzenle, Word dosyası olarak indir.

SINIF VE ÖDEV
Sınıfının oturma planında öğrenciye dokun: artı / eksi, hatırlatmalı not, ödev ve öğrenme çıktısı durumu. Sınıfına 8 haneli kod ver; öğrencilerin "Okul Öğrenci" uygulamasından hesap açmadan, okul numarasıyla katılır. Ödev ve test gönder, teslimleri ve sonuçları gör, geri bildirim ver. Velilere kısa mesaj yaz.

SINIF ETKİNLİKLERİ
Pasaparola, Zaman Şeridi, Türkiye Haritası, Cümle Kur, Çarkıfelek, Denklem Terazisi, Fikir Çarkı ve daha fazlası. Akıllı tahtada oynatmak için tek dosya olarak indir.

ÖĞRETMEN TOPLULUĞU
Okulundaki, ilçendeki ve ilindeki zümre öğretmenleriyle ve bütün branşlardan öğretmenlerle yazış, birebir mesajlaş. Topluluk yalnız giriş yapmış öğretmenler içindir; öğrenciler ve veliler göremez. Yalnız yazı paylaşılır; uygunsuz içerik bildirilebilir, kullanıcı engellenebilir.

DERS ZİLİ, NOTLAR, HATIRLATICILAR
Ders saatlerinde zil, yazılı ve sesli notlar, hatırlatmalar.

PREMIUM
İlk 6 ay bütün özellikler ücretsizdir. Sonra Sınıf, Evraklar, Etkinlikler, zil sesi ve tema seçenekleri yıllık Premium abonelikle kullanılır (450 TL / yıl; güncel fiyat mağazada gösterilir). Ders programı, yıllık plan, notlar ve topluluk Premium olmadan da kullanılır. Abonelik, dönem bitiminden en az 24 saat önce iptal edilmezse kendiliğinden yenilenir; ücret App Store / Google Play hesabından alınır. Aboneliği mağaza hesap ayarlarından yönetebilir ve iptal edebilirsin.

Hesap açmadan da kullanılabilir: ders programı, plan, evrak ve etkinlikler cihazında çalışır.

Okul, Millî Eğitim Bakanlığının resmî uygulaması değildir ve Bakanlıkla bağlantısı yoktur. Yıllık planlar MEB'in yayımladığı çerçeve planlardan (https://tymm.meb.gov.tr), eğitim takvimi MEB duyurularından alınır.

Gizlilik: https://sezginakts.github.io/mamoste-tahta/uygulama/gizlilik.html
Kullanım koşulları (EULA): https://sezginakts.github.io/mamoste-tahta/uygulama/kullanim.html
```

Not (2026-12-12): eski açıklamadaki "Telefonundan tahtaya bağlan" çıkarıldı (özellik 2026-11-27'de kaldırıldı — olmayan özelliği
anlatmak Apple 2.3 reddi); "ücretsiz" yerine Premium paragrafı (Apple 2.3.2 / 3.1.2: görsellerdeki Sınıf ve Evraklar Premium'a
dahil); MEB ile bağlantı olmadığı cümlesi (Google Play "Yanıltıcı iddialar": devlet kurumuyla bağ ima edilmesin; uygulamada da
Ayarlar → Hakkında'da yazar). Google Play tam açıklaması aynı metin.

## Yaş derecelendirmesi

Hepsine **Yok / Hayır**: şiddet, cinsellik, korku, kumar, alkol-tütün-uyuşturucu, tıbbi bilgi, küfür, sınırsız web erişimi, reklam.
- Kullanıcı tarafından oluşturulan içerik: **Evet** (öğretmen topluluğu; ödevler)
- Mesajlaşma / sohbet: **Evet** (yalnız öğretmenler arası, topluluk)
- “Çocuklar için yapıldı” (Kids kategorisi): **Hayır**
- Google IARC anketi: "Kullanıcılar etkileşim kurabilir / içerik paylaşabilir" **Evet**, "Dijital ürün satın alma" **Evet**,
  konum paylaşımı **Hayır**.
- Apple'ın yeni anketinde bu yanıtların hangi yaş sınırını vereceğini kesin bilmiyorum; anket sonucu ne çıkarsa o kabul edilir
  (yanıtı düşük sınır için değiştirmek ret sebebidir).

## Uygulama Gizliliği (App Privacy) yanıtları

“Veri topluyor musunuz?” → **Evet**. Hiçbiri **takip (tracking)** için kullanılmaz; hepsi **kullanıcıya bağlıdır**.
Amaç: **Uygulama İşlevi** (Satın almalar'da ayrıca **Analiz** — RevenueCat'in kendi önerisi: panelindeki abonelik geçmişi).

| Kategori | Tür | Ne |
|---|---|---|
| İletişim bilgileri | E-posta adresi | Öğretmen hesabı |
| İletişim bilgileri | Ad | Öğretmenin görünen adı; öğretmenin sınıf listesine yazdığı öğrenci adları |
| Kullanıcı içeriği | Fotoğraf veya video | Topluluk profil fotoğrafı; eski sürümlerde ödev ekleri |
| Kullanıcı içeriği | Diğer kullanıcı içeriği | Ödevler, geri bildirim / puan, okul numarası, veli mesajları, topluluk pano ve sohbet mesajları, okul / il / ilçe / branş |
| Satın almalar | Satın alma geçmişi | Premium aboneliği (RevenueCat; hesapla girildiyse hesap kimliğine bağlı) |
| Kullanım verisi | Ürün etkileşimi | Topluluk doğrulaması için uygulamanın kullanıldığı günlerin tarihi |
| Tanımlayıcılar | Kullanıcı kimliği | Öğretmen hesap kimliği (RevenueCat'e de bu gider) |

Toplanmayanlar: konum, kişiler, sağlık, finans bilgisi (kart), tarama/arama geçmişi, tanılama, reklam kimliği, ses (sesli notlar
cihazda kalır).

### Google Play — Veri güvenliği

- Veri toplanıyor: **Evet** · Aktarımda şifreli: **Evet** · Silme isteği: **Evet** (uygulamada Hesabımı sil / Verilerimi sil +
  gizlilik sayfasındaki e-posta; hesap silme web adresi: gizlilik sayfası 7. bölüm).
- Kişisel bilgiler: **Ad**, **E-posta adresi**, **Kullanıcı kimlikleri** — Uygulama işlevi, hesap yönetimi.
- Finansal bilgiler: **Satın alma geçmişi** (RevenueCat) — Uygulama işlevi, Analiz.
- Konum: **Yaklaşık konum** — RevenueCat'in Google için belgesi IP'den ülke çıkarıldığını ve bunun beyan edilmesini söylüyor.
- Fotoğraflar ve videolar: **Fotoğraflar** (topluluk profil fotoğrafı) — Uygulama işlevi.
- Mesajlar: **Diğer uygulama içi mesajlar** (topluluk, veli mesajları) — Uygulama işlevi.
- Uygulama etkinliği: **Diğer kullanıcı tarafından oluşturulan içerik**, **Uygulama etkileşimleri** (topluluk doğrulama günleri).
- Paylaşılan veri: **Yok** (Supabase, Expo, RevenueCat hizmet sağlayıcıdır, "paylaşım" sayılmaz).
- Okul Öğrenci için: Ad (öğretmenin yazdığı), Kullanıcı kimlikleri (cihaz anahtarı), Diğer kullanıcı içeriği (sonuçlar, not),
  Mesajlar (veli: öğretmen mesajı ve yanıt), Cihaz kimliği yok.

## İnceleme bilgileri (App Review)

**Demo hesap (inceleyici her şeyi hemen görebilsin):**
1. Uygulamada iki öğretmen hesabı aç (e-posta + şifre): **inceleme hesabı** ve **yardımcı hesap**.
2. İnceleme hesabıyla gir, ilk açılışta **Sosyal Bilgiler** seç, örnek bir sınıf (ör. 6-A), birkaç öğrenci numarası ve bir ödev koy.
3. `tools/magaza-ekran/inceleme-hesabi.sql` içine iki e-postayı yaz → Supabase SQL düzenleyici (yayındaki `ingapp`) → çalıştır.
   Bu: inceleme hesabına `premium_onizleme` bayrağı koyar (Premium ekranı hep görünür; toplulukta ders programı şartı aranmaz —
   program cihazda tutulduğu için demo hesapla gelmez), iki hesabı uydurma "İnceleme" okul / il / ilçesine katar ve yardımcı
   hesaptan 3 pano mesajı + 1 sohbet mesajı yazar. Böylece inceleyici boş pano görmez, Bildir / Engelle'yi gerçek bir mesajda dener.
   (Deneme sunucusunda geri alınan işlemle denendi, 2026-12-12.)
4. İnceleme hesabının e-posta + şifresini App Store Connect → İnceleme Bilgileri'ne ve Play Console → Uygulama erişimi'ne yaz.

**İnceleme notu (İngilizce):**

```
Okul is a Turkish-language assistant for middle-school teachers. Students and parents use the separate companion app
"Okul Öğrenci" (same developer); this app is for teachers only, so there is no role selection.

Sign in with the demo account below (first launch: pick "Sosyal Bilgiler" as subject), or tap "Hesap açmadan devam et"
(continue without an account) – timetable, year plans, documents (Evraklar) and classroom games work offline on the device.
The home screen shows the learning outcome of the current lesson from the timetable. Classes (Sınıf) show an 8-character
class code that students enter in Okul Öğrenci.

In-app purchase: an auto-renewable yearly subscription "Okul Premium". New users get the first 6 months of all features free;
afterwards Classes, Documents, Activities, bell sounds and theme options require Premium. Timetable, year plans, notes and the
teacher community stay free. The free period is stated in the store description, in the Terms of Use and in the app
(Ayarlar → Hakkında). On the demo account Premium is always visible: Ayarlar (Settings) → "⭐ Premium" at the top.
"Restore purchases" and links to the Terms of Use and Privacy Policy are on the Premium screen.

Teacher community (Topluluk): text-only, for signed-in TEACHERS only (students and parents cannot access it).
Open it from the home screen shortcut "Topluluk". The demo account has already joined a test school, so the boards contain
sample messages and there is one chat in "Sohbetlerim" (✉️ at the top).
Safety (Guideline 1.2): users accept the community rules before joining (zero tolerance for objectionable content, also in our
Terms of Use); every board message ("⋯" → Bildir), chat message (long-press → Bildir) and profile can be reported; users can
block others ("Engelle" on the profile; unblock in "Engellediklerim"); reporting also blocks the reported user for the reporter;
links, images and files cannot be posted; a word filter rejects abusive words. Reports are reviewed by the developer within
24 hours; offending content is removed and the user is removed from the community. Moderator contact in the app:
moderator.okul@gmail.com.

Okul is not affiliated with the Turkish Ministry of National Education (MEB); year plans are taken from the ministry's public
framework plans (tymm.meb.gov.tr). This is stated in the description and in Ayarlar → Hakkında.

Account deletion: Ayarlar (Settings) → "Hesabımı sil". Privacy policy and support: Ayarlar (Settings) → Hakkında.
Permissions: Photos only to pick the community profile photo (visible to teachers only); Camera only to scan a QR code;
Microphone only to record voice notes, which stay on the device. No ads, no tracking.

Demo teacher account: <e-posta> / <şifre>
```

## Öğretmen topluluğu — mağaza için (2026-12-11; sonraki derlemeden itibaren)

Topluluk = kullanıcı içeriği + öğretmenler arası mesajlaşma → Apple 1.2 ve Google Play "Kullanıcı tarafından oluşturulan içerik"
kuralları geçerli. Uygulamada olanlar: katılmadan önce kural kabulü ("uygunsuz içeriğe hoşgörü yok" kullanım koşullarında, 4a),
pano / sohbet / profil için **Bildir**, **Engelle** (engelleme de moderatöre kayıt açar), küçük kaba söz süzgeci, bağlantı /
resim / dosya kapalı, moderatör e-postası (`moderator.okul@gmail.com`) uygulama içinde, öğrenci ve veli erişemez.

Yaş derecelendirmesi, gizlilik etiketleri, Veri güvenliği ve inceleme notu yukarıdaki bölümlerde topluluğu da kapsayacak
şekilde güncellendi (2026-12-12).

**Moderasyon (her gün, bildirim olduğunda 24 saat içinde)** — Supabase paneli → SQL düzenleyici (yayındaki proje `ingapp`):

```sql
select * from public.topluluk_mod_bildirimler(7);                 -- son 7 günün bildirimleri, içerikleriyle
select public.topluluk_mod_mesaj_kaldir('<icerik_id>', 'neden');  -- pano / sohbet mesajını kaldır
select public.topluluk_mod_cikar('<hedef_user>', 'neden');        -- öğretmeni topluluktan çıkar (+ Storage → topluluk-foto → <id> klasörünü sil)
select public.topluluk_mod_yasak_kaldir('<hedef_user>');
```
Bu komutlar uygulamadan çağrılamaz (migration `20261211090000_topluluk_moderasyon.sql`). Moderatör e-postası
(`moderator.okul@gmail.com`) da her gün okunmalı.

## Ekran görüntüleri

- iPhone 6,9" (1320 × 2868) — en az 3, en çok 10. (6,5" setini Apple 6,9"tan ölçekler.)
- Önerilen sıra: ana sayfa (öğrenme çıktısı kartı) · ders programı · yıllık plan · evraklar · etkinlik · sınıf kodu · öğrenci ödevleri.
- Görüntülerde gerçek öğrenci adı olmamalı; demo verisi kullan.
- HAZIR: `magaza-ekran/` (7 görüntü, 1320×2868, git dışında). Web sürümünden demo verisiyle (Sosyal Bilgiler öğretmeni, uydurma sınıf ve öğrenciler) Edge ile çekildi.
- YENİ (2026-12-12): `magaza-ekran/2026-12/` — 8 görsel: 1 Kübist ana sayfa, 2 Mercan (Suluboya) ana sayfa, 3 sınıf oturma planı, 4 Notlarım, 5 Evraklar, 6 evrak önizleme, 7 topluluk panosu, 8 topluluk sohbeti. `apple-6.9/` 1320×2868 PNG, `apple-6.3/` 1206×2622 PNG (Apple'ın zorunlu "Dynamic Island, orta" boyutu), `google/` 1080×1920 JPEG (9:16, Play'in en çok 8 görseli). Hepsi alfasız RGB. Uydurma veri: öğretmen "Deniz Yıldız", Cumhuriyet Ortaokulu, Ankara/Çankaya, kısa öğrenci adları; topluluk verisi sahte yanıt, gerçek sunucuya istek gitmez. Yeniden çekmek: `node tools/magaza-ekran/seed.mjs tools/yerel/web-ogretmen-depo.json <seed.json>` → `node tools/magaza-ekran/cek.mjs <seed.json> <klasör> 440 956` (Apple) ve `DPR=2.6666667 … 405 720` (Google); web-ogretmen (8082) + icerik (8091) açık olmalı, başsız Edge kullanır.

## Okul Öğrenci (ayrı mağaza kaydı)

| Alan | Değer |
|---|---|
| Ad | Okul Öğrenci (alınmışsa: “Okul Öğrenci – Ödevlerim”) |
| Alt başlık (≤30) | Derslerin ve ödevlerin |
| Paket kimliği | com.ingapp.ogrenci |
| SKU | okul-ogrenci-ios-1 |
| Kategori | Eğitim |
| Gizlilik / Destek URL'si | Öğretmen uygulamasıyla aynı (sayfalar iki uygulamayı da kapsar) |
| Yaş derecelendirmesi | Öğretmen uygulamasıyla aynı yanıtlar; “Çocuklar için yapıldı”: **Hayır** |

**Anahtar kelimeler:** `öğrenci,ödev,sınıf kodu,ders,okul,ingilizce,kalıp,ortaokul,öğretmen`

**Açıklama:**

```
Okul Öğrenci, öğretmenin Okul uygulamasıyla verdiği ödevleri almak için hazırlanmış ücretsiz ve reklamsız bir uygulamadır.

DERSE KATIL
Hesap açman gerekmez. Öğretmeninin tahtaya yazdığı 8 haneli sınıf kodunu ve okul numaranı gir; bütün derslerin tek uygulamada.

ÖDEVLERİN
Öğretmenin ödev verdiğinde bildirim gelir. Ödevi aç, tamamla, öğretmeninin geri bildirimini ve puanını gör.

İNGİLİZCE ÇALIŞ
İngilizce dersinde kalıp cümleler, günlük hedef, seri ve rozetler.

VELİ TAKİBİ
Veli de aynı uygulamayı indirir ve "Veliyim"i seçer. Öğrenci kendi uygulamasında tek kullanımlık bir kod üretir; veli bu kodla bağlanır, ders başına ödev durumunu ve öğretmenin mesajlarını görür. Hesap ya da şifre yoktur; öğrenci bağlı velisini istediği zaman kaldırabilir.

Öğrenciden ad, fotoğraf, telefon numarası istenmez.

Okul Öğrenci, Millî Eğitim Bakanlığının resmî uygulaması değildir ve Bakanlıkla bağlantısı yoktur.

Gizlilik: https://sezginakts.github.io/mamoste-tahta/uygulama/gizlilik.html
```

**Uygulama Gizliliği yanıtları** (takip yok, hepsi kullanıcıya bağlı, amaç Uygulama İşlevi):
İletişim bilgileri → Ad (öğretmenin sınıf listesine yazdığı ad; eski sürümlerde takma ad) · Kullanıcı içeriği → Diğer kullanıcı
içeriği (okul numarası, ödev sonuçları, öğrenci notu, velinin öğretmen mesajına yanıtı) · Tanımlayıcılar → Kullanıcı kimliği
(öğrenci ve veli cihaz anahtarı). E-posta, fotoğraf, konum toplanmaz.
Yaş anketi: Mesajlaşma **Evet** (yalnız öğretmenden veliye mesaj + velinin tek yanıtı; öğrenciler mesajlaşamaz), kullanıcı
içeriği **Evet**.

**İnceleme notu (İngilizce):**

```
Okul Öğrenci is the student companion of the teacher app "Okul". Students have no account: tap "Derse katıl"
(join a class) and enter the class code and a school number.

Demo class code: <öğretmen demo hesabındaki sınıfın 8 haneli kodu>   School number: any (e.g. 15)

After joining, the demo teacher's homework appears under "Ödevlerim"; the demo class is an English class, so the
English pattern practice ("Kalıplar") also appears on the home screen. The app is meant to be used together with a
teacher; please use the demo class code above. No ads, no tracking, no in-app purchases, no photo/location collection.
Data deletion: Ayarlar (Settings, ⚙️ on the profile screen) → "Verilerimi sil" deletes the nickname, avatar and all
homework results from the server and removes the device from its classes.

Parent mode: on first launch the app asks "Öğrenciyim" (student) or "Veliyim" (parent). A parent links with a one-time code
(valid 10 minutes) generated on the student's phone: Profil → VELİM → "Velime bağla". To try it on one device: choose
"Öğrenciyim", join the demo class, generate the code, then delete and reinstall the app, choose "Veliyim" and enter the code.
Parents see per-subject homework status and messages from the teacher, can reply once to each message and cannot start
conversations. There are no accounts or passwords for parents.
```

**Ekran görüntüleri:** `magaza-ekran/ogrenci/` (1320×2868) ve `magaza-ekran/yukle/ogrenci/` (1206×2622) eski görünümle duruyor; ret sebebi değil, ama öğrencide artık Kübist tema varsayılan — istenirse yeniden çekilir.

## Yayın sırası

**Bu derlemeden önce (2026-12-12 denetimi):**
- YAPILDI 2026-12-12: `20261206000000_ogretmenin_yazdigi_ad.sql` ve `20261207000000_veli.sql` yayındaki sunucuya uygulandı
  (yoksa "Veliyim", "Velime bağla" ve ✉️ Veli sekmesi hata verirdi → 2.1 reddi); yetkiler denetlendi (anon veli tablolarını
  okuyamaz). `20261208000000_kurum_lisans.sql` yayında yok, uygulama sessizce geçer (ret sebebi değil).
- YAPILDI 2026-12-12: gizlilik sayfası (veli takibi, öğretmenin yazdığı öğrenci adı) yayınlandı (tahta-site 5df88c9).
- İnceleme hesabı: yukarıdaki "İnceleme bilgileri" adımları + `tools/magaza-ekran/inceleme-hesabi.sql`.
- App Store Connect / Play Console: yeni açıklama, yaş anketi, App Privacy, Veri güvenliği, inceleme notu, yeni görseller
  (`magaza-ekran/2026-12/`), abonelik ürününün inceleme ekran görüntüsü (Premium ekranı).

1. Sunucu: `supabase/migrations/20261029000000_delete_account.sql` (UYGULANDI 2026-10-29) ve
   `supabase/migrations/20261101000000_student_delete_data.sql` (öğrenci “Verilerimi sil” için — UYGULANDI 2026-10-31)
   SQL Editor'da çalıştırılır.
2. Sayfalar yayında olmalı (tahta-site push) — yukarıdaki adresler açılıyor mu kontrol et.
3. App Store Connect → Uygulamalar → ＋ Yeni Uygulama: iOS, ad, Türkçe, paket `com.ingapp.cumle`, SKU.
4. Yukarıdaki alanlar, yaş derecelendirmesi, gizlilik yanıtları, demo hesap, ekran görüntüleri.
5. Derleme: `npx eas-cli build -p ios --profile production` (yalnız istenince) → `npx eas-cli submit -p ios` (App Store
   Connect'e yükler; Apple hesabıyla giriş ister).
6. Derleme App Store Connect'e düşünce sürüme ekle → “İncelemeye gönder”.
7. Okul Öğrenci için 3–6'yı tekrarla: paket `com.ingapp.ogrenci`, profil `ogrenci-production`
   (`npx eas-cli build -p ios --profile ogrenci-production` → `npx eas-cli submit -p ios --profile ogrenci-production`).
   İnceleme notundaki sınıf kodu öğretmen demo hesabından gelir; öğretmen uygulaması önce hazır olmalı.

## Uygulamada yapılanlar (ret sebeplerine karşı)

| Kural | Ne yapıldı |
|---|---|
| 5.1.1(v) Hesap silme | Ayarlar → “Hesabımı sil” (sunucu: `delete_my_account`, ödev dosyaları da silinir) |
| 5.1.1(v) Öğrenci verisi | Okul Öğrenci: Ayarlar → “Verilerimi sil” (sunucu: `student_delete_my_data`; takma ad, avatar, sonuçlar, cihaz anahtarı) |
| 5.1.1 Kayıt zorunluluğu | Öğretmen “Hesap açmadan devam et” ile hesapsız kullanabilir |
| 5.1.1 İzin açıklamaları | Kamera, fotoğraflar, mikrofon için Türkçe ve amaca özel metinler (app.json) |
| 5.1.2 Gizlilik bildirimi | `ios.privacyManifests` (UserDefaults, dosya zamanı, açılış süresi, disk alanı; takip yok) |
| 5.2.1 Başkasının markası | Gerçek marka logolu “Logo Avcısı” iPhone ve Android uygulamasında gösterilmez (yalnız web/tahta) |
| 4.8 Apple ile giriş | "Apple ile devam et" iPhone'da en üstte; Google girişi iPhone'da yalnız Apple da açıksa görünür |
| 1.2 Kullanıcı içeriği | Topluluk: kural kabulü, Bildir (pano / sohbet / profil), Engelle, kaba söz süzgeci, bağlantı/resim yok, moderatör e-postası, 24 saatte inceleme (SQL komutları "Öğretmen topluluğu" bölümünde) |
| 3.1.1 / 3.1.2 Abonelik | Ödeme yalnız App Store / Google Play (RevenueCat); Premium ekranında fiyat, süre, otomatik yenileme, Geri yükle, Kullanım koşulları + Gizlilik bağlantıları; 6 aylık ücretsiz süre açıklamada, koşullarda ve Hakkında'da |
| 2.3.1 Gizli özellik | Kurum lisansı uygulamada adı geçmeden açılır → inceleme notunda yazılmalı (`docs/KURUM-LISANS.md`; yayındaki sunucuda henüz yok) |
| Devlet kurumu | Ayarlar → Hakkında ve iki açıklamada "MEB'in resmî uygulaması değildir" |
| 2.1 İnceleme hesabı | `premium_onizleme` bayraklı hesapta Premium görünür ve toplulukta ders programı şartı aranmaz (`tools/magaza-ekran/inceleme-hesabi.sql`) |
| 2.1 Eksik içerik | “Yakında” görünen ders yok |
| Şifreleme | `ITSAppUsesNonExemptEncryption: false` |
| iPad | `supportsTablet: false` — iPad ekran görüntüsü ve iPad incelemesi gerekmez |

## Açık kalanlar / riskler

- **Sunucu uykusu**: Supabase ücretsiz planı uzun süre kullanılmayan projeyi durdurabilir; inceleme süresince sunucunun
  açık olduğunu kontrol et (durmuşsa panelden “Restore”). Durmuş sunucuda giriş ve derse katılma çalışmaz → 2.1 reddi.
- **Sayfalar**: gizlilik/destek sayfalarının iki uygulamayı da anlatan güncel hâli yayında olmalı (tahta-site push).

- **Demo hesap ve örnek veri**: senin açman gerekiyor (ben hesap açamam).
- **Apple ile giriş**: Google girişi sunucuda açılırsa iPhone'da da gösterilmek istenirse “Apple ile giriş” eklenmeli (kural 4.8).
- **Ödev dosyaları herkese açık bağlantıyla** saklanıyor (homework-media kovası public). Gizlilik politikasında yazıyor;
  ileride imzalı (süreli) bağlantıya geçmek daha güvenli olur.
- **Tahta sitesinde Logo Avcısı** marka logolarıyla yayında (App Store'u etkilemez ama marka sahibi itiraz edebilir).
