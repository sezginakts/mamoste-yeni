// Hangi mağaza uygulaması?
//   'ogretmen' → Okul (yalnız öğretmen) · 'ogrenci' → Okul Öğrenci (yalnız öğrenci) · 'hepsi' → geliştirme/web, rol seçilir
// Telefonda PAKET KİMLİĞİNDEN okunur (2026-11-28, EAS Update için): uzaktan güncelleme paketi derleme ayarlarını
// (extra.appVariant) yayınlandığı anki ortamdan alır — tek güncelleme iki uygulamaya gittiği için oradaki değere
// güvenilemez (öğretmen uygulaması rol seçme ekranı açardı). Paket kimliği uygulamanın kendisinde, değişmez.
// Paket tanınmazsa (Expo Go, web, geliştirme) eskisi gibi app.config.js → extra.appVariant.
import { Platform } from 'react-native';
import Constants from 'expo-constants';

const PAKETLER = { 'com.ingapp.cumle': 'ogretmen', 'com.ingapp.ogrenci': 'ogrenci' };

let paket = null;
if (Platform.OS !== 'web') {
  try {
    paket = require('expo-application').applicationId || null;
  } catch (e) {}
}
const v = PAKETLER[paket] || ((Constants.expoConfig && Constants.expoConfig.extra) || {}).appVariant;
export const APP_VARIANT = v === 'ogretmen' || v === 'ogrenci' ? v : 'hepsi';
// Uygulamanın sabit rolü; 'hepsi'de null (ilk açılışta seçilir).
export const FIXED_ROLE = APP_VARIANT === 'ogretmen' ? 'teacher' : APP_VARIANT === 'ogrenci' ? 'student' : null;
