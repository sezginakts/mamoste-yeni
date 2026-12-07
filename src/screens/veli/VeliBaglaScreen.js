// Veli: çocuğunun verdiği 8 haneli veli koduyla bağlan (hesap / şifre yok). İlk girişte ana ekran budur;
// sonradan "Başka çocuk ekle" ile yeniden açılır (aynı veli anahtarına yeni çocuk eklenir).
import React, { useState } from 'react';
import { View, Text, TextInput, Pressable, ScrollView, StyleSheet, ActivityIndicator } from 'react-native';
import { spacing, font, radius } from '../../theme';
import { useTheme } from '../../context/ThemeContext';
import { useRole } from '../../context/RoleContext';
import { cloudEnabled } from '../../lib/supabase';
import { Header, Card } from '../../teacher/ui';
import { kodTemizle, kodGoster, veliBaglan } from '../../veli/veliDepo';

export default function VeliBaglaScreen({ navigation, route }) {
  const { colors } = useTheme();
  const { velidenCik } = useRole();
  const ekle = !!(route && route.params && route.params.ekle);
  const [kod, setKod] = useState('');
  const [busy, setBusy] = useState(false);
  const [hata, setHata] = useState(null);

  const gonder = async () => {
    setHata(null);
    setBusy(true);
    try {
      await veliBaglan(kod);
      if (ekle) navigation.goBack();
      else navigation.replace('Home');
    } catch (e) {
      setHata(/fetch|network/i.test(e.message) ? 'İnternet bağlantısı yok gibi görünüyor.' : e.message);
    } finally {
      setBusy(false);
    }
  };

  const hazir = kodTemizle(kod).length === 8 && cloudEnabled && !busy;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Header
        title={ekle ? 'Başka çocuk ekle' : 'Veli girişi'}
        subtitle="Çocuğunun verdiği veli koduyla"
        onBack={ekle ? () => navigation.goBack() : velidenCik}
      />
      <ScrollView contentContainerStyle={{ padding: spacing.md, paddingBottom: spacing.xxl }} keyboardShouldPersistTaps="handled">
        <Card>
          <Text style={{ color: colors.text, lineHeight: 22 }}>
            Çocuğun kendi telefonunda <Text style={{ fontWeight: '800' }}>Profil → Velime bağla</Text>'ya dokunsun. Ekranda çıkan kodu buraya yaz.
          </Text>
          <Text style={[s.lbl, { color: colors.textMuted }]}>VELİ KODU</Text>
          <TextInput
            value={kodGoster(kodTemizle(kod))}
            onChangeText={(v) => (setKod(kodTemizle(v)), setHata(null))}
            placeholder="ör. K7MQ-4XPA"
            placeholderTextColor={colors.textFaint}
            autoCapitalize="characters"
            autoCorrect={false}
            onSubmitEditing={() => hazir && gonder()}
            accessibilityLabel="Veli kodu"
            style={[s.input, { color: colors.text, backgroundColor: colors.bgDolu || colors.bg, borderColor: colors.border }]}
          />
          <Text style={{ color: colors.textFaint, fontSize: font.tiny, marginTop: 6 }}>Kod 10 dakika geçerli ve tek kullanımlık.</Text>
          {hata ? <Text style={{ color: colors.danger, marginTop: spacing.sm }}>{hata}</Text> : null}
          {!cloudEnabled ? <Text style={{ color: colors.danger, marginTop: spacing.sm }}>Sunucu bağlantısı bu sürümde ayarlı değil.</Text> : null}
          <Pressable onPress={gonder} disabled={!hazir} style={[s.btn, { backgroundColor: colors.primary }, !hazir && { opacity: 0.4 }]}>
            {busy ? <ActivityIndicator color="#fff" /> : <Text style={s.btnT}>Bağlan</Text>}
          </Pressable>
        </Card>

        <Card style={{ marginTop: spacing.md }}>
          <Text style={[s.lbl, { color: colors.textMuted, marginTop: 0 }]}>NELER GÖRÜRSÜN</Text>
          {[
            'Her dersin genel durumu: ödevlerini zamanında yapıyor mu, eksik ya da geç teslimi var mı.',
            'Soru başarısı ve öğretmeninden aldığı artılar.',
            'Öğretmenin sana gönderdiği mesajlar (toplantı daveti, bilgilendirme). Öğretmenin mesajını yanıtlayabilirsin.',
          ].map((m) => (
            <Text key={m} style={{ color: colors.text, marginTop: 4, lineHeight: 21 }}>• {m}</Text>
          ))}
          <Text style={{ color: colors.textFaint, fontSize: font.small, marginTop: spacing.sm, lineHeight: 19 }}>
            Şifre ya da hesap gerekmez; e-posta, telefon numarası istenmez. Çocuğun bağlantını kendi profilinden kaldırabilir.
          </Text>
        </Card>

        {!ekle ? (
          <Pressable onPress={velidenCik} hitSlop={8} style={{ alignSelf: 'center', marginTop: spacing.lg }}>
            <Text style={{ color: colors.textMuted, fontWeight: '700' }}>← Öğrenciyim, geri dön</Text>
          </Pressable>
        ) : null}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  lbl: { fontSize: font.tiny, fontWeight: '800', letterSpacing: 1, marginTop: spacing.md, marginBottom: 6 },
  input: { borderWidth: 1, borderRadius: radius.md, paddingHorizontal: spacing.md, paddingVertical: 12, fontSize: 24, letterSpacing: 4, fontWeight: '800', textAlign: 'center' },
  btn: { borderRadius: radius.md, paddingVertical: 14, alignItems: 'center', marginTop: spacing.md },
  btnT: { color: '#fff', fontWeight: '900', fontSize: font.body },
});
