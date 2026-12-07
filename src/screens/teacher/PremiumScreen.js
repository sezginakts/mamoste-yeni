// Premium ekranı (öğretmen). İki yerden açılır: ana sayfadaki "Premium'a geç" bandı / Ayarlar → Premium (rota 'Premium'),
// ve kilitli bir ekranın YERİNE (App.js → premiumKilitli: ozellik prop'u ile, "Sınıf premium'da" gibi).
// Mağaza kuralları (App Store 3.1.2, Google Play): fiyat + süre + otomatik yenileme açıkça yazılır, Kullanım Koşulları ve
// Gizlilik bağlantıları, "Satın almaları geri yükle" düğmesi, iptal yolu. Fiyat mağazadan gelir (yoksa 450 TL yazılır).
import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, ActivityIndicator, Platform } from 'react-native';
import { spacing, radius } from '../../theme';
import { useTheme } from '../../context/ThemeContext';
import { Header, notify } from '../../teacher/ui';
import { usePremium, PREMIUM_FIYAT_YEDEK } from '../../premium/premium';
import { yillikPaket, satinAl, geriYukle, aboneligiYonet, magazaHazir } from '../../premium/magaza';
import { GIZLILIK_URL, KULLANIM_URL, sayfaAc } from '../../utils/links';

export const PREMIUM_OZELLIKLER = [
  { icon: '🏫', ad: 'Sınıf', acik: 'Oturma planı, öğrenciler, puan ve notlar, ödev / test / deneme' },
  { icon: '📁', ad: 'Evraklar', acik: 'Zümre, ŞÖK, sınav, kulüp, BEP ve sınıf evrakları — hazır doldurulmuş' },
  { icon: '🎯', ad: 'Etkinlikler', acik: 'Akıllı tahta oyunları, indirme' },
  { icon: '🔔', ad: 'Zil sesleri', acik: 'Ding-dong, Melodi, Yumuşak' },
  { icon: '🎨', ad: 'Tema seçenekleri', acik: 'Uygulama rengi ve karanlık ton' },
];

const tarih = (ms) => (ms ? new Date(ms).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }) : '');

export default function PremiumScreen({ navigation, ozellik }) {
  const { colors, shadow } = useTheme();
  const p = usePremium();
  const [paket, setPaket] = useState(null);
  const [yukleniyor, setYukleniyor] = useState(true);
  const [islem, setIslem] = useState(false);

  useEffect(() => {
    let iptal = false;
    yillikPaket().then((x) => {
      if (iptal) return;
      setPaket(x);
      setYukleniyor(false);
    });
    return () => {
      iptal = true;
    };
  }, []);

  const fiyat = (paket && paket.fiyat) || PREMIUM_FIYAT_YEDEK;
  const magaza = Platform.OS === 'ios' ? 'App Store' : Platform.OS === 'android' ? 'Google Play' : 'App Store / Google Play';

  const al = async () => {
    setIslem(true);
    const r = await satinAl(paket);
    setIslem(false);
    if (r.ok) notify('Premium açıldı', 'Teşekkürler! Bütün özellikler açık.');
    else if (!r.iptal) notify('Ödeme yapılamadı', r.hata);
  };
  const yukle = async () => {
    setIslem(true);
    const r = await geriYukle();
    setIslem(false);
    if (r.ok) notify('Geri yüklendi', 'Premium aboneliğin bulundu ve açıldı.');
    else if (r.yok) notify('Abonelik bulunamadı', `Bu ${magaza} hesabında etkin bir Premium aboneliği yok.`);
    else notify('Geri yüklenemedi', r.hata);
  };

  const s = React.useMemo(() => makeStyles(colors), [colors]);
  const geri = navigation && navigation.canGoBack() ? () => navigation.goBack() : undefined;

  let ust;
  if (p.aktif) ust = 'Premium aktif';
  else if (ozellik) ust = `${ozellik} Premium'da`;
  else if (p.asama === 'son-hafta') ust = p.kalanGun > 1 ? `Ücretsiz sürenin son ${p.kalanGun} günü` : 'Ücretsiz süren bugün bitiyor';
  else ust = 'Okul Premium';

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Header title="Premium" onBack={geri} />
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xxl }}>
        <View style={[s.kart, shadow, { borderColor: colors.accent }]}>
          <Text style={s.rozet}>⭐</Text>
          <Text style={s.baslik}>{ust}</Text>
          {p.kaynak === 'kurum' ? (
            // Kurum lisansı: yalnız bitiş tarihi — okul adı, "lisans", satın alma, kod, bağlantı YOK (2026-12-08 kullanıcı kararı;
            // App Store 3.1.1(a) / 3.1.3, Google Play Ödeme 4. bölüm). Mağaza aboneliği de varsa yönetme düğmesi aşağıda.
            <Text style={s.aciklama}>
              {tarih(p.kurum.bitis)} tarihine kadar bütün özellikler açık.
              {p.abone ? `\n\n${magaza} aboneliğin de sürüyor; istersen hesap ayarlarından yönetebilirsin.` : ''}
            </Text>
          ) : p.aktif ? (
            <Text style={s.aciklama}>
              {p.aboneBitis ? (p.yenilenir ? `Aboneliğin ${tarih(p.aboneBitis)} tarihinde yenilenir.` : `Premium ${tarih(p.aboneBitis)} tarihine kadar açık; yenilenmeyecek.`) : 'Bütün özellikler açık.'}
            </Text>
          ) : ozellik || p.kilitli ? (
            <Text style={s.aciklama}>6 aylık ücretsiz kullanım süren doldu. Premium ile bu özellikler yeniden açılır; verilerin silinmedi, olduğu gibi duruyor.</Text>
          ) : p.asama === 'son-hafta' ? (
            <Text style={s.aciklama}>
              {tarih(p.denemeBitis)} tarihinden sonra aşağıdaki özellikler Premium ile kullanılır. Ders programı, yıllık plan, notlar ve ders kartı ücretsiz kalır.
            </Text>
          ) : (
            <Text style={s.aciklama}>Bütün özellikler açık.</Text>
          )}
        </View>

        <Text style={s.bolum}>PREMIUM'DA</Text>
        {PREMIUM_OZELLIKLER.map((o) => (
          <View key={o.ad} style={[s.satir, { borderColor: colors.border, backgroundColor: colors.card }]}>
            <Text style={s.ikon}>{o.icon}</Text>
            <View style={{ flex: 1 }}>
              <Text style={s.ad}>{o.ad}</Text>
              <Text style={s.acik}>{o.acik}</Text>
            </View>
          </View>
        ))}

        {p.aktif ? (
          magazaHazir() && (p.kaynak !== 'kurum' || p.abone) ? (
            <Pressable onPress={aboneligiYonet} style={[s.ikinciDugme, { borderColor: colors.border }]} accessibilityRole="button">
              <Text style={[s.ikinciYazi, { color: colors.text }]}>Aboneliği yönet</Text>
            </Pressable>
          ) : null
        ) : (
          <>
            <Pressable
              onPress={al}
              disabled={islem || yukleniyor || !paket}
              style={[s.dugme, { backgroundColor: colors.primary, opacity: islem || yukleniyor || !paket ? 0.6 : 1 }]}
              accessibilityRole="button"
              accessibilityLabel={`Premium'a geç, yıllık ${fiyat}`}
            >
              {islem ? <ActivityIndicator color={colors.onPrimary} /> : <Text style={[s.dugmeYazi, { color: colors.onPrimary }]}>Premium'a geç · {fiyat} / yıl</Text>}
            </Pressable>
            {!yukleniyor && !paket ? (
              <Text style={s.uyari}>{Platform.OS === 'web' ? 'Premium telefondaki uygulamadan alınır.' : `Şu an ${magaza}'a ulaşılamıyor. İnternet bağlantını kontrol edip yeniden dene.`}</Text>
            ) : null}
            <Text style={s.kosul}>
              Yıllık abonelik, {fiyat}. Ödeme onaylanınca {magaza} hesabından alınır. Abonelik, dönem bitmeden en az 24 saat önce iptal edilmezse her yıl aynı ücretle kendiliğinden yenilenir.
              İptal ve yönetim: {magaza} hesap ayarları → Abonelikler.
            </Text>
            <Pressable onPress={yukle} disabled={islem} style={[s.ikinciDugme, { borderColor: colors.border }]} accessibilityRole="button">
              <Text style={[s.ikinciYazi, { color: colors.text }]}>Satın almaları geri yükle</Text>
            </Pressable>
          </>
        )}

        <View style={s.baglantilar}>
          <Pressable onPress={() => sayfaAc(KULLANIM_URL)} hitSlop={8} accessibilityRole="link">
            <Text style={[s.baglanti, { color: colors.textMuted }]}>Kullanım koşulları</Text>
          </Pressable>
          <Text style={{ color: colors.textFaint }}>·</Text>
          <Pressable onPress={() => sayfaAc(GIZLILIK_URL)} hitSlop={8} accessibilityRole="link">
            <Text style={[s.baglanti, { color: colors.textMuted }]}>Gizlilik politikası</Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
    kart: { backgroundColor: c.card, borderRadius: radius.lg, borderWidth: 2, padding: spacing.lg, alignItems: 'center' },
    rozet: { fontSize: 34 },
    baslik: { color: c.text, fontSize: 20, fontWeight: '800', marginTop: spacing.sm, textAlign: 'center' },
    aciklama: { color: c.textMuted, fontSize: 14, lineHeight: 20, marginTop: spacing.sm, textAlign: 'center' },
    bolum: { color: c.textMuted, fontSize: 12, fontWeight: '800', letterSpacing: 0.5, marginTop: spacing.xl, marginBottom: spacing.sm },
    satir: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, borderWidth: 1, borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.sm },
    ikon: { fontSize: 22, width: 30, textAlign: 'center' },
    ad: { color: c.text, fontSize: 15, fontWeight: '800' },
    acik: { color: c.textMuted, fontSize: 13, marginTop: 2 },
    dugme: { marginTop: spacing.lg, borderRadius: radius.md, paddingVertical: 16, alignItems: 'center', minHeight: 54, justifyContent: 'center' },
    dugmeYazi: { fontSize: 16, fontWeight: '800' },
    uyari: { color: c.danger, fontSize: 13, textAlign: 'center', marginTop: spacing.sm },
    kosul: { color: c.textMuted, fontSize: 12, lineHeight: 18, marginTop: spacing.md, textAlign: 'center' },
    ikinciDugme: { marginTop: spacing.md, borderRadius: radius.md, borderWidth: 1.5, paddingVertical: 13, alignItems: 'center' },
    ikinciYazi: { fontSize: 14.5, fontWeight: '800' },
    baglantilar: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: spacing.sm, marginTop: spacing.lg },
    baglanti: { fontSize: 13, textDecorationLine: 'underline' },
  });
