// Öğretmen ana sayfasının teması (2026-12-04, kullanıcının attığı resimlerden). YALNIZ ana sayfa ve ana sayfadaki
// ders programı (tam ekran dahil); öbür ekranlar uygulama temasında kalır. Her tema kendi paletini taşır: aydınlık /
// karanlık seçiminden bağımsızdır. Seçim Ayarlar → Tema → "Ana sayfa" (yalnız öğretmen), cihazda saklanır, bütün
// ekranlarda anında değişir (modül içi dinleyiciler).
//   kubist — kübist kâğıt kabartma yüz: petrol, hardal, turuncu, bordo, krem; alçı zemin (VARSAYILAN)
//   karakalem — mürekkep karikatür çizimi (kullanıcının attığı resim): soluk adaçayı yeşili, siyah kalem çizgileri,
//               hardal sarısı lekeler; kartlar mürekkep çerçeveli, gölge yumuşak değil SERT (kâğıt kesik gibi kaymış)
//   ekose   — eski kent ressamı (kullanıcının attığı resim): ekose ceket kumaşı zemin, siyah-krem arlekin dama şeritli
//             kartlar, bantta yıpranmış yeşil sıva duvar + demir yangın merdiveni + dama panosu + pipo dumanı
//   sokak   — mürekkep çizgi roman sokak köşesi (kullanıcının attığı resim; 2026-12-06 Gotik'in yerine): yıpranmış petrol
//             duvar, somon pembe boyalı metal kutu, kat kat yırtık krem afiş + zımba teli, kalın mürekkep kontur,
//             çapraz tarama ve çizikler, lavanta / su yeşili karalama (harf DEĞİL), ahşap direk, spiral kablo
//   kolaj   — karışık teknik şehir kolajı (kullanıcının attığı resim): gazete kâğıdı zemin, yırtık kâğıt parçaları,
//             pembe / turkuaz / sarı fırça darbeleri, mürekkep gökdelen silueti, akıntılar, kartlarda kâğıt bant
// Yeni tema = AYRI SANAT KONSEPTİ olmalı, yalnız renk değil (kullanıcı). Nakış, Standart, Örgü, Gazete, Maske, Grafiti, Gotik denendi,
// kullanıcı kararıyla kaldırıldı (2026-12-04); seçmiş cihaz Kübist'e döner. Tek tema varken Ayarlar'da seçici görünmez.
import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = '@ingapp/teacher/shared/ana-sayfa-temasi';

export const ANA_SAYFA_TEMALARI = [
  { id: 'kubist', ad: 'Kübist' },
  { id: 'karakalem', ad: 'Yeşilimsi' }, // görünen ad 2026-12-05'te değişti (kimlik aynı kalır, seçim silinmesin); 2026-12-06 maviye çevrilip geri alındı
  { id: 'ekose', ad: 'Ekose' },
  { id: 'kolaj', ad: 'Kolaj' },
  { id: 'sokak', ad: 'Sokak' }, // 2026-12-06 Gotik'in yerine (Gotik beğenilmedi; seçmiş cihaz Kübist'e döner)
];
export const VARSAYILAN_ANA_TEMA = 'kubist';
// 'yok' = sanat teması kapalı: öğretmen Ayarlar → Tema'da Aydınlık / Karanlık seçince düz uygulama teması (2026-12-05).
export const SANAT_YOK = 'yok';
// Etkin tema: sanat teması seçiliyse o; kapalıysa aydınlıkta uygulama rengine göre Suluboya (Mercan) / Ebru (Turkuaz),
// karanlıkta tema yok (karanlık ton). Suluboya ve Ebru Sanat listesinde görünmez (2026-12-05).
export const etkinTema = (sanat, mod, renk) => (sanat && sanat !== SANAT_YOK ? sanat : mod === 'dark' ? null : renk === 'ocean' ? 'ebru' : 'suluboya');
const gecerli = (t) => (t === SANAT_YOK || ANA_SAYFA_TEMALARI.some((x) => x.id === t) ? t : VARSAYILAN_ANA_TEMA);

// Palet:
//   renk     — ThemeContext renk anahtarları (ekranın paleti)
//   golge    — kartların gölgesi
//   sinif    — düzeye göre sınıf renkleri [zemin, yazı] (kademe içinde 4 farklı renk)
//   kart     — kartların biçimi (köşe, kenar); kartUst — ders kartının üst şeridi (renk anahtarı ya da null)
//   kutu     — ders programındaki sınıf kutusu; rozet — ders kartındaki sınıf rozeti; sinifKart — SINIFLARIM kutusu
//   bant     — üst bandın biçimi (alt köşeler)
//   satirTuru — program satır çizgisi: zebra (varsayılan) · oluk · murekkep
//   lekeler  — boya lekesi renkleri (sayfa + kart köşesi); doku — sayfa zemini dokusu ('ekose'); kartDama — kart üstünde dama şeridi; kartBant — kartın üstüne yapıştırılmış kâğıt bant
//   hepsine  — doku ve kart dama şeridi BÜTÜN öğretmen ekranlarında, sınıf ekranları dahil (components/TemaZemini; SinifTemasi bu temada devre dışı)
//   dugme    — iç sayfalarda (doku arkadayken) dolu / seçili düğme rengi (colors.dugme)
//   icZemin  — ana sayfa dışındaki ekranların zemini {bg, bgSoft} (verilmezse renk.bg); icDoku — iç sayfa dokusu (verilmezse doku)
//   golgeTuru — elle çizilen kart gölgesi: karakalem (Kolaj) · murekkep (Sokak) · kontur (Yeşilimsi; AnaSayfaDekor KarakalemGolge)
//   dersAdiRenk — bantta ayarlar düğmesinin altındaki ders adının rengi (verilmezse onAccent, gölgeli)
//   mod      — 'dark' ise ekran koyu sayılır (durum çubuğu vb.)
export const ANA_TEMA_PALET = {
  kubist: {
    ornek: ['#2F6B6E', '#D9A93A', '#E0843A', '#8A3530'],
    renk: {
      // Zemin koyu krem, kartlar (pencereler) açık + belirgin gölge: kartlar duvardan öne çıkmış gibi (2026-12-04
      // kullanıcı: "pencereler açık, zemin biraz daha koyu, altına gölge at, 3 boyutlu görünsün"; önce #ECE8E1, sonra #F7F3EC).
      bg: '#F6F2EB', // 2026-12-06: bir ton daha açıldı (önce #E6DFD2, #EDE7DC, #F2EDE4)
      bgSoft: '#EEE9E0', // 2026-12-06: bg ile birlikte bir ton (önce #EAE4D9)
      card: '#FFFDF9', // krem kabartma (zeminden ayrılsın diye bir ton açık)
      cardSoft: '#F4EFE6',
      border: '#E4DACB',
      text: '#2A2420',
      textMuted: '#5F554C',
      textFaint: '#8F8478',
      accent: '#2F6B6E', // petrol mavisi
      second: '#D9A93A', // hardal
      accentDeep: '#2F6B6E',
      primary: '#2F6B6E',
      primaryDark: '#24575A',
      onPrimary: '#FFFFFF',
      onAccent: '#FFFFFF',
      danger: '#A33A32',
      warning: '#C2642A',
      shadowColor: '#3A2A1E',
      shadowOpacity: 0.16,
    },
    // Kabartma gölgesi: parçalar duvardan çıkıntılı, gölge sağ-alta düşer.
    golge: { shadowColor: '#3A2A1E', shadowOffset: { width: 4, height: 8 }, shadowOpacity: 0.26, shadowRadius: 10, elevation: 8 },
    sinif: {
      a: ['#2F6B6E', '#FFFFFF'], // petrol
      b: ['#D9A93A', '#2A1E08'], // hardal
      c: ['#E0843A', '#2A1406'], // turuncu
      d: ['#8A3530', '#FFFFFF'], // bordo
    },
    // Sınıf renkleri yer değiştirdi (2026-12-06 kullanıcı isteği): 6 bordo, 7 turuncu, 8 petrol.
    duzey: { 6: 'd', 7: 'c', 8: 'a' },
    // Kesik kâğıt: iki köşe büyük kavisli, kenarsız.
    kart: { borderWidth: 0, borderTopRightRadius: 30, borderBottomLeftRadius: 30, borderTopLeftRadius: 6, borderBottomRightRadius: 6 },
    kartUst: 'second',
    hepsine: true, // alçı zemin ve kart biçimi sınıf ekranları dahil her yerde (2026-12-05 kullanıcı isteği; ana sayfa düz zemin)
    // Ana sayfa dışındaki ekranlar (2026-12-06, Sokak / Kolaj özeniyle): zemin 3 ton açık (öğretmen giriş ekranıyla aynı
    // #FCFAF6), arkada soluk kâğıt kabartma düzlemleri (AnaSayfaDekor → KubistDokusu), dolu / seçili düğme petrol.
    icZemin: { bg: '#FCFAF6', bgSoft: '#F4F0E8' },
    icDoku: 'kubist',
    // Ayarlar'da iç kutular kesik köşeli, seçili ders petrol (SettingsScreen icKose; renkli süs YOK — 2026-12-06 "çok abartılı")
    icSus: 'kubist',
    dugme: '#2F6B6E',
    satirTuru: 'oluk', // program: alçıya kazınmış oyuk çizgiler (satır ve gün arası), bugünün sütunu hafif hardal
    kutu: { borderWidth: 0, borderRadius: 3, borderTopRightRadius: 14, borderBottomLeftRadius: 14, shadowColor: '#3A2A1E', shadowOffset: { width: 1, height: 2 }, shadowOpacity: 0.22, shadowRadius: 1.5, elevation: 2 },
    rozet: { borderRadius: 4, borderTopRightRadius: 18, borderBottomLeftRadius: 18 },
    sinifKart: { borderRadius: 4, borderTopRightRadius: 26, borderBottomLeftRadius: 26 },
    bant: { borderBottomLeftRadius: 0, borderBottomRightRadius: 64 },
  },
  // KARAKALEM — mürekkep karikatür (2026-12-04, kullanıcının attığı resim). Yüz / göz ÇİZİLMEZ.
  karakalem: {
    ornek: ['#A5B3B5', '#1E2321', '#E3BE2E', '#F7F8F3'],
    renk: {
      bg: '#AFBDBE', // koyu mat, hafif mavili adaçayı kâğıt (2026-12-06 kullanıcı isteği; önce #C9D9D2, sonra #B2BFB8)
      bgSoft: '#A3B1B3',
      card: '#F7F9F9',
      cardSoft: '#E5E9EA',
      border: '#707B7E', // ince çizgiler: soluk mürekkep (kart çerçevesi ayrıca koyu)
      text: '#1E2321', // mürekkep
      textMuted: '#434C4F',
      textFaint: '#6F7A7D',
      accent: '#1E2321',
      second: '#E3BE2E', // hardal
      accentDeep: '#627677', // bant: koyu adaçayı (beyaz logo okunsun)
      primary: '#1E2321',
      primaryDark: '#000000',
      onPrimary: '#F7F9F9',
      onAccent: '#FFFFFF',
      danger: '#B23A2E',
      warning: '#C98A12',
      shadowColor: '#1E2321',
      shadowOpacity: 0.9,
    },
    // Sert mürekkep gölgesi: bulanıklık yok, sağ-alta kaymış ikinci kontur gibi.
    golge: { shadowColor: '#1E2321', shadowOffset: { width: 4, height: 5 }, shadowOpacity: 0.9, shadowRadius: 0, elevation: 4 },
    golgeTuru: 'kontur', // kartın dışında kalemle bir daha geçilmiş titrek ince kontur (AnaSayfaDekor → KonturCizgi), bütün kartlarda
    // Ana sayfa dışındaki ekranlar (2026-12-06, Sokak / Kolaj özeniyle): tema sınıf dahil her yerde, zemin 3 ton açık
    // adaçayı, arkada soluk kalem konturları ve tarama (AnaSayfaDekor → KarakalemDokusu), dolu / seçili düğme mürekkep.
    hepsine: true,
    icZemin: { bg: '#C3CFD0', bgSoft: '#B6C2C4' },
    icDoku: 'karakalem',
    dugme: '#1E2321',
    sinif: {
      a: ['#E3BE2E', '#1E2321'], // hardal
      b: ['#869A9C', '#1E2321'], // adaçayı
      c: ['#2B302E', '#FFFFFF'], // mürekkep
      d: ['#6F8C99', '#FFFFFF'], // gri-mavi
    },
    // Elle çizilmiş çerçeve: kalın mürekkep kenar, köşeler hafif düzensiz.
    kart: { borderWidth: 1.8, borderColor: '#1E2321', borderTopLeftRadius: 14, borderTopRightRadius: 6, borderBottomRightRadius: 16, borderBottomLeftRadius: 5 },
    kartUst: 'second',
    dersAdiCizgi: true, // ders adının hemen altında iki kalem konturu (TeacherHomeScreen)
    dersAdiRenk: '#1E2321', // bandın sağı açık adaçayı: ders adı (ayarlar düğmesinin altı) siyah
    satirTuru: 'murekkep', // program: satır ve gün araları ince mürekkep çizgisi, bugünün sütunu hafif hardal
    kutu: { borderWidth: 1.5, borderColor: '#1E2321', borderRadius: 4, borderTopRightRadius: 10, borderBottomLeftRadius: 10, shadowColor: '#1E2321', shadowOffset: { width: 2, height: 2 }, shadowOpacity: 0.9, shadowRadius: 0, elevation: 2 },
    rozet: { borderWidth: 1.5, borderColor: '#1E2321', borderRadius: 4, borderTopRightRadius: 12, borderBottomLeftRadius: 12 },
    sinifKart: { borderWidth: 1.8, borderColor: '#1E2321', borderRadius: 6, borderTopRightRadius: 18, borderBottomLeftRadius: 18 },
    bant: { borderBottomLeftRadius: 0, borderBottomRightRadius: 0, borderBottomWidth: 2.5, borderBottomColor: '#1E2321' },
  },

  // EKOSE — eski kent ressamı (2026-12-04, kullanıcının attığı resim; "sanatsal yönünü kullan"). Resimdeki sanatsal
  // öğeler: arlekin dama (şapka, fular), ekose ceket, yıpranmış yeşil sıva duvar, demir yangın merdiveni. Yüz ÇİZİLMEZ.
  ekose: {
    ornek: ['#CDB083', '#1C1C1C', '#F1E8D4', '#3E5552'],
    renk: {
      bg: '#CDB083', // ekose ceketin deve tüyü zemini (üstünde ekose çizgileri: doku)
      bgSoft: '#C2A374',
      card: '#F7F1E3',
      cardSoft: '#EDE4CF',
      border: '#8C7A5C',
      text: '#1C1C1C',
      textMuted: '#4E463A',
      textFaint: '#857A66',
      accent: '#1C1C1C', // dama siyahı
      second: '#B8862F', // hardal ekose çizgisi
      accentDeep: '#3E5552', // bant: yıpranmış yeşil sıva
      primary: '#1C1C1C',
      primaryDark: '#000000',
      onPrimary: '#F7F1E3',
      onAccent: '#FFFFFF',
      danger: '#9E3524',
      warning: '#B8862F',
      shadowColor: '#2A2118',
      shadowOpacity: 0.3,
    },
    // Resmin yağlı boya ışığı: yumuşak, aşağı düşen derin gölge.
    golge: { shadowColor: '#2A2118', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.32, shadowRadius: 14, elevation: 7 },
    sinif: {
      a: ['#1C1C1C', '#F7F1E3'], // dama siyahı
      b: ['#B8862F', '#1C1C1C'], // hardal
      c: ['#4E7C78', '#FFFFFF'], // sıva yeşili
      d: ['#F1E8D4', '#1C1C1C'], // dama kremi
    },
    doku: 'ekose',
    // Ana sayfa DIŞINDAKİ bütün zeminler KREM, ekose çizgileri üstünde (2026-12-06 kullanıcı isteği: önce 3 ton açık deve tüyü, sonra "rengi krem yap"; ana sayfa #CDB083 kalır). Kartlar #F7F1E3 — zemin bir ton koyu ki kartlar ayrışsın.
    icZemin: { bg: '#EFE6D2', bgSoft: '#E5DAC3' },
    hepsine: true, // ekose zemin + dama şeridi bütün uygulamada, sınıf dahil (2026-12-04 kullanıcı isteği)
    // Sınıf krokisinin eşyası bu temada (teacher/sinifTema.useSinif → OturmaPlani): deve tüyü tablalı sıralar, siyah demir
    // ayak (yangın merdiveni), sıva yeşili tahta + hardal çerçeve, öğretmen masasında ve oda üstünde dama şeridi.
    // İç sayfalarda dolu / seçili düğmenin rengi = ana sayfa bandının yeşil sıvası (kullanıcı: "kahverengi düğmelerde
    // ana sayfa başlığındaki yeşili kullan"); hardal yalnız süs çizgisi. ThemeContext.ZeminSaydam → colors.dugme.
    dugme: '#3E5552',
    sinifEsya: {
      ahsap: { tabla: '#E2C68E', kenar: '#8C6A2E', demir: '#1C1C1C', oturak: '#F7F1E3', oturakKenar: '#8C7A5C', bos: 'rgba(247,241,227,0.55)', yazi: '#1C1C1C', soluk: '#6E5A3A' },
      tahta: '#3E5552',
      tahtaCerceve: '#B8862F',
      dama: true,
    },
    kartDama: true, // kartın üstünde siyah-krem arlekin dama şeridi (şapka bandı gibi)
    kart: { borderWidth: 0, borderRadius: 6 },
    kartUst: null,
    satirTuru: 'murekkep',
    kutu: { borderWidth: 1.5, borderColor: '#1C1C1C', borderRadius: 3 },
    rozet: { borderRadius: 3 },
    sinifKart: { borderRadius: 6 },
    bant: { borderBottomLeftRadius: 0, borderBottomRightRadius: 0 },
  },
  // KOLAJ — karışık teknik şehir kolajı (2026-12-04, kullanıcının attığı resim; "sanatsal yönünü unutma"): yırtık kâğıt,
  // gazete küpürü, kâğıt bant, fırça darbesi, mürekkep siluet ve akıntı. Yüz ÇİZİLMEZ; resimdeki yazılar / tabelalar alınmadı.
  kolaj: {
    ornek: ['#ECE7DD', '#1A1A1A', '#E2457E', '#2BA9A6'],
    renk: {
      bg: '#E9E4DA', // kirli beyaz duvar kâğıdı (üstünde gazete satırları: doku)
      bgSoft: '#DDD7CB',
      card: '#FBF8F1',
      cardSoft: '#F0EBDF',
      border: '#BDB4A4',
      text: '#1A1A1A',
      textMuted: '#4B4741',
      textFaint: '#86807A',
      accent: '#D63A72', // pembe fırça
      second: '#2BA9A6', // turkuaz
      accentDeep: '#232323', // bant: mürekkep siyahı (beyaz logo)
      primary: '#1A1A1A',
      primaryDark: '#000000',
      onPrimary: '#FBF8F1',
      onAccent: '#FFFFFF',
      danger: '#C0392B',
      warning: '#E0A21E',
      shadowColor: '#3A342C',
      shadowOpacity: 0.2,
    },
    // Asıl gölge karakalem (golgeTuru → AnaSayfaDekor KarakalemGolge, bütün kartlar — ui.Card ve Ayarlar dahil); bu yalnız hafif derinlik.
    golge: { shadowColor: '#3A342C', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.12, shadowRadius: 2, elevation: 1 },
    golgeTuru: 'karakalem',
    sinif: {
      a: ['#E2457E', '#FFFFFF'], // pembe
      b: ['#2BA9A6', '#FFFFFF'], // turkuaz
      c: ['#F2C230', '#1A1A1A'], // taksi sarısı
      d: ['#1A1A1A', '#FFFFFF'], // mürekkep
    },
    hepsine: true, // kolaj zemini, kâğıt bant ve karakalem gölge BÜTÜN ekranlarda, sınıf dahil (2026-12-06 yeniden yapım)
    dugme: '#232323', // iç sayfalarda dolu / seçili düğme: bandın mürekkep siyahı
    // Ana sayfa dışındaki ekranların zemini 3 ton açık (Sokak'taki gibi; ana sayfa #E9E4DA / #DDD7CB kalır).
    icZemin: { bg: '#F5F1EA', bgSoft: '#EAE5DB' },
    doku: 'kolaj', // gazete küpürleri, yırtık kâğıt, bant, raster noktalar (AnaSayfaDekor → KolajDokusu; iç sayfada soluk)
    kartBant: true, // kartın üstüne çapraz yapıştırılmış, tırtıklı uçlu kâğıt bant (KartBant; ui.Card dahil her kartta)
    // lekeler yok: sayfadaki ve kart köşesindeki boya lekeleri kullanıcı isteğiyle kaldırıldı (2026-12-05)
    kart: { borderWidth: 0, borderRadius: 2 },
    kartUst: null,
    satirTuru: 'murekkep',
    kutu: { borderRadius: 2, borderBottomRightRadius: 8 },
    rozet: { borderRadius: 2 },
    sinifKart: { borderRadius: 2 },
    bant: { borderBottomLeftRadius: 0, borderBottomRightRadius: 0 },
  },
  // SOKAK — mürekkep çizgi roman sokak köşesi (2026-12-06, kullanıcının attığı resim: "renk, doku, lekeler, çizgiler,
  // stilize üslup bu resme göre"). Alınan: yıpranmış petrol-mavi duvar, somon pembe boyalı metal (kutu köşeleri
  // yuvarlak), kat kat yapıştırılmış yırtık krem afişler ve zımba telleri, kalın mürekkep konturlar, çapraz tarama +
  // çizikler, lavanta / su yeşili sprey karalamaları, ahşap direk, spiral metal kablo. Resimdeki yazılar, tabelalar,
  // rakamlar ve telefonun kendisi ALINMADI (karalamalar harf değil). Yüz yok.
  sokak: {
    ornek: ['#D98B7A', '#4E7A82', '#EFE3C8', '#1A1717'],
    renk: {
      bg: '#E6DDD0', // kirli afiş duvarı (üstünde soluk yırtık afiş + çizik dokusu)
      bgSoft: '#DCD2C3',
      card: '#FBF6EC', // krem afiş kâğıdı
      cardSoft: '#F2EBDD',
      border: '#C2B6A4',
      text: '#1C1A1A',
      textMuted: '#4F4A46',
      textFaint: '#8A827A',
      accent: '#C4685A', // koyu somon (boyalı metal)
      second: '#4E7A82', // yıpranmış petrol duvar
      accentDeep: '#4E7A82', // bant: petrol duvar (beyaz logo okunur)
      primary: '#3C646C',
      primaryDark: '#2E4F56',
      onPrimary: '#FFFFFF',
      onAccent: '#FFFFFF',
      danger: '#B23A2E',
      warning: '#D98B3A',
      shadowColor: '#161616',
      shadowOpacity: 0.3,
    },
    // Çizgi roman paneli: sağ-alta kaymış DÜZ mürekkep gölgesi (bulanıklık yok); kartlarda ayrıca dışında "/" tarama
    // (golgeTuru 'murekkep' → AnaSayfaDekor MurekkepGolgeCizim, aynı 5 px blok — Android'de RN gölgesi bulanık olduğu için).
    golge: { shadowColor: '#1A1717', shadowOffset: { width: 5, height: 5 }, shadowOpacity: 1, shadowRadius: 0, elevation: 3 },
    golgeTuru: 'murekkep',
    sinif: {
      a: ['#D98B7A', '#1A1414'], // somon metal
      b: ['#4E7A82', '#FFFFFF'], // petrol duvar
      c: ['#EFE3C8', '#1A1414'], // afiş kâğıdı
      d: ['#7B6A9B', '#FFFFFF'], // lavanta karalama
      e: ['#7FB7A4', '#1A1414'], // su yeşili — banttaki sprey karalamasının rengi (yalnız 5. sınıf; kullanıcı seçimi —
      // hardal, ahşap kahvesi, gül kurusu da denendi)
      f: ['#7FA8C9', '#1A1414'], // soluk sprey mavisi — su yeşiliyle aynı açıklıkta (yalnız 8. sınıf)
    },
    // Sınıf renkleri (2026-12-06 kullanıcı isteği): 5 sprey mavisi, 6 lavanta, 7 somon, 8 petrol.
    // (Su yeşili 'e' şu an kullanılmıyor.)
    duzey: { 5: 'f', 6: 'd', 7: 'a', 8: 'b' },
    hepsine: true, // çizgi roman zemini, kart şeridi ve mürekkep gölge BÜTÜN ekranlarda, sınıf dahil (2026-12-06 "e hani stilize")
    dugme: '#3C646C', // iç sayfalarda dolu / seçili düğme: bandın petrolü
    // Ana sayfa dışındaki ekranların zemini 3 ton açık (2026-12-06 kullanıcı isteği; ana sayfa #E6DDD0 / #DCD2C3 kalır).
    icZemin: { bg: '#F4EDE4', bgSoft: '#EAE2D6' },
    doku: 'sokak', // sayfa zemini: soluk yırtık afiş katmanları, zımba telleri, çizik taramaları (AnaSayfaDekor → ZeminDokusu)
    kart: { borderWidth: 2, borderColor: '#1A1717', borderRadius: 10 },
    kartDama: 'sokak', // her kartın üstünde somon boyalı metal levha şeridi (vida, çizik, mürekkep kontur — KartDama)
    satirTuru: 'murekkep',
    kutu: { borderWidth: 1.5, borderColor: '#1A1717', borderRadius: 6 },
    rozet: { borderRadius: 6 },
    sinifKart: { borderRadius: 10, borderWidth: 2, borderColor: '#1A1717' },
    bant: { borderBottomLeftRadius: 0, borderBottomRightRadius: 0, borderBottomWidth: 3, borderBottomColor: '#1A1717' },
  },
  // SULUBOYA — Aydınlık + Mercan (2026-12-05, kullanıcı: "bu çok teknolojik duruyor, sanat temalarının mantığıyla yap").
  // Sanat listesinde görünmez: Ayarlar → Tema → Aydınlık + Uygulama rengi Mercan seçilince gelir (ThemeContext → useEtkinTema).
  // Konsept: sıcak soğuk-pres suluboya kâğıdı (ince gren), mercan / safran / adaçayı / çivit yıkamalar — kenarında
  // koyulaşan pigment çizgisi, granülasyon noktaları; kartlar organik (eşit olmayan köşe), yumuşak dağınık gölge,
  // kart köşesinde boya lekesi; bantta üst üste binen yıkamalar.
  suluboya: {
    ornek: ['#D8664F', '#B9A6E0', '#9FDCC6', '#26365F'],
    renk: {
      // 2026-12-05 kullanıcı seçimi: beyaz zemin + beyaz pencere; mercan + lila, nane, lacivert. Önce denenenler
      // beğenilmedi: krem zemin + safran/adaçayı/çivit; şeftali/gül/mürdüm; mercan tonları + gri; mercanlı
      // pencereler; yalnız mercan + beyaz.
      bg: '#FFFFFF',
      bgSoft: '#FFF6F3',
      card: '#FFFFFF', // beyaz pencere, ince mercan çerçeve (kart)
      cardSoft: '#FAF7F6',
      border: '#F6CFC5',
      text: '#2E2523',
      textMuted: '#6B5F5C',
      textFaint: '#A39592',
      accent: '#C9553F', // mercan pigmenti
      second: '#26365F', // lacivert
      accentDeep: '#D8664F', // bant: mercan yıkama
      primary: '#C9553F',
      primaryDark: '#A8432F',
      onPrimary: '#FFFFFF',
      onAccent: '#FFFFFF',
      danger: '#B23A2E',
      warning: '#C98A12',
      shadowColor: '#1F5F66',
      shadowOpacity: 0.14,
    },
    // Petrol tonlu gölge (2026-12-05 kullanıcı isteği; önce mercandı). 2026-12-06 koyulaştırıldı ve alta indirildi
    // (kullanıcı: "pencerelerin altına gölge, varsa daha da koyult"; önce opacity 0.16, y 6, elevation 4).
    golge: { shadowColor: '#1F5F66', shadowOffset: { width: 0, height: 9 }, shadowOpacity: 0.32, shadowRadius: 12, elevation: 8 },
    sinif: {
      a: ['#B9A6E0', '#2E2545'], // lila (6, 9)
      b: ['#9FDCC6', '#173A30'], // nane (5, 12)
      c: ['#D8664F', '#FFFFFF'], // mercan (8, 10)
      d: ['#26365F', '#FFFFFF'], // lacivert (7, 11)
    },
    doku: 'suluboya', // kâğıt greni + çok soluk yıkama izleri (AnaSayfaDekor → ZeminDokusu)
    // lekeler yok: sayfadaki ve kart köşesindeki boya lekeleri kullanıcı isteğiyle kaldırıldı (2026-12-05)
    kart: { borderWidth: 1.5, borderColor: '#F6CFC5', borderTopLeftRadius: 22, borderTopRightRadius: 10, borderBottomRightRadius: 24, borderBottomLeftRadius: 12 },
    kartUst: null,
    satirTuru: 'murekkep', // öbür temalar gibi bölmeli program: satır ve gün arası ince çizgi (2026-12-05)
    cizgiRenk: 'rgba(216,102,79,0.38)', // mercan
    cizgiKoyu: '#D8664F', // saat sütununun çizgisi
    kutu: { borderWidth: 0, borderTopLeftRadius: 14, borderBottomRightRadius: 14, borderTopRightRadius: 6, borderBottomLeftRadius: 6 },
    rozet: { borderTopLeftRadius: 16, borderBottomRightRadius: 16, borderTopRightRadius: 6, borderBottomLeftRadius: 6 },
    sinifKart: { borderTopLeftRadius: 18, borderBottomRightRadius: 18, borderTopRightRadius: 6, borderBottomLeftRadius: 6 },
    bant: { borderBottomLeftRadius: 44, borderBottomRightRadius: 12 },
  },
  // EBRU — Aydınlık + Turkuaz (2026-12-05, aynı istek). Sanat listesinde görünmez: Aydınlık + Uygulama rengi Turkuaz.
  // Konsept: Türk ebru sanatı — derin turkuaz teknede taraklı (gelgit) ebru bantları, battal (halkalı) damlalar;
  // krem ebru kâğıdı zemini üstünde soluk damar izleri; her kartın üstünde ince ebru şeridi.
  ebru: {
    ornek: ['#1F6F73', '#F4EEDC', '#C8503C', '#2F4E8C'],
    renk: {
      bg: '#EEF0E8', // ebru kâğıdı (soğuk krem)
      bgSoft: '#E3E7DD',
      card: '#FFFEFA',
      cardSoft: '#F1F4EE',
      border: '#D3DCD3',
      text: '#1F2E33',
      textMuted: '#4E5F63',
      textFaint: '#879598',
      accent: '#1E7F7E', // turkuaz boya
      second: '#C8503C', // ebru kırmızısı (aşı boyası)
      accentDeep: '#1F6F73', // bant: tekne turkuazı
      primary: '#1E7F7E',
      primaryDark: '#16615F',
      onPrimary: '#FFFFFF',
      onAccent: '#FFFFFF',
      danger: '#B23A2E',
      warning: '#C98A12',
      shadowColor: '#1F3A3C',
      shadowOpacity: 0.14,
    },
    // 2026-12-06 koyulaştırıldı (kullanıcı isteği; önce opacity 0.14, y 4, elevation 3).
    golge: { shadowColor: '#1F3A3C', shadowOffset: { width: 0, height: 7 }, shadowOpacity: 0.28, shadowRadius: 11, elevation: 6 },
    sinif: {
      a: ['#2A9D94', '#FFFFFF'], // turkuaz
      b: ['#2F4E8C', '#FFFFFF'], // lâcivert
      c: ['#C8503C', '#FFFFFF'], // aşı kırmızısı
      d: ['#E3B04B', '#2A1E08'], // sarı toprak
    },
    doku: 'ebru', // soluk ebru damarları + seyrek halkalı damla (AnaSayfaDekor → ZeminDokusu)
    kartDama: 'ebru', // kart üstünde ince ebru şeridi (KartDama)
    kart: { borderWidth: 0, borderRadius: 14 },
    kartUst: null,
    satirTuru: 'murekkep', // bölmeli program (2026-12-05)
    cizgiRenk: 'rgba(30,127,126,0.38)', // turkuaz
    cizgiKoyu: '#1E7F7E',
    kutu: { borderWidth: 0, borderRadius: 14 },
    rozet: { borderRadius: 14 },
    sinifKart: { borderRadius: 14 },
    bant: { borderBottomLeftRadius: 0, borderBottomRightRadius: 0 },
  },
};

// Düzey → renk sırası (theme.GRADE_COLORS gibi kademe içinde 4 farklı renk).
const DUZEY = { 1: 'a', 2: 'b', 3: 'c', 4: 'd', 5: 'b', 6: 'a', 7: 'd', 8: 'c', 9: 'a', 10: 'c', 11: 'd', 12: 'b' };
// Sınıf adına göre [zemin, yazı]; tema yoksa null (uygulamanın sınıf rengi kullanılır).
// Bütün düzeyler için temanın sınıf rengi: { 1: renk, …, 12: renk } (theme.js → setTemaSinifNow).
export function temaDuzeyRenkleri(tema) {
  const P = ANA_TEMA_PALET[tema];
  if (!P || !P.sinif) return null;
  const h = {};
  for (let g = 1; g <= 12; g++) h[g] = P.sinif[(P.duzey && P.duzey[g]) || DUZEY[g] || 'a'][0];
  return h;
}
export function anaTemaSinif(tema, label) {
  const P = ANA_TEMA_PALET[tema];
  if (!P) return null;
  const g = +((String(label || '').match(/^\s*(\d{1,2})/) || [])[1]);
  return P.sinif[(P.duzey && P.duzey[g]) || DUZEY[g] || 'a'];
}

let simdiki = VARSAYILAN_ANA_TEMA;
let yuklendi = false;
const dinleyiciler = new Set();
const yayinla = () => dinleyiciler.forEach((f) => f(simdiki));

export function anaSayfaTemasiSec(t) {
  simdiki = gecerli(t);
  AsyncStorage.setItem(KEY, simdiki).catch(() => {});
  yayinla();
}

export function useAnaSayfaTemasi() {
  const [tema, setTema] = useState(simdiki);
  useEffect(() => {
    dinleyiciler.add(setTema);
    if (!yuklendi) {
      yuklendi = true;
      AsyncStorage.getItem(KEY)
        .then((v) => {
          if (v) {
            simdiki = gecerli(v);
            yayinla();
          }
        })
        .catch(() => {});
    } else setTema(simdiki);
    return () => dinleyiciler.delete(setTema);
  }, []);
  return tema;
}
