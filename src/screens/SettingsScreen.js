import React from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet } from 'react-native';
import StatusBarCover from '../components/StatusBarCover';
import Collapsible from '../components/Collapsible';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { radius, spacing, font } from '../theme';
import { useTheme, useThemedStyles, ACCENTS, KARANLIK_TONLAR } from '../context/ThemeContext';
import { useRole } from '../context/RoleContext';
import { useAuth } from '../context/AuthContext';
import { useTeacher } from '../teacher/TeacherContext';
import { useDesk } from '../teacher/DeskContext';
import { useProgress } from '../context/ProgressContext';
import { confirmAction, notify } from '../teacher/ui';
import { GIZLILIK_URL, DESTEK_URL, sayfaAc } from '../utils/links';
import { ringBell } from '../components/BellOverlay';
import { bellsRolling, MAX_BELLS, ZIL_SESLERI, zilSesi, playBell } from '../utils/bell';
import { usePremium, premiumTest } from '../premium/premium';

const THEMES = [
  { key: 'light', label: 'Aydınlık', emoji: '☀️' },
  { key: 'dark', label: 'Karanlık', emoji: '🌙' },
];

export default function SettingsScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { colors, mode, setThemeMode, accent, setAccent, darkTone, setDarkTone } = useTheme();
  // Premium (öğretmen): zil sesi ve tema rengi seçimi kilitliyken 🔒 → Premium ekranı. 6 ay dolmadan 7 gün öncesine kadar görünmez.
  const premium = usePremium();
  const kilit = premium.kilitli;
  const premiumaGit = () => navigation.navigate('Premium');
  const styles = useThemedStyles(makeStyles);
  // Rol kalıcıdır (yalnız yönetici sıfırlar); branş her öğretmen için değiştirilebilir, her branşın verisi ayrıdır.
  const { role, branch, branchId, myBranchObjects, switchBranch, makePrimary, resetRole, resetBranch, fixedRole } = useRole();
  const auth = useAuth();
  const t = useTeacher();
  const desk = useDesk();
  const hasTimes = Object.values(desk.schedules || {}).some((s) => (s.periods || []).some((p) => p.start));
  const [siliniyor, setSiliniyor] = React.useState(false);
  const progress = useProgress();
  const ogrenciBagli = !!(progress.state.student && progress.state.student.token);
  // Öğrenci: hesap yok ama sunucuda takma ad, avatar ve ödev sonuçları tutulur → uygulama içinden silinebilmeli (5.1.1(v)).
  const verileriSil = () =>
    confirmAction({
      title: 'Verilerini sil',
      message:
        'Sunucudaki takma adın, avatarın ve bütün ödev sonuçların silinir; bu telefon bütün derslerinden çıkar. Öğretmenin sınıf listesindeki okul numaran kalır, istersen aynı kodla yeniden katılabilirsin. Geri alınamaz.\n\nKalıp çalışma ilerlemen bu telefonda kalır.',
      ok: 'Verilerimi sil',
      destructive: true,
      onOk: async () => {
        setSiliniyor(true);
        try {
          await progress.deleteStudentData();
          notify('Verilerin silindi', 'Sunucudaki bütün verilerin silindi.');
        } catch (e) {
          const m = String((e && e.message) || '');
          notify(
            'Veriler silinemedi',
            /fetch|network/i.test(m)
              ? 'İnternet bağlantısı yok gibi görünüyor.'
              : /could not find the function|schema cache/i.test(m)
                ? 'Sunucu şu an bu işlemi yapamıyor. Biraz sonra yeniden dene.'
                : m
          );
        }
        setSiliniyor(false);
      },
    });
  const hesabiSil = () =>
    confirmAction({
      title: 'Hesabını sil',
      message:
        'Hesabın ve sunucudaki bütün sınıfların, öğrenci kayıtların, ödevlerin ve ödev dosyaların kalıcı olarak silinir; öğrenciler derslerine erişemez. Geri alınamaz.\n\nBu cihazdaki ders programı, planlar ve notlar silinmez.',
      ok: 'Hesabı sil',
      destructive: true,
      onOk: async () => {
        setSiliniyor(true);
        try {
          await auth.deleteAccount();
          t.forgetCloud();
          auth.setGuest(true);
          notify('Hesabın silindi', 'Sunucudaki bütün verilerin silindi. Uygulamayı hesapsız kullanmaya devam edebilirsin.');
        } catch (e) {
          notify('Hesap silinemedi', /fetch|network/i.test(e.message) ? 'İnternet bağlantısı yok gibi görünüyor.' : e.message);
        }
        setSiliniyor(false);
      },
    });

  return (
    <View style={styles.screen}>
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: spacing.lg, paddingTop: insets.top + spacing.md, paddingBottom: spacing.xxl }}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={12}>
          <Text style={styles.back}>‹ Geri</Text>
        </Pressable>
        <Text style={styles.title}>Ayarlar</Text>
        <View style={{ width: 50 }} />
      </View>

      {role === 'teacher' && premium.gorunur ? (
        <Pressable onPress={premiumaGit} style={[styles.toggleRow, { backgroundColor: colors.card, borderColor: colors.accent, borderWidth: 1.5 }]} accessibilityRole="button">
          <Text style={[styles.toggleLabel, { flex: 1 }]}>
            ⭐ {premium.aktif ? 'Premium aktif' : premium.kilitli ? "Premium'a geç" : `Premium · ücretsiz süre ${premium.kalanGun} gün`}
          </Text>
          <Text style={[styles.back, { fontSize: 13 }]}>›</Text>
        </Pressable>
      ) : null}

      {/* Bütün başlıklar açılır-kapanır (2026-11-27, kullanıcı isteği; Collapsible: varsayılan kapalı, hatırlanmaz). */}
      {/* Kullanım modu */}
      <Collapsible title="Kullanım Modu" defaultOpen style={styles.bolum} titleStyle={styles.bolumBaslik}>
      <View style={[styles.toggleRow, styles.kucukSatir]}>
        <Text style={[styles.toggleLabel, styles.kucukYazi, { flex: 1 }]}>{role === 'teacher' ? '👩‍🏫 Öğretmen' : '🎒 Öğrenci'}</Text>
      </View>
      {role === 'teacher' ? (
        <>
          {/* Seçili dersler: dokununca o ders aktif olur, "Öne al" ile listede birinci (ana ders) yapılır.
              Dersin kendi sınıfları/planı/notları branşa bağlı olduğundan sıra değişince SİLİNMEZ. */}
          {(myBranchObjects || []).length > 1 ? (
            <View style={[styles.toggleRow, styles.kucukSatir, { marginTop: spacing.sm, flexDirection: 'column', alignItems: 'stretch' }]}>
              <Text style={[styles.toggleLabel, styles.kucukYazi, { marginBottom: 2 }]}>Derslerim</Text>
              {myBranchObjects.map((d, i) => {
                const on = d.id === branchId;
                const ana = i === 0;
                return (
                  <View key={d.id} style={[styles.branchRow, styles.kucukBrans, { borderColor: on ? d.color : colors.border, backgroundColor: on ? d.color + '1A' : 'transparent' }]}>
                    <Pressable
                      onPress={() => switchBranch(d.id)}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: on }}
                      accessibilityLabel={`${d.name} dersini aç`}
                      style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flex: 1 }}
                    >
                      <View style={[styles.orderBadge, { backgroundColor: on ? d.color : colors.border }]}>
                        <Text style={styles.orderText}>{i + 1}</Text>
                      </View>
                      <Text style={[styles.toggleLabel, styles.kucukYazi, { flex: 1 }]}>
                        {d.short ? `${d.short} · ` : ''}
                        {d.name}
                        {ana ? '  (ana ders)' : ''}
                      </Text>
                    </Pressable>
                    {!ana ? (
                      <Pressable onPress={() => makePrimary(d.id)} hitSlop={8} accessibilityLabel={`${d.name} dersini öne al`}>
                        <Text style={[styles.back, { fontSize: 13 }]}>↑ Öne al</Text>
                      </Pressable>
                    ) : null}
                  </View>
                );
              })}
              <Text style={[styles.toggleDesc, { marginTop: spacing.xs, marginLeft: 2 }]}>
                “Ana ders” uygulama açıldığında önce gelir. Ders değiştirmek sınıflarını, ders programını ve planlarını silmez.
              </Text>
            </View>
          ) : null}
          <Pressable onPress={resetBranch} style={[styles.toggleRow, styles.kucukSatir, { marginTop: spacing.sm }]}>
            <Text style={[styles.toggleLabel, styles.kucukYazi, { flex: 1 }]}>{(myBranchObjects || []).length > 1 ? 'Derslerim' : branch ? `${branch.emoji} ${branch.name}` : 'Branş'}</Text>
            <Text style={[styles.back, { fontSize: 13 }]}>Derslerimi değiştir ›</Text>
          </Pressable>
        </>
      ) : null}
      </Collapsible>

      {/* Tema: aydınlık/karanlık + altında karanlıkta "Karanlık ton", aydınlıkta "Uygulama rengi" (tek başlık, 2026-11-27) */}
      <Collapsible title="Tema" defaultOpen style={styles.bolum} titleStyle={styles.bolumBaslik}>
      <View style={styles.goalRow}>
        {THEMES.map((t) => {
          const active = mode === t.key;
          return (
            <Pressable key={t.key} onPress={() => setThemeMode(t.key)} style={[styles.themeChip, styles.temaChip, active && { borderColor: colors.accent, backgroundColor: colors.accent + (mode === 'dark' ? '33' : '1A') }]}>
              <Text style={styles.themeEmoji}>{t.emoji}</Text>
              <Text style={[styles.themeLabel, { fontSize: 13.5 }, active && { color: colors.accent }]}>{t.label}</Text>
            </Pressable>
          );
        })}
      </View>

      {/* Uygulama rengi — karanlıkta onun yerine karanlık ton (karanlık tema mercan/turkuaz kullanmaz, 2026-11-27) */}
      {mode === 'dark' ? (
        <>
          <Text style={styles.altBaslik}>Karanlık ton</Text>
          <View style={styles.accentRow}>
            {Object.entries(KARANLIK_TONLAR).map(([key, k]) => {
              const active = darkTone === key;
              const kilitliTon = kilit && !active;
              return (
                <Pressable key={key} onPress={() => (kilitliTon ? premiumaGit() : setDarkTone(key))} style={styles.accentItem} accessibilityRole="radio" accessibilityState={{ selected: active }} accessibilityLabel={k.label}>
                  <View style={[styles.accentDot, { backgroundColor: k.ornek, borderColor: active ? colors.text : k.vurgu + '88' }]}>
                    <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: k.vurgu }} />
                  </View>
                  <Text style={[styles.accentLabel, active && { color: colors.text, fontWeight: '800' }]} numberOfLines={1}>{kilitliTon ? '🔒 ' : ''}{k.label}</Text>
                </Pressable>
              );
            })}
          </View>
        </>
      ) : null}
      {mode !== 'dark' ? <Text style={styles.altBaslik}>Uygulama rengi</Text> : null}
      {mode !== 'dark' ? (
      <View style={styles.accentRow}>
        {Object.entries(ACCENTS).map(([key, a]) => {
          const active = accent === key;
          const kilitliRenk = kilit && !active;
          const c = mode === 'dark' ? a.dark : a.light;
          return (
            <Pressable key={key} onPress={() => (kilitliRenk ? premiumaGit() : setAccent(key))} style={styles.accentItem} accessibilityRole="radio" accessibilityState={{ selected: active }} accessibilityLabel={a.label}>
              <View style={[styles.accentDot, { backgroundColor: c, borderColor: active ? colors.text : 'transparent' }]}>
                {active ? <Text style={{ color: '#fff', fontWeight: '900' }}>✓</Text> : null}
              </View>
              <Text style={[styles.accentLabel, active && { color: colors.text, fontWeight: '800' }]} numberOfLines={1}>{kilitliRenk ? '🔒 ' : ''}{a.label}</Text>
            </Pressable>
          );
        })}
      </View>
      ) : null}
      </Collapsible>

      {/* Ders zili: ders saatlerinde bildirim + uygulama açıksa zil animasyonu */}
      {role === 'teacher' ? (
        <>
          <Collapsible title="Ders Zili" style={styles.bolum} titleStyle={styles.bolumBaslik}>
          <View style={styles.goalRow}>
            {[
              ['off', 'Kapalı'],
              ['mine', 'Derslerimde'],
              ['all', 'Her ders saati'],
            ].map(([k, l]) => {
              const active = desk.bell.mode === k;
              return (
                <Pressable key={k} onPress={() => desk.setBell({ mode: k })} style={[styles.themeChip, styles.temaChip, active && { borderColor: colors.accent, backgroundColor: colors.accent + (mode === 'dark' ? '33' : '1A') }]}>
                  <Text style={[styles.themeLabel, { fontSize: 13 }, active && { color: colors.accent }]}>{l}</Text>
                </Pressable>
              );
            })}
          </View>
          {desk.bell.mode !== 'off' ? (
            <>
              {/* "Ders bitince de çalsın" anahtarı kaldırıldı (2026-11-27, kullanıcı isteği): zil HEP ders başında ve sonunda çalar. */}
              {!hasTimes ? (
                <Pressable onPress={() => navigation.navigate('Timetable')} style={[styles.toggleRow, styles.kucukSatir, { marginTop: spacing.sm }]}>
                  <Text style={[styles.toggleDesc, { flex: 1, marginTop: 0, fontSize: 13 }]}>Zil için ders saatlerini gir ›</Text>
                </Pressable>
              ) : desk.bell.mode === 'mine' && !desk.hasTimetable ? (
                <Pressable onPress={() => navigation.navigate('Timetable')} style={[styles.toggleRow, styles.kucukSatir, { marginTop: spacing.sm }]}>
                  <Text style={[styles.toggleDesc, { flex: 1, marginTop: 0, fontSize: 13 }]}>Derslerinde çalması için ders programını gir ›</Text>
                </Pressable>
              ) : (
                <Text style={[styles.toggleDesc, { marginTop: spacing.sm, marginLeft: spacing.xs }]}>
                  {bellsRolling(desk.bells)
                    ? `Haftada ${desk.bells.length} zil (ders başı ${desk.bells.filter((b) => b.kind === 'start').length}, ders sonu ${desk.bells.filter((b) => b.kind === 'end').length}). Telefon aynı anda en fazla ${MAX_BELLS} zil bekletebildiği için önümüzdeki günlerin zilleri kurulur; uygulamayı açtıkça yenilenir. Tatil günlerinde çalmaz.`
                    : `Haftada ${desk.bells.length} zil kurulu (ders başı ${desk.bells.filter((b) => b.kind === 'start').length}, ders sonu ${desk.bells.filter((b) => b.kind === 'end').length}). Tatil günlerinde çalmaz.`}
                </Text>
              )}
            </>
          ) : null}
          {/* Zil sesi: dokununca seçilir ve çalar (dinleme). Telefonda yeni sesler yeni derlemeyle bildirime girer. */}
          <Text style={styles.altBaslik}>Zil sesi</Text>
          <View style={styles.sesGrid}>
            {ZIL_SESLERI.map((z) => {
              const active = zilSesi(kilit ? 'klasik' : desk.bell.ses).id === z.id;
              const kilitliSes = kilit && z.id !== 'klasik';
              return (
                <Pressable
                  key={z.id}
                  onPress={() => {
                    if (kilitliSes) return premiumaGit();
                    desk.setBell({ ses: z.id });
                    playBell(z.id);
                  }}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={`Zil sesi: ${z.ad}`}
                  style={[styles.themeChip, styles.sesChip, styles.temaChip, active && { borderColor: colors.accent, backgroundColor: colors.accent + (mode === 'dark' ? '33' : '1A') }]}
                >
                  <Text style={[styles.themeLabel, { fontSize: 13 }, active && { color: colors.accent }]}>{kilitliSes ? '🔒 ' : active ? '🔔 ' : '♪ '}{z.ad}</Text>
                </Pressable>
              );
            })}
          </View>
          <Pressable onPress={() => ringBell({ title: '🔔 Ders başladı', body: 'Zil böyle çalar' })} style={[styles.toggleRow, styles.kucukSatir, { marginTop: spacing.sm }]}>
            <Text style={[styles.toggleLabel, styles.kucukYazi, { flex: 1 }]}>🔔 Zili dene</Text>
            <Text style={[styles.back, { fontSize: 13 }]}>›</Text>
          </Pressable>
          </Collapsible>
        </>
      ) : null}

      {/* En alt: Yedek → Çıkış yap → Hesabımı sil (sırasıyla) */}
      {role === 'teacher' ? (
        <Collapsible title="Veriler" style={styles.bolum} titleStyle={styles.bolumBaslik}>
          <Pressable onPress={() => navigation.navigate('TeacherBackup')} style={styles.toggleRow}>
            <Text style={[styles.toggleLabel, { flex: 1 }]}>💾 Yedek</Text>
            <Text style={[styles.back, { fontSize: 13 }]}>›</Text>
          </Pressable>
          {auth.user ? (
            <>
              <View style={[styles.toggleRow, { marginTop: spacing.sm }]}>
                <Text style={[styles.toggleLabel, { flex: 1 }]} numberOfLines={1}>☁️ {auth.user.email}</Text>
                <Pressable onPress={auth.signOut} hitSlop={8} accessibilityLabel="Çıkış yap">
                  <Text style={[styles.back, { color: colors.danger }]}>Çıkış yap</Text>
                </Pressable>
              </View>
              {/* Hesabı sil (App Store 5.1.1(v)): sunucudaki hesap ve bütün sınıf/öğrenci/ödev verisi silinir. */}
              <Pressable onPress={hesabiSil} disabled={siliniyor} style={[styles.toggleRow, { marginTop: spacing.sm }]} accessibilityRole="button">
                <Text style={[styles.toggleLabel, { flex: 1, color: colors.danger }]}>{siliniyor ? 'Hesap siliniyor…' : '🗑 Hesabımı sil'}</Text>
              </Pressable>
            </>
          ) : auth.cloudEnabled ? (
            // Hesap açmadan devam edildiyse: sınıf kodu ve ödev için giriş buradan.
            <Pressable onPress={() => auth.setGuest(false)} style={[styles.toggleRow, { marginTop: spacing.sm }]}>
              <Text style={[styles.toggleLabel, { flex: 1 }]}>☁️ Giriş yap ya da hesap aç</Text>
              <Text style={[styles.back, { fontSize: 13 }]}>›</Text>
            </Pressable>
          ) : null}
        </Collapsible>
      ) : ogrenciBagli ? (
        <Collapsible title="Veriler" style={styles.bolum} titleStyle={styles.bolumBaslik}>
          <Pressable onPress={verileriSil} disabled={siliniyor} style={styles.toggleRow} accessibilityRole="button">
            <Text style={[styles.toggleLabel, { flex: 1, color: colors.danger }]}>{siliniyor ? 'Veriler siliniyor…' : '🗑 Verilerimi sil'}</Text>
          </Pressable>
        </Collapsible>
      ) : null}

      {/* Hakkında: gizlilik politikası ve destek her iki uygulamada da buradan açılır (App Store 5.1.1(i)). */}
      <Collapsible title="Hakkında" style={styles.bolum} titleStyle={styles.bolumBaslik}>
      <Pressable onPress={() => sayfaAc(GIZLILIK_URL)} style={styles.toggleRow} accessibilityRole="link" accessibilityLabel="Gizlilik politikası">
        <Text style={[styles.toggleLabel, { flex: 1 }]}>🔒 Gizlilik politikası</Text>
        <Text style={[styles.back, { fontSize: 13 }]}>›</Text>
      </Pressable>
      <Pressable onPress={() => sayfaAc(DESTEK_URL)} style={[styles.toggleRow, { marginTop: spacing.sm }]} accessibilityRole="link" accessibilityLabel="Destek">
        <Text style={[styles.toggleLabel, { flex: 1 }]}>💬 Destek ve iletişim</Text>
        <Text style={[styles.back, { fontSize: 13 }]}>›</Text>
      </Pressable>
      {/* Premium bilgisi (öğretmen): ücretsiz sürenin baştan açıkça yazılması (App Store 3.1.1 deneme süresi kuralı).
          Bilerek sessiz — yalnız Hakkında açılınca görünür (2026-11-28, kullanıcı kararı); mağaza inceleme notunda yeri yazılır. */}
      {role === 'teacher' && premium.denemeBitis ? (
        <Text style={[styles.toggleDesc, { marginTop: spacing.sm, marginLeft: spacing.xs }]}>
          {premium.aktif
            ? 'Okul Premium aktif.'
            : premium.kilitli
              ? "Okul Premium: ilk 6 aylık ücretsiz süre doldu. Sınıf, Evraklar, Etkinlikler, zil sesi ve tema seçenekleri yıllık Premium abonelikle kullanılır."
              : `Okul Premium: ilk 6 ay ücretsiz (${new Date(premium.denemeBitis).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })} tarihine kadar). Sonra Sınıf, Evraklar, Etkinlikler, zil sesi ve tema seçenekleri yıllık Premium abonelikle kullanılır.`}
        </Text>
      ) : null}
      </Collapsible>

      {/* Yalnız geliştirmede (__DEV__; mağaza derlemesinde YOK): premium aşamasını elle seçip dene. */}
      {__DEV__ && role === 'teacher' ? (
        <View style={{ marginTop: spacing.lg }}>
          <Text style={styles.altBaslik}>Premium testi (yalnız geliştirmede)</Text>
          <View style={[styles.goalRow, { flexWrap: 'wrap' }]}>
            {[
              [null, 'Gerçek'],
              ['gizli', 'Gizli'],
              ['son-hafta', 'Son hafta'],
              ['bitti', 'Süre bitti'],
              ['aktif', 'Abone'],
            ].map(([k, l]) => {
              const active = (premium.test || null) === k;
              return (
                <Pressable key={l} onPress={() => premiumTest(k)} style={[styles.themeChip, { flexBasis: '30%', paddingVertical: 8, backgroundColor: colors.card }, active && { borderColor: colors.accent }]}>
                  <Text style={[styles.themeLabel, { fontSize: 12 }, active && { color: colors.accent }]}>{l}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}

      <Text style={styles.version}>Okul · v1.0</Text>
      {/* Yalnız yönetici (deneme için): rol seçimine dönüş — göze batmasın diye en altta soluk bağlantı (2026-11-27). */}
      {auth.isAdmin && !fixedRole ? (
        <Pressable onPress={resetRole} hitSlop={8} style={{ alignSelf: 'center', marginTop: spacing.xs }} accessibilityRole="button">
          <Text style={{ color: colors.textFaint, fontSize: 12, textDecorationLine: 'underline' }}>Öğretmen / öğrenci seçimine dön</Text>
        </Pressable>
      ) : null}
      <Text style={styles.author}>Sezgin AKTAŞ</Text>
    </ScrollView>
    <StatusBarCover color={colors.bg} />
    </View>
  );
}

const makeStyles = (colors, shadow) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.lg },
  themeChip: { flex: 1, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: spacing.sm, backgroundColor: colors.bg, borderRadius: radius.md, paddingVertical: spacing.md, borderWidth: 2, borderColor: colors.border },
  themeEmoji: { fontSize: 16 },
  temaChip: { paddingVertical: 9, borderWidth: 1.5, gap: 6 },
  kucukSatir: { paddingVertical: 9 },
  kucukYazi: { fontSize: 13.5 },
  kucukBrans: { paddingVertical: 7 },
  accentRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, backgroundColor: colors.bg, borderRadius: radius.md, paddingVertical: spacing.sm, paddingHorizontal: spacing.md, borderWidth: 1, borderColor: colors.border },
  accentItem: { width: 60, alignItems: 'center' },
  accentDot: { width: 28, height: 28, borderRadius: 14, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  accentLabel: { color: colors.textMuted, fontSize: font.tiny, marginTop: 4 },
  themeLabel: { color: colors.text, fontSize: 14.5, fontWeight: '800' },
  back: { color: colors.accent, fontSize: 14.5, fontWeight: '800' },
  title: { color: colors.text, fontSize: 18, fontWeight: '900' },
  sectionTitle: { color: colors.text, fontSize: 17, fontWeight: '800', marginTop: spacing.lg, marginBottom: spacing.sm },
  // Her bölüm tek çerçeveli kutu: başlık + içerik birlikte, içteki satırlar gri zeminle kutudan ayrışır (2026-11-29).
  bolum: { marginTop: spacing.md, backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, paddingHorizontal: spacing.md, paddingVertical: spacing.md },
  bolumBaslik: { color: colors.text, fontSize: 16, fontWeight: '800', letterSpacing: 0 },
  sesGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  sesChip: { flexBasis: '48%', flexGrow: 1, paddingVertical: 12 },
  altBaslik: { color: colors.textMuted, fontSize: 13, fontWeight: '800', marginTop: spacing.md, marginBottom: spacing.sm },
  help: { color: colors.textMuted, fontSize: 13, marginBottom: spacing.md },
  goalRow: { flexDirection: 'row', gap: spacing.sm },
  goalChip: { flex: 1, backgroundColor: colors.card, borderRadius: radius.md, paddingVertical: spacing.md, alignItems: 'center', borderWidth: 2, borderColor: colors.border },
  goalNum: { color: colors.text, fontSize: font.h2, fontWeight: '900' },
  goalLabel: { color: colors.textMuted, fontSize: font.tiny },
  toggleRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.bg, borderRadius: radius.md, padding: spacing.md, borderWidth: 1, borderColor: colors.border },
  toggleLabel: { color: colors.text, fontSize: 14.5, fontWeight: '700' },
  branchRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, borderWidth: 1.5, borderRadius: radius.sm, paddingHorizontal: spacing.md, paddingVertical: 10, marginTop: 6 },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  radioDot: { width: 10, height: 10, borderRadius: 5 },
  orderBadge: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  orderText: { color: '#fff', fontSize: 12, fontWeight: '900' },
  toggleDesc: { color: colors.textMuted, fontSize: font.tiny, marginTop: 2 },
  infoCard: { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.lg, marginTop: spacing.xl, borderWidth: 1, borderColor: colors.border },
  infoTitle: { color: colors.text, fontSize: 14.5, fontWeight: '800', marginBottom: spacing.sm },
  infoText: { color: colors.textMuted, fontSize: 13, lineHeight: 20 },
  resetBtn: { marginTop: spacing.xl, padding: spacing.md, alignItems: 'center' },
  resetText: { color: colors.danger, fontWeight: '800', fontSize: 14.5 },
  switch: { width: 46, height: 28, borderRadius: 14, padding: 3, justifyContent: 'center' },
  knob: { width: 22, height: 22, borderRadius: 11, backgroundColor: '#fff' },
  version: { color: colors.textFaint, textAlign: 'center', marginTop: spacing.lg, fontSize: font.tiny },
  author: { color: colors.textFaint, textAlign: 'center', marginTop: 2, fontSize: font.tiny, opacity: 0.7 },
});
