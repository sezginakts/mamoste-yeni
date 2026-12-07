// Evraklar: kategorilere göre şablonlar (teacher/docs.js). İndirirken bilgiler şablona kendiliğinden yazılır:
//   Okul bilgileri (bir kez girilir: okul, müdür, müdür yrd., rehber öğretmen, zümre öğretmenleri),
//   sınıf (evrak isterse sorulur: öğrenci listesi sınıftan, sınıf rehber öğretmeni sınıfa göre hatırlanır),
//   Kulübüm (kulüp evrakları: üyeler sınıf listelerinden), yıllık plan düzeyi (öğretmenin planı ya da MEB planı).
// Boş kalacak bilgi varsa indirmeden önce söylenir. Evrak tarihi normalde düzenlendiği gün (evrak/takvim.js); 📅 ile değişir.
// Kulüp dosyaları: belgeler listesi + aylık raporlar ızgarası (grup 'aylik').
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, ScrollView, Pressable, ActivityIndicator, StyleSheet } from 'react-native';
import { spacing, font, radius } from '../../theme';
import { useTheme } from '../../context/ThemeContext';
import { useRole } from '../../context/RoleContext';
import { Header, Field, SmallButton, notify, confirmAction, sinifAdiBicim, SINIF_ALANI, TemaPencere, useTemaKose } from '../../teacher/ui';
import { useTeacherProfile } from '../../teacher/profile';
import { useTeacher } from '../../teacher/TeacherContext';
import { useDesk, gradeOfName } from '../../teacher/DeskContext';
import { usePlans } from '../../teacher/PlanContext';
import { CATEGORIES, kategoriOf, useDocList, useDocDates, loadDocInfo, saveDocInfo, downloadDoc, downloadDocV3, docBytesV3, docBytesOld, saveDocBytes, evrakGirdisi, evrakEksikleri, EMPTY_INFO } from '../../teacher/docs';
import EvrakOnizleme from '../../teacher/EvrakOnizleme';
import ListedenSec from '../../teacher/ListedenSec';
import { PLATE_OF } from '../../data/mapFeatures';
import { ilceleriOf, okullariYukle } from '../../data/ilceler';

// İl listesi (81 il, plaka sırasıyla değil alfabetik) — Okul bilgileri → İl "Seç".
const ILLER = Object.keys(PLATE_OF).sort((a, b) => a.localeCompare(b, 'tr'));
import { trTarih } from '../../teacher/evrak/takvim';
import { adListesi } from '../../teacher/evrak/baglam';
import EvrakSecim from '../../teacher/EvrakSecim';
import EvrakKulup from '../../teacher/EvrakKulup';
import DateWheel from '../../components/DateWheel';
import Collapsible from '../../components/Collapsible';
import LineIcon from '../../components/LineIcon';

// İki rengi karıştırır (t: 0 = a, 1 = b). Yalnız #RRGGBB; başka biçimde (ör. 'transparent') a aynen döner.
const karistir = (a, b, t) => {
  const hex = (c) => (typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c) ? [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) : null);
  const x = hex(a), y = hex(b);
  if (!x || !y) return a;
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
};

const ISTER_YAZI = { sinif: 'sınıf seçilir', ogrenci: 'öğrenci seçilir', kulup: 'Kulübüm’den', duzey: 'düzey seçilir' };

export default function DocsScreen({ navigation }) {
  const { colors, shadow } = useTheme();
  const kose = useTemaKose();
  // Okul bilgileri / Kulüp bilgilerim: temanın vurgu rengiyle boyalı kart (2026-12-06 kullanıcı isteği).
  // Kübist'te hardal (colors.second), öbür temalarda vurgu rengi.
  const bilgiRenk = colors.anaTema === 'kubist' && colors.second ? colors.second : colors.accent;
  // İndir düğmesi: temanın rengiyle DOLU (Kübist'te hardal + koyu yazı, öbür temalarda vurgu rengi + onAccent).
  const indirStil = { backgroundColor: bilgiRenk, borderColor: karistir(bilgiRenk, '#000000', 0.15), borderWidth: 1 };
  const indirYazi = colors.anaTema === 'kubist' ? '#2A1E08' : colors.onAccent || '#FFFFFF';
  const bilgiKart = { backgroundColor: karistir(colors.card, bilgiRenk, 0.22), borderColor: karistir(colors.card, bilgiRenk, 0.6) };
  // Evrak kutuları sırayla bir koyu bir açık: aynı kart renginin birkaç ton koyusu (başka renk değil).
  const docZemin = (i) => (i % 2 ? karistir(colors.card, '#000000', 0.07) : colors.card);
  const { branchId, branch } = useRole();
  const { profile } = useTeacherProfile();
  const { classes: dersSiniflari, allClasses } = useTeacher();
  const desk = useDesk();
  const { lessons } = desk;
  const { plans, planForGrade } = usePlans();
  const docs = useDocList();
  const dates = useDocDates();
  // Başlık kutuları en uzun başlığın genişliğinde (sağ kenarları aynı hizada).
  const [kutuGenislik, setKutuGenislik] = useState(0);
  const kutuOlcu = (w) => setKutuGenislik((m) => (w > m + 0.5 ? Math.ceil(w) : m));
  const [tarihDoc, setTarihDoc] = useState(null); // tarihi değiştirilen evrak (DateWheel açık)
  const [secimDoc, setSecimDoc] = useState(null); // sınıf / düzey sorulan evrak
  const [secimMod, setSecimMod] = useState('indir'); // 'indir' | 'onizle'
  const [kulupAcik, setKulupAcik] = useState(false);
  const [info, setInfo] = useState(null);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(null);
  const [oniz, setOniz] = useState(null); // { doc, bytes, name } — tam ekran önizleme
  const [onizBusy, setOnizBusy] = useState(false);
  const [onizIndiriyor, setOnizIndiriyor] = useState(false);
  const kaydir = useRef(null);
  // İl → ilçe → okul seçimi: listeler yalnız form açıkken hesaplanır (okul listesi ilk kullanımda yüklenir).
  const [acIlce, setAcIlce] = useState(0);
  const [acOkul, setAcOkul] = useState(0);
  const ilceSecenek = useMemo(() => (editing && info ? ilceleriOf(info.il) : []), [editing, info && info.il]);
  // Okul listesi uygulamada değil: seçilen ilin listesi sitesinden iner, telefonda saklanır (data/ilceler.js).
  const [okulSecenek, setOkulSecenek] = useState([]);
  const [okulDurum, setOkulDurum] = useState(''); // '' | 'iniyor' | 'yok'
  useEffect(() => {
    setOkulSecenek([]);
    if (!editing || !info || !info.il || !info.ilce) return undefined;
    let iptal = false;
    setOkulDurum('iniyor');
    okullariYukle(info.il, info.ilce).then((l) => {
      if (iptal) return;
      setOkulDurum(l ? '' : 'yok');
      setOkulSecenek((l || []).map((o) => ({ ad: o.ad, alt: `Kurum kodu ${o.kod}`, kod: o.kod })));
    });
    return () => {
      iptal = true;
    };
  }, [editing, info && info.il, info && info.ilce]);
  const bilgileriAc = () => {
    setEditing(true);
    if (kaydir.current) kaydir.current.scrollTo({ y: 0, animated: true });
  };

  // Sınıf rehber öğretmeni olunan şube (Okul bilgileri → rehberSinif) başka dersin sınıfı olabilir: evrakta sınıf
  // seçerken o da listede olsun (bu dersin sınıfları + rehberlik sınıfı).
  const rehberSinifAdi = ((info && info.rehberSinif) || '').trim();
  const classes = useMemo(() => {
    const list = [...(dersSiniflari || [])];
    if (rehberSinifAdi && !list.some((c) => c.name.trim() === rehberSinifAdi)) {
      const adaylar = (allClasses || []).filter((c) => c.name.trim() === rehberSinifAdi);
      const enCok = adaylar.sort((a, b) => Object.keys(b.students || {}).length - Object.keys(a.students || {}).length)[0];
      if (enCok) list.push(enCok);
    }
    return list;
  }, [dersSiniflari, allClasses, rehberSinifAdi]);
  // Kulüp üyeleri her dersin sınıfından olabilir: kulüpte BÜTÜN sınıflar (aynı ad iki derste varsa öğrencisi çok olan), ada göre sıralı.
  const kulupSiniflari = useMemo(() => {
    const ada = {};
    (allClasses || []).forEach((c) => {
      const ad = c.name.trim();
      if (!ada[ad] || Object.keys(c.students || {}).length > Object.keys(ada[ad].students || {}).length) ada[ad] = c;
    });
    return Object.values(ada).sort((a, b) => a.name.localeCompare(b.name, 'tr', { numeric: true }));
  }, [allClasses]);
  const sinifAdlari = useMemo(() => [...new Set((allClasses || []).map((c) => c.name.trim()))].sort((a, b) => a.localeCompare(b, 'tr', { numeric: true })), [allClasses]);

  // Bilgiler: kayıtlıysa o; yoksa öğretmen profilindeki ad ve okul.
  useEffect(() => {
    loadDocInfo().then((saved) => {
      const merged = { ...EMPTY_INFO, ...saved, ad: saved.ad || profile.display_name || '', okul: saved.okul || profile.school || '' };
      setInfo(merged);
      if (!merged.ad || !merged.okul) setEditing(true);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const groups = useMemo(() => {
    const mine = (docs.list || []).filter((d) => !d.brans || d.brans === branchId);
    return CATEGORIES.map((c) => ({ ...c, items: mine.filter((d) => kategoriOf(d) === c.id).sort((a, b) => (b.brans ? 1 : 0) - (a.brans ? 1 : 0)) })).filter((g) => g.items.length);
  }, [docs.list, branchId]);

  const kaydet = (next) => {
    setInfo(next);
    saveDocInfo(next);
  };
  const set = (k) => (v) => setInfo((x) => ({ ...x, [k]: v }));
  const setBrans = (k) => (v) => setInfo((x) => ({ ...x, [k]: { ...(x[k] || {}), [branchId]: v } }));
  const saveInfo = () => {
    saveDocInfo(info);
    setEditing(false);
  };

  // Sınıf → evrak verisi: öğrenciler (no + öğretmenin yazdığı ad), haftalık ders saati (programdan), sınıf düzeyinin planı.
  const sinifVerisi = (cls, danisman, secili = null) => {
    if (!cls) return null;
    const plan = planForGrade(gradeOfName(cls.name));
    const haftalikSaat = Object.values(lessons || {}).filter((l) => (l.label ? l.label.trim() === cls.name.trim() : l.classId === cls.id) && (!l.ders || l.ders === branchId)).length;
    return {
      ad: cls.name,
      danisman,
      ogrenciler: Object.values(cls.students || {}).map((s) => ({ no: s.no, ad: s.nk || '' })),
      haftalikSaat,
      plan: plan ? plan.weeks : null,
      secili, // BEP: seçilen öğrenci { no, ad }
    };
  };

  const indir = async (doc, girdi) => {
    setBusy(doc.id);
    try {
      if (doc.surum >= 3) await downloadDocV3(doc, girdi); // v3 ve v4 (liste4) aynı motor
      else await downloadDoc(doc, info || EMPTY_INFO, branch ? branch.name : '', { sinif: (info || EMPTY_INFO).sinif || '', tarih: dates.dateOf(doc) });
      docs.markSeen(doc);
    } catch (e) {
      notify('İndirilemedi', `Evrak indirilemedi. Sebep: ${(e && e.message) || 'bilinmeyen hata'}`);
    } finally {
      setBusy(null);
    }
  };

  // Önizleme: aynı bilgilerle doldurulur, indirilmez; tam ekran gösterilir (üstteki ⬇ İndir aynı dosyayı kaydeder).
  const onizle = async (doc, girdi) => {
    setOnizBusy(true);
    try {
      const r = doc.surum >= 3 ? await docBytesV3(doc, girdi) : await docBytesOld(doc, info || EMPTY_INFO, branch ? branch.name : '', { sinif: (info || EMPTY_INFO).sinif || '', tarih: dates.dateOf(doc) });
      setOniz({ doc, ...r });
    } catch (e) {
      notify('Önizleme açılamadı', `Sebep: ${(e && e.message) || 'bilinmeyen hata'}`);
    } finally {
      setOnizBusy(false);
    }
  };
  // bytes: önizlemede elle düzenlenmiş dosya (EvrakOnizleme → docxDuzenle); düzenleme yoksa doldurulmuş hâli.
  const onizIndir = async (bytes) => {
    if (!oniz) return;
    setOnizIndiriyor(true);
    try {
      await saveDocBytes(bytes || oniz.bytes, oniz.name);
      docs.markSeen(oniz.doc);
    } catch (e) {
      notify('İndirilemedi', `Evrak indirilemedi. Sebep: ${(e && e.message) || 'bilinmeyen hata'}`);
    } finally {
      setOnizIndiriyor(false);
    }
  };

  // Doldur → boş kalacak bilgi varsa önce söyle (Vazgeç = bilgileri tamamla). Önizlemede sorulmaz: "……" belgede görünür.
  const hazirla = (doc, secim = {}, mod = 'indir') => {
    // Sınıf bilgisi elden geldiğince dolu gelsin (öğretmen az uğraşsın):
    //  - Sınıf seçilmediyse (uygulamada sınıf yok ya da "Sınıf seçmeden") ama Okul bilgileri'nde rehberlik sınıfı
    //    yazılıysa: sınıf adı o şube, rehber öğretmen öğretmenin kendisi (öğrenci tablosu boş satırlarla kalır).
    //  - Sınıf rehber öğretmeni evraklarında (veli toplantısı, sınıf rehberlik…) rehber öğretmen boşsa öğretmenin adı:
    //    bu evrakları indiren zaten o sınıfın rehber öğretmenidir.
    const rehberEvraki = kategoriOf(doc) === 'sinif';
    let sinifV = sinifVerisi(secim.sinif, secim.danisman, secim.ogrenci);
    const ister = doc.ister || [];
    if (!sinifV && (ister.includes('sinif') || ister.includes('ogrenci')) && rehberSinifAdi) {
      sinifV = { ad: rehberSinifAdi, danisman: info.ad || '', ogrenciler: [], haftalikSaat: 0, plan: null, secili: null };
    }
    if (sinifV && !String(sinifV.danisman || '').trim() && rehberEvraki) sinifV = { ...sinifV, danisman: info.ad || '' };
    const girdi = evrakGirdisi(doc, info, {
      brans: branch ? branch.name : '',
      branchId,
      tarih: dates.dateOf(doc),
      desk, // toplantı saati: o günün öğle arası (docs.js → toplantiSaati)
      sinif: sinifV,
      duzey: secim.duzey ? { duzey: secim.duzey.grade, weeks: secim.duzey.weeks, kaynak: secim.duzey.builtin ? 'Millî Eğitim Bakanlığının çerçeve yıllık planı' : 'öğretmenin yıllık planı' } : null,
    });
    if (mod === 'onizle') return onizle(doc, girdi);
    const eksik = evrakEksikleri(doc, girdi);
    if (!eksik.length) return indir(doc, girdi);
    const nereden = [...new Set(eksik.map((e) => ({ profil: 'Okul bilgileri', sinif: 'sınıf listesi', kulup: 'Kulübüm', plan: 'yıllık plan', program: 'ders programı' }[e.yer])).filter(Boolean))];
    confirmAction({
      title: 'Bazı bilgiler boş',
      message: `${eksik.map((e) => e.bilgi).join(', ')} evrakta "……" olarak kalacak.\n\nTamamlamak için: ${nereden.join(', ')}.`,
      ok: 'Yine de indir',
      onOk: () => indir(doc, girdi),
    });
  };

  // mod: 'indir' (doldur ve kaydet) | 'onizle' (doldur ve tam ekran göster).
  const indirBas = (doc, mod = 'indir') => {
    if (!(doc.surum >= 3)) return mod === 'onizle' ? onizle(doc, null) : indir(doc);
    const ister = doc.ister || [];
    if (ister.includes('kulup') && !(info.kulup && info.kulup.ad)) {
      notify('Önce kulübünü kaydet', 'Kulüp evraklarına kulübün adı, öğrenci kulübü temsilcisi ve üyeler Kulübüm’den yazılır.');
      setKulupAcik(true);
      return undefined;
    }
    if (ister.includes('sinif') || ister.includes('ogrenci') || ister.includes('duzey')) {
      setSecimMod(mod);
      setSecimDoc(doc);
      return undefined;
    }
    return hazirla(doc, {}, mod);
  };

  const secimTamam = (secim) => {
    const doc = secimDoc;
    const mod = secimMod;
    setSecimDoc(null);
    if (secim.sinif) {
      // Sınıf rehber öğretmeni ve son seçilen sınıf hatırlanır.
      const next = { ...info, sonSinif: secim.sinif.name };
      if ((doc.etiketler || []).includes('danisman')) next.danismanlar = { ...(info.danismanlar || {}), [secim.sinif.name]: secim.danisman };
      kaydet(next);
    }
    hazirla(doc, secim, mod);
  };

  // Evrak tarihi: dokununca tekerlekli takvim; elle değiştirilmişse ↺ varsayılana döndürür.
  const DateChip = ({ doc, tint, short }) => {
    const d = dates.dateOf(doc);
    const custom = dates.isCustom(doc);
    return (
      <View style={[st.row, { gap: 8, marginTop: short ? 6 : 0 }]}>
        <Pressable
          onPress={() => setTarihDoc(doc)}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel={`${doc.ad} tarihi ${trTarih(d)}, değiştir`}
          style={({ pressed }) => [st.tarih, pressed && { opacity: 0.6 }]}
        >
          <Text style={{ color: custom ? tint : colors.textMuted, fontWeight: '500', fontSize: font.small }}>{short ? trTarih(d).slice(0, 5) : trTarih(d)}</Text>
          <LineIcon name="chevronDown" size={14} color={custom ? tint : colors.textFaint} strokeWidth={2} />
        </Pressable>
        {custom ? (
          <Pressable onPress={() => dates.setDate(doc, null)} hitSlop={8} accessibilityLabel="Varsayılan tarihe dön">
            <Text style={{ color: colors.textMuted, fontWeight: '900' }}>↺</Text>
          </Pressable>
        ) : null}
      </View>
    );
  };

  const zumreSayisi = info ? adListesi((info.zumreler || {})[branchId]).length : 0;
  const summary = info ? [info.ad, info.okul, [info.ilce, info.il].filter(Boolean).join(' / '), info.mudur ? `Müdür: ${info.mudur}` : null, info.rehberSinif ? `${info.rehberSinif} sınıf rehber öğretmeni` : null].filter(Boolean).join(' · ') : '';
  const kulup = (info && info.kulup) || {};
  const kulupOzet = kulup.ad ? [`${kulup.ad.replace(/\s+kul[uü]b[uü]$/i, '')} Kulübü`, `${(kulup.uyeler || []).length} üye`, kulup.baskan ? `Temsilci: ${kulup.baskan}` : 'temsilci seçilmedi'].join(' · ') : 'Henüz kaydedilmedi';

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Header title="Evraklar" subtitle={branch ? `${branch.emoji} ${branch.name}` : ''} onBack={() => navigation.goBack()} />
      <ScrollView ref={kaydir} contentContainerStyle={{ padding: spacing.md, paddingBottom: spacing.xxl, gap: spacing.md }} keyboardShouldPersistTaps="handled">
        {/* Okul bilgileri */}
        <TemaPencere sira={0} style={[st.card, bilgiKart]}>
          <View style={st.row}>
            <Text style={{ fontSize: 22 }}>🪪</Text>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.text, fontWeight: '900', fontSize: font.body }}>Okul bilgileri</Text>
              {!editing ? (
                <Text style={{ color: colors.textMuted, fontSize: font.small, marginTop: 2 }} numberOfLines={2}>
                  {summary || 'Henüz girilmedi'}
                </Text>
              ) : null}
            </View>
            {!editing && info ? (
              <Pressable onPress={() => setEditing(true)} hitSlop={8} accessibilityRole="button" style={({ pressed }) => [st.dl, indirStil, pressed && { opacity: 0.6 }]}>
                <Text style={{ color: indirYazi, fontWeight: '700', fontSize: font.small }}>Düzenle</Text>
              </Pressable>
            ) : null}
          </View>
          {editing && info ? (
            <View style={{ marginTop: spacing.sm }}>
              <Text style={{ color: colors.textMuted, fontSize: font.small, marginBottom: spacing.sm }}>Bir kez gir, bütün evraklara yazılır. Yalnız bu cihazda saklanır.</Text>
              <Field label="Adın soyadın" value={info.ad} onChangeText={set('ad')} />
              {/* Sıra hiyerarşik: il → ilçe → okul → okul müdürü (data/ilceler.js: MEB okul listesi). Listeden il seçilince
                  ilçe listesi, ilçe seçilince okul listesi kendiliğinden açılır; başka il/ilçe seçilince alttakiler
                  boşalır. Her alan elle de yazılabilir (listede olmayan okul için). Okul listeden seçilirse kurum kodu
                  da saklanır (info.okulKodu). */}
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
                onChange={set('ilce')}
                onSec={(v) => {
                  setInfo((x) => (v === x.ilce ? x : { ...x, ilce: v, okul: '', okulKodu: '' }));
                  setAcOkul((n) => n + 1);
                }}
                secenekler={ilceSecenek}
                acSinyal={acIlce}
                placeholder="ör. Çankaya"
                bosNot="Önce ili seç; ilçeler listelenir."
              />
              <ListedenSec
                label="Okul"
                value={info.okul}
                onChange={(v) => setInfo((x) => ({ ...x, okul: v, okulKodu: '' }))}
                onSec={(v, s) => setInfo((x) => ({ ...x, okul: v, okulKodu: (s && s.kod) || '' }))}
                secenekler={okulSecenek}
                acSinyal={acOkul}
                placeholder="ör. Atatürk Ortaokulu"
                bosNot={okulDurum === 'iniyor' ? 'Okul listesi indiriliyor…' : okulDurum === 'yok' ? 'Okul listesi indirilemedi (internet yok). Okulun adını elle yazabilirsin.' : 'Önce ilçeyi seç; okullar listelenir.'}
              />
              <Field label="Okul müdürü" value={info.mudur} onChangeText={set('mudur')} />
              <Field label="Müdür yardımcısı" value={info.mudurYrd} onChangeText={set('mudurYrd')} />
              <Field label="Okul rehber öğretmeni (PDR)" value={info.rehber} onChangeText={set('rehber')} />
              {/* Sınıf rehber öğretmenliği: öğretmenin rehberlik yaptığı şube. Sınıf rehber öğretmeni evraklarında o sınıf
                  hazır seçili gelir, rehber öğretmen adına öğretmenin adı yazılır. */}
              {/* Sınıf rehber öğretmenliği: tek yazı alanı (boş = rehberlik sınıfı yok). Uygulamada sınıfları varsa üstte
                  kısayol olarak çıkar; seçili olana yeniden dokunmak seçimi kaldırır. Eskiden burada "Yok" diye bir
                  düğme vardı; sınıf yokken tek başına kalıp "sınıf rehber öğretmeni yok" diye okunuyordu. */}
              <Field
                label="Sınıf rehber öğretmeni olduğun şube"
                value={info.rehberSinif || ''}
                onChangeText={(v) => set('rehberSinif')(sinifAdiBicim(v))}
                {...SINIF_ALANI}
                placeholder="ör. 7-B · değilsen boş bırak"
              />
              {sinifAdlari.length ? (
                <View style={[st.row, { flexWrap: 'wrap', gap: 6, marginTop: -spacing.sm, marginBottom: spacing.md }]}>
                  {sinifAdlari.map((ad) => {
                    const on = (info.rehberSinif || '').trim() === ad;
                    return (
                      <Pressable
                        key={ad}
                        onPress={() => set('rehberSinif')(on ? '' : ad)}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: on }}
                        accessibilityLabel={`${ad} sınıf rehber öğretmeniyim`}
                        style={[st.chip, { paddingVertical: 6, borderColor: on ? colors.accent : colors.border, backgroundColor: on ? colors.accent + '18' : colors.card }]}
                      >
                        <Text style={{ color: on ? colors.accent : colors.text, fontWeight: '800', fontSize: font.small }}>{on ? `✓ ${ad}` : ad}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              ) : null}
              <Field
                label={`${branch ? branch.name : 'Branş'} zümre öğretmenleri (sen hariç · virgülle ayır)`}
                value={(info.zumreler || {})[branchId] || ''}
                onChangeText={setBrans('zumreler')}
              />
              <Field label="Zümre başkanı" value={(info.zumreBaskanlari || {})[branchId] || ''} onChangeText={setBrans('zumreBaskanlari')} />
              <Text style={{ color: colors.textMuted, fontSize: font.tiny, marginBottom: spacing.sm }}>
                Öğrenci adları sınıflarından gelir (sınıf ekranında öğrencinin adını yaz). Başka sınıfların rehber öğretmeni evrak indirirken sorulur.
              </Text>
              <SmallButton title="Kaydet" filled onPress={saveInfo} style={{ alignSelf: 'flex-start' }} />
            </View>
          ) : !editing && info && !zumreSayisi ? (
            <Text style={{ color: colors.textMuted, fontSize: font.tiny, marginTop: spacing.sm }}>Zümre öğretmenleri girilmedi — zümre tutanaklarında imza satırları boş kalır.</Text>
          ) : null}
        </TemaPencere>

        {docs.error && !docs.list ? (
          <View style={[st.card, { backgroundColor: colors.card, borderColor: colors.border, alignItems: 'center' }]}>
            <Text style={{ color: colors.danger, textAlign: 'center', marginBottom: spacing.sm }}>{docs.error}</Text>
            <SmallButton title="Tekrar dene" onPress={docs.refresh} />
          </View>
        ) : !docs.list ? (
          <ActivityIndicator color={colors.accent} style={{ marginTop: spacing.lg }} />
        ) : (
          groups.map((g, gi) => {
            const tint = gi % 2 ? colors.dugme || colors.second : colors.accent;
            return (
              <Collapsible kutu kutuGenislik={kutuGenislik} onKutuOlcu={kutuOlcu} key={g.id} title={`${g.icon} ${g.name.toLocaleUpperCase('tr')}`} style={{ marginTop: spacing.sm }}>
                <View style={{ gap: spacing.sm }}>
                  {/* Kulüp bilgileri (Kulübüm) kulüp dosyalarının başında: evraklar buradan dolar. */}
                  {g.id === 'kulup' ? (
                    <Pressable onPress={() => setKulupAcik(true)} accessibilityRole="button" style={[st.card, shadow, kose.kart, bilgiKart]}>
                      <View style={st.row}>
                        <Text style={{ fontSize: 22 }}>🎭</Text>
                        <View style={{ flex: 1 }}>
                          <Text style={{ color: colors.text, fontWeight: '900', fontSize: font.body }}>Kulüp bilgilerim</Text>
                          <Text style={{ color: colors.textMuted, fontSize: font.small, marginTop: 2 }} numberOfLines={2}>
                            {kulupOzet}
                          </Text>
                        </View>
                        <View style={[st.dl, indirStil]}>
                          <Text style={{ color: indirYazi, fontWeight: '700', fontSize: font.small }}>Düzenle</Text>
                        </View>
                      </View>
                    </Pressable>
                  ) : null}
                  {/* Sınıf rehber öğretmeni evrakları: rehberlik sınıfı hazır seçili gelir. */}
                  {g.id === 'sinif' ? (
                    <Pressable onPress={bilgileriAc} accessibilityRole="button" style={[st.card, { backgroundColor: tint + '10', borderColor: tint + '55' }]}>
                      <Text style={{ color: colors.text, fontWeight: '900', fontSize: font.small }}>
                        {rehberSinifAdi ? `🧑‍🏫 ${rehberSinifAdi} sınıf rehber öğretmenisin` : '🧑‍🏫 Sınıf rehber öğretmenliğin girilmedi'}
                      </Text>
                      <Text style={{ color: colors.textMuted, fontSize: font.tiny, marginTop: 2 }}>
                        {rehberSinifAdi
                          ? 'Bu evraklarda sınıfın hazır seçili gelir, rehber öğretmen olarak adın yazılır. Değiştirmek için dokun.'
                          : 'Rehberlik yaptığın şubeyi Okul bilgileri’nde seç: sınıf rehberlik planı, veli toplantısı, öğrenci tanıma… o sınıfla dolar.'}
                      </Text>
                    </Pressable>
                  ) : null}
                  {g.items
                    .filter((d) => d.grup !== 'aylik')
                    .map((d, di) => {
                      // "GÜNCELLENDİ": öğretmen bu evrakı daha önce indirdi, şablon o günden sonra değişti. Hiç indirilmemiş
                      // evrakta etiket YOK (eskiden her evrakta "YENİ" yazıyordu, anlamsızdı).
                      const isNew = !!docs.seen[d.id] && docs.seen[d.id] !== d.tarih;
                      return (
                        <TemaPencere key={d.id} sira={di} bant={false} style={[st.doc, { backgroundColor: docZemin(di), borderColor: colors.border }]}>
                          <View style={[st.row, { gap: 8, flexWrap: 'wrap' }]}>
                            <View style={[st.nokta, { backgroundColor: tint }]} />
                            <Text style={{ color: colors.text, fontWeight: '600', fontSize: font.body, flexShrink: 1 }}>{d.kisa || d.ad}</Text>
                            {isNew ? (
                              <View style={[st.badge, { backgroundColor: tint + '1A' }]}>
                                <Text style={[st.badgeT, { color: tint }]}>GÜNCELLENDİ</Text>
                              </View>
                            ) : null}
                          </View>
                          <Text style={{ color: colors.textFaint, fontSize: font.small, marginTop: 2, marginLeft: 14 }}>
                            {[d.donem, ...(d.ister || []).filter((x) => x !== 'kulup' && !(x === 'sinif' && (d.ister || []).includes('ogrenci'))).map((x) => ISTER_YAZI[x]), d.bos ? 'Boş şablon' : null].filter(Boolean).join(' · ')}
                          </Text>
                          <View style={[st.alt, { borderTopColor: colors.border }]}>
                            <DateChip doc={d} tint={tint} />
                            <View style={{ flex: 1 }} />
                            <Pressable
                              onPress={() => indirBas(d, 'onizle')}
                              disabled={!!busy || onizBusy}
                              accessibilityRole="button"
                              accessibilityLabel={`${d.ad} önizle`}
                              hitSlop={6}
                              style={({ pressed }) => [st.dl, st.ikonlu, pressed && { opacity: 0.6 }]}
                            >
                              <LineIcon name="eye" size={15} color={colors.textMuted} strokeWidth={1.8} />
                              <Text style={{ color: colors.textMuted, fontWeight: '600', fontSize: font.small }}>Önizle</Text>
                            </Pressable>
                            <Pressable
                              onPress={() => indirBas(d)}
                              disabled={!!busy}
                              accessibilityRole="button"
                              accessibilityLabel={`${d.ad} indir`}
                              style={({ pressed }) => [st.dl, indirStil, (pressed || (busy && busy !== d.id)) && { opacity: 0.6 }]}
                            >
                              {busy === d.id ? <ActivityIndicator color={indirYazi} size="small" /> : <Text style={{ color: indirYazi, fontWeight: '700', fontSize: font.small }}>İndir</Text>}
                            </Pressable>
                          </View>
                        </TemaPencere>
                      );
                    })}
                  {g.items.some((d) => d.grup === 'aylik') ? (
                    <>
                      <Text style={[st.section, { color: colors.textMuted }]}>AYLIK RAPORLAR</Text>
                      <View style={st.grid}>
                        {g.items
                          .filter((d) => d.grup === 'aylik')
                          .map((d, di) => (
                            <View key={d.id} style={[st.month, shadow, { backgroundColor: docZemin(di), borderColor: colors.border }]}>
                              <Text style={{ color: colors.text, fontWeight: '600', fontSize: font.body }} numberOfLines={1}>
                                {d.kisa || d.ad}
                              </Text>
                              <DateChip doc={d} tint={tint} short />
                              <Pressable
                                onPress={() => indirBas(d)}
                                disabled={!!busy}
                                accessibilityRole="button"
                                accessibilityLabel={`${d.ad} indir`}
                                style={({ pressed }) => [st.dlSmall, indirStil, (pressed || (busy && busy !== d.id)) && { opacity: 0.6 }]}
                              >
                                {busy === d.id ? <ActivityIndicator color={indirYazi} size="small" /> : <Text style={{ color: indirYazi, fontWeight: '700', fontSize: font.small }}>İndir</Text>}
                              </Pressable>
                              <Pressable onPress={() => indirBas(d, 'onizle')} disabled={!!busy || onizBusy} accessibilityRole="button" accessibilityLabel={`${d.ad} önizle`} style={({ pressed }) => [st.dlSmall, st.ikonlu, { marginTop: 2 }, pressed && { opacity: 0.6 }]}>
                                <LineIcon name="eye" size={14} color={colors.textMuted} strokeWidth={1.8} />
                                <Text style={{ color: colors.textMuted, fontWeight: '600', fontSize: font.small }}>Önizle</Text>
                              </Pressable>
                            </View>
                          ))}
                      </View>
                    </>
                  ) : null}
                </View>
              </Collapsible>
            );
          })
        )}
        {docs.list ? (
          <Pressable onPress={docs.refresh} disabled={docs.loading} hitSlop={8} style={{ alignSelf: 'center' }}>
            <Text style={{ color: colors.accent, fontWeight: '800' }}>{docs.loading ? 'Yenileniyor…' : '↻ Listeyi yenile'}</Text>
          </Pressable>
        ) : null}
      </ScrollView>
      <DateWheel
        visible={!!tarihDoc}
        value={tarihDoc ? dates.dateOf(tarihDoc).getTime() : undefined}
        onClose={() => setTarihDoc(null)}
        onPick={(ms) => tarihDoc && dates.setDate(tarihDoc, ms)}
      />
      {info ? <EvrakSecim doc={secimDoc} mod={secimMod} classes={classes} plans={plans} info={info} onClose={() => setSecimDoc(null)} onOk={secimTamam} /> : null}
      <EvrakOnizleme onizleme={oniz} busy={onizBusy} indiriliyor={onizIndiriyor} onClose={() => { setOniz(null); setOnizBusy(false); }} onDownload={onizIndir} />
      {info ? (
        <EvrakKulup
          visible={kulupAcik}
          kulup={info.kulup}
          classes={kulupSiniflari}
          ogretmen={info.ad}
          onClose={() => setKulupAcik(false)}
          onSave={(k) => {
            kaydet({ ...info, kulup: k });
            setKulupAcik(false);
          }}
        />
      ) : null}
    </View>
  );
}

const st = StyleSheet.create({
  card: { borderRadius: radius.lg, borderWidth: 1, padding: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  section: { fontSize: font.tiny, fontWeight: '900', letterSpacing: 1, marginTop: spacing.sm },
  doc: { borderRadius: radius.md, borderWidth: 1, paddingHorizontal: spacing.md, paddingTop: spacing.md, paddingBottom: spacing.sm },
  nokta: { width: 6, height: 6, borderRadius: 3 },
  alt: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: spacing.sm, paddingTop: spacing.sm, borderTopWidth: 1 },
  tarih: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingVertical: 4, paddingRight: 6 },
  ikonlu: { flexDirection: 'row', justifyContent: 'center', gap: 5 },
  badge: { borderRadius: radius.pill, paddingHorizontal: 7, paddingVertical: 2 },
  badgeT: { color: '#fff', fontWeight: '700', fontSize: 10, letterSpacing: 0.5 },
  dl: { borderRadius: radius.pill, paddingHorizontal: 14, paddingVertical: 6, minWidth: 64, alignItems: 'center' },
  chip: { borderRadius: radius.pill, borderWidth: 1, paddingHorizontal: 10, paddingVertical: 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  month: { flexGrow: 1, flexBasis: '30%', maxWidth: '33%', minWidth: 96, borderRadius: radius.md, borderWidth: 1, padding: spacing.sm, alignItems: 'center' },
  dlSmall: { marginTop: spacing.sm, borderRadius: radius.pill, paddingVertical: 8, alignSelf: 'stretch', alignItems: 'center' },
});
