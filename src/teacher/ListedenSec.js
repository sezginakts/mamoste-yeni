// Listeden seçilebilen yazı alanı (Okul bilgileri: il → ilçe → okul): öğretmen isterse elle yazar, isterse "☰ Seç"e
// dokunup aramalı listeden seçer. Liste boşsa (ör. il seçilmeden ilçe) yalnız elle yazılır.
// secenekler: ['Ankara', …] ya da [{ ad, alt }] (alt: satırın altındaki küçük yazı, ör. kurum kodu).
// onSec(ad, secenek): listeden seçilince (elle yazınca onChange). acSinyal: her arttığında liste kendiliğinden açılır
// (il seçilince ilçe listesi, ilçe seçilince okul listesi).
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Modal, View, Text, Pressable, FlatList, TextInput, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { spacing, font, radius } from '../theme';
import { useTheme } from '../context/ThemeContext';
import { Field } from './ui';

// Şapkalı harfler düz harfe: "zeka" yazınca "Zekâ Oyunları" bulunsun.
const sade = (s) => String(s || '').toLocaleLowerCase('tr').replace(/â/g, 'a').replace(/î/g, 'i').replace(/û/g, 'u').replace(/[^a-zçğıöşü0-9 ]/g, '');
const adOf = (s) => (typeof s === 'string' ? s : s.ad);

export default function ListedenSec({ label, value, onChange, onSec, secenekler = [], placeholder, bosNot, acSinyal = 0 }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [acik, setAcik] = useState(false);
  const [ara, setAra] = useState('');
  const liste = useMemo(() => {
    const q = sade(ara);
    return q ? secenekler.filter((s) => sade(adOf(s)).includes(q) || (s.alt && String(s.alt).includes(q))) : secenekler;
  }, [ara, secenekler]);
  const listeVar = secenekler.length > 0;
  const ac = () => {
    setAra('');
    setAcik(true);
  };
  // Sinyal geldiğinde liste henüz yoksa (okul listesi internetten iniyor) liste gelince açılır; her sinyal bir kez.
  const islenen = useRef(acSinyal);
  useEffect(() => {
    if (!acSinyal || acSinyal === islenen.current || !listeVar) return undefined;
    // Önceki liste (ör. il) kapanırken yenisi hemen açılırsa iPhone ikinci pencereyi göstermiyor: kapanış bitsin.
    const t = setTimeout(() => {
      islenen.current = acSinyal;
      ac();
    }, 450);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [acSinyal, listeVar]);

  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm }}>
        <View style={{ flex: 1 }}>
          <Field label={label} value={value} onChangeText={onChange} placeholder={placeholder} />
        </View>
        {listeVar ? (
          <Pressable
            onPress={ac}
            accessibilityRole="button"
            accessibilityLabel={`${label} listeden seç`}
            style={({ pressed }) => [st.sec, { borderColor: colors.accent, backgroundColor: colors.accent + '14' }, pressed && { opacity: 0.7 }]}
          >
            <Text style={{ color: colors.accent, fontWeight: '900', fontSize: font.small }}>☰ Seç</Text>
          </Pressable>
        ) : null}
      </View>
      {!listeVar && bosNot ? <Text style={{ color: colors.textFaint, fontSize: font.tiny, marginTop: -spacing.sm, marginBottom: spacing.sm }}>{bosNot}</Text> : null}
      <Modal visible={acik} animationType="slide" onRequestClose={() => setAcik(false)}>
        <View style={{ flex: 1, backgroundColor: colors.bgDolu || colors.bg, paddingTop: insets.top }}>
          <View style={[st.ust, { borderColor: colors.border }]}>
            <Text style={{ color: colors.text, fontWeight: '900', fontSize: font.h3, flex: 1 }}>{label} seç</Text>
            <Pressable onPress={() => setAcik(false)} hitSlop={10} accessibilityRole="button">
              <Text style={{ color: colors.textMuted, fontWeight: '800' }}>Kapat</Text>
            </Pressable>
          </View>
          <View style={{ padding: spacing.md, paddingBottom: 0 }}>
            <TextInput
              value={ara}
              onChangeText={setAra}
              placeholder={`${label} ara…`}
              placeholderTextColor={colors.textFaint}
              autoFocus
              style={[st.ara, { color: colors.text, borderColor: colors.border, backgroundColor: colors.card }]}
            />
          </View>
          {/* FlatList: bir ilçede 250'yi aşan okul olabiliyor (Çankaya); yalnız görünen satırlar çizilir. */}
          <FlatList
            data={liste}
            keyExtractor={(s, i) => `${adOf(s)}-${s.alt || i}`}
            keyboardShouldPersistTaps="handled"
            initialNumToRender={30}
            contentContainerStyle={{ padding: spacing.md, paddingBottom: insets.bottom + spacing.xl }}
            renderItem={({ item: s }) => {
              const ad = adOf(s);
              return (
                <Pressable
                  onPress={() => {
                    setAcik(false);
                    (onSec || onChange)(ad, s);
                  }}
                  style={({ pressed }) => [st.satir, { borderColor: colors.border, backgroundColor: ad === value ? colors.accent + '18' : colors.card }, pressed && { opacity: 0.7 }]}
                >
                  <Text style={{ color: colors.text, fontWeight: ad === value ? '900' : '600' }}>{ad}</Text>
                  {s.alt ? <Text style={{ color: colors.textMuted, fontSize: font.tiny, marginTop: 1 }}>{s.alt}</Text> : null}
                </Pressable>
              );
            }}
            ListEmptyComponent={<Text style={{ color: colors.textMuted, textAlign: 'center', marginTop: spacing.lg }}>Bulunamadı. Kapatıp elle yazabilirsin.</Text>}
          />
        </View>
      </Modal>
    </View>
  );
}

const st = StyleSheet.create({
  sec: { borderWidth: 1.5, borderRadius: radius.md, paddingHorizontal: 12, height: 46, justifyContent: 'center', marginBottom: spacing.md },
  ust: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.md, paddingVertical: spacing.md, borderBottomWidth: 1 },
  ara: { borderWidth: 1, borderRadius: radius.md, paddingHorizontal: spacing.md, paddingVertical: 10, fontSize: font.body },
  satir: { borderWidth: 1, borderRadius: radius.md, paddingHorizontal: spacing.md, paddingVertical: 12, marginBottom: 6 },
});
