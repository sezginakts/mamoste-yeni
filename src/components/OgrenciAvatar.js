// Öğrenci avatarı: öğretmen avatarı (OgretmenAvatar) gibi her biri FARKLI sanat üslubunda kodla çizilmiş küçük resim
// (2026-12-05 kullanıcı isteği: "öğrenci avatarlarını da bizim avatar stilinde yap"). Telif yok, hepsi elle SVG.
// Sunucuya (student_set_profile → avatar) yine EMOJİ gider: yayındaki 1.0.x uygulamalar emojiyi yazı olarak gösterir.
// Yeni uygulama bilinen emojiyi resim olarak çizer; bilinmeyen (eski seçim) emoji olduğu gibi yazılır.
import React, { useMemo } from 'react';
import { View, Text } from 'react-native';
import Svg, { Path, Circle, Rect, Ellipse, G, Defs, LinearGradient, RadialGradient, Stop, Polygon } from 'react-native-svg';

// Deterministik "rastgele" (puantilizm / yıldızlar her çizimde aynı)
const rnd = (() => {
  let s = 11;
  const out = [];
  for (let i = 0; i < 600; i++) {
    s = (s * 9301 + 49297) % 233280;
    out.push(s / 233280);
  }
  return out;
})();

// Piksel çizim: satırlar, harf → renk
const piksel = (satirlar, renk, x0, y0, k) =>
  satirlar.flatMap((satir, y) =>
    satir.split('').map((ch, x) => (renk[ch] ? <Rect key={`${x}-${y}`} x={x0 + x * k} y={y0 + y * k} width={k + 0.2} height={k + 0.2} fill={renk[ch]} /> : null)),
  );
const ROBOT = ['....rr....', '....w.....', '.gggggggg.', '.gwwggwwg.', '.gwkggwkg.', '.gggggggg.', '.gg.rr.gg.', '.gggggggg.', '..g....g..', '.gg....gg.'];
const CANAVAR = ['....pppp....', '..pppppppp..', '.pppwwwwppp.', '.ppwwkkwwpp.', '.ppwwkkwwpp.', '.pppwwwwppp.', 'pppppppppppp', 'pp.pp..pp.pp', 'p..p....p..p'];

// Yıldızlı gece noktaları
const yildizlar = (n, tohum, renk = '#fff') =>
  Array.from({ length: n }, (_, i) => (
    <Circle key={'y' + i} cx={4 + rnd[tohum + i * 3] * 92} cy={4 + rnd[tohum + i * 3 + 1] * 92} r={0.6 + rnd[tohum + i * 3 + 2] * 1.1} fill={renk} />
  ));

const ciz = {
  // ---------------- HAYVANLAR ----------------
  // Origami / düşük poligon tilki
  tilki: () => (
    <>
      <Rect width="100" height="100" fill="#264653" />
      <Polygon points="20,22 38,40 26,52" fill="#E76F51" />
      <Polygon points="80,22 62,40 74,52" fill="#C4553B" />
      <Polygon points="26,52 38,40 50,48" fill="#F4A261" />
      <Polygon points="74,52 62,40 50,48" fill="#E07A50" />
      <Polygon points="26,52 50,48 50,84" fill="#E76F51" />
      <Polygon points="74,52 50,48 50,84" fill="#C4553B" />
      <Polygon points="26,52 38,66 50,84" fill="#FAF3E0" />
      <Polygon points="74,52 62,66 50,84" fill="#E9DFC8" />
      <Polygon points="45,78 55,78 50,86" fill="#1D1D1D" />
      <Circle cx="39" cy="58" r="2.6" fill="#1D1D1D" /><Circle cx="61" cy="58" r="2.6" fill="#1D1D1D" />
    </>
  ),
  // Gece silueti: ayın önünde uluyan kurt
  kurt: (u) => (
    <>
      <Defs>
        <LinearGradient id={u + 'g'} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#1B263B" />
          <Stop offset="1" stopColor="#415A77" />
        </LinearGradient>
      </Defs>
      <Rect width="100" height="100" fill={`url(#${u}g)`} />
      {yildizlar(10, 3)}
      <Circle cx="66" cy="32" r="20" fill="#E0E1DD" />
      <Circle cx="72" cy="26" r="3.5" fill="#C9CBC5" /><Circle cx="60" cy="40" r="2.6" fill="#C9CBC5" />
      {/* Oturmuş, başı aya kalkık uluyan kurt silueti */}
      <Path d="M26 100 L28 80 C26 68 30 58 36 52 L40 42 L38 30 L44 37 L48 35 L58 24 L62 27 L55 38 C58 46 57 56 55 64 C59 74 61 86 63 100Z" fill="#0D1321" />
      <Path d="M28 92 C20 92 14 88 12 82 C18 86 24 86 28 84Z" fill="#0D1321" />
      <Path d="M0 94 C30 88 70 88 100 94 V100 H0Z" fill="#0D1321" />
    </>
  ),
  // Matisse kesik kâğıt: yeleli aslan
  aslan: () => (
    <>
      <Rect width="100" height="100" fill="#2A9D8F" />
      {Array.from({ length: 14 }, (_, i) => (
        <Path key={i} d="M50 10 C58 18 58 26 50 32 C42 26 42 18 50 10Z" fill={i % 2 ? '#E76F51' : '#F4A261'} transform={`rotate(${i * (360 / 14)} 50 52)`} />
      ))}
      <Circle cx="50" cy="52" r="22" fill="#E9C46A" />
      <Circle cx="42" cy="47" r="3" fill="#3D2C1E" /><Circle cx="58" cy="47" r="3" fill="#3D2C1E" />
      <Path d="M45 57 L55 57 L50 63Z" fill="#3D2C1E" />
      <Path d="M44 66 q6 5 12 0" stroke="#3D2C1E" strokeWidth="2.2" fill="none" strokeLinecap="round" />
    </>
  ),
  // Op-art kaplan: çizgili yüz
  kaplan: () => (
    <>
      <Rect width="100" height="100" fill="#F1FAEE" />
      <Path d="M22 34 L30 18 L40 30Z M78 34 L70 18 L60 30Z" fill="#F77F00" />
      <Ellipse cx="50" cy="54" rx="32" ry="30" fill="#F77F00" />
      <G fill="#1D1D1D">
        <Path d="M50 24 L46 36 L54 36Z" />
        <Path d="M20 48 L34 52 L20 56Z M80 48 L66 52 L80 56Z" />
        <Path d="M22 64 L34 62 L24 70Z M78 64 L66 62 L76 70Z" />
        <Path d="M36 28 L40 38 L32 36Z M64 28 L60 38 L68 36Z" />
      </G>
      <Ellipse cx="50" cy="66" rx="14" ry="11" fill="#FFF8E7" />
      <Circle cx="40" cy="50" r="4" fill="#FCBF49" stroke="#1D1D1D" strokeWidth="2" />
      <Circle cx="60" cy="50" r="4" fill="#FCBF49" stroke="#1D1D1D" strokeWidth="2" />
      <Path d="M46 62 L54 62 L50 67Z" fill="#D62828" />
    </>
  ),
  // Düz geometrik panda
  panda: () => (
    <>
      <Rect width="100" height="100" fill="#B7E4C7" />
      <Path d="M0 78 Q50 62 100 78 V100 H0Z" fill="#74C69D" />
      <Circle cx="28" cy="30" r="11" fill="#1B1B1E" /><Circle cx="72" cy="30" r="11" fill="#1B1B1E" />
      <Circle cx="50" cy="54" r="30" fill="#FFFFFF" />
      <Ellipse cx="38" cy="52" rx="8" ry="10" fill="#1B1B1E" transform="rotate(-25 38 52)" />
      <Ellipse cx="62" cy="52" rx="8" ry="10" fill="#1B1B1E" transform="rotate(25 62 52)" />
      <Circle cx="39" cy="51" r="2.6" fill="#fff" /><Circle cx="61" cy="51" r="2.6" fill="#fff" />
      <Ellipse cx="50" cy="64" rx="5" ry="3.5" fill="#1B1B1E" />
      <Path d="M45 70 q5 4 10 0" stroke="#1B1B1E" strokeWidth="2" fill="none" strokeLinecap="round" />
    </>
  ),
  // Linol baskı baykuş: krem kâğıt, koyu oyma
  baykus: () => (
    <>
      <Rect width="100" height="100" fill="#EDE0C8" />
      <Path d="M24 30 L32 18 L40 28 Q50 24 60 28 L68 18 L76 30 C84 50 80 82 50 88 C20 82 16 50 24 30Z" fill="#2B2118" />
      <Circle cx="39" cy="44" r="11" fill="#EDE0C8" /><Circle cx="61" cy="44" r="11" fill="#EDE0C8" />
      <Circle cx="39" cy="44" r="5.5" fill="#2B2118" /><Circle cx="61" cy="44" r="5.5" fill="#2B2118" />
      <Path d="M46 54 L54 54 L50 61Z" fill="#C8553D" />
      <G stroke="#EDE0C8" strokeWidth="2" fill="none" strokeLinecap="round">
        <Path d="M36 66 q4 4 8 0 q4 4 8 0 q4 4 8 0" />
        <Path d="M38 74 q4 4 8 0 q4 4 8 0" />
      </G>
      <Path d="M8 92 H92" stroke="#2B2118" strokeWidth="3" />
    </>
  ),
  // Bauhaus kartal: blok kanatlar
  kartal: () => (
    <>
      <Rect width="100" height="100" fill="#E63946" />
      <Circle cx="80" cy="20" r="12" fill="#F1FAEE" />
      <Path d="M50 46 L6 30 L14 44 L50 58Z" fill="#1D3557" />
      <Path d="M50 46 L94 30 L86 44 L50 58Z" fill="#457B9D" />
      <Path d="M42 50 H58 L56 76 L50 84 L44 76Z" fill="#1D3557" />
      <Circle cx="50" cy="40" r="9" fill="#F1FAEE" />
      <Path d="M57 40 L66 43 L57 46Z" fill="#FFB703" />
      <Circle cx="52" cy="39" r="2" fill="#1D3557" />
    </>
  ),
  // Memphis penguen
  penguen: () => (
    <>
      <Rect width="100" height="100" fill="#A8DADC" />
      <Path d="M8 20 q5 -7 10 0 t10 0" stroke="#FF006E" strokeWidth="3" fill="none" strokeLinecap="round" />
      <Path d="M76 82 L92 82 L84 68Z" fill="#FFBE0B" />
      {[[80, 20], [87, 20], [80, 27], [87, 27]].map(([x, y]) => <Circle key={`${x}${y}`} cx={x} cy={y} r="1.8" fill="#1D3557" />)}
      <Ellipse cx="50" cy="56" rx="22" ry="30" fill="#1D3557" />
      <Ellipse cx="50" cy="62" rx="14" ry="22" fill="#FFFFFF" />
      <Circle cx="44" cy="42" r="3" fill="#fff" /><Circle cx="56" cy="42" r="3" fill="#fff" />
      <Circle cx="44.5" cy="42.5" r="1.4" fill="#1D3557" /><Circle cx="56.5" cy="42.5" r="1.4" fill="#1D3557" />
      <Path d="M46 48 L54 48 L50 54Z" fill="#FB8500" />
      <Path d="M38 86 h9 M53 86 h9" stroke="#FB8500" strokeWidth="4" strokeLinecap="round" />
    </>
  ),
  // Mozaik kaplumbağa: altıgen kabuk
  kaplumbaga: () => (
    <>
      <Rect width="100" height="100" fill="#E9F5DB" />
      <Circle cx="80" cy="52" r="8" fill="#87986A" />
      <Path d="M24 72 l-6 8 M76 72 l6 8 M30 36 l-6 -8 M70 36 l6 -8" stroke="#87986A" strokeWidth="7" strokeLinecap="round" />
      <Ellipse cx="50" cy="54" rx="30" ry="24" fill="#3A5A40" />
      {[[50, 42], [38, 50], [62, 50], [50, 58], [38, 64], [62, 64], [26, 56], [74, 56], [50, 72]].map(([x, y], i) => (
        <Polygon
          key={i}
          points={[0, 1, 2, 3, 4, 5].map((k) => `${x + 6.4 * Math.cos((Math.PI / 3) * k)},${y + 6.4 * Math.sin((Math.PI / 3) * k)}`).join(' ')}
          fill={['#A3B18A', '#588157', '#DAD7CD'][i % 3]}
          stroke="#344E41"
          strokeWidth="1.5"
        />
      ))}
      <Circle cx="83" cy="50" r="1.5" fill="#1B1B1B" />
    </>
  ),
  // Kâğıt kesme yunus
  yunus: () => (
    <>
      <Rect width="100" height="100" fill="#CAF0F8" />
      <Circle cx="22" cy="22" r="10" fill="#FFD166" />
      <Path d="M8 46 C30 18 66 18 84 38 C88 42 92 42 96 40 C92 46 88 48 84 46 C78 52 72 52 66 50 L60 58 L56 48 C40 46 24 52 8 46Z" fill="#0077B6" />
      <Path d="M8 46 L2 38 L4 50Z" fill="#0077B6" />
      <Path d="M40 30 L48 18 L52 30Z" fill="#0077B6" />
      <Circle cx="76" cy="36" r="2" fill="#fff" />
      <Path d="M0 66 C20 58 40 74 60 66 S100 60 100 60 V100 H0Z" fill="#00B4D8" />
      <Path d="M0 80 C25 72 55 88 100 76 V100 H0Z" fill="#0096C7" />
      <Path d="M0 92 C30 86 60 98 100 90 V100 H0Z" fill="#023E8A" />
    </>
  ),
  // Retro afiş köpekbalığı
  kopekbaligi: () => (
    <>
      <Rect width="100" height="100" fill="#FFE8D6" />
      <Circle cx="50" cy="44" r="34" fill="#F28482" />
      {[30, 40, 50].map((y) => <Rect key={y} y={y} width="100" height="3" fill="#FFE8D6" />)}
      <Path d="M44 20 L60 50 L36 50Z" fill="#335C67" />
      <Path d="M0 54 C20 48 30 60 50 54 S80 48 100 54 V100 H0Z" fill="#335C67" />
      <Path d="M0 66 C20 60 30 72 50 66 S80 60 100 66" stroke="#E0F2E9" strokeWidth="3" fill="none" />
      <Path d="M0 80 C20 74 30 86 50 80 S80 74 100 80" stroke="#E0F2E9" strokeWidth="2" fill="none" />
    </>
  ),
  // Pop-art ahtapot: yarım ton noktalı zemin
  ahtapot: () => (
    <>
      <Rect width="100" height="100" fill="#FFD60A" />
      {Array.from({ length: 49 }, (_, i) => <Circle key={i} cx={(i % 7) * 15 + 5} cy={Math.floor(i / 7) * 15 + 5} r="2.6" fill="#F77F00" opacity="0.6" />)}
      <G stroke="#1D1D1D" strokeWidth="2.5" fill="#E5383B">
        {[18, 32, 46, 60, 74].map((x, i) => (
          <Path key={x} d={`M${x + 4} 58 C${x - 2} 70 ${x + 10} 78 ${x + 2} 90 C${x + 8} 88 ${x + 14} 76 ${x + 10} 58Z`} transform={`rotate(${(i - 2) * 6} ${x + 6} 58)`} />
        ))}
        <Path d="M22 50 C22 24 78 24 78 50 C78 62 22 62 22 50Z" />
      </G>
      <Circle cx="40" cy="46" r="6" fill="#fff" stroke="#1D1D1D" strokeWidth="2.5" />
      <Circle cx="60" cy="46" r="6" fill="#fff" stroke="#1D1D1D" strokeWidth="2.5" />
      <Circle cx="41" cy="47" r="2.6" fill="#1D1D1D" /><Circle cx="61" cy="47" r="2.6" fill="#1D1D1D" />
    </>
  ),

  // ---------------- KARAKTERLER ----------------
  // Pop-art: güneş gözlüklü yüz
  havali: () => (
    <>
      <Rect width="100" height="100" fill="#3A86FF" />
      {Array.from({ length: 12 }, (_, i) => (
        <Path key={i} d="M50 50 L46 0 L54 0Z" fill="#8338EC" opacity="0.5" transform={`rotate(${i * 30} 50 50)`} />
      ))}
      <Circle cx="50" cy="52" r="30" fill="#FFBE0B" stroke="#1D1D1D" strokeWidth="3" />
      <Path d="M24 44 H76 L72 56 C70 60 58 60 56 54 L54 48 H46 L44 54 C42 60 30 60 28 56Z" fill="#1D1D1D" />
      <Path d="M30 48 L36 48" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
      <Path d="M40 68 Q50 74 62 66" stroke="#1D1D1D" strokeWidth="3" fill="none" strokeLinecap="round" />
    </>
  ),
  // Western afiş: gün batımı + kovboy şapkası
  kovboy: (u) => (
    <>
      <Defs>
        <LinearGradient id={u + 'g'} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#F4A261" />
          <Stop offset="1" stopColor="#E76F51" />
        </LinearGradient>
      </Defs>
      <Rect width="100" height="100" fill={`url(#${u}g)`} />
      <Circle cx="50" cy="70" r="22" fill="#FFE8A3" />
      <Path d="M0 76 H100 V100 H0Z" fill="#8D5524" />
      <Path d="M8 76 V62 h4 V56 h3 v20 M86 76 V60 h3 v8 h4 v8" stroke="#5C3317" strokeWidth="3" fill="none" />
      <Path d="M14 44 C22 52 78 52 86 44 C80 50 20 50 14 44Z" fill="#5C3317" />
      <Path d="M14 44 C24 54 76 54 86 44" stroke="#3B2010" strokeWidth="3" fill="none" />
      <Path d="M32 46 C30 30 36 20 44 24 L50 28 L56 24 C64 20 70 30 68 46Z" fill="#7F4F24" />
      <Path d="M32 40 H68" stroke="#E9C46A" strokeWidth="3" />
    </>
  ),
  // Ninja: gece gradyanı, maskeli göz bandı
  ninja: (u) => (
    <>
      <Defs>
        <LinearGradient id={u + 'g'} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#3C096C" />
          <Stop offset="1" stopColor="#10002B" />
        </LinearGradient>
      </Defs>
      <Rect width="100" height="100" fill={`url(#${u}g)`} />
      <Circle cx="50" cy="52" r="30" fill="#1A1A1A" />
      <Rect x="20" y="42" width="60" height="16" rx="8" fill="#F1DCC8" />
      <Path d="M30 50 q6 -5 12 0 M58 50 q6 -5 12 0" stroke="#1A1A1A" strokeWidth="3" fill="none" strokeLinecap="round" />
      <Path d="M20 42 H80" stroke="#E63946" strokeWidth="4" />
      <Path d="M78 40 L94 30 L90 42 L96 46 L80 46Z" fill="#E63946" />
      <Path d="M14 18 l4 4 -4 4 -4 -4Z M84 82 l3 3 -3 3 -3 -3Z" fill="#C77DFF" />
    </>
  ),
  // Büyücü: yıldızlı şapka, gece
  buyucu: () => (
    <>
      <Rect width="100" height="100" fill="#22223B" />
      {yildizlar(12, 40, '#F2E9E4')}
      <Path d="M18 76 C30 82 70 82 82 76 C72 72 28 72 18 76Z" fill="#4A4E69" />
      <Path d="M28 74 L50 14 L72 74Z" fill="#4A4E69" />
      <Path d="M50 14 C60 10 70 16 76 12" stroke="#4A4E69" strokeWidth="6" fill="none" strokeLinecap="round" />
      <Path d="M30 66 H70" stroke="#C9ADA7" strokeWidth="5" />
      <Path d="M48 36 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2Z" fill="#FFD166" />
      <Path d="M58 52 l1.4 3.4 3.4 1.4 -3.4 1.4 -1.4 3.4 -1.4 -3.4 -3.4 -1.4 3.4 -1.4Z" fill="#FFD166" />
      <Circle cx="42" cy="56" r="2" fill="#FFD166" />
    </>
  ),
  // Çizgi roman: süper kahraman amblemi + patlama
  kahraman: () => (
    <>
      <Rect width="100" height="100" fill="#FFD60A" />
      <Polygon points="50,4 58,26 82,14 72,36 96,44 74,54 90,74 66,70 64,94 50,76 36,94 34,70 10,74 26,54 4,44 28,36 18,14 42,26" fill="#FF4D6D" stroke="#1D1D1D" strokeWidth="2.5" strokeLinejoin="round" />
      <Path d="M30 34 H70 L74 46 L50 76 L26 46Z" fill="#1D4ED8" stroke="#1D1D1D" strokeWidth="2.5" strokeLinejoin="round" />
      <Path d="M44 44 L56 44 L46 54 H56 L44 66 L48 56 H40Z" fill="#FFD60A" stroke="#1D1D1D" strokeWidth="1.5" strokeLinejoin="round" />
    </>
  ),
  // Gotik siluet: ay önünde yarasa
  vampir: () => (
    <>
      <Rect width="100" height="100" fill="#3D0C11" />
      <Circle cx="50" cy="48" r="30" fill="#F8EDEB" />
      <Path d="M14 52 C20 40 28 40 32 46 C34 40 40 38 44 44 L46 36 L50 42 L54 36 L56 44 C60 38 66 40 68 46 C72 40 80 40 86 52 C80 48 74 52 72 58 C68 52 62 54 60 60 C56 56 52 58 50 64 C48 58 44 56 40 60 C38 54 32 52 28 58 C26 52 20 48 14 52Z" fill="#1A0306" />
      <Path d="M0 88 L10 80 L16 86 L26 76 L34 84 L44 78 L56 86 L66 76 L76 84 L86 78 L100 88 V100 H0Z" fill="#1A0306" />
    </>
  ),
  // Piksel robot
  robot: () => (
    <>
      <Rect width="100" height="100" fill="#0B3C49" />
      {piksel(ROBOT, { r: '#FF5964', w: '#FFFFFF', g: '#9DD9D2', k: '#0B3C49' }, 15, 14, 7)}
    </>
  ),
  // Piksel uzay canavarı (kendi tasarımı)
  canavar: () => (
    <>
      <Rect width="100" height="100" fill="#14081F" />
      {yildizlar(8, 90)}
      {piksel(CANAVAR, { p: '#C77DFF', w: '#FFFFFF', k: '#14081F' }, 14, 20, 6)}
      <Rect x="14" y="80" width="72" height="3" fill="#7B2CBF" />
    </>
  ),
  // Neon uzaylı: koyu zemin, parlayan çizgiler
  uzayli: () => (
    <>
      <Rect width="100" height="100" fill="#0D0221" />
      <G fill="none" strokeLinecap="round" strokeLinejoin="round">
        <Path d="M50 16 C74 16 82 36 76 54 C70 72 58 84 50 84 C42 84 30 72 24 54 C18 36 26 16 50 16Z" stroke="#39FF14" strokeWidth="7" opacity="0.25" />
        <Path d="M50 16 C74 16 82 36 76 54 C70 72 58 84 50 84 C42 84 30 72 24 54 C18 36 26 16 50 16Z" stroke="#39FF14" strokeWidth="2.6" />
        <Path d="M30 46 C34 40 44 42 46 52 C38 56 32 52 30 46Z M70 46 C66 40 56 42 54 52 C62 56 68 52 70 46Z" stroke="#00F5D4" strokeWidth="2.4" />
        <Path d="M44 70 H56" stroke="#39FF14" strokeWidth="2.4" />
      </G>
    </>
  ),
  // Astronot: kask camında yansıma (gradyan)
  astronot: (u) => (
    <>
      <Defs>
        <LinearGradient id={u + 'v'} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#7B2CBF" />
          <Stop offset="0.6" stopColor="#3A0CA3" />
          <Stop offset="1" stopColor="#F72585" />
        </LinearGradient>
      </Defs>
      <Rect width="100" height="100" fill="#03045E" />
      {yildizlar(10, 150)}
      <Path d="M22 100 C22 82 34 76 50 76 C66 76 78 82 78 100Z" fill="#E9ECEF" />
      <Rect x="42" y="84" width="16" height="9" rx="2" fill="#4CC9F0" />
      <Circle cx="50" cy="46" r="28" fill="#E9ECEF" />
      <Rect x="28" y="32" width="44" height="30" rx="14" fill={`url(#${u}v)`} />
      <Path d="M34 40 C38 36 44 35 48 36" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.8" />
      <Circle cx="76" cy="46" r="3" fill="#ADB5BD" />
    </>
  ),
  // Sahne: mikrofon + ışık hüzmeleri
  sarkici: () => (
    <>
      <Rect width="100" height="100" fill="#240046" />
      <Path d="M10 0 L40 100 H60Z" fill="#FF9E00" opacity="0.25" />
      <Path d="M90 0 L60 100 H40Z" fill="#F72585" opacity="0.25" />
      <Path d="M50 54 V86 M38 88 H62" stroke="#ADB5BD" strokeWidth="4" strokeLinecap="round" />
      <Rect x="42" y="22" width="16" height="32" rx="8" fill="#E5E5E5" />
      <G stroke="#9E9E9E" strokeWidth="1.2">
        <Path d="M42 30 H58 M42 36 H58 M42 42 H58" />
        <Path d="M46 22 V46 M50 22 V46 M54 22 V46" />
      </G>
      <Rect x="40" y="48" width="20" height="5" rx="2" fill="#7B2CBF" />
      <Path d="M70 24 l2 -8 M76 30 l7 -4 M24 24 l-2 -8 M18 30 l-7 -4" stroke="#FFD60A" strokeWidth="2.5" strokeLinecap="round" />
    </>
  ),
  // Bilim: atom modeli, ince çizgi
  bilimci: () => (
    <>
      <Rect width="100" height="100" fill="#EDF6F9" />
      <G fill="none" stroke="#006D77" strokeWidth="2.6">
        <Ellipse cx="50" cy="50" rx="36" ry="13" />
        <Ellipse cx="50" cy="50" rx="36" ry="13" transform="rotate(60 50 50)" />
        <Ellipse cx="50" cy="50" rx="36" ry="13" transform="rotate(-60 50 50)" />
      </G>
      <Circle cx="50" cy="50" r="7" fill="#E29578" />
      <Circle cx="86" cy="50" r="4" fill="#83C5BE" />
      <Circle cx="32" cy="19" r="4" fill="#FFB4A2" />
      <Circle cx="32" cy="81" r="4" fill="#006D77" />
    </>
  ),

  // ---------------- HOBİLER ----------------
  // Memphis kulaklık
  kulaklik: () => (
    <>
      <Rect width="100" height="100" fill="#FFAFCC" />
      <Path d="M10 82 q5 -6 10 0 t10 0" stroke="#3A86FF" strokeWidth="3" fill="none" strokeLinecap="round" />
      <Circle cx="84" cy="18" r="6" stroke="#1D1D1D" strokeWidth="2.5" fill="none" />
      <Path d="M24 58 C24 22 76 22 76 58" stroke="#1D1D1D" strokeWidth="7" fill="none" strokeLinecap="round" />
      <Rect x="16" y="52" width="18" height="28" rx="7" fill="#FFBE0B" stroke="#1D1D1D" strokeWidth="2.5" />
      <Rect x="66" y="52" width="18" height="28" rx="7" fill="#FFBE0B" stroke="#1D1D1D" strokeWidth="2.5" />
      <Path d="M40 62 v6 M46 56 v18 M52 60 v10 M58 64 v2" stroke="#8338EC" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  // Düz illüstrasyon oyun kolu
  oyun: () => (
    <>
      <Rect width="100" height="100" fill="#4361EE" />
      <Path d="M24 36 H76 C88 36 94 70 84 74 C76 78 70 64 62 62 H38 C30 64 24 78 16 74 C6 70 12 36 24 36Z" fill="#F8F9FA" />
      <Path d="M28 46 v14 M21 53 h14" stroke="#2B2D42" strokeWidth="4.5" strokeLinecap="round" />
      <Circle cx="66" cy="47" r="3.6" fill="#EF233C" /><Circle cx="74" cy="54" r="3.6" fill="#06D6A0" />
      <Circle cx="58" cy="54" r="3.6" fill="#FFD166" /><Circle cx="66" cy="61" r="3.6" fill="#118AB2" />
    </>
  ),
  // Retro kaykay: hız çizgileri
  kaykay: () => (
    <>
      <Rect width="100" height="100" fill="#FEC89A" />
      <Path d="M8 30 H40 M4 40 H30 M10 50 H34" stroke="#F94144" strokeWidth="3" strokeLinecap="round" />
      <G transform="rotate(-20 56 56)">
        <Rect x="20" y="48" width="72" height="13" rx="6.5" fill="#277DA1" />
        <Path d="M26 54 H86" stroke="#F9C74F" strokeWidth="2.5" strokeDasharray="5 4" />
        <Circle cx="36" cy="66" r="6" fill="#F94144" /><Circle cx="76" cy="66" r="6" fill="#F94144" />
        <Circle cx="36" cy="66" r="2" fill="#fff" /><Circle cx="76" cy="66" r="2" fill="#fff" />
      </G>
    </>
  ),
  // Geometrik futbol topu
  futbol: () => (
    <>
      <Rect width="100" height="100" fill="#2D6A4F" />
      <Path d="M0 50 H100 M50 0 V100" stroke="#40916C" strokeWidth="2" />
      <Circle cx="50" cy="50" r="30" fill="#F8F9FA" stroke="#1B1B1E" strokeWidth="2.5" />
      <Polygon points="50,40 59.5,47 56,58 44,58 40.5,47" fill="#1B1B1E" />
      <G stroke="#1B1B1E" strokeWidth="2.2">
        <Path d="M50 40 V22 M59.5 47 L76 41 M56 58 L66 72 M44 58 L34 72 M40.5 47 L24 41" />
      </G>
      <Path d="M40 21 L50 22 L60 21 L58 25 H42Z M24 41 L22 50 L28 30Z M76 41 L78 50 L72 30Z" fill="#1B1B1E" />
    </>
  ),
  // Gradyan basketbol topu
  basket: (u) => (
    <>
      <Defs>
        <RadialGradient id={u + 'b'} cx="0.38" cy="0.35" r="0.7">
          <Stop offset="0" stopColor="#FFB36B" />
          <Stop offset="1" stopColor="#D9480F" />
        </RadialGradient>
      </Defs>
      <Rect width="100" height="100" fill="#1E1E24" />
      <Rect y="0" width="100" height="18" fill="#2A2A33" />
      <Circle cx="50" cy="54" r="30" fill={`url(#${u}b)`} />
      <G stroke="#3B1A08" strokeWidth="2.2" fill="none">
        <Path d="M20 54 H80 M50 24 V84" />
        <Path d="M30 32 C40 44 40 64 30 76 M70 32 C60 44 60 64 70 76" />
      </G>
    </>
  ),
  // Tek çizgi voleybol topu
  voleybol: () => (
    <>
      <Rect width="100" height="100" fill="#FDF0D5" />
      <Circle cx="70" cy="30" r="10" fill="#F4A261" opacity="0.7" />
      <G stroke="#003049" strokeWidth="2.6" fill="none" strokeLinecap="round">
        <Circle cx="50" cy="54" r="28" />
        <Path d="M50 26 C40 42 42 58 56 70 C64 76 74 78 78 76" />
        <Path d="M22 56 C36 50 52 50 64 58 C70 62 74 68 74 70" />
        <Path d="M34 32 C46 30 58 34 66 44" />
      </G>
      <Path d="M12 90 H88" stroke="#C1121F" strokeWidth="2" strokeDasharray="3 4" />
    </>
  ),
  // Kâğıt kesme gitar
  gitar: () => (
    <>
      <Rect width="100" height="100" fill="#E07A5F" />
      <Path d="M0 74 C30 64 60 84 100 70 V100 H0Z" fill="#F2CC8F" />
      <G transform="rotate(35 50 50)">
        <Rect x="46" y="4" width="8" height="40" fill="#3D405B" />
        <Rect x="43" y="0" width="14" height="10" rx="2" fill="#3D405B" />
        <Path d="M50 40 C36 40 32 52 38 58 C28 62 30 86 50 86 C70 86 72 62 62 58 C68 52 64 40 50 40Z" fill="#F4F1DE" />
        <Circle cx="50" cy="62" r="6" fill="#3D405B" />
        <Rect x="44" y="74" width="12" height="3" fill="#81B29A" />
      </G>
    </>
  ),
  // Bauhaus davul
  davul: () => (
    <>
      <Rect width="100" height="100" fill="#F1FAEE" />
      <Rect x="0" y="70" width="100" height="30" fill="#1D3557" />
      <Path d="M22 44 H78 V74 C78 82 22 82 22 74Z" fill="#E63946" />
      <Ellipse cx="50" cy="44" rx="28" ry="8" fill="#FFE8A3" stroke="#1D3557" strokeWidth="2.5" />
      <Path d="M26 52 L38 76 L50 52 L62 76 L74 52" stroke="#F1FAEE" strokeWidth="2.5" fill="none" />
      <Path d="M30 14 L48 40 M72 12 L56 40" stroke="#1D3557" strokeWidth="4" strokeLinecap="round" />
      <Circle cx="30" cy="14" r="4" fill="#457B9D" /><Circle cx="72" cy="12" r="4" fill="#457B9D" />
    </>
  ),
  // Puantilizm boya paleti
  palet: () => (
    <>
      <Rect width="100" height="100" fill="#FFF8F0" />
      {Array.from({ length: 70 }, (_, i) => {
        const x = 10 + rnd[200 + i * 3] * 80, y = 10 + rnd[201 + i * 3] * 80;
        return <Circle key={i} cx={x} cy={y} r="1.6" fill={['#9D4EDD', '#F15BB5', '#00BBF9', '#FEE440'][i % 4]} opacity="0.35" />;
      })}
      <Path d="M50 18 C78 18 92 40 86 58 C82 70 70 64 64 70 C58 78 66 88 52 88 C28 88 12 70 14 50 C16 32 30 18 50 18Z" fill="#DDB892" stroke="#7F5539" strokeWidth="2" />
      <Circle cx="60" cy="74" r="6" fill="#FFF8F0" />
      <Circle cx="34" cy="40" r="6" fill="#F15BB5" /><Circle cx="50" cy="32" r="6" fill="#FEE440" />
      <Circle cx="68" cy="38" r="6" fill="#00BBF9" /><Circle cx="30" cy="60" r="6" fill="#9D4EDD" />
      <Circle cx="76" cy="54" r="5" fill="#00F5D4" />
    </>
  ),
  // Dama tahtası üstünde piyon
  satranc: () => (
    <>
      <Rect width="100" height="100" fill="#EAD7BB" />
      {Array.from({ length: 25 }, (_, i) => ((i % 5) + Math.floor(i / 5)) % 2 ? <Rect key={i} x={(i % 5) * 20} y={Math.floor(i / 5) * 20} width="20" height="20" fill="#8B5E3C" /> : null)}
      <Ellipse cx="52" cy="88" rx="22" ry="5" fill="#000" opacity="0.25" />
      <Circle cx="50" cy="30" r="10" fill="#1C1C1C" />
      <Path d="M42 40 H58 L56 46 H44Z" fill="#1C1C1C" />
      <Path d="M44 46 H56 C56 60 64 70 66 76 H34 C36 70 44 60 44 46Z" fill="#1C1C1C" />
      <Rect x="28" y="76" width="44" height="9" rx="3" fill="#1C1C1C" />
      <Circle cx="46" cy="27" r="3" fill="#fff" opacity="0.35" />
    </>
  ),
  // Op-art hedef + ok
  hedef: () => (
    <>
      <Rect width="100" height="100" fill="#14213D" />
      {[40, 32, 24, 16, 8].map((r, i) => <Circle key={r} cx="50" cy="52" r={r} fill={i % 2 ? '#FFFFFF' : '#FCA311'} />)}
      <Path d="M54 48 L88 14" stroke="#E5E5E5" strokeWidth="3" strokeLinecap="round" />
      <Path d="M82 12 L94 8 L90 20Z" fill="#E63946" />
      <Path d="M52 50 L58 44" stroke="#14213D" strokeWidth="3" />
    </>
  ),
  // Hız çizgili yarış arabası (yan görünüş)
  araba: () => (
    <>
      <Rect width="100" height="100" fill="#E9ECEF" />
      <Path d="M0 74 H100" stroke="#ADB5BD" strokeWidth="2" />
      <Path d="M4 44 H22 M2 54 H18 M6 64 H20" stroke="#ADB5BD" strokeWidth="2.5" strokeLinecap="round" />
      <Path d="M22 64 L26 52 L48 46 L58 38 H70 L74 48 L92 52 L94 64Z" fill="#D90429" />
      <Path d="M58 40 L54 48 H70 L68 40Z" fill="#8ECAE6" />
      <Path d="M28 56 H50" stroke="#fff" strokeWidth="3" />
      <Rect x="86" y="44" width="10" height="4" fill="#2B2D42" />
      <Circle cx="36" cy="66" r="8" fill="#2B2D42" /><Circle cx="80" cy="66" r="8" fill="#2B2D42" />
      <Circle cx="36" cy="66" r="3" fill="#EDF2F4" /><Circle cx="80" cy="66" r="3" fill="#EDF2F4" />
      <Circle cx="64" cy="58" r="5" fill="#fff" />
      <Path d="M62 58 h4" stroke="#D90429" strokeWidth="2" />
    </>
  ),

  // ---------------- UZAY VE DOĞA ----------------
  // Risograf roket: kayık mavi baskı
  roket: () => (
    <>
      <Rect width="100" height="100" fill="#FFF1D0" />
      {[[16, 20], [80, 14], [86, 70], [12, 76]].map(([x, y], i) => <Circle key={i} cx={x} cy={y} r="3" fill="#3A86FF" opacity="0.4" />)}
      <G transform="translate(4 3)" opacity="0.45">
        <Path d="M50 12 C62 24 64 50 58 70 H42 C36 50 38 24 50 12Z" fill="#3A86FF" />
      </G>
      <Path d="M42 58 L30 74 L42 70Z M58 58 L70 74 L58 70Z" fill="#FF5D8F" />
      <Path d="M50 12 C62 24 64 50 58 70 H42 C36 50 38 24 50 12Z" fill="#FF5D8F" />
      <Circle cx="50" cy="38" r="7" fill="#FFF1D0" />
      <Path d="M44 72 Q50 94 56 72Z" fill="#FFBE0B" />
    </>
  ),
  // Düşük poligon gezegen
  gezegen: () => (
    <>
      <Rect width="100" height="100" fill="#10002B" />
      {yildizlar(12, 260)}
      <Polygon points="50,24 72,32 78,54 66,74 44,78 26,64 24,40" fill="#4CC9F0" />
      <Polygon points="50,24 72,32 52,48" fill="#72EFDD" />
      <Polygon points="72,32 78,54 52,48" fill="#4895EF" />
      <Polygon points="78,54 66,74 52,48" fill="#4361EE" />
      <Polygon points="66,74 44,78 52,48" fill="#3F37C9" />
      <Polygon points="44,78 26,64 52,48" fill="#4895EF" />
      <Polygon points="26,64 24,40 52,48" fill="#56CFE1" />
      <Polygon points="24,40 50,24 52,48" fill="#80FFDB" />
      <Path d="M8 60 C30 44 74 40 94 44" stroke="#F72585" strokeWidth="3" fill="none" strokeLinecap="round" />
    </>
  ),
  // Gradyan kuyruklu yıldız
  kuyrukluyildiz: (u) => (
    <>
      <Defs>
        <LinearGradient id={u + 'k'} x1="1" y1="1" x2="0" y2="0">
          <Stop offset="0" stopColor="#FFFFFF" />
          <Stop offset="0.3" stopColor="#FFD166" />
          <Stop offset="1" stopColor="#EF476F" stopOpacity="0" />
        </LinearGradient>
      </Defs>
      <Rect width="100" height="100" fill="#073B4C" />
      {yildizlar(14, 320)}
      <Path d="M70 70 L8 18 L20 10 L78 64Z" fill={`url(#${u}k)`} />
      <Path d="M70 70 L16 38 L22 30 L76 64Z" fill={`url(#${u}k)`} opacity="0.6" />
      <Circle cx="74" cy="68" r="9" fill="#FFFFFF" />
      <Circle cx="74" cy="68" r="13" fill="#FFD166" opacity="0.3" />
    </>
  ),
  // Kâğıt kesme yanardağ
  yanardag: () => (
    <>
      <Rect width="100" height="100" fill="#3D0814" />
      <Circle cx="22" cy="22" r="8" fill="#F8C291" opacity="0.6" />
      <Path d="M44 36 C40 26 46 16 50 10 C54 18 60 22 56 36Z" fill="#FFBA08" />
      <Path d="M38 30 C34 22 38 16 42 12 M62 30 C66 22 62 16 58 12" stroke="#F48C06" strokeWidth="4" fill="none" strokeLinecap="round" />
      <Path d="M0 100 L36 38 H64 L100 100Z" fill="#6A040F" />
      <Path d="M36 38 H64 L58 52 C54 46 50 60 46 50 L42 56Z" fill="#E85D04" />
      <Path d="M0 100 L24 70 L40 84 L58 72 L100 100Z" fill="#370617" />
    </>
  ),
  // Pop-art yıldırım
  simsek: () => (
    <>
      <Rect width="100" height="100" fill="#7209B7" />
      {Array.from({ length: 36 }, (_, i) => <Circle key={i} cx={(i % 6) * 18 + 5} cy={Math.floor(i / 6) * 18 + 5} r="3" fill="#B5179E" />)}
      <Path d="M58 6 L22 56 H46 L36 94 L80 38 H54Z" fill="#FFD60A" stroke="#1D1D1D" strokeWidth="3" strokeLinejoin="round" />
      <Path d="M54 16 L32 50" stroke="#FFF3B0" strokeWidth="2.5" strokeLinecap="round" />
    </>
  ),
  // Katmanlı düz alev
  ates: () => (
    <>
      <Rect width="100" height="100" fill="#1B1B3A" />
      <Path d="M50 8 C56 28 80 36 78 62 C76 82 62 92 50 92 C38 92 24 82 22 62 C20 46 34 40 36 26 C42 34 44 40 44 46 C50 36 52 22 50 8Z" fill="#E63946" />
      <Path d="M50 32 C54 46 68 52 66 68 C64 82 56 88 50 88 C44 88 34 82 34 68 C34 58 42 54 44 46 C48 52 48 56 48 60 C52 52 52 42 50 32Z" fill="#F77F00" />
      <Path d="M50 56 C52 64 60 68 58 78 C56 86 52 88 50 88 C46 88 42 84 42 78 C42 72 48 68 50 56Z" fill="#FCBF49" />
    </>
  ),
  // Mozaik dalga (çini karoları)
  dalga: () => (
    <>
      <Rect width="100" height="100" fill="#F8F9FA" />
      {Array.from({ length: 4 }, (_, r) =>
        Array.from({ length: 4 }, (_, c) => (
          <G key={`${r}-${c}`} transform={`translate(${c * 25} ${r * 25})`}>
            <Rect x="1" y="1" width="23" height="23" fill={(r + c) % 2 ? '#CAF0F8' : '#90E0EF'} />
            <Path d="M1 24 C1 12 12 6 18 10 C12 10 10 16 14 18 C18 20 22 16 24 14 V24Z" fill={(r + c) % 2 ? '#0077B6' : '#023E8A'} />
          </G>
        )),
      )}
    </>
  ),
  // Memphis çöl kaktüsü
  kaktus: () => (
    <>
      <Rect width="100" height="100" fill="#FFE5D9" />
      <Circle cx="78" cy="22" r="11" fill="#FFB703" />
      <Path d="M8 30 l6 -6 6 6 6 -6 6 6" stroke="#FB6F92" strokeWidth="3" fill="none" strokeLinejoin="round" />
      <Path d="M0 84 H100 V100 H0Z" fill="#F4A261" />
      <Rect x="42" y="26" width="16" height="60" rx="8" fill="#2A9D8F" />
      <Path d="M42 58 H32 C26 58 24 54 24 48 V40" stroke="#2A9D8F" strokeWidth="10" fill="none" strokeLinecap="round" />
      <Path d="M58 50 H68 C74 50 76 46 76 40 V34" stroke="#2A9D8F" strokeWidth="10" fill="none" strokeLinecap="round" />
      <Path d="M50 34 v40 M46 40 v-2 M54 50 v-2 M46 62 v-2" stroke="#1F6F66" strokeWidth="2" strokeLinecap="round" />
      <Circle cx="50" cy="26" r="4" fill="#FB6F92" />
    </>
  ),
  // Tek çizgi dört yapraklı yonca
  yonca: () => (
    <>
      <Rect width="100" height="100" fill="#F0F7EE" />
      <Circle cx="64" cy="40" r="20" fill="#C7E9B0" />
      <G stroke="#2B6A3F" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <Path d="M50 50 C40 40 30 46 34 54 C36 60 46 58 50 50 C58 58 68 60 70 52 C72 44 60 40 50 50 C60 40 56 28 48 30 C40 32 42 44 50 50 C42 58 40 70 48 72 C56 74 60 60 50 50" />
        <Path d="M50 50 C54 64 62 76 60 90" />
      </G>
    </>
  ),
  // Linol baskı hilal
  hilal: () => (
    <>
      <Rect width="100" height="100" fill="#1D2D44" />
      <Path d="M60 16 A34 34 0 1 0 84 74 A27 27 0 1 1 60 16Z" fill="#F0EBD8" />
      <G stroke="#1D2D44" strokeWidth="1.6" strokeLinecap="round">
        <Path d="M30 40 l8 2 M28 52 l10 1 M32 64 l8 -1 M40 74 l6 -3" />
      </G>
      <Path d="M76 24 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2Z" fill="#F0EBD8" />
      <Path d="M86 44 l1.2 3 3 1.2 -3 1.2 -1.2 3 -1.2 -3 -3 -1.2 3 -1.2Z" fill="#F0EBD8" />
    </>
  ),
  // Bauhaus gökkuşağı: yarım daire blokları
  gokkusagi: () => (
    <>
      <Rect width="100" height="100" fill="#FDFCDC" />
      {[['#E63946', 42], ['#F4A261', 34], ['#E9C46A', 26], ['#2A9D8F', 18], ['#264653', 10]].map(([c, r]) => (
        <Path key={r} d={`M${50 - r} 74 A${r} ${r} 0 0 1 ${50 + r} 74Z`} fill={c} />
      ))}
      <Rect x="0" y="74" width="100" height="26" fill="#264653" />
      <Circle cx="18" cy="88" r="5" fill="#FDFCDC" /><Rect x="70" y="82" width="20" height="10" fill="#E9C46A" />
    </>
  ),
  // Geometrik kar tanesi
  kar: () => (
    <>
      <Rect width="100" height="100" fill="#A2D2FF" />
      <G stroke="#FFFFFF" strokeWidth="3.4" strokeLinecap="round">
        {[0, 60, 120].map((a) => <Path key={a} d="M50 14 V86" transform={`rotate(${a} 50 50)`} />)}
        {[0, 60, 120, 180, 240, 300].map((a) => (
          <Path key={'k' + a} d="M50 26 L42 18 M50 26 L58 18 M50 38 L44 32 M50 38 L56 32" transform={`rotate(${a} 50 50)`} />
        ))}
      </G>
      <Circle cx="50" cy="50" r="5" fill="#BDE0FE" stroke="#fff" strokeWidth="2" />
    </>
  ),

  // ---------------- YILDIZLA AÇILANLAR ----------------
  // Vitray ejderha başı
  ejderha: () => (
    <>
      <Rect width="100" height="100" fill="#1B1B1B" />
      <G stroke="#1B1B1B" strokeWidth="2.4" strokeLinejoin="round">
        <Polygon points="20,30 40,18 46,40" fill="#2D6A4F" />
        <Polygon points="40,18 70,20 46,40" fill="#52B788" />
        <Polygon points="70,20 88,40 46,40" fill="#40916C" />
        <Polygon points="20,30 46,40 30,60" fill="#1B4332" />
        <Polygon points="46,40 88,40 82,56" fill="#74C69D" />
        <Polygon points="46,40 82,56 30,60" fill="#95D5B2" />
        <Polygon points="30,60 82,56 66,80" fill="#2D6A4F" />
        <Polygon points="30,60 66,80 26,86" fill="#1B4332" />
        <Polygon points="20,30 12,12 32,22" fill="#E9C46A" />
        <Polygon points="40,18 44,4 52,19" fill="#E9C46A" />
        <Polygon points="82,56 96,62 80,64" fill="#E76F51" />
      </G>
      <Circle cx="62" cy="34" r="3.5" fill="#FFD60A" />
    </>
  ),
  // Pastel gradyan tek boynuzlu at
  unicorn: (u) => (
    <>
      <Defs>
        <LinearGradient id={u + 'g'} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#FFC8DD" />
          <Stop offset="0.5" stopColor="#CDB4DB" />
          <Stop offset="1" stopColor="#A2D2FF" />
        </LinearGradient>
        <LinearGradient id={u + 'y'} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#FF8FAB" />
          <Stop offset="0.5" stopColor="#FFD166" />
          <Stop offset="1" stopColor="#8ECAE6" />
        </LinearGradient>
      </Defs>
      <Rect width="100" height="100" fill={`url(#${u}g)`} />
      <Path d="M36 88 C30 70 34 54 44 44 L40 30 L52 38 C62 34 74 40 78 52 C80 60 74 64 68 60 C62 58 58 64 58 74 L60 88Z" fill="#FFFFFF" />
      <Path d="M48 36 L56 8 L58 38Z" fill="#FFD166" />
      <Path d="M44 44 C34 50 30 62 34 78 C26 66 26 50 40 40Z" fill={`url(#${u}y)`} />
      <Circle cx="64" cy="48" r="2.6" fill="#3D2C5C" />
      <Circle cx="74" cy="56" r="1.4" fill="#F5A3C7" />
    </>
  ),
  // Düz illüstrasyon dinozor
  dinozor: () => (
    <>
      <Rect width="100" height="100" fill="#FFF3B0" />
      <Circle cx="80" cy="20" r="9" fill="#E09F3E" />
      <Path d="M0 86 H100 V100 H0Z" fill="#9E2A2B" />
      <Path d="M14 70 C20 54 34 50 44 52 L50 30 C52 22 60 18 70 20 C82 22 86 30 84 36 H66 L62 44 C66 56 64 70 56 76 L58 86 H50 L48 78 H34 L32 86 H24 L26 74 C20 74 12 78 6 74 C10 72 12 72 14 70Z" fill="#335C67" />
      <Path d="M44 52 L40 44 L48 46 L46 38 L52 42" fill="#540B0E" />
      <Circle cx="72" cy="27" r="2.6" fill="#FFF3B0" />
      <Path d="M58 52 l6 4" stroke="#FFF3B0" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  // Sihirli lamba + duman
  cin: () => (
    <>
      <Rect width="100" height="100" fill="#5A189A" />
      <Path d="M44 62 C40 50 54 46 50 36 C46 26 62 22 60 14 C70 20 66 30 60 34 C54 40 62 48 54 58Z" fill="#C77DFF" opacity="0.8" />
      <Path d="M54 26 C60 22 66 24 68 18" stroke="#E0AAFF" strokeWidth="3" fill="none" strokeLinecap="round" />
      <Path d="M18 74 C18 62 34 58 50 60 C64 62 72 58 82 52 L90 50 C86 56 82 64 74 70 C70 78 58 82 46 82 C32 82 18 80 18 74Z" fill="#FFB703" />
      <Path d="M18 74 C10 72 8 64 14 62" stroke="#FFB703" strokeWidth="4" fill="none" strokeLinecap="round" />
      <Ellipse cx="46" cy="60" rx="10" ry="3" fill="#FB8500" />
      <Path d="M30 86 H64" stroke="#FB8500" strokeWidth="5" strokeLinecap="round" />
    </>
  ),
  // Altın gradyan kupa
  kupa: (u) => (
    <>
      <Defs>
        <LinearGradient id={u + 'a'} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#B8860B" />
          <Stop offset="0.45" stopColor="#FFE66D" />
          <Stop offset="1" stopColor="#C9971C" />
        </LinearGradient>
      </Defs>
      <Rect width="100" height="100" fill="#1D3557" />
      {Array.from({ length: 12 }, (_, i) => (
        <Path key={i} d="M50 44 L47 0 L53 0Z" fill="#457B9D" opacity="0.5" transform={`rotate(${i * 30} 50 44)`} />
      ))}
      <Path d="M30 24 H18 C18 40 26 46 34 46 M70 24 H82 C82 40 74 46 66 46" stroke={`url(#${u}a)`} strokeWidth="5" fill="none" />
      <Path d="M28 18 H72 V32 C72 50 62 58 50 58 C38 58 28 50 28 32Z" fill={`url(#${u}a)`} />
      <Rect x="45" y="58" width="10" height="12" fill={`url(#${u}a)`} />
      <Rect x="34" y="70" width="32" height="8" rx="2" fill={`url(#${u}a)`} />
      <Rect x="30" y="78" width="40" height="8" rx="2" fill="#8D6E2A" />
      <Path d="M50 26 l2.4 5 5.4 .6 -4 3.6 1.2 5.4 -5 -2.8 -5 2.8 1.2 -5.4 -4 -3.6 5.4 -.6Z" fill="#FFF8DC" />
    </>
  ),
  // Mücevherli taç
  tac: () => (
    <>
      <Rect width="100" height="100" fill="#6A040F" />
      <Path d="M0 70 C30 62 70 62 100 70 V100 H0Z" fill="#9D0208" />
      <Path d="M18 72 L14 30 L32 48 L50 22 L68 48 L86 30 L82 72Z" fill="#FFC300" stroke="#B07D00" strokeWidth="2.5" strokeLinejoin="round" />
      <Rect x="18" y="66" width="64" height="10" rx="2" fill="#FFD60A" stroke="#B07D00" strokeWidth="2.5" />
      <Circle cx="14" cy="28" r="4" fill="#FFD60A" /><Circle cx="50" cy="20" r="4" fill="#FFD60A" /><Circle cx="86" cy="28" r="4" fill="#FFD60A" />
      <Circle cx="50" cy="52" r="6" fill="#E63946" stroke="#fff" strokeWidth="1.5" />
      <Circle cx="32" cy="58" r="4" fill="#3A86FF" /><Circle cx="68" cy="58" r="4" fill="#06D6A0" />
    </>
  ),
  // Düşük poligon elmas
  elmas: () => (
    <>
      <Rect width="100" height="100" fill="#0B132B" />
      {yildizlar(8, 420)}
      <Polygon points="30,30 70,30 86,46 50,88 14,46" fill="#48CAE4" />
      <Polygon points="30,30 42,46 14,46" fill="#90E0EF" />
      <Polygon points="30,30 70,30 58,46 42,46" fill="#CAF0F8" />
      <Polygon points="70,30 86,46 58,46" fill="#00B4D8" />
      <Polygon points="14,46 42,46 50,88" fill="#0096C7" />
      <Polygon points="42,46 58,46 50,88" fill="#ADE8F4" />
      <Polygon points="58,46 86,46 50,88" fill="#0077B6" />
      <Path d="M80 16 l1.6 4 4 1.6 -4 1.6 -1.6 4 -1.6 -4 -4 -1.6 4 -1.6Z" fill="#fff" />
    </>
  ),
  // Işıltılı yıldız (radyal gradyan)
  parlak: (u) => (
    <>
      <Defs>
        <RadialGradient id={u + 'r'} cx="0.5" cy="0.5" r="0.6">
          <Stop offset="0" stopColor="#FFF3B0" />
          <Stop offset="0.5" stopColor="#F77F00" />
          <Stop offset="1" stopColor="#3D0E61" />
        </RadialGradient>
      </Defs>
      <Rect width="100" height="100" fill={`url(#${u}r)`} />
      {Array.from({ length: 16 }, (_, i) => (
        <Path key={i} d="M50 50 L49 2 L51 2Z" fill="#FFFFFF" opacity="0.4" transform={`rotate(${i * 22.5} 50 50)`} />
      ))}
      <Path d="M50 18 L58.8 38 L80 40 L64 54.4 L68.6 76 L50 65 L31.4 76 L36 54.4 L20 40 L41.2 38Z" fill="#FFD60A" stroke="#FFFFFF" strokeWidth="3" strokeLinejoin="round" />
    </>
  ),
};

// Emoji → resim (sunucuya giden emoji değişmez)
const RESIM = {
  '🦊': 'tilki', '🐺': 'kurt', '🦁': 'aslan', '🐯': 'kaplan', '🐼': 'panda', '🦉': 'baykus',
  '🦅': 'kartal', '🐧': 'penguen', '🐢': 'kaplumbaga', '🐬': 'yunus', '🦈': 'kopekbaligi', '🐙': 'ahtapot',
  '😎': 'havali', '🤠': 'kovboy', '🥷': 'ninja', '🧙': 'buyucu', '🦸': 'kahraman', '🧛': 'vampir',
  '🤖': 'robot', '👾': 'canavar', '👽': 'uzayli', '🧑‍🚀': 'astronot', '🧑‍🎤': 'sarkici', '🧑‍🔬': 'bilimci',
  '🎧': 'kulaklik', '🎮': 'oyun', '🛹': 'kaykay', '⚽': 'futbol', '🏀': 'basket', '🏐': 'voleybol',
  '🎸': 'gitar', '🥁': 'davul', '🎨': 'palet', '♟️': 'satranc', '🎯': 'hedef', '🏎️': 'araba',
  '🚀': 'roket', '🪐': 'gezegen', '☄️': 'kuyrukluyildiz', '🌋': 'yanardag', '⚡': 'simsek', '🔥': 'ates',
  '🌊': 'dalga', '🌵': 'kaktus', '🍀': 'yonca', '🌙': 'hilal', '🌈': 'gokkusagi', '❄️': 'kar',
  '🐉': 'ejderha', '🦄': 'unicorn', '🦖': 'dinozor', '🧞': 'cin', '🏆': 'kupa', '👑': 'tac', '💎': 'elmas', '🌟': 'parlak',
};
export const ogrenciSimgesi = (e) => RESIM[e] || null;
export const OGRENCI_CIZIM = ciz; // araç / önizleme için

let sayac = 0;
// value: kayıtlı emoji. Bilinen → resim; bilinmeyen → emojinin kendisi; boş → 🙂.
export default function OgrenciAvatar({ value, size = 44 }) {
  const u = useMemo(() => `ga${++sayac}`, []);
  const ad = value ? ogrenciSimgesi(value) : null;
  const kutu = { width: size, height: size, borderRadius: size / 2, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' };
  if (!ad) {
    return (
      <View style={kutu}>
        <Text style={{ fontSize: Math.round(size * 0.6) }}>{value || '🙂'}</Text>
      </View>
    );
  }
  return (
    <View style={kutu}>
      <Svg width={size} height={size} viewBox="0 0 100 100">
        {ciz[ad](u)}
      </Svg>
    </View>
  );
}
