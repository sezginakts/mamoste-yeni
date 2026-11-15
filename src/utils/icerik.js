// Uygulamaya GÖMÜLMEYEN içerik: yayın sitesinden (tahta-site/icerik/v1/, GitHub Pages) iner, telefonda saklanır.
// Yıllık planlar (plan/<branş>.json), İngilizce oyun sesleri (ses/<havuz>.json), okul listesi (okul/<il>.json).
// Neden: uygulama küçük kalsın (≈18 MB) ve içerik derleme gerekmeden güncellensin. Üretim: node tools/icerik/uret.mjs.
//
// Akış: surum.json (her dosyanın özeti) oturumda bir kez okunur → dosyanın telefondaki kopyası aynı özetteyse o,
// değilse internetten iner ve kaydedilir. İnternet yoksa telefondaki (eski de olsa) kopya; o da yoksa null.
// Telefonda: belge klasörü/icerik/ (expo-file-system) + özetler AsyncStorage'da. Web'de (tahta, deneme) yalnız bellek —
// tarayıcı önbelleği yeter. Geliştirmede (web, localhost) yerel sunucudan okunur: launch "icerik" (port 8091).
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { TAHTA_URL } from '../teacher/BoardLink';

const SURUM_KEY = '@ingapp/icerik/v1/surum'; // son okunan surum.json
const YEREL_KEY = '@ingapp/icerik/v1/yerel'; // { yol: özet } — telefonda kayıtlı dosyalar

const yerelGelistirme =
  typeof __DEV__ !== 'undefined' && __DEV__ && Platform.OS === 'web' && typeof location !== 'undefined' && /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
export const ICERIK_URL = yerelGelistirme
  ? `http://${location.hostname}:8091/icerik/v1/`
  : TAHTA_URL
    ? `${TAHTA_URL.replace(/\/?$/, '/')}icerik/v1/`
    : '';

const zamanli = (p, ms) => Promise.race([p, new Promise((_, red) => setTimeout(() => red(new Error('zaman aşımı')), ms))]);

// ---- telefondaki kopyalar (yalnız iOS / Android) ----
const yerelVar = Platform.OS !== 'web';
const dosyaAdi = (yol) => yol.replace(/[\\/]/g, '__');
function dosya(yol) {
  const { File, Directory, Paths } = require('expo-file-system');
  const klasor = new Directory(Paths.document, 'icerik');
  if (!klasor.exists) klasor.create({ intermediates: true });
  return new File(klasor, dosyaAdi(yol));
}
let yerelOzet = null;
async function ozetler() {
  if (!yerelOzet) {
    try {
      yerelOzet = JSON.parse((await AsyncStorage.getItem(YEREL_KEY)) || '{}') || {};
    } catch (e) {
      yerelOzet = {};
    }
  }
  return yerelOzet;
}
async function yerelOku(yol) {
  if (!yerelVar) return null;
  try {
    const oz = await ozetler();
    if (!(yol in oz)) return null;
    const f = dosya(yol);
    if (!f.exists) return null;
    return { h: oz[yol], veri: JSON.parse(await f.text()) };
  } catch (e) {
    return null;
  }
}
async function yerelYaz(yol, h, metin) {
  if (!yerelVar) return;
  try {
    const f = dosya(yol);
    if (f.exists) f.delete();
    f.create();
    f.write(metin);
    const oz = await ozetler();
    oz[yol] = h || '';
    await AsyncStorage.setItem(YEREL_KEY, JSON.stringify(oz));
  } catch (e) {
    // yer yok / yazılamadı: bir dahaki sefere yeniden iner
  }
}

// ---- surum.json: oturumda bir kez ----
let surumP = null;
function surumlar() {
  if (!surumP) {
    surumP = (async () => {
      if (ICERIK_URL) {
        try {
          const r = await zamanli(fetch(`${ICERIK_URL}surum.json?t=${Date.now()}`), 8000);
          if (r.ok) {
            const j = await r.json();
            AsyncStorage.setItem(SURUM_KEY, JSON.stringify(j)).catch(() => {});
            return j || {};
          }
        } catch (e) {
          // internet yok
        }
      }
      // Okunamadıysa bir sonraki istekte yeniden denensin.
      surumP = null;
      try {
        return JSON.parse((await AsyncStorage.getItem(SURUM_KEY)) || '{}') || {};
      } catch (e) {
        return {};
      }
    })();
  }
  return surumP;
}

const bellek = new Map(); // yol → Promise<veri | null>

// Döner: dosyanın JSON içeriği ya da null (internet yok ve telefonda kopyası yok).
export function icerikAl(yol) {
  if (bellek.has(yol)) return bellek.get(yol);
  const p = (async () => {
    const sur = await surumlar();
    const h = sur[yol];
    const yerel = await yerelOku(yol);
    if (yerel && (!h || yerel.h === h)) return yerel.veri;
    if (ICERIK_URL) {
      try {
        const r = await zamanli(fetch(`${ICERIK_URL}${yol}?h=${h || Date.now()}`), 60000);
        if (r.ok) {
          const metin = await r.text();
          const veri = JSON.parse(metin);
          yerelYaz(yol, h, metin);
          return veri;
        }
      } catch (e) {
        // internet yok / dosya yok
      }
    }
    return yerel ? yerel.veri : null;
  })();
  bellek.set(yol, p);
  // Alınamadıysa bellekte tutma: sonraki istek yeniden denesin (ör. internet geldi).
  p.then((v) => {
    if (v == null) bellek.delete(yol);
  });
  return p;
}
