// Öğretmenin kendi sorusu (müfredat dışı konu da olabilir). Cihazda saklanır; konu ağacında "Kendi konularım"
// altında görünür ve testlere eklenebilir.
import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet } from 'react-native';
import { spacing, font, radius } from '../../theme';
import { useTheme } from '../../context/ThemeContext';
import { Header, Card, SectionTitle, Field, SmallButton, Chip, confirmAction, notify } from '../../teacher/ui';
import { DERS_ADI, kendiSorulari, kendiSoruKaydet, kendiSoruSil } from '../../teacher/bank';

const HARF = ['A', 'B', 'C', 'D'];

export default function OwnQuestionScreen({ route, navigation }) {
  const { ders, sinif } = route.params || {};
  const { colors } = useTheme();
  const [liste, setListe] = useState([]);
  const [konu, setKonu] = useState('');
  const [metin, setMetin] = useState('');
  const [soru, setSoru] = useState('');
  const [siklar, setSiklar] = useState(['', '', '', '']);
  const [dogru, setDogru] = useState(null);

  useEffect(() => {
    kendiSorulari().then(setListe);
  }, []);
  const buradakiler = liste.filter((q) => q.ders === ders && q.sinif === sinif);
  const konuOneri = [...new Set(buradakiler.map((q) => q.konu))];

  const hazir = konu.trim() && soru.trim() && siklar.every((s) => s.trim()) && dogru != null;
  const kaydet = async () => {
    if (!hazir) {
      notify('Eksik', 'Konu, soru, dört şık ve doğru cevap gerekli.');
      return;
    }
    const q = metin.trim() ? `${metin.trim()}\n\n${soru.trim()}` : soru.trim();
    const next = await kendiSoruKaydet({ ders, sinif, konu: konu.trim().slice(0, 60), q, opts: siklar.map((s) => s.trim()), a: dogru });
    setListe(next);
    setMetin('');
    setSoru('');
    setSiklar(['', '', '', '']);
    setDogru(null);
  };
  const sil = (q) =>
    confirmAction({
      title: 'Soru silinsin mi?',
      message: 'Bu soru kendi sorularından silinir. Daha önce gönderilen testler etkilenmez.',
      ok: 'Sil',
      destructive: true,
      onOk: async () => setListe(await kendiSoruSil(q.id)),
    });

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Header title="Kendi sorum" subtitle={`${DERS_ADI[ders] || ders} · ${sinif}. sınıf`} onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={{ padding: spacing.md, paddingBottom: 80 }} keyboardShouldPersistTaps="handled">
        <Field label="Konu (müfredat dışı da olabilir)" value={konu} onChangeText={setKonu} placeholder="Örn. Okuma stratejileri" maxLength={60} />
        {konuOneri.length ? (
          <View style={st.wrap}>
            {konuOneri.map((k) => (
              <Chip key={k} small label={k} active={konu === k} onPress={() => setKonu(k)} />
            ))}
          </View>
        ) : null}
        <Field label="Metin / tablo (isteğe bağlı)" value={metin} onChangeText={setMetin} multiline maxLength={2000} />
        <Field label="Soru" value={soru} onChangeText={setSoru} multiline maxLength={500} />
        <SectionTitle>ŞIKLAR — doğru cevabın harfine dokun</SectionTitle>
        {siklar.map((s, i) => (
          <View key={i} style={st.sikSatir}>
            <Pressable
              onPress={() => setDogru(i)}
              style={[st.harf, { borderColor: dogru === i ? colors.success || colors.accent : colors.border, backgroundColor: dogru === i ? colors.success || colors.accent : 'transparent' }]}
              accessibilityLabel={`${HARF[i]} doğru cevap`}
            >
              <Text style={{ color: dogru === i ? '#fff' : colors.text, fontWeight: '800' }}>{HARF[i]}</Text>
            </Pressable>
            <View style={{ flex: 1 }}>
              <Field value={s} onChangeText={(v) => setSiklar((p) => p.map((x, k) => (k === i ? v : x)))} placeholder={`${HARF[i]} şıkkı`} maxLength={300} />
            </View>
          </View>
        ))}
        <SmallButton title="Soruyu kaydet" filled onPress={kaydet} disabled={!hazir} style={{ marginTop: spacing.sm, alignSelf: 'flex-start' }} />

        <SectionTitle>{`KAYITLI SORULARIM (${buradakiler.length})`}</SectionTitle>
        {buradakiler.map((q) => (
          <Card key={q.id} style={{ paddingVertical: spacing.sm }}>
            <Text style={{ color: colors.textMuted, fontSize: font.tiny }}>{q.konu}</Text>
            <Text style={{ color: colors.text, marginTop: 2 }} numberOfLines={3}>{q.q}</Text>
            <Text style={{ color: colors.textMuted, fontSize: font.tiny, marginTop: 4 }}>Doğru: {HARF[q.a]}) {q.opts[q.a]}</Text>
            <SmallButton title="🗑 Sil" onPress={() => sil(q)} style={{ alignSelf: 'flex-end', marginTop: spacing.xs }} />
          </Card>
        ))}
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginBottom: spacing.sm },
  sikSatir: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  harf: { width: 36, height: 36, borderRadius: radius.pill, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
});
