// Öğrenci detayındaki puan paneli (ders içi puanın öğrenci görünümü).
//   Üstte: bu haftanın yıldızı (artılar) + eksiler (yalnız öğretmen görür) ve kategori toplamları.
//   Ortada: bugüne hızlı artı/eksi (ileri tarihli puan yok — puan derste verilir).
//   Altta: son günlerin kayıtları; yanlış kayıt ✕ ile silinir.
import React, { useMemo } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { spacing, font, radius } from '../theme';
import { useTheme } from '../context/ThemeContext';
import { pointsOnDay, pointsThisWeek, pointsByTag, pointTag, POINT_PLUS, POINT_MINUS, POINT_EMOJI } from './analytics';

const HAZIRLIK_ETIKET = ['Hazırlıklı', 'Hazırlıksız'];
const GUN_ADI =['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
const AY_ADI = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
const gunYaz = (ms) => {
  const d = new Date(ms);
  if (d.toDateString() === new Date().toDateString()) return 'Bugün';
  return `${GUN_ADI[d.getDay()]} ${d.getDate()} ${AY_ADI[d.getMonth()]}`;
};

export default function PointsPanel({ student, onAdd, onRemove, colors: disRenk }) {
  const tema = useTheme();
  const colors = disRenk || tema.colors;
  const bugun = useMemo(() => pointsOnDay(student, Date.now()), [student]);
  const hafta = useMemo(() => pointsThisWeek(student), [student]);
  const toplam = useMemo(() => pointsByTag(student), [student]);
  const kayitlar = useMemo(
    () => (student.points || []).filter((p) => p && p.at).sort((a, b) => b.at - a.at).slice(0, 20),
    [student.points]
  );

  const satir = (x, d) => {
    const n = bugun.etiketler[x.tag] || 0;
    const renk = d > 0 ? colors.success : colors.danger;
    // Hazırlık günde tek durum: işaretliyse "✓ bugün", yeniden dokunmak geri alır.
    if (HAZIRLIK_ETIKET.includes(x.tag)) {
      return (
        <Pressable
          key={x.tag}
          onPress={() => onAdd(d, x.tag)}
          style={[st.secenek, { borderColor: renk, backgroundColor: n ? renk + '2A' : d > 0 ? renk + '14' : 'transparent', borderWidth: n ? 2.5 : 1.5 }]}
          accessibilityLabel={`${x.tag}${n ? ' (bugün işaretli, geri almak için dokun)' : ''}`}
        >
          <Text style={{ fontSize: 18 }}>{x.e}</Text>
          <Text style={{ color: colors.text, fontWeight: '800', fontSize: font.tiny }} numberOfLines={1}>{x.tag}</Text>
          <Text style={{ color: renk, fontWeight: '900', fontSize: font.small }}>{n ? '✓ bugün' : d > 0 ? '+1' : '−1'}</Text>
        </Pressable>
      );
    }
    return (
      <Pressable
        key={x.tag}
        onPress={() => onAdd(d, x.tag)}
        style={[st.secenek, { borderColor: renk, backgroundColor: d > 0 ? renk + '14' : 'transparent' }]}
        accessibilityLabel={`${x.tag} ${d > 0 ? 'artı' : 'eksi'} bir`}
      >
        <Text style={{ fontSize: 18 }}>{x.e}</Text>
        <Text style={{ color: colors.text, fontWeight: '800', fontSize: font.tiny }} numberOfLines={1}>{x.tag}</Text>
        <Text style={{ color: renk, fontWeight: '900', fontSize: font.small }}>{d > 0 ? '+1' : '−1'}{n ? ` · bugün ${Math.abs(n)}` : ''}</Text>
      </Pressable>
    );
  };

  return (
    <View style={[st.kart, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={st.ust}>
        <View>
          <Text style={{ color: colors.text, fontSize: font.h2, fontWeight: '900' }}>⭐ {hafta.arti}</Text>
          <Text style={{ color: colors.textMuted, fontSize: font.tiny, fontWeight: '700' }}>bu hafta artı (öğrenci görür)</Text>
        </View>
        {hafta.eksi ? (
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={{ color: colors.danger, fontSize: font.h3, fontWeight: '900' }}>{hafta.eksi}</Text>
            <Text style={{ color: colors.textMuted, fontSize: font.tiny }}>eksi (yalnız sen)</Text>
          </View>
        ) : null}
      </View>
      <Text style={{ color: colors.textMuted, fontSize: font.tiny, marginTop: 6 }}>
        Toplam: {POINT_PLUS.map((x) => `${x.e} ${toplam[x.tag] || 0}`).join('  ')}
        {POINT_MINUS.some((x) => toplam[x.tag]) ? `  ·  ${POINT_MINUS.map((x) => `${x.e} ${toplam[x.tag] || 0}`).join('  ')}` : ''}
      </Text>

      <Text style={[st.grup, { color: colors.textMuted }]}>BUGÜN YILDIZ VER</Text>
      <View style={st.sira}>{POINT_PLUS.map((x) => satir(x, 1))}</View>
      <Text style={[st.grup, { color: colors.textMuted }]}>DAVRANIŞ KAYDI · YALNIZ SEN GÖRÜRSÜN</Text>
      <View style={st.sira}>{POINT_MINUS.map((x) => satir(x, -1))}</View>
      <Text style={{ color: colors.textFaint, fontSize: font.tiny, marginTop: 6 }}>Yıldızlar ve davranış kayıtları değerlendirmeye (gözlem, çıktı, ödev) girmez.</Text>

      {kayitlar.length ? (
        <>
          <Text style={[st.grup, { color: colors.textMuted }]}>SON KAYITLAR</Text>
          {kayitlar.map((p) => {
            const tag = pointTag(p.tag, p.d);
            // Bugünkü birikmiş kayıtta (ör. +4) birer birer geri alınır; ✕ kaydın tamamını siler.
            const birGeri = Math.abs(p.d) > 1 && new Date(p.at).toDateString() === new Date().toDateString() && p.tag === tag && !HAZIRLIK_ETIKET.includes(tag);
            return (
              <View key={p.id} style={[st.kayit, { borderTopColor: colors.border }]}>
                <Text style={{ color: p.d > 0 ? colors.success : colors.danger, fontWeight: '900', width: 40 }}>{p.d > 0 ? `+${p.d}` : p.d}</Text>
                <Text style={{ color: colors.text, flex: 1 }}>{POINT_EMOJI[tag] || ''} {tag}</Text>
                <Text style={{ color: colors.textFaint, fontSize: font.tiny, marginRight: spacing.sm }}>{gunYaz(p.at)}{p.per ? ` · ${p.per}. ders` : ''}</Text>
                {birGeri ? (
                  <Pressable onPress={() => onAdd(p.d > 0 ? -1 : 1, tag)} hitSlop={6} style={[st.geri, { borderColor: colors.border }]} accessibilityLabel={`${tag} kaydından 1 geri al`}>
                    <Text style={{ color: colors.textMuted, fontWeight: '800', fontSize: font.tiny }}>1 geri al</Text>
                  </Pressable>
                ) : null}
                <Pressable onPress={() => onRemove(p.id)} hitSlop={8} accessibilityLabel="Kaydı sil">
                  <Text style={{ color: colors.textFaint }}>✕</Text>
                </Pressable>
              </View>
            );
          })}
        </>
      ) : null}
    </View>
  );
}

const st = StyleSheet.create({
  kart: { borderWidth: 1, borderRadius: radius.lg, padding: spacing.md, marginTop: spacing.xs },
  ust: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  grup: { fontSize: font.tiny, fontWeight: '900', letterSpacing: 1, marginTop: spacing.md, marginBottom: 6 },
  sira: { flexDirection: 'row', gap: 6 },
  secenek: { flex: 1, borderWidth: 1.5, borderRadius: radius.md, paddingVertical: 6, alignItems: 'center', gap: 1 },
  geri: { borderWidth: 1, borderRadius: radius.sm, paddingHorizontal: 8, paddingVertical: 3, marginRight: spacing.sm },
  kayit: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6, borderTopWidth: StyleSheet.hairlineWidth },
});
