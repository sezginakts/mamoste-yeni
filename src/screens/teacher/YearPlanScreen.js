// Yıllık plan: bugünün haftası tek bakışta (öğrenme çıktıları, etkinlikler) + plan yükleme.
import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, Alert, Platform, ActivityIndicator } from 'react-native';
import { spacing, font, radius, gradeColor, inkOn } from '../../theme';
import { useTheme } from '../../context/ThemeContext';
import { usePlans } from '../../teacher/PlanContext';
import { parseYearPlan, weekForDay, guessGrade, assignDates, parseStartDate } from '../../teacher/yearPlan';
import { pickTableFile, RosterFileError } from '../../teacher/rosterFile';
import { WeekCard, WeekDaysCard, LessonCard, PlanCalendar, unitColor, TatilSeridi } from '../../teacher/planUi';
import { tatilBilgisi } from '../../teacher/evrak/takvim';
import { useDesk, weekdayOf, periodAt } from '../../teacher/DeskContext';
import { Header, Card, SectionTitle, Field, SmallButton, Chip, formatDate, formatDateLong, confirmAction, TemaPencere, useTemaKose } from '../../teacher/ui';
import { dayKey } from '../../utils/helpers';
import { useRole } from '../../context/RoleContext';
import { mebPlans, mebPlanlariAlt, MEB_PLAN_YEAR } from '../../data/yearPlans';
import { altDersOf, altDerslerFor, altDersli, rehberlikSecilir, REHBERLIK } from '../../data/sinifDersleri';
import { branchOf } from '../../data/branches';

const GRADES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
// Dosya adından / başlığından sınıf öğretmeninin dersi: "3. Sınıf Matematik Yıllık Planı.docx" → matematik.
const ALT_IPUCU = [
  ['ihvd', /insan\s*haklar|vatanda[şs]l[ıi]k/i],
  ['trafik', /trafik/i],
  ['rehberlik', /rehberlik/i],
  ['ingilizce', /ingilizce|english/i],
  ['hayat', /hayat\s*bilgisi/i],
  ['turkce', /t[üu]rk[çc]e/i],
  ['matematik', /matemat/i],
  ['fen', /fen\s*bil/i],
  ['sosyal', /sosyal/i],
  ['din', /din\s*k[üu]lt|dkab/i],
  ['gorsel', /g[öo]rsel/i],
  ['muzik', /m[üu]zik/i],
  ['beden', /beden|oyun\s*ve\s*fiz/i],
  ['serbest', /serbest/i],
];
const altTahmin = (metin) => (ALT_IPUCU.find(([, re]) => re.test(metin || '')) || [])[0];
// Plan bu derse mi ait? Sınıf öğretmeninde düzey + alt ders (Türkçe planı Matematik saatinde açılmaz).
const planinDersi = (plan, l) => !!plan && l.grade === plan.grade && (plan.alt ? l.alt === plan.alt : l.alt !== REHBERLIK); // dersin planı Rehberlik saatinde açılmaz
const DAY_NAMES = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma'];
const DAY_SHORT = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum'];
const STATUS_LABEL ={ now: 'BU HAFTA', weekend: 'BU HAFTA (hafta sonu)', next: 'SIRADAKİ HAFTA', ended: 'PLANIN SON HAFTASI' };

export default function YearPlanScreen({ route, navigation }) {
  const { colors, shadow } = useTheme();
  const kose = useTemaKose();
  const { plans, addPlan, removePlan, planForGrade } = usePlans();
  const desk = useDesk();
  const { branchId } = useRole();
  const params = route.params || {};
  // Haftanın dersleri (ders programından). Plan her zaman TEK bir dersi gösterir:
  // bugünkü / şimdiki ders, bugün yoksa o sınıfla bir sonraki ders.
  const todayDay = weekdayOf();
  const altGerek = altDersli(branchId);
  const allWeek = desk.weekLessons(branchId).filter((l) => planForGrade(l.grade, l.alt));
  const at = periodAt(desk.todayPeriods);
  const hasTimes = desk.todayPeriods.some((p) => p.start);
  const isUpcoming = (l) => l.day > todayDay || (l.day === todayDay && (!hasTimes || (at && l.period >= at.period)));
  const pickDefault = (list) => list.find(isUpcoming) || list[0] || null;
  const keyOf = (l) => `${l.day}-${l.period}`;
  const firstLesson = params.lessonKey ? allWeek.find((l) => keyOf(l) === params.lessonKey) : pickDefault(allWeek);
  const initialPlan =
    (params.planId && plans.find((p) => p.id === params.planId)) ||
    (params.grade && planForGrade(params.grade)) ||
    (firstLesson && planForGrade(firstLesson.grade, firstLesson.alt)) ||
    plans[0];
  // Bu düzeyin bu haftaki dersleri bittiyse (ör. pazartesi dersi, bugün çarşamba) gelecek haftanın dersine geç.
  const rollsOver = (p) => {
    const gl = allWeek.filter((l) => planinDersi(p, l));
    return gl.length > 0 && !gl.some(isUpcoming);
  };
  const [planId, setPlanId] = useState(initialPlan && initialPlan.id);
  const [lessonKey, setLessonKey] = useState(firstLesson && !params.lessonKey && initialPlan && !planinDersi(initialPlan, firstLesson) ? null : firstLesson ? keyOf(firstLesson) : null);
  const [full, setFull] = useState(false); // haftanın tamamı açık mı
  const [rolled, setRolled] = useState(!params.lessonKey && !!initialPlan && rollsOver(initialPlan));
  const [offset, setOffset] = useState(rolled ? 1 : 0); // bugünün haftasına göre kaç hafta ileri/geri
  const [showAll, setShowAll] = useState(false);
  const [secTarih, setSecTarih] = useState(null); // seçili dersin takvim tarihi (planIleGit)
  const [acikHafta, setAcikHafta] = useState(null); // TÜM HAFTALAR'da açılan haftanın sırası
  const [draft, setDraft] = useState(null); // yükleme önizlemesi
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const plan = plans.find((p) => p.id === planId) || plans[0];
  const today = dayKey();
  const current = useMemo(() => (plan ? weekForDay(plan.weeks, today) : null), [plan, today]);
  const baseIndex = plan && current ? plan.weeks.indexOf(current.week) : 0;
  const index = plan ? Math.max(0, Math.min(plan.weeks.length - 1, baseIndex + offset)) : 0;
  const shown = plan ? plan.weeks[index] : null;
  const [calOpen, setCalOpen] = useState(false);
  // Kartın üstündeki çizgilerden haftanın başka bir ders saati seçildiyse (null = bugünkü/sıradaki ders).
  const [slotIdx, setSlotIdx] = useState(null);
  useEffect(() => setSlotIdx(null), [offset, planId, lessonKey]);
  // Bu düzeyin haftadaki dersleri (7-A, 7-B… farklı günler). Seçili ders yoksa bugünkü/sıradaki.
  const gradeLessons = plan ? allWeek.filter((l) => planinDersi(plan, l)) : [];
  const picked = gradeLessons.find((l) => keyOf(l) === lessonKey) || (offset === 0 ? pickDefault(gradeLessons) : gradeLessons[0]) || null;
  // GEZİNME DERS PROGRAMININ TAMAMINDA (2026-11-28, kullanıcı isteği: "7 ise 7, 5 ise 5"): önceki / sonraki ders ve
  // takvimden gün seçimi bütün düzeylerin derslerini takvim sırasıyla dolaşır; ders başka düzeydeyse o düzeyin planı açılır.
  // Ders bir TARİHE bağlanır, o tarihin plan haftası açılan planda aranır (planlar arasında hafta sırası farklı olabilir).
  const planIleGit = (l, tarih) => {
    const p = l && planForGrade(l.grade, l.alt);
    if (!p) return;
    const f = weekForDay(p.weeks, tarih);
    if (!f) return;
    const cur = weekForDay(p.weeks, today);
    const base = cur ? p.weeks.indexOf(cur.week) : 0;
    setPlanId(p.id);
    setRolled(rollsOver(p));
    setOffset(p.weeks.indexOf(f.week) - base);
    setLessonKey(keyOf(l));
    setSecTarih(tarih);
    setFull(false);
  };
  // Açılıştaki ders (bütün program): bugünkü / sıradaki; bu haftanın dersleri bittiyse gelecek haftanın ilk dersi.
  // Planında o tarihin haftası olmayan ders (tatil, ya da planda hafta yok — ör. TVT 8'de 30 Kasım) YOK sayılır:
  // gezinme onu atlar (kullanıcı kararı 2026-11-28: "öğretmen zaten o gün dersinin olmadığını biliyor", açıklama yazılmaz).
  const gecerli = (l, t) => {
    const p = planForGrade(l.grade, l.alt);
    const f = p && weekForDay(p.weeks, t);
    return !!f && f.status === 'now';
  };
  const dersAdim = (i, pzt, yon) => {
    let a = i + yon;
    let b = pzt;
    if (a < 0) {
      a = allWeek.length - 1;
      b = addDays(pzt, -7);
    } else if (a >= allWeek.length) {
      a = 0;
      b = addDays(pzt, 7);
    }
    return [a, b];
  };
  // (i, pzt)'den başlayıp yon yönünde ilk geçerli ders → [ders, tarih] (dahil: başlangıç da sayılır). En çok ~12 hafta bakar.
  const gecerliBul = (i, pzt, yon, dahil) => {
    if (!allWeek.length) return null;
    let [a, b] = dahil ? [i, pzt] : dersAdim(i, pzt, yon);
    for (let n = 0; n < allWeek.length * 12; n++) {
      const l = allWeek[a];
      const t = addDays(b, l.day - 1);
      if (gecerli(l, t)) return [l, t];
      [a, b] = dersAdim(a, b, yon);
    }
    return null;
  };
  const buPzt = haftaPazartesi(today);
  const ilkSiradaki = allWeek.findIndex(isUpcoming);
  const varsayilanBul = ilkSiradaki >= 0 ? gecerliBul(ilkSiradaki, buPzt, 1, true) : gecerliBul(0, addDays(buPzt, 7), 1, true);
  const varsayilan = varsayilanBul ? varsayilanBul[0] : null;
  const varsayilanTarih = varsayilanBul ? varsayilanBul[1] : null;
  const varsayilanPlan = varsayilan ? planForGrade(varsayilan.grade, varsayilan.alt) : null;
  // Seçili dersin GERÇEK tarihi (secTarih): planın haftasından ayrı tutulur — planda bir hafta eksikse (ör. TVT 8'de
  // 30 Kasım haftası yok) gezinme yine takvimle gider; o haftaya düşen ders atlanır (gecerli).
  const lessonDate = picked ? (secTarih && weekdayOf(new Date(secTarih + 'T00:00:00')) === picked.day ? secTarih : shown ? addDays(haftaPazartesi(shown.start), picked.day - 1) : null) : null;
  const varsayilanda = !!picked && !!varsayilan && keyOf(picked) === keyOf(varsayilan) && !!varsayilanPlan && varsayilanPlan.id === plan.id && lessonDate === varsayilanTarih;

  const gunFarki = lessonDate ? Math.round((new Date(lessonDate + 'T00:00:00') - new Date(today + 'T00:00:00')) / 86400000) : null;
  const lesson = picked
    ? {
        ...picked,
        dayName: gunFarki === 0 ? 'Bugün' : gunFarki === -1 ? 'Dün' : gunFarki === 1 ? 'Yarın' : '',
        date: lessonDate,
        upcoming: varsayilanda && gunFarki > 0,
      }
    : null;
  // Üst bantta seçili dersin tarihi bugüne göre (takvim haftasıyla; planın hafta sırası değil): BUGÜN · DÜN · YARIN ·
  // BU HAFTA · GEÇEN HAFTA · GELECEK HAFTA · 2 HAFTA SONRA…
  const haftaFarki = lessonDate
    ? Math.round((new Date(haftaPazartesi(lessonDate) + 'T00:00:00') - new Date(buPzt + 'T00:00:00')) / (7 * 86400000))
    : index - baseIndex;
  const goreceEtiket =
    gunFarki === 0 ? 'BUGÜN' : gunFarki === -1 ? 'DÜN' : gunFarki === 1 ? 'YARIN'
      : haftaFarki === 0 ? 'BU HAFTA' : haftaFarki === -1 ? 'GEÇEN HAFTA' : haftaFarki === 1 ? 'GELECEK HAFTA'
        : haftaFarki > 0 ? `${haftaFarki} HAFTA SONRA` : `${-haftaFarki} HAFTA ÖNCE`;

  // Önceki / sonraki ders: programdaki bütün dersler (gün, saat sırasıyla); haftanın sonunda öbür haftaya geçer.
  const oncekiHaftaVar = index > 0;
  const sonrakiHaftaVar = plan ? index < plan.weeks.length - 1 : false;
  const oncekiDersVar = allWeek.length > 0;
  const sonrakiDersVar = allWeek.length > 0;
  const dersGit = (yon) => {
    if (!allWeek.length) return;
    const pzt = haftaPazartesi(lessonDate || (shown && shown.start) || today);
    const cur = picked ? allWeek.findIndex((l) => keyOf(l) === keyOf(picked)) : -1;
    const r = cur < 0 ? gecerliBul(yon > 0 ? 0 : allWeek.length - 1, pzt, yon, true) : gecerliBul(cur, pzt, yon, false);
    if (r) planIleGit(r[0], r[1]);
  };
  // Önceki / sonraki hafta: aynı sınıf, aynı gün ve saatteki ders kalır.
  const haftaGit = (yon) => {
    if (picked && lessonDate) {
      // Aynı ders bir hafta önce / sonra; o haftası planda yoksa (tatil, eksik hafta) bir sonrakine.
      for (let n = 1; n <= 12; n++) {
        const t = addDays(lessonDate, 7 * yon * n);
        if (gecerli(picked, t)) return planIleGit(picked, t);
      }
      return;
    }
    if (yon < 0 ? !oncekiHaftaVar : !sonrakiHaftaVar) return;
    setOffset(index - baseIndex + yon);
    setSecTarih(null);
    setFull(false);
  };
  const bugunkuDerseDon = () => {
    if (varsayilan) planIleGit(varsayilan, varsayilanTarih);
  };

  // Takvimden seçilen gün → o günün İLK dersi (hangi sınıfsa); o gün ders yoksa haftada sonraki ders, hafta bittiyse
  // gelecek haftanın ilk dersi. Tatil günü seçilirse plan tatilden sonraki ilk haftayı verir.
  const pickDay = (k) => {
    if (!allWeek.length) {
      const found = weekForDay(plan.weeks, k);
      if (found) setOffset(plan.weeks.indexOf(found.week) - baseIndex);
      return;
    }
    const g = new Date(k + 'T00:00:00').getDay();
    const gun = g === 0 || g === 6 ? 6 : g;
    const pzt = haftaPazartesi(k);
    const i = allWeek.findIndex((x) => x.day >= gun);
    const r = i >= 0 ? gecerliBul(i, pzt, 1, true) : gecerliBul(0, addDays(pzt, 7), 1, true);
    if (r) planIleGit(r[0], r[1]);
  };

  // Açılış: belirli bir ders istenmediyse programdaki bugünkü / sıradaki derse, gerçek tarihiyle.
  useEffect(() => {
    if (!params.lessonKey && !params.planId && !params.grade && varsayilan) planIleGit(varsayilan, varsayilanTarih);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const importFile = async () => {
    setError(null);
    setBusy(true);
    try {
      const f = await pickTableFile({ replicateSpans: true });
      if (!f) return;
      const body = f.rows || String(f.text || '').split('\n').map((l) => l.split('\t'));
      // Word başlık paragrafı (yıl, sınıf) tablonun üstüne tek hücreli satır olarak eklenir.
      const rows = f.title ? [[f.title], ...body] : body;
      const res = parseYearPlan(rows);
      if (res.error) {
        setError(res.error);
        return;
      }
      setDraft({
        file: f.name,
        grade: guessGrade(f.name) || res.grade,
        alt: altGerek ? altTahmin(`${f.name} ${f.title || ''}`) : altTahmin(`${f.name} ${f.title || ''}`) === REHBERLIK ? REHBERLIK : undefined,
        weeks: res.weeks,
        undated: res.undated,
        needsStart: !!res.needsStart,
        entries: res.entries || null,
        startText: '',
      });
    } catch (e) {
      setError(e instanceof RosterFileError ? e.message : 'Dosya okunamadı. Dosyanın bozuk ya da şifreli olmadığından emin ol.');
      if (!(e instanceof RosterFileError)) console.warn('yıllık plan dosyası', e);
    } finally {
      setBusy(false);
    }
  };

  // Tarihsiz planda haftalar, girilen ilk pazartesiden sırayla tarihlenir.
  const firstMonday = draft && draft.needsStart ? parseStartDate(draft.startText) : null;
  const draftWeeks = draft ? (draft.needsStart ? (firstMonday ? assignDates(draft.entries, firstMonday) : []) : draft.weeks) : [];

  const saveDraft = () => {
    const id = addPlan({ grade: draft.grade, alt: altGerek ? draft.alt : rehberlikSecilir(branchId, draft.grade) && draft.alt === REHBERLIK ? REHBERLIK : undefined, name: draft.file.replace(/\.[^.]+$/, ''), file: draft.file, weeks: draftWeeks });
    setDraft(null);
    setPlanId(id);
    setOffset(0);
  };

  const confirmRemove = () => {
    const go = () => {
      removePlan(plan.id);
      setPlanId(null);
      setOffset(0);
    };
    // Kendi planı silinince o düzeyde MEB planı (varsa) yeniden kullanılır (PlanContext).
    const meb = plan.grade && (plan.alt ? (mebPlanlariAlt(branchId)[plan.alt] || {})[plan.grade] : mebPlans(branchId)[plan.grade]);
    const msg = `“${plan.name}” planı silinsin mi?\n\n${meb ? `${plan.grade}. sınıf için yeniden MEB'in ${MEB_PLAN_YEAR} çerçeve yıllık planı kullanılacak.` : 'Bu sınıf için MEB planı yok; ana sayfada öğrenme çıktısı görünmez.'}`;
    confirmAction({ title: 'Planı sil', message: msg, ok: 'Sil', destructive: true, onOk: go });
  };
  // Kendi planını yükleyen öğretmen yanlış/eksik bir plandan tek dokunuşla MEB planına dönebilsin (2026-11-29, kullanıcı
  // isteği). Kendi planı kaldırılınca o düzeyde MEB planı kendiliğinden kullanılır (PlanContext); MEB planı olmayan derste
  // düğme çıkmaz, yalnız "Bu planı sil" kalır.
  const mebVar = !!(plan && !plan.builtin && plan.grade && (plan.alt ? (mebPlanlariAlt(branchId)[plan.alt] || {})[plan.grade] : mebPlans(branchId)[plan.grade]));
  const mebeDon = () =>
    confirmAction({
      title: 'MEB planına dön',
      message: `Yüklediğin “${plan.name}” planı kaldırılır; ${plan.grade}. sınıf için MEB'in ${MEB_PLAN_YEAR} çerçeve yıllık planı kullanılır.\n\nKendi planını istersen sonra yeniden yükleyebilirsin.`,
      ok: 'MEB planına dön',
      onOk: () => {
        removePlan(plan.id);
        setPlanId(null);
        setOffset(0);
        setSecTarih(null);
        setDonunce(true); // plan listesi güncellenince bugünkü / sıradaki derse git (aşağıdaki etki)
      },
    });
  const [donunce, setDonunce] = useState(false);
  useEffect(() => {
    if (!donunce) return;
    setDonunce(false);
    bugunkuDerseDon();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plans]);

  // ---- Yükleme önizlemesi ----
  if (draft) {
    const first = draftWeeks[0];
    const last = draftWeeks[draftWeeks.length - 1];
    const rhbTaslak = rehberlikSecilir(branchId, draft.grade) && draft.alt === REHBERLIK;
    const replaces = draft.grade && (!altGerek || draft.alt) ? planForGrade(draft.grade, altGerek ? draft.alt : rhbTaslak ? REHBERLIK : undefined) : null;
    const canSave = !!draft.grade && (!altGerek || !!draft.alt) && draftWeeks.length > 0;
    const dersGrades = (branchOf(branchId) && branchOf(branchId).grades) || [];
    const planGrades = altGerek && dersGrades.length ? GRADES.filter((g) => dersGrades.includes(g)) : GRADES;
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <Header title="Planı kontrol et" subtitle={draft.file} onBack={() => setDraft(null)} />
        <ScrollView contentContainerStyle={{ padding: spacing.md, paddingBottom: spacing.xxl }} keyboardShouldPersistTaps="handled">
          <Card>
            <Text style={[st.label, { color: colors.textMuted }]}>BU PLAN HANGİ SINIF İÇİN?</Text>
            <View style={[st.chips, { marginTop: spacing.sm }]}>
              {planGrades.map((g) => (
                <Chip key={g} small label={`${g}. sınıf`} active={draft.grade === g} onPress={() => setDraft({ ...draft, grade: g })} />
              ))}
            </View>
            {altGerek ? (
              <>
                <Text style={[st.label, { color: colors.textMuted, marginTop: spacing.sm }]}>HANGİ DERSİN PLANI?</Text>
                <View style={[st.chips, { marginTop: spacing.sm }]}>
                  {altDerslerFor(draft.grade).map((a) => (
                    <Chip key={a.id} small label={a.name} active={draft.alt === a.id} onPress={() => setDraft({ ...draft, alt: a.id })} />
                  ))}
                </View>
                <Text style={{ color: colors.textMuted, fontSize: font.tiny, marginBottom: spacing.sm }}>
                  Her ders için planını ayrı yükle (Türkçe, Matematik, Hayat Bilgisi…). Ders programında o saate hangi dersi yazdıysan o dersin planı açılır.
                </Text>
              </>
            ) : null}
            {!altGerek && rehberlikSecilir(branchId, draft.grade) ? (
              <>
                <Text style={[st.label, { color: colors.textMuted, marginTop: spacing.sm }]}>HANGİ DERSİN PLANI?</Text>
                <View style={[st.chips, { marginTop: spacing.sm }]}>
                  <Chip small label={branchOf(branchId).name} active={draft.alt !== REHBERLIK} onPress={() => setDraft({ ...draft, alt: undefined })} />
                  <Chip small label="Rehberlik ve Yönlendirme" active={draft.alt === REHBERLIK} onPress={() => setDraft({ ...draft, alt: REHBERLIK })} />
                </View>
              </>
            ) : null}
            {replaces ? (
              <Text style={{ color: colors.warning, fontSize: font.small }}>
                {replaces.builtin
                  ? `${draft.grade}. sınıfta MEB planı yerine bu plan kullanılacak. Bu planı silersen MEB planı geri gelir.`
                  : `${draft.grade}. sınıf için yüklediğin önceki plan bununla değişecek.`}
              </Text>
            ) : null}

            {draft.needsStart ? (
              <View style={{ marginTop: spacing.md }}>
                <Text style={{ color: colors.text, fontSize: font.small, marginBottom: spacing.sm }}>
                  Bu planda haftaların tarihi yazmıyor ({draft.entries.length} hafta). Ders yılının ilk haftasının tarihini gir; haftalar sırayla tarihlenecek.
                </Text>
                <Field
                  label="İlk haftanın tarihi (gg.aa.yyyy)"
                  value={draft.startText}
                  onChangeText={(startText) => setDraft({ ...draft, startText })}
                  placeholder="ör. 07.09.2026"
                  keyboardType="numbers-and-punctuation"
                />
                {draft.startText && !firstMonday ? (
                  <Text style={{ color: colors.danger, fontSize: font.small, marginTop: -spacing.sm, marginBottom: spacing.sm }}>Tarihi gg.aa.yyyy biçiminde yaz.</Text>
                ) : null}
              </View>
            ) : null}

            {first ? (
              <View style={{ marginTop: spacing.md }}>
                <Text style={{ color: colors.text, fontWeight: '800' }}>{draftWeeks.length} hafta</Text>
                <Text style={{ color: colors.textMuted, fontSize: font.small, marginTop: 2 }}>
                  {formatDate(first.start)} – {formatDate(last.end)}
                </Text>
              </View>
            ) : null}
            {draft.undated ? (
              <Text style={{ color: colors.warning, fontSize: font.small, marginTop: 2 }}>
                {draft.undated} satırın tarihi okunamadı, bu satırlar alınmadı.
              </Text>
            ) : null}
            <SmallButton
              title={!draft.grade ? 'Önce sınıfı seç' : altGerek && !draft.alt ? 'Önce dersi seç' : !draftWeeks.length ? 'Önce tarihi gir' : 'Planı kaydet'}
              filled
              disabled={!canSave}
              onPress={saveDraft}
              style={{ marginTop: spacing.md }}
            />
          </Card>
          {draftWeeks.length ? <SectionTitle>İLK HAFTALAR</SectionTitle> : null}
          {draftWeeks.slice(0, 3).map((w, i) => (
            <WeekCard key={`${w.start}-${i}`} w={w} />
          ))}
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Header
        title="Yıllık Plan"
        subtitle={plan ? plan.name : 'Planını bir kez yükle, her gün o haftayı gör'}
        onBack={() => navigation.goBack()}
        right={plan ? <SmallButton title="＋ Plan" onPress={importFile} disabled={busy} /> : null}
      />
      <ScrollView contentContainerStyle={{ padding: spacing.md, paddingBottom: spacing.xxl }}>
        {error ? (
          <Card style={{ borderLeftWidth: 4, borderLeftColor: colors.danger }}>
            <Text style={{ color: colors.text, fontSize: font.small }}>{error}</Text>
          </Card>
        ) : null}

        {!plan ? (
          <Card onPress={busy ? null : importFile} style={{ alignItems: 'center', paddingVertical: spacing.xl }}>
            {busy ? <ActivityIndicator color={colors.accent} /> : <Text style={{ fontSize: 36 }}>📅</Text>}
            <Text style={{ color: colors.text, fontWeight: '800', fontSize: font.body, marginTop: 6 }}>
              {busy ? 'Plan okunuyor…' : 'Yıllık planı yükle'}
            </Text>
            <Text style={{ color: colors.textMuted, fontSize: font.small, textAlign: 'center', marginTop: 4 }}>
              Kullandığın yıllık planın Excel ya da Word dosyasını seç. Uygulama her gün o haftanın öğrenme çıktılarını ve etkinliklerini gösterir.
            </Text>
          </Card>
        ) : (
          <>
            {plans.length > 1 ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={st.gradeTabs}>
                {plans.map((p) => {
                  const on = p.id === plan.id;
                  const gc = gradeColor(p.grade);
                  return (
                    <Pressable
                      key={p.id}
                      onPress={() => {
                        const r = rollsOver(p);
                        setPlanId(p.id);
                        setRolled(r);
                        setOffset(r ? 1 : 0);
                        setLessonKey(null);
                        setSecTarih(null);
                        setFull(false);
                      }}
                      style={[st.gradeTab, { backgroundColor: on ? gc : colors.card, borderColor: on ? gc : colors.border }]}
                    >
                      <Text style={{ color: on ? inkOn(gc) : colors.text, fontWeight: '800', fontSize: font.small }}>{p.name}</Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            ) : null}

            {mebVar ? (
              <Pressable onPress={mebeDon} style={[st.hint, kose.kutu, { borderColor: colors.border, backgroundColor: colors.card, flexDirection: 'row', alignItems: 'center' }]} accessibilityRole="button">
                <Text style={{ color: colors.textMuted, fontSize: font.small, flex: 1 }}>📄 Kendi yüklediğin plan kullanılıyor</Text>
                <Text style={{ color: colors.accent, fontWeight: '800', fontSize: font.small }}>↺ MEB planına dön</Text>
              </Pressable>
            ) : null}
            {/* Gezgin (2026-11-28, kullanıcı isteği — ders çipleri kafa karıştırıyordu, kaldırıldı):
                1) ortadaki tarihe dokununca takvim: istenen günün dersi açılır;
                2) ‹ hafta ›: önceki / sonraki hafta (aynı gün ve saatteki ders);
                3) Önceki ders / Sonraki ders: bu düzeyin dersleri takvim sırasıyla, hafta sınırını geçerek. */}
            <TemaPencere sira={0} style={[st.navBar, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Pressable onPress={() => haftaGit(-1)} disabled={!oncekiHaftaVar} style={[st.navArrow, { backgroundColor: colors.cardSoft }, !oncekiHaftaVar && { opacity: 0.35 }]} accessibilityRole="button" accessibilityLabel="Önceki hafta">
                <Text style={[st.navArrowT, { color: colors.text }]}>‹</Text>
                <Text style={[st.navArrowAlt, { color: colors.textMuted }]}>hafta</Text>
              </Pressable>
              <Pressable onPress={() => setCalOpen(true)} style={st.navCenter} accessibilityRole="button" accessibilityLabel="Takvimden tarih seç">
                <Text style={{ color: varsayilanda ? colors.accent : colors.textMuted, fontWeight: '900', fontSize: font.tiny, letterSpacing: 1 }}>
                  {lesson ? goreceEtiket : offset === 0 ? STATUS_LABEL[current.status] : haftaFarki > 0 ? `${haftaFarki} HAFTA SONRA` : `${-haftaFarki} HAFTA ÖNCE`}
                </Text>
                <View style={st.navDateRow}>
                  <Text style={{ fontSize: 16 }}>📅</Text>
                  <Text style={{ color: colors.text, fontWeight: '800', fontSize: font.body }} numberOfLines={1}>
                    {lesson && lesson.date ? formatDateLong(lesson.date) : shown ? formatDateLong(shown.start) : '—'}
                  </Text>
                  <Text style={{ color: colors.textFaint, fontSize: 12 }}>▾</Text>
                </View>
              </Pressable>
              <Pressable onPress={() => haftaGit(1)} disabled={!sonrakiHaftaVar} style={[st.navArrow, { backgroundColor: colors.cardSoft }, !sonrakiHaftaVar && { opacity: 0.35 }]} accessibilityRole="button" accessibilityLabel="Sonraki hafta">
                <Text style={[st.navArrowT, { color: colors.text }]}>›</Text>
                <Text style={[st.navArrowAlt, { color: colors.textMuted }]}>hafta</Text>
              </Pressable>
            </TemaPencere>
            {gradeLessons.length ? (
              <View style={st.dersNav}>
                <Pressable onPress={() => dersGit(-1)} disabled={!oncekiDersVar} style={[st.dersBtn, { borderColor: colors.border, backgroundColor: colors.card }, kose.kutu, !oncekiDersVar && { opacity: 0.35 }]} accessibilityRole="button" accessibilityLabel="Önceki ders">
                  <Text style={[st.dersBtnT, { color: colors.text }]}>‹  Önceki ders</Text>
                </Pressable>
                <Pressable onPress={() => dersGit(1)} disabled={!sonrakiDersVar} style={[st.dersBtn, { borderColor: colors.border, backgroundColor: colors.card }, kose.kutu, !sonrakiDersVar && { opacity: 0.35 }]} accessibilityRole="button" accessibilityLabel="Sonraki ders">
                  <Text style={[st.dersBtnT, { color: colors.text }]}>Sonraki ders  ›</Text>
                </Pressable>
              </View>
            ) : null}
            {!varsayilanda && varsayilan ? (
              <Pressable onPress={bugunkuDerseDon} style={[st.backToday, { borderColor: colors.accent }]} accessibilityRole="button">
                <Text style={{ color: colors.accent, fontWeight: '800', fontSize: font.small }}>↺ Bugünkü derse dön</Text>
              </Pressable>
            ) : null}

            {/* Tatil ATLANMAZ, belirtilir (takvimden): bugün tatilse ya da gösterilen haftada tatil günü varsa.
                Planında tatil haftası yazmayan derslerde (ör. Teknoloji Tasarım) tatil haftasında sıradaki hafta gösterilir; bu şerit nedenini söyler. */}
            {(() => {
              if (!shown) return null;
              const bugun = offset === 0 && tatilBilgisi(today);
              if (bugun) {
                return <TatilSeridi text={`🏖️ ${bugun.etiket}`} colors={colors} />;
              }
              if (shown.holiday) return null;
              const gunler = [0, 1, 2, 3, 4].map((i) => tatilBilgisi(addDays(shown.start, i))).filter(Boolean);
              const tekil = gunler.filter((t, i) => gunler.findIndex((x) => x.bas === t.bas) === i);
              return tekil.length ? <TatilSeridi text={`🏖️ ${tekil.map((t) => t.etiket).join(' · ')}`} colors={colors} /> : null;
            })()}

            {shown ? (
              !lesson || full ? (
                <>
                  {/* Yalnız seçili sınıfın dersleri (ör. 8-C); düzeyin bütün şubeleri tek havuz değil. */}
                  <WeekDaysCard w={shown} today={today} lessons={lesson ? gradeLessons.filter((l) => l.label === lesson.label) : []} />
                  {lesson ? (
                    <Pressable onPress={() => setFull(false)} style={[st.backToday, { borderColor: colors.accent, marginTop: -spacing.sm }]}>
                      <Text style={{ color: colors.accent, fontWeight: '800', fontSize: font.small }}>▴ Derse dön</Text>
                    </Pressable>
                  ) : null}
                </>
              ) : (
                <LessonCard
                  w={shown}
                  lesson={slotIdx != null ? { idx: slotIdx, count: lesson ? lesson.count : null, label: lesson ? lesson.label : plan.name } : lesson}
                  onShowWeek={() => setFull(true)}
                  onPickSlot={(i) => setSlotIdx(i)}
                  tatil={slotIdx == null && lesson && lesson.date ? tatilBilgisi(lesson.date) : null}
                />
              )
            ) : null}
            {!lesson ? (
              <Pressable onPress={() => navigation.navigate('Timetable')} style={[st.hint, kose.kutu, { borderColor: colors.border, backgroundColor: colors.card }]}>
                <Text style={{ color: colors.text, fontSize: font.small }}>
                  🗓️{' '}
                  {desk.hasTimetable ? (
                    <>
                      <Text style={{ fontWeight: '800' }}>Ders programında {plan.grade}. sınıflara ders yok.</Text> Programa eklersen plan her gün o dersin kısmını gösterir. ›
                    </>
                  ) : (
                    <>
                      <Text style={{ fontWeight: '800' }}>Ders programını gir</Text> — plan her gün sadece o günkü dersinin kısmını göstersin. ›
                    </>
                  )}
                </Text>
              </Pressable>
            ) : null}

            <SectionTitle right={<SmallButton title={showAll ? 'Gizle' : 'Göster'} onPress={() => setShowAll(!showAll)} />}>TÜM HAFTALAR</SectionTitle>
            {showAll ? (
              <TemaPencere sira={4} style={[st.list, { backgroundColor: colors.card, borderColor: colors.border }]}>
                {/* Haftalar alt alta ("1. hafta", "2. hafta"…); dokununca o haftanın çıktıları ve ayrıntıları altında açılır. */}
                {plan.weeks.map((w, i) => {
                  const acik = acikHafta === i;
                  return (
                    <View key={`${w.start}-${i}`} style={[{ borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.border }, i === index && { backgroundColor: colors.cardSoft }]}>
                      <Pressable onPress={() => setAcikHafta(acik ? null : i)} style={[st.row, { borderBottomWidth: 0 }]} accessibilityRole="button" accessibilityState={{ expanded: acik }}>
                        <View style={[st.dot, { backgroundColor: unitColor(w) }]} />
                        <Text style={{ color: w.holiday ? colors.textMuted : colors.text, fontSize: font.body, fontWeight: i === index ? '900' : '700', flex: 1 }}>
                          {w.holiday ? '🏖️ Tatil' : w.week ? `${w.week}. hafta` : 'Hafta'}
                          {i === index ? <Text style={{ color: colors.accent, fontSize: font.tiny, fontWeight: '800' }}>  · BU HAFTA</Text> : null}
                        </Text>
                        {w.start ? <Text style={{ color: colors.textFaint, fontSize: font.tiny }}>{haftaTarihi(w)}</Text> : null}
                        <Text style={{ color: colors.textFaint, fontSize: font.small, marginLeft: 4 }}>{acik ? '▴' : '▾'}</Text>
                      </Pressable>
                      {acik ? (
                        <View style={{ paddingHorizontal: spacing.sm, paddingBottom: spacing.md }}>
                          <WeekCard w={w} />
                          <SmallButton title="Bu haftaya git" onPress={() => { setOffset(i - baseIndex); setSecTarih(null); setShowAll(false); setAcikHafta(null); }} style={{ alignSelf: 'flex-start', marginTop: spacing.sm }} />
                        </View>
                      ) : null}
                    </View>
                  );
                })}
              </TemaPencere>
            ) : null}
            {calOpen ? (
              <PlanCalendar visible weeks={plan.weeks} selected={shown && shown.start} onClose={() => setCalOpen(false)} onPick={pickDay} />
            ) : null}

            {plan.builtin ? null : mebVar ? (
              <SmallButton title="↺ MEB planına dön" onPress={mebeDon} style={{ alignSelf: 'flex-start', marginTop: spacing.lg }} />
            ) : (
              <SmallButton title="Bu planı sil" color={colors.danger} onPress={confirmRemove} style={{ alignSelf: 'flex-start', marginTop: spacing.lg }} />
            )}
          </>
        )}

        <Text style={{ color: colors.textFaint, fontSize: font.tiny, marginTop: spacing.lg }}>
          Plan dosyasında hafta sütununda tarih olmalı (ör. “08-12 Eylül” ya da “08.09.2025 - 12.09.2025”).
        </Text>
      </ScrollView>
    </View>
  );
}

const firstLine = (s) => (s || '').split('\n')[0];
// "14–18 Eyl" / "28 Eyl–2 Eki"
const AY_KISA = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
function haftaTarihi(w) {
  const a = new Date(w.start + 'T00:00:00');
  const b = w.end ? new Date(w.end + 'T00:00:00') : null;
  if (isNaN(a)) return '';
  if (!b || isNaN(b)) return `${a.getDate()} ${AY_KISA[a.getMonth()]}`;
  return a.getMonth() === b.getMonth()
    ? `${a.getDate()}–${b.getDate()} ${AY_KISA[a.getMonth()]}`
    : `${a.getDate()} ${AY_KISA[a.getMonth()]}–${b.getDate()} ${AY_KISA[b.getMonth()]}`;
}

const MONTHS_LONG = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const WEEKDAYS_LONG = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
// "21 Ekim 2026 Çarşamba"
function longDate(key) {
  const d = new Date(key + 'T00:00:00');
  return `${d.getDate()} ${MONTHS_LONG[d.getMonth()]} ${d.getFullYear()} ${WEEKDAYS_LONG[d.getDay()]}`;
}
// Tarihin haftasının pazartesisi (hafta sonu da o haftanın).
function haftaPazartesi(key) {
  const d = new Date(key + 'T00:00:00');
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return dayKey(d);
}
function addDays(key, n) {
  const d = new Date(key + 'T00:00:00');
  d.setDate(d.getDate() + n);
  return dayKey(d);
}

const st = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: spacing.sm },
  label: { fontSize: font.tiny, fontWeight: '800', letterSpacing: 1 },
  gradeTabs: { gap: spacing.sm, paddingBottom: spacing.md },
  gradeTab: { paddingHorizontal: spacing.md, paddingVertical: 8, borderRadius: radius.pill, borderWidth: 1.5 },
  navBar: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.sm, borderRadius: radius.lg, borderWidth: 1, marginBottom: spacing.md },
  navArrow: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  navArrowT: { fontSize: 24, fontWeight: '800', lineHeight: 26 },
  navArrowAlt: { fontSize: 9, fontWeight: '800', marginTop: -4 },
  dersNav: { flexDirection: 'row', gap: spacing.sm, marginTop: -spacing.xs, marginBottom: spacing.md },
  dersBtn: { flex: 1, borderWidth: 1, borderRadius: radius.md, paddingVertical: 12, alignItems: 'center' },
  dersBtnT: { fontSize: font.small, fontWeight: '800' },
  navCenter: { flex: 1, alignItems: 'center', paddingVertical: 2 },
  navDateRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  backToday: { alignSelf: 'center', borderWidth: 1.5, borderRadius: radius.pill, paddingHorizontal: spacing.md, paddingVertical: 6, marginTop: -spacing.xs, marginBottom: spacing.md },
  list: { borderRadius: radius.lg, borderWidth: 1, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: 11, paddingHorizontal: spacing.md, borderBottomWidth: StyleSheet.hairlineWidth },
  dot: { width: 10, height: 10, borderRadius: 5 },
  hint: { borderWidth: 1, borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.md },
});
