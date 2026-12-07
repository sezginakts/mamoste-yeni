// Sesli not (2026-12-06, kullanıcı isteği): nota dinlenecek ses kaydı eklenir. Yazıya ÇEVRİLMEZ (konuşarak yazma için
// telefon klavyesinin 🎤 tuşu yeterli bulundu). Kayıt YALNIZ CİHAZDA durur, sunucuya ve yedeğe gitmez.
//   telefon: kayıt dosyası belge klasörüne taşınır → <belge>/notlar/<id>.m4a, notta `ses.uri` = dosya adresi
//   web:     kayıt (blob) data: adresine çevrilir → AsyncStorage `@ingapp/teacher/shared/not-ses/<id>`, notta `ses.uri` = 'depo:<id>'
// expo-audio + mikrofon izni eski derlemelerde de var: ek paket / yeni derleme gerekmez (izin açıklaması metni hariç).
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const SES_EN_UZUN = 180; // saniye; kayıt 3 dakikada kendiliğinden durur
const WEB_ANAHTAR = '@ingapp/teacher/shared/not-ses/';
const DEPO = 'depo:';

const blobDataUrl = (blob) =>
  new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result);
    r.onerror = () => rej(r.error);
    r.readAsDataURL(blob);
  });

// Kaydedicinin geçici adresini kalıcı yere taşır; notta saklanacak adresi döndürür (olmazsa null).
export async function sesiSakla(geciciUri, id) {
  if (!geciciUri) return null;
  try {
    if (Platform.OS === 'web') {
      const blob = await (await fetch(geciciUri)).blob();
      await AsyncStorage.setItem(WEB_ANAHTAR + id, await blobDataUrl(blob));
      return DEPO + id;
    }
    const { File, Directory, Paths } = require('expo-file-system');
    const klasor = new Directory(Paths.document, 'notlar');
    if (!klasor.exists) klasor.create({ intermediates: true, idempotent: true });
    const uzanti = (String(geciciUri).match(/\.(\w{2,4})(\?|$)/) || [])[1] || 'm4a';
    const hedef = new File(klasor, `${id}.${uzanti}`);
    if (hedef.exists) hedef.delete();
    new File(geciciUri).move(hedef);
    return hedef.uri;
  } catch (e) {
    return null;
  }
}

// Çalınabilir adres: web'de depodaki data: adresi, telefonda dosyanın kendisi.
export async function sesAdresi(uri) {
  if (!uri) return null;
  if (String(uri).startsWith(DEPO)) {
    try {
      return await AsyncStorage.getItem(WEB_ANAHTAR + String(uri).slice(DEPO.length));
    } catch (e) {
      return null;
    }
  }
  return uri;
}

export async function sesiSil(uri) {
  if (!uri) return;
  try {
    if (String(uri).startsWith(DEPO)) {
      await AsyncStorage.removeItem(WEB_ANAHTAR + String(uri).slice(DEPO.length));
      return;
    }
    const { File } = require('expo-file-system');
    const f = new File(uri);
    if (f.exists) f.delete();
  } catch (e) {
    // dosya zaten yoksa sorun değil
  }
}

// 75 → "1:15"
export const sureYaz = (sn) => {
  const s = Math.max(0, Math.round(sn || 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
