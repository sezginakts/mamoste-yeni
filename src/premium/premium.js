// Premium plan (2026-11-28, kullanıcı kararı) — yalnız ÖĞRETMEN uygulamasında.
//   • Ücretsiz süre: bu sürümün (premium'lu sürüm) cihazda İLK açıldığı günden 6 ay. Giriş yapılmışsa başlangıç hesaba da
//     yazılır (auth user_metadata.okul_premium_bas; migration gerekmez) → silip yükleyince sayaç sıfırlanmaz, iki cihazda
//     erken olan geçerli.
//   • 6 ay dolmadan 7 gün öncesine kadar premium HİÇBİR YERDE görünmez ('gizli'). Son 7 gün: ana sayfada "Premium'a geç"
//     bandı ('son-hafta'). 6 ay dolunca abone değilse kilit ('bitti').
//   • Premium kapsamı: Sınıf (sınıf listesi, sınıf ekranı ve sınıftan açılan ekranlar), Evraklar, Etkinlikler, zil sesi
//     seçimi, tema rengi / karanlık ton seçimi. Kilitliyken zil Klasik, tema varsayılan renklerle çalışır (seçim silinmez,
//     abone olunca geri gelir).
//   • Ödeme: App Store / Google Play aboneliği, RevenueCat ile (magaza.native.js). Yıllık, otomatik yenilenen, 450 TL
//     (fiyat mağaza panelinde girilir; ekranda mağazanın verdiği fiyat yazılır).
// Saf modül + küçük abonelik (useSyncExternalStore): ThemeProvider / DeskContext sağlayıcı sırasına bağlı kalmadan okur.
import { useSyncExternalStore } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const DENEME_AY = 6;
export const SON_HAFTA_GUN = 7;
export const PREMIUM_FIYAT_YEDEK = '450 TL'; // mağaza fiyatı gelmezse yazılan
export const ENTITLEMENT = 'premium';

const K_BAS = '@ingapp/premium/baslangic/v1';
const K_ABONE = '@ingapp/premium/abone/v1'; // son bilinen abonelik (açılışta mağaza cevap verene kadar kilit görünmesin)
const K_KURUM = '@ingapp/premium/kurum/v1'; // son bilinen kurum lisansı {kurum, bitis} (çevrimdışı açılışta da geçerli)
const K_TEST = '@ingapp/premium/test/v1'; // yalnız __DEV__: 'gizli' | 'son-hafta' | 'bitti' | 'aktif'
const GUN = 24 * 60 * 60 * 1000;

let durumBilgi = {
  yuklendi: false,
  baslangic: null, // ms
  rol: null, // 'teacher' | 'student'
  abone: false,
  aboneBitis: null, // ms, null = süresiz / bilinmiyor
  yenilenir: false,
  kurum: null, // kurum lisansı { ad, bitis(ms) } — sunucu teacher_license() (docs/KURUM-LISANS.md)
  onizleme: false, // hesap user_metadata.premium_onizleme (mağaza inceleme hesabı): her zaman görünür
  test: null,
};
const dinleyiciler = new Set();
const yay = () => dinleyiciler.forEach((f) => f());
const guncelle = (yama) => {
  durumBilgi = { ...durumBilgi, ...yama };
  yay();
};

export function denemeBitisi(baslangic) {
  if (!baslangic) return null;
  const d = new Date(baslangic);
  d.setMonth(d.getMonth() + DENEME_AY);
  return d.getTime();
}

// Saf hesap (test edilebilir): 'aktif' | 'gizli' | 'son-hafta' | 'bitti'
export function asamaHesapla({ baslangic, abone, aboneBitis, kurum, onizleme, test }, simdi = Date.now()) {
  if (test) return test;
  if (kurum && kurum.bitis > simdi) return 'aktif';
  if (abone && (!aboneBitis || aboneBitis > simdi)) return 'aktif';
  const bitis = denemeBitisi(baslangic);
  if (!bitis) return 'gizli';
  if (simdi >= bitis) return 'bitti';
  if (simdi >= bitis - SON_HAFTA_GUN * GUN) return 'son-hafta';
  return onizleme ? 'son-hafta' : 'gizli';
}

function ozet(s) {
  const ogretmen = s.rol === 'teacher';
  const asama = ogretmen && s.yuklendi ? asamaHesapla(s) : 'gizli';
  let bitis = denemeBitisi(s.baslangic);
  // Geliştirme testi: seçilen aşamaya uygun bir bitiş tarihi (son hafta = 5 gün kaldı, bitti = dün).
  if (s.test === 'son-hafta') bitis = Date.now() + 5 * GUN - 1000;
  else if (s.test === 'bitti') bitis = Date.now() - GUN;
  return {
    ...s,
    asama,
    denemeBitis: bitis,
    kalanGun: bitis ? Math.max(0, Math.ceil((bitis - Date.now()) / GUN)) : null,
    kilitli: asama === 'bitti', // premium özellikler kapalı
    gorunur: asama !== 'gizli', // premium herhangi bir yerde görünebilir mi
    aktif: asama === 'aktif',
    // Premium nereden: 'kurum' (anlaşmalı okul) | 'magaza' (App Store / Google Play) | null
    kaynak: asama !== 'aktif' || s.test ? null : s.kurum && s.kurum.bitis > Date.now() ? 'kurum' : 'magaza',
  };
}

let sonOzet = null;
let sonKaynak = null;
function anlik() {
  if (sonKaynak !== durumBilgi) {
    sonKaynak = durumBilgi;
    sonOzet = ozet(durumBilgi);
  }
  return sonOzet;
}
export const premiumDurumu = anlik;
export const premiumKilitli = () => anlik().kilitli;

export function usePremium() {
  return useSyncExternalStore(
    (f) => {
      dinleyiciler.add(f);
      return () => dinleyiciler.delete(f);
    },
    anlik,
    anlik
  );
}

// Açılışta bir kez (App.js): başlangıç tarihi yoksa BUGÜN yazılır — mevcut kullanıcılar da bu güncellemeden sayılır.
export async function premiumYukle() {
  let bas = null;
  let abone = {};
  let test = null;
  let kurum = null;
  try {
    const [b, a, t, k] = await Promise.all([AsyncStorage.getItem(K_BAS), AsyncStorage.getItem(K_ABONE), AsyncStorage.getItem(K_TEST), AsyncStorage.getItem(K_KURUM)]);
    bas = Number(b) || null;
    abone = a ? JSON.parse(a) || {} : {};
    kurum = k ? JSON.parse(k) || null : null;
    if (typeof __DEV__ !== 'undefined' && __DEV__ && t) test = t;
  } catch (e) {}
  if (!bas) {
    bas = Date.now();
    AsyncStorage.setItem(K_BAS, String(bas)).catch(() => {});
  }
  guncelle({ yuklendi: true, baslangic: bas, abone: !!abone.abone, aboneBitis: abone.bitis || null, yenilenir: !!abone.yenilenir, kurum, test });
}

// Kurum lisansı (2026-12-08): anlaşmalı okulun öğretmeni giriş yapınca Premium hesabına sunucudan gelir — kod, bağlantı,
// satın alma ekranı YOK (App Store 3.1.1 / 3.1.3(b)(c), Google Play Ödeme 4. bölüm; docs/KURUM-LISANS.md).
// Sunucuya ulaşılamazsa son bilinen lisans bitiş tarihine kadar geçerli kalır; çıkış yapılınca silinir.
function kurumYaz(kurum) {
  const eski = durumBilgi.kurum;
  if (!eski && !kurum) return;
  if (eski && kurum && eski.ad === kurum.ad && eski.bitis === kurum.bitis) return;
  if (kurum) AsyncStorage.setItem(K_KURUM, JSON.stringify(kurum)).catch(() => {});
  else AsyncStorage.removeItem(K_KURUM).catch(() => {});
  guncelle({ kurum });
}
async function kurumDenetle(supabase) {
  if (!supabase) return;
  try {
    const { data, error } = await supabase.rpc('teacher_license');
    if (error) return; // fonksiyon yok (eski sunucu) ya da ağ hatası: bildiğimiz kalsın
    const bitis = data && data.bitis ? new Date(`${data.bitis}T23:59:59`).getTime() : null;
    kurumYaz(data && bitis ? { ad: data.kurum, bitis } : null);
  } catch (e) {}
}
export const premiumKurumYenile = kurumDenetle;

export const premiumRol = (rol) => {
  if (durumBilgi.rol !== rol) guncelle({ rol });
};

// Giriş yapılmış hesap: başlangıç hesapta daha erkense o geçerli; hesapta yoksa cihazınki hesaba yazılır.
export async function premiumHesap(user, supabase) {
  if (!user) {
    if (durumBilgi.onizleme) guncelle({ onizleme: false });
    if (durumBilgi.kurum) kurumYaz(null);
    return;
  }
  kurumDenetle(supabase);
  const md = user.user_metadata || {};
  const onizleme = md.premium_onizleme === true;
  const hesapBas = Number(md.okul_premium_bas) || null;
  const cihazBas = durumBilgi.baslangic;
  if (hesapBas && (!cihazBas || hesapBas < cihazBas)) {
    AsyncStorage.setItem(K_BAS, String(hesapBas)).catch(() => {});
    guncelle({ baslangic: hesapBas, onizleme });
    return;
  }
  guncelle({ onizleme });
  if (cihazBas && !hesapBas && supabase) {
    try {
      await supabase.auth.updateUser({ data: { okul_premium_bas: cihazBas } });
    } catch (e) {}
  }
}

// Mağazadan gelen abonelik durumu (magaza.native.js).
export function premiumAbonelik({ abone, bitis, yenilenir }) {
  const y = { abone: !!abone, aboneBitis: bitis || null, yenilenir: !!yenilenir };
  AsyncStorage.setItem(K_ABONE, JSON.stringify({ abone: y.abone, bitis: y.aboneBitis, yenilenir: y.yenilenir })).catch(() => {});
  guncelle(y);
}

// Yalnız geliştirmede (Ayarlar'ın altındaki "Premium testi"): aşamayı elle seç; null = gerçek hesap.
export function premiumTest(asama) {
  if (typeof __DEV__ === 'undefined' || !__DEV__) return;
  if (asama) AsyncStorage.setItem(K_TEST, asama).catch(() => {});
  else AsyncStorage.removeItem(K_TEST).catch(() => {});
  guncelle({ test: asama || null });
}
