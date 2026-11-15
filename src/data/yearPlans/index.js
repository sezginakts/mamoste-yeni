// MEB 2026-2027 çerçeve yıllık planları (tymm.meb.gov.tr, Din Kültürü: dogm.meb.gov.tr).
// Her branş: { [sınıf]: weeks[] } — haftalar teacher/yearPlan.js parseYearPlan biçiminde.
// Öğretmen kendi planını yüklerse o düzey için bunun yerine geçer (PlanContext).
//
// UYGULAMAYA GÖMÜLÜ DEĞİL (≈4 MB): kaynak icerik/plan/<branş>.json → node tools/icerik/uret.mjs → yayın sitesi
// (icerik/v1/plan/). Uygulama öğretmenin DERSLERİNİN planını indirir, telefonda saklar (utils/icerik.js); yeni yılın
// planı derleme gerekmeden gelir. mebPlans() senkron kalır: plan inmemişse {} döner ve indirmeyi başlatır; inince
// planlarDegisince / usePlanSurumu ile ekranlar yeniden çizilir. Beklemesi gereken iş (ör. tekrar takvimi) planYukle'yi bekler.
import { useEffect, useState } from 'react';
import { icerikAl } from '../../utils/icerik';

export const MEB_PLAN_YEAR = '2026-2027';

// Planı olan branşlar (icerik/plan/ dosyaları). Sınıf öğretmeni: sinif.json = { altDers: { düzey: weeks } }.
export const PLANLI_BRANSLAR = ['ingilizce', 'teknoloji-tasarim', 'turkce', 'matematik', 'fen', 'sosyal', 'inkilap', 'din', 'gorsel', 'muzik', 'beden', 'bilisim', 'sinif'];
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

// Branşın planını indir (telefonda varsa oradan). Döner ham plan ya da null (internet yok, kopya yok).
export function planYukle(branchId) {
  if (!branchId || !PLANLI_BRANSLAR.includes(branchId)) return Promise.resolve(null);
  if (ham.has(branchId)) return Promise.resolve(ham.get(branchId));
  if (!yukleniyor.has(branchId)) {
    yukleniyor.set(
      branchId,
      icerikAl(`plan/${branchId}.json`).then((v) => {
        yukleniyor.delete(branchId);
        if (v) {
          ham.set(branchId, v);
          norm.delete(branchId);
          normAlt.delete(branchId);
          surum++;
          dinleyiciler.forEach((fn) => fn(surum));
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
    planYukle('sinif');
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
    planYukle(branchId);
    return BOS;
  }
  if (!norm.has(branchId)) norm.set(branchId, normalize(ham.get(branchId)));
  return norm.get(branchId);
}
