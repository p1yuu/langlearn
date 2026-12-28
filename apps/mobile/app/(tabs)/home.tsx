import React, { useEffect } from 'react';
import { Image, Pressable, StyleSheet as BaseStyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { type CefrLevel, type LanguageCode } from '@langlearn/shared';
import { Badge, Button, EmptyState, ErrorState, LoadingState, Screen } from '../../src/components/ui';
import { LangoMascot, TreasureChest } from '../../src/components/illustrations';
import { fetchActiveCurriculum, fetchCatalogCurriculum, fetchProfileBundle, fetchRecommendationsAndContext } from '../../src/lib/api';
import { useAppStore } from '../../src/store/appStore';
import { useTheme } from '../../src/theme/ThemeProvider';

const StyleSheet = BaseStyleSheet as typeof BaseStyleSheet & { absoluteFillObject: typeof BaseStyleSheet.absoluteFill };
StyleSheet.absoluteFillObject = BaseStyleSheet.absoluteFill;

type LessonNodeProps = { icon: React.ComponentProps<typeof Ionicons>['name']; title: string; subtitle: string; color: string; locked?: boolean; done?: boolean; active?: boolean; onPress?: () => void };

function LessonNode({ icon, title, subtitle, color, locked, done, active, onPress }: LessonNodeProps) {
  const { colors } = useTheme();
  return (
    <View style={styles.nodeWrap}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${title} — ${locked ? 'locked' : done ? 'completed' : 'start'}`} disabled={locked} onPress={onPress} style={({ pressed }) => [styles.node, { backgroundColor: locked ? '#DDE5E1' : color, borderBottomColor: locked ? '#B9C6C0' : '#247058', borderColor: locked ? '#B9C6C0' : '#FFFFFF', borderWidth: 4, opacity: pressed ? 0.82 : 1 }]}>
        {locked ? <Ionicons name="lock-closed" size={25} color="#7A8B84" /> : done ? <Ionicons name="checkmark" size={32} color="#FFFFFF" /> : <Ionicons name={icon} size={30} color="#FFFFFF" />}
      </Pressable>
      {active || locked ? <View style={[styles.nodeCopy, locked && { opacity: 0.58 }]}><Text style={[styles.nodeTitle, { color: colors.text }]}>{title}</Text><Text style={[styles.nodeSubtitle, { color: colors.textSecondary }]}>{subtitle}</Text></View> : null}
    </View>
  );
}

function WorldMap({ completedCount, next, learningField }: { completedCount: number; next?: () => void; learningField: string }) {
  const { height } = useWindowDimensions();
  const pathHeight = height < 820 ? 260 : height < 880 ? 300 : 380;
  const trail = learningField === 'business'
    ? { first: 'Meet the team', firstSub: 'Workplace greetings', second: 'Pitch ideas', secondSub: 'Practice speaking', third: 'Lead a meeting', thirdSub: 'Listen & respond' }
    : learningField === 'medical'
      ? { first: 'At the clinic', firstSub: 'Welcome a patient', second: 'Ask the right questions', secondSub: 'Practice speaking', third: 'Patient handoff', thirdSub: 'Listen & understand' }
      : learningField === 'software'
        ? { first: 'Ship a feature', firstSub: 'Talk about your work', second: 'Debug together', secondSub: 'Practice speaking', third: 'Code review', thirdSub: 'Listen & respond' }
        : learningField === 'tourism'
          ? { first: 'Welcome guests', firstSub: 'Front desk greetings', second: 'Give directions', secondSub: 'Practice speaking', third: 'City guide', thirdSub: 'Listen & understand' }
          : { first: 'Start here', firstSub: 'Learn greetings', second: 'Say hello', secondSub: 'Practice speaking', third: 'At the café', thirdSub: 'Listen & understand' };
  const lessons = [
    { title: trail.first, subtitle: trail.firstSub, icon: 'play' as const },
    { title: 'Core phrases', subtitle: 'Learn the key words', icon: 'book' as const },
    { title: trail.second, subtitle: trail.secondSub, icon: 'star' as const },
    { title: 'Quick review', subtitle: 'Strengthen your memory', icon: 'refresh' as const },
    { title: trail.third, subtitle: trail.thirdSub, icon: 'headset' as const },
  ];
  const fieldMeta = learningField === 'business'
    ? { label: 'BUSINESS ENGLISH', title: 'Workplace fluency', subtitle: 'Meetings, decisions and everyday communication' }
    : learningField === 'medical'
      ? { label: 'MEDICAL ENGLISH', title: 'Care with confidence', subtitle: 'Patients, handoffs and clinical conversations' }
      : learningField === 'software'
        ? { label: 'SOFTWARE ENGLISH', title: 'Build better conversations', subtitle: 'Stand-ups, reviews and technical clarity' }
        : learningField === 'tourism'
          ? { label: 'TOURISM ENGLISH', title: 'Welcome the world', subtitle: 'Guests, directions and service moments' }
          : { label: 'GENERAL ENGLISH', title: 'Your first steps', subtitle: 'Useful phrases for everyday confidence' };
  const pathScene = <View style={[styles.pathCanvas, { height: pathHeight }]}>
      <Svg width="100%" height="100%" viewBox="0 0 360 390" style={StyleSheet.absoluteFill}>
        <Path d="M180 370 C 75 340, 70 300, 180 270 S 290 210, 180 190 S 70 130, 180 105 S 270 55, 180 24" fill="none" stroke="#D7E8DE" strokeWidth="24" strokeLinecap="round" />
        <Path d="M180 370 C 75 340, 70 300, 180 270 S 290 210, 180 190 S 70 130, 180 105 S 270 55, 180 24" fill="none" stroke="#FFFFFF" strokeWidth="5" strokeDasharray="8 11" strokeLinecap="round" />
      </Svg>
      {lessons.map((lesson, index) => {
        const positions = [{ left: '5%', top: '78%' }, { left: '49%', top: '57%' }, { left: '5%', top: '38%' }, { left: '49%', top: '18%' }, { left: '30%', top: '-2%' }];
        const done = index < completedCount;
        const locked = index > completedCount;
        return <View key={lesson.title} style={[styles.mapNode, positions[index]]}><LessonNode icon={lesson.icon} title={lesson.title} subtitle={lesson.subtitle} color={index === completedCount ? '#58BCE7' : index % 2 ? '#F6C74D' : '#4FBA7F'} locked={locked} done={done} active={index === completedCount} onPress={index === completedCount ? next : undefined} /></View>;
      })}
      <View style={[styles.chestNode, styles.mapChest, { left: '34%', top: '67%' }]}><TreasureChest open={completedCount >= lessons.length} size={58} /><Text style={styles.chestLabel}>Chest</Text></View>
    </View>;
  const sceneCopy = <View style={{ flex: 1, justifyContent: 'flex-end', padding: 18, backgroundColor: 'rgba(10, 45, 43, 0.56)' }}><Text style={styles.unitIllustrationKicker}>UNIT 1 · {fieldMeta.label}</Text><Text style={styles.unitIllustrationTitle}>{fieldMeta.title}</Text><Text style={styles.unitIllustrationSub}>{fieldMeta.subtitle}</Text><View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 10 }}><Ionicons name="book-outline" size={16} color="#FFFFFF" /><Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '800' }}>5 levels · guided practice</Text></View></View>;
  return <View style={styles.worldMap}>
    {learningField === 'business' ? <View style={styles.unitIllustration}><Image source={require('../../assets/world-business-premium.png')} resizeMode="cover" style={[StyleSheet.absoluteFillObject, { borderRadius: 22 }]} />{sceneCopy}</View> : <View style={[styles.unitIllustration, { backgroundColor: learningField === 'medical' ? '#286B72' : learningField === 'software' ? '#304D7B' : learningField === 'tourism' ? '#A86D38' : '#3D8D74' }]}>{sceneCopy}</View>}
    {pathScene}
  </View>;
}

function DesktopNav() {
  const router = useRouter();
  const items = [
    { label: 'Home', icon: 'home' as const, route: '/(tabs)/home' },
    { label: 'Learning path', icon: 'map' as const, route: '/(tabs)/learn' },
    { label: 'Word garden', icon: 'book' as const, route: '/practice/vocabulary' },
    { label: 'AI tutor', icon: 'chatbubble-ellipses' as const, route: '/(tabs)/tutor' },
    { label: 'Progress', icon: 'stats-chart' as const, route: '/(tabs)/progress' },
  ];
  return <View style={styles.desktopNav}>
    <Text style={styles.desktopLogo}>langlearn.</Text>
    <Text style={styles.navEyebrow}>YOUR LEARNING WORLD</Text>
    {items.map((item, index) => <Pressable key={item.label} accessibilityRole="button" accessibilityLabel={`Open ${item.label}`} onPress={() => router.push(item.route as any)} style={({ pressed }) => [styles.navItem, index === 0 && styles.navItemActive, { opacity: pressed ? 0.78 : 1 }]}><Ionicons name={item.icon} size={20} color={index === 0 ? '#FFFFFF' : '#98B5A9'} /><Text style={[styles.navText, index === 0 && styles.navTextActive]}>{item.label}</Text></Pressable>)}
    <View style={styles.navBottom}><LangoMascot mood="encourage" size={92} /><Text style={styles.navTip}>Small steps make big stories.</Text></View>
  </View>;
}

function DesktopRail({ progressPct, streak, learningField, completedCount, totalLessons }: { progressPct: number; streak: number; learningField: string; completedCount: number; totalLessons: number }) {
  return <View style={styles.desktopRail}>
    <View style={styles.railKicker}><Text style={styles.railEyebrow}>TODAY&apos;S QUESTS</Text><Text style={styles.railIcon}>✦</Text></View>
    <View style={styles.quest}><View style={styles.questIcon}><Ionicons name="book" size={18} color="#287A61" /></View><View style={{ flex: 1 }}><Text style={styles.questTitle}>Complete a lesson</Text><Text style={styles.questSub}>{completedCount} / {Math.max(1, totalLessons)} finished</Text><View style={styles.questTrack}><View style={[styles.questFill, { width: `${Math.max(5, progressPct)}%` }]} /></View></View></View>
    <View style={styles.quest}><View style={[styles.questIcon, { backgroundColor: '#FFF1CE' }]}><Ionicons name="flame" size={18} color="#D98B1D" /></View><View style={{ flex: 1 }}><Text style={styles.questTitle}>Keep your streak</Text><Text style={styles.questSub}>{streak} day streak</Text><View style={styles.questTrack}><View style={[styles.questFill, { width: streak ? '70%' : '8%', backgroundColor: '#F1B83A' }]} /></View></View></View>
    <View style={styles.statCard}><Text style={styles.railEyebrow}>THIS WORLD</Text><Text style={styles.statBig}>{progressPct}%</Text><Text style={styles.questSub}>{learningField === 'general' ? 'General English' : `${learningField} English`} progress</Text><View style={styles.questTrack}><View style={[styles.questFill, { width: `${Math.max(5, progressPct)}%` }]} /></View></View>
    <View style={styles.railMascot}><LangoMascot mood="talk" size={112} /><Text style={styles.railMessage}>“You’re closer than you think. Let’s take the next step.”</Text></View>
  </View>;
}

export default function HomeScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const { activeLanguageCode, setActiveLanguageCode, setInterfaceLocale, setDailyGoalMinutes, setEstimatedLevel, learningField, setLearningField } = useAppStore();
  const profileQuery = useQuery({ queryKey: ['profile_bundle'], queryFn: fetchProfileBundle });
  const curriculumQuery = useQuery({ queryKey: ['curriculum', activeLanguageCode], queryFn: () => fetchActiveCurriculum(activeLanguageCode) });
  const catalogQuery = useQuery({ queryKey: ['catalog_curriculum', activeLanguageCode, learningField], queryFn: () => fetchCatalogCurriculum(activeLanguageCode, learningField) });
  const recsQuery = useQuery({ queryKey: ['recommendations', activeLanguageCode], queryFn: () => fetchRecommendationsAndContext(activeLanguageCode) });

  useEffect(() => {
    const bundle = profileQuery.data;
    if (!bundle) return;
    if (bundle.profile?.interface_language_code) setInterfaceLocale(bundle.profile.interface_language_code as LanguageCode);
    if (bundle.profile?.daily_goal_minutes) setDailyGoalMinutes(Number(bundle.profile.daily_goal_minutes));
    const lang = bundle.activeLanguageProfile?.languages as { code?: string } | null | undefined;
    if (lang?.code) setActiveLanguageCode(lang.code as LanguageCode);
    if (bundle.activeLanguageProfile?.current_level_code) setEstimatedLevel(bundle.activeLanguageProfile.current_level_code as CefrLevel);
    if (bundle.activeLanguageProfile?.learning_field_code) setLearningField(bundle.activeLanguageProfile.learning_field_code as any);
  }, [profileQuery.data, setActiveLanguageCode, setDailyGoalMinutes, setEstimatedLevel, setInterfaceLocale, setLearningField]);

  if (profileQuery.isLoading || curriculumQuery.isLoading) return <Screen><LoadingState message="Lango is preparing your world…" /></Screen>;
  if (profileQuery.error) return <Screen><ErrorState message={(profileQuery.error as Error).message} onRetry={profileQuery.refetch} /></Screen>;

  const profile = profileQuery.data?.profile;
  const streak = profileQuery.data?.streak;
  const langProfile = profileQuery.data?.activeLanguageProfile;
  const curriculum = curriculumQuery.data;
  const currentLevel = String(langProfile?.current_level_code ?? 'A1');
  const activeLessons = (curriculum?.modules ?? []).flatMap((m: Record<string, unknown>) => Array.isArray(m.lessons) ? (m.lessons as Record<string, unknown>[]) : []);
  const catalogLessons = (catalogQuery.data ?? []).flatMap((u: Record<string, unknown>) => Array.isArray(u.lessons) ? (u.lessons as Record<string, unknown>[]) : []);
  const activeFieldMatches = activeLessons.length > 0 && activeLessons.every((lesson) => String(lesson.learning_field_code ?? learningField) === learningField);
  const allLessons = activeFieldMatches ? activeLessons : catalogLessons;
  const isLessonComplete = (lesson: Record<string, unknown>) => { const p = Array.isArray(lesson.user_lesson_progress) ? lesson.user_lesson_progress[0] as Record<string, unknown> | undefined : undefined; return lesson.completed === true || p?.status === 'completed'; };
  const nextLesson = allLessons.find((l) => !isLessonComplete(l) && l.unlocked !== false) ?? allLessons.find((l) => !isLessonComplete(l)) ?? allLessons[0];
  const completedCount = allLessons.filter(isLessonComplete).length;
  const progressPct = allLessons.length ? Math.round((completedCount / allLessons.length) * 100) : 0;
  const next = nextLesson ? () => router.push(`/lesson/${String(nextLesson.id)}`) : () => router.push('/onboarding/conversation');
  const nextLessonTitle = String(nextLesson?.title ?? 'Your next lesson');
  const nextLessonObjective = String(nextLesson?.objective ?? 'Build one useful skill in context');
  const nextLessonMinutes = String(nextLesson?.estimated_minutes ?? 5);
  const isDesktop = width >= 900;

  return (
    <Screen style={{ ...styles.screen, ...(isDesktop ? styles.desktopScreen : {}) }}>
      {isDesktop ? <View style={styles.desktopShell}>
        <DesktopNav />
        <View style={styles.desktopCenter}>
          <View style={styles.desktopTop}><View><Text style={styles.desktopOverline}>{learningField === 'general' ? 'GENERAL ENGLISH' : `${String(learningField).toUpperCase()} ENGLISH`} · {currentLevel}</Text><Text style={[styles.desktopTitle, { color: colors.text }]}>Your learning world</Text></View><View style={styles.topStats}><View style={styles.desktopStat}><Ionicons name="flame" size={18} color="#F59E0B" /><Text style={styles.desktopStatText}>{Number(streak?.current_streak ?? 0)}</Text></View><View style={styles.desktopStat}><Ionicons name="heart" size={18} color="#F0657A" /><Text style={styles.desktopStatText}>{Number(streak?.energy_points ?? 5)}</Text></View></View></View>
          <View style={[styles.desktopHero, { backgroundColor: colors.primary }]}><View style={styles.bannerCopy}><Text style={styles.bannerKicker}>UNIT 1 · {currentLevel}</Text><Text style={styles.bannerTitle}>First steps</Text><Text style={styles.bannerSubtitle}>A new word. A new place. One small win.</Text></View><LangoMascot mood="wave" size={150} /></View>
          <View style={styles.worldHeader}><View><Text style={[styles.worldTitle, { color: colors.text }]}>THE {learningField === 'general' ? 'MEADOW' : String(learningField).toUpperCase()} TRAIL</Text><Text style={{ color: colors.textSecondary }}>Follow the path to unlock your next chapter.</Text></View><Badge label={`${progressPct}%`} tone="success" /></View>
          <View style={[styles.world, styles.desktopWorld, { backgroundColor: colors.surface, borderColor: colors.border }]}><WorldMap completedCount={completedCount} next={next} learningField={learningField} /></View>
          <View style={styles.ctaRow}><View style={{ flex: 1 }}><Text style={[styles.ctaTitle, { color: colors.text }]}>Your next chapter is ready</Text><Text style={{ color: colors.textSecondary, fontSize: 13 }}>A focused 5-minute lesson awaits.</Text></View><Button title="CONTINUE →" onPress={next ?? (() => router.push('/onboarding/language'))} /></View>
        </View>
        <DesktopRail progressPct={progressPct} streak={Number(streak?.current_streak ?? 0)} learningField={learningField} completedCount={completedCount} totalLessons={allLessons.length} />
      </View> : <>
        <View style={styles.brandRow}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4 }}><View style={{ width: 34, height: 26, borderRadius: 8, backgroundColor: '#E7F0EA', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: colors.primary, fontSize: 10, fontWeight: '900' }}>EN</Text></View><Text style={{ color: colors.text, fontSize: 16, fontWeight: '900' }}>English</Text><Ionicons name="chevron-down" size={15} color="#607269" /></View><View style={styles.topStats}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}><Ionicons name="flame" size={18} color="#F59E0B" /><Text style={{ fontSize: 15, fontWeight: '800', color: '#607269' }}>{Number(streak?.current_streak ?? 0)}</Text></View><View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}><Ionicons name="diamond" size={18} color="#2A9BC7" /><Text style={{ fontSize: 15, fontWeight: '800', color: '#607269' }}>340</Text></View><View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}><Ionicons name="heart" size={18} color="#F0657A" /><Text style={{ fontSize: 15, fontWeight: '800', color: '#607269' }}>{Number(streak?.energy_points ?? 5)}</Text></View></View></View>
        <View style={styles.worldHeader}><Text style={[styles.worldTitle, { color: colors.text }]}>UNIT 1 · {learningField === 'general' ? 'HELLO WORLD' : String(learningField).toUpperCase()}</Text><Badge label={`${progressPct}%`} tone="success" /></View>
        <View style={[styles.world, { backgroundColor: colors.surface, borderColor: colors.border }]}><WorldMap completedCount={completedCount} next={next} learningField={learningField} /></View>
        <Pressable accessibilityRole="button" accessibilityLabel={`Continue ${nextLessonTitle}`} onPress={next} style={({ pressed }) => [styles.mobileContinue, { backgroundColor: colors.primary, opacity: pressed ? 0.9 : 1 }]}><View style={styles.mobileContinueCopy}><Text style={styles.mobileContinueKicker}>CONTINUE LEARNING · {nextLessonMinutes} MIN</Text><Text style={styles.mobileContinueTitle}>{nextLessonTitle}</Text><Text style={styles.mobileContinueSubtitle}>{nextLessonObjective}</Text><View style={styles.mobileContinueAction}><Text style={styles.mobileContinueActionText}>Start lesson</Text><Ionicons name="arrow-forward" size={16} color="#FFFFFF" /></View></View><LangoMascot mood="encourage" size={84} /></Pressable>
        <View style={styles.quickRow}><QuickAction icon="book" label="Words" onPress={() => router.push('/practice/vocabulary')} /><QuickAction icon="mic" label="Speak" onPress={() => router.push('/practice/speaking')} /><QuickAction icon="chatbubble-ellipses" label="Tutor" onPress={() => router.push('/(tabs)/tutor')} /></View>
        {recsQuery.data?.recommendations?.[0] ? <Text style={[styles.recommendation, { color: colors.textMuted }]}>Suggested for you: {String(recsQuery.data.recommendations[0].title)}</Text> : null}
        {!profile?.onboarding_completed ? <EmptyState title="Set up your learning world" description="Tell Lango what you want to achieve and get a path built around you." actionTitle="Start setup" onAction={() => router.push('/onboarding/conversation')} /> : null}
      </>}
    </Screen>
  );
}

function QuickAction({ icon, label, onPress }: { icon: React.ComponentProps<typeof Ionicons>['name']; label: string; onPress: () => void }) { const { colors } = useTheme(); return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [styles.quickAction, { backgroundColor: colors.surface, borderColor: colors.border, opacity: pressed ? 0.75 : 1 }]}><Ionicons name={icon} size={27} color={colors.primary} /><Text style={[styles.quickLabel, { color: colors.text }]}>{label}</Text></Pressable>; }

const styles = StyleSheet.create({
  mobileContinue: { minHeight: 156, borderRadius: 24, paddingLeft: 18, paddingRight: 8, paddingVertical: 16, flexDirection: 'row', alignItems: 'center', overflow: 'hidden' }, mobileContinueCopy: { flex: 1, gap: 4 }, mobileContinueKicker: { color: 'rgba(255,255,255,0.72)', fontSize: 10, fontWeight: '900', letterSpacing: 0.8 }, mobileContinueTitle: { color: '#FFFFFF', fontSize: 22, fontWeight: '900', letterSpacing: -0.4 }, mobileContinueSubtitle: { color: 'rgba(255,255,255,0.84)', fontSize: 13, lineHeight: 18, fontWeight: '600' }, mobileContinueAction: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 7 }, mobileContinueActionText: { color: '#FFFFFF', fontSize: 13, fontWeight: '900' },
  screen: { paddingTop: 10, gap: 16 }, desktopScreen: { maxWidth: 1500, padding: 26, paddingBottom: 40 }, brandRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, brand: { fontSize: 30, fontWeight: '900', letterSpacing: -1.2 }, topStats: { flexDirection: 'row', gap: 14 }, topStat: { fontSize: 15, fontWeight: '800', color: '#607269' }, lessonBanner: { minHeight: 164, borderRadius: 24, paddingLeft: 20, paddingRight: 8, flexDirection: 'row', alignItems: 'center', overflow: 'hidden' }, bannerCopy: { flex: 1, gap: 4 }, bannerKicker: { color: 'rgba(255,255,255,0.72)', fontSize: 12, fontWeight: '900' }, bannerTitle: { color: '#FFFFFF', fontSize: 31, fontWeight: '900', letterSpacing: -1 }, bannerSubtitle: { color: '#FFFFFF', fontSize: 15, fontWeight: '600' }, bannerTrack: { height: 9, width: '88%', backgroundColor: 'rgba(0,0,0,0.18)', borderRadius: 99, marginTop: 10, overflow: 'hidden' }, bannerFill: { height: '100%', backgroundColor: '#F7C948', borderRadius: 99 }, worldHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, worldTitle: { fontSize: 17, fontWeight: '900' }, world: { borderRadius: 26, borderWidth: 1, overflow: 'hidden', paddingBottom: 14 }, worldMap: { paddingHorizontal: 18, marginTop: -34, gap: 8 }, unitIllustration: { height: 150, borderRadius: 22, overflow: 'hidden', position: 'relative' }, unitIllustrationImage: { flex: 1 }, unitIllustrationImageStyle: { resizeMode: 'cover' }, unitIllustrationOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(18,63,56,0.58)', padding: 18, justifyContent: 'flex-end' }, unitIllustrationKicker: { color: '#D8F0DE', fontSize: 11, fontWeight: '900', letterSpacing: 1 }, unitIllustrationTitle: { color: '#FFFFFF', fontSize: 24, fontWeight: '900' }, unitIllustrationSub: { color: '#E8F5EB', fontSize: 12, fontWeight: '700', marginTop: 3 }, pathCanvas: { height: 410, position: 'relative', marginHorizontal: 0 }, mapNode: { position: 'absolute', width: 190 }, nodeWrap: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 72 }, node: { width: 62, height: 62, borderRadius: 31, borderBottomWidth: 5, alignItems: 'center', justifyContent: 'center' }, nodeIcon: { color: '#FFFFFF', fontSize: 27, fontWeight: '900' }, nodeCopy: { gap: 2, backgroundColor: '#FFFFFF', paddingHorizontal: 8, paddingVertical: 5, borderRadius: 10, maxWidth: 122 }, nodeTitle: { fontSize: 14, fontWeight: '900' }, nodeSubtitle: { fontSize: 11 }, chestNode: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 7, minHeight: 58 }, mapChest: { position: 'absolute', width: 130 }, chestLabel: { fontSize: 12, fontWeight: '800', backgroundColor: '#FFFFFF', paddingHorizontal: 7, paddingVertical: 4, borderRadius: 8 }, ctaRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 4 }, ctaTitle: { fontSize: 16, fontWeight: '900' }, quickRow: { flexDirection: 'row', gap: 10 }, quickAction: { flex: 1, borderRadius: 18, borderWidth: 1, minHeight: 78, alignItems: 'center', justifyContent: 'center', gap: 4 }, quickIcon: { fontSize: 25 }, quickLabel: { fontSize: 12, fontWeight: '900' }, recommendation: { textAlign: 'center', fontSize: 12 },
  desktopShell: { flexDirection: 'row', gap: 22, alignItems: 'stretch' }, desktopNav: { width: 210, backgroundColor: '#123F38', borderRadius: 26, padding: 20, minHeight: 760 }, desktopLogo: { color: '#FFFFFF', fontSize: 28, fontWeight: '900', letterSpacing: -1.2, marginBottom: 42 }, navEyebrow: { color: '#79A99A', fontSize: 10, fontWeight: '900', letterSpacing: 1, marginBottom: 12 }, navItem: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 13, paddingHorizontal: 12, borderRadius: 14, marginBottom: 6 }, navItemActive: { backgroundColor: '#2D846D' }, navText: { color: '#AFC7BD', fontWeight: '700', fontSize: 13 }, navTextActive: { color: '#FFFFFF' }, navBottom: { marginTop: 'auto', alignItems: 'center', gap: 8 }, navTip: { color: '#D4E9E0', textAlign: 'center', fontSize: 12, lineHeight: 17 }, desktopCenter: { flex: 1, minWidth: 0, gap: 18 }, desktopTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, desktopOverline: { color: '#438E76', fontSize: 11, fontWeight: '900', letterSpacing: 1 }, desktopTitle: { fontSize: 30, fontWeight: '900', letterSpacing: -0.8 }, desktopStat: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#FFFFFF', paddingHorizontal: 12, paddingVertical: 9, borderRadius: 14 }, desktopStatText: { fontWeight: '900', color: '#536A61' }, desktopHero: { minHeight: 150, borderRadius: 24, paddingHorizontal: 24, flexDirection: 'row', alignItems: 'center', overflow: 'hidden' }, desktopWorld: { minHeight: 530 }, desktopRail: { width: 255, backgroundColor: '#FFFFFF', borderRadius: 26, padding: 18, gap: 18 }, railKicker: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, railEyebrow: { color: '#688378', fontSize: 10, fontWeight: '900', letterSpacing: 1 }, railIcon: { color: '#F1B83A', fontSize: 20 }, quest: { flexDirection: 'row', alignItems: 'center', gap: 10 }, questIcon: { width: 34, height: 34, borderRadius: 12, backgroundColor: '#DDF3E8', alignItems: 'center', justifyContent: 'center' }, questTitle: { color: '#183C35', fontWeight: '800', fontSize: 12 }, questSub: { color: '#789087', fontSize: 11, marginTop: 2 }, questTrack: { height: 6, borderRadius: 99, backgroundColor: '#E8EFEA', overflow: 'hidden', marginTop: 8 }, questFill: { height: '100%', borderRadius: 99, backgroundColor: '#3EAA80' }, statCard: { backgroundColor: '#F4F8F2', borderRadius: 18, padding: 14 }, statBig: { color: '#1B6D58', fontSize: 36, fontWeight: '900', marginTop: 8 }, railMascot: { marginTop: 'auto', backgroundColor: '#EAF7EE', borderRadius: 18, padding: 10, alignItems: 'center' }, railMessage: { color: '#3D675A', fontSize: 12, lineHeight: 17, textAlign: 'center' },
});
