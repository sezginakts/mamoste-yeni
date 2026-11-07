// Deneme / test sonuçları (öğretmen): sınıf sıralaması (doğru, yanlış, boş, net), test başına sınıf ortalaması ve
// en çok yanlış yapılan sorular (öğrenme çıktısıyla). Sonuçlar öğrenciler bitirdikçe eşitlemeyle gelir.
import React, { useMemo, useState } from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { spacing, font, radius } from '../../theme';
import { useTheme } from '../../context/ThemeContext';
import { useTeacher } from '../../teacher/TeacherContext';
import { Header, Card, SectionTitle, Chip, Empty } from '../../teacher/ui';
import { DERS_ADI, net } from '../../teacher/bank';

const HARF = ['A', 'B', 'C', 'D', 'E'];

function testler(hw) {
  const qs = hw.qs || [];
  const out = [];
  ((hw.exam && hw.exam.bolumler) || []).forEach((b) =>
    (b.testler || []).forEach((t) => {
      const list = qs.filter((q) => q.ders === t.ders);
      if (list.length) out.push({ ders: t.ders, ad: t.ad || DERS_ADI[t.ders] || t.ders, qs: list });
    })
  );
  const kalan = qs.filter((q) => !out.some((t) => t.qs.includes(q)));
  if (kalan.length) out.push({ ders: 'hepsi', ad: hw.type === 'exam' ? 'Diğer' : 'Test', qs: kalan });
  return out;
}

export default function ExamResultsScreen({ route, navigation }) {
  const { classId, hwId } = route.params;
  const { colors } = useTheme();
  const t = useTeacher();
  const cls = t.getClass(classId);
  const hw = cls && (cls.homeworks || []).find((h) => h.id === hwId);
  const [sekme, setSekme] = useState('sira');

  const veri = useMemo(() => {
    if (!cls || !hw) return null;
    const tl = testler(hw);
    const satirlar = [];
    const cozmeyen = [];
    Object.values(cls.students).forEach((s) => {
      const sub = (s.submissions || []).find((x) => x.h === hw.id && x.res && !x.eski);
      if (!sub) {
        cozmeyen.push(s);
        return;
      }
      const ders = {};
      let D = 0;
      let Y = 0;
      tl.forEach((x) => {
        let d = 0;
        let y = 0;
        x.qs.forEach((q) => {
          if (sub.res[q.id] === 1) d += 1;
          else if (sub.res[q.id] === 0) y += 1;
        });
        ders[x.ders] = { d, y, b: x.qs.length - d - y, net: net(d, y) };
        D += d;
        Y += y;
      });
      const toplam = tl.reduce((n, x) => n + x.qs.length, 0);
      satirlar.push({ s, ders, d: D, y: Y, b: toplam - D - Y, net: net(D, Y), dur: sub.dur });
    });
    satirlar.sort((a, b) => b.net - a.net || b.d - a.d);
    let onceki = null;
    satirlar.forEach((r, i) => {
      r.sira = onceki && onceki.net === r.net ? onceki.sira : i + 1;
      onceki = r;
    });
    const ort = {};
    tl.forEach((x) => {
      ort[x.ders] = satirlar.length ? Math.round((satirlar.reduce((n, r) => n + r.ders[x.ders].net, 0) / satirlar.length) * 100) / 100 : 0;
    });
    const genelOrt = satirlar.length ? Math.round((satirlar.reduce((n, r) => n + r.net, 0) / satirlar.length) * 100) / 100 : 0;
    // Soru analizi: doğru oranı en düşük olanlar.
    const sorular = tl.flatMap((x) =>
      x.qs.map((q, i) => {
        const subs = satirlar.map((r) => (r.s.submissions || []).find((z) => z.h === hw.id && z.res && !z.eski));
        const dogru = subs.filter((z) => z && z.res[q.id] === 1).length;
        const bos = subs.filter((z) => z && z.res[q.id] == null).length;
        return { q, test: x.ad, no: i + 1, oran: subs.length ? dogru / subs.length : 0, bos };
      })
    );
    sorular.sort((a, b) => a.oran - b.oran);
    return { tl, satirlar, cozmeyen, ort, genelOrt, sorular };
  }, [cls, hw]);

  if (!cls || !hw || !veri) return <View style={{ flex: 1, backgroundColor: colors.bg }}><Header title="Sonuç bulunamadı" onBack={() => navigation.goBack()} /></View>;
  const { tl, satirlar, cozmeyen, ort, genelOrt, sorular } = veri;
  const cok = tl.length > 1;
  const ad = (s) => `${s.no} ${s.nk || s.nick || ''}`.trim();

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Header title={hw.title} subtitle={`${cls.name} · ${satirlar.length} öğrenci çözdü`} onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={{ padding: spacing.md, paddingBottom: 80 }}>
        <View style={st.wrap}>
          <Chip label="🏆 Sıralama" active={sekme === 'sira'} onPress={() => setSekme('sira')} />
          <Chip label="❓ Sorular" active={sekme === 'soru'} onPress={() => setSekme('soru')} />
        </View>

        {satirlar.length === 0 ? <Empty text="Henüz çözen öğrenci yok. Öğrenciler bitirdikçe sonuçlar burada çıkar." /> : null}

        {satirlar.length && sekme === 'sira' ? (
          <>
            <Card style={{ marginTop: spacing.sm }}>
              <Text style={{ color: colors.textMuted, fontSize: font.small }}>Sınıf ortalaması</Text>
              <Text style={{ color: colors.text, fontSize: font.h2, fontWeight: '800' }}>{genelOrt} net</Text>
              {cok ? (
                <Text style={{ color: colors.textMuted, fontSize: font.small, marginTop: 4 }}>
                  {tl.map((x) => `${x.ad} ${ort[x.ders]}`).join(' · ')}
                </Text>
              ) : null}
            </Card>
            <View style={[st.tablo, { borderColor: colors.border }]}>
              <View style={[st.satir, { borderColor: colors.border, backgroundColor: colors.card }]}>
                <Text style={[st.h, { width: 30, color: colors.textMuted }]}>#</Text>
                <Text style={[st.h, { flex: 1, textAlign: 'left', color: colors.textMuted }]}>Öğrenci</Text>
                {['D', 'Y', 'B', 'Net'].map((h) => (
                  <Text key={h} style={[st.h, { color: colors.textMuted }]}>{h}</Text>
                ))}
              </View>
              {satirlar.map((r) => (
                <View key={r.s.id} style={[st.satir, { borderColor: colors.border }]}>
                  <Text style={[st.c, { width: 30, color: colors.text, fontWeight: '800' }]}>{r.sira}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: colors.text, fontSize: font.small, fontWeight: '700' }} numberOfLines={1}>{ad(r.s)}</Text>
                    {cok ? (
                      <Text style={{ color: colors.textFaint, fontSize: 11 }} numberOfLines={1}>
                        {tl.map((x) => `${(DERS_ADI[x.ders] || x.ad).slice(0, 3)} ${r.ders[x.ders].net}`).join(' · ')}
                      </Text>
                    ) : null}
                  </View>
                  <Text style={[st.c, { color: colors.text }]}>{r.d}</Text>
                  <Text style={[st.c, { color: colors.text }]}>{r.y}</Text>
                  <Text style={[st.c, { color: colors.text }]}>{r.b}</Text>
                  <Text style={[st.c, { color: colors.text, fontWeight: '800' }]}>{r.net}</Text>
                </View>
              ))}
            </View>
          </>
        ) : null}

        {satirlar.length && sekme === 'soru' ? (
          <>
            <SectionTitle>EN ÇOK ZORLANILAN SORULAR</SectionTitle>
            {sorular.slice(0, 20).map(({ q, test, no, oran, bos }) => (
              <Card key={q.id} style={{ paddingVertical: spacing.sm }}>
                <View style={st.wrapRow}>
                  <Text style={{ color: colors.text, fontWeight: '800', flex: 1 }}>
                    {test} · {no}. soru{q.cikti ? ` · ${q.cikti}` : ''}
                  </Text>
                  <Text style={{ color: oran < 0.5 ? colors.danger || '#C0392B' : colors.accent, fontWeight: '800' }}>%{Math.round(oran * 100)}</Text>
                </View>
                <Text style={{ color: colors.textMuted, fontSize: font.small, marginTop: 4 }} numberOfLines={3}>{q.q}</Text>
                <Text style={{ color: colors.textFaint, fontSize: font.tiny, marginTop: 4 }}>
                  Doğru cevap {HARF[q.a]}{bos ? ` · ${bos} kişi boş bıraktı` : ''}
                </Text>
              </Card>
            ))}
          </>
        ) : null}

        {cozmeyen.length ? (
          <>
            <SectionTitle>{`HENÜZ ÇÖZMEYEN (${cozmeyen.length})`}</SectionTitle>
            <Text style={{ color: colors.textMuted, fontSize: font.small }}>{cozmeyen.map(ad).join(', ')}</Text>
          </>
        ) : null}
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  wrapRow: { flexDirection: 'row', alignItems: 'center' },
  tablo: { borderWidth: 1, borderRadius: radius.md, marginTop: spacing.md, overflow: 'hidden' },
  satir: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, paddingHorizontal: spacing.sm, borderBottomWidth: StyleSheet.hairlineWidth },
  h: { width: 40, textAlign: 'center', fontSize: font.tiny, fontWeight: '800' },
  c: { width: 40, textAlign: 'center', fontSize: font.small },
});
