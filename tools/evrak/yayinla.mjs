// Evrak yayın hattı — TEK komut:  node tools/evrak/yayinla.mjs          (denetle + tahta-site/evrak/v3/ + liste3.json, v4/ + liste4.json yaz)
//                                 node tools/evrak/yayinla.mjs --kontrol (yalnız denetle, hiçbir şey yazma)
// Şablon kaynakları:
//   1) tools/evrak/sablon.mjs → uret()            (kodla üretilen tutanaklar, kulüp, yıllık plan)
//   2) evrak-kaynak/katalog.json + sablonlar/*.docx (Word'de hazırlanmış / dışarıdan gelip etiketlenmiş şablonlar)
// Denetim (biri bile hatalıysa HİÇBİR ŞEY yazılmaz):
//   - her etiket src/teacher/evrak/sozluk.js'te var, döngüler doğru kapanıyor, tarih kuralları geçerli
//   - şablon örnek bir okul / sınıf (35 öğrenci) / kulüp / planla dolduruluyor: içinde etiket kalmıyor ve bilgisi verilen
//     hiçbir alan "……" olmuyor (şablondaki elle doldurulacak "……" sayısı değişmemeli); boş bilgiyle de hatasız doluyor
// Liste satırının `tarih`i (YENİ etiketi) yalnız şablonun içeriği değişince güncellenir.
// Yayın: cd tahta-site && git add -A && git commit -m … && git push
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { uret } from './sablon.mjs';
import { doldur, sablonMetni } from '../../src/teacher/evrak/motor.js';
import { ETIKETLER, etiketleriAyikla, isterler } from '../../src/teacher/evrak/sozluk.js';
import { evrakVerisi } from '../../src/teacher/evrak/baglam.js';
import { kuralTarihi } from '../../src/teacher/evrak/takvim.js';
import TAKVIM from '../../src/data/egitimTakvimi.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const KAYNAK = path.join(ROOT, 'evrak-kaynak');
const YAYIN = path.join(ROOT, 'tahta-site/evrak');
const KONTROL = process.argv.includes('--kontrol');
// Ekrandaki başlıklar (docs.js → CATEGORIES ile aynı sıra): sok = ŞÖK ve yıllık plan; sinif = veli toplantısı, sınıf rehberlik dahil
const KATEGORILER = ['takvim', 'zumre', 'sok', 'sinav', 'olcme', 'kulup', 'sinif', 'bep'];

// ---------- örnek veri ----------
const ADLAR = ['Ali Yılmaz', 'Ayşe Kaya', 'Mehmet Demir', 'Zeynep Çelik', 'Emre Şahin', 'Elif Öztürk', 'Can Aydın', 'Ece Arslan', 'Burak Doğan', 'İrem Koç'];
const ogrenciler = Array.from({ length: 35 }, (_, i) => ({ no: String(100 + i * 3), ad: `${ADLAR[i % 10]} ${i + 1}` }));
const mebPlan = JSON.parse(fs.readFileSync(path.join(ROOT, 'icerik/plan/ingilizce.json'), 'utf8'))[6];
const TARIH = new Date(2026, 9, 29, 12);
const tamVeri = evrakVerisi({
  tarih: TARIH,
  brans: 'İngilizce',
  toplantiSaati: '12:10',
  profil: { ad: 'Deneme Öğretmen', okul: 'Atatürk Ortaokulu', il: 'Ankara', ilce: 'Çankaya', mudur: 'Müdür Bey', mudurYrd: 'Yardımcı Hanım', rehber: 'Rehber Bey', zumre: 'Zümre Bir, Zümre İki', zumreBaskani: 'Zümre Bir' },
  sinif: { ad: '6-A', danisman: 'Danışman Hanım', ogrenciler, haftalikSaat: 3, plan: mebPlan, secili: ogrenciler[4] },
  duzey: { duzey: 6, weeks: mebPlan, kaynak: 'MEB 2026-2027 çerçeve yıllık planı' },
  kulup: { ad: 'Zekâ Oyunları Kulübü', baskan: 'Ayşe Kaya 2', danisman: '', digerDanismanlar: 'İkinci Danışman, Üçüncü Danışman', uyeler: ogrenciler.slice(0, 12).map((o) => ({ ...o, sinif: '6-A' })) },
});
const bosVeri = evrakVerisi({ tarih: TARIH, brans: 'İngilizce', profil: {} });

// ---------- yardımcılar ----------
const duzMetin = (bytes) => sablonMetni(bytes);
const ozet = (bytes) => crypto.createHash('sha1').update(duzMetin(bytes)).digest('hex').slice(0, 12);
const sayi = (t, s) => t.split(s).length - 1;
const IZ = '⟦BOŞ⟧';

function denetle({ meta, bytes }) {
  const hatalar = [];
  const metin = duzMetin(bytes);
  const { etiketler, hatalar: eh } = etiketleriAyikla(metin);
  hatalar.push(...eh);
  if (!KATEGORILER.includes(meta.kategori)) hatalar.push(`bilinmeyen kategori ${meta.kategori}`);
  for (const k of [].concat(meta.gun ?? [])) {
    try {
      kuralTarihi(k, TARIH);
    } catch (e) {
      hatalar.push(e.message);
    }
  }
  for (const m of metin.matchAll(/\{gun:([^}]*)\}/g)) {
    try {
      kuralTarihi(m[1].trim(), TARIH, true);
    } catch (e) {
      hatalar.push(e.message);
    }
  }
  if (!hatalar.length) {
    try {
      const dolu = duzMetin(doldur(bytes, tamVeri, { bos: IZ }));
      const kalan = dolu.match(/\{[^{}]*\}/g);
      if (kalan) hatalar.push(`doldurduktan sonra kalan etiket: ${[...new Set(kalan)].join(' ')}`);
      // Bilgisi verildiği halde boş kalan etiket (bağlamda karşılığı yok) → işaret görünür.
      if (dolu.includes(IZ)) hatalar.push(`tam veriyle ${sayi(dolu, IZ)} etiket boş kaldı`);
      doldur(bytes, bosVeri);
    } catch (e) {
      hatalar.push(e.message);
    }
  }
  return { etiketler, hatalar };
}

// ---------- eğitim takvimi (her yıl güncellenen veri) ----------
// Uygulama takvim.json'u yayından okur (derleme gerekmeden yeni yıl). Her yılda şablonların kullandığı adlı günler olmalı.
const GEREKEN_GUNLER = ['ders_basi', 'donem1_sonu', 'donem2_basi', 'ders_sonu', 'zumre_1', 'zumre_2', 'zumre_3', 'ilce_zumre_1', 'ilce_zumre_3'];
const iso = (x) => /^\d{4}-\d{2}-\d{2}$/.test(x || '');
for (const [y, v] of Object.entries(TAKVIM)) {
  const h = [];
  for (const g of GEREKEN_GUNLER) if (!iso(v.tarihler && v.tarihler[g])) h.push(`tarihler.${g} yok / bozuk`);
  for (const t of v.tatiller || []) if (!iso(t[0]) || !iso(t[1]) || t[1] < t[0] || !['resmi', 'ders', 'yarim'].includes(t[2])) h.push(`tatil bozuk: ${JSON.stringify(t)}`);
  for (const o of v.olaylar || []) if (!iso(o[0]) || !o[1]) h.push(`olay bozuk: ${JSON.stringify(o)}`);
  if (h.length) {
    console.error(`✗ takvim ${y}\n   - ${h.join('\n   - ')}`);
    process.exitCode = 1;
  }
}

// ---------- topla ----------
// İKİ yayın (2026-12-03): v3 = evrak/v3 + liste3.json (yayındaki 1.0.x / 1.1.0; kulüp evrakları eski genel hâliyle DONMUŞ),
// v4 = evrak/v4 + liste4.json (kulübe özel kulüp evrakları + yeni kulüp evrakları). Katalog (Word) şablonları ikisinde de.
const uretilen = (await uret()).map((x) => ({ ...x, kaynak: 'sablon.mjs' }));
const katalogSablonlari = [];
const katalog = JSON.parse(fs.readFileSync(path.join(KAYNAK, 'katalog.json'), 'utf8')).evraklar;
for (const e of katalog) {
  const dosya = path.join(KAYNAK, e.dosya);
  if (!fs.existsSync(dosya)) {
    console.error(`✗ ${e.id}: dosya yok (${e.dosya})`);
    process.exitCode = 1;
    continue;
  }
  const { dosya: _, ...meta } = e;
  katalogSablonlari.push({ meta: { ...meta, gun: e.gun ?? null }, bytes: fs.readFileSync(dosya), kaynak: e.dosya, surumler: [3, 4] });
}
const YAYINLAR = [
  { surum: 3, klasor: 'v3', liste: 'liste3.json' },
  { surum: 4, klasor: 'v4', liste: 'liste4.json' },
].map((y) => ({ ...y, sablonlar: [...uretilen, ...katalogSablonlari].filter((x) => x.surumler.includes(y.surum)) }));

for (const y of YAYINLAR) {
  const idler = new Map();
  for (const s of y.sablonlar) {
    if (idler.has(s.meta.id)) {
      console.error(`✗ ${y.klasor} ${s.meta.id}: aynı kimlik iki kez (${idler.get(s.meta.id)} / ${s.kaynak})`);
      process.exitCode = 1;
    }
    idler.set(s.meta.id, s.kaynak);
  }
}

// ---------- denetle ----------
const bugun = new Date().toISOString().slice(0, 10);
const denetimler = new Map(); // aynı bytes iki yayında tek kez denetlensin
for (const y of YAYINLAR) {
  const onceki = (() => {
    try {
      return Object.fromEntries(JSON.parse(fs.readFileSync(path.join(YAYIN, y.liste), 'utf8')).evraklar.map((e) => [e.id, e]));
    } catch (e) {
      return {};
    }
  })();
  y.satirlar = [];
  for (const s of y.sablonlar) {
    if (!denetimler.has(s.bytes)) denetimler.set(s.bytes, denetle(s));
    const { etiketler, hatalar } = denetimler.get(s.bytes);
    if (hatalar.length) {
      if (y.surum === YAYINLAR[YAYINLAR.length - 1].surum || s.surumler.length === 1) console.error(`✗ ${y.klasor} ${s.meta.id} (${s.kaynak})\n   - ${hatalar.join('\n   - ')}`);
      process.exitCode = 1;
      continue;
    }
    const iz = ozet(s.bytes);
    const eski = onceki[s.meta.id];
    y.satirlar.push({
      ...s.meta,
      brans: s.meta.brans ?? null,
      dosya: `${y.klasor}/${s.meta.id}.docx`,
      tarih: eski && eski.iz === iz ? eski.tarih : bugun,
      iz,
      etiketler,
      ister: isterler(etiketler),
      surum: y.surum,
    });
  }
  const sira = (r) => KATEGORILER.indexOf(r.kategori);
  y.satirlar.sort((a, b) => sira(a) - sira(b));
  y.ozet = KATEGORILER.map((k) => `${k} ${y.satirlar.filter((r) => r.kategori === k).length}`).join(' · ');
}

if (process.exitCode) {
  console.error('\nDenetim geçmedi — hiçbir şey yazılmadı.');
  process.exit();
}
if (KONTROL) {
  for (const y of YAYINLAR) console.log(`✓ ${y.klasor}: ${y.satirlar.length} şablon denetimden geçti (${y.ozet}). --kontrol: yazılmadı.`);
  process.exit();
}

// ---------- yaz ----------
// Yalnız içeriği değişen dosya yazılır (docx'in zip saatleri her üretimde değişir; boş git farkı olmasın); listede olmayan silinir.
for (const y of YAYINLAR) {
  const hedef = path.join(YAYIN, y.klasor);
  fs.mkdirSync(hedef, { recursive: true });
  const yazilacak = new Set(y.sablonlar.map((s) => `${s.meta.id}.docx`));
  for (const f of fs.readdirSync(hedef)) if (!yazilacak.has(f)) fs.rmSync(path.join(hedef, f));
  let degisen = 0;
  for (const s of y.sablonlar) {
    const dosya = path.join(hedef, `${s.meta.id}.docx`);
    if (fs.existsSync(dosya) && ozet(fs.readFileSync(dosya)) === ozet(s.bytes)) continue;
    fs.writeFileSync(dosya, s.bytes);
    degisen++;
  }
  // liste dosyası yalnız içerik değişince yazılır (guncelleme tarihi boşuna değişmesin)
  const listeYolu = path.join(YAYIN, y.liste);
  const yeniListe = { surum: y.surum, guncelleme: bugun, evraklar: y.satirlar };
  let eskiListe = null;
  try {
    eskiListe = JSON.parse(fs.readFileSync(listeYolu, 'utf8'));
  } catch (e) {}
  if (!eskiListe || JSON.stringify(eskiListe.evraklar) !== JSON.stringify(y.satirlar)) fs.writeFileSync(listeYolu, JSON.stringify(yeniListe, null, 2) + '\n');
  console.log(`✓ ${y.klasor}: ${y.satirlar.length} şablon (${y.ozet}) · değişen dosya: ${degisen}`);
}
fs.writeFileSync(path.join(YAYIN, 'takvim.json'), JSON.stringify({ surum: 1, yillar: TAKVIM }, null, 2) + '\n');
console.log(`  Eğitim takvimi: ${Object.values(TAKVIM).map((v) => v.ad).join(', ')} → tahta-site/evrak/takvim.json`);
const kullanilan = new Set(YAYINLAR.flatMap((y) => y.satirlar.flatMap((r) => r.etiketler)));
console.log(`  Kullanılmayan etiketler: ${Object.keys(ETIKETLER).filter((e) => !kullanilan.has(e)).join(', ') || 'yok'}`);
console.log('  Yayın: cd tahta-site && git add -A && git commit -m "Evrak şablonları" && git push');
