import 'react-native-gesture-handler';
// Yazı tipi yaması EN ÖNCE: StyleSheet.create çağrılarından önce çalışmalı.
import './src/utils/fontYamasi';
import React, { useEffect, useRef, useState } from 'react';
import { View, ActivityIndicator, StyleSheet, KeyboardAvoidingView, Platform, AppState } from 'react-native';
import { useFonts } from 'expo-font';
import { FONT_YUKLEME } from './src/theme/fontAilesi';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import KlavyeKaydir from './src/components/KlavyeKaydir';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer, DefaultTheme, DarkTheme, createNavigationContainerRef } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { ProgressProvider, useProgress } from './src/context/ProgressContext';
import { ThemeProvider, useTheme, sinifTemali, AnaSayfaTemasi, useEtkinTema } from './src/context/ThemeContext';
import { useAnaSayfaTemasi, SANAT_YOK, VARSAYILAN_ANA_TEMA } from './src/teacher/anaSayfaTemasi';
import { warmUpVoices } from './src/utils/tts';
import { dikeyKilitle } from './src/utils/orientation';

import ErrorBoundary from './src/components/ErrorBoundary';
import TemaZemini from './src/components/TemaZemini';
import HomeScreen from './src/screens/HomeScreen';
import StudyScreen from './src/screens/StudyScreen';
import ResultScreen from './src/screens/ResultScreen';
import ProgressScreen from './src/screens/ProgressScreen';
import LibraryScreen from './src/screens/LibraryScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import ScanScreen from './src/screens/ScanScreen';
import StudentHomeworkScreen from './src/screens/StudentHomeworkScreen';
import HomeworkDoneScreen from './src/screens/HomeworkDoneScreen';
import TeacherHomeScreen from './src/screens/teacher/TeacherHomeScreen';
import TeacherClassScreen from './src/screens/teacher/TeacherClassScreen';
import ClassesScreen from './src/screens/teacher/ClassesScreen';
import HomeworkCreateScreen from './src/screens/teacher/HomeworkCreateScreen';
import HomeworkShareScreen from './src/screens/teacher/HomeworkShareScreen';
import TeacherBackupScreen from './src/screens/teacher/TeacherBackupScreen';
import DocsScreen from './src/screens/teacher/DocsScreen';
import RosterImportScreen from './src/screens/teacher/RosterImportScreen';
import YearPlanScreen from './src/screens/teacher/YearPlanScreen';
import { PlanProvider, usePlans } from './src/teacher/PlanContext';
import TimetableScreen from './src/screens/teacher/TimetableScreen';
import NotesScreen from './src/screens/teacher/NotesScreen';
import { DeskProvider, useDesk } from './src/teacher/DeskContext';
import LearnScreen from './src/screens/LearnScreen';
import RoleSelectScreen from './src/screens/RoleSelectScreen';
import { TeacherProvider, useTeacher } from './src/teacher/TeacherContext';
import { RoleProvider, useRole } from './src/context/RoleContext';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import TeacherSignInScreen from './src/screens/teacher/TeacherSignInScreen';
import ActivitiesScreen from './src/screens/teacher/ActivitiesScreen';
import ActivityPlayScreen from './src/screens/teacher/ActivityPlayScreen';
import VeliHomeScreen from './src/screens/veli/VeliHomeScreen';
import VeliBaglaScreen from './src/screens/veli/VeliBaglaScreen';
import { veliYukle } from './src/veli/veliDepo';

// Geliştirmede girişi atlamak için true yap (sunucu özellikleri — ödev gönderme, eşitleme — o zaman çalışmaz).
// ASLA true commit etme: mağaza sürümünde öğretmen giriş ekranına hiç ulaşamaz. Giriş ekranındaki
// "Hesap açmadan devam et" aynı işi görür.
const SKIP_TEACHER_LOGIN = false;
import NewPasswordScreen from './src/screens/teacher/NewPasswordScreen';
import { ConfirmHost } from './src/teacher/ui';
import BellOverlay from './src/components/BellOverlay';
import StudentJoinScreen from './src/screens/StudentJoinScreen';
import StudentProfileScreen from './src/screens/StudentProfileScreen';
import TeacherProfileScreen from './src/screens/teacher/TeacherProfileScreen';
import ToplulukScreen from './src/screens/teacher/ToplulukScreen';
import BranchSelectScreen from './src/screens/BranchSelectScreen';
import TaskScreen from './src/screens/TaskScreen';
import TaskCreateScreen from './src/screens/teacher/TaskCreateScreen';
import QuizCreateScreen from './src/screens/teacher/QuizCreateScreen';
import QuizScreen from './src/screens/QuizScreen';
import ExamScreen from './src/screens/ExamScreen';
import TopicTreeScreen from './src/screens/teacher/TopicTreeScreen';
import OwnQuestionScreen from './src/screens/teacher/OwnQuestionScreen';
import ExamCreateScreen from './src/screens/teacher/ExamCreateScreen';
import ExamResultsScreen from './src/screens/teacher/ExamResultsScreen';
import ReviewScheduler from './src/teacher/ReviewScheduler';
import { onHomeworkNotification } from './src/utils/push';
import { takvimiYenile } from './src/teacher/takvimYukle';
import TakvimScreen from './src/screens/teacher/TakvimScreen';
import PremiumScreen from './src/screens/teacher/PremiumScreen';
import { usePremium, premiumYukle, premiumRol, premiumHesap, premiumKurumYenile } from './src/premium/premium';
import { magazaKur } from './src/premium/magaza';
import { supabase } from './src/lib/supabase';

// Premium kilidi (src/premium/premium.js): ücretsiz 6 ay dolup abone olunmadıysa ekranın YERİNE Premium ekranı açılır.
// Rota düzeyinde olduğu için her yoldan (kısayol, bildirim, sınıf kartı, profil) gelen giriş kilitlenir.
const premiumli = (Ekran, ozellik) => {
  const Kilitli = (props) => {
    const p = usePremium();
    return p.kilitli ? <PremiumScreen {...props} ozellik={ozellik} /> : <Ekran {...props} />;
  };
  Kilitli.displayName = `Premium(${Ekran.displayName || Ekran.name || 'Ekran'})`;
  return Kilitli;
};

// Sınıf ekranı ve oradan açılan ekranlar sınıf temasında (açık yeşil zemin, yeşil vurgu) — ThemeContext.sinifTemali.
const Sinif = {
  TeacherClass: premiumli(sinifTemali(TeacherClassScreen), 'Sınıf'),
  RosterImport: premiumli(sinifTemali(RosterImportScreen), 'Sınıf'),
  HomeworkCreate: premiumli(sinifTemali(HomeworkCreateScreen), 'Sınıf'),
  TaskCreate: premiumli(sinifTemali(TaskCreateScreen), 'Sınıf'),
  QuizCreate: premiumli(sinifTemali(QuizCreateScreen), 'Sınıf'),
  TopicTree: premiumli(sinifTemali(TopicTreeScreen), 'Sınıf'),
  OwnQuestion: premiumli(sinifTemali(OwnQuestionScreen), 'Sınıf'),
  ExamCreate: premiumli(sinifTemali(ExamCreateScreen), 'Sınıf'),
  ExamResults: premiumli(sinifTemali(ExamResultsScreen), 'Sınıf'),
  HomeworkShare: premiumli(sinifTemali(HomeworkShareScreen), 'Sınıf'),
};

const Premiumlu = {
  Classes: premiumli(ClassesScreen, 'Sınıf'),
  Docs: premiumli(DocsScreen, 'Evraklar'),
  Activities: premiumli(ActivitiesScreen, 'Etkinlikler'),
  ActivityPlay: premiumli(ActivityPlayScreen, 'Etkinlikler'),
};

const Stack = createNativeStackNavigator();
// Öğretmenin seçtiği tema (Ayarlar → Tema; varsayılan Kübist) BÜTÜN öğretmen ekranlarına uygulanır (2026-12-04,
// kullanıcı isteği). Öğrencide uygulama teması (aydınlık / karanlık + renk) aynen kalır.
// Öğrencide yalnız Kübist (VARSAYILAN) ya da düz Mercan / Turkuaz (Ayarlar → Tema; 2026-12-05 kullanıcı isteği).
function OgretmenTemasi({ children }) {
  const { role } = useRole();
  const etkin = useEtkinTema();
  const sanat = useAnaSayfaTemasi();
  const tema = role === 'teacher' ? etkin : sanat !== SANAT_YOK ? VARSAYILAN_ANA_TEMA : null;
  if (!tema) return children;
  return (
    <AnaSayfaTemasi tema={tema} uygulama>
      {children}
    </AnaSayfaTemasi>
  );
}

// Her ekranın arkasında temanın zemini (components/TemaZemini): Ekose gibi `hepsine` temada doku bütün ekranlarda.
// Ana sayfa dokuyu kendi çizer (içerikle kayar), oyun oynatıcı tam ekran WebView — ikisi sarılmaz.
const SARILMAZ = { Home: true, ActivityPlay: true };
const ekranZemini = ({ children, route }) => (SARILMAZ[route.name] ? children : <TemaZemini>{children}</TemaZemini>);

import { kullanimiBildir } from './src/teacher/topluluk';
const navRef = createNavigationContainerRef();

function RootNavigator() {
  const { loaded, refreshHomeworks, state: progress } = useProgress();
  const { loaded: teacherLoaded } = useTeacher();
  const { colors, mode, loaded: themeLoaded } = useTheme();
  const { role, branch, loaded: roleLoaded, rolSecimiGerekli, ogrenciSec } = useRole();
  const { loaded: plansLoaded } = usePlans();
  const { loaded: deskLoaded } = useDesk();
  const auth = useAuth();

  // Öğrenci: ödev bildirimine dokununca ödevleri çek ve o ödevi aç (görev → Task, cümle → ödev listesi).
  const pendingOpen = useRef(null);
  const progressRef = useRef(progress);
  progressRef.current = progress;
  const openHomework = async ({ homeworkId, branch }) => {
    if (!navRef.isReady()) {
      pendingOpen.current = { homeworkId, branch };
      return;
    }
    try {
      await refreshHomeworks();
    } catch (e) {}
    setTimeout(() => {
      const hw = progressRef.current.homeworks[homeworkId];
      if (hw && hw.type === 'task') navRef.navigate('Task', { id: homeworkId });
      else navRef.navigate('StudentHomework', branch ? { branch } : undefined);
    }, 50);
  };
  // Eğitim takvimi yayından güncellenir (yeni yıl derlemesiz gelir; evrak tarihleri, zil tatilleri, takvim ekranı).
  useEffect(() => {
    takvimiYenile();
    premiumYukle();
  }, []);
  // Premium yalnız öğretmende; mağaza (RevenueCat) öğretmen uygulamasında kurulur, abonelik giriş yapılmış hesaba bağlanır.
  const premium = usePremium();
  const userId = auth.user ? auth.user.id : null;
  useEffect(() => {
    premiumRol(role);
  }, [role]);
  useEffect(() => {
    if (!premium.yuklendi || role !== 'teacher') return;
    premiumHesap(auth.user, supabase);
    magazaKur(userId);
    // Kurum lisansı uygulama açıkken eklenebilir / bitebilir: öne gelince yeniden bakılır.
    const abonelik = AppState.addEventListener('change', (d) => {
      if (d === 'active' && userId) premiumKurumYenile(supabase);
    });
    return () => abonelik.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [premium.yuklendi, role, userId]);
  useEffect(() => {
    if (!loaded || role !== 'student') return undefined;
    return onHomeworkNotification(openHomework);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, role]);

  // Öğrenci uygulaması: derse zaten katılmış cihaz (güncellemeyle gelen eski kullanıcı) Öğrenciyim / Veliyim sorusunu görmez.
  const ogrenciAnahtari = progress.student && progress.student.token;
  useEffect(() => {
    if (loaded && roleLoaded && rolSecimiGerekli && role === 'student' && ogrenciAnahtari) ogrenciSec();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, roleLoaded, rolSecimiGerekli, role, ogrenciAnahtari]);

  const navTheme = {
    ...(mode === 'dark' ? DarkTheme : DefaultTheme),
    colors: {
      ...(mode === 'dark' ? DarkTheme : DefaultTheme).colors,
      background: colors.bg,
      card: colors.bg,
      text: colors.text,
      primary: colors.primary,
    },
  };

  if (!loaded || !premium.yuklendi || !themeLoaded || !teacherLoaded || !roleLoaded || !plansLoaded || !deskLoaded || !auth.loaded) {
    return (
      <View style={[styles.loading, { backgroundColor: colors.bg }]}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  // Rol seçimi: geliştirmede üç seçenek; öğrenci uygulamasının ilk açılışında Öğrenciyim / Veliyim (2026-12-07).
  if (!role || (rolSecimiGerekli && role === 'student' && !ogrenciAnahtari)) {
    return (
      <>
        <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
        <RoleSelectScreen />
      </>
    );
  }

  // Veli (2026-12-07): ayrı, küçük yığın — bağlı değilse kod ekranı, bağlıysa veli ana ekranı.
  if (role === 'parent') return <VeliKok navTheme={navTheme} />;

  const isTeacher = role === 'teacher';

  // Öğretmen önce branşını seçer (kalıcı).
  if (isTeacher && !branch) {
    return (
      <>
        <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
        <BranchSelectScreen />
      </>
    );
  }

  // Şifre sıfırlama linkinden gelindiyse önce yeni şifre.
  if (isTeacher && auth.recovery && auth.session) {
    return (
      <>
        <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
        <NewPasswordScreen />
      </>
    );
  }

  // Öğretmen sunucuya bağlıyken önce giriş yapar (sınıflar ve ödevler hesabına bağlanır).
  // Geliştirme sırasında (Expo Go / simülatör) giriş ekranı atlanır; veriler yalnız cihazda kalır.
  // Mağaza sürümünde (__DEV__ false) giriş istenir.
  // "Hesap açmadan devam et" seçildiyse (auth.guest) giriş istenmez; Ayarlar'dan sonra girilebilir.
  if (isTeacher && auth.cloudEnabled && !auth.session && !auth.guest && !SKIP_TEACHER_LOGIN) {
    return (
      <>
        <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
        <TeacherSignInScreen />
      </>
    );
  }

  // key={role}: rol değişince yığın sıfırlanır, yeni modun ana ekranı açılır.
  return (
    <NavigationContainer
      key={role}
      ref={navRef}
      theme={navTheme}
      onStateChange={() => {
        // Topluluk doğrulaması: topluluk DIŞINDA bir ekran açılınca günde bir kez "bugün kullandı" (yalnız tarih).
        const r = navRef.getCurrentRoute();
        if (isTeacher && r && r.name !== 'Topluluk') kullanimiBildir();
      }}
      onReady={() => {
        if (isTeacher) kullanimiBildir();
        if (pendingOpen.current) {
          const p = pendingOpen.current;
          pendingOpen.current = null;
          openHomework(p);
        }
      }}
    >
      <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
      <Stack.Navigator screenLayout={ekranZemini} screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
        <Stack.Screen name="Home" component={isTeacher ? TeacherHomeScreen : HomeScreen} />
        <Stack.Screen name="Learn" component={LearnScreen} />
        <Stack.Screen name="Study" component={StudyScreen} />
        <Stack.Screen name="Result" component={ResultScreen} options={{ gestureEnabled: false }} />
        <Stack.Screen name="Progress">
          {(props) => (
            <ErrorBoundary>
              <ProgressScreen {...props} />
            </ErrorBoundary>
          )}
        </Stack.Screen>
        <Stack.Screen name="Library" component={LibraryScreen} />
        <Stack.Screen name="Settings" component={SettingsScreen} />
        <Stack.Screen name="Scan" component={ScanScreen} />
        <Stack.Screen name="Profile" component={isTeacher ? TeacherProfileScreen : StudentProfileScreen} />
        {isTeacher ? (
          <>
            <Stack.Screen name="TeacherClass" component={Sinif.TeacherClass} />
            <Stack.Screen name="Classes" component={Premiumlu.Classes} />
            <Stack.Screen name="RosterImport" component={Sinif.RosterImport} />
            <Stack.Screen name="YearPlan" component={YearPlanScreen} />
            <Stack.Screen name="Timetable" component={TimetableScreen} />
            <Stack.Screen name="Notes" component={NotesScreen} />
            <Stack.Screen name="HomeworkCreate" component={Sinif.HomeworkCreate} />
            <Stack.Screen name="TaskCreate" component={Sinif.TaskCreate} />
            <Stack.Screen name="QuizCreate" component={Sinif.QuizCreate} />
            <Stack.Screen name="TopicTree" component={Sinif.TopicTree} />
            <Stack.Screen name="OwnQuestion" component={Sinif.OwnQuestion} />
            <Stack.Screen name="ExamCreate" component={Sinif.ExamCreate} />
            <Stack.Screen name="ExamResults" component={Sinif.ExamResults} />
            <Stack.Screen name="HomeworkShare" component={Sinif.HomeworkShare} />
            <Stack.Screen name="TeacherBackup" component={TeacherBackupScreen} />
            <Stack.Screen name="Docs" component={Premiumlu.Docs} />
            <Stack.Screen name="Takvim" component={TakvimScreen} />
            <Stack.Screen name="Topluluk" component={ToplulukScreen} />
            <Stack.Screen name="Activities" component={Premiumlu.Activities} />
            <Stack.Screen name="Premium" component={PremiumScreen} />
            <Stack.Screen name="ActivityPlay" component={Premiumlu.ActivityPlay} options={{ orientation: 'default', gestureEnabled: false }} />
          </>
        ) : (
          <>
            <Stack.Screen name="StudentHomework" component={StudentHomeworkScreen} />
            <Stack.Screen name="StudentJoin" component={StudentJoinScreen} />
            <Stack.Screen name="Task" component={TaskScreen} />
            <Stack.Screen name="Quiz" component={QuizScreen} options={{ gestureEnabled: false }} />
            <Stack.Screen name="Exam" component={ExamScreen} options={{ gestureEnabled: false }} />
            <Stack.Screen name="HomeworkDone" component={HomeworkDoneScreen} options={{ gestureEnabled: false }} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

function VeliKok({ navTheme }) {
  const { colors, mode } = useTheme();
  const [bagli, setBagli] = useState(null);
  useEffect(() => {
    veliYukle().then((v) => setBagli(!!v));
  }, []);
  if (bagli === null) {
    return (
      <View style={[styles.loading, { backgroundColor: colors.bg }]}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }
  return (
    <NavigationContainer key="parent" theme={navTheme}>
      <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
      <Stack.Navigator
        initialRouteName={bagli ? 'Home' : 'VeliBagla'}
        screenLayout={ekranZemini}
        screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}
      >
        <Stack.Screen name="Home" component={VeliHomeScreen} />
        <Stack.Screen name="VeliBagla" component={VeliBaglaScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

export default function App() {
  // Uygulama yazı tipi (Nunito). Yüklenene kadar bekle: sistem fontuyla bir an görünüp değişmesin.
  const [fontlarHazir] = useFonts(FONT_YUKLEME);

  // En kaliteli TTS sesini açılışta önceden seç (ilk okumada gecikme olmasın).
  useEffect(() => {
    warmUpVoices();
  }, []);

  // Web: gövde yazı tipini de Nunito yap (stilsiz metinler serif'e düşmesin).
  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      document.body.style.fontFamily = 'Nunito_400Regular, system-ui, -apple-system, sans-serif';
    }
  }, []);

  // Uygulama normalde DİKEY: yalnız tam ekran ders programı yatay kilidi açar (src/utils/orientation.js).
  useEffect(() => {
    dikeyKilitle();
  }, []);

  if (!fontlarHazir) {
    return <View style={{ flex: 1, backgroundColor: '#F1F5F9' }} />;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ErrorBoundary>
          <ThemeProvider>
            <RoleProvider>
              <AuthProvider>
                <ProgressProvider>
                  <TeacherProvider>
                    <PlanProvider>
                      <DeskProvider>
                          {/* Klavye açılınca tüm ekran (oyunlar dahil) klavyenin üstüne sığsın.
                              Android tam ekran (edge-to-edge) düzende pencere kendiliğinden küçülmüyor; iOS'ta hiç küçülmez. */}
                          <OgretmenTemasi>
                          <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'web' ? undefined : 'padding'}>
                            <KlavyeKaydir><RootNavigator /></KlavyeKaydir>
                          </KeyboardAvoidingView>
                          <ConfirmHost />
                          <BellOverlay />
                          <ReviewScheduler />
                          </OgretmenTemasi>
                      </DeskProvider>
                    </PlanProvider>
                  </TeacherProvider>
                </ProgressProvider>
              </AuthProvider>
            </RoleProvider>
          </ThemeProvider>
        </ErrorBoundary>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
