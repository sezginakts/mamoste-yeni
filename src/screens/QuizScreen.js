// Öğrenci: test ödevi (etkinlik havuzlarından çoktan seçmeli). Her cevaptan sonra ilerleme kaydedilir;
// yarıda çıkılırsa "Devam et" kaldığı sorudan başlar. Cevap anında doğru/yanlış gösterilir, kazanılan ⭐ sayılır.
import React, { useMemo, useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { spacing, font, radius } from '../theme';
import { useTheme } from '../context/ThemeContext';
import { useProgress } from '../context/ProgressContext';
import ProgressBar from '../components/ProgressBar';
import Button from '../components/Button';

export default function QuizScreen({ route, navigation }) {
  const { id } = route.params;
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { state, saveHomeworkProgress, completeHomework } = useProgress();
  const hw = state.homeworks[id];
  const qs = useMemo(() => (hw && hw.qs) || [], [hw]);
  // Önceki oturumda cevaplananlar atlanır.
  const [onceki] = useState(() => ({ ...((hw && hw.progress && hw.progress.res) || {}) }));
  const kalan = useMemo(() => qs.filter((q) => onceki[q.id] == null), [qs, onceki]);
  const [i, setI] = useState(0);
  const [secim, setSecim] = useState(null);
  const [cevaplar, setCevaplar] = useState([]); // bu oturum: [{ id, grade }]
  const [kazanc, setKazanc] = useState(0);

  if (!hw || !qs.length) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, padding: spacing.lg, paddingTop: insets.top + spacing.lg }}>
        <Text style={{ color: colors.text, fontWeight: '800' }}>Bu test açılamadı.</Text>
        <Button title="Geri" variant="secondary" onPress={() => navigation.goBack()} style={{ marginTop: spacing.md }} />
      </View>
    );
  }
  const liste = kalan.length ? kalan : qs;
  const q = liste[i];
  const yapilan = qs.length - liste.length + i; // önceki + bu oturumda geçilen
  const dogru = secim != null && secim === q.a;

  const sec = (k) => {
    if (secim != null) return;
    setSecim(k);
    const ok = k === q.a;
    setKazanc((x) => x + 1 + (ok ? 1 : 0));
    setCevaplar((c) => [...c, { id: q.id, grade: ok ? 'know' : 'forgot' }]);
    // Son soru değilse ilerleme hemen kaydedilir (son soruda sonuç gönderilir).
    if (i < liste.length - 1) saveHomeworkProgress(id, { [q.id]: ok ? 1 : 0 }, qs.length);
  };
  const sonraki = () => {
    if (i < liste.length - 1) {
      setI((x) => x + 1);
      setSecim(null);
      return;
    }
    completeHomework(id, cevaplar);
    navigation.replace('HomeworkDone', { id });
  };

  const renk = (k) => {
    if (secim == null) return { bg: colors.card, bd: colors.border, tx: colors.text };
    if (k === q.a) return { bg: colors.success + '22', bd: colors.success, tx: colors.text };
    if (k === secim) return { bg: colors.danger + '1A', bd: colors.danger, tx: colors.text };
    return { bg: colors.card, bd: colors.border, tx: colors.textMuted };
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, paddingTop: insets.top + spacing.sm, paddingBottom: insets.bottom + spacing.md }}>
      <View style={st.ust}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={12} accessibilityLabel="Kapat (ilerlemen kaydedildi)">
          <Text style={{ color: colors.textMuted, fontSize: 22, fontWeight: '700' }}>✕</Text>
        </Pressable>
        <View style={{ flex: 1, marginHorizontal: spacing.md }}>
          <ProgressBar ratio={(yapilan + (secim != null ? 1 : 0)) / qs.length} />
        </View>
        <Text style={{ color: colors.text, fontWeight: '800' }}>{Math.min(qs.length, yapilan + 1)}/{qs.length}</Text>
      </View>
      <Text style={{ color: colors.textMuted, fontSize: font.small, textAlign: 'center', marginTop: 4 }}>
        {hw.title}{kazanc ? `  ·  +${kazanc} ⭐` : ''}
      </Text>

      <ScrollView contentContainerStyle={{ padding: spacing.lg, maxWidth: 680, width: '100%', alignSelf: 'center' }}>
        <View style={[st.soru, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={{ color: colors.text, fontSize: font.h3, fontWeight: '800', lineHeight: 28 }}>{q.q}</Text>
        </View>
        {q.opts.map((o, k) => {
          const r = renk(k);
          return (
            <Pressable
              key={k}
              onPress={() => sec(k)}
              disabled={secim != null}
              style={({ pressed }) => [st.sik, { backgroundColor: r.bg, borderColor: r.bd, opacity: pressed ? 0.85 : 1 }]}
              accessibilityLabel={`${String.fromCharCode(65 + k)} şıkkı: ${o}`}
            >
              <View style={[st.harf, { borderColor: r.bd }]}>
                <Text style={{ color: r.tx, fontWeight: '900' }}>{String.fromCharCode(65 + k)}</Text>
              </View>
              <Text style={{ color: r.tx, fontSize: font.body, fontWeight: '700', flex: 1 }}>{o}</Text>
              {secim != null && k === q.a ? <Text style={{ fontSize: 18 }}>✓</Text> : null}
              {secim != null && k === secim && k !== q.a ? <Text style={{ fontSize: 18 }}>✗</Text> : null}
            </Pressable>
          );
        })}
        {secim != null ? (
          <View style={{ marginTop: spacing.md }}>
            <Text style={{ color: dogru ? colors.success : colors.danger, fontWeight: '900', fontSize: font.body, textAlign: 'center' }}>
              {dogru ? 'Doğru! +2 ⭐' : `Doğrusu: ${q.opts[q.a]}  ·  +1 ⭐ emeğin için`}
            </Text>
            {q.not ? <Text style={{ color: colors.textMuted, fontSize: font.small, textAlign: 'center', marginTop: 6 }}>{q.not}</Text> : null}
            <Button title={i < liste.length - 1 ? 'Sonraki soru →' : 'Bitir'} onPress={sonraki} style={{ marginTop: spacing.md }} />
          </View>
        ) : (
          <Text style={{ color: colors.textFaint, fontSize: font.tiny, textAlign: 'center', marginTop: spacing.md }}>
            Yarıda çıkarsan ilerlemen kaydedilir; kaldığın yerden devam edersin.
          </Text>
        )}
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  ust: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.lg },
  soru: { borderWidth: 1, borderRadius: radius.lg, padding: spacing.lg, marginBottom: spacing.md },
  sik: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, borderWidth: 2, borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.sm },
  harf: { width: 32, height: 32, borderRadius: 16, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
});
