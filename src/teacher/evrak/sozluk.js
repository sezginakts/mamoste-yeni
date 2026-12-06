// Evrak etiket sözlüğü — şablonlarda kullanılabilecek BÜTÜN etiketler burada (tek kaynak).
// Şablon yayınlanırken (tools/evrak/yayinla.mjs) sözlükte olmayan etiket HATA verir; uygulama da eksik bilgi uyarısını
// buradan üretir. Yeni etiket = buraya satır + baglam.js'te değeri.
//
// Yazım (docxtemplater): {okul} · büyük harf: {okul|buyuk} · tarih: {gun:11-10} (takvim.js kuralı, ör. {gun:@donem1_sonu})
// Döngü (tablo satırı çoğalır): {#ogrenciler}{sira} {no} {ad}{/ogrenciler}
//
// ister: evrak indirilirken ne sorulur — 'sinif' (sınıf seçilir), 'ogrenci' (sınıf + tek öğrenci), 'kulup' (kulüp kaydı),
//        'duzey' (sınıf düzeyi: plan)
// bilgi: boşsa uyarıda gösterilecek ad ve nereden doldurulacağı (profil = Evraklar → Okul bilgileri)
export const ETIKETLER = {
  // Öğretmen ve okul (Okul bilgileri)
  ogretmen: { bilgi: 'Adın soyadın', yer: 'profil' },
  brans: { bilgi: 'Branş', yer: 'otomatik' },
  okul: { bilgi: 'Okul adı', yer: 'profil' },
  il: { bilgi: 'İl', yer: 'profil' },
  ilce: { bilgi: 'İlçe', yer: 'profil' },
  mudur: { bilgi: 'Okul müdürü', yer: 'profil' },
  mudur_yrd: { bilgi: 'Müdür yardımcısı', yer: 'profil' },
  rehber_ogretmen: { bilgi: 'Okul rehber öğretmeni (PDR)', yer: 'profil' },
  zumre: { bilgi: 'Zümre öğretmenleri', yer: 'profil', dongu: ['sira', 'ad', 'brans'] },
  // Eski uygulamalar için duruyor; yeni bağlam hep boş verir (zümre başkanı girilmemişse öğretmenin kendisi).
  zumre_baskani: { bilgi: 'Zümre başkanı', yer: 'profil' },
  // kosul: şablonda koşullu bölüm olarak kullanılır — {#zumre_baskani_unvan}…{/…}{^zumre_baskani_unvan}…{/…}
  zumre_baskani_unvan: { bilgi: 'Zümre başkanının unvanı', yer: 'otomatik', kosul: true },
  // Alanında tek öğretmen mi (Okul bilgileri'nde başka zümre öğretmeni yok) — yönerge md. 12/1, şablonda koşullu bölüm
  zumre_tek: { bilgi: 'Alanında tek öğretmen', yer: 'otomatik', kosul: true },
  // Tarih
  tarih: { bilgi: 'Evrak tarihi', yer: 'otomatik' },
  egitim_yili: { bilgi: 'Eğitim yılı', yer: 'otomatik' },
  donem: { bilgi: 'Dönem', yer: 'otomatik' },
  // Toplantı saati: evrak tarihinin günündeki öğle arasının başladığı saat (ders programından; docs.js → toplantiSaati).
  // Okul içi toplantılar (zümre, ŞÖK, veli, kulüp, BEP); ilçe zümresinin saatini ilçe belirler, orada yok.
  toplanti_saati: { bilgi: 'Toplantı saati', yer: 'otomatik' },
  // Eğitim-öğretim yılı takvimi (evrak tarihinin eğitim yılı)
  takvim: { bilgi: 'Çalışma takvimi', yer: 'otomatik', dongu: ['tarih', 'tur', 'olay'] },
  takvim_notu: { bilgi: 'Takvim notu', yer: 'otomatik' },
  takvim_kaynagi: { bilgi: 'Takvim kaynağı', yer: 'otomatik' },
  // Sınıf (indirirken seçilir)
  sinif: { bilgi: 'Sınıf / şube', yer: 'sinif', ister: 'sinif' },
  duzey: { bilgi: 'Sınıf düzeyi', yer: 'sinif', ister: 'duzey' },
  danisman: { bilgi: 'Sınıf rehber öğretmeni', yer: 'sinif', ister: 'sinif' },
  ogrenci_sayisi: { bilgi: 'Öğrenci sayısı', yer: 'sinif', ister: 'sinif' },
  // nobet: nöbet günü (öğrenciler sırayla Pazartesi…Cuma)
  ogrenciler: { bilgi: 'Öğrenci listesi', yer: 'sinif', ister: 'sinif', dongu: ['sira', 'no', 'ad', 'nobet'] },
  // Öğrenci başına bir sayfa (öz değerlendirme, öğrenci tanıma, veli izni): sayfanın tamamı döngü içinde
  ogrenci_sayfalari: { bilgi: 'Öğrenci listesi', yer: 'sinif', ister: 'sinif', dongu: ['sira', 'no', 'ad'] },
  haftalik_saat: { bilgi: 'Haftalık ders saati (ders programından)', yer: 'program', ister: 'sinif' },
  // Tek öğrenci (BEP gibi öğrenciye özel evrak: sınıf + öğrenci seçilir)
  ogrenci_ad: { bilgi: 'Öğrencinin adı', yer: 'sinif', ister: 'ogrenci' },
  ogrenci_no: { bilgi: 'Öğrencinin numarası', yer: 'sinif', ister: 'ogrenci' },
  // Sınıf düzeyinin planındaki üniteler (sırayla): BEP uzun / kısa dönemli amaçları
  uniteler: { bilgi: 'Yıllık plandaki üniteler', yer: 'plan', ister: 'sinif', dongu: ['sira', 'unite', 'ciktilar', 'baslangic', 'bitis', 'sure'] },
  // Yıllık plan (düzey seçilir; öğretmenin yüklediği plan, yoksa MEB çerçeve planı)
  haftalar: { bilgi: 'Yıllık plan haftaları', yer: 'plan', ister: 'duzey', dongu: ['ay', 'hafta', 'tarihler', 'saat', 'unite', 'ciktilar'] },
  plan_kaynagi: { bilgi: 'Planın kaynağı', yer: 'plan', ister: 'duzey' },
  hafta_no: { bilgi: 'Planda bu hafta', yer: 'plan', ister: 'sinif' },
  hafta_unite: { bilgi: 'Bu haftanın ünitesi', yer: 'plan', ister: 'sinif' },
  hafta_ciktilari: { bilgi: 'Bu haftanın öğrenme çıktıları', yer: 'plan', ister: 'sinif' },
  // Kulüp (Evraklar → Kulübüm)
  kulup: { bilgi: 'Kulüp adı', yer: 'kulup', ister: 'kulup' },
  kulup_baskani: { bilgi: 'Kulüp başkanı', yer: 'kulup', ister: 'kulup' },
  kulup_danisman: { bilgi: 'Kulüp danışman öğretmeni', yer: 'kulup', ister: 'kulup' },
  uye_sayisi: { bilgi: 'Üye sayısı', yer: 'kulup', ister: 'kulup' },
  uyeler: { bilgi: 'Kulüp üyeleri', yer: 'kulup', ister: 'kulup', dongu: ['sira', 'no', 'ad', 'sinif'] },
  // ---- v4 (2026-12-03): kulübe özel içerik (evrak/kulupler.js — MEB EK-4 kulüpleri; listede yoksa genel içerik) ----
  // Yalnız evrak/v4 şablonlarında; v3 (yayındaki 1.0.x / 1.1.0) bunları bilmez. Bu etiketler hep dolu → 'otomatik'.
  kulup_amac: { bilgi: 'Kulübün amacı', yer: 'otomatik', ister: 'kulup' },
  kulup_toplum: { bilgi: 'Önerilen toplum hizmeti çalışması', yer: 'otomatik', ister: 'kulup' },
  kulup_plan: { bilgi: 'Kulüp yıllık çalışmaları', yer: 'otomatik', ister: 'kulup', dongu: ['ay', 'tarih', 'etkinlik'] },
  kulup_donem1: { bilgi: 'Birinci dönem çalışmaları', yer: 'otomatik', ister: 'kulup', dongu: ['tarih', 'etkinlik', 'katilan'] },
  kulup_donem2: { bilgi: 'İkinci dönem çalışmaları', yer: 'otomatik', ister: 'kulup', dongu: ['tarih', 'etkinlik', 'katilan'] },
  kulup_yil: { bilgi: 'Yıl boyunca yapılan çalışmalar', yer: 'otomatik', ister: 'kulup', dongu: ['tarih', 'etkinlik', 'katilan'] },
  ...Object.fromEntries(
    ['09', '10', '11', '12', '01', '02', '03', '04', '05', '06'].map((a) => [
      `kulup_ay_${a}`,
      { bilgi: 'Ayın kulüp çalışmaları', yer: 'otomatik', ister: 'kulup', dongu: ['tarih', 'etkinlik', 'katilan'] },
    ])
  ),
  // Bir kulüpte birden çok danışman öğretmen olabilir (2026-12-03): imza tablosu her biri için bir satır.
  // {kulup_danisman} v4'te hepsinin adını virgülle yazar (v3'te tek ad — eski uygulama ek danışmanı bilmez).
  kulup_danismanlar: { bilgi: 'Kulüp danışman öğretmenleri', yer: 'kulup', ister: 'kulup', dongu: ['sira', 'ad'] },
  // Üye başına bir sayfa (katılım / başarı belgesi, veli izin belgesi); üye yoksa tek boş sayfa.
  uye_sayfalari: { bilgi: 'Kulüp üyeleri', yer: 'kulup', ister: 'kulup', dongu: ['sira', 'no', 'ad', 'sinif', 'sonraki'] },
  // Sayfa döngüsünde ilk sayfadan sonrakilerin başına sayfa sonu: {#sonraki}<sayfa sonu>{/sonraki}
  sonraki: { bilgi: 'Sayfa sonu', yer: 'otomatik', kosul: true },
};

export const SUZGECLER = ['buyuk'];

// Şablon metnindeki etiketleri ayıklar: { etiketler: ['okul', …], hatalar: ['bilinmeyen etiket {x}', …] }.
// Döngü içi alanlar (sira, ad…) sözlükteki döngünün `dongu` listesine göre denetlenir.
export function etiketleriAyikla(metin) {
  const etiketler = new Set();
  const hatalar = [];
  const yigin = [];
  for (const m of String(metin).matchAll(/\{([^{}]*)\}/g)) {
    const ham = m[1].trim();
    if (ham.startsWith('#') || ham.startsWith('^')) {
      const ad = ham.slice(1);
      if (!ETIKETLER[ad] || !(ETIKETLER[ad].dongu || ETIKETLER[ad].kosul)) hatalar.push(`bilinmeyen döngü {${ham}}`);
      else etiketler.add(ad);
      yigin.push(ad);
      continue;
    }
    if (ham.startsWith('/')) {
      if (yigin.pop() !== ham.slice(1)) hatalar.push(`kapanış sırası yanlış {${ham}}`);
      continue;
    }
    if (ham.startsWith('gun:')) continue; // tarih kuralı; geçerliliği doldururken denetlenir
    const [ad, ...suz] = ham.split('|').map((s) => s.trim());
    suz.filter((s) => !SUZGECLER.includes(s)).forEach((s) => hatalar.push(`bilinmeyen süzgeç |${s} ({${ham}})`));
    const dongu = yigin.length ? ETIKETLER[yigin[yigin.length - 1]] : null;
    if (dongu && dongu.dongu && dongu.dongu.includes(ad)) continue;
    if (!ETIKETLER[ad] || ETIKETLER[ad].dongu) hatalar.push(`bilinmeyen etiket {${ham}}`);
    else etiketler.add(ad);
  }
  if (yigin.length) hatalar.push(`kapanmamış döngü {#${yigin.join('}, {#')}}`);
  return { etiketler: [...etiketler].sort(), hatalar };
}

// Etiketlerden evrakın indirirken neler isteyeceği: ['sinif', 'kulup', 'duzey'] alt kümesi.
export const isterler = (etiketler) => [...new Set(etiketler.map((e) => ETIKETLER[e] && ETIKETLER[e].ister).filter(Boolean))].sort();
