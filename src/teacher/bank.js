// Soru havuzu (sunucu: public.questions) + öğretmenin kendi soruları (cihazda) + LGS deneme biçimi.
// Havuz soruları öğrenme çıktısı koduyla (cikti) ya da kodsuz derslerde ünite numarasıyla etiketlidir.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../lib/supabase';
import { shortId } from '../utils/codec';
import { shuffle } from '../utils/helpers';
import { soruAnahtari, ciktilarOf, uniteNo } from './konuAgaci';

// Havuzu olan dersler (LGS dersleri). Kimlikler branches.js ile aynı.
export const BANK_DERSLER = ['turkce', 'matematik', 'fen', 'inkilap', 'din', 'ingilizce'];
export const DERS_ADI = { turkce: 'Türkçe', matematik: 'Matematik', fen: 'Fen Bilimleri', inkilap: 'İnkılap Tarihi', din: 'Din Kültürü', ingilizce: 'İngilizce' };

// LGS: sözel 50 soru 75 dk, sayısal 40 soru 80 dk. Net = doğru − yanlış/3.
export const LGS_BOLUMLER = [
  { ad: 'Sözel', dk: 75, testler: [{ ders: 'turkce', n: 20 }, { ders: 'inkilap', n: 10 }, { ders: 'din', n: 10 }, { ders: 'ingilizce', n: 10 }] },
  { ad: 'Sayısal', dk: 80, testler: [{ ders: 'matematik', n: 20 }, { ders: 'fen', n: 20 }] },
];
// Tek dersin LGS'deki soru sayısı ve süresi (bölüm süresinin soru başına payı).
export function lgsDersTesti(ders) {
  for (const b of LGS_BOLUMLER) {
    const t = b.testler.find((x) => x.ders === ders);
    if (t) {
      const toplam = b.testler.reduce((s, x) => s + x.n, 0);
      return { ad: DERS_ADI[ders], dk: Math.round((b.dk * t.n) / toplam), testler: [{ ders, n: t.n }] };
    }
  }
  return null;
}
export const net = (d, y) => Math.round((d - y / 3) * 100) / 100;

// ---- Sunucu havuzu (öğretmen okur) ----
const cache = {};
const uygulama = (r) => ({
  id: r.id,
  q: r.metin ? `${r.metin}\n\n${r.soru}` : r.soru,
  opts: r.siklar,
  a: r.cevap,
  ders: r.ders,
  sinif: r.sinif,
  unite: r.unite,
  cikti: r.cikti,
  zorluk: r.zorluk,
});
// amac: 'deneme' (aylık LGS denemesi) · 'test' (haftalık / konu testi) · 'tekrar' (ders sonrası). Havuzlar karışmaz.
export async function havuzYukle(ders, sinif, amac = 'test', { yenile = false } = {}) {
  const k = `${ders}|${sinif}|${amac}`;
  if (!yenile && cache[k] && Date.now() - cache[k].at < 10 * 60 * 1000) return cache[k].list;
  const { data, error } = await supabase
    .from('questions')
    .select('id, ders, sinif, unite, cikti, zorluk, metin, soru, siklar, cevap')
    .eq('ders', ders)
    .eq('sinif', sinif)
    .eq('amac', amac);
  if (error) throw new Error(error.message);
  const list = (data || []).map(uygulama);
  cache[k] = { at: Date.now(), list };
  return list;
}

// Sorulara düğüm sayıları: { 'İTA.8.3.6': 4, 'u:2': 3 }
export function sayilar(list) {
  const out = {};
  list.forEach((q) => {
    const k = soruAnahtari(q);
    if (k) out[k] = (out[k] || 0) + 1;
  });
  return out;
}

// Dengeli seçim: önce farklı çıktılardan sırayla birer soru (konu dağılsın), sonra kalan.
export function dengeliSec(list, n) {
  const gruplar = {};
  shuffle(list).forEach((q) => {
    const k = soruAnahtari(q) || '?';
    (gruplar[k] = gruplar[k] || []).push(q);
  });
  const kuyruk = Object.values(gruplar);
  const out = [];
  while (out.length < n && kuyruk.some((g) => g.length)) {
    for (const g of kuyruk) {
      if (out.length >= n) break;
      if (g.length) out.push(g.shift());
    }
  }
  return out;
}

// Deneme seçimi: LGS'nin resmî zorluk oranı YAYIMLANMIYOR; başlangıç varsayımı %25 kolay, %45 orta, %25 zor, %5 çok zor
// (öğrenci sonuçlarındaki doğru oranıyla düzeltilecek). Sıra LGS'deki gibi karışık (kolaydan zora DİZİLMEZ).
export const DENEME_ORAN = { 1: 0.25, 2: 0.45, 3: 0.25, 4: 0.05 };
export function denemeSec(list, n) {
  const kota = {};
  let toplam = 0;
  [1, 2, 3, 4].forEach((z) => {
    kota[z] = Math.round(n * DENEME_ORAN[z]);
    toplam += kota[z];
  });
  kota[2] += n - toplam; // yuvarlama farkı ortaya
  const secilen = [];
  [1, 2, 3, 4].forEach((z) => secilen.push(...dengeliSec(list.filter((q) => (q.zorluk || 2) === z), kota[z])));
  const kalan = list.filter((q) => !secilen.includes(q));
  secilen.push(...dengeliSec(kalan, n - secilen.length)); // bir düzeyde soru yetmezse diğerlerinden
  return shuffle(secilen);
}

// Bugüne kadar İŞLENEN konular (yıllık planda başlamış haftalar): soru anahtarları kümesi (kod ve 'u:n').
// Aylık deneme yalnız bunlardan seçilir; kasımda işlenmemiş ünite denemede çıkmaz.
export function islenenAnahtarlar(weeks, bugun) {
  const out = new Set();
  (weeks || []).forEach((w) => {
    if (!w || !w.start || w.start > bugun) return;
    ciktilarOf(w.outcomes).forEach((c) => out.add(c.kod));
    const no = uniteNo(w.unit);
    if (no) out.add(`u:${no}`);
  });
  return out;
}

// Ödeve giden soru biçimi (öğrenci uygulaması: { id, q, opts, a, ders?, cikti? }).
export const odevSorusu = (q) => ({ id: q.id, q: q.q, opts: q.opts, a: q.a, ders: q.ders, ...(q.cikti ? { cikti: q.cikti } : {}) });

// ---- Öğretmenin kendi soruları (müfredat dışı da olabilir; cihazda) ----
const OWN_KEY = '@ingapp/teacher/v1/own-questions';
export async function kendiSorulari() {
  try {
    const raw = await AsyncStorage.getItem(OWN_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}
export async function kendiSoruKaydet(q) {
  const list = await kendiSorulari();
  const yeni = { ...q, id: q.id || `own-${shortId()}`, createdAt: q.createdAt || Date.now() };
  const next = [yeni, ...list.filter((x) => x.id !== yeni.id)];
  await AsyncStorage.setItem(OWN_KEY, JSON.stringify(next));
  return next;
}
export async function kendiSoruSil(id) {
  const next = (await kendiSorulari()).filter((x) => x.id !== id);
  await AsyncStorage.setItem(OWN_KEY, JSON.stringify(next));
  return next;
}
