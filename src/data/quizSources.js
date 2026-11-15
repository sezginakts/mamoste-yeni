// Test ödevi kaynakları: akıllı tahta etkinliklerinin soru havuzları ödeve dönüşür.
// Her kaynak tek tip çoktan seçmeli soru üretir: { id, q, opts: [..], a (doğru şıkkın sırası), z (1 kolay · 2 orta · 3 zor) }.
// Yeni etkinlik eklenince buraya bir satır (kaynak) eklemek yeter. Kimlik (id) değişmemeli: ödevdeki sorular buna bağlıdır.
import { satirlar } from './activities/pasoSatir';

const karistir = (arr, seed = Math.random) => {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(seed() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
// Doğru cevap + çeldiriciler → karışık şıklar ve doğru şıkkın sırası.
const soru = (id, q, dogru, yanlislar, z = 1, extra = {}) => {
  const opts = karistir([dogru, ...yanlislar.filter((y) => y && y !== dogru)].slice(0, 4));
  return { id, q, opts, a: opts.indexOf(dogru), z, ...extra };
};

// Pasaparola satırları (Sosyal, İnkılap, İngilizce): ipucu = soru, cevap + 3 çeldirici = şıklar.
// Havuz dosyası zaten ayrıştırılmış liste verir (satirlar(...)); metin gelirse burada ayrıştırılır.
const pasoKaynak = (havuz, id) => () => {
  const v = havuz();
  return (Array.isArray(v) ? v : satirlar(v)).map((r, i) => soru(`${id}:${i}`, r.s, r.d, r.y, r.z, { h: r.h }));
};

// DKAB pasaparola (lise): her soruda tek yanlış var; eksik çeldiriciler aynı havuzun başka cevaplarından.
const dkabKaynak = (havuz, id) => () => {
  const v = havuz();
  const satir = [];
  Object.entries(v).forEach(([harf, list]) => list.forEach((x) => satir.push({ harf, ipucu: x[1], d: x[2], y: x[3], z: x[4] || 1 })));
  const cevaplar = satir.map((x) => x.d);
  return satir.map((x, i) => {
    const diger = karistir(cevaplar.filter((c) => c !== x.d && c !== x.y)).slice(0, 2);
    return soru(`${id}:${i}`, x.ipucu, x.d, [x.y, ...diger], x.z);
  });
};

// Sınıflandırma (Bilişim "Donanım mı, Yazılım mı?" gibi): öğe → kategori.
const siniflaKaynak = (havuz, id, soruMetni) => () => {
  const v = havuz();
  return (v.items || []).map((x, i) => soru(`${id}:${i}`, `${x.e ? x.e + ' ' : ''}${x.ad}${soruMetni ? ` — ${soruMetni}` : ''}`, x.k, v.kategoriler.filter((k) => k !== x.k), x.z || 1));
};

// Hücre Fabrikası: organel → fabrikadaki bölümü (görevi).
const hucreKaynak = (havuz, id) => () => {
  const v = havuz();
  const ad = (b) => `${b.ad} (${b.gorev})`;
  return v.organeller.map((o, i) => {
    const dogru = v.bolumler.find((b) => b.id === o.bolum);
    const yanlis = karistir(v.bolumler.filter((b) => b.id !== o.bolum)).slice(0, 3).map(ad);
    return soru(`${id}:${i}`, `${o.emoji} ${o.ad} hücre fabrikasında hangi bölümde çalışır?`, ad(dogru), yanlis, 2, { not: o.aciklama });
  });
};

// Fiilimsi Kovası: cümledeki işaretli kelimenin türü.
const FIIL_TUR = { isim: 'İsim-fiil', sifat: 'Sıfat-fiil', zarf: 'Zarf-fiil', degil: 'Fiilimsi değil' };
const fiilimsiKaynak = (havuz, id) => () =>
  havuz().map((r, i) => {
    const kelime = (String(r[0]).match(/\*(.+?)\*/) || [])[1] || '';
    const cumle = String(r[0]).replace(/\*(.+?)\*/, '«$1»');
    return soru(`${id}:${i}`, `${cumle}\n«${kelime}» kelimesi hangisidir?`, FIIL_TUR[r[1]], Object.values(FIIL_TUR).filter((x) => x !== FIIL_TUR[r[1]]), 2, { not: r[3] });
  });

// branches: hangi derslerde görünür · grade: sınıf düzeyi (null = branşın tüm sınıfları)
export const QUIZ_SOURCES = [
  { id: 'paso-sos5', ad: 'Sosyal Bilgiler 5 · Pasaparola soruları', branches: ['sosyal'], grade: 5, build: pasoKaynak(() => require('./activities/sosyal/paso5.js').default, 'paso-sos5') },
  { id: 'paso-sos6', ad: 'Sosyal Bilgiler 6 · Pasaparola soruları', branches: ['sosyal'], grade: 6, build: pasoKaynak(() => require('./activities/sosyal/paso6.js').default, 'paso-sos6') },
  { id: 'paso-sos7', ad: 'Sosyal Bilgiler 7 · Pasaparola soruları', branches: ['sosyal'], grade: 7, build: pasoKaynak(() => require('./activities/sosyal/paso7.js').default, 'paso-sos7') },
  { id: 'paso-ink8', ad: 'İnkılap Tarihi 8 · Pasaparola soruları', branches: ['inkilap', 'sosyal'], grade: 8, build: pasoKaynak(() => require('./activities/sosyal/paso8.js').default, 'paso-ink8') },
  { id: 'paso-ing5', ad: 'İngilizce 5 · Kelime soruları (Pasaparola)', branches: ['ingilizce'], grade: 5, build: pasoKaynak(() => require('./activities/ingilizce/paso5.js').default, 'paso-ing5') },
  { id: 'paso-ing6', ad: 'İngilizce 6 · Kelime soruları (Pasaparola)', branches: ['ingilizce'], grade: 6, build: pasoKaynak(() => require('./activities/ingilizce/paso6.js').default, 'paso-ing6') },
  { id: 'paso-ing7', ad: 'İngilizce 7 · Kelime soruları (Pasaparola)', branches: ['ingilizce'], grade: 7, build: pasoKaynak(() => require('./activities/ingilizce/paso7.js').default, 'paso-ing7') },
  { id: 'paso-ing8', ad: 'İngilizce 8 · Kelime soruları (Pasaparola)', branches: ['ingilizce'], grade: 8, build: pasoKaynak(() => require('./activities/ingilizce/paso8.js').default, 'paso-ing8') },
  { id: 'dkab9', ad: 'DKAB 9 · Allah-İnsan İlişkisi', branches: ['lise-din'], grade: 9, build: dkabKaynak(() => require('./activities/din/pasaparola9_u1.js').default, 'dkab9') },
  { id: 'dkab10', ad: "DKAB 10 · İslam'da Varlık ve Bilgi", branches: ['lise-din'], grade: 10, build: dkabKaynak(() => require('./activities/din/pasaparola10_u1.js').default, 'dkab10') },
  { id: 'bty5', ad: 'Bilişim 5 · Donanım mı, Yazılım mı?', branches: ['bilisim'], grade: 5, build: siniflaKaynak(() => require('./activities/bilisim/sinifla5.js').default, 'bty5') },
  { id: 'bty6', ad: 'Bilişim 6 · Sınıflandırma', branches: ['bilisim'], grade: 6, build: siniflaKaynak(() => require('./activities/bilisim/sinifla6.js').default, 'bty6') },
  { id: 'hucre7', ad: 'Fen 7 · Hücre Fabrikası', branches: ['fen'], grade: 7, build: hucreKaynak(() => require('./activities/fen/hucre7.js').default, 'hucre7') },
  { id: 'fiilimsi8', ad: 'Türkçe 8 · Fiilimsiler', branches: ['turkce'], grade: 8, build: fiilimsiKaynak(() => require('./activities/turkce/fiilimsi8.js').default, 'fiilimsi8') },
];

// Bir dersin (ve isteğe göre düzeyin) kaynakları; düzeyi tutanlar önce.
export function quizSourcesFor(branch, grade) {
  const list = QUIZ_SOURCES.filter((s) => s.branches.includes(branch));
  return list.sort((a, b) => (a.grade === grade ? -1 : 0) - (b.grade === grade ? -1 : 0) || (a.grade || 0) - (b.grade || 0));
}

// Ödev için n soru seç. zorluk: 1 | 2 | 3 | null (karışık). Aynı soru iki kez gelmez.
export function pickQuiz(source, n, zorluk = null) {
  const all = source.build();
  let pool = zorluk ? all.filter((q) => q.z === zorluk) : all;
  if (pool.length < n) pool = all; // o zorlukta yeterli soru yoksa hepsinden
  return karistir(pool).slice(0, n);
}
