// MEB ilkokul çerçeve yıllık planları (tymm.meb.gov.tr → Taslak Çerçeve Planları → Temel Eğitim, ZIP içinde xlsx/xls)
// → icerik/plan/sinif.json (yayın sitesine tools/icerik/uret.mjs koyar) = { altDers: { düzey: weeks } } (sınıf öğretmeni, 1–4. sınıf).
// Kullanım: ZIP'leri bir klasöre indir, sonra:  node tools/ilkokul-plan.mjs <zip klasörü>
// ZIP adı → alt ders: ilkokul-turkce · ilkokul-matematik · hayat-bilgisi · gorsel-sanatlar · muzik-dersi · beden-egitimi · fen-bilimleri · sosyal-bilgiler · insan-haklari · (xlsx) …dkab4.xlsx
// Her sayfa (sınıf düzeyi) uygulamanın kendi parseYearPlan'ıyla okunur; 1–4 dışındaki düzeyler alınmaz.
// Temizlik: kodla metin bitişikse ayrılır ("T.4.2.2.Hazırlıksız"), tek başına satırdaki kod alttaki satırla birleşir.
import fs from 'fs';
import os from 'os';
import path from 'path';
import { createRequire } from 'module';
import { fileURLToPath, pathToFileURL } from 'url';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(path.join(KOK, 'package.json'));
const XLSX = require('xlsx');
const PizZip = require('pizzip');
const klasor = process.argv[2];
if (!klasor) {
  console.error('kullanım: node tools/ilkokul-plan.mjs <zip klasörü>');
  process.exit(1);
}

// yearPlan.js'i node'da kullan (uzantısız import düzeltilir)
const gecici = fs.mkdtempSync(path.join(os.tmpdir(), 'ilkokul-plan-'));
fs.writeFileSync(path.join(gecici, 'helpers.mjs'), fs.readFileSync(path.join(KOK, 'src/utils/helpers.js'), 'utf8'));
fs.writeFileSync(path.join(gecici, 'yearPlan.mjs'), fs.readFileSync(path.join(KOK, 'src/teacher/yearPlan.js'), 'utf8').replace("from '../utils/helpers'", "from './helpers.mjs'"));
const { parseYearPlan, guessGrade } = await import(pathToFileURL(path.join(gecici, 'yearPlan.mjs')).href);

const trTarih = (d) => {
  const x = new Date(d.getTime() + 12 * 3600e3);
  return `${String(x.getUTCDate()).padStart(2, '0')}.${String(x.getUTCMonth() + 1).padStart(2, '0')}.${x.getUTCFullYear()}`;
};
function dikeyBirlesik(ws) {
  (ws['!merges'] || []).forEach(({ s, e }) => {
    if (e.r === s.r) return;
    for (let c = s.c; c <= e.c; c++) {
      const top = ws[XLSX.utils.encode_cell({ r: s.r, c })];
      if (!top) continue;
      for (let r = s.r + 1; r <= e.r; r++) ws[XLSX.utils.encode_cell({ r, c })] = { ...top };
    }
  });
}
const KOD = String.raw`[A-ZÇĞİÖŞÜ][A-Za-zÇĞİÖŞÜçğıöşü]{0,3}\.?(?:[A-ZÇĞİÖŞÜ]\.)?\d{1,2}(?:\.(?:\d+|[A-ZÇĞİÖŞÜ]{1,3}\d*)){1,4}\.?`; // planUi.js ile aynı
const BITISIK = new RegExp(String.raw`^(${KOD})(?=[A-Za-zÇĞİÖŞÜçğıöşü])`);
const YALNIZ = new RegExp(String.raw`^${KOD}$`);
function temizle(t) {
  const ls = String(t || '').split('\n').map((l) => l.trim().replace(BITISIK, '$1 ')).filter(Boolean);
  const out = [];
  for (let i = 0; i < ls.length; i++) {
    if (YALNIZ.test(ls[i]) && i + 1 < ls.length && !YALNIZ.test(ls[i + 1])) {
      out.push(`${ls[i]} ${ls[i + 1]}`);
      i++;
    } else out.push(ls[i]);
  }
  return out.join('\n');
}

const DERSLER = { turkce: 'ilkokul-turkce', matematik: 'ilkokul-matematik', hayat: 'hayat-bilgisi', gorsel: 'gorsel-sanatlar', muzik: 'muzik-dersi', beden: 'beden-egitimi', fen: 'fen-bilimleri', sosyal: 'sosyal-bilgiler', ihvd: 'insan-haklari',
  // DKAB 4 tymm'de yok: dogm.meb.gov.tr/Programlar/CerceveYillikPlan/DKAB/<yıl>dkab4.xlsx (ZIP değil, doğrudan xlsx)
  din: 'dkab4' };
const sonuc = {};
for (const [ders, onek] of Object.entries(DERSLER)) {
  const dosya = fs.readdirSync(klasor).find((f) => (f.startsWith(onek) && f.endsWith('.zip')) || (f.includes(onek) && /\.xlsx?$/i.test(f)));
  if (!dosya) {
    console.warn('YOK:', onek);
    continue;
  }
  let bytes = fs.readFileSync(path.join(klasor, dosya));
  if (dosya.endsWith('.zip')) {
    const z = new PizZip(bytes);
    bytes = z.file(Object.keys(z.files).find((n) => /\.xlsx?$/i.test(n))).asUint8Array();
  }
  const wb = XLSX.read(bytes, { type: 'array', codepage: 65001, raw: false, cellDates: true });
  sonuc[ders] = {};
  for (const ad of wb.SheetNames) {
    const ws = wb.Sheets[ad];
    Object.keys(ws).forEach((a) => {
      const c = ws[a];
      if (a[0] !== '!' && c && c.t === 'd' && c.v instanceof Date) c.w = trTarih(c.v);
    });
    dikeyBirlesik(ws);
    const rows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '', blankrows: false, raw: false }).map((r) => r.map(String));
    const res = parseYearPlan(rows);
    const g = guessGrade(ad) || res.grade;
    if (!g || g > 4 || !res.weeks || !res.weeks.length) continue;
    sonuc[ders][g] = res.weeks.map((w) => ({ ...w, outcomes: temizle(w.outcomes) }));
    console.log(ders.padEnd(10), `${g}. sınıf`, res.weeks.length, 'hafta');
  }
}
const cikti = path.join(KOK, 'icerik/plan/sinif.json');
fs.writeFileSync(cikti, JSON.stringify(sonuc));
console.log('yazıldı:', cikti, `${(fs.statSync(cikti).size / 1024).toFixed(0)} KB`);
