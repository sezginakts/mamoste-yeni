// Oturma planı (sınıf ekranının açılış sekmesi): sınıfın krokisi, HEP öğretmen gözüyle — arka sıra üstte, ön sıra,
// öğretmen masası (sağda) ve tahta altta; sağ-sol öğretmenin baktığı gibi. Öğrenciler numara sırasıyla önden arkaya
// yerleşir, yeni eklenen ilk boş yere oturur (oturma.js → yerlesim). Hepsi yalnız cihazda.
//   Normal      — öğrenciye dokun: öğrenci penceresi (PuanPenceresi: Puan ve not | Bilgi); boş sıraya dokun: öğrenci ekle.
//   Düzenleme   — öğrenciye, sonra gideceği yere dokun (doluysa yer değiştirirler); sınıf düzeni ayarı.
// Sınıf kodu tahtanın üstünde: "TAHTA — K7MQ-4XPA". Koda dokun → kopyalanır; biraz ötedeki 🔄 → onaydan sonra yeni kod
// (kullanıcı kararı 2026-11-23: ayrı kod kartı, açıklama, "Tahtada göster" yok).
import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, Pressable, StyleSheet, Modal } from 'react-native';
import { spacing, font, radius } from '../theme';
import { useTheme } from '../context/ThemeContext';
import { useTeacher } from './TeacherContext';
import { Card, SmallButton, Field, confirmAction, notify, kopyala, formatJoinCode } from './ui';
import { yerlesim, tasi, numaraSirasiyla } from './oturma';
import { AHSAP, useSinif } from './sinifTema';

const ad = (s) => s.nk || s.nick || '';
const KORIDOR = 14;
const ARALIK = 4;

// uyarili: öğrenci id kümesi → yerinde ⚠️ (dikkat; nedeni profilde).
export default function OturmaPlani({ classId, renk, uyarili, onOgrenci }) {
  const { colors } = useTheme();
  const SINIF = useSinif(); // karanlıkta zemin/yazı temadan
  const t = useTeacher();
  const cls = t.getClass(classId);
  const [duzenle, setDuzenle] = useState(false);
  const [secili, setSecili] = useState(null); // düzenlemede taşınacak öğrenci
  const [w, setW] = useState(0);
  const [ekle, setEkle] = useState(null); // { koltuk, no, nk, hata } — boş sıraya öğrenci ekleme
  const [kopyalandi, setKopyalandi] = useState(null); // 'Kopyalandı ✓' | 'Kopyalanamadı' — 1,5 sn
  const [yenileniyor, setYenileniyor] = useState(false);
  const kodKopyala = async () => {
    setKopyalandi((await kopyala(formatJoinCode(cls.code))) ? 'Kopyalandı ✓' : 'Kopyalanamadı');
    setTimeout(() => setKopyalandi(null), 1500);
  };
  const kodYenile = () =>
    confirmAction({
      title: 'Kod yenilensin mi?',
      message: 'Eski kod çalışmaz; sınıftaki öğrenciler kalır.',
      ok: 'Tamam',
      onOk: async () => {
        setYenileniyor(true);
        try {
          await t.newJoinCode(classId);
        } catch (e) {
          notify('Kod yenilenemedi', e.message || 'Tekrar dene.');
        }
        setYenileniyor(false);
      },
    });

  const plan = useMemo(() => (cls ? yerlesim(cls) : null), [cls]);
  // Yeni öğrenci / düzen değişikliği: hesaplanan yerleşimi kaydet.
  useEffect(() => {
    if (plan && plan.degisti) t.setOturma(classId, { duzen: plan.duzen, yer: plan.yer });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plan]);

  if (!cls || !plan) return null;
  const { duzen, yer } = plan;
  const koltuktaki = Object.fromEntries(Object.entries(yer).map(([id, k]) => [k, cls.students[id]]));
  const sec = secili && cls.students[secili];
  const ogrenciSayisi = Object.keys(cls.students).length;

  // Ölçüler: bir sıradaki bütün yerler ekrana sığsın.
  const alan = Math.max(0, (w || 360) - 2);
  const yerSayisi = duzen.sutun * duzen.kisi;
  const yerW = Math.max(40, Math.floor((alan - KORIDOR * (duzen.sutun - 1) - ARALIK * (duzen.kisi - 1) * duzen.sutun - 10 * duzen.sutun) / yerSayisi));

  // Öğretmen gözüyle: arka sıra üstte, ön sıra altta; sütunlar ve sıradaki yerler ters.
  const satirlar = [...Array(duzen.sira).keys()].reverse();
  const sutunlar = [...Array(duzen.sutun).keys()].reverse();
  const kisiler = [...Array(duzen.kisi).keys()].reverse();

  const duzenDegis = (patch) => {
    const yeni = { ...duzen, ...patch };
    if (yeni.sira * yeni.sutun * yeni.kisi < ogrenciSayisi) return; // kimse dışarıda kalmasın
    t.setOturma(classId, { duzen: yeni });
  };

  // Boş sıraya dokunmak: o yere yeni öğrenci (numara + ad) — listeye de eklenir.
  const ekleAc = (koltuk) => {
    const enBuyuk = Object.values(cls.students).reduce((m, s) => Math.max(m, parseInt(s.no, 10) || 0), 0);
    setEkle({ koltuk, no: String(enBuyuk + 1), nk: '', hata: null });
  };
  const ekleKaydet = () => {
    const r = t.addStudentAt(classId, ekle.no, ekle.nk, ekle.koltuk);
    if (r.hata) setEkle({ ...ekle, hata: r.hata });
    else setEkle(null);
  };

  const dokun = (koltuk) => {
    const s = koltuktaki[koltuk];
    if (!duzenle) {
      if (s) onOgrenci(s);
      else ekleAc(koltuk);
      return;
    }
    if (!secili) {
      if (s) setSecili(s.id);
      else ekleAc(koltuk);
      return;
    }
    if (s && s.id === secili) {
      setSecili(null);
      return;
    }
    t.setOturma(classId, { yer: tasi(yer, secili, koltuk) });
    setSecili(null);
  };

  return (
    <View>
      <View style={st.ust}>
        <Text style={{ color: SINIF.soluk, fontSize: font.tiny, flex: 1 }}>
          {!duzenle
            ? 'Öğrenciye dokun: puan, not, bilgi · Boş sıraya dokun: öğrenci ekle'
            : secili
            ? `${sec ? `${sec.no} ${ad(sec)}` : ''} seçili — gideceği yere dokun (doluysa yer değiştirirler).`
            : 'Taşımak istediğin öğrenciye, sonra gideceği yere dokun.'}
        </Text>
        <SmallButton title={duzenle ? '✓ Bitti' : '✏️ Yerleri düzenle'} filled={duzenle} color={SINIF.duvar} onPress={() => (setDuzenle(!duzenle), setSecili(null))} />
      </View>

      <View style={[st.oda, { backgroundColor: SINIF.zemin, borderColor: SINIF.duvar }]}>
      <View onLayout={(e) => setW(e.nativeEvent.layout.width)}>
        {satirlar.map((r) => (
          <View key={r} style={[st.satir, { marginBottom: spacing.sm }]}>
            {sutunlar.map((c, ci) => (
              <View key={c} style={[st.masa, { borderColor: AHSAP.kenar, borderBottomColor: AHSAP.demir, backgroundColor: AHSAP.tabla, marginLeft: ci ? KORIDOR : 0 }]}>
                {kisiler.map((k, ki) => {
                  const id = `${r}-${c}-${k}`;
                  const s = koltuktaki[id];
                  const on = s && s.id === secili;
                  return (
                    <Pressable
                      key={k}
                      onPress={() => dokun(id)}
                      style={[
                        st.yer,
                        {
                          width: yerW,
                          marginLeft: ki ? ARALIK : 0,
                          borderColor: on ? colors.accent : s ? AHSAP.oturakKenar : AHSAP.kenar + '99',
                          borderWidth: on ? 2.5 : 1,
                          backgroundColor: on ? colors.accent + '33' : s ? AHSAP.oturak : AHSAP.bos,
                          borderStyle: s ? 'solid' : 'dashed',
                        },
                      ]}
                      accessibilityRole="button"
                      accessibilityLabel={s ? `${s.no} ${ad(s)}` : 'Boş yer'}
                    >
                      {s ? (
                        <>
                          <Text style={{ fontSize: s.avatar ? 18 : 15, fontWeight: '900', color: AHSAP.yazi }}>{s.avatar || s.no}</Text>
                          <Text style={{ color: AHSAP.yazi, fontSize: 10, fontWeight: '700', textAlign: 'center' }} numberOfLines={2}>
                            {s.avatar ? `${s.no} ` : ''}{ad(s)}
                          </Text>
                          {!duzenle && uyarili && uyarili.has(s.id) ? <Text style={st.isaretAlt}>⚠️</Text> : null}
                        </>
                      ) : (
                        <Text style={{ color: AHSAP.soluk, fontSize: 16 }}>＋</Text>
                      )}
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </View>
        ))}

        {/* Ön taraf: öğretmen masası sağda, altında tahta */}
        <View style={st.masaSatiri}>
          <View style={[st.ogretmenMasasi, { borderColor: AHSAP.kenar, borderBottomColor: AHSAP.demir, backgroundColor: AHSAP.tabla }]}>
            <Text style={{ color: AHSAP.yazi, fontWeight: '800', fontSize: font.tiny }}>🧑‍🏫 Öğretmen masası</Text>
          </View>
        </View>
        <View style={[st.tahta, { backgroundColor: SINIF.tahta, borderColor: SINIF.tahtaCerceve }]}>
          <Text style={{ color: SINIF.tebesir, fontWeight: '800', fontSize: font.tiny, letterSpacing: 2 }}>TAHTA</Text>
          {t.cloudOn && cls.code ? (
            <>
              <Text style={{ color: SINIF.tebesir, fontWeight: '800', fontSize: font.tiny, marginHorizontal: 6 }}>—</Text>
              <Pressable onPress={kodKopyala} hitSlop={6} accessibilityRole="button" accessibilityLabel="Sınıf kodunu kopyala">
                <Text style={{ color: SINIF.tebesir, fontWeight: '900', fontSize: font.small, letterSpacing: 2 }}>
                  {kopyalandi || formatJoinCode(cls.code)}
                </Text>
              </Pressable>
              <Pressable onPress={kodYenile} disabled={yenileniyor} hitSlop={4} style={st.yenile} accessibilityRole="button" accessibilityLabel="Sınıf kodunu yenile">
                <Text style={{ fontSize: 15, opacity: yenileniyor ? 0.4 : 1 }}>🔄</Text>
              </Pressable>
            </>
          ) : null}
        </View>
      </View>
      </View>

      {/* Boş sıraya öğrenci ekleme */}
      <Modal visible={!!ekle} transparent animationType="fade" onRequestClose={() => setEkle(null)}>
        <Pressable style={st.perde} onPress={() => setEkle(null)}>
          <Pressable style={[st.pencere, { backgroundColor: colors.card }]} onPress={() => {}}>
            <Text style={{ color: colors.text, fontWeight: '900', fontSize: font.body, marginBottom: spacing.sm }}>Bu sıraya öğrenci ekle</Text>
            {ekle ? (
              <>
                <Field
                  label="Okul numarası"
                  value={ekle.no}
                  onChangeText={(v) => setEkle({ ...ekle, no: v.replace(/\D/g, '').slice(0, 6), hata: null })}
                  keyboardType="number-pad"
                />
                <Field
                  label="Adı (isteğe bağlı — yalnız bu telefonda kalır)"
                  value={ekle.nk}
                  onChangeText={(v) => setEkle({ ...ekle, nk: v.slice(0, 40), hata: null })}
                  placeholder="ör. Ali Demir"
                  autoFocus
                  onSubmitEditing={ekleKaydet}
                  returnKeyType="done"
                />
                {ekle.hata ? <Text style={{ color: colors.danger, marginBottom: spacing.sm }}>{ekle.hata}</Text> : null}
                <View style={{ flexDirection: 'row', gap: spacing.sm, justifyContent: 'flex-end' }}>
                  <SmallButton title="Vazgeç" onPress={() => setEkle(null)} />
                  <SmallButton title="Ekle" filled disabled={!ekle.no} onPress={ekleKaydet} />
                </View>
              </>
            ) : null}
          </Pressable>
        </Pressable>
      </Modal>

      {duzenle ? (
        <Card style={{ marginTop: spacing.md }}>
          <Text style={{ color: colors.text, fontWeight: '800', marginBottom: spacing.sm }}>Sınıf düzeni</Text>
          <Sayac etiket="Sütun (sıra dizisi)" deger={duzen.sutun} min={1} max={5} onChange={(v) => duzenDegis({ sutun: v })} />
          <Sayac etiket="Sıra (önden arkaya)" deger={duzen.sira} min={1} max={12} onChange={(v) => duzenDegis({ sira: v })} />
          <Sayac etiket="Sırada kişi" deger={duzen.kisi} min={1} max={3} onChange={(v) => duzenDegis({ kisi: v })} />
          <Text style={{ color: colors.textFaint, fontSize: font.tiny, marginTop: 4 }}>
            {duzen.sutun * duzen.sira * duzen.kisi} yer · {ogrenciSayisi} öğrenci. Yer öğrenciden az olacak biçimde küçültülemez.
          </Text>
          <SmallButton
            title="Numara sırasıyla yeniden yerleştir"
            style={{ marginTop: spacing.md, alignSelf: 'flex-start' }}
            onPress={() =>
              confirmAction({
                title: 'Yeniden yerleştir',
                message: 'Bütün öğrenciler numara sırasıyla önden arkaya oturtulur; elle yaptığın yerleşim kaybolur.',
                ok: 'Yerleştir',
                onOk: () => t.setOturma(classId, { yer: numaraSirasiyla(cls, duzen) }),
              })
            }
          />
        </Card>
      ) : null}
    </View>
  );
}

function Sayac({ etiket, deger, min, max, onChange }) {
  const { colors } = useTheme();
  return (
    <View style={[st.sayac, { borderColor: colors.border }]}>
      <Text style={{ color: colors.text, flex: 1 }}>{etiket}</Text>
      <SmallButton title="−" disabled={deger <= min} onPress={() => onChange(deger - 1)} />
      <Text style={{ color: colors.text, fontWeight: '900', width: 36, textAlign: 'center' }}>{deger}</Text>
      <SmallButton title="+" disabled={deger >= max} onPress={() => onChange(deger + 1)} />
    </View>
  );
}

const st = StyleSheet.create({
  ust: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm },
  satir: { flexDirection: 'row', justifyContent: 'center' },
  masa: { flexDirection: 'row', borderWidth: 1.5, borderBottomWidth: 5, borderRadius: radius.md, padding: 3 }, // kalın alt kenar = sıranın önü
  yer: { height: 62, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 2 },
  isaretAlt: { position: 'absolute', bottom: 1, right: 3, fontSize: 11 },
  masaSatiri: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: spacing.xs },
  ogretmenMasasi: { width: '34%', height: 44, borderWidth: 1.5, borderBottomWidth: 5, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  oda: { borderWidth: 2, borderRadius: radius.lg, padding: spacing.sm, paddingBottom: spacing.md },
  tahta: { minHeight: 38, flexDirection: 'row', borderWidth: 3, borderBottomWidth: 7, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center', marginTop: spacing.sm, marginHorizontal: '10%', paddingHorizontal: spacing.sm },
  yenile: { marginLeft: 28, paddingHorizontal: 6, paddingVertical: 2 }, // koddan uzak: yanlışlıkla dokunulmasın
  perde: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center', padding: spacing.md },
  pencere: { width: '100%', maxWidth: 420, borderRadius: radius.lg, padding: spacing.md },
  sayac: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6, borderTopWidth: StyleSheet.hairlineWidth, gap: 6 },
});
