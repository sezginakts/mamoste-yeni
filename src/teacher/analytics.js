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

// Ders içi puan: arayüzde YALNIZ + / − (etiket 'Artı' / 'Eksi', PuanPenceresi). Aşağıdaki kategoriler artık verilmez;
// eski kayıtları adlandırmak için duruyor. Artılar öğrencinin yıldızına eklenir; eksiler yalnız öğretmende kalır.
export const POINT_PLUS = [
  { tag: 'Katılım', e: '✋' },
  { tag: 'Hazırlıklı', e: '🎒' },
  { tag: 'Yardımlaşma', e: '🤝' },
];
export const POINT_MINUS = [
  { tag: 'Hazırlıksız', e: '📕' },
  { tag: 'Kurala uymama', e: '⚠️' },
];
export const POINT_EMOJI = { ...Object.fromEntries([...POINT_PLUS, ...POINT_MINUS].map((x) => [x.tag, x.e])), 'Artı': '➕', 'Eksi': '➖' };
// Eski etiketler (önceki sürümün 4 kategorisi ve daha eskileri) işaretine göre yeni kategoriye düşer.
const ESKI_ARTI = { 'Doğru cevap': 'Katılım', 'Ödev': 'Hazırlıklı', 'Sosyal ve Saygı': 'Yardımlaşma', 'Dikkat': 'Katılım' };
const ESKI_EKSI = { 'Katılım': 'Kurala uymama', 'Hazırlıklı': 'Hazırlıksız', 'Ödev': 'Hazırlıksız', 'Ödev yok': 'Hazırlıksız', 'Sosyal ve Saygı': 'Kurala uymama', 'Dikkat': 'Kurala uymama', 'Yardımlaşma': 'Kurala uymama' };
export function pointTag(tag, d = 1) {
  const t = String(tag || '').trim();
  if (t === 'Artı' || t === 'Eksi') return t;
  const arti = POINT_PLUS.some((x) => x.tag === t);
  const eksi = POINT_MINUS.some((x) => x.tag === t);
  if (d >= 0 ? arti : eksi) return t;
  if (d >= 0) return ESKI_ARTI[t] || 'Katılım';
  return ESKI_EKSI[t] || 'Kurala uymama';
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

export { ALL_SENTENCES };
