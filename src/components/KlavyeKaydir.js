import React, { useRef } from 'react';
import { View, Keyboard, TextInput, Platform, findNodeHandle } from 'react-native';

// Klavye açıkken parmak AŞAĞI sürüklenirse (içerik aşağı çekilir) klavye kapanır (2026-12-05, kullanıcı isteği).
// Sayfayı aşağı okumak için yapılan kaydırma (parmak YUKARI) klavyeyi KAPATMAZ — kullanıcı: "sayfayı aşağı indirince
// klavye kapanmasın". Boşluğa dokununca kapanma (ScrollView varsayılanı) aynen sürer.
// onTouch* dinleyicileri dokunma sistemine karışmaz (yalnız izler): kaydırma, düğmeler, sürükleme eskisi gibi çalışır.
// Yazı kutusunun içinde başlayan sürükleme (metin seçme) sayılmaz.
const ESIK = 40; // px — küçük titreme kapatmasın

export default function KlavyeKaydir({ children }) {
  const bas = useRef(null);

  if (Platform.OS === 'web') return children;

  const basla = (e) => {
    bas.current = null;
    const t = e.nativeEvent.touches;
    if ((t && t.length > 1) || !Keyboard.isVisible()) return;
    let kutuda = false;
    try {
      const odak = TextInput.State.currentlyFocusedInput && TextInput.State.currentlyFocusedInput();
      const tag = odak ? findNodeHandle(odak) : null;
      kutuda = tag != null && e.nativeEvent.target === tag;
    } catch {}
    if (kutuda) return;
    bas.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY };
  };

  const hareket = (e) => {
    const b = bas.current;
    if (!b) return;
    const dy = e.nativeEvent.pageY - b.y;
    const dx = Math.abs(e.nativeEvent.pageX - b.x);
    if (dy < -ESIK) { bas.current = null; return; } // yukarı kaydırma: sayfa aşağı iniyor, klavye kalsın
    if (dy > ESIK && dy > 2 * dx) {
      bas.current = null;
      Keyboard.dismiss();
    }
  };

  const bitir = () => { bas.current = null; };

  return (
    <View style={{ flex: 1 }} onTouchStart={basla} onTouchMove={hareket} onTouchEnd={bitir} onTouchCancel={bitir}>
      {children}
    </View>
  );
}
