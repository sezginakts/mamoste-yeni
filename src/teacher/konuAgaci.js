// Konu ağacı: yıllık plandan Ünite → Öğrenme çıktısı (saf JS, node da kullanabilir).
// Sorular öğrenme çıktısı koduyla (İTA.8.3.6, M.8.2.3.1 …) etiketlidir; kodu olmayan derslerde (Din, İngilizce)
// ünite numarasıyla eşleşir (anahtar 'u:3').

// Öğrenme çıktısı kodu: İTA.8.3.6 · M.8.1.2.2 · F.8.2.1.3 · T.8.3.14
const KOD = /([A-ZÇĞİÖŞÜ]{1,4}\.\d{1,2}(?:\.\d+){1,3})\.?(?=\s|$)/g;
const ATLA = /TATİL|TATIL|BAYRAM|SOSYAL ETKİNLİK|ATATÜRK'Ü ANMA|BREAK|HOLIDAY|FEN MÜHENDİSLİK/i;

// Bir metindeki öğrenme çıktıları: [{ kod, ad }] (ad: kodun ardından gelen metin, bir sonraki koda kadar).
export function ciktilarOf(text) {
  const t = String(text || '').replace(/\s+/g, ' ');
  const out = [];
  const ms = [...t.matchAll(KOD)];
  ms.forEach((m, i) => {
    const bas = m.index + m[0].length;
    const son = i + 1 < ms.length ? ms[i + 1].index : t.length;
    const ad = t.slice(bas, son).trim().replace(/^[.\s]+/, '');
    if (!out.some((x) => x.kod === m[1])) out.push({ kod: m[1], ad });
  });
  return out;
}

// Ünite adından numara: "1. ÜNİTE: …", "2.ÜNİTE: …", "3 In The Kitchen", "M.8.2. CEBİR".
export function uniteNo(unit) {
  const s = String(unit || '').trim();
  let m = s.match(/^[A-ZÇĞİÖŞÜ]{1,4}\.\d{1,2}\.(\d{1,2})\./);
  if (m) return +m[1];
  m = s.match(/^(\d{1,2})\s*[.)\s]/);
  return m ? +m[1] : null;
}

const temizAd = (unit) =>
  String(unit || '')
    .replace(/\s+/g, ' ')
    .replace(/^\d{1,2}\s*\.?\s*(ÜNİTE|ÜNITE)\s*:?\s*/i, '')
    .replace(/^[A-ZÇĞİÖŞÜ]{1,4}\.\d{1,2}\.\d{1,2}\.\s*/, '')
    .replace(/^\d{1,2}\s*[.)]\s*|^\d{1,2}\s+/, '')
    .trim();

// weeks: yıllık plan haftaları ({ unit, outcomes }). Döner: [{ key, no, ad, ciktilar: [{ kod, ad }] }]
export function konuAgaci(weeks) {
  const units = [];
  const byKey = {};
  (weeks || []).forEach((w) => {
    if (!w || w.holiday) return;
    const u = String(w.unit || '').replace(/\s+/g, ' ').trim();
    if (!u || ATLA.test(u)) return;
    // Bazı haftalarda iki ünite birlikte yazılı ("4.ÜNİTE … 5.ÜNİTE …"): ilk ünite adı esas alınır.
    const ilk = u.split(/\s(?=\d{1,2}\s*\.?\s*ÜNİTE)|\s(?=[A-ZÇĞİÖŞÜ]{1,4}\.\d\.\d\.\s)/)[0];
    const ad = temizAd(ilk) || ilk;
    const key = ad.toLocaleLowerCase('tr');
    if (!byKey[key]) {
      byKey[key] = { key, no: uniteNo(ilk), ad, ciktilar: [] };
      units.push(byKey[key]);
    }
    ciktilarOf(w.outcomes).forEach((c) => {
      if (!byKey[key].ciktilar.some((x) => x.kod === c.kod)) byKey[key].ciktilar.push(c);
    });
  });
  units.forEach((u, i) => {
    if (u.no == null) u.no = i + 1;
  });
  return units;
}

// Soru bu düğüme mi ait? (kod ya da ünite anahtarı 'u:3')
export const soruAnahtari = (q) => (q.cikti ? q.cikti : q.unite != null ? `u:${q.unite}` : null);
export const uniteAnahtari = (no) => `u:${no}`;
