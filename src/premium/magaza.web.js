// Web (geliştirme / tarayıcı): mağaza yok. Satın alma kapalı; premium durumu premium.js'ten (geliştirmede "Premium testi").
export const magazaHazir = () => false;
export async function magazaKur() {}
export async function yillikPaket() {
  return null;
}
export async function satinAl() {
  return { hata: 'Premium yalnız App Store ve Google Play uygulamasından alınabilir.' };
}
export async function geriYukle() {
  return { hata: 'Satın almalar yalnız telefondaki uygulamada geri yüklenir.' };
}
export async function aboneligiYonet() {}
