// Öğrenci penceresi → ✉️ Veli sekmesi (2026-12-07, kullanıcı kararı): öğretmen öğrencinin velisine mesaj gönderir
// (toplantı daveti, sorun bildirimi…). Veli mesaj başlatamaz; her mesaja tek yanıt verir ('Okudum, teşekkürler' ya da yazı).
// Her mesajın altında her veli telefonunun durumu: gönderildi → ✓ görüldü (veli sayfayı açtı) → ✓✓ okundu. Sunucu: parent_messages / parent_receipts / parent_links (RLS: kendi sınıfı).
import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet, ActivityIndicator } from 'react-native';
import { spacing, font, radius } from '../theme';
import { useTheme } from '../context/ThemeContext';
import { supabase } from '../lib/supabase';
import { Chip, SmallButton } from './ui';

const SABLONLAR = [
  ['Toplantı', 'Sayın veli, sizinle görüşmek istiyorum. Uygun olduğunuz bir gün okula gelebilir misiniz?'],
  ['Veli toplantısı', 'Sayın veli, veli toplantımız … günü saat … da sınıfımızda yapılacaktır. Katılımınızı rica ederim.'],
  ['Ödev', 'Sayın veli, çocuğunuz son zamanlarda ödevlerini aksatıyor. Evde takip etmenizi rica ederim.'],
  ['Teşekkür', 'Sayın veli, çocuğunuzun derslerdeki çabası ve ilgisi için teşekkür ederim.'],
];

const zaman = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  return `${d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })} ${d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}`;
};

async function durumGetir(studentRid) {
  const [l, m] = await Promise.all([
    supabase.from('parent_links').select('parent_id, created_at').eq('student_id', studentRid),
    supabase.from('parent_messages').select('id, body, created_at').eq('student_id', studentRid).order('created_at', { ascending: false }).limit(20),
  ]);
  if (l.error) throw new Error(l.error.message);
  if (m.error) throw new Error(m.error.message);
  const ids = (m.data || []).map((x) => x.id);
  let r = { data: [] };
  if (ids.length) {
    r = await supabase.from('parent_receipts').select('message_id, parent_id, delivered_at, seen_at, reply, reply_at').in('message_id', ids);
    if (r.error) throw new Error(r.error.message);
  }
  const veliler = [...new Set((l.data || []).map((x) => x.parent_id))];
  const mesajlar = (m.data || []).map((x) => ({ ...x, durum: (r.data || []).filter((y) => y.message_id === x.id) }));
  return { veliler, mesajlar };
}

export default function VeliSekmesi({ cls, s, cloudOn }) {
  const { colors } = useTheme();
  const [veri, setVeri] = useState(null);
  const [hata, setHata] = useState(null);
  const [metin, setMetin] = useState('');
  const [gonderiliyor, setGonderiliyor] = useState(false);
  const [silinecek, setSilinecek] = useState(null);
  const hazir = cloudOn && supabase && cls && cls.rid && s && s.rid;

  const yukle = useCallback(async () => {
    if (!hazir) return;
    try {
      setVeri(await durumGetir(s.rid));
      setHata(null);
    } catch (e) {
      setHata(/parent_|relation|schema cache/i.test(e.message) ? 'Veli mesajları sunucuda henüz açık değil.' : e.message);
    }
  }, [hazir, s && s.rid]);
  useEffect(() => {
    yukle();
  }, [yukle]);

  if (!cloudOn) return <Text style={{ color: colors.textMuted }}>📴 Veliye mesaj için giriş yapmış olmalısın.</Text>;
  if (!hazir) return <Text style={{ color: colors.textMuted }}>Sınıf henüz sunucuyla eşitlenmedi; biraz sonra yeniden aç.</Text>;

  const gonder = async () => {
    const body = metin.trim();
    if (!body) return;
    setGonderiliyor(true);
    try {
      const { error } = await supabase.from('parent_messages').insert({ class_id: cls.rid, student_id: s.rid, body: body.slice(0, 600) });
      if (error) throw new Error(error.message);
      setMetin('');
      await yukle();
    } catch (e) {
      setHata(e.message);
    } finally {
      setGonderiliyor(false);
    }
  };
  const sil = async (id) => {
    const { error } = await supabase.from('parent_messages').delete().eq('id', id);
    if (error) setHata(error.message);
    setSilinecek(null);
    yukle();
  };

  if (!veri && !hata) return <ActivityIndicator color={colors.primary} style={{ marginVertical: spacing.lg }} />;
  const veliSayisi = veri ? veri.veliler.length : 0;

  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Text style={{ color: veliSayisi ? colors.success : colors.textMuted, fontWeight: '800', flex: 1 }}>
          {veliSayisi ? `👪 ${veliSayisi} veli telefonu bağlı` : '◌ Bağlı veli yok'}
        </Text>
        <Pressable onPress={yukle} hitSlop={8} accessibilityLabel="Yenile">
          <Text style={{ color: colors.textMuted, fontWeight: '800' }}>↻</Text>
        </Pressable>
      </View>
      {!veliSayisi ? (
        <Text style={{ color: colors.textMuted, fontSize: font.small, marginTop: 2, lineHeight: 19 }}>
          Öğrenci kendi uygulamasında Profil → Velime bağla'dan kod alır; veli o kodla bağlanır. Veli bağlanınca mesajlar ona gider.
        </Text>
      ) : null}
      {hata ? <Text style={{ color: colors.danger, marginTop: spacing.xs }}>{hata}</Text> : null}

      <Text style={[st.grup, { color: colors.textMuted }]}>VELİYE MESAJ</Text>
      <View style={st.cipler}>
        {SABLONLAR.map(([ad, yazi]) => (
          <Chip key={ad} small label={ad} active={metin === yazi} onPress={() => setMetin(yazi)} />
        ))}
      </View>
      <TextInput
        value={metin}
        onChangeText={(v) => setMetin(v.slice(0, 600))}
        placeholder="Velinin göreceği mesaj…"
        placeholderTextColor={colors.textFaint}
        multiline
        style={[st.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.bgDolu || colors.bg }]}
      />
      <View style={[st.cipler, { justifyContent: 'flex-end', alignItems: 'center', marginTop: spacing.sm }]}>
        {!veliSayisi && metin.trim() ? <Text style={{ color: colors.textMuted, fontSize: font.tiny, flex: 1 }}>Veli bağlanınca görür.</Text> : null}
        <SmallButton title={gonderiliyor ? 'Gönderiliyor…' : '✉️ Gönder'} filled disabled={!metin.trim() || gonderiliyor} onPress={gonder} />
      </View>
      <Text style={{ color: colors.textFaint, fontSize: font.tiny, marginTop: 4 }}>Veli mesaj başlatamaz, mesajına bir yanıt verir. ✓ görüldü · ✓✓ okundu</Text>

      {veri && veri.mesajlar.length ? (
        <>
          <Text style={[st.grup, { color: colors.textMuted }]}>GÖNDERİLENLER</Text>
          {veri.mesajlar.map((m) => (
            <View key={m.id} style={[st.mesaj, { borderColor: colors.border }]}>
              <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 6 }}>
                <Text style={{ color: colors.text, flex: 1 }}>{m.body}</Text>
                {silinecek === m.id ? null : (
                  <Pressable onPress={() => setSilinecek(m.id)} hitSlop={8} accessibilityLabel="Mesajı sil">
                    <Text style={{ color: colors.textFaint }}>✕</Text>
                  </Pressable>
                )}
              </View>
              <Text style={{ color: colors.textFaint, fontSize: font.tiny, marginTop: 2 }}>{zaman(m.created_at)}</Text>
              <Durum m={m} veliSayisi={veliSayisi} />
              {silinecek === m.id ? (
                <View style={[st.cipler, { justifyContent: 'flex-end', marginTop: 6, alignItems: 'center' }]}>
                  <Text style={{ color: colors.text, fontSize: font.small, flex: 1 }}>Veliden de silinsin mi?</Text>
                  <SmallButton title="Vazgeç" onPress={() => setSilinecek(null)} />
                  <SmallButton title="Sil" filled color={colors.danger} onPress={() => sil(m.id)} />
                </View>
              ) : null}
            </View>
          ))}
        </>
      ) : null}
    </View>
  );
}

// Her veli telefonu için tek satır (2026-12-07, kullanıcı kararı):
//   Gönderildi (veli henüz açmadı) · ✓ Görüldü (veli sayfayı açtı) · ✓✓ Okundu (veli yanıt verdi).
//   Veli "Okudum, teşekkürler" dışında bir şey yazdıysa yanıtı altta görünür.
const OKUDUM = 'Okudum, teşekkürler';
function Durum({ m, veliSayisi }) {
  const { colors } = useTheme();
  if (!m.durum.length) {
    return (
      <Text style={{ color: colors.textMuted, fontSize: font.small, marginTop: 4 }}>
        Gönderildi{veliSayisi ? ' · veli henüz açmadı' : ' · bağlı veli yok'}
      </Text>
    );
  }
  return (
    <View style={{ marginTop: 4, gap: 2 }}>
      {m.durum.map((d, i) => {
        const okundu = !!d.reply;
        return (
          <View key={d.parent_id}>
            <Text style={{ color: okundu ? '#2563EB' : colors.textMuted, fontSize: font.small, fontWeight: '800' }}>
              {m.durum.length > 1 ? `Veli ${i + 1}: ` : ''}
              {okundu ? `✓✓ Okundu · ${zaman(d.reply_at)}` : `✓ Görüldü · ${zaman(d.seen_at || d.delivered_at)}`}
            </Text>
            {okundu && d.reply !== OKUDUM ? (
              <View style={[st.yanit, { backgroundColor: colors.cardSoft }]}>
                <Text style={{ color: colors.text }}>💬 {d.reply}</Text>
              </View>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

const st = StyleSheet.create({
  grup: { fontSize: font.tiny, fontWeight: '900', letterSpacing: 1, marginTop: spacing.md, marginBottom: 6 },
  cipler: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  input: { borderWidth: 1, borderRadius: radius.md, padding: spacing.sm, minHeight: 72, marginTop: spacing.sm, textAlignVertical: 'top' },
  mesaj: { paddingVertical: 8, borderTopWidth: StyleSheet.hairlineWidth },
  yanit: { borderRadius: radius.md, padding: 8, marginTop: 4 },
});
