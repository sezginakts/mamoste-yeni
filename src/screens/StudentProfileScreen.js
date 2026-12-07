// Öğrenci profili: avatar (emoji) + öğretmenin yazdığı ad ve numara (öğrenci değiştiremez, 2026-12-06), derslerim (öğretmen tanıtımıyla), ilerleme, seri/seviye/rozetler,
// haftalık hedef, hatırlatıcı. Fotoğraf, telefon, e-posta, doğum tarihi istenmez; okul numarası yalnızca öğretmene görünür.
import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, Platform } from 'react-native';
import { spacing, font, radius } from '../theme';
import { useTheme } from '../context/ThemeContext';
import { useProgress, ogrenciAdi } from '../context/ProgressContext';
import { Header, Card, SectionTitle, SmallButton, Chip, Stat } from '../teacher/ui';
import { STUDENT_AVATAR_GROUPS, STUDENT_AVATAR_LOCKED, levelOf, starTier } from '../data/avatars';
import { starSummary } from '../utils/stars';
import { POINT_EMOJI } from '../teacher/analytics';
import { branchOf } from '../data/branches';
import { dayKey } from '../utils/helpers';
import { scheduleDaily, cancelReminder } from '../utils/notify';
import PaylasKarti from '../components/PaylasKarti';
import OgretmenAvatar from '../components/OgretmenAvatar';
import OgrenciAvatar from '../components/OgrenciAvatar';
import VelimeBagla from '../veli/VelimeBagla';

const WEEK_DAYS = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
const REMINDER_TIMES = ['16:00', '17:00', '18:00', '19:00', '20:00', '21:00'];

// Bu haftanın (Pazartesi başlar) gün anahtarları.
function thisWeek() {
  const d = new Date();
  const mon = new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => dayKey(new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + i)));
}

export default function StudentProfileScreen({ navigation }) {
  const { colors } = useTheme();
  const p = useProgress();
  const { state, stats } = p;
  const st = state.student;
  const classes = st.classes || [];
  const ad = ogrenciAdi(st);
  const [avatar, setAvatar] = useState(st.avatar || '');
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(null); // açık ders kartı (öğretmen tanıtımı)
  const dirty = avatar !== (st.avatar || '');
  // Yıldızlar ve sıralama sunucudan (açılışta tazelenir; yoksa cihazdaki tahmin).
  useEffect(() => {
    p.refreshStars && p.refreshStars();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const yildiz = useMemo(() => starSummary(state), [state.stars, state.homeworks]);
  const tier = starTier(yildiz.total);

  const save = async () => {
    setBusy(true);
    setMsg(null);
    try {
      await p.setProfile({ avatar });
      setMsg({ ok: true, text: classes.length ? 'Kaydedildi. Öğretmenlerin yeni avatarını görür.' : 'Kaydedildi.' });
    } catch (e) {
      setMsg({ ok: false, text: `Telefonuna kaydedildi ama öğretmenine gönderilemedi: ${e.message}` });
    }
    setBusy(false);
  };

  // Ödevler: alınan / biten; cümle ödevlerinde doğru oranı, görevlerde öğretmen puanı ortalaması.
  const hw = useMemo(() => {
    const all = Object.values(state.homeworks || {});
    const done = all.filter((h) => h.result);
    let c = 0;
    let t = 0;
    const scores = [];
    done.forEach((h) => {
      Object.values(h.result.res || {}).forEach((v) => {
        t += 1;
        if (v === 1) c += 1;
      });
      if (h.fb && h.fb.score != null) scores.push(h.fb.score);
    });
    return {
      total: all.length,
      done: done.length,
      acc: t ? c / t : null,
      // Tam puan: cümle ödevinde hepsi doğru ya da görevde öğretmenden 100.
      perfect: done.some((h) => {
        const v = Object.values(h.result.res || {});
        return (v.length > 0 && v.every((x) => x === 1)) || (h.fb && h.fb.score === 100);
      }),
      score: scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null,
      days: new Set(done.map((h) => h.result.at && dayKey(new Date(h.result.at))).filter(Boolean)),
      started: all.filter((h) => h.progress && Object.keys(h.progress.res || {}).length).length,
      // Zamanında: son günü yok ya da son gün bitmeden bitti.
      onTime: done.filter((h) => !h.due || dayKey(new Date(h.result.at)) <= h.due).length,
      // Yarım bırakıp sonra dönerek bitirdi (ara 30 dk+) ya da bitiş başka bir günde.
      resumed: done.filter((h) => h.result.resumed || (h.startedAt && h.result.at && dayKey(new Date(h.startedAt)) !== dayKey(new Date(h.result.at)))).length,
    };
  }, [state.homeworks]);

  // Haftalık hedef: bu hafta çalışılan gün (İngilizce çalışma ya da ödev bitirme).
  const week = thisWeek();
  const activeWeek = week.map((k) => !!(state.studyLog || {})[k] || hw.days.has(k));
  const activeCount = activeWeek.filter(Boolean).length;
  // Seri, XP, seviye ve kalıp sayıları İngilizce çalışmasından gelir: yalnız İngilizce dersi olan öğrencide.
  const english = classes.some((c) => c.branch === 'ingilizce');
  const lv = levelOf(state.xp || 0);

  // Rozetler bütün derslerde kazanılır (İngilizce'ye özel olanlar yalnız İngilizce dersi varsa).
  const bestRank = Math.min(99, ...yildiz.rows.filter((r) => r.my_rank && r.week > 0).map((r) => r.my_rank));
  const artiToplam = Object.values(yildiz.plus).reduce((a, b) => a + b, 0);
  const badges = [
    { e: '👣', name: 'İlk adım', ok: (state.xp || 0) > 0 || hw.done > 0 || hw.started > 0 },
    { e: '🎒', name: 'Derse katıldı', ok: classes.length > 0 },
    { e: '📝', name: 'İlk ödev', ok: hw.done >= 1 },
    { e: '📚', name: '10 ödev', ok: hw.done >= 10 },
    { e: '⏰', name: '5 ödev zamanında', ok: hw.onTime >= 5 },
    { e: '🧗', name: 'Yarım bırakmadı', ok: hw.resumed >= 1 },
    { e: '💯', name: 'Tam puan', ok: hw.perfect },
    { e: '🎯', name: 'Haftalık hedef', ok: activeCount >= (state.weeklyGoal || 4) },
    { e: '✋', name: 'Öğretmenden 10 artı', ok: artiToplam >= 10 },
    { e: '🥉', name: 'Haftanın ilk 3’ü', ok: bestRank <= 3 },
    { e: '🥇', name: 'Haftanın birincisi', ok: bestRank === 1 },
    { e: '⭐', name: '100 yıldız', ok: yildiz.total >= 100 },
    { e: '🌟', name: '500 yıldız', ok: yildiz.total >= 500 },
    ...(english
      ? [
          { e: '🔥', name: '3 gün seri', ok: (state.longestStreak || 0) >= 3 },
          { e: '🚀', name: '7 gün seri', ok: (state.longestStreak || 0) >= 7 },
          { e: '🏆', name: '30 gün seri', ok: (state.longestStreak || 0) >= 30 },
          { e: '🧩', name: '10 kalıp cümlesi', ok: stats.mastered >= 10 },
          { e: '🧠', name: '50 kalıp cümlesi', ok: stats.mastered >= 50 },
          { e: '🎓', name: 'Seviye 5', ok: lv.level >= 5 },
        ]
      : []),
  ];

  const pickReminder = async (time) => {
    if (state.reminder && state.reminder.id) await cancelReminder(state.reminder.id);
    if (!time) return p.setReminder(null);
    const id = await scheduleDaily(time, 'Okul 📚', 'Bugünkü çalışmanı ve ödevlerini unutma!');
    p.setReminder({ time, id });
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Header title="Profilim" onBack={() => navigation.goBack()} right={<SmallButton title="⚙️" onPress={() => navigation.navigate('Settings')} />} />
      <ScrollView contentContainerStyle={{ padding: spacing.md, paddingBottom: spacing.xxl }} keyboardShouldPersistTaps="handled">
        {/* Kimlik */}
        <Card style={{ alignItems: 'center', paddingVertical: spacing.lg }}>
          <View style={[s.bigAv, { backgroundColor: tier.renk + '22', borderColor: tier.renk }]}>
            <OgrenciAvatar value={avatar} size={92} />
          </View>
          <View style={[s.tierPill, { backgroundColor: tier.renk }]}>
            <Text style={{ color: '#FFFFFF', fontWeight: '900', fontSize: font.tiny, letterSpacing: 0.5 }}>{tier.ad.toLocaleUpperCase('tr')}</Text>
          </View>
          <Text style={{ color: colors.text, fontSize: font.h3, fontWeight: '900', marginTop: spacing.sm }}>{ad || (classes[0] && classes[0].no ? `No ${classes[0].no}` : 'Profilim')}</Text>
          <Text style={{ color: colors.text, fontSize: font.body, fontWeight: '800', marginTop: 4 }}>
            ⭐ {yildiz.total} <Text style={{ color: colors.textMuted, fontWeight: '600', fontSize: font.small }}>· bu hafta {yildiz.week}</Text>
          </Text>
          {tier.next ? (
            <>
              <View style={[s.bar, { backgroundColor: colors.cardSoft }]}>
                <View style={[s.barFill, { width: `${Math.round(tier.ratio * 100)}%`, backgroundColor: tier.renk }]} />
              </View>
              <Text style={{ color: colors.textFaint, fontSize: font.tiny, marginTop: 4 }}>
                {tier.next.ad} için {tier.next.min - yildiz.total} ⭐ daha
              </Text>
            </>
          ) : null}
          {english ? (
            <>
              <Text style={{ color: colors.textMuted, fontSize: font.small, marginTop: 2 }}>
                İngilizce seviye {lv.level} · {state.xp || 0} XP · 🔥 {state.streak || 0} gün seri
              </Text>
              <View style={[s.bar, { backgroundColor: colors.cardSoft }]}>
                <View style={[s.barFill, { width: `${Math.round(lv.ratio * 100)}%`, backgroundColor: colors.primary }]} />
              </View>
              <Text style={{ color: colors.textFaint, fontSize: font.tiny, marginTop: 4 }}>Seviye {lv.level + 1} için {lv.to - (state.xp || 0)} XP</Text>
            </>
          ) : (
            <Text style={{ color: colors.textMuted, fontSize: font.small, marginTop: 2 }}>{classes.length} ders · {hw.done} ödev bitti</Text>
          )}
        </Card>

        {/* Uygulamayı paylaş: sistem paylaşım sayfası (WhatsApp, mesaj, e-posta…) */}
        <PaylasKarti
          ad="Okul Öğrenci"
          uygulama="ogrenci"
          aciklama="Ödev, test ve gelişim takibi tek uygulamada."
          colors={colors}
          style={{ marginTop: spacing.md }}
        />

        {/* Yıldızlar ve haftalık sınıf sıralaması (her ders ayrı) */}
        <SectionTitle>YILDIZLARIM</SectionTitle>
        <Card>
          <Text style={{ color: colors.textMuted, fontSize: font.small }}>
            Çalıştığın her soru ⭐ 1, doğru cevap +1, bitirdiğin ödev +5; derste öğretmeninden aldığın artılar da eklenir. Yarım bıraktığın ödevin emeği de sayılır.
          </Text>
          {Object.keys(yildiz.plus).length ? (
            <Text style={{ color: colors.text, fontWeight: '800', marginTop: spacing.sm }}>
              Öğretmenlerinden: {Object.entries(yildiz.plus).map(([k, n]) => `${POINT_EMOJI[k] || '⭐'} ${k} +${n}`).join('   ')}
            </Text>
          ) : null}
          {!yildiz.fromServer && classes.length ? (
            <Text style={{ color: colors.textFaint, fontSize: font.tiny, marginTop: spacing.sm }}>Sıralama internete bağlanınca görünür.</Text>
          ) : null}
        </Card>
        {yildiz.rows.map((r) => {
          const b = branchOf(r.branch);
          return (
            <Card key={r.student_id}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={{ color: colors.text, fontWeight: '800', flex: 1 }}>{b.emoji} {b.name} · {r.class_name}</Text>
                <Text style={{ color: colors.text, fontWeight: '900' }}>⭐ {r.week} <Text style={{ color: colors.textMuted, fontWeight: '600', fontSize: font.tiny }}>bu hafta</Text></Text>
              </View>
              {r.leaderboard && r.board && r.board.length ? (
                <View style={{ marginTop: spacing.sm }}>
                  {r.board.map((x, i) => (
                    <View key={i} style={[s.lbRow, x.me && { backgroundColor: colors.primary + '1A', borderRadius: radius.sm }]}>
                      <Text style={{ width: 28, fontSize: 18, textAlign: 'center' }}>{x.rank === 1 ? '🥇' : x.rank === 2 ? '🥈' : x.rank === 3 ? '🥉' : x.rank}</Text>
                      <View style={{ width: 30, alignItems: 'center' }}><OgrenciAvatar value={x.avatar} size={26} /></View>
                      <Text style={{ color: colors.text, flex: 1, fontWeight: x.me ? '900' : '600' }} numberOfLines={1}>{x.me ? 'Sen' : ''}</Text>
                      <Text style={{ color: colors.text, fontWeight: '800' }}>⭐ {x.stars}</Text>
                    </View>
                  ))}
                  {r.my_rank && !r.board.some((x) => x.me) ? (
                    <Text style={{ color: colors.textMuted, fontSize: font.small, marginTop: 6 }}>
                      Sen {r.my_rank}. sıradasın ({r.class_size} kişi). Biraz daha çalışırsan ilk 5'e girersin!
                    </Text>
                  ) : null}
                </View>
              ) : r.leaderboard ? (
                <Text style={{ color: colors.textMuted, fontSize: font.small, marginTop: 6 }}>Bu hafta henüz kimse yıldız kazanmadı. İlk sen ol!</Text>
              ) : null}
            </Card>
          );
        })}

        <SectionTitle>AVATARIN</SectionTitle>
        <Card>
          {STUDENT_AVATAR_GROUPS.map((g) => (
            <View key={g.ad} style={{ marginBottom: spacing.sm }}>
              <Text style={[s.avGroup, { color: colors.textMuted }]}>{g.ad.toLocaleUpperCase('tr')}</Text>
              <View style={s.avGrid}>
                {g.list.map((a) => (
                  <Pressable
                    key={a}
                    onPress={() => setAvatar(a)}
                    accessibilityLabel={`Avatar ${a}`}
                    style={[s.avCell, { borderColor: avatar === a ? colors.primary : 'transparent', backgroundColor: avatar === a ? colors.primary + '22' : colors.cardSoft }]}
                  >
                    <OgrenciAvatar value={a} size={40} />
                  </Pressable>
                ))}
              </View>
            </View>
          ))}
          <Text style={[s.avGroup, { color: colors.textMuted }]}>YILDIZLA AÇILANLAR</Text>
          <View style={s.avGrid}>
            {STUDENT_AVATAR_LOCKED.map((x) => {
              const acik = yildiz.total >= x.min;
              return (
                <Pressable
                  key={x.e}
                  onPress={acik ? () => setAvatar(x.e) : undefined}
                  accessibilityLabel={acik ? `Avatar ${x.e}` : `${x.min} yıldızda açılır`}
                  style={[s.avCell, { borderColor: avatar === x.e ? colors.primary : 'transparent', backgroundColor: avatar === x.e ? colors.primary + '22' : colors.cardSoft, opacity: acik ? 1 : 0.45 }]}
                >
                  {acik ? <OgrenciAvatar value={x.e} size={40} /> : <Text style={{ fontSize: 22 }}>🔒</Text>}
                  {!acik ? <Text style={[s.lockMin, { color: colors.textMuted }]}>{x.min}⭐</Text> : null}
                </Pressable>
              );
            })}
          </View>
          <Text style={{ color: colors.textFaint, fontSize: font.tiny, marginTop: spacing.md, marginBottom: spacing.sm }}>
            Adını ve numaranı öğretmenin yazar; yanlışsa öğretmenine söyle.
          </Text>
          <SmallButton title={busy ? '…' : 'Kaydet'} filled disabled={!dirty || busy} onPress={save} style={{ alignSelf: 'flex-start' }} />
          {msg ? <Text style={{ color: msg.ok ? colors.success : colors.danger, fontSize: font.small, marginTop: 6 }}>{msg.text}</Text> : null}
        </Card>

        <SectionTitle right={<SmallButton title="＋ Ders" onPress={() => navigation.navigate('StudentJoin')} />}>DERSLERİM</SectionTitle>
        {classes.length === 0 ? (
          <Card onPress={() => navigation.navigate('StudentJoin')}>
            <Text style={{ color: colors.text, fontWeight: '800' }}>Henüz bir derse katılmadın</Text>
            <Text style={{ color: colors.textMuted, fontSize: font.small, marginTop: 2 }}>Öğretmeninin tahtaya yazdığı sınıf kodunu gir.</Text>
          </Card>
        ) : null}
        {classes.map((c) => {
          const b = branchOf(c.branch);
          const isOpen = open === c.rid;
          const more = c.tBio || c.tHours || c.tSchool;
          return (
            <Card key={c.rid} onPress={more ? () => setOpen(isOpen ? null : c.rid) : undefined}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
                <View style={[s.tAv, { backgroundColor: colors.cardSoft }]}>
                  {c.tAvatar ? <OgretmenAvatar value={c.tAvatar} size={44} /> : <Text style={{ fontSize: 24 }}>{b.emoji}</Text>}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: colors.text, fontWeight: '800' }}>{b.emoji} {b.name} · {c.cn}</Text>
                  <Text style={{ color: colors.textMuted, fontSize: font.small, marginTop: 2 }}>
                    {c.teacher || 'Öğretmen'}
                  </Text>
                  {c.no || c.ad ? (
                    <Text style={{ color: colors.textMuted, fontSize: font.small, marginTop: 1 }}>
                      Sen: {[c.no ? `No ${c.no}` : '', c.ad].filter(Boolean).join(' · ')}
                    </Text>
                  ) : null}
                </View>
                {more ? <Text style={{ color: colors.textFaint }}>{isOpen ? '▴' : '▾'}</Text> : null}
              </View>
              {isOpen ? (
                <View style={{ marginTop: spacing.sm }}>
                  {c.tSchool ? <Text style={{ color: colors.textMuted, fontSize: font.small }}>🏫 {c.tSchool}</Text> : null}
                  {c.tHours ? <Text style={{ color: colors.textMuted, fontSize: font.small, marginTop: 2 }}>🕒 {c.tHours}</Text> : null}
                  {c.tBio ? <Text style={{ color: colors.text, fontSize: font.small, marginTop: 6 }}>{c.tBio}</Text> : null}
                </View>
              ) : null}
            </Card>
          );
        })}

        {classes.length ? <VelimeBagla token={p.state.student.token} /> : null}

        <SectionTitle>İLERLEMEM</SectionTitle>
        <View style={s.statRow}>
          <Stat value={`${hw.done}/${hw.total}`} label="ödev bitti" />
          {english ? <Stat value={hw.acc != null ? `%${Math.round(hw.acc * 100)}` : '—'} label="doğru oranı" /> : null}
          <Stat value={hw.score != null ? hw.score : '—'} label="görev puanı ort." />
          {english ? <Stat value={stats.mastered} label="kalıp cümlesi" /> : null}
        </View>
        {english ? (
          <View style={s.statRow}>
            <Stat value={state.streak || 0} label="gün seri" color={colors.warning} />
            <Stat value={state.longestStreak || 0} label="en uzun seri" />
            <Stat value={lv.level} label="seviye" color={colors.primary} />
          </View>
        ) : null}

        <SectionTitle>ROZETLERİM · {badges.filter((b) => b.ok).length}/{badges.length}</SectionTitle>
        <Card>
          <View style={s.badgeGrid}>
            {badges.map((b) => (
              <View key={b.name} style={[s.badge, { opacity: b.ok ? 1 : 0.35 }]} accessibilityLabel={`${b.name}${b.ok ? '' : ' (henüz yok)'}`}>
                <Text style={{ fontSize: 28 }}>{b.ok ? b.e : '🔒'}</Text>
                <Text style={{ color: colors.text, fontSize: 11, fontWeight: '700', textAlign: 'center', marginTop: 2 }} numberOfLines={2}>{b.name}</Text>
              </View>
            ))}
          </View>
        </Card>

        <SectionTitle>HAFTALIK HEDEF · {activeCount}/{state.weeklyGoal || 4} gün</SectionTitle>
        <Card>
          <View style={s.weekRow}>
            {WEEK_DAYS.map((d, i) => (
              <View key={d} style={{ alignItems: 'center', flex: 1 }}>
                <View style={[s.dayDot, { backgroundColor: activeWeek[i] ? colors.primary : colors.cardSoft, borderColor: week[i] === dayKey() ? colors.accent : 'transparent' }]}>
                  <Text style={{ color: activeWeek[i] ? '#fff' : colors.textFaint, fontWeight: '900' }}>{activeWeek[i] ? '✓' : ''}</Text>
                </View>
                <Text style={{ color: colors.textMuted, fontSize: 11, marginTop: 4 }}>{d}</Text>
              </View>
            ))}
          </View>
          <Text style={{ color: colors.textMuted, fontSize: font.small, marginTop: spacing.md, marginBottom: 6 }}>Haftada kaç gün çalışacaksın?</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {[3, 4, 5, 6, 7].map((n) => (
              <Chip key={n} small label={`${n} gün`} active={(state.weeklyGoal || 4) === n} onPress={() => p.setWeeklyGoal(n)} color={colors.primary} />
            ))}
          </View>
        </Card>

        <SectionTitle>HATIRLATICI</SectionTitle>
        <Card>
          <Text style={{ color: colors.textMuted, fontSize: font.small, marginBottom: 6 }}>Her gün bu saatte telefonuna hatırlatma gelsin:</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            <Chip small label="Kapalı" active={!state.reminder} onPress={() => pickReminder(null)} />
            {REMINDER_TIMES.map((t) => (
              <Chip key={t} small label={t} active={state.reminder && state.reminder.time === t} onPress={() => pickReminder(t)} color={colors.primary} />
            ))}
          </View>
          {Platform.OS === 'web' ? (
            <Text style={{ color: colors.textFaint, fontSize: font.tiny, marginTop: 6 }}>Bildirim yalnızca telefondaki uygulamada çalışır.</Text>
          ) : state.reminder && !state.reminder.id ? (
            <Text style={{ color: colors.danger, fontSize: font.tiny, marginTop: 6 }}>Bildirim izni verilmedi; telefon ayarlarından Okul uygulamasına bildirim izni ver.</Text>
          ) : null}
        </Card>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  bigAv: { width: 104, height: 104, borderRadius: 52, borderWidth: 4, alignItems: 'center', justifyContent: 'center' },
  tierPill: { marginTop: -12, paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999 },
  avGroup: { fontSize: 10, fontWeight: '900', letterSpacing: 1, marginBottom: 6, marginTop: 4, textAlign: 'center' },
  lockMin: { position: 'absolute', bottom: -2, fontSize: 9, fontWeight: '800' },
  lbRow: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 5, paddingHorizontal: 4 },
  bar: { height: 8, borderRadius: 4, alignSelf: 'stretch', marginTop: spacing.md, overflow: 'hidden' },
  barFill: { height: 8, borderRadius: 4 },
  avGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  avCell: { width: 48, height: 48, borderRadius: 24, borderWidth: 2.5, alignItems: 'center', justifyContent: 'center' },
  tAv: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  statRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.sm },
  badgeGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: spacing.md },
  badge: { width: '24%', alignItems: 'center' },
  weekRow: { flexDirection: 'row' },
  dayDot: { width: 34, height: 34, borderRadius: 17, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
});
