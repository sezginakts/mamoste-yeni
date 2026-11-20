// Test ödevi: sorular SORU HAVUZUNDAN gelir (sunucu public.questions, amac 'test'; soru-üretimi defteriyle
// hazırlanmış LGS biçimi). Oyun havuzlarından (data/quizSources.js) soru ÜRETİLMEZ — kalite için (kullanıcı kararı).
// İki yol: Karışık (havuzun tamamından rastgele, konular dengeli) ya da Konu konu (ünite / öğrenme çıktısı seçilir).
// Soru sayısı 5 / 10 / 15 / 20; zorluk süzgeci. Seçim ekranda yapılır, önizlenen sorular aynen gider.
import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, ActivityIndicator } from 'react-native';
import { spacing, font, radius } from '../../theme';
import { useTheme } from '../../context/ThemeContext';
import { useTeacher } from '../../teacher/TeacherContext';
import { useRole } from '../../context/RoleContext';
import { usePlans } from '../../teacher/PlanContext';
import { mebPlans, usePlanSurumu } from '../../data/yearPlans';
import DuePicker, { nextWeekDue } from '../../teacher/DuePicker';
import { Header, Card, SectionTitle, Field, SmallButton, Chip, Empty } from '../../teacher/ui';
import { konuAgaci, soruAnahtari, uniteAnahtari } from '../../teacher/konuAgaci';
import { BANK_DERSLER, DERS_ADI, havuzYukle, sayilar, dengeliSec, odevSorusu } from '../../teacher/bank';

const SAYILAR = [5, 10, 15, 20];
const ZORLUK = [
  [null, 'Karışık'],
  [1, 'Kolay'],
  [2, 'Orta'],
  [3, 'Zor'], // 3 ve 4 (çok zor) birlikte
];
const zorlukUyar = (q, z) => z == null || (z === 3 ? (q.zorluk || 2) >= 3 : (q.zorluk || 2) === z);

export default function QuizCreateScreen({ route, navigation }) {
  const { classId, studentId } = route.params;
  const { colors } = useTheme();
  const t = useTeacher();
  const { branchId } = useRole();
  const plans = usePlans();
  const cls = t.getClass(classId);
  const grade = cls ? +((String(cls.name).match(/^\s*(\d{1,2})/) || [])[1] || 0) : 0;
  const ders = cls ? cls.branch || branchId : branchId;
  const havuzlu = BANK_DERSLER.includes(ders) && grade > 0;

  const [havuz, setHavuz] = useState([]);
  const [durum, setDurum] = useState('yukleniyor');
  const [yol, setYol] = useState('karisik'); // 'karisik' | 'konu'
  const [secim, setSecim] = useState(() => new Set()); // konu anahtarları
  const [acik, setAcik] = useState({});
  const [n, setN] = useState(10);
  const [z, setZ] = useState(null);
  const [karistir, setKaristir] = useState(0);
  const [due, setDue] = useState(nextWeekDue);
  const [title, setTitle] = useState('');
  const student = studentId && cls ? cls.students[studentId] : null;
  const [target, setTarget] = useState(student ? student.id : 'all');

  useEffect(() => {
    if (!havuzlu) return undefined;
    let live = true;
    setDurum('yukleniyor');
    havuzYukle(ders, grade, 'test')
      .then((list) => live && (setHavuz(list), setDurum('tamam')))
      .catch(() => live && (setHavuz([]), setDurum('hata')));
    return () => {
      live = false;
    };
  }, [havuzlu, ders, grade]);

  // Konu ağacı: aktif dersse öğretmenin planı (yoksa MEB), değilse MEB çerçeve planı.
  const planSurumu = usePlanSurumu();
  const agac = useMemo(() => {
    const p = ders === branchId ? plans.planForGrade(grade) : null;
    const weeks = (p && p.weeks) || (mebPlans(ders) || {})[grade] || [];
    return konuAgaci(weeks);
  }, [ders, grade, branchId, plans, planSurumu]);
  const say = useMemo(() => sayilar(havuz), [havuz]);
  const unitKeys = (u) => (u.ciktilar.length ? u.ciktilar.map((c) => c.kod) : [uniteAnahtari(u.no)]);
  const unitSay = (u) => unitKeys(u).reduce((s, k) => s + (say[k] || 0), 0);
  const toggle = (keys) =>
    setSecim((prev) => {
      const next = new Set(prev);
      const hepsi = keys.every((k) => next.has(k));
      keys.forEach((k) => (hepsi ? next.delete(k) : next.add(k)));
      return next;
    });

  const aday = useMemo(
    () => havuz.filter((q) => (yol === 'karisik' || secim.has(soruAnahtari(q))) && zorlukUyar(q, z)),
    [havuz, yol, secim, z]
  );
  // Seçim bir kez yapılır; önizlenen ve düğmede sayılan sorular gidenle aynıdır.
  const secilen = useMemo(() => dengeliSec(aday, n), [aday, n, karistir]);
  const ilkKonu = useMemo(() => {
    if (yol !== 'konu') return '';
    for (const u of agac) if (unitKeys(u).some((k) => secim.has(k))) return u.ad;
    return '';
  }, [yol, agac, secim]);

  if (!cls) return <View style={{ flex: 1, backgroundColor: colors.bg }}><Header title="Sınıf bulunamadı" onBack={() => navigation.goBack()} /></View>;

  const otoBaslik = `${yol === 'konu' && ilkKonu ? ilkKonu : `${DERS_ADI[ders] || ''} karışık test`} · ${secilen.length} soru`;
  const create = () => {
    const qs = secilen.map(odevSorusu);
    const to = target === 'all' ? undefined : target;
    const { list } = t.addHomeworks(classId, [{ type: 'quiz', title: (title.trim() || otoBaslik).slice(0, 80), qs, src: 'havuz', due, to }]);
    navigation.replace('HomeworkShare', { classId, hwIds: list.map((h) => h.id) });
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Header title="Test ödevi" subtitle={`${cls.name} · soru havuzundan`} onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={{ padding: spacing.md, paddingBottom: 120 }} keyboardShouldPersistTaps="handled">
        {!havuzlu ? (
          <Empty text="Bu dersin soru havuzu henüz yok. Sorular hazırlandıkça burada çıkacak; şimdilik görev ödevi verebilirsin." />
        ) : durum === 'yukleniyor' ? (
          <ActivityIndicator color={colors.accent} style={{ marginTop: spacing.lg }} />
        ) : durum === 'hata' ? (
          <Empty text="Soru havuzuna ulaşılamadı. İnternet bağlantını kontrol edip yeniden dene." />
        ) : havuz.length === 0 ? (
          <Empty text={`${DERS_ADI[ders]} ${grade}. sınıf için havuzda henüz test sorusu yok. Sorular eklendikçe burada çıkacak.`} />
        ) : (
          <>
            <SectionTitle>KİME</SectionTitle>
            <View style={st.wrap}>
              <Chip label={`👥 Tüm sınıf (${Object.keys(cls.students).length})`} active={target === 'all'} onPress={() => setTarget('all')} />
              {student ? <Chip label={`👤 ${student.no} ${student.nk || ''}`} active={target === student.id} onPress={() => setTarget(student.id)} /> : null}
            </View>

            <SectionTitle>SORULAR</SectionTitle>
            <View style={st.wrap}>
              <Chip label="🔀 Karışık" active={yol === 'karisik'} onPress={() => setYol('karisik')} />
              <Chip label="📚 Konu konu" active={yol === 'konu'} onPress={() => setYol('konu')} />
            </View>
            <Text style={{ color: colors.textFaint, fontSize: font.tiny, marginBottom: spacing.sm }}>
              {yol === 'karisik'
                ? `Havuzdaki ${havuz.length} sorudan rastgele seçilir; konular dengeli dağılır.`
                : 'Ünite ya da öğrenme çıktısı seç; sorular yalnız seçtiğin konulardan gelir.'}
            </Text>

            {yol === 'konu' ? (
              agac.length === 0 ? (
                <Empty text="Bu ders ve sınıf için yıllık plan yok; konu konu seçilemiyor. Karışık test verebilirsin." />
              ) : (
                agac.map((u) => {
                  const un = unitSay(u);
                  const keys = unitKeys(u);
                  const secili = keys.every((k) => secim.has(k));
                  const kismen = !secili && keys.some((k) => secim.has(k));
                  return (
                    <Card key={u.key} style={{ paddingVertical: spacing.sm }}>
                      <View style={st.row}>
                        <Pressable style={{ flex: 1 }} onPress={() => setAcik((a) => ({ ...a, [u.key]: !a[u.key] }))} accessibilityRole="button">
                          <Text style={{ color: colors.text, fontWeight: '800' }}>
                            {u.ciktilar.length ? (acik[u.key] ? '▾ ' : '▸ ') : ''}
                            {u.no}. {u.ad}
                          </Text>
                          <Text style={{ color: un ? colors.accent : colors.textFaint, fontSize: font.tiny, marginTop: 2 }}>{un ? `${un} soru` : 'henüz soru yok'}</Text>
                        </Pressable>
                        <Pressable
                          onPress={() => un && toggle(keys)}
                          hitSlop={8}
                          disabled={!un}
                          style={[st.kutu, { borderColor: un ? colors.accent : colors.border, backgroundColor: secili ? colors.accent : 'transparent' }]}
                          accessibilityLabel={`${u.ad} ünitesini seç`}
                        >
                          <Text style={{ color: secili ? '#fff' : colors.accent, fontWeight: '800' }}>{secili ? '✓' : kismen ? '–' : ''}</Text>
                        </Pressable>
                      </View>
                      {acik[u.key]
                        ? u.ciktilar.map((c) => {
                            const cn = say[c.kod] || 0;
                            const on = secim.has(c.kod);
                            return (
                              <Pressable key={c.kod} disabled={!cn} onPress={() => toggle([c.kod])} style={[st.cikti, { borderColor: colors.border, opacity: cn ? 1 : 0.5 }]}>
                                <Text style={{ color: on ? colors.accent : colors.textFaint, fontWeight: '800', width: 22 }}>{on ? '●' : '○'}</Text>
                                <Text style={{ color: colors.text, fontSize: font.small, flex: 1 }} numberOfLines={2}>
                                  <Text style={{ fontWeight: '800' }}>{c.kod} </Text>
                                  {c.ad}
                                </Text>
                                <Text style={{ color: cn ? colors.accent : colors.textFaint, fontSize: font.tiny, marginLeft: 6 }}>{cn}</Text>
                              </Pressable>
                            );
                          })
                        : null}
                    </Card>
                  );
                })
              )
            ) : null}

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
            {secilen.length < n && (yol === 'karisik' || secim.size) ? (
              <Text style={{ color: colors.warning, fontSize: font.small }}>
                Bu seçimde {aday.length} uygun soru var{aday.length > secilen.length ? ' (birbirinin cevabını veren sorular aynı teste konmaz)' : ''}: {secilen.length} soru gidecek.
              </Text>
            ) : null}

            <Field label="Başlık (boş bırakırsan otomatik)" value={title} onChangeText={(v) => setTitle(v.slice(0, 80))} placeholder={otoBaslik} />
            <SectionTitle>SON GÜN</SectionTitle>
            <DuePicker value={due} onChange={setDue} />

            {secilen.length ? (
              <>
                <SectionTitle right={<SmallButton title="↻ Başka sorular" onPress={() => setKaristir((x) => x + 1)} />}>GİDECEK SORULAR</SectionTitle>
                {secilen.map((q, qi) => (
                  <Card key={q.id}>
                    <Text style={{ color: colors.textFaint, fontSize: font.tiny, marginBottom: 2 }}>
                      {qi + 1}. soru{q.cikti ? ` · ${q.cikti}` : ''}
                    </Text>
                    <Text style={{ color: colors.text, fontWeight: '700' }}>{q.q}</Text>
                    {q.opts.map((o, i) => (
                      <Text key={i} style={{ color: i === q.a ? colors.success : colors.textMuted, fontSize: font.small, marginTop: 3, fontWeight: i === q.a ? '800' : '400' }}>
                        {String.fromCharCode(65 + i)}) {o}{i === q.a ? '  ✓' : ''}
                      </Text>
                    ))}
                  </Card>
                ))}
              </>
            ) : yol === 'konu' && !secim.size ? (
              <Text style={{ color: colors.textMuted, marginTop: spacing.md }}>Test için yukarıdan en az bir konu seç.</Text>
            ) : null}

            <SmallButton title={`Ödevi ver · ${secilen.length} soru`} filled disabled={!secilen.length} onPress={create} style={{ marginTop: spacing.md }} />
          </>
        )}
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginBottom: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center' },
  kutu: { width: 30, height: 30, borderRadius: radius.sm, borderWidth: 2, alignItems: 'center', justifyContent: 'center', marginLeft: spacing.sm },
  cikti: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderTopWidth: StyleSheet.hairlineWidth, marginTop: 4 },
});
