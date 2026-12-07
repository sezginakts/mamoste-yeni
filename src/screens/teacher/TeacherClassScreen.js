// Sınıf ekranı: öğrenci ızgarası (öğrenci × kalıp renkleri), hızlı artı/eksi, ödevler.
import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet } from 'react-native';
import { spacing, font, radius } from '../../theme';
import { classColor } from './TimetableScreen';
import { useTheme } from '../../context/ThemeContext';
import { useTeacher } from '../../teacher/TeacherContext';
import { PATTERNS, PATTERN_BY_ID } from '../../data/patterns';
import { studentPatternStats, weakSuggestion, homeworkStatus, accColor, classPatternStats } from '../../teacher/analytics';
import { ogrenciOzeti } from '../../teacher/degerlendirme';
import OturmaPlani from '../../teacher/OturmaPlani';
import { AHSAP, useSinif } from '../../teacher/sinifTema';
import PuanPenceresi, { puanSayaci } from '../../teacher/PuanPenceresi';
import { Header, Card, SectionTitle, Field, SmallButton, Chip, Empty, formatDate, confirmAction, HW_DELETE_MSG, sinifAdiBicim, SINIF_ALANI } from '../../teacher/ui';
import { hwSummary } from '../../utils/homework';
import { dayKey } from '../../utils/helpers';
import { useRole } from '../../context/RoleContext';
import { BANK_DERSLER } from '../../teacher/bank';

const CELL = 34;

export default function TeacherClassScreen({ route, navigation }) {
  const { classId } = route.params;
  const { colors } = useTheme();
  const SINIF = useSinif(); // karanlıkta zemin/yazı temadan
  const t = useTeacher();
  const { branch } = useRole();
  const drills = !branch || branch.drills;
  const cls = t.getClass(classId);
  // Ekranın vurgu rengi sınıfın kendi rengi: 5 sarı, 6 mavi, 7 mercan, 8 turkuaz; 5-C fuşya.
  const col = cls ? classColor(cls.name) : colors.accent;
  const [tab, setTab] = useState(route.params.tab || 'plan'); // açılış: oturma planı
  // Öğrenci penceresi (PuanPenceresi): krokiden, öğrenci listesinden ya da dışarıdan (route.params.ogrenci — hatırlatma).
  const [pencere, setPencere] = useState(route.params.ogrenci || null);
  // Ekran zaten açıkken yeni öğrenciyle gelinirse (hatırlatma) pencere yine açılsın.
  useEffect(() => {
    if (route.params.ogrenci) setPencere(route.params.ogrenci);
  }, [route.params.ogrenci]);
  const [uyariOnce, setUyariOnce] = useState(false); // listede uyarısı olanlar üstte
  const [rename, setRename] = useState(null);
  const [kaydir, setKaydir] = useState(true); // krokide öğrenci sürüklenirken ekran kaymasın

  // Değerlendirme (degerlendirme.js): yalnız olgular — ödev, öğrenme çıktısı, nedenli uyarılar (kategori/ölçek yok).
  const all = useMemo(
    () => (cls ? Object.values(cls.students).map((s) => ({ s, oz: ogrenciOzeti(s, cls), ps: studentPatternStats(s) })) : []),
    [cls]
  );
  const uyariSayisi = useMemo(() => all.filter((r) => r.oz.uyari.length).length, [all]);
  // Çıktı sütunu yalnız soru havuzundan test/deneme sonucu varsa (yoksa hep "—" kalıyordu).
  const ciktiVar = useMemo(() => all.some((r) => r.oz.cikti.toplam), [all]);
  // Krokideki işaret: ⚠️ uyarısı olan (nedeni öğrenci penceresinde).
  const uyarili = useMemo(() => new Set(all.filter((r) => r.oz.uyari.length).map((r) => r.s.id)), [all]);
  const rows = useMemo(() => {
    const byNo = (a, b) => (parseInt(a.s.no, 10) || 0) - (parseInt(b.s.no, 10) || 0) || String(a.s.no).localeCompare(String(b.s.no));
    const r = [...all];
    if (uyariOnce) r.sort((a, b) => b.oz.uyari.length - a.oz.uyari.length || byNo(a, b));
    else r.sort(byNo);
    return r;
  }, [all, uyariOnce]);
  const UYARI = '#D97706';

  // Sadece içinde veri olan kalıp sütunlarını göster (20 sütun telefonda boğar).
  const cols = useMemo(() => {
    if (!cls) return [];
    const cps = classPatternStats(cls);
    const used = PATTERNS.filter((p) => cps[p.id].t > 0 || (cls.homeworks || []).some((h) => (h.p || []).includes(p.id)));
    return used.length ? used : PATTERNS.slice(0, 6);
  }, [cls]);

  const weak = useMemo(() => (cls ? weakSuggestion(cls) : { patterns: [], ids: [] }), [cls]);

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
    <View style={{ flex: 1, backgroundColor: SINIF.zemin }}>
      {/* Sınıf ekranı nostaljik temada (teacher/sinifTema.js); başlıkta düğme yok (Tahta düğmesi kaldırıldı, kullanıcı kararı) */}
      <Header title={cls.name} subtitle={`${all.length} öğrenci`} onBack={() => navigation.goBack()} renk={{ zemin: SINIF.zemin, yazi: SINIF.yazi, soluk: SINIF.soluk, cizgi: SINIF.zemin }} />
      <View style={[st.tabs, { borderColor: SINIF.duvar + '55' }, colors.bgDolu ? { backgroundColor: colors.bgDolu } : null]}>
        {[['plan', '🪑 Sınıf'], ['students', `👥 Öğrenciler (${all.length})`], ['homework', `📝 Ödevler (${cls.homeworks.length})`]].map(([k, l]) => (
          <Pressable key={k} onPress={() => setTab(k)} style={[st.tab, tab === k && { borderBottomColor: SINIF.sekme || AHSAP.tabla, backgroundColor: colors.dugme || SINIF.duvar + '12' }]}>
            <Text style={{ color: tab === k ? (colors.dugme ? '#F7F1E3' : SINIF.yazi) : SINIF.soluk, fontWeight: '800' }}>{l}</Text>
          </Pressable>
        ))}
      </View>

      <ScrollView scrollEnabled={kaydir} contentContainerStyle={{ padding: spacing.md, paddingBottom: spacing.xxl }} keyboardShouldPersistTaps="handled">
        {tab === 'plan' ? (
          <>
            {/* Açılış: oturma planı (öğretmen gözüyle). Öğrenciye dokun → öğrenci penceresi. */}
            {/* Boş sınıf: kroki yine görünür, sıralara dokunarak öğrenci eklenir; toplu liste için tek satır. */}
            {all.length === 0 ? (
              <Pressable onPress={openImport} style={[st.bilgiSatiri, { borderColor: col, backgroundColor: colors.dokulu ? colors.card : col + '14' }]} accessibilityRole="button">
                <Text style={{ color: colors.text, fontWeight: '800', flex: 1 }}>📄 Sıralara dokunarak ekle ya da listeyi dosyadan al</Text>
                <Text style={{ color: colors.dokulu ? colors.accentDeep : col, fontWeight: '900' }}>Liste →</Text>
              </Pressable>
            ) : null}
            <OturmaPlani classId={classId} renk={col} uyarili={uyarili} onOgrenci={(s) => setPencere(s.id)} onSurukle={setKaydir} />
          </>
        ) : tab === 'students' ? (
          <>
            <SectionTitle right={<SmallButton title="＋ Öğrenci" onPress={openImport} />}>ÖĞRENCİLER</SectionTitle>
            {all.length === 0 ? (
              <Card onPress={openImport} style={{ alignItems: 'center', paddingVertical: spacing.lg }}>
                <Text style={{ fontSize: 32 }}>📄</Text>
                <Text style={{ color: colors.text, fontWeight: '800', marginTop: 6 }}>Öğrenci listesini ekle</Text>
                <Text style={{ color: colors.textMuted, fontSize: font.small, textAlign: 'center', marginTop: 2 }}>
                  Excel / Word dosyasından ya da yapıştırarak tüm sınıfı tek seferde ekle.
                </Text>
                <Text style={{ color: colors.textFaint, fontSize: font.tiny, textAlign: 'center', marginTop: spacing.sm }}>
                  Ad zorunlu değil; yazarsan öğrencinin uygulamasında yalnız ona görünür. Öğrenci sınıf koduyla katılınca numarasıyla eşleşir; listede olmayan numara otomatik eklenir.
                </Text>
              </Card>
            ) : null}

            {all.length ? (
              <>
                {uyariSayisi ? (
                  <View style={st.sortRow}>
                    <Chip small label={`⚠️ Uyarısı olanlar üstte (${uyariSayisi})`} active={uyariOnce} onPress={() => setUyariOnce(!uyariOnce)} />
                  </View>
                ) : null}
                <ScrollView horizontal showsHorizontalScrollIndicator>
                  <View>
                    <View style={st.gridRow}>
                      <Text style={[st.nameCol, st.headCell, { color: colors.textMuted }]}>Öğrenci</Text>
                      <Text style={[st.numCol, st.headCell, { color: colors.textMuted }]}>Ödev</Text>
                      <Text style={[st.puanCol, st.headCell, { color: colors.textMuted }]}>+ / −</Text>
                      {ciktiVar ? <Text style={[st.numCol, st.headCell, { color: colors.textMuted }]}>Çıktı</Text> : null}
                      {(drills ? cols : []).map((p) => (
                        <Text key={p.id} style={[st.cell, st.headCell, { color: p.color }]} numberOfLines={2}>
                          {p.name.replace(/\s+/g, '')}
                        </Text>
                      ))}
                    </View>
                    {rows.map(({ s, oz, ps }) => (
                      <Pressable key={s.id} style={[st.gridRow, { borderColor: colors.border }]} onPress={() => setPencere(s.id)}>
                        <View style={st.nameCol}>
                          <Text style={{ color: colors.text, fontWeight: '800' }} numberOfLines={1}>
                            {t.cloudOn ? (s.joined ? '📱 ' : '◌ ') : ''}{s.no} {s.nk || ''}
                          </Text>
                          {oz.uyari.map((u, i) => (
                            <Text key={i} style={{ color: UYARI, fontSize: 11, fontWeight: '700', marginTop: 1 }} numberOfLines={1}>
                              ⚠️ {u.metin}
                            </Text>
                          ))}
                        </View>
                        <Text style={[st.numCol, { color: oz.odev.geciken.length ? UYARI : colors.text, fontWeight: '800' }]}>
                          {oz.odev.beklenen ? `${oz.odev.yapilan}/${oz.odev.beklenen}` : '—'}
                        </Text>
                        {/* Artı / eksi sayacı (öğrenci penceresindekiyle aynı: Sıfırla'dan sonrası) — 2026-12-05 kullanıcı isteği */}
                        {(() => {
                          const p = puanSayaci(s);
                          return (
                            <Text style={[st.puanCol, { fontWeight: '800' }]}>
                              <Text style={{ color: p.arti ? colors.success : colors.textFaint }}>+{p.arti}</Text>
                              <Text style={{ color: colors.textFaint }}> / </Text>
                              <Text style={{ color: p.eksi ? colors.danger : colors.textFaint }}>−{Math.abs(p.eksi)}</Text>
                            </Text>
                          );
                        })()}
                        {ciktiVar ? (
                          <Text style={[st.numCol, { color: colors.text, fontWeight: '800' }]}>
                            {oz.cikti.toplam ? `${oz.cikti.kazanmis}/${oz.cikti.toplam}` : '—'}
                          </Text>
                        ) : null}
                        {(drills ? cols : []).map((p) => (
                          <View key={p.id} style={[st.cell, { alignItems: 'center', justifyContent: 'center' }]}>
                            <View style={[st.dot, { backgroundColor: accColor(ps[p.id].acc, colors) }]}>
                              {ps[p.id].acc != null ? <Text style={st.dotT}>{Math.round(ps[p.id].acc * 100)}</Text> : null}
                            </View>
                          </View>
                        ))}
                      </Pressable>
                    ))}
                  </View>
                </ScrollView>
                <Text style={{ color: colors.textFaint, fontSize: font.tiny, marginTop: spacing.sm }}>
                  Ödev: teslim edilen / son günü geçen · + / −: artı ve eksi (sıfırladıktan sonrası){ciktiVar ? ' · Çıktı: testlerde kazanılan / soru gelen öğrenme çıktısı' : ''}. Öğrenciye dokun: puan, not, ayarlar.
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
            {drills && weak.patterns.length ? (
              <Card style={{ borderLeftWidth: 4, borderLeftColor: colors.warning }}>
                <Text style={{ color: colors.text, fontWeight: '800' }}>🩹 Önerilen ödev</Text>
                <Text style={{ color: colors.textMuted, fontSize: font.small, marginTop: 4 }}>
                  Sınıfın en zorlandığı: {weak.patterns.map((p) => `${PATTERN_BY_ID[p.id].name} (%${Math.round(p.acc * 100)})`).join(', ')}
                </Text>
                <SmallButton title="Tek dokunuşla oluştur →" filled style={{ marginTop: spacing.sm, alignSelf: 'flex-start' }} onPress={() => navigation.navigate('HomeworkCreate', { classId, preset: 'weak' })} />
              </Card>
            ) : null}

            {/* Ödev türü düğmeleri hepsi aynı (çerçeveli) — biri dolu olunca seçili gibi duruyordu (2026-12-06 kullanıcı isteği, bütün temalarda) */}
            <View style={{ flexDirection: 'row', gap: spacing.sm }}>
              {drills ? (
                <>
                  <SmallButton title="＋ Cümle ödevi" style={{ flex: 1 }} onPress={() => navigation.navigate('HomeworkCreate', { classId })} />
                  <SmallButton title="📅 Haftalık" style={{ flex: 1 }} onPress={() => navigation.navigate('HomeworkCreate', { classId, preset: 'week' })} />
                </>
              ) : null}
              <SmallButton title="🧪 Test" style={{ flex: 1 }} onPress={() => navigation.navigate('QuizCreate', { classId })} />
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
                      <Text style={{ color: colors.text, fontWeight: '800' }}>{hw.title}{to ? ` · 👤 ${to.no} ${to.nk || ''}` : ''}</Text>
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
      <PuanPenceresi classId={classId} studentId={pencere && cls.students[pencere] ? pencere : null} onClose={() => setPencere(null)} />
    </View>
  );
}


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



const st = StyleSheet.create({
  tabs: { flexDirection: 'row', borderBottomWidth: StyleSheet.hairlineWidth },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 12, borderBottomWidth: 3, borderBottomColor: 'transparent' },
  bilgiSatiri: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderRadius: radius.md, paddingHorizontal: spacing.md, paddingVertical: 10, marginBottom: spacing.sm },
  sortRow: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: spacing.sm },
  durumCol: { width: 70, alignItems: 'center', justifyContent: 'center' },
  durumRozet: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
  gridRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6, borderBottomWidth: StyleSheet.hairlineWidth },
  headCell: { fontSize: 10, fontWeight: '800', textAlign: 'center' },
  nameCol: { width: 200, paddingRight: 6, textAlign: 'left' },
  numCol: { width: 56, textAlign: 'center', fontSize: font.small },
  puanCol: { width: 72, textAlign: 'center', fontSize: font.small },
  cell: { width: CELL + 18 },
  dot: { width: CELL, height: CELL, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
  dotT: { color: '#fff', fontSize: 11, fontWeight: '900' },
});
