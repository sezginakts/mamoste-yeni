// "Uygulamayı paylaş" kartı: telefonda sistem paylaşım sayfası (WhatsApp, mesaj, e-posta…),
// web'de navigator.share → pano. İkisi de olmazsa bağlantıyı elle kopyalanabilir şekilde gösterir.
import React, { useState } from 'react';
import { View, Text, Modal, Pressable, StyleSheet, Platform } from 'react-native';
import { spacing, font } from '../theme';
import { Card } from '../teacher/ui';
import { uygulamayiPaylas, paylasMetni } from '../utils/paylas';
import PaylasIkonu from './PaylasIkonu';

export default function PaylasKarti({ ad = 'Okul', aciklama, uygulama = 'ogretmen', colors, style }) {
  const [durum, setDurum] = useState(null);
  const [elle, setElle] = useState(false);

  const dokun = async () => {
    const sonuc = await uygulamayiPaylas(ad, aciklama, uygulama);
    if (sonuc === 'failed') setElle(true);
    else setDurum(sonuc === 'copied' ? 'Bağlantı panoya kopyalandı ✓' : null);
  };

  return (
    <>
      <Card onPress={dokun} style={style}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          <PaylasIkonu size={24} color={colors.accent} />
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.text, fontWeight: '800', fontSize: font.body }}>Uygulamayı paylaş</Text>
            <Text style={{ color: colors.textMuted, fontSize: font.small, marginTop: 2 }}>
              {durum || (Platform.OS === 'ios' ? 'App Store bağlantısını gönder' : Platform.OS === 'android' ? 'Google Play bağlantısını gönder' : 'Mağaza bağlantısını gönder')}
            </Text>
          </View>
          <Text style={{ color: colors.textMuted, fontSize: 20 }}>›</Text>
        </View>
      </Card>

      <Modal visible={elle} transparent animationType="fade" onRequestClose={() => setElle(false)}>
        <Pressable style={s.perde} onPress={() => setElle(false)}>
          <Pressable style={[s.kutu, { backgroundColor: colors.card, borderColor: colors.border }]} onPress={() => {}}>
            <Text style={{ color: colors.text, fontWeight: '900', fontSize: font.h3, marginBottom: spacing.xs }}>Bağlantıyı kopyala</Text>
            <Text style={{ color: colors.textMuted, fontSize: font.small, marginBottom: spacing.sm }}>
              Paylaşım penceresi açılamadı. Aşağıdaki metni seçip kopyalayabilirsin.
            </Text>
            <Text selectable style={[s.metin, { color: colors.text, backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
              {paylasMetni(ad, aciklama, uygulama)}
            </Text>
            <Pressable onPress={() => setElle(false)} style={[s.kapat, { backgroundColor: colors.accent }]}>
              <Text style={{ color: '#fff', fontWeight: '900' }}>Kapat</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const s = StyleSheet.create({
  perde: { flex: 1, backgroundColor: 'rgba(15,23,42,0.45)', alignItems: 'center', justifyContent: 'center', padding: spacing.lg },
  kutu: { width: '100%', maxWidth: 460, borderWidth: 1, borderRadius: 18, padding: spacing.lg },
  metin: { borderWidth: 1, borderRadius: 12, padding: spacing.md, fontSize: font.body, lineHeight: 22 },
  kapat: { marginTop: spacing.md, alignSelf: 'flex-end', paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, borderRadius: 999 },
});
