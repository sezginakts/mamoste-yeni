// Varsayılan doldurucu: evrak doldurulduktan SONRA tablolarda boş kalan ("……") bilinen alanlara mantıklı bir değer
// yazar (ör. "Toplantı yeri" → "Öğretmenler odası"). Öğretmen az uğraşsın; istemezse önizlemede (✏️ Düzenle) değiştirir.
// Yayındaki şablonlara (tahta-site/evrak/v3) dokunmadan çalışır: tabloda "Etiket | ……" yan yana iki hücre aranır.
// Saf JS (pizzip) — uygulama ve node aynı kodu kullanır.
import PizZip from 'pizzip';
import { kuralTarihi, trTarih, okulGunuMu } from './takvim.js';

// n ders günü sonrası (hafta sonu ve tatiller sayılmaz).
function okulGunuSonra(d, n) {
  let x = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12);
  for (let k = n, i = 0; k > 0 && i < 120; i++) {
    x = new Date(x.getFullYear(), x.getMonth(), x.getDate() + 1, 12);
    if (okulGunuMu(x, true)) k--;
  }
  return x;
}

const BOS = '……';
const metniOf = (xml) =>
  (xml.match(/<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>/g) || [])
    .map((t) => t.replace(/<[^>]+>/g, ''))
    .join('')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .trim();
const kac = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const sade = (s) => String(s).toLocaleLowerCase('tr').replace(/\s+/g, ' ').trim();

// Evraka göre varsayılanlar. doc: liste3 satırı ({ id, kategori }), girdi: evrakGirdisi.
// Döner { [etiket (küçük harf)]: değer }. Bilinmeyen (ilçe zümresinin yeri/saati, katılan veli sayısı…) uydurulmaz.
export function varsayilanlar(doc, girdi = {}) {
  const id = String((doc && doc.id) || '');
  const kat = String((doc && doc.kategori) || '');
  const sinif = girdi.sinif && girdi.sinif.ad ? String(girdi.sinif.ad).trim() : '';
  const out = {};
  if (/^ilce-/.test(id)) return out; // ilçe zümresi: yer/saat/başkan ilçe müdürlüğünce belirlenir
  const tarih = girdi.tarih instanceof Date ? girdi.tarih : new Date();
  // Teslim tarihi: performans görevi evrak tarihinden 10 ders günü (≈2 hafta) sonra; proje ödevi dönem sonundan
  // 10 ders günü önce (evrak tarihi o günü geçtiyse yıl sonundan). Takvimde gün yoksa yazılmaz.
  try {
    if (id === 'performans-gorevi') out['teslim tarihi'] = trTarih(okulGunuSonra(tarih, 10));
    if (id === 'proje-odevi') {
      const d1 = kuralTarihi('@donem1_sonu-10', tarih);
      out['teslim tarihi'] = trTarih(d1 > tarih ? d1 : kuralTarihi('@ders_sonu-10', tarih));
    }
  } catch (e) {}
  if (id === 'bep-birim-tutanak') out['toplantı yeri'] = 'Rehberlik servisi';
  if (/^veli-/.test(id) || kat === 'veli') out['toplantı yeri'] = sinif ? `${sinif} sınıfı dersliği` : 'Sınıf dersliği';
  else if (/^kulup-/.test(id) || kat === 'kulup') out['toplantı yeri'] = 'Kulüp çalışma sınıfı';
  else if (/^(zumre|sok)-/.test(id) || kat === 'zumre' || kat === 'sok') out['toplantı yeri'] = 'Öğretmenler odası';
  return out;
}

// bytes: doldurulmuş .docx · degerler: varsayilanlar(...) · Döner Uint8Array.
export function varsayilanlariDoldur(bytes, degerler) {
  const anahtar = Object.keys(degerler || {});
  if (!anahtar.length) return bytes;
  const zip = new PizZip(bytes);
  const f = zip.file('word/document.xml');
  if (!f) return bytes;
  let xml = f.asText();
  let degisti = false;
  xml = xml.replace(/<w:tr[\s>][\s\S]*?<\/w:tr>/g, (satir) => {
    const hucreler = satir.match(/<w:tc[\s>][\s\S]*?<\/w:tc>/g) || [];
    let yeni = satir;
    for (let i = 0; i + 1 < hucreler.length; i++) {
      const etiket = sade(metniOf(hucreler[i]));
      if (!Object.prototype.hasOwnProperty.call(degerler, etiket)) continue;
      const deger = hucreler[i + 1];
      if (metniOf(deger) !== BOS) continue; // yalnız boş kalmış hücre; dolu olana dokunulmaz
      let ilk = true;
      const dolu = deger.replace(/<w:t(\s[^>]*)?>([\s\S]*?)<\/w:t>/g, () => {
        const t = ilk ? `<w:t xml:space="preserve">${kac(degerler[etiket])}</w:t>` : '<w:t></w:t>';
        ilk = false;
        return t;
      });
      yeni = yeni.replace(deger, dolu);
      degisti = true;
    }
    return yeni;
  });
  if (!degisti) return bytes;
  zip.file('word/document.xml', xml);
  return zip.generate({ type: 'uint8array', compression: 'DEFLATE' });
}
