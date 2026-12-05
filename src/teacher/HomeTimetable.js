// Ana sayfa haftalık ders programı ızgarası (salt okunur). Büyük varyantı tam ekran modalda kullanılır.
// Günler üstte, saatler solda; günlerin saat düzeni farklıysa (iki okul) saat hücrenin içinde gösterilir.
import React, { useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { font, radius, timetableColorFor } from '../theme';
import { KaralamaYazi, KaralamaCerceve } from '../components/KaralamaYazi';
import { useTheme } from '../context/ThemeContext';
import { useDesk, weekdayOf, ogleOf } from './DeskContext';
import { classColor } from '../screens/teacher/TimetableScreen';
import { branchOf } from '../data/branches';
import { altDersOf } from '../data/sinifDersleri';
import { useProgramTemasi } from './programTemasi';
import { anaTemaSinif, ANA_TEMA_PALET } from './anaSayfaTemasi';

// Hex rengi koyulaştır (hap içindeki sınıf adı: açık zeminde sınıf renginin koyusu okunur).
const koyu = (hex, k = 0.55) => {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || ''));
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  const c = (s) => Math.round(((n >> s) & 255) * k).toString(16).padStart(2, '0');
  return `#${c(16)}${c(8)}${c(0)}`;
};
// Dolu renk temasında yazı: sarı gibi açık zeminde koyu, diğerlerinde beyaz.
const acikMi = (hex) => {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || ''));
  if (!m) return false;
  const n = parseInt(m[1], 16);
  return 0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) > 170;
};

// Hücredeki ders kısaltması: sınıf öğretmeninde o saatin dersi (TÜR, MAT…), diğerlerinde branş (TVT, SB…).
const dersKisa = (l) => (altDersOf(l.alt) ? altDersOf(l.alt).short : branchOf(l.ders).short);

const GUN = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum'];
const GUN_UZUN = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma'];
// Tek gün görünümünde kutuda dersin tam adı (Türkçe, Teknoloji ve Tasarım…).
const dersAdi = (l) => (altDersOf(l.alt) ? altDersOf(l.alt).name : branchOf(l.ders).name);

// alan: { h } verilirse (tam ekran) ızgara bu yüksekliğe TAM sığar — satır yüksekliği ve yazı boyu ondan hesaplanır,
// kaydırma gerekmez.
export default function HomeTimetable({ buyuk = false, alan = null }) {
  const { colors, mode } = useTheme();
  const karanlik = mode === 'dark';
  const kalem = karanlik && !colors.anaTema; // karakalem sınıf kutusu yalnız karanlık temada (ana sayfa temasında yok)
  const desk = useDesk();
  // Görünüm teması (Ders Programı ekranında seçilir): satir (varsayılan) · klasik.
  const tema = useProgramTemasi();
  // Ana sayfa teması (colors.anaTema): kutular temanın sınıf renkleriyle DOLU ve temanın biçiminde, satır düzeni satir gibi.
  const anaTema = colors.anaTema || null;
  const satirT = tema === 'satir' || !!anaTema;
  const AP = anaTema ? ANA_TEMA_PALET[anaTema] : null;
  const satirTuru = (AP && AP.satirTuru) || 'zebra';
  // Kübist "oluk": alçıya kazınmış oyuk çizgiler — her çizgi koyu + açık iki ince çizgiden (ışık üstten düşer).
  // Satırlar arasında yatay, günler arasında dikey oluk; bugünün sütunu hafif hardal (zebra yok).
  const oluk = satirTuru === 'oluk';
  // Karakalem "mürekkep": satır ve gün araları ince mürekkep çizgisi, saat sütunu kalın çizgiyle ayrılır.
  const murekkep = satirTuru === 'murekkep';
  // Bölme çizgisi rengi: temanın `cizgiRenk`i (Suluboya mercan, Ebru turkuaz), yoksa mürekkep.
  const MUREKKEP = (AP && AP.cizgiRenk) || 'rgba(30,35,33,0.38)';
  const OLUK_KOYU = 'rgba(58,42,30,0.16)';
  const OLUK_ACIK = 'rgba(255,255,255,0.95)';
  const [genis, setGenis] = useState(0); // ızgaranın ölçülen genişliği (yazı boyu buradan)
  // Gün başlığına dokununca yalnız o günün dersleri görünür (isteğe bağlı); aynı başlığa ya da "Bütün hafta"ya
  // dokununca hafta geri gelir. Durum hatırlanmaz: ana sayfaya dönünce hafta görünür.
  const [tekGun, setTekGun] = useState(null);
  const week = desk.weekLessons();
  // Hiç dersi olmayan gün sütunu gösterilmez (kalan günler genişler; program boşsa beş gün durur) — 2026-12-05.
  const dersliGunler = [1, 2, 3, 4, 5].filter((d) => week.some((l) => l.day === d));
  const gunler = tekGun ? [tekGun] : dersliGunler.length ? dersliGunler : [1, 2, 3, 4, 5];
  // Ana sayfa kartında (küçük) saat sütunu dar: yalnız başlangıç saati, ders numarası yok.
  const darSaat = !buyuk && !alan;
  // Bütün dersler tek branştansa (ör. hep DKAB) kutudaki ders kısaltması gereksiz: klasik dışındaki temalarda yazılmaz.
  const tekDers = new Set(week.map((l) => (l.ders ? dersKisa(l) : ''))).size <= 1;
  const dersYaz = tema === 'klasik' || !tekDers;
  const bugun = weekdayOf();
  // Program girilmemişse bile 4 satırlık boş ızgara görünür.
  const enSonDers = week.filter((l) => !tekGun || l.day === tekGun).reduce((m, l) => Math.max(m, l.period), 0);
  const sonDers = week.length ? Math.max(enSonDers, 1) : 4;

  const doluSaat = (liste) => Array.isArray(liste) && liste.some((p) => p && p.start);
  // Saatler soldaki sütunda, kutuların içinde değil. Sütun BUGÜNÜN okulunun (1. / 2. okul) saatlerini gösterir:
  // Ders Programı'nda her gün bir okula bağlı (desk.daySchedule; çarşamba 2. okul → çarşamba 2. okulun saatleri).
  // Hafta sonu sıradaki pazartesinin okulu. (Eskiden Ders Programı ekranında en son seçilen okul gösteriliyordu;
  // öğretmen her gün elle değiştirmek zorunda kalıyordu.)
  const duzenler = desk.schedules || {};
  const saatGunu = tekGun || (bugun >= 1 && bugun <= 5 ? bugun : 1);
  // Günün okulu zil ile AYNI kuraldan (DeskContext.dayKeyFor: günler bölünmemişse seçili okul, saati yoksa öbür okul).
  const gununKey = desk.dayKeyFor ? desk.dayKeyFor(saatGunu) : (desk.daySchedule && desk.daySchedule[saatGunu]) || 'a';
  const secili = duzenler[gununKey] || {};
  const gosterilen = doluSaat(secili.periods) ? secili : Object.values(duzenler).find((d) => doluSaat(d.periods)) || secili;
  // İki okulun da saati girilmişse hangi okulun saatleri olduğu altta yazar.
  const ikiOkul = Object.values(duzenler).filter((d) => doluSaat(d.periods)).length > 1;
  const saatler = gosterilen.periods || [];
  const saatVar = Object.values(duzenler).some((d) => doluSaat(d.periods));
  const en = (day, period) => week.find((w) => w.day === day && w.period === period) || null;
  // O okulda öğle arası seçiliyse o dersten sonra bütün haftaya tek ince şerit (son dersten sonraysa gösterilmez).
  const ogleHam = ogleOf(gosterilen);
  const ogle = ogleHam && ogleHam < sonDers ? ogleHam : 0;
  const ogleT = buyuk || alan ? 10 : 8;
  const ogleY = ogle ? Math.round(ogleT * 1.25) + 4 : 0;

  const sinirla = (v, a, b) => Math.max(a, Math.min(b, v));
  const notY = (!saatVar ? 18 : 0) + (!week.length ? 20 : 0) + ogleY;
  // Tam ekran: başlık satırı ~28 px, kalan yükseklik ders satırlarına bölünür.
  const sigY = alan && alan.h ? Math.floor((alan.h - 30 - notY) / sonDers) : null;
  const olcu = sigY
    ? {
        saatKolon: 74,
        gunT: 14,
        saatT: sinirla(Math.round(sigY * 0.26), 9, 13),
        hucreY: sigY,
        sabitY: true,
        boxT: sinirla(Math.round(sigY * 0.36), 10, 20),
        boxTag: sinirla(Math.round(sigY * 0.24), 8, 12),
        headPad: 4,
      }
    : {
        saatKolon: buyuk ? 94 : 38,
        gunT: buyuk ? 15 : 12,
        saatT: buyuk ? 13 : 10,
        hucreY: buyuk ? 58 : 42,
        boxT: buyuk ? 17 : 13,
        boxTag: buyuk ? 12 : 10,
        headPad: buyuk ? 8 : 4,
      };
  // Tam ekranda satır kısaysa (telefon yatay: ~35 px) sınıf + ders alt alta SIĞMAZ ve kesiliyordu;
  // o zaman ikisi tek satıra yan yana dizilir, yazı boyu satır yüksekliğinden hesaplanır.
  if (sigY) {
    const ic = sigY - 12; // hücre + kutu boşlukları ve kenarlık
    olcu.tekSatir = ic < (olcu.boxT + olcu.boxTag) * 1.3;
    if (olcu.tekSatir) {
      olcu.boxT = sinirla(Math.round(ic * 0.62), 10, 18);
      olcu.boxTag = sinirla(Math.round(ic * 0.46), 9, 13);
    }
  }
  // TASARIM KURALI: aynı türdeki yazılar (sınıf adları, ders kısaltmaları, saatler, günler) HEP AYNI BOYDA.
  // Yazı tek tek küçülmez ("sığdır" / adjustsFontSizeToFit YOK): iOS yan yana duran yazının genişliğini bazen sıfıra
  // yakın ölçüp tek bir sınıf adını (ör. 8-A) minicik yazıyordu. Bunun yerine ızgaranın genişliği ölçülür ve en uzun
  // yazı sığacak boy BİR KEZ hesaplanıp hepsine verilir. Telefonun yazı büyütme ayarı da ızgarayı bozmasın diye
  // ızgara yazıları büyütülmez (maxFontSizeMultiplier 1).
  const W = genis || (alan && alan.w) || 0;
  // Karakalem (karanlık tema) yazı daha büyük basılır (okunsun diye 1,45 / 1,3 kat) ve Rubik harfleri geniştir:
  // boy da hücreye göre sınırlanır — dar telefonda (iPhone) "7-F" "7…" diye kesiliyordu (2026-12-02).
  olcu.kalemT = Math.round(olcu.boxT * 1.45);
  olcu.kalemTag = Math.round(olcu.boxTag * 1.3);
  olcu.hapKenar = 10;
  if (W) {
    const harf = 0.66; // kalın Manrope'ta bir harfin yaklaşık eni (yazı boyuna oranı)
    const uzun = (f, en) => week.reduce((m, l) => Math.max(m, String(f(l) || '').length), en);
    const etiketN = uzun((l) => l.label, 3);
    const dersN = uzun((l) => l.ders && dersKisa(l), 2);
    const hucreW = (W - olcu.saatKolon) / gunler.length - 2 - 2; // hücre iç boşluğu + kenarlık
    // Dar hücrede hapın yan boşluğu küçülür (her iki yanda 10 px yazıya yer bırakmıyordu).
    if (hucreW < 70) olcu.hapKenar = 3;
    const kHarf = 0.74; // Rubik Scribble'da bir harfin yaklaşık eni (yazı boyuna oranı)
    if (olcu.tekSatir) {
      const yer = hucreW - 8 - 5; // kutu iç boşluğu + iki yazı arası
      const gerek = etiketN * olcu.boxT * harf + dersN * olcu.boxTag * harf;
      if (gerek > yer) {
        const k = yer / gerek;
        olcu.boxT = Math.floor(olcu.boxT * k);
        olcu.boxTag = Math.floor(olcu.boxTag * k);
      }
    } else {
      const yer = hucreW - (satirT ? 2 * olcu.hapKenar + 10 : 4); // kutu iç boşluğu (hapın yan boşlukları daha geniş)
      olcu.boxT = Math.min(olcu.boxT, Math.floor(yer / (etiketN * harf)));
      olcu.boxTag = Math.min(olcu.boxTag, Math.floor(yer / (dersN * harf)));
      olcu.kalemT = Math.min(Math.round(olcu.boxT * 1.45), Math.floor(yer / (etiketN * kHarf)));
      olcu.kalemTag = Math.min(Math.round(olcu.boxTag * 1.3), Math.floor(yer / (dersN * kHarf)));
    }
    if (olcu.tekSatir) {
      const yer = hucreW - 8 - 5;
      olcu.kalemT = Math.round(olcu.boxT * 1.45);
      olcu.kalemTag = Math.round(olcu.boxTag * 1.3);
      const gerek = (etiketN * olcu.kalemT + dersN * olcu.kalemTag) * kHarf;
      if (gerek > yer) {
        const k = yer / gerek;
        olcu.kalemT = Math.floor(olcu.kalemT * k);
        olcu.kalemTag = Math.floor(olcu.kalemTag * k);
      }
    }
    // Saat sütunu: numara (1.) + "08:10"
    olcu.saatT = Math.min(olcu.saatT, Math.floor((olcu.saatKolon - 2 - (darSaat ? 0 : 19)) / (5 * 0.62)));
  }
  // Soldaki saat sütunu kısa satırda (telefon yatay) bitiş saati yazılmaz, yalnız başlangıç kalır.
  const saatSiga = (n) => !olcu.sabitY || olcu.hucreY >= n * olcu.saatT * 1.25 + 2;
  const satirY = (fs) => (olcu.sabitY ? { lineHeight: Math.round(fs * 1.25), includeFontPadding: false } : null);
  const sigdir = { numberOfLines: 1, maxFontSizeMultiplier: 1 };
  const kutuYazi = sigdir;

  return (
    <View onLayout={(e) => { const w = Math.round(e.nativeEvent.layout.width); if (w && w !== genis) setGenis(w); }}>
      {/* Gün başlıkları (üstte) */}
      <View style={[st.row, { borderBottomColor: colors.border }]}>
        <Text style={[st.saatBaslik, { width: olcu.saatKolon, color: colors.textFaint, fontSize: buyuk ? 11 : 9 }]} {...sigdir}>SAAT</Text>
        {gunler.map((d) => {
          const isToday = d === bugun;
          // Klasik: bugün dolu renkli kutu; diğer temalar: yalnız yazı rengi.
          const dolguBugun = isToday && (tema === 'klasik' || !!anaTema);
          const bugunZemin = anaTema ? colors.primary : colors.accent;
          const bugunYazi = anaTema ? colors.onPrimary : colors.onAccent;
          return (
            <Pressable
              key={d}
              onPress={() => setTekGun(tekGun ? null : d)}
              hitSlop={4}
              accessibilityRole="button"
              accessibilityLabel={tekGun ? 'Bütün haftayı göster' : `Yalnız ${GUN_UZUN[d - 1]} günü`}
              style={[st.gun, { paddingVertical: olcu.headPad }, dolguBugun && { backgroundColor: bugunZemin, borderRadius: radius.sm }]}
            >
              <Text style={[st.gunT, { color: dolguBugun ? bugunYazi : isToday ? colors.accent : colors.textMuted, fontSize: olcu.gunT }]} {...sigdir}>
                {tekGun ? `${GUN_UZUN[d - 1]}  ·  ‹ Bütün hafta` : GUN[d - 1]}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Saatler solda */}
      {Array.from({ length: sonDers }, (_, i) => {
        const period = i + 1;
        const s = saatler[i] || {};
        const bitisVar = !darSaat && !!s.end && saatSiga(2);
        return (
          <React.Fragment key={period}>
          {ogle && period === ogle + 1 ? (
            <View style={[st.ogle, { height: ogleY, borderTopColor: colors.border, backgroundColor: anaTema ? colors.cardSoft : colors.border }]}>
              <Text style={[st.ogleT, { color: colors.textMuted, fontSize: ogleT, lineHeight: Math.round(ogleT * 1.25) }]} {...sigdir}>ÖĞLE ARASI</Text>
            </View>
          ) : null}
          <View
            style={[
              st.row,
              murekkep
                ? { borderBottomWidth: 1, borderBottomColor: MUREKKEP }
                : oluk
                ? { borderTopWidth: 1, borderTopColor: OLUK_ACIK, borderBottomWidth: 1, borderBottomColor: OLUK_KOYU }
                : satirT
                ? // Satır çizgili: çizgi yok, ders saatleri sırayla açık gri zeminde (zebra).
                  { borderRadius: 8, backgroundColor: i % 2 ? colors.cardSoft : 'transparent' }
                : { borderTopColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth },
            ]}
          >
            <View style={[st.saatKolon, { width: olcu.saatKolon }, olcu.sabitY && { paddingVertical: 0, height: olcu.hucreY }, oluk && { borderRightWidth: 1, borderRightColor: OLUK_KOYU }, murekkep && { borderRightWidth: 1.8, borderRightColor: (AP && AP.cizgiKoyu) || colors.text }]}>
              {s.start ? (
                // Saatin solunda kaçıncı ders olduğu (1. 2. 3.); başlık/açıklama yok.
                <View style={st.saatSatir}>
                  {darSaat ? null : <Text style={[st.no, { color: colors.textMuted, fontSize: olcu.saatT }, satirY(olcu.saatT)]} {...sigdir}>{period}.</Text>}
                  <View style={{ flex: 1 }}>
                    {/* Ana sayfa kartında kaçıncı ders olduğu saatin ÜSTÜNDE küçük (2026-12-05). */}
                    {darSaat ? <Text style={{ color: colors.textFaint, fontSize: 8, fontWeight: '800', lineHeight: 9 }} {...sigdir}>{period}</Text> : null}
                    <Text style={[st.saatT, { color: colors.text, fontSize: olcu.saatT }, satirY(olcu.saatT)]} {...sigdir}>{s.start}</Text>
                    {bitisVar ? <Text style={[st.saatT, { color: colors.textFaint, fontSize: olcu.saatT }, satirY(olcu.saatT)]} {...sigdir}>{s.end}</Text> : null}
                  </View>
                </View>
              ) : (
                <Text style={[st.saatT, { color: colors.textMuted, fontSize: olcu.saatT }]} {...sigdir}>{period}.</Text>
              )}
            </View>
            {gunler.map((d) => {
              const l = en(d, period);
              const col = l && l.label ? timetableColorFor(l.label) : null;
              // 5. sınıf: yalnız ders programında sarı zemin (diğer ekranlarda sınıf rengi değişmez).
              // Karanlıkta sınıf rengi zaten açık pastel (theme.js → KARANLIK_TON): yazı rengin kendisi, zemin hafif ton;
              // koyulaştırılmış yazı koyu zeminde okunmuyordu (2026-11-27).
              const besMi = !karanlik && !!(l && l.label && /^\s*5\s*[-/.\s]/.test(l.label));
              const isToday = d === bugun;
              const renk = besMi ? '#F5B301' : col;
              const at = anaTema && l ? anaTemaSinif(anaTema, l.label) : null; // [zemin, yazı]
              // Temaya göre kutu: zemin, kenar, yazı renkleri ve biçim.
              const kutuStil = at
                ? [st.hap, AP.kutu, { marginHorizontal: olcu.hapKenar, backgroundColor: at[0] }]
                : tema === 'satir'
                  ? [st.hap, { marginHorizontal: olcu.hapKenar, backgroundColor: besMi ? '#FEF3C7' : col + '1F', borderColor: renk }]
                  : tema === 'dolu'
                    ? [st.kutu, { backgroundColor: renk, borderColor: renk }]
                    : tema === 'nokta'
                      ? [st.kutu, { backgroundColor: colors.card, borderColor: colors.border }]
                      : [st.kutu, { backgroundColor: besMi ? '#FEF3C7' : col + '1F', borderColor: besMi ? '#F5B301' : col + '66' }];
              const dolYazi = acikMi(renk) ? '#2C2200' : '#FFFFFF';
              const yaziRenk = at ? at[1] : null;
              const adRenk = at ? yaziRenk : tema === 'satir' ? (besMi ? '#7A5200' : karanlik ? col : koyu(col)) : tema === 'dolu' ? dolYazi : colors.text;
              const etiketRenk = at ? yaziRenk : tema === 'dolu' ? dolYazi : tema === 'nokta' ? colors.textMuted : besMi ? '#92610B' : col;
              return (
                <View
                  key={d}
                  style={[
                    st.hucre,
                    olcu.sabitY ? { height: olcu.hucreY, overflow: 'hidden' } : { minHeight: olcu.hucreY },
                    isToday && tema === 'klasik' && { backgroundColor: colors.accent + '0D' },
                    oluk && { borderLeftWidth: 1, borderLeftColor: OLUK_ACIK, borderRightWidth: 1, borderRightColor: OLUK_KOYU },
                    oluk && isToday && { backgroundColor: colors.second + '1C' },
                    murekkep && d !== gunler[gunler.length - 1] && { borderRightWidth: 1, borderRightColor: MUREKKEP },
                    murekkep && isToday && { backgroundColor: colors.second + '33' },
                  ]}
                >
                  {l ? (
                    <View style={[...kutuStil, kalem && tema === 'satir' && st.hapKalem, olcu.sabitY && !satirT && { flex: 1, paddingVertical: 1 }, (olcu.tekSatir || tekGun) && st.kutuSatir, tekGun && st.tekGunKutu]}>
                      {/* Yalnız KARANLIK temada: OKUL logosu gibi karakalem yazı + kalem çerçeve (2026-11-29 kullanıcı kararı) */}
                      {kalem && tema === 'satir' ? <KaralamaCerceve color={renk} tarama={0} /> : null}
                      <View style={st.adSatir}>
                        {tema === 'nokta' ? <View style={[st.nokta, { backgroundColor: renk }]} /> : null}
                        {kalem ? (
                          <KaralamaYazi color={adRenk} fontSize={olcu.kalemT} style={[st.kutuT, !olcu.tekSatir && { flexShrink: 1 }]} {...kutuYazi}>{l.label || '—'}</KaralamaYazi>
                        ) : (
                          <Text style={[st.kutuDuz, { color: adRenk, fontSize: olcu.boxT }, !olcu.tekSatir && { flexShrink: 1 }, satirY(olcu.boxT)]} {...kutuYazi}>{l.label || '—'}</Text>
                        )}
                      </View>
                      {l.ders && (dersYaz || tekGun) ? (
                        kalem ? (
                          <KaralamaYazi color={etiketRenk} fontSize={tekGun ? Math.round(olcu.boxT * 1.3) : olcu.kalemTag} style={st.kutuTag} {...kutuYazi}>{tekGun ? dersAdi(l) : dersKisa(l)}</KaralamaYazi>
                        ) : (
                          <Text style={[st.kutuTagDuz, { color: etiketRenk, fontSize: tekGun ? olcu.boxT : olcu.boxTag }, satirY(olcu.boxTag)]} {...kutuYazi}>{tekGun ? dersAdi(l) : dersKisa(l)}</Text>
                        )
                      ) : null}
                    </View>
                  ) : null}
                </View>
              );
            })}
          </View>
          </React.Fragment>
        );
      })}
      {!saatVar ? (
        <Text style={{ color: colors.textFaint, fontSize: buyuk ? 12 : 10, marginTop: 6 }}>Saatler henüz girilmemiş.</Text>
      ) : ikiOkul ? (
        <Text style={{ color: colors.textFaint, fontSize: buyuk ? 12 : 10, marginTop: 6 }}>
          Saatler: {gosterilen.name || 'okul'} ({tekGun ? GUN_UZUN[tekGun - 1].toLocaleLowerCase('tr') : bugun >= 1 && bugun <= 5 ? 'bugün' : 'pazartesi'})
        </Text>
      ) : null}
      {!week.length ? (
        <Text style={{ color: colors.textMuted, fontSize: buyuk ? 13 : 11, marginTop: 6 }}>Ders programı henüz girilmemiş — Düzenle › ile ekle.</Text>
      ) : null}
    </View>
  );
}

const st = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'stretch' },
  saatBaslik: { fontWeight: '900', letterSpacing: 0.5, paddingVertical: 4 },
  gun: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  gunT: { fontWeight: '900' },
  saatKolon: { justifyContent: 'center', paddingVertical: 6, paddingRight: 2, overflow: 'hidden' },
  saatT: { fontWeight: '700' },
  saatSatir: { flexDirection: 'row', alignItems: 'center' },
  no: { fontWeight: '900', minWidth: 16, marginRight: 3 },
  hucre: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 1, paddingVertical: 3 },
  kutu: { width: '100%', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderRadius: 7, paddingVertical: 4, paddingHorizontal: 2 },
  kutuSatir: { flexDirection: 'row', gap: 5, paddingHorizontal: 4 },
  // Tek gün görünümü: kutu hücreyi kaplamaz, ortada yazının genişliğinde (sınıf + dersin tam adı yan yana).
  tekGunKutu: { alignSelf: 'center', gap: 8, paddingHorizontal: 14, paddingVertical: 5, marginHorizontal: 0 },
  // Satır çizgili tema: sınıf yatay dikdörtgen kutu (hücre genişliğinde, hafif kavisli köşe). 999 yarıçap + iki satır daire yapıyordu.
  hap: { alignSelf: 'stretch', marginHorizontal: 10, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderRadius: 18, paddingVertical: 3, paddingHorizontal: 4 },
  adSatir: { flexDirection: 'row', alignItems: 'center', gap: 3, maxWidth: '100%' },
  nokta: { width: 6, height: 6, borderRadius: 3 },
  kutuT: { letterSpacing: 0.5 }, // yazı tipi KaralamaYazi'da (OKUL logosu gibi taralı, dolu)
  // Gazete: kutu yok, mürekkep yazı + altında sınıf renginde kalın çizgi.
  hapKalem: { borderWidth: 0, backgroundColor: 'transparent' }, // çerçeve + zemin KaralamaCerceve çizer
  kutuTag: { letterSpacing: 0.3 },
  kutuDuz: { fontWeight: '900' }, // aydınlık tema: eski düz yazı
  kutuTagDuz: { fontWeight: '900', letterSpacing: 0.3 },
  ogle: { borderTopWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center', borderRadius: 4 },
  ogleT: { fontWeight: '900', letterSpacing: 2, includeFontPadding: false },
});
