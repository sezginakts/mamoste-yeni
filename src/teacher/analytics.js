// Öğretmen panosu için saf hesaplamalar. Yorum YAPMAZ; sadece sayar ve renklendirir.
import { ALL_SENTENCES, PATTERNS, SENTENCE_BY_ID } from '../data/patterns';
import { dayKey, daysBetween } from '../utils/helpers';

export const MIN_ATTEMPTS = 3; // renk vermek için en az deneme

export function addDays(key, n) {
  const d = new Date(key + 'T00:00:00');
  d.setDate(d.getDate() + n);
  return dayKey(d);
}

// Bir sonraki belirli hafta günü (1=Pzt ... 5=Cuma). Bugün o günse bugünü verir.
export function nextWeekday(target, from = new Date()) {
  const d = new Date(from);
  const diff = (target - d.getDay() + 7) % 7;
  d.setDate(d.getDate() + diff);
  return dayKey(d);
}

export function accColor(acc, colors) {
  if (acc == null) return colors.border;
  if (acc < 0.5) return colors.danger;
  if (acc < 0.8) return colors.warning;
  return colors.success;
}

export function studentPatternStats(student) {
  const out = {};
  PATTERNS.forEach((p) => (out[p.id] = { p: 0, f: 0, acc: null }));
  Object.entries(student.attempts || {}).forEach(([sid, a]) => {
    const s = SENTENCE_BY_ID[sid];
    if (!s || !out[s.patternId]) return;
    out[s.patternId].p += a.p || 0;
    out[s.patternId].f += a.f || 0;
  });
  Object.values(out).forEach((o) => {
    const t = o.p + o.f;
    o.acc = t >= MIN_ATTEMPTS ? o.p / t : null;
    o.t = t;
  });
  return out;
}

export function studentTotals(student) {
  let p = 0;
  let f = 0;
  Object.values(student.attempts || {}).forEach((a) => {
    p += a.p || 0;
    f += a.f || 0;
  });
  const points = (student.points || []).reduce((s, x) => s + x.d, 0);
  // Son çalışma: cümle cevabı, ödev teslimi ya da yarım bırakılan ödevdeki son cevap.
  const last = Math.max(
    0,
    ...Object.values(student.attempts || {}).map((a) => a.last || 0),
    ...(student.submissions || []).map((x) => x.at || 0),
    ...Object.values(student.progress || {}).map((p) => (p && p.at) || 0)
  );
  return { p, f, t: p + f, acc: p + f ? p / (p + f) : null, points, last };
}

// Sınıf tablosu sıralaması için öğrencinin durumu.
//   perf: başarı 0–1 (İngilizce: doğru oranı; görev dersleri: öğretmen puanı ortalaması / 100; veri yoksa null)
//   missing: süresi geçmiş ama teslim edilmemiş ödev sayısı
export function studentStanding(student, cls, drills, today = dayKey()) {
  const tot = studentTotals(student);
  let perf = null;
  if (drills) perf = tot.acc;
  else {
    const scores = (student.submissions || []).filter((x) => x.fb && x.fb.score != null).map((x) => x.fb.score);
    perf = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length / 100 : null;
  }
  const done = new Set((student.submissions || []).map((x) => x.h));
  const missing = (cls.homeworks || []).filter((h) => (!h.to || h.to === student.id) && h.due && h.due < today && !done.has(h.id)).length;
  return { ...tot, perf, missing };
}

// Öğrenci değerlendirme ölçeği: üç ölçüt, her biri iyi / orta / zayıf; durum en kötü ölçütten gelir.
//   Ödev   : son günü geçmiş (ya da teslim edilmiş) ödevlerden teslim oranı — %80+ iyi, %50–79 orta, %50 altı zayıf
//   Başarı : İngilizce'de cümle doğru oranı (en az MIN_ATTEMPTS cevap), diğer derslerde öğretmen notu ortalaması
//            — %80+ iyi, %50–79 orta, %50 altı zayıf
//   Katılım: artı/eksi puan toplamı — +2 ve üstü iyi, −1…+1 orta, −2 ve altı zayıf
// Durum: herhangi biri zayıfsa 'destek', değilse herhangi biri ortaysa 'takip', verisi olan her ölçüt iyiyse 'iyi';
// hiç veri yoksa 'yok'. Katılımda yalnızca 0 (hiç puan verilmemiş) veri sayılmaz.
export const EVAL_LEVELS = {
  destek: { ad: 'Destek', sira: 0 },
  takip: { ad: 'Takip', sira: 1 },
  iyi: { ad: 'İyi', sira: 2 },
  yok: { ad: 'Veri yok', sira: 3 },
};
const seviye = (oran) => (oran == null ? null : oran >= 0.8 ? 'iyi' : oran >= 0.5 ? 'orta' : 'zayif');

export function studentEvaluation(student, cls, drills, today = dayKey()) {
  const tot = studentTotals(student);
  const subs = student.submissions || [];
  const teslim = new Set(subs.map((x) => x.h));
  const benim = (cls.homeworks || []).filter((h) => !h.to || h.to === student.id);
  const beklenen = benim.filter((h) => teslim.has(h.id) || (h.due && h.due < today));
  const yapilan = beklenen.filter((h) => teslim.has(h.id)).length;
  const odevOran = beklenen.length ? yapilan / beklenen.length : null;

  let basari = null;
  if (drills) basari = tot.t >= MIN_ATTEMPTS ? tot.acc : null;
  else {
    const notlar = subs.filter((x) => x.fb && x.fb.score != null).map((x) => x.fb.score);
    basari = notlar.length ? notlar.reduce((a, b) => a + b, 0) / notlar.length / 100 : null;
  }

  const puanVar = (student.points || []).length > 0;
  const katilim = !puanVar ? null : tot.points >= 2 ? 'iyi' : tot.points <= -2 ? 'zayif' : 'orta';

  const olcut = {
    odev: { seviye: seviye(odevOran), yapilan, beklenen: beklenen.length, eksik: beklenen.length - yapilan },
    basari: { seviye: seviye(basari), oran: basari },
    katilim: { seviye: katilim, puan: tot.points },
  };
  const hepsi = Object.values(olcut).map((o) => o.seviye).filter(Boolean);
  const durum = !hepsi.length ? 'yok' : hepsi.includes('zayif') ? 'destek' : hepsi.includes('orta') ? 'takip' : 'iyi';

  // Öğretmene neden bu durumda olduğu: en kötü ölçüt(ler) kısa cümleyle.
  const neden = [];
  const kotu = durum === 'destek' ? 'zayif' : durum === 'takip' ? 'orta' : null;
  if (kotu) {
    if (olcut.odev.seviye === kotu) neden.push(`${olcut.odev.eksik} ödev eksik`);
    if (olcut.basari.seviye === kotu) neden.push(`başarı %${Math.round(basari * 100)}`);
    if (olcut.katilim.seviye === kotu) neden.push(`katılım ${tot.points > 0 ? '+' : ''}${tot.points}`);
  }
  // Durum içinde sıralama için tek puan (düşük = daha çok ilgi gerekir).
  const skor = [odevOran, basari, katilim == null ? null : katilim === 'iyi' ? 1 : katilim === 'orta' ? 0.65 : 0.2]
    .filter((x) => x != null)
    .reduce((a, b, _, arr) => a + b / arr.length, 0);
  return { durum, olcut, neden, skor, ...tot };
}

export function classPatternStats(cls) {
  const out = {};
  PATTERNS.forEach((p) => (out[p.id] = { p: 0, f: 0, acc: null, t: 0 }));
  Object.values(cls.students || {}).forEach((st) => {
    const sp = studentPatternStats(st);
    Object.entries(sp).forEach(([pid, o]) => {
      out[pid].p += o.p;
      out[pid].f += o.f;
    });
  });
  Object.values(out).forEach((o) => {
    o.t = o.p + o.f;
    o.acc = o.t >= MIN_ATTEMPTS * 2 ? o.p / o.t : null;
  });
  return out;
}

// "Zayıf noktalar" önerisi: en düşük doğruluklu 2 kalıp + en çok yanlış yapılan cümleler.
export function weakSuggestion(cls, n = 10) {
  const ps = classPatternStats(cls);
  const pats = Object.entries(ps)
    .filter(([, o]) => o.acc != null)
    .sort((a, b) => a[1].acc - b[1].acc)
    .slice(0, 2)
    .map(([pid, o]) => ({ id: pid, acc: o.acc, t: o.t }));
  const fails = {};
  Object.values(cls.students || {}).forEach((st) =>
    Object.entries(st.attempts || {}).forEach(([sid, a]) => {
      if (!fails[sid]) fails[sid] = { f: 0, t: 0 };
      fails[sid].f += a.f || 0;
      fails[sid].t += (a.f || 0) + (a.p || 0);
    })
  );
  const ids = Object.entries(fails)
    .filter(([, o]) => o.f > 0)
    .sort((a, b) => b[1].f / b[1].t - a[1].f / a[1].t || b[1].f - a[1].f)
    .slice(0, n)
    .map(([sid]) => sid);
  return { patterns: pats, ids };
}

// Ödev durumu: bitti / yarım (en az bir soru çalışılmış) / başlamadı. missing = bitirmeyenler (yarım + başlamadı).
export function homeworkStatus(cls, hw) {
  const students = Object.values(cls.students || {});
  const expected = hw.to ? students.filter((s) => s.id === hw.to) : students;
  // Eski sürümden testi çözmeden "Tamamladım" diyen (sonuç boş) bitmiş sayılmaz, ayrıca gösterilir.
  const done = expected.filter((s) => (s.submissions || []).some((x) => x.h === hw.id && !x.eski));
  const missing = expected.filter((s) => !done.includes(s));
  const stale = missing.filter((s) => (s.submissions || []).some((x) => x.h === hw.id && x.eski));
  const partial = missing.filter((s) => !stale.includes(s) && progressOf(s, hw) != null);
  const notStarted = missing.filter((s) => !partial.includes(s) && !stale.includes(s));
  return { expected: expected.length, done: done.length, missing, partial, notStarted, stale };
}

// Öğrencinin bu ödevdeki yarım ilerlemesi: { done, total, c, at } ya da null.
export function progressOf(student, hw) {
  const p = student && student.progress && student.progress[hw.id];
  return p && p.done > 0 ? p : null;
}

// Dikkat şeridi: hatırlatmalar, teslim edilmeyen ödevler, uzun süredir çalışmayanlar.
export function attentionItems(classes, today = dayKey()) {
  const items = [];
  classes.forEach((cls) => {
    Object.values(cls.students || {}).forEach((st) => {
      (st.notes || []).forEach((n) => {
        if (n.remind && !n.done && n.remind <= today) {
          items.push({ kind: 'remind', cls, st, note: n, label: `⏰ ${cls.name} · ${st.no} ${st.nk || ''}: ${n.text}` });
        }
      });
    });
    (cls.homeworks || []).forEach((hw) => {
      if (hw.due && hw.due < today && daysBetween(hw.due, today) <= 7) {
        const s = homeworkStatus(cls, hw);
        if (s.missing.length > 0) {
          const yarim = s.partial.length ? ` (${s.partial.length} yarım)` : '';
          items.push({ kind: 'late', cls, hw, label: `📭 ${cls.name} · "${hw.title}" — ${s.missing.length}/${s.expected} öğrenci bitirmedi${yarim}` });
        }
      }
    });
    const hasHw = (cls.homeworks || []).length > 0;
    if (hasHw) {
      const idle = Object.values(cls.students || {}).filter((st) => {
        const { last } = studentTotals(st);
        return !last || Date.now() - last > 7 * 24 * 3600 * 1000;
      });
      if (idle.length) items.push({ kind: 'idle', cls, label: `💤 ${cls.name} · ${idle.length} öğrenci 7 gündür hiç çalışmadı` });
    }
  });
  return items;
}

// Ders içi puan (⭐): sabit, az kategori. Artılar öğrencinin yıldızına eklenir ve öğrenci görür;
// eksiler yalnız öğretmende kalır (öğrenciye ve sıralamaya yansımaz). Ödevle ilgili puan elle verilmez,
// ödev durumundan (bitti / yarım / başlamadı) otomatik gelir.
export const POINT_PLUS = [
  { tag: 'Katılım', e: '✋' },
  { tag: 'Hazırlıklı', e: '🎒' },
  { tag: 'Yardımlaşma', e: '🤝' },
];
export const POINT_MINUS = [
  { tag: 'Hazırlıksız', e: '📕' },
  { tag: 'Kurala uymama', e: '⚠️' },
];
export const POINT_TAGS = [...POINT_PLUS, ...POINT_MINUS].map((x) => x.tag);
export const POINT_EMOJI = Object.fromEntries([...POINT_PLUS, ...POINT_MINUS].map((x) => [x.tag, x.e]));
// Eski etiketler (önceki sürümün 4 kategorisi ve daha eskileri) işaretine göre yeni kategoriye düşer.
const ESKI_ARTI = { 'Doğru cevap': 'Katılım', 'Ödev': 'Hazırlıklı', 'Sosyal ve Saygı': 'Yardımlaşma', 'Dikkat': 'Katılım' };
const ESKI_EKSI = { 'Katılım': 'Kurala uymama', 'Hazırlıklı': 'Hazırlıksız', 'Ödev': 'Hazırlıksız', 'Ödev yok': 'Hazırlıksız', 'Sosyal ve Saygı': 'Kurala uymama', 'Dikkat': 'Kurala uymama', 'Yardımlaşma': 'Kurala uymama' };
export function pointTag(tag, d = 1) {
  const t = String(tag || '').trim();
  const arti = POINT_PLUS.some((x) => x.tag === t);
  const eksi = POINT_MINUS.some((x) => x.tag === t);
  if (d >= 0 ? arti : eksi) return t;
  if (d >= 0) return ESKI_ARTI[t] || 'Katılım';
  return ESKI_EKSI[t] || 'Kurala uymama';
}

// Bir günün puan dökümü: { toplam, etiketler: { 'Katılım': 3, ... } }
// Aynı gün + aynı etiket tek kayıtta biriktiği için burada da tek satır olur.
export function pointsOnDay(student, zaman) {
  const gun = new Date(zaman || Date.now()).toDateString();
  const etiketler = {};
  let toplam = 0;
  (student.points || []).forEach((p) => {
    if (!p || !p.at || new Date(p.at).toDateString() !== gun) return;
    const k = pointTag(p.tag, p.d);
    etiketler[k] = (etiketler[k] || 0) + p.d;
    toplam += p.d;
  });
  return { toplam, etiketler };
}

// Kategoriye göre toplam puan: { 'Katılım': 5, ... }
export function pointsByTag(student) {
  const out = {};
  POINT_TAGS.forEach((t) => (out[t] = 0));
  (student.points || []).forEach((p) => {
    if (!p || !p.at) return;
    const k = pointTag(p.tag, p.d);
    out[k] = (out[k] || 0) + p.d;
  });
  return out;
}

// Bir haftanın (pazartesi başlar) artı/eksi toplamı: { arti, eksi }
export function pointsThisWeek(student, bugun = new Date()) {
  const d = new Date(bugun);
  const fark = (d.getDay() + 6) % 7; // pazartesi = 0
  const bas = new Date(d.getFullYear(), d.getMonth(), d.getDate() - fark).getTime();
  let arti = 0;
  let eksi = 0;
  (student.points || []).forEach((p) => {
    if (!p || !p.at || p.at < bas) return;
    if (p.d > 0) arti += p.d;
    else eksi += p.d;
  });
  return { arti, eksi };
}

// Yıl içinde gelişim: eylülden hazirana aylık net puan ve kümülatif toplam.
// Eğitim yılı = içinde bulunulan yılın eylülü (ocak–ağustos ise bir önceki eylül).
const AY_KISA = ['Eyl', 'Eki', 'Kas', 'Ara', 'Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz'];
export function studentYearSeries(student, bugun = new Date()) {
  const y = bugun.getMonth() >= 8 ? bugun.getFullYear() : bugun.getFullYear() - 1;
  const aylar = AY_KISA.map((ad, i) => {
    const ay = (8 + i) % 12; // 8 = Eylül
    const yil = 8 + i < 12 ? y : y + 1;
    return { ad, ay, yil, baslangic: new Date(yil, ay, 1).getTime(), bitis: new Date(yil, ay + 1, 1).getTime() };
  });
  const net = aylar.map((m) => (student.points || []).reduce((s, p) => (p && p.at >= m.baslangic && p.at < m.bitis ? s + (p.d || 0) : s), 0));
  let k = 0;
  const kum = net.map((n) => (k += n));
  return { aylar, net, kum };
}

export { ALL_SENTENCES };
