import assert from 'node:assert/strict';
import { createClient } from '@supabase/supabase-js';
import { GLOBAL_ENGLISH_CURRICULUM_V1_2 } from '../packages/shared/src/curriculum-v1-2.ts';
import { validateCurriculumCatalog } from '../packages/shared/src/content-validator.ts';

const SUPABASE_URL = process.env.SUPABASE_URL || 'http://127.0.0.1:56421';
const SERVICE_ROLE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU';

async function run() {
  console.log('--- Validating & Syncing V1.2 Global English Curriculum ---');
  const report = validateCurriculumCatalog(GLOBAL_ENGLISH_CURRICULUM_V1_2);
  console.log('Validation Report:', JSON.stringify({
    passed: report.passed,
    units: report.totalUnits,
    lessons: report.totalLessons,
    exercises: report.totalExercises,
    coverageByCefr: report.coverageByCefr,
    scenariosCount: report.coveredScenarios.length,
    errors: report.errors,
  }, null, 2));

  assert.equal(report.passed, true, `Curriculum validation failed: ${report.errors.join('; ')}`);

  const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: lang } = await admin.from('languages').select('id').eq('code', 'en').single();
  assert.ok(lang, 'English language row must exist');

  for (let uIdx = 0; uIdx < GLOBAL_ENGLISH_CURRICULUM_V1_2.length; uIdx++) {
    const u = GLOBAL_ENGLISH_CURRICULUM_V1_2[uIdx];

    // Upsert learning objectives
    for (const obj of u.learningObjectives) {
      await admin.from('learning_objectives').upsert(
        {
          language_id: lang.id,
          level_code: u.cefrLevel,
          domain: u.domain,
          objective_key: obj.key,
          title: obj.title,
          description: obj.description,
        },
        { onConflict: 'language_id,objective_key' }
      );
    }

    // Upsert curriculum unit
    await admin.from('curriculum_units').upsert(
      {
        id: u.id,
        language_id: lang.id,
        level_code: u.cefrLevel,
        domain: u.domain,
        scenario_tag: u.scenarioTag ?? null,
        title: u.title,
        description: u.description,
        learning_objectives_json: u.learningObjectives,
        prerequisites_summary: u.prerequisitesSummary,
        teaching_explanation: u.teachingExplanation,
        examples_json: u.examples,
        guided_practice_notes: u.guidedPracticeNotes,
        assessment_criteria: u.assessmentCriteria,
        common_mistakes_json: u.commonMistakes,
        review_recommendations: u.reviewRecommendations,
        min_mastery_threshold: u.minMasteryThreshold,
        order_index: 100 + uIdx,
        is_published: true,
      },
      { onConflict: 'id' }
    );

    for (let lIdx = 0; lIdx < u.lessons.length; lIdx++) {
      const l = u.lessons[lIdx];
      await admin.from('lessons').upsert(
        {
          id: l.id,
          language_id: lang.id,
          unit_id: u.id,
          level_code: l.cefrLevel,
          domain: l.domain,
          lesson_type: l.domain,
          scenario_tag: l.scenarioTag ?? null,
          title: l.title,
          objective: l.objective,
          estimated_minutes: l.estimatedMinutes,
          min_pass_score: l.minPassScore,
          order_index: 100 + uIdx * 10 + lIdx,
          is_ai_generated: false,
          is_catalog_template: true,
          is_published: true,
        },
        { onConflict: 'id' }
      );

      // Sync lesson_content cleanly
      await admin.from('lesson_content').delete().eq('lesson_id', l.id);
      await admin.from('lesson_content').insert(
        l.contents.map((c, cIdx) => ({
          lesson_id: l.id,
          content_type: c.contentType,
          title: c.title,
          body: c.body,
          translation: c.translation ?? null,
          order_index: cIdx + 1,
        }))
      );

      // Sync exercises + options
      for (let eIdx = 0; eIdx < l.exercises.length; eIdx++) {
        const ex = l.exercises[eIdx];
        await admin.from('exercises').upsert(
          {
            id: ex.id,
            lesson_id: l.id,
            skill_area: ex.skillArea,
            exercise_type: ex.exerciseType,
            prompt: ex.prompt,
            instruction: ex.instruction,
            learning_objective: ex.learningObjective,
            correct_answer: ex.correctAnswer,
            explanation: ex.explanation,
            cefr_level: ex.cefrLevel,
            difficulty: ex.difficulty,
            order_index: eIdx + 1,
          },
          { onConflict: 'id' }
        );

        await admin.from('exercise_options').delete().eq('exercise_id', ex.id);
        if (ex.options?.length) {
          await admin.from('exercise_options').insert(
            ex.options.map((opt, oIdx) => ({
              exercise_id: ex.id,
              option_text: opt,
              is_correct: opt.trim().toLowerCase() === ex.correctAnswer.trim().toLowerCase(),
              order_index: oIdx + 1,
            }))
          );
        }
      }
    }
  }

  // Sync prerequisites after all lessons exist
  for (const u of GLOBAL_ENGLISH_CURRICULUM_V1_2) {
    for (const l of u.lessons) {
      for (const preId of l.prerequisiteLessonIds) {
        await admin.from('lesson_prerequisites').upsert(
          { lesson_id: l.id, prerequisite_lesson_id: preId },
          { onConflict: 'lesson_id,prerequisite_lesson_id' }
        );
      }
    }
  }

  // Record validation report in DB
  await admin.from('content_validation_reports').insert({
    language_code: 'en',
    total_units: report.totalUnits,
    total_lessons: report.totalLessons,
    total_exercises: report.totalExercises,
    passed: report.passed,
    errors_json: report.errors,
    warnings_json: report.warnings,
    coverage_json: {
      byCefr: report.coverageByCefr,
      byDomain: report.coverageByDomain,
      scenarios: report.coveredScenarios,
    },
  });

  console.log('V1.2 GLOBAL CURRICULUM VALIDATED & SYNCED SUCCESSFULLY.');
}

run().catch((err) => {
  console.error('V1.2 Curriculum Sync Failed:', err);
  process.exit(1);
});
