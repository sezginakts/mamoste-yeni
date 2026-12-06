// Öğrenci: tüm derslerden gelen ödevler tek listede (route.params.branch verilirse sadece o ders).
// ÖDEV AJANDASI (2026-12-06): bitmemiş ödevler son güne göre gruplu (gecikenler, bugün, yarın, bu hafta, daha sonra,
// son günü yok — utils/ajanda), üstte 7 günlük şerit, her kartta "kaç gün kaldı"; "yarın son gün" bildirimi utils/odevHatirlatici.
// Cümle ödevi → çalışma ekranı; görev ödevi → TaskScreen.
import React from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { spacing, font } from '../theme';
import { useTheme } from '../context/ThemeContext';
import { useProgress } from '../context/ProgressContext';
import { Header, Card, SmallButton, Empty, formatDate, SectionTitle, confirmAction } from '../teacher/ui';
import { hwSummary } from '../utils/homework';
import { openHomework, hwProgress } from '../utils/openHomework';
import { dayKey } from '../utils/helpers';
import { branchOf } from '../data/branches';
import { ajandaGruplari, haftaSeridi, kalanGun, kalanYazi } from '../utils/ajanda';

export default function StudentHomeworkScreen({ navigation, route }) {
  const { colors } = useTheme();
  const { state, startHomework, removeStudentHomework, refreshHomeworks } = useProgress();
  const joined = !!state.student.token;
  const [refreshing, setRefreshing] = React.useState(false);
  const refresh = async () => {
    setRefreshing(true);
    try {
      await refreshHomeworks();
    } catch (e) {}
    setRefreshing(false);
  };
  const only = route && route.params && route.params.branch;
  const classes = state.student.classes || [];
  const all = Object.values(state.homeworks || {})
    .filter((h) => !only || (h.branch || 'ingilizce') === only)
    .sort((a, b) => (a.due || '').localeCompare(b.due || ''));
  const todo = all.filter((h) => !h.result);
  const done = all.filter((h) => h.result).sort((a, b) => b.result.at - a.result.at);
  const today = dayKey();
  const gruplar = ajandaGruplari(todo, today);
  const seri = haftaSeridi(todo, today);

  // Yarım kalan ödev kaldığı yerden açılır (utils/openHomework).
  const start = (hw) => openHomework(navigation, hw, startHomework);
  const progressOf = hwProgress;

  // Yalnızca bitmiş ödev silinir (sonucu öğretmene gittiyse); listeden kalkar, öğretmendeki sonuç kalır.
  const canRemove = (hw) => !hw.cloud || (hw.result && hw.result.sent);
  const remove = (hw) =>
    confirmAction({
      title: 'Ödevi listeden sil',
      message: `“${hw.title}” listenden kalkar. Öğretmenine giden sonucun silinmez.`,
      ok: 'Sil',
      destructive: true,
      onOk: () => removeStudentHomework(hw.id),
    });
  // Verildi / son gün / bitirdin satırı
  const dates = (hw) => {
    const parts = [];
    if (hw.given || hw.receivedAt) parts.push(`📅 Verildi ${formatDate(hw.given || new Date(hw.receivedAt).toISOString())}`);
    if (hw.due) parts.push(`son gün ${formatDate(hw.due)}`);
    if (hw.result && hw.result.at) parts.push(`bitirdin ${formatDate(new Date(hw.result.at).toISOString())}`);
    return parts.join(' · ');
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Header
        title={only ? `${branchOf(only).emoji} ${branchOf(only).name}` : 'Ödev ajandam'}
        subtitle={joined ? (classes.length > 1 ? `${classes.length} ders` : `${state.student.cn} · No ${state.student.no}`) : 'Henüz bir derse katılmadın'}
        onBack={() => navigation.goBack()}
        right={
          joined ? (
            <SmallButton title={refreshing ? '…' : '↻ Yenile'} onPress={refresh} disabled={refreshing} />
          ) : (
            <SmallButton title="Derse katıl" filled onPress={() => navigation.navigate('StudentJoin')} />
          )
        }
      />
      <ScrollView contentContainerStyle={{ padding: spacing.md, paddingBottom: spacing.xxl }}>
        {!joined ? (
          <Card onPress={() => navigation.navigate('StudentJoin')} style={{ alignItems: 'center', paddingVertical: spacing.lg }}>
            <Text style={{ fontSize: 34 }}>🎒</Text>
            <Text style={[st.t, { color: colors.text, marginTop: 6 }]}>Dersine katıl</Text>
            <Text style={[st.m, { color: colors.textMuted, textAlign: 'center' }]}>
              Öğretmeninin tahtaya yazdığı sınıf kodunu gir. Katıldıktan sonra ödevler buraya kendiliğinden gelir.
            </Text>
          </Card>
        ) : null}
        {/* Haftalık şerit: önümüzdeki 7 günde her günün son günü olan ödev sayısı */}
        {todo.length ? (
          <Card style={{ flexDirection: 'row', paddingHorizontal: spacing.sm, paddingVertical: spacing.sm }}>
            {seri.map((g, i) => (
              <View key={g.key} style={[st.gun, i === 0 && { backgroundColor: colors.accent + '1A' }]}>
                <Text style={[st.gunAd, { color: i === 0 ? colors.accent : g.haftaSonu ? colors.textFaint : colors.textMuted }]}>{g.gun}</Text>
                <Text style={[st.gunNo, { color: g.haftaSonu ? colors.textFaint : colors.text }]}>{g.no}</Text>
                {g.sayi ? (
                  <View style={[st.gunSayi, { backgroundColor: i <= 1 ? colors.accent : colors.primary }]}>
                    <Text style={st.gunSayiT}>{g.sayi}</Text>
                  </View>
                ) : (
                  <View style={st.gunBos} />
                )}
              </View>
            ))}
          </Card>
        ) : null}
        {todo.length === 0 ? (
          <>
            <SectionTitle>YAPILACAK</SectionTitle>
            <Empty text={joined ? 'Bekleyen ödevin yok. Öğretmenin ödev verince bildirim gelir.' : 'Henüz ödev yok.'} />
          </>
        ) : null}
        {gruplar.map((g) => (
          <React.Fragment key={g.key}>
            <SectionTitle>{g.baslik}{g.items.length > 1 ? ` (${g.items.length})` : ''}</SectionTitle>
            {g.items.map((hw) => {
          const late = hw.due && hw.due < today;
          const kalan = kalanGun(hw.due, today);
          const pr = progressOf(hw);
          const kind = hw.type === 'task' ? `Görev${(hw.att || []).length ? ` · ${(hw.att || []).length} ek` : ''}` : hwSummary(hw);
          return (
            <Card key={hw.id}>
              <View style={st.head}>
                <Text style={[st.t, { color: colors.text, flex: 1 }]}>{branchOf(hw.branch).emoji} {hw.title}</Text>
                {kalan != null ? (
                  <View style={[st.kalan, { backgroundColor: (kalan < 0 ? colors.danger : kalan <= 1 ? colors.accent : colors.textMuted) + '1F' }]}>
                    <Text style={[st.kalanT, { color: kalan < 0 ? colors.danger : kalan <= 1 ? colors.accent : colors.textMuted }]}>{kalanYazi(kalan)}</Text>
                  </View>
                ) : null}
              </View>
              <Text style={[st.m, { color: colors.textMuted }]}>{hw.cn} · {kind}</Text>
              <Text style={[st.m, { color: late ? colors.danger : colors.textMuted }]}>
                {dates(hw) || 'Son gün yok'}{late ? ' (geçti)' : ''}
              </Text>
              {hw.r && !pr ? <Text style={[st.m, { color: colors.accent }]}>➕ Daha önce zorlandığın cümleler varsa en fazla {hw.r} tanesi de eklenecek.</Text> : null}
              {pr ? (
                <View style={{ marginTop: spacing.sm }}>
                  <View style={[st.bar, { backgroundColor: colors.border }]}>
                    <View style={[st.barFill, { backgroundColor: colors.primary, width: `${Math.round((pr.done / pr.total) * 100)}%` }]} />
                  </View>
                  <Text style={[st.m, { color: colors.primary, fontWeight: '800' }]}>
                    {pr.done}/{pr.total} tamam · kaldığın yerden devam edebilirsin, yaptıkların öğretmenine görünür
                  </Text>
                </View>
              ) : null}
              <View style={st.row}>
                <SmallButton title={hw.type === 'task' ? 'Aç' : pr ? `Devam et (${pr.done}/${pr.total})` : 'Başla'} filled onPress={() => start(hw)} style={{ flex: 1 }} />
                {canRemove(hw) ? <SmallButton title="Sil" color={colors.textMuted} onPress={() => remove(hw)} /> : null}
              </View>
            </Card>
          );
            })}
          </React.Fragment>
        ))}

        <SectionTitle>BİTENLER</SectionTitle>
        {done.length ? <Text style={{ color: colors.textFaint, fontSize: font.tiny, marginBottom: spacing.sm }}>Biten ödevi 🗑 ile listenden silebilirsin; öğretmenine giden sonuç kalır.</Text> : null}
        {done.length === 0 ? <Empty text="Henüz biten ödev yok." /> : null}
        {done.map((hw) => {
          const del = canRemove(hw) ? <SmallButton title="🗑" color={colors.textMuted} onPress={() => remove(hw)} /> : null;
          if (hw.type === 'task') {
            return (
              <Card key={hw.id} onPress={() => navigation.navigate('Task', { id: hw.id })}>
                <View style={st.head}>
                  <Text style={[st.t, { color: colors.text, flex: 1 }]}>{branchOf(hw.branch).emoji} {hw.title}</Text>
                  {del}
                </View>
                <Text style={[st.m, { color: colors.textMuted }]}>
                  ✓ Tamamlandı · {hw.result.sent ? 'öğretmenine iletildi' : '⏳ internet gelince iletilecek'}
                </Text>
                <Text style={[st.m, { color: colors.textFaint }]}>{dates(hw)}</Text>
                {hw.fb ? <Text style={[st.m, { color: colors.accent, fontWeight: '800' }]}>💬 Öğretmeninden geri bildirim{hw.fb.score != null ? ` · ${hw.fb.score} puan` : ''}</Text> : null}
              </Card>
            );
          }
          const vals = Object.values(hw.result.res);
          const c = vals.filter((v) => v === 1).length;
          return (
            <Card key={hw.id} onPress={() => navigation.navigate('HomeworkDone', { id: hw.id })}>
              <View style={st.head}>
                <Text style={[st.t, { color: colors.text, flex: 1 }]}>{hw.title}</Text>
                {del}
              </View>
              <Text style={[st.m, { color: colors.textMuted }]}>
                {c}/{vals.length} doğru · {hw.cloud ? (hw.result.sent ? '✓ öğretmenine gönderildi' : '⏳ internet gelince gönderilecek') : 'QR için dokun'}
              </Text>
              <Text style={[st.m, { color: colors.textFaint }]}>{dates(hw)}</Text>
            </Card>
          );
        })}
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  t: { fontSize: font.body, fontWeight: '800' },
  m: { fontSize: font.small, marginTop: 3 },
  row: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  bar: { height: 8, borderRadius: 4, overflow: 'hidden' },
  barFill: { height: 8, borderRadius: 4 },
  kalan: { borderRadius: 999, paddingHorizontal: 9, paddingVertical: 3 },
  kalanT: { fontSize: font.tiny, fontWeight: '800' },
  gun: { flex: 1, alignItems: 'center', paddingVertical: 6, borderRadius: 10 },
  gunAd: { fontSize: 11, fontWeight: '800' },
  gunNo: { fontSize: font.body, fontWeight: '800', marginTop: 2 },
  gunSayi: { minWidth: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginTop: 4, paddingHorizontal: 5 },
  gunSayiT: { color: '#fff', fontSize: 11, fontWeight: '900' },
  gunBos: { height: 20, marginTop: 4 },
});
