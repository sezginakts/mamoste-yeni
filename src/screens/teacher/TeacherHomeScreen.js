// Öğretmen ana sayfası: karşılama bandı, şimdiki/sıradaki ders, kısayollar, sınıflar.
import React, { useMemo, useState, useRef, useEffect } from 'react';
import { View, Text, ScrollView, StyleSheet, Pressable, Image, Modal, Platform } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { useSafeAreaInsets, initialWindowMetrics } from 'react-native-safe-area-context';
import { spacing, font, radius, inkOn } from '../../theme';
import { usePlans } from '../../teacher/PlanContext';
import { planDurumu, usePlanSurumu } from '../../data/yearPlans';
import { weekForDay } from '../../teacher/yearPlan';
import { useDesk, weekdayOf, sortNotes, gradeOfName } from '../../teacher/DeskContext';
import { outcomesForLesson, splitOutcome, outcomeParts, unitColor, lessonSlot, TatilSeridi } from '../../teacher/planUi';
import { tatilBilgisi } from '../../teacher/evrak/takvim';
import { altDersOf } from '../../data/sinifDersleri';
import { usePruneStaleLessons } from '../../teacher/pruneLessons';
import { classColor } from './TimetableScreen';
import { branchOf } from '../../data/branches';
import { sinifiBeklet, bekleyenSinifiAl } from '../../teacher/bekleyenSinif';
import { dayKey } from '../../utils/helpers';
import { useTheme } from '../../context/ThemeContext';
import { useTeacher } from '../../teacher/TeacherContext';
import { useRole } from '../../context/RoleContext';
import StatusBarCover from '../../components/StatusBarCover';
import Collapsible from '../../components/Collapsible';
import LineIcon from '../../components/LineIcon';
import { attentionItems, studentTotals } from '../../teacher/analytics';
import { Card, SectionTitle, Field, SmallButton, formatJoinCode, sinifAdiBicim, SINIF_ALANI } from '../../teacher/ui';
import { useTeacherProfile } from '../../teacher/profile';
import HomeTimetable from '../../teacher/HomeTimetable';
import { yatayKilitle, dikeyKilitle } from '../../utils/orientation';
import { usePremium } from '../../premium/premium';
import { TARIH_FONT, CIKTI_FONT } from '../../theme/fontAilesi';
import OgretmenAvatar from '../../components/OgretmenAvatar';

const DAY_NAMES = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
const MONTH_NAMES = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];

// '2026-10-27' → 'Salı, 27 Ekim' / '27 Eki'
const longDate = (k) => {
  const d = new Date(k + 'T00:00:00');
  return `${DAY_NAMES[d.getDay()]}, ${d.getDate()} ${MONTH_NAMES[d.getMonth()]}`;
};
const shortDate = (k) => {
  if (!k) return '';
  const d = new Date(k + 'T00:00:00');
  return `${d.getDate()} ${MONTH_NAMES[d.getMonth()].slice(0, 3)}`;
};

const minOf = (t) => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(t || '');
  return m ? +m[1] * 60 + +m[2] : null;
};

// Programın TAMAMINDA (listedeki bütün dersler) şimdiki ders, yoksa bugünün sıradaki dersi, yoksa tatil olmayan
// sonraki okul gününün ilk dersi. Ana kartla aynı kural; yalnız öndeki dersi kendiliğinden seçmek için kullanılır.
// → { l, gun } (gun: dersin tarihi) ya da null
const programdakiDers = (desk, now) => {
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const bugunTatil = now.getDay() !== 0 && now.getDay() !== 6 ? tatilBilgisi(now) : null;
  const bugun = desk.lessonsOnDay(weekdayOf(now));
  if (bugun.length && !bugunTatil) {
    if (!bugun.some((l) => l.start && l.end)) return { l: bugun[0], gun: dayKey(now) };
    const l =
      bugun.find((x) => {
        const s = minOf(x.start);
        const e = minOf(x.end);
        return s != null && e != null && nowMin >= s && nowMin < e; // şimdiki
      }) ||
      bugun.find((x) => {
        const s = minOf(x.start);
        const e = minOf(x.end);
        if (s == null || e == null) return true; // saati yok: atlama
        return nowMin < s; // sıradaki
      });
    if (l) return { l, gun: dayKey(now) };
  }
  if (!desk.hasTimetable) return null;
  for (let i = 1; i <= 24; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    const ls = desk.lessonsOnDay(weekdayOf(d));
    if (!ls.length || tatilBilgisi(d)) continue;
    return { l: ls[0], gun: dayKey(d) };
  }
  return null;
};
// Son kendiliğinden seçilen ders (ekrandan çıkıp dönünce aynı derste elle seçim bozulmasın).
let sonOtoDers = null;

export default function TeacherHomeScreen({ navigation }) {
  const { colors, shadow, mode } = useTheme();
  const insets = useSafeAreaInsets();
  const t = useTeacher();
  // Premium: son 7 gün bant, süre bitince bant + kısayollarda 🔒 (6 ay dolmadan 7 gün öncesine kadar HİÇ görünmez).
  const premium = usePremium();
  const pk = premium.kilitli;
  const { branch, branchId, myBranches, switchBranch } = useRole();
  // SINIFLARIM: listedeki bütün derslerin sınıfları (listeden çıkarılmış dersin sınıfı görünmez, silinmez).
  const dersListem = myBranches && myBranches.length ? myBranches : [branchId];
  const sinifListem = (t.allClasses || []).filter((c) => dersListem.includes(c.branch || branchId));
  const cokDersli = new Set(sinifListem.map((c) => c.branch || branchId)).size > 1;
  // Başka dersin sınıfına dokunulmuştu: ders yüklenip ana sayfa yeniden açılınca o sınıfı aç (bkz. teacher/bekleyenSinif).
  useEffect(() => {
    const id = bekleyenSinifiAl();
    if (id && t.getClass(id)) navigation.navigate('TeacherClass', { classId: id });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const { profile } = useTeacherProfile();
  const ekranda = useIsFocused();
  const [newName, setNewName] = useState('');
  const [adding, setAdding] = useState(false);
  const [sinifAcilSin, setSinifAcilSin] = useState(0); // SINIFLARIM bölümünü dışarıdan açma sinyali
  const scRef = useRef(null); // ana sayfa kaydırma
  const sinifY = useRef(0); // SINIFLARIM bölümünün dikey konumu
  // Kısayoldaki "Sınıf": sınıflar bölümünü açar ve oraya kaydırır.
  const sinifaGit = () => {
    setSinifAcilSin((n) => n + 1);
    setTimeout(() => {
      if (scRef.current) scRef.current.scrollTo({ y: Math.max(0, sinifY.current - 16), animated: true });
    }, 120);
  };
  const [weekPlanId, setWeekPlanId] = useState(null); // program yokken üst kartta gösterilen düzey
  const [tamEkran, setTamEkran] = useState(false); // ders programı tam ekran (yatay) modu
  const [tamAlan, setTamAlan] = useState(null); // tam ekranda ızgaraya kalan alan (sığdırmak için)
  // Modal kökünün boyutu: telefonda içerik ancak ekran YATAYA döndükten sonra çizilir. Önce dikeyde çizilip
  // dönerken sıkışan / uzayan ızgara "tuhaf dönüş" olarak görünüyordu; artık dönerken yalnız boş zemin döner.
  const [tamBoyut, setTamBoyut] = useState(null);
  const [tamKapaniyor, setTamKapaniyor] = useState(false);
  const tamHazir = !tamKapaniyor && (Platform.OS === 'web' || (tamBoyut && tamBoyut.w > tamBoyut.h));
  // Çentik payı: uygulama telefonu kendisi yataya çevirince güvenli alan ölçümü (insets / SafeAreaView) iPhone'da
  // ayrı pencerede SIFIR geliyordu, saat sütunu çentiğin arkasında kalıyordu. Çentikli iPhone'larda yataydaki çentik
  // genişliği, dikey açılıştaki üst güvenli alanla aynıdır (Dynamic Island 59, çentik 47…): onu iki yana boşluk veririz.
  // Çentik sağda ya da solda olabilir (yatay kilit iki yönü de kabul eder), bu yüzden iki kenar da boşaltılır.
  const centik = Platform.OS === 'ios' ? Math.max((initialWindowMetrics && initialWindowMetrics.insets && initialWindowMetrics.insets.top) || 0, insets.top || 0) : 0;
  const tamYan = Math.max(spacing.sm, insets.left || 0, insets.right || 0, centik);
  const tamAlt = Math.max(spacing.xs, centik > 24 ? 21 : 0); // yatayda alttaki ev çizgisi (dikeydeki 34 burada geçersiz)
  const sonDokunus = useRef(0);
  const programaDokun = () => {
    const simdi = Date.now();
    if (simdi - sonDokunus.current < 320) {
      sonDokunus.current = 0;
      setTamKapaniyor(false);
      setTamBoyut(null);
      setTamAlan(null);
      setTamEkran(true);
      yatayKilitle();
    } else {
      sonDokunus.current = simdi;
    }
  };
  const tamEkraniKapat = async () => {
    // Önce içerik gizlenir, ekran dikeye döner, sonra pencere kapanır (yatay ızgara dikeyde ezilmesin).
    setTamKapaniyor(true);
    setTamAlan(null);
    await dikeyKilitle();
    setTamEkran(false);
    setTamBoyut(null);
  };
  // Tam ekranda da çift dokunuşla kapanır (✕ tek dokunuş).
  const sonKapatDokunus = useRef(0);
  const tamEkrandaDokun = () => {
    const simdi = Date.now();
    if (simdi - sonKapatDokunus.current < 320) {
      sonKapatDokunus.current = 0;
      tamEkraniKapat();
    } else {
      sonKapatDokunus.current = simdi;
    }
  };
  // Ekrandan çıkınca tam ekranı kapat ve dikey kilide dön.
  useEffect(() => {
    const off = navigation.addListener('blur', () => {
      setTamEkran(false);
      dikeyKilitle();
    });
    return () => {
      off && off();
      dikeyKilitle();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigation]);
  // Kart SAATİN İLERLEMESİNE göre kendini yenilesin: ders bittiğinde sıradaki derse geçsin
  // (ekran açık kaldığında "sabit sınıf" görünmesin).
  const [, setSaatTik] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setSaatTik((n) => n + 1), 30000);
    return () => clearInterval(id);
  }, []);
  const attention = useMemo(() => attentionItems(t.classes), [t.classes]);
  const { plans, planForGrade } = usePlans();
  usePlanSurumu(); // plan inince / inemeyince kart yeniden çizilsin
  const mebDurum = planDurumu(branchId); // 'var' | 'iniyor' | 'hata' | 'yok'
  const desk = useDesk();
  // Silinmiş sınıfın ders programında kalmasını engelle (hayalet 5-C kartı).
  usePruneStaleLessons();
  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const today = dayKey();
  const todayLessons = desk.lessonsOnDay(weekdayOf(), branchId);
  const pendingNotes = sortNotes(desk.notes);
  const todayNotes = pendingNotes.filter((n) => n.remind && n.remind <= today); // bugün ya da gecikmiş
  const totalStudents = t.classes.reduce((n, c) => n + Object.keys(c.students).length, 0);

  // Dersin o haftaki planı ve bu derse düşen öğrenme çıktıları (kazanımlar).
  // day: dersin günü (yarının dersi gösterilirken yarının haftası seçilsin).
  const planOf = (l, day = today) => {
    const p = planForGrade(l.grade, l.alt);
    const cur = p ? weekForDay(p.weeks, day) : null;
    const w = cur && cur.status !== 'ended' ? cur.week : null;
    const slot = w ? lessonSlot(w, l) : { idx: l.idx, count: l.count };
    const out = w && !w.holiday ? outcomesForLesson(w, slot.idx, slot.count) : { lines: [], review: false };
    return { p, w, skills: out.lines.map(splitOutcome), review: out.review, slot };
  };

  // Ana kart: şimdiki ders, yoksa bugünün sıradaki dersi; bugün bitti/ders yoksa bir sonraki okul gününün ilk dersi.
  // Saati girilmemiş ders ATLANMAZ: zamanı bilinmeyen ders "sıradaki" sayılır. (Eskiden saati olmayan dersler
  // yok sayıldığı için, saatler kısmen girilmişse o günkü ders "gün bitti" diye atlanıp yarının dersine geçiliyordu.)
  const hasTimes = todayLessons.some((l) => l.start && l.end);
  let focus = null;
  let focusLabel = '';
  let focusDay = today;
  // Tatil (ara tatil, yarıyıl, bayram) ATLANMAZ, belirtilir: bugün tatilse bugünün dersi gösterilmez, kartın üstünde
  // tatilin adı + tarihi yazar ("🏖️ 1. dönem ara tatili · 16–20 Kasım"); sıradaki derse giderken araya tatil giriyorsa da.
  // Planında tatil haftası yazmayan derslerde (ör. Teknoloji Tasarım) tatil, takvimden (egitimTakvimi) bilinir.
  const bugunTatil = now.getDay() !== 0 && now.getDay() !== 6 ? tatilBilgisi(now) : null;
  let aradaTatil = null;
  if (todayLessons.length && !bugunTatil) {
    if (!hasTimes) {
      focus = todayLessons[0];
      focusLabel = 'BUGÜN';
    } else {
      const nowLesson = todayLessons.find((l) => {
        const s = minOf(l.start);
        const e = minOf(l.end);
        return s != null && e != null && nowMin >= s && nowMin < e;
      });
      const nextLesson =
        nowLesson ||
        todayLessons.find((l) => {
          const s = minOf(l.start);
          const e = minOf(l.end);
          if (s == null || e == null) return true; // saati yok: atlama, sıradaki ders say
          return nowMin < s;
        });
      focus = nextLesson || null;
      // Zamanı bilinmeyen ders için "SIRADAKİ" demek yanlış olur (gün bitmiş de olabilir): "BUGÜN" denir.
      if (focus) focusLabel = nowLesson ? 'ŞİMDİ' : minOf(focus.start) == null || minOf(focus.end) == null ? 'BUGÜN' : 'SIRADAKİ';
    }
  }
  const dayOver = todayLessons.length > 0 && hasTimes && !focus;
  if (!focus && desk.hasTimetable) {
    // Yarıyıl tatili 2 hafta + hafta sonları: 24 gün ileriye kadar bakılır; tatil günündeki ders sıradaki ders sayılmaz.
    for (let i = 1; i <= 24 && !focus; i++) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
      const ls = desk.lessonsOnDay(weekdayOf(d), branchId);
      if (!ls.length) continue;
      const t = tatilBilgisi(d);
      if (t) {
        if (!aradaTatil && !bugunTatil) aradaTatil = t;
        continue;
      }
      focus = ls[0];
      focusDay = dayKey(d);
      focusLabel = bugunTatil || aradaTatil ? 'TATİLDEN SONRA' : i === 1 ? 'YARIN' : 'SONRAKİ DERS';
    }
  }
  const tatilNotu = bugunTatil || aradaTatil ? `🏖️ ${(bugunTatil || aradaTatil).etiket}` : null;

  // Öndeki ders programa göre kendiliğinden seçilir: şimdiki/sıradaki ders hangi dersinse o ders öne gelir
  // (Ayarlar → "Öndeki ders" ile aynı işlem). Yalnız ana sayfa ekrandayken ve YENİ bir derse geçilince yapılır;
  // öğretmen aynı ders sürerken elle başka derse geçerse, sonraki ders başlayana kadar onun seçimi kalır.
  // Ders etiketi olmayan (eski) hücre her derse sayıldığı için ders değiştirmez.
  const otoDers = ekranda && desk.loaded ? programdakiDers(desk, now) : null;
  const otoImza = otoDers && otoDers.l.ders ? `${otoDers.gun}|${otoDers.l.period}|${otoDers.l.ders}` : null;
  useEffect(() => {
    if (!otoImza || sonOtoDers === otoImza) return;
    sonOtoDers = otoImza;
    const ders = otoDers.l.ders;
    if (ders !== branchId && myBranches.includes(ders)) switchBranch(ders);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [otoImza]);
  const live = focusLabel === 'ŞİMDİ';
  // Ders programı yoksa üst kart bu haftanın öğrenme çıktılarını düzey düzey gösterir.
  // Varsayılan: öğretmenin ilk sınıfının düzeyi (sınıf yoksa ilk plan).
  const myGrades = t.classes.map((c) => gradeOfName(c.name)).filter(Boolean).sort((a, b) => a - b);
  const weekPlan =
    !focus && !desk.hasTimetable && plans.length
      ? plans.find((p) => p.id === weekPlanId) || plans.find((p) => myGrades.includes(p.grade)) || plans[0]
      : null;
  const openLesson = (l) => navigation.navigate('YearPlan', planForGrade(l.grade, l.alt) ? { lessonKey: `${l.day}-${l.period}` } : {});

  const create = () => {
    if (!newName.trim()) return;
    const id = t.addClass(newName);
    setNewName('');
    setAdding(false);
    navigation.navigate('TeacherClass', { classId: id, justCreated: true });
  };

  const heroBg = colors.accentDeep;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
    <ScrollView ref={scRef} style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: spacing.xxl }}>
      {/* ---- Karşılama bandı ---- */}
      <View style={[st.hero, { backgroundColor: heroBg, paddingTop: insets.top + spacing.sm }]}>
        {/* Dekor ayrı katmanda: taşan daireler bant içinde odaklanınca bandı yana kaydırmasın (web). */}
        {/* Karanlıkta daire YOK: bant düz ve mat (2026-11-27, kullanıcı isteği — daireler parlak gösteriyordu). */}
        {mode !== 'dark' ? (
          <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
            <View style={[st.blob, { width: 220, height: 220, top: -80, right: -60 }]} />
            <View style={[st.blob, { width: 140, height: 140, bottom: -50, left: -40 }]} />
          </View>
        ) : null}
        {/* Üst satır: solda OKUL logosu (assets/logo.png: karakalem harfler, beyaz, saydam), sağda profil + ayarlar. */}
        <View style={st.heroTop}>
          {colors.onAccent === '#FFFFFF' ? (
            <Image source={require('../../../assets/logo.png')} style={st.logo} resizeMode="contain" accessibilityLabel="Okul" />
          ) : (
            // Sarı gibi açık bantlarda beyaz logo görünmez: aynı yazı koyu renkte.
            <Text style={[st.logoText, { color: colors.onAccent }]} accessibilityLabel="Okul">OKUL</Text>
          )}
          <View style={{ flex: 1 }} />
          {/* Profil + ayarlar: koyu yarı saydam tek hap içinde beyaz çizgi simgeler.
              Ders adı bu ikonların hemen ALTINDA sabit durur. */}
          <View style={{ alignItems: 'flex-end' }}>
            <View style={st.tools}>
              {/* Profil: öğretmenin kendi avatarı (Profil → AVATAR'dan emoji/ikon seçilir).
                  Eski çizgi "kullanıcı" ikonu istendiğinde: <LineIcon name="user" /> */}
              <Pressable onPress={() => navigation.navigate('Profile')} style={({ pressed }) => [st.tool, pressed && st.toolOn]} accessibilityLabel="Profilim" hitSlop={4}>
                {/* Profil ekranındaki resimli avatar */}
                <OgretmenAvatar value={profile.avatar} size={30} />
              </Pressable>
              <View style={st.toolLine} />
              <Pressable onPress={() => navigation.navigate('Settings')} style={({ pressed }) => [st.tool, pressed && st.toolOn]} accessibilityLabel="Ayarlar" hitSlop={4}>
                <LineIcon name="settings" />
              </Pressable>
            </View>
            {branch ? (
              // Uzun ders adı (Din Kültürü ve Ahlak Bilgisi) kesilmez, alt satıra geçer (en çok 3 satır).
              <Text style={[st.branchUnderIcons, { color: colors.onAccent }]} numberOfLines={3}>
                {branch.name}
              </Text>
            ) : null}
          </View>
        </View>
        {/* Tarihe dokununca eğitim-öğretim yılı takvimi açılır */}
        <Pressable onPress={() => navigation.navigate('Takvim')} hitSlop={8} accessibilityRole="button" accessibilityLabel="Eğitim takvimini aç" style={{ alignSelf: 'flex-start' }}>
          <Text style={[st.heroDate, { color: colors.onAccent }]}>
            {DAY_NAMES[now.getDay()]}, {String(now.getDate()).padStart(2, '0')}.{String(now.getMonth() + 1).padStart(2, '0')}.{now.getFullYear()} <Text style={st.dateIcon}>🗓️</Text>
          </Text>
        </Pressable>
      </View>

      <View style={{ paddingHorizontal: spacing.md, marginTop: -spacing.sm }}>
        {/* ---- Şimdi / sıradaki dersin kazanımı (ekranın asıl işi) ---- */}
        {focus ? (
          (() => {
            const { w, skills, review, p, slot } = planOf(focus, focusDay);
            const c = classColor(focus.label);
            return (
              <Pressable onPress={() => openLesson(focus)} style={({ pressed }) => [st.focus, shadow, { backgroundColor: colors.card, borderColor: colors.border }, pressed && { opacity: 0.94 }]}>
                {tatilNotu ? <TatilSeridi text={tatilNotu} colors={colors} /> : null}
                {/* Ders satırı ile sınıf rozeti aynı hizada (üstte fazladan satır yok). Tarih YAZILMAZ (2026-11-27, kullanıcı
                    isteği: kalabalık yapıyordu); ana sayfanın üstünde bugünün tarihi zaten var. */}
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                  <Text style={[st.when, { color: colors.text, fontSize: font.small, flex: 1 }]}>
                    {focus.period}. ders{altDersOf(focus.alt) ? ` · ${altDersOf(focus.alt).name}` : ''}
                    {focus.start ? <Text style={{ color: colors.textMuted }}>{`  ${focus.start}–${focus.end}`}</Text> : null}
                  </Text>
                  <View style={[st.classBadge, { backgroundColor: c, marginTop: 0 }]}>
                    <Text style={[st.classBadgeT, { color: inkOn(c) }]}>{focus.label}</Text>
                  </View>
                </View>

                {!p && (mebDurum === 'iniyor' || mebDurum === 'hata') ? (
                  // MEB planı henüz inmedi: "yüklü değil / plan yükle" YAZILMAZ (öğretmen yanlış yere yönlenirdi).
                  <View style={{ marginTop: spacing.md }}>
                    <Text style={[st.outText, { color: colors.text }]}>{mebDurum === 'iniyor' ? 'MEB yıllık planı indiriliyor…' : 'MEB yıllık planı indirilemedi.'}</Text>
                    <Text style={{ color: colors.textMuted, fontSize: font.small, marginTop: 4 }}>
                      {mebDurum === 'iniyor' ? 'Birkaç saniye içinde bu dersin öğrenme çıktısı burada görünür.' : 'İnternet bağlantısı gelince kendiliğinden yeniden denenir.'}
                    </Text>
                  </View>
                ) : !p ? (
                  <View style={{ marginTop: spacing.md }}>
                    <Text style={[st.outText, { color: colors.text }]}>{focus.grade ? `${focus.grade}. sınıf` : 'Bu sınıfın'}{altDersOf(focus.alt) ? ` ${altDersOf(focus.alt).name}` : ''} yıllık planı yüklü değil.</Text>
                    <Text style={{ color: colors.textMuted, fontSize: font.small, marginTop: 4 }}>Planı yükleyince bu dersin öğrenme çıktısı burada görünür.</Text>
                    <Text style={[st.more, { color: colors.accent }]}>Yıllık plan yükle ›</Text>
                  </View>
                ) : !w ? (
                  <View style={{ marginTop: spacing.md }}>
                    <Text style={[st.outText, { color: colors.text }]}>Yıllık plan bitti.</Text>
                    <Text style={[st.more, { color: colors.accent }]}>Planı aç ›</Text>
                  </View>
                ) : w.holiday ? (
                  <View style={{ marginTop: spacing.md }}>
                    <Text style={[st.outText, { color: colors.text }]}>🏖️ {w.unit || w.topic || 'Tatil haftası'}</Text>
                  </View>
                ) : (
                  <>
                    {w.unit || w.topic ? (
                      <Text style={[st.unit, { color: colors.textMuted }]} numberOfLines={1}>
                        {/* İngilizce ünite adı Türkçe kuralla büyütülürse "BİOGRAPHİES" olur. */}
                        {(w.unit || w.topic).toLocaleUpperCase(branch && branch.id === 'ingilizce' ? 'en' : 'tr')}
                      </Text>
                    ) : null}
                    {/* "BU DERSİN ÖĞRENME ÇIKTISI" başlığı kaldırıldı (2026-11-28, kalabalık); yalnız pekiştirme dersi belirtilir. */}
                    {review ? <Text style={[st.outHead, { color: colors.textFaint }]}>PEKİŞTİRME</Text> : null}
                    {skills.length ? (
                      <>
                        {skills.slice(0, 2).map((o, i) => (
                          <View key={i} style={[st.outRow, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border }]}>
                            {o.code || o.label ? (
                              <Text style={[st.outCode, { color: colors.accent }]}>
                                {o.code || ''}{o.code && o.label ? '  ·  ' : ''}{o.label ? `${o.icon} ${o.label}` : ''}
                              </Text>
                            ) : null}
                            {/* Ana kartta yalnız çıktının başlığı, en çok 3 satır: alt maddeler (a, b, c…) planda. */}
                            <Text style={[st.outText, { color: colors.text }]} numberOfLines={3}>{outcomeParts(o.text).title}</Text>
                          </View>
                        ))}
                        {skills.length > 2 ? (
                          <Text style={{ color: colors.textMuted, fontSize: font.small, fontWeight: '700', marginTop: 6 }}>
                            +{skills.length - 2} öğrenme çıktısı daha · hepsini görmek için karta dokun
                          </Text>
                        ) : null}
                      </>
                    ) : (
                      <Text style={[st.outText, { color: colors.textMuted }]}>Planda bu haftanın öğrenme çıktısı yazmıyor.</Text>
                    )}
                    <View style={[st.focusFoot, { borderTopColor: colors.border }]}>
                      <Text style={{ color: colors.textMuted, fontSize: 10, fontWeight: '700', flex: 1 }}>
                        📅 {w.week ? `${w.week}. hafta` : ''}
                        {slot.count > 1 ? ` · ${slot.idx + 1}. ders / ${slot.count}` : ''}
                      </Text>
                      <Text style={{ color: colors.accent, fontSize: 10, fontWeight: '800' }}>Dersin planı ›</Text>
                    </View>
                  </>
                )}
                {!hasTimes && focusDay === today ? (
                  <Pressable onPress={() => navigation.navigate('Timetable')} style={[st.timesHint, { backgroundColor: colors.cardSoft }]}>
                    <Text style={{ color: colors.textMuted, fontSize: font.tiny, fontWeight: '700' }}>
                      ⏱️ Okulun ders saatlerini girersen o saatteki dersin öğrenme çıktısı kendiliğinden gelir ›
                    </Text>
                  </Pressable>
                ) : null}
                {(() => {
                  // Bugünkü dersin sınıfı uygulamada varsa: tek dokunuşla sınıfın krokisi (puan, not oradan).
                  const sinif = focusDay === today ? t.classes.find((x) => String(x.name).trim() === String(focus.label || '').trim()) : null;
                  if (!sinif) return null;
                  return (
                    <Pressable
                      onPress={() => navigation.navigate('TeacherClass', { classId: sinif.id })}
                      style={({ pressed }) => [st.puanBtn, { backgroundColor: c, opacity: pressed ? 0.85 : 1 }]}
                      accessibilityLabel={`${sinif.name} sınıfını aç`}
                    >
                      <Text style={[{ color: inkOn(c), fontWeight: '900', fontSize: font.small }]}>🪑 Sınıfa git · {sinif.name}</Text>
                    </Pressable>
                  );
                })()}
              </Pressable>
            );
          })()
        ) : (
          <Pressable
            onPress={() => navigation.navigate(desk.hasTimetable ? 'YearPlan' : 'Timetable')}
            style={[st.focus, shadow, { backgroundColor: colors.card, borderColor: colors.border, padding: spacing.lg, flexDirection: 'row', alignItems: 'center', gap: spacing.md }]}
          >
            <Text style={{ fontSize: 34 }}>{!desk.hasTimetable ? '🗓️' : bugunTatil ? '🏖️' : dayOver ? '🌇' : '☕'}</Text>
            <View style={{ flex: 1 }}>
              <Text style={[{ color: colors.text, fontWeight: '900', fontSize: font.body }]}>
                {!desk.hasTimetable ? 'Ders programını gir' : bugunTatil ? bugunTatil.ad : dayOver ? 'Bugünkü derslerin bitti' : 'Bugün dersin yok'}
              </Text>
              <Text style={{ color: colors.textMuted, fontSize: font.small, marginTop: 2 }}>
                {!desk.hasTimetable
                  ? 'Öğrenme çıktısını görebilmek için ders programını gir: hangi gün, kaçıncı derste hangi sınıfa girdiğini bir kez yaz.'
                  : bugunTatil
                    ? bugunTatil.etiket
                    : dayOver
                    ? 'Emeğine sağlık! Yarının planına göz atabilirsin.'
                    : 'İyi dinlenmeler. Yıllık planına göz atabilirsin.'}
              </Text>
            </View>
          </Pressable>
        )}

        {/* ---- Bugünün hatırlatmaları ---- */}
        {todayNotes.length ? (
          <Pressable onPress={() => navigation.navigate('Notes')} style={st.sticky}>
            <View style={st.tape} />
            <Text style={st.stickyHead}>📌 BUGÜN UNUTMA</Text>
            {todayNotes.slice(0, 3).map((n) => (
              <Text key={n.id} style={st.stickyLine} numberOfLines={1}>
                {n.time ? <Text style={{ fontWeight: '900' }}>{n.time}  </Text> : '•  '}
                {n.text}
                {n.remind < today ? <Text style={{ color: '#E2574C' }}>  (gecikti)</Text> : null}
              </Text>
            ))}
            {todayNotes.length > 3 ? <Text style={[st.stickyLine, { opacity: 0.7 }]}>+{todayNotes.length - 3} not daha</Text> : null}
          </Pressable>
        ) : null}

        {/* ---- Haftalık ders programı: girilmemişse de 4 satırlık boş ızgara durur; çift dokun → tam ekran ---- */}
        <View style={[st.ttCard, shadow, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={st.ttHead}>
            <Text style={[st.ttTitle, { color: colors.textMuted }]}>🗓️ HAFTALIK DERS PROGRAMI</Text>
            <View style={{ flex: 1 }} />
            <Pressable onPress={() => navigation.navigate('Timetable')} hitSlop={8} accessibilityLabel="Ders programını düzenle">
              <Text style={{ color: colors.accent, fontWeight: '800', fontSize: font.tiny }}>Düzenle ›</Text>
            </Pressable>
          </View>
          <Pressable
            onPress={desk.hasTimetable ? programaDokun : () => navigation.navigate('Timetable')}
            accessibilityLabel={desk.hasTimetable ? 'Ders programı — tam ekran için çift dokun' : 'Ders programını gir'}
          >
            <HomeTimetable />
          </Pressable>
          {desk.hasTimetable ? <Text style={{ color: colors.textFaint, fontSize: font.tiny, marginTop: spacing.xs }}>çift tıkla</Text> : null}
          {desk.conflicts.length ? (
            <Pressable onPress={() => navigation.navigate('Timetable')} hitSlop={6} accessibilityRole="button" accessibilityLabel="Çakışan dersleri gör">
              <Text style={{ color: colors.danger, fontWeight: '800', fontSize: font.tiny, marginTop: spacing.xs }}>
                ⚠️ {desk.conflicts.length} çakışan ders — bak ›
              </Text>
            </Pressable>
          ) : null}
        </View>

        {premium.asama === 'son-hafta' || pk ? (
          <Pressable
            onPress={() => navigation.navigate('Premium')}
            style={({ pressed }) => [st.premiumBant, { backgroundColor: colors.card, borderColor: colors.accent }, pressed && { opacity: 0.85 }]}
            accessibilityRole="button"
            accessibilityLabel="Premium'a geç"
          >
            <Text style={{ fontSize: 22 }}>⭐</Text>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.text, fontWeight: '800', fontSize: 15 }}>
                {pk ? 'Ücretsiz süre doldu' : premium.kalanGun > 1 ? `Ücretsiz sürenin son ${premium.kalanGun} günü` : 'Ücretsiz süre bugün bitiyor'}
              </Text>
              <Text style={{ color: colors.textMuted, fontSize: font.tiny, marginTop: 2 }}>Sınıf, Evraklar ve Etkinlikler için Premium'a geç ›</Text>
            </View>
          </Pressable>
        ) : null}

        {/* ---- Kısayollar ---- */}
        {/* defaultOpen: ana sayfa açıldığında kısayollar görünür başlar; kullanıcı isterse kapatır. */}
        <Collapsible title="KISAYOLLAR" renk={colors.accent} defaultOpen style={{ marginTop: spacing.lg }}>
        <View style={st.grid}>
          <Tile i={0} icon="📁" tint={colors.second} title="Evraklar" kilit={pk} onPress={() => navigation.navigate('Docs')} />
          <Tile i={1} icon="🏫" tint={colors.second} title="Sınıf" kilit={pk} onPress={() => navigation.navigate('Classes')} />
          <Tile i={2} icon="🎯" tint={colors.accent} title="Etkinlikler" kilit={pk} onPress={() => navigation.navigate('Activities')} />
          <Tile
            i={3}
            icon="📝"
            tint={colors.accent}
            title="Notlarım"
            badge={todayNotes.length || null}
            onPress={() => navigation.navigate('Notes')}
          />
          <Tile i={4} icon="📅" tint={colors.accent} title="Yıllık plan" onPress={() => navigation.navigate('YearPlan')} />
          {/* Akıllı tahtanın yeri: önce Eğitim takvimi, 2026-11-27'de Ayarlar (kullanıcı isteği). Takvim tarihe dokununca açılır. */}
          <Tile i={5} icon="⚙️" tint={colors.second} title="Ayarlar" onPress={() => navigation.navigate('Settings')} />
        </View>
        </Collapsible>

        {/* ---- Sınıflarım ---- */}
        <View onLayout={(e) => (sinifY.current = e.nativeEvent.layout.y)}>
        <Collapsible
          title="SINIFLARIM"
          renk={colors.second}
          okSolda
          style={{ marginTop: spacing.lg }}
          acilSin={sinifAcilSin}
          right={
            <SmallButton
              title={adding ? 'Vazgeç' : '＋ Sınıf'}
              onPress={() => {
                if (adding) {
                  setAdding(false);
                  return;
                }
                setAdding(true);
                setSinifAcilSin((n) => n + 1); // bölüm kapalıysa açılsın: form görünür olsun
              }}
            />
          }
        >
        {adding ? (
          <Card>
            <Field label="Sınıf adı" value={newName} onChangeText={(v) => setNewName(sinifAdiBicim(v))} {...SINIF_ALANI} placeholder="ör. 7-B" autoFocus onSubmitEditing={create} />
            <SmallButton title="Oluştur" filled onPress={create} disabled={!newName.trim()} />
          </Card>
        ) : null}
        {sinifListem.length ? (
          <View style={st.classGrid}>
            {/* Listedeki BÜTÜN derslerin sınıfları (2026-11-27: ders programından başka derse eklenen sınıf görünmüyordu),
                küçük sınıftan büyüğe, iki sütun. Başka dersin sınıfında ders kısaltması; dokununca önce o ders öne gelir.
                Kutu kısa (2026-11-27, kullanıcı isteği: çok sınıfta liste uzuyordu): ad + kod bir satırda, sayılar tek satırda. */}
            {[...sinifListem].sort((a, b) => classOrder(a.name, b.name)).map((c) => {
              const sts = Object.values(c.students);
              const active = sts.filter((s) => studentTotals(s).last > Date.now() - 7 * 864e5).length;
              const col = classColor(c.name);
              const kartRenk = { backgroundColor: col };
              const yazi = inkOn(col);
              const ders = c.branch || branchId;
              const baskaDers = cokDersli && ders !== branchId;
              const ac = () => {
                if (ders !== branchId && myBranches.includes(ders)) {
                  sinifiBeklet(c.id); // ders değişince yığın sıfırlanır; sınıf ana sayfa yeniden açılınca açılır
                  switchBranch(ders);
                  return;
                }
                navigation.navigate('TeacherClass', { classId: c.id });
              };
              return (
                <Pressable key={c.id} onPress={ac} style={({ pressed }) => [st.classCard, shadow, kartRenk, pressed && { opacity: 0.9 }]}>
                  <View style={[st.blob, { width: 60, height: 60, top: -22, right: -18 }]} />
                  <View style={st.classUst}>
                    <Text style={[st.className, { color: yazi }]} numberOfLines={1}>{c.name}</Text>
                    {baskaDers ? <Text style={[st.classDers, { color: yazi, borderColor: yazi + '55' }]}>{branchOf(ders).short}</Text> : null}
                    <View style={{ flex: 1 }} />
                    {c.code ? (
                      <View style={[st.classCode, { backgroundColor: yazi + '1A' }]}>
                        <Text style={{ color: yazi, fontWeight: '900', fontSize: 10, letterSpacing: 1 }}>{formatJoinCode(c.code)}</Text>
                      </View>
                    ) : null}
                  </View>
                  <Text style={[st.classMeta, { color: yazi, opacity: 0.9 }]} numberOfLines={1}>
                    {sts.length} öğrenci · {c.homeworks.length} ödev · {active} aktif
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : !adding ? (
          <Pressable onPress={() => setAdding(true)} style={[st.emptyClass, { borderColor: colors.border }]} accessibilityRole="button" accessibilityLabel="Sınıf ekle">
            <Text style={{ fontSize: 28 }}>🏫</Text>
            <Text style={{ color: colors.text, fontWeight: '800', marginTop: 4 }}>＋ Sınıf ekle</Text>
            <Text style={{ color: colors.textMuted, fontSize: font.small, textAlign: 'center', marginTop: 2 }}>
              Sınıf adını yaz (ör. 7-B). Ya da ders programında şube seçtiğinde sınıf kendiliğinden eklenir.
            </Text>
          </Pressable>
        ) : null}
        {sinifListem.length && !adding ? (
          <Pressable onPress={() => setAdding(true)} style={{ alignSelf: 'flex-start', marginTop: spacing.sm }} accessibilityRole="button" accessibilityLabel="Yeni sınıf ekle">
            <Text style={{ color: colors.accent, fontWeight: '800', fontSize: font.small }}>＋ Yeni sınıf ekle</Text>
          </Pressable>
        ) : null}
        </Collapsible>
        </View>

        {/* ---- Dikkat ---- */}
        {attention.length ? (
          <>
            <Collapsible title="DİKKAT" style={{ marginTop: spacing.lg }}>
            <View style={[st.flow, { backgroundColor: colors.card, borderColor: colors.border, paddingVertical: 4 }]}>
              {attention.slice(0, 6).map((a, i) => (
                <Pressable
                  key={i}
                  onPress={() =>
                    a.st
                      ? navigation.navigate('TeacherClass', { classId: a.cls.id, ogrenci: a.st.id })
                      : navigation.navigate('TeacherClass', { classId: a.cls.id, tab: a.kind === 'late' ? 'homework' : 'students' })
                  }
                  style={st.attRow}
                >
                  <View style={[st.attDot, { backgroundColor: a.kind === 'remind' ? colors.accent : a.kind === 'late' ? colors.warning : colors.textFaint }]} />
                  <Text style={[{ color: colors.text, fontSize: font.small, flex: 1 }]}>{a.label}</Text>
                </Pressable>
              ))}
            </View>
            </Collapsible>
          </>
        ) : null}

        {/* ---- İngilizce çalış (sadece kalıp çalışması olan branş) ---- */}
        {branch?.drills ? (
        <Pressable onPress={() => navigation.navigate('Learn')} style={[st.learn, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={{ fontSize: 26 }}>🧩</Text>
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.text, fontWeight: '800' }}>Kalıpları dene</Text>
            <Text style={{ color: colors.textMuted, fontSize: font.small }}>Öğrencilerin çalışacağı cümleleri önce sen gör.</Text>
          </View>
          <Text style={{ color: colors.textFaint, fontSize: 22 }}>›</Text>
        </Pressable>
        ) : null}
      </View>
    </ScrollView>
    <StatusBarCover color={heroBg} />

      {/* Tam ekran ders programı: çift dokununca açılır, yatay kilide geçer; ✕ veya çift dokun ile kapanır. */}
      <Modal visible={tamEkran} animationType="none" supportedOrientations={['portrait', 'landscape']} onRequestClose={tamEkraniKapat}>
        <View
          onLayout={(e) => setTamBoyut({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
          style={{ flex: 1, backgroundColor: colors.bg, paddingTop: spacing.xs, paddingBottom: tamAlt, paddingLeft: tamYan, paddingRight: tamYan }}
        >
          {tamHazir ? (
          <>
          <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 4 }}>
            <Text style={[{ color: colors.text, fontWeight: '900', fontSize: font.body, flex: 1 }]}>🗓️ Haftalık Ders Programı</Text>
            <Pressable onPress={tamEkraniKapat} hitSlop={10} accessibilityLabel="Tam ekranı kapat" style={{ paddingHorizontal: spacing.sm }}>
              <Text style={{ color: colors.accent, fontWeight: '900', fontSize: font.h3 }}>✕</Text>
            </Pressable>
          </View>
          {/* Izgara kalan alana TAM sığar (kaydırma yok): alanın yüksekliği ölçülüp satırlara bölünür. */}
          <Pressable
            onPress={tamEkrandaDokun}
            onLayout={(e) => setTamAlan({ h: e.nativeEvent.layout.height, w: e.nativeEvent.layout.width })}
            style={{ flex: 1 }}
            accessibilityLabel="Kapatmak için çift dokun"
          >
            {tamAlan ? (
              <HomeTimetable buyuk alan={tamAlan} />
            ) : null}
          </Pressable>
          <Text style={{ color: colors.textFaint, fontSize: font.tiny, paddingVertical: 4, textAlign: 'center' }}>Küçültmek için çift dokun ya da ✕</Text>
          </>
          ) : null}
        </View>
      </Modal>
    </View>
  );
}

function Stat({ icon, value, label, color }) {
  return (
    <View style={st.stat}>
      <Text style={[st.statV, color && { color }]}>
        {icon} {value}
      </Text>
      <Text style={[st.statL, color && { color, opacity: 0.75 }]}>{label}</Text>
    </View>
  );
}

// "5-B" < "6-A" < "10-A": önce düzey (sayı), sonra şube.
function classOrder(a, b) {
  const g = (n) => {
    const m = String(n || '').match(/^\s*(\d{1,2})/);
    return m ? +m[1] : 99;
  };
  return g(a) - g(b) || String(a).localeCompare(String(b), 'tr');
}

function Tile({ icon, tint, title, sub, onPress, badge, kilit, i = 0 }) {
  const { colors, shadow } = useTheme();
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [st.tile, shadow, { backgroundColor: colors.card, borderColor: colors.border }, pressed && { transform: [{ scale: 0.97 }] }]}>
      <View style={[st.tileIcon, { backgroundColor: tint + '22' }]}>
        <Text style={{ fontSize: 22 }}>{icon}</Text>
      </View>
      <Text style={[{ color: colors.text, fontWeight: '800', fontSize: font.small, marginTop: spacing.sm, textAlign: 'center' }]} numberOfLines={1}>{title}</Text>
      {sub ? <Text style={{ color: colors.textMuted, fontSize: font.tiny, textAlign: 'center' }} numberOfLines={1}>{sub}</Text> : null}
      {kilit ? <Text style={st.kilit}>🔒</Text> : null}
      {badge ? (
        <View style={st.badge}>
          <Text style={{ color: '#fff', fontWeight: '900', fontSize: 11 }}>{badge}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

const st = StyleSheet.create({
  premiumBant: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, borderWidth: 1.5, borderRadius: radius.lg, padding: spacing.md, marginTop: spacing.lg },
  kilit: { position: 'absolute', top: 6, left: 8, fontSize: 12 },
  // Haftalık ders programı kartı (ana sayfa, salt okunur): günler üstte, saatler solda
  ttCard: { borderWidth: 1, borderRadius: radius.lg, padding: spacing.md, marginTop: spacing.lg },
  ttHead: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.sm },
  ttTitle: { fontSize: font.tiny, fontWeight: '900', letterSpacing: 1 },
  ttGridRow: { flexDirection: 'row', alignItems: 'stretch' },
  ttSaat: { width: 44, fontSize: 9, fontWeight: '900', letterSpacing: 0.5, paddingVertical: 4 },
  ttGun: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 4 },
  ttGunT: { fontSize: 10, fontWeight: '900' },
  ttSaatCol: { width: 44, justifyContent: 'center', paddingVertical: 6 },
  ttSaatT: { fontSize: 9, fontWeight: '700' },
  ttCell: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 1, paddingVertical: 3, minHeight: 34 },
  ttBox: { width: '100%', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderRadius: 7, paddingVertical: 4, paddingHorizontal: 2 },
  ttBoxT: { fontSize: 10, fontWeight: '900' },
  ttBoxSaat: { fontSize: 8, fontWeight: '700', marginBottom: 1 },
  ttBoxTag: { fontSize: 8, fontWeight: '900', letterSpacing: 0.3 },
  hero: { paddingHorizontal: spacing.lg, paddingBottom: spacing.md, overflow: 'hidden', borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  blob: { position: 'absolute', borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.10)' },
  heroTop: { flexDirection: 'row', alignItems: 'center' },
  logo: { height: 34, width: Math.round((34 * 669) / 200) }, // assets/logo.png (beyaz karakalem OKUL) 669×200
  logoText: { fontSize: 30, fontWeight: '900', letterSpacing: 3 },
  heroDate: { color: '#fff', fontFamily: TARIH_FONT, fontSize: 17, letterSpacing: 0.2, marginTop: spacing.sm }, // Nunito (2026-11-28, kullanıcı seçimi: "daha kibar"; önce Manrope ExtraBold)
  dateIcon: { fontSize: 15 }, // tarihin yanındaki takvim simgesi tarihten küçük
  // Branş: profil/ayarlar ikonlarının hemen altında, sağa yaslı sabit yazı.
  branchUnderIcons: { color: '#FFFFFF', fontSize: 12.5, fontWeight: '800', letterSpacing: 0.3, marginTop: 5, maxWidth: 190, textAlign: 'right', opacity: 0.95, lineHeight: 16 },
  tools: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(15,23,42,0.22)', borderRadius: radius.pill, padding: 3 },
  tool: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  toolOn: { backgroundColor: 'rgba(255,255,255,0.18)' },
  toolLine: { width: 1, height: 20, backgroundColor: 'rgba(255,255,255,0.35)' },
  stats: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg },
  stat: { flex: 1, backgroundColor: 'rgba(255,255,255,0.16)', borderRadius: radius.md, paddingVertical: 10, alignItems: 'center' },
  statV: { color: '#fff', fontSize: font.body, fontWeight: '900' },
  statL: { color: 'rgba(255,255,255,0.8)', fontSize: font.tiny, fontWeight: '700', marginTop: 1 },

  focus: { borderRadius: radius.lg, borderTopWidth: 4, paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.sm },
  focusHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4 },
  pillT: { fontSize: 11, fontWeight: '900', letterSpacing: 0.8 },
  liveDot: { width: 7, height: 7, borderRadius: 4 },
  when: { fontSize: font.small, fontWeight: '800', marginTop: spacing.xs },
  classBadge: { borderRadius: 12, paddingHorizontal: 12, paddingVertical: 6, minWidth: 54, alignItems: 'center' },
  classBadgeT: { color: '#fff', fontSize: font.h3, fontWeight: '900' },
  unit: { fontSize: font.tiny, fontWeight: '800', letterSpacing: 0.8, marginTop: spacing.md },
  outHead: { fontSize: 10, fontWeight: '900', letterSpacing: 1.2, marginTop: spacing.md, marginBottom: 2 },
  outRow: { paddingVertical: 10 },
  outCode: { fontSize: font.tiny, fontWeight: '900', letterSpacing: 0.4, marginBottom: 4 },
  outText: { fontFamily: CIKTI_FONT, fontSize: 18, lineHeight: 26 }, // Nunito yarı kalın (2026-11-28, kullanıcı seçimi; önce Manrope 600)
  focusFoot: { flexDirection: 'row', alignItems: 'center', borderTopWidth: StyleSheet.hairlineWidth, marginTop: spacing.xs, paddingTop: spacing.sm },
  more: { fontSize: font.tiny, fontWeight: '900', marginTop: spacing.sm },
  gradeChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: spacing.sm },
  gradeChip: { borderWidth: 1.5, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 5 },
  timesHint: { borderRadius: radius.sm, paddingHorizontal: spacing.sm, paddingVertical: 6, marginTop: spacing.sm },
  puanBtn: { borderRadius: radius.pill, paddingVertical: 9, alignItems: 'center', marginTop: spacing.sm },

  sticky: { marginTop: spacing.lg, backgroundColor: '#C7EFEA', borderRadius: 4, padding: spacing.md, paddingTop: spacing.lg, transform: [{ rotate: '-0.8deg' }], shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 6, shadowOffset: { width: 0, height: 3 }, elevation: 3 },
  tape: { position: 'absolute', top: -7, alignSelf: 'center', width: 64, height: 16, backgroundColor: 'rgba(255,255,255,0.6)', borderRadius: 2 },
  stickyHead: { color: '#0F766E', fontSize: font.tiny, fontWeight: '900', letterSpacing: 1, marginBottom: 4 },
  stickyLine: { color: '#1F2937', fontSize: font.small, fontWeight: '600', paddingVertical: 2 },

  flow: { borderRadius: radius.lg, borderWidth: 1, paddingHorizontal: spacing.sm, paddingVertical: spacing.sm },
  flowRow: { flexDirection: 'row', alignItems: 'stretch', minHeight: 56 },
  flowTime: { width: 56, alignItems: 'flex-end', justifyContent: 'center', paddingRight: 8 },
  flowRail: { width: 20, alignItems: 'center', justifyContent: 'center' },
  flowLine: { position: 'absolute', top: 0, bottom: 0, width: 2 },
  flowDot: { width: 12, height: 12, borderRadius: 6, borderWidth: 2 },
  flowCard: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, borderRadius: radius.md, borderWidth: 1.5, paddingHorizontal: spacing.md, paddingVertical: 10, marginVertical: 4, marginLeft: 6 },

  grid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: '2.75%', rowGap: spacing.sm },
  tile: { width: '31.5%', borderRadius: radius.lg, borderWidth: 1, padding: spacing.md, alignItems: 'center', justifyContent: 'center' },
  tileIcon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', top: 8, right: 8, minWidth: 20, height: 20, borderRadius: 10, backgroundColor: '#E2574C', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 },

  attRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: 10, paddingHorizontal: spacing.sm },
  attDot: { width: 8, height: 8, borderRadius: 4 },

  classGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: spacing.sm, paddingVertical: 4 },
  classCard: { width: '48.5%', borderRadius: radius.md, paddingHorizontal: spacing.md - 4, paddingVertical: spacing.sm, overflow: 'hidden' },
  classUst: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  className: { color: '#fff', fontSize: 20, fontWeight: '900', flexShrink: 1 },
  classDers: { fontSize: 10, fontWeight: '800', borderWidth: 1, borderRadius: 5, paddingHorizontal: 4, paddingVertical: 0 },
  classMeta: { color: 'rgba(255,255,255,0.9)', fontSize: 11, fontWeight: '700', marginTop: 2 },
  classCode: { backgroundColor: 'rgba(255,255,255,0.22)', borderRadius: 5, paddingHorizontal: 5, paddingVertical: 1 },
  emptyClass: { borderWidth: 1.5, borderStyle: 'dashed', borderRadius: radius.lg, padding: spacing.lg, alignItems: 'center' },

  learn: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, borderWidth: 1, borderRadius: radius.lg, padding: spacing.md, marginTop: spacing.xl },
});
