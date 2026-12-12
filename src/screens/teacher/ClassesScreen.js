// Sınıflar ekranı: öğretmenin sınıfları (kısayoldaki "Sınıf" burayı açar).
// Kartlar ana sayfadakiyle aynı dilde: sınıf rengi, öğrenci/ödev sayısı, davet kodu.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { spacing, font, radius, inkOn } from '../../theme';
import { useTheme } from '../../context/ThemeContext';
import { useTeacher } from '../../teacher/TeacherContext';
import { useDesk } from '../../teacher/DeskContext';
import { useRole } from '../../context/RoleContext';
import { classColor } from './TimetableScreen';
import { branchOf } from '../../data/branches';
import { sinifiBeklet } from '../../teacher/bekleyenSinif';
import { Header, Card, Field, SmallButton, formatJoinCode, notify, sinifAdiBicim, SINIF_ALANI, useTemaKose } from '../../teacher/ui';
import SinifRehberi, { useSinifRehberi } from '../../teacher/SinifRehberi';

export default function ClassesScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { colors, shadow } = useTheme();
  const kose = useTemaKose();
  const t = useTeacher();
  const desk = useDesk();
  const { branch, branchId, myBranches, switchBranch } = useRole();
  const [adding, setAdding] = useState(false);
  const [ad, setAd] = useState('');
  // Öğretici pencere: her girişte açılır, "Bir daha gösterme" ile kapanır; ❔ ile yeniden açılır.
  const rehber = useSinifRehberi();

  // Listedeki BÜTÜN derslerin sınıfları (ana sayfadaki SINIFLARIM ile aynı, 2026-11-27): ders programından başka derse
  // eklenen sınıf da görünür; başka dersin sınıfında ders kısaltması, dokununca önce o ders öne gelir.
  const dersListem = myBranches && myBranches.length ? myBranches : [branchId];
  const siniflar = useMemo(
    () => (t.allClasses || []).filter((c) => dersListem.includes(c.branch || branchId)).sort((a, b) => String(a.name).localeCompare(String(b.name), 'tr')),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t.allClasses, branchId, myBranches]
  );
  const cokDersli = new Set(siniflar.map((c) => c.branch || branchId)).size > 1;

  // Ders programındaki sınıflar (2026-12-11, kullanıcı isteği): programdaki her sınıf burada kendiliğinden olur ve ÜSTTE durur;
  // programda olmayan (öğretmenin elle açtığı, eski) sınıflar altta katlı "Programda olmayan sınıflar" bölümünde — hiçbiri silinmez.
  const hucreler = useMemo(() => Object.values((desk && desk.lessons) || {}).filter((l) => l && (l.classId || l.label)), [desk && desk.lessons]);
  const programIdleri = new Set(hucreler.map((l) => l.classId).filter(Boolean));
  const programAdlari = new Set(hucreler.map((l) => String(l.label || '').trim()).filter(Boolean));
  const programda = (c) => programIdleri.has(c.id) || programAdlari.has(String(c.name).trim());
  const ustteki = siniflar.filter(programda);
  const alttaki = siniflar.filter((c) => !programda(c));
  const [digerAcik, setDigerAcik] = useState(false);

  // Programda olup sınıfı hiç açılmamış hücre (eski kayıt, silinmiş sınıf): o adla sınıf kendiliğinden açılır.
  const acilan = useRef(new Set());
  useEffect(() => {
    const varAd = new Set((t.allClasses || []).map((c) => String(c.name).trim()));
    const varId = new Set((t.allClasses || []).map((c) => c.id));
    hucreler.forEach((l) => {
      const ad = String(l.label || '').trim();
      if (!ad || (l.classId && varId.has(l.classId)) || varAd.has(ad) || acilan.current.has(ad)) return;
      acilan.current.add(ad);
      try {
        t.addClass(ad, l.ders || branchId);
      } catch (e) {}
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hucreler, t.allClasses]);
  const sinifiAc = (c) => {
    const ders = c.branch || branchId;
    if (ders !== branchId && myBranches.includes(ders)) {
      sinifiBeklet(c.id); // ders değişince yığın sıfırlanır; ana sayfa yeniden açılınca sınıfı açar
      switchBranch(ders);
      return;
    }
    navigation.navigate('TeacherClass', { classId: c.id });
  };

  const olustur = () => {
    const adi = ad.trim();
    if (!adi) return;
    try {
      const id = t.addClass(adi);
      setAd('');
      setAdding(false);
      navigation.navigate('TeacherClass', { classId: id, justCreated: true });
    } catch (e) {
      notify('Sınıf oluşturulamadı', e.message);
    }
  };

  const kartCiz = (c) => {
              const ogrenciler = Object.values(c.students || {});
              const col = classColor(c.name);
              return (
                <Pressable
                  key={c.id}
                  onPress={() => sinifiAc(c)}
                  style={({ pressed }) => [st.kart, shadow, { backgroundColor: col }, kose.sinifKart, pressed && { opacity: 0.9 }]}
                  accessibilityLabel={`${c.name} sınıfı`}
                >
                  {/* Kısa kutu (2026-11-27, kullanıcı isteği): ad + ders + kod bir satırda, sayılar tek satırda. */}
                  <View style={st.ust}>
                    {/* Sınıf adının altında sağ-alta düşen gölge (2026-12-06 kullanıcı isteği) */}
                    <Text style={[st.ad, st.adGolge, { color: inkOn(col) }]}>{c.name}</Text>
                    {cokDersli ? <Text style={[st.ders, { color: inkOn(col), borderColor: inkOn(col) + '55' }]}>{branchOf(c.branch || branchId).short}</Text> : null}
                    {c.code ? (
                      <View style={[st.kod, { marginLeft: 'auto' }, { backgroundColor: inkOn(col) + '1A' }]}>
                        <Text style={{ color: inkOn(col), fontWeight: '900', fontSize: 10, letterSpacing: 1 }}>{formatJoinCode(c.code)}</Text>
                      </View>
                    ) : null}
                  </View>
                  <Text style={[st.meta, { color: inkOn(col) }]} numberOfLines={1}>
                    {ogrenciler.length} öğrenci · {(c.homeworks || []).length} ödev
                  </Text>
                </Pressable>
              );
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Header
        title="Sınıflar"
        subtitle={branch ? `${branch.emoji} ${branch.name} · ${siniflar.length} sınıf` : `${siniflar.length} sınıf`}
        onBack={() => navigation.goBack()}
        right={
          <View style={{ flexDirection: 'row', gap: 6 }}>
            <SmallButton title="❔" onPress={rehber.ac} />
            {siniflar.length ? <SmallButton title={adding ? 'Vazgeç' : '＋ Sınıf'} onPress={() => setAdding((v) => !v)} /> : null}
          </View>
        }
      />
      <ScrollView contentContainerStyle={{ padding: spacing.md, paddingBottom: insets.bottom + spacing.xxl }} keyboardShouldPersistTaps="handled">
        {adding ? (
          <Card>
            <Field label="Sınıf adı" value={ad} onChangeText={(v) => setAd(sinifAdiBicim(v))} {...SINIF_ALANI} placeholder="ör. 7-B" autoFocus onSubmitEditing={olustur} />
            <SmallButton title="Oluştur" filled onPress={olustur} disabled={!ad.trim()} />
          </Card>
        ) : null}

        {siniflar.length ? (
          <>
            {ustteki.length ? <View style={st.grid}>{ustteki.map(kartCiz)}</View> : (
              <Text style={{ color: colors.textMuted, fontSize: font.small, marginBottom: spacing.sm }}>
                Ders programında henüz sınıf yok. Programda bir saate sınıf seçince sınıf burada kendiliğinden oluşur.
              </Text>
            )}
            {alttaki.length ? (
              <>
                <Pressable onPress={() => setDigerAcik((x) => !x)} style={{ flexDirection: 'row', alignItems: 'center', marginTop: spacing.lg, marginBottom: spacing.sm }} accessibilityRole="button" accessibilityState={{ expanded: digerAcik }}>
                  <Text style={{ color: colors.textMuted, fontWeight: '900', fontSize: font.small, letterSpacing: 0.5, flex: 1 }}>
                    PROGRAMDA OLMAYAN SINIFLAR ({alttaki.length})
                  </Text>
                  <Text style={{ color: colors.textMuted, fontSize: font.small }}>{digerAcik ? '▲' : '▼'}</Text>
                </Pressable>
                {digerAcik ? <View style={st.grid}>{alttaki.map(kartCiz)}</View> : null}
              </>
            ) : null}
          </>
        ) : !adding ? (
          <Pressable onPress={() => setAdding(true)} style={[st.bosKart, { borderColor: colors.border, backgroundColor: colors.card }, kose.sinifKart]} accessibilityRole="button" accessibilityLabel="Sınıf ekle">
            <Text style={{ fontSize: 32 }}>🏫</Text>
            <Text style={{ color: colors.text, fontWeight: '900', fontSize: font.body, marginTop: 6 }}>＋ Sınıf ekle</Text>
            <Text style={{ color: colors.textMuted, fontSize: font.small, textAlign: 'center', marginTop: 4 }}>
              Sınıf adını yaz (ör. 7-B). Ya da ders programında şube seçtiğinde sınıf kendiliğinden eklenir.
            </Text>
          </Pressable>
        ) : null}

        {siniflar.length && !adding ? (
          <Pressable onPress={() => setAdding(true)} style={{ alignSelf: 'center', marginTop: spacing.md }} accessibilityRole="button" accessibilityLabel="Yeni sınıf ekle">
            <Text style={{ color: colors.accent, fontWeight: '800', fontSize: font.small }}>＋ Yeni sınıf ekle</Text>
          </Pressable>
        ) : null}
      </ScrollView>
      <SinifRehberi visible={rehber.acik} onClose={rehber.kapat} />
    </View>
  );
}

const st = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  kart: { width: '48.5%', borderRadius: radius.md, paddingHorizontal: spacing.md - 4, paddingVertical: spacing.sm, overflow: 'hidden' },
  // Sınıf adı HİÇ kısalmaz (telefonda '7..' oluyordu, 2026-12-05): satıra sığmazsa davet kodu alt satıra iner.
  ust: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 6, rowGap: 2 },
  ad: { fontSize: 20, fontWeight: '900', flexShrink: 0 },
  adGolge: { textShadowColor: 'rgba(0,0,0,0.35)', textShadowOffset: { width: 1, height: 2 }, textShadowRadius: 2 },
  ders: { fontSize: 10, fontWeight: '800', borderWidth: 1, borderRadius: 5, paddingHorizontal: 4 },
  meta: { fontSize: 11, fontWeight: '700', opacity: 0.9, marginTop: 2 },
  kod: { borderRadius: 5, paddingHorizontal: 5, paddingVertical: 1 },
  bosKart: { borderWidth: 1, borderRadius: radius.lg, padding: spacing.lg, alignItems: 'center', marginTop: spacing.sm },
});
