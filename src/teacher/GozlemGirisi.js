// Ders içi gözlem girişi: 4 ölçüt × 4 düzey (dereceli puanlama anahtarı, degerlendirme.OLCUTLER).
// Her ölçütte düzeye dokunulur; seçili düzeyin tanımı altında yazar. Gözlenmeyen ölçüt boş bırakılabilir.
import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { spacing, font, radius } from '../theme';
import { useTheme } from '../context/ThemeContext';
import { OLCUTLER, DUZEYLER } from './degerlendirme';

// 1 kırmızı · 2 amber · 3 mavi · 4 yeşil (tema accent ile success aynı turkuaz olduğu için sabit renk).
export const duzeyRenk = (v, colors) => (v === 1 ? colors.danger : v === 2 ? '#D97706' : v === 3 ? '#2563EB' : v === 4 ? '#16A34A' : colors.textFaint);

export default function GozlemGirisi({ value, onChange }) {
  const { colors } = useTheme();
  const sec = (k, v) => onChange({ ...value, [k]: value[k] === v ? undefined : v });
  return (
    <View>
      {OLCUTLER.map((o) => {
        const v = value[o.k];
        return (
          <View key={o.k} style={[st.satir, { borderColor: colors.border }]}>
            <Text style={{ color: colors.text, fontWeight: '800' }}>
              {o.e} {o.ad}
            </Text>
            <View style={st.duzeyler}>
              {[1, 2, 3, 4].map((d) => {
                const on = v === d;
                const renk = duzeyRenk(d, colors);
                return (
                  <Pressable
                    key={d}
                    onPress={() => sec(o.k, d)}
                    style={[st.duzey, { borderColor: on ? renk : colors.border, backgroundColor: on ? renk + '22' : colors.card }]}
                    accessibilityRole="button"
                    accessibilityState={{ selected: on }}
                    accessibilityLabel={`${o.ad}: ${d} ${DUZEYLER[d]}`}
                  >
                    <Text style={{ color: on ? renk : colors.text, fontWeight: '900', fontSize: font.body }}>{d}</Text>
                    <Text style={{ color: on ? renk : colors.textMuted, fontSize: 10, fontWeight: '700' }} numberOfLines={1}>
                      {DUZEYLER[d]}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <Text style={{ color: v ? colors.textMuted : colors.textFaint, fontSize: font.tiny, marginTop: 4 }}>{v ? o.d[v] : 'Gözlemediysen boş bırak.'}</Text>
          </View>
        );
      })}
    </View>
  );
}

const st = StyleSheet.create({
  satir: { paddingVertical: spacing.sm, borderBottomWidth: StyleSheet.hairlineWidth },
  duzeyler: { flexDirection: 'row', gap: 6, marginTop: 6 },
  duzey: { flex: 1, borderWidth: 1.5, borderRadius: radius.md, paddingVertical: 6, alignItems: 'center' },
});
