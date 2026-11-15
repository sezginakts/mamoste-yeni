// Evrak önizleme (tam ekran): doldurulmuş belge, indirmeden önce olduğu gibi görünür (Okul bilgileri, sınıf, tarih
// yazılmış). Sayfalar alt alta, aşağı kaydırılır; açılışta ekrana sığar, iki parmakla büyütülüp küçültülür (düğme yok).
// HTML evrak/onizleme.js'ten (docx → HTML); telefonda WebView, web'de iframe.
// ✏️ Düzenle: belgedeki yazılara dokunup klavyeyle değiştirme (tarih, sınıf, toplantı yeri, boş kalan "……" yerler).
// Her değişiklik sayfadan bildirilir ({tip:'duzenle', i, t}); ⬇ İndir aynı dosyayı bu değişikliklerle kaydeder
// (onizleme.docxDuzenle: yalnız o yazı parçası değişir, Word'deki düzen bozulmaz). Değişiklikler yalnız bu önizlemede
// geçerlidir; kapatınca kaybolur (kapatırken sorulur).
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Modal, View, Text, Pressable, ActivityIndicator, Platform, StyleSheet, KeyboardAvoidingView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { spacing, font, radius } from '../theme';
import { useTheme } from '../context/ThemeContext';
import { docxHtml, docxDuzenle } from './evrak/onizleme';
import { confirmAction } from './ui';

let WebView = null;
if (Platform.OS !== 'web') WebView = require('react-native-webview').WebView;

// onizleme: { name, bytes } | null · busy: hazırlanıyor · onDownload(bytes): düzenlenmiş dosyayı kaydet
export default function EvrakOnizleme({ onizleme, busy, onClose, onDownload, indiriliyor }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [duzenle, setDuzenle] = useState(false);
  const [degisenSayi, setDegisenSayi] = useState(0);
  const degisiklik = useRef({}); // { [w:t sırası]: yeni metin }
  const web = useRef(null);
  const cerceve = useRef(null);

  const sonuc = useMemo(() => {
    if (!onizleme) return null;
    try {
      return { html: docxHtml(onizleme.bytes, onizleme.name) };
    } catch (e) {
      return { hata: (e && e.message) || 'Önizleme hazırlanamadı.' };
    }
  }, [onizleme]);
  const ad = onizleme ? onizleme.name.replace(/\.docx$/i, '') : '';

  // Yeni belge açılınca düzenleme sıfırlanır.
  useEffect(() => {
    degisiklik.current = {};
    setDegisenSayi(0);
    setDuzenle(false);
  }, [onizleme]);

  const mesaj = (v) => {
    if (!v || v.tip !== 'duzenle') return;
    degisiklik.current = { ...degisiklik.current, [v.i]: v.t };
    setDegisenSayi(Object.keys(degisiklik.current).length);
  };
  // Web: iframe'den gelen mesaj
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return undefined;
    const al = (e) => {
      if (e.data && e.data.kaynak === 'evrak-onizleme' && cerceve.current && e.source === cerceve.current.contentWindow) mesaj(e.data.veri);
    };
    window.addEventListener('message', al);
    return () => window.removeEventListener('message', al);
  }, []);

  const modGonder = (acik) => {
    if (Platform.OS === 'web') {
      const w = cerceve.current && cerceve.current.contentWindow;
      if (w && w.duzenleModu) w.duzenleModu(acik);
    } else if (web.current) {
      web.current.injectJavaScript(`window.duzenleModu && window.duzenleModu(${acik ? 'true' : 'false'}); true;`);
    }
  };
  const duzenleDegis = () => {
    const acik = !duzenle;
    setDuzenle(acik);
    modGonder(acik);
  };

  const kapat = () => {
    if (!degisenSayi) return onClose();
    return confirmAction({
      title: 'Değişiklikler kaybolacak',
      message: `Önizlemede ${degisenSayi} yeri değiştirdin. İndirmeden kapatırsan bu değişiklikler kaybolur.`,
      ok: 'Kapat',
      destructive: true,
      onOk: onClose,
    });
  };
  const indir = () => {
    if (!onizleme || !onDownload) return;
    let bytes = onizleme.bytes;
    try {
      bytes = docxDuzenle(onizleme.bytes, degisiklik.current);
    } catch (e) {
      // düzenleme yazılamazsa (beklenmez) doldurulmuş hâli indirilir
    }
    onDownload(bytes);
  };

  return (
    <Modal visible={!!onizleme || !!busy} animationType="slide" onRequestClose={kapat}>
      <View style={{ flex: 1, backgroundColor: '#E5E7EB', paddingTop: insets.top }}>
        <View style={[st.bar, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Pressable onPress={kapat} hitSlop={10} accessibilityRole="button" accessibilityLabel="Önizlemeyi kapat" style={[st.kapat, { backgroundColor: colors.cardSoft || colors.bg }]}>
            <Text style={{ color: colors.text, fontWeight: '900', fontSize: 16 }}>✕</Text>
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.textMuted, fontSize: font.tiny, fontWeight: '900', letterSpacing: 1 }}>
              {duzenle ? 'DÜZENLENİYOR' : 'ÖNİZLEME'}
              {degisenSayi ? ` · ${degisenSayi} değişiklik` : ''}
            </Text>
            <Text style={{ color: colors.text, fontWeight: '800', fontSize: font.small }} numberOfLines={1}>
              {ad || 'Hazırlanıyor…'}
            </Text>
          </View>
          {sonuc && sonuc.html ? (
            <Pressable
              onPress={duzenleDegis}
              accessibilityRole="button"
              accessibilityLabel={duzenle ? 'Düzenlemeyi bitir' : 'Evrakı düzenle'}
              style={({ pressed }) => [st.duz, { borderColor: colors.accent, backgroundColor: duzenle ? colors.accent + '1A' : 'transparent' }, pressed && { opacity: 0.7 }]}
            >
              <Text style={{ color: colors.accent, fontWeight: '900' }}>{duzenle ? '✓ Bitti' : '✏️ Düzenle'}</Text>
            </Pressable>
          ) : null}
          {onizleme && onDownload ? (
            <Pressable onPress={indir} disabled={indiriliyor} accessibilityRole="button" accessibilityLabel={`${ad} indir`} style={({ pressed }) => [st.indir, { backgroundColor: colors.accent }, (pressed || indiriliyor) && { opacity: 0.7 }]}>
              {indiriliyor ? <ActivityIndicator color={colors.onAccent} size="small" /> : <Text style={{ color: colors.onAccent, fontWeight: '900' }}>⬇ İndir</Text>}
            </Pressable>
          ) : null}
        </View>
        {duzenle ? (
          <View style={[st.ipucu, { backgroundColor: colors.accent + '14', borderColor: colors.border }]}>
            <Text style={{ color: colors.text, fontSize: font.small }}>
              Değiştirmek istediğin yazıya dokun, klavyeyle yaz. <Text style={{ backgroundColor: '#FEF3C7' }}> Sarı </Text> yerler boş kalanlar. Bitince ⬇ İndir.
            </Text>
          </View>
        ) : null}
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'web' ? undefined : 'padding'}>
          {!sonuc ? (
            <View style={st.orta}>
              <ActivityIndicator color={colors.accent} size="large" />
              <Text style={{ color: colors.textMuted, marginTop: spacing.sm }}>Evrak hazırlanıyor…</Text>
            </View>
          ) : sonuc.hata ? (
            <View style={st.orta}>
              <Text style={{ color: colors.danger, textAlign: 'center', paddingHorizontal: spacing.lg }}>{sonuc.hata}</Text>
              <Text style={{ color: colors.textMuted, textAlign: 'center', marginTop: spacing.sm, paddingHorizontal: spacing.lg }}>Evrakı indirip Word’de açabilirsin.</Text>
            </View>
          ) : Platform.OS === 'web' ? (
            <iframe ref={cerceve} title="Evrak önizleme" srcDoc={sonuc.html} style={{ flex: 1, width: '100%', height: '100%', border: 0, backgroundColor: '#E5E7EB' }} />
          ) : (
            <WebView
              ref={web}
              originWhitelist={['*']}
              source={{ html: sonuc.html }}
              javaScriptEnabled
              scalesPageToFit
              setBuiltInZoomControls
              setDisplayZoomControls={false}
              keyboardDisplayRequiresUserAction={false}
              hideKeyboardAccessoryView={false}
              bounces={false}
              onMessage={(e) => {
                try {
                  mesaj(JSON.parse(e.nativeEvent.data));
                } catch (x) {}
              }}
              style={{ flex: 1, backgroundColor: '#E5E7EB' }}
            />
          )}
        </KeyboardAvoidingView>
        <View style={{ height: insets.bottom, backgroundColor: '#E5E7EB' }} />
      </View>
    </Modal>
  );
}

const st = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderBottomWidth: 1 },
  kapat: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  duz: { borderRadius: radius.pill, borderWidth: 1.5, paddingHorizontal: 12, paddingVertical: 8 },
  indir: { borderRadius: radius.pill, paddingHorizontal: 14, paddingVertical: 9, minWidth: 92, alignItems: 'center' },
  ipucu: { paddingHorizontal: spacing.md, paddingVertical: 8, borderBottomWidth: 1 },
  orta: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
