// Öğretmen avatarı: her biri FARKLI sanat üslubunda küçük bir resim (2026-11-29 kullanıcı isteği: "sanatsal, hepsi
// aynı stil olmasın" — önce tek renkli çizgi simgeler denendi, fazla sade bulundu). Hepsi kodla çizilmiş SVG (telif yok).
// Sunucuya (teachers.avatar) yine EMOJİ gider: yayındaki 1.0.x öğrenci uygulaması avatarı yazı olarak gösteriyor,
// orada emoji görünmeye devam etsin. Yeni uygulama bilinen emojiyi resim olarak çizer; bilinmeyen (eski seçim) emoji
// olduğu gibi yazılır.
import React, { useMemo } from 'react';
import { View, Text } from 'react-native';
import Svg, { Path, Circle, Rect, Ellipse, G, Defs, LinearGradient, Stop } from 'react-native-svg';

// Deterministik "rastgele" (puantilizm ağacı her çizimde aynı olsun)
const rnd = (() => {
  let s = 7;
  const out = [];
  for (let i = 0; i < 400; i++) {
    s = (s * 9301 + 49297) % 233280;
    out.push(s / 233280);
  }
  return out;
})();
const AGAC_NOKTA = (() => {
  const renk = ['#606C38', '#283618', '#A3B18A', '#DDA15E', '#7F9F4F'];
  const n = [];
  for (let i = 0; n.length < 75 && i < 390; i += 3) {
    const x = 22 + rnd[i] * 56, y = 16 + rnd[i + 1] * 56;
    if ((x - 50) ** 2 + (y - 44) ** 2 < 27 * 27) n.push({ x, y, r: 2.4 + rnd[i + 2] * 1.6, c: renk[Math.floor(rnd[i + 2] * 5)] });
  }
  return n;
})();

// Piksel deney şişesi (12×12 ızgara, konik)
const PIKSEL = ['...wwwwww...', '....w..w....', '....w..w.l..', '....w..w....', '...w....wl..', '...w....w...', '..wggggggw..', '..wgglgggw..', '.wggggggggw.', '.wgggglgggw.', 'wggggggggggw', '.wwwwwwwwww.'];
const PIKSEL_RENK = { w: '#E0E1DD', g: '#5EF38C', l: '#FFFFFF' };

const ciz = {
  // Bauhaus: düz renk blokları + geometrik kep
  kep: () => (
    <>
      <Rect width="100" height="100" fill="#F2C14E" />
      <Circle cx="22" cy="80" r="38" fill="#1D3557" />
      <Path d="M100 0 L100 46 A46 46 0 0 1 54 0 Z" fill="#E76F51" />
      <Path d="M32 52 v13 c0 7 36 7 36 0 v-13" fill="#FAF3E0" stroke="#1D3557" strokeWidth="3" />
      <Path d="M50 28 L84 43 L50 58 L16 43 Z" fill="#FAF3E0" stroke="#1D3557" strokeWidth="3" strokeLinejoin="round" />
      <Path d="M84 43 v19" stroke="#E76F51" strokeWidth="3" />
      <Circle cx="84" cy="65" r="4" fill="#E76F51" />
    </>
  ),
  // Kâğıt kesme: dalgalı katmanlar + açık kitap
  kitap: () => (
    <>
      <Rect width="100" height="100" fill="#0E7C7B" />
      <Path d="M0 60 C25 50 45 70 70 58 S100 55 100 55 V100 H0Z" fill="#17A398" />
      <Path d="M0 75 C30 65 55 85 100 70 V100 H0Z" fill="#6CC5A8" />
      <Path d="M0 88 C35 80 60 95 100 85 V100 H0Z" fill="#CFF2E0" />
      <Path d="M52 37 C44 31 30 31 22 34 V61 C30 58 44 58 52 64 C60 58 74 58 82 61 V34 C74 31 60 31 52 37Z" fill="#000" opacity="0.18" />
      <Path d="M50 34 C42 28 28 28 20 31 V58 C28 55 42 55 50 61 C58 55 72 55 80 58 V31 C72 28 58 28 50 34Z" fill="#FFFDF5" />
      <Path d="M50 34 V61" stroke="#0E7C7B" strokeWidth="2" />
      <Path d="M27 38 C33 37 39 37 44 39 M27 45 C33 44 39 44 44 46 M56 39 C61 37 67 37 73 38 M56 46 C61 44 67 44 73 45" stroke="#9FD8CB" strokeWidth="1.6" fill="none" strokeLinecap="round" />
    </>
  ),
  // Gradyan: halkalı gezegen
  kure: (u) => (
    <>
      <Defs>
        <LinearGradient id={u + 'g'} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#2B1055" />
          <Stop offset="1" stopColor="#7597DE" />
        </LinearGradient>
        <LinearGradient id={u + 'p'} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#FFC3A0" />
          <Stop offset="0.5" stopColor="#FF6A88" />
          <Stop offset="1" stopColor="#B33F8C" />
        </LinearGradient>
      </Defs>
      <Rect width="100" height="100" fill={`url(#${u}g)`} />
      <Circle cx="18" cy="20" r="1.4" fill="#fff" /><Circle cx="80" cy="16" r="1" fill="#fff" /><Circle cx="86" cy="80" r="1.3" fill="#fff" /><Circle cx="14" cy="76" r="1" fill="#fff" /><Circle cx="30" cy="88" r="0.9" fill="#fff" />
      <G transform="rotate(-18 50 52)">
        <Ellipse cx="50" cy="52" rx="40" ry="10" stroke="#FFE3A3" strokeWidth="3" fill="none" />
      </G>
      <Circle cx="50" cy="52" r="22" fill={`url(#${u}p)`} />
      <G transform="rotate(-18 50 52)">
        <Path d="M10 52 A40 10 0 0 0 90 52" stroke="#FFE3A3" strokeWidth="3" fill="none" />
      </G>
    </>
  ),
  // Risograf: kayık baskı + yarım ton noktalar
  kalem: () => (
    <>
      <Rect width="100" height="100" fill="#FFB5C2" />
      {[[18, 22], [28, 16], [24, 30], [74, 72], [82, 80], [70, 84], [84, 66]].map(([x, y], i) => (
        <Circle key={i} cx={x} cy={y} r="3" fill="#FF5D8F" opacity="0.45" />
      ))}
      <G transform="translate(4 4) rotate(-35 50 50)" opacity="0.55">
        <Rect x="22" y="44" width="48" height="12" fill="#3A86FF" />
        <Path d="M70 44 L86 50 L70 56Z" fill="#3A86FF" />
      </G>
      <G transform="rotate(-35 50 50)">
        <Rect x="30" y="44" width="40" height="12" fill="#FFBE0B" />
        <Rect x="30" y="48" width="40" height="4" fill="#FB8500" opacity="0.5" />
        <Path d="M70 44 L86 50 L70 56Z" fill="#F4D6A0" />
        <Path d="M81 48 L86 50 L81 52Z" fill="#222" />
        <Rect x="28" y="44" width="3" height="12" fill="#9CA3AF" />
        <Rect x="20" y="44" width="8" height="12" rx="2" fill="#FF5D8F" />
      </G>
    </>
  ),
  // Piksel sanat: deney şişesi
  deney: () => (
    <>
      <Rect width="100" height="100" fill="#22223B" />
      {PIKSEL.flatMap((satir, y) =>
        satir.split('').map((ch, x) => (PIKSEL_RENK[ch] ? <Rect key={`${x}-${y}`} x={14 + x * 6} y={14 + y * 6} width="6.2" height="6.2" fill={PIKSEL_RENK[ch]} /> : null)),
      )}
    </>
  ),
  // Op-art: iç içe halkalar + nota
  muzik: () => (
    <>
      <Rect width="100" height="100" fill="#F1FAEE" />
      {[46, 38, 30, 22].map((r, i) => (
        <Circle key={r} cx="50" cy="50" r={r} fill="none" stroke={i % 2 ? '#457B9D' : '#E63946'} strokeWidth="5" />
      ))}
      <Circle cx="44" cy="63" r="7" fill="#1D3557" />
      <Path d="M50.5 63 V34 L64 39" stroke="#1D3557" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  // Geometrik baykuş
  baykus: () => (
    <>
      <Rect width="100" height="100" fill="#264653" />
      <Path d="M26 42 L30 20 L42 34Z M74 42 L70 20 L58 34Z" fill="#E9C46A" />
      <Ellipse cx="50" cy="60" rx="27" ry="30" fill="#E9C46A" />
      <Circle cx="39" cy="48" r="10" fill="#fff" /><Circle cx="61" cy="48" r="10" fill="#fff" />
      <Circle cx="40" cy="49" r="5" fill="#264653" /><Circle cx="60" cy="49" r="5" fill="#264653" />
      <Path d="M46 58 L54 58 L50 66Z" fill="#F4A261" />
      <Path d="M37 74 q3.5 4 7 0 q3.5 4 7 0 q3.5 4 7 0" stroke="#F4A261" strokeWidth="2.5" fill="none" strokeLinecap="round" />
    </>
  ),
  // Matisse kesik kâğıt: organik güneş + yapraklar
  gunes: () => (
    <>
      <Rect width="100" height="100" fill="#0077B6" />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
        <Path key={a} d="M50 4 C57 10 57 15 50 20 C43 15 43 10 50 4Z" fill={a % 90 ? '#FF6B6B' : '#90E0EF'} transform={`rotate(${a} 50 50)`} />
      ))}
      <Path d="M50 24 C65 21 79 35 76 50 C79 65 65 78 50 76 C35 79 21 65 24 50 C21 35 35 25 50 24Z" fill="#FFD60A" />
    </>
  ),
  // Manzara: katmanlı dağlar
  dag: (u) => (
    <>
      <Defs>
        <LinearGradient id={u + 'g'} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#6D6875" />
          <Stop offset="1" stopColor="#FFCDB2" />
        </LinearGradient>
      </Defs>
      <Rect width="100" height="100" fill={`url(#${u}g)`} />
      <Circle cx="68" cy="36" r="12" fill="#FFF1E6" />
      <Path d="M0 76 L28 44 L45 62 L62 38 L100 78 V100 H0Z" fill="#B5838D" />
      <Path d="M62 38 L55.5 47 L59.5 45.5 L62.5 49 L66 45 L68.5 46Z" fill="#fff" />
      <Path d="M0 86 L22 68 L40 80 L65 62 L100 88 V100 H0Z" fill="#6D6875" />
    </>
  ),
  // Tek çizgi botanik
  yaprak: () => (
    <>
      <Rect width="100" height="100" fill="#F7F3E3" />
      <Circle cx="70" cy="68" r="9" fill="#E07A5F" opacity="0.8" />
      <G stroke="#2D6A4F" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <Path d="M50 88 C48 70 52 50 50 16" />
        <Path d="M50 72 C38 68 30 60 28 49 C40 51 48 59 50 72" />
        <Path d="M50 56 C62 52 70 44 72 33 C60 35 52 43 50 56" />
        <Path d="M50 40 C42 36 38 29 38 21 C46 24 50 31 50 40" />
      </G>
    </>
  ),
  // Düz illüstrasyon: kahve fincanı
  kahve: () => (
    <>
      <Rect width="100" height="100" fill="#E07A5F" />
      <Ellipse cx="48" cy="82" rx="28" ry="4.5" fill="#3D405B" />
      <Path d="M68 51 C81 51 81 67 68 67" stroke="#F4F1DE" strokeWidth="5" fill="none" />
      <Path d="M28 46 H68 V62 C68 74 60 80 48 80 C36 80 28 74 28 62Z" fill="#F4F1DE" />
      <Ellipse cx="48" cy="46" rx="20" ry="3.5" fill="#6F4E37" />
      <Path d="M36 58 H60" stroke="#81B29A" strokeWidth="3" />
      <G stroke="#F4F1DE" strokeWidth="3" fill="none" strokeLinecap="round">
        <Path d="M40 37 c-4 -6 4 -9 0 -16" /><Path d="M49 37 c-4 -6 4 -9 0 -16" /><Path d="M58 37 c-4 -6 4 -9 0 -16" />
      </G>
    </>
  ),
  // Memphis deseni
  memphis: () => (
    <>
      <Rect width="100" height="100" fill="#FFE66D" />
      <Path d="M8 28 q6 -8 12 0 t12 0 t12 0" stroke="#FF6B6B" strokeWidth="4" fill="none" strokeLinecap="round" />
      <Path d="M66 70 L86 70 L76 52Z" fill="#4ECDC4" />
      <Circle cx="72" cy="26" r="10" stroke="#1A1A2E" strokeWidth="3" fill="none" />
      {[[16, 68], [24, 68], [16, 76], [24, 76], [32, 76], [32, 68]].map(([x, y]) => (
        <Circle key={`${x}${y}`} cx={x} cy={y} r="2" fill="#1A1A2E" />
      ))}
      <Path d="M50 32 L55 44 L67 45 L58 53 L61 65 L50 58 L39 65 L42 53 L33 45 L45 44Z" fill="#FF6B6B" stroke="#1A1A2E" strokeWidth="2.5" strokeLinejoin="round" />
    </>
  ),
  // Mandala gül
  rozet: () => (
    <>
      <Rect width="100" height="100" fill="#3C1642" />
      {Array.from({ length: 12 }, (_, i) => (
        <Ellipse key={i} cx="50" cy="27" rx="7.5" ry="20" fill="#E5989B" opacity="0.85" transform={`rotate(${i * 30} 50 50)`} />
      ))}
      {Array.from({ length: 12 }, (_, i) => (
        <Ellipse key={'i' + i} cx="50" cy="37" rx="4.5" ry="11" fill="#FFB4A2" transform={`rotate(${i * 30 + 15} 50 50)`} />
      ))}
      <Circle cx="50" cy="50" r="9" fill="#FFCDB2" />
      <Circle cx="50" cy="50" r="4" fill="#B5838D" />
    </>
  ),
  // Japon gravürü havasında dalga
  dalga: () => (
    <>
      <Rect width="100" height="100" fill="#F1E3C8" />
      <Circle cx="76" cy="24" r="9" fill="#E63946" />
      <Path d="M0 70 C18 40 48 26 70 42 C58 42 50 54 60 61 C70 68 84 62 92 50 C96 62 100 70 100 70 V100 H0Z" fill="#1D3557" />
      <Path d="M70 42 C63 42 58 49 62 55" stroke="#fff" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      <Path d="M8 66 C20 48 40 38 56 40" stroke="#457B9D" strokeWidth="2" fill="none" />
      <Path d="M0 82 C25 74 50 90 100 80" stroke="#A8DADC" strokeWidth="3" fill="none" />
      <Path d="M0 92 C30 86 60 98 100 90" stroke="#A8DADC" strokeWidth="2" fill="none" />
    </>
  ),
  // Retro afiş: roket + çizgili güneş
  roket: () => (
    <>
      <Rect width="100" height="100" fill="#FFF3B0" />
      <Circle cx="50" cy="100" r="44" fill="#E09F3E" />
      <Rect y="66" width="100" height="6" fill="#FFF3B0" />
      <Rect y="78" width="100" height="5" fill="#FFF3B0" />
      <Rect y="89" width="100" height="4" fill="#FFF3B0" />
      <G transform="rotate(35 50 46)">
        <Path d="M45 66 Q50 84 55 66Z" fill="#9E2A2B" />
        <Path d="M42 54 L31 70 L42 66Z M58 54 L69 70 L58 66Z" fill="#9E2A2B" />
        <Path d="M50 14 C61 25 63 48 58 66 H42 C37 48 39 25 50 14Z" fill="#F8F9FA" stroke="#335C67" strokeWidth="2.5" />
        <Circle cx="50" cy="38" r="6" fill="#335C67" />
        <Circle cx="51" cy="37" r="2.6" fill="#9FD8E8" />
      </G>
    </>
  ),
  // Tek çizgi kedi
  kedi: () => (
    <>
      <Rect width="100" height="100" fill="#CDB4DB" />
      <Circle cx="50" cy="54" r="30" fill="#FFC8DD" opacity="0.6" />
      <G stroke="#2B2D42" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <Path d="M28 46 L30 22 L43 35 C47 33.5 53 33.5 57 35 L70 22 L72 46 C76 62 64 75 50 75 C36 75 24 62 28 46Z" />
        <Path d="M39 50 q3 -3.5 6 0" /><Path d="M55 50 q3 -3.5 6 0" />
        <Path d="M38 60 H25 M38 64 L26 69 M62 60 H75 M62 64 L74 69" />
      </G>
      <Path d="M47.5 58 L52.5 58 L50 61.5Z" fill="#FF8FAB" />
    </>
  ),
  // Puantilizm ağaç
  agac: () => (
    <>
      <Rect width="100" height="100" fill="#FEFAE0" />
      <Rect x="47" y="62" width="6" height="26" rx="2" fill="#6F4518" />
      <Path d="M30 88 H70" stroke="#BC6C25" strokeWidth="3" strokeLinecap="round" />
      {AGAC_NOKTA.map((n, i) => (
        <Circle key={i} cx={n.x} cy={n.y} r={n.r} fill={n.c} />
      ))}
    </>
  ),
  // Gece: hilal + yıldızlar
  ay: (u) => (
    <>
      <Defs>
        <LinearGradient id={u + 'g'} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#0B132B" />
          <Stop offset="1" stopColor="#3A506B" />
        </LinearGradient>
      </Defs>
      <Rect width="100" height="100" fill={`url(#${u}g)`} />
      <Path d="M58 24 A26 26 0 1 0 78 66 A21 21 0 1 1 58 24Z" fill="#F6E7B4" />
      <Path d="M24 24 l1.5 4 4 1.5 -4 1.5 -1.5 4 -1.5 -4 -4 -1.5 4 -1.5Z" fill="#fff" />
      <Path d="M80 30 l1 2.6 2.6 1 -2.6 1 -1 2.6 -1 -2.6 -2.6 -1 2.6 -1Z" fill="#fff" />
      <Circle cx="20" cy="70" r="1.2" fill="#fff" /><Circle cx="84" cy="84" r="1" fill="#fff" /><Circle cx="72" cy="14" r="1" fill="#fff" />
    </>
  ),
};

// Seçim listesi (sıra = ekrandaki sıra). e = sunucuya giden emoji (eski uygulamada görünen).
export const OGRETMEN_AVATARLAR = [
  { e: '🧑‍🏫', s: 'kep' }, { e: '📚', s: 'kitap' }, { e: '🌍', s: 'kure' }, { e: '✏️', s: 'kalem' },
  { e: '🧪', s: 'deney' }, { e: '🎵', s: 'muzik' }, { e: '🦉', s: 'baykus' }, { e: '☀️', s: 'gunes' },
  { e: '🏔️', s: 'dag' }, { e: '🌿', s: 'yaprak' }, { e: '☕', s: 'kahve' }, { e: '🌟', s: 'memphis' },
  { e: '🌸', s: 'rozet' }, { e: '🌊', s: 'dalga' }, { e: '🚀', s: 'roket' }, { e: '🐱', s: 'kedi' },
  { e: '🌳', s: 'agac' }, { e: '🌙', s: 'ay' },
];
// Eski listedeki öğretmen emojileri de resme düşer.
const ESKI = { '👩‍🏫': 'kep', '👨‍🏫': 'kep', '🌱': 'yaprak', '🗺️': 'kure', '🎨': 'kalem' };
const RESIM = Object.fromEntries(OGRETMEN_AVATARLAR.map((a) => [a.e, a.s]));
export const simgeOf = (e) => RESIM[e] || ESKI[e] || null;

let sayac = 0;
// value: kayıtlı emoji. Bilinen → resim; bilinmeyen → emojinin kendisi; boş → kep.
export default function OgretmenAvatar({ value, size = 44 }) {
  const u = useMemo(() => `oa${++sayac}`, []);
  const ad = value ? simgeOf(value) : 'kep';
  const kutu = { width: size, height: size, borderRadius: size / 2, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' };
  if (!ad) {
    return (
      <View style={kutu}>
        <Text style={{ fontSize: Math.round(size * 0.55) }}>{value}</Text>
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
