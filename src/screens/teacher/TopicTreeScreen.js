// Soru havuzu — konu ağacı (öğretmen). Ders → sınıf → ünite → öğrenme çıktısı (yıllık plandan); her düğümde
// havuzdaki soru sayısı. Öğretmen düğüm seçip test gönderir; müfredat dışına çıkmak için kendi konusunu ve
// sorusunu yazar ("Kendi konularım", cihazda). Sorular sunucudaki havuzdan (public.questions) gelir.
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, ActivityIndicator } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { spacing, font, radius } from '../../theme';
import { useTheme } from '../../context/ThemeContext';
import { useRole } from '../../context/RoleContext';
import { useTeacher } from '../../teacher/TeacherContext';
import { usePlans } from '../../teacher/PlanContext';
import { mebPlans, usePlanSurumu } from '../../data/yearPlans';
import { BRANCH_BY_ID } from '../../data/branches';
import DuePicker, { nextWeekDue } from '../../teacher/DuePicker';
import { Header, Card, SectionTitle, Field, SmallButton, Chip, Empty } from '../../teacher/ui';
import { konuAgaci, soruAnahtari, uniteAnahtari } from '../../teacher/konuAgaci';
import { BANK_DERSLER, DERS_ADI, havuzYukle, sayilar, dengeliSec, odevSorusu, kendiSorulari } from '../../teacher/bank';

const sinifNo = (cls) => +((String((cls && cls.name) || '').match(/^\s*(\d{1,2})/) || [])[1] || 0);
const SAYILAR = [5, 10, 15, 20];

export default function TopicTreeScreen({ route, navigation }) {
  const { colors } = useTheme();
  const { myBranches, branchId } = useRole();
  const t = useTeacher();
  const plans = usePlans();
  const startCls = route.params && route.params.classId ? t.getClass(route.params.classId) : null;

  const dersler = useMemo(() => {
    const mine = (myBranches || []).filter((d) => BANK_DERSLER.includes(d));
    return mine.length ? mine : BANK_DERSLER;
  }, [myBranches]);
  const [ders, setDers] = useState(() => {
    const d = (startCls && startCls.branch) || branchId;
    return dersler.includes(d) ? d : dersler[0];
  });
  const dersBilgi = BRANCH_BY_ID[ders];
  const siniflar = ((dersBilgi && dersBilgi.grades) || [8]).filter((g) => g >= 5 && g <= 8);
  const [sinif, setSinif] = useState(() => sinifNo(startCls) || (siniflar.includes(8) ? 8 : siniflar[siniflar.length - 1]));

  const [havuz, setHavuz] = useState([]);
  const [durum, setDurum] = useState('yukleniyor');
  const [kendi, setKendi] = useState([]);
  const [acik, setAcik] = useState({});
  const [secim, setSecim] = useState(() => new Set());
  const [gonder, setGonder] = useState(false);

  useEffect(() => {
    let live = true;
    setDurum('yukleniyor');
    havuzYukle(ders, sinif, 'test')
      .then((list) => live && (setHavuz(list), setDurum('tamam')))
      .catch(() => live && (setHavuz([]), setDurum('hata')));
    setSecim(new Set());
    return () => {
      live = false;
    };
  }, [ders, sinif]);
  useFocusEffect(
    useCallback(() => {
      kendiSorulari().then(setKendi);
    }, [])
  );

  // Plan: aktif dersse öğretmenin planı (yoksa MEB), değilse MEB çerçeve planı.
  const planSurumu = usePlanSurumu(); // MEB planı sitesinden inince yeniden
  const weeks = useMemo(() => {
    const p = ders === branchId ? plans.planForGrade(sinif) : null;
    if (p && p.weeks) return p.weeks;
    return (mebPlans(ders) || {})[sinif] || [];
  }, [ders, sinif, branchId, plans, planSurumu]);
  const agac = useMemo(() => konuAgaci(weeks), [weeks]);
  const say = useMemo(() => sayilar(havuz), [havuz]);
  const kendiBurada = useMemo(() => kendi.filter((q) => q.ders === ders && q.sinif === sinif), [kendi, ders, sinif]);
  const konular = useMemo(() => {
    const m = {};
    kendiBurada.forEach((q) => (m[q.konu] = (m[q.konu] || 0) + 1));
    return Object.entries(m);
  }, [kendiBurada]);

  const unitKeys = (u) => (u.ciktilar.length ? u.ciktilar.map((c) => c.kod) : [uniteAnahtari(u.no)]);
  const unitSay = (u) => unitKeys(u).reduce((s, k) => s + (say[k] || 0), 0);
  const toggle = (keys) =>
    setSecim((prev) => {
      const next = new Set(prev);
      const hepsi = keys.every((k) => next.has(k));
      keys.forEach((k) => (hepsi ? next.delete(k) : next.add(k)));
      return next;
    });

  const secilenSorular = useMemo(
    () => [...havuz.filter((q) => secim.has(soruAnahtari(q))), ...kendiBurada.filter((q) => secim.has(`own:${q.konu}`))],
    [havuz, kendiBurada, secim]
  );
  const ilkBaslik = useMemo(() => {
    for (const u of agac) {
      const c = u.ciktilar.find((x) => secim.has(x.kod));
      if (c || secim.has(uniteAnahtari(u.no))) return u.ad;
    }
    const k = [...secim].find((x) => x.startsWith('own:'));
    return k ? k.slice(4) : '';
  }, [agac, secim]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Header title="Soru havuzu" subtitle={`${DERS_ADI[ders] || ders} · ${sinif}. sınıf · konu ağacı`} onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={{ padding: spacing.md, paddingBottom: 160 }} keyboardShouldPersistTaps="handled">
        <View style={st.wrap}>
          {dersler.map((d) => (
            <Chip key={d} label={DERS_ADI[d] || d} active={ders === d} onPress={() => setDers(d)} />
          ))}
        </View>
        <View style={[st.wrap, { marginTop: spacing.xs }]}>
          {siniflar.map((g) => (
            <Chip key={g} small label={`${g}. sınıf`} active={sinif === g} onPress={() => setSinif(g)} />
          ))}
        </View>

        <Text style={{ color: colors.textMuted, fontSize: font.small, marginVertical: spacing.sm }}>
          {durum === 'yukleniyor' ? 'Havuz yükleniyor…' : durum === 'hata' ? 'Sunucuya ulaşılamadı; yalnız kendi soruların görünüyor.' : `Havuzda ${havuz.length} soru${kendiBurada.length ? ` · ${kendiBurada.length} kendi sorun` : ''}`}
        </Text>
        {durum === 'yukleniyor' ? <ActivityIndicator color={colors.accent} /> : null}

        {agac.length === 0 ? <Empty text="Bu ders ve sınıf için yıllık plan yok. Kendi konunu ekleyerek soru yazabilirsin." /> : null}
        {agac.map((u) => {
          const n = unitSay(u);
          const keys = unitKeys(u);
          const secili = keys.every((k) => secim.has(k));
          const kismen = !secili && keys.some((k) => secim.has(k));
          return (
            <Card key={u.key} style={{ paddingVertical: spacing.sm }}>
              <View style={st.row}>
                <Pressable style={{ flex: 1 }} onPress={() => setAcik((a) => ({ ...a, [u.key]: !a[u.key] }))} accessibilityRole="button">
                  <Text style={{ color: colors.text, fontWeight: '800' }}>
                    {acik[u.key] ? '▾ ' : '▸ '}
                    {u.no}. {u.ad}
                  </Text>
                  <Text style={{ color: n ? colors.accent : colors.textFaint, fontSize: font.tiny, marginTop: 2 }}>
                    {n ? `${n} soru` : 'henüz soru yok'}
                    {u.ciktilar.length ? ` · ${u.ciktilar.length} öğrenme çıktısı` : ''}
                  </Text>
                </Pressable>
                <Pressable onPress={() => toggle(keys)} hitSlop={8} style={[st.kutu, { borderColor: colors.accent, backgroundColor: secili ? colors.accent : 'transparent' }]} accessibilityLabel={`${u.ad} ünitesini seç`}>
                  <Text style={{ color: secili ? '#fff' : colors.accent, fontWeight: '800' }}>{secili ? '✓' : kismen ? '–' : ''}</Text>
                </Pressable>
              </View>
              {acik[u.key]
                ? u.ciktilar.map((c) => {
                    const cn = say[c.kod] || 0;
                    const on = secim.has(c.kod);
                    return (
                      <Pressable key={c.kod} onPress={() => toggle([c.kod])} style={[st.cikti, { borderColor: colors.border }]}>
                        <Text style={{ color: on ? colors.accent : colors.textFaint, fontWeight: '800', width: 22 }}>{on ? '●' : '○'}</Text>
                        <View style={{ flex: 1 }}>
                          <Text style={{ color: colors.text, fontSize: font.small }} numberOfLines={2}>
                            <Text style={{ fontWeight: '800' }}>{c.kod} </Text>
                            {c.ad}
                          </Text>
                        </View>
                        <Text style={{ color: cn ? colors.accent : colors.textFaint, fontSize: font.tiny, marginLeft: 6 }}>{cn}</Text>
                      </Pressable>
                    );
                  })
                : null}
            </Card>
          );
        })}

        <SectionTitle>KENDİ KONULARIM</SectionTitle>
        {konular.map(([konu, n]) => {
          const k = `own:${konu}`;
          const on = secim.has(k);
          return (
            <Card key={k} onPress={() => toggle([k])} style={{ paddingVertical: spacing.sm }}>
              <View style={st.row}>
                <Text style={{ color: on ? colors.accent : colors.textFaint, fontWeight: '800', width: 22 }}>{on ? '●' : '○'}</Text>
                <Text style={{ color: colors.text, fontWeight: '700', flex: 1 }}>{konu}</Text>
                <Text style={{ color: colors.accent, fontSize: font.tiny }}>{n} soru</Text>
              </View>
            </Card>
          );
        })}
        <SmallButton title="＋ Kendi sorunu yaz" onPress={() => navigation.navigate('OwnQuestion', { ders, sinif })} style={{ alignSelf: 'flex-start' }} />

        {gonder && secilenSorular.length ? (
          <GonderPaneli
            t={t}
            ders={ders}
            sinif={sinif}
            sorular={secilenSorular}
            baslik={ilkBaslik}
            startClassId={startCls ? startCls.id : null}
            onIptal={() => setGonder(false)}
            onGonder={(classId, hwIds) => navigation.replace('HomeworkShare', { classId, hwIds })}
          />
        ) : null}
      </ScrollView>

      {secilenSorular.length && !gonder ? (
        <View style={[st.alt, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={{ color: colors.text, fontWeight: '800', flex: 1 }}>{secilenSorular.length} soru seçili</Text>
          <SmallButton title="Test gönder" filled onPress={() => setGonder(true)} />
        </View>
      ) : null}
    </View>
  );
}

function GonderPaneli({ t, ders, sinif, sorular, baslik, startClassId, onIptal, onGonder }) {
  const { colors } = useTheme();
  const uygun = t.allClasses.filter((c) => (c.branch || ders) === ders && (!sinifNo(c) || sinifNo(c) === sinif));
  const [classId, setClassId] = useState(startClassId && uygun.some((c) => c.id === startClassId) ? startClassId : uygun[0] && uygun[0].id);
  const secenek = SAYILAR.filter((x) => x < sorular.length);
  const [n, setN] = useState(Math.min(10, sorular.length));
  const [due, setDue] = useState(nextWeekDue);
  const [title, setTitle] = useState('');

  // Seçim bir kez yapılır; düğmede yazan sayı ile giden soru sayısı aynı olsun (çakışan sorular yüzünden n'den az olabilir).
  const secim = useMemo(() => dengeliSec(sorular, n), [sorular, n]);
  const gonder = () => {
    const qs = secim.map(odevSorusu);
    const ad = (title.trim() || `${baslik ? `Tekrar: ${baslik}` : 'Konu testi'} · ${qs.length} soru`).slice(0, 80);
    const { list } = t.addHomeworks(classId, [{ type: 'quiz', title: ad, qs, src: 'havuz', due }]);
    onGonder(classId, list.map((h) => h.id));
  };

  return (
    <Card style={{ marginTop: spacing.md, borderWidth: 2, borderColor: colors.accent }}>
      <Text style={{ color: colors.text, fontWeight: '800', fontSize: font.body }}>Test gönder</Text>
      {uygun.length === 0 ? (
        <Text style={{ color: colors.textMuted, marginTop: spacing.sm }}>Bu ders ve sınıf düzeyinde sınıfın yok.</Text>
      ) : (
        <>
          <SectionTitle>SINIF</SectionTitle>
          <View style={st.wrap}>
            {uygun.map((c) => (
              <Chip key={c.id} label={c.name} active={classId === c.id} onPress={() => setClassId(c.id)} />
            ))}
          </View>
          <SectionTitle>SORU SAYISI</SectionTitle>
          <View style={st.wrap}>
            {secenek.map((x) => (
              <Chip key={x} label={`${x}`} active={n === x} onPress={() => setN(x)} />
            ))}
            <Chip label={`Hepsi (${sorular.length})`} active={n === sorular.length} onPress={() => setN(sorular.length)} />
          </View>
          {secim.length < n ? (
            <Text style={{ color: colors.textMuted, marginTop: spacing.xs }}>Birbirinin cevabını veren sorular aynı teste konmaz: {secim.length} soru gidecek.</Text>
          ) : null}
          <SectionTitle>SON GÜN</SectionTitle>
          <DuePicker value={due} onChange={setDue} />
          <Field label="Başlık (isteğe bağlı)" value={title} onChangeText={setTitle} placeholder={baslik ? `Tekrar: ${baslik}` : 'Konu testi'} maxLength={80} />
          <View style={[st.row, { marginTop: spacing.md, gap: spacing.sm }]}>
            <SmallButton title="Vazgeç" onPress={onIptal} />
            <SmallButton title={`${secim.length} soruyu gönder`} filled onPress={gonder} disabled={!classId} />
          </View>
        </>
      )}
    </Card>
  );
}

const st = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  row: { flexDirection: 'row', alignItems: 'center' },
  kutu: { width: 30, height: 30, borderRadius: radius.sm, borderWidth: 2, alignItems: 'center', justifyContent: 'center', marginLeft: spacing.sm },
  cikti: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderTopWidth: StyleSheet.hairlineWidth, marginTop: 4 },
  alt: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', alignItems: 'center', padding: spacing.md, borderTopWidth: 1 },
});
