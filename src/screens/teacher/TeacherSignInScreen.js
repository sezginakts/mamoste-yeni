// Öğretmen girişi: en üstte tek dokunuşla Apple ile (iPhone) / Google ile devam et (hesap yoksa açılır), altında
// e-posta + şifre (Giriş yap / Kayıt ol), beni hatırla, şifremi unuttum.
// Şifremi unuttum / şifrem yok: sıfırlama e-postası gider; linke dokunmak ya da linki buraya yapıştırmak
// yeni şifre ekranını açar. İlk sürümde e-posta linkiyle açılan hesapların şifresi yoktur, şifreyi bu yolla koyarlar.
import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet, ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { spacing, font, radius } from '../../theme';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import Svg, { Path } from 'react-native-svg';

// Google'ın resmî dört renkli "G" logosu (Google'ın giriş düğmesi kuralı: logo değiştirilmez, renkleri bu).
function GoogleLogo({ size = 20 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <Path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <Path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <Path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </Svg>
  );
}

// "Google ile devam et": Google'ın kendi düğme tasarımı — açık temada beyaz zemin, #747775 kenar, #1F1F1F yazı;
// karanlıkta #131314 zemin, #8E918F kenar, #E3E3E3 yazı. Logo solda, yazı ortada (herkesin tanıdığı düğme).
function GoogleButon({ onPress, disabled, dark, style }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel="Google ile devam et"
      style={({ pressed }) => [
        st.gBtn,
        { backgroundColor: dark ? '#131314' : '#FFFFFF', borderColor: dark ? '#8E918F' : '#747775' },
        pressed && { opacity: 0.85 },
        disabled && { opacity: 0.5 },
        style,
      ]}
    >
      <View style={st.gLogo}>
        <GoogleLogo size={20} />
      </View>
      <Text style={[st.gText, { color: dark ? '#E3E3E3' : '#1F1F1F' }]}>Google ile devam et</Text>
    </Pressable>
  );
}

const trError = (m) =>
  /invalid login credentials/i.test(m)
    ? 'E-posta ya da şifre hatalı. Hesabını ilk sürümde e-posta linkiyle açtıysan şifren yok: "Şifremi unuttum / şifrem yok"a dokunup şifre belirle.'
    : /already registered|already been registered/i.test(m)
      ? 'Bu e-postayla zaten bir hesap var. "Giriş yap"tan gir.'
      : /email not confirmed/i.test(m)
        ? 'E-posta adresin henüz onaylanmadı. Gelen onay e-postasındaki linke dokun.'
        : /password should be|at least 6|weak/i.test(m)
          ? 'Şifre en az 6 karakter olmalı.'
          : /expired|invalid.*(token|otp)|token.*invalid|otp/i.test(m)
            ? 'Link geçersiz ya da süresi dolmuş. Yeni link iste ve en son gelen e-postadaki linki kullan.'
          : /exchange external code|invalid_client|server_error/i.test(m)
            ? 'Google ile giriş şu an tamamlanamadı (sunucu ayarı). Biraz sonra yeniden dene ya da e-postayla gir.'
          : /provider is not enabled|unsupported provider/i.test(m)
            ? 'Bu giriş yöntemi henüz açılmadı.'
            : /rate|too many|seconds/i.test(m)
              ? 'Çok fazla deneme. Biraz bekleyip tekrar dene.'
              : /network|fetch/i.test(m)
                ? 'İnternet bağlantısı yok gibi görünüyor.'
                : m;

// Apple'ın kendi düğmesi (App Store kuralı: Apple girişi Apple'ın düğme tasarımıyla). Yalnız iPhone'da çizilir.
function AppleButon({ onPress, disabled, dark }) {
  const AA = require('expo-apple-authentication');
  return (
    <View pointerEvents={disabled ? 'none' : 'auto'} style={{ width: '100%', opacity: disabled ? 0.5 : 1 }}>
      <AA.AppleAuthenticationButton
        buttonType={AA.AppleAuthenticationButtonType.CONTINUE}
        buttonStyle={dark ? AA.AppleAuthenticationButtonStyle.WHITE : AA.AppleAuthenticationButtonStyle.BLACK}
        cornerRadius={radius.md}
        style={{ width: '100%', height: 50 }}
        onPress={onPress}
      />
    </View>
  );
}

export default function TeacherSignInScreen() {
  const { colors, mode: temaModu } = useTheme();
  // Kübist'te giriş ekranının zemini öbür ekranlardan üç ton açık (#FCFAF6; 2026-12-06 kullanıcı isteği).
  const insets = useSafeAreaInsets();
  const auth = useAuth();
  const [mode, setMode] = useState('in'); // 'in' | 'up' | 'forgot'
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [show, setShow] = useState(false);
  const [remember, setRemember] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [info, setInfo] = useState(null);
  const [sent, setSent] = useState(false); // sıfırlama e-postası gitti → link yapıştırma alanı
  const [link, setLink] = useState('');

  // Google / Apple dönüşünde hata geldiyse (ör. giriş tamamlanamadı) ekranda göster.
  useEffect(() => {
    if (!auth.linkError) return;
    setError(trError(auth.linkError));
    auth.clearLinkError();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auth.linkError]);

  // Beni hatırla ile saklanan e-posta hazır gelsin.
  useEffect(() => {
    if (auth.lastEmail && !email) setEmail(auth.lastEmail);
  }, [auth.lastEmail]);

  const appleVar = auth.appleEnabled;
  const googleVar = auth.googleEnabled && (Platform.OS !== 'ios' || auth.appleEnabled);
  const emailOk =/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const ok =
    mode === 'forgot' ? emailOk : mode === 'up' ? emailOk && pw.length >= 6 && pw === pw2 : emailOk && pw.length > 0;

  const run = async (fn) => {
    setError(null);
    setInfo(null);
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      setError(trError(e.message || String(e)));
    } finally {
      setBusy(false);
    }
  };

  const submit = () =>
    run(async () => {
      if (mode === 'in') await auth.signIn(email, pw, remember);
      else if (mode === 'up') {
        const r = await auth.signUp(email, pw, remember);
        if (r.needsConfirm) setInfo('Hesabın açıldı. E-postana gelen onay linkine dokun, sonra giriş yap.');
      } else {
        await auth.resetPassword(email);
        setSent(true);
        setInfo(`${email.trim()} adresine link gönderdik (gelmezse spam klasörüne bak).`);
      }
    });

  const go = (m) => {
    setMode(m);
    setError(null);
    setInfo(null);
    setPw2('');
    setSent(false);
    setLink('');
  };
  const useLink = () => run(() => auth.verifyLink(link, email, remember));

  const input = (props) => (
    <TextInput
      placeholderTextColor={colors.textFaint}
      autoCapitalize="none"
      autoCorrect={false}
      {...props}
      style={[st.input, { color: colors.text, backgroundColor: colors.card, borderColor: colors.border }, props.style]}
    />
  );

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: colors.anaTema === 'kubist' ? '#FCFAF6' : colors.bg }}>
      <ScrollView contentContainerStyle={[st.wrap, { paddingTop: insets.top + spacing.xl, paddingBottom: insets.bottom + spacing.xl }]} keyboardShouldPersistTaps="handled">
        <Text style={{ fontSize: 44 }}>👩‍🏫</Text>
        <Text style={[st.title, { color: colors.text }]}>{mode === 'forgot' ? 'Şifremi unuttum' : 'Öğretmen girişi'}</Text>
        <Text style={[st.sub, { color: colors.textMuted }]}>
          {mode === 'forgot' ? 'E-postana bir link göndereceğiz; o linkle yeni şifreni belirleyeceksin. Şifren hiç yoksa da bu yolu kullan.' : 'Okul hesabınla gir ya da yeni hesap aç.'}
        </Text>

        {/* Tek dokunuşla giriş EN ÜSTTE: Apple (yalnız iPhone) ve Google. Ayrı "kayıt ol" yok — hesap yoksa açılır.
            iPhone'da Google yalnız Apple da varsa gösterilir (App Store 4.8: üçüncü taraf girişin yanında Apple girişi). */}
        {mode !== 'forgot' && (appleVar || googleVar) ? (
          <>
            {appleVar ? (
              <AppleButon
                onPress={() => run(() => auth.signInWithApple(remember))}
                disabled={busy}
                dark={temaModu === 'dark'}
              />
            ) : null}
            {googleVar ? (
              <GoogleButon
                onPress={() => run(() => auth.signInWithGoogle(remember))}
                disabled={busy}
                dark={temaModu === 'dark'}
                style={{ marginTop: appleVar ? spacing.sm : 0 }}
              />
            ) : null}
            <Text style={[st.hint, { color: colors.textMuted, alignSelf: 'center', textAlign: 'center' }]}>Hesabın yoksa ilk girişte kendiliğinden açılır.</Text>
            <View style={[st.orRow, { marginTop: spacing.md, marginBottom: spacing.sm }]}>
              <View style={[st.line, { backgroundColor: colors.border }]} />
              <Text style={{ color: colors.textFaint, marginHorizontal: spacing.sm }}>ya da e-postayla</Text>
              <View style={[st.line, { backgroundColor: colors.border }]} />
            </View>
          </>
        ) : null}

        {mode !== 'forgot' ? (
          <View style={[st.tabs, { backgroundColor: colors.card, borderColor: colors.border }]}>
            {[['in', 'Giriş yap'], ['up', 'Kayıt ol']].map(([k, l]) => (
              <Pressable key={k} onPress={() => go(k)} style={[st.tab, mode === k && { backgroundColor: colors.accent }]} accessibilityRole="tab" accessibilityState={{ selected: mode === k }}>
                <Text style={{ color: mode === k ? '#fff' : colors.text, fontWeight: '800' }}>{l}</Text>
              </Pressable>
            ))}
          </View>
        ) : null}

        <Text style={[st.label, { color: colors.textMuted }]}>E-posta</Text>
        {input({ value: email, onChangeText: setEmail, placeholder: 'ornek@okul.k12.tr', keyboardType: 'email-address', autoComplete: 'email', textContentType: 'emailAddress', accessibilityLabel: 'E-posta' })}

        {mode !== 'forgot' ? (
          <>
            <Text style={[st.label, { color: colors.textMuted }]}>Şifre{mode === 'up' ? ' (en az 6 karakter)' : ''}</Text>
            <View style={{ width: '100%' }}>
              {input({
                value: pw,
                onChangeText: setPw,
                placeholder: '••••••',
                secureTextEntry: !show,
                autoComplete: mode === 'up' ? 'new-password' : 'current-password',
                textContentType: mode === 'up' ? 'newPassword' : 'password',
                accessibilityLabel: 'Şifre',
                style: { paddingRight: 70 },
                onSubmitEditing: mode === 'in' && ok ? submit : undefined,
              })}
              <Pressable onPress={() => setShow(!show)} style={st.eye} hitSlop={8} accessibilityLabel={show ? 'Şifreyi gizle' : 'Şifreyi göster'}>
                <Text style={{ color: colors.accent, fontWeight: '700', fontSize: font.small }}>{show ? 'Gizle' : 'Göster'}</Text>
              </Pressable>
            </View>
            {mode === 'up' ? (
              <>
                <Text style={[st.label, { color: colors.textMuted }]}>Şifre (tekrar)</Text>
                {input({ value: pw2, onChangeText: setPw2, placeholder: '••••••', secureTextEntry: !show, autoComplete: 'new-password', textContentType: 'newPassword', accessibilityLabel: 'Şifre tekrar' })}
                {pw2.length > 0 && pw !== pw2 ? <Text style={[st.hint, { color: colors.danger }]}>Şifreler aynı değil.</Text> : null}
              </>
            ) : null}

            <View style={st.row}>
              <Pressable onPress={() => setRemember(!remember)} style={st.check} accessibilityRole="checkbox" accessibilityState={{ checked: remember }} hitSlop={6}>
                <View style={[st.box, { borderColor: remember ? colors.accent : colors.border, backgroundColor: remember ? colors.accent : 'transparent' }]}>
                  {remember ? <Text style={{ color: '#fff', fontWeight: '900', fontSize: 12 }}>✓</Text> : null}
                </View>
                <Text style={{ color: colors.text }}>Beni hatırla</Text>
              </Pressable>
              {mode === 'in' ? (
                <Pressable onPress={() => go('forgot')} hitSlop={6}>
                  <Text style={{ color: colors.accent, fontWeight: '700' }}>Şifremi unuttum / şifrem yok</Text>
                </Pressable>
              ) : null}
            </View>
          </>
        ) : null}

        {mode === 'forgot' && sent ? (
          <View style={[st.steps, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={{ color: colors.text, fontWeight: '900', marginBottom: 6 }}>Sonraki adım</Text>
            <Text style={{ color: colors.textMuted, lineHeight: 21 }}>
              <Text style={{ color: colors.accent, fontWeight: '900' }}>1. </Text>E-postadaki linke dokunma: telefonda basılı tut, “Bağlantıyı kopyala”yı seç (bilgisayarda sağ tık → “Bağlantı adresini kopyala”).{'\n'}
              <Text style={{ color: colors.accent, fontWeight: '900' }}>2. </Text>Aşağıya yapıştır, “Linkle devam et”e dokun, yeni şifreni belirle.{'\n'}
              Link bir kez kullanılır; dokunduysan ve açılmadıysa yeni link iste.
            </Text>
            {input({ value: link, onChangeText: setLink, placeholder: 'Linki buraya yapıştır', accessibilityLabel: 'E-postadaki link', style: { marginTop: spacing.sm } })}
            <Pressable onPress={useLink} disabled={busy || !link.trim()} style={[st.btn, { backgroundColor: colors.primary }, (busy || !link.trim()) && { opacity: 0.4 }]}>
              <Text style={st.btnT}>Linkle devam et</Text>
            </Pressable>
          </View>
        ) : null}

        {error ? <Text style={[st.msg, { color: colors.danger }]}>{error}</Text> : null}
        {info ? <Text style={[st.msg, { color: colors.primary }]}>{info}</Text> : null}

        <Pressable onPress={submit} disabled={busy || !ok} style={[st.btn, { backgroundColor: colors.accent }, (busy || !ok) && { opacity: 0.4 }]}>
          {busy ? <ActivityIndicator color="#fff" /> : <Text style={st.btnT}>{mode === 'in' ? 'Giriş yap' : mode === 'up' ? 'Hesap aç' : sent ? 'Linki yeniden gönder' : 'Link gönder'}</Text>}
        </Pressable>

        {mode === 'forgot' ? (
          <>
            {!sent ? (
              <Pressable onPress={() => setSent(true)} style={{ marginTop: spacing.md }}>
                <Text style={{ color: colors.accent, fontWeight: '700' }}>Link zaten geldi, yapıştıracağım</Text>
              </Pressable>
            ) : null}
            <Pressable onPress={() => go('in')} style={{ marginTop: spacing.md }}>
              <Text style={{ color: colors.accent, fontWeight: '700' }}>‹ Girişe dön</Text>
            </Pressable>
          </>
        ) : null}

        <Text style={[st.note, { color: colors.textFaint }]}>
          Sınıfların ve ödevlerin bu hesaba bağlanır. Öğrenci adları sunucuya gönderilmez; yalnızca okul numaraları gider.
        </Text>

        {/* Hesap açmadan devam: ders programı, plan, evrak, etkinlikler, notlar cihazda çalışır. */}
        <Pressable onPress={() => auth.setGuest(true)} style={{ marginTop: spacing.lg, paddingVertical: spacing.sm }} accessibilityRole="button">
          <Text style={{ color: colors.accent, fontWeight: '800', fontSize: font.body, textAlign: 'center' }}>Hesap açmadan devam et ›</Text>
        </Pressable>
        <Text style={[st.note, { color: colors.textFaint, marginTop: 0 }]}>
          Ders programı, yıllık plan, evraklar, etkinlikler ve notlar bu cihazda çalışır. Öğrencilere sınıf kodu ve ödev göndermek için
          sonra Ayarlar'dan giriş yapabilirsin.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const st = StyleSheet.create({
  wrap: { flexGrow: 1, alignItems: 'center', paddingHorizontal: spacing.lg, maxWidth: 480, width: '100%', alignSelf: 'center' },
  title: { fontSize: font.h2, fontWeight: '900', marginTop: spacing.sm },
  sub: { fontSize: font.body, textAlign: 'center', marginTop: spacing.xs, marginBottom: spacing.lg },
  tabs: { flexDirection: 'row', width: '100%', borderWidth: 1, borderRadius: radius.md, padding: 4, marginBottom: spacing.sm },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: radius.md - 2 },
  label: { alignSelf: 'flex-start', fontSize: font.small, fontWeight: '700', marginTop: spacing.md, marginBottom: 6 },
  input: { width: '100%', borderWidth: 1, borderRadius: radius.md, paddingHorizontal: spacing.md, paddingVertical: 14, fontSize: font.body },
  eye: { position: 'absolute', right: spacing.md, top: 0, bottom: 0, justifyContent: 'center' },
  hint: { alignSelf: 'flex-start', fontSize: font.small, marginTop: 4 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', width: '100%', marginTop: spacing.md },
  check: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  box: { width: 22, height: 22, borderRadius: 6, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  msg: { marginTop: spacing.md, textAlign: 'center' },
  btn: { width: '100%', borderRadius: radius.md, paddingVertical: 15, alignItems: 'center', marginTop: spacing.md },
  btnT: { color: '#fff', fontWeight: '900', fontSize: font.body },
  orRow: { flexDirection: 'row', alignItems: 'center', width: '100%', marginTop: spacing.lg },
  line: { flex: 1, height: StyleSheet.hairlineWidth },
  gBtn: { width: '100%', height: 50, borderRadius: radius.md, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  gLogo: { position: 'absolute', left: 16, top: 0, bottom: 0, justifyContent: 'center' },
  gText: { fontSize: 16, fontWeight: '600', letterSpacing: 0.2 },
  note: { fontSize: font.tiny, textAlign: 'center', marginTop: spacing.xl },
  steps: { width: '100%', borderWidth: 1, borderRadius: radius.md, padding: spacing.md, marginTop: spacing.md },
});
