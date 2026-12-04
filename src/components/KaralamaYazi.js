// OKUL logosundaki gibi karakalem (taralı) yazı ve çerçeve — ana sayfa ders programındaki sınıf kutusu için.
// Rubik Scribble tek başına içi boş/seyrek taralı görünüyor: altına aynı biçimli düz Rubik yarı saydam basılır,
// harfler dolu + taralı görünür (2026-11-29 kullanıcı isteği: "içi boş olmasın").
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Defs, Pattern, Line, Path } from 'react-native-svg';
import { LOGO_FONT, LOGO_DOLGU_FONT } from '../theme/fontAilesi';

export function KaralamaYazi({ children, color, fontSize, style, dolgu = 0.55, ...props }) {
  const ortak = [style, { fontSize, lineHeight: Math.round(fontSize * 1.2), includeFontPadding: false }];
  return (
    <View>
      <Text style={[...ortak, st.alt, { fontFamily: LOGO_DOLGU_FONT, color, opacity: dolgu }]} {...props} aria-hidden>
        {children}
      </Text>
      <Text style={[...ortak, { fontFamily: LOGO_FONT, color }]} {...props}>
        {children}
      </Text>
    </View>
  );
}

// Kutunun arkasına: kalın kalem çerçeve + çapraz tarama (kutu absolute doldurur).
let sayac = 0;
// Çerçeve TEK çizgi; çizginin dolgusu düz değil sık taralı (kenar çizgisi yok — iki çizgi istenmedi).
export function KaralamaCerceve({ color, radius = 18, tarama = 0.4, seritTarama = 1 }) {
  const id = React.useMemo(() => `tara${++sayac}`, []);
  const [b, setB] = React.useState(null);
  const k = 0; // dış kenar payı
  const s = 2; // çizgi kalınlığı (3 kalın bulundu)
  const yuvarlak = (x, y, w, h, r) => {
    r = Math.max(0, Math.min(r, h / 2, w / 2));
    return `M${x + r},${y}H${x + w - r}A${r},${r} 0 0 1 ${x + w},${y + r}V${y + h - r}A${r},${r} 0 0 1 ${x + w - r},${y + h}H${x + r}A${r},${r} 0 0 1 ${x},${y + h - r}V${y + r}A${r},${r} 0 0 1 ${x + r},${y}Z`;
  };
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" onLayout={(e) => setB(e.nativeEvent.layout)}>
      {b && b.width > s * 3 && b.height > s * 3 ? (() => {
        const dis = yuvarlak(k / 2, k / 2, b.width - k, b.height - k, radius);
        const ic = yuvarlak(s, s, b.width - 2 * s, b.height - 2 * s, radius - s);
        return (
          <Svg width={b.width} height={b.height}>
            <Defs>
              <Pattern id={id} patternUnits="userSpaceOnUse" width="4" height="4" patternTransform="rotate(-35)">
                <Line x1="0" y1="0" x2="0" y2="4" stroke={color} strokeWidth="1" strokeOpacity={tarama} />
              </Pattern>
              <Pattern id={id + 's'} patternUnits="userSpaceOnUse" width="1.5" height="1.5" patternTransform="rotate(-35)">
                <Line x1="0" y1="0" x2="0" y2="1.5" stroke={color} strokeWidth="0.8" strokeOpacity={seritTarama} />
              </Pattern>
            </Defs>
            {/* iç zemin: hafif tarama */}
            {tarama ? <Path d={ic} fill={`url(#${id})`} /> : null}
            {/* çerçeve şeridi: dış ve iç kenar arası sık tarama */}
            <Path d={dis + ic} fillRule="evenodd" fill={`url(#${id + 's'})`} />
          </Svg>
        );
      })() : null}
    </View>
  );
}

const st = StyleSheet.create({
  alt: { position: 'absolute', left: 0, right: 0, top: 0 },
});
