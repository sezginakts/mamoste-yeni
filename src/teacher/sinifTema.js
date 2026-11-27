import { useMemo } from 'react';
import { useTheme } from '../context/ThemeContext';

// Sınıf ekranının nostaljik teması (kullanıcı isteği, 2026-11-23): sarı formika sıralar, yeşil demir ayak, beyaz
// zemin (önce açık yeşildi, 2026-11-27 beyaz — kullanıcı isteği), ahşap çerçeveli yeşil yazı tahtası. Kroki (OturmaPlani) ve sınıf ekranının başlık/sekmeleri
// aynı renkleri kullanır.
export const AHSAP = { tabla: '#FFD43B', kenar: '#E5B000', demir: '#2F6B57', oturak: '#FFF6CC', oturakKenar: '#E5B000', bos: 'rgba(255,255,255,0.35)', yazi: '#2B2A1F', soluk: '#B98F00' };
export const SINIF = { zemin: '#FFFFFF', duvar: '#2F6B57', tahta: '#2E5A4B', tahtaCerceve: '#C99A2E', tebesir: '#F4F1E6', yazi: '#111111', soluk: '#2E2E2E' }; // yazılar siyah (kullanıcı isteği)

// Karanlık temada sınıf ekranı da karanlık (2026-11-27, kullanıcı isteği — beyaz zemin karanlıkta sırıtıyordu):
// zemin ve yazılar temadan, duvar (kroki çerçevesi) bir ton açık yeşil; sıralar, öğretmen masası ve tahta aynı kalır.
export function useSinif() {
  const { mode, colors } = useTheme();
  return useMemo(
    () => (mode === 'dark' ? { ...SINIF, zemin: colors.bg, duvar: '#5E9C84', yazi: colors.text, soluk: colors.textMuted } : SINIF),
    [mode, colors]
  );
}
