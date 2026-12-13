// WhatsApp gibi sohbet penceresi (tam ekran) — öğretmen topluluğunda hem GRUP (okul / ilçe / il zümresi, tüm branşlar)
// hem BİREBİR sohbet bunu kullanır (2026-12-13, kullanıcı isteği: "WhatsApp gibi yap").
//  * Üstte ← grup / kişi resmi, adı, altında üyeler (dokununca grup bilgisi / profil).
//  * Mesajlar eskiden yeniye: EN SON mesaj EN ALTTA, pencere en alttan açılır; gün ayırıcı (Bugün, Dün, Salı, 3 Aralık 2026),
//    "OKUNMAMIŞ MESAJLAR" çizgisi, yukarı kaydırınca ⌄ en alta in düğmesi (yeni mesaj sayısıyla).
//  * Baloncuk: benimki sağda açık vurgu renginde, başkasınınki solda kart renginde; ilk baloncukta kuyruk; grupta gönderenin adı
//    renkli (kişiye göre sabit renk) ve solunda küçük resmi — aynı kişinin art arda mesajlarında bir kez. Saat baloncuğun sağ altında.
//  * Mesaj menüsü: telefonda BASILI TUT, web'de baloncuğun üstüne gelince köşede çıkan ⌄. Yanıtla (sağa kaydırınca da), Kopyala,
//    Mesaj gönder: Ad (grupta), Düzenle (kendi mesajı, ilk 15 dk), Sil → "Herkesten sil / Benden sil", Bildir.
//  * Altta yuvarlak "Mesaj" kutusu + yuvarlak gönder düğmesi; yanıtlanan / düzenlenen mesaj kutunun üstünde. Web'de Enter gönderir,
//    Shift+Enter yeni satır. Yazamıyorsa (topluluğa katılmamış) kutunun yerine açıklama şeridi.
// Veri üst bileşenden: yukle() eskiden yeniye mesaj listesi döner (id, benim, metin, created_at, user_id, ad, avatar, foto (adres),
// alt, silindi, duzenlendi, okundu?, yanit_id, yanit_metin, yanit_ad). Açıkken 8 sn'de bir yenilenir.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, ScrollView, Pressable, TextInput, Image, Modal, StyleSheet, ActivityIndicator, KeyboardAvoidingView, Platform, Animated, PanResponder } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { font } from '../theme';
import { kopyala, notify, confirmAction } from './ui';
import OgretmenAvatar from '../components/OgretmenAvatar';
import SohbetDeseni from '../components/SohbetDeseni';
import * as Haptics from 'expo-haptics';
import GrupSimgesi, { grupSimgesiVar } from '../components/GrupSimgesi';

const MAX = 1000;
const DUZENLEME_DK = 15;
const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const GUNLER = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
const iki = (n) => String(n).padStart(2, '0');
const tarih = (ts) => new Date(ts);
const saatYaz = (ts) => {
  const d = tarih(ts);
  return `${iki(d.getHours())}:${iki(d.getMinutes())}`;
};
const gunBasi = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
const ayniGun = (a, b) => gunBasi(tarih(a)) === gunBasi(tarih(b));
// Gün ayırıcı: Bugün / Dün / bu hafta gün adı / tarih.
export function gunAdi(ts) {
  const d = tarih(ts);
  const fark = Math.round((gunBasi(new Date()) - gunBasi(d)) / 86400000);
  if (fark === 0) return 'Bugün';
  if (fark === 1) return 'Dün';
  if (fark > 1 && fark < 7) return GUNLER[d.getDay()];
  return `${d.getDate()} ${AYLAR[d.getMonth()]} ${d.getFullYear()}`;
}
// Sohbet listesindeki zaman: bugün saat, dün "Dün", bu hafta gün adı, daha eski tarih.
export function listeZamani(ts) {
  if (!ts) return '';
  const d = tarih(ts);
  const fark = Math.round((gunBasi(new Date()) - gunBasi(d)) / 86400000);
  if (fark === 0) return saatYaz(ts);
  if (fark === 1) return 'Dün';
  if (fark > 1 && fark < 7) return GUNLER[d.getDay()];
  return `${iki(d.getDate())}.${iki(d.getMonth() + 1)}.${d.getFullYear()}`;
}

// Grupta gönderen adının rengi: kişiye göre sabit (WhatsApp gibi).
const AD_RENKLERI = ['#1F7A8C', '#C0392B', '#8E44AD', '#D35400', '#2471A3', '#138D75', '#B9770E', '#6C3483', '#A93226', '#1E8449'];
const adRengi = (id) => {
  let h = 0;
  String(id || '').split('').forEach((c) => (h = (h * 31 + c.charCodeAt(0)) >>> 0));
  return AD_RENKLERI[h % AD_RENKLERI.length];
};
// Benim baloncuğum: vurgu renginin çok açığı (yazı koyu kalır).
const acik = (hex, oran = 0.82) => {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '').trim());
  if (!m) return '#DCF8C6';
  const n = parseInt(m[1], 16);
  const k = (v) => Math.round(v + (255 - v) * oran);
  return `rgb(${k((n >> 16) & 255)},${k((n >> 8) & 255)},${k(n & 255)})`;
};

// Profil resmi: fotoğraf varsa o (yalnız öğretmenler görür), yoksa çizilmiş avatar.
export function Yuz({ foto, avatar, size = 40, colors }) {
  if (foto) return <Image source={{ uri: foto }} style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: colors.cardSoft }} accessibilityIgnoresInvertColors />;
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: colors.cardSoft }}>
      <OgretmenAvatar value={avatar} size={size} />
    </View>
  );
}

// Grup resmi: renkli daire içinde simge.
export function GrupResmi({ tur, simge, renk, size = 48 }) {
  // Bilinen grup (okul / ilce / il / turkiye): sanatsal SVG resim; değilse renkli daire + emoji.
  if (grupSimgesiVar(tur)) return <GrupSimgesi tur={tur} size={size} />;
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: renk || '#5B8C85' }}>
      <Text style={{ fontSize: size * 0.48 }}>{simge}</Text>
    </View>
  );
}

// Sağa kaydırarak yanıtla (WhatsApp gibi): baloncuk parmağı birebir izler; ESIK'ten sonra lastik gibi zorlaşır.
// Eşik geçilince yanıt oku "pıt" diye büyür ve telefon hafifçe titrer; bırakınca baloncuk yaylanarak yerine döner ve
// yanıt kutusu açılır. Eşiğe varmadan bırakılırsa hiçbir şey olmaz. Dikey kaydırmaya karışmaz (yatay hareket baskın olmalı).
// Hareket işleyicisi BİR KEZ kurulur (her çizimde yeniden kurulunca sürükleme ortasında kopabiliyordu); güncel işlev ref'ten.
const ESIK = 64;
const AZAMI = 112;
const BASLA = 8; // bu kadar yatay hareketten sonra kaydırma başlar
const YEREL = Platform.OS !== 'web';
function KaydirSatir({ children, onYanitla, acik: etkin, colors, style }) {
  const x = useRef(new Animated.Value(0)).current;
  const pit = useRef(new Animated.Value(1)).current;
  const gecti = useRef(false);
  const son = useRef({ onYanitla, etkin });
  son.current = { onYanitla, etkin };
  const geriDon = () => Animated.spring(x, { toValue: 0, useNativeDriver: YEREL, speed: 18, bounciness: 5 }).start();
  const pan = useMemo(() => {
    const yatay = (_, g) => son.current.etkin && g.dx > BASLA && Math.abs(g.dx) > Math.abs(g.dy) * 2;
    return PanResponder.create({
      onMoveShouldSetPanResponder: yatay,
      onMoveShouldSetPanResponderCapture: yatay,
      onPanResponderGrant: () => {
        gecti.current = false;
        x.stopAnimation();
      },
      onPanResponderTerminationRequest: () => false,
      onShouldBlockNativeResponder: () => true,
      onPanResponderMove: (_, g) => {
        const d = Math.max(0, g.dx - BASLA);
        x.setValue(Math.min(d <= ESIK ? d : ESIK + (d - ESIK) * 0.3, AZAMI));
        if (!gecti.current && d >= ESIK) {
          gecti.current = true;
          pit.setValue(1.35);
          Animated.spring(pit, { toValue: 1, useNativeDriver: YEREL, speed: 30, bounciness: 12 }).start();
          if (YEREL) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        } else if (gecti.current && d < ESIK) gecti.current = false;
      },
      onPanResponderRelease: () => {
        const yanit = gecti.current;
        gecti.current = false;
        geriDon();
        if (yanit) son.current.onYanitla();
      },
      onPanResponderTerminate: () => {
        gecti.current = false;
        geriDon();
      },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Yanıt oku: çekildikçe belirir ve büyür; baloncuğun sol tarafında, yerinde durur.
  const gorunur = x.interpolate({ inputRange: [0, ESIK * 0.35, ESIK], outputRange: [0, 0.5, 1], extrapolate: 'clamp' });
  const boy = x.interpolate({ inputRange: [0, ESIK], outputRange: [0.4, 1], extrapolate: 'clamp' });
  return (
    <View {...pan.panHandlers} style={[style, Platform.OS === 'web' ? { userSelect: 'none' } : null]}>
      <Animated.View
        pointerEvents="none"
        style={[st.yanitOku, { backgroundColor: colors.card, opacity: gorunur, transform: [{ scale: Animated.multiply(boy, pit) }] }]}
      >
        <Text style={{ fontSize: 15, color: colors.textMuted, fontWeight: '900' }}>↩</Text>
      </Animated.View>
      <Animated.View style={{ transform: [{ translateX: x }] }}>{children}</Animated.View>
    </View>
  );
}

export default function SohbetPenceresi({
  colors,
  baslik, // { ad, alt, avatar, foto, simge, renk, onPress }
  grup = false,
  yukle,
  yazabilir = true,
  yazamazNotu = '',
  onYazamazBas,
  islev: islevProp = {}, // nesne ya da işlev: { yanit, duzenle, bendenSil, herkestenSil, bildir, ozel }
  bildirMetni = '',
  onGonder,
  onDuzenle,
  onSil,
  onBildir,
  onProfil,
  onOzel,
  sonGoruldu = null,
  onGoruldu,
  bosMetin = 'Henüz mesaj yok.',
  onKapat,
  children,
}) {
  const insets = useSafeAreaInsets();
  const [mesajlar, setMesajlar] = useState(null);
  const [metin, setMetin] = useState('');
  const [gonderiyor, setGonderiyor] = useState(false);
  const [hata, setHata] = useState('');
  const [yanit, setYanit] = useState(null);
  const [duzenle, setDuzenle] = useState(null);
  const [menu, setMenu] = useState(null);
  const [silSor, setSilSor] = useState(null);
  const [vurgu, setVurgu] = useState(null);
  const [ustte, setUstte] = useState(false); // en alttan uzaklaşıldı mı (⌄ düğmesi)
  const [yeniSay, setYeniSay] = useState(0);
  const [hover, setHover] = useState(null);
  // Web: fare baloncuktan çıkınca ok biraz sonra kaybolur (oka geçerken kaybolup tıklama boşa gitmesin).
  const hoverZaman = useRef(null);
  const hoverAc = (id) => {
    clearTimeout(hoverZaman.current);
    setHover(id);
  };
  const hoverKapat = (id) => {
    clearTimeout(hoverZaman.current);
    hoverZaman.current = setTimeout(() => setHover((h) => (h === id ? null : h)), 250);
  };
  const islev = typeof islevProp === 'function' ? islevProp() : islevProp;
  const kaydir = useRef(null);
  const kutu = useRef(null);
  const konum = useRef({});
  const altta = useRef(true);
  const ilkKaydirma = useRef(true);
  const okunmamisId = useRef(undefined); // ilk yüklemede bir kez belirlenir
  const sonSayi = useRef(0);
  const benimZemin = acik(colors.accent);

  const yenile = useCallback(async () => {
    try {
      const l = (await yukle()) || [];
      if (okunmamisId.current === undefined) {
        const s = sonGoruldu ? new Date(sonGoruldu).getTime() : null;
        const ilk = s == null ? null : l.find((m) => !m.benim && new Date(m.created_at).getTime() > s);
        okunmamisId.current = ilk ? ilk.id : null;
      }
      if (sonSayi.current && l.length > sonSayi.current && !altta.current) setYeniSay((n) => n + (l.length - sonSayi.current));
      sonSayi.current = l.length;
      setMesajlar(l);
      setHata('');
      if (l.length && onGoruldu) onGoruldu(l[l.length - 1].created_at);
    } catch (e) {
      setHata(e.message);
      setMesajlar((m) => m || []);
    }
  }, [yukle, sonGoruldu, onGoruldu]);
  useEffect(() => {
    yenile();
    const z = setInterval(yenile, 8000);
    return () => clearInterval(z);
    // yukle her çizimde yeni olabilir; yalnız açılışta kur
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const odakla = () => setTimeout(() => kutu.current && kutu.current.focus(), 50);
  const enAlta = (animated = true) => {
    if (kaydir.current) kaydir.current.scrollToEnd({ animated });
    altta.current = true;
    setUstte(false);
    setYeniSay(0);
  };
  const yanitla = useCallback(
    (m) => {
      if (m.silindi || !islev.yanit) return;
      setDuzenle(null);
      setYanit(m);
      odakla();
    },
    [islev.yanit]
  );
  const gonder = async () => {
    const m = metin.trim();
    if (!m || gonderiyor) return;
    setGonderiyor(true);
    try {
      if (duzenle) await onDuzenle(duzenle.id, m);
      else await onGonder(m, yanit && yanit.id);
      setMetin('');
      setYanit(null);
      setDuzenle(null);
      altta.current = true;
      await yenile();
      setTimeout(() => enAlta(true), 50);
    } catch (e) {
      notify(duzenle ? 'Düzenlenemedi' : 'Gönderilemedi', e.message);
    }
    setGonderiyor(false);
  };
  const islem = async (f) => {
    setMenu(null);
    setSilSor(null);
    try {
      await f();
      await yenile();
    } catch (e) {
      notify('Olmadı', e.message);
    }
  };
  const duzenlenir = (m) => islev.duzenle && m && m.benim && !m.silindi && Date.now() - new Date(m.created_at).getTime() < DUZENLEME_DK * 60000;
  const alintiyaGit = (id) => {
    const y = konum.current[id];
    if (y == null || !kaydir.current) return;
    kaydir.current.scrollTo({ y: Math.max(0, y - 80), animated: true });
    setVurgu(id);
    setTimeout(() => setVurgu(null), 1500);
  };
  const menuAc = (m) => {
    setHover(null);
    setMenu(m);
  };
  const bildir = (m) =>
    confirmAction({
      title: 'Mesajı bildir',
      message: bildirMetni,
      ok: 'Bildir',
      destructive: true,
      onOk: () => islem(() => onBildir(m)),
    });

  // ---- Baloncuk ----
  const balon = (m, ilk) => {
    const ben = m.benim;
    const zemin = ben ? benimZemin : colors.card;
    const zaman = `${m.duzenlendi && !m.silindi ? 'düzenlendi  ' : ''}${saatYaz(m.created_at)}${ben && !m.silindi && m.okundu != null ? (m.okundu ? ' ✓✓' : ' ✓') : ''}`;
    const solResim = grup && !ben;
    const secili = (menu && menu.id === m.id) || vurgu === m.id;
    return (
      <View
        key={m.id}
        onLayout={(e) => (konum.current[m.id] = e.nativeEvent.layout.y)}
        style={[st.satir, { justifyContent: ben ? 'flex-end' : 'flex-start', marginTop: ilk ? 8 : 2 }, secili ? { backgroundColor: 'rgba(0,0,0,0.07)' } : null]}
      >
        {solResim ? (
          ilk ? (
            <Pressable onPress={() => onProfil && onProfil(m.user_id)} accessibilityRole="button" accessibilityLabel={`${m.ad || 'Öğretmen'} profili`} style={{ marginRight: 8 }}>
              <Yuz foto={m.foto} avatar={m.avatar} size={30} colors={colors} />
            </Pressable>
          ) : (
            <View style={{ width: 38 }} />
          )
        ) : null}
        <KaydirSatir colors={colors} acik={!!islev.yanit && !m.silindi} onYanitla={() => yanitla(m)} style={{ maxWidth: solResim ? '78%' : '82%', flexShrink: 1 }}>
          <Pressable
            onLongPress={() => menuAc(m)}
            delayLongPress={350}
            onHoverIn={Platform.OS === 'web' ? () => hoverAc(m.id) : undefined}
            onHoverOut={Platform.OS === 'web' ? () => hoverKapat(m.id) : undefined}
            style={[
              st.balon,
              { backgroundColor: zemin },
              ilk ? (ben ? { borderTopRightRadius: 0 } : { borderTopLeftRadius: 0 }) : null,
            ]}
            accessibilityHint={Platform.OS === 'web' ? 'Seçenekler için köşedeki oka bas' : 'Seçenekler için basılı tut, yanıtlamak için sağa kaydır'}
          >
            {ilk ? <View style={[st.kuyruk, ben ? { right: -8, borderTopColor: zemin, borderRightWidth: 9, borderRightColor: 'transparent' } : { left: -8, borderTopColor: zemin, borderLeftWidth: 9, borderLeftColor: 'transparent' }]} /> : null}
            {grup && !ben && ilk ? (
              <Pressable onPress={() => onProfil && onProfil(m.user_id)} accessibilityRole="button">
                <Text style={{ color: adRengi(m.user_id), fontSize: 13, fontWeight: '800', marginBottom: 1 }} numberOfLines={1}>
                  {m.ad || 'Öğretmen'}
                  {m.alt ? <Text style={{ color: colors.textFaint, fontSize: 11, fontWeight: '600' }}>{`  ~ ${m.alt}`}</Text> : null}
                </Text>
              </Pressable>
            ) : null}
            {m.yanit_metin ? (
              <Pressable onPress={() => alintiyaGit(m.yanit_id)} style={[st.alinti, { borderLeftColor: adRengi(m.yanit_benim ? 'ben' : m.yanit_ad), backgroundColor: 'rgba(0,0,0,0.05)' }]}>
                <Text style={{ color: adRengi(m.yanit_benim ? 'ben' : m.yanit_ad), fontSize: 12, fontWeight: '800' }} numberOfLines={1}>{m.yanit_benim ? 'Sen' : m.yanit_ad || 'Öğretmen'}</Text>
                <Text style={{ color: colors.textMuted, fontSize: 13 }} numberOfLines={2}>{m.yanit_metin}</Text>
              </Pressable>
            ) : null}
            {m.silindi ? (
              <Text style={{ color: colors.textMuted, fontSize: 15, fontStyle: 'italic' }}>
                🚫 {ben ? 'Bu mesajı sildin' : 'Bu mesaj silindi'}
                <Text style={{ color: 'transparent', fontSize: 11 }}>{`    ${zaman}`}</Text>
              </Text>
            ) : (
              <Text style={{ color: colors.text, fontSize: 15, lineHeight: 20 }}>
                {m.metin}
                <Text style={{ color: 'transparent', fontSize: 11 }}>{`    ${zaman}`}</Text>
              </Text>
            )}
            <Text style={[st.zaman, { color: colors.textFaint }]}>{zaman}</Text>
            {/* Web: ok hep yerinde, yalnız üstüne gelince görünür (kaldırılıp eklenince tıklama boşa gidiyordu). */}
            {Platform.OS === 'web' ? (
              <Pressable onPress={() => menuAc(m)} onHoverIn={() => hoverAc(m.id)} onHoverOut={() => hoverKapat(m.id)} style={[st.ok, { backgroundColor: zemin, opacity: hover === m.id ? 1 : 0 }]} accessibilityRole="button" accessibilityLabel="Mesaj seçenekleri">
                <Text style={{ color: colors.textMuted, fontSize: 14, fontWeight: '900', lineHeight: 12 }}>⌄</Text>
              </Pressable>
            ) : null}
          </Pressable>
        </KaydirSatir>
      </View>
    );
  };

  // Liste: gün ayırıcı + okunmamış çizgisi + baloncuklar (aynı kişinin art arda mesajlarında ad / kuyruk bir kez).
  const ogeler = [];
  (mesajlar || []).forEach((m, i) => {
    const once = i ? mesajlar[i - 1] : null;
    let ilk = !once || once.user_id !== m.user_id || once.benim !== m.benim;
    if (!once || !ayniGun(once.created_at, m.created_at)) {
      ogeler.push(
        <View key={`g-${m.id}`} style={st.gunSatir}>
          <View style={[st.gunCip, { backgroundColor: colors.card }]}>
            <Text style={{ color: colors.textMuted, fontSize: 12, fontWeight: '700' }}>{gunAdi(m.created_at)}</Text>
          </View>
        </View>
      );
      ilk = true;
    }
    if (m.id === okunmamisId.current) {
      const n = mesajlar.length - i;
      ogeler.push(
        <View key="okunmamis" onLayout={(e) => (konum.current.okunmamis = e.nativeEvent.layout.y)} style={[st.okunmamis, { backgroundColor: 'rgba(255,255,255,0.75)' }]}>
          <Text style={{ color: colors.textMuted, fontSize: 12, fontWeight: '800' }}>{n} OKUNMAMIŞ MESAJ</Text>
        </View>
      );
      ilk = true;
    }
    ogeler.push(balon(m, ilk));
  });

  const menuSecenekleri = menu
    ? [
        islev.yanit && !menu.silindi && { t: 'Yanıtla', s: '↩', f: () => { const m = menu; setMenu(null); yanitla(m); } },
        !menu.silindi && {
          t: 'Kopyala',
          s: '⧉',
          f: async () => {
            const m = menu;
            setMenu(null);
            if (!(await kopyala(m.metin))) notify('Kopyalanamadı', 'Metni elle seçip kopyalayabilirsin.');
          },
        },
        islev.ozel && grup && !menu.benim && { t: `Mesaj gönder: ${(menu.ad || 'Öğretmen').split(' ')[0]}`, s: '💬', f: () => { const m = menu; setMenu(null); onOzel(m); } },
        duzenlenir(menu) && { t: 'Düzenle', s: '✏️', f: () => { const m = menu; setMenu(null); setYanit(null); setDuzenle(m); setMetin(m.metin); odakla(); } },
        ((menu.benim && !menu.silindi && islev.herkestenSil) || islev.bendenSil) && { t: 'Sil', s: '🗑', kirmizi: true, f: () => { const m = menu; setMenu(null); setSilSor(m); } },
        islev.bildir && !menu.benim && !menu.silindi && { t: 'Bildir', s: '🚩', kirmizi: true, f: () => { const m = menu; setMenu(null); bildir(m); } },
      ].filter(Boolean)
    : [];

  return (
    <Modal animationType="slide" visible onRequestClose={onKapat}>
      <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bgDolu || colors.bg, paddingTop: insets.top }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {/* Üst: ← resim, ad, altında üyeler / bilgi */}
        <View style={[st.bas, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
          <Pressable onPress={onKapat} hitSlop={10} accessibilityRole="button" accessibilityLabel="Geri" style={{ paddingHorizontal: 6, paddingVertical: 4 }}>
            <Text style={{ color: colors.text, fontSize: 24, fontWeight: '700' }}>←</Text>
          </Pressable>
          <Pressable onPress={baslik.onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }} accessibilityRole="button" accessibilityLabel={`${baslik.ad} bilgileri`}>
            {baslik.simge ? <GrupResmi tur={baslik.tur} simge={baslik.simge} renk={baslik.renk} size={40} /> : <Yuz foto={baslik.foto} avatar={baslik.avatar} size={40} colors={colors} />}
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.text, fontWeight: '800', fontSize: 16 }} numberOfLines={1}>{baslik.ad}</Text>
              {baslik.alt ? <Text style={{ color: colors.textMuted, fontSize: 12 }} numberOfLines={1}>{baslik.alt}</Text> : null}
            </View>
          </Pressable>
        </View>

        {/* Mesajlar: en son en altta */}
        <View style={{ flex: 1 }}>
          <SohbetDeseni zemin={colors.bgDolu || colors.bg} renk={colors.text} vurgu={colors.accent} />
          <ScrollView
            ref={kaydir}
            style={{ flex: 1 }}
            contentContainerStyle={{ paddingHorizontal: 10, paddingVertical: 10, flexGrow: 1, justifyContent: 'flex-end' }}
            scrollEventThrottle={100}
            onScroll={(e) => {
              const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
              const kalan = contentSize.height - (contentOffset.y + layoutMeasurement.height);
              altta.current = kalan < 80;
              if (altta.current && yeniSay) setYeniSay(0);
              setUstte(kalan > 300);
            }}
            onContentSizeChange={() => {
              if (!kaydir.current || !mesajlar) return;
              if (ilkKaydirma.current) {
                ilkKaydirma.current = false;
                const y = konum.current.okunmamis;
                setTimeout(() => {
                  if (!kaydir.current) return;
                  if (y != null) kaydir.current.scrollTo({ y: Math.max(0, y - 60), animated: false });
                  else kaydir.current.scrollToEnd({ animated: false });
                }, 30);
              } else if (altta.current) kaydir.current.scrollToEnd({ animated: true });
            }}
            keyboardShouldPersistTaps="handled"
          >
            {!mesajlar ? <ActivityIndicator color={colors.accent} style={{ marginBottom: 20 }} /> : null}
            {mesajlar && !mesajlar.length ? (
              <View style={st.gunSatir}>
                <View style={[st.gunCip, { backgroundColor: colors.card, maxWidth: 320 }]}>
                  <Text style={{ color: colors.textMuted, fontSize: 13, textAlign: 'center' }}>{bosMetin}</Text>
                </View>
              </View>
            ) : null}
            {ogeler}
            {hata ? <Text style={{ color: colors.danger, fontSize: font.small, textAlign: 'center', marginTop: 8 }}>{hata}</Text> : null}
          </ScrollView>
          {ustte ? (
            <Pressable onPress={() => enAlta(true)} style={[st.asagi, { backgroundColor: colors.card }]} accessibilityRole="button" accessibilityLabel="En son mesaja in">
              <Text style={{ color: colors.textMuted, fontSize: 20, fontWeight: '900', lineHeight: 22 }}>⌄</Text>
              {yeniSay ? (
                <View style={[st.asagiSay, { backgroundColor: colors.accent }]}>
                  <Text style={{ color: colors.onAccent || '#fff', fontSize: 10, fontWeight: '900' }}>{yeniSay}</Text>
                </View>
              ) : null}
            </Pressable>
          ) : null}
        </View>

        {/* Alt: yazma çubuğu */}
        {yazabilir ? (
          <View style={[st.alt, { paddingBottom: Math.max(insets.bottom, 6) }]}>
            <View style={[st.hap, { backgroundColor: colors.card }]}>
              {yanit || duzenle ? (
                <View style={[st.alinti, { borderLeftColor: duzenle ? colors.accent : adRengi(yanit.benim ? 'ben' : yanit.ad), backgroundColor: 'rgba(0,0,0,0.05)', flexDirection: 'row', alignItems: 'center', margin: 6, marginBottom: 0 }]}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: duzenle ? colors.accent : adRengi(yanit.benim ? 'ben' : yanit.ad), fontSize: 12, fontWeight: '800' }} numberOfLines={1}>
                      {duzenle ? 'Mesajı düzenle' : yanit.benim ? 'Sen' : yanit.ad || 'Öğretmen'}
                    </Text>
                    <Text style={{ color: colors.textMuted, fontSize: 13 }} numberOfLines={2}>{(duzenle || yanit).metin}</Text>
                  </View>
                  <Pressable
                    onPress={() => {
                      if (duzenle) setMetin('');
                      setYanit(null);
                      setDuzenle(null);
                    }}
                    hitSlop={10}
                    accessibilityRole="button"
                    accessibilityLabel="Vazgeç"
                    style={{ padding: 6 }}
                  >
                    <Text style={{ color: colors.textMuted, fontSize: 16, fontWeight: '900' }}>✕</Text>
                  </Pressable>
                </View>
              ) : null}
              <TextInput
                ref={kutu}
                value={metin}
                onChangeText={(v) => setMetin(v.slice(0, MAX))}
                placeholder="Mesaj"
                placeholderTextColor={colors.textFaint}
                multiline
                onKeyPress={
                  Platform.OS === 'web'
                    ? (e) => {
                        if (e.nativeEvent.key === 'Enter' && !e.nativeEvent.shiftKey) {
                          e.preventDefault();
                          gonder();
                        }
                      }
                    : undefined
                }
                style={[st.girdi, { color: colors.text }, Platform.OS === 'web' ? { outlineStyle: 'none' } : null]}
              />
            </View>
            <Pressable
              onPress={gonder}
              disabled={gonderiyor || !metin.trim()}
              style={[st.gonder, { backgroundColor: colors.accent, opacity: gonderiyor || !metin.trim() ? 0.55 : 1 }]}
              accessibilityRole="button"
              accessibilityLabel={duzenle ? 'Kaydet' : 'Gönder'}
            >
              {gonderiyor ? <ActivityIndicator color={colors.onAccent || '#fff'} size="small" /> : <Text style={{ color: colors.onAccent || '#fff', fontSize: 18, fontWeight: '900' }}>{duzenle ? '✓' : '➤'}</Text>}
            </Pressable>
          </View>
        ) : (
          <Pressable onPress={onYazamazBas} style={[st.yazamaz, { backgroundColor: colors.card, borderTopColor: colors.border, paddingBottom: Math.max(insets.bottom, 12) }]} accessibilityRole="button">
            <Text style={{ color: colors.textMuted, fontSize: 13, textAlign: 'center' }}>{yazamazNotu}</Text>
          </Pressable>
        )}
      </KeyboardAvoidingView>

      {/* Mesaj menüsü (basılı tut / ⌄) ve silme sorusu */}
      <Modal transparent visible={!!menu || !!silSor} animationType="fade" onRequestClose={() => { setMenu(null); setSilSor(null); }}>
        <Pressable style={st.menuArka} onPress={() => { setMenu(null); setSilSor(null); }}>
          {menu ? (
            <Pressable onPress={() => {}} style={{ width: '100%', maxWidth: 320 }}>
              <View style={[st.onizleme, { backgroundColor: menu.benim ? benimZemin : colors.card, alignSelf: menu.benim ? 'flex-end' : 'flex-start' }]}>
                {grup && !menu.benim ? <Text style={{ color: adRengi(menu.user_id), fontSize: 13, fontWeight: '800' }} numberOfLines={1}>{menu.ad || 'Öğretmen'}</Text> : null}
                <Text style={{ color: menu.silindi ? colors.textMuted : colors.text, fontSize: 15, fontStyle: menu.silindi ? 'italic' : 'normal' }} numberOfLines={6}>
                  {menu.silindi ? '🚫 Bu mesaj silindi' : menu.metin}
                </Text>
                <Text style={{ color: colors.textFaint, fontSize: 11, alignSelf: 'flex-end', marginTop: 2 }}>{saatYaz(menu.created_at)}</Text>
              </View>
              <View style={[st.menuKutu, { backgroundColor: colors.card }]}>
                {menuSecenekleri.map((s, i) => (
                  <Pressable key={s.t} onPress={s.f} style={[st.menuSatir, i ? { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border } : null]} accessibilityRole="button">
                    <Text style={{ color: s.kirmizi ? colors.danger : colors.text, fontSize: 15, flex: 1 }}>{s.t}</Text>
                    <Text style={{ color: s.kirmizi ? colors.danger : colors.textMuted, fontSize: 15 }}>{s.s}</Text>
                  </Pressable>
                ))}
                {!menuSecenekleri.length ? <Text style={{ color: colors.textMuted, padding: 14 }}>Bu mesajda yapılacak bir şey yok.</Text> : null}
              </View>
            </Pressable>
          ) : null}
          {silSor ? (
            <Pressable onPress={() => {}} style={[st.silKutu, { backgroundColor: colors.card }]}>
              <Text style={{ color: colors.text, fontSize: 16, fontWeight: '800' }}>Mesaj silinsin mi?</Text>
              <Text style={{ color: colors.textMuted, fontSize: 13, marginTop: 6 }}>
                {silSor.benim && !silSor.silindi && islev.herkestenSil
                  ? '"Herkesten sil": mesaj herkesin ekranından kalkar, yerinde "Bu mesaj silindi" yazar. "Benden sil": yalnız senin ekranından kalkar.'
                  : 'Mesaj yalnız senin ekranından kalkar; başkaları görmeye devam eder.'}
              </Text>
              <View style={{ marginTop: 14, alignItems: 'flex-end', gap: 4 }}>
                {silSor.benim && !silSor.silindi && islev.herkestenSil ? (
                  <Pressable onPress={() => { const m = silSor; islem(() => onSil(m, true)); }} style={st.silDugme} accessibilityRole="button">
                    <Text style={{ color: colors.danger, fontSize: 15, fontWeight: '800' }}>Herkesten sil</Text>
                  </Pressable>
                ) : null}
                {islev.bendenSil ? (
                  <Pressable onPress={() => { const m = silSor; islem(() => onSil(m, false)); }} style={st.silDugme} accessibilityRole="button">
                    <Text style={{ color: colors.danger, fontSize: 15, fontWeight: '800' }}>Benden sil</Text>
                  </Pressable>
                ) : null}
                <Pressable onPress={() => setSilSor(null)} style={st.silDugme} accessibilityRole="button">
                  <Text style={{ color: colors.accent, fontSize: 15, fontWeight: '800' }}>İptal</Text>
                </Pressable>
              </View>
            </Pressable>
          ) : null}
        </Pressable>
      </Modal>
      {children}
    </Modal>
  );
}

const golge = { shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 1.5, shadowOffset: { width: 0, height: 1 }, elevation: 1 };
const st = StyleSheet.create({
  bas: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 8, paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth },
  satir: { flexDirection: 'row', alignItems: 'flex-start', paddingHorizontal: 4, borderRadius: 6 },
  balon: { borderRadius: 10, paddingTop: 6, paddingBottom: 7, paddingHorizontal: 9, minWidth: 70, ...golge },
  kuyruk: { position: 'absolute', top: 0, width: 0, height: 0, borderTopWidth: 10 },
  zaman: { position: 'absolute', right: 8, bottom: 4, fontSize: 11 },
  yanitOku: { position: 'absolute', left: -34, top: '50%', marginTop: -14, width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 2, shadowOffset: { width: 0, height: 1 }, elevation: 2 },
  // Ok baloncuğun sağ ÜST köşesinde, saatin (sağ alt) üstüne binmeyecek kadar küçük.
  ok: { position: 'absolute', top: 1, right: 3, width: 20, height: 14, borderRadius: 7, alignItems: 'center', justifyContent: 'center' },
  alinti: { borderLeftWidth: 4, borderRadius: 6, paddingVertical: 4, paddingHorizontal: 8, marginBottom: 4 },
  gunSatir: { alignItems: 'center', marginVertical: 8 },
  gunCip: { borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4, ...golge },
  okunmamis: { alignItems: 'center', paddingVertical: 5, marginVertical: 8, marginHorizontal: -10 },
  asagi: { position: 'absolute', right: 12, bottom: 12, width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', ...golge, elevation: 3 },
  asagiSay: { position: 'absolute', top: -6, right: -4, minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 4, alignItems: 'center', justifyContent: 'center' },
  alt: { flexDirection: 'row', alignItems: 'flex-end', gap: 6, paddingHorizontal: 6, paddingTop: 6 },
  hap: { flex: 1, borderRadius: 24, ...golge },
  girdi: { minHeight: 44, maxHeight: 130, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 12, fontSize: 16 },
  gonder: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', ...golge },
  yazamaz: { paddingHorizontal: 16, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth },
  menuArka: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', alignItems: 'center', padding: 24 },
  onizleme: { maxWidth: '90%', borderRadius: 10, paddingVertical: 6, paddingHorizontal: 10, marginBottom: 8 },
  menuKutu: { borderRadius: 12, overflow: 'hidden' },
  menuSatir: { flexDirection: 'row', alignItems: 'center', paddingVertical: 13, paddingHorizontal: 16 },
  silKutu: { width: '100%', maxWidth: 340, borderRadius: 12, padding: 20 },
  silDugme: { paddingVertical: 8, paddingHorizontal: 6 },
});
