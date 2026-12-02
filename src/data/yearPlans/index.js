// MEB 2026-2027 çerçeve yıllık planları (tymm.meb.gov.tr, Din Kültürü: dogm.meb.gov.tr).
// Her branş: { [sınıf]: weeks[] } — haftalar teacher/yearPlan.js parseYearPlan biçiminde.
// Öğretmen kendi planını yüklerse o düzey için bunun yerine geçer (PlanContext).
//
// UYGULAMAYA GÖMÜLÜ DEĞİL (≈4 MB): kaynak icerik/plan/<branş>.json → node tools/icerik/uret.mjs → yayın sitesi
// (icerik/v1/plan/). Uygulama öğretmenin DERSLERİNİN planını indirir, telefonda saklar (utils/icerik.js); yeni yılın
// planı derleme gerekmeden gelir. mebPlans() senkron kalır: plan inmemişse {} döner ve indirmeyi başlatır; inince
// planlarDegisince / usePlanSurumu ile ekranlar yeniden çizilir. Beklemesi gereken iş (ör. tekrar takvimi) planYukle'yi bekler.
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { icerikAl } from '../../utils/icerik';

export const MEB_PLAN_YEAR = '2026-2027';

// Planı olan branşlar (icerik/plan/ dosyaları). Sınıf öğretmeni: sinif.json = { altDers: { düzey: weeks } }.
// Lise (2026-12-02): tymm ortaöğretim taslak planları (Anadolu Lisesi dosyası) + DKAB dogm.meb.gov.tr'den.
// Bilgisayar Bilimi: MEB yayımlamadı → öğretmen sitesi sinifdefterim.com'un 2026-27 Kur 1 planı. Sağlık Bilgisi ve
// Seçmeli için doğrulanabilir 2026-27 planı yok (öğretmen yükler).
export const PLANLI_BRANSLAR = [
  'ingilizce', 'teknoloji-tasarim', 'turkce', 'matematik', 'fen', 'sosyal', 'inkilap', 'din', 'gorsel', 'muzik', 'beden', 'bilisim', 'sinif',
  'edebiyat', 'fizik', 'kimya', 'biyoloji', 'tarih', 'cografya', 'felsefe',
  'lise-matematik', 'lise-ingilizce', 'lise-din', 'lise-beden', 'lise-gorsel', 'lise-muzik', 'lise-bilisim',
];
const BOS = {};

// MEB planlarının çoğunda (matematik, fen, Türkçe, sosyal…) ünite / tema adı `content` alanında, `unit` boş; İngilizce ve
// DKAB'de `unit` dolu (oradaki `content` içerik çerçevesi / konu). Uygulamanın her yeri ünite adını `unit`ten okur: kısa
// `content` ünite adına taşınır. Geçiş haftasında iki ünite alt alta gelir ("A\nB") — ikisi de yazılır.
function normalize(all) {
  const out = {};
  for (const g of Object.keys(all || {})) {
    out[g] = all[g].map((w) => {
      const c = String(w.content || '').trim();
      if (w.unit || !c || c.length > 160) return w;
      const { content, ...rest } = w;
      return { ...rest, unit: c.replace(/\s*\n\s*/g, ' / ') };
    });
  }
  return out;
}

const ham = new Map(); // branş → indirilen ham plan
const norm = new Map();
const normAlt = new Map();
const yukleniyor = new Map();
const dinleyiciler = new Set();
let surum = 0;

export const planlarDegisince = (fn) => {
  dinleyiciler.add(fn);
  return () => dinleyiciler.delete(fn);
};
// Plan inince yeniden çizilmesi gereken bileşenler için: döner bir sayı (her yeni planda artar).
export function usePlanSurumu() {
  const [s, setS] = useState(surum);
  useEffect(() => {
    setS(surum);
    return planlarDegisince(setS);
  }, []);
  return s;
}

// İnemeyen planlar YENİDEN denenir (2026-12-02): eskiden ilk indirme başarısız olunca (internet o an yok / yavaş)
// hiçbir şey yeniden denemiyordu, ana kart uygulama kapatılıp açılana kadar "yıllık planı yüklü değil" diyordu
// (DKAB öğretmeni gördü). Artık artan aralıkla (10 sn → en çok 2 dk) ve uygulama öne gelince yeniden denenir.
const hatali = new Map(); // branş → { deneme, zamanlayici }
const bildir = () => {
  surum++;
  dinleyiciler.forEach((fn) => fn(surum));
};
function yenidenDene(branchId) {
  const h = hatali.get(branchId) || { deneme: 0, zamanlayici: null };
  if (h.zamanlayici) clearTimeout(h.zamanlayici);
  const bekle = Math.min(120000, 10000 * 2 ** Math.min(h.deneme, 4));
  h.deneme++;
  h.zamanlayici = setTimeout(() => {
    h.zamanlayici = null;
    planYukle(branchId);
  }, bekle);
  hatali.set(branchId, h);
}
let appStateKuruldu = false;
function appStateKur() {
  if (appStateKuruldu) return;
  appStateKuruldu = true;
  try {
    AppState.addEventListener('change', (s) => {
      if (s === 'active') [...hatali.keys()].forEach((b) => planYukle(b));
    });
  } catch (e) {
    // AppState yoksa zamanlayıcı yeter
  }
}

// Planın durumu (ana kart doğru mesajı yazsın): 'var' | 'iniyor' | 'hata' | 'yok' (bu dersin MEB planı yok).
export function planDurumu(branchId) {
  if (!branchId || !PLANLI_BRANSLAR.includes(branchId)) return 'yok';
  if (ham.has(branchId)) return 'var';
  if (hatali.has(branchId)) return 'hata'; // inemedi, arka planda yeniden deneniyor
  return 'iniyor';
}

// Branşın planını indir (telefonda varsa oradan). Döner ham plan ya da null (internet yok, kopya yok).
export function planYukle(branchId) {
  if (!branchId || !PLANLI_BRANSLAR.includes(branchId)) return Promise.resolve(null);
  if (ham.has(branchId)) return Promise.resolve(ham.get(branchId));
  appStateKur();
  if (!yukleniyor.has(branchId)) {
    yukleniyor.set(
      branchId,
      icerikAl(`plan/${branchId}.json`).then((v) => {
        yukleniyor.delete(branchId);
        if (v) {
          const h = hatali.get(branchId);
          if (h && h.zamanlayici) clearTimeout(h.zamanlayici);
          hatali.delete(branchId);
          ham.set(branchId, v);
          norm.delete(branchId);
          normAlt.delete(branchId);
          bildir();
        } else {
          const ilk = !hatali.has(branchId);
          yenidenDene(branchId);
          if (ilk) bildir(); // ana kart "indirilemedi" yazsın
        }
        return v || null;
      })
    );
  }
  return yukleniyor.get(branchId);
}

// Sınıf öğretmeni (branş 'sinif'): planlar alt derse göre — { turkce: { 1: weeks, … }, matematik: {…}, … }.
// MEB 2026-2027 ilkokul çerçeve planlarından: Türkçe 1–4, Matematik 1–4, Hayat Bilgisi 1–3, Görsel, Müzik, Beden 1–4,
// Fen 3–4, Sosyal 4, İHVD 4, DKAB 4; İngilizce 2–4 (ingilizce planının 2–4. sınıfları, uret.mjs sinif.json'a katar).
// Trafik, Rehberlik, Serbest Etkinlikler YOK (öğretmen yükler).
export function mebPlanlariAlt(branchId) {
  if (branchId !== 'sinif') return BOS;
  if (!ham.has('sinif')) {
    if (!hatali.has('sinif')) planYukle('sinif'); // inemediyse zamanlayıcı yeniden dener (her çizimde değil)
    return BOS;
  }
  if (!normAlt.has('sinif')) {
    const h = ham.get('sinif');
    const out = {};
    for (const alt of Object.keys(h)) out[alt] = normalize(h[alt]);
    normAlt.set('sinif', out);
  }
  return normAlt.get('sinif');
}

export function mebPlans(branchId) {
  if (!branchId || branchId === 'sinif' || !PLANLI_BRANSLAR.includes(branchId)) return BOS;
  if (!ham.has(branchId)) {
    if (!hatali.has(branchId)) planYukle(branchId);
    return BOS;
  }
  if (!norm.has(branchId)) norm.set(branchId, normalize(ham.get(branchId)));
  return norm.get(branchId);
}
