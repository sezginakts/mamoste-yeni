// Profil avatarları: yalnızca emoji (fotoğraf yok; çocuk verisi tutulmaz). Sunucuya emoji olarak gider (≤16 karakter).
// Öğrenci avatarları gruplu; bir kısmı yıldızla (⭐) açılır — çalıştıkça yeni avatar kazanılır.
// Eski sürümde seçilmiş avatarlar (listede olmasa da) aynen gösterilir.
export const STUDENT_AVATAR_GROUPS = [
  { ad: 'Hayvanlar', list: ['🦊', '🐺', '🦁', '🐯', '🐼', '🦉', '🦅', '🐧', '🐢', '🐬', '🦈', '🐙'] },
  { ad: 'Karakterler', list: ['😎', '🤠', '🥷', '🧙', '🦸', '🧛', '🤖', '👾', '👽', '🧑‍🚀', '🧑‍🎤', '🧑‍🔬'] },
  { ad: 'Hobiler', list: ['🎧', '🎮', '🛹', '⚽', '🏀', '🏐', '🎸', '🥁', '🎨', '♟️', '🎯', '🏎️'] },
  { ad: 'Uzay ve doğa', list: ['🚀', '🪐', '☄️', '🌋', '⚡', '🔥', '🌊', '🌵', '🍀', '🌙', '🌈', '❄️'] },
];
// Yıldızla açılanlar: toplam ⭐ en az bu kadar olunca seçilebilir.
export const STUDENT_AVATAR_LOCKED = [
  { e: '🐉', min: 50 },
  { e: '🦄', min: 100 },
  { e: '🦖', min: 150 },
  { e: '🧞', min: 250 },
  { e: '🏆', min: 400 },
  { e: '👑', min: 600 },
  { e: '💎', min: 800 },
  { e: '🌟', min: 1000 },
];
export const STUDENT_AVATARS = STUDENT_AVATAR_GROUPS.flatMap((g) => g.list);

// Yıldız seviyesi (çerçeve rengi): toplam ⭐'a göre.
export const STAR_TIERS = [
  { min: 0, ad: 'Çaylak', renk: '#94A3B8' },
  { min: 30, ad: 'Bronz', renk: '#C2773B' },
  { min: 120, ad: 'Gümüş', renk: '#8E9AAF' },
  { min: 300, ad: 'Altın', renk: '#E0A800' },
  { min: 600, ad: 'Elmas', renk: '#22B8CF' },
  { min: 1000, ad: 'Efsane', renk: '#A855F7' },
];
export function starTier(stars) {
  let i = 0;
  STAR_TIERS.forEach((t, k) => {
    if ((stars || 0) >= t.min) i = k;
  });
  const t = STAR_TIERS[i];
  const next = STAR_TIERS[i + 1] || null;
  return { ...t, next, ratio: next ? ((stars || 0) - t.min) / (next.min - t.min) : 1 };
}

// ESKİ öğretmen emoji listesi (artık kullanılmıyor): öğretmen avatarı components/OgretmenAvatar (çizgi simgeler).
export const TEACHER_AVATARS = [
  '🧑‍🏫', '👩‍🏫', '👨‍🏫', '🦉', '📚', '🌍', '🧪', '🧮', '🎨', '🎵', '⚽', '💻',
  '📐', '🔭', '🗺️', '✏️', '🌱', '🌟', '🦊', '🐼', '🐢', '🦁', '☕', '🍎',
];

// Seviye: seviye L için gereken toplam XP = 50·L·(L−1)  (2 → 100, 3 → 300, 4 → 600, 5 → 1000 …)
export function levelOf(xp) {
  let L = 1;
  while (50 * (L + 1) * L <= xp) L += 1;
  const from = 50 * L * (L - 1);
  const to = 50 * (L + 1) * L;
  return { level: L, from, to, ratio: to > from ? (xp - from) / (to - from) : 0 };
}
