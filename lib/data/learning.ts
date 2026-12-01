import { supabase } from '@/lib/supabase';
import { ensureTodayQuestions } from '@/lib/services/question-generator';
import type { GeneratedQuestion, LearningItem, LearningProgress, MemoryHook } from '@/lib/types';

export const demoLearningItems: LearningItem[] = [
  { id: 'demo-b', type: 'bopomofo_initial', content: 'ㄅ', display_text: 'ㄅ', difficulty: 1, is_active: true },
  { id: 'demo-m', type: 'bopomofo_initial', content: 'ㄇ', display_text: 'ㄇ', difficulty: 1, is_active: true },
  { id: 'demo-a', type: 'english_uppercase', content: 'A', display_text: 'A', difficulty: 1, is_active: true }
];

export const demoMemoryHooks: MemoryHook[] = [
  { id: 'hook-b-1', learning_item_id: 'demo-b', keyword: '爸爸', sentence: '爸爸的 ㄅ', is_primary: true, usage_stage: 'intro' },
  { id: 'hook-b-2', learning_item_id: 'demo-b', keyword: '拜拜', sentence: '拜拜也有 ㄅ', is_primary: false, usage_stage: 'practice' },
  { id: 'hook-b-3', learning_item_id: 'demo-b', keyword: '抱抱', sentence: '抱抱也有 ㄅ', is_primary: false, usage_stage: 'review' },
  { id: 'hook-m-1', learning_item_id: 'demo-m', keyword: '蜜蜂', sentence: '蜜蜂的 ㄇ', is_primary: true, usage_stage: 'intro' },
  { id: 'hook-a-1', learning_item_id: 'demo-a', keyword: 'Apple', sentence: 'A is for Apple', is_primary: true, usage_stage: 'intro' }
];

export const demoGeneratedQuestions: GeneratedQuestion[] = [
  {
    id: 'q-b-choice',
    daily_learning_plan_id: 'demo-plan',
    child_id: 'demo-child',
    learning_item_id: 'demo-b',
    memory_hook_id: 'hook-b-1',
    question_text: '爸爸的 ㄅ 在哪裡？',
    options: ['ㄅ', 'ㄆ', 'ㄇ', 'ㄈ'],
    correct_answer: ['ㄅ'],
    order_index: 1,
    practice_mode: 'choice',
    learning_item: { id: 'demo-b', content: 'ㄅ', display_text: 'ㄅ', type: 'bopomofo_initial' },
    memory_hook: { id: 'hook-b-1', keyword: '爸爸', sentence: '爸爸的 ㄅ' }
  },
  {
    id: 'q-a-choice',
    daily_learning_plan_id: 'demo-plan',
    child_id: 'demo-child',
    learning_item_id: 'demo-a',
    memory_hook_id: 'hook-a-1',
    question_text: 'Apple 的 A 在哪裡？',
    options: ['A', 'B', 'C', 'D'],
    correct_answer: ['A'],
    order_index: 2,
    practice_mode: 'choice',
    learning_item: { id: 'demo-a', content: 'A', display_text: 'A', type: 'english_uppercase' },
    memory_hook: { id: 'hook-a-1', keyword: 'Apple', sentence: 'A is for Apple' }
  },
  {
    id: 'q-m-choice',
    daily_learning_plan_id: 'demo-plan',
    child_id: 'demo-child',
    learning_item_id: 'demo-m',
    memory_hook_id: 'hook-m-1',
    question_text: '蜜蜂的 ㄇ 在哪裡？',
    options: ['ㄅ', 'ㄆ', 'ㄇ', 'ㄈ'],
    correct_answer: ['ㄇ'],
    order_index: 3,
    practice_mode: 'choice',
    learning_item: { id: 'demo-m', content: 'ㄇ', display_text: 'ㄇ', type: 'bopomofo_initial' },
    memory_hook: { id: 'hook-m-1', keyword: '蜜蜂', sentence: '蜜蜂的 ㄇ' }
  },
  {
    id: 'q-b-trace',
    daily_learning_plan_id: 'demo-plan',
    child_id: 'demo-child',
    learning_item_id: 'demo-b',
    memory_hook_id: 'hook-b-2',
    question_text: '幫拜拜的 ㄅ 描一遍',
    options: ['ㄅ'],
    correct_answer: ['ㄅ'],
    order_index: 4,
    practice_mode: 'tracing',
    learning_item: { id: 'demo-b', content: 'ㄅ', display_text: 'ㄅ', type: 'bopomofo_initial' },
    memory_hook: { id: 'hook-b-2', keyword: '拜拜', sentence: '拜拜也有 ㄅ' }
  },
  {
    id: 'q-a-trace', child_id: 'demo-child', daily_learning_plan_id: 'demo-plan',
    learning_item_id: 'demo-a', memory_hook_id: 'hook-a-1',
    question_text: '用手指描一描 Apple 的 A', options: ['A'], correct_answer: ['A'],
    order_index: 5, practice_mode: 'tracing', learning_item: demoLearningItems[2],
    memory_hook: demoMemoryHooks[4]
  }
];

export const demoProgress: LearningProgress[] = [
  {
    id: 'progress-b',
    child_id: 'demo-child',
    learning_item_id: 'demo-b',
    total_attempts: 6,
    correct_attempts: 5,
    wrong_attempts: 1,
    accuracy_rate: 83,
    mastery_level: 3,
    consecutive_correct: 2,
    consecutive_wrong: 0,
    is_weakness: false,
    learning_item: { content: 'ㄅ', display_text: 'ㄅ', type: 'bopomofo_initial' }
  },
  {
    id: 'progress-m',
    child_id: 'demo-child',
    learning_item_id: 'demo-m',
    total_attempts: 5,
    correct_attempts: 2,
    wrong_attempts: 3,
    accuracy_rate: 40,
    mastery_level: 1,
    consecutive_correct: 0,
    consecutive_wrong: 2,
    is_weakness: true,
    learning_item: { content: 'ㄇ', display_text: 'ㄇ', type: 'bopomofo_initial' }
  }
];

export async function getLearningItems(): Promise<LearningItem[]> {
  if (!supabase) return demoLearningItems;

  const { data, error } = await supabase
    .from('learning_items')
    .select('*')
    .eq('is_active', true)
    .order('created_at', { ascending: true });

  if (error || !data?.length) return demoLearningItems;
  return data as LearningItem[];
}

export async function getMemoryHooks(): Promise<MemoryHook[]> {
  if (!supabase) return demoMemoryHooks;

  const { data, error } = await supabase
    .from('learning_memory_hooks')
    .select('*')
    .eq('is_active', true)
    .order('created_at', { ascending: true });

  if (error || !data?.length) return demoMemoryHooks;
  return data as MemoryHook[];
}

export async function getTodayQuestions(): Promise<GeneratedQuestion[]> {
  if (!supabase) return demoGeneratedQuestions;

  try {
    const generated = await ensureTodayQuestions();
    if (generated.length) return generated;
  } catch (error) {
    console.error('Failed to auto-generate daily questions', error);
    return demoGeneratedQuestions;
  }

  return [];
}

export async function getLearningProgress(): Promise<LearningProgress[]> {
  if (!supabase) return demoProgress;

  const { data, error } = await supabase
    .from('child_learning_progress')
    .select('*, learning_items(content, display_text, type)')
    .order('is_weakness', { ascending: false })
    .order('mastery_level', { ascending: true });

  if (error || !data?.length) return demoProgress;
  return data.map((row: any) => ({ ...row, learning_item: row.learning_items })) as LearningProgress[];
}
