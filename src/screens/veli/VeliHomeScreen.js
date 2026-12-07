// Veli ana ekranı (2026-12-07, kullanıcı kararı): ödev ayrıntısı YOK. Üstte öğretmen mesajları: sayfa açılınca
// hepsi "görüldü" olur (öğretmende tek tik); veli her mesaja TEK yanıt verir: "👍 Okudum, teşekkürler" ya da yazı (çift tik),
// altta her dersin genel durumu (ödev yapma, geç / eksik, soru başarısı, öğretmenin artıları; eksiler yok).
import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, RefreshControl, ActivityIndicator, TextInput } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { spacing, font, radius } from '../../theme';
import { useTheme } from '../../context/ThemeContext';
import { useRole } from '../../context/RoleContext';
import { branchOf } from '../../data/branches';
import { Header, Card, SmallButton, confirmAction } from '../../teacher/ui';
import {
  veliYukle, veliEkrani, veliSonEkran, mesajGoruldu, geriBildirim, veliBaglantisiniKaldir, veliBildirimKaydet, dersOzeti,
} from '../../veli/veliDepo';

const OKUDUM = 'Okudum, teşekkürler';

const tarih = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  const gun = d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' });
  const saat = d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  return `${gun} · ${saat}`;
};

export default function VeliHomeScreen({ navigation }) {
  const { colors } = useTheme();
  const { velidenCik } = useRole();
  const [veli, setVeli] = useState(null);
  const [ekran, setEkran] = useState(null);
  const [yukleniyor, setYukleniyor] = useState(false);
  const [hata, setHata] = useState(null);

  const yenile = useCallback(async () => {
    const v = await veliYukle();
    setVeli(v);
    if (!v) return;
    setYukleniyor(true);
    try {
      const e = await veliEkrani(v.token);
      setEkran(e);
      setHata(null);
      // Veli sayfayı açtı: görülmemiş mesajlar öğretmende "görüldü" (tek tik) olur.
      e.mesajlar.filter((m) => !m.seen_at).forEach((m) => mesajGoruldu(v.token, m.id).catch(() => {}));
    } catch (e) {
      if (/veli olarak bağlı değil/.test(e.message)) {
        // Çocuk bağlantıyı kaldırdı ya da veri silindi: bu telefon artık veli değil.
        setHata('Bu telefonun veli bağlantısı kaldırılmış. Çocuğundan yeni veli kodu isteyebilirsin.');
      } else {
        setHata(/fetch|network/i.test(e.message) ? 'İnternet yok; son görülen bilgiler gösteriliyor.' : e.message);
      }
      const son = await veliSonEkran();
      if (son) setEkran((x) => x || son);
    } finally {
      setYukleniyor(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      yenile();
    }, [yenile])
  );
  useEffect(() => {
    veliYukle().then((v) => v && veliBildirimKaydet(v.token).catch(() => {}));
  }, []);

  const kaldir = () =>
    confirmAction({
      title: 'Veli bağlantısı kaldırılsın mı?',
      message: 'Bu telefonda çocuğunun durumu ve öğretmen mesajları artık görünmez. Yeniden bağlanmak için çocuğundan yeni kod istersin.',
      ok: 'Kaldır',
      destructive: true,
      onOk: async () => {
        await veliBaglantisiniKaldir();
        velidenCik();
      },
    });

  const mesajlar = (ekran && ekran.mesajlar) || [];
  const dersler = (ekran && ekran.dersler) || [];
  const yeni = mesajlar.filter((m) => !m.seen_at).length;
  const cocukSayisi = new Set(dersler.map((d) => `${d.number}`)).size;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Header title="Veli" subtitle={yeni ? `${yeni} yeni mesaj` : 'Çocuğunun genel durumu'} />
      <ScrollView
        contentContainerStyle={{ padding: spacing.md, paddingBottom: spacing.xxl }}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={yukleniyor && !!ekran} onRefresh={yenile} />}
      >
        {hata ? (
          <Card style={{ borderColor: colors.danger, borderWidth: 1 }}>
            <Text style={{ color: colors.danger }}>{hata}</Text>
          </Card>
        ) : null}
        {!ekran && yukleniyor ? <ActivityIndicator style={{ marginTop: spacing.xl }} color={colors.primary} /> : null}

        {ekran ? (
          <>
            <Text style={[s.grup, { color: colors.textMuted }]}>ÖĞRETMEN MESAJLARI</Text>
            {mesajlar.length ? (
              mesajlar.map((m) => <Mesaj key={m.id} m={m} veli={veli} yeni={!m.seen_at} />)
            ) : (
              <Text style={{ color: colors.textFaint, marginBottom: spacing.sm }}>Henüz mesaj yok. Öğretmen yazınca burada ve bildirim olarak görünür.</Text>
            )}

            <Text style={[s.grup, { color: colors.textMuted }]}>DERSLER</Text>
            {dersler.length ? (
              dersler.map((d) => <Ders key={d.student_id} d={d} cokCocuk={cocukSayisi > 1} />)
            ) : (
              <Text style={{ color: colors.textFaint }}>Bağlı ders yok.</Text>
            )}
          </>
        ) : null}

        <View style={[s.alt, { borderColor: colors.border }]}>
          <SmallButton title="＋ Başka çocuk ekle" onPress={() => navigation.navigate('VeliBagla', { ekle: true })} />
          <SmallButton title="Bağlantıyı kaldır" color={colors.danger} onPress={kaldir} />
        </View>
        <Text style={{ color: colors.textFaint, fontSize: font.tiny, textAlign: 'center', marginTop: spacing.sm }}>
          Ödev ayrıntıları yalnız çocuğunun uygulamasında görünür. Öğretmene kendin mesaj başlatamazsın; öğretmenin mesajını yanıtlayabilirsin.
        </Text>
      </ScrollView>
    </View>
  );
}

// Mesaj kartı: metin hep açık (sayfa açılınca görüldü sayılır). Veli öğretmenin mesajına TEK yanıt verir:
// "👍 Okudum, teşekkürler" ya da kısa bir yazı. Kendiliğinden mesaj başlatamaz (2026-12-07, kullanıcı kararı).
function Mesaj({ m, veli, yeni }) {
  const { colors } = useTheme();
  const [yazi, setYazi] = useState('');
  const [gonderiliyor, setGonderiliyor] = useState(false);
  const [hata, setHata] = useState(null);
  const [yanit, setYanit] = useState(m.reply || null);
  const b = branchOf(m.branch);

  const gonder = async (metin) => {
    const t = (metin || '').trim();
    if (!veli || !t || yanit) return;
    setGonderiliyor(true);
    setHata(null);
    try {
      await geriBildirim(veli.token, m.id, t);
      setYanit(t);
    } catch (e) {
      setHata(e.message);
    } finally {
      setGonderiliyor(false);
    }
  };

  return (
    <Card style={{ marginBottom: spacing.sm, borderLeftWidth: 4, borderLeftColor: yeni ? colors.accent : colors.border }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        {yeni ? <View style={[s.nokta, { backgroundColor: colors.accent }]} /> : null}
        <Text style={{ color: colors.text, fontWeight: '900', flex: 1 }} numberOfLines={1}>
          {m.teacher_name || 'Öğretmen'} · {b ? b.name : m.branch}
        </Text>
        <Text style={{ color: colors.textFaint, fontSize: font.tiny }}>{tarih(m.created_at)}</Text>
      </View>
      <Text style={{ color: colors.textMuted, fontSize: font.tiny, marginTop: 1 }}>{m.class_name}</Text>
      <Text style={{ color: colors.text, marginTop: spacing.sm, lineHeight: 22 }} selectable>{m.body}</Text>

      {yanit ? (
        <View style={[s.yanit, { backgroundColor: colors.cardSoft }]}>
          <Text style={{ color: colors.text }}>{yanit === OKUDUM ? `👍 ${OKUDUM}` : yanit}</Text>
          <Text style={{ color: colors.success, fontSize: font.tiny, fontWeight: '800', marginTop: 2 }}>✓✓ Öğretmenine iletildi</Text>
        </View>
      ) : (
        <View style={{ marginTop: spacing.sm }}>
          <TextInput
            value={yazi}
            onChangeText={(v) => setYazi(v.slice(0, 300))}
            placeholder="Yanıt yaz…"
            placeholderTextColor={colors.textFaint}
            multiline
            style={[s.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.bgDolu || colors.bg }]}
          />
          <View style={{ flexDirection: 'row', justifyContent: 'flex-end', flexWrap: 'wrap', gap: 6, marginTop: spacing.sm }}>
            {yazi.trim() ? (
              <SmallButton title={gonderiliyor ? '…' : 'Gönder'} filled disabled={gonderiliyor} onPress={() => gonder(yazi)} />
            ) : (
              <SmallButton title={gonderiliyor ? '…' : `👍 ${OKUDUM}`} filled disabled={gonderiliyor} onPress={() => gonder(OKUDUM)} />
            )}
          </View>
          {hata ? <Text style={{ color: colors.danger, marginTop: 4 }}>{hata}</Text> : null}
        </View>
      )}
    </Card>
  );
}

const DURUM = {
  iyi: { yazi: 'İyi gidiyor', renk: '#16A34A' },
  orta: { yazi: 'Takip edilmeli', renk: '#D97706' },
  dikkat: { yazi: 'Dikkat', renk: '#DC2626' },
  yok: { yazi: 'Henüz ödev yok', renk: null },
};

function Ders({ d, cokCocuk }) {
  const { colors } = useTheme();
  const b = branchOf(d.branch);
  const o = dersOzeti(d);
  const du = DURUM[o.durum];
  const kutu = (deger, etiket, renk) => (
    <View style={[s.kutu, { backgroundColor: colors.cardSoft }]}>
      <Text style={{ color: renk || colors.text, fontWeight: '900', fontSize: font.body }}>{deger}</Text>
      <Text style={{ color: colors.textMuted, fontSize: font.tiny, textAlign: 'center' }}>{etiket}</Text>
    </View>
  );
  return (
    <Card style={{ marginBottom: spacing.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.text, fontWeight: '900', fontSize: font.h3 }} numberOfLines={1}>{b ? b.name : d.branch}</Text>
          <Text style={{ color: colors.textMuted, fontSize: font.small }} numberOfLines={1}>
            {d.class_name}{cokCocuk ? ` · No ${d.number}` : ''}{d.teacher_name ? ` · ${d.teacher_name}` : ''}
          </Text>
        </View>
        <View style={[s.durum, { borderColor: du.renk || colors.border }]}>
          <Text style={{ color: du.renk || colors.textMuted, fontWeight: '800', fontSize: font.tiny }}>{du.yazi}</Text>
        </View>
      </View>
      <View style={s.kutular}>
        {kutu(o.vadesi ? `${o.yapilan}/${o.vadesi}` : '—', 'ödev yaptı')}
        {kutu(d.gec || 0, 'geç teslim', d.gec ? '#D97706' : null)}
        {kutu(d.eksik || 0, 'eksik', d.eksik ? '#DC2626' : null)}
        {kutu(d.bekleyen || 0, 'süresi var')}
      </View>
      <View style={[s.kutular, { marginTop: 6 }]}>
        {kutu(o.basari != null ? `%${o.basari}` : '—', 'soru başarısı')}
        {kutu(d.arti ? `+${d.arti}` : '0', `öğretmenden artı${d.arti_hafta ? ` (bu hafta +${d.arti_hafta})` : ''}`, d.arti ? '#16A34A' : null)}
      </View>
    </Card>
  );
}

const s = StyleSheet.create({
  grup: { fontSize: font.tiny, fontWeight: '900', letterSpacing: 1, marginTop: spacing.md, marginBottom: 6 },
  nokta: { width: 8, height: 8, borderRadius: 4 },
  yanit: { borderRadius: radius.md, padding: spacing.sm, marginTop: spacing.sm },
  input: { borderWidth: 1, borderRadius: radius.md, padding: spacing.sm, minHeight: 52, textAlignVertical: 'top' },
  durum: { borderWidth: 1.5, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  kutular: { flexDirection: 'row', gap: 6, marginTop: spacing.sm },
  kutu: { flex: 1, borderRadius: radius.md, paddingVertical: 8, paddingHorizontal: 4, alignItems: 'center' },
  alt: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.lg, paddingTop: spacing.md, borderTopWidth: StyleSheet.hairlineWidth },
});
