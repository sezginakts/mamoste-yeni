// Dönüşümlü gözlem: bu derste değerlendirilecek 4–5 öğrenci sırayla (degerlendirme.gozlemOnerisi).
// Bir öğrenci = 4 dokunuş; "Kaydet ve sonraki" / "Atla". route.params.studentIds verilirse o öğrenciler.
import React, { useMemo, useState } from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { spacing, font } from '../../theme';
import { useTheme } from '../../context/ThemeContext';
import { useTeacher } from '../../teacher/TeacherContext';
import { Header, Card, SmallButton, Empty } from '../../teacher/ui';
import GozlemGirisi from '../../teacher/GozlemGirisi';
import { gozlemOnerisi, gozlemOzeti, donem } from '../../teacher/degerlendirme';

export default function GozlemScreen({ route, navigation }) {
  const { classId, studentIds } = route.params;
  const { colors } = useTheme();
  const t = useTeacher();
  const cls = t.getClass(classId);
  // Liste ekran açılınca bir kez belirlenir (kaydettikçe yeniden sıralanmasın).
  const [ids] = useState(() => (studentIds && studentIds.length ? studentIds : cls ? gozlemOnerisi(cls, 5).map((s) => s.id) : []));
  const [i, setI] = useState(0);
  const [deger, setDeger] = useState({});
  const [kayit, setKayit] = useState(0);
  const s = cls && ids[i] ? cls.students[ids[i]] : null;
  const oz = useMemo(() => (s ? gozlemOzeti(s) : null), [s]);

  if (!cls) return <View style={{ flex: 1, backgroundColor: colors.bg }}><Header title="Sınıf bulunamadı" onBack={() => navigation.goBack()} /></View>;

  const sonraki = () => {
    setDeger({});
    setI((x) => x + 1);
  };
  const kaydet = () => {
    t.addGozlem(classId, s.id, deger);
    setKayit((x) => x + 1);
    sonraki();
  };
  const dolu = Object.values(deger).some(Boolean);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Header title="Bugünün gözlemi" subtitle={`${cls.name} · ${donem().ad}`} onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={{ padding: spacing.md, paddingBottom: spacing.xxl }} keyboardShouldPersistTaps="handled">
        {!ids.length ? (
          <Empty text="Bugün gözlenecek öğrenci kalmadı." />
        ) : !s ? (
          <Card style={{ alignItems: 'center', paddingVertical: spacing.lg }}>
            <Text style={{ fontSize: 32 }}>✅</Text>
            <Text style={{ color: colors.text, fontWeight: '800', marginTop: 6 }}>{kayit} öğrencinin gözlemi kaydedildi</Text>
            <Text style={{ color: colors.textMuted, fontSize: font.small, textAlign: 'center', marginTop: 4 }}>
              Her derste birkaç öğrenci gözlenince dönem içinde bütün sınıf sırayla değerlendirilmiş olur.
            </Text>
            <SmallButton title="Sınıfa dön" filled onPress={() => navigation.goBack()} style={{ marginTop: spacing.md }} />
          </Card>
        ) : (
          <>
            <Text style={{ color: colors.textMuted, fontSize: font.small }}>
              {i + 1} / {ids.length} · Bu dönem {oz.n ? `${oz.n} kez gözlendi` : 'henüz gözlenmedi'}
            </Text>
            <Text style={{ color: colors.text, fontSize: font.h2, fontWeight: '900', marginTop: 2 }}>
              {s.no} {s.nk || s.nick || ''}
            </Text>
            <Card style={{ marginTop: spacing.sm }}>
              <GozlemGirisi value={deger} onChange={setDeger} />
            </Card>
            <View style={[st.row, { marginTop: spacing.md }]}>
              <SmallButton title="Atla" onPress={sonraki} />
              <View style={{ flex: 1 }} />
              <SmallButton title={i + 1 < ids.length ? 'Kaydet ve sonraki →' : 'Kaydet ve bitir'} filled disabled={!dolu} onPress={kaydet} />
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
