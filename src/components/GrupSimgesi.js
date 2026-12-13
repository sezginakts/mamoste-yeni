// Topluluk grup resimleri (Okul / İlçe / İl / Tüm branşlar): öğretmen avatarları (OgretmenAvatar) gibi her biri FARKLI
// sanat üslubunda, kodla çizilmiş küçük SVG (telif yok). Renk kimliği eski emoji dairelerinden: okul yeşil, ilçe turuncu,
// il mavi, tüm branşlar mor — listede alışılmış yerleri değişmesin (2026-12-13 kullanıcı isteği).
import React, { useMemo } from 'react';
import { View } from 'react-native';
import Svg, { Path, Circle, Rect, G, Defs, LinearGradient, Stop, ClipPath } from 'react-native-svg';

const ciz = {
  // Kâğıt kesme: katmanlı yeşil tepeler önünde üçgen çatılı okul, bayrak, saat
  okul: () => (
    <>
      <Rect width="100" height="100" fill="#2E8B57" />
      <Path d="M0 70 C22 60 40 74 62 64 S100 62 100 62 V100 H0Z" fill="#3FA56B" />
      <Path d="M0 84 C30 76 58 92 100 80 V100 H0Z" fill="#8FD3A8" />
      <Path d="M58 20 V36" stroke="#FFFDF5" strokeWidth="2.2" strokeLinecap="round" />
      <Path d="M59 20 L71 24 L59 28Z" fill="#E76F51" />
      {/* kesik kâğıt gölgesi */}
      <Path d="M28 50 L52 34 L76 50 V82 H28Z" fill="#000" opacity="0.18" transform="translate(2.5 2.5)" />
      <Path d="M28 50 L52 34 L76 50 V82 H28Z" fill="#FFFDF5" />
      <Path d="M24 52 L52 32 L80 52" stroke="#E76F51" strokeWidth="5" fill="none" strokeLinejoin="round" strokeLinecap="round" />
      <Circle cx="52" cy="50" r="6" fill="#F2C14E" />
      <Path d="M52 47 V50 L54.5 51.5" stroke="#1D3557" strokeWidth="1.4" fill="none" strokeLinecap="round" />
      <Rect x="34" y="60" width="9" height="8" fill="#9FD8CB" />
      <Rect x="61" y="60" width="9" height="8" fill="#9FD8CB" />
      <Path d="M47 82 V68 C47 64 57 64 57 68 V82Z" fill="#2E8B57" />
    </>
  ),
  // Risograf: turuncu zeminde kayık baskılı harita iğnesi + yarım ton noktalar
  ilce: () => (
    <>
      <Rect width="100" height="100" fill="#F0A45B" />
      {[[16, 20], [26, 14], [22, 28], [78, 74], [86, 82], [72, 86], [84, 64], [14, 78], [24, 86]].map(([x, y], i) => (
        <Circle key={i} cx={x} cy={y} r="2.8" fill="#C4561E" opacity="0.5" />
      ))}
      <Path d="M18 82 C34 74 50 86 82 76" stroke="#FFF3E0" strokeWidth="2.5" strokeDasharray="5 4" fill="none" strokeLinecap="round" />
      {/* kayık ikinci baskı */}
      <G transform="translate(4 3)" opacity="0.5">
        <Path d="M50 16 C64 16 72 27 72 38 C72 54 50 74 50 74 C50 74 28 54 28 38 C28 27 36 16 50 16Z" fill="#3A86FF" />
      </G>
      <Path d="M50 16 C64 16 72 27 72 38 C72 54 50 74 50 74 C50 74 28 54 28 38 C28 27 36 16 50 16Z" fill="#E63946" />
      <Circle cx="50" cy="38" r="9" fill="#FFF3E0" />
      <Circle cx="50" cy="38" r="3.5" fill="#E63946" />
      <Path d="M40 80 C44 78 56 78 60 80" stroke="#7A2E10" strokeWidth="3" fill="none" strokeLinecap="round" />
    </>
  ),
  // Retro afiş: katlanmış harita (üç panel, çizgili gölge), kıvrımlı yol + yıldız
  il: (u) => (
    <>
      <Defs>
        <ClipPath id={u + 'h'}>
          <Path d="M18 28 L38 22 L62 30 L82 24 V72 L62 78 L38 70 L18 76Z" />
        </ClipPath>
      </Defs>
      <Rect width="100" height="100" fill="#2E86C1" />
      <Circle cx="50" cy="104" r="40" fill="#1F6A9E" />
      <Rect y="78" width="100" height="4" fill="#2E86C1" />
      <Rect y="88" width="100" height="3" fill="#2E86C1" />
      <Path d="M18 28 L38 22 L62 30 L82 24 V72 L62 78 L38 70 L18 76Z" fill="#000" opacity="0.2" transform="translate(2 3)" />
      <G clipPath={`url(#${u}h)`}>
        <Rect width="100" height="100" fill="#FFF3B0" />
        <Path d="M38 0 L62 0 L62 100 L38 100Z" fill="#F1DE8A" />
        <Path d="M10 62 C26 60 30 44 44 46 S58 60 72 48 S88 36 92 38" stroke="#E09F3E" strokeWidth="3.5" fill="none" strokeLinecap="round" />
        <Path d="M20 40 C28 36 32 32 30 26" stroke="#8ECAE6" strokeWidth="5" fill="none" strokeLinecap="round" />
      </G>
      <Path d="M38 22 V70 M62 30 V78" stroke="#9E7B2F" strokeWidth="1.2" opacity="0.6" />
      <Path d="M72 41 l2 4.5 5 .6 -3.7 3.4 1 4.9 -4.3 -2.4 -4.3 2.4 1 -4.9 -3.7 -3.4 5 -.6Z" fill="#9E2A2B" />
    </>
  ),
  // Gradyan + çizgi: mor gökte meridyenli dünya, çevresinde birbirine bağlı renkli noktalar (bütün branşlar)
  turkiye: (u) => (
    <>
      <Defs>
        <LinearGradient id={u + 'g'} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#5B2C83" />
          <Stop offset="1" stopColor="#A569BD" />
        </LinearGradient>
        <LinearGradient id={u + 'k'} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#7FDBDA" />
          <Stop offset="1" stopColor="#2E86AB" />
        </LinearGradient>
      </Defs>
      <Rect width="100" height="100" fill={`url(#${u}g)`} />
      <Circle cx="50" cy="50" r="24" fill={`url(#${u}k)`} />
      <Path d="M36 40 C42 36 46 42 52 38 C56 35 60 40 58 44 C55 48 48 46 44 50 C40 53 34 48 36 40Z M54 56 C60 54 66 58 64 64 C60 68 54 66 54 60Z" fill="#B7E4A0" />
      <G stroke="#FFFFFF" strokeWidth="1.2" fill="none" opacity="0.55">
        <Path d="M26 50 H74" />
        <Path d="M50 26 C40 34 40 66 50 74 C60 66 60 34 50 26Z" />
        <Path d="M30 38 C44 42 56 42 70 38 M30 62 C44 58 56 58 70 62" />
      </G>
      <G stroke="#FFE3A3" strokeWidth="1.6" fill="none" strokeDasharray="2 3">
        <Path d="M16 30 C24 14 46 10 58 14 M84 30 C92 48 88 72 74 84 M14 66 C18 80 32 90 46 90" />
      </G>
      <Circle cx="16" cy="30" r="4.5" fill="#F4A261" />
      <Circle cx="58" cy="14" r="4" fill="#E9C46A" />
      <Circle cx="84" cy="30" r="4.5" fill="#FF6B9A" />
      <Circle cx="74" cy="84" r="4" fill="#9BE564" />
      <Circle cx="14" cy="66" r="4" fill="#7FDBDA" />
      <Circle cx="46" cy="90" r="4.5" fill="#FFD60A" />
    </>
  ),
};

let sayac = 0;
export const grupSimgesiVar = (tur) => !!ciz[tur];

export default function GrupSimgesi({ tur, size = 48 }) {
  const u = useMemo(() => `gs${++sayac}`, []);
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden' }}>
      <Svg width={size} height={size} viewBox="0 0 100 100">
        {ciz[tur](u)}
      </Svg>
    </View>
  );
}
