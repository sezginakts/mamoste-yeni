// Öğrenci ana ekranı: "Bugün" kartı (tüm derslerden en yakın ödev + günlük tekrar) + Derslerim + İngilizce Çalış.
import React, { useEffect, useMemo } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet } from 'react-native';
import StatusBarCover from '../components/StatusBarCover';
import Collapsible from '../components/Collapsible';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { radius, spacing, font } from '../theme';
import { useProgress, ogrenciAdi } from '../context/ProgressContext';
import { useTheme, useThemedStyles } from '../context/ThemeContext';
import ProgressBar from '../components/ProgressBar';
import Button from '../components/Button';
import { formatDate } from '../teacher/ui';
import { hwSummary } from '../utils/homework';
import { dayKey } from '../utils/helpers';
import { branchOf } from '../data/branches';
import { openHomework, hwProgress } from '../utils/openHomework';
import { starSummary } from '../utils/stars';
import { starTier } from '../data/avatars';
import OgrenciAvatar from '../components/OgrenciAvatar';
import { ajandaOzeti } from '../utils/ajanda';
import { odevHatirlatmalariniKur } from '../utils/odevHatirlatici';

export default function HomeScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { stats, studiedToday, dueCount, state, buildDailySession, startHomework } = useProgress();
  const ilkAd = ogrenciAdi(state.student).split(/\s+/)[0] || ''; // öğretmenin yazdığı adın ilki
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);

  const goal = state.dailyGoal;
  const dailyRatio = goal > 0 ? Math.min(1, studiedToday / goal) : 0;
  const dailySession = buildDailySession(goal);
  const nothingToday = dailySession.length === 0;

  // Bekleyen ödevler — son günü en yakın olan öne.
  const pending = Object.values(state.homeworks || {})
    .filter((h) => !h.result)
    .sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999'));
  const nextHw = pending[0];
  const today = dayKey();

  // "Yarın son gün" bildirimleri: bitmemiş ödevlerin son günü değişince yeniden kurulur (utils/odevHatirlatici).
  const hatirlatImza = pending.map((h) => `${h.id}:${h.due || ''}`).join('|');
  useEffect(() => {
    odevHatirlatmalariniKur(state.homeworks);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hatirlatImza]);

  const startDaily = () => {
    if (nothingToday) return;
    navigation.navigate('Study', { sentences: dailySession, title: 'Günlük Çalışma' });
  };

  const classes = state.student.classes || [];
  // İngilizce çalışma bölümü (kalıplar, günlük hedef, seri/XP) yalnızca İngilizce dersine katılmış öğrencide.
  const showEnglish = classes.some((c) => c.branch === 'ingilizce');
  const pendingIn = (branch) => pending.filter((h) => (h.branch || 'ingilizce') === branch).length;

  const startNextHw = () => openHomework(navigation, nextHw, startHomework);
  const nextPr = nextHw ? hwProgress(nextHw) : null;
  // Haftanın yıldızı ve (açıksa) en iyi sıra — profilde ayrıntısı.
  const yildiz = useMemo(() => starSummary(state), [state.stars, state.homeworks]);
  const enIyi = yildiz.rows.filter((r) => r.leaderboard && r.my_rank && r.week > 0).sort((a, b) => a.my_rank - b.my_rank)[0];


  return (
    <View style={styles.screen}>
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={{ padding: spacing.lg, paddingTop: insets.top + spacing.md, paddingBottom: spacing.xxl }}
    >
      {/* Üst bar */}
      <View style={styles.topbar}>
        <View style={{ flex: 1 }}>
          <Text style={styles.hello}>Merhaba{ilkAd ? ` ${ilkAd}` : ''} 👋</Text>
          <Text style={styles.title}>Okul</Text>
        </View>
        <View style={styles.topRight}>
          {showEnglish ? (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>🔥 {state.streak}</Text>
            </View>
          ) : null}
          <Pressable style={styles.badge} onPress={() => navigation.navigate('Profile')} accessibilityLabel="Yıldızlarım" hitSlop={6}>
            <Text style={styles.badgeText}>⭐ {yildiz.total}</Text>
          </Pressable>
          <Pressable
            style={[styles.badge, { borderWidth: 2, borderColor: starTier(yildiz.total).renk }]}
            onPress={() => navigation.navigate('Profile')}
            accessibilityLabel="Profilim"
            hitSlop={6}
          >
            <OgrenciAvatar value={state.student.avatar} size={30} />
          </Pressable>
        </View>
      </View>

      {/* BUGÜN */}
      <View style={styles.todayCard}>
        <Text style={styles.todayLabel}>BUGÜN</Text>
        {nextHw ? (
          <>
            <Text style={styles.todayTitle}>{branchOf(nextHw.branch).emoji} Ödevin var: {nextHw.title}</Text>
            <Text style={[styles.todaySub, nextHw.due && nextHw.due < today && { color: colors.danger }]}>
              {branchOf(nextHw.branch).name}{nextHw.cn ? ` · ${nextHw.cn}` : ''} · {nextHw.type === 'task' ? 'Görev' : hwSummary(nextHw)}
              {nextHw.due ? ` · son gün ${formatDate(nextHw.due)}${nextHw.due < today ? ' (geçti)' : ''}` : ''}
            </Text>
            {nextPr ? (
              <View style={{ marginBottom: spacing.sm }}>
                <ProgressBar ratio={nextPr.done / nextPr.total} height={8} />
                <Text style={[styles.todaySub, { marginTop: 4, marginBottom: 0 }]}>{nextPr.done}/{nextPr.total} tamam · kaldığın yerden devam</Text>
              </View>
            ) : null}
            <Button title={nextHw.type === 'task' ? 'Ödevi Aç' : nextPr ? `Ödeve Devam Et (${nextPr.done}/${nextPr.total})` : 'Ödeve Başla'} onPress={startNextHw} />
            {pending.length > 1 ? (
              <Pressable onPress={() => navigation.navigate('StudentHomework')}>
                <Text style={styles.link}>+{pending.length - 1} ödev daha bekliyor ›</Text>
              </Pressable>
            ) : null}
            {showEnglish ? <View style={styles.divider} /> : null}
          </>
        ) : null}

        {showEnglish ? (
          <>
            <View style={styles.dailyHeader}>
              <Text style={nextHw ? styles.dailyTitleSmall : styles.todayTitle}>Günlük hedef</Text>
              <Text style={styles.dailyCount}>
                {studiedToday}/{goal} cümle
              </Text>
            </View>
            <ProgressBar ratio={dailyRatio} height={nextHw ? 8 : 12} />
            {!nextHw ? (
              <View style={styles.dailyBreakdown}>
                <View style={styles.dailyChip}>
                  <Text style={styles.dailyChipNum}>✨ {Math.min(goal, stats.newCount)}</Text>
                  <Text style={styles.dailyChipLabel}>yeni konu</Text>
                </View>
                <View style={styles.dailyChip}>
                  <Text style={[styles.dailyChipNum, { color: colors.accent }]}>🔁 {dueCount}</Text>
                  <Text style={styles.dailyChipLabel}>tekrar</Text>
                </View>
              </View>
            ) : null}
            {nothingToday ? (
              <View style={styles.donePill}>
                <Text style={styles.doneText}>🎉 Harika! Şu an çalışılacak cümle kalmadı.</Text>
              </View>
            ) : (
              <Button
                title={nextHw ? 'Günlük çalışma' : 'Bugünkü Çalışmaya Başla'}
                variant={nextHw ? 'secondary' : 'primary'}
                onPress={startDaily}
              />
            )}
          </>
        ) : !nextHw ? (
          <Text style={styles.todayTitle}>🎉 Bekleyen ödevin yok</Text>
        ) : null}
      </View>

      {/* Bu hafta: yıldız ve sınıf sıralaması (profilde ayrıntısı) */}
      {classes.length ? (
        <Pressable onPress={() => navigation.navigate('Profile')} style={({ pressed }) => [styles.starCard, { borderColor: starTier(yildiz.total).renk, opacity: pressed ? 0.9 : 1 }]}>
          <Text style={{ fontSize: 30 }}>{enIyi && enIyi.my_rank <= 3 ? ['🥇', '🥈', '🥉'][enIyi.my_rank - 1] : '⭐'}</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.starTitle}>Bu hafta {yildiz.week} yıldız</Text>
            <Text style={styles.starSub}>
              {enIyi ? `${enIyi.class_name} sınıfında ${enIyi.my_rank}. sıradasın` : 'Çalıştıkça yıldız kazanırsın; yarım bıraksan da sayılır'}
            </Text>
          </View>
          <Text style={styles.starSub}>›</Text>
        </Pressable>
      ) : null}

      {/* DERSLERİM: her öğretmenin dersi; dokununca o dersin ödevleri */}
      <Collapsible title="DERSLERİM" style={{ marginTop: spacing.xl }}>
      {classes.map((c) => {
        const b = branchOf(c.branch);
        const n = pendingIn(c.branch);
        return (
          <RowCard
            key={c.rid}
            styles={styles}
            emoji={b.emoji}
            title={b.name}
            desc={`${c.cn}${c.teacher ? ` · ${c.teacher}` : ''} · ${n ? `${n} bekleyen ödev` : 'ödev yok'}`}
            badge={n || null}
            onPress={() => navigation.navigate('StudentHomework', { branch: c.branch })}
          />
        );
      })}
      <RowCard
        styles={styles}
        emoji="＋"
        title={classes.length ? 'Ders ekle' : 'Derse katıl'}
        desc="Öğretmeninin verdiği sınıf koduyla"
        onPress={() => navigation.navigate('StudentJoin')}
      />
      {classes.length ? (
        <RowCard
          styles={styles}
          emoji="🗓️"
          title="Ödev ajandam"
          desc={ajandaOzeti(pending, today)}
          badge={pending.length || null}
          onPress={() => navigation.navigate('StudentHomework')}
        />
      ) : null}
      </Collapsible>

      {showEnglish ? (
        <>
          <Collapsible title="İNGİLİZCE ÇALIŞ" style={{ marginTop: spacing.xl }}>
          <RowCard
            styles={styles}
            emoji="🧩"
            title="Kalıplar"
            desc="Konu başlıklarına göre cümle kalıpları"
            onPress={() => navigation.navigate('Learn')}
          />
          <RowCard styles={styles} emoji="📖" title="Kütüphanem" desc="Çalıştığın cümleleri tekrar et ve test et" onPress={() => navigation.navigate('Library')} />
          <RowCard styles={styles} emoji="📊" title="Performansım" desc="Grafikler, öğrenme eğrisi ve tik dağılımı" onPress={() => navigation.navigate('Progress')} />
          </Collapsible>
        </>
      ) : null}
    </ScrollView>
    <StatusBarCover color={colors.bg} />
    </View>
  );
}

function RowCard({ styles, emoji, title, desc, badge, onPress }) {
  return (
    <Pressable style={({ pressed }) => [styles.rowCard, pressed && { opacity: 0.85 }]} onPress={onPress}>
      <Text style={{ fontSize: 22 }}>{emoji}</Text>
      <View style={{ flex: 1 }}>
        <Text style={styles.rowTitle}>{title}</Text>
        <Text style={styles.rowDesc}>{desc}</Text>
      </View>
      {badge ? (
        <View style={styles.countBadge}>
          <Text style={styles.countBadgeText}>{badge}</Text>
        </View>
      ) : null}
      <Text style={styles.rowArrow}>›</Text>
    </Pressable>
  );
}

const makeStyles = (colors, shadow) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  topbar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.lg, gap: spacing.sm },
  hello: { color: colors.textMuted, fontSize: font.small },
  title: { color: colors.text, fontSize: font.h3, fontWeight: '900' },
  topRight: { flexDirection: 'row', gap: spacing.xs },
  badge: { backgroundColor: colors.card, borderRadius: radius.pill, paddingVertical: 6, paddingHorizontal: 10, borderWidth: 1, borderColor: colors.border },
  badgeText: { color: colors.text, fontWeight: '800', fontSize: font.small },

  todayCard: { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.md, borderWidth: 1, borderColor: colors.border, ...shadow },
  todayLabel: { color: colors.primary, fontSize: font.tiny, fontWeight: '900', letterSpacing: 1 },
  todayTitle: { color: colors.text, fontSize: font.h3, fontWeight: '800' },
  todaySub: { color: colors.textMuted, fontSize: font.small, marginTop: -spacing.sm },
  starCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.md, borderWidth: 2, marginTop: spacing.lg, ...shadow },
  starTitle: { color: colors.text, fontWeight: '900', fontSize: font.body },
  starSub: { color: colors.textMuted, fontSize: font.small, marginTop: 2 },
  link: { color: colors.accent, fontWeight: '700', fontSize: font.small },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border },
  dailyHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  dailyTitleSmall: { color: colors.text, fontSize: font.body, fontWeight: '800' },
  dailyCount: { color: colors.textMuted, fontWeight: '700' },
  dailyBreakdown: { flexDirection: 'row', gap: spacing.sm },
  dailyChip: { flex: 1, backgroundColor: colors.bgSoft, borderRadius: radius.md, paddingVertical: spacing.sm, alignItems: 'center' },
  dailyChipNum: { color: colors.primary, fontSize: font.body, fontWeight: '900' },
  dailyChipLabel: { color: colors.textMuted, fontSize: font.tiny, marginTop: 1 },
  donePill: { backgroundColor: colors.bgSoft, borderRadius: radius.md, padding: spacing.md },
  doneText: { color: colors.primary, textAlign: 'center', fontWeight: '700' },

  section: { color: colors.textMuted, fontSize: font.tiny, fontWeight: '800', letterSpacing: 1, marginTop: spacing.xl, marginBottom: spacing.sm },
  rowCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.md, marginBottom: spacing.sm, borderWidth: 1, borderColor: colors.border, ...shadow },
  rowTitle: { color: colors.text, fontSize: font.body, fontWeight: '800' },
  rowDesc: { color: colors.textMuted, fontSize: font.tiny, marginTop: 2 },
  rowArrow: { color: colors.textMuted, fontSize: 28, fontWeight: '300' },
  countBadge: { backgroundColor: colors.danger, borderRadius: radius.pill, minWidth: 22, height: 22, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  countBadgeText: { color: colors.white, fontWeight: '900', fontSize: font.tiny },
  meNote: { color: colors.textFaint, fontSize: font.tiny, marginTop: spacing.xs, textAlign: 'center' },
});
