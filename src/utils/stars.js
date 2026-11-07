// Öğrencinin yıldızları (⭐). Asıl hesap sunucuda (student_stars): cevaplanan soru 1, doğru +1, biten ödev 5,
// görev puanı / 20, öğretmenin ARTI puanları. Sunucu yanıtı yoksa (internet yok / sunucu güncel değil) cihazdaki
// ödevlerden aynı kuralla tahmin edilir (öğretmen puanı hariç).

// Bu haftanın başı (pazartesi 00:00).
export function weekStart(now = new Date()) {
  const fark = (now.getDay() + 6) % 7;
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() - fark).getTime();
}

function hwStars(h) {
  const res = (h.result && h.result.res) || (h.progress && h.progress.res) || {};
  const v = Object.values(res);
  const score = h.fb && h.fb.score != null ? Math.floor(h.fb.score / 20) : 0;
  return v.length + v.filter((x) => x === 1).length + (h.result ? 5 : 0) + score;
}
function hwAt(h) {
  return Math.max((h.result && h.result.at) || 0, (h.progress && h.progress.at) || 0);
}

export function localStars(homeworks, now = new Date()) {
  const ws = weekStart(now);
  let total = 0;
  let week = 0;
  Object.values(homeworks || {}).forEach((h) => {
    const s = hwStars(h);
    total += s;
    if (hwAt(h) >= ws) week += s;
  });
  return { total, week };
}

// Ekranda gösterilecek özet: sunucu satırları varsa onlar, yoksa yerel tahmin.
//   { total, week, plus: { etiket: n }, rows, fromServer }
export function starSummary(state) {
  const rows = (state.stars && state.stars.rows) || null;
  if (rows && rows.length) {
    const plus = {};
    let total = 0;
    let week = 0;
    rows.forEach((r) => {
      total += r.total || 0;
      week += r.week || 0;
      Object.entries(r.plus || {}).forEach(([k, n]) => (plus[k] = (plus[k] || 0) + n));
    });
    // Sunucu biraz eskiyse cihazdaki yeni emek düşük görünmesin.
    const loc = localStars(state.homeworks);
    return { total: Math.max(total, loc.total), week: Math.max(week, loc.week), plus, rows, fromServer: true };
  }
  const loc = localStars(state.homeworks);
  return { ...loc, plus: {}, rows: [], fromServer: false };
}
