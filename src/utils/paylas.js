// Uygulamayı paylaş: telefonda sistem paylaşım sayfası (WhatsApp, mesaj, e-posta…),
// web'de navigator.share varsa o, yoksa pano. Tek yerden, her platformda çalışır.
import { Platform, Share } from 'react-native';

export const PAYLAS_LINK = 'https://sezginakts.github.io/mamoste-tahta/uygulama/';

export function paylasMetni(ad, aciklama) {
  const satir = aciklama || 'Ders programı, evrak ve öğrenci takibi tek uygulamada.';
  return `${ad} — ${satir}\n${PAYLAS_LINK}`;
}

// Dönüş: 'shared' | 'copied' | 'failed'
export async function uygulamayiPaylas(ad = 'Okul', aciklama) {
  const message = paylasMetni(ad, aciklama);
  if (Platform.OS === 'web') {
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        await navigator.share({ title: ad, text: message, url: PAYLAS_LINK });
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
