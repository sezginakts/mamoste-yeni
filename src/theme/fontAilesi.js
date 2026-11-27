// Uygulama yazı tipi: Nunito (2026-11-28, kullanıcı seçimi — "daha kibar"; önce Manrope). Tek aile, bütün ekranlar.
// utils/fontYamasi.js her stile ağırlığa göre bu ailelerden birini ekler.
import { Nunito_400Regular, Nunito_500Medium, Nunito_600SemiBold, Nunito_800ExtraBold } from '@expo-google-fonts/nunito';

export const AİLE = {
  regular: 'Nunito_400Regular',
  orta: 'Nunito_500Medium',
  yari: 'Nunito_600SemiBold',
  koyu: 'Nunito_800ExtraBold',
};

// Ana sayfadaki tarih (ince) ve ana kartın öğrenme çıktısı (yarı kalın) — ayrı adları duruyor, ikisi de Nunito.
export const TARIH_FONT = AİLE.regular;
export const CIKTI_FONT = AİLE.yari;

// fontWeight → Nunito ailesi (özel yazı tipiyle birlikte fontWeight KULLANILMAZ;
// iOS'ta sahte kalınlaştırma yapıp görünümü bozuyor).
export function agirligaGoreAile(weight) {
  const w = String(weight == null ? '' : weight);
  if (w === 'bold' || +w >= 700) return AİLE.koyu;
  if (+w >= 500) return AİLE.yari;
  return AİLE.regular;
}

// Açılışta yüklenen font dosyaları (yüklenene kadar uygulama bekler).
export const FONT_YUKLEME = { Nunito_400Regular, Nunito_500Medium, Nunito_600SemiBold, Nunito_800ExtraBold };
