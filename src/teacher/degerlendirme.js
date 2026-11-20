// Öğrenci değerlendirmesi (saf JS). Üç alan AYRI tutulur, tek bir hükümde birleştirilmez:
//   1. Öğrenme  — öğrenme çıktısı bazında, test/deneme sonuçlarından kendiliğinden (öğretmen bir şey girmez).
//   2. Ders içi çalışma — dereceli puanlama anahtarı (4 ölçüt × 4 düzey), dönüşümlü gözlemle (her derste 4–5 öğrenci).
//   3. Ödev — yalnız olgu: teslim / geciken.
// "Destek / Takip / İyi" etiketi yok; yerine nedeni yazılı uyarılar (yalnız dikkat isteyen durumlar).
// Eksi davranış kayıtları ve ⭐ yıldızlar hiçbir hesaba girmez.
import { dayKey } from '../utils/helpers';
import { yilVerisi, ilkYil, fromIso } from './evrak/takvim';

// ---- Dereceli puanlama anahtarı ----
export const DUZEYLER = { 1: 'Başlangıç', 2: 'Gelişiyor', 3: 'Yeterli', 4: 'İleri' };
export const OLCUTLER = [
  {
    k: 'hazirlik',
    ad: 'Derse hazırlık',
    e: '🎒',
    d: { 1: 'Araç-gereci çoğunlukla eksik', 2: 'Zaman zaman eksik geliyor', 3: 'Genellikle hazır geliyor', 4: 'Her zaman hazır, konuya önceden bakmış' },
  },
  {
    k: 'katilim',
    ad: 'Etkinliklere katılım',
    e: '✋',
    d: { 1: 'Yönlendirmeye rağmen katılmıyor', 2: 'Yönlendirilince katılıyor', 3: 'İsteyerek katılıyor', 4: 'Etkin katılıyor, soru soruyor, fikir üretiyor' },
  },
  {
    k: 'isbirligi',
    ad: 'İş birliği',
    e: '🤝',
    d: { 1: 'Birlikte çalışmakta zorlanıyor', 2: 'Yönlendirilince birlikte çalışıyor', 3: 'Görevini yapıyor, arkadaşlarını dinliyor', 4: 'Grubunu destekliyor, yardım ediyor' },
  },
  {
    k: 'sorumluluk',
    ad: 'Sorumluluk',
    e: '📌',
    d: { 1: 'Verilen işleri çoğunlukla bitirmiyor', 2: 'İşleri kısmen bitiriyor', 3: 'İşlerini zamanında bitiriyor', 4: 'İşlerini özenle ve zamanında bitiriyor' },
  },
];

// İçinde bulunulan dönemin başlangıç ve bitişi (eğitim takviminden). Takvim yoksa eylül / şubat başı.
export function donem(bugun = new Date()) {
  const y = ilkYil(bugun);
  const t = (yilVerisi(y) || {}).tarihler || {};
  const gun = dayKey(bugun);
  const ikinci = t.donem2_basi && gun >= t.donem2_basi;
  const bas = ikinci ? t.donem2_basi : t.ders_basi;
  const bit = ikinci ? t.ders_sonu : t.donem1_sonu;
  const yedekBas = ikinci ? new Date(y + 1, 1, 1) : new Date(y, 8, 1);
  return {
    ad: ikinci ? '2. dönem' : '1. dönem',
    bas: bas ? fromIso(bas).getTime() : yedekBas.getTime(),
    bit: bit ? fromIso(bit).getTime() + 24 * 3600 * 1000 : null,
  };
}

const donemdeki = (list, bugun) => {
  const { bas } = donem(bugun);
  return (list || []).filter((g) => g && g.at >= bas);
};

// Gözlem özeti (bu dönem): { n, olcut: { hazirlik: { ort, n } … }, ort, son }
export function gozlemOzeti(student, bugun = new Date()) {
  const list = donemdeki(student.gozlem, bugun);
  const olcut = {};
  OLCUTLER.forEach(({ k }) => {
    const v = list.map((g) => g.p && g.p[k]).filter((x) => x >= 1 && x <= 4);
    olcut[k] = { n: v.length, ort: v.length ? v.reduce((a, b) => a + b, 0) / v.length : null };
  });
  const ortalar = Object.values(olcut).filter((o) => o.ort != null).map((o) => o.ort);
  const ort = ortalar.length ? ortalar.reduce((a, b) => a + b, 0) / ortalar.length : null;
  const son = list.reduce((m, g) => Math.max(m, g.at), 0) || null;
  return { n: list.length, olcut, ort, son };
}
export const duzeyOf = (ort) => (ort == null ? null : ort < 1.75 ? 1 : ort < 2.5 ? 2 : ort < 3.25 ? 3 : 4);
export const ortYaz = (x) => (x == null ? '—' : x.toFixed(1).replace('.', ','));

// Dönem sonu ders içi değerlendirme notu ÖNERİSİ: ölçüt ortalamalarının ortalaması, 4 üzerinden 100'e (doğrusal).
// En az 2 gözlem yoksa öneri yok. Öğretmen düzeltir; uygulama not vermez.
export function donemSonuOnerisi(student, bugun = new Date()) {
  const oz = gozlemOzeti(student, bugun);
  if (oz.n < 2 || oz.ort == null) return null;
  return { puan: Math.round((oz.ort / 4) * 100), ort: oz.ort, n: oz.n };
}

// Bugünün gözlem önerisi: bu dönem en az gözlenenler, eşitse en uzun süredir gözlenmeyenler, sonra numara.
// Bugün gözlenmiş öğrenci önerilmez.
export function gozlemOnerisi(cls, n = 5, bugun = new Date()) {
  const gun = dayKey(bugun);
  const byNo = (a, b) => (parseInt(a.no, 10) || 0) - (parseInt(b.no, 10) || 0);
  return Object.values(cls.students || {})
    .filter((s) => !(s.gozlem || []).some((g) => dayKey(new Date(g.at)) === gun))
    .map((s) => ({ s, oz: gozlemOzeti(s, bugun) }))
    .sort((a, b) => a.oz.n - b.oz.n || (a.oz.son || 0) - (b.oz.son || 0) || byNo(a.s, b.s))
    .slice(0, n)
    .map((x) => x.s);
}

// ---- Öğrenme: çıktı bazında (test ve deneme sonuçlarından) ----
// Döner: [{ kod, d, t, oran, durum: 'kazanmis' | 'gelisiyor' | 'henuz' | 'az' }], en zayıftan güçlüye.
export const CIKTI_DURUM = { kazanmis: 'Kazanmış', gelisiyor: 'Gelişiyor', henuz: 'Henüz değil', az: 'Az veri' };
export function ciktiDurumu(student, cls) {
  const hwById = Object.fromEntries((cls.homeworks || []).map((h) => [h.id, h]));
  const m = {};
  (student.submissions || []).forEach((x) => {
    if (!x.res) return;
    const hw = hwById[x.h];
    if (!hw || !Array.isArray(hw.qs)) return;
    const qById = Object.fromEntries(hw.qs.map((q) => [q.id, q]));
    Object.entries(x.res).forEach(([qid, v]) => {
      const q = qById[qid];
      if (!q || !q.cikti) return;
      const o = (m[q.cikti] = m[q.cikti] || { kod: q.cikti, d: 0, t: 0 });
      o.t += 1;
      if (v === 1) o.d += 1;
    });
  });
  return Object.values(m)
    .map((o) => {
      const oran = o.d / o.t;
      const durum = o.t < 2 ? 'az' : oran >= 0.8 ? 'kazanmis' : oran >= 0.5 ? 'gelisiyor' : 'henuz';
      return { ...o, oran, durum };
    })
    .sort((a, b) => (a.durum === 'az') - (b.durum === 'az') || a.oran - b.oran || a.kod.localeCompare(b.kod));
}

// ---- Ödev: yalnız olgu ----
export function odevDurumu(student, cls, bugun = dayKey()) {
  const teslim = new Set((student.submissions || []).filter((x) => !x.eski).map((x) => x.h));
  const benim = (cls.homeworks || []).filter((h) => !h.to || h.to === student.id);
  const beklenen = benim.filter((h) => teslim.has(h.id) || (h.due && h.due < bugun));
  const geciken = beklenen.filter((h) => !teslim.has(h.id));
  // Son günü geçmiş son 3 ödev (yeniden eskiye)
  const son3 = benim.filter((h) => h.due && h.due < bugun).sort((a, b) => (a.due < b.due ? 1 : -1)).slice(0, 3);
  return { yapilan: beklenen.length - geciken.length, beklenen: beklenen.length, geciken, son3Eksik: son3.filter((h) => !teslim.has(h.id)).length, son3: son3.length };
}

// ---- Uyarılar: yalnız dikkat isteyen durumlar, nedeniyle ----
// Döner: [{ tur: 'odev' | 'cikti' | 'gozlem' | 'gorev', metin }]
export function uyarilar(student, cls, bugun = new Date()) {
  const out = [];
  const od = odevDurumu(student, cls, dayKey(bugun));
  if (od.son3 >= 2 && od.son3Eksik >= 2) out.push({ tur: 'odev', metin: `Son ${od.son3} ödevin ${od.son3Eksik}'ini teslim etmedi` });

  const zayif = ciktiDurumu(student, cls).filter((c) => c.durum === 'henuz');
  if (zayif.length) out.push({ tur: 'cikti', metin: zayif.slice(0, 2).map((c) => `${c.kod}: ${c.t} soruda ${c.d} doğru`).join(' · ') + (zayif.length > 2 ? ` +${zayif.length - 2}` : '') });

  const oz = gozlemOzeti(student, bugun);
  OLCUTLER.forEach(({ k, ad }) => {
    const o = oz.olcut[k];
    if (o.n >= 2 && o.ort < 1.75) out.push({ tur: 'gozlem', metin: `${ad}: başlangıç düzeyinde (${o.n} gözlem)` });
  });

  const notlar = (student.submissions || []).filter((x) => x.fb && x.fb.score != null).map((x) => x.fb.score);
  if (notlar.length >= 2) {
    const ort = notlar.reduce((a, b) => a + b, 0) / notlar.length;
    if (ort < 50) out.push({ tur: 'gorev', metin: `Görev notları ortalaması ${Math.round(ort)}` });
  }
  return out;
}

// Sınıf tablosu satırı: her öğrenci için üç alanın kısa özeti + uyarılar.
export function ogrenciOzeti(student, cls, bugun = new Date()) {
  const cikti = ciktiDurumu(student, cls).filter((c) => c.durum !== 'az');
  return {
    odev: odevDurumu(student, cls, dayKey(bugun)),
    gozlem: gozlemOzeti(student, bugun),
    cikti: { kazanmis: cikti.filter((c) => c.durum === 'kazanmis').length, toplam: cikti.length },
    uyari: uyarilar(student, cls, bugun),
  };
}
