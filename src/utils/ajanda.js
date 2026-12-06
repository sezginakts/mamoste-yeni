// Öğrenci ödev ajandası (saf JS, 2026-12-06): bitmemiş ödevleri son güne göre gruplar, haftalık şerit ve
// "kaç gün kaldı" yazısı. Veri cihazdaki ödevler (ProgressContext.homeworks), sunucu yok.
import { dayKey } from './helpers';

const GUN = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];

const tarih = (k) => {
  const [y, m, d] = String(k).split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const gunEkle = (k, n) => {
  const d = tarih(k);
  d.setDate(d.getDate() + n);
  return dayKey(d);
};
// Son güne kalan gün (bugün = 0, yarın = 1, geçti < 0); son gün yoksa null.
export function kalanGun(due, bugun = dayKey()) {
  if (!due) return null;
  return Math.round((tarih(String(due).slice(0, 10)) - tarih(bugun)) / 86400000);
}
export function kalanYazi(n) {
  if (n == null) return '';
  if (n < 0) return n === -1 ? 'Dün son gündü' : `${-n} gün geçti`;
  if (n === 0) return 'Bugün son gün';
  if (n === 1) return 'Yarın son gün';
  return `${n} gün kaldı`;
}

// Bitmemiş ödevler → gruplar (boş grup çıkmaz): gecikenler, bugün, yarın, bu hafta (2–7 gün), daha sonra, son günü yok.
export function ajandaGruplari(odevler, bugun = dayKey()) {
  const gruplar = [
    { key: 'gec', baslik: 'GECİKENLER', items: [] },
    { key: 'bugun', baslik: 'BUGÜN SON GÜN', items: [] },
    { key: 'yarin', baslik: 'YARIN SON GÜN', items: [] },
    { key: 'hafta', baslik: 'BU HAFTA', items: [] },
    { key: 'sonra', baslik: 'DAHA SONRA', items: [] },
    { key: 'yok', baslik: 'SON GÜNÜ YOK', items: [] },
  ];
  const al = (k) => gruplar.find((g) => g.key === k).items;
  for (const h of odevler) {
    const n = kalanGun(h.due, bugun);
    if (n == null) al('yok').push(h);
    else if (n < 0) al('gec').push(h);
    else if (n === 0) al('bugun').push(h);
    else if (n === 1) al('yarin').push(h);
    else if (n <= 7) al('hafta').push(h);
    else al('sonra').push(h);
  }
  const verildi = (h) => h.given || (h.receivedAt ? new Date(h.receivedAt).toISOString() : '');
  gruplar.forEach((g) => g.items.sort((a, b) => (g.key === 'yok' ? verildi(b).localeCompare(verildi(a)) : String(a.due).localeCompare(String(b.due)))));
  return gruplar.filter((g) => g.items.length);
}

// Bugünden başlayan 7 gün: her günün son günü olan ödev sayısı.
export function haftaSeridi(odevler, bugun = dayKey()) {
  return Array.from({ length: 7 }, (_, i) => {
    const k = gunEkle(bugun, i);
    const d = tarih(k);
    return { key: k, gun: i === 0 ? 'Bugün' : GUN[d.getDay()], no: d.getDate(), sayi: odevler.filter((h) => h.due && String(h.due).slice(0, 10) === k).length, haftaSonu: d.getDay() === 0 || d.getDay() === 6 };
  });
}

// Ana sayfa satırı için kısa özet: "1 gecikmiş · 2 yarın son gün · 3 bekleyen"
export function ajandaOzeti(odevler, bugun = dayKey()) {
  const gec = odevler.filter((h) => (kalanGun(h.due, bugun) ?? 1) < 0).length;
  const bugunN = odevler.filter((h) => kalanGun(h.due, bugun) === 0).length;
  const yarin = odevler.filter((h) => kalanGun(h.due, bugun) === 1).length;
  const p = [];
  if (gec) p.push(`${gec} gecikmiş`);
  if (bugunN) p.push(`${bugunN} bugün son gün`);
  if (yarin) p.push(`${yarin} yarın son gün`);
  p.push(odevler.length ? `${odevler.length} bekleyen` : 'Bekleyen ödev yok');
  return p.join(' · ');
}
