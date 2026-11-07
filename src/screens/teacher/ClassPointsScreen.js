// Ders içi puan: sınıfın öğrencileri karolar halinde. Dokun = +1 Katılım; basılı tut = diğer artılar / eksiler.
// Puan hep bugüne ve (programda varsa) o dersin saatine yazılır. Artılar öğrencinin yıldızına (⭐) eklenir ve
// öğrenci görür; eksiler yalnız öğretmende kalır. Yanlış dokunuş altta çıkan "Geri al" ile düzelir.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, Modal, Switch, useWindowDimensions } from 'react-native';
import { spacing, font, radius } from '../../theme';
import { useTheme } from '../../context/ThemeContext';
import { useTeacher } from '../../teacher/TeacherContext';
import { useDesk, weekdayOf } from '../../teacher/DeskContext';
import { Header, Card } from '../../teacher/ui';
import { pointsOnDay, pointsThisWeek, POINT_PLUS, POINT_MINUS, POINT_EMOJI } from '../../teacher/analytics';
import { classColor } from './TimetableScreen';

const GUN = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
const AY = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const minOf = (t) => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(t || '');
  return m ? +m[1] * 60 + +m[2] : null;
};
const ad = (s) => s.nk || s.nick || '';

export default function ClassPointsScreen({ route, navigation }) {
  const { classId } = route.params;
  const { colors } = useTheme();
  const t = useTeacher();
  const desk = useDesk();
  const { width } = useWindowDimensions();
  const cls = t.getClass(classId);
  const [secili, setSecili] = useState(null); // basılı tutulan öğrenci
  const [son, setSon] = useState(null); // { sid, d, tag, ad } — geri al için
  const [gridW, setGridW] = useState(0);
  const timer = useRef(null);
  useEffect(() => () => timer.current && clearTimeout(timer.current), []);

  // Bu sınıfın şu anki (ya da bugünkü) dersi: puan o saate yazılır.
  const ders = useMemo(() => {
    if (!cls) return null;
    const now = new Date();
    const dk = now.getHours() * 60 + now.getMinutes();
    const bugun = desk.lessonsOnDay(weekdayOf(now)).filter((l) => String(l.label || '').trim() === String(cls.name).trim());
    return bugun.find((l) => minOf(l.start) != null && dk >= minOf(l.start) && dk < minOf(l.end)) || bugun[0] || null;
  }, [cls, desk]);

  const ogrenciler = useMemo(
    () =>
      cls
        ? Object.values(cls.students).sort((a, b) => (parseInt(a.no, 10) || 0) - (parseInt(b.no, 10) || 0) || String(a.no).localeCompare(String(b.no)))
        : [],
    [cls]
  );
  const ozet = useMemo(() => {
    let arti = 0;
    let eksi = 0;
    ogrenciler.forEach((s) => {
      (s.points || []).forEach((p) => {
        if (!p || !p.at || new Date(p.at).toDateString() !== new Date().toDateString()) return;
        if (p.d > 0) arti += p.d;
        else eksi += p.d;
      });
    });
    return { arti, eksi };
  }, [ogrenciler]);

  if (!cls) return <View style={{ flex: 1, backgroundColor: colors.bg }}><Header title="Sınıf bulunamadı" onBack={() => navigation.goBack()} /></View>;

  const renk = classColor(cls.name);
  // Karo genişliği ızgaranın ölçülen genişliğinden (web'de kaydırma çubuğu pencere genişliğinden düşer).
  const alan = gridW || Math.min(width, 1100) - spacing.md * 2;
  const sutun = alan >= 860 ? 6 : alan >= 560 ? 4 : 3;
  const karo = Math.floor((alan - spacing.sm * (sutun - 1)) / sutun) - 1;
  const now = new Date();
  const altBaslik = `${cls.name} · ${GUN[now.getDay()]} ${now.getDate()} ${AY[now.getMonth()]}${ders ? ` · ${ders.period}. ders` : ''}`;

  const ver = (s, d, tag) => {
    t.addPoint(classId, s.id, d, tag, null, ders ? ders.period : null);
    setSon({ sid: s.id, d, tag, ad: `${s.no}${ad(s) ? ' ' + ad(s) : ''}` });
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setSon(null), 8000);
  };
  const geriAl = () => {
    if (!son) return;
    t.addPoint(classId, son.sid, -son.d, son.tag, null, ders ? ders.period : null);
    setSon(null);
  };

  const sec = secili ? cls.students[secili] : null;
  const secGun = sec ? pointsOnDay(sec, Date.now()) : null;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Header title="⭐ Ders içi puan" subtitle={altBaslik} onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={{ padding: spacing.md, paddingBottom: 120, maxWidth: 1100, width: '100%', alignSelf: 'center' }}>
        <View style={[st.ipucu, { backgroundColor: renk + '18', borderColor: renk + '55' }]}>
          <Text style={{ color: colors.text, fontWeight: '800', fontSize: font.small }}>Dokun: ✋ +1 Katılım</Text>
          <Text style={{ color: colors.textMuted, fontSize: font.small }}>Basılı tut: diğer artılar ve eksiler</Text>
        </View>

        <View style={st.izgara} onLayout={(e) => setGridW(Math.floor(e.nativeEvent.layout.width))}>
          {ogrenciler.map((s) => {
            const g = pointsOnDay(s, Date.now()).toplam;
            const h = pointsThisWeek(s);
            return (
              <Pressable
                key={s.id}
                onPress={() => ver(s, 1, 'Katılım')}
                onLongPress={() => setSecili(s.id)}
                delayLongPress={350}
                accessibilityLabel={`${s.no} ${ad(s)}: dokun artı bir katılım, basılı tut diğer seçenekler`}
                style={({ pressed }) => [
                  st.karo,
                  { width: karo, backgroundColor: colors.card, borderColor: g > 0 ? colors.success : g < 0 ? colors.danger : colors.border, transform: [{ scale: pressed ? 0.95 : 1 }] },
                ]}
              >
                {g !== 0 ? (
                  <View style={[st.rozet, { backgroundColor: g > 0 ? colors.success : colors.danger }]}>
                    <Text style={st.rozetYazi}>{g > 0 ? `+${g}` : g}</Text>
                  </View>
                ) : null}
                <View style={[st.avatar, { backgroundColor: renk + '22' }]}>
                  {s.avatar ? <Text style={{ fontSize: 30 }}>{s.avatar}</Text> : <Text style={{ color: renk, fontWeight: '900', fontSize: font.h3 }}>{s.no}</Text>}
                </View>
                <Text style={{ color: colors.text, fontWeight: '800', marginTop: 6 }} numberOfLines={1}>
                  {s.avatar ? `${s.no} ` : ''}{ad(s) || (s.avatar ? '' : 'Öğrenci')}
                </Text>
                <Text style={{ color: colors.textFaint, fontSize: font.tiny, marginTop: 2 }}>hafta ⭐ {h.arti}</Text>
              </Pressable>
            );
          })}
        </View>

        <Card style={{ marginTop: spacing.lg }}>
          <Text style={{ color: colors.text, fontWeight: '800' }}>
            Bugün sınıfa <Text style={{ color: colors.success }}>+{ozet.arti}</Text>
            {ozet.eksi ? <Text style={{ color: colors.danger }}>{`  ${ozet.eksi}`}</Text> : null}
          </Text>
          <Text style={{ color: colors.textMuted, fontSize: font.small, marginTop: 4 }}>
            Artılar öğrencinin yıldızına eklenir ve öğrenci görür. Eksileri yalnız sen görürsün. Ödev puanı otomatik gelir.
          </Text>
          <View style={st.ayar}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.text, fontWeight: '700' }}>Haftalık sıralama öğrencilere açık</Text>
              <Text style={{ color: colors.textMuted, fontSize: font.tiny }}>İlk 5 ve kendi sırası; yalnız takma ad ve avatar görünür</Text>
            </View>
            <Switch value={cls.leaderboard !== false} onValueChange={(v) => t.setLeaderboard(classId, v)} />
          </View>
        </Card>
      </ScrollView>

      {son ? (
        <View style={[st.snack, { backgroundColor: colors.text }]}>
          <Text style={{ color: colors.bg, flex: 1, fontWeight: '700' }} numberOfLines={1}>
            {son.d > 0 ? '+' : ''}{son.d} {POINT_EMOJI[son.tag] || ''} {son.tag} · {son.ad}
          </Text>
          <Pressable onPress={geriAl} hitSlop={10} accessibilityLabel="Geri al">
            <Text style={{ color: colors.accent, fontWeight: '900' }}>Geri al</Text>
          </Pressable>
        </View>
      ) : null}

      <Modal visible={!!sec} transparent animationType="fade" onRequestClose={() => setSecili(null)}>
        <Pressable style={st.perde} onPress={() => setSecili(null)}>
          <Pressable style={[st.sayfa, { backgroundColor: colors.card }]} onPress={() => {}}>
            {sec ? (
              <>
                <Text style={{ color: colors.text, fontSize: font.h3, fontWeight: '900' }}>
                  {sec.avatar ? `${sec.avatar} ` : ''}{sec.no} {ad(sec)}
                </Text>
                <Text style={{ color: colors.textMuted, fontSize: font.small, marginTop: 2 }}>
                  Bugün {secGun.toplam > 0 ? '+' : ''}{secGun.toplam}
                </Text>
                <Text style={[st.grup, { color: colors.success }]}>ARTI</Text>
                <View style={st.secenek}>
                  {POINT_PLUS.map((x) => (
                    <Pressable
                      key={x.tag}
                      onPress={() => { ver(sec, 1, x.tag); setSecili(null); }}
                      style={[st.dugme, { backgroundColor: colors.success + '18', borderColor: colors.success }]}
                    >
                      <Text style={{ fontSize: 22 }}>{x.e}</Text>
                      <Text style={{ color: colors.text, fontWeight: '800', fontSize: font.small }}>{x.tag}</Text>
                      <Text style={{ color: colors.textMuted, fontSize: font.tiny }}>bugün {secGun.etiketler[x.tag] || 0}</Text>
                    </Pressable>
                  ))}
                </View>
                <Text style={[st.grup, { color: colors.danger }]}>EKSİ · yalnız sen görürsün</Text>
                <View style={st.secenek}>
                  {POINT_MINUS.map((x) => (
                    <Pressable
                      key={x.tag}
                      onPress={() => { ver(sec, -1, x.tag); setSecili(null); }}
                      style={[st.dugme, { borderColor: colors.danger }]}
                    >
                      <Text style={{ fontSize: 22 }}>{x.e}</Text>
                      <Text style={{ color: colors.text, fontWeight: '800', fontSize: font.small }}>{x.tag}</Text>
                      <Text style={{ color: colors.textMuted, fontSize: font.tiny }}>bugün {Math.abs(secGun.etiketler[x.tag] || 0)}</Text>
                    </Pressable>
                  ))}
                </View>
                <Pressable onPress={() => { setSecili(null); navigation.navigate('TeacherStudent', { classId, studentId: sec.id }); }} style={{ marginTop: spacing.md }}>
                  <Text style={{ color: colors.accent, fontWeight: '800', textAlign: 'center' }}>Öğrencinin bütün puanları ›</Text>
                </Pressable>
              </>
            ) : null}
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const st = StyleSheet.create({
  ipucu: { borderWidth: 1, borderRadius: radius.md, padding: spacing.sm, marginBottom: spacing.md },
  izgara: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  karo: { borderWidth: 2, borderRadius: radius.lg, padding: spacing.sm, alignItems: 'center', minHeight: 116 },
  avatar: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  rozet: { position: 'absolute', top: 6, right: 6, minWidth: 28, paddingHorizontal: 6, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', zIndex: 2 },
  rozetYazi: { color: '#FFFFFF', fontWeight: '900', fontSize: 12 },
  ayar: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.md },
  snack: { position: 'absolute', left: spacing.md, right: spacing.md, bottom: spacing.lg, borderRadius: radius.md, paddingHorizontal: spacing.md, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  perde: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end', alignItems: 'center' },
  sayfa: { width: '100%', maxWidth: 560, borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: spacing.lg, paddingBottom: spacing.xl },
  grup: { fontSize: font.tiny, fontWeight: '900', letterSpacing: 1, marginTop: spacing.md, marginBottom: spacing.xs },
  secenek: { flexDirection: 'row', gap: spacing.sm },
  dugme: { flex: 1, borderWidth: 1.5, borderRadius: radius.md, paddingVertical: spacing.sm, alignItems: 'center', gap: 2 },
});
