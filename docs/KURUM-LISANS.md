# Kurum lisansı (anlaşmalı okullar)

2026-12-08, kullanıcı kararı. Bireysel öğretmen Premium'u App Store / Google Play aboneliğiyle (IAP) satılmaya devam eder.
Anlaşmalı okulun öğretmenleri Premium'u ücretsiz kullanır; okul ödemeyi uygulama DIŞINDA (sözleşme + fatura) yapar,
mağaza payı yoktur.

## Mağaza kuralları (okunan metinler, 2026-12-07)

**Apple — App Review Guidelines (Last Updated: October 16, 2026)** https://developer.apple.com/app-store/review/guidelines/
- **3.1.3(b) Multiplatform Services:** başka platformda / web sitende edinilen abonelik ve özelliklere uygulamada erişim
  serbest, ŞARTI aynı şeyin uygulama içinde IAP olarak da satılması. → Öğretmen Premium'u IAP'de var; şart sağlanıyor.
- **3.1.3(c) Enterprise Services:** kuruma doğrudan satılan uygulamada kurum kullanıcıları ("employees or students")
  satın alınmış içeriğe erişebilir; örnek olarak "classroom management tools" geçiyor. Aynı maddede: "Consumer, single
  user, or family sales must use in-app purchase." → Bireysel ve aile (veli) satışı IAP olmak zorunda.
- **3.1.1:** kilit açmak için lisans anahtarı, QR kodu vb. kendi mekanizman YASAK. → Kod yok; lisans hesaba sunucuda bağlanır.
- **3.1.1(a) ve 3.1 giriş:** ABD dışındaki mağazalarda uygulamada ve meta verisinde (açıklama, ekran görüntüsü) IAP dışı
  satın almaya yönlendiren düğme, bağlantı, çağrı YASAK. Uygulama DIŞINDA (e-posta, web, okul ziyareti) anlatmak serbest.
- **3.1.2(b):** kullanıcı aynı şeye yanlışlıkla iki kez abone olmamalı. → Kurum lisansı açıkken satın alma düğmesi yok.
- **3 giriş:** iş modeli açık değilse meta veride ve App Review notlarında açıkla.
- **5.1.1(v):** hesap açılıyorsa uygulamada hesap silme olmalı (var: Ayarlar → Hesabımı sil).
- Türkiye için ayrı bir istisna yok. Rekabet Kurulu'nun Apple soruşturması (21.05.2024, 24-23/525-M) sürüyor; sonuç bulunamadı.

**Google Play — Ödeme politikası** https://support.google.com/googleplay/android-developer/answer/9858738
ve SSS https://support.google.com/googleplay/android-developer/answer/10281818
- 2. bölüm: uygulama içi özellik / abonelik satışı Play Billing ile (eğitim abonelikleri örnek olarak geçiyor).
- 4. bölüm: uygulamada, Play listesinde, düğme / bağlantı / mesaj / kayıt akışıyla başka ödeme yoluna yönlendirme YASAK.
  "Uygulama dışında kullanıcılarınla başka satın alma yolları hakkında konuşmakta serbestsin."
- SSS: başka yerde ödenmiş içeriğe girişle erişen ("consumption-only") uygulamaya izin var; platformlar arası fiyat / özellik
  eşitliği istenmiyor. Hem Play Billing'le satan hem dışarıda ödenmiş erişim veren karma uygulama için AÇIK bir madde yok —
  bu yüzden en sıkı okumaya göre kuruldu (uygulamada ve listede kurum satışından hiç söz yok).
- Türkiye: Google 20.11.2026'da Türkiye'de 31.12.2026'dan itibaren alternatif ödeme ve web'e bağlantı (abonelikte %10)
  seçeneğini duyurdu (https://blog.google/intl/tr-tr/sirket-haberleri/google-play-is-modeli-ile-ilgili-guncellemeler/,
  https://support.google.com/googleplay/android-developer/answer/17161464). İsteğe bağlı program; kurum lisansı için
  GEREKMİYOR, çünkü kurum satışı uygulama içinden yapılmıyor.

## Kurulan sistem
- Sunucu: `supabase/migrations/20261208000000_kurum_lisans.sql` — `institutions` (okul, başlangıç/bitiş, öğretmen sınırı,
  `covers_parents`), `institution_members` (öğretmen e-postası; gerekirse `user_id`). Uygulama tabloları göremez;
  yalnız `teacher_license()` → giriş yapmış öğretmenin geçerli lisansı `{kurum, bitis}`. E-posta yalnız DOĞRULANMIŞSA eşleşir.
  Apple "E-postamı gizle" ile giren öğretmenin adresi eşleşmez → `user_id` elle yazılır (ya da Google / e-postayla girer).
- Uygulama: `src/premium/premium.js` — `kurum` durumu; geçerli lisans varsa aşama `aktif`, `kaynak: 'kurum'`. Girişte ve
  uygulama öne gelince sunucuya sorulur, son bilinen lisans cihazda tutulur (çevrimdışı), çıkışta silinir.
- Görünen (2026-12-08 kullanıcı kararı, en sade hâl): Premium ekranında "Premium aktif · <bitiş> tarihine kadar bütün
  özellikler açık", Ayarlar → Hakkında'da "Okul Premium aktif (<bitiş> tarihine kadar)". Okul adı, "lisans", "kurum" kelimesi
  uygulamada YOK. Satın alma düğmesi yok; mağaza aboneliği de sürüyorsa yalnız "Aboneliği yönet".
- Hesap silinince (Ayarlar → Hesabımı sil) kurumun verdiği e-posta kaydı da silinir (tetikleyici `institution_members_hesap_silindi`;
  App Store 5.1.1(v), gizlilik politikası 1. bölüm).
- Web sitesi (tools/site): gizlilik politikasına "Premium bir kurum tarafından sağlandıysa e-posta + bitiş tarihi" maddesi eklendi;
  ana sayfadaki "ücretsiz" kelimesi kaldırıldı (uygulamada Premium var). tahta-site'ye YAYINLANMADI.

## İncelemeden SAKLAMA (önemli)
Apple 2.3.1(a): "Don't include any hidden, dormant, or undocumented features in your app; your app's functionality should be
clear to end users and App Review." Sunucudan açılan ve incelemeye söylenmeyen bir özellik "gizli özellik" sayılır — ban
sebebi budur, okul satışı değil. Bu yüzden uygulamada sade, inceleme notunda AÇIK: ikisi birlikte en güvenli hâl.
- UYGULAMADA HİÇBİR ZAMAN: kurum fiyatı, "okulun anlaşmalı mı?", "okulundan iste", iletişim formu / e-posta / web bağlantısı,
  kod girme alanı. Lisans bitince de "okulunla görüş" yazılmaz; ekran normal Premium ekranıdır.
- Mağaza açıklaması / ekran görüntüleri / Play listesinde kurum satışından söz edilmez. Web sitesi, broşür, okul ziyareti serbest.

## Veliler
`covers_parents` alanı hazır ama veli tarafı AÇILMADI. 3.1.3(c) yalnız "employees or students" diyor ve "family sales must use
in-app purchase". Veliye kurum yoluyla Premium vermeden ÖNCE öğrenci uygulamasında veli Premium'u IAP ürünü olarak satılıyor
olmalı (3.1.3(b) şartı). Ondan sonra okulun lisansı velileri de kapsayabilir.

## Kurum paneli (SQL yazmadan)
`tools/kurum/panel.html` — launch "kurum-panel" (`node tools/kurum/sun.mjs`) → http://localhost:8095. Yalnız bu bilgisayarda
açılır, uygulamanın parçası değil. Üstte sunucu seçilir (Deneme / Yayın), öğretmen hesabınla girilir.
- Okul ekle / düzenle (ad, kurum kodu, başlangıç–bitiş, öğretmen sınırı, not), "＋1 yıl uzat", okulu sil (adını yazarak onay).
- Öğretmen e-postalarını toplu yapıştır (Excel / WhatsApp listesinden; adresler ayıklanır), tek tek çıkar.
- Her öğretmenin yanında "✓ Bağlı · son giriş" ya da "◌ Henüz giriş yok".
- Sunucu: migration `20261208010000_kurum_yonetim.sql` (`kurum_*` fonksiyonları, yalnız `kurum_yoneticileri` tablosundaki hesap).
  Yönetici eklemek yalnız SQL'den:
  `insert into public.kurum_yoneticileri (user_id) select id from auth.users where email = '<e-posta>';`
  Deneme sunucusunda kullanıcının hesabı yönetici (2026-12-08).

## Kurum ekleme (Supabase SQL editörü — panel yoksa)
```sql
insert into public.institutions (name, okul_kodu, starts_on, ends_on, teacher_limit)
values ('Atatürk Ortaokulu', '123456', '2026-12-10', '2027-09-14', 40) returning id;

insert into public.institution_members (institution_id, email)
values ('<id>', 'ogretmen1@ornek.com'), ('<id>', 'ogretmen2@ornek.com');   -- küçük harf

-- Apple gizli e-postalı öğretmen: önce kullanıcı kimliğini bul, sonra yaz
select id, email from auth.users where email ilike '%privaterelay%';
insert into public.institution_members (institution_id, email, user_id) values ('<id>', 'ogretmen3@ornek.com', '<user id>');

-- uzatma / bitirme
update public.institutions set ends_on = '2028-09-14' where id = '<id>';
delete from public.institution_members where institution_id = '<id>' and email = 'ayrilan@ornek.com';
```

## İnceleme notu (kurum lisansı uygulamaya girdikten sonraki İLK sürümde)
App Store Connect → sürüm → App Review Information → Notes (İngilizce). Para, fatura, fiyat yazılmaz; yalnız işleyiş:
> Okul Premium is offered to individual teachers as an auto-renewing in-app subscription (In-App Purchase). In addition, some
> schools provide Premium to their teachers under a direct agreement with us (Guidelines 3.1.3(b) and 3.1.3(c)): the teacher
> signs in with the e-mail address the school gave us and Premium is enabled on our server. The app contains no codes, links,
> prices or instructions for this; teachers without it only see the In-App Purchase.

Google Play Console → Uygulama içeriği → Uygulama erişimi: aynı açıklamanın kısa hâli + inceleme hesabı (zaten varsa o).
Uzaktan güncellemeyle (EAS Update) gidecekse bile not, ilk mağaza sürümünde yazılır.

## Hukuki notlar (mağaza dışı — avukata sorulacak)
- Öğretmen e-postalarını okul verir → KVKK: sözleşmede veri işleme hükmü, gizlilik politikasına "kurum lisansı için okulun
  ilettiği e-posta adresi" maddesi.
- Devlet okuluna abonelikten pay (%25) ödemek: okulun gelir alma yetkisi / Okul Aile Birliği mevzuatı ayrıca incelenmeli.
