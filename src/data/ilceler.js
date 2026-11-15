// İl → ilçe → okul (Okul bilgileri: il seçilince ilçeler, ilçe seçilince okullar listelenir).
// İlçe adları gömülü (data/ilceListesi.js, 12 KB — internetsiz çalışır). Okullar GÖMÜLÜ DEĞİL (≈2 MB): seçilen ilin
// listesi yayın sitesinden iner ve telefonda saklanır (icerik/okul/<il>.json, utils/icerik.js). Üreten:
// tools/okul-listesi.mjs. İl adları mapFeatures.PLATE_OF ile aynı yazılışta.
import { icerikAl } from '../utils/icerik';
import ILCELER from './ilceListesi';

const tr = (a, b) => a.localeCompare(b, 'tr');
// tools/okul-listesi.mjs → ilDosyaAdi ile AYNI olmalı.
const ilDosyaAdi = (il) =>
  String(il).toLocaleLowerCase('tr').replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ş/g, 's').replace(/ü/g, 'u').replace(/[^a-z0-9]/g, '');

export const illeriOf = () => Object.keys(ILCELER).sort(tr);
export const ilceleriOf = (il) => (il && ILCELER[il] ? ILCELER[il] : []);

// Döner Promise<[{ ad, kod }] | null> (kod = 6 haneli MEB kurum kodu; null = inemedi: internet yok, kopya yok).
export async function okullariYukle(il, ilce) {
  if (!il || !ilce || !ILCELER[il]) return [];
  const veri = await icerikAl(`okul/${ilDosyaAdi(il)}.json`);
  if (!veri) return null;
  return (veri[ilce] || []).map(([ad, kod]) => ({ ad, kod }));
}
