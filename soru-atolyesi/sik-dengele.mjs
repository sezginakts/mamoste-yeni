// Doğru şıkkın yerini dengeler (A/B/C/D eşit, aynı harf art arda en çok 2). Öncüllü sorulara dokunmaz.
// Şıkların hepsi tek kelimelik ad ise (İngilizce kişi adları) LGS'deki gibi alfabetik sıralanır.
// Kullanım: node soru-atolyesi/sik-dengele.mjs dosya.json [dosya2.json …]
import fs from 'node:fs';
const ONCUL = /^(yalnız [ıiv]+|([ıiv]+, )*[ıiv]+ ve [ıiv]+)$/i;
const karistir = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
for (const f of process.argv.slice(2)) {
  const list = JSON.parse(fs.readFileSync(f, 'utf8'));
  const say = [0, 0, 0, 0];
  let son = [];
  for (const it of list) {
    const onc = it.opts.every((o) => ONCUL.test(o.toLocaleLowerCase('tr').trim()));
    const cevap = it.opts[it.a];
    if (onc) { say[it.a]++; son = [...son, it.a].slice(-2); continue; }
    if (it.opts.every((o) => /^[A-ZÇĞİÖŞÜ][a-zçğıöşü]{1,11}$/.test(o.trim()))) {
      it.opts = [...it.opts].sort((x, y) => x.localeCompare(y, 'tr'));
      it.a = it.opts.indexOf(cevap);
    } else {
      // En az kullanılan harf(ler)den, art arda üçüncüyü yapmayanı seç.
      const aday = [0, 1, 2, 3].filter((k) => !(son.length === 2 && son[0] === k && son[1] === k));
      const enAz = Math.min(...aday.map((k) => say[k]));
      const hedef = karistir(aday.filter((k) => say[k] === enAz))[0];
      const diger = karistir(it.opts.filter((_, i) => i !== it.a));
      diger.splice(hedef, 0, cevap);
      it.opts = diger;
      it.a = hedef;
    }
    say[it.a]++;
    son = [...son, it.a].slice(-2);
  }
  fs.writeFileSync(f, JSON.stringify(list, null, 1) + '\n');
  console.log(f.split('/').slice(-2).join('/'), 'A/B/C/D =', say.join('/'));
}
