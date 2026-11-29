// Uygulama yazı tipi: Nunito (2026-11-28, kullanıcı seçimi — "daha kibar"; önce Manrope). Tek aile, bütün ekranlar.
// utils/fontYamasi.js her stile ağırlığa göre bu ailelerden birini ekler.
import { Nunito_400Regular, Nunito_500Medium, Nunito_600SemiBold, Nunito_800ExtraBold } from '@expo-google-fonts/nunito';
import { RubikScribble_400Regular } from '@expo-google-fonts/rubik-scribble';
import { Rubik_600SemiBold } from '@expo-google-fonts/rubik';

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

// Ana sayfa ders programında sınıf/şube adı (7-A): OKUL logosundaki taralı karakalem harflere en yakın yazı tipi
// (Rubik Scribble, 2026-11-29 kullanıcı isteği).
export const LOGO_FONT = 'RubikScribble_400Regular';
// Altına basılan düz Rubik (aynı harf biçimi): taralı harflerin içi dolu görünsün (components/KaralamaYazi).
export const LOGO_DOLGU_FONT = 'Rubik_600SemiBold';

// Açılışta yüklenen font dosyaları (yüklenene kadar uygulama bekler).
export const FONT_YUKLEME = { Nunito_400Regular, Nunito_500Medium, Nunito_600SemiBold, Nunito_800ExtraBold, RubikScribble_400Regular, Rubik_600SemiBold };
