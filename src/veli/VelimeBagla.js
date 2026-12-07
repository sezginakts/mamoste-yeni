// Öğrenci profili → VELİM: veli kodu üret (10 dk, tek kullanımlık) ve bağlı velileri gör / kaldır.
// Veli kendi telefonunda Okul Öğrenci → ilk açılışta "Veliyim" → kodu yazar. Hesap / şifre yok (2026-12-07, kullanıcı kararı).
import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { spacing, font } from '../theme';
import { useTheme } from '../context/ThemeContext';
import { Card, SectionTitle, SmallButton } from '../teacher/ui';
import { veliKoduUret, bagliVeliler, veliyiKaldir, kodGoster } from './veliDepo';

const tarih = (iso) => (iso ? new Date(iso).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' }) : '');

export default function VelimeBagla({ token }) {
  const { colors } = useTheme();
  const [kod, setKod] = useState(null); // { kod, bitis }
  const [veliler, setVeliler] = useState([]);
  const [hata, setHata] = useState(null);
  const [busy, setBusy] = useState(false);
  const [kalan, setKalan] = useState(0);
  const [silinecek, setSilinecek] = useState(null);

  const yukle = () => bagliVeliler(token).then(setVeliler).catch(() => {});
  useEffect(() => {
    if (token) yukle();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  // Kodun kalan süresi; süre dolunca kod kaybolur ve bağlı veliler yenilenir (veli bu arada bağlanmış olabilir).
  useEffect(() => {
    if (!kod) return undefined;
    const tik = () => {
      const k = Math.max(0, Math.round((kod.bitis - Date.now()) / 1000));
      setKalan(k);
      if (!k) setKod(null);
    };
    tik();
    const i = setInterval(tik, 1000);
    const y = setInterval(yukle, 8000);
    return () => (clearInterval(i), clearInterval(y));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kod]);

  const uret = async () => {
    setHata(null);
    setBusy(true);
    try {
      const k = await veliKoduUret(token);
      setKod({ kod: k, bitis: Date.now() + 10 * 60 * 1000 });
    } catch (e) {
      setHata(/fetch|network/i.test(e.message) ? 'İnternet bağlantısı yok gibi görünüyor.' : e.message);
    } finally {
      setBusy(false);
    }
  };

  const kaldir = async (id) => {
    try {
      await veliyiKaldir(token, id);
      setSilinecek(null);
      yukle();
    } catch (e) {
      setHata(e.message);
    }
  };

  if (!token) return null;
  const dk = Math.floor(kalan / 60);
  const sn = String(kalan % 60).padStart(2, '0');

  return (
    <>
      <SectionTitle>VELİM</SectionTitle>
      <Card>
        <Text style={{ color: colors.text, lineHeight: 21 }}>
          Velin bu uygulamayı kendi telefonuna indirir, açılışta <Text style={{ fontWeight: '800' }}>Veliyim</Text>'i seçer ve kodu yazar. Velin ödevlerinin ayrıntısını görmez; derslerdeki genel durumunu ve öğretmenin ona yazdığı mesajları görür.
        </Text>
        {kod ? (
          <View style={[s.kodKutu, { borderColor: colors.accent }]}>
            <Text style={{ color: colors.accent, fontSize: 30, fontWeight: '900', letterSpacing: 4 }} selectable>{kodGoster(kod.kod)}</Text>
            <Text style={{ color: colors.textMuted, fontSize: font.small, marginTop: 2 }}>{dk}:{sn} geçerli · tek kullanımlık</Text>
          </View>
        ) : (
          <SmallButton title={busy ? '…' : '👪 Velime bağla — kod al'} filled disabled={busy} onPress={uret} style={{ alignSelf: 'flex-start', marginTop: spacing.sm }} />
        )}
        {hata ? <Text style={{ color: colors.danger, marginTop: spacing.sm }}>{hata}</Text> : null}

        {veliler.length ? (
          <View style={{ marginTop: spacing.md }}>
            <Text style={{ color: colors.textMuted, fontSize: font.tiny, fontWeight: '800', letterSpacing: 1 }}>BAĞLI VELİ TELEFONLARI · {veliler.length}</Text>
            {veliler.map((v, i) => (
              <View key={v.parent_id} style={[s.satir, { borderColor: colors.border }]}>
                <Text style={{ color: colors.text, flex: 1 }}>📱 Veli telefonu {i + 1} · {tarih(v.linked_at)}</Text>
                {silinecek === v.parent_id ? (
                  <>
                    <SmallButton title="Vazgeç" onPress={() => setSilinecek(null)} />
                    <SmallButton title="Kaldır" filled color={colors.danger} onPress={() => kaldir(v.parent_id)} />
                  </>
                ) : (
                  <SmallButton title="Kaldır" color={colors.danger} onPress={() => setSilinecek(v.parent_id)} />
                )}
              </View>
            ))}
          </View>
        ) : null}
      </Card>
    </>
  );
}

const s = StyleSheet.create({
  kodKutu: { alignItems: 'center', borderWidth: 2, borderStyle: 'dashed', borderRadius: 14, paddingVertical: spacing.md, marginTop: spacing.sm },
  satir: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 8, borderTopWidth: StyleSheet.hairlineWidth, marginTop: 4 },
});
