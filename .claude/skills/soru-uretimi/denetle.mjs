// Soru ipucu denetleyicisi — kurallar SKILL.md'de.
// Kullanım: node .claude/skills/soru-uretimi/denetle.mjs soru-atolyesi/sorular/<ders>/<dosya>.json
// Biçim: [{ no, tur: "normal"|"oncul", olumsuz?, stem, q, opts:[4], a:0-3 }]
import fs from 'node:fs';

const items = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const tr = (s) => s.toLocaleLowerCase('tr');
const kelimeler = (s) => tr(s).replace(/[^a-zçğıöşüâîû\s]/g, ' ').split(/\s+/).filter(Boolean);
// İngilizce sorularda İngilizce kesin ifadeler aranır ("her" = onun; Türkçe "her" sanılmasın).
const INGILIZCE = items[0] && items[0].ders === 'ingilizce';
const MUTLAK = new Set(INGILIZCE
  ? ['only', 'always', 'never', 'all', 'none', 'every', 'everyone', 'nothing', 'definitely']
  : ['yalnız', 'yalnızca', 'sadece', 'asla', 'hiçbir', 'hiç', 'kesinlikle', 'tamamen', 'tamamını',
    'tamamı', 'bütünüyle', 'daima', 'mutlaka', 'tüm', 'bütün', 'her', 'hepsi', 'hiçbiri', 'tümüyle']);
const DUR = new Set(['için', 'olarak', 'olan', 'göre', 'aşağıdakilerden', 'hangisi', 'hangisidir', 'söylenebilir',
  'bilgilere', 'bilgiler', 'yukarıdaki', 'tablodaki', 'tabloya', 'hangileri', 'hangilerine', 'yargılarından']);
const OLUMSUZ = /(ulaşılamaz|söylenemez|değildir|gösterilemez|çıkarılamaz|olamaz|yer almaz|değinilmemiştir|biri değil)/;
const ONCUL = /^(yalnız [ıiv]+|([ıiv]+, )*[ıiv]+ ve [ıiv]+)$/;
const kok = (w) => w.slice(0, 5);
const koklar = (s) => new Set(kelimeler(s).filter((w) => w.length >= 4 && !DUR.has(w)).map(kok));
const mutlaklar = (s) => kelimeler(s).filter((w) => MUTLAK.has(w));

const harf = 'ABCD';
const konum = { A: 0, B: 0, C: 0, D: 0 };
let enUzun = 0, normal = 0, oncul = 0, olumsuz = 0, sorunlu = 0, ucluOncul = 0, hepsiVar = 0;
const satirlar = [];

for (const it of items) {
  const uyari = [];
  if (!Array.isArray(it.opts) || it.opts.length !== 4) uyari.push('dört şık yok');
  const cevap = it.opts[it.a];
  const celdir = it.opts.filter((_, i) => i !== it.a);
  konum[harf[it.a]]++;
  const onc = it.opts.every((o) => ONCUL.test(tr(o.trim())));
  if (onc) oncul++; else normal++;
  if (it.olumsuz || OLUMSUZ.test(tr(it.q))) olumsuz++;

  let oran = '—';
  // Kısa şıklar (sayı, ad, tek kavram) LGS'de de doğal olarak farklı uzunluktadır: uzunluk/iç içe denetimi yapılmaz.
  const kisa = it.opts.every((o) => o.length <= 18);
  if (!onc && kisa) {
    const sayisal = it.opts.every((o) => /^[\d\s.,·√\-–+/()x^²³=<>≤≥%]+$/.test(o));
    if (!sayisal) for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++)
      if (tr(it.opts[i]) === tr(it.opts[j])) uyari.push(`şık ${harf[i]} ile ${harf[j]} aynı`);
    if (new Set(it.opts.map((o) => tr(o.trim()))).size < 4 && sayisal) uyari.push('aynı şık var');
    // Kısa şıkta doğru cevap kökte aynen geçiyorsa soru cevabı söylüyor demektir.
    const kokMetin = tr(it.stem + ' ' + it.q);
    const gecer = (o) => o.length >= 4 && kokMetin.includes(tr(o).slice(0, Math.max(4, o.length - 3)));
    if (!sayisal && gecer(cevap) && !celdir.some(gecer)) uyari.push('doğru şık kökte geçiyor (cevap soruda yazılı)');
  } else if (!onc) {
    const ort = celdir.reduce((t, o) => t + o.length, 0) / celdir.length;
    const r = cevap.length / ort;
    oran = r.toFixed(2);
    if (it.opts.every((o, i) => i === it.a || o.length < cevap.length)) enUzun++;
    if (r > 1.2 || r < 0.8) uyari.push(`cevap uzunluğu dengesiz (${oran})`);

    const mc = mutlaklar(cevap).length;
    const md = celdir.map((o) => mutlaklar(o).length);
    if (mc || md.some(Boolean)) uyari.push(`şıkta kesin ifade: cevap ${mc}, çeldiriciler ${md.join('/')}`);

    const kokK = koklar(it.stem + ' ' + it.q);
    const dK = new Set(celdir.flatMap((o) => [...koklar(o)]));
    const ort2 = [...koklar(cevap)].filter((k) => kokK.has(k) && !dK.has(k));
    // Her çeldirici de metinle örtüşüyorsa (bilgi bulma soruları: şıklar metnin farklı yerlerinden) ipucu sayılmaz.
    const hepsiMetinden = celdir.every((o) => [...koklar(o)].some((k) => kokK.has(k)));
    if (ort2.length && !hepsiMetinden) uyari.push(`kökle yalnız cevapta örtüşen: ${ort2.join(', ')}`);

    for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) {
      const a = tr(it.opts[i]), b = tr(it.opts[j]);
      if (a.includes(b) || b.includes(a)) uyari.push(`şık ${harf[i]} ile ${harf[j]} iç içe`);
    }
  } else {
    if (/\bIII\./.test(it.stem) && !/\bIV\./.test(it.stem)) {
      ucluOncul++;
      if (it.opts.some((o) => /^[ıi], [ıi]{2} ve [ıi]{3}$/.test(tr(o.trim())))) hepsiVar++;
    }
    const m = mutlaklar(it.stem);
    if (m.length) uyari.push(`öncül/metinde kesin ifade: ${m.join(', ')} (öncüldeyse düzelt)`);
  }

  if (uyari.length) sorunlu++;
  satirlar.push(`${String(it.no).padStart(2)} | ${onc ? 'öncüllü' : 'normal '} | cevap ${harf[it.a]} | oran ${oran.padEnd(4)} | ${uyari.length ? '⚠ ' + uyari.join('; ') : '✓'}`);
}

// Set düzeyi
const N = items.length, set = [];
const yuzde = (x) => Math.round((100 * x) / N);
// Derse göre hedef oranlar (MEB havuzu + LGS 2025): [öncül en az, öncül en çok, olumsuz en az]
const HEDEF = { inkilap: [25, 55, 20], din: [20, 50, 20], fen: [15, 50, 15], turkce: [0, 25, 20], matematik: [0, 20, 5], ingilizce: [0, 20, 40] };
const ders = items[0] && items[0].ders;
const [onA, onB, olA] = HEDEF[ders] || HEDEF.inkilap;
// LGS oranları (öncül, olumsuz kök) yalnız DENEME havuzu için; tekrar ve test öğrenmeye dönüktür.
const denemeMi = !items[0] || !items[0].amac || items[0].amac === 'deneme';
if (N >= 8) {
  if (denemeMi && (yuzde(oncul) < onA || yuzde(oncul) > onB)) set.push(`öncüllü oranı %${yuzde(oncul)} (${ders || 'genel'} hedefi %${onA}–${onB})`);
  if (denemeMi && yuzde(olumsuz) < olA) set.push(`olumsuz kök oranı %${yuzde(olumsuz)} (${ders || 'genel'} için en az %${olA})`);
  if (ucluOncul >= 3 && (hepsiVar === 0 || hepsiVar === ucluOncul)) set.push(`üç öncüllü ${ucluOncul} sorunun ${hepsiVar}'inde "I, II ve III" var — hep ya da hiç olması ipucu`);
  const enAz = Math.min(...Object.values(konum)), enCok = Math.max(...Object.values(konum));
  if (enCok - enAz > Math.ceil(N / 4)) set.push('doğru şık harfleri dengesiz');
}
if (normal && enUzun / normal > 0.35) set.push(`doğru şık en uzun şık: ${enUzun}/${normal} (≈ %25'i geçmemeli)`);
const dizi = items.map((it) => harf[it.a]).join('');
if (/(.)\1\1/.test(dizi)) set.push(`aynı harf art arda 3+ kez: ${dizi}`);

console.log(satirlar.join('\n'));
console.log(`\nCevaplar: ${dizi} | ${Object.entries(konum).map(([k, v]) => `${k}=${v}`).join(' ')}`);
console.log(`Öncüllü %${yuzde(oncul)} · olumsuz kök %${yuzde(olumsuz)} · doğru şık en uzun ${enUzun}/${normal}`);
console.log(set.length ? 'SET ⚠ ' + set.join('; ') : 'SET ✓');
console.log(`Uyarı alan soru: ${sorunlu}/${N}`);
process.exit(sorunlu || set.length ? 1 : 0);
