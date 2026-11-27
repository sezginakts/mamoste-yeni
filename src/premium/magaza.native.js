// Mağaza aboneliği (App Store / Google Play) — RevenueCat (react-native-purchases).
// Neden RevenueCat: Apple ve Google'ın makbuz doğrulaması, yenileme, iptal, iade ve geri yükleme tek yerden ve sunucu
// tarafında yapılır; kendi sunucumuzda makbuz işi yok. Kurulum (RevenueCat paneli, mağaza ürünleri): docs/PREMIUM.md.
// Anahtarlar app.json → extra.revenuecat.{ios,android} (herkese açık SDK anahtarı). Boşsa satın alma kapalı, uygulama
// çalışmaya devam eder (premium.js son bilinen durumla).
// Expo Go'da paket kendiliğinden "önizleme" kipine geçer (gerçek satın alma olmaz); gerçek deneme için derleme gerekir.
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import Purchases from 'react-native-purchases';
import { ENTITLEMENT, premiumAbonelik } from './premium';

const extra = (Constants.expoConfig && Constants.expoConfig.extra) || {};
const anahtarlar = extra.revenuecat || {};
const API_KEY = Platform.OS === 'ios' ? anahtarlar.ios : Platform.OS === 'android' ? anahtarlar.android : '';

let kuruldu = false;
let sonKullanici = null;

const bilgiden = (info) => {
  const e = info && info.entitlements && info.entitlements.active && info.entitlements.active[ENTITLEMENT];
  premiumAbonelik({
    abone: !!e,
    bitis: e && e.expirationDate ? new Date(e.expirationDate).getTime() : null,
    yenilenir: !!(e && e.willRenew),
  });
};

export const magazaHazir = () => kuruldu;

// Öğretmen uygulamasında açılışta (App.js). kullaniciId = Supabase hesabı (abonelik hesaba bağlanır, öbür cihazda da geçer).
export async function magazaKur(kullaniciId) {
  if (!API_KEY) return;
  try {
    if (!kuruldu) {
      Purchases.configure({ apiKey: API_KEY, appUserID: kullaniciId || null });
      kuruldu = true;
      sonKullanici = kullaniciId || null;
      Purchases.addCustomerInfoUpdateListener(bilgiden);
    } else if (kullaniciId && kullaniciId !== sonKullanici) {
      sonKullanici = kullaniciId;
      const { customerInfo } = await Purchases.logIn(kullaniciId);
      bilgiden(customerInfo);
      return;
    }
    bilgiden(await Purchases.getCustomerInfo());
  } catch (e) {}
}

// Yıllık paket: { paket, fiyat ('449,99 ₺' gibi, mağazanın yazdığı), sure } — yoksa null.
export async function yillikPaket() {
  if (!kuruldu) return null;
  try {
    const o = await Purchases.getOfferings();
    const cur = o && o.current;
    const paket = (cur && (cur.annual || (cur.availablePackages || [])[0])) || null;
    if (!paket) return null;
    return { paket, fiyat: paket.product && paket.product.priceString };
  } catch (e) {
    return null;
  }
}

// { ok: true } | { iptal: true } | { hata: 'metin' }
export async function satinAl(p) {
  if (!kuruldu || !p) return { hata: 'Satın alma şu an kullanılamıyor.' };
  try {
    const { customerInfo } = await Purchases.purchasePackage(p.paket);
    bilgiden(customerInfo);
    const aktif = !!(customerInfo.entitlements.active || {})[ENTITLEMENT];
    return aktif ? { ok: true } : { hata: 'Ödeme tamamlanmadı.' };
  } catch (e) {
    if (e && e.userCancelled) return { iptal: true };
    return { hata: (e && e.message) || 'Ödeme yapılamadı.' };
  }
}

export async function geriYukle() {
  if (!kuruldu) return { hata: 'Satın alma şu an kullanılamıyor.' };
  try {
    const info = await Purchases.restorePurchases();
    bilgiden(info);
    return (info.entitlements.active || {})[ENTITLEMENT] ? { ok: true } : { yok: true };
  } catch (e) {
    return { hata: (e && e.message) || 'Geri yüklenemedi.' };
  }
}

// Aboneliği yönet / iptal: mağazanın kendi abonelik sayfası.
export async function aboneligiYonet() {
  try {
    if (kuruldu) await Purchases.showManageSubscriptions();
  } catch (e) {}
}
