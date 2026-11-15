// Öğretmenin yıllık planları — SADECE bu cihazda, her branşın ayrı (utils/branchStore). Her plan: { id, grade (5, 6, 7…), name, file, importedAt, weeks: [...] }.
// Branşın MEB çerçeve planları (data/yearPlans) hazır gelir: { builtin: true }. Öğretmen o düzeye kendi planını
// yüklerse MEB planı gizlenir; kendi planını silerse MEB planı geri gelir.
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { shortId } from '../utils/codec';
import { getBranchItem, setBranchItem } from '../utils/branchStore';
import { useRole } from '../context/RoleContext';
import { mebPlans, mebPlanlariAlt, MEB_PLAN_YEAR, usePlanSurumu, planYukle } from '../data/yearPlans';
import { altDersOf, altDersli } from '../data/sinifDersleri';

// Sınıf öğretmeni: aynı düzeyde her alt dersin (Türkçe, Matematik…) AYRI planı olur → plan kimliği düzey + alt ders.
// Diğer branşlarda alt yok, her düzeye bir plan (eskisi gibi).
const planAnahtari = (grade, alt) => `${grade || ''}|${alt || ''}`;
const planAdi = (grade, alt) => `${grade}. Sınıf${altDersOf(alt) ? ` · ${altDersOf(alt).name}` : ''}`;

const KEY = '@ingapp/teacher/v1/plans';
const Ctx = createContext(null);

export function PlanProvider({ children }) {
  const [plans, setPlans] = useState([]); // öğretmenin yüklediği planlar
  const { branchId, branch, myBranches } = useRole();
  // MEB planları sitesinden iner (data/yearPlans): öğretmenin bütün derslerininki önceden indirilir, inince yeniden hesaplanır.
  const planSurumu = usePlanSurumu();
  useEffect(() => {
    [branchId, ...(myBranches || [])].forEach((b) => planYukle(b));
  }, [branchId, (myBranches || []).join()]);
  const [loadedFor, setLoadedFor] = useState(null); // hangi branşın planları yüklü
  const loaded = !branchId || loadedFor === branchId;

  useEffect(() => {
    if (!branchId) return undefined;
    let live = true;
    (async () => {
      let list = [];
      try {
        const raw = await getBranchItem(KEY, branchId);
        if (raw) list = JSON.parse(raw);
      } catch (e) {
        console.warn('yıllık plan okunamadı', e);
      }
      if (!live) return;
      setPlans(list);
      setLoadedFor(branchId);
    })();
    return () => {
      live = false;
    };
  }, [branchId]);

  const save = (next) => {
    setPlans(next);
    setBranchItem(KEY, branchId, JSON.stringify(next)).catch((e) => console.warn('yıllık plan kaydedilemedi', e));
  };

  // Branşın MEB planları; öğretmenin yüklediği bir düzey varsa o düzeyinki alınmaz.
  const builtin = useMemo(() => {
    if (!branchId) return [];
    const grades = (branch && branch.grades) || [];
    // Sınıf öğretmeni: her alt dersin (Türkçe, Matematik…) her düzeyi ayrı MEB planı.
    const altlar = mebPlanlariAlt(branchId);
    if (Object.keys(altlar).length) {
      return Object.entries(altlar).flatMap(([alt, gs]) =>
        Object.keys(gs)
          .map(Number)
          .filter((g) => !grades.length || grades.includes(g))
          .map((g) => ({ id: `meb-${branchId}-${alt}-${g}`, grade: g, alt, name: planAdi(g, alt), file: `MEB ${MEB_PLAN_YEAR} çerçeve yıllık planı`, builtin: true, weeks: gs[g] }))
      );
    }
    const all = mebPlans(branchId);
    return Object.keys(all)
      .map(Number)
      .filter((g) => !grades.length || grades.includes(g))
      .map((g) => ({ id: `meb-${branchId}-${g}`, grade: g, name: `${g}. Sınıf`, file: `MEB ${MEB_PLAN_YEAR} çerçeve yıllık planı`, builtin: true, weeks: all[g] }));
  }, [branchId, branch, planSurumu]);
  const shown = useMemo(() => {
    const own = new Set(plans.filter((p) => p.grade).map((p) => planAnahtari(p.grade, p.alt)));
    return [...plans, ...builtin.filter((b) => !own.has(planAnahtari(b.grade, b.alt)))].sort((a, b) => (a.grade || 99) - (b.grade || 99) || String(a.name).localeCompare(String(b.name), 'tr'));
  }, [plans, builtin]);

  const value = useMemo(
    () => ({
      loaded,
      plans: shown,
      // Aynı sınıf düzeyinde (sınıf öğretmeninde: aynı düzey + aynı ders) plan varsa yenisi onun yerine geçer.
      addPlan: ({ grade, alt, name, file, weeks }) => {
        const plan = { id: shortId(), grade: grade || null, ...(alt ? { alt } : {}), name: grade ? planAdi(grade, alt) : (name || '').trim() || 'Yıllık plan', file, importedAt: Date.now(), weeks };
        const rest = grade ? plans.filter((p) => planAnahtari(p.grade, p.alt) !== planAnahtari(grade, alt)) : plans;
        save([...rest, plan].sort((a, b) => (a.grade || 99) - (b.grade || 99)));
        return plan.id;
      },
      // alt: sınıf öğretmeninin dersi (ders programı hücresindeki lesson.alt) → yalnız o dersin planı.
      // alt verilmezse (sınıf ekranı, evrak, eski hücre) alt dersi olmayan plan, yoksa o düzeyin ilk planı.
      planForGrade: (grade, alt) => {
        if (!grade) return null;
        const ayni = shown.filter((p) => p.grade === grade);
        if (alt) return ayni.find((p) => p.alt === alt) || null;
        // Branş öğretmeninde alt'lı plan yalnız Rehberlik planıdır: dersin kendi saatinde açılmaz.
        return ayni.find((p) => !p.alt) || (altDersli(branchId) ? ayni[0] : null) || null;
      },
      removePlan: (id) => save(plans.filter((p) => p.id !== id)),
    }),
    [plans, shown, loaded, branchId]
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function usePlans() {
  const c = useContext(Ctx);
  if (!c) throw new Error('usePlans, PlanProvider içinde kullanılmalı');
  return c;
}
