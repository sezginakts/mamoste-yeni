// Sesli not düğmeleri (2026-12-06): not yazarken 🎙️ Kaydet / ■ Bitir, notta ▶ dinle. Saklama: teacher/sesliNot.js.
import React, { useEffect, useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import {
  useAudioRecorder,
  useAudioRecorderState,
  useAudioPlayer,
  useAudioPlayerStatus,
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
} from 'expo-audio';
import { notify } from './ui';
import { SES_EN_UZUN, sesAdresi, sureYaz } from './sesliNot';

const INK = '#1F2937';
const KIRMIZI = '#D9443A';

// Kayıt düğmesi. Kayıt bitince onKayit({ uri: geçici adres, sure: saniye }) çağrılır.
export function SesKaydedici({ onKayit, renk }) {
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const durum = useAudioRecorderState(recorder, 250);
  const [hazirlaniyor, setHazirlaniyor] = useState(false);
  const kayitta = !!durum.isRecording;
  const sn = (durum.durationMillis || 0) / 1000;

  const basla = async () => {
    if (hazirlaniyor || kayitta) return;
    setHazirlaniyor(true);
    try {
      const izin = await requestRecordingPermissionsAsync();
      if (!izin.granted) {
        notify('Mikrofon izni yok', 'Sesli not için mikrofon izni gerekiyor. Telefonun Ayarlar → Okul bölümünden mikrofonu açabilirsin.');
        return;
      }
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await recorder.prepareToRecordAsync();
      recorder.record();
    } catch (e) {
      notify('Kayıt başlamadı', 'Bu cihazda ses kaydı açılamadı.');
    } finally {
      setHazirlaniyor(false);
    }
  };

  const bitir = async () => {
    const sure = sn;
    try {
      await recorder.stop();
    } catch (e) {
      // durdurulamadıysa da elde olanı al
    }
    // iPhone kayıt modunda sesi kulaklıktan çalar: kayıttan sonra hoparlöre dön.
    setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true }).catch(() => {});
    if (recorder.uri && sure >= 0.5) onKayit({ uri: recorder.uri, sure: Math.round(sure) });
  };

  // 3 dakikada kendiliğinden durur.
  useEffect(() => {
    if (kayitta && sn >= SES_EN_UZUN) bitir();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kayitta, sn]);

  return (
    <Pressable
      onPress={kayitta ? bitir : basla}
      style={[st.kayit, { borderColor: kayitta ? KIRMIZI : renk || INK, backgroundColor: kayitta ? KIRMIZI : 'rgba(255,255,255,0.6)' }]}
      accessibilityRole="button"
      accessibilityLabel={kayitta ? 'Kaydı bitir' : 'Sesli not kaydet'}
    >
      <Text style={[st.kayitYazi, { color: kayitta ? '#fff' : INK }]}>
        {kayitta ? `■ Bitir · ${sureYaz(sn)}` : hazirlaniyor ? '…' : '🎙️ Sesli not'}
      </Text>
    </Pressable>
  );
}

// ▶ / ⏸ dinle. uri: notta saklanan adres (web'de 'depo:<id>') ya da kaydın geçici adresi.
export function SesCalar({ uri, sure, kucuk, onSil, style }) {
  const [adres, setAdres] = useState(null);
  useEffect(() => {
    let iptal = false;
    sesAdresi(uri).then((a) => !iptal && setAdres(a));
    return () => {
      iptal = true;
    };
  }, [uri]);
  const player = useAudioPlayer(adres ? { uri: adres } : null);
  const durum = useAudioPlayerStatus(player);
  const caliyor = !!durum.playing;
  const toplam = durum.duration > 0 ? durum.duration : sure || 0;

  const bas = async () => {
    if (!adres) return;
    if (caliyor) {
      player.pause();
      return;
    }
    await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true }).catch(() => {});
    if (durum.didJustFinish || (toplam && durum.currentTime >= toplam - 0.2)) await player.seekTo(0);
    player.play();
  };

  return (
    <View style={[st.calar, kucuk && st.calarKucuk, style]}>
      <Pressable onPress={bas} hitSlop={6} disabled={!adres} style={[st.oynat, kucuk && st.oynatKucuk, !adres && { opacity: 0.4 }]} accessibilityRole="button" accessibilityLabel={caliyor ? 'Durdur' : 'Sesli notu dinle'}>
        <Text style={{ color: '#fff', fontWeight: '900', fontSize: kucuk ? 11 : 14 }}>{caliyor ? '❚❚' : '▶'}</Text>
      </Pressable>
      <Text style={[st.sure, kucuk && { fontSize: 11 }]}>
        🎙️ {caliyor || durum.currentTime > 0 ? `${sureYaz(durum.currentTime)} / ` : ''}{sureYaz(toplam)}
      </Text>
      {onSil ? (
        <Pressable onPress={onSil} hitSlop={6} style={st.sil} accessibilityRole="button" accessibilityLabel="Kaydı sil">
          <Text style={{ color: INK, fontWeight: '900' }}>✕</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const st = StyleSheet.create({
  // Kayıt düğmesi kâğıdın sağında (2026-12-06 kullanıcı isteği).
  kayit: { alignSelf: 'flex-end', borderWidth: 1.5, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6, marginTop: 10 },
  kayitYazi: { fontWeight: '800', fontSize: 13 },
  calar: { flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start', backgroundColor: 'rgba(255,255,255,0.6)', borderRadius: 999, paddingVertical: 4, paddingLeft: 4, paddingRight: 10, marginTop: 8 },
  calarKucuk: { gap: 6, paddingVertical: 2, paddingLeft: 2, paddingRight: 8, marginTop: 6 },
  oynat: { width: 30, height: 30, borderRadius: 15, backgroundColor: INK, alignItems: 'center', justifyContent: 'center' },
  oynatKucuk: { width: 24, height: 24, borderRadius: 12 },
  sure: { color: INK, fontWeight: '800', fontSize: 13 },
  sil: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.7)', marginLeft: 2 },
});
