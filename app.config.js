// Tek kod, iki mağaza uygulaması. APP_VARIANT ortam değişkeni (eas.json profilleri ayarlar):
//   ogretmen → "Okul": yalnız öğretmen (paket com.ingapp.cumle — mevcut kimlik)
//   ogrenci  → "Okul Öğrenci": yalnız öğrenci (paket com.ingapp.ogrenci — ayrı uygulama)
// Değişken yoksa (npm start, npm run web) ikisi bir arada: ilk açılışta rol seçilir. Geliştirme ve
// iki sekmeli web testi (localhost = öğretmen, 127.0.0.1 = öğrenci) böyle çalışır.
// İki uygulama da aynı Supabase sunucusuna ve aynı Expo projesine (bildirimler) bağlıdır.
module.exports = ({ config }) => {
  const v = process.env.APP_VARIANT;
  const variant = v === 'ogretmen' || v === 'ogrenci' ? v : 'hepsi';
  const extra = { ...config.extra, appVariant: variant };
  // Geliştirmede başka sunucuyla denemek için (launch "web-deneme-sunucu"): EAS derlemelerinde bu değişkenler YOK,
  // mağaza uygulaması hep app.json'daki yayın sunucusuna bağlanır.
  if (process.env.DENEME_SUPABASE_URL && process.env.DENEME_SUPABASE_KEY) {
    extra.supabaseUrl = process.env.DENEME_SUPABASE_URL;
    extra.supabaseKey = process.env.DENEME_SUPABASE_KEY;
  }
  if (variant !== 'ogrenci') return { ...config, extra };
  return {
    ...config,
    name: 'Okul Öğrenci',
    scheme: 'okulogrenci',
    // Apple ile giriş yalnız öğretmen uygulamasında (öğrenci hesapsız): öğrenci paketinde yetki istenmez.
    ios: { ...config.ios, bundleIdentifier: 'com.ingapp.ogrenci', usesAppleSignIn: false },
    android: { ...config.android, package: 'com.ingapp.ogrenci' },
    extra,
  };
};
