// Aktif temayı (light/dark) yöneten context.
// Tercih AsyncStorage'da saklanır; tüm ekranlar useTheme() ile aktif paleti alır.
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { PALETTES, makeShadow, setAccentNow } from '../theme';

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
// Eski sürümde seçilmiş, artık olmayan renkler (çivit, mor, yeşil, klasik mavi) turkuaza döner.
const DEFAULT_ACCENT = 'coral'; // varsayılan tema mercan (2026-11-27, kullanıcı isteği; önce turkuazdı)

export function ThemeProvider({ children }) {
  const [mode, setMode] = useState('light');
  const [accent, setAccentState] = useState(DEFAULT_ACCENT);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const [saved, acc] = await Promise.all([AsyncStorage.getItem(KEY), AsyncStorage.getItem(ACCENT_KEY)]);
        if (saved === 'light' || saved === 'dark') setMode(saved);
        if (acc && ACCENTS[acc]) setAccentState(acc);
      } catch (e) {}
      setLoaded(true);
    })();
  }, []);

  const setAccent = (a) => {
    if (!ACCENTS[a]) return;
    setAccentState(a);
    AsyncStorage.setItem(ACCENT_KEY, a).catch(() => {});
  };

  const setThemeMode = (m) => {
    setMode(m);
    AsyncStorage.setItem(KEY, m).catch(() => {});
  };

  const toggleTheme = () => setThemeMode(mode === 'light' ? 'dark' : 'light');

  const value = useMemo(() => {
    const a = ACCENTS[accent] || ACCENTS[DEFAULT_ACCENT];
    const base = PALETTES[mode] || PALETTES.light;
    const dark = mode === 'dark';
    const accentC = dark ? a.dark : a.light;
    const b = ACCENTS[a.second];
    const colors = {
      ...base,
      success: base.primary,
      onSuccess: base.onPrimary,
      accent: accentC,
      second: dark ? b.dark : b.light,
      accentDeep: dark ? a.deep : a.light,
      primary: accentC,
      primaryDark: dark ? a.light : a.press,
      onPrimary: a.darkInk ? a.ink : dark ? a.ink : '#FFFFFF',
      // Üst bant ve renkli zemin üstündeki yazı: sarı gibi açık renklerde koyu.
      onAccent: a.darkInk ? a.ink : '#FFFFFF',
    };
    // Sınıf / ünite kartları üstünde beyaz yazı var: karanlıkta da canlı (aydınlık) ton.
    setAccentNow(a.light, b.light);
    return { mode, colors, shadow: makeShadow(colors), setThemeMode, toggleTheme, accent, setAccent, loaded };
  }, [mode, accent, loaded]);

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
    };
    return { ...ust, colors, shadow: makeShadow(colors) };
  }, [ust]);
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
