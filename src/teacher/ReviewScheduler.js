// Otomatik tekrar soruları için ders takvimi (öğretmen uygulaması, görünmez bileşen).
// Ders programı ve yıllık plan cihazdadır; sunucu bunları bilmez. Bu bileşen otomatik tekrarı açık her sınıf için
// önümüzdeki 14 günün derslerini (bitiş anı + o dersin öğrenme çıktıları) sunucuya yazar (review_schedule).
// Ders bitince sunucu (run_review_schedule, 10 dakikada bir) havuzdan bu çıktıların sorularını seçip ödev açar.
// Tatil günleri atlanır; ders saatleri girilmemiş derse tekrar gönderilemez (bitiş anı bilinmiyor).
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { useRole } from '../context/RoleContext';
import { useTeacher } from './TeacherContext';
import { useDesk } from './DeskContext';
import { usePlans } from './PlanContext';
import { mebPlans } from '../data/yearPlans';
import { weekForDay } from './yearPlan';
import { outcomesForLesson } from './planUi';
import { ciktilarOf, uniteNo } from './konuAgaci';
import { BANK_DERSLER } from './bank';
import { cloudSetReviewSchedule } from './cloud';
import { dayKey } from '../utils/helpers';
import { tatilBilgisi } from './evrak/takvim';

const GUN = 14;
const sinifNo = (cls) => +((String((cls && cls.name) || '').match(/^\s*(\d{1,2})/) || [])[1] || 0);
const sonImza = {}; // sınıf → son yüklenen takvim (aynıysa yeniden yazılmaz)

// Bir sınıfın önümüzdeki derslerinin tekrar takvimi.
export function reviewRows(cls, desk, weeks, now = new Date()) {
  const ders = cls.branch;
  const dersleri = desk
    .weekLessons(ders)
    .filter((l) => (l.label && String(l.label).trim() === String(cls.name).trim()) || (!l.label && l.classId === cls.id));
  if (!dersleri.length || !weeks || !weeks.length) return [];
  const grade = sinifNo(cls) || dersleri[0].grade;
  const rows = [];
  for (let i = 0; i < GUN; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    const wd = d.getDay();
    if (wd === 0 || wd === 6 || tatilBilgisi(d)) continue;
    const wf = weekForDay(weeks, dayKey(d));
    const w = wf && wf.status === 'now' ? wf.week : null;
    if (!w || w.holiday) continue;
    dersleri
      .filter((l) => l.day === wd && l.end)
      .forEach((l) => {
        const [h, m] = String(l.end).split(':').map(Number);
        const at = new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m);
        if (!(at > now)) return;
        const { lines } = outcomesForLesson(w, l.idx, l.count);
        let kodlar = [...new Set(lines.flatMap((x) => ciktilarOf(x).map((c) => c.kod)))];
        if (!kodlar.length) {
          const no = uniteNo(w.unit);
          if (no) kodlar = [`u:${no}`];
        }
        if (!kodlar.length) return;
        const ilk = ciktilarOf(lines[0] || '')[0];
        const konu = ilk ? ilk.ad.split(/[.;]/)[0] : String(w.unit || '').replace(/^\s*\d+\s*\.?\s*(ÜNİTE\s*:?)?\s*/i, '');
        rows.push({ at: at.toISOString(), ders, sinif: grade, ciktilar: kodlar.slice(0, 20), baslik: `Tekrar: ${konu}`.slice(0, 80) });
      });
  }
  return rows;
}

export default function ReviewScheduler() {
  const { role, branchId } = useRole();
  const t = useTeacher();
  const desk = useDesk();
  const plans = usePlans();
  const [tick, setTick] = useState(0);

  // Uygulama öne geldikçe ve 6 saatte bir yeniden bakılır (takvim 14 gün ileriye kayar).
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => s === 'active' && setTick((x) => x + 1));
    const iv = setInterval(() => setTick((x) => x + 1), 6 * 3600 * 1000);
    return () => {
      sub.remove();
      clearInterval(iv);
    };
  }, []);

  useEffect(() => {
    if (role !== 'teacher' || !t.cloudOn || !desk.loaded) return undefined;
    const zaman = setTimeout(async () => {
      for (const cls of t.allClasses || []) {
        if (!cls.rid || !cls.review || !cls.review.on || !BANK_DERSLER.includes(cls.branch)) continue;
        const grade = sinifNo(cls);
        const p = cls.branch === branchId ? plans.planForGrade(grade) : null;
        const weeks = (p && p.weeks) || (mebPlans(cls.branch) || {})[grade] || [];
        const rows = reviewRows(cls, desk, weeks);
        const imza = JSON.stringify(rows);
        if (sonImza[cls.rid] === imza) continue;
        try {
          await cloudSetReviewSchedule(cls.rid, rows);
          sonImza[cls.rid] = imza;
        } catch {
          // Sunucuda tablo yoksa ya da bağlantı yoksa sonraki turda yeniden denenir.
        }
      }
    }, 3000);
    return () => clearTimeout(zaman);
  }, [role, t.cloudOn, t.allClasses, desk, plans, branchId, tick]);

  return null;
}
