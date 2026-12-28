import assert from 'node:assert/strict';
import { createClient } from '@supabase/supabase-js';

const url = process.env.SUPABASE_URL || 'http://127.0.0.1:56421';
const key = process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU';
const db = createClient(url, key, { auth: { persistSession: false } });
const fields = ['business','medical','software','cybersecurity','legal','finance','tourism','aviation','engineering','academic','hospitality'];

for (const field of fields) {
  const { data: units, error: unitsError } = await db.from('curriculum_units').select('id').eq('learning_field_code', field).eq('is_published', true);
  assert.ifError(unitsError);
  assert.equal(units?.length, 3, `${field}: expected 3 units`);
  const { data: lessons, error: lessonsError } = await db.from('lessons').select('id, title').eq('learning_field_code', field).eq('is_catalog_template', true).eq('is_published', true);
  assert.ifError(lessonsError);
  assert.equal(lessons?.length, 15, `${field}: expected 15 lessons`);
  const lessonIds = lessons.map((lesson) => lesson.id);
  const { data: exercises, error: exercisesError } = await db.from('exercises').select('id, lesson_id').in('lesson_id', lessonIds);
  assert.ifError(exercisesError);
  assert.equal(exercises?.length, 45, `${field}: expected 45 exercises`);
  const { data: prereqs, error: prereqError } = await db.from('lesson_prerequisites').select('id').in('lesson_id', lessonIds);
  assert.ifError(prereqError);
  assert.equal(prereqs?.length, 14, `${field}: expected 14 sequential gates`);
}
console.log(`FIELD CURRICULUM PASSED: ${fields.length} fields, ${fields.length * 3} units, ${fields.length * 15} lessons, ${fields.length * 45} exercises.`);
