// Tekerlekli tarih seçici: gün / ay / yıl kolonları, ortadaki değer seçili.
// Puan panelinde "Tarih seç" ile açılır; gelecek bir tarihe puan yazmak için kullanılır. Evraklarda evrak tarihini değiştirir.
import React, { useEffect, useRef, useState } from 'react';
import { Modal, View, Text, Pressable, ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { spacing, font, radius } from '../theme';
import { useTheme } from '../context/ThemeContext';

const ITEM = 44;
const ETIKET = 22; // GÜN / AY / YIL yazısının sabit yüksekliği
const UST = 8; // tekerlek kutusunun üst iç boşluğu (st.wheels paddingTop)
const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];

// Seçim kaydırma DURUNCA okunur. Yalnız onMomentumScrollEnd yetmiyordu: tarayıcıda (fare tekerleği / dokunmatik tahta)
// hiç gelmiyor, telefonda da parmak yavaşça bırakılınca (momentum yok) gelmiyordu → tarih değişmiyor, "donuk" kalıyordu.
// Şimdi her kaydırmadan sonra kısa bekleme ile okunur; bir değere dokunmak da onu seçer.
function Kolon({ items, index, onChange, etiket, colors }) {
  const ref = useRef(null);
  const bekle = useRef(null);
  useEffect(() => {
    const t = setTimeout(() => ref.current && ref.current.scrollTo({ y: index * ITEM, animated: false }), 30);
    return () => clearTimeout(t);
  }, [index]);
  useEffect(() => () => clearTimeout(bekle.current), []);
  const oku = (y) => {
    const i = Math.max(0, Math.min(items.length - 1, Math.round(y / ITEM)));
    if (i !== index) onChange(i);
  };
  const sonra = (y) => {
    clearTimeout(bekle.current);
    bekle.current = setTimeout(() => oku(y), 140);
  };
  return (
    <View style={{ flex: 1 }}>
      {/* Etiket SABİT yükseklikte: seçim şeridi tekerleğin ortasına buna göre yerleşir. Eskiden şerit "kutunun %50'si"ne
          konuyordu; kutu etiketi de içerdiği için telefonda (farklı yazı boyu) şerit satırların altına kayıyordu. */}
      <Text style={{ color: colors.textFaint, fontSize: font.tiny, textAlign: 'center', height: ETIKET, lineHeight: ETIKET }} numberOfLines={1}>
        {etiket}
      </Text>
      <View style={{ height: ITEM * 3, overflow: 'hidden' }}>
        <ScrollView
          ref={ref}
          showsVerticalScrollIndicator={false}
          snapToInterval={ITEM}
          decelerationRate="fast"
          contentContainerStyle={{ paddingVertical: ITEM }}
          scrollEventThrottle={32}
          onScroll={(e) => sonra(e.nativeEvent.contentOffset.y)}
          onMomentumScrollEnd={(e) => {
            clearTimeout(bekle.current);
            oku(e.nativeEvent.contentOffset.y);
          }}
        >
          {items.map((v, i) => (
            <Pressable key={`${v}-${i}`} onPress={() => onChange(i)} accessibilityRole="button" accessibilityLabel={`${etiket} ${v}`} style={{ height: ITEM, alignItems: 'center', justifyContent: 'center' }}>
              <Text
                style={{ color: i === index ? colors.text : colors.textMuted, fontSize: i === index ? font.h3 : font.body, fontWeight: i === index ? '900' : '600', lineHeight: 28, includeFontPadding: false, textAlignVertical: 'center' }}
                numberOfLines={1}
              >
                {v}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>
    </View>
  );
}

export default function DateWheel({ visible, value, onClose, onPick }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const temel = new Date(value || Date.now());
  const [gun, setGun] = useState(temel.getDate() - 1);
  const [ay, setAy] = useState(temel.getMonth());
  const [yil, setYil] = useState(temel.getFullYear());

  useEffect(() => {
    if (!visible) return;
    const d = new Date(value || Date.now());
    setGun(d.getDate() - 1);
    setAy(d.getMonth());
    setYil(d.getFullYear());
  }, [visible, value]);

  // Geçen yıl da var: Ocak'ta açılan evrakın tarihi Eylül'e (önceki yıla) düşebilir.
  const yillar = Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - 1 + i);
  const gunler = Array.from({ length: 31 }, (_, i) => String(i + 1));

  const sec = () => {
    const g = Math.min(+gunler[gun], new Date(yil, ay + 1, 0).getDate());
    onPick(new Date(yil, ay, g, 12, 0, 0).getTime());
    onClose();
  };

  return (
    // Pencere ekranın ortasının biraz üstünde (2026-12-03, kullanıcı isteği): alttaki sayfa gibi açılınca "Bu tarihe yaz"
    // düğmesi telefonun geri / ana ekran tuşlarının hemen üstüne geliyor, yanlışlıkla onlara basılıyordu.
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={[st.backdrop, { paddingTop: insets.top + spacing.lg, paddingBottom: insets.bottom + spacing.xl * 3 }]} onPress={onClose} accessibilityLabel="Kapat">
        <Pressable style={[st.sheet, { backgroundColor: colors.card }]} onPress={() => {}}>
          <Text style={{ color: colors.text, fontWeight: '900', fontSize: font.h3, marginBottom: spacing.sm }}>Tarih seç</Text>
          <View style={[st.wheels, { borderColor: colors.border }]}>
            <View style={[st.ortaCizgi, { borderColor: colors.accent + '66', backgroundColor: colors.accent + '0F' }]} pointerEvents="none" />
            <Kolon items={gunler} index={gun} onChange={setGun} etiket="GÜN" colors={colors} />
            <Kolon items={AYLAR} index={ay} onChange={setAy} etiket="AY" colors={colors} />
            <Kolon items={yillar.map(String)} index={Math.max(0, yillar.indexOf(yil))} onChange={(i) => setYil(yillar[i])} etiket="YIL" colors={colors} />
          </View>
          <Pressable onPress={sec} style={[st.sec, { backgroundColor: colors.accent }]}>
            <Text style={{ color: colors.onAccent, fontWeight: '900', fontSize: font.body }}>Bu tarihe yaz</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const st = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(15,23,42,0.45)', justifyContent: 'center', paddingHorizontal: spacing.md },
  sheet: { borderRadius: radius.lg, padding: spacing.lg, width: '100%', maxWidth: 480, alignSelf: 'center' },
  wheels: { flexDirection: 'row', gap: spacing.sm, borderWidth: 1, borderRadius: radius.md, paddingTop: UST, paddingBottom: spacing.sm, overflow: 'hidden' },
  // Şerit tekerleğin ORTA satırında: üst boşluk + etiket + bir satır (yüzdeyle değil, ölçüyle — telefonda kaymasın).
  ortaCizgi: { position: 'absolute', left: 0, right: 0, top: UST + ETIKET + ITEM, height: ITEM, borderTopWidth: 1, borderBottomWidth: 1 },
  sec: { marginTop: spacing.md, borderRadius: radius.pill, paddingVertical: spacing.md, alignItems: 'center' },
});
