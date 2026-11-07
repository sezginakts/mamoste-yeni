// sorular/<ders>/8-*.json → havuz/8.json (kalıcı kimlik: <ders>-<dosya>-<no>). 8-deneme1 (ilk deneme taslağı) dahil edilmez.
// Kullanım: node soru-atolyesi/havuz-olustur.mjs
import fs from 'node:fs';
const kok = 'soru-atolyesi/sorular';
const havuz = [];
for (const ders of fs.readdirSync(kok)) {
  for (const f of fs.readdirSync(`${kok}/${ders}`).filter((x) => /^8-.*\.json$/.test(x) && x !== '8-deneme1.json').sort()) {
    const ad = f.replace(/^8-|\.json$/g, '');
    const kimlik = (no) => `${ders}-8-${ad}-${String(no).padStart(2, '0')}`;
    JSON.parse(fs.readFileSync(`${kok}/${ders}/${f}`, 'utf8')).forEach((q) =>
      havuz.push({
        id: kimlik(q.no), ders, sinif: 8, unite: q.unite ?? null, cikti: q.cikti ?? null,
        zorluk: q.zorluk || 2, amac: q.amac || 'deneme', tur: q.tur, olumsuz: !!q.olumsuz, metin: q.stem, soru: q.q,
        siklar: q.opts, cevap: q.a, kaynak: 'claude-2026-11-07', durum: 'ogretmen-onayi-bekliyor',
        // catisir: aynı testte birlikte çıkmaması gereken sorular (biri öbürünün cevabını veriyor). Dosyada `no`, havuzda kimlik.
        catisir: (q.catisir || []).map(kimlik),
      }));
  }
}
// Çakışma iki yönlüdür: A, B'yle çakışıyorsa B de A'yla çakışır.
const byId = Object.fromEntries(havuz.map((q) => [q.id, q]));
for (const q of havuz) for (const id of q.catisir) {
  if (!byId[id]) throw new Error(`${q.id}: çakışan soru yok: ${id}`);
  if (!byId[id].catisir.includes(q.id)) byId[id].catisir.push(q.id);
}
havuz.forEach((q) => q.catisir.sort());
fs.writeFileSync('soru-atolyesi/havuz/8.json', JSON.stringify(havuz, null, 1) + '\n');
const say = {};
havuz.forEach((q) => (say[`${q.ders}/${q.amac}`] = (say[`${q.ders}/${q.amac}`] || 0) + 1));
console.log(havuz.length, 'soru', JSON.stringify(say));
