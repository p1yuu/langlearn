import type { LanguageCode } from './constants';

export interface InterfaceStrings {
  appName: string;
  welcomeTagline: string;
  signIn: string;
  signUp: string;
  forgotPassword: string;
  home: string;
  learn: string;
  tutor: string;
  progress: string;
  profile: string;
  settings: string;
  dailyGoal: string;
  streak: string;
  totalXp: string;
  startLesson: string;
  continueLearning: string;
  placementTest: string;
}

const EN: InterfaceStrings = {
  appName: 'LangLearn',
  welcomeTagline: 'AI-powered language mastery, tailored to your level.',
  signIn: 'Sign In',
  signUp: 'Create Account',
  forgotPassword: 'Forgot Password?',
  home: 'Home',
  learn: 'Learn',
  tutor: 'AI Tutor',
  progress: 'Progress',
  profile: 'Profile',
  settings: 'Settings',
  dailyGoal: 'Daily Goal',
  streak: 'Day Streak',
  totalXp: 'Total XP',
  startLesson: 'Start Lesson',
  continueLearning: 'Continue Learning',
  placementTest: 'Placement Assessment',
};

const TR: InterfaceStrings = {
  appName: 'LangLearn',
  welcomeTagline: 'Seviyenize özel yapay zekâ destekli dil öğrenimi.',
  signIn: 'Giriş Yap',
  signUp: 'Hesap Oluştur',
  forgotPassword: 'Şifremi Unuttum',
  home: 'Ana Sayfa',
  learn: 'Öğren',
  tutor: 'Yapay Zekâ Eğitmen',
  progress: 'İlerleme',
  profile: 'Profil',
  settings: 'Ayarlar',
  dailyGoal: 'Günlük Hedef',
  streak: 'Gün Serisi',
  totalXp: 'Toplam XP',
  startLesson: 'Derse Başla',
  continueLearning: 'Öğrenmeye Devam Et',
  placementTest: 'Seviye Tespit Sınavı',
};

const DE: InterfaceStrings = {
  appName: 'LangLearn',
  welcomeTagline: 'KI-gestütztes Sprachenlernen, abgestimmt auf Ihr Niveau.',
  signIn: 'Anmelden',
  signUp: 'Konto erstellen',
  forgotPassword: 'Passwort vergessen?',
  home: 'Start',
  learn: 'Lernen',
  tutor: 'KI-Tutor',
  progress: 'Fortschritt',
  profile: 'Profil',
  settings: 'Einstellungen',
  dailyGoal: 'Tagesziel',
  streak: 'Tages-Serie',
  totalXp: 'Gesamt-XP',
  startLesson: 'Lektion starten',
  continueLearning: 'Weiterlernen',
  placementTest: 'Einstufungstest',
};

const ES: InterfaceStrings = {
  appName: 'LangLearn',
  welcomeTagline: 'Dominio de idiomas con IA, adaptado a tu nivel.',
  signIn: 'Iniciar sesión',
  signUp: 'Crear cuenta',
  forgotPassword: '¿Olvidaste tu contraseña?',
  home: 'Inicio',
  learn: 'Aprender',
  tutor: 'Tutor IA',
  progress: 'Progreso',
  profile: 'Perfil',
  settings: 'Ajustes',
  dailyGoal: 'Meta diaria',
  streak: 'Racha diaria',
  totalXp: 'XP total',
  startLesson: 'Iniciar lección',
  continueLearning: 'Seguir aprendiendo',
  placementTest: 'Prueba de nivel',
};

const FR: InterfaceStrings = {
  appName: 'LangLearn',
  welcomeTagline: 'Maîtrise des langues par IA, adaptée à votre niveau.',
  signIn: 'Se connecter',
  signUp: 'Créer un compte',
  forgotPassword: 'Mot de passe oublié ?',
  home: 'Accueil',
  learn: 'Apprendre',
  tutor: 'Tuteur IA',
  progress: 'Progrès',
  profile: 'Profil',
  settings: 'Paramètres',
  dailyGoal: 'Objectif quotidien',
  streak: 'Série',
  totalXp: 'XP total',
  startLesson: 'Commencer la leçon',
  continueLearning: 'Continuer',
  placementTest: 'Test de niveau',
};

const AR: InterfaceStrings = {
  appName: 'LangLearn',
  welcomeTagline: 'تعلّم اللغة بالذكاء الاصطناعي وفق مستواك.',
  signIn: 'تسجيل الدخول',
  signUp: 'إنشاء حساب',
  forgotPassword: 'هل نسيت كلمة المرور؟',
  home: 'الرئيسية',
  learn: 'تعلّم',
  tutor: 'المعلّم الذكي',
  progress: 'التقدّم',
  profile: 'الملف الشخصي',
  settings: 'الإعدادات',
  dailyGoal: 'الهدف اليومي',
  streak: 'سلسلة الأيام',
  totalXp: 'إجمالي XP',
  startLesson: 'ابدأ الدرس',
  continueLearning: 'تابع التعلّم',
  placementTest: 'اختبار تحديد المستوى',
};

export const INTERFACE_TRANSLATIONS: Record<LanguageCode, InterfaceStrings> = {
  en: EN,
  tr: TR,
  de: DE,
  es: ES,
  fr: FR,
  ar: AR,
};

export function getInterfaceStrings(locale: string | undefined): InterfaceStrings {
  if (locale && locale in INTERFACE_TRANSLATIONS) {
    return INTERFACE_TRANSLATIONS[locale as LanguageCode];
  }
  return EN;
}
