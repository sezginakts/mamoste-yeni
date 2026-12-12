// Öğretmenin masası — SADECE bu cihazda: haftalık ders programı + ders saatleri + kişisel notlar / hatırlatıcılar.
// Her branşın kendi programı, saatleri ve notları vardır (utils/branchStore).
//
// Ders:   lessons['<gün>-<ders>'] = { classId|null, grade, label }   gün: 1 = Pazartesi … 5 = Cuma
// Saat:   schedules = { a: { name, periods: [{ start, end }, …] }, b: { … } } — iki okulun saat düzeni ayrı tutulur.
// Gün→düzen: daySchedule = { 1:'a', … 5:'b' } — hangi gün hangi okulun saatleri geçerli.
//         Tek haftalık program vardır; okul ayrımı yalnız saatlerdedir.
// Not:    { id, text, color, remind: 'YYYY-MM-DD'|null, time: 'HH:MM'|null, done, at, nid, ses?: { uri, sure } }
//         text boş olabilir (yalnız sesli not); ses kaydı teacher/sesliNot.js ile cihazda saklanır.
// Zil:    bell = { mode: 'off' | 'mine' | 'all', end: ders bitişinde de çalsın } → utils/bell (haftalık bildirimler)
import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { usePremium } from '../premium/premium';
import { shortId } from '../utils/codec';
import { useRole } from '../context/RoleContext';
import { getBranchItem } from '../utils/branchStore';
import { AppState } from 'react-native';
import { bellTimes, scheduleBells, bellsDated, clearBellNotifications, setZilSesi } from '../utils/bell';
import { scheduleReminder, cancelReminder } from '../utils/notify';
import { sesiSakla, sesiSil } from './sesliNot';

const TT_KEY = '@ingapp/teacher/v1/timetable'; // ESKİ (branşa özel): yalnız migration için okunur
const PERIODS_KEY = '@ingapp/teacher/v1/periods'; // ESKİ: yalnız migration için okunur
const SCHEDULES_KEY = '@ingapp/teacher/v1/schedules'; // ESKİ: yalnız migration
const DAYSCHED_KEY = '@ingapp/teacher/v1/day-schedule'; // ESKİ: yalnız migration
const NOTES_KEY = '@ingapp/teacher/v1/notes'; // ESKİ: yalnız migration
const BELL_KEY = '@ingapp/teacher/v1/bell'; // ESKİ: yalnız migration
// YENİ: ders programı TEK (öğretmenin bütün dersleri aynı programda); branşa göre değişmez.
const S_TT = '@ingapp/teacher/shared/timetable';
const S_SCHED = '@ingapp/teacher/shared/schedules';
const S_DAY = '@ingapp/teacher/shared/day-schedule';
const S_NOTES = '@ingapp/teacher/shared/notes';
const S_BELL = '@ingapp/teacher/shared/bell';
const S_ACTIVE = '@ingapp/teacher/shared/active-schedule'; // seçili saat düzeni ('a' | 'b')
// Saklanan hücreler: listeden çıkarılmış bir dersin hücresinin yerine başka ders konunca eski hücre buraya alınır
// (silinmez). [{ id, key: '<gün>-<ders>', lesson, at }] — bkz. "Ders listesi ve saklanan hücreler" aşağıda.
const S_PARKED = '@ingapp/teacher/shared/parked';
const DEFAULT_BELL = { mode: 'off', end: true };
const Ctx = createContext(null);

const DEFAULT_PERIODS = Array.from({ length: 7 }, () => ({ start: '', end: '' }));
const SCHED_IDS = ['a', 'b'];
const DEFAULT_DAY = { 1: 'a', 2: 'a', 3: 'a', 4: 'a', 5: 'a' };
const bosSaatlar = (n) => Array.from({ length: n }, () => ({ start: '', end: '' }));
const DEFAULT_SCHEDULES = { a: { name: '1. Okul', periods: bosSaatlar(7) }, b: { name: '2. Okul', periods: bosSaatlar(7) } };

export const weekdayOf = (d = new Date()) => ((d.getDay() + 6) % 7) + 1; // Pzt=1 … Paz=7
// Sınıf adından düzey: "7-B" -> 7
export const gradeOfName = (name) => {
  const m = String(name || '').match(/^\s*(\d{1,2})/);
  return m ? +m[1] : null;
};

const toMin = (t) => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(t || '');
  return m ? +m[1] * 60 + +m[2] : null;
};
const toHHMM = (min) => `${String(Math.floor(min / 60) % 24).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;

// Hızlı ayar: ilk ders başlangıcı + ders süresi + teneffüs (+ öğle arası) -> tüm ders saatleri.
// lunchAfter: kaçıncı dersten sonra öğle arası (0 = yok), lunch: dakika.
export function buildPeriods({ count, first, lesson, rest, lunchAfter, lunch }) {
  let t = toMin(first);
  if (t == null) return null;
  const out = [];
  for (let i = 1; i <= count; i++) {
    out.push({ start: toHHMM(t), end: toHHMM(t + lesson) });
    t += lesson + (i === lunchAfter && lunch ? lunch : rest);
  }
  return out;
}

// Öğle arası öğretmenin SEÇİMİDİR: schedules[k].ogle = kaçıncı dersten sonra (0 = yok), okul başına
// Ders Programı → "Saatleri ayarla"da girilir (pencere bu değerle açılır, uygulayınca buraya yazılır).
// Seçim hiç yapılmamışsa (eski kayıt) bir kez saatlerden tahmin edilir: en uzun boşluk ≥ 30 dk, öbür teneffüslerden
// ≥ 10 dk uzun ve 11:00–14:00 arasında başlıyorsa. Döner: kaçıncı dersten sonra (1…), yoksa 0.
export function ogleOf(sched) {
  if (!sched) return 0;
  const n = (sched.periods || []).length;
  const o = sched.ogle != null ? sched.ogle : ogleTahmin(sched.periods);
  return Number.isInteger(o) && o > 0 && o < n ? o : 0;
}

function ogleTahmin(periods) {
  const ps = Array.isArray(periods) ? periods : [];
  const bosluklar = [];
  for (let i = 0; i < ps.length - 1; i++) {
    const e = toMin(ps[i] && ps[i].end);
    const s = toMin(ps[i + 1] && ps[i + 1].start);
    if (e != null && s != null && s >= e) bosluklar.push({ sonra: i + 1, dk: s - e, bas: e });
  }
  if (bosluklar.length < 2) return 0;
  const enUzun = bosluklar.reduce((m, b) => (b.dk > m.dk ? b : m));
  const enKisa = Math.min(...bosluklar.map((b) => b.dk));
  const ogleSaati = enUzun.bas >= 11 * 60 && enUzun.bas <= 14 * 60;
  return ogleSaati && enUzun.dk >= 30 && enUzun.dk - enKisa >= 10 ? enUzun.sonra : 0;
}

// Şu an hangi ders? Döner { period, status: 'now' | 'next' } ya da null (gün bitti / saat yok).
export function periodAt(periods, date = new Date()) {
  const now = date.getHours() * 60 + date.getMinutes();
  for (let i = 0; i < periods.length; i++) {
    const s = toMin(periods[i].start);
    const e = toMin(periods[i].end);
    if (s == null || e == null) continue;
    if (now >= s && now < e) return { period: i + 1, status: 'now' };
    if (now < s) return { period: i + 1, status: 'next' };
  }
  return null;
}

// Kayıtlı veriyi güvenli biçime getir: iki düzen de var, saatler {start,end}.
function duzenle(sched) {
  const out = {};
  SCHED_IDS.forEach((id) => {
    const s = (sched && sched[id]) || {};
    const periods = Array.isArray(s.periods) && s.periods.length ? s.periods : bosSaatlar(7);
    out[id] = {
      name: String(s.name || (id === 'a' ? '1. Okul' : '2. Okul')),
      periods: periods.map((p) => ({ start: (p && p.start) || '', end: (p && p.end) || '' })),
    };
    if (Number.isInteger(s.ogle) && s.ogle >= 0) out[id].ogle = s.ogle; // öğle arası: kaçıncı dersten sonra (0 = yok)
  });
  return out;
}
// Ders listesi ve saklanan hücreler (öğretmenin SON ayarı geçerli, hiçbir şey kendiliğinden silinmez):
// - Ekranda yalnız listedeki derslerin hücreleri görünür; listeden çıkan dersin hücresi yerinde saklı durur.
// - Saklı hücrenin saatine yeni ders konursa saklı hücre "parked"a alınır.
// - Ders listeye geri gelince: saati boşsa (ya da orada yine saklı bir ders varsa) hücre kendiliğinden yerine döner;
//   saatte görünen bir ders varsa o kalır (son ayar), geri gelen hücre "çakışan ders" olarak bekler —
//   öğretmen "Bunu koy" / "Sil" der ya da o saati elle değiştirir (o zaman çakışma düşer).
export const dersGorunur = (l, liste) => !l || !l.ders || !liste || !liste.length || liste.includes(l.ders);

export function yerlestir(lessons, parked, liste) {
  if (!liste || !liste.length || !parked.length) return null;
  const L = { ...lessons };
  let P = [...parked];
  let degisti = false;
  // En yeni saklanan önce: aynı saate birden çok hücre düşerse sonuncusu yerleşir.
  [...parked].sort((a, b) => (b.at || 0) - (a.at || 0)).forEach((p) => {
    if (!dersGorunur(p.lesson, liste) || !P.includes(p)) return;
    const occ = L[p.key];
    if (occ && dersGorunur(occ, liste)) return; // saatte görünen ders var: çakışma, bekler
    L[p.key] = p.lesson;
    P = P.filter((x) => x !== p);
    if (occ) P.push({ id: shortId(), key: p.key, lesson: occ, at: Date.now() }); // oradaki saklı ders yer değiştirir
    degisti = true;
  });
  return degisti ? { lessons: L, parked: P } : null;
}

function gunDuzeni(map) {
  const out = { ...DEFAULT_DAY };
  if (map && typeof map === 'object') {
    for (let d = 1; d <= 5; d++) if (SCHED_IDS.includes(map[d])) out[d] = map[d];
    for (let d = 6; d <= 7; d++) if (SCHED_IDS.includes(map[d])) out[d] = map[d];
  }
  return out;
}

export function DeskProvider({ children }) {
  const [lessons, setLessons] = useState({});
  const [schedules, setSchedulesState] = useState(DEFAULT_SCHEDULES);
  const [daySchedule, setDayScheduleState] = useState(DEFAULT_DAY);
  // Seçili saat düzeni (1. / 2. okul): Ders Programı ekranında seçilir, KALICIDIR; ana sayfadaki programın saat
  // sütunu da bu düzenin saatlerini gösterir. Öğretmen değiştirene kadar aynı kalır.
  const [activeSchedule, setActiveScheduleState] = useState('a');
  useEffect(() => {
    AsyncStorage.getItem(S_ACTIVE)
      .then((v) => {
        if (SCHED_IDS.includes(v)) setActiveScheduleState(v);
      })
      .catch(() => {});
  }, []);
  const setActiveSchedule = (k) => {
    if (!SCHED_IDS.includes(k)) return;
    setActiveScheduleState(k);
    AsyncStorage.setItem(S_ACTIVE, k).catch(() => {});
  };
  const [notes, setNotes] = useState([]);
  const [bell, setBellState] = useState(DEFAULT_BELL);
  const { branchId, myBranches } = useRole();
  const [parked, setParked] = useState([]);
  const [sharedLoaded, setSharedLoaded] = useState(false);
  // Branş seçilmemişken (seçim ekranı) beklenecek bir şey yok.
  const loaded = !branchId || sharedLoaded;

  useEffect(() => {
    if (!branchId || sharedLoaded) return undefined;
    let live = true;
    (async () => {
      let d = { lessons: {}, schedules: DEFAULT_SCHEDULES, daySchedule: DEFAULT_DAY, notes: [], bell: DEFAULT_BELL, parked: [] };
      try {
        const [stt, ssc, sds, sns, sbl, spk] = await Promise.all([S_TT, S_SCHED, S_DAY, S_NOTES, S_BELL, S_PARKED].map((k) => AsyncStorage.getItem(k)));
        let tt = stt;
        let sc = ssc;
        let ds = sds;
        let ns = sns;
        let bl = sbl;
        if (tt == null && sc == null) {
          // İLK AÇILIŞ: eski branşa özel veriyi ortak anahtarlara taşı (veri kaybı olmasın).
          const [eskiTt, eskiPs, eskiSc, eskiDs, eskiNs, eskiBl] = await Promise.all([
            getBranchItem(TT_KEY, branchId),
            getBranchItem(PERIODS_KEY, branchId),
            getBranchItem(SCHEDULES_KEY, branchId),
            getBranchItem(DAYSCHED_KEY, branchId),
            getBranchItem(NOTES_KEY, branchId),
            getBranchItem(BELL_KEY, branchId),
          ]);
          tt = eskiTt;
          ns = eskiNs;
          bl = eskiBl;
          if (eskiSc) {
            sc = eskiSc;
            ds = eskiDs;
          } else {
            // Daha eski kurulum: tek periods listesi -> "1. Okul" düzeni.
            const eski = eskiPs ? JSON.parse(eskiPs) : null;
            const periods = Array.isArray(eski) && eski.length ? eski : bosSaatlar(7);
            const sched = { a: { name: '1. Okul', periods }, b: { name: '2. Okul', periods: bosSaatlar(periods.length) } };
            sc = JSON.stringify(duzenle(sched));
            ds = JSON.stringify(DEFAULT_DAY);
          }
          // Taşınan veriyi ortak anahtarlara yaz.
          if (tt != null) AsyncStorage.setItem(S_TT, tt).catch(() => {});
          if (ns != null) AsyncStorage.setItem(S_NOTES, ns).catch(() => {});
          if (bl != null) AsyncStorage.setItem(S_BELL, bl).catch(() => {});
          AsyncStorage.setItem(S_SCHED, sc).catch(() => {});
          AsyncStorage.setItem(S_DAY, ds).catch(() => {});
        }
        const sched = sc ? JSON.parse(sc) : null;
        const daym = ds ? JSON.parse(ds) : null;
        d = {
          lessons: tt ? JSON.parse(tt) : {},
          schedules: duzenle(sched),
          daySchedule: gunDuzeni(daym),
          notes: ns ? JSON.parse(ns) : [],
          bell: bl ? { ...DEFAULT_BELL, ...JSON.parse(bl) } : DEFAULT_BELL,
          parked: (() => {
            const p = spk ? JSON.parse(spk) : [];
            return Array.isArray(p) ? p.filter((x) => x && x.key && x.lesson) : [];
          })(),
        };
      } catch (e) {
        console.warn('ders programı / notlar okunamadı', e);
      }
      if (!live) return;
      setLessons(d.lessons);
      setSchedulesState(d.schedules);
      setDayScheduleState(d.daySchedule);
      setNotes(d.notes);
      setBellState(d.bell);
      setParked(d.parked);
      setSharedLoaded(true);
    })();
    return () => {
      live = false;
    };
    // Program artık branşa bağlı değil: branş belli olunca bir kez yüklenir.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [branchId, sharedLoaded]);

  const saveLessons = (next) => {
    setLessons(next);
    AsyncStorage.setItem(S_TT, JSON.stringify(next)).catch(() => {});
  };
  const saveParked = (next) => {
    setParked(next);
    AsyncStorage.setItem(S_PARKED, JSON.stringify(next)).catch(() => {});
  };

  // Ekranda görünen hücreler: yalnız listedeki dersler (zil de yalnız onlara çalar).
  const liste = myBranches;
  const shown = useMemo(() => {
    if (!liste || !liste.length) return lessons;
    return Object.fromEntries(Object.entries(lessons).filter(([, l]) => dersGorunur(l, liste)));
  }, [lessons, liste]);
  // Çakışan dersler: listedeki bir derse ait, saatinde başka (görünen) ders olduğu için bekleyen hücreler.
  const conflicts = useMemo(
    () => parked.filter((p) => dersGorunur(p.lesson, liste) && liste && liste.length && lessons[p.key] && dersGorunur(lessons[p.key], liste)),
    [parked, lessons, liste]
  );
  // Ders listeye geri gelince saklı hücreleri yerine koy (açılışta da).
  useEffect(() => {
    if (!sharedLoaded) return;
    const r = yerlestir(lessons, parked, liste);
    if (!r) return;
    saveLessons(r.lessons);
    saveParked(r.parked);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sharedLoaded, liste]);

  // Öğretmen bir saati elle değiştirdi: o saatteki saklı (listede olmayan) ders silinmez, saklanır;
  // o saat için bekleyen çakışmalar ise düşer (son ayar geçerli).
  const setLessonManual = (key, lesson) => {
    const next = { ...lessons };
    const occ = lessons[key];
    let P = parked.filter((p) => !(p.key === key && dersGorunur(p.lesson, liste)));
    if (occ && !dersGorunur(occ, liste)) P = [...P, { id: shortId(), key, lesson: occ, at: Date.now() }];
    if (lesson) next[key] = lesson;
    else delete next[key];
    saveLessons(next);
    if (P.length !== parked.length || P.some((p, i) => p !== parked[i])) saveParked(P);
  };
  const saveSchedules = (next) => {
    setSchedulesState(next);
    AsyncStorage.setItem(S_SCHED, JSON.stringify(next)).catch(() => {});
  };
  const saveDaySchedule = (next) => {
    setDayScheduleState(next);
    AsyncStorage.setItem(S_DAY, JSON.stringify(next)).catch(() => {});
  };

  // Bir günün okulu (saat düzeni) — zil, ana kart, ana sayfa programı ve Ders Programı HEPSİ bunu kullanır:
  // - Bütün günler aynı okula bağlıysa (öğretmen günleri iki okula bölmemiş): SEÇİLİ okul (activeSchedule). Öğretmen
  //   "2. Okul"u seçip saatlerini girince zil de o saatlerle çalar (eskiden günler hep A'da kaldığı için zil 1. okulun
  //   saatleriyle çalıyordu, ana sayfa ise boş okuldan öbürüne düşüp başka saat gösteriyordu — 2026-11-27 düzeltildi).
  // - Günler bölünmüşse (ör. Pzt-Sal 1. okul, Çar-Cum 2. okul): her gün kendi okulu.
  // - O okulun saati hiç girilmemişse saati girilmiş öbür okul.
  const doluSaat = (s) => !!(s && Array.isArray(s.periods) && s.periods.some((p) => p && p.start));
  const gunlerBolunmus = [2, 3, 4, 5].some((g) => (daySchedule[g] || 'a') !== (daySchedule[1] || 'a'));
  const dayKeyFor = (day) => {
    let key = gunlerBolunmus ? daySchedule[day] || 'a' : activeSchedule;
    if (!doluSaat(schedules[key])) key = SCHED_IDS.find((k) => doluSaat(schedules[k])) || key;
    return key;
  };
  const periodsFor = (day) => (schedules[dayKeyFor(day)] || schedules.a).periods;
  // Gün başlığına dokunma: günü öbür okula geçir. Günler bölünmemişken önce bütün günler o anki okula (seçili okul)
  // yazılır, sonra dokunulan gün değişir — yoksa diğer günler sessizce A'ya düşerdi.
  const toggleDaySchedule = (day) => {
    const temel = gunlerBolunmus ? { ...daySchedule } : Object.fromEntries([1, 2, 3, 4, 5].map((g) => [g, dayKeyFor(g)]));
    const cur = temel[day] || 'a';
    saveDaySchedule({ ...temel, [day]: cur === 'a' ? 'b' : 'a' });
  };
  // 2. okulun günleri (Ders Programı → "2. Okul" yanındaki ▾ listesi): işaretli günler 2. okulun, kalanlar 1. okulun saatleri.
  // Hiç gün işaretli değilse ya da beşi birden işaretliyse günler bölünmemiş sayılır; o zaman seçili okul (activeSchedule)
  // belirler, bu yüzden seçili okul da 1. / 2. okula çekilir.
  const ikinciOkulGunleri = [1, 2, 3, 4, 5].filter((g) => (gunlerBolunmus ? daySchedule[g] || 'a' : activeSchedule) === 'b');
  const setIkinciOkulGunleri = (gunler) => {
    const set = new Set(gunler);
    saveDaySchedule(Object.fromEntries([1, 2, 3, 4, 5].map((g) => [g, set.has(g) ? 'b' : 'a'])));
    if (set.size === 0) setActiveSchedule('a');
    else if (set.size === 5) setActiveSchedule('b');
  };
  const todayPeriods = periodsFor(weekdayOf());
  const activePeriods = (schedules[activeSchedule] || schedules.a).periods;
  // extra: aynı anda kaydedilecek başka alanlar (ör. "Saatleri ayarla"dan gelen { ogle }).
  const saveActivePeriods = (list, extra) =>
    saveSchedules({ ...schedules, [activeSchedule]: { ...(schedules[activeSchedule] || {}), periods: list, ...(extra || {}) } });

  // Bir düzenin ders sayısını değiştir: yalnız o düzeni kullanan günlerde fazla dersler silinir.
  const setScheduleCount = (key, n) => {
    n = Math.max(1, Math.min(12, n));
    const list = ((schedules[key] || {}).periods || []).slice(0, n);
    while (list.length < n) list.push({ start: '', end: '' });
    saveSchedules({ ...schedules, [key]: { ...(schedules[key] || {}), periods: list } });
    const gunler = [1, 2, 3, 4, 5].filter((g) => (daySchedule[g] || 'a') === key);
    const next = Object.fromEntries(
      Object.entries(lessons).filter(([k]) => {
        const [g, p] = k.split('-').map(Number);
        return !(gunler.includes(g) && p > n);
      })
    );
    if (Object.keys(next).length !== Object.keys(lessons).length) saveLessons(next);
  };

  const setBell = (patch) => {
    const next = { ...bell, ...patch };
    setBellState(next);
    AsyncStorage.setItem(S_BELL, JSON.stringify(next)).catch(() => {});
  };

  // Zil: her gün kendi saat düzeniyle kurulur.
  const bellTimer = useRef(null);
  // Zil sesi seçimi Premium'da (premium.js): kilitliyken Klasik çalar (seçim silinmez); kilit değişince ziller yeniden kurulur.
  const { kilitli: premiumKilit } = usePremium();
  const dayPeriods = [1, 2, 3, 4, 5].map((g) => periodsFor(g));
  const bells = useMemo(
    () => (bell.mode === 'off' ? [] : bellTimes({ dayPeriods, lessons: shown, mode: bell.mode, end: true })), // ders sonu zili HEP (ayar kaldırıldı, 2026-11-27)
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [bell, schedules, daySchedule, activeSchedule, shown, premiumKilit]
  );
  // Zil sesi (bell.ses; Ayarlar → Ders Zili → Zil sesi): uygulama içinde çalan ses ve kurulan bildirimlerin sesi.
  setZilSesi(premiumKilit ? 'klasik' : bell.ses);
  const tarihliKurulu = useRef(false); // son kurulum tarihli miydi (tatil bitince haftalığa dönmek için)
  const zilKur = () => {
    tarihliKurulu.current = bellsDated(bells);
    scheduleBells(bells);
  };
  useEffect(() => {
    if (!branchId || !sharedLoaded) return undefined;
    clearTimeout(bellTimer.current);
    bellTimer.current = setTimeout(zilKur, 800);
    return () => clearTimeout(bellTimer.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bells, branchId, sharedLoaded]);
  // Uygulama açılınca / öne gelince: listede birikmiş zil bildirimleri silinir. Tarihli kurulumda (zil iPhone sınırını
  // aşınca ya da yakında tatil varsa) önümüzdeki günlerin zilleri yenilenir; tatil bitince yeniden haftalık kurulur.
  useEffect(() => {
    clearBellNotifications();
    const sub = AppState.addEventListener('change', (s) => {
      if (s !== 'active') return;
      clearBellNotifications();
      if (branchId && sharedLoaded && (tarihliKurulu.current || bellsDated(bells))) zilKur();
    });
    return () => sub.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bells, branchId, sharedLoaded]);

  const saveNotes = (fn) =>
    setNotes((prev) => {
      const next = fn(prev);
      AsyncStorage.setItem(S_NOTES, JSON.stringify(next)).catch(() => {});
      return next;
    });

  // Bir sınıfın haftadaki dersleri, gün/ders sırasıyla.
  // Aynı sınıf nasıl bulunur: önce sınıf ADI (sınıf adları benzersiz; eski kayıtlarda classId yok),
  // sonra classId, en son düzey. Yalnız düzeye bakmak 7-A ile 7-B'nin derslerini tek havuz düşürüyordu.
  // Ders (branş) de aynı olmalı: aynı sınıfa İngilizce ve Teknoloji Tasarım giriliyorsa saatleri ayrı sayılır.
  const lessonsOf = (lesson) => {
    const same = (l) => {
      if (lesson.ders && l.ders && lesson.ders !== l.ders) return false;
      // Sınıf öğretmeni: aynı sınıfın Türkçe ve Matematik saatleri ayrı sayılır (her alt dersin kendi planı var).
      if ((lesson.alt || l.alt) && lesson.alt !== l.alt) return false;
      if (lesson.label && l.label) return String(lesson.label).trim() === String(l.label).trim();
      if (lesson.classId || l.classId) return lesson.classId === l.classId;
      return l.grade === lesson.grade;
    };
    return Object.entries(shown)
      .map(([k, l]) => ({ ...l, day: +k.split('-')[0], period: +k.split('-')[1] }))
      .filter(same)
      .sort((a, b) => a.day - b.day || a.period - b.period);
  };

  const value = useMemo(
    () => ({
      loaded,
      lessons: shown, // ekranda görünen hücreler (yalnız listedeki dersler)
      conflicts, // [{ id, key, lesson }] — geri gelen dersin, saatinde başka ders olduğu için bekleyen hücreleri
      // Geriye dönük: "periods" = BUGÜNÜN saatleri.
      periods: todayPeriods,
      // Yeni: iki okul düzeni ve gün eşlemesi
      schedules,
      daySchedule,
      activeSchedule,
      setActiveSchedule,
      periodsFor,
      dayKeyFor, // günün GEÇERLİ okulu ('a' | 'b'): zil ve ekranlar bununla aynı saati kullanır
      toggleDaySchedule,
      ikinciOkulGunleri,
      setIkinciOkulGunleri,
      todayPeriods,
      setDaySchedule: (day, key) => saveDaySchedule({ ...daySchedule, [day]: SCHED_IDS.includes(key) ? key : 'a' }),
      renameSchedule: (key, name) => saveSchedules({ ...schedules, [key]: { ...schedules[key], name: String(name || '').trim() || (key === 'a' ? '1. Okul' : '2. Okul') } }),
      setSchedulePeriods: (key, list) => saveSchedules({ ...schedules, [key]: { ...schedules[key], periods: list } }),
      setSchedulePeriod: (key, i, patch) =>
        saveSchedules({ ...schedules, [key]: { ...schedules[key], periods: (schedules[key].periods || []).map((p, k) => (k === i ? { ...p, ...patch } : p)) } }),
      setScheduleCount: (key, n) => setScheduleCount(key, n),

      setLesson: (day, period, lesson) => setLessonManual(`${day}-${period}`, lesson),
      // Çakışan ders: "Bunu koy" → saatteki dersin yerine geçer (öğretmenin kararı); "Sil" → bekleyen hücre silinir.
      applyConflict: (id) => {
        const p = parked.find((x) => x.id === id);
        if (!p) return;
        saveLessons({ ...lessons, [p.key]: p.lesson });
        saveParked(parked.filter((x) => x !== p && !(x.key === p.key && dersGorunur(x.lesson, liste))));
      },
      dropConflict: (id) => saveParked(parked.filter((x) => x.id !== id)),
      // Silinmiş sınıfların hücrelerini (saklananlar dahil) temizle. known: var olan sınıf id'leri (bütün dersler).
      pruneClasses: (known) => {
        const yok = (l) => l && l.classId && !known.has(l.classId); // sınıfsız (düzey bazlı) derslere dokunma
        const stale = Object.keys(lessons).filter((k) => yok(lessons[k]));
        const P = parked.filter((p) => !yok(p.lesson));
        if (stale.length) {
          const next = { ...lessons };
          stale.forEach((k) => delete next[k]);
          saveLessons(next);
        }
        if (P.length !== parked.length) saveParked(P);
      },
      // Aşağıdakiler SEÇİLİ düzeni (Timetable ekranı) düzenler.
      setPeriod: (i, patch) => saveActivePeriods(activePeriods.map((p, k) => (k === i ? { ...p, ...patch } : p))),
      setPeriods: (list, extra) => saveActivePeriods(list, extra),
      setPeriodCount: (n) => setScheduleCount(activeSchedule, n),
      // Bir günün dersleri: [{ day, period, classId, grade, label, ders, start, end, idx, count }]
      // dersId verilirse yalnız o dersin (branşın) hücreleri; etiketsiz eski hücreler her derse sayılır.
      lessonsOnDay: (day, dersId) =>
        Object.entries(shown)
          .filter(([k, l]) => +k.split('-')[0] === day && (!dersId || !l.ders || l.ders === dersId))
          .map(([k, l]) => {
            const lesson = { ...l, day, period: +k.split('-')[1] };
            const week = lessonsOf(lesson);
            const p = periodsFor(day)[lesson.period - 1] || {};
            return { ...lesson, start: p.start || '', end: p.end || '', idx: week.findIndex((x) => x.period === lesson.period && x.day === day), count: week.length };
          })
          .sort((a, b) => a.period - b.period),
      // Haftanın bütün dersleri (Pzt→Cum, ders sırasıyla) — lessonsOnDay ile aynı alanlar.
      weekLessons: (dersId) => {
        const out = [];
        for (let day = 1; day <= 5; day++) {
          Object.entries(shown)
            .filter(([k, l]) => +k.split('-')[0] === day && (!dersId || !l.ders || l.ders === dersId))
            .map(([k, l]) => {
              const lesson = { ...l, day, period: +k.split('-')[1] };
              const week = lessonsOf(lesson);
              const p = periodsFor(day)[lesson.period - 1] || {};
              return { ...lesson, start: p.start || '', end: p.end || '', idx: week.findIndex((x) => x.period === lesson.period && x.day === day), count: week.length };
            })
            .sort((a, b) => a.period - b.period)
            .forEach((l) => out.push(l));
        }
        return out;
      },
      hasTimetable: Object.keys(shown).length > 0,

      bell,
      bells,
      setBell,

      notes,
      // ses: { uri: kaydın geçici adresi, sure } — kalıcı yere taşınır (teacher/sesliNot.js), notta `ses` olarak durur.
      addNote: async (text, remind, time, color, ses) => {
        const id = shortId();
        const sesUri = ses && ses.uri ? await sesiSakla(ses.uri, id) : null;
        const yazi = text.trim() || (sesUri ? '🎙️ Sesli not' : '');
        const nid = remind ? await scheduleReminder(remind, '📝 Hatırlatma', yazi, time) : null;
        saveNotes((p) => [{ id, text: text.trim(), color: color || 'green', remind: remind || null, time: remind && time ? time : null, done: false, at: Date.now(), nid, ...(sesUri ? { ses: { uri: sesUri, sure: ses.sure || 0 } } : {}) }, ...p]);
      },
      toggleNote: (id) =>
        saveNotes((p) =>
          p.map((n) => {
            if (n.id !== id) return n;
            if (!n.done && n.nid) cancelReminder(n.nid);
            return { ...n, done: !n.done };
          })
        ),
      removeNote: (id) =>
        saveNotes((p) => {
          const n = p.find((x) => x.id === id);
          if (n && n.nid) cancelReminder(n.nid);
          if (n && n.ses) sesiSil(n.ses.uri); // ses kaydı da silinir
          return p.filter((x) => x.id !== id);
        }),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lessons, shown, parked, conflicts, liste, schedules, daySchedule, activeSchedule, todayPeriods, notes, loaded, branchId, bell, bells]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useDesk() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useDesk, DeskProvider içinde kullanılmalı');
  return c;
}

// Bekleyen notlar: hatırlatma tarihi olanlar önce (yakın tarih başta), sonra en yeni.
export function sortNotes(notes) {
  return [...notes]
    .filter((n) => !n.done)
    .sort((a, b) => {
      if (a.remind && b.remind) return (a.remind + (a.time || '')).localeCompare(b.remind + (b.time || ''));
      if (a.remind) return -1;
      if (b.remind) return 1;
      return b.at - a.at;
    });
}
