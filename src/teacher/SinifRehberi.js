// Sınıflar ekranının öğretici penceresi: sınıf nasıl kullanılır, 5 kısa adımda. Sınıflar ekranına her girişte açılır;
// "Bir daha gösterme" işaretlenip kapatılırsa cihaza yazılır ve bir daha kendiliğinden açılmaz (❔ ile yine açılır).
import React, { useEffect, useState } from 'react';
import { Modal, View, Text, Pressable, ScrollView, StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { spacing, font, radius } from '../theme';
import { useTheme } from '../context/ThemeContext';

const KEY = '@ingapp/teacher/v1/sinif-rehberi-gizli';

const ADIMLAR = [
  ['🏫', 'Sınıfı aç', '“＋ Sınıf” ile adını yaz (ör. 7-B). Ders programında şube seçince de kendiliğinden açılır.'],
  ['👥', 'Öğrencileri ekle', 'Sınıfa gir → “＋ Öğrenci”. e-Okul listesini (Excel/Word) seçebilir ya da tek tek yazabilirsin.'],
  ['🔑', 'Kodu öğrencilere ver', 'Her sınıfın 8 haneli kodu var. Tahtaya yaz; öğrenci uygulamada kodu ve okul numarasını girer.'],
  ['📋', 'Ödev ver', 'Sınıfta test, görev ya da deneme seç, son günü belirle. Kimin bitirdiğini sınıf ekranında görürsün.'],
  ['🪑', 'Derste puan ver, not al', 'Sınıfa girince oturma planı açılır. Öğrenciye dokun: + / −, hatırlatmalı not ve öğrencinin bilgileri. Boş sıraya dokunarak öğrenci eklenir.'],
];

export function useSinifRehberi() {
  const [acik, setAcik] = useState(false);
  useEffect(() => {
    let canli = true;
    AsyncStorage.getItem(KEY)
      .then((v) => canli && !v && setAcik(true))
      .catch(() => canli && setAcik(true));
    return () => {
      canli = false;
    };
  }, []);
  return { acik, ac: () => setAcik(true), kapat: () => setAcik(false) };
}

export default function SinifRehberi({ visible, onClose }) {
  const { colors } = useTheme();
  const [gizle, setGizle] = useState(false);
  useEffect(() => {
    if (!visible) return;
    AsyncStorage.getItem(KEY)
      .then((v) => setGizle(!!v))
      .catch(() => {});
  }, [visible]);
  const kapat = () => {
    if (gizle) AsyncStorage.setItem(KEY, '1').catch(() => {});
    else AsyncStorage.removeItem(KEY).catch(() => {});
    onClose();
  };
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={kapat}>
      <View style={st.arka}>
        <View style={[st.kutu, { backgroundColor: colors.card }]}>
          <Text style={{ color: colors.text, fontWeight: '900', fontSize: font.h3 }}>Sınıflar nasıl kullanılır?</Text>
          <ScrollView style={{ maxHeight: 420 }} contentContainerStyle={{ paddingVertical: spacing.sm, gap: spacing.sm }}>
            {ADIMLAR.map(([ikon, baslik, metin], i) => (
              <View key={baslik} style={st.adim}>
                <View style={[st.no, { backgroundColor: colors.accent + '1A' }]}>
                  <Text style={{ fontSize: 18 }}>{ikon}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: colors.text, fontWeight: '900', fontSize: font.small }}>
                    {i + 1}. {baslik}
                  </Text>
                  <Text style={{ color: colors.textMuted, fontSize: font.small, marginTop: 1 }}>{metin}</Text>
                </View>
              </View>
            ))}
          </ScrollView>
          <Pressable onPress={() => setGizle((v) => !v)} accessibilityRole="checkbox" accessibilityState={{ checked: gizle }} style={st.isaret} hitSlop={6}>
            <View style={[st.kare, { borderColor: gizle ? colors.accent : colors.border, backgroundColor: gizle ? colors.accent : 'transparent' }]}>
              {gizle ? <Text style={{ color: colors.onAccent, fontWeight: '900', fontSize: 13 }}>✓</Text> : null}
            </View>
            <Text style={{ color: colors.text, fontWeight: '700' }}>Bir daha gösterme</Text>
          </Pressable>
          <Pressable onPress={kapat} accessibilityRole="button" style={({ pressed }) => [st.tamam, { backgroundColor: colors.accent }, pressed && { opacity: 0.85 }]}>
            <Text style={{ color: colors.onAccent, fontWeight: '900', fontSize: font.body }}>Anladım</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const st = StyleSheet.create({
  arka: { flex: 1, backgroundColor: 'rgba(15,23,42,0.5)', alignItems: 'center', justifyContent: 'center', padding: spacing.md },
  kutu: { width: '100%', maxWidth: 440, borderRadius: radius.lg, padding: spacing.lg },
  adim: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
  no: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  isaret: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.sm, alignSelf: 'flex-start' },
  kare: { width: 22, height: 22, borderRadius: 6, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  tamam: { marginTop: spacing.md, borderRadius: radius.pill, paddingVertical: spacing.md, alignItems: 'center' },
});
