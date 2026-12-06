// Aktif temayı (light/dark) yöneten context.
// Tercih AsyncStorage'da saklanır; tüm ekranlar useTheme() ile aktif paleti alır.
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { PALETTES, makeShadow, setAccentNow, setKaranlikNow, setTemaSinifNow } from '../theme';
import { usePremium } from '../premium/premium';
import { ANA_TEMA_PALET, temaDuzeyRenkleri, useAnaSayfaTemasi, etkinTema } from '../teacher/anaSayfaTemasi';

const KEY = '@ingapp/theme/v1';
const ACCENT_KEY = '@ingapp/accent/v1';
const ThemeContext = createContext(null);

// Uygulama rengi: light = aydınlık temada, dark = karanlık temada, deep = üst bant (karanlık),
// press = aydınlıkta düğme gölgesi / koyu ton, ink = karanlıkta renkli düğmenin yazısı, second = eşlik eden renk.
// Düğmeler, vurgular ve üst bant bu renkten; kısayollar, sınıf / ünite / etkinlik kartları iki renk arasında döner. Anlamı olan renkler ayrı: doğru = success (turkuaz), hata = danger (mercan).
// Tema yalnız iki renk: mercan ve turkuaz. Gök mavisi ve fuşya tema değil;
// sadece sınıf kutusu ve ders programı zeminlerinde kullanılan sınıf renkleri (theme.js → CLASS_COLORS / GRADE_COLORS).
export const ACCENTS = {
  coral: { label: 'Mercan', light: '#E2574C', dark: '#FB8A7B', deep: '#9F2D24', press: '#B4382E', ink: '#3D1A16', second: 'ocean' },
  ocean: { label: 'Turkuaz', light: '#0D9488', dark: '#2DD4BF', deep: '#115E59', press: '#0F766E', ink: '#042F2B', second: 'coral' },
};
// Karanlık temanın renkleri (tema rengi seçiminden bağımsız). bant = üst bant (zeminden koyu), vurgu = düğme/bağlantı,
// murekkep = vurgu dolgulu düğmenin yazısı, kartA/kartB = beyaz yazılı ünite/etkinlik kartı dolguları.
// Karanlık ton SEÇİLİR (Ayarlar → Karanlık ton; karanlıkta "Uygulama Rengi"nin yerine): taban = zemin/kart/yazı
// (yoksa theme.js → DARK), geri kalanı vurgular. Yeni ton eklemek = buraya bir satır.
export const KARANLIK_TONLAR = {
  lacivert: { label: 'Lacivert', ornek: '#3A4866', taban: {}, bant: '#3A4866', vurgu: '#A5B4FC', vurguKoyu: '#818CF8', ikinci: '#7DD3FC', murekkep: '#1E1B4B', yesil: '#86EFAC', kirmizi: '#FCA5A5', basariZemin: '#1F3A2E', hataZemin: '#3F2430', kartA: '#5B5FA8', kartB: '#3F6C93' },
  // Kehribar (2026-11-27, kullanıcı isteği: zemin lacivertteki gibi kalsın, öbür renkler değişsin — önce denenen
  // "Grafit" gri zemin beğenilmedi): aynı lacivert zemin, bal sarısı vurgu, gül pembesi ikinci renk; sınıf renkleri
  // de bu takımdan (sinif: aile → ton; theme.js → setKaranlikNow).
  kehribar: {
    label: 'Kehribar',
    ornek: '#3A4866',
    taban: {},
    bant: '#3A4866',
    vurgu: '#F6C177',
    vurguKoyu: '#E0A64F',
    ikinci: '#F4A6C6',
    murekkep: '#2B1D05',
    yesil: '#A7E3A1',
    kirmizi: '#F7A8A8',
    basariZemin: '#24402F',
    hataZemin: '#43283A',
    kartA: '#F6C177', // yıllık plan kartlarının bandı: vurgu sarısı (2026-11-28, kullanıcı isteği; önce kahve #8A6A3A)
    kartB: '#8A4E6B',
    sinif: { coral: '#F9A8D4', ocean: '#FDE68A', sky: '#C7D2FE', sari: '#FDBA74', fuchsia: '#F5D0FE' },
  },
};
const DEFAULT_TON = 'kehribar'; // varsayılan karanlık ton Kehribar (2026-11-27, kullanıcı isteği)
const TON_KEY = '@ingapp/dark-tone/v1';
// Eski sürümde seçilmiş, artık olmayan renkler (çivit, mor, yeşil, klasik mavi) turkuaza döner.
const DEFAULT_ACCENT = 'coral'; // varsayılan tema mercan (2026-11-27, kullanıcı isteği; önce turkuazdı)

export function ThemeProvider({ children }) {
  const [mode, setMode] = useState('light');
  const [secilenRenk, setAccentState] = useState(DEFAULT_ACCENT);
  const [secilenTon, setTonState] = useState(DEFAULT_TON);
  const [loaded, setLoaded] = useState(false);
  // Tema rengi / karanlık ton seçimi Premium'da (premium.js): kilitliyken varsayılan renkler kullanılır, seçim silinmez.
  const { kilitli } = usePremium();
  // Sanat teması değişince (ya da kapanınca) bu palet yeniden kurulsun: sınıf / vurgu renkleri temadan kalmasın.
  const sanat = useAnaSayfaTemasi();

  useEffect(() => {
    (async () => {
      try {
        const [saved, acc, tn] = await Promise.all([AsyncStorage.getItem(KEY), AsyncStorage.getItem(ACCENT_KEY), AsyncStorage.getItem(TON_KEY)]);
        // Karanlık mod KALDIRILDI (2026-12-05, kullanıcı kararı): kayıtlı 'dark' yok sayılır, uygulama hep aydınlık.
        // (Gotik gibi koyu sanat teması kendi modunu AnaSayfaTemasi'nda verir.)
        if (acc && ACCENTS[acc]) setAccentState(acc);
        if (tn && KARANLIK_TONLAR[tn]) setTonState(tn);
      } catch (e) {}
      setLoaded(true);
    })();
  }, []);

  const setAccent = (a) => {
    if (!ACCENTS[a]) return;
    setAccentState(a);
    AsyncStorage.setItem(ACCENT_KEY, a).catch(() => {});
  };

  const setDarkTone = (t) => {
    if (!KARANLIK_TONLAR[t]) return;
    setTonState(t);
    AsyncStorage.setItem(TON_KEY, t).catch(() => {});
  };

  const setThemeMode = () => {
    setMode('light');
    AsyncStorage.setItem(KEY, 'light').catch(() => {});
  };

  const toggleTheme = () => setThemeMode('light');
  const temaKilitli = kilitli;

  const value = useMemo(() => {
    const ton = kilitli ? DEFAULT_TON : secilenTon;
    const accent = kilitli ? DEFAULT_ACCENT : secilenRenk;
    const a = ACCENTS[accent] || ACCENTS[DEFAULT_ACCENT];
    const base = PALETTES[mode] || PALETTES.light;
    const dark = mode === 'dark';
    const b = ACCENTS[a.second];
    // Sınıf renkleri (theme.js → gradeColor, classColorFor) karanlıkta yumuşak tonlara döner; ilk çizimden önce kurulmalı.
    setKaranlikNow(dark, dark ? (KARANLIK_TONLAR[ton] || KARANLIK_TONLAR[DEFAULT_TON]).sinif : null);
    setTemaSinifNow(null); // öğretmen teması (AnaSayfaTemasi) yeniden kurar
    if (dark) {
      // KARANLIK TEMA (2026-11-27, kullanıcı isteği): mercan / turkuaz YOK — seçilen tema rengi ne olursa olsun koyu
      // lacivert zemine uygun tek takım: koyu lacivert üst bant, lavanta vurgu, açık mavi ikinci renk; doğru/yanlış
      // yumuşak yeşil/kırmızı.
      const K = KARANLIK_TONLAR[ton] || KARANLIK_TONLAR[DEFAULT_TON];
      const colors = {
        ...base,
        ...K.taban,
        success: K.yesil,
        onSuccess: K.murekkep,
        danger: K.kirmizi,
        warning: K.kirmizi,
        gold: K.kirmizi,
        successSoft: K.basariZemin,
        dangerSoft: K.hataZemin,
        accent: K.vurgu,
        second: K.ikinci,
        accentDeep: K.bant,
        primary: K.vurgu,
        primaryDark: K.vurguKoyu,
        onPrimary: K.murekkep,
        onAccent: '#FFFFFF',
      };
      // Ünite / etkinlik kartları beyaz yazılı dolgu: koyu zemine uyan orta tonlar.
      setAccentNow(K.kartA, K.kartB);
      return { mode, colors, shadow: makeShadow(colors), setThemeMode, toggleTheme, accent, setAccent, darkTone: ton, setDarkTone, temaKilitli, loaded };
    }
    const accentC = a.light;
    const colors = {
      ...base,
      success: base.primary,
      onSuccess: base.onPrimary,
      accent: accentC,
      second: b.light,
      accentDeep: a.light,
      primary: accentC,
      primaryDark: a.press,
      onPrimary: a.darkInk ? a.ink : '#FFFFFF',
      // Üst bant ve renkli zemin üstündeki yazı: sarı gibi açık renklerde koyu.
      onAccent: a.darkInk ? a.ink : '#FFFFFF',
    };
    setAccentNow(a.light, b.light);
    return { mode, secilenMod: mode, colors, shadow: makeShadow(colors), setThemeMode, toggleTheme, accent, setAccent, darkTone: ton, setDarkTone, temaKilitli, loaded };
  }, [mode, secilenRenk, secilenTon, loaded, kilitli, sanat]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme, ThemeProvider içinde kullanılmalı');
  return ctx;
}

// Stil fabrikasını aktif palete göre memoize eden yardımcı.
// Kullanım: const styles = useThemedStyles(makeStyles);
export function useThemedStyles(factory) {
  const { colors, shadow } = useTheme();
  return useMemo(() => factory(colors, shadow), [colors, shadow, factory]);
}

// Sınıf teması (kullanıcı isteği, 2026-11-23): sınıf ekranı ve oradan açılan ekranlar (test, görev, deneme, soru havuzu,
// ödev ekranı, öğrenci ekleme…) aynı nostaljik temada (zemin 2026-11-27'den beri BEYAZ, açık yeşil beğenilmedi) — "sınıfın içinde olduğumuz belli olsun". Üstteki paleti açık
// yeşil zemin + koyu yeşil vurguyla örter; kartlar, giriş kutuları ve pencereler BEYAZ (krem sarısıydı, 2026-11-27 beyaz — kullanıcı isteği),
// çizgileri altın sarısı (kullanıcı isteği). Yalnız aydınlık modda (karanlıkta açık zemin göz yorar).
// Renkler teacher/sinifTema.js ile aynı.
// Yazılar SİYAH (kullanıcı isteği: yeşil/beyaz yazı karışık olmasın); koyuYazi = Chip ve SmallButton da yazıyı siyah,
// dolu düğmeyi sıra sarısı (dolgu) zeminle çizer (teacher/ui.js).
const SINIF_RENK = { zemin: '#FFFFFF', zeminKoyu: '#F1F3F2', kart: '#FFFFFF', cizgi: '#EBCB6A', vurgu: '#2F6B57', vurguKoyu: '#24533F', yazi: '#111111', soluk: '#2E2E2E', silik: '#6A6A6A', dolgu: '#FFD43B' };
export function SinifTemasi({ children }) {
  const ust = useTheme();
  const value = useMemo(() => {
    if (ust.mode === 'dark') return ust;
    // Zemini bütün uygulamaya yayılan öğretmen teması (palet `hepsine`, Ekose): sınıf ekranları da o temada
    // (2026-12-04 kullanıcı isteği: "tüm uygulamaya yay sınıf dahil").
    const AT = ust.colors.anaTema && ANA_TEMA_PALET[ust.colors.anaTema];
    if (AT && AT.hepsine) return ust;
    const colors = {
      ...ust.colors,
      bg: SINIF_RENK.zemin,
      bgSoft: SINIF_RENK.zeminKoyu,
      card: SINIF_RENK.kart,
      cardSoft: SINIF_RENK.zeminKoyu,
      border: SINIF_RENK.cizgi,
      text: SINIF_RENK.yazi,
      textMuted: SINIF_RENK.soluk,
      textFaint: SINIF_RENK.silik,
      koyuYazi: true,
      dolgu: SINIF_RENK.dolgu,
      accent: SINIF_RENK.vurgu,
      primary: SINIF_RENK.vurgu,
      primaryDark: SINIF_RENK.vurguKoyu,
      accentDeep: SINIF_RENK.vurgu,
      anaTema: undefined, // öğretmen temasının kart biçimi sınıf ekranlarına geçmesin
    };
    return { ...ust, colors, shadow: makeShadow(colors) };
  }, [ust]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
// Ekranın zemini saydam (components/TemaZemini): arkadaki tema dokusu görünsün diye colors.bg = 'transparent';
// düz zemin gereken yerler (alt düğme şeridi, pencere, giriş kutusu, durum çubuğu örtüsü) colors.bgDolu || colors.bg kullanır;
// colors.dokulu = arkada doku var: çerçeveli (içi boş) düğmeler kart renginde dolu, başlık bandı düz (teacher/ui.js).
// acik false iken palet aynen geçer (ağaç yapısı değişmesin — tema değişince ekran yeniden kurulmasın).
export function ZeminSaydam({ acik, children }) {
  const ust = useTheme();
  const value = useMemo(
    () => {
      if (!acik) return ust;
      // Palet `icZemin` (Sokak): ana sayfa dışındaki ekranların zemini ana sayfadakinden açık.
      const P = ANA_TEMA_PALET[ust.colors.anaTema] || {};
      const ic = P.icZemin || {};
      return { ...ust, colors: { ...ust.colors, bg: 'transparent', bgDolu: ic.bg || ust.colors.bg, bgSoft: ic.bgSoft || ust.colors.bgSoft, dokulu: true, dugme: P.dugme } };
    },
    [ust, acik]
  );
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

// Ekranı sınıf temasıyla sarar (App.js'te sınıf ekranları kaydedilirken).
export const sinifTemali = (Ekran) => {
  const Sarili = (props) => (
    <SinifTemasi>
      <Ekran {...props} />
    </SinifTemasi>
  );
  Sarili.displayName = `SinifTemali(${Ekran.displayName || Ekran.name || 'Ekran'})`;
  return Sarili;
};

// Öğretmen teması (teacher/anaSayfaTemasi.js: Kübist / Örgü / Gazete / Maske): paleti, gölgeyi ve kart biçimini
// örter (aydınlık / karanlıktan bağımsız; tema kendi zeminini taşır). 2026-12-04'ten beri (kullanıcı: "bu temayı
// uygulamadaki bütün pencerelere uygula") öğretmenin BÜTÜN ekranlarında: App.js → OgretmenTemasi (uygulama=true).
// Ana sayfa yine kendisi de sarar (aynı tema, zararsız). Sınıf temalı ekranlar (SinifTemasi) kendi renklerinde kalır —
// paleti `hepsine` olan tema (Ekose) hariç: o temanın zemini ve kart şeridi sınıf dahil her ekranda (components/TemaZemini).
// colors.anaTema = tema kimliği (HomeTimetable, ana sayfa dekoru ve ui.Card buna bakar).
// Öğretmenin etkin teması: Sanat seçiliyse o; değilse aydınlıkta uygulama rengine göre Suluboya / Ebru; karanlıkta yok.
export function useEtkinTema() {
  const sanat = useAnaSayfaTemasi();
  const { secilenMod, mode, accent } = useTheme();
  return etkinTema(sanat, secilenMod || mode, accent);
}

export function AnaSayfaTemasi({ tema, uygulama = false, children }) {
  const ust = useTheme();
  const value = useMemo(() => {
    const P = ANA_TEMA_PALET[tema];
    if (!P) return ust;
    if (uygulama) {
      // Uygulama geneli: sınıf renkleri (gradeColor…) ve kart çifti renkleri de temaya uysun (karanlık ton kapalı).
      setKaranlikNow(P.mod === 'dark', null);
      setAccentNow(P.renk.accent, P.renk.second);
      setTemaSinifNow(temaDuzeyRenkleri(tema)); // sınıf kutuları her ekranda temanın sınıf renkleri
    }
    const mod = P.mod || 'light';
    // Başarı / hata zeminleri: tema vermediyse temanın aydınlık / koyu oluşuna göre.
    const zemin = mod === 'dark' ? { successSoft: '#1F3A33', dangerSoft: '#3D1A18' } : { successSoft: '#D5F2EE', dangerSoft: '#FBE1DD' };
    const colors = { ...ust.colors, ...zemin, ...P.renk, anaTema: tema };
    return { ...ust, mode: mod, colors, shadow: P.golge };
  }, [ust, tema, uygulama]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
