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
import { Header, Card, SectionTitle, Field, SmallButton, Chip, formatDate, formatDateLong, confirmAction } from '../../teacher/ui';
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
  const nextWeekLesson = rolled && offset === 1;
  const lesson = picked
    ? {
        ...picked,
        dayName: offset === 0 && picked.day === todayDay ? 'Bugün' : `${nextWeekLesson ? 'Gelecek ' : ''}${DAY_NAMES[picked.day - 1]}`,
        date: shown ? addDays(shown.start, picked.day - 1) : null,
        upcoming: (offset === 0 && picked.day !== todayDay && isUpcoming(picked)) || nextWeekLesson,
      }
    : null;

  // Üstte gösterilen gün: bu haftadaysak bugün; başka haftada o haftadaki dersin günü (yoksa pazartesi).
  const shownDay = !shown
    ? null
    : offset === 0
      ? today
      : addDays(shown.start, Math.max(0, (picked ? picked.day : Math.min(todayDay || 1, 5)) - 1));

  // Takvimden seçilen gün -> o günün haftası (hafta sonu da o haftaya sayılır; tatil/boşluksa sıradaki hafta).
  const pickDay = (k) => {
    const found = weekForDay(plan.weeks, k);
    if (found) setOffset(plan.weeks.indexOf(found.week) - baseIndex);
  };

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

            {/* Hafta gezgini: ‹  [📅 BU HAFTA · tarih]  › — ortaya dokununca takvim açılır */}
            <View style={[st.navBar, shadow, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Pressable onPress={() => setOffset(offset - 1)} disabled={index === 0} style={[st.navArrow, { backgroundColor: colors.cardSoft }, index === 0 && { opacity: 0.35 }]} accessibilityLabel="Önceki hafta">
                <Text style={[st.navArrowT, { color: colors.text }]}>‹</Text>
              </Pressable>
              <Pressable onPress={() => setCalOpen(true)} style={st.navCenter} accessibilityLabel="Takvimden tarih seç">
                <Text style={{ color: offset === 0 ? colors.accent : colors.textMuted, fontWeight: '900', fontSize: font.tiny, letterSpacing: 1 }}>
                  {offset === 0 ? STATUS_LABEL[current.status] : nextWeekLesson ? 'GELECEK HAFTA' : `${offset > 0 ? offset + ' HAFTA SONRA' : -offset + ' HAFTA ÖNCE'}`}
                </Text>
                <View style={st.navDateRow}>
                  <Text style={{ fontSize: 16 }}>📅</Text>
                  <Text style={{ color: colors.text, fontWeight: '800', fontSize: font.body }}>
                    {shown ? formatDateLong(shown.start) : '—'}
                  </Text>
                  <Text style={{ color: colors.textFaint, fontSize: 12 }}>▾</Text>
                </View>
              </Pressable>
              <Pressable onPress={() => setOffset(offset + 1)} disabled={index >= plan.weeks.length - 1} style={[st.navArrow, { backgroundColor: colors.cardSoft }, index >= plan.weeks.length - 1 && { opacity: 0.35 }]} accessibilityLabel="Sonraki hafta">
                <Text style={[st.navArrowT, { color: colors.text }]}>›</Text>
              </Pressable>
            </View>
            {offset !== 0 && !nextWeekLesson ? (
              <Pressable onPress={() => setOffset(0)} style={[st.backToday, { borderColor: colors.accent }]}>
                <Text style={{ color: colors.accent, fontWeight: '800', fontSize: font.small }}>↺ Bu haftaya dön</Text>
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

            {/* Aynı gün bu düzeyde birden çok ders varsa (7-A, 7-B) hangisi? */}
            {/* Bu sınıf düzeyinin haftadaki dersleri — hangisinin planını görmek istiyorsun? */}
            {gradeLessons.length > 1 ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingBottom: spacing.sm }}>
                {gradeLessons.map((l) => {
                  const on = lesson && keyOf(l) === keyOf(lesson);
                  return (
                    <Chip
                      key={keyOf(l)}
                      small
                      label={`${offset === 0 && l.day === todayDay ? 'Bugün' : DAY_SHORT[l.day - 1]} ${l.period}. ders · ${l.label}`}
                      active={on}
                      onPress={() => { setLessonKey(keyOf(l)); setFull(false); }}
                    />
                  );
                })}
              </ScrollView>
            ) : null}

            {shown ? (
              !lesson || full ? (
                <>
                  {/* Yalnız seçili sınıfın dersleri (ör. 8-C); düzeyin bütün şubeleri tek havuz değil. */}
                  <WeekDaysCard w={shown} today={today} lessons={lesson ? gradeLessons.filter((l) => l.label === lesson.label) : []} />
                  {lesson ? (
                    <Pressable onPress={() => setFull(false)} style={[st.backToday, { borderColor: colors.accent, marginTop: -spacing.sm }]}>
                      <Text style={{ color: colors.accent, fontWeight: '800', fontSize: font.small }}>▴ Bugünkü derse dön</Text>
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
              <Pressable onPress={() => navigation.navigate('Timetable')} style={[st.hint, { borderColor: colors.border, backgroundColor: colors.card }]}>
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
              <View style={[st.list, { backgroundColor: colors.card, borderColor: colors.border }]}>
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
                          <SmallButton title="Bu haftaya git" onPress={() => { setOffset(i - baseIndex); setShowAll(false); setAcikHafta(null); }} style={{ alignSelf: 'flex-start', marginTop: spacing.sm }} />
                        </View>
                      ) : null}
                    </View>
                  );
                })}
              </View>
            ) : null}
            {calOpen ? (
              <PlanCalendar visible weeks={plan.weeks} selected={shown && shown.start} onClose={() => setCalOpen(false)} onPick={pickDay} />
            ) : null}

            {plan.builtin ? null : (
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
  navArrow: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  navArrowT: { fontSize: 24, fontWeight: '800', lineHeight: 26 },
  navCenter: { flex: 1, alignItems: 'center', paddingVertical: 2 },
  navDateRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  backToday: { alignSelf: 'center', borderWidth: 1.5, borderRadius: radius.pill, paddingHorizontal: spacing.md, paddingVertical: 6, marginTop: -spacing.xs, marginBottom: spacing.md },
  list: { borderRadius: radius.lg, borderWidth: 1, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: 11, paddingHorizontal: spacing.md, borderBottomWidth: StyleSheet.hairlineWidth },
  dot: { width: 10, height: 10, borderRadius: 5 },
  hint: { borderWidth: 1, borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.md },
});
