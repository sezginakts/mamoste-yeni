// Test ödevi: akıllı tahta etkinliklerinin soru havuzlarından çoktan seçmeli ödev (data/quizSources.js).
// Öğretmen kaynağı, soru sayısını ve zorluğu seçer; sorular şimdi seçilir ve bütün sınıfa aynı gider.
// Öğrenci her sorudan sonra ilerlemesini kaydeder (yarım bıraksa da emeği görünür), sonuç öğretmene gelir.
import React, { useMemo, useState } from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { spacing, font } from '../../theme';
import { useTheme } from '../../context/ThemeContext';
import { useTeacher } from '../../teacher/TeacherContext';
import { useRole } from '../../context/RoleContext';
import DuePicker, { nextWeekDue } from '../../teacher/DuePicker';
import { Header, Card, SectionTitle, Field, SmallButton, Chip, Empty } from '../../teacher/ui';
import { quizSourcesFor, pickQuiz } from '../../data/quizSources';

const SAYILAR = [5, 10, 15, 20];
// "Sosyal Bilgiler 7 · Pasaparola soruları" → "Sosyal Bilgiler 7"; "Fen 7 · Hücre Fabrikası" aynen kalır.
const otoBaslik = (ad) => ad.replace(/\s*·\s*Pasaparola soruları$/, '').replace(/\s*\(Pasaparola\)$/, '');
const ZORLUK = [
  [null, 'Karışık'],
  [1, 'Kolay'],
  [2, 'Orta'],
  [3, 'Zor'],
];

export default function QuizCreateScreen({ route, navigation }) {
  const { classId, studentId } = route.params;
  const { colors } = useTheme();
  const t = useTeacher();
  const { branchId } = useRole();
  const cls = t.getClass(classId);
  const grade = cls ? +((String(cls.name).match(/^\s*(\d{1,2})/) || [])[1] || 0) : 0;
  const kaynaklar = useMemo(() => quizSourcesFor(cls ? cls.branch || branchId : branchId, grade), [cls, branchId, grade]);
  const [src, setSrc] = useState(kaynaklar[0] ? kaynaklar[0].id : null);
  const [n, setN] = useState(10);
  const [z, setZ] = useState(null);
  const [due, setDue] = useState(nextWeekDue);
  const [title, setTitle] = useState('');
  const student = studentId && cls ? cls.students[studentId] : null;
  const [target, setTarget] = useState(student ? student.id : 'all');
  const kaynak = kaynaklar.find((k) => k.id === src);
  // Önizleme: seçimle değişen örnek sorular (asıl seçim "Ödevi ver"de yapılır).
  const [ornek, setOrnek] = useState(0);
  const onizleme = useMemo(() => (kaynak ? pickQuiz(kaynak, Math.min(3, n), z) : []), [kaynak, n, z, ornek]);
  const havuzSayisi = useMemo(() => (kaynak ? kaynak.build().length : 0), [kaynak]);

  if (!cls) return <View style={{ flex: 1, backgroundColor: colors.bg }}><Header title="Sınıf bulunamadı" onBack={() => navigation.goBack()} /></View>;

  const create = () => {
    const qs = pickQuiz(kaynak, n, z).map(({ id, q, opts, a, not }) => ({ id, q, opts, a, ...(not ? { not } : {}) }));
    const baslik = title.trim() || `${otoBaslik(kaynak.ad)} · ${qs.length} soru`;
    const to = target === 'all' ? undefined : target;
    const { list } = t.addHomeworks(classId, [{ type: 'quiz', title: baslik.slice(0, 80), qs, src: kaynak.id, due, to }]);
    navigation.replace('HomeworkShare', { classId, hwIds: list.map((h) => h.id) });
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Header title="Test ödevi" subtitle={`${cls.name} · etkinlik sorularından`} onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={{ padding: spacing.md, paddingBottom: 120 }} keyboardShouldPersistTaps="handled">
        {kaynaklar.length === 0 ? (
          <Empty text="Bu dersin etkinliklerinde henüz soru havuzu yok. Etkinlik eklendikçe burada çıkacak; şimdilik görev ödevi verebilirsin." />
        ) : (
          <>
            <SectionTitle>KİME</SectionTitle>
            <View style={st.wrap}>
              <Chip label={`👥 Tüm sınıf (${Object.keys(cls.students).length})`} active={target === 'all'} onPress={() => setTarget('all')} />
              {student ? <Chip label={`👤 ${student.no} ${student.nk || ''}`} active={target === student.id} onPress={() => setTarget(student.id)} /> : null}
            </View>

            <SectionTitle>SORULAR NEREDEN</SectionTitle>
            {kaynaklar.map((k) => (
              <Card key={k.id} onPress={() => setSrc(k.id)} style={{ borderWidth: 2, borderColor: src === k.id ? colors.accent : 'transparent' }}>
                <Text style={{ color: colors.text, fontWeight: '800' }}>{src === k.id ? '● ' : '○ '}{k.ad}</Text>
                {k.grade && grade && k.grade !== grade ? <Text style={{ color: colors.textFaint, fontSize: font.tiny, marginTop: 2 }}>{k.grade}. sınıf düzeyi</Text> : null}
              </Card>
            ))}

            <SectionTitle>SORU SAYISI</SectionTitle>
            <View style={st.wrap}>
              {SAYILAR.map((x) => (
                <Chip key={x} label={`${x}`} active={n === x} onPress={() => setN(x)} />
              ))}
            </View>
            <SectionTitle>ZORLUK</SectionTitle>
            <View style={st.wrap}>
              {ZORLUK.map(([v, l]) => (
                <Chip key={l} label={l} active={z === v} onPress={() => setZ(v)} />
              ))}
            </View>
            <Text style={{ color: colors.textFaint, fontSize: font.tiny }}>Havuzda {havuzSayisi} soru var. Her öğrenciye aynı sorular gider; şıklar karışık sırada.</Text>

            <Field label="Başlık (boş bırakırsan otomatik)" value={title} onChangeText={(v) => setTitle(v.slice(0, 80))} placeholder={kaynak ? `${otoBaslik(kaynak.ad)} · ${n} soru` : ''} />
            <SectionTitle>SON GÜN</SectionTitle>
            <DuePicker value={due} onChange={setDue} />

            <SectionTitle right={<SmallButton title="↻ Başka örnek" onPress={() => setOrnek((x) => x + 1)} />}>ÖRNEK SORULAR</SectionTitle>
            {onizleme.map((q) => (
              <Card key={q.id}>
                <Text style={{ color: colors.text, fontWeight: '700' }}>{q.q}</Text>
                {q.opts.map((o, i) => (
                  <Text key={i} style={{ color: i === q.a ? colors.success : colors.textMuted, fontSize: font.small, marginTop: 3, fontWeight: i === q.a ? '800' : '400' }}>
                    {String.fromCharCode(65 + i)}) {o}{i === q.a ? '  ✓' : ''}
                  </Text>
                ))}
              </Card>
            ))}

            <SmallButton title={`Ödevi ver · ${n} soru`} filled disabled={!kaynak} onPress={create} style={{ marginTop: spacing.md }} />
          </>
        )}
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: spacing.sm },
});
