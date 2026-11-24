// Öğrenci değerlendirmesi (saf JS). Kategori / ölçek YOK (kullanıcı kararı, 2026-11-23): yalnız olgular.
//   Ödev   — teslim edilen / son günü geçen, geciken.
//   Öğrenme — öğrenme çıktısı bazında, soru havuzundan test/deneme sonuçlarından kendiliğinden (öğretmen bir şey girmez).
//   Uyarı  — yalnız dikkat isteyen durumlar, nedeniyle (tek bir "Destek/İyi" etiketi yok).
// Ders içi puan (+ / −) ve notlar değerlendirmeye girmez. Eski 4 ölçütlü gözlem kayıtları (students.gozlem) cihazda
// durur ama hiçbir yerde kullanılmaz.
import { dayKey } from '../utils/helpers';

// ---- Öğrenme: çıktı bazında (test ve deneme sonuçlarından) ----
// Döner: [{ kod, d, t, oran, durum: 'kazanmis' | 'gelisiyor' | 'henuz' | 'az' }], en zayıftan güçlüye.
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
// Döner: [{ tur: 'odev' | 'cikti' | 'gorev', metin }]
export function uyarilar(student, cls, bugun = new Date()) {
  const out = [];
  const od = odevDurumu(student, cls, dayKey(bugun));
  if (od.son3 >= 2 && od.son3Eksik >= 2) out.push({ tur: 'odev', metin: `Son ${od.son3} ödevin ${od.son3Eksik}'ini teslim etmedi` });

  const zayif = ciktiDurumu(student, cls).filter((c) => c.durum === 'henuz');
  if (zayif.length) out.push({ tur: 'cikti', metin: zayif.slice(0, 2).map((c) => `${c.kod}: ${c.t} soruda ${c.d} doğru`).join(' · ') + (zayif.length > 2 ? ` +${zayif.length - 2}` : '') });

  const notlar = (student.submissions || []).filter((x) => x.fb && x.fb.score != null).map((x) => x.fb.score);
  if (notlar.length >= 2) {
    const ort = notlar.reduce((a, b) => a + b, 0) / notlar.length;
    if (ort < 50) out.push({ tur: 'gorev', metin: `Görev notları ortalaması ${Math.round(ort)}` });
  }
  return out;
}

// Sınıf tablosu satırı ve öğrenci penceresi: ödev + çıktı özeti ve uyarılar.
export function ogrenciOzeti(student, cls, bugun = new Date()) {
  const cikti = ciktiDurumu(student, cls).filter((c) => c.durum !== 'az');
  return {
    odev: odevDurumu(student, cls, dayKey(bugun)),
    cikti: { kazanmis: cikti.filter((c) => c.durum === 'kazanmis').length, toplam: cikti.length },
    uyari: uyarilar(student, cls, bugun),
  };
}
