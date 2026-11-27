# Okul Premium — kurulum rehberi

Kod hazır (`src/premium/`). Gerçek satın alma için aşağıdaki panel işleri **senin hesabınla** yapılır; sonra
iki anahtar `app.json → extra.revenuecat` içine yazılır ve **yeni derleme** alınır (Expo Go'da satın alma olmaz).

## Kurallar (kodda)
- Yalnız öğretmen uygulaması. Öğrenci uygulaması ücretsiz.
- Ücretsiz süre: premium'lu sürümün cihazda ilk açıldığı günden **6 ay** (mevcut kullanıcılar da bu güncellemeden sayılır).
  Giriş yapılmışsa başlangıç hesaba yazılır (`user_metadata.okul_premium_bas`) → silip yükleyince sıfırlanmaz.
- 6 ay dolmadan 7 gün öncesine kadar premium **hiçbir yerde görünmez**. Son 7 gün: ana sayfada ve Ayarlar'da "Premium'a geç".
- Süre dolunca Premium'da: Sınıf (liste + sınıf ekranı + sınıftan açılan bütün ekranlar), Evraklar, Etkinlikler,
  zil sesi seçimi (Klasik dışı), tema rengi / karanlık ton seçimi (kilitliyken varsayılanlar). Veriler silinmez.
- Ücretsiz kalan: ana sayfa, ders kartı, ders programı, yıllık plan, notlar, takvim, zil (Klasik sesle), yedek, profil.

## 1. App Store Connect (iPhone)
1. Agreements, Tax, and Banking → **Paid Applications** sözleşmesi + banka + vergi bilgileri (yoksa satış açılmaz).
2. İstersen **App Store Small Business Program**'a başvur (yıllık geliri düşük geliştiricide Apple'ın payı düşer).
3. Uygulama (com.ingapp.cumle) → Monetization → **Subscriptions** → Subscription Group: `Okul Premium`.
4. Abonelik: Reference name `Premium Yıllık`, Product ID **`okul_premium_yillik`**, süre **1 yıl**.
   Fiyat: Türkiye'de 450 TL'ye en yakın fiyat noktası (diğer ülkeleri Apple otomatik hesaplar ya da kapatırsın).
   Türkçe görünen ad + açıklama, inceleme için ekran görüntüsü (Premium ekranı).
5. App Information → **License Agreement**: Apple standart EULA'sı yeterli; açıklamaya kullanım koşulları bağlantısı:
   `https://sezginakts.github.io/mamoste-tahta/uygulama/kullanim.html`.
6. İlk abonelik **yeni sürümle birlikte** incelemeye gönderilir (sürüm sayfasında "In-App Purchases and Subscriptions" bölümünden seç).

## 2. Google Play Console (Android)
1. Ödeme profili (Payments profile) + banka bilgileri.
2. Uygulama → Monetize → **Subscriptions** → Product ID **`okul_premium_yillik`**, Base plan `yillik`, **otomatik yenilenen, 1 yıl**, fiyat 450 TL.
3. Satın alma testi için Play Console → License testing'e kendi Gmail'ini ekle (test alımları para çekmez).

## 3. RevenueCat (app.revenuecat.com)
1. Proje: `Okul`. Ücretlendirme koşullarını panelde kontrol et (gelir küçükken ücretsiz bir başlangıç planı var; güncel sınırı sayfasından oku).
2. Apps → **App Store** uygulaması (bundle `com.ingapp.cumle`, App Store Connect API anahtarı / In-App Purchase Key) ve
   **Play Store** uygulaması (paket `com.ingapp.cumle`, Google servis hesabı JSON'u). Panel adım adım anlatıyor.
3. Products → iki mağazadaki `okul_premium_yillik`'i ekle.
4. Entitlements → **`premium`** (kod bu adı arıyor) → iki ürünü bağla.
5. Offerings → `default` (Current) → paket türü **Annual** → iki ürünü bağla.
6. API keys → herkese açık SDK anahtarları: iOS `appl_…`, Android `goog_…` → `app.json`:
   ```json
   "revenuecat": { "ios": "appl_…", "android": "goog_…" }
   ```
   (Gizli anahtar DEĞİL; uygulamaya gömülmesi normaldir.)

## 4. Site
`tools/site/kullanim.html` (abonelik şartları) ve `gizlilik.html` (RevenueCat satırı) güncellendi; yayına çıkması için
`node tools/tahta/uret.mjs` → tahta-site push. Mağaza incelemesinden ÖNCE yayında olmalı.

## 5. Mağaza incelemesi (ÖNEMLİ)
Premium 6 ay görünmediği için inceleyen kişi abonelik ekranını göremez → ret riski. Çözüm kodda var: inceleme için açılan
demo öğretmen hesabına bayrak koy, o hesapta Premium her zaman görünür (kilit yok, satın alma ekranı açık):
```sql
update auth.users set raw_user_meta_data = coalesce(raw_user_meta_data, '{}') || '{"premium_onizleme": true}'
where email = '<demo hesabın e-postası>';
```
App Review notlarına yaz: "Premium aboneliği yeni kullanıcıya 6 ay sonra sunulur. Ücretsiz süre ve bitince Premium'a geçen
özellikler uygulama içinde Ayarlar → Hakkında'da, mağaza açıklamasında ve Kullanım Koşulları'nda yazılıdır. Demo hesapta
Premium ekranı Ayarlar'ın en üstündeki ⭐ Premium satırından ya da ana sayfadaki banttan açılır."

Ücretsiz sürenin açıkça söylenmesi (App Store 3.1.1) üç yerde: Ayarlar → Hakkında'daki satır (öğretmen, bitiş tarihiyle),
mağaza açıklaması, kullanım koşulları 2. bölüm. Mağaza açıklamasına eklenecek cümle (iki mağaza):
"İlk 6 ay bütün özellikler ücretsiz; sonra Sınıf, Evraklar, Etkinlikler, zil sesi ve tema seçenekleri yıllık Premium abonelikle (450 TL) kullanılır."

## 6. Deneme
- Web / geliştirme: Ayarlar'ın en altında **Premium testi** (yalnız `__DEV__`; mağaza derlemesinde yok): Gizli · Son hafta · Süre bitti · Abone.
- iPhone: Sandbox hesabıyla (App Store Connect → Users and Access → Sandbox) — yıllık abonelik sandbox'ta saatler içinde yenilenir.
- Android: License testing hesabıyla.
