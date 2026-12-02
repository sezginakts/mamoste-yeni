// MEB planlarındaki yazım kusurlarını düzeltir: icerik/plan/*.json (yerinde). tools/meb-plan.mjs --yaz'dan SONRA çalıştır,
// sonra node tools/icerik/uret.mjs → tahta-site yayını.
// Neden: kodu boşluklu/noktasız yazılan çıktı ("MÜZ. 5.1.6.", "SB 7.1.1.", "TT. 8. Ç. 1. 3.", "TT7.5.1.") uygulamada
// kod olarak tanınmıyor; aynı haftadaki bir önceki çıktıya yapışıp iki çıktı tek satır görünüyordu, kod da ayrılmıyordu.
//   node tools/plan-duzelt.mjs        → düzeltir, ne değiştiğini yazar
//   node tools/plan-duzelt.mjs --dene → yalnız yazar, dosyaya dokunmaz
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIR = path.join(KOK, 'icerik/plan');
const DENE = process.argv.includes('--dene');

// Satır başındaki kod: ön ek (2–4 harf, İngilizce hariç) + bölümler; boşluk ve eksik nokta temizlenir.
// "MÜZ. 5.1.6." → "MÜZ.5.1.6." · "SB 7.1.1." → "SB.7.1.1." · "TT. 8. Ç. 1. 3." → "TT.8.Ç.1.3." · "TT7.5.1." → "TT.7.5.1."
const ONEK = String.raw`(?!ENG|E\d)([A-ZÇĞİÖŞÜ][A-ZÇĞİÖŞÜa-zçğıöşü]{1,3})`;
// Son noktası olmayan kod da ("BTY.5.2.1 Görsel") tanınır; kodun bölümleri rakam ya da tek büyük harftir (ardından küçük
// harf gelmez: "Paraların" bölüm sayılmaz).
// Bölümler arasında boşluk yalnız "TT. 8. D. 1. 1." gibi baştan boşluklu yazılmış kodda kabul edilir; yoksa
// "GS.1.6.1. 23 Nisan…" metnin başındaki sayı koda katılırdı.
const SEG = String.raw`(?:\d{1,2}|[A-ZÇĞİÖŞÜ](?![a-zçğıöşü]))`;
const KOD_RE = new RegExp(
  String.raw`(^|\n)${ONEK}(?:\.[ \t]+(\d{1,2}(?:[ \t]*\.[ \t]*${SEG})+)|[ \t]?\.?(\d{1,2}(?:\.${SEG})+))\.?[ \t]+(?=\S)`,
  'g'
);
function kodDuzelt(metin) {
  return metin.replace(KOD_RE, (tam, bas, onek, g1, g2) => `${bas}${onek}.${(g1 || g2).replace(/\s+/g, '')}. `);
}
// İngilizce: "ENG5.7.R 3." → "ENG5.7.R3."
// (satır ortasında da olabilir: "…very quickly. ENG5.7.R 3. Students…")
// Lise İngilizce 10: satır tırnakla başlıyor ve kod metne bitişik ("\"ENG.10.3.L1.Students can…\"").
const ingDuzelt = (m) =>
  m
    .replace(/(^|\s)(ENG\.?\d{1,2}\.\d+\.[A-Z]{1,3})[ \t]+(\d+\.)/g, '$1$2$3')
    .replace(/(^|\n)[ \t]*["“]+[ \t]*(?=ENG)/g, '$1')
    .replace(/(ENG\.?\d{1,2}\.\d+\.[A-Z]{1,3}\d*\.)(?=[A-Z][a-z])/g, '$1 ')
    .replace(/(ENG[^\n]*?)["”]+[ \t]*(?=\n|$)/g, '$1');
// Lise Edebiyat 12 (eski program): "OKUMA (METNİ ANLAMA VE ÇÖZÜMLEME) KAZANIMLARI" başlık satırı çıktı sanılıyordu;
// "A.1. 7." → "A.1.7.".
const edebiyatDuzelt = (m) =>
  m
    .split('\n')
    .filter((l) => !/^[A-ZÇĞİÖŞÜ ()\/,-]+KAZANIMLARI\s*$/.test(l.trim()))
    .join('\n')
    .replace(/(^|\n)([A-Z])\.(\d)\.\s+(\d+)\./g, '$1$2.$3.$4.');

const CHORES = [
  'Listening',
  'E8.8.L1. Students will be able to identify the main points of a short talk describing the responsibilities of people.',
  'E8.8.L2. Students will be able to understand obligations, likes and dislikes in various oral texts.',
  'E8.8.L3. Students will be able to follow topic change during factual short talks.',
  'Spoken Interaction',
  'E8.8.SI1. Students will be able to interact during simple routine tasks requiring a direct exchange of information.',
  'E8.8.SI2. Students will be able to talk about responsibilities.',
  'Spoken Production',
  'E8.8.SP1. Students will be able to express their obligations, likes and dislikes in simple terms.',
  'Reading',
  'E8.8.R1. Students will be able to understand various short and simple texts about responsibilities.',
  'Writing',
  'E8.8.W1. Students will be able to write short and simple poems/stories about their feelings and responsibilities.',
].join('\n');

const okulTemelli = (haftalar, etiket) => (w) => {
  if (haftalar.includes(w.week) && !String(w.outcomes || '').trim() && !w.unit && !w.content) w.content = etiket;
};

// Dosyaya özel, kaynağı belli düzeltmeler (MEB dosyasındaki hata).
const OZEL = [
  // 2. sınıf planında iki hafta 1. sınıfın kodu yazılmış; metin 24–25. haftadaki MÜZ.2.2.3 ile aynı.
  ['sinif.json', 'muzik/2', (w) => (w.outcomes = w.outcomes.replace(/^MÜZ\.1\.2\.3\./, 'MÜZ.2.2.3.'))],
  // 4. sınıf Beden: "4.6.1." ön eksiz (aynı planın öbür çıktıları "BEO.4.x.x.").
  ['sinif.json', 'beden/4', (w) => (w.outcomes = w.outcomes.replace(/(^|\n)4\.6\.1\./g, '$1BEO.4.6.1.'))],
  // 8. sınıf İngilizce "8 Chores" (26–28. hafta): MEB 2026-27 çerçeve planında çıktı hücresi BOŞ. Metin MEB İngilizce
  // Dersi Öğretim Programı (2018, 2–8. sınıflar) 8. sınıf 8. ünite tablosundan, kelimesi kelimesine (E8.8.W1 Bingöl İl
  // MEM 8. sınıf kazanım dokümanıyla doğrulandı). 2026-12-02.
  [
    'ingilizce.json',
    '8',
    (w) => {
      if (w.unit && /chores/i.test(w.unit) && !String(w.outcomes || '').trim()) w.outcomes = CHORES;
    },
  ],
  // MEB'in "Okul temelli planlama" haftaları: etiket ders saati sütununda olduğu için okuyucu düşürüyor, hafta tamamen
  // boş görünüyordu. Etiket geri yazılır (MEB 2026-27 dosyalarından: İngilizce 5–6 → 9, 27; Müzik 1–2, 5–6 → 17, 18, 36, 37).
  // (meb-plan.mjs artık bu etiketi kendisi taşıyor; bunlar elde ZIP'i olmadan üretilmiş eski dosyalar için.)
  ...['5', '6'].map((g) => ['ingilizce.json', g, okulTemelli([9, 27], 'SCHOOL-BASED PLANNING')]),
  ...['2', '3'].map((g) => ['ingilizce.json', g, okulTemelli([8, 33], 'SCHOOL-BASED PLANNING')]),
  ['beden.json', '6', okulTemelli([32], 'OKUL TEMELLİ PLANLAMA*')],
  ...['5', '6'].map((g) => ['muzik.json', g, okulTemelli([17, 18, 36, 37], 'OKUL TEMELLİ PLANLAMA*')]),
  ...['1', '2'].map((g) => ['sinif.json', `muzik/${g}`, okulTemelli([17, 18, 36, 37], 'OKUL TEMELLİ PLANLAMA*')]),
  // 4. sınıf Sosyal: çıktının önünde tek başına "." satırı.
  ['sinif.json', 'sosyal/4', (w) => (w.outcomes = w.outcomes.replace(/^\s*\.\s*\n/, ''))],
];

let toplam = 0;
for (const f of fs.readdirSync(DIR).filter((x) => x.endsWith('.json'))) {
  const yol = path.join(DIR, f);
  const veri = JSON.parse(fs.readFileSync(yol, 'utf8'));
  let degisti = 0;
  const gez = (o, ad) => {
    for (const k of Object.keys(o)) {
      if (Array.isArray(o[k])) {
        const plan = ad ? `${ad}/${k}` : k;
        for (const w of o[k]) {
          if (!w || w.holiday) continue;
          if (typeof w.outcomes !== 'string') w.outcomes = ''; // boş hafta da OZEL düzeltmeye girer (Chores)
          const once = w.outcomes;
          const onceIcerik = w.content;
          w.outcomes = ingDuzelt(kodDuzelt(w.outcomes));
          if (f === 'edebiyat.json') w.outcomes = edebiyatDuzelt(w.outcomes);
          for (const [dosya, p, fn] of OZEL) if (dosya === f && p === plan) fn(w);
          if (w.outcomes !== once || w.content !== onceIcerik) {
            degisti++;
            console.log(`${f} ${plan} h${w.week}: ${once.split('\n')[0].slice(0, 50)}  →  ${w.outcomes.split('\n')[0].slice(0, 50)}`);
          }
        }
      } else if (o[k] && typeof o[k] === 'object') gez(o[k], ad ? `${ad}/${k}` : k);
    }
  };
  gez(veri, '');
  if (degisti && !DENE) fs.writeFileSync(yol, JSON.stringify(veri));
  toplam += degisti;
}
console.log(`\n${toplam} hafta düzeltildi${DENE ? ' (deneme, yazılmadı)' : ''}.`);
