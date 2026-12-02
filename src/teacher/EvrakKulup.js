// Kulübüm: kulüp adı (MEB EK-4 listesinden seçilir ya da yazılır), danışman, üyeler (sınıf listelerinden işaretlenir ya da
// elle yazılır), öğrenci kulübü temsilcisi (üyede “Temsilci yap”; veri alanı eski adıyla `baskan`).
// Kulüp evraklarının üye tabloları, başkanı ve üye sayısı buradan dolar. Kayıt Okul bilgileri ile aynı yerde (docs.js → kulup).
import React, { useEffect, useRef, useState } from 'react';
import { Modal, View, Text, Pressable, ScrollView, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { spacing, font, radius } from '../theme';
import { useTheme } from '../context/ThemeContext';
import { Field, SmallButton, confirmAction } from './ui';
import ListedenSec from './ListedenSec';
import { KULUPLER, kulupBul } from './evrak/kulupler';

// MEB EK-4 kulüpleri (Sosyal Etkinlikler Yönetmeliği): listeden seçilen kulübün evrakları kulübe göre dolar; listede olmayan
// kulüp elle yazılabilir (yönetmelik izin veriyor) — onun evrakları genel içerikle çıkar.
const KULUP_SECENEKLERI = KULUPLER.map((k) => ({ ad: k.ad, alt: k.amac }));

const anahtar = (u) => `${u.sinif || ''}|${u.no || ''}|${u.ad}`;
// "123 Ali Veli" / "Ali Veli" satırları (ya da virgülle ayrılmış) → [{ no, ad }]
const elleAyikla = (metin) =>
  String(metin || '')
    .split(/\n|;|,/)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => {
      const m = l.match(/^(\d+)[\s.)-]+(.+)$/);
      return m ? { no: m[1], ad: m[2].trim() } : { no: '', ad: l };
    });

export default function EvrakKulup({ visible, kulup, classes, ogretmen, onClose, onSave }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [k, setK] = useState(kulup);
  const [acik, setAcik] = useState(null); // açık sınıf (üye seçimi)
  const [elle, setElle] = useState('');
  const kaydir = useRef(null);
  // Klavye açılınca yazılan kutu klavyenin altında kalmasın: KeyboardAvoidingView (iki platformda da 'padding';
  // pencere zaten küçülüyorsa çakışma 0 olur, çift boşluk çıkmaz) + kutuya odaklanınca sona kaydır.
  const sonaKaydir = () => setTimeout(() => kaydir.current && kaydir.current.scrollToEnd({ animated: true }), 300);

  useEffect(() => {
    if (!visible) return;
    setK(kulup);
    setAcik(null);
    setElle('');
  }, [visible, kulup]);

  const uyeler = k.uyeler || [];
  const varMi = (u) => uyeler.some((x) => anahtar(x) === anahtar(u));
  const degistir = (u) => {
    const cikar = varMi(u);
    const sonra = cikar ? uyeler.filter((x) => anahtar(x) !== anahtar(u)) : [...uyeler, u];
    setK({ ...k, uyeler: sonra, baskan: cikar && u.ad === k.baskan ? '' : k.baskan }); // başkan listeden çıkarsa başkanlık da düşer
  };
  const elleEkle = () => {
    const yeni = elleAyikla(elle).map((u) => ({ ...u, sinif: '' })).filter((u) => !varMi(u));
    setK({ ...k, uyeler: [...uyeler, ...yeni] });
    setElle('');
  };
  const ogrencileri = (c) =>
    Object.values(c.students || {})
      .filter((s) => (s.nk || '').trim())
      .sort((a, b) => (+a.no || 1e9) - (+b.no || 1e9))
      .map((s) => ({ no: String(s.no || ''), ad: s.nk.trim(), sinif: c.name }));

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'web' ? undefined : 'padding'} style={{ flex: 1, backgroundColor: colors.bg, paddingTop: insets.top }}>
        <View style={[st.ust, { borderColor: colors.border }]}>
          <Pressable onPress={onClose} hitSlop={10} accessibilityRole="button">
            <Text style={{ color: colors.textMuted, fontWeight: '800' }}>Vazgeç</Text>
          </Pressable>
          <Text style={{ color: colors.text, fontWeight: '900', fontSize: font.h3 }}>Kulübüm</Text>
          <Pressable
            onPress={() =>
              uyeler.length && !k.baskan
                ? confirmAction({ title: 'Öğrenci kulübü temsilcisi seçilmedi', message: 'Evraklarda temsilcinin yeri "……" kalır. Üyelerden birinde “Temsilci yap”a dokunabilirsin.', ok: 'Temsilcisiz kaydet', onOk: () => onSave({ ...k, uyeler }) })
                : onSave({ ...k, uyeler })
            }
            hitSlop={10}
            accessibilityRole="button"
          >
            <Text style={{ color: colors.accent, fontWeight: '900' }}>Kaydet</Text>
          </Pressable>
        </View>
        <ScrollView ref={kaydir} contentContainerStyle={{ padding: spacing.md, paddingBottom: insets.bottom + spacing.xxl }} keyboardShouldPersistTaps="handled">
          <ListedenSec
            label="Kulüp adı"
            value={k.ad}
            onChange={(v) => setK({ ...k, ad: v })}
            onSec={(ad) => setK({ ...k, ad })}
            secenekler={KULUP_SECENEKLERI}
            placeholder="☰ Seç'e dokun ya da yaz"
          />
          <Text style={{ color: kulupBul(k.ad) ? colors.accent : colors.textMuted, fontSize: font.small, marginTop: -spacing.sm, marginBottom: spacing.md }}>
            {kulupBul(k.ad)
              ? '✓ MEB kulüp listesinde: evraklar bu kulübe göre hazırlanır.'
              : (k.ad || '').trim()
                ? 'Bu ad MEB kulüp listesinde yok: evraklar genel içerikle hazırlanır. Listeden seçersen kulübe özel olur.'
                : 'MEB kulüp listesinden (Sosyal Etkinlikler Yönetmeliği EK-4) seç; listede olmayan kulübü de yazabilirsin.'}
          </Text>
          <Field label="Danışman öğretmen (boşsa senin adın yazılır)" value={k.danisman} onChangeText={(v) => setK({ ...k, danisman: v })} />
          {/* Bir kulüpte iki üç danışman öğretmen olabilir (2026-12-03): evraklarda adları birlikte yazılır, imza tablosunda her biri bir satır. */}
          <Field
            label="Diğer danışman öğretmenler (varsa · virgülle ayır)"
            value={k.digerDanismanlar || ''}
            onChangeText={(v) => setK({ ...k, digerDanismanlar: v })}
            placeholder="ör. Ayşe Yılmaz, Mehmet Kaya"
          />

          <View style={[st.baskanKutu, { borderColor: k.baskan ? colors.accent : colors.danger, backgroundColor: (k.baskan ? colors.accent : colors.danger) + '12' }]}>
            {/* Yönetmelikte (2017) kulüp başkanı yok: kulübü "öğrenci kulübü temsilcisi" (md. 17) danışmanla yürütür. Veri alanı `baskan` aynı kaldı. */}
            <Text style={[st.baslik, { color: colors.textMuted, marginBottom: 2 }]}>ÖĞRENCİ KULÜBÜ TEMSİLCİSİ</Text>
            <Text style={{ color: colors.text, fontWeight: '900', fontSize: font.body }}>
              {k.baskan ? `⭐ ${k.baskan}` : uyeler.length ? 'Seçilmedi — aşağıdaki üyelerden birinde “Temsilci yap”a dokun' : 'Önce üye ekle, sonra birini temsilci yap'}
            </Text>
          </View>

          <Text style={[st.baslik, { color: colors.textMuted }]}>ÜYELER ({uyeler.length})</Text>
          {uyeler.length ? (
            <View style={{ gap: 6, marginBottom: spacing.md }}>
              {uyeler.map((u) => {
                const baskan = !!k.baskan && k.baskan === u.ad;
                return (
                  <View key={anahtar(u)} style={[st.uye, { backgroundColor: colors.card, borderColor: baskan ? colors.accent : colors.border }]}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: colors.text, fontWeight: '700' }} numberOfLines={1}>
                        {u.ad}
                      </Text>
                      {u.sinif || u.no ? <Text style={{ color: colors.textMuted, fontSize: font.small }}>{[u.sinif, u.no].filter(Boolean).join(' · ')}</Text> : null}
                    </View>
                    <Pressable
                      onPress={() => setK({ ...k, baskan: baskan ? '' : u.ad })}
                      hitSlop={6}
                      accessibilityRole="button"
                      accessibilityLabel={baskan ? `${u.ad} temsilcilikten al` : `${u.ad} temsilci yap`}
                      style={[st.baskanDugme, { borderColor: colors.accent, backgroundColor: baskan ? colors.accent : 'transparent' }]}
                    >
                      <Text style={{ color: baskan ? colors.onAccent : colors.accent, fontWeight: '900', fontSize: font.small }}>{baskan ? '⭐ Temsilci' : 'Temsilci yap'}</Text>
                    </Pressable>
                    <Pressable onPress={() => degistir(u)} hitSlop={8} accessibilityLabel={`${u.ad} çıkar`}>
                      <Text style={{ color: colors.danger, fontWeight: '900' }}>✕</Text>
                    </Pressable>
                  </View>
                );
              })}
            </View>
          ) : (
            <Text style={{ color: colors.textMuted, marginBottom: spacing.md }}>Henüz üye yok. Aşağıdaki sınıflardan seç ya da elle yaz.</Text>
          )}

          <Text style={[st.baslik, { color: colors.textMuted }]}>SINIFLARIMDAN SEÇ</Text>
          {classes.length ? (
            classes.map((c) => {
              const list = ogrencileri(c);
              const secili = list.filter(varMi).length;
              return (
                <View key={c.id} style={[st.sinif, { backgroundColor: colors.card, borderColor: colors.border }]}>
                  <Pressable onPress={() => setAcik(acik === c.id ? null : c.id)} style={st.sinifBas} accessibilityRole="button">
                    <Text style={{ color: colors.text, fontWeight: '900', flex: 1 }}>{c.name}</Text>
                    <Text style={{ color: colors.textMuted, fontSize: font.small }}>
                      {list.length ? `${secili}/${list.length} seçili` : 'adı yazılı öğrenci yok'} {acik === c.id ? '▴' : '▾'}
                    </Text>
                  </Pressable>
                  {acik === c.id
                    ? list.map((u) => (
                        <Pressable key={anahtar(u)} onPress={() => degistir(u)} style={st.ogr} accessibilityRole="checkbox" accessibilityState={{ checked: varMi(u) }}>
                          <Text style={{ fontSize: 16 }}>{varMi(u) ? '☑' : '☐'}</Text>
                          <Text style={{ color: colors.text, flex: 1 }}>{u.ad}</Text>
                          <Text style={{ color: colors.textMuted, fontSize: font.small }}>{u.no}</Text>
                        </Pressable>
                      ))
                    : null}
                </View>
              );
            })
          ) : (
            <Text style={{ color: colors.textMuted, marginBottom: spacing.sm }}>Bu derste sınıf yok.</Text>
          )}

          <Text style={[st.baslik, { color: colors.textMuted, marginTop: spacing.md }]}>ELLE EKLE</Text>
          <Field value={elle} onChangeText={setElle} onFocus={sonaKaydir} placeholder={'Her satıra bir öğrenci: önce numara, sonra adı'} multiline />
          <SmallButton title="Listeye ekle" onPress={elleEkle} disabled={!elle.trim()} style={{ alignSelf: 'flex-start' }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const st = StyleSheet.create({
  ust: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.md, paddingVertical: spacing.md, borderBottomWidth: 1 },
  baslik: { fontSize: font.tiny, fontWeight: '900', letterSpacing: 1, marginBottom: spacing.sm },
  uye: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, borderWidth: 1, borderRadius: radius.md, paddingHorizontal: spacing.md, paddingVertical: 8 },
  baskanKutu: { borderWidth: 1.5, borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.md },
  baskanDugme: { borderWidth: 1.5, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 6 },
  sinif: { borderWidth: 1, borderRadius: radius.md, marginBottom: spacing.sm, overflow: 'hidden' },
  sinifBas: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md },
  ogr: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.md, paddingVertical: 8 },
});
