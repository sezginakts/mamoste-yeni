// Etkinlikler: branşın oyunları kart olarak. Yalnız kartın “▶ Oyna” düğmesi oyunu açar (sınıf düzeyi oyunun içinden değişir,
// son seçilen hatırlanır). İçeriği olmayan oyun türleri gösterilmez. Türün `branches` listesi varsa yalnız o branşlarda.
// Tahtada oynatmak için tek oyunu ⬇ İndir (ActivityPlay). Akıllı Tahta ekranı 2026-11-27'de kaldırıldı (kullanıcı kararı).
import React from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, useWindowDimensions } from 'react-native';
import { spacing, font, radius, inkOn } from '../../theme';
import { useTheme } from '../../context/ThemeContext';
import { useRole } from '../../context/RoleContext';
import { activitiesFor, ACTIVITY_TYPES } from '../../data/activities';
import { Header, Card } from '../../teacher/ui';
import { ANA_TEMA_PALET } from '../../teacher/anaSayfaTemasi';
import { KarakalemGolge, KartDama, KartBant } from '../../components/AnaSayfaDekor';

const gradeRange = (gs) => {
  const u = [...new Set(gs.filter(Boolean))].sort((a, b) => a - b);
  if (!u.length) return '';
  const run = u.every((g, i) => !i || g === u[i - 1] + 1);
  return `${u.length > 1 && run ? `${u[0]}–${u[u.length - 1]}` : u.join(', ')}. sınıf`;
};

export default function ActivitiesScreen({ navigation, route }) {
  const { colors, shadow } = useTheme();
  const P = colors.anaTema ? ANA_TEMA_PALET[colors.anaTema] : null;
  const { branchId, branch } = useRole();
  const { width } = useWindowDimensions();
  const list = activitiesFor(branchId);
  const games = Object.entries(ACTIVITY_TYPES)
    .filter(([, t]) => !t.branches || t.branches.includes(branchId))
    .map(([type, t]) => ({ type, t, items: list.filter((a) => a.type === type) }))
    .filter((g) => g.items.length);
  const cols = width >= 900 ? 3 : width >= 560 ? 2 : 1;

  const open = (g) => navigation.navigate('ActivityPlay', { type: g.type });

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Header title="Etkinlikler" subtitle={branch ? `${branch.emoji} ${branch.name}` : ''} onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={{ padding: spacing.md, paddingBottom: spacing.xxl }}>
        {games.length ? (
          <View style={st.grid}>
            {games.map((g, i) => {
              const c = i % 2 ? colors.dugme || colors.second : colors.accent;
              return (
                <View key={g.type} style={[st.card, { width: `${100 / cols}%` }]}>
                  {/* Öğretmen temasının kart süsleri (gölge, şerit, kâğıt bant) — ui.Card ile aynı; iç kutu köşeleri kırptığı için dışta */}
                  <View style={[{ flex: 1 }, shadow, P && P.kart && { borderRadius: P.kart.borderRadius }]}>
                  {P ? <KarakalemGolge tema={colors.anaTema} boy={12} tohum={i + 3} /> : null}
                  <View style={[st.inner, { backgroundColor: colors.card, borderColor: colors.border }, P && P.kart]}>
                    {P ? <KartDama tema={colors.anaTema} /> : null}
                    <View style={[st.art, { backgroundColor: c + '1F' }]}>
                      <Text style={{ fontSize: 52 }}>{g.t.icon}</Text>
                    </View>
                    <View style={{ padding: spacing.md, gap: 6, flex: 1 }}>
                      <Text style={{ color: colors.text, fontWeight: '900', fontSize: font.h3 }}>{g.t.name}</Text>
                      <Text style={{ color: colors.textMuted, fontSize: font.small, lineHeight: 20 }} numberOfLines={3}>
                        {g.t.desc}
                      </Text>
                      <View style={st.foot}>
                        <Text style={{ color: c, fontWeight: '800', fontSize: font.small }}>{gradeRange(g.items.some((a) => !a.grade) ? (branch ? branch.grades : []) : g.items.map((a) => a.grade))}</Text>
                        <Pressable
                          onPress={() => open(g)}
                          accessibilityRole="button"
                          accessibilityLabel={`${g.t.name} oyununu aç`}
                          hitSlop={6}
                          style={({ pressed }) => [st.play, { backgroundColor: c }, pressed && { opacity: 0.8, transform: [{ scale: 0.97 }] }]}
                        >
                          <Text style={[st.playT, { color: inkOn(c) }]}>▶ Oyna</Text>
                        </Pressable>
                      </View>
                    </View>
                  </View>
                  {P ? <KartBant tema={colors.anaTema} sira={i} /> : null}
                  </View>
                </View>
              );
            })}
          </View>
        ) : (
          <Card style={{ flexDirection: 'row', gap: spacing.md, alignItems: 'center' }}>
            <Text style={{ fontSize: 22 }}>⏳</Text>
            <Text style={{ color: colors.textMuted, fontSize: font.small, flex: 1 }}>{branch ? `${branch.name} için` : 'Bu ders için'} oyunlar hazırlanıyor. Eklendiğinde burada görünecek.</Text>
          </Card>
        )}
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -spacing.sm / 2 },
  card: { padding: spacing.sm / 2 },
  inner: { borderRadius: radius.lg, borderWidth: 1, overflow: 'hidden', flex: 1 },
  art: { height: 110, alignItems: 'center', justifyContent: 'center' },
  foot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 'auto', paddingTop: 6 },
  play: { borderRadius: radius.pill, paddingHorizontal: 16, paddingVertical: 8 },
  playT: { color: '#fff', fontWeight: '900', fontSize: font.small },
});
