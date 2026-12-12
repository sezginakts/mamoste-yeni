// Oturma planı (sınıf ekranının açılış sekmesi): sınıfın krokisi, HEP öğretmen gözüyle — arka sıra üstte, ön sıra,
// öğretmen masası (sağda) ve tahta altta; sağ-sol öğretmenin baktığı gibi. Öğrenciler numara sırasıyla önden arkaya
// yerleşir, yeni eklenen ilk boş yere oturur (oturma.js → yerlesim). Hepsi yalnız cihazda.
//   Normal      — öğrenciye dokun: öğrenci penceresi (PuanPenceresi: Puan ve not | Bilgi); boş sıraya dokun: öğrenci ekle.
//   Düzenleme   — öğrenciye, sonra gideceği yere dokun (doluysa yer değiştirirler); sınıf düzeni ayarı.
//   Sürükleme   — her iki modda: öğrenciyi basılı tut, başka sıraya sürükle, bırak (doluysa yer değiştirirler, boşsa
//                 oraya oturur). RN dokunma sistemiyle (ek paket yok): uzun basınca koltukların ekrandaki yeri ölçülür,
//                 kroki dokunuşu üstlenir (onMoveShouldSetResponderCapture), sınıf ekranının kaydırması kapatılır (onSurukle).
// Sınıf kodu tahtanın üstünde: "TAHTA — K7MQ-4XPA". Koda dokun → kopyalanır; biraz ötedeki 🔄 → onaydan sonra yeni kod
// (kullanıcı kararı 2026-11-23: ayrı kod kartı, açıklama, "Tahtada göster" yok).
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, Pressable, StyleSheet, Modal, Platform } from 'react-native';
import * as Haptics from 'expo-haptics';
import { spacing, font, radius } from '../theme';
import { useTheme } from '../context/ThemeContext';
import { useTeacher } from './TeacherContext';
import { Card, SmallButton, Field, confirmAction, notify, kopyala, formatJoinCode } from './ui';
import { yerlesim, tasi, numaraSirasiyla } from './oturma';
import { AHSAP as AHSAP_TEMEL, useSinif } from './sinifTema';
import OgrenciAvatar from '../components/OgrenciAvatar';
import { KartDama } from '../components/AnaSayfaDekor';

const ad = (s) => s.nk || '';
// Sırada yazan ad: adın tamamı + soyadın baş harfi ("Ali Can Demir" → "Ali Can D."); tek kelimeyse olduğu gibi (2026-12-05).
const siraAdi = (s) => {
  const k = ad(s).trim().split(/\s+/).filter(Boolean);
  if (k.length < 2) return k.join('');
  const bas = (x) => x.charAt(0).toLocaleUpperCase('tr') + '.';
  // İki adı olanda adlardan biri 5 harften uzunsa ilk ad baş harfe iner (2026-12-11, kullanıcı):
  // "Muhammed Mustafa Kaya" → "M. Mustafa K."; kısa adlar tam kalır: "Ali Can Demir" → "Ali Can D.".
  if (k.length > 2 && k.slice(0, -1).some((x) => x.length > 5)) return [...k.slice(0, -2).map(bas), k[k.length - 2], bas(k[k.length - 1])].join(' ');
  return k.slice(0, -1).join(' ') + ' ' + bas(k[k.length - 1]);
};
// Sıranın üstündeki yazı: numara küçük ve soluk üstte, ad büyük (kullanıcı: numara büyük olmuş, ad büyük olsun).
// Uzun ad sığsın (2026-12-11, kullanıcı: telefonda "Muhammed", "Abdulkadir" sıraya sığmıyor, "Mery / em" diye bölünüyordu).
// Telefonda sıra ≈ 40 px: yazı önce küçülür (en çok 8 px'e); kelime yine sığmazsa HECEDEN, ortaya en yakın yerden
// tireyle bölünür ("Abdul-kadir", "Muham-med"). Harf yerinden bölünmez. Genişlik harf harf tahmin edilir (kalın yazıda em).
const EN_KUCUK = 8.5; // telefonda okunabilen en küçük boy (2026-12-11 kullanıcı: önce küçülsün, okunur boydan aşağı inmesin, sonra bölünsün)
// Harf genişlikleri sıradaki gerçek yazıdan ölçüldü (kalın 800: Meryem 4,07 em, Mehmet 4,09, Zeynep 3,60, Muham- 4,15, Abdul- 3,38).
const harfEni = (h) => (/[mwMWĞ]/.test(h) ? 0.9 : /[iıljtfrIİ.'\-]/.test(h) ? 0.38 : /[A-ZÇÖŞÜ]/.test(h) ? 0.72 : 0.62);
const kelimeEni = (k) => [...k].reduce((t, h) => t + harfEni(h), 0);
const UNLU = /[aeıioöuüâîûAEIİOÖUÜÂÎÛ]/;
// Türkçe hece sınırları: iki ünlü arasında tek ünsüz sonraki heceye, iki ünsüz ikiye ayrılır, üç ünsüzde ilk ikisi önceki hecede.
const heceSinirlari = (k) => {
  const unluler = [];
  for (let i = 0; i < k.length; i++) if (UNLU.test(k[i])) unluler.push(i);
  const sinir = [];
  for (let j = 1; j < unluler.length; j++) {
    const arada = unluler[j] - unluler[j - 1] - 1;
    sinir.push(arada <= 1 ? unluler[j] - arada : unluler[j - 1] + 1 + (arada === 2 ? 1 : 2));
  }
  return sinir.filter((i) => i >= 2 && i <= k.length - 2);
};
const bol = (k, sigan) => {
  if (kelimeEni(k) <= sigan) return [k];
  const s = heceSinirlari(k);
  if (!s.length) return [k];
  // Tireli ilk parça da sığmalı: sığanların ortaya en yakını, hiçbiri sığmıyorsa en kısası.
  const sigar = s.filter((x) => kelimeEni(k.slice(0, x) + '-') <= sigan);
  const aday = sigar.length ? sigar : [s[0]];
  const i = aday.reduce((en, x) => (Math.abs(x - k.length / 2) < Math.abs(en - k.length / 2) ? x : en), aday[0]);
  return [k.slice(0, i) + '-', ...bol(k.slice(i), sigan)];
};
const sirayaSigdir = (adi, gen) => {
  const alan = Math.max(20, gen - 5); // kenarlık (2) + iç boşluk (2) + pay (1)
  const sigan = alan / EN_KUCUK; // en küçük yazıda satıra sığan genişlik (em)
  const parcalar = adi.split(/\s+/).flatMap((k) => bol(k, sigan));
  const enUzun = Math.max(0.5, ...parcalar.map(kelimeEni));
  const boy = Math.max(EN_KUCUK, Math.min(12.5, alan / enUzun));
  // 4 satıra sığmıyorsa ikinci adlar baş harfe iner ("Muhammed Mustafa Y." → "Muham-med M. Y.").
  const kel = adi.split(/\s+/);
  if (parcalar.length > 4 && kel.slice(1, -1).some((k) => k.length > 2)) {
    return sirayaSigdir([kel[0], ...kel.slice(1, -1).map((k) => k.charAt(0).toLocaleUpperCase('tr') + '.'), kel[kel.length - 1]].join(' '), gen);
  }
  // Tireli parçalar kendi satırında: '-' sonrası satır kırılsın diye araya satır sonu konur.
  // Satırlar sıranın yüksekliğine de sığmalı (sıra 62, numara satırı ≈ 13): çok satırda yazı biraz küçülür.
  const satir = Math.max(2, parcalar.length);
  const sik = satir > 4;
  const yukseklikBoyu = 47 / (satir * (sik ? 1.02 : 1.15));
  return { metin: parcalar.join(' ').replace(/- /g, '-\n'), boy: Math.min(boy, Math.max(EN_KUCUK, yukseklikBoyu)), satir, sik };
};
function SiraYazisi({ s, AHSAP, gen = 60 }) {
  const adi = siraAdi(s);
  const yazi = sirayaSigdir(adi, gen);
  // Adı yoksa numara bir kez, büyük yazılır.
  if (!adi) {
    return (
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
        {s.avatar ? <OgrenciAvatar value={s.avatar} size={14} /> : null}
        <Text style={{ color: AHSAP.yazi, fontSize: 13, fontWeight: '800', textAlign: 'center' }} numberOfLines={1}>{s.no}</Text>
      </View>
    );
  }
  return (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
        {s.avatar ? <OgrenciAvatar value={s.avatar} size={11} /> : null}
        <Text style={{ fontSize: 9, fontWeight: '700', color: AHSAP.yazi, opacity: 0.6 }}>{s.no}</Text>
      </View>
      {/* Dar sırada her kelime bir satıra düşebilir: 3 satıra izin ver ("Ayşe / Nur / Y.") */}
      <Text style={{ color: AHSAP.yazi, fontSize: yazi.boy, fontWeight: '800', textAlign: 'center', lineHeight: Math.round(yazi.boy * (yazi.sik ? 1.02 : 1.15)), ...(Platform.OS === 'web' ? { wordBreak: 'keep-all', overflowWrap: 'normal' } : null) }} numberOfLines={5}>
        {yazi.metin}
      </Text>
    </>
  );
}
const KORIDOR = 14;
const ARALIK = 4;

// uyarili: öğrenci id kümesi → yerinde ⚠️ (dikkat; nedeni profilde).
export default function OturmaPlani({ classId, renk, uyarili, onOgrenci, onSurukle }) {
  const { colors } = useTheme();
  const SINIF = useSinif(); // karanlıkta zemin/yazı temadan
  const AHSAP = SINIF.ahsap || AHSAP_TEMEL; // sıra renkleri temadan (Ekose) ya da nostaljik sarı formika
  const t = useTeacher();
  const cls = t.getClass(classId);
  const [duzenle, setDuzenle] = useState(false);
  const [secili, setSecili] = useState(null); // düzenlemede taşınacak öğrenci
  const [w, setW] = useState(0);
  const [ekle, setEkle] = useState(null); // { koltuk, no, nk, hata } — boş sıraya öğrenci ekleme
  const [kopyalandi, setKopyalandi] = useState(null); // 'Kopyalandı ✓' | 'Kopyalanamadı' — 1,5 sn
  const [yenileniyor, setYenileniyor] = useState(false);
  // Sürükleme: koltuk ref'leri, ölçülen dikdörtgenler, sürüklenen öğrenci.
  const yerRef = useRef({}); // koltukId → View
  const kutuRef = useRef(null); // krokinin içi (hayalet buna göre konur)
  const olcu = useRef({ kutu: null, yerler: {} });
  const surRef = useRef(null); // { sid, from, tasiniyor }
  const [sur, setSur] = useState(null); // { sid, from, x, y, hedef }
  const kaydirma = (acik) => onSurukle && onSurukle(acik);
  const hedefBul = (x, y) => {
    const ys = olcu.current.yerler;
    return Object.keys(ys).find((k) => {
      const r = ys[k];
      return r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
    }) || null;
  };
  const surBasla = (koltuk, s, e) => {
    const x = e.nativeEvent.pageX;
    const y = e.nativeEvent.pageY;
    surRef.current = { sid: s.id, from: koltuk, hedef: koltuk, tasiniyor: false };
    olcu.current = { kutu: null, yerler: {} };
    if (kutuRef.current) kutuRef.current.measureInWindow((kx, ky) => (olcu.current.kutu = { x: kx, y: ky }));
    Object.entries(yerRef.current).forEach(([k, ref]) => {
      if (ref) ref.measureInWindow((rx, ry, rw, rh) => (olcu.current.yerler[k] = { x: rx, y: ry, w: rw, h: rh }));
    });
    setSecili(null);
    setSur({ sid: s.id, from: koltuk, x, y, hedef: koltuk });
    kaydirma(false);
    // Web (fare / tarayıcı): RN dokunma sistemi fare hareketini krokiye iletmiyor → pencereden dinle.
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const tas = (ev) => {
        const r = surRef.current;
        if (!r) return;
        if (!r.tasiniyor && Math.abs(ev.clientX - x) + Math.abs(ev.clientY - y) < 6) return;
        r.tasiniyor = true;
        ev.preventDefault();
        hareket(ev.clientX, ev.clientY);
      };
      const birak = () => {
        window.removeEventListener('pointermove', tas);
        window.removeEventListener('pointerup', birak);
        window.removeEventListener('pointercancel', iptal);
        if (surRef.current && surRef.current.tasiniyor) bitirRef.current(true);
      };
      const iptal = () => {
        window.removeEventListener('pointermove', tas);
        window.removeEventListener('pointerup', birak);
        window.removeEventListener('pointercancel', iptal);
        bitirRef.current(false);
      };
      window.addEventListener('pointermove', tas, { passive: false });
      window.addEventListener('pointerup', birak);
      window.addEventListener('pointercancel', iptal);
    }
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
  };
  const surBitir = (birak) => {
    const r = surRef.current;
    surRef.current = null;
    if (birak && r && r.hedef && r.hedef !== r.from) t.setOturma(classId, { yer: tasi(plan.yer, r.sid, r.hedef) });
    setSur(null);
    kaydirma(true);
  };
  const bitirRef = useRef(surBitir);
  bitirRef.current = surBitir;
  const hareket = (x, y) => {
    const r = surRef.current;
    if (!r) return;
    r.hedef = hedefBul(x, y);
    setSur((s) => (s ? { ...s, x, y, hedef: r.hedef } : s));
  };
  const kodKopyala = async () => {
    setKopyalandi((await kopyala(formatJoinCode(cls.code))) ? 'Kopyalandı ✓' : 'Kopyalanamadı');
    setTimeout(() => setKopyalandi(null), 1500);
  };
  const kodYenile = () =>
    confirmAction({
      title: 'Kod yenilensin mi?',
      message: 'Eski kod çalışmaz; sınıftaki öğrenciler kalır.',
      ok: 'Tamam',
      onOk: async () => {
        setYenileniyor(true);
        try {
          await t.newJoinCode(classId);
        } catch (e) {
          notify('Kod yenilenemedi', e.message || 'Tekrar dene.');
        }
        setYenileniyor(false);
      },
    });

  const plan = useMemo(() => (cls ? yerlesim(cls) : null), [cls]);
  // Yeni öğrenci / düzen değişikliği: hesaplanan yerleşimi kaydet.
  useEffect(() => {
    if (plan && plan.degisti) t.setOturma(classId, { duzen: plan.duzen, yer: plan.yer });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plan]);

  if (!cls || !plan) return null;
  const { duzen, yer } = plan;
  const koltuktaki = Object.fromEntries(Object.entries(yer).map(([id, k]) => [k, cls.students[id]]));
  const sec = secili && cls.students[secili];
  const ogrenciSayisi = Object.keys(cls.students).length;

  // Ölçüler: bir sıradaki bütün yerler ekrana sığsın.
  const alan = Math.max(0, (w || 360) - 2);
  const yerSayisi = duzen.sutun * duzen.kisi;
  const yerW = Math.max(40, Math.floor((alan - KORIDOR * (duzen.sutun - 1) - ARALIK * (duzen.kisi - 1) * duzen.sutun - 10 * duzen.sutun) / yerSayisi));

  // Öğretmen gözüyle: arka sıra üstte, ön sıra altta; sütunlar ve sıradaki yerler ters.
  const satirlar = [...Array(duzen.sira).keys()].reverse();
  const sutunlar = [...Array(duzen.sutun).keys()].reverse();
  const kisiler = [...Array(duzen.kisi).keys()].reverse();

  const duzenDegis = (patch) => {
    const yeni = { ...duzen, ...patch };
    if (yeni.sira * yeni.sutun * yeni.kisi < ogrenciSayisi) return; // kimse dışarıda kalmasın
    t.setOturma(classId, { duzen: yeni });
  };

  // Boş sıraya dokunmak: o yere yeni öğrenci (numara + ad) — listeye de eklenir.
  const ekleAc = (koltuk) => {
    const enBuyuk = Object.values(cls.students).reduce((m, s) => Math.max(m, parseInt(s.no, 10) || 0), 0);
    setEkle({ koltuk, no: String(enBuyuk + 1), nk: '', hata: null });
  };
  const ekleKaydet = () => {
    const r = t.addStudentAt(classId, ekle.no, ekle.nk, ekle.koltuk);
    if (r.hata) setEkle({ ...ekle, hata: r.hata });
    else setEkle(null);
  };

  const dokun = (koltuk) => {
    const s = koltuktaki[koltuk];
    if (!duzenle) {
      if (s) onOgrenci(s);
      else ekleAc(koltuk);
      return;
    }
    if (!secili) {
      if (s) setSecili(s.id);
      else ekleAc(koltuk);
      return;
    }
    if (s && s.id === secili) {
      setSecili(null);
      return;
    }
    t.setOturma(classId, { yer: tasi(yer, secili, koltuk) });
    setSecili(null);
  };

  return (
    <View>
      <View style={st.ust}>
        <Text style={{ color: SINIF.soluk, fontSize: font.tiny, flex: 1 }}>
          {!duzenle
            ? 'Öğrenciye dokun: puan, not, bilgi · Basılı tutup sürükle: yerini değiştir · Boş sıraya dokun: öğrenci ekle'
            : secili
            ? `${sec ? `${sec.no} ${ad(sec)}` : ''} seçili — gideceği yere dokun (doluysa yer değiştirirler).`
            : 'Öğrenciyi sürükle ya da önce öğrenciye, sonra gideceği yere dokun.'}
        </Text>
        <SmallButton title={duzenle ? '✓ Bitti' : '✏️ Yerleri düzenle'} filled={duzenle} color={SINIF.duvar} onPress={() => (setDuzenle(!duzenle), setSecili(null))} />
      </View>

      <View style={[st.oda, { backgroundColor: SINIF.oda || SINIF.zemin, borderColor: SINIF.duvar }, SINIF.dama && { paddingTop: spacing.sm + 10 }]}>
        {SINIF.dama ? <KartDama tema={SINIF.dama} yaricap={radius.lg - 2} /> : null}
      <View
        ref={kutuRef}
        onLayout={(e) => setW(e.nativeEvent.layout.width)}
        // Uzun basıştan sonra parmak kıpırdayınca dokunuşu kroki üstlenir (Pressable bırakır).
        onMoveShouldSetResponderCapture={() => Platform.OS !== 'web' && !!surRef.current}
        onResponderGrant={() => {
          if (surRef.current) surRef.current.tasiniyor = true;
          return true; // yerel kaydırma araya girmesin
        }}
        onResponderMove={(e) => hareket(e.nativeEvent.pageX, e.nativeEvent.pageY)}
        onResponderRelease={() => surBitir(true)}
        onResponderTerminate={() => surBitir(false)}
        onResponderTerminationRequest={() => !surRef.current}
        style={Platform.OS === 'web' ? { userSelect: 'none' } : null}
      >
        {satirlar.map((r) => (
          <View key={r} style={[st.satir, { marginBottom: spacing.sm }]}>
            {sutunlar.map((c, ci) => (
              <View key={c} style={[st.masa, { borderColor: AHSAP.kenar, borderBottomColor: AHSAP.demir, backgroundColor: AHSAP.tabla, marginLeft: ci ? KORIDOR : 0 }]}>
                {kisiler.map((k, ki) => {
                  const id = `${r}-${c}-${k}`;
                  const s = koltuktaki[id];
                  const on = s && s.id === secili;
                  const tasinan = sur && s && s.id === sur.sid; // sürüklenenin eski yeri soluk
                  const hedef = sur && sur.hedef === id && sur.from !== id; // bırakılacak yer vurgulu
                  return (
                    <Pressable
                      key={k}
                      ref={(r) => (yerRef.current[id] = r)}
                      onPress={() => dokun(id)}
                      onLongPress={s ? (e) => surBasla(id, s, e) : undefined}
                      delayLongPress={350}
                      // Uzun bastı ama kıpırdatmadan bıraktı: sürükleme iptal.
                      onPressOut={() => {
                        if (surRef.current && !surRef.current.tasiniyor) surBitir(false);
                      }}
                      style={[
                        st.yer,
                        {
                          width: yerW,
                          marginLeft: ki ? ARALIK : 0,
                          borderColor: on || hedef ? colors.accent : s ? AHSAP.oturakKenar : AHSAP.kenar + '99',
                          borderWidth: on || hedef ? 2.5 : 1,
                          backgroundColor: on || hedef ? colors.accent + '33' : s ? AHSAP.oturak : AHSAP.bos,
                          borderStyle: s || hedef ? 'solid' : 'dashed',
                          opacity: tasinan ? 0.35 : 1,
                        },
                      ]}
                      accessibilityRole="button"
                      accessibilityLabel={s ? `${s.no} ${ad(s)}` : 'Boş yer'}
                    >
                      {s ? (
                        <>
                          <SiraYazisi s={s} AHSAP={AHSAP} gen={yerW} />
                          {!duzenle && uyarili && uyarili.has(s.id) ? <Text style={st.isaretAlt}>⚠️</Text> : null}
                        </>
                      ) : (
                        <Text style={{ color: AHSAP.soluk, fontSize: 16 }}>＋</Text>
                      )}
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </View>
        ))}

        {/* Sürüklenen öğrenci parmağın altında */}
        {sur && olcu.current.kutu && cls.students[sur.sid] ? (
          <View
            pointerEvents="none"
            style={[
              st.yer,
              st.hayalet,
              {
                width: yerW,
                left: sur.x - olcu.current.kutu.x - yerW / 2,
                top: sur.y - olcu.current.kutu.y - 31,
                borderColor: colors.accent,
                backgroundColor: AHSAP.oturak,
              },
            ]}
          >
            <SiraYazisi s={cls.students[sur.sid]} AHSAP={AHSAP} gen={yerW} />
          </View>
        ) : null}

        {/* Ön taraf: öğretmen masası sağda, altında tahta */}
        <View style={st.masaSatiri}>
          <View style={[st.ogretmenMasasi, { borderColor: AHSAP.kenar, borderBottomColor: AHSAP.demir, backgroundColor: AHSAP.tabla }, SINIF.dama && { overflow: 'hidden' }]}>
            {SINIF.dama ? <KartDama tema={SINIF.dama} yaricap={0} /> : null}
            <Text style={{ color: AHSAP.yazi, fontWeight: '800', fontSize: font.tiny, marginTop: SINIF.dama ? 8 : 0 }}>🧑‍🏫 Öğretmen masası</Text>
          </View>
        </View>
        <View style={[st.tahta, { backgroundColor: SINIF.tahta, borderColor: SINIF.tahtaCerceve }]}>
          <Text style={{ color: SINIF.tebesir, fontWeight: '800', fontSize: font.tiny, letterSpacing: 2 }}>TAHTA</Text>
          {t.cloudOn && cls.code ? (
            <>
              <Text style={{ color: SINIF.tebesir, fontWeight: '800', fontSize: font.tiny, marginHorizontal: 6 }}>—</Text>
              <Pressable onPress={kodKopyala} hitSlop={6} accessibilityRole="button" accessibilityLabel="Sınıf kodunu kopyala">
                <Text style={{ color: SINIF.tebesir, fontWeight: '900', fontSize: font.small, letterSpacing: 2 }}>
                  {kopyalandi || formatJoinCode(cls.code)}
                </Text>
              </Pressable>
              <Pressable onPress={kodYenile} disabled={yenileniyor} hitSlop={4} style={st.yenile} accessibilityRole="button" accessibilityLabel="Sınıf kodunu yenile">
                <Text style={{ fontSize: 15, opacity: yenileniyor ? 0.4 : 1 }}>🔄</Text>
              </Pressable>
            </>
          ) : null}
        </View>
      </View>
      </View>

      {/* Boş sıraya öğrenci ekleme */}
      <Modal visible={!!ekle} transparent animationType="fade" onRequestClose={() => setEkle(null)}>
        <Pressable style={st.perde} onPress={() => setEkle(null)}>
          <Pressable style={[st.pencere, { backgroundColor: colors.card }]} onPress={() => {}}>
            <Text style={{ color: colors.text, fontWeight: '900', fontSize: font.body, marginBottom: spacing.sm }}>Bu sıraya öğrenci ekle</Text>
            {ekle ? (
              <>
                <Field
                  label="Okul numarası"
                  value={ekle.no}
                  onChangeText={(v) => setEkle({ ...ekle, no: v.replace(/\D/g, '').slice(0, 6), hata: null })}
                  keyboardType="number-pad"
                />
                <Field
                  label="Adı (isteğe bağlı — öğrencinin uygulamasında da görünür)"
                  value={ekle.nk}
                  onChangeText={(v) => setEkle({ ...ekle, nk: v.slice(0, 40), hata: null })}
                  placeholder="ör. Ali Demir"
                  autoFocus
                  onSubmitEditing={ekleKaydet}
                  returnKeyType="done"
                />
                {ekle.hata ? <Text style={{ color: colors.danger, marginBottom: spacing.sm }}>{ekle.hata}</Text> : null}
                <View style={{ flexDirection: 'row', gap: spacing.sm, justifyContent: 'flex-end' }}>
                  <SmallButton title="Vazgeç" onPress={() => setEkle(null)} />
                  <SmallButton title="Ekle" filled disabled={!ekle.no} onPress={ekleKaydet} />
                </View>
              </>
            ) : null}
          </Pressable>
        </Pressable>
      </Modal>

      {duzenle ? (
        <Card style={{ marginTop: spacing.md }}>
          <Text style={{ color: colors.text, fontWeight: '800', marginBottom: spacing.sm }}>Sınıf düzeni</Text>
          <Sayac etiket="Sütun (sıra dizisi)" deger={duzen.sutun} min={1} max={5} onChange={(v) => duzenDegis({ sutun: v })} />
          <Sayac etiket="Sıra (önden arkaya)" deger={duzen.sira} min={1} max={12} onChange={(v) => duzenDegis({ sira: v })} />
          <Sayac etiket="Sırada kişi" deger={duzen.kisi} min={1} max={3} onChange={(v) => duzenDegis({ kisi: v })} />
          <Text style={{ color: colors.textFaint, fontSize: font.tiny, marginTop: 4 }}>
            {duzen.sutun * duzen.sira * duzen.kisi} yer · {ogrenciSayisi} öğrenci. Yer öğrenciden az olacak biçimde küçültülemez.
          </Text>
          <SmallButton
            title="Numara sırasıyla yeniden yerleştir"
            style={{ marginTop: spacing.md, alignSelf: 'flex-start' }}
            onPress={() =>
              confirmAction({
                title: 'Yeniden yerleştir',
                message: 'Bütün öğrenciler numara sırasıyla önden arkaya oturtulur; elle yaptığın yerleşim kaybolur.',
                ok: 'Yerleştir',
                onOk: () => t.setOturma(classId, { yer: numaraSirasiyla(cls, duzen) }),
              })
            }
          />
        </Card>
      ) : null}
    </View>
  );
}

function Sayac({ etiket, deger, min, max, onChange }) {
  const { colors } = useTheme();
  return (
    <View style={[st.sayac, { borderColor: colors.border }]}>
      <Text style={{ color: colors.text, flex: 1 }}>{etiket}</Text>
      <SmallButton title="−" disabled={deger <= min} onPress={() => onChange(deger - 1)} />
      <Text style={{ color: colors.text, fontWeight: '900', width: 36, textAlign: 'center' }}>{deger}</Text>
      <SmallButton title="+" disabled={deger >= max} onPress={() => onChange(deger + 1)} />
    </View>
  );
}

const st = StyleSheet.create({
  ust: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm },
  satir: { flexDirection: 'row', justifyContent: 'center' },
  masa: { flexDirection: 'row', borderWidth: 1.5, borderBottomWidth: 5, borderRadius: radius.md, padding: 3 }, // kalın alt kenar = sıranın önü
  yer: { height: 62, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 1 },
  isaretAlt: { position: 'absolute', bottom: 1, right: 3, fontSize: 11 },
  hayalet: { position: 'absolute', borderWidth: 2.5, zIndex: 10, elevation: 8, shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, transform: [{ scale: 1.08 }] },
  masaSatiri: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: spacing.xs },
  ogretmenMasasi: { width: '34%', height: 44, borderWidth: 1.5, borderBottomWidth: 5, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  oda: { borderWidth: 2, borderRadius: radius.lg, padding: spacing.sm, paddingBottom: spacing.md },
  tahta: { minHeight: 38, flexDirection: 'row', borderWidth: 3, borderBottomWidth: 7, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center', marginTop: spacing.sm, marginHorizontal: '10%', paddingHorizontal: spacing.sm },
  yenile: { marginLeft: 28, paddingHorizontal: 6, paddingVertical: 2 }, // koddan uzak: yanlışlıkla dokunulmasın
  perde: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center', padding: spacing.md },
  pencere: { width: '100%', maxWidth: 420, borderRadius: radius.lg, padding: spacing.md },
  sayac: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6, borderTopWidth: StyleSheet.hairlineWidth, gap: 6 },
});
