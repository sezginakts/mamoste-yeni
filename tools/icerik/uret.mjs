// Uygulamaya gömülmeyen içeriği yayın sitesine hazırlar: icerik/ → tahta-site/icerik/v1/ (+ surum.json).
//   plan/<branş>.json  MEB çerçeve yıllık planları (sinif.json'a İngilizce 2–4 katılır: alt 'ingilizce')
//   ses/<havuz>.json   İngilizce oyunların doğal sesleri (tools/etkinlik/sesler.mjs üretir)
//   okul/<il>.json     il → ilçe → okul listesi (tools/okul-listesi.mjs üretir)
//   surum.json         { yol: özet } — uygulama yalnız özeti değişen dosyayı yeniden indirir (src/utils/icerik.js)
// Kullanım: node tools/icerik/uret.mjs  →  tahta-site'yi yayınla (cd tahta-site && git add -A && git commit && git push).
// YAYIN KURALI: v1 klasöründe dosya biçimi değişirse eski uygulamalar bozulur — biçim değişecekse v2 klasörü aç.
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const KAYNAK = path.join(ROOT, 'icerik');
const OUT = path.join(ROOT, 'tahta-site', 'icerik', 'v1');
const ozet = (metin) => crypto.createHash('sha1').update(metin).digest('hex').slice(0, 10);

const dosyalar = {}; // yol → metin
const oku = (p) => fs.readFileSync(p, 'utf8');
for (const klasor of ['plan', 'ses', 'okul']) {
  const d = path.join(KAYNAK, klasor);
  if (!fs.existsSync(d)) continue;
  for (const f of fs.readdirSync(d).filter((x) => x.endsWith('.json')).sort()) {
    const metin = JSON.stringify(JSON.parse(oku(path.join(d, f)))); // geçerli JSON + tek satır
    dosyalar[`${klasor}/${f}`] = metin;
  }
}

// Sınıf öğretmeni: İngilizce 2–4 (ilkokul İngilizcesi) ingilizce planından alt ders olarak katılır.
if (dosyalar['plan/sinif.json'] && dosyalar['plan/ingilizce.json']) {
  const sinif = JSON.parse(dosyalar['plan/sinif.json']);
  const ing = JSON.parse(dosyalar['plan/ingilizce.json']);
  const ilk = {};
  for (const g of ['2', '3', '4']) if (ing[g]) ilk[g] = ing[g];
  if (Object.keys(ilk).length) sinif.ingilizce = ilk;
  dosyalar['plan/sinif.json'] = JSON.stringify(sinif);
}

// Yaz: yalnız değişenler; kaynağı silinmiş eski dosyalar da silinir.
fs.mkdirSync(OUT, { recursive: true });
const surum = {};
let yazilan = 0;
let toplam = 0;
for (const [yol, metin] of Object.entries(dosyalar)) {
  surum[yol] = ozet(metin);
  toplam += Buffer.byteLength(metin);
  const hedef = path.join(OUT, yol);
  fs.mkdirSync(path.dirname(hedef), { recursive: true });
  if (fs.existsSync(hedef) && oku(hedef) === metin) continue;
  fs.writeFileSync(hedef, metin);
  yazilan++;
}
for (const klasor of ['plan', 'ses', 'okul']) {
  const d = path.join(OUT, klasor);
  if (!fs.existsSync(d)) continue;
  for (const f of fs.readdirSync(d)) if (!dosyalar[`${klasor}/${f}`]) fs.rmSync(path.join(d, f));
}
fs.writeFileSync(path.join(OUT, 'surum.json'), JSON.stringify(surum));
const say = (k) => Object.keys(dosyalar).filter((y) => y.startsWith(k)).length;
console.log(`tahta-site/icerik/v1/: ${say('plan/')} plan · ${say('ses/')} ses · ${say('okul/')} il — ${(toplam / 1048576).toFixed(1)} MB (${yazilan} dosya yenilendi)`);
