// Çeldirici düzeltmesi: { "dosya.json": { no: [doğru şık, çeldirici, çeldirici, çeldirici] } } → şıkları yeniden yazar.
// Doğru şık ilk sırada verilir; konum ardından sik-dengele.mjs ile dengelenir. İstenirse kök de değişir: { no: { stem, opts } }.
// Kullanım: node soru-atolyesi/celdirici-duzelt.mjs duzeltme.json
import fs from 'node:fs';
const plan = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
for (const [dosya, degisim] of Object.entries(plan)) {
  const yol = `soru-atolyesi/sorular/${dosya}`;
  const L = JSON.parse(fs.readFileSync(yol, 'utf8'));
  let n = 0;
  for (const [no, d] of Object.entries(degisim)) {
    const q = L.find((x) => x.no === +no);
    if (!q) throw new Error(`${dosya} ${no} yok`);
    const opts = Array.isArray(d) ? d : d.opts;
    if (!Array.isArray(d)) Object.assign(q, Object.fromEntries(Object.entries(d).filter(([k]) => k !== 'opts')));
    if (opts) {
      q.opts = [...opts];
      q.a = 0;
    }
    n++;
  }
  fs.writeFileSync(yol, JSON.stringify(L, null, 1) + '\n');
  console.log(dosya, n, 'soru değişti');
}
