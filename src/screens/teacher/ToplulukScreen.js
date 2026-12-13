// Öğretmen topluluğu (2026-12-11, DENEME — sunucu: migration 20261211000000 + 20261211010000, yalnız deneme sunucusunda).
// Kurulum: okul (MEB listesi, kurum kodu) + BRANŞ → öğretmenin zümresi belli olur. Dört pano (aynı branş):
// 🏫 Okul zümresi · 📍 İlçe zümresi · 🗺️ İl zümresi (hepsi aynı branş) · 🌍 Tüm branşlar (bütün branşların öğretmenleri). Her panoda üye listesi ("zümrende kimler var").
// Bir öğretmenin adına / resmine dokununca profili: ✉️ Mesaj gönder (birebir sohbet), Engelle / Engeli kaldır, Bildir.
// "Bana mesaj gönderilmesin" (mesaja kapalı) topluluk profilinde. Yalnız yazı; bağlantı, resim, video yok.
// Profil fotoğrafını yalnız öğretmenler görür. App Store 1.2: kurallar, Bildir (pano + sohbet + profil), Engelle.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, ScrollView, Pressable, Modal, StyleSheet, ActivityIndicator, Switch } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { spacing, font, radius } from '../../theme';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { useRole } from '../../context/RoleContext';
import { BRANCHES, branchOf } from '../../data/branches';
import { PLATE_OF } from '../../data/mapFeatures';
import { ilceleriOf, okullariYukle } from '../../data/ilceler';
import { loadDocInfo, saveDocInfo } from '../../teacher/docs';
import { Header, Card, SmallButton, confirmAction, notify } from '../../teacher/ui';
import ListedenSec from '../../teacher/ListedenSec';
import SohbetPenceresi, { Yuz, GrupResmi, listeZamani } from '../../teacher/SohbetPenceresi';
import { useTeacherProfile } from '../../teacher/profile';
import * as T from '../../teacher/topluluk';

const ILLER = Object.keys(PLATE_OF).sort((a, b) => a.localeCompare(b, 'tr'));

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

// Okul + branş ilk kez kaydedilirken gösterilen açıklama + kurallar (App Store 1.2). "Kaydet ve katıl" = kuralların kabulü.
// 2026-12-13 kullanıcı kararı: ayrı "Topluluğa katıl" adımı yok, okulunu seçen öğretmen görünür olur; ders programı ve 7 gün şartı kaldırıldı.
const KATIL_METNI = [
  'Kaydettiğinde adın, okulun, ilçen, ilin, branşın ve topluluk fotoğrafın (koyarsan) öbür ÖĞRETMENLERE görünür; zümre gruplarında yazabilir, öğretmenlerle mesajlaşabilirsin. Öğrenciler ve veliler topluluğu hiç göremez.',
  'Grup mesajını o gruptaki bütün öğretmenler, birebir mesajı yalnız o öğretmen görür. Sana mesaj gönderilmesini ⚙️ Topluluk ayarlarındaki "Mesaj" ile kapatabilir, "Toplulukta görün"ü kapatıp gizlenebilirsin.',
  'Kurallar: saygılı ve meslektaşça yaz; öğrenci ve veli adı ya da kimliği yazma; hakaret, küfür, ayrımcılık, siyasi propaganda, reklam ve kişisel bilgi paylaşımı yasaktır; bağlantı, resim, dosya paylaşılmaz. Uygunsuz içeriği "Bildir"le bildir, istemediğin kişiyi engelle; kurala uymayan içerik ve hesap kaldırılır. "Kaydet ve katıl" dersen bu kuralları kabul etmiş olursun.',
].join('\n\n');
const bransAdi = (id) => (id && branchOf(id) ? branchOf(id).name : id || '');

// Grup sohbetlerinin görünümü: resim rengi ve adı (WhatsApp'taki grup listesi gibi).
const GRUP_RENK = { okul: '#2E8B57', ilce: '#D9822B', il: '#2E86C1', turkiye: '#8E44AD' };
const GORULDU = (k) => `@ingapp/topluluk/goruldu/${k}`;
const mesajZamani = (m) => new Date(m.created_at).getTime();

export default function ToplulukScreen({ navigation }) {
  const { colors } = useTheme();
  const auth = useAuth();
  const userId = auth.user ? auth.user.id : null;
  const { branchId } = useRole();
  const { profile } = useTeacherProfile();

  const [benim, setBenim] = useState(null); // { okulKodu, okulAdi, il, ilce, brans, foto, kurallar, mesajKapali }
  const [ozet, setOzet] = useState({}); // kanal → { son, okunmamis, hata }
  const [sohbetListe, setSohbetListe] = useState([]); // birebir sohbetler
  const [sohbetFoto, setSohbetFoto] = useState({});
  const [listeYukleniyor, setListeYukleniyor] = useState(false);
  const [hata, setHata] = useState('');
  const [benimFoto, setBenimFoto] = useState(null);
  const goruldu = useRef({}); // kanal → son görülen mesajın zamanı (ms), cihazda
  // Pencereler
  const [grup, setGrup] = useState(null); // açık grup sohbeti (kanal)
  const [grupAcilis, setGrupAcilis] = useState(null); // açılıştaki "son görülen" (okunmamış çizgisi için)
  const [grupUyeler, setGrupUyeler] = useState([]);
  const [grupIsimsiz, setGrupIsimsiz] = useState([]); // [{ il, brans, sayi }] — yalnız il zümresi ve Tüm branşlar
  const isimsizSayi = grupIsimsiz.reduce((t, x) => t + (x.sayi || 0), 0);
  const [kurulum, setKurulum] = useState(false);
  const [profilAcik, setProfilAcik] = useState(false);
  const [uyelerAcik, setUyelerAcik] = useState(false);
  const [uye, setUye] = useState(null); // profili açılan öğretmenin kimliği
  const [sohbet, setSohbet] = useState(null); // { id, ad, avatar, foto }

  // Kilitli: 90 günlük deneme süresi doldu, 7 gün kullanım yok → panolar kapalı (aktif ama görünmez).
  const kilitli = !!(benim && benim.aktif && benim.kilitli);
  const aktif = !!(benim && benim.aktif) && !kilitli;
  // Okul + branş seçilmişse gruplar OKUNUR (katılmadan da); yazmak / sohbet yalnız katılınca (aktif).
  const tam = !!(benim && !kilitli && benim.okulKodu && benim.brans && benim.il);
  // Grup adı (WhatsApp'taki grup adı gibi).
  const grupAdi = (k) =>
    k === 'okul' ? 'Okul zümresi' : k === 'ilce' ? `${(benim && benim.ilce) || ''} ilçe zümresi` : k === 'il' ? `${(benim && benim.il) || ''} il zümresi` : 'Tüm branşlar';
  const grupAciklama = (k) =>
    k === 'turkiye' ? 'Türkiye · bütün branşların öğretmenleri' : `${k === 'okul' ? (benim && benim.okulAdi) || 'Okulun' : k === 'ilce' ? `${(benim && benim.ilce) || ''} ilçesi` : `${(benim && benim.il) || ''} ili`} · ${bransAdi(benim && benim.brans)}`;
  // Mesajın altındaki "~ ..." bilgisi: okul grubunda yok, ilçe / il grubunda okul, tüm branşlarda branş + il.
  const altBilgi = (k, m) => (k === 'okul' ? '' : k === 'turkiye' ? [bransAdi(m.brans), m.il].filter(Boolean).join(' · ') : m.okul_adi || '');

  const benimiYukle = useCallback(async () => {
    if (!userId) return;
    try {
      const b = await T.toplulukBenim();
      setBenim(b);
      T.sayacBayragi(b.aktif && !b.dogrulandi);
      if (b.aktif && !b.dogrulandi) T.kullanimiBildir();
      if (b.foto) T.fotoAdresleri([b.foto]).then((a) => setBenimFoto(a[b.foto] || null)).catch(() => {});
      else setBenimFoto(null);
    } catch (e) {
      // Topluluk fonksiyonları sunucuda yoksa sonsuz bekleme yerine açıklama.
      const m = String((e && (e.code || '') + ' ' + (e.message || '')) || '');
      setHata(/PGRST202|Could not find the function|404/.test(m) ? 'kurulu-degil' : (e && e.message) || 'Topluluk açılamadı.');
    }
  }, [userId]);

  // Sohbet listesi: dört grubun son mesajı + okunmamış sayısı (cihazdaki "son görülen"e göre) ve birebir sohbetler.
  const listeyiYukle = useCallback(async () => {
    if (!userId || !tam) return;
    setListeYukleniyor(true);
    try {
      const kayitli = await AsyncStorage.multiGet(T.SEVIYELER.map((s) => GORULDU(s.id))).catch(() => []);
      (kayitli || []).forEach(([k, v]) => {
        const kanal = k.split('/').pop();
        if (v && !(goruldu.current[kanal] > Number(v))) goruldu.current[kanal] = Number(v);
      });
    } catch (e) {}
    const sonuc = {};
    await Promise.all(
      T.SEVIYELER.map(async (s) => {
        try {
          const l = await T.toplulukAkis(s.id, null, 50);
          const g = goruldu.current[s.id] || 0;
          sonuc[s.id] = { son: l[0] || null, okunmamis: l.filter((m) => !m.benim && !m.silindi && mesajZamani(m) > g).length };
        } catch (e) {
          if (T.profilYokMu(e)) setKurulum(true);
          if (/dogrulama-bekliyor|aktif-degil/.test(String(e && e.message))) benimiYukle();
          sonuc[s.id] = { son: null, okunmamis: 0, hata: e.message };
        }
      })
    );
    setOzet(sonuc);
    if (aktif) {
      try {
        const l = await T.sohbetlerim();
        setSohbetListe(l);
        const a = await T.fotoAdresleri(l.map((x) => x.foto));
        setSohbetFoto(a);
      } catch (e) {
        setSohbetListe([]);
      }
    } else setSohbetListe([]);
    setListeYukleniyor(false);
  }, [userId, tam, aktif, benimiYukle]);

  useEffect(() => {
    benimiYukle();
  }, [benimiYukle]);
  useEffect(() => {
    listeyiYukle();
  }, [listeyiYukle]);
  // Liste açıkken yarım dakikada bir yenilenir (bir sohbet açıkken o kendini yeniler).
  useEffect(() => {
    if (grup || sohbet) return undefined;
    const z = setInterval(listeyiYukle, 30000);
    return () => clearInterval(z);
  }, [listeyiYukle, grup, sohbet]);

  // Grubu aç: o anki "son görülen" okunmamış çizgisi için saklanır; üyeler başlık için yüklenir.
  const grubuAc = (k) => {
    setGrupAcilis(goruldu.current[k] || null);
    setGrupUyeler([]);
    setGrupIsimsiz([]);
    setGrup(k);
    T.toplulukUyeler(k)
      .then((u) => setGrupUyeler(u))
      .catch(() => {});
    T.isimsizler(k).then(setGrupIsimsiz);
  };
  const grubuKapat = () => {
    setGrup(null);
    setUyelerAcik(false);
    setUye(null);
    listeyiYukle();
  };
  const sohbetiKapat = () => {
    setSohbet(null);
    setUye(null);
    listeyiYukle();
  };
  const grupGoruldu = useCallback((k, ts) => {
    const t = new Date(ts).getTime();
    if (!(t > (goruldu.current[k] || 0))) return;
    goruldu.current[k] = t;
    AsyncStorage.setItem(GORULDU(k), String(t)).catch(() => {});
  }, []);
  const grupYukle = useCallback(
    async (k) => {
      const l = (await T.toplulukAkis(k, null, 100)).slice().reverse();
      const a = await T.fotoAdresleri(l.map((m) => m.foto)).catch(() => ({}));
      return l.map((m) => ({ ...m, foto: m.foto ? a[m.foto] : null, alt: altBilgi(k, m) }));
    },
    // altBilgi yalnız sabit yardımcıları kullanır
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  // Toplulukta yeniden görün (topluluk ayarlarından, gizlenmiş öğretmen için).
  const katil = async () => {
    try {
      await T.toplulukAktifEt(true);
      await benimiYukle();
      listeyiYukle();
    } catch (e) {
      notify('Olmadı', e.message);
    }
  };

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

  const fotoUrl = benimFoto;

  // Profil ve üye listesi pencereleri: sohbet açıksa onun İÇİNDE açılır (pencere üstüne pencere), değilse ekranda.
  const ekPencereler = (
    <>
      {uyelerAcik && grup ? (
        <Uyeler
          colors={colors}
          baslik={`${grupAdi(grup)} · ${grupAciklama(grup)}`}
          uyeler={grupUyeler}
          isimsiz={grupIsimsiz}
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
            if (sohbet && sohbet.id === o.id) return;
            setGrup(null);
            setUyelerAcik(false);
            setSohbet(o);
          }}
          onDegisti={listeyiYukle}
        />
      ) : null}
    </>
  );

  const satirSon = (k) => {
    const o = ozet[k];
    if (!o) return listeYukleniyor ? 'Yükleniyor…' : '';
    if (o.hata) return o.hata;
    if (!o.son) return 'Henüz mesaj yok';
    const kim = o.son.benim ? 'Sen' : (o.son.ad || 'Öğretmen').split(' ')[0];
    return `${kim}: ${o.son.silindi ? '🚫 Bu mesaj silindi' : o.son.metin}`;
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Header
        title="Öğretmen topluluğu"
        subtitle={tam ? `${bransAdi(benim.brans)} · ${benim.okulAdi || ''}` : kilitli ? 'Erişim askıda' : 'Zümreni belirle'}
        onBack={() => navigation.goBack()}
        right={
          <Pressable onPress={() => setProfilAcik(true)} hitSlop={8} accessibilityRole="button" accessibilityLabel="Topluluk ayarları">
            <Text style={{ fontSize: 24 }}>⚙️</Text>
          </Pressable>
        }
      />
      <ScrollView contentContainerStyle={{ paddingBottom: spacing.xxl }} keyboardShouldPersistTaps="handled">
        <View style={{ paddingHorizontal: spacing.md, paddingTop: spacing.sm }}>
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
          {kilitli ? (
            <Card>
              <Text style={{ color: colors.text, fontSize: font.body, fontWeight: '900' }}>⏸️ Topluluk erişimin askıda</Text>
              <Text style={{ color: colors.textMuted, fontSize: font.small, marginTop: 6 }}>
                Topluluk yalnız öğretmenler için. Topluluğa katıldığın ilk 3 ayda uygulamayı (ders programı, plan, sınıf, evrak…) {benim.gerekenGun} farklı günde kullanman gerekiyordu; şu ana kadar {benim.kullanimGun} gün oldu. Uygulamayı kullanmaya devam et: {Math.max(1, benim.gerekenGun - benim.kullanimGun)} gün daha kullandığında erişimin kendiliğinden açılır.
              </Text>
            </Card>
          ) : null}
          {benim && !kilitli && !tam ? (
            <Card>
              <Text style={{ color: colors.text, fontSize: font.body, fontWeight: '900' }}>Zümreni belirle</Text>
              <Text style={{ color: colors.textMuted, fontSize: font.small, marginTop: 4 }}>
                Okulunu ve branşını seç. Okulundaki, ilçendeki ve ilindeki aynı branş öğretmenleriyle zümre gruplarında buluşursun.
              </Text>
              <SmallButton title="Okulumu ve branşımı seç" filled onPress={() => setKurulum(true)} style={{ marginTop: spacing.md, alignSelf: 'flex-start' }} />
            </Card>
          ) : null}
          {tam && !aktif ? (
            <Pressable onPress={() => setProfilAcik(true)} style={[st.uyeSerit, { backgroundColor: colors.card, borderColor: colors.border }]} accessibilityRole="button">
              <Text style={{ color: colors.textMuted, fontSize: font.small, flex: 1 }}>
                👀 Gizlisin; kimse seni görmüyor. Yazmak için ⚙️ Topluluk ayarları → <Text style={{ fontWeight: '800', color: colors.text }}>Toplulukta görün</Text> ›
              </Text>
            </Pressable>
          ) : null}
        </View>

        {tam ? (
          <View style={[st.liste, { backgroundColor: colors.card, borderColor: colors.border }]}>
            {/* Gruplar (WhatsApp'taki grup satırları gibi) */}
            {T.SEVIYELER.map((s, i) => {
              const o = ozet[s.id] || {};
              return (
                <Pressable key={s.id} onPress={() => grubuAc(s.id)} style={({ pressed }) => [st.sohbetSatir, pressed ? { backgroundColor: colors.cardSoft } : null]} accessibilityRole="button" accessibilityLabel={`${grupAdi(s.id)} grubu${o.okunmamis ? `, ${o.okunmamis} okunmamış` : ''}`}>
                  <GrupResmi tur={s.id} simge={s.simge} renk={GRUP_RENK[s.id]} size={50} />
                  <View style={[st.sohbetOrta, i ? { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border } : null]}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <Text style={{ color: colors.text, fontSize: 16, fontWeight: '800', flex: 1 }} numberOfLines={1}>{grupAdi(s.id)}</Text>
                      <Text style={{ color: o.okunmamis ? colors.accent : colors.textFaint, fontSize: 12, fontWeight: o.okunmamis ? '800' : '400' }}>{o.son ? listeZamani(o.son.created_at) : ''}</Text>
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
                      <Text style={{ color: colors.textMuted, fontSize: 14, flex: 1 }} numberOfLines={1}>{satirSon(s.id)}</Text>
                      {o.okunmamis ? (
                        <View style={[st.rozetSabit, { backgroundColor: colors.accent }]}>
                          <Text style={{ color: colors.onAccent || '#fff', fontSize: 11, fontWeight: '900' }}>{o.okunmamis > 99 ? '99+' : o.okunmamis}</Text>
                        </View>
                      ) : null}
                    </View>
                  </View>
                </Pressable>
              );
            })}
            {/* Birebir sohbetler */}
            {aktif && sohbetListe.length ? (
              <>
                <Text style={[st.bolum, { color: colors.textFaint, borderTopColor: colors.border }]}>SOHBETLER</Text>
                {sohbetListe.map((s, i) => (
                  <Pressable
                    key={s.diger}
                    onPress={() => setSohbet({ id: s.diger, ad: s.ad, avatar: s.avatar, foto: s.foto ? sohbetFoto[s.foto] : null })}
                    style={({ pressed }) => [st.sohbetSatir, pressed ? { backgroundColor: colors.cardSoft } : null]}
                    accessibilityRole="button"
                  >
                    <Yuz foto={s.foto ? sohbetFoto[s.foto] : null} avatar={s.avatar} size={50} colors={colors} />
                    <View style={[st.sohbetOrta, i ? { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border } : null]}>
                      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <Text style={{ color: colors.text, fontSize: 16, fontWeight: '800', flex: 1 }} numberOfLines={1}>{s.ad || 'Öğretmen'}</Text>
                        <Text style={{ color: s.okunmamis ? colors.accent : colors.textFaint, fontSize: 12, fontWeight: s.okunmamis ? '800' : '400' }}>{listeZamani(s.son_at)}</Text>
                      </View>
                      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
                        <Text style={{ color: colors.textMuted, fontSize: 14, flex: 1 }} numberOfLines={1}>
                          {s.son_benim ? 'Sen: ' : ''}
                          {s.son_metin === '-' ? '🚫 Bu mesaj silindi' : s.son_metin}
                        </Text>
                        {s.okunmamis ? (
                          <View style={[st.rozetSabit, { backgroundColor: colors.accent }]}>
                            <Text style={{ color: colors.onAccent || '#fff', fontSize: 11, fontWeight: '900' }}>{s.okunmamis}</Text>
                          </View>
                        ) : null}
                      </View>
                    </View>
                  </Pressable>
                ))}
              </>
            ) : null}
          </View>
        ) : null}
      </ScrollView>

      {grup ? (
        <SohbetPenceresi
          colors={colors}
          grup
          baslik={{
            ad: grupAdi(grup),
            alt: grupUyeler.length
              ? (grupUyeler.length > 12
                  ? `${grupUyeler.length >= 300 ? '300+' : grupUyeler.length} öğretmen · grup bilgisi için dokun`
                  : grupUyeler.map((u) => (u.benim ? 'Sen' : (u.ad || 'Öğretmen').split(' ')[0])).join(', ')) +
                (isimsizSayi ? ` +${isimsizSayi} öğretmen` : '')
              : isimsizSayi
                ? `${isimsizSayi} öğretmen · grup bilgisi için dokun`
                : grupAciklama(grup),
            tur: grup,
            simge: (T.SEVIYELER.find((s) => s.id === grup) || {}).simge,
            renk: GRUP_RENK[grup],
            onPress: () => setUyelerAcik(true),
          }}
          yukle={() => grupYukle(grup)}
          yazabilir={aktif}
          yazamazNotu="👀 Gizlisin. Yazmak için ⚙️ Topluluk ayarları → Toplulukta görün"
          onYazamazBas={() => {
            grubuKapat();
            setProfilAcik(true);
          }}
          islev={() => ({ yanit: T.panoIslevVar && aktif, duzenle: T.panoIslevVar && aktif, bendenSil: T.panoIslevVar, herkestenSil: true, bildir: true, ozel: aktif })}
          bildirMetni={BILDIR_METNI}
          onGonder={(m, y) => T.toplulukYaz(grup, m, y)}
          onDuzenle={(id, m) => T.toplulukDuzenle(id, m)}
          onSil={(m, herkesten) => T.toplulukSil(m.id, herkesten)}
          onBildir={async (m) => {
            await T.toplulukBildir(m.id);
            setTimeout(() => bildirildi('pano mesajı', m.id), 300);
          }}
          onProfil={(id) => setUye(id)}
          onOzel={(m) => {
            setGrup(null);
            setSohbet({ id: m.user_id, ad: m.ad, avatar: m.avatar, foto: m.foto });
          }}
          sonGoruldu={grupAcilis}
          onGoruldu={(ts) => grupGoruldu(grup, ts)}
          bosMetin={aktif ? (grup === 'turkiye' ? 'Bu grupta bütün branşların öğretmenleri var. İlk mesajı sen yaz.' : 'Bu grupta zümrendeki öğretmenler var. İlk mesajı sen yaz.') : 'Bu grupta henüz mesaj yok.'}
          onKapat={grubuKapat}
        >
          {ekPencereler}
        </SohbetPenceresi>
      ) : sohbet ? (
        <Sohbet colors={colors} kisi={sohbet} onKapat={sohbetiKapat} onProfil={() => setUye(sohbet.id)}>
          {ekPencereler}
        </Sohbet>
      ) : (
        ekPencereler
      )}
      {kurulum ? (
        <Kurulum
          colors={colors}
          benim={benim}
          ilk={!tam}
          varsayilanBrans={branchId}
          onKapat={() => setKurulum(false)}
          onKaydet={async (p) => {
            try {
              const ilk = !tam;
              await T.toplulukProfilKaydet(p);
              // İlk kez okul + branş seçen öğretmen hemen görünür olur (ayrı "katıl" adımı yok). Gizlenmiş öğretmen okulunu
              // değiştirince gizli kalır.
              if (ilk) await T.toplulukAktifEt(true);
              setKurulum(false);
              await benimiYukle();
            } catch (e) {
              notify('Kaydedilemedi', e.message);
            }
          }}
        />
      ) : null}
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
            katil();
          }}
          onKapat={() => setProfilAcik(false)}
          onGizlendi={async () => {
            setProfilAcik(false);
            await benimiYukle();
            listeyiYukle();
          }}
          onDegisti={async () => {
            await benimiYukle();
            listeyiYukle();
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

// Kurulum: il → ilçe → okul (MEB listesi, kurum kodu şart) + BRANŞ. Okul bilgilerinden önceden dolar; seçilen okul
// Okul bilgilerine de yazılır. Branş varsayılan olarak öndeki ders.
function Kurulum({ colors, benim, ilk, varsayilanBrans, onKapat, onKaydet }) {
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
        {ilk ? (
          <Text style={{ color: colors.textMuted, fontSize: font.tiny, lineHeight: 18, marginTop: spacing.md }}>{KATIL_METNI}</Text>
        ) : null}
        <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: spacing.md }}>
          <SmallButton title="Vazgeç" onPress={onKapat} />
          <SmallButton
            title={ilk ? 'Kaydet ve katıl' : 'Kaydet'}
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
// isimsiz: topluluğa henüz girmemiş, uygulamayı kullanan öğretmenler — ad / okul / fotoğraf yok, dokunulmaz (il zümresi ve Tüm branşlar).
function Uyeler({ colors, baslik, uyeler, isimsiz = [], onSec, onKapat }) {
  const isimsizToplam = isimsiz.reduce((t, x) => t + (x.sayi || 0), 0);
  const isimsizSatirlar = isimsiz.flatMap((x) => Array.from({ length: Math.min(x.sayi || 0, 50) }, (_, i) => ({ k: `${x.il}|${x.brans}|${i}`, il: x.il, brans: x.brans })));
  const [fotolar, setFotolar] = useState({});
  useEffect(() => {
    T.fotoAdresleri(uyeler.map((u) => u.foto)).then(setFotolar).catch(() => {});
  }, [uyeler]);
  return (
    <Pencere colors={colors} onKapat={onKapat}>
      <Text style={{ color: colors.text, fontSize: font.body, fontWeight: '900', padding: spacing.md, paddingBottom: spacing.xs }}>{baslik}</Text>
      <Text style={{ color: colors.textMuted, fontSize: font.tiny, paddingHorizontal: spacing.md, marginBottom: spacing.xs }}>{uyeler.length + isimsizToplam} öğretmen · dokun, profilini gör</Text>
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
        {isimsizSatirlar.length ? (
          <Text style={[st.bolum, { color: colors.textFaint, borderTopColor: colors.border }]}>UYGULAMAYI KULLANAN, HENÜZ KATILMAMIŞ ({isimsizToplam})</Text>
        ) : null}
        {isimsizSatirlar.map((x) => (
          <View key={x.k} style={[st.uyeSatir, { borderTopColor: colors.border }]}>
            <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: colors.border, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: colors.textFaint, fontSize: 18 }}>👤</Text>
            </View>
            <Text style={{ color: colors.textMuted, fontSize: font.small, fontWeight: '700', flex: 1, marginLeft: 10 }} numberOfLines={1}>
              {[x.il, (branchOf(x.brans) && branchOf(x.brans).short) || bransAdi(x.brans)].filter(Boolean).join(' · ')} öğretmeni
            </Text>
          </View>
        ))}
        {!uyeler.length && !isimsizToplam ? <Text style={{ color: colors.textMuted, fontSize: font.small, padding: spacing.md }}>Bu zümrede henüz kimse yok.</Text> : null}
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

// Birebir sohbet: WhatsApp gibi ortak pencere (SohbetPenceresi). Başlığa dokununca profil (sohbetin içinde açılır).
function Sohbet({ colors, kisi, onKapat, onProfil, children }) {
  const yukle = useCallback(
    async () => (await T.sohbetMesajlari(kisi.id)).map((m) => ({ ...m, user_id: m.benim ? 'ben' : kisi.id, ad: m.benim ? 'Sen' : kisi.ad, yanit_ad: m.yanit_benim ? 'Sen' : kisi.ad })),
    [kisi.id, kisi.ad]
  );
  return (
    <SohbetPenceresi
      colors={colors}
      baslik={{ ad: kisi.ad || 'Öğretmen', alt: 'profil için dokun', avatar: kisi.avatar, foto: kisi.foto, onPress: onProfil }}
      yukle={yukle}
      islev={{ yanit: true, duzenle: true, bendenSil: true, herkestenSil: true, bildir: true }}
      bildirMetni={BILDIR_METNI}
      onGonder={(m, y) => T.sohbetGonder(kisi.id, m, y)}
      onDuzenle={(id, m) => T.sohbetDuzenle(id, m)}
      onSil={(m, herkesten) => T.sohbetSil(m.id, herkesten)}
      onBildir={async (m) => {
        await T.sohbetBildir(m.id);
        onKapat(); // bildirince karşılıklı engel: sohbet kapanır
        setTimeout(() => bildirildi('sohbet mesajı', m.id), 300);
      }}
      onProfil={onProfil}
      bosMetin="Mesajı yaz. Bu sohbeti yalnız ikiniz görürsünüz."
      onKapat={onKapat}
    >
      {children}
    </SohbetPenceresi>
  );
}

// Topluluk profilim: fotoğraf (yalnız öğretmenler görür), okul + branş, mesaja kapalı, engellediklerim.
function ProfilPenceresi({ colors, userId, avatar, benim, fotoUrl, onKurulum, onKatil, onKapat, onDegisti, onGizlendi }) {
  const [is, setIs] = useState(false);
  const [kapali, setKapali] = useState(!!(benim && benim.mesajKapali));
  // Topluluktan ayrıl: profil yeniden gizlenir (veri silinmez).
  const cik = () =>
    confirmAction({
      title: 'Gizlen',
      message: 'Öğretmenler seni üye listesinde göremez, sana mesaj gönderemez; yazdığın mesajlar ve sohbetlerin de onlardan gizlenir (silinmez). Grupları okumaya devam edebilirsin; istediğin zaman yeniden görünebilirsin.',
      ok: 'Gizlen',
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
            <Text style={{ color: colors.text, fontSize: font.small, fontWeight: '800' }}>👥 Toplulukta görün</Text>
            <Text style={{ color: colors.textFaint, fontSize: font.tiny, marginTop: 2 }}>
              {benim && benim.aktif ? 'Açık: öğretmenler seni görür; yazabilir ve mesajlaşabilirsin.' : 'Kapalı: gizlisin, grupları yalnız okursun.'}
            </Text>
          </View>
          <Switch
            value={!!(benim && benim.aktif)}
            onValueChange={(v) => (v ? onKatil() : cik())}
            trackColor={{ true: colors.accent, false: colors.border }}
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
            <Text style={{ color: colors.text, fontSize: font.small, fontWeight: '700' }}>💬 Mesaj</Text>
            <Text style={{ color: kapali ? colors.danger || '#C0392B' : colors.textFaint, fontSize: font.tiny, marginTop: 2 }}>
              {kapali ? 'Kapalı: kimse sana yeni birebir mesaj gönderemez.' : 'Açık: öğretmenler sana birebir mesaj gönderebilir.'}
            </Text>
          </View>
          {/* Olumlu soru: anahtar AÇIK = mesaj alınır ("Mesaja kapalı" + açık anahtar ters okunuyordu, 2026-12-13). Sunucuda yine mesaj_kapali. */}
          <Switch value={!kapali} onValueChange={(v) => kapaliDegis(!v)} trackColor={{ true: colors.accent, false: colors.border }} />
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
  ort: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', alignItems: 'center', justifyContent: 'center', padding: spacing.md },
  pencere: { width: '100%', maxWidth: 440, borderRadius: radius.md, borderWidth: 1, overflow: 'hidden' },
  menuSatir: { paddingVertical: 14, paddingHorizontal: spacing.md, borderBottomWidth: StyleSheet.hairlineWidth },
  uyeSerit: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: radius.md, padding: spacing.sm, marginBottom: spacing.sm },
  uyeSatir: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, paddingHorizontal: spacing.md, borderTopWidth: StyleSheet.hairlineWidth },
  rozetSabit: { minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 5, alignItems: 'center', justifyContent: 'center', marginLeft: 8 },
  // Sohbet listesi (WhatsApp gibi): resim + ad / son mesaj, sağda saat ve okunmamış sayısı
  liste: { marginHorizontal: spacing.md, marginTop: spacing.xs, borderWidth: StyleSheet.hairlineWidth, borderRadius: radius.md, overflow: 'hidden' },
  sohbetSatir: { flexDirection: 'row', alignItems: 'center', paddingLeft: spacing.md },
  sohbetOrta: { flex: 1, marginLeft: 12, paddingVertical: 12, paddingRight: spacing.md },
  bolum: { fontSize: 12, fontWeight: '800', letterSpacing: 0.5, paddingHorizontal: spacing.md, paddingTop: spacing.md, paddingBottom: 6, borderTopWidth: StyleSheet.hairlineWidth },
});
