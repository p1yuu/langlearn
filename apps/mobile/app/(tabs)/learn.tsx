import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CEFR_LEVELS } from '@langlearn/shared';
import { Badge, Button, ErrorState, LoadingState, Screen } from '../../src/components/ui';
import { LearningEnvironmentArt, TreasureChest } from '../../src/components/illustrations';
import { fetchActiveCurriculum, fetchCatalogCurriculum, fetchProfileBundle, generatePersonalizedCurriculum, saveLearningField } from '../../src/lib/api';
import { useAppStore, type LearningField } from '../../src/store/appStore';
import { useTheme } from '../../src/theme/ThemeProvider';

const FIELDS: { code: LearningField; label: string; focus: string; environment: string }[] = [
  { code: 'general', label: 'General', focus: 'Everyday life', environment: 'Parks · cafés · city' },
  { code: 'business', label: 'Business', focus: 'Meetings', environment: 'Offices · boardrooms' },
  { code: 'medical', label: 'Medical', focus: 'Patient care', environment: 'Clinics · hospitals' },
  { code: 'software', label: 'Software', focus: 'Technology', environment: 'Teams · products' },
  { code: 'cybersecurity', label: 'Security', focus: 'Incidents', environment: 'SOC · risk' },
  { code: 'tourism', label: 'Travel', focus: 'Guest care', environment: 'Hotels · airports' },
];

export default function LearnPlanScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { colors } = useTheme();
  const { activeLanguageCode, selectedGoalSlug, dailyGoalMinutes, estimatedLevel, learningField, setLearningField } = useAppStore();
  const [tab, setTab] = useState<'world' | 'plan'>('world');
  const [cefrFilter, setCefrFilter] = useState('ALL');
  const [saving, setSaving] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const profileQuery = useQuery({ queryKey: ['profile_bundle'], queryFn: fetchProfileBundle });
  const curriculumQuery = useQuery({ queryKey: ['curriculum', activeLanguageCode], queryFn: () => fetchActiveCurriculum(activeLanguageCode) });
  const catalogQuery = useQuery({ queryKey: ['catalog_curriculum', activeLanguageCode, learningField], queryFn: () => fetchCatalogCurriculum(activeLanguageCode, learningField) });
  useEffect(() => { const persisted = profileQuery.data?.activeLanguageProfile?.learning_field_code; if (persisted) setLearningField(persisted as LearningField); }, [profileQuery.data, setLearningField]);
  if (curriculumQuery.isLoading || catalogQuery.isLoading) return <Screen><LoadingState message="Lango is drawing your world…" /></Screen>;
  if (curriculumQuery.error) return <Screen><ErrorState message={(curriculumQuery.error as Error).message} onRetry={curriculumQuery.refetch} /></Screen>;
  if (catalogQuery.error) return <Screen><ErrorState message={(catalogQuery.error as Error).message} onRetry={catalogQuery.refetch} /></Screen>;

  const selected = FIELDS.find((field) => field.code === learningField) ?? FIELDS[0];
  const units = (catalogQuery.data ?? []).filter((unit: Record<string, unknown>) => cefrFilter === 'ALL' || unit.level_code === cefrFilter) as Record<string, unknown>[];
  const catalogLessons = units.flatMap((unit) => (Array.isArray(unit.lessons) ? (unit.lessons as Record<string, unknown>[]).slice(0, 2) : []));
  const activeLessons = (curriculumQuery.data?.modules ?? []).flatMap((module: Record<string, unknown>) => Array.isArray(module.lessons) ? (module.lessons as Record<string, unknown>[]) : []);
  const activeFieldMatches = activeLessons.length > 0 && activeLessons.every((lesson) => String(lesson.learning_field_code ?? learningField) === learningField);
  const useActivePlan = activeLessons.length > 0 && activeFieldMatches;
  const sourceLessons: Record<string, unknown>[] = useActivePlan ? activeLessons : catalogLessons;
  const normalizedLessons: Record<string, unknown>[] = sourceLessons.map((lesson, index, all): Record<string, unknown> => {
    const progress = Array.isArray(lesson.user_lesson_progress) ? lesson.user_lesson_progress[0] as Record<string, unknown> | undefined : undefined;
    const minPass = Number(lesson.min_pass_score ?? 70);
    const score = Number(progress?.score ?? lesson.score ?? 0);
    const passed = lesson.passed === true || lesson.completed === true || progress?.status === 'completed' && score >= minPass;
    const previous = all[index - 1];
    const previousProgress = Array.isArray(previous?.user_lesson_progress) ? previous.user_lesson_progress[0] as Record<string, unknown> | undefined : undefined;
    const previousPassed = index === 0 || previous?.passed === true || previous?.completed === true || previousProgress?.status === 'completed';
    return { ...lesson, passed, completed: passed, unlocked: useActivePlan ? previousPassed : Boolean(lesson.unlocked) };
  });
  const lessons = normalizedLessons.filter((lesson) => cefrFilter === 'ALL' || String(lesson.level_code ?? '') === cefrFilter);
  const saveField = async (field: LearningField) => { setLearningField(field); setSaving(true); setErrorText(null); try { await saveLearningField(field); await Promise.all([queryClient.invalidateQueries({ queryKey: ['catalog_curriculum'] }), queryClient.invalidateQueries({ queryKey: ['profile_bundle'] })]); } catch (e) { setErrorText((e as Error).message); } finally { setSaving(false); } };
  const generatePlan = async () => { setSaving(true); setErrorText(null); try { await generatePersonalizedCurriculum({ languageCode: activeLanguageCode, goalSlug: selectedGoalSlug, currentLevel: estimatedLevel, dailyMinutes: dailyGoalMinutes, learningField }); await queryClient.invalidateQueries({ queryKey: ['curriculum'] }); setTab('plan'); } catch (e) { setErrorText((e as Error).message); } finally { setSaving(false); } };
  const plannedLessons = (curriculumQuery.data?.modules ?? []).flatMap((module: Record<string, unknown>) => Array.isArray(module.lessons) ? (module.lessons as Record<string, unknown>[]) : []);

  return (
    <Screen style={styles.screen}>
      <View style={styles.heading}><View style={{ flex: 1, gap: 3 }}><Text style={[styles.kicker, { color: colors.primary }]}>YOUR LEARNING PATH</Text><Text style={[styles.title, { color: colors.text }]}>Choose your learning track</Text><Text style={[styles.subtitle, { color: colors.textSecondary }]}>Build confidence around the English you need now.</Text></View><Badge label={saving ? 'Saving…' : 'Live path'} tone="success" /></View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.fieldRow}>{FIELDS.map((field) => { const active = field.code === learningField; return <Pressable key={field.code} accessibilityRole="button" accessibilityLabel={`Switch to ${field.label}`} accessibilityState={{ selected: active }} onPress={() => void saveField(field.code)} style={[styles.fieldPill, { backgroundColor: active ? colors.primary : colors.surface, borderColor: active ? colors.primary : colors.border }]}><Text style={{ color: active ? colors.primaryText : colors.text, fontWeight: '900', fontSize: 13 }}>{field.label}</Text></Pressable>; })}</ScrollView>
      <View style={[styles.environment, { backgroundColor: colors.primary }]}><View style={{ flex: 1, gap: 5 }}><Text style={styles.envKicker}>{selected.label.toUpperCase()} ENGLISH</Text><Text style={styles.envTitle}>{selected.focus}</Text><Text style={styles.envDetail}>{selected.environment}</Text></View><View style={styles.envBadge}><Text style={styles.envBadgeText}>WORLD</Text></View></View>
      <View style={styles.tabRow}><Pressable accessibilityRole="tab" accessibilityState={{ selected: tab === 'world' }} onPress={() => setTab('world')} style={[styles.tab, { backgroundColor: tab === 'world' ? colors.primary : colors.surface, borderColor: colors.border }]}><Text style={{ color: tab === 'world' ? colors.primaryText : colors.text, fontWeight: '900' }}>World map</Text></Pressable><Pressable accessibilityRole="tab" accessibilityState={{ selected: tab === 'plan' }} onPress={() => setTab('plan')} style={[styles.tab, { backgroundColor: tab === 'plan' ? colors.primary : colors.surface, borderColor: colors.border }]}><Text style={{ color: tab === 'plan' ? colors.primaryText : colors.text, fontWeight: '900' }}>My plan</Text></Pressable></View>
      {tab === 'world' ? <><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>{['ALL', ...CEFR_LEVELS].map((level) => <Pressable key={level} onPress={() => setCefrFilter(level)} style={[styles.filter, { backgroundColor: cefrFilter === level ? colors.primarySoft : colors.surface, borderColor: cefrFilter === level ? colors.primary : colors.border }]}><Text style={{ color: cefrFilter === level ? colors.primary : colors.text, fontWeight: '800', fontSize: 12 }}>{level}</Text></Pressable>)}</ScrollView><View style={[styles.map, { backgroundColor: colors.surface, borderColor: colors.border }]}><LearningEnvironmentArt environment={selected.code} /><View style={styles.mapNodes}>{lessons.length ? lessons.map((lesson, index) => <WorldLesson key={String(lesson.id)} index={index} lesson={lesson} onPress={() => router.push(`/lesson/${String(lesson.id)}`)} />) : <Text style={{ color: colors.textSecondary }}>Your next region is being prepared.</Text>}<View style={styles.reward}><TreasureChest size={58} /><Text style={[styles.rewardText, { color: colors.text }]}>Checkpoint reward{`\n`}Keep exploring to unlock it.</Text></View></View></View></> : <PlanView lessons={plannedLessons} colors={colors} onGenerate={generatePlan} saving={saving} />}
      {errorText ? <Text style={{ color: colors.danger }}>{errorText}</Text> : null}
    </Screen>
  );
}

function WorldLesson({ index, lesson, onPress }: { index: number; lesson: Record<string, unknown>; onPress: () => void }) { const { colors } = useTheme(); const unlocked = Boolean(lesson.unlocked); const passed = Boolean(lesson.passed); const stateLabel = passed ? 'completed' : unlocked ? 'open' : 'locked'; return <Pressable accessibilityRole="button" accessibilityLabel={`${String(lesson.title)} — ${stateLabel}`} disabled={lockedForLesson(unlocked)} onPress={onPress} style={[styles.worldLesson, { opacity: unlocked ? 1 : 0.5 }]}><View style={[styles.worldNode, { backgroundColor: passed ? '#F7C948' : unlocked ? colors.primary : '#DDE5E1', borderBottomColor: passed ? '#B8841D' : unlocked ? '#247058' : '#B9C6C0' }]}>{passed ? <Ionicons name="checkmark" size={25} color="#FFFFFF" /> : unlocked ? <Text style={styles.worldNodeText}>{String(index + 1)}</Text> : <Ionicons name="lock-closed" size={19} color="#7A8B84" />}</View><View style={styles.lessonCopy}><Text style={[styles.lessonTitle, { color: colors.text }]}>{String(lesson.title)}</Text><Text style={{ color: colors.textSecondary, fontSize: 12 }}>{String(lesson.objective ?? 'Practice this skill')} · {String(lesson.estimated_minutes ?? 8)} min</Text></View></Pressable>; }

function lockedForLesson(unlocked: boolean) { return !unlocked; }

function PlanView({ lessons, colors, onGenerate, saving }: { lessons: Record<string, unknown>[]; colors: ReturnType<typeof useTheme>['colors']; onGenerate: () => void; saving: boolean }) { return <View style={[styles.plan, { backgroundColor: colors.surface, borderColor: colors.border }]}><Text style={[styles.planTitle, { color: colors.text }]}>Your adaptive route</Text><Text style={{ color: colors.textSecondary, lineHeight: 20 }}>Lango adjusts this route as your practice gets stronger.</Text>{lessons.slice(0, 7).map((lesson, index) => <View key={String(lesson.id)} style={styles.planRow}><View style={[styles.planDot, { backgroundColor: index === 0 ? colors.primary : colors.primarySoft }]}><Text style={{ color: index === 0 ? '#FFFFFF' : colors.primary, fontWeight: '900' }}>{index + 1}</Text></View><View style={{ flex: 1 }}><Text style={[styles.lessonTitle, { color: colors.text }]}>{String(lesson.title)}</Text><Text style={{ color: colors.textSecondary, fontSize: 12 }}>{String(lesson.lesson_type ?? 'lesson')}</Text></View></View>)}<Button title="Refresh my route" variant="outline" loading={saving} onPress={onGenerate} /></View>; }

const styles = StyleSheet.create({ screen: { paddingTop: 10, gap: 16 }, heading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }, kicker: { fontSize: 11, fontWeight: '900', letterSpacing: 1 }, title: { fontSize: 25, fontWeight: '900', letterSpacing: -0.5 }, subtitle: { fontSize: 13, lineHeight: 18 }, fieldRow: { gap: 8 }, fieldPill: { borderWidth: 1, paddingHorizontal: 15, paddingVertical: 11, borderRadius: 18 }, environment: { minHeight: 118, borderRadius: 24, padding: 18, flexDirection: 'row', alignItems: 'center' }, envKicker: { color: 'rgba(255,255,255,0.72)', fontSize: 11, fontWeight: '900' }, envTitle: { color: '#FFFFFF', fontSize: 27, fontWeight: '900' }, envDetail: { color: 'rgba(255,255,255,0.84)', fontSize: 13, fontWeight: '700' }, envBadge: { width: 67, height: 67, borderRadius: 34, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-12deg' }] }, envBadgeText: { color: '#FFFFFF', fontSize: 11, fontWeight: '900' }, tabRow: { flexDirection: 'row', gap: 8 }, tab: { flex: 1, minHeight: 44, borderWidth: 1, borderRadius: 14, alignItems: 'center', justifyContent: 'center' }, filterRow: { gap: 7 }, filter: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 99, borderWidth: 1 }, map: { borderWidth: 1, borderRadius: 26, overflow: 'hidden', paddingBottom: 18 }, mapNodes: { paddingHorizontal: 18, marginTop: -31, gap: 7 }, worldLesson: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 75 }, worldNode: { width: 60, height: 60, borderRadius: 30, borderBottomWidth: 4, alignItems: 'center', justifyContent: 'center' }, worldNodeText: { color: '#FFFFFF', fontSize: 19, fontWeight: '900' }, lessonCopy: { flex: 1, gap: 3 }, lessonTitle: { fontSize: 15, fontWeight: '900' }, reward: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 8 }, rewardText: { fontSize: 13, fontWeight: '800', lineHeight: 18 }, plan: { borderWidth: 1, borderRadius: 24, padding: 18, gap: 14 }, planTitle: { fontSize: 20, fontWeight: '900' }, planRow: { flexDirection: 'row', alignItems: 'center', gap: 12 }, planDot: { width: 35, height: 35, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
});
