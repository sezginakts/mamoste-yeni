// Öğrenci: deneme sınavı (LGS biçimi). Süreli; testler arasında gezilir, şık işaretlenir ya da boş bırakılır
// (işaretli şıkka yeniden dokunmak siler). Optik form tablosundan soruya atlanır. Süre bitince sınav kendiliğinden
// biter. Sonuç: her test için doğru / yanlış / boş / net (net = doğru − yanlış ÷ 3).
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { spacing, font, radius } from '../theme';
import { useTheme } from '../context/ThemeContext';
import { useProgress } from '../context/ProgressContext';
import Button from '../components/Button';
import { confirmAction } from '../teacher/ui';

const HARF = ['A', 'B', 'C', 'D', 'E'];
const DERS_ADI = { turkce: 'Türkçe', matematik: 'Matematik', fen: 'Fen Bilimleri', inkilap: 'İnkılap Tarihi', din: 'Din Kültürü', ingilizce: 'İngilizce' };
const net = (d, y) => Math.round((d - y / 3) * 100) / 100;
const sure = (s) => {
  const v = Math.max(0, Math.floor(s));
  const dk = Math.floor(v / 60);
  return `${dk}:${String(v % 60).padStart(2, '0')}`;
};

// Testler: deneme biçiminden (bölüm → test) sorular gruplanır.
function testlerOf(hw) {
  const qs = (hw && hw.qs) || [];
  const bol = (hw && hw.exam && hw.exam.bolumler) || [];
  const out = [];
  bol.forEach((b) =>
    (b.testler || []).forEach((t) => {
      const list = qs.filter((q) => q.ders === t.ders);
      if (list.length) out.push({ ders: t.ders, ad: t.ad || DERS_ADI[t.ders] || t.ders, bolum: b.ad, qs: list });
    })
  );
  const kalan = qs.filter((q) => !out.some((t) => t.qs.includes(q)));
  if (kalan.length) out.push({ ders: 'diger', ad: 'Sorular', qs: kalan });
  return out;
}
export function denemeOzeti(hw, ans) {
  const ozet = {};
  testlerOf(hw).forEach((t) => {
    let d = 0;
    let y = 0;
    t.qs.forEach((q) => {
      if (ans[q.id] == null) return;
      if (ans[q.id] === q.a) d += 1;
      else y += 1;
    });
    ozet[t.ders] = { ad: t.ad, n: t.qs.length, d, y, b: t.qs.length - d - y, net: net(d, y) };
  });
  return ozet;
}

export default function ExamScreen({ route, navigation }) {
  const { id } = route.params;
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { state, saveExamState, saveHomeworkProgress, completeExam } = useProgress();
  const hw = state.homeworks[id];
  const testler = useMemo(() => testlerOf(hw), [hw]);
  const sira = useMemo(() => testler.flatMap((t) => t.qs.map((q, i) => ({ q, t, i }))), [testler]);
  const toplamDk = useMemo(() => ((hw && hw.exam && hw.exam.bolumler) || []).reduce((s, b) => s + (b.dk || 0), 0) || Math.ceil(sira.length * 1.5), [hw, sira]);
  const es = (hw && hw.examState) || null;
  const [ans, setAns] = useState(() => (es && es.ans) || {});
  const [k, setK] = useState(0);
  const [optik, setOptik] = useState(false);
  const [simdi, setSimdi] = useState(Date.now());
  const bitti = useRef(false);

  // simdi başlatmadan önce alınmış olabilir: geçen süre eksiye düşmesin (süre 155:04 gibi görünmesin).
  const kalanSn = es && es.startedAt ? toplamDk * 60 - Math.max(0, simdi - es.startedAt) / 1000 : toplamDk * 60;

  useEffect(() => {
    if (!es || !es.startedAt || (hw && hw.result)) return undefined;
    const iv = setInterval(() => setSimdi(Date.now()), 1000);
    return () => clearInterval(iv);
  }, [es, hw]);

  const bitir = () => {
    if (bitti.current || !hw || hw.result) return;
    bitti.current = true;
    const res = {};
    sira.forEach(({ q }) => {
      if (ans[q.id] != null) res[q.id] = ans[q.id] === q.a ? 1 : 0;
    });
    completeExam(id, res, denemeOzeti(hw, ans));
  };
  useEffect(() => {
    if (es && es.startedAt && kalanSn <= 0 && !(hw && hw.result)) bitir();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kalanSn]);

  if (!hw || !sira.length) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, padding: spacing.lg, paddingTop: insets.top + spacing.lg }}>
        <Text style={{ color: colors.text, fontWeight: '800' }}>Bu deneme açılamadı.</Text>
        <Button title="Geri" variant="secondary" onPress={() => navigation.goBack()} style={{ marginTop: spacing.md }} />
      </View>
    );
  }

  if (hw.result) return <Sonuc hw={hw} testler={testler} onGeri={() => navigation.goBack()} insets={insets} />;

  // Başlamadan önce: içerik ve süre.
  if (!es || !es.startedAt) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingTop: insets.top + spacing.lg }}>
          <Text style={{ color: colors.text, fontSize: font.h2, fontWeight: '800' }}>{hw.title}</Text>
          <Text style={{ color: colors.textMuted, marginTop: spacing.xs }}>{sira.length} soru · {toplamDk} dakika</Text>
          {testler.map((t) => (
            <Text key={t.ders} style={{ color: colors.text, marginTop: spacing.sm }}>
              • {t.ad}: {t.qs.length} soru
            </Text>
          ))}
          <View style={[st.bilgi, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={{ color: colors.text, fontSize: font.small }}>
              Süre başladıktan sonra durmaz; uygulamadan çıksan da işler. Bilmediğin soruyu boş bırakabilirsin. Net = doğru − yanlış ÷ 3.
            </Text>
          </View>
          <Button title="Sınavı başlat" onPress={() => saveExamState(id, { ans: {}, startedAt: Date.now() })} style={{ marginTop: spacing.lg }} />
          <Button title="Sonra" variant="secondary" onPress={() => navigation.goBack()} style={{ marginTop: spacing.sm }} />
        </ScrollView>
      </View>
    );
  }

  const { q, t, i } = sira[Math.min(k, sira.length - 1)];
  const isaretle = (secim) => {
    const yeni = { ...ans };
    if (yeni[q.id] === secim) delete yeni[q.id];
    else yeni[q.id] = secim;
    setAns(yeni);
    saveExamState(id, { ...es, ans: yeni });
    if (yeni[q.id] != null) saveHomeworkProgress(id, { [q.id]: yeni[q.id] === q.a ? 1 : 0 }, sira.length);
  };
  const bosSayisi = sira.filter(({ q: x }) => ans[x.id] == null).length;
  const bitirSor = () =>
    confirmAction({
      title: 'Sınavı bitir?',
      message: bosSayisi ? `${bosSayisi} soru boş. Bitirdikten sonra cevaplar değiştirilemez.` : 'Bitirdikten sonra cevaplar değiştirilemez.',
      ok: 'Bitir',
      onOk: bitir,
    });
  const azKaldi = kalanSn < 5 * 60;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, paddingTop: insets.top }}>
      <View style={[st.ust, { borderColor: colors.border }]}>
        <Text style={{ color: colors.text, fontWeight: '800', flex: 1 }} numberOfLines={1}>{hw.title}</Text>
        <Text style={{ color: azKaldi ? colors.danger || '#C0392B' : colors.text, fontWeight: '800', fontSize: font.h3 }}>⏱ {sure(kalanSn)}</Text>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: spacing.md, gap: spacing.xs, paddingVertical: spacing.sm }} style={{ flexGrow: 0 }}>
        {testler.map((x) => {
          const n = x.qs.filter((y) => ans[y.id] != null).length;
          const aktif = x === t;
          return (
            <Pressable key={x.ders} onPress={() => setK(sira.findIndex((s) => s.t === x))} style={[st.sekme, { borderColor: aktif ? colors.accent : colors.border, backgroundColor: aktif ? colors.accent : colors.card }]}>
              <Text style={{ color: aktif ? '#fff' : colors.text, fontWeight: '700', fontSize: font.small }}>
                {x.ad} {n}/{x.qs.length}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {optik ? (
        <ScrollView contentContainerStyle={{ padding: spacing.md }}>
          {testler.map((x) => (
            <View key={x.ders} style={{ marginBottom: spacing.md }}>
              <Text style={{ color: colors.textMuted, fontWeight: '800', marginBottom: spacing.xs }}>{x.ad}</Text>
              <View style={st.izgara}>
                {x.qs.map((y, j) => {
                  const dolu = ans[y.id] != null;
                  return (
                    <Pressable
                      key={y.id}
                      onPress={() => {
                        setK(sira.findIndex((s) => s.q === y));
                        setOptik(false);
                      }}
                      style={[st.hucre, { borderColor: colors.border, backgroundColor: dolu ? colors.accent : colors.card }]}
                    >
                      <Text style={{ color: dolu ? '#fff' : colors.text, fontWeight: '700', fontSize: font.tiny }}>
                        {j + 1}
                        {dolu ? HARF[ans[y.id]] : ''}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ))}
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={{ padding: spacing.md, paddingBottom: 140 }}>
          <Text style={{ color: colors.textMuted, fontWeight: '800' }}>
            {t.ad} · Soru {i + 1}/{t.qs.length}
          </Text>
          <Text style={{ color: colors.text, fontSize: font.body, lineHeight: 24, marginTop: spacing.sm }}>{q.q}</Text>
          {q.opts.map((o, j) => {
            const sec = ans[q.id] === j;
            return (
              <Pressable key={j} onPress={() => isaretle(j)} style={[st.sik, { borderColor: sec ? colors.accent : colors.border, backgroundColor: sec ? colors.accentSoft || colors.card : colors.card }]} accessibilityRole="button" accessibilityState={{ selected: sec }}>
                <View style={[st.harf, { borderColor: sec ? colors.accent : colors.border, backgroundColor: sec ? colors.accent : 'transparent' }]}>
                  <Text style={{ color: sec ? '#fff' : colors.text, fontWeight: '800' }}>{HARF[j]}</Text>
                </View>
                <Text style={{ color: colors.text, flex: 1 }}>{o}</Text>
              </Pressable>
            );
          })}
          {ans[q.id] != null ? <Text style={{ color: colors.textFaint, fontSize: font.tiny, marginTop: spacing.xs }}>Boş bırakmak için işaretli şıkka yeniden dokun.</Text> : null}
        </ScrollView>
      )}

      <View style={[st.alt, { backgroundColor: colors.card, borderColor: colors.border, paddingBottom: insets.bottom + spacing.sm }]}>
        <Button title="◀" variant="secondary" onPress={() => setK(Math.max(0, k - 1))} style={{ flex: 1 }} disabled={k === 0 || optik} />
        <Button title={optik ? 'Soruya dön' : 'Optik form'} variant="secondary" onPress={() => setOptik(!optik)} style={{ flex: 2 }} />
        <Button title="▶" variant="secondary" onPress={() => setK(Math.min(sira.length - 1, k + 1))} style={{ flex: 1 }} disabled={k >= sira.length - 1 || optik} />
        <Button title="Bitir" onPress={bitirSor} style={{ flex: 2 }} />
      </View>
    </View>
  );
}

function Sonuc({ hw, testler, onGeri, insets }) {
  const { colors } = useTheme();
  const ozet = (hw.result && hw.result.ozet) || {};
  const res = (hw.result && hw.result.res) || {};
  const toplam = Object.values(ozet).reduce((s, x) => ({ d: s.d + x.d, y: s.y + x.y, b: s.b + x.b, net: s.net + x.net }), { d: 0, y: 0, b: 0, net: 0 });
  const [acik, setAcik] = useState(false);
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingTop: insets.top + spacing.lg, paddingBottom: 60 }}>
        <Text style={{ color: colors.textMuted, fontWeight: '800' }}>{hw.title}</Text>
        <Text style={{ color: colors.text, fontSize: 40, fontWeight: '800', marginTop: spacing.sm }}>{Math.round(toplam.net * 100) / 100} net</Text>
        <Text style={{ color: colors.textMuted }}>
          {toplam.d} doğru · {toplam.y} yanlış · {toplam.b} boş{hw.result.dur ? ` · ${hw.result.dur} dk` : ''}
        </Text>
        <View style={[st.tablo, { borderColor: colors.border }]}>
          <View style={[st.tSatir, { borderColor: colors.border }]}>
            {['Test', 'D', 'Y', 'B', 'Net'].map((h, i) => (
              <Text key={h} style={[st.tHucre, i === 0 && { flex: 3, textAlign: 'left' }, { color: colors.textMuted, fontWeight: '800' }]}>{h}</Text>
            ))}
          </View>
          {Object.entries(ozet).map(([d, x]) => (
            <View key={d} style={[st.tSatir, { borderColor: colors.border }]}>
              <Text style={[st.tHucre, { flex: 3, textAlign: 'left', color: colors.text, fontWeight: '700' }]}>{x.ad}</Text>
              <Text style={[st.tHucre, { color: colors.text }]}>{x.d}</Text>
              <Text style={[st.tHucre, { color: colors.text }]}>{x.y}</Text>
              <Text style={[st.tHucre, { color: colors.text }]}>{x.b}</Text>
              <Text style={[st.tHucre, { color: colors.text, fontWeight: '800' }]}>{x.net}</Text>
            </View>
          ))}
        </View>
        <Button title={acik ? 'Cevap anahtarını gizle' : 'Yanlış ve boşları gör'} variant="secondary" onPress={() => setAcik(!acik)} style={{ marginTop: spacing.lg }} />
        {acik
          ? testler.map((t) => {
              const hatali = t.qs.map((q, i) => ({ q, i })).filter(({ q }) => res[q.id] !== 1);
              if (!hatali.length) return null;
              return (
                <View key={t.ders} style={{ marginTop: spacing.md }}>
                  <Text style={{ color: colors.textMuted, fontWeight: '800' }}>{t.ad}</Text>
                  {hatali.map(({ q, i }) => (
                    <View key={q.id} style={[st.bilgi, { backgroundColor: colors.card, borderColor: colors.border }]}>
                      <Text style={{ color: colors.text, fontSize: font.small }} numberOfLines={4}>
                        {i + 1}. {q.q}
                      </Text>
                      <Text style={{ color: colors.textMuted, fontSize: font.small, marginTop: 4 }}>
                        {res[q.id] == null ? 'Boş' : 'Yanlış'} · Doğru cevap: {HARF[q.a]}) {q.opts[q.a]}
                      </Text>
                    </View>
                  ))}
                </View>
              );
            })
          : null}
        <Button title="Ödevlerime dön" onPress={onGeri} style={{ marginTop: spacing.lg }} />
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  ust: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderBottomWidth: StyleSheet.hairlineWidth },
  sekme: { paddingHorizontal: spacing.sm, paddingVertical: 6, borderRadius: radius.pill, borderWidth: 1 },
  sik: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.sm, borderWidth: 2, borderRadius: radius.md, marginTop: spacing.sm },
  harf: { width: 32, height: 32, borderRadius: radius.pill, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  izgara: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  hucre: { width: 46, height: 36, borderRadius: radius.sm, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  alt: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', gap: spacing.xs, paddingHorizontal: spacing.md, paddingTop: spacing.sm, borderTopWidth: 1 },
  bilgi: { borderWidth: 1, borderRadius: radius.md, padding: spacing.md, marginTop: spacing.md },
  tablo: { borderWidth: 1, borderRadius: radius.md, marginTop: spacing.lg, overflow: 'hidden' },
  tSatir: { flexDirection: 'row', paddingVertical: 8, paddingHorizontal: spacing.sm, borderBottomWidth: StyleSheet.hairlineWidth },
  tHucre: { flex: 1, textAlign: 'center', fontSize: font.small },
});
