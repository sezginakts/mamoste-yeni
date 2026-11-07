// Havuzdan soru seçimi (saf JS: node ile de denenir). bank.js buradan dışa verir.
// Çakışma: q.catisir = aynı testte birlikte ÇIKMAMASI gereken soruların kimlikleri (biri öbürünün cevabını
// veriyor; ör. "Bu antlaşmanın adı?" sorusu ile metni "Mondros'tan sonra…" diye başlayan soru). İki yönlüdür.
import { shuffle } from '../utils/helpers';
import { soruAnahtari } from './konuAgaci';

export const yeniSecim = () => ({ ids: new Set(), yasak: new Set() });
const uygunMu = (q, ctx) => !ctx.ids.has(q.id) && !ctx.yasak.has(q.id) && !(q.catisir || []).some((id) => ctx.ids.has(id));
const ekle = (q, ctx) => {
  ctx.ids.add(q.id);
  (q.catisir || []).forEach((id) => ctx.yasak.add(id));
};

// Dengeli seçim: önce farklı çıktılardan sırayla birer soru (konu dağılsın), sonra kalan. Çakışan soru atlanır;
// havuz yetmezse n'den az soru döner (test kısa olur, ama bir soru öbürünün cevabını vermez).
export function dengeliSec(list, n, ctx = yeniSecim()) {
  const gruplar = {};
  shuffle(list).forEach((q) => {
    const k = soruAnahtari(q) || '?';
    (gruplar[k] = gruplar[k] || []).push(q);
  });
  const kuyruk = Object.values(gruplar);
  const out = [];
  while (out.length < n && kuyruk.some((g) => g.length)) {
    for (const g of kuyruk) {
      if (out.length >= n) break;
      while (g.length) {
        const q = g.shift();
        if (!uygunMu(q, ctx)) continue;
        ekle(q, ctx);
        out.push(q);
        break;
      }
    }
  }
  return out;
}

// Deneme seçimi: LGS'nin resmî zorluk oranı YAYIMLANMIYOR; başlangıç varsayımı %25 kolay, %45 orta, %25 zor, %5 çok zor
// (öğrenci sonuçlarındaki doğru oranıyla düzeltilecek). Sıra LGS'deki gibi karışık (kolaydan zora DİZİLMEZ).
export const DENEME_ORAN = { 1: 0.25, 2: 0.45, 3: 0.25, 4: 0.05 };
export function denemeSec(list, n) {
  const kota = {};
  let toplam = 0;
  [1, 2, 3, 4].forEach((z) => {
    kota[z] = Math.round(n * DENEME_ORAN[z]);
    toplam += kota[z];
  });
  kota[2] += n - toplam; // yuvarlama farkı ortaya
  const ctx = yeniSecim();
  const secilen = [];
  [1, 2, 3, 4].forEach((z) => secilen.push(...dengeliSec(list.filter((q) => (q.zorluk || 2) === z), kota[z], ctx)));
  // bir düzeyde soru yetmezse diğerlerinden (çakışmasız)
  secilen.push(...dengeliSec(list.filter((q) => !ctx.ids.has(q.id)), n - secilen.length, ctx));
  // Son çare: deneme havuzu LGS sayısı kadarsa çakışma yüzünden eksik kalmasın (deneme sayısı sabittir).
  if (secilen.length < n) secilen.push(...shuffle(list.filter((q) => !ctx.ids.has(q.id))).slice(0, n - secilen.length));
  return shuffle(secilen);
}
