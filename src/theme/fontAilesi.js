// Uygulama yazı tipi: Manrope (tek ve kalıcı). Eski sistem yazı tipi kaldırıldı.
import { Manrope_400Regular, Manrope_500Medium, Manrope_600SemiBold, Manrope_800ExtraBold } from '@expo-google-fonts/manrope';
// TEK İSTİSNA: ana sayfadaki tarih yazısı Nunito (2026-11-28, kullanıcı seçimi — "daha kibar"). Başka yerde kullanılmaz.
import { Nunito_400Regular, Nunito_600SemiBold } from '@expo-google-fonts/nunito';
export const TARIH_FONT = 'Nunito_400Regular';
// Ana kartın öğrenme çıktısı metni de Nunito yarı kalın (2026-11-28, kullanıcı onayladı).
export const CIKTI_FONT = 'Nunito_600SemiBold';

export const AİLE = {
  regular: 'Manrope_400Regular',
  orta: 'Manrope_500Medium',
  yari: 'Manrope_600SemiBold',
  koyu: 'Manrope_800ExtraBold',
};

// fontWeight → Manrope ailesi (özel yazı tipiyle birlikte fontWeight KULLANILMAZ;
// iOS'ta sahte kalınlaştırma yapıp görünümü bozuyor).
export function agirligaGoreAile(weight) {
  const w = String(weight == null ? '' : weight);
  if (w === 'bold' || +w >= 700) return AİLE.koyu;
  if (+w >= 500) return AİLE.yari;
  return AİLE.regular;
}

// Açılışta yüklenen font dosyaları (yüklenene kadar uygulama bekler).
export const FONT_YUKLEME = { Manrope_400Regular, Manrope_500Medium, Manrope_600SemiBold, Manrope_800ExtraBold, Nunito_400Regular, Nunito_600SemiBold };
