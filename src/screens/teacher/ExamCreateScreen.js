// Deneme sınavı oluştur (öğretmen): LGS biçiminde, sorular havuzdan otomatik ve konulara dengeli dağılır.
//   Ders denemesi: sınıfın dersinden LGS'deki soru sayısı ve süre payı (ör. İnkılap 10 soru, 15 dk).
//   Tam LGS denemesi: Sözel 50 soru / 75 dk + Sayısal 40 soru / 80 dk.
// Sonuçlar (doğru, yanlış, boş, net) ve sınıf sıralaması öğrenciler bitirdikçe otomatik gelir.
import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, ActivityIndicator } from 'react-native';
import { spacing, font } from '../../theme';
import { useTheme } from '../../context/ThemeContext';
import { useTeacher } from '../../teacher/TeacherContext';
import { useRole } from '../../context/RoleContext';
import DuePicker, { nextWeekDue } from '../../teacher/DuePicker';
import { Header, Card, SectionTitle, Field, SmallButton, Chip, Empty } from '../../teacher/ui';
import { BANK_DERSLER, DERS_ADI, LGS_BOLUMLER, lgsDersTesti, havuzYukle, dengeliSec, odevSorusu } from '../../teacher/bank';

const sinifNo = (cls) => +((String((cls && cls.name) || '').match(/^\s*(\d{1,2})/) || [])[1] || 0);

export default function ExamCreateScreen({ route, navigation }) {
  const { classId } = route.params;
  const { colors } = useTheme();
  const t = useTeacher();
  const { branchId } = useRole();
  const cls = t.getClass(classId);
  const ders = (cls && cls.branch) || branchId;
  const sinif = sinifNo(cls) || 8;
  const dersVar = BANK_DERSLER.includes(ders) && !!lgsDersTesti(ders);
  const [tur, setTur] = useState(dersVar ? 'ders' : 'tam');
  const [havuz, setHavuz] = useState({});
  const [durum, setDurum] = useState('yukleniyor');
  const [due, setDue] = useState(nextWeekDue);
  const [title, setTitle] = useState('');

  // Biçim: bölümler → testler.
  const bicim = useMemo(() => (tur === 'ders' && dersVar ? [lgsDersTesti(ders)] : LGS_BOLUMLER), [tur, dersVar, ders]);
  const gereken = useMemo(() => [...new Set(bicim.flatMap((b) => b.testler.map((x) => x.ders)))], [bicim]);

  useEffect(() => {
    let live = true;
    setDurum('yukleniyor');
    Promise.all(gereken.map((d) => havuzYukle(d, sinif).then((l) => [d, l]).catch(() => [d, null])))
      .then((rows) => {
        if (!live) return;
        setHavuz(Object.fromEntries(rows.map(([d, l]) => [d, l || []])));
        setDurum(rows.some(([, l]) => l == null) ? 'hata' : 'tamam');
      });
    return () => {
      live = false;
    };
  }, [gereken, sinif]);

  if (!cls) return <View style={{ flex: 1, backgroundColor: colors.bg }}><Header title="Sınıf bulunamadı" onBack={() => navigation.goBack()} /></View>;

  const testler = bicim.flatMap((b) => b.testler);
  const eksik = testler.filter((x) => (havuz[x.ders] || []).length < x.n);
  const toplamSoru = testler.reduce((s, x) => s + Math.min(x.n, (havuz[x.ders] || []).length), 0);
  const toplamDk = bicim.reduce((s, b) => s + b.dk, 0);
  const otoBaslik = tur === 'ders' && dersVar ? `${DERS_ADI[ders]} denemesi · ${toplamSoru} soru` : `LGS denemesi · ${toplamSoru} soru`;

  const olustur = () => {
    const qs = [];
    const bolumler = bicim.map((b) => ({
      ad: b.ad,
      dk: b.dk,
      testler: b.testler.map((x) => {
        const secilen = dengeliSec(havuz[x.ders] || [], x.n).map(odevSorusu);
        qs.push(...secilen);
        return { ders: x.ders, ad: DERS_ADI[x.ders], n: secilen.length };
      }),
    }));
    const ad = (title.trim() || otoBaslik).slice(0, 80);
    const exam = { ad, sinif, bolumler, net: 'd-y/3' };
    const { list } = t.addHomeworks(classId, [{ type: 'exam', title: ad, qs, exam, src: 'deneme', due }]);
    navigation.replace('HomeworkShare', { classId, hwIds: list.map((h) => h.id) });
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Header title="Deneme sınavı" subtitle={`${cls.name} · LGS biçiminde`} onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={{ padding: spacing.md, paddingBottom: 120 }} keyboardShouldPersistTaps="handled">
        <SectionTitle>DENEME TÜRÜ</SectionTitle>
        <View style={st.wrap}>
          {dersVar ? <Chip label={`📘 ${DERS_ADI[ders]} denemesi`} active={tur === 'ders'} onPress={() => setTur('ders')} /> : null}
          <Chip label="📚 Tam LGS denemesi" active={tur === 'tam'} onPress={() => setTur('tam')} />
        </View>
        {!dersVar ? <Text style={{ color: colors.textMuted, fontSize: font.small, marginTop: spacing.xs }}>Bu dersin LGS'de testi yok; tam LGS denemesi gönderebilirsin.</Text> : null}

        <SectionTitle>İÇERİK</SectionTitle>
        {durum === 'yukleniyor' ? <ActivityIndicator color={colors.accent} /> : null}
        {bicim.map((b) => (
          <Card key={b.ad} style={{ paddingVertical: spacing.sm }}>
            <Text style={{ color: colors.text, fontWeight: '800' }}>{b.ad} · {b.dk} dakika</Text>
            {b.testler.map((x) => {
              const var_ = (havuz[x.ders] || []).length;
              return (
                <Text key={x.ders} style={{ color: var_ >= x.n ? colors.textMuted : colors.danger || '#C0392B', fontSize: font.small, marginTop: 2 }}>
                  {DERS_ADI[x.ders]}: {x.n} soru {var_ >= x.n ? '✓' : `— havuzda ${var_} soru var`}
                </Text>
              );
            })}
          </Card>
        ))}
        {durum === 'hata' ? <Empty text="Soru havuzuna ulaşılamadı. İnternet bağlantını kontrol edip yeniden dene." /> : null}
        {durum === 'tamam' && eksik.length ? (
          <Text style={{ color: colors.textMuted, fontSize: font.small }}>Eksik testler havuzdaki soru kadar gönderilir; havuz büyüdükçe tam sayıya ulaşır.</Text>
        ) : null}

        <SectionTitle>SON GÜN</SectionTitle>
        <DuePicker value={due} onChange={setDue} />
        <Field label="Başlık (isteğe bağlı)" value={title} onChangeText={setTitle} placeholder={otoBaslik} maxLength={80} />

        <Card style={{ marginTop: spacing.md }}>
          <Text style={{ color: colors.text, fontSize: font.small }}>
            Süre {toplamDk} dakika; süre bitince sınav kendiliğinden biter. Net = doğru − yanlış ÷ 3.
          </Text>
        </Card>
        <SmallButton title={`Denemeyi gönder (${toplamSoru} soru)`} filled onPress={olustur} disabled={durum !== 'tamam' || !toplamSoru} style={{ marginTop: spacing.md, alignSelf: 'flex-start' }} />
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
});
