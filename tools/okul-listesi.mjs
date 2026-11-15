// İl → ilçe → okul listesini üretir (Okul bilgileri → il / ilçe / okul seçimi). 2026-11-15'ten beri ≈2 MB'lık liste
// uygulamaya GÖMÜLMEZ:
//  · src/data/ilceListesi.js — il → ilçe adları (küçük, gömülü: ilçe seçimi internetsiz çalışır)
//  · icerik/okul/<il>.json   — { ilçe: [[okul adı, kurum kodu], …] }; yayın sitesine tools/icerik/uret.mjs koyar,
//    uygulama yalnız seçilen ilin dosyasını indirir (data/ilceler.js → okullariYukle). Dosya adı: ilDosyaAdi(il).
// Kaynak: github.com/dalgali/MEB-okul-listesi (MIT) → data/meb-okullar.json; MEB "Okullar ve Diğer Kurumlar"
// sayfasından alınmış liste (55.216 kayıt, 2026-08-31). Her yıl yeni listeyi indirip yeniden çalıştır:
//   node tools/okul-listesi.mjs <meb-okullar.json yolu>
// Ayıklanan: "Bakanlık" (yurt dışı / merkez birimleri), "Büyükşehir" sahte ilçesi (MEM kayıtları), okul olmayan
// kurumlar (öğretmenevi, MEM, hizmet içi) ve anaokulu (uygulama 1–12. sınıf öğretmenleri için).
import fs from 'fs';
import { fileURLToPath } from 'url';

const DISI = new Set(['Öğretmenevi', 'Milli Eğitim Müdürlüğü', 'Bakanlık Merkez Birimi', 'Yurt Dışı Teşkilatı', 'Hizmet İçi Eğitim Enstitüsü', 'Anaokulu']);
const tr = (a, b) => a.localeCompare(b, 'tr');
// data/ilceler.js → ilDosyaAdi ile AYNI olmalı: 'İstanbul' → 'istanbul', 'Çanakkale' → 'canakkale'.
export const ilDosyaAdi = (il) =>
  String(il).toLocaleLowerCase('tr').replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ş/g, 's').replace(/ü/g, 'u').replace(/[^a-z0-9]/g, '');
// Kaynakta aynı ilçe iki yazılışla geçiyor: resmî adda birleştirilir (yoksa 973 yerine 976 ilçe çıkıyordu).
const ILCE_DUZELT = { Doğubeyazıt: 'Doğubayazıt', Pötürge: 'Pütürge', Çağlıyancerit: 'Çağlayancerit' };

// agac: { il: { ilçe: [[ad, kod], …] } }
export function yaz(agac, tarih, n) {
  const iller = Object.keys(agac).sort(tr);
  const ilceSayisi = iller.reduce((s, il) => s + Object.keys(agac[il]).length, 0);
  if (iller.length !== 81) throw new Error(`81 il bekleniyordu, ${iller.length} var`);
  if (ilceSayisi !== 973) console.warn(`UYARI: 973 ilçe bekleniyordu, ${ilceSayisi} var — yazılış farkı olabilir (ILCE_DUZELT).`);
  const index = Object.fromEntries(iller.map((il) => [il, Object.keys(agac[il]).sort(tr)]));
  const js =
    `// OTOMATİK — elle düzenleme. Üreten: node tools/okul-listesi.mjs (kaynak: github.com/dalgali/MEB-okul-listesi, MIT,\n` +
    `// MEB "Okullar ve Diğer Kurumlar" listesi, çekim ${tarih}). ${iller.length} il · ${ilceSayisi} ilçe · ${n} okul/kurum.\n` +
    `// Yalnız il → ilçe adları. Okullar uygulamada değil: icerik/okul/<il>.json (yayın sitesinden iner, data/ilceler.js).\n` +
    `export const KAYNAK_TARIHI = ${JSON.stringify(tarih)};\n` +
    `export default ${JSON.stringify(index)};\n`;
  fs.writeFileSync(new URL('../src/data/ilceListesi.js', import.meta.url), js);
  const klasor = new URL('../icerik/okul/', import.meta.url);
  fs.mkdirSync(klasor, { recursive: true });
  let toplam = 0;
  const adlar = new Set();
  for (const il of iller) {
    const dosya = ilDosyaAdi(il);
    if (adlar.has(dosya)) throw new Error(`iki il aynı dosya adına düştü: ${dosya}`);
    adlar.add(dosya);
    const ic = Object.fromEntries(
      Object.keys(agac[il])
        .sort(tr)
        .map((ilce) => [ilce, agac[il][ilce].slice().sort((a, b) => tr(a[0], b[0]))])
    );
    const metin = JSON.stringify(ic);
    toplam += Buffer.byteLength(metin);
    fs.writeFileSync(new URL(`${dosya}.json`, klasor), metin);
  }
  console.log(`${iller.length} il · ${ilceSayisi} ilçe · ${n} okul → src/data/ilceListesi.js (${(Buffer.byteLength(js) / 1024).toFixed(0)} KB) + icerik/okul/ (${(toplam / 1048576).toFixed(2)} MB)`);
}

// Doğrudan çalıştırılınca: MEB listesini oku, ayıkla, yaz.
if (process.argv[1] && fileURLToPath(import.meta.url) === fs.realpathSync(process.argv[1])) {
  const kaynak = process.argv[2];
  if (!kaynak) {
    console.error('kullanım: node tools/okul-listesi.mjs <meb-okullar.json>');
    process.exit(1);
  }
  const kayitlar = JSON.parse(fs.readFileSync(kaynak, 'utf8'));
  const agac = {};
  let n = 0;
  for (const r of kayitlar) {
    if (r.il === 'Bakanlık' || r.ilce === 'Büyükşehir' || DISI.has(r.okul_turu)) continue;
    const ad = String(r.okul_adi || '').replace(/\s+/g, ' ').trim();
    if (!ad || !/^\d{6}$/.test(r.kurum_kodu)) continue;
    const ilce = ILCE_DUZELT[r.ilce] || r.ilce;
    ((agac[r.il] ||= {})[ilce] ||= []).push([ad, r.kurum_kodu]);
    n++;
  }
  yaz(agac, (kayitlar.find((r) => r.cekim_tarihi) || {}).cekim_tarihi || '', n);
}
