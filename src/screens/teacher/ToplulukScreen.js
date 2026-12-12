// Öğretmen topluluğu (2026-12-11, DENEME — sunucu: migration 20261211000000 + 20261211010000, yalnız deneme sunucusunda).
// Kurulum: okul (MEB listesi, kurum kodu) + BRANŞ → öğretmenin zümresi belli olur. Dört pano (aynı branş):
// 🏫 Okul zümresi · 📍 İlçe zümresi · 🗺️ İl zümresi (hepsi aynı branş) · 🌍 Tüm branşlar (bütün branşların öğretmenleri). Her panoda üye listesi ("zümrende kimler var").
// Bir öğretmenin adına / resmine dokununca profili: ✉️ Mesaj gönder (birebir sohbet), Engelle / Engeli kaldır, Bildir.
// "Bana mesaj gönderilmesin" (mesaja kapalı) topluluk profilinde. Yalnız yazı; bağlantı, resim, video yok.
// Profil fotoğrafını yalnız öğretmenler görür. App Store 1.2: kurallar, Bildir (pano + sohbet + profil), Engelle.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, ScrollView, Pressable, TextInput, Image, Modal, StyleSheet, ActivityIndicator, Switch, KeyboardAvoidingView, Platform, Animated, PanResponder } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { spacing, font, radius } from '../../theme';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { useRole } from '../../context/RoleContext';
import { useDesk } from '../../teacher/DeskContext';
import { BRANCHES, branchOf } from '../../data/branches';
import { PLATE_OF } from '../../data/mapFeatures';
import { ilceleriOf, okullariYukle } from '../../data/ilceler';
import { loadDocInfo, saveDocInfo } from '../../teacher/docs';
import { Header, Card, Chip, SmallButton, confirmAction, notify, kopyala } from '../../teacher/ui';
import ListedenSec from '../../teacher/ListedenSec';
import OgretmenAvatar from '../../components/OgretmenAvatar';
import SohbetDeseni from '../../components/SohbetDeseni';
import { useTeacherProfile } from '../../teacher/profile';
import * as T from '../../teacher/topluluk';

const ILLER = Object.keys(PLATE_OF).sort((a, b) => a.localeCompare(b, 'tr'));
const MAX = 1000;
const ILK_BILGI = '@ingapp/topluluk/ilk-bilgi-gosterildi';
const KATIL_ACIKLAMA_GIZLI = '@ingapp/topluluk/katil-aciklama-gizli';

// Bildir = bildiren ile bildirilen arasında karşılıklı engel (2026-12-11 kullanıcı kararı; herkesten gizleme yok, uyarı mesajı yok).
const BILDIR_METNI = "Bildirimin moderatöre iletilir. Bu öğretmen bundan sonra senden gizlenir: birbirinizi panoda, üye listesinde ve sohbette görmezsiniz, birbirinize mesaj gönderemezsiniz. İstersen ⚙️ Topluluk ayarları → Engellediklerim'den geri alabilirsin.";

// Bildirim kaydedildikten sonra: şikâyet sebebini dilerse moderatöre e-postayla yazar (isteğe bağlı).
const bildirildi = (tur, kod) =>
  confirmAction({
    title: 'Bildirimin alındı',
    message: `Teşekkürler. İstersen şikâyet sebebini moderatöre e-postayla yazabilirsin (isteğe bağlı): ${T.MODERATOR_EPOSTA}`,
    ok: 'Moderatöre yaz',
    onOk: async () => {
      const { konu, govde } = T.bildirimEpostasi(tur, kod);
      if (!(await T.moderatoreYaz(konu, govde))) notify('E-posta açılamadı', `Şikâyetini ${T.MODERATOR_EPOSTA} adresine yazabilirsin.`);
    },
  });

// "Topluluğu aktif et" uyarı penceresi: aktif edince ne olacağı + kurallar (App Store 1.2).
const AKTIF_ET_METNI = [
  'Katıldığında:',
  '• Adın, okulun, ilçen, ilin, branşın ve topluluk fotoğrafın (koyarsan) öbür ÖĞRETMENLERE görünür. Öğrenciler ve veliler topluluğu hiç göremez.',
  '• Okul, ilçe ve il zümre panolarında ve "Tüm branşlar" panosunda üye listesinde çıkarsın.',
  '• Öğretmenler sana sohbet mesajı gönderebilir ("Mesaja kapalı" ile kapatabilirsin).',
  '',
  'İki tür mesaj var:',
  '• PANO mesajı: Bir panoya (okul, ilçe, il zümresi ya da Tüm branşlar) yazdığın mesajı o panodaki BÜTÜN öğretmenler görür.',
  '• SOHBET mesajı: Bir öğretmenin adına dokunup "Mesaj gönder" ile yazdığın mesajı YALNIZ o öğretmen görür; panoda ya da başka bir yerde görünmez.',
  '',
  '• İstediğin zaman ⚙️ Topluluk ayarlarından "Topluluğa katıl"ı kapatıp yeniden gizlenebilirsin.',
  '• Topluluk yalnız öğretmenler için: ilk 3 ayda uygulamayı topluluk dışında 7 farklı gün kullanman gerekir (yalnız gün sayılır, ne yaptığın kaydedilmez; doğrulanınca sayaç silinir). Kullanmazsan topluluk erişimin askıya alınır.',
  '',
  'Kurallar: saygılı ve meslektaşça yaz; öğrenci ve veli adı ya da kimliği yazma; hakaret, küfür, ayrımcılık, siyasi propaganda, reklam ve kişisel bilgi paylaşımı yasaktır; bağlantı, resim, dosya paylaşılmaz. Uygunsuz içeriği "Bildir"le bildir, istemediğin kişiyi engelle; kurala uymayan içerik ve hesap kaldırılır.',
  '',
  '"Katıl" dersen bu kuralları kabul etmiş olursun.',
].join('\n');
const bransAdi = (id) => (id && branchOf(id) ? branchOf(id).name : id || '');

const zaman = (ts) => {
  const d = new Date(ts);
  const fark = (Date.now() - d.getTime()) / 60000;
  if (fark < 1) return 'şimdi';
  if (fark < 60) return `${Math.floor(fark)} dk önce`;
  if (fark < 60 * 24) return `${Math.floor(fark / 60)} sa önce`;
  return `${d.getDate()}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`;
};
const saat = (ts) => {
  const d = new Date(ts);
  const bugun = new Date().toDateString() === d.toDateString();
  const s = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  return bugun ? s : `${d.getDate()}.${String(d.getMonth() + 1).padStart(2, '0')} ${s}`;
};

// Profil resmi: fotoğraf varsa o (yalnız öğretmenler görür), yoksa çizilmiş avatar.
function Yuz({ foto, avatar, size = 40, colors }) {
  if (foto) return <Image source={{ uri: foto }} style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: colors.cardSoft }} accessibilityIgnoresInvertColors />;
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: colors.cardSoft }}>
      <OgretmenAvatar value={avatar} size={size} />
    </View>
  );
}

function Rozet({ n, colors }) {
  if (!n) return null;
  return (
    <View style={[st.rozet, { backgroundColor: colors.danger }]}>
      <Text style={{ color: '#fff', fontSize: 10, fontWeight: '900' }}>{n > 99 ? '99+' : n}</Text>
    </View>
  );
}

export default function ToplulukScreen({ navigation }) {
  const { colors } = useTheme();
  const desk = useDesk();
  const auth = useAuth();
  const userId = auth.user ? auth.user.id : null;
  const { branchId } = useRole();
  const { profile } = useTeacherProfile();

  const [kanal, setKanal] = useState('okul');
  const [benim, setBenim] = useState(null); // { okulKodu, okulAdi, il, ilce, brans, foto, kurallar, mesajKapali }
  const [mesajlar, setMesajlar] = useState([]);
  const [uyeler, setUyeler] = useState([]);
  const [fotolar, setFotolar] = useState({}); // yol → imzalı adres
  const [yukleniyor, setYukleniyor] = useState(false);
  const [hata, setHata] = useState('');
  const [metin, setMetin] = useState('');
  const [gonderiyor, setGonderiyor] = useState(false);
  const [okunmamis, setOkunmamis] = useState(0);
  // Pencereler
  const [menu, setMenu] = useState(null); // ⋯ menüsü açılan pano mesajı
  const [kurulum, setKurulum] = useState(false);
  const [profilAcik, setProfilAcik] = useState(false);
  const [uyelerAcik, setUyelerAcik] = useState(false);
  const [uye, setUye] = useState(null); // profili açılan öğretmenin kimliği
  const [sohbetlerAcik, setSohbetlerAcik] = useState(false);
  const [sohbet, setSohbet] = useState(null); // { id, ad, avatar, foto }

  // Kilitli: 90 günlük deneme süresi doldu, 7 gün kullanım yok → panolar kapalı (aktif ama görünmez).
  const kilitli = !!(benim && benim.aktif && benim.kilitli);
  const aktif = !!(benim && benim.aktif) && !kilitli;
  // Giriş şartı (kestirme doğrulama): ders programında en az 5 ders + saatler girilmiş.
  const dersSayisi = Object.keys((desk && desk.lessons) || {}).length;
  const saatVar = Object.values((desk && desk.schedules) || {}).some((x) => x && Array.isArray(x.periods) && x.periods.some((p) => p && p.start));
  // Mağaza inceleme hesabı (user_metadata.premium_onizleme — Premium'daki bayrağın aynısı): ders programı şartı aranmaz,
  // inceleyici topluluğa hemen katılıp bildir / engelle'yi deneyebilsin (program cihazda tutulduğu için demo hesapla gelmez).
  // Şart yalnız uygulamada; sunucu ders programına bakmaz.
  const incelemeHesabi = !!(auth.user && auth.user.user_metadata && auth.user.user_metadata.premium_onizleme === true);
  const programHazir = incelemeHesabi || (dersSayisi >= 5 && saatVar);
  // Okul + branş seçilmişse panolar OKUNUR (katılmadan da); yazmak / sohbet yalnız katılınca (aktif).
  const tam = !!(benim && !kilitli && benim.okulKodu && benim.brans && benim.il);
  const seviye = T.SEVIYELER.find((s) => s.id === kanal) || T.SEVIYELER[0];
  const yerAdi = (k) => (k === 'okul' ? (benim && benim.okulAdi) || 'Okulum' : k === 'ilce' ? `${(benim && benim.ilce) || ''} ilçesi` : k === 'il' ? `${(benim && benim.il) || ''} ili` : 'Tüm branşlar');

  const fotolariGetir = async (yollar) => {
    try {
      const a = await T.fotoAdresleri(yollar);
      if (Object.keys(a).length) setFotolar((f) => ({ ...f, ...a }));
    } catch (e) {}
  };

  const benimiYukle = useCallback(async () => {
    if (!userId) return;
    try {
      const b = await T.toplulukBenim();
      setBenim(b);
      T.sayacBayragi(b.aktif && !b.dogrulandi);
      if (b.aktif && !b.dogrulandi) T.kullanimiBildir();
      if (b.foto) fotolariGetir([b.foto]);
    } catch (e) {
      // Topluluk fonksiyonları sunucuda yoksa (migration yalnız deneme sunucusunda) sonsuz bekleme yerine açıklama.
      const m = String((e && (e.code || '') + ' ' + (e.message || '')) || '');
      setHata(/PGRST202|Could not find the function|404/.test(m) ? 'kurulu-degil' : (e && e.message) || 'Topluluk açılamadı.');
    }
  }, [userId]);

  const akisiYukle = useCallback(async () => {
    if (!userId || !tam) return;
    setYukleniyor(true);
    setHata('');
    try {
      const [l, u] = await Promise.all([T.toplulukAkis(kanal), T.toplulukUyeler(kanal)]);
      setMesajlar(l);
      setUyeler(u);
      fotolariGetir([...l.map((m) => m.foto), ...u.map((x) => x.foto)]);
    } catch (e) {
      if (/dogrulama-bekliyor|aktif-degil/.test(String(e && e.message))) benimiYukle();
      else if (T.profilYokMu(e)) setKurulum(true);
      else setHata(e.message);
      setMesajlar([]);
    }
    setYukleniyor(false);
  }, [userId, kanal, tam]);

  const okunmamisiYukle = useCallback(async () => {
    if (!userId) return;
    try {
      setOkunmamis(await T.sohbetOkunmamis());
    } catch (e) {}
  }, [userId]);

  useEffect(() => {
    benimiYukle();
    okunmamisiYukle();
  }, [benimiYukle, okunmamisiYukle]);
  useEffect(() => {
    akisiYukle();
  }, [akisiYukle]);
  // Okunmamış sohbet sayısı: ekran açıkken yarım dakikada bir.
  useEffect(() => {
    const z = setInterval(okunmamisiYukle, 30000);
    return () => clearInterval(z);
  }, [okunmamisiYukle]);

  const gonder = async () => {
    const m = metin.trim();
    if (!m) return;
    setGonderiyor(true);
    try {
      await T.toplulukYaz(kanal, m);
      setMetin('');
      await akisiYukle();
    } catch (e) {
      notify('Gönderilemedi', T.profilYokMu(e) ? 'Önce okulunu ve branşını seç.' : e.message);
    }
    setGonderiyor(false);
  };

  // Topluluğa katıl (topluluk ayarlarından): önce ders programı şartı, sonra açıklama penceresi (kurallar; "Bir daha gösterme").
  const [katilAcik, setKatilAcik] = useState(false);
  const [ilkBilgi, setIlkBilgi] = useState(false);
  const katil = async () => {
    try {
      await T.toplulukAktifEt(true);
      await benimiYukle();
      okunmamisiYukle();
    } catch (e) {
      notify('Olmadı', e.message);
    }
  };
  const katilBaslat = async () => {
    if (!programHazir) {
      notify(
        'Önce ders programını gir',
        `Topluluk yalnız öğretmenler için. Katılmak için ders programında en az 5 ders ve ders saatleri girilmiş olmalı (şu an ${dersSayisi} ders${saatVar ? '' : ', saatler girilmemiş'}). Ana sayfadaki ders programından ekleyebilirsin.`
      );
      return;
    }
    let gizli = false;
    try {
      gizli = (await AsyncStorage.getItem(KATIL_ACIKLAMA_GIZLI)) === '1';
    } catch (e) {}
    if (gizli) katil();
    else setKatilAcik(true);
  };
  // İlk giriş: katılmamış öğretmene bir kez küçük bilgi penceresi.
  useEffect(() => {
    if (!benim || benim.aktif) return;
    AsyncStorage.getItem(ILK_BILGI)
      .then((v) => {
        if (v !== '1') setIlkBilgi(true);
      })
      .catch(() => {});
  }, [benim]);

  // ---- Giriş yapılmamış ----
  if (!userId) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <Header title="Öğretmen topluluğu" onBack={() => navigation.goBack()} />
        <ScrollView contentContainerStyle={{ padding: spacing.md }}>
          <Card>
            <Text style={{ color: colors.text, fontSize: font.body, fontWeight: '800' }}>Topluluk yalnız öğretmenler için</Text>
            <Text style={{ color: colors.textMuted, fontSize: font.small, marginTop: 6 }}>
              Zümrendeki ve branşındaki öğretmenlerle yazışmak için giriş yapman gerekiyor. Öğrenciler ve veliler topluluğu göremez.
            </Text>
            {auth.cloudEnabled ? <SmallButton title="Giriş yap" filled onPress={() => auth.setGuest(false)} style={{ marginTop: spacing.md, alignSelf: 'flex-start' }} /> : null}
          </Card>
        </ScrollView>
      </View>
    );
  }

  const fotoUrl = benim && benim.foto ? fotolar[benim.foto] : null;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Header
        title="Öğretmen topluluğu"
        subtitle={tam ? `${bransAdi(benim.brans)} · ${benim.okulAdi || ''}` : kilitli ? 'Erişim askıda' : 'Zümreni belirle'}
        onBack={() => navigation.goBack()}
        right={
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            {aktif ? (
              <Pressable onPress={() => setSohbetlerAcik(true)} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Sohbetlerim${okunmamis ? `, ${okunmamis} okunmamış` : ''}`}>
                <Text style={{ fontSize: 24 }}>✉️</Text>
                <Rozet n={okunmamis} colors={colors} />
              </Pressable>
            ) : null}
            <Pressable onPress={() => setProfilAcik(true)} hitSlop={8} accessibilityRole="button" accessibilityLabel="Topluluk ayarları">
              <Text style={{ fontSize: 24 }}>⚙️</Text>
            </Pressable>
          </View>
        }
      />
      <ScrollView contentContainerStyle={{ padding: spacing.md, paddingBottom: spacing.xxl }} keyboardShouldPersistTaps="handled">
        {!benim && !hata ? <ActivityIndicator color={colors.accent} style={{ marginVertical: spacing.lg }} /> : null}
        {!benim && hata ? (
          <Card>
            <Text style={{ color: colors.text, fontSize: font.body, fontWeight: '800' }}>
              {hata === 'kurulu-degil' ? 'Topluluk bu sunucuda henüz açık değil' : 'Topluluk açılamadı'}
            </Text>
            <Text style={{ color: colors.textMuted, fontSize: font.small, marginTop: 6 }}>
              {hata === 'kurulu-degil' ? 'Topluluk şimdilik yalnız deneme sunucusunda çalışıyor.' : hata}
            </Text>
            <SmallButton title="↻ Yeniden dene" onPress={() => { setHata(''); benimiYukle(); }} style={{ marginTop: spacing.md, alignSelf: 'flex-start' }} />
          </Card>
        ) : null}

        {/* Profil gizli: aktif et (App Store 1.2: kurallar penceresinde, kabul edilmeden yazılamaz) */}
        {kilitli ? (
          <Card>
            <Text style={{ color: colors.text, fontSize: font.body, fontWeight: '900' }}>⏸️ Topluluk erişimin askıda</Text>
            <Text style={{ color: colors.textMuted, fontSize: font.small, marginTop: 6 }}>
              Topluluk yalnız öğretmenler için. Topluluğa katıldığın ilk 3 ayda uygulamayı (ders programı, plan, sınıf, evrak…) {benim.gerekenGun} farklı günde kullanman gerekiyordu; şu ana kadar {benim.kullanimGun} gün oldu. Uygulamayı kullanmaya devam et: {Math.max(1, benim.gerekenGun - benim.kullanimGun)} gün daha kullandığında erişimin kendiliğinden açılır.
            </Text>
          </Card>
        ) : null}
        {aktif && !benim.dogrulandi && benim.denemeKalanGun != null ? (
          <Text style={{ color: colors.textFaint, fontSize: font.tiny, marginBottom: spacing.sm }}>
            ⓘ Öğretmen doğrulaması: uygulamayı {benim.denemeKalanGun} gün içinde {benim.gerekenGun} farklı günde kullan ({benim.kullanimGun}/{benim.gerekenGun}). Sayaç doğrulanınca silinir.
          </Text>
        ) : null}
        {/* Kurulum: okul + branş */}
        {benim && !kilitli && !tam ? (
          <Card>
            <Text style={{ color: colors.text, fontSize: font.body, fontWeight: '900' }}>Zümreni belirle</Text>
            <Text style={{ color: colors.textMuted, fontSize: font.small, marginTop: 4 }}>
              Okulunu ve branşını seç. Okulundaki, ilçendeki ve ilindeki aynı branş öğretmenleriyle zümre panolarında buluşursun.
            </Text>
            <SmallButton title="Okulumu ve branşımı seç" filled onPress={() => setKurulum(true)} style={{ marginTop: spacing.md, alignSelf: 'flex-start' }} />
          </Card>
        ) : null}

        {tam ? (
          <>
            {/* Pano seçimi: okul / ilçe / il zümresi / tüm branşlar */}
            <View style={st.satir}>
              {T.SEVIYELER.map((s) => (
                <Chip key={s.id} label={`${s.simge} ${s.ad}`} active={kanal === s.id} onPress={() => setKanal(s.id)} />
              ))}
            </View>
            <Pressable onPress={() => setUyelerAcik(true)} style={[st.uyeSerit, { backgroundColor: colors.card, borderColor: colors.border }]} accessibilityRole="button">
              <View style={{ flexDirection: 'row' }}>
                {uyeler.slice(0, 5).map((u, i) => (
                  <View key={u.user_id} style={{ marginLeft: i ? -10 : 0, borderRadius: 16, borderWidth: 2, borderColor: colors.card }}>
                    <Yuz foto={u.foto ? fotolar[u.foto] : null} avatar={u.avatar} size={28} colors={colors} />
                  </View>
                ))}
              </View>
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={{ color: colors.text, fontWeight: '800', fontSize: font.small }} numberOfLines={1}>
                  {kanal === 'turkiye' ? 'Bütün branşların öğretmenleri' : `${yerAdi(kanal)} ${bransAdi(benim.brans)} zümresi`}
                </Text>
                <Text style={{ color: colors.textMuted, fontSize: font.tiny }}>
                  {uyeler.length >= 300 ? '300+' : uyeler.length} öğretmen · kimler var? ›
                </Text>
              </View>
            </Pressable>

            {/* Yazma kutusu: yalnız topluluğa katılınca; katılmamışsa ayarlara götüren kısa not */}
            {!aktif ? (
              <Pressable onPress={() => setProfilAcik(true)} style={[st.uyeSerit, { backgroundColor: colors.card, borderColor: colors.border }]} accessibilityRole="button">
                <Text style={{ color: colors.textMuted, fontSize: font.small, flex: 1 }}>
                  👀 Şu an yalnız okuyorsun; kimse seni görmüyor. Yazmak için ⚙️ Topluluk ayarları → <Text style={{ fontWeight: '800', color: colors.text }}>Topluluğa katıl</Text> ›
                </Text>
              </Pressable>
            ) : (
            <Card>
              <TextInput
                value={metin}
                onChangeText={(v) => setMetin(v.slice(0, MAX))}
                placeholder={kanal === 'turkiye' ? 'Bütün branşların öğretmenlerine yaz…' : `${seviye.ad} zümrene yaz…`}
                placeholderTextColor={colors.textFaint}
                multiline
                style={[st.kutu, { color: colors.text, borderColor: colors.border, backgroundColor: colors.bgDolu || colors.bg }]}
              />
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: spacing.xs }}>
                <Text style={{ color: colors.textFaint, fontSize: font.tiny, flex: 1 }}>Öğrenci adı yazma · bağlantı ve resim paylaşılmaz · {metin.length}/{MAX}</Text>
                <SmallButton title={gonderiyor ? '…' : 'Gönder'} filled disabled={gonderiyor || !metin.trim()} onPress={gonder} />
              </View>
            </Card>
            )}

            {hata ? <Text style={{ color: colors.danger, fontSize: font.small, marginVertical: spacing.sm }}>{hata}</Text> : null}
            {yukleniyor ? <ActivityIndicator color={colors.accent} style={{ marginVertical: spacing.lg }} /> : null}
            {!yukleniyor && !hata && !mesajlar.length ? (
              <Text style={{ color: colors.textMuted, fontSize: font.small, textAlign: 'center', marginVertical: spacing.lg }}>{aktif ? 'Henüz mesaj yok. İlk mesajı sen yaz.' : 'Bu panoda henüz mesaj yok.'}</Text>
            ) : null}

            {mesajlar.map((m) => (
              <Card key={m.id}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <Pressable onPress={() => setUye(m.user_id)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }} accessibilityRole="button" accessibilityLabel={`${m.ad || 'Öğretmen'} profili`}>
                    <Yuz foto={m.foto ? fotolar[m.foto] : null} avatar={m.avatar} size={40} colors={colors} />
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: colors.text, fontWeight: '800', fontSize: font.small }} numberOfLines={1}>
                        {m.ad || 'Öğretmen'}
                        {m.benim ? <Text style={{ color: colors.textFaint, fontWeight: '600' }}> (sen)</Text> : null}
                      </Text>
                      <Text style={{ color: colors.textFaint, fontSize: font.tiny }} numberOfLines={1}>
                        {kanal !== 'okul' && m.okul_adi ? `${m.okul_adi} · ` : ''}
                        {kanal === 'turkiye' && m.brans ? `${bransAdi(m.brans)} · ` : ''}
                        {kanal === 'turkiye' && m.il ? `${m.il} · ` : ''}
                        {zaman(m.created_at)}
                      </Text>
                    </View>
                  </Pressable>
                  <Pressable onPress={() => setMenu(m)} hitSlop={10} accessibilityRole="button" accessibilityLabel="Mesaj seçenekleri" style={{ paddingHorizontal: 6 }}>
                    <Text style={{ color: colors.textMuted, fontSize: 18, fontWeight: '900' }}>⋯</Text>
                  </Pressable>
                </View>
                <Text style={{ color: colors.text, fontSize: font.body, marginTop: spacing.sm, lineHeight: 22 }} selectable>{m.metin}</Text>
              </Card>
            ))}
            {mesajlar.length ? <SmallButton title="↻ Yenile" onPress={akisiYukle} style={{ alignSelf: 'center', marginTop: spacing.sm }} /> : null}
          </>
        ) : null}
      </ScrollView>

      {menu ? (
        <MesajMenusu
          m={menu}
          colors={colors}
          onKapat={() => setMenu(null)}
          onProfil={() => {
            setMenu(null);
            setUye(menu.user_id);
          }}
          onBitti={akisiYukle}
        />
      ) : null}
      {kurulum ? (
        <Kurulum
          colors={colors}
          benim={benim}
          varsayilanBrans={branchId}
          onKapat={() => setKurulum(false)}
          onKaydet={async (p) => {
            try {
              await T.toplulukProfilKaydet(p);
              setKurulum(false);
              await benimiYukle();
            } catch (e) {
              notify('Kaydedilemedi', e.message);
            }
          }}
        />
      ) : null}
      {uyelerAcik ? (
        <Uyeler
          colors={colors}
          baslik={kanal === 'turkiye' ? 'Tüm branşlar · bütün öğretmenler' : `${yerAdi(kanal)} · ${bransAdi(benim.brans)} zümresi`}
          uyeler={uyeler}
          fotolar={fotolar}
          onSec={(u) => {
            setUyelerAcik(false);
            setUye(u.user_id);
          }}
          onKapat={() => setUyelerAcik(false)}
        />
      ) : null}
      {uye ? (
        <UyeProfili
          colors={colors}
          userId={uye}
          benimId={userId}
          katildi={aktif}
          fotoAdresi={async (y) => (await T.fotoAdresleri([y]))[y]}
          onKapat={() => setUye(null)}
          onMesaj={(o) => {
            setUye(null);
            setSohbet(o);
          }}
          onDegisti={akisiYukle}
        />
      ) : null}
      {sohbetlerAcik ? (
        <Sohbetlerim
          colors={colors}
          onKapat={() => {
            setSohbetlerAcik(false);
            okunmamisiYukle();
          }}
          onSec={(o) => {
            setSohbetlerAcik(false);
            setSohbet(o);
          }}
        />
      ) : null}
      {sohbet ? (
        <Sohbet
          colors={colors}
          kisi={sohbet}
          onKapat={() => {
            setSohbet(null);
            okunmamisiYukle();
          }}
          onProfil={() => {
            const id = sohbet.id;
            setSohbet(null);
            setUye(id);
          }}
        />
      ) : null}
      {ilkBilgi ? (
        <Pencere colors={colors} onKapat={() => { setIlkBilgi(false); AsyncStorage.setItem(ILK_BILGI, '1').catch(() => {}); }}>
          <Text style={{ color: colors.text, fontSize: font.body, fontWeight: '900' }}>👋 Topluluğa hoş geldin</Text>
          <Text style={{ color: colors.textMuted, fontSize: font.small, marginTop: spacing.sm, lineHeight: 20 }}>
            Şu an topluluğu yalnız okuyabilirsin; öbür öğretmenler seni görmez. Mesaj yazmak ve öğretmenlerle yazışmak için sağ üstteki ⚙️ Topluluk ayarlarından "Topluluğa katıl"ı aç.
          </Text>
          <SmallButton title="Anladım" filled onPress={() => { setIlkBilgi(false); AsyncStorage.setItem(ILK_BILGI, '1').catch(() => {}); }} style={{ alignSelf: 'flex-end', marginTop: spacing.md }} />
        </Pencere>
      ) : null}
      {katilAcik ? <KatilPenceresi colors={colors} onKapat={() => setKatilAcik(false)} onKatil={() => { setKatilAcik(false); katil(); }} /> : null}
      {profilAcik ? (
        <ProfilPenceresi
          colors={colors}
          userId={userId}
          avatar={profile.avatar}
          benim={benim}
          fotoUrl={fotoUrl}
          onKurulum={() => {
            setProfilAcik(false);
            setKurulum(true);
          }}
          onKatil={() => {
            setProfilAcik(false);
            katilBaslat();
          }}
          onKapat={() => setProfilAcik(false)}
          onGizlendi={async () => {
            setProfilAcik(false);
            setOkunmamis(0);
            await benimiYukle();
            akisiYukle();
          }}
          onDegisti={async () => {
            await benimiYukle();
            akisiYukle();
          }}
        />
      ) : null}
    </View>
  );
}

// Ortak: ekranın ortasında açılan pencere.
function Pencere({ colors, onKapat, children, kapatDisari = true }) {
  return (
    <Modal transparent animationType="fade" visible onRequestClose={onKapat}>
      <Pressable style={st.ort} onPress={kapatDisari ? onKapat : undefined}>
        <Pressable style={[st.pencere, { backgroundColor: colors.card, borderColor: colors.border }]} onPress={() => {}}>
          {children}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

// ⋯ menüsü: Profili gör; kendi mesajında Sil; başkasınınkinde Bildir, Profili bildir, Engelle.
function MesajMenusu({ m, colors, onKapat, onProfil, onBitti }) {
  const isle = (baslik, mesaj, ok, fn) =>
    confirmAction({
      title: baslik,
      message: mesaj,
      ok,
      destructive: true,
      onOk: async () => {
        onKapat();
        try {
          await fn();
          await onBitti();
        } catch (e) {
          notify('Olmadı', e.message);
        }
      },
    });
  const secenekler = [
    { ad: '👤 Profili gör', fn: onProfil },
    ...(m.benim
      ? [{ ad: '🗑 Mesajımı sil', fn: () => isle('Mesajı sil', 'Mesajın topluluktan kalkar.', 'Sil', () => T.toplulukSil(m.id)) }]
      : [
          { ad: '🚩 Mesajı bildir', fn: () => isle('Mesajı bildir', BILDIR_METNI, 'Bildir', async () => { await T.toplulukBildir(m.id); setTimeout(() => bildirildi('pano mesajı', m.id), 300); }) },
          { ad: `⛔ ${m.ad || 'Bu öğretmeni'} engelle`, fn: () => isle('Engelle', 'Bu öğretmenin mesajlarını artık görmezsin, o da seninkileri görmez; birbirinize mesaj gönderemezsiniz. Topluluk profilinden geri açabilirsin.', 'Engelle', () => T.toplulukEngelle(m.user_id)) },
        ]),
  ];
  return (
    <Pencere colors={colors} onKapat={onKapat}>
      {secenekler.map((s) => (
        <Pressable key={s.ad} onPress={s.fn} style={[st.menuSatir, { borderBottomColor: colors.border }]} accessibilityRole="button">
          <Text style={{ color: colors.text, fontSize: font.body, fontWeight: '700' }}>{s.ad}</Text>
        </Pressable>
      ))}
      <Pressable onPress={onKapat} style={st.menuSatir} accessibilityRole="button">
        <Text style={{ color: colors.textMuted, fontSize: font.body }}>Vazgeç</Text>
      </Pressable>
    </Pencere>
  );
}

// Kurulum: il → ilçe → okul (MEB listesi, kurum kodu şart) + BRANŞ. Okul bilgilerinden önceden dolar; seçilen okul
// Okul bilgilerine de yazılır. Branş varsayılan olarak öndeki ders.
function Kurulum({ colors, benim, varsayilanBrans, onKapat, onKaydet }) {
  const [info, setInfo] = useState(null);
  const [brans, setBrans] = useState((benim && benim.brans) || varsayilanBrans || '');
  const [acIlce, setAcIlce] = useState(0);
  const [acOkul, setAcOkul] = useState(0);
  const [okullar, setOkullar] = useState([]);
  const [durum, setDurum] = useState('');
  useEffect(() => {
    loadDocInfo().then((d) => {
      // Toplulukta kayıtlı okul varsa o (il / ilçe yoksa Okul bilgilerinden).
      if (benim && benim.okulKodu) setInfo({ ...d, il: benim.il || d.il, ilce: benim.ilce || d.ilce, okul: benim.okulAdi || d.okul, okulKodu: benim.okulKodu });
      else setInfo(d);
    });
  }, []);
  useEffect(() => {
    setOkullar([]);
    if (!info || !info.il || !info.ilce) return undefined;
    let iptal = false;
    setDurum('iniyor');
    okullariYukle(info.il, info.ilce).then((l) => {
      if (iptal) return;
      setDurum(l ? '' : 'yok');
      setOkullar((l || []).map((o) => ({ ad: o.ad, alt: `Kurum kodu ${o.kod}`, kod: o.kod })));
    });
    return () => {
      iptal = true;
    };
  }, [info && info.il, info && info.ilce]);
  const ilceler = useMemo(() => (info ? ilceleriOf(info.il) : []), [info && info.il]);
  const branslar = useMemo(() => BRANCHES.map((b) => ({ ad: branchOf(b.id).name, alt: b.level === 'ilkokul' ? 'İlkokul' : b.level === 'lise' ? 'Lise' : 'Ortaokul', id: b.id })), []);
  const hazir = !!(info && info.il && info.ilce && info.okul && info.okulKodu && brans);
  return (
    <Pencere colors={colors} onKapat={onKapat} kapatDisari={false}>
      <ScrollView style={{ maxHeight: 560 }} contentContainerStyle={{ padding: spacing.md }} keyboardShouldPersistTaps="handled">
        <Text style={{ color: colors.text, fontSize: font.body, fontWeight: '900', marginBottom: spacing.sm }}>Okulum ve branşım</Text>
        {info ? (
          <>
            <ListedenSec
              label="İl"
              value={info.il}
              onChange={(v) => setInfo((x) => ({ ...x, il: v }))}
              onSec={(v) => {
                setInfo((x) => (v === x.il ? x : { ...x, il: v, ilce: '', okul: '', okulKodu: '' }));
                setAcIlce((n) => n + 1);
              }}
              secenekler={ILLER}
              placeholder="ör. Ankara"
            />
            <ListedenSec
              label="İlçe"
              value={info.ilce}
              onChange={(v) => setInfo((x) => ({ ...x, ilce: v }))}
              onSec={(v) => {
                setInfo((x) => (v === x.ilce ? x : { ...x, ilce: v, okul: '', okulKodu: '' }));
                setAcOkul((n) => n + 1);
              }}
              secenekler={ilceler}
              acSinyal={acIlce}
              placeholder="ör. Çankaya"
              bosNot="Önce ili seç; ilçeler listelenir."
            />
            <ListedenSec
              label="Okul"
              value={info.okul}
              onChange={(v) => setInfo((x) => ({ ...x, okul: v, okulKodu: '' }))}
              onSec={(v, s) => setInfo((x) => ({ ...x, okul: v, okulKodu: (s && s.kod) || '' }))}
              secenekler={okullar}
              acSinyal={acOkul}
              placeholder="ör. Atatürk Ortaokulu"
              bosNot={durum === 'iniyor' ? 'Okul listesi indiriliyor…' : durum === 'yok' ? 'Okul listesi indirilemedi (internet yok).' : 'Önce ilçeyi seç; okullar listelenir.'}
            />
            <ListedenSec
              label="Branşım"
              value={bransAdi(brans)}
              onChange={() => {}}
              onSec={(v, s) => setBrans((s && s.id) || '')}
              secenekler={branslar}
              placeholder="Listeden seç"
            />
            <Text style={{ color: colors.textFaint, fontSize: font.tiny, marginTop: 4 }}>
              Okul listeden seçilmeli (kurum kodu gerekir). Zümren: okulundaki, ilçendeki ve ilindeki {bransAdi(brans) || 'aynı branş'} öğretmenleri.
            </Text>
          </>
        ) : (
          <ActivityIndicator color={colors.accent} />
        )}
        <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: spacing.md }}>
          <SmallButton title="Vazgeç" onPress={onKapat} />
          <SmallButton
            title="Kaydet"
            filled
            disabled={!hazir}
            onPress={() => {
              saveDocInfo(info);
              onKaydet({ okulKodu: info.okulKodu, okulAdi: info.okul, il: info.il, ilce: info.ilce, brans });
            }}
          />
        </View>
      </ScrollView>
    </Pencere>
  );
}

// Zümredeki öğretmenler.
function Uyeler({ colors, baslik, uyeler, fotolar, onSec, onKapat }) {
  return (
    <Pencere colors={colors} onKapat={onKapat}>
      <Text style={{ color: colors.text, fontSize: font.body, fontWeight: '900', padding: spacing.md, paddingBottom: spacing.xs }}>{baslik}</Text>
      <Text style={{ color: colors.textMuted, fontSize: font.tiny, paddingHorizontal: spacing.md, marginBottom: spacing.xs }}>{uyeler.length} öğretmen · dokun, profilini gör</Text>
      <ScrollView style={{ maxHeight: 460 }}>
        {uyeler.map((u) => (
          <Pressable key={u.user_id} onPress={() => onSec(u)} style={[st.uyeSatir, { borderTopColor: colors.border }]} accessibilityRole="button">
            <Yuz foto={u.foto ? fotolar[u.foto] : null} avatar={u.avatar} size={36} colors={colors} />
            <View style={{ flex: 1, marginLeft: 10 }}>
              <Text style={{ color: colors.text, fontWeight: '800', fontSize: font.small }} numberOfLines={1}>
                {u.ad || 'Öğretmen'}
                {u.benim ? <Text style={{ color: colors.textFaint, fontWeight: '600' }}> (sen)</Text> : null}
              </Text>
              <Text style={{ color: colors.textFaint, fontSize: font.tiny }} numberOfLines={1}>{[bransAdi(u.brans), u.okul_adi, u.ilce, u.il].filter(Boolean).join(' · ')}</Text>
            </View>
            <Text style={{ color: colors.textFaint }}>›</Text>
          </Pressable>
        ))}
        {!uyeler.length ? <Text style={{ color: colors.textMuted, fontSize: font.small, padding: spacing.md }}>Bu zümrede henüz kimse yok.</Text> : null}
      </ScrollView>
      <SmallButton title="Kapat" onPress={onKapat} style={{ alignSelf: 'flex-end', margin: spacing.md }} />
    </Pencere>
  );
}

// Bir öğretmenin profili: ✉️ Mesaj gönder · Engelle / Engeli kaldır · Profili bildir.
function UyeProfili({ colors, userId, benimId, katildi, fotoAdresi, onKapat, onMesaj, onDegisti }) {
  const [u, setU] = useState(null);
  const [foto, setFoto] = useState(null);
  const [hata, setHata] = useState('');
  const yukle = async () => {
    try {
      const x = await T.toplulukUye(userId);
      setU(x);
      setFoto(x && x.foto ? await fotoAdresi(x.foto) : null);
    } catch (e) {
      setHata(e.message);
    }
  };
  useEffect(() => {
    yukle();
  }, [userId]);
  const ben = userId === benimId;
  const isle = (baslik, mesaj, ok, fn) =>
    confirmAction({
      title: baslik,
      message: mesaj,
      ok,
      destructive: true,
      onOk: async () => {
        try {
          await fn();
          await yukle();
          onDegisti();
        } catch (e) {
          notify('Olmadı', e.message);
        }
      },
    });
  const engel = u && (u.engelledim || u.engellendim);
  return (
    <Pencere colors={colors} onKapat={onKapat}>
      <View style={{ padding: spacing.md, alignItems: 'center' }}>
        {!u ? (
          hata ? <Text style={{ color: colors.danger }}>{hata}</Text> : <ActivityIndicator color={colors.accent} />
        ) : (
          <>
            <Yuz foto={foto} avatar={u.avatar} size={96} colors={colors} />
            <Text style={{ color: colors.text, fontSize: font.h3, fontWeight: '900', marginTop: spacing.sm, textAlign: 'center' }}>{u.ad || 'Öğretmen'}</Text>
            {!engel ? (
              <>
                {u.brans ? <Text style={{ color: colors.accent, fontSize: font.small, fontWeight: '800', marginTop: 2 }}>{bransAdi(u.brans)}</Text> : null}
                <Text style={{ color: colors.textMuted, fontSize: font.small, marginTop: 2, textAlign: 'center' }}>{[u.okul_adi, u.ilce, u.il].filter(Boolean).join(' · ')}</Text>
              </>
            ) : (
              <Text style={{ color: colors.textMuted, fontSize: font.small, marginTop: 4 }}>{u.engelledim ? 'Bu öğretmeni engelledin.' : 'Bu öğretmenle mesajlaşamazsın.'}</Text>
            )}
            {ben ? (
              <Text style={{ color: colors.textFaint, fontSize: font.small, marginTop: spacing.md }}>Bu sensin.</Text>
            ) : (
              <View style={{ width: '100%', marginTop: spacing.md, gap: 8 }}>
                {!engel && !katildi ? (
                  <Text style={{ color: colors.textMuted, fontSize: font.small, textAlign: 'center' }}>Mesaj göndermek için önce ⚙️ Topluluk ayarlarından topluluğa katıl.</Text>
                ) : null}
                {!engel && katildi ? (
                  u.mesaj_kapali ? (
                    <Text style={{ color: colors.textMuted, fontSize: font.small, textAlign: 'center' }}>🔕 Bu öğretmen mesaja kapalı.</Text>
                  ) : (
                    <SmallButton title="✉️ Mesaj gönder" filled onPress={() => onMesaj({ id: userId, ad: u.ad, avatar: u.avatar, foto })} />
                  )
                ) : null}
                {u.engelledim ? (
                  <SmallButton title="Engeli kaldır" onPress={() => isle('Engeli kaldır', 'Bu öğretmenin mesajlarını yeniden görürsün; birbirinize mesaj gönderebilirsiniz.', 'Engeli kaldır', () => T.toplulukEngelKaldir(userId))} />
                ) : !u.engellendim ? (
                  <SmallButton title="⛔ Engelle" onPress={() => isle('Engelle', 'Bu öğretmenin mesajlarını artık görmezsin, o da seninkileri görmez; birbirinize mesaj gönderemezsiniz.', 'Engelle', () => T.toplulukEngelle(userId))} />
                ) : null}
                <SmallButton title="🚩 Profili bildir" onPress={() => isle('Profili bildir', BILDIR_METNI, 'Bildir', async () => { await T.toplulukProfilBildir(userId); setTimeout(() => bildirildi('profil', userId), 300); })} />
              </View>
            )}
          </>
        )}
        <SmallButton title="Kapat" onPress={onKapat} style={{ alignSelf: 'flex-end', marginTop: spacing.md }} />
      </View>
    </Pencere>
  );
}

// Sohbetlerim: karşı taraf başına son mesaj + okunmamış sayısı.
function Sohbetlerim({ colors, onKapat, onSec }) {
  const [liste, setListe] = useState(null);
  const [fotolar, setFotolar] = useState({});
  useEffect(() => {
    (async () => {
      try {
        const l = await T.sohbetlerim();
        setListe(l);
        const a = await T.fotoAdresleri(l.map((x) => x.foto));
        setFotolar(a);
      } catch (e) {
        setListe([]);
        notify('Sohbetler açılamadı', e.message);
      }
    })();
  }, []);
  return (
    <Pencere colors={colors} onKapat={onKapat}>
      <Text style={{ color: colors.text, fontSize: font.body, fontWeight: '900', padding: spacing.md }}>✉️ Sohbetlerim</Text>
      <ScrollView style={{ maxHeight: 460 }}>
        {!liste ? <ActivityIndicator color={colors.accent} style={{ margin: spacing.md }} /> : null}
        {liste && !liste.length ? (
          <Text style={{ color: colors.textMuted, fontSize: font.small, paddingHorizontal: spacing.md, paddingBottom: spacing.md }}>
            Henüz sohbetin yok. Bir öğretmenin adına dokun, profilinden "Mesaj gönder" de.
          </Text>
        ) : null}
        {(liste || []).map((s) => (
          <Pressable key={s.diger} onPress={() => onSec({ id: s.diger, ad: s.ad, avatar: s.avatar, foto: s.foto ? fotolar[s.foto] : null })} style={[st.uyeSatir, { borderTopColor: colors.border }]} accessibilityRole="button">
            <Yuz foto={s.foto ? fotolar[s.foto] : null} avatar={s.avatar} size={40} colors={colors} />
            <View style={{ flex: 1, marginLeft: 10 }}>
              <Text style={{ color: colors.text, fontWeight: s.okunmamis ? '900' : '700', fontSize: font.small }} numberOfLines={1}>{s.ad || 'Öğretmen'}</Text>
              <Text style={{ color: s.okunmamis ? colors.text : colors.textFaint, fontSize: font.tiny }} numberOfLines={1}>
                {s.son_benim ? 'Sen: ' : ''}
                {s.son_metin}
              </Text>
            </View>
            <View style={{ alignItems: 'flex-end', gap: 4 }}>
              <Text style={{ color: colors.textFaint, fontSize: 10 }}>{zaman(s.son_at)}</Text>
              {s.okunmamis ? (
                <View style={[st.rozetSabit, { backgroundColor: colors.danger }]}>
                  <Text style={{ color: '#fff', fontSize: 10, fontWeight: '900' }}>{s.okunmamis}</Text>
                </View>
              ) : null}
            </View>
          </Pressable>
        ))}
      </ScrollView>
      <SmallButton title="Kapat" onPress={onKapat} style={{ alignSelf: 'flex-end', margin: spacing.md }} />
    </Pencere>
  );
}

// Birebir sohbet penceresi (tam ekran, WhatsApp gibi): mesajı SAĞA KAYDIR → yanıtla; BASILI TUT → menü
// (Yanıtla, Kopyala, Düzenle (kendi mesajı, ilk 15 dk), Benden sil, Herkesten sil (kendi mesajı), Bildir (gelen)).
// Alıntıya dokununca o mesaja kayar. Açıkken 8 sn'de bir yenilenir (anlık bağlantı yok — basit tutuldu).
const DUZENLEME_DK = 15;

// Sağa kaydırılabilen mesaj satırı: 60 px'i geçince bırakınca yanıtla.
function KaydirSatir({ children, onYanitla, colors }) {
  const x = useRef(new Animated.Value(0)).current;
  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => g.dx > 12 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
        onMoveShouldSetPanResponderCapture: (_, g) => g.dx > 12 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
        onPanResponderTerminationRequest: () => false,
        onPanResponderMove: (_, g) => x.setValue(Math.max(0, Math.min(g.dx, 90))),
        onPanResponderRelease: (_, g) => {
          if (g.dx > 60) onYanitla();
          Animated.spring(x, { toValue: 0, useNativeDriver: false, bounciness: 6 }).start();
        },
        onPanResponderTerminate: () => Animated.spring(x, { toValue: 0, useNativeDriver: false }).start(),
      }),
    [onYanitla, x]
  );
  const ok = x.interpolate({ inputRange: [0, 60], outputRange: [0, 1], extrapolate: 'clamp' });
  return (
    <View {...pan.panHandlers}>
      <Animated.Text style={{ position: 'absolute', left: 4, top: '35%', fontSize: 18, color: colors.textMuted, opacity: ok }}>↩</Animated.Text>
      <Animated.View style={{ transform: [{ translateX: x }] }}>{children}</Animated.View>
    </View>
  );
}

function Sohbet({ colors, kisi, onKapat, onProfil }) {
  const insets = useSafeAreaInsets();
  const [mesajlar, setMesajlar] = useState(null);
  const [metin, setMetin] = useState('');
  const [gonderiyor, setGonderiyor] = useState(false);
  const [hata, setHata] = useState('');
  const [yanit, setYanit] = useState(null); // yanıtlanan mesaj
  const [duzenle, setDuzenle] = useState(null); // düzenlenen mesaj
  const [menu, setMenu] = useState(null); // basılı tutulan mesaj
  const [vurgu, setVurgu] = useState(null);
  const kaydir = useRef(null);
  const kutu = useRef(null);
  const konum = useRef({});
  const sonaKay = useRef(true);
  const yukle = useCallback(async () => {
    try {
      setMesajlar(await T.sohbetMesajlari(kisi.id));
      setHata('');
    } catch (e) {
      setHata(e.message);
      setMesajlar((m) => m || []);
    }
  }, [kisi.id]);
  useEffect(() => {
    yukle();
    const z = setInterval(yukle, 8000);
    return () => clearInterval(z);
  }, [yukle]);
  const odakla = () => setTimeout(() => kutu.current && kutu.current.focus(), 50);
  const yanitla = useCallback((m) => {
    if (m.silindi) return;
    setDuzenle(null);
    setYanit(m);
    odakla();
  }, []);
  const gonder = async () => {
    const m = metin.trim();
    if (!m) return;
    setGonderiyor(true);
    try {
      if (duzenle) await T.sohbetDuzenle(duzenle.id, m);
      else await T.sohbetGonder(kisi.id, m, yanit && yanit.id);
      setMetin('');
      setYanit(null);
      setDuzenle(null);
      sonaKay.current = true;
      await yukle();
    } catch (e) {
      notify(duzenle ? 'Düzenlenemedi' : 'Gönderilemedi', e.message);
    }
    setGonderiyor(false);
  };
  const islem = async (f) => {
    setMenu(null);
    try {
      await f();
      sonaKay.current = false;
      await yukle();
    } catch (e) {
      notify('Olmadı', e.message);
    }
  };
  const bildir = (m) =>
    confirmAction({
      title: 'Mesajı bildir',
      message: BILDIR_METNI,
      ok: 'Bildir',
      destructive: true,
      onOk: async () => {
        setMenu(null);
        try {
          await T.sohbetBildir(m.id);
          onKapat(); // bildirince karşılıklı engel: sohbet kapanır
          setTimeout(() => bildirildi('sohbet mesajı', m.id), 300);
        } catch (e) {
          notify('Olmadı', e.message);
        }
      },
    });
  const herkestenSil = (m) =>
    confirmAction({
      title: 'Herkesten silinsin mi?',
      message: 'Mesaj iki taraftan da silinir; yerinde "Bu mesaj silindi" yazar.',
      ok: 'Herkesten sil',
      destructive: true,
      onOk: () => islem(() => T.sohbetSil(m.id, true)),
    });
  const bendenSil = (m) =>
    confirmAction({
      title: 'Benden silinsin mi?',
      message: 'Mesaj yalnız senin ekranından kalkar; karşı taraf görmeye devam eder.',
      ok: 'Benden sil',
      destructive: true,
      onOk: () => islem(() => T.sohbetSil(m.id, false)),
    });
  const duzenlenir = (m) => m && m.benim && !m.silindi && Date.now() - new Date(m.created_at).getTime() < DUZENLEME_DK * 60000;
  const alintiyaGit = (id) => {
    const y = konum.current[id];
    if (y == null || !kaydir.current) return;
    kaydir.current.scrollTo({ y: Math.max(0, y - 80), animated: true });
    setVurgu(id);
    setTimeout(() => setVurgu(null), 1500);
  };

  const balon = (m) => {
    const ben = m.benim;
    const yazi = ben ? colors.onAccent : colors.text;
    const soluk = ben ? colors.onAccent : colors.textFaint;
    return (
      <View key={m.id} onLayout={(e) => (konum.current[m.id] = e.nativeEvent.layout.y)} style={{ alignItems: ben ? 'flex-end' : 'flex-start' }}>
        <KaydirSatir colors={colors} onYanitla={() => yanitla(m)}>
          <Pressable
            onLongPress={() => setMenu(m)}
            delayLongPress={350}
            style={[
              st.balon,
              { maxWidth: 300 },
              ben ? { backgroundColor: colors.accent } : { backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1 },
              vurgu === m.id ? { borderWidth: 2, borderColor: colors.warning || '#F2B705' } : null,
            ]}
            accessibilityHint="Seçenekler için basılı tut, yanıtlamak için sağa kaydır"
          >
            {m.yanit_metin ? (
              <Pressable onPress={() => alintiyaGit(m.yanit_id)} style={[st.alinti, { borderLeftColor: ben ? colors.onAccent : colors.accent, backgroundColor: ben ? 'rgba(255,255,255,0.18)' : colors.cardSoft || colors.bg }]}>
                <Text style={{ color: ben ? colors.onAccent : colors.accent, fontSize: 11, fontWeight: '800' }}>{m.yanit_benim ? 'Sen' : kisi.ad || 'Öğretmen'}</Text>
                <Text style={{ color: yazi, fontSize: font.small, opacity: 0.85 }} numberOfLines={2}>{m.yanit_metin}</Text>
              </Pressable>
            ) : null}
            {m.silindi ? (
              <Text style={{ color: soluk, fontSize: font.body, fontStyle: 'italic', opacity: 0.8 }}>🚫 Bu mesaj silindi</Text>
            ) : (
              <Text style={{ color: yazi, fontSize: font.body }}>{m.metin}</Text>
            )}
            <Text style={{ color: soluk, opacity: 0.8, fontSize: 10, marginTop: 2, alignSelf: 'flex-end' }}>
              {m.duzenlendi && !m.silindi ? 'düzenlendi · ' : ''}
              {saat(m.created_at)}
              {ben && !m.silindi ? (m.okundu ? '  ✓✓' : '  ✓') : ''}
            </Text>
          </Pressable>
        </KaydirSatir>
      </View>
    );
  };

  return (
    <Modal animationType="slide" visible onRequestClose={onKapat}>
      <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bgDolu || colors.bg, paddingTop: insets.top, paddingBottom: insets.bottom }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={[st.sohbetBas, { borderBottomColor: colors.border, backgroundColor: colors.card }]}>
          <Pressable onPress={onKapat} hitSlop={10} accessibilityRole="button" accessibilityLabel="Geri" style={{ paddingHorizontal: 6 }}>
            <Text style={{ color: colors.accent, fontSize: 22, fontWeight: '900' }}>‹</Text>
          </Pressable>
          <Pressable onPress={onProfil} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }} accessibilityRole="button" accessibilityLabel={`${kisi.ad || 'Öğretmen'} profili`}>
            <Yuz foto={kisi.foto} avatar={kisi.avatar} size={36} colors={colors} />
            <Text style={{ color: colors.text, fontWeight: '900', fontSize: font.body, flex: 1 }} numberOfLines={1}>{kisi.ad || 'Öğretmen'}</Text>
          </Pressable>
        </View>
        <View style={{ flex: 1 }}>
        <SohbetDeseni zemin={colors.bgDolu || colors.bg} renk={colors.text} vurgu={colors.accent} />
        <ScrollView
          ref={kaydir}
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: spacing.md, gap: 6 }}
          onContentSizeChange={() => {
            if (sonaKay.current && kaydir.current) kaydir.current.scrollToEnd({ animated: false });
          }}
          keyboardShouldPersistTaps="handled"
        >
          {!mesajlar ? <ActivityIndicator color={colors.accent} /> : null}
          {mesajlar && !mesajlar.length ? <Text style={{ color: colors.textMuted, fontSize: font.small, textAlign: 'center', marginTop: spacing.lg }}>İlk mesajı yaz. Bu sohbeti yalnız ikiniz görürsünüz.</Text> : null}
          {(mesajlar || []).map(balon)}
          {hata ? <Text style={{ color: colors.danger, fontSize: font.small }}>{hata}</Text> : null}
        </ScrollView>
        </View>
        {yanit || duzenle ? (
          <View style={[st.yanitCubuk, { backgroundColor: colors.card, borderTopColor: colors.border }]}>
            <View style={[st.alinti, { flex: 1, borderLeftColor: colors.accent, backgroundColor: colors.cardSoft || colors.bg, marginBottom: 0 }]}>
              <Text style={{ color: colors.accent, fontSize: 11, fontWeight: '800' }}>{duzenle ? '✏️ Mesajı düzenliyorsun' : `↩ ${yanit.benim ? 'Kendine' : kisi.ad || 'Öğretmen'} yanıt`}</Text>
              <Text style={{ color: colors.textMuted, fontSize: font.small }} numberOfLines={2}>{(duzenle || yanit).metin}</Text>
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
              style={{ padding: 8 }}
            >
              <Text style={{ color: colors.textMuted, fontSize: 18, fontWeight: '900' }}>✕</Text>
            </Pressable>
          </View>
        ) : null}
        <View style={[st.sohbetAlt, { borderTopColor: colors.border, backgroundColor: colors.card }]}>
          <TextInput
            ref={kutu}
            value={metin}
            onChangeText={(v) => setMetin(v.slice(0, MAX))}
            placeholder="Mesaj yaz…"
            placeholderTextColor={colors.textFaint}
            multiline
            style={[st.sohbetKutu, { color: colors.text, borderColor: colors.border, backgroundColor: colors.bgDolu || colors.bg }]}
          />
          <SmallButton title={gonderiyor ? '…' : duzenle ? 'Kaydet' : 'Gönder'} filled disabled={gonderiyor || !metin.trim()} onPress={gonder} />
        </View>
      </KeyboardAvoidingView>

      {/* Basılı tutunca açılan menü */}
      <Modal transparent visible={!!menu} animationType="fade" onRequestClose={() => setMenu(null)}>
        <Pressable style={st.menuArka} onPress={() => setMenu(null)}>
          {menu ? (
            <Pressable style={[st.menuKutu, { backgroundColor: colors.card, borderColor: colors.border }]} onPress={() => {}}>
              <Text style={{ color: colors.textMuted, fontSize: font.small, marginBottom: spacing.sm }} numberOfLines={3}>
                {menu.silindi ? 'Bu mesaj silindi' : menu.metin}
              </Text>
              {[
                !menu.silindi && { t: '↩  Yanıtla', f: () => { const m = menu; setMenu(null); yanitla(m); } },
                !menu.silindi && {
                  t: '📋  Kopyala',
                  f: async () => {
                    const m = menu;
                    setMenu(null);
                    const ok = await kopyala(m.metin);
                    if (!ok) notify('Kopyalanamadı', 'Metni elle seçip kopyalayabilirsin.');
                  },
                },
                duzenlenir(menu) && { t: '✏️  Düzenle', f: () => { const m = menu; setMenu(null); setYanit(null); setDuzenle(m); setMetin(m.metin); odakla(); } },
                { t: '🗑️  Benden sil', f: () => { const m = menu; setMenu(null); bendenSil(m); }, kirmizi: true },
                menu.benim && !menu.silindi && { t: '🗑️  Herkesten sil', f: () => { const m = menu; setMenu(null); herkestenSil(m); }, kirmizi: true },
                !menu.benim && !menu.silindi && { t: '🚩  Bildir', f: () => { const m = menu; setMenu(null); bildir(m); }, kirmizi: true },
              ]
                .filter(Boolean)
                .map((s) => (
                  <Pressable key={s.t} onPress={s.f} style={[st.menuSatir, { paddingHorizontal: 0, borderBottomColor: colors.border }]} accessibilityRole="button">
                    <Text style={{ color: s.kirmizi ? colors.danger || '#C0392B' : colors.text, fontSize: font.body, fontWeight: '700' }}>{s.t}</Text>
                  </Pressable>
                ))}
            </Pressable>
          ) : null}
        </Pressable>
      </Modal>
    </Modal>
  );
}

// "Topluluğa katıl" açıklama penceresi: neyin kimlere görüneceği + kurallar; "Bir daha gösterme" (cihazda).
function KatilPenceresi({ colors, onKapat, onKatil }) {
  const [gosterme, setGosterme] = useState(false);
  return (
    <Pencere colors={colors} onKapat={onKapat}>
      <Text style={{ color: colors.text, fontSize: font.body, fontWeight: '900' }}>Topluluğa katıl</Text>
      <ScrollView style={{ maxHeight: 380, marginTop: spacing.sm }}>
        <Text style={{ color: colors.textMuted, fontSize: font.small, lineHeight: 20 }}>{AKTIF_ET_METNI}</Text>
      </ScrollView>
      <Pressable onPress={() => setGosterme((x) => !x)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: spacing.md }} accessibilityRole="checkbox" accessibilityState={{ checked: gosterme }}>
        <View style={{ width: 20, height: 20, borderRadius: 4, borderWidth: 2, borderColor: colors.accent, backgroundColor: gosterme ? colors.accent : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
          {gosterme ? <Text style={{ color: colors.onAccent || '#fff', fontSize: 12, fontWeight: '900' }}>✓</Text> : null}
        </View>
        <Text style={{ color: colors.text, fontSize: font.small }}>Bir daha gösterme</Text>
      </Pressable>
      <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: spacing.md }}>
        <SmallButton title="Vazgeç" onPress={onKapat} />
        <SmallButton
          title="Katıl"
          filled
          onPress={() => {
            if (gosterme) AsyncStorage.setItem(KATIL_ACIKLAMA_GIZLI, '1').catch(() => {});
            onKatil();
          }}
        />
      </View>
    </Pencere>
  );
}

// Topluluk profilim: fotoğraf (yalnız öğretmenler görür), okul + branş, mesaja kapalı, engellediklerim.
function ProfilPenceresi({ colors, userId, avatar, benim, fotoUrl, onKurulum, onKatil, onKapat, onDegisti, onGizlendi }) {
  const [is, setIs] = useState(false);
  const [kapali, setKapali] = useState(!!(benim && benim.mesajKapali));
  // Topluluktan ayrıl: profil yeniden gizlenir (veri silinmez).
  const cik = () =>
    confirmAction({
      title: 'Topluluktan ayrıl',
      message: 'Profilin yeniden gizlenir: öğretmenler seni üye listesinde göremez, sana mesaj gönderemez; yazdığın mesajlar ve sohbetlerin de onlardan gizlenir (silinmez). Panoları okumaya devam edebilirsin; istediğin zaman yeniden katılabilirsin.',
      ok: 'Ayrıl',
      destructive: true,
      onOk: async () => {
        try {
          await T.toplulukAktifEt(false);
          await onGizlendi();
        } catch (e) {
          notify('Olmadı', e.message);
        }
      },
    });
  const [engelliler, setEngelliler] = useState(null);
  const engellileriGetir = async () => {
    try {
      setEngelliler(await T.toplulukEngellediklerim());
    } catch (e) {
      notify('Olmadı', e.message);
    }
  };
  const fotoSec = async () => {
    setIs(true);
    try {
      const yol = await T.profilFotografiSecYukle(userId);
      if (yol) {
        const eski = benim && benim.foto;
        await T.toplulukFotoKaydet(yol);
        if (eski) T.profilFotografiSil(eski).catch(() => {});
        await onDegisti();
      }
    } catch (e) {
      notify('Fotoğraf yüklenemedi', e.message);
    }
    setIs(false);
  };
  const fotoKaldir = () =>
    confirmAction({
      title: 'Fotoğrafı kaldır',
      message: 'Toplulukta yeniden avatarın görünür.',
      ok: 'Kaldır',
      destructive: true,
      onOk: async () => {
        try {
          const eski = benim && benim.foto;
          await T.toplulukFotoKaydet(null);
          if (eski) T.profilFotografiSil(eski).catch(() => {});
          await onDegisti();
        } catch (e) {
          notify('Olmadı', e.message);
        }
      },
    });
  const kapaliDegis = async (v) => {
    setKapali(v);
    try {
      await T.toplulukMesajAyari(v);
      await onDegisti();
    } catch (e) {
      setKapali(!v);
      notify('Olmadı', e.message);
    }
  };
  return (
    <Pencere colors={colors} onKapat={onKapat}>
      <ScrollView style={{ maxHeight: 600 }} contentContainerStyle={{ padding: spacing.md }}>
        <Text style={{ color: colors.text, fontSize: font.body, fontWeight: '900' }}>Topluluk ayarları</Text>
        <View style={[st.menuSatir, { borderBottomColor: colors.border, paddingHorizontal: 0, flexDirection: 'row', alignItems: 'center' }]}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.text, fontSize: font.small, fontWeight: '800' }}>👥 Topluluğa katıl</Text>
            <Text style={{ color: colors.textFaint, fontSize: font.tiny, marginTop: 2 }}>
              {benim && benim.aktif ? 'Katıldın: öğretmenler seni görür, yazabilir ve mesajlaşabilirsin.' : 'Kapalı: panoları yalnız okursun, kimse seni görmez.'}
            </Text>
          </View>
          <Switch
            value={!!(benim && benim.aktif)}
            onValueChange={(v) => (v ? onKatil() : cik())}
            trackColor={{ true: colors.accent }}
          />
        </View>
        <View style={{ alignItems: 'center', marginVertical: spacing.md }}>
          <Yuz foto={fotoUrl} avatar={avatar} size={96} colors={colors} />
          <View style={{ flexDirection: 'row', gap: 8, marginTop: spacing.sm }}>
            <SmallButton title={is ? 'Yükleniyor…' : benim && benim.foto ? 'Fotoğrafı değiştir' : '📷 Fotoğraf koy'} filled disabled={is} onPress={fotoSec} />
            {benim && benim.foto ? <SmallButton title="Kaldır" onPress={fotoKaldir} /> : null}
          </View>
          <Text style={{ color: colors.textFaint, fontSize: font.tiny, marginTop: 6, textAlign: 'center' }}>
            Fotoğrafını yalnız topluluktaki öğretmenler görür; öğrenciler ve veliler görmez.
          </Text>
        </View>
        <Pressable onPress={onKurulum} style={[st.menuSatir, { borderBottomColor: colors.border, paddingHorizontal: 0 }]} accessibilityRole="button">
          <Text style={{ color: colors.text, fontSize: font.small, fontWeight: '700' }}>
            🏫 {(benim && benim.okulAdi) || 'Okul seçilmedi'}
            {benim && benim.brans ? ` · ${bransAdi(benim.brans)}` : ''} ›
          </Text>
          {benim && (benim.ilce || benim.il) ? <Text style={{ color: colors.textFaint, fontSize: font.tiny, marginTop: 2 }}>{[benim.ilce, benim.il].filter(Boolean).join(' · ')}</Text> : null}
        </Pressable>
        <View style={[st.menuSatir, { borderBottomColor: colors.border, paddingHorizontal: 0, flexDirection: 'row', alignItems: 'center' }]}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.text, fontSize: font.small, fontWeight: '700' }}>🔕 Mesaja kapalı</Text>
            <Text style={{ color: colors.textFaint, fontSize: font.tiny, marginTop: 2 }}>Açıksa kimse sana yeni sohbet mesajı gönderemez.</Text>
          </View>
          <Switch value={kapali} onValueChange={kapaliDegis} trackColor={{ true: colors.accent }} />
        </View>
        <Pressable
          onPress={async () => {
            if (!(await T.moderatoreYaz('Okul uygulaması: geri bildirim / moderatör'))) notify('E-posta açılamadı', `Bize ${T.MODERATOR_EPOSTA} adresinden yazabilirsin.`);
          }}
          style={[st.menuSatir, { borderBottomColor: colors.border, paddingHorizontal: 0 }]}
          accessibilityRole="button"
        >
          <Text style={{ color: colors.text, fontSize: font.small, fontWeight: '700' }}>✉️ Moderatöre yaz / geri bildirim ›</Text>
          <Text style={{ color: colors.textFaint, fontSize: font.tiny, marginTop: 2 }}>Şikâyet, öneri ya da uygulamayla ilgili görüşün için: {T.MODERATOR_EPOSTA}</Text>
        </Pressable>
        <Pressable onPress={engellileriGetir} style={[st.menuSatir, { paddingHorizontal: 0 }]} accessibilityRole="button">
          <Text style={{ color: colors.text, fontSize: font.small, fontWeight: '700' }}>⛔ Engellediklerim ›</Text>
        </Pressable>
        {engelliler ? (
          engelliler.length ? (
            engelliler.map((e) => (
              <View key={e.user_id} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 4 }}>
                <Text style={{ color: colors.text, fontSize: font.small, flex: 1 }}>{e.ad || 'Öğretmen'}</Text>
                <SmallButton
                  title="Engeli kaldır"
                  onPress={async () => {
                    try {
                      await T.toplulukEngelKaldir(e.user_id);
                      await engellileriGetir();
                      onDegisti();
                    } catch (er) {
                      notify('Olmadı', er.message);
                    }
                  }}
                />
              </View>
            ))
          ) : (
            <Text style={{ color: colors.textFaint, fontSize: font.small }}>Kimseyi engellemedin.</Text>
          )
        ) : null}
        <SmallButton title="Kapat" onPress={onKapat} style={{ alignSelf: 'flex-end', marginTop: spacing.md }} />
      </ScrollView>
    </Pencere>
  );
}

const st = StyleSheet.create({
  satir: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: spacing.sm },
  kutu: { minHeight: 70, borderWidth: 1, borderRadius: radius.sm, padding: spacing.sm, fontSize: font.body, textAlignVertical: 'top' },
  ort: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', alignItems: 'center', justifyContent: 'center', padding: spacing.md },
  pencere: { width: '100%', maxWidth: 440, borderRadius: radius.md, borderWidth: 1, overflow: 'hidden' },
  menuSatir: { paddingVertical: 14, paddingHorizontal: spacing.md, borderBottomWidth: StyleSheet.hairlineWidth },
  uyeSerit: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: radius.md, padding: spacing.sm, marginBottom: spacing.sm },
  uyeSatir: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, paddingHorizontal: spacing.md, borderTopWidth: StyleSheet.hairlineWidth },
  rozet: { position: 'absolute', top: -4, right: -8, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, alignItems: 'center', justifyContent: 'center' },
  rozetSabit: { minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, alignItems: 'center', justifyContent: 'center' },
  balon: { maxWidth: '80%', borderRadius: 14, paddingVertical: 8, paddingHorizontal: 12 },
  alinti: { borderLeftWidth: 3, borderRadius: 6, paddingVertical: 4, paddingHorizontal: 8, marginBottom: 4 },
  yanitCubuk: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: spacing.sm, paddingTop: spacing.sm, borderTopWidth: StyleSheet.hairlineWidth },
  menuArka: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'center', alignItems: 'center', padding: spacing.lg },
  menuKutu: { width: '100%', maxWidth: 360, borderRadius: radius.md || 14, borderWidth: 1, padding: spacing.md },
  sohbetBas: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: spacing.sm, borderBottomWidth: StyleSheet.hairlineWidth },
  sohbetAlt: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, padding: spacing.sm, borderTopWidth: StyleSheet.hairlineWidth },
  sohbetKutu: { flex: 1, maxHeight: 120, minHeight: 40, borderWidth: 1, borderRadius: radius.sm, paddingHorizontal: spacing.sm, paddingVertical: 8, fontSize: font.body },
});
