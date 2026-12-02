// MEB çerçeve yıllık planları → icerik/plan/*.json (uygulamanın MEB planları; yayına tools/icerik/uret.mjs koyar).
// Kaynak: tymm.meb.gov.tr → Taslak Çerçeve Planları → Temel Eğitim, her dersin ZIP'i (içinde xlsx/xls, sayfa = sınıf düzeyi).
// Kullanım: ZIP'leri bir klasöre indir →  node tools/meb-plan.mjs <zip klasörü> [--yaz]
//   --yaz olmadan yalnız okur ve DENETLER (hiçbir şey yazmaz).
//
// TARİH KURALI (2026-11-29, kullanıcı kararı — öğrenme çıktısı resmî deftere yazılır, tarih kesin doğru olmalı):
// MEB dosyalarındaki tarih YAZILARINA güvenilmez (yazım hataları var: "27. Hafta: Nisan", "3. Hafta: 22 Eylül-2 Ekim",
// aynı hafta iki kez, "30 Kasım/ 4 Aralık"). MEB'in "N. Hafta" numarası resmî eğitim takviminin N. ders haftasıdır
// (src/data/egitimTakvimi.js: 14 Eylül'den başlar, bütün günleri tatil olan haftalar sayılmaz → 2026-2027'de 37 hafta).
// Bu araç her hafta satırının tarihini TAKVİMDEN yazar; numara hatalıysa (tekrar / geri gitme) sırayla düzeltir ve söyler.
// Tatil satırları alınmaz (tatil takvimden bilinir). Sonra uygulamanın kendi okuyucusu (parseYearPlan) satırları okur.
//
// DENETİM (biri bozuksa --yaz ile bile o plan YAZILMAZ): her takvim haftası tam bir kez, kendi tarihinde; çakışma yok;
// MEB'in hafta satırı sayısı = okunan hafta sayısı.
import fs from 'fs';
import os from 'os';
import path from 'path';
import { createRequire } from 'module';
import { fileURLToPath, pathToFileURL } from 'url';
import { tatilBilgisi } from '../src/teacher/evrak/takvim.js';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(path.join(KOK, 'package.json'));
const XLSX = require('xlsx');
const PizZip = require('pizzip');
const klasor = process.argv[2];
const YAZ = process.argv.includes('--yaz');
if (!klasor) {
  console.error('kullanım: node tools/meb-plan.mjs <zip klasörü> [--yaz]');
  process.exit(1);
}

// yearPlan.js'i node'da kullan (uzantısız import düzeltilir)
const gecici = fs.mkdtempSync(path.join(os.tmpdir(), 'meb-plan-'));
fs.writeFileSync(path.join(gecici, 'helpers.mjs'), fs.readFileSync(path.join(KOK, 'src/utils/helpers.js'), 'utf8'));
fs.writeFileSync(path.join(gecici, 'yearPlan.mjs'), fs.readFileSync(path.join(KOK, 'src/teacher/yearPlan.js'), 'utf8').replace("from '../utils/helpers'", "from './helpers.mjs'"));
const { parseYearPlan } = await import(pathToFileURL(path.join(gecici, 'yearPlan.mjs')).href);

// ---------- takvim haftaları ----------
const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const dk = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const YIL_BASI = new Date(2026, 8, 14, 12); // 2026-2027 ilk ders günü (pazartesi); yeni yılda egitimTakvimi'nden güncelle
const YIL_SONU = new Date(2027, 5, 25, 12);
const HAFTALAR = [];
for (let p = new Date(YIL_BASI); p <= YIL_SONU; p.setDate(p.getDate() + 7)) {
  const cuma = new Date(p.getFullYear(), p.getMonth(), p.getDate() + 4, 12);
  let ders = 0;
  for (let i = 0; i < 5; i++) if (!tatilBilgisi(new Date(p.getFullYear(), p.getMonth(), p.getDate() + i, 12))) ders++;
  if (ders) HAFTALAR.push({ start: dk(p), end: dk(cuma), p: new Date(p), cuma });
}
// Okuyucunun sorunsuz okuduğu biçim: "14-18 Eylül" / "28 Eylül-2 Ekim"
const etiket = (h) =>
  h.p.getMonth() === h.cuma.getMonth()
    ? `${h.p.getDate()}-${h.cuma.getDate()} ${AYLAR[h.p.getMonth()]}`
    : `${h.p.getDate()} ${AYLAR[h.p.getMonth()]}-${h.cuma.getDate()} ${AYLAR[h.cuma.getMonth()]}`;

// ---------- kaynak → hedef ----------
// ZIP adı (başı) → { 'branş' | 'sinif/<alt>' için düzey aralığı }. Sayfa adındaki ilk sayı sınıf düzeyidir.
const KAYNAK = [
  ['ortaokul-turkce', { turkce: [5, 8] }],
  ['ortaokul-matematik', { matematik: [5, 8] }],
  ['fen-bilimleri', { fen: [5, 8], 'sinif/fen': [3, 4] }],
  ['sosyal-bilgiler', { sosyal: [5, 7], 'sinif/sosyal': [4, 4] }],
  ['tc-inkilap', { inkilap: [8, 8] }],
  ['ingilizce-dersi', { ingilizce: [2, 8] }],
  ['ortaokul-teknoloji', { 'teknoloji-tasarim': [7, 8] }],
  ['gorsel-sanatlar', { gorsel: [5, 8], 'sinif/gorsel': [1, 4] }],
  ['muzik-dersi', { muzik: [5, 8], 'sinif/muzik': [1, 4] }],
  ['beden-egitimi-ve-spor', { beden: [5, 8] }],
  ['beden-egitimi-ve-oyun', { 'sinif/beden': [1, 4] }],
  ['bilisim-teknolojileri', { bilisim: [5, 6] }],
  ['hayat-bilgisi', { 'sinif/hayat': [1, 3] }],
  ['ilkokul-matematik', { 'sinif/matematik': [1, 4] }],
  ['ilkokul-turkce-dersi-yillik', { 'sinif/turkce': [1, 4] }],
  ['insan-haklari', { 'sinif/ihvd': [4, 4] }],
  // Lise DKAB tymm'de yok: dogm.meb.gov.tr/www/cerceve-yillik-planlar/icerik/2257 → 2026-2027dkab9_TYMM.xlsx … dkab12.xlsx
  // (tek sayfa "Sayfa1"): dört dosya, sayfa adı "9. Sınıf"… yapılarak dkab-lise.zip'e konur (2026-12-02).
  ['dkab-lise', { 'lise-din': [9, 12] }],
  // LİSE (tymm.meb.gov.tr/taslak-cerceve-planlari/ortaogretim, 2026-12-02): ZIP'ler "lise-" ön ekiyle kaydedilir (ortaokul
  // ZIP'leriyle aynı adı taşıyanlar karışmasın). Bir ZIP'te Anadolu / Fen / Sosyal Bilimler lisesi ayrı dosya: ANADOLU
  // LİSESİ dosyası alınır (en yaygın okul türü). Üçüncü öğe: dosya adı süzgeci.
  ['lise-beden-egitimi', { 'lise-beden': [9, 12] }],
  ['lise-biyoloji', { biyoloji: [9, 12] }, /ANADOLU/i],
  ['lise-cografya', { cografya: [9, 12] }, /ANADOLU/i], // 11–12: "2 SAAT" sayfası (ilk gelen) alınır
  ['lise-felsefe', { felsefe: [10, 11] }, /ANADOLU.*FELSEFE/i],
  ['lise-fizik', { fizik: [9, 12] }, /ANADOLU/i],
  ['lise-gorsel', { 'lise-gorsel': [9, 12] }],
  ['lise-kimya', { kimya: [9, 12] }, /ANADOLU/i],
  ['lise-matematik', { 'lise-matematik': [9, 12] }, /ANADOLU/i],
  ['lise-muzik', { 'lise-muzik': [9, 12] }],
  ['lise-tarih', { tarih: [9, 12] }, /ANADOLU/i], // 12. sınıf sayfası T.C. İnkılap Tarihi
  ['lise-turk-dili', { edebiyat: [9, 12] }, /ANADOLU/i],
  ['lise-ingilizce', { 'lise-ingilizce': [9, 12] }],
  // Bilgisayar Bilimi: MEB 2026-27 çerçeve planı YAYIMLAMADI. Kaynak öğretmen sitesi sinifdefterim.com
  // ("BİLGİSAYAR BİLİMİ KUR 1 YILLIK PLAN (YENİ MÜFREDAT)", 9–12, 2 saat, .docx; kazanımlar MEB 2018 Bilgisayar Bilimi
  // programının kodlarıyla). Word tablosu tek xlsx'e çevrilir, aynı sayfa 9–12 için (Kur 1 düzeyden bağımsız). 2026-12-03.
  ['lise-bilgisayar', { 'lise-bilisim': [9, 12] }],
];
// Aynı düzeyde birden çok sayfa varsa seçilecek (yayınevi planı değil MEB planı)
const TERCIH = (ad) => (/hecce|ada yay/i.test(ad) ? 0 : 1);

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
// Kod metne bitişikse ("FB.5.2.4.Sürtünme") araya boşluk. Kod rakam ya da noktayla bitmeli, ardından küçük harfli kelime
// gelmeli: yoksa "FB.5.2.4.S ürtünme", "ENG.2.1. L1" gibi kod bölünüyordu.
const BITISIK = new RegExp(String.raw`^(${KOD})(?<=[\d.])(?=[A-ZÇĞİÖŞÜa-zçğıöşü][a-zçğıöşü]{2})`);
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

// Hafta etiketi: "12. Hafta: …", "Week 12: …", "22.Hafta …", "26-27. Hafta" (aralık)
const ARALIK = /(\d{1,2})\s*\.?\s*(?:-|–|ve)\s*(\d{1,2})\s*\.\s*hafta/i;
const TEK = /(\d{1,2})\s*\.\s*hafta|week\s*(\d{1,2})/i;
const haftaNo = (cell) => {
  const s = String(cell || '');
  const a = ARALIK.exec(s);
  if (a) return [+a[1], +a[2]];
  // Tek hücrede iki hafta ("8. Hafta 2-6 Kasım  9.Hafta 9-13 Kasım", Türkçe 8) → aralık
  const hepsi = [...s.matchAll(/(\d{1,2})\s*\.\s*hafta/gi)].map((m) => +m[1]);
  if (hepsi.length > 1 && hepsi[hepsi.length - 1] > hepsi[0]) return [hepsi[0], hepsi[hepsi.length - 1]];
  const m = TEK.exec(s);
  return m ? [+(m[1] || m[2])] : null;
};

function sayfaOku(ws, ad, uyari, sinif) {
  dikeyBirlesik(ws);
  const rows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '', blankrows: false, raw: false }).map((r) => r.map(String));
  // hafta sütunu: ilk 4 sütundan "N. Hafta" en çok geçen
  let sutun = -1, enCok = 0;
  for (let c = 0; c < 4; c++) {
    const n = rows.filter((r) => haftaNo(r[c])).length;
    if (n > enCok) (enCok = n), (sutun = c);
  }
  if (enCok < 20) return null; // plan sayfası değil
  const out = [];
  let onceki = 0, ilkVeri = -1;
  const satirlar = [];
  let oncekiEtiket = null;
  rows.forEach((r, i) => {
    const no = haftaNo(r[sutun]);
    // Birleştirilmiş hafta hücresi alt satırlara kopyalanır (dikeyBirlesik): aynı etiket = o haftanın devam satırı.
    if (no && String(r[sutun]).trim() === oncekiEtiket) {
      satirlar.push({ i, nos: null });
      return;
    }
    if (no) oncekiEtiket = String(r[sutun]).trim();
    if (no) {
      if (ilkVeri < 0) ilkVeri = i;
      let nos = no.length === 2 ? Array.from({ length: no[1] - no[0] + 1 }, (_, k) => no[0] + k) : [no[0]];
      // Aynı numara ikinci kez (MEB kopyala-yapıştır hatası): o haftanın devamı sayılır. Başka sınıfın
      // kodunu taşıyorsa (ör. 1. sınıf planında MÜZ.5.1.6) satır atılır.
      if (no.length === 1 && no[0] === onceki) {
        // Çıktı kodu: en az 2 harf + sınıf + en az iki alt numara ("MÜZ. 5.1.6", "BTY6.6.3"); düz "2.2" gibi sayılar sayılmaz.
        const kodlar = [...r.join('\n').matchAll(/(?:^|\s)[A-ZÇĞİÖŞÜ]{2,4}\.?\s?(\d{1,2})\.\d+\.\d+/gm)].map((m) => +m[1]);
        const yabanci = kodlar.some((n) => n !== sinif); // birleşik hücreden bu sınıfın kodu da kopyalanmış olabilir
        uyari.push(`${ad}: "${String(r[sutun]).replace(/\s+/g, ' ').slice(0, 30)}" numarası tekrar → ${yabanci ? 'başka sınıfın satırı, atıldı' : onceki + '. haftanın devamı sayıldı'}`);
        if (!yabanci) satirlar.push({ i, nos: null });
        return;
      }
      // Yer değişmiş iki numara ("32. Hafta" sonra "31. Hafta"): önceki satır bir hafta atlamışsa ikisi sırayla sayılır.
      const sonHafta = [...satirlar].reverse().find((x) => x.nos);
      if (no.length === 1 && no[0] === onceki - 1 && sonHafta && sonHafta.atladi) {
        uyari.push(`${ad}: "${String(r[sutun]).replace(/\s+/g, ' ').slice(0, 30)}" önceki satırla yer değişmiş → sırayla sayıldı`);
        uyari.splice(uyari.indexOf(sonHafta.atladi), 1);
        sonHafta.nos = [onceki - 1];
        satirlar.push({ i, nos: [onceki] });
        return;
      }
      if (nos[0] <= onceki) {
        uyari.push(`${ad}: "${String(r[sutun]).replace(/\s+/g, ' ').slice(0, 30)}" numarası tekrar/geri → ${onceki + 1}. hafta sayıldı`);
        nos = nos.map((_, k) => onceki + 1 + k);
      }
      // Hafta hücresi boş bırakılmış "OKUL TEMELLİ PLANLAMA" haftası (Bilişim 5–6): atlanan tek hafta odur.
      if (nos[0] === onceki + 2) {
        const sonIdx = satirlar.map((x) => !!x.nos).lastIndexOf(true);
        const otp = satirlar.slice(sonIdx + 1).find((x) => /okul\s*temell/i.test(rows[x.i].join(' ')));
        if (otp) {
          otp.nos = [onceki + 1];
          uyari.push(`${ad}: ${onceki + 1}. hafta etiketsiz "Okul temelli planlama" satırından alındı`);
          onceki += 1;
        }
      }
      let atladi = null;
      if (nos[0] > onceki + 1) uyari.push((atladi = `${ad}: ${onceki + 1}–${nos[0] - 1}. haftalar MEB dosyasında yok`));
      onceki = nos[nos.length - 1];
      satirlar.push({ i, nos, atladi: nos[0] === onceki && atladi && nos[0] === +atladi.match(/(\d+)–/)[1] + 1 ? atladi : null });
      return;
    }
    // hafta etiketi olmayan satır: tatil satırıysa atla, değilse önceki haftanın devamı
    // Sayfa başında tekrarlanan tablo başlığı (Müzik 5–6: "SÜRE | ÜNİTE/TEMA | ÖĞRENME ÇIKTILARI…") çıktıya karışmasın.
    if (ilkVeri >= 0 && (/^\s*S[ÜU]RE\s*$/i.test(r[0]) || rows.slice(0, ilkVeri).some((b) => b.join('|').trim() === r.join('|').trim()))) return;
    if (ilkVeri >= 0 && /tatil|bayra|yar[ıi]y[ıi]l|holiday|break|resm[iî]/i.test(r.slice(0, sutun + 2).join(' ')) && !r.some((c) => new RegExp(KOD).test(c))) return; // "KURBAN BAYRAI" (MEB yazım hatası), "MIDTERM BREAK"
    satirlar.push({ i, nos: null });
  });
  // Başlık satırları (ilk hafta satırından önceki) olduğu gibi; hafta satırları takvim tarihiyle (aralık → ayrı satırlar)
  const yeni = Object.assign(rows.slice(0, ilkVeri), { otp: new Map() }); // otp: hafta no → "Okul temelli planlama" etiketi
  let sonEtiket = '';
  for (const s of satirlar) {
    if (s.i < ilkVeri) continue;
    const r = rows[s.i];
    if (!s.nos) {
      const kopya = [...r];
      kopya[sutun] = sonEtiket; // devam satırı: MEB'in (çoğu zaman yanlış) tarihi değil, haftanın takvim etiketi
      yeni.push(kopya);
      continue;
    }
    for (const n of s.nos) {
      const h = HAFTALAR[n - 1];
      if (!h) {
        uyari.push(`${ad}: ${n}. hafta takvimde yok (yıl ${HAFTALAR.length} hafta)`);
        continue;
      }
      const kopya = [...r];
      kopya[sutun] = sonEtiket = `${n}. Hafta: ${etiket(h)}`;
      yeni.push(kopya);
      // "OKUL TEMELLİ PLANLAMA" / "SCHOOL-BASED PLANNING" haftası: etiket çoğu zaman ders saati sütununda, okuyucu onu
      // düşürüyordu ve hafta tamamen boş görünüyordu → hafta numarasıyla not edilir, okumadan sonra `content`e yazılır.
      const otp = r.find((c, k) => k !== sutun && /okul\s*temell[iİ]\s*planlama|school[-\s]*based\s*planning/i.test(c));
      if (otp && yeni.otp) yeni.otp.set(n, otp.trim());
    }
  }
  return yeni;
}

// ---------- oku ----------
const zipler = fs.readdirSync(klasor).filter((f) => f.endsWith('.zip'));
const sonuc = {}; // 'turkce' → {grade: weeks} | 'sinif/hayat' → {grade: weeks}
const sayfaAdi = {};
const uyarilar = [];
for (const [onek, hedef, dosyaSuzgeci] of KAYNAK) {
  const dosya = zipler.find((f) => f.normalize('NFC').startsWith(onek));
  if (!dosya) {
    uyarilar.push(`KAYNAK YOK: ${onek}`);
    continue;
  }
  const z = new PizZip(fs.readFileSync(path.join(klasor, dosya)));
  const xlsler = Object.keys(z.files).filter(
    (n) => /\.xlsx?$/i.test(n) && !z.files[n].dir && !/__MACOSX|\/\._/.test(n) && (!dosyaSuzgeci || dosyaSuzgeci.test(n))
  );
  for (const x of xlsler) {
    const wb = XLSX.read(z.file(x).asUint8Array(), { type: 'array', codepage: 65001, raw: false, cellDates: true });
    for (const ad of wb.SheetNames) {
      const ws = wb.Sheets[ad];
      Object.keys(ws).forEach((a) => {
        const c = ws[a];
        if (a[0] !== '!' && c && c.t === 'd' && c.v instanceof Date) c.w = trTarih(c.v);
      });
      const m = /(\d{1,2})/.exec(ad);
      const g = m ? +m[1] : null;
      const anahtar = g && Object.keys(hedef).find((k) => g >= hedef[k][0] && g <= hedef[k][1]);
      if (!anahtar) continue;
      const ub = [];
      const rows = sayfaOku(ws, `${anahtar}/${g} (${ad.trim()})`, ub, g);
      if (!rows) continue;
      const res = parseYearPlan(rows, new Date(2026, 8, 1));
      if (res.error) {
        uyarilar.push(`${anahtar}/${g}: OKUNAMADI — ${res.error}`);
        continue;
      }
      // Aynı düzey ikinci kez geldiyse MEB planını tercih et
      if (sonuc[anahtar] && sonuc[anahtar][g] && TERCIH(ad) <= TERCIH(sayfaAdi[`${anahtar}/${g}`])) continue;
      sonuc[anahtar] = sonuc[anahtar] || {};
      sonuc[anahtar][g] = res.weeks
        .filter((w) => !w.holiday)
        .map((w) => ({ ...w, outcomes: temizle(w.outcomes) }))
        .map((w) => (rows.otp.has(w.week) && !w.outcomes.trim() && !w.unit && !w.content ? { ...w, content: rows.otp.get(w.week) } : w));
      sayfaAdi[`${anahtar}/${g}`] = ad;
      uyarilar.push(...ub);
    }
  }
}

// ---------- denetle ----------
const hatalar = [];
const satir = [];
for (const k of Object.keys(sonuc).sort()) {
  for (const g of Object.keys(sonuc[k]).sort((a, b) => a - b)) {
    const w = sonuc[k][g];
    const h = [];
    const bas = new Set(w.map((x) => x.start));
    const eksik = HAFTALAR.map((x, i) => (bas.has(x.start) ? null : i + 1)).filter(Boolean);
    // MEB'in yazmadığı hafta boş yer tutucuyla eklenir: yoksa uygulama o hafta SONRAKİ haftanın çıktısını gösterir
    // (resmî deftere yanlış tarihle yazılır). Boş hafta = "bu hafta planda çıktı yok".
    for (const n of eksik) w.push({ start: HAFTALAR[n - 1].start, end: HAFTALAR[n - 1].end, week: n, hours: null, unit: '', outcomes: '', notes: "MEB çerçeve planında bu hafta yazılmamış." });
    w.sort((a, b) => a.start.localeCompare(b.start));
    const fazla = w.filter((x) => !HAFTALAR.some((y) => y.start === x.start)).map((x) => x.start);
    for (let i = 1; i < w.length; i++) if (w[i].start <= w[i - 1].end) h.push(`çakışma ${w[i - 1].start}/${w[i].start}`);
    if (fazla.length) h.push(`takvim dışı ${fazla.join(',')}`);
    const ciktisiz = w.filter((x) => !String(x.outcomes || '').trim()).map((x) => x.week);
    const unite = w.filter((x) => x.unit || (x.content && x.content.length <= 160)).length;
    if (h.length) hatalar.push(`${k}/${g}: ${h.join('; ')}`);
    satir.push(`${h.length ? '✗' : '✓'} ${`${k}/${g}`.padEnd(22)} ${String(w.length).padStart(2)} hafta${eksik.length ? ` · MEB'de olmayan hafta: ${eksik.join(',')}` : ''}${ciktisiz.length ? ` · çıktısız: ${ciktisiz.join(',')}` : ''} · ünite ${unite}/${w.length}  [${sayfaAdi[`${k}/${g}`].trim()}]`);
  }
}
// --goster <anahtar/düzey>: o planın haftalarını yaz (inceleme için)
const gi = process.argv.indexOf('--goster');
if (gi > 0) {
  const [k, g] = [process.argv[gi + 1].split('/').slice(0, -1).join('/'), process.argv[gi + 1].split('/').pop()];
  for (const w of (sonuc[k] || {})[g] || []) console.log(String(w.week).padStart(2), w.start, '|', String(w.unit || w.content || '').slice(0, 30).replace(/\n/g, ' '), '|', String(w.outcomes || '').slice(0, 70).replace(/\n/g, ' '));
  process.exit(0);
}
console.log(`takvim: ${HAFTALAR.length} ders haftası\n`);
console.log(satir.join('\n'));
if (uyarilar.length) console.log('\nUYARILAR (MEB dosyasındaki yazım hataları düzeltildi / bilgi):\n' + uyarilar.map((u) => '  - ' + u).join('\n'));
if (hatalar.length) console.log('\nHATALAR (bu planlar yazılmaz):\n' + hatalar.map((u) => '  - ' + u).join('\n'));

// ---------- yaz ----------
if (YAZ) {
  const bozuk = new Set(hatalar.map((h) => h.split(':')[0]));
  const dosyalar = {};
  for (const k of Object.keys(sonuc)) {
    const [brans, alt] = k.split('/');
    const yol = path.join(KOK, 'icerik/plan', `${brans === 'sinif' ? 'sinif' : brans}.json`);
    if (!dosyalar[yol]) dosyalar[yol] = fs.existsSync(yol) ? JSON.parse(fs.readFileSync(yol, 'utf8')) : {};
    const hedef = alt ? (dosyalar[yol][alt] = dosyalar[yol][alt] || {}) : dosyalar[yol];
    for (const g of Object.keys(sonuc[k])) {
      if (bozuk.has(`${k}/${g}`)) continue;
      hedef[g] = sonuc[k][g];
    }
  }
  for (const [yol, veri] of Object.entries(dosyalar)) {
    fs.writeFileSync(yol, JSON.stringify(veri));
    console.log('yazıldı:', path.relative(KOK, yol));
  }
}
