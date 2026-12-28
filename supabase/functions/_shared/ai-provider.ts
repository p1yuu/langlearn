import type { z } from 'https://esm.sh/zod@3.24.2';
import { getServerEnv, type ServerEnv } from './env.ts';
import { logError, logInfo } from './logger.ts';

export type AiTaskType =
  | 'placement_assess'
  | 'curriculum_generate'
  | 'lesson_generate'
  | 'answer_evaluate'
  | 'ai_tutor'
  | 'writing_evaluate'
  | 'speaking_evaluate'
  | 'onboarding_conversation';

export const PROMPT_VERSIONS: Record<AiTaskType, string> = {
  placement_assess: 'v1.1-placement',
  curriculum_generate: 'v1.1-curriculum',
  lesson_generate: 'v1.1-lesson',
  answer_evaluate: 'v1.1-eval',
  ai_tutor: 'v1.1-teacher2',
  writing_evaluate: 'v1.1-writing',
  speaking_evaluate: 'v1.1-speaking',
  onboarding_conversation: 'v1.2-onboarding',
};

export function estimateCostUsd(model: string, tokensUsed: number): number {
  if (model.startsWith('mock')) return 0;
  // Conservative blended per-1k token estimate ($0.0005 / 1k for mini, $0.003 / 1k for standard)
  const ratePer1k = model.includes('mini') || model.includes('flash') || model.includes('haiku') ? 0.0005 : 0.003;
  return Number(((tokensUsed / 1000) * ratePer1k).toFixed(6));
}

export interface AiCompletionRequest {
  task: AiTaskType;
  systemPrompt: string;
  userPrompt: string;
  payload: Record<string, unknown>;
}

export interface AiRawResponse {
  content: string;
  provider: string;
  model: string;
  tokensUsed: number;
}

export class AiProviderError extends Error {
  constructor(
    public readonly code: 'TIMEOUT' | 'RATE_LIMIT' | 'PROVIDER_ERROR' | 'MALFORMED_RESPONSE' | 'CONFIG_ERROR',
    message: string,
    public readonly retryable = false
  ) {
    super(message);
    this.name = 'AiProviderError';
  }
}

export interface AiProvider {
  readonly name: string;
  readonly model: string;
  completeJson(req: AiCompletionRequest): Promise<AiRawResponse>;
}

async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new AiProviderError('TIMEOUT', `AI provider request timed out after ${timeoutMs}ms`, true);
    }
    throw new AiProviderError('PROVIDER_ERROR', err instanceof Error ? err.message : 'Network error', true);
  } finally {
    clearTimeout(timer);
  }
}

class OpenAiProvider implements AiProvider {
  readonly name = 'openai';
  constructor(private readonly apiKey: string, readonly model: string, private readonly timeoutMs: number) {}

  async completeJson(req: AiCompletionRequest): Promise<AiRawResponse> {
    const res = await fetchWithTimeout(
      'https://api.openai.com/v1/chat/completions',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          model: this.model,
          response_format: { type: 'json_object' },
          temperature: 0.3,
          messages: [
            { role: 'system', content: `${req.systemPrompt}\nAlways respond with valid JSON only.` },
            { role: 'user', content: req.userPrompt },
          ],
        }),
      },
      this.timeoutMs
    );

    if (res.status === 429) throw new AiProviderError('RATE_LIMIT', 'OpenAI rate limit exceeded.', true);
    if (!res.ok) throw new AiProviderError('PROVIDER_ERROR', `OpenAI HTTP ${res.status}`, res.status >= 500);

    const data = await res.json();
    const content = data?.choices?.[0]?.message?.content;
    if (!content || typeof content !== 'string') {
      throw new AiProviderError('MALFORMED_RESPONSE', 'OpenAI returned empty content.', true);
    }
    return {
      content,
      provider: this.name,
      model: this.model,
      tokensUsed: Number(data?.usage?.total_tokens ?? 0),
    };
  }
}

class AnthropicProvider implements AiProvider {
  readonly name = 'anthropic';
  constructor(private readonly apiKey: string, readonly model: string, private readonly timeoutMs: number) {}

  async completeJson(req: AiCompletionRequest): Promise<AiRawResponse> {
    const res = await fetchWithTimeout(
      'https://api.anthropic.com/v1/messages',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': this.apiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: this.model,
          max_tokens: 2048,
          system: `${req.systemPrompt}\nRespond with valid JSON only, without markdown fences.`,
          messages: [{ role: 'user', content: req.userPrompt }],
        }),
      },
      this.timeoutMs
    );

    if (res.status === 429) throw new AiProviderError('RATE_LIMIT', 'Anthropic rate limit exceeded.', true);
    if (!res.ok) throw new AiProviderError('PROVIDER_ERROR', `Anthropic HTTP ${res.status}`, res.status >= 500);

    const data = await res.json();
    const content = data?.content?.[0]?.text;
    if (!content || typeof content !== 'string') {
      throw new AiProviderError('MALFORMED_RESPONSE', 'Anthropic returned empty content.', true);
    }
    const tokensUsed = Number(data?.usage?.input_tokens ?? 0) + Number(data?.usage?.output_tokens ?? 0);
    return { content, provider: this.name, model: this.model, tokensUsed };
  }
}

class GeminiProvider implements AiProvider {
  readonly name = 'gemini';
  constructor(private readonly apiKey: string, readonly model: string, private readonly timeoutMs: number) {}

  async completeJson(req: AiCompletionRequest): Promise<AiRawResponse> {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(this.model)}:generateContent?key=${encodeURIComponent(this.apiKey)}`;
    const res = await fetchWithTimeout(
      url,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: `${req.systemPrompt}\nRespond with valid JSON only.` }] },
          contents: [{ role: 'user', parts: [{ text: req.userPrompt }] }],
          generationConfig: { responseMimeType: 'application/json', temperature: 0.3 },
        }),
      },
      this.timeoutMs
    );

    if (res.status === 429) throw new AiProviderError('RATE_LIMIT', 'Gemini rate limit exceeded.', true);
    if (!res.ok) throw new AiProviderError('PROVIDER_ERROR', `Gemini HTTP ${res.status}`, res.status >= 500);

    const data = await res.json();
    const content = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!content || typeof content !== 'string') {
      throw new AiProviderError('MALFORMED_RESPONSE', 'Gemini returned empty content.', true);
    }
    const tokensUsed = Number(data?.usageMetadata?.totalTokenCount ?? 0);
    return { content, provider: this.name, model: this.model, tokensUsed };
  }
}

class OllamaProvider implements AiProvider {
  readonly name = 'ollama';
  constructor(private readonly baseUrl: string, readonly model: string, private readonly timeoutMs: number) {}

  async completeJson(req: AiCompletionRequest): Promise<AiRawResponse> {
    const taskContract = req.task === 'ai_tutor'
      ? 'The JSON object MUST contain a non-empty string field named reply. It MAY contain teachingMode, socraticHint, correctedUserMessage, mistakeBreakdown, grammarTip, vocabularyHighlights, followUpQuestion, and updatedContextSummary. Do not omit reply.'
      : '';
    const res = await fetchWithTimeout(`${this.baseUrl.replace(/\/$/, '')}/api/chat`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: this.model,
        stream: false,
        format: 'json',
        keep_alive: '10m',
        options: { temperature: 0.2, num_predict: 512 },
        messages: [{ role: 'system', content: `${req.systemPrompt}\n${taskContract}\nReturn one JSON object only. Do not think aloud or use markdown.` }, { role: 'user', content: req.userPrompt }],
      }),
    }, this.timeoutMs);
    if (res.status === 429) throw new AiProviderError('RATE_LIMIT', 'Ollama rate limit exceeded.', true);
    if (!res.ok) throw new AiProviderError('PROVIDER_ERROR', `Ollama HTTP ${res.status}`, res.status >= 500);
    const data = await res.json();
    const content = data?.message?.content;
    if (!content || typeof content !== 'string') throw new AiProviderError('MALFORMED_RESPONSE', 'Ollama returned empty content.', true);
    return { content, provider: this.name, model: this.model, tokensUsed: Number(data?.eval_count ?? 0) + Number(data?.prompt_eval_count ?? 0) };
  }
}

function scoreToCefr(score: number): 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2' {
  if (score >= 90) return 'C2';
  if (score >= 78) return 'C1';
  if (score >= 64) return 'B2';
  if (score >= 48) return 'B1';
  if (score >= 30) return 'A2';
  return 'A1';
}

class MockAiProvider implements AiProvider {
  readonly name = 'mock';
  readonly model = 'mock-v1';

  async completeJson(req: AiCompletionRequest): Promise<AiRawResponse> {
    const p = req.payload;

    if (req.task === 'placement_assess') {
      const answers = (p.answers as Array<{
        questionId: string;
        skillArea: string;
        questionType: string;
        correctAnswer: string;
        userResponse: string;
      }>) ?? [];

      const bySkill: Record<string, number[]> = { grammar: [], vocabulary: [], reading: [], writing: [] };
      const questionEvaluations = answers.map((a) => {
        const resp = (a.userResponse ?? '').trim();
        let isCorrect = false;
        let score = 0;
        if (a.questionType === 'short_written') {
          const wordCount = resp.split(/\s+/).filter(Boolean).length;
          score = wordCount >= 12 ? 82 : wordCount >= 6 ? 65 : wordCount >= 2 ? 40 : 10;
          isCorrect = score >= 60;
        } else {
          isCorrect = resp.toLowerCase() === (a.correctAnswer ?? '').trim().toLowerCase();
          score = isCorrect ? 100 : 0;
        }
        if (bySkill[a.skillArea]) bySkill[a.skillArea].push(score);
        return {
          questionId: a.questionId,
          isCorrect,
          score,
          feedback: isCorrect
            ? 'Accurate response demonstrating solid control.'
            : `Expected "${a.correctAnswer}". Review this structure in your first module.`,
        };
      });

      const avg = (arr: number[]) => (arr.length ? Math.round(arr.reduce((s, n) => s + n, 0) / arr.length) : 50);
      const skillScores = {
        grammar: avg(bySkill.grammar),
        vocabulary: avg(bySkill.vocabulary),
        reading: avg(bySkill.reading),
        writing: avg(bySkill.writing),
      };
      const overallScore = Math.round(
        (skillScores.grammar + skillScores.vocabulary + skillScores.reading + skillScores.writing) / 4
      );
      const estimatedLevel = scoreToCefr(overallScore);

      const weakEntry = Object.entries(skillScores).sort((a, b) => a[1] - b[1])[0];
      const strongEntry = Object.entries(skillScores).sort((a, b) => b[1] - a[1])[0];

      return {
        provider: this.name,
        model: this.model,
        tokensUsed: 240,
        content: JSON.stringify({
          estimatedLevel,
          // A five-question local assessment is not a validated CEFR exam.
          verifiedLevel: null,
          overallScore,
          skillScores,
          strengths: [`Strongest performance in ${strongEntry[0]} (${strongEntry[1]}%)`],
          weaknesses: [`Focus needed on ${weakEntry[0]} (${weakEntry[1]}%)`],
          recommendedDailyMinutes: overallScore < 50 ? 20 : 15,
          summary: `Preliminary ${estimatedLevel} estimate from this short assessment (${overallScore}% raw score). Continue learning to refine your level. Your curriculum prioritizes ${weakEntry[0]} while reinforcing ${strongEntry[0]}.`,
          questionEvaluations,
        }),
      };
    }

    if (req.task === 'curriculum_generate') {
      const langName = String(p.languageName ?? 'Target Language');
      const currentLevel = String(p.currentLevel ?? 'A1') as 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
      const goalTitle = String(p.goalTitle ?? 'Daily Conversation');
      const learningField = String(p.learningField ?? 'general');
      const fieldLabels: Record<string, string> = { general: 'General English', business: 'Business English', medical: 'Medical English', software: 'Software English', cybersecurity: 'Cybersecurity English', legal: 'Legal English', finance: 'Finance English', tourism: 'Tourism English', aviation: 'Aviation English', engineering: 'Engineering English', academic: 'Academic English', hospitality: 'Hospitality English' };
      const fieldLabel = fieldLabels[learningField] ?? 'General English';
      const fieldContext: Record<string, string> = { general: 'everyday conversations', business: 'meetings, stakeholders and email decisions', medical: 'patient history, symptoms and clinical handoffs', software: 'repositories, deployments and product tickets', cybersecurity: 'incidents, vulnerabilities and mitigation', legal: 'clauses, liability and client communication', finance: 'forecasts, portfolios and risk reviews', tourism: 'reservations, itineraries and guest service', aviation: 'clearance, safety and passenger announcements', engineering: 'specifications, tolerances and prototypes', academic: 'lectures, evidence and research methods', hospitality: 'concierge requests, amenities and check-out' };
      const context = fieldContext[learningField] ?? fieldContext.general;
      const weaknesses = (p.weaknesses as string[]) ?? ['Core Grammar'];

      return {
        provider: this.name,
        model: this.model,
        tokensUsed: 320,
        content: JSON.stringify({
          pathTitle: `${langName} ${currentLevel} — ${fieldLabel} Plan`,
          pathDescription: `Personalized ${currentLevel} curriculum for ${context}, focused on ${goalTitle.toLowerCase()} and strengthening ${weaknesses.join(', ')}.`,
          targetLevel: currentLevel,
          focusAreas: weaknesses.length ? weaknesses.slice(0, 4) : ['Grammar', 'Vocabulary', 'Conversation'],
          modules: [
            {
              title: `Module 1: ${fieldLabel} Foundations`,
              objective: `Build essential sentence patterns and high-frequency vocabulary for ${context}.`,
              levelCode: currentLevel,
              lessons: [
                {
                  title: `${fieldLabel}: Essential Expressions`,
                  objective: `Form accurate statements and polite questions in ${context}.`,
                  lessonType: 'grammar',
                  estimatedMinutes: 10,
                },
                {
                  title: `${fieldLabel}: Vocabulary in Context`,
                  objective: `Recognize and apply 8 core ${learningField === 'general' ? 'terms' : 'professional terms'} in short dialogues.`,
                  lessonType: 'vocabulary',
                  estimatedMinutes: 8,
                },
                {
                  title: `${fieldLabel}: Guided Reading`,
                  objective: `Extract key details from a short ${context} passage.`,
                  lessonType: 'reading',
                  estimatedMinutes: 10,
                },
              ],
            },
            {
              title: `Module 2: ${fieldLabel} Fluency`,
              objective: `Practice listening, writing, and speaking around ${context}.`,
              levelCode: currentLevel,
              lessons: [
                {
                  title: 'Listening & Natural Responses',
                  objective: 'Understand spoken prompts and choose appropriate replies.',
                  lessonType: 'listening',
                  estimatedMinutes: 10,
                },
                {
                  title: 'Structured Writing & Speaking Practice',
                  objective: 'Produce short, grammatically accurate responses with AI feedback.',
                  lessonType: 'writing',
                  estimatedMinutes: 12,
                },
              ],
            },
          ],
        }),
      };
    }

    if (req.task === 'lesson_generate') {
      const langCode = String(p.languageCode ?? 'en');
      const levelCode = String(p.levelCode ?? 'A1');
      const lessonTitle = String(p.lessonTitle ?? 'Core Communication');
      const lessonObjective = String(p.lessonObjective ?? 'Practice essential phrases and grammar.');
      const learningField = String(p.learningField ?? 'general');

      const samples: Record<string, {
        passage: string;
        translation: string;
        q1Prompt: string;
        q1Opts: string[];
        q1Ans: string;
        q2Prompt: string;
        q2Ans: string;
        vocabTerm: string;
        vocabTrans: string;
        vocabEx: string;
      }> = {
        de: {
          passage: 'Guten Morgen! Ich möchte heute einen Termin vereinbaren. Haben Sie um zehn Uhr Zeit?',
          translation: 'Good morning! I would like to schedule an appointment today. Do you have time at 10 o’clock?',
          q1Prompt: 'Choose the polite form: "Ich ___ einen Kaffee, bitte."',
          q1Opts: ['möchte', 'möchtest', 'möchten', 'magst'],
          q1Ans: 'möchte',
          q2Prompt: 'Fill in the blank: "Haben Sie heute ___?" (time)',
          q2Ans: 'Zeit',
          vocabTerm: 'der Termin',
          vocabTrans: 'the appointment',
          vocabEx: 'Der Termin ist um zehn Uhr.',
        },
        es: {
          passage: '¡Buenos días! Quiero practicar español todos los días para hablar con más confianza.',
          translation: 'Good morning! I want to practice Spanish every day to speak with more confidence.',
          q1Prompt: 'Choose the correct verb: "Yo ___ aprender español."',
          q1Opts: ['quiero', 'quiere', 'queremos', 'quieren'],
          q1Ans: 'quiero',
          q2Prompt: 'Fill in the blank: "Practico ___ los días." (every)',
          q2Ans: 'todos',
          vocabTerm: 'confianza',
          vocabTrans: 'confidence',
          vocabEx: 'Hablo con más confianza cada semana.',
        },
        fr: {
          passage: 'Bonjour ! Je voudrais réserver une table pour deux personnes ce soir à dix-neuf heures.',
          translation: 'Hello! I would like to reserve a table for two people tonight at 7 PM.',
          q1Prompt: 'Choose the polite form: "Je ___ réserver une table."',
          q1Opts: ['voudrais', 'voulons', 'voulez', 'veux'],
          q1Ans: 'voudrais',
          q2Prompt: 'Fill in the blank: "Une table pour ___ personnes." (two)',
          q2Ans: 'deux',
          vocabTerm: 'réserver',
          vocabTrans: 'to reserve / book',
          vocabEx: 'Je vais réserver une table maintenant.',
        },
        tr: {
          passage: 'Günaydın! Bugün Türkçe pratik yapmak ve yeni kelimeler öğrenmek istiyorum.',
          translation: 'Good morning! Today I want to practice Turkish and learn new words.',
          q1Prompt: 'Doğru fiili seçin: "Ben Türkçe öğrenmek ___."',
          q1Opts: ['istiyorum', 'istiyorsun', 'istiyor', 'istiyoruz'],
          q1Ans: 'istiyorum',
          q2Prompt: 'Boşluğu doldurun: "Bugün yeni ___ öğreniyorum." (words)',
          q2Ans: 'kelimeler',
          vocabTerm: 'kelime',
          vocabTrans: 'word',
          vocabEx: 'Her gün beş yeni kelime öğreniyorum.',
        },
        en: {
          passage: 'Good morning! I am reviewing my daily schedule before the team meeting at ten.',
          translation: 'Clear morning routine statement using present continuous.',
          q1Prompt: 'Choose the correct form: "She ___ reviewing her notes right now."',
          q1Opts: ['is', 'are', 'am', 'be'],
          q1Ans: 'is',
          q2Prompt: 'Fill in the blank: "We have a team ___ at ten." (meeting)',
          q2Ans: 'meeting',
          vocabTerm: 'schedule',
          vocabTrans: 'plan / timetable',
          vocabEx: 'My morning schedule is well organized.',
        },
      };

      const fieldSamples: Record<string, typeof samples.en> = {
        business: { passage: 'Good morning. I am reviewing the agenda before the stakeholder meeting at ten.', translation: 'A professional meeting preparation sentence.', q1Prompt: 'Choose the correct form: "The manager ___ the agenda before the meeting."', q1Opts: ['reviews', 'review', 'reviewing', 'is review'], q1Ans: 'reviews', q2Prompt: 'Fill in the blank: "We need a clear project ___." (plan)', q2Ans: 'plan', vocabTerm: 'stakeholder', vocabTrans: 'a person affected by a project', vocabEx: 'Every stakeholder received the project update.' },
        medical: { passage: 'The nurse is reviewing the patient history before the clinical handoff.', translation: 'A professional patient-care context.', q1Prompt: 'Choose the correct form: "The nurse ___ the patient history."', q1Opts: ['reviews', 'review', 'reviewing', 'is review'], q1Ans: 'reviews', q2Prompt: 'Fill in the blank: "Please record the patient’s ___." (symptom)', q2Ans: 'symptom', vocabTerm: 'dosage', vocabTrans: 'the amount of medicine to take', vocabEx: 'The doctor explained the dosage clearly.' },
        software: { passage: 'The developer is reviewing a bug report before the deployment review.', translation: 'A software team context.', q1Prompt: 'Choose the correct form: "The developer ___ the repository every morning."', q1Opts: ['checks', 'check', 'checking', 'is check'], q1Ans: 'checks', q2Prompt: 'Fill in the blank: "The team will fix the ___ before release." (bug)', q2Ans: 'bug', vocabTerm: 'deployment', vocabTrans: 'the release of software', vocabEx: 'The deployment is scheduled for Friday.' },
        cybersecurity: { passage: 'The analyst is reviewing the incident report before the risk briefing.', translation: 'A security operations context.', q1Prompt: 'Choose the correct form: "The analyst ___ the alert carefully."', q1Opts: ['investigates', 'investigate', 'investigating', 'is investigate'], q1Ans: 'investigates', q2Prompt: 'Fill in the blank: "The team contained the security ___." (breach)', q2Ans: 'breach', vocabTerm: 'mitigation', vocabTrans: 'an action that reduces risk', vocabEx: 'The mitigation plan reduced the impact.' },
        engineering: { passage: 'The engineer is checking the specification before the prototype review.', translation: 'An engineering design context.', q1Prompt: 'Choose the correct form: "The engineer ___ the tolerance values."', q1Opts: ['checks', 'check', 'checking', 'is check'], q1Ans: 'checks', q2Prompt: 'Fill in the blank: "The team tested the new ___." (prototype)', q2Ans: 'prototype', vocabTerm: 'specification', vocabTrans: 'a detailed technical requirement', vocabEx: 'The specification defines the material tolerance.' },
        tourism: { passage: 'The receptionist is checking the itinerary before the guests arrive.', translation: 'A travel and guest-service context.', q1Prompt: 'Choose the correct form: "The guide ___ the itinerary every morning."', q1Opts: ['checks', 'check', 'checking', 'is check'], q1Ans: 'checks', q2Prompt: 'Fill in the blank: "I confirmed the hotel ___." (reservation)', q2Ans: 'reservation', vocabTerm: 'itinerary', vocabTrans: 'a plan for a journey', vocabEx: 'The itinerary includes a city tour.' },
        academic: { passage: 'The researcher is reviewing the evidence before the seminar discussion.', translation: 'An academic study context.', q1Prompt: 'Choose the correct form: "The researcher ___ the evidence carefully."', q1Opts: ['examines', 'examine', 'examining', 'is examine'], q1Ans: 'examines', q2Prompt: 'Fill in the blank: "The paper presents a clear ___." (hypothesis)', q2Ans: 'hypothesis', vocabTerm: 'methodology', vocabTrans: 'the system of methods used in research', vocabEx: 'The methodology explains how the study was conducted.' },
      };
      const base = samples[langCode] ?? samples.en;
      const s = langCode === 'en' && fieldSamples[learningField] ? { ...base, ...fieldSamples[learningField] } : base;
      return {
        provider: this.name,
        model: this.model,
        tokensUsed: 380,
        content: JSON.stringify({
          title: lessonTitle,
          objective: lessonObjective,
          contents: [
            {
              contentType: 'explanation',
              title: `${levelCode} Focus: ${lessonTitle}`,
              body: `In this ${levelCode} lesson, you will practice core sentence structure, key vocabulary, and short production tasks.`,
              translation: null,
            },
            {
              contentType: 'reading_passage',
              title: 'Context Dialogue & Audio Script',
              body: s.passage,
              translation: s.translation,
            },
          ],
          exercises: [
            {
              skillArea: 'grammar',
              exerciseType: 'multiple_choice',
              prompt: s.q1Prompt,
              instruction: 'Select the grammatically accurate option.',
              learningObjective: lessonObjective,
              correctAnswer: s.q1Ans,
              explanation: `"${s.q1Ans}" matches the subject and polite register in this context.`,
              difficulty: 2,
              options: s.q1Opts,
            },
            {
              skillArea: 'vocabulary',
              exerciseType: 'fill_blank',
              prompt: s.q2Prompt,
              instruction: 'Type the missing word.',
              learningObjective: lessonObjective,
              correctAnswer: s.q2Ans,
              explanation: `"${s.q2Ans}" completes the phrase naturally.`,
              difficulty: 2,
            },
            {
              skillArea: 'reading',
              exerciseType: 'multiple_choice',
              prompt: `Based on the passage ("${s.passage}"), what is the speaker's main intent?`,
              instruction: 'Choose the best comprehension answer.',
              learningObjective: 'Reading comprehension',
              correctAnswer: 'Making a clear everyday plan or request',
              explanation: 'The passage expresses a polite, concrete daily action.',
              difficulty: 2,
              options: [
                'Making a clear everyday plan or request',
                'Canceling an urgent flight',
                'Complaining about bad weather',
                'Asking for directions to a hospital',
              ],
            },
            {
              skillArea: 'writing',
              exerciseType: 'writing_prompt',
              prompt: `Write a short 1-2 sentence response in ${langCode.toUpperCase()} using "${s.vocabTerm}".`,
              instruction: 'Write your own sentence for AI evaluation.',
              learningObjective: lessonObjective,
              correctAnswer: s.vocabEx,
              explanation: `Example model sentence: "${s.vocabEx}"`,
              difficulty: 3,
            },
          ],
          vocabulary: [
            {
              term: s.vocabTerm,
              translationEn: s.vocabTrans,
              partOfSpeech: 'noun/verb',
              exampleSentence: s.vocabEx,
              exampleTranslation: s.translation,
            },
          ],
        }),
      };
    }

    if (req.task === 'answer_evaluate') {
      const userAnswer = String(p.userAnswer ?? '').trim();
      const correctAnswer = String(p.correctAnswer ?? '').trim();
      const exerciseType = String(p.exerciseType ?? 'multiple_choice');
      const skillArea = String(p.skillArea ?? 'grammar');

      let isCorrect = false;
      let score = 0;
      let errorSeverity: 'none' | 'minor' | 'major' = 'major';

      if (exerciseType === 'writing_prompt' || exerciseType === 'speaking_prompt') {
        const words = userAnswer.split(/\s+/).filter(Boolean).length;
        if (words >= 5) {
          isCorrect = true;
          score = 88;
          errorSeverity = 'minor';
        } else if (words >= 2) {
          isCorrect = false;
          score = 55;
          errorSeverity = 'minor';
        } else {
          isCorrect = false;
          score = 15;
          errorSeverity = 'major';
        }
      } else {
        const normUser = userAnswer.toLowerCase();
        const normCorrect = correctAnswer.toLowerCase();
        if (normUser === normCorrect) {
          isCorrect = true;
          score = 100;
          errorSeverity = 'none';
        } else if (normUser.length > 0 && (normCorrect.includes(normUser) || normUser.includes(normCorrect))) {
          isCorrect = false;
          score = 60;
          errorSeverity = 'minor';
        }
      }

      return {
        provider: this.name,
        model: this.model,
        tokensUsed: 180,
        content: JSON.stringify({
          isCorrect,
          score,
          errorSeverity,
          correctedAnswer: correctAnswer || userAnswer,
          explanation: isCorrect
            ? 'Well done! Your answer meets the lesson objective.'
            : errorSeverity === 'minor'
              ? `Very close! Check the exact form: "${correctAnswer}".`
              : `Your answer differs from the target structure ("${correctAnswer}"). Review the grammar rule and try again.`,
          grammarNotes: isCorrect ? [] : [`Target pattern: ${correctAnswer}`],
          weakTopicKey: isCorrect ? null : `${skillArea}_core`,
          weakTopicLabel: isCorrect ? null : `${skillArea.charAt(0).toUpperCase() + skillArea.slice(1)} Accuracy`,
          encouragement: isCorrect ? 'Great progress!' : 'Keep going — every correction strengthens retention.',
        }),
      };
    }

    if (req.task === 'writing_evaluate') {
      const text = String(p.submissionText ?? '').trim();
      const level = String(p.currentLevel ?? 'B1') as 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
      const words = text.split(/\s+/).filter(Boolean).length;
      const base = words >= 35 ? 84 : words >= 15 ? 72 : 52;
      const hasI = /\bi\b/.test(text);
      const corrected = hasI ? text.replace(/\bi\b/g, 'I') : text;
      const errors = hasI
        ? [
            {
              originalFragment: 'i',
              correction: 'I',
              category: 'spelling',
              explanation: 'The first-person pronoun "I" is always capitalized in English.',
            },
          ]
        : [];

      return {
        provider: this.name,
        model: this.model,
        tokensUsed: 290,
        content: JSON.stringify({
          originalSubmission: text,
          correctedVersion: corrected || text,
          errors,
          suggestions: [
            'Use clear transition words (however, therefore, in addition) between ideas.',
            'Vary sentence length to improve natural rhythm.',
          ],
          estimatedCefr: words >= 40 ? level : level === 'C2' || level === 'C1' ? 'B2' : level,
          scores: {
            overall: base,
            grammar: Math.min(100, base + (hasI ? -6 : 2)),
            vocabulary: Math.min(100, base + 2),
            coherence: base,
            taskCompletion: words >= 15 ? base + 4 : 50,
          },
          followUpExercise: {
            prompt: 'Rewrite your paragraph using at least two formal linking words.',
            focusArea: 'coherence',
          },
          isAutomatedEstimate: true,
        }),
      };
    }

    if (req.task === 'speaking_evaluate') {
      const transcript = String(p.transcript ?? '').trim();
      const confidence = Number(p.transcriptionConfidence ?? 0.92);
      const words = transcript.split(/\s+/).filter(Boolean).length;
      const score = words >= 10 ? 82 : words >= 4 ? 68 : 45;

      return {
        provider: this.name,
        model: this.model,
        tokensUsed: 220,
        content: JSON.stringify({
          transcript,
          transcriptionConfidence: confidence,
          sttProvider: String(p.sttProvider ?? 'mock'),
          phonemeAccuracySupported: false,
          scores: {
            fluency: score,
            grammar: Math.min(100, score + 2),
            vocabulary: Math.min(100, score - 2),
          },
          pronunciationFeedback:
            'Transcript clarity is good. Note: phoneme-level pronunciation scoring requires a specialized speech-assessment provider.',
          correctedSentence: transcript.charAt(0).toUpperCase() + transcript.slice(1),
          contextualFeedback:
            words >= 8
              ? 'Natural spoken response with clear structure. Try adding one specific example next time.'
              : 'Try speaking in a full 1–2 sentence response to build spoken fluency.',
        }),
      };
    }

    if (req.task === 'onboarding_conversation') {
      const message = String(p.message ?? '').trim();
      const current = (p.profile ?? {}) as Record<string, unknown>;
      const lower = message.toLowerCase();
      const patch: Record<string, unknown> = {};
      if (!current.objective && message) patch.objective = message;
      if (!current.professionalDomain && /software|developer|engineer|doctor|nurse|business|finance|teacher|student|design|yazılım|mühendis|doktor|öğrenci/i.test(message)) patch.professionalDomain = message;
      if (!current.dailyMinutes && /\b(10|15|20|25|30|45|60)\s*(minute|min|dakika)/i.test(message)) patch.dailyMinutes = Number(lower.match(/\b(10|15|20|25|30|45|60)\b/)?.[1] ?? 15);
      const currentSkillPriorities = current.skillPriorities as Record<string, unknown> | undefined;
      const skillSignal = /speaking|konuşma|konuşmak|listening|dinleme|dinlemek|writing|yazma|yazmak|reading|okuma|okumak/i;
      if (Boolean(current.dailyMinutes) && (!currentSkillPriorities || Object.keys(currentSkillPriorities).length === 0) && skillSignal.test(message)) {
        patch.skillPriorities = {
          speaking: /speaking|konuşma|konuşmak/i.test(message) ? 1 : 0,
          listening: /listening|dinleme|dinlemek/i.test(message) ? 1 : 0,
          reading: /reading|okuma|okumak/i.test(message) ? 1 : 0,
          writing: /writing|yazma|yazmak/i.test(message) ? 1 : 0,
        };
      }
      const merged = { ...current, ...patch };
      const complete = Boolean(merged.objective && merged.professionalDomain && merged.dailyMinutes && merged.skillPriorities && Object.keys(merged.skillPriorities as Record<string, unknown>).length > 0);
      const answered = [merged.objective, merged.professionalDomain, merged.dailyMinutes, Object.keys((merged.skillPriorities ?? {}) as Record<string, unknown>).length > 0].filter(Boolean).length;
      const questions = [
        'İngilizce öğrenmek istemenin en önemli nedeni ne?',
        'Günlük hayatında veya işinde hangi alanla ilgili İngilizceye ihtiyacın var?',
        'Her gün gerçekçi olarak kaç dakika ayırabilirsin?',
        'Önceliğin hangisi: konuşma, dinleme, okuma veya yazma?',
      ];
      const nextQuestion = complete ? 'Profilini hazırladım. Özetini kontrol edip onaylamak ister misin?' : questions[Math.min(answered, questions.length - 1)];
      return {
        provider: this.name,
        model: this.model,
        tokensUsed: 180,
        content: JSON.stringify({
          reply: complete ? 'Harika, verdiğin bilgilere göre sana özel bir başlangıç profili hazırladım.' : nextQuestion,
          nextQuestion,
          profilePatch: patch,
          profile: merged,
          isComplete: complete,
          summary: complete ? `Hedefin ${String(merged.objective)}, alanın ${String(merged.professionalDomain)} ve günlük ${String(merged.dailyMinutes)} dakika.` : null,
        }),
      };
    }

    // ai_tutor (AI Teacher 2.0 + Curriculum Readiness)
    const message = String(p.message ?? '').trim();
    const levelCode = String(p.levelCode ?? 'A1');
    const langName = String(p.languageName ?? 'English');
    const mode = String(p.mode ?? 'explain');
    const learningField = String(p.learningField ?? 'general');
    const fieldLabel = learningField === 'general' ? 'General English' : `${learningField} English`;
    const fieldTerms: Record<string, string> = {
      business: 'agenda, stakeholder, negotiation', medical: 'symptom, dosage, patient history',
      software: 'repository, deployment, bug report', cybersecurity: 'vulnerability, breach, mitigation',
      legal: 'clause, liability, jurisdiction', finance: 'portfolio, liquidity, forecast',
      tourism: 'itinerary, reservation, departure', aviation: 'runway, clearance, turbulence',
      engineering: 'specification, tolerance, prototype', academic: 'hypothesis, evidence, methodology',
      hospitality: 'concierge, amenity, checkout',
    };
    const fieldHint = learningField === 'general' ? '' : ` This ${fieldLabel} session uses ${fieldTerms[learningField] ?? 'professional vocabulary'} in context.`;
    const weakAreas = (p.weakAreas as Array<{ skill: string; topic: string }>) ?? [];
    const recommendedNext = p.recommendedNextLesson as { title?: string; levelCode?: string } | null | undefined;
    const memRisk = Boolean(p.memorizationVsUnderstandingRisk);
    const asksAdvanced = /\b(inversion|subjunctive|c2|c1)\b/i.test(message) && (levelCode === 'A1' || levelCode === 'A2');
    const weakHint = weakAreas.length ? ` Focusing on your weak area: ${weakAreas[0].topic}.` : '';
    const recHint = recommendedNext?.title && learningField === 'general' ? ` Recommended next lesson: "${recommendedNext.title}".` : '';
    const memHint = memRisk ? ' Let us test this rule in a real sentence rather than memorizing a word list.' : '';
    const hasMistake = /\bi go yesterday\b|\bhe go\b|\bshe go\b/i.test(message);

    return {
      provider: this.name,
      model: this.model,
      tokensUsed: 250,
      content: JSON.stringify({
        reply: asksAdvanced
          ? `[${mode.toUpperCase()} • ${levelCode}] That is an advanced C1/C2 structure beyond your current ${levelCode} readiness. Let us master the prerequisite ${levelCode} foundation first.${recHint}`
          : `[${mode.toUpperCase()} • ${levelCode}] ${
              mode === 'explain' || mode === 'grammar'
              ? `At ${levelCode}, let us break down this ${langName} concept step by step.${fieldHint}${weakHint}${memHint}${recHint}`
                : mode === 'revision'
                  ? `Revision session for ${levelCode}.${weakHint} Let us review your recent mistake pattern.${recHint}`
                  : mode === 'exam_prep'
                    ? `Exam Prep (${levelCode}): Focus on task precision, cohesive connectors, and formal register. (Note: practice feedback is not an official exam score.)`
                    : `Great ${mode} practice in ${fieldLabel} (${levelCode})!${fieldHint}${weakHint}${memHint}${recHint}`
            }`,
        teachingMode: mode,
        socraticHint:
          mode === 'practice' || mode === 'revision'
            ? 'Before I show the full answer: check the time marker in your sentence—should the verb be present or past?'
            : null,
        correctedUserMessage: hasMistake ? message.replace(/\bi go yesterday\b/gi, 'I went yesterday').replace(/\b(he|she) go\b/gi, '$1 goes') : null,
        mistakeBreakdown: hasMistake
          ? {
              exactError: 'Verb tense / agreement mismatch',
              whyIncorrect: 'The verb form does not match the subject or time reference.',
              correctedVersion: message.replace(/\bi go yesterday\b/gi, 'I went yesterday').replace(/\b(he|she) go\b/gi, '$1 goes'),
              underlyingRule: 'Match third-person singular (-s/-es) in present simple, and use past simple for finished past time.',
              newExample: 'Yesterday, she went to the library.',
              verificationQuestion: 'How would you say "He go to work yesterday" correctly?',
            }
          : null,
        grammarTip: `At ${levelCode}, verify subject-verb agreement and time expressions together.`,
        vocabularyHighlights: [
          {
            term: learningField === 'general' ? 'cohesion' : (fieldTerms[learningField] ?? 'professional vocabulary').split(', ')[0],
            meaning: learningField === 'general' ? 'logical connection between ideas' : `a key term in ${fieldLabel}`,
            example: learningField === 'general' ? 'Connectors like "however" improve cohesion.' : `Use this ${fieldLabel} term in one clear sentence.`,
          },
        ],
        followUpQuestion: `Can you write one ${levelCode}-level sentence in ${langName} applying this rule?`,
        updatedContextSummary: `Level ${levelCode}, mode=${mode}, weak=${weakAreas.map((w) => w.topic).join(', ') || 'none'}.`,
      }),
    };
  }
}

export function createAiProvider(env: ServerEnv = getServerEnv()): AiProvider {
  if (env.aiProvider === 'openai') {
    if (!env.openaiApiKey) throw new AiProviderError('CONFIG_ERROR', 'OPENAI_API_KEY is missing.', false);
    return new OpenAiProvider(env.openaiApiKey, env.aiModel, env.aiTimeoutMs);
  }
  if (env.aiProvider === 'anthropic') {
    if (!env.anthropicApiKey) throw new AiProviderError('CONFIG_ERROR', 'ANTHROPIC_API_KEY is missing.', false);
    return new AnthropicProvider(env.anthropicApiKey, env.aiModel, env.aiTimeoutMs);
  }
  if (env.aiProvider === 'gemini') {
    if (!env.geminiApiKey) throw new AiProviderError('CONFIG_ERROR', 'GEMINI_API_KEY is missing.', false);
    return new GeminiProvider(env.geminiApiKey, env.aiModel, env.aiTimeoutMs);
  }
  if (env.aiProvider === 'ollama') {
    return new OllamaProvider(env.ollamaBaseUrl ?? 'http://host.docker.internal:11434', env.aiModel, env.aiTimeoutMs);
  }
  return new MockAiProvider();
}

function extractJson(raw: string): unknown {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  return JSON.parse(candidate);
}

export async function runValidatedAiTask<T>(
  schema: z.ZodType<T>,
  req: AiCompletionRequest,
  env: ServerEnv = getServerEnv()
): Promise<{ data: T; provider: string; model: string; tokensUsed: number }> {
  const provider = createAiProvider(env);
  let lastError: unknown;

  for (let attempt = 0; attempt <= env.aiMaxRetries; attempt++) {
    try {
      const raw = await provider.completeJson(req);
      let parsedJson: unknown;
      try {
        parsedJson = extractJson(raw.content);
      } catch {
        throw new AiProviderError('MALFORMED_RESPONSE', 'AI provider returned invalid JSON.', true);
      }

      // Local small models occasionally emit a partial optional teaching block while
      // still returning a useful structured reply. Keep the required reply contract
      // strict, but discard only malformed optional nested fields before validation.
      if (req.task === 'ai_tutor' && parsedJson && typeof parsedJson === 'object' && !Array.isArray(parsedJson)) {
        const tutor = parsedJson as Record<string, unknown>;
        const breakdown = tutor.mistakeBreakdown;
        if (breakdown !== undefined && breakdown !== null) {
          const required = ['exactError', 'whyIncorrect', 'correctedVersion', 'underlyingRule', 'newExample', 'verificationQuestion'];
          if (
            typeof breakdown !== 'object' ||
            required.some((key) => typeof (breakdown as Record<string, unknown>)[key] !== 'string' || !(breakdown as Record<string, unknown>)[key])
          ) delete tutor.mistakeBreakdown;
        }
        if (!Array.isArray(tutor.vocabularyHighlights)) tutor.vocabularyHighlights = [];
        else tutor.vocabularyHighlights = tutor.vocabularyHighlights.filter((item) => {
          if (!item || typeof item !== 'object') return false;
          const value = item as Record<string, unknown>;
          return ['term', 'meaning', 'example'].every((key) => typeof value[key] === 'string' && value[key]);
        }).slice(0, 5);
      }
      const validated = schema.safeParse(parsedJson);
      if (!validated.success) {
        throw new AiProviderError(
          'MALFORMED_RESPONSE',
          `AI response failed schema validation: ${validated.error.issues.map((i) => i.message).join('; ')}`,
          true
        );
      }

      logInfo('ai_task_succeeded', {
        task: req.task,
        provider: raw.provider,
        model: raw.model,
        tokensUsed: raw.tokensUsed,
        attempt,
      });

      return {
        data: validated.data,
        provider: raw.provider,
        model: raw.model,
        tokensUsed: raw.tokensUsed,
      };
    } catch (err) {
      lastError = err;
      const retryable = err instanceof AiProviderError ? err.retryable : false;
      logError('ai_task_attempt_failed', err, { task: req.task, attempt, retryable });
      if (!retryable || attempt >= env.aiMaxRetries) break;
    }
  }

  if (lastError instanceof AiProviderError) throw lastError;
  throw new AiProviderError('PROVIDER_ERROR', 'AI task failed unexpectedly.', false);
}
