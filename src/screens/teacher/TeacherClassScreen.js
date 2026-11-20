// Sınıf ekranı: öğrenci ızgarası (öğrenci × kalıp renkleri), hızlı artı/eksi, ödevler.
import React, { useMemo, useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, Alert, Platform, Modal, useWindowDimensions } from 'react-native';
import { spacing, font, radius } from '../../theme';
import { classColor } from './TimetableScreen';
import { useTheme } from '../../context/ThemeContext';
import { useTeacher } from '../../teacher/TeacherContext';
import { PATTERNS, PATTERN_BY_ID } from '../../data/patterns';
import { studentPatternStats, weakSuggestion, homeworkStatus, accColor, classPatternStats } from '../../teacher/analytics';
import { ogrenciOzeti, gozlemOnerisi, duzeyOf, ortYaz, donem } from '../../teacher/degerlendirme';
import { duzeyRenk } from '../../teacher/GozlemGirisi';
import { Header, Card, SectionTitle, Field, SmallButton, Chip, Empty, formatDate, formatJoinCode, shareText, confirmAction, HW_DELETE_MSG, sinifAdiBicim, SINIF_ALANI } from '../../teacher/ui';
import { hwSummary } from '../../utils/homework';
import { dayKey } from '../../utils/helpers';
import { usePlans } from '../../teacher/PlanContext';
import { weekForDay } from '../../teacher/yearPlan';
import { outcomeLines, splitOutcome, outcomeParts } from '../../teacher/planUi';
import { tatilBilgisi } from '../../teacher/evrak/takvim';
import { useRole } from '../../context/RoleContext';
import { BANK_DERSLER } from '../../teacher/bank';

const CELL = 34;

export default function TeacherClassScreen({ route, navigation }) {
  const { classId } = route.params;
  const { colors } = useTheme();
  const t = useTeacher();
  const { branch } = useRole();
  const drills = !branch || branch.drills;
  const cls = t.getClass(classId);
  // Ekranın vurgu rengi sınıfın kendi rengi: 5 sarı, 6 mavi, 7 mercan, 8 turkuaz; 5-C fuşya.
  const col = cls ? classColor(cls.name) : colors.accent;
  const [tab, setTab] = useState(route.params.tab || 'students');
  const [sort, setSort] = useState('no'); // 'no' | 'uyari'
  const [filtre, setFiltre] = useState(null); // null | 'uyari' | 'gozlenmedi'
  const [rename, setRename] = useState(null);

  // Değerlendirme (degerlendirme.js): öğrenme / ders içi gözlem / ödev AYRI; tek etiket yok, yalnız nedenli uyarılar.
  const all = useMemo(
    () => (cls ? Object.values(cls.students).map((s) => ({ s, oz: ogrenciOzeti(s, cls), ps: studentPatternStats(s) })) : []),
    [cls]
  );
  const sayilar = useMemo(
    () => ({ uyari: all.filter((r) => r.oz.uyari.length).length, gozlenmedi: all.filter((r) => !r.oz.gozlem.n).length }),
    [all]
  );
  const oneri = useMemo(() => (cls ? gozlemOnerisi(cls, 5) : []), [cls]);
  const rows = useMemo(() => {
    const byNo = (a, b) => (parseInt(a.s.no, 10) || 0) - (parseInt(b.s.no, 10) || 0) || String(a.s.no).localeCompare(String(b.s.no));
    const r = all.filter((x) => !filtre || (filtre === 'uyari' ? x.oz.uyari.length : !x.oz.gozlem.n));
    if (sort === 'uyari') r.sort((a, b) => b.oz.uyari.length - a.oz.uyari.length || byNo(a, b));
    else r.sort(byNo);
    return r;
  }, [all, sort, filtre]);
  const UYARI = '#D97706';
  const ODAK = { uyari: { ad: 'Uyarısı olan', renk: UYARI }, gozlenmedi: { ad: 'Bu dönem gözlenmedi', renk: colors.textMuted } };

  // Sadece içinde veri olan kalıp sütunlarını göster (20 sütun telefonda boğar).
  const cols = useMemo(() => {
    if (!cls) return [];
    const cps = classPatternStats(cls);
    const used = PATTERNS.filter((p) => cps[p.id].t > 0 || (cls.homeworks || []).some((h) => (h.p || []).includes(p.id)));
    return used.length ? used : PATTERNS.slice(0, 6);
  }, [cls]);

  const weak = useMemo(() => (cls ? weakSuggestion(cls) : { patterns: [], ids: [] }), [cls]);
  // Sınıf adındaki düzeye göre yıllık plan: "7-B" -> 7. sınıf planı.
  const { planForGrade } = usePlans();
  const gradeMatch = cls ? String(cls.name).match(/^\s*(\d{1,2})/) : null;
  const gradePlan = gradeMatch ? planForGrade(+gradeMatch[1]) : null;
  const planWeek = gradePlan ? weekForDay(gradePlan.weeks, dayKey()) : null;
  const bugunTatil = tatilBilgisi(new Date());

  if (!cls) return <View style={{ flex: 1, backgroundColor: colors.bg }}><Header title="Sınıf bulunamadı" onBack={() => navigation.goBack()} /></View>;

  const openImport = () => navigation.navigate('RosterImport', { classId });

  const confirmDelete = () => {
    const go = () => {
      t.removeClass(classId);
      navigation.goBack();
    };
    confirmAction({ title: 'Sınıfı sil', message: `${cls.name}, öğrencileri ve ödevleriyle birlikte silinsin mi? Geri alınamaz.`, ok: 'Sil', destructive: true, onOk: go });
  };

  const today = dayKey();

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Header
        title={cls.name}
        subtitle={`${all.length} öğrenci`}
        onBack={() => navigation.goBack()}
        right={
          <View style={{ flexDirection: 'row', gap: 6 }}>
            <SmallButton title="⭐ Puan" filled onPress={() => navigation.navigate('ClassPoints', { classId })} />
            <SmallButton title="🖥️ Tahta" onPress={() => navigation.navigate('Board')} />
          </View>
        }
      />
      <View style={[st.tabs, { borderColor: colors.border }]}>
        {[['students', `👥 Öğrenciler (${all.length})`], ['homework', `📝 Ödevler (${cls.homeworks.length})`]].map(([k, l]) => (
          <Pressable key={k} onPress={() => setTab(k)} style={[st.tab, tab === k && { borderBottomColor: col }]}>
            <Text style={{ color: tab === k ? colors.text : colors.textMuted, fontWeight: '800' }}>{l}</Text>
          </Pressable>
        ))}
      </View>

      <ScrollView contentContainerStyle={{ padding: spacing.md, paddingBottom: spacing.xxl }} keyboardShouldPersistTaps="handled">
        {tab === 'students' ? (
          <>
            {/* Öğrencilerin evde uygulamaya yazacağı sınıf kodu */}
            <JoinCodeCard cls={cls} total={all.length} />

            <SectionTitle right={<SmallButton title="＋ Öğrenci" onPress={openImport} />}>ÖĞRENCİLER</SectionTitle>
            {all.length === 0 ? (
              <Card onPress={openImport} style={{ alignItems: 'center', paddingVertical: spacing.lg }}>
                <Text style={{ fontSize: 32 }}>📄</Text>
                <Text style={{ color: colors.text, fontWeight: '800', marginTop: 6 }}>Öğrenci listesini ekle</Text>
                <Text style={{ color: colors.textMuted, fontSize: font.small, textAlign: 'center', marginTop: 2 }}>
                  Excel / Word dosyasından ya da yapıştırarak tüm sınıfı tek seferde ekle.
                </Text>
                <Text style={{ color: colors.textFaint, fontSize: font.tiny, textAlign: 'center', marginTop: spacing.sm }}>
                  Gerçek isim zorunlu değil, sunucuya da gitmez. Öğrenci sınıf koduyla katılınca numarasıyla eşleşir; listede olmayan numara otomatik eklenir.
                </Text>
              </Card>
            ) : null}

            {all.length ? (
              <>
                {/* Dönüşümlü gözlem: bu derste değerlendirilecek birkaç öğrenci */}
                {oneri.length ? (
                  <Card onPress={() => navigation.navigate('Gozlem', { classId })} style={{ borderLeftWidth: 4, borderLeftColor: col }}>
                    <Text style={{ color: colors.text, fontWeight: '800' }}>👀 Bugünün gözlemi · {oneri.length} öğrenci</Text>
                    <Text style={{ color: colors.textMuted, fontSize: font.small, marginTop: 2 }} numberOfLines={2}>
                      {oneri.map((s) => `${s.no} ${s.nk || s.nick || ''}`.trim()).join(', ')}
                    </Text>
                    <Text style={{ color: colors.textFaint, fontSize: font.tiny, marginTop: 4 }}>
                      Ders içinde bu öğrencileri izle, sonra 4 ölçütte değerlendir. Bu dönem en az gözlenenler önce gelir.
                    </Text>
                  </Card>
                ) : null}

                {/* Dikkat isteyenler: dokununca süzülür */}
                <View style={st.ozet}>
                  {['uyari', 'gozlenmedi'].map((k) => (
                    <Pressable
                      key={k}
                      onPress={() => setFiltre(filtre === k ? null : k)}
                      style={[st.ozetKutu, { borderColor: filtre === k ? ODAK[k].renk : colors.border, backgroundColor: filtre === k ? ODAK[k].renk + '1A' : colors.card }]}
                      accessibilityLabel={`${ODAK[k].ad}: ${sayilar[k]} öğrenci`}
                    >
                      <Text style={{ color: sayilar[k] ? ODAK[k].renk : colors.textFaint, fontSize: 20, fontWeight: '900' }}>{sayilar[k]}</Text>
                      <Text style={{ color: colors.textMuted, fontSize: font.tiny, fontWeight: '800' }}>{ODAK[k].ad}</Text>
                    </Pressable>
                  ))}
                </View>
                <View style={st.sortRow}>
                  <Chip small label="Numara sırası" active={sort === 'no'} onPress={() => setSort('no')} />
                  <Chip small label="Önce uyarısı olan" active={sort === 'uyari'} onPress={() => setSort('uyari')} />
                  {filtre ? <Chip small label={`✕ ${ODAK[filtre].ad}`} active onPress={() => setFiltre(null)} /> : null}
                </View>
                <ScrollView horizontal showsHorizontalScrollIndicator>
                  <View>
                    <View style={st.gridRow}>
                      <Text style={[st.nameCol, st.headCell, { color: colors.textMuted }]}>Öğrenci</Text>
                      <Text style={[st.numCol, st.headCell, { color: colors.textMuted }]}>Ödev</Text>
                      <Text style={[st.numCol, st.headCell, { color: colors.textMuted }]}>Gözlem</Text>
                      <Text style={[st.numCol, st.headCell, { color: colors.textMuted }]}>Çıktı</Text>
                      {(drills ? cols : []).map((p) => (
                        <Text key={p.id} style={[st.cell, st.headCell, { color: p.color }]} numberOfLines={2}>
                          {p.name.replace(/\s+/g, '')}
                        </Text>
                      ))}
                    </View>
                    {rows.map(({ s, oz, ps }) => (
                      <Pressable key={s.id} style={[st.gridRow, { borderColor: colors.border }]} onPress={() => navigation.navigate('TeacherStudent', { classId, studentId: s.id })}>
                        <View style={st.nameCol}>
                          <Text style={{ color: colors.text, fontWeight: '800' }} numberOfLines={1}>
                            {t.cloudOn ? (s.joined ? '📱 ' : '◌ ') : ''}{s.no} {s.nk || s.nick || ''}
                          </Text>
                          {oz.uyari.map((u, i) => (
                            <Text key={i} style={{ color: UYARI, fontSize: 11, fontWeight: '700', marginTop: 1 }} numberOfLines={1}>
                              ⚠️ {u.metin}
                            </Text>
                          ))}
                          <View style={{ flexDirection: 'row', gap: 6, marginTop: 4 }}>
                            <MiniPM label="⭐" color={colors.success} onPress={() => t.addPoint(classId, s.id, 1, 'Katılım')} />
                          </View>
                        </View>
                        <Text style={[st.numCol, { color: oz.odev.geciken.length ? UYARI : colors.text, fontWeight: '800' }]}>
                          {oz.odev.beklenen ? `${oz.odev.yapilan}/${oz.odev.beklenen}` : '—'}
                        </Text>
                        <View style={st.numCol}>
                          <Text style={{ color: duzeyRenk(duzeyOf(oz.gozlem.ort), colors), fontWeight: '800', textAlign: 'center' }}>{ortYaz(oz.gozlem.ort)}</Text>
                          {oz.gozlem.n ? <Text style={{ color: colors.textFaint, fontSize: 10, textAlign: 'center' }}>{oz.gozlem.n} kez</Text> : null}
                        </View>
                        <Text style={[st.numCol, { color: colors.text, fontWeight: '800' }]}>
                          {oz.cikti.toplam ? `${oz.cikti.kazanmis}/${oz.cikti.toplam}` : '—'}
                        </Text>
                        {(drills ? cols : []).map((p) => (
                          <View key={p.id} style={[st.cell, { alignItems: 'center', justifyContent: 'center' }]}>
                            <View style={[st.dot, { backgroundColor: accColor(ps[p.id].acc, colors) }]}>
                              {ps[p.id].acc != null ? <Text style={st.dotT}>{Math.round(ps[p.id].acc * 100)}</Text> : null}
                            </View>
                          </View>
                        ))}
                      </Pressable>
                    ))}
                    {!rows.length ? <Text style={{ color: colors.textMuted, padding: spacing.md }}>Bu süzgeçte öğrenci yok.</Text> : null}
                  </View>
                </ScrollView>
                <Text style={{ color: colors.textFaint, fontSize: font.tiny, marginTop: spacing.sm, lineHeight: 17 }}>
                  Üç alan ayrı değerlendirilir, tek bir etikette birleştirilmez.{'\n'}
                  Ödev: teslim edilen / son günü geçen · Gözlem: ders içi gözlem ortalaması ({donem().ad}, 4 üzerinden) · Çıktı: test ve denemelerde kazanılan / soru gelen öğrenme çıktısı.{'\n'}
                  ⚠️ yalnız dikkat isteyen durumlarda, nedeniyle çıkar. ⭐ öğrencinin yıldızıdır; değerlendirmeye girmez. “—” = henüz veri yok.
                </Text>
              </>
            ) : null}

            <SectionTitle>SINIF AYARLARI</SectionTitle>
            {rename != null ? (
              <Card>
                <Field label="Sınıf adı" value={rename} onChangeText={(v) => setRename(sinifAdiBicim(v))} {...SINIF_ALANI} />
                <SmallButton title="Kaydet" filled onPress={() => { t.renameClass(classId, rename.trim() || cls.name); setRename(null); }} />
              </Card>
            ) : (
              <View style={{ flexDirection: 'row', gap: spacing.sm }}>
                <SmallButton title="Adını değiştir" onPress={() => setRename(cls.name)} />
                <SmallButton title="Sınıfı sil" color={colors.danger} onPress={confirmDelete} />
              </View>
            )}
          </>
        ) : (
          <>
            {planWeek ? (
              <Card onPress={() => navigation.navigate('YearPlan', { planId: gradePlan.id })} style={{ borderLeftWidth: 4, borderLeftColor: col }}>
                <Text style={{ color: col, fontSize: font.tiny, fontWeight: '900', letterSpacing: 1 }}>
                  📅 {gradePlan.name.toLocaleUpperCase('tr')} · {planWeek.status === 'next' ? 'SIRADAKİ HAFTA' : planWeek.status === 'ended' ? 'PLAN BİTTİ' : 'BU HAFTA'}
                </Text>
                <Text style={{ color: colors.text, fontWeight: '800', marginTop: 4 }} numberOfLines={1}>
                  {planWeek.week.holiday ? '🏖️ Tatil / özel gün' : planWeek.week.unit || planWeek.week.topic || '—'}
                </Text>
                {bugunTatil ? (
                  <Text style={{ color: colors.text, fontSize: font.small, fontWeight: '800', marginTop: 2 }}>🏖️ {bugunTatil.etiket}</Text>
                ) : null}
                {(() => {
                  // Haftanın ham metni yerine ilk çıktının başlığı (Türkçe planında hafta metni binlerce karakter).
                  const ilk = planWeek.week.holiday ? null : outcomeLines(planWeek.week)[0];
                  if (!ilk) return null;
                  const o = splitOutcome(ilk);
                  return (
                    <Text style={{ color: colors.textMuted, fontSize: font.small, marginTop: 2 }} numberOfLines={3}>
                      {o.code ? `${o.code} · ` : ''}{outcomeParts(o.text).title}
                    </Text>
                  );
                })()}
              </Card>
            ) : null}
            {drills && weak.patterns.length ? (
              <Card style={{ borderLeftWidth: 4, borderLeftColor: colors.warning }}>
                <Text style={{ color: colors.text, fontWeight: '800' }}>🩹 Önerilen ödev</Text>
                <Text style={{ color: colors.textMuted, fontSize: font.small, marginTop: 4 }}>
                  Sınıfın en zorlandığı: {weak.patterns.map((p) => `${PATTERN_BY_ID[p.id].name} (%${Math.round(p.acc * 100)})`).join(', ')}
                </Text>
                <SmallButton title="Tek dokunuşla oluştur →" filled style={{ marginTop: spacing.sm, alignSelf: 'flex-start' }} onPress={() => navigation.navigate('HomeworkCreate', { classId, preset: 'weak' })} />
              </Card>
            ) : null}

            <View style={{ flexDirection: 'row', gap: spacing.sm }}>
              {drills ? (
                <>
                  <SmallButton title="＋ Cümle ödevi" filled style={{ flex: 1 }} onPress={() => navigation.navigate('HomeworkCreate', { classId })} />
                  <SmallButton title="📅 Haftalık" style={{ flex: 1 }} onPress={() => navigation.navigate('HomeworkCreate', { classId, preset: 'week' })} />
                </>
              ) : null}
              <SmallButton title="🧪 Test" filled={!drills} style={{ flex: 1 }} onPress={() => navigation.navigate('QuizCreate', { classId })} />
              <SmallButton title="📋 Görev" style={{ flex: 1 }} onPress={() => navigation.navigate('TaskCreate', { classId })} />
            </View>
            {BANK_DERSLER.includes(cls.branch || (branch && branch.id)) ? (
              <>
                <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm }}>
                  <SmallButton title="📝 Deneme" style={{ flex: 1 }} onPress={() => navigation.navigate('ExamCreate', { classId })} />
                  <SmallButton title="📚 Soru havuzu" style={{ flex: 1 }} onPress={() => navigation.navigate('TopicTree', { classId })} />
                </View>
                <TekrarKarti cls={cls} t={t} colors={colors} />
              </>
            ) : null}
            <SectionTitle>VERİLEN ÖDEVLER</SectionTitle>
            {cls.homeworks.length === 0 ? <Empty text="Henüz ödev yok." /> : null}
            {cls.homeworks.map((hw) => {
              const s = homeworkStatus(cls, hw);
              const to = hw.to && cls.students[hw.to];
              const late = hw.due && hw.due < today && s.done < s.expected;
              const removeHw = () =>
                confirmAction({ title: `“${hw.title}” silinsin mi?`, message: HW_DELETE_MSG, ok: 'Sil', destructive: true, onOk: () => t.removeHomework(classId, hw.id) });
              return (
                <Card key={hw.id} onPress={() => navigation.navigate('HomeworkShare', { classId, hwIds: [hw.id] })}>
                  <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm }}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: colors.text, fontWeight: '800' }}>{hw.title}{to ? ` · 👤 ${to.no} ${to.nk || to.nick || ''}` : ''}</Text>
                      <Text style={{ color: colors.textMuted, fontSize: font.small, marginTop: 3 }}>{hw.type === 'task' ? 'Görev' : hwSummary(hw)}</Text>
                      <Text style={{ color: colors.textMuted, fontSize: font.small, marginTop: 3 }}>
                        📅 Verildi {hw.createdAt ? formatDate(dayKey(new Date(hw.createdAt))) : '—'} · Son gün{' '}
                        <Text style={{ color: late ? colors.danger : colors.textMuted, fontWeight: late ? '800' : '400' }}>
                          {hw.due ? formatDate(hw.due) : '—'}{late ? ' (geçti)' : ''}
                        </Text>
                      </Text>
                      <Text style={{ color: s.done >= s.expected && s.expected ? colors.success : colors.textMuted, fontSize: font.small, marginTop: 3, fontWeight: '700' }}>
                        ✓ Bitti {s.done}
                        {s.partial.length ? <Text style={{ color: colors.warning || '#D97706' }}>{'  ·  '}◐ Yarım {s.partial.length}</Text> : null}
                        {s.notStarted.length ? <Text style={{ color: colors.textMuted }}>{'  ·  '}○ Başlamadı {s.notStarted.length}</Text> : null}
                      </Text>
                    </View>
                    <SmallButton title="🗑" color={colors.danger} onPress={removeHw} />
                  </View>
                </Card>
              );
            })}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const ask = (title, message, ok, onOk) => confirmAction({ title, message, ok, onOk });

// Davet kodu: öğretmen tahtaya yazar, öğrenci evde Okul uygulamasında "Derse katıl"a kod + okul numarasıyla girer.
// Yenileyince eski kod çalışmaz; sınıftakiler kalır. Sonradan gelen öğrenciye güncel kod gönderilir (Paylaş).
// Otomatik tekrar soruları: ders bitince sunucu, dersin öğrenme çıktısına göre havuzdan test gönderir.
function TekrarKarti({ cls, t, colors }) {
  const r = cls.review || { on: false, n: 5 };
  return (
    <Card style={{ marginTop: spacing.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Text style={{ color: colors.text, fontWeight: '800', flex: 1 }}>🔁 Otomatik tekrar soruları</Text>
        <Chip small label={r.on ? 'Açık' : 'Kapalı'} active={r.on} onPress={() => t.setReview(cls.id, !r.on, 10)} />
      </View>
      {r.on ? <Text style={{ color: colors.textMuted, fontSize: font.small, marginTop: spacing.xs }}>Haftada bir, haftanın son dersinden sonra 10 soru: 3 kolay · 4 orta · 2 zor · 1 çok zor</Text> : null}
      {r.on && !t.cloudOn ? <Text style={{ color: colors.warning, fontSize: font.small, marginTop: spacing.xs }}>Çalışması için giriş yapmış olmalısın.</Text> : null}
    </Card>
  );
}

function JoinCodeCard({ cls, total }) {
  const { colors } = useTheme();
  const t = useTeacher();
  const { width } = useWindowDimensions();
  const [big, setBig] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const joined = Object.values(cls.students).filter((s) => s.joined).length;

  const renew = () =>
    ask('Kodu yenile', 'Eski kod artık çalışmaz. Sınıfa katılmış öğrenciler sınıfta kalır.', 'Yenile', async () => {
      setBusy(true);
      setMsg(null);
      try {
        await t.newJoinCode(cls.id);
        setMsg({ ok: true, text: 'Yeni kod hazır.' });
      } catch (e) {
        setMsg({ ok: false, text: e.message || 'Olmadı, tekrar dene.' });
      }
      setBusy(false);
    });
  const share = async () => {
    const r = await shareText(`${cls.name} sınıf kodu: ${formatJoinCode(cls.code)}\n“Okul Öğrenci” uygulamasını indir, “Derse katıl”a bu kodu ve okul numaranı yaz.`);
    if (r === 'copied') setMsg({ ok: true, text: 'Kopyalandı.' });
  };

  if (!t.cloudOn) {
    return (
      <Card>
        <Text style={{ color: colors.textMuted, fontSize: font.small }}>Sunucuya bağlı değilsin; öğrenciler katılamaz, ödevler gönderilemez.</Text>
      </Card>
    );
  }
  const head = (
    <Text style={{ color: colors.textMuted, fontSize: font.tiny, fontWeight: '800', letterSpacing: 1 }}>
      SINIF KODU · {joined}/{total} katıldı
    </Text>
  );
  if (!cls.rid || !cls.code) {
    return (
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
        <View style={{ flex: 1 }}>
          {head}
          <Text style={{ color: colors.textMuted, fontSize: font.small, marginTop: 4 }}>
            {cls.rid ? 'Kod hazırlanıyor… Sunucu güncellenmediyse kod görünmez.' : 'Sınıf sunucuya eşitleniyor…'}
          </Text>
        </View>
        <SmallButton title={t.sync.busy ? '…' : '↻'} onPress={t.syncNow} disabled={t.sync.busy} />
      </Card>
    );
  }
  const code = formatJoinCode(cls.code);
  return (
    <Card>
      {head}
      <Text style={{ color: colors.accent, fontSize: 34, fontWeight: '900', letterSpacing: 4, marginTop: 4 }} selectable>
        {code}
      </Text>
      <Text style={{ color: colors.textMuted, fontSize: font.small, marginTop: 2 }}>
        Tahtaya yaz; öğrenciler “Okul Öğrenci” uygulamasında “Derse katıl”a bu kodu ve okul numarasını girer. Yenileyince eski kod çalışmaz, sınıftakiler kalır.
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.sm }}>
        <SmallButton title="⛶ Tahtada göster" onPress={() => setBig(true)} />
        <SmallButton title={Platform.OS === 'web' ? '📋 Kopyala' : '📤 Gönder'} onPress={share} />
        <SmallButton title={busy ? '…' : '🔄 Kodu yenile'} disabled={busy} onPress={renew} />
      </View>
      {msg ? <Text style={{ color: msg.ok ? colors.success : colors.danger, fontSize: font.small, marginTop: 6 }}>{msg.text}</Text> : null}
      <Modal visible={big} transparent animationType="fade" onRequestClose={() => setBig(false)}>
        <Pressable onPress={() => setBig(false)} style={st.codeModal}>
          <Text style={st.codeModalTitle}>{cls.name} · Okul → “Derse katıl”</Text>
          <Text style={[st.codeModalCode, { fontSize: Math.min(150, (width - 32) / 7) }]} numberOfLines={1} adjustsFontSizeToFit>{code}</Text>
          <Text style={st.codeModalSub}>Bu kodu ve okul numaranı yaz · {joined}/{total} katıldı · kapatmak için dokun</Text>
        </Pressable>
      </Modal>
    </Card>
  );
}

function MiniPM({ label, color, onPress }) {
  return (
    <Pressable onPress={onPress} hitSlop={6} style={[st.pm, { borderColor: color }]}>
      <Text style={{ color, fontWeight: '900', fontSize: 16, lineHeight: 18 }}>{label}</Text>
    </Pressable>
  );
}

const st = StyleSheet.create({
  tabs: { flexDirection: 'row', borderBottomWidth: StyleSheet.hairlineWidth },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 12, borderBottomWidth: 3, borderBottomColor: 'transparent' },
  sortRow: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: spacing.sm },
  ozet: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.sm, marginTop: spacing.sm },
  ozetKutu: { flex: 1, alignItems: 'center', borderWidth: 1.5, borderRadius: radius.md, paddingVertical: 8 },
  durumCol: { width: 70, alignItems: 'center', justifyContent: 'center' },
  durumRozet: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
  gridRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6, borderBottomWidth: StyleSheet.hairlineWidth },
  headCell: { fontSize: 10, fontWeight: '800', textAlign: 'center' },
  nameCol: { width: 200, paddingRight: 6, textAlign: 'left' },
  numCol: { width: 56, textAlign: 'center', fontSize: font.small },
  cell: { width: CELL + 18 },
  dot: { width: CELL, height: CELL, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
  dotT: { color: '#fff', fontSize: 11, fontWeight: '900' },
  codeModal: { flex: 1, backgroundColor: 'rgba(0,0,0,0.9)', alignItems: 'center', justifyContent: 'center', padding: 16 },
  codeModalTitle: { color: '#fff', fontSize: 24, fontWeight: '900', marginBottom: 16, textAlign: 'center' },
  codeModalCode: { color: '#fff', fontWeight: '900', letterSpacing: 2, textAlign: 'center' },
  codeModalSub: { color: 'rgba(255,255,255,0.75)', fontSize: 16, fontWeight: '700', marginTop: 18, textAlign: 'center' },
  pm: { width: 28, height: 24, borderRadius: 6, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
});
