// Uygulamayı paylaş: telefonda sistem paylaşım sayfası (WhatsApp, mesaj, e-posta…),
// web'de navigator.share varsa o, yoksa pano. Gönderilen: App Store + Google Play bağlantısı.
import { Platform, Share } from 'react-native';

// App Store kimlikleri eas.json → submit.ascAppId; Play paket adları app.config.js.
export const MAGAZA = {
  ogretmen: {
    ios: 'https://apps.apple.com/tr/app/id6829294277',
    android: 'https://play.google.com/store/apps/details?id=com.ingapp.cumle',
  },
  ogrenci: {
    ios: 'https://apps.apple.com/tr/app/id6829294611',
    android: 'https://play.google.com/store/apps/details?id=com.ingapp.ogrenci',
  },
};

export function paylasMetni(ad, aciklama, uygulama = 'ogretmen') {
  const m = MAGAZA[uygulama] || MAGAZA.ogretmen;
  const satir = aciklama || 'Ders programı, evrak ve öğrenci takibi tek uygulamada.';
  // iPhone'dan App Store, Android'den Google Play bağlantısı; web'de ikisi birden.
  if (Platform.OS === 'ios') return `${ad} — ${satir}\n${m.ios}`;
  if (Platform.OS === 'android') return `${ad} — ${satir}\n${m.android}`;
  return `${ad} — ${satir}\n\niPhone: ${m.ios}\nAndroid: ${m.android}`;
}

// Dönüş: 'shared' | 'copied' | 'failed'
export async function uygulamayiPaylas(ad = 'Okul', aciklama, uygulama = 'ogretmen') {
  const message = paylasMetni(ad, aciklama, uygulama);
  if (Platform.OS === 'web') {
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        await navigator.share({ title: ad, text: message });
        return 'shared';
      }
    } catch (e) {
      // kullanıcı paylaşım penceresini kapattı → panoya düş
    }
    try {
      await navigator.clipboard.writeText(message);
      return 'copied';
    } catch (e) {
      return 'failed';
    }
  }
  try {
    await Share.share({ message, title: ad });
    return 'shared';
  } catch (e) {
    return 'failed';
  }
}

// Herhangi bir metni paylaş (ör. Notlarım'daki not): telefonda sistem paylaşım sayfası (WhatsApp, mesaj, e-posta, Notlar…),
// web'de navigator.share varsa o, yoksa pano. Dönüş: 'shared' | 'copied' | 'failed'.
export async function metniPaylas(message, title) {
  if (Platform.OS === 'web') {
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        await navigator.share({ title, text: message });
        return 'shared';
      }
    } catch (e) {
      // pencere kapatıldı / desteklenmiyor → panoya düş
    }
    try {
      await navigator.clipboard.writeText(message);
      return 'copied';
    } catch (e) {
      return 'failed';
    }
  }
  try {
    await Share.share(title ? { message, title } : { message });
    return 'shared';
  } catch (e) {
    return 'failed';
  }
}
