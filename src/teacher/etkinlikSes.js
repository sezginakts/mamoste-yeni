// İngilizce oyunların doğal sesleri (Kalıp Tahtası, Cümle Kur, Çarkıfelek): uygulamaya gömülü değil (≈12 MB),
// oyun ilk açılınca yayın sitesinden iner ve telefonda saklanır (utils/icerik.js → ses/<havuz>.json).
// İnemezse (internet yok, ilk açılış) {} döner: oyun cihazın İngilizce sesiyle okur (o da yoksa okumaz).
import { icerikAl } from '../utils/icerik';

export async function seslerAl(act) {
  if (!act || !act.ses) return {};
  try {
    return (await icerikAl(`ses/${act.ses}.json`)) || {};
  } catch (e) {
    return {};
  }
}
