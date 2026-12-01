'use server';

import { revalidatePath } from 'next/cache';
import { supabase } from '@/lib/supabase';
import type { RewardDrawResult, RewardCard, SaveRewardResult } from '@/lib/types';
import { createHash } from 'node:crypto';
import { getTaipeiTodayRange } from '@/lib/utils/timezone';
import { getTodayDrawnReward } from '@/lib/data/rewards';
import { storeRewardCard } from '@/lib/data/store-reward-card';
import { isPracticeTestModeAsync } from '@/lib/config/app-mode';

const demoCard: RewardCard = {
  id: 'demo-red-car',
  name: '紅色小車',
  card_no: 'CAR-001',
  rarity: 'rare',
  source_image_url: null,
  rendered_card_image_url: null,
  series: { id: 'cars', name: '小車系列' },
  category: { id: 'cars-main', name: '小車' }
};

type DrawLogRow = {
  id: string;
  child_id: string;
  reward_pack_id: string | null;
  card_id: string;
  practice_record_id: string | null;
  cards: RewardCard | null;
};

function pickRandomCard(cards: any[]) {
  if (!cards.length) return null;
  const index = Math.floor(Math.random() * cards.length);
  return cards[index];
}

async function getDefaultChildId() {
  const client = supabase;
  if (!client) return null;
  const { data, error } = await client
    .from('children')
    .select('id')
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle();
  if (error || !data?.id) return null;
  return data.id as string;
}

export async function drawDailyReward(formData?: FormData): Promise<RewardDrawResult> {
  const client = supabase;

  if (!client) {
    return {
      ok: true,
      message: '你找到一張測試卡！已放進你的圖鑑。',
      card: demoCard,
      draw_log_id: 'demo-draw-log',
      is_new: true,
      remaining_stock: null,
      saved_to_inventory: true,
      drawn_now: true,
      demo: true
    };
  }

  const testMode = await isPracticeTestModeAsync();
  const range = getTaipeiTodayRange();
  let practiceRecordId = formData?.get('practice_record_id')?.toString() || null;
  const childId = await getDefaultChildId();
  if (!childId) return { ok: false, message: '目前無法連到卡包，請稍後再試。' };
  if (!testMode || practiceRecordId) {
    let query = client.from('practice_records').select('id, child_id, reward_claimed')
      .eq('child_id', childId).eq('completed', true);
    if (!testMode) query = query.gte('completed_at', range.start).lt('completed_at', range.end);
    if (practiceRecordId) query = query.eq('id', practiceRecordId);
    const { data: record } = await query.order('completed_at', { ascending: false }).limit(1).maybeSingle();
    if (!record) return { ok: false, message: '先完成今天的練習，再來打開卡包。' };
    practiceRecordId = record.id;
    if (record.reward_claimed && testMode) {
      return await getTodayDrawnReward(practiceRecordId) ?? { ok: false, message: '這次練習已經領過卡片囉。' };
    }
  }
  const childIdSafe = childId;
  if (!testMode) {
    const previous = await getTodayDrawnReward();
    if (previous) return previous;
  }

  // Check for pre-selected card from settings
  const { data: settingRow } = await client
    .from('app_settings')
    .select('value')
    .eq('key', 'next_reward_card_id')
    .maybeSingle();

  const nextRewardCardId = settingRow?.value ? String(settingRow.value) : null;

  // Fetch all active cards and owned cards in parallel
  const [{ data: allCardsRaw }, { data: ownedRows }] = await Promise.all([
    client
      .from('cards')
      .select('id, name, card_no, rarity, source_image_url, rendered_card_image_url, description, series:card_series(id, name), category:card_categories(id, name)')
      .eq('is_active', true),
    client
      .from('child_card_inventory')
      .select('card_id')
      .eq('child_id', childIdSafe)
  ]);

  const allCards: RewardCard[] = ((allCardsRaw ?? []) as any[]).map((row) => ({
    id: String(row.id ?? ''),
    name: String(row.name ?? ''),
    card_no: row.card_no ?? null,
    rarity: String(row.rarity ?? 'common'),
    source_image_url: row.source_image_url ?? null,
    rendered_card_image_url: row.rendered_card_image_url ?? null,
    description: row.description ?? null,
    series: Array.isArray(row.series) && row.series.length ? { id: String(row.series[0].id), name: String(row.series[0].name) } : null,
    category: Array.isArray(row.category) && row.category.length ? { id: String(row.category[0].id), name: String(row.category[0].name) } : null
  }));

  const ownedCardIds = new Set(
    (ownedRows ?? [])
      .map((row) => row.card_id)
      .filter((id): id is string => Boolean(id))
  );

  let selectedCard: RewardCard | null = null;

  if (nextRewardCardId) {
    // Try to draw the pre-selected card if it exists and is still pending
    const selectedFromAll = allCards.find((card) => card.id === nextRewardCardId);
    if (selectedFromAll && !ownedCardIds.has(nextRewardCardId)) {
      selectedCard = selectedFromAll;
    }
  }

  if (!selectedCard) {
    // Pick random from pending cards: cards - child_card_inventory
    const pendingCards = allCards.filter((card) => !ownedCardIds.has(card.id));
    if (!pendingCards.length) {
      return { ok: false, message: '目前沒有待抽卡，請家長先新增卡片。' };
    }
    selectedCard = pickRandomCard(pendingCards) ?? null;
  }

  if (!selectedCard?.id) {
    return { ok: false, message: '抽卡失敗，請稍後再試。' };
  }

  const selectedCardId = selectedCard.id;

  // A shared primary key lets simultaneous submissions converge on the same draw.
  const claim = testMode ? practiceRecordId : range.start;
  const id = claim ? createHash('sha256').update(childIdSafe + ':' + claim).digest('hex').slice(0, 32) : undefined;
  const payload = { ...(id ? { id } : {}), child_id: childIdSafe, card_id: selectedCardId, practice_record_id: practiceRecordId };
  const insert = (packId: string | null) => client.from('reward_draw_logs')
    .insert({ ...payload, reward_pack_id: packId }).select('id').single();
  let packId: string | null = null;
  let log = await insert(packId);
  if (log.error?.code === '23502' && log.error.message.includes('reward_pack_id')) {
    const { data: pack } = await client.from('reward_packs').select('id').eq('draw_type', 'daily')
      .eq('is_active', true).order('created_at').limit(1).maybeSingle();
    if (!pack) return { ok: false, message: '請家長先設定每日卡包。' };
    packId = pack.id;
    log = await insert(packId);
  }
  if (log.error?.code === '23505') {
    return await getTodayDrawnReward(testMode ? practiceRecordId : null)
      ?? { ok: false, message: '卡片正在收入圖鑑，請重新開啟今日獎勵。' };
  }
  if (!log.data || log.error) return { ok: false, message: '抽卡還沒存好，請再試一次。' };
  const drawLogId = log.data.id;
  const saved = await storeRewardCard(childIdSafe, selectedCardId, packId, practiceRecordId);
  if (selectedCardId === nextRewardCardId) {
    await client.from('app_settings').delete().eq('key', 'next_reward_card_id').eq('value', nextRewardCardId);
  }

  if (practiceRecordId) {
    await client.from('practice_records').update({ reward_claimed: true }).eq('id', practiceRecordId);
  }

  try { revalidatePath('/parent/dashboard'); } catch (e) { console.error('[drawDailyReward] revalidatePath /parent/dashboard failed', e); }
  try { revalidatePath('/parent/cards'); } catch (e) { console.error('[drawDailyReward] revalidatePath /parent/cards failed', e); }
  try { revalidatePath('/collection'); } catch (e) { console.error('[drawDailyReward] revalidatePath /collection failed', e); }
  try { revalidatePath('/reward'); } catch (e) { console.error('[drawDailyReward] revalidatePath /reward failed', e); }

  return {
    ok: true,
    message: saved ? '你找到新朋友了！已放進你的圖鑑。' : '你抽到一張新卡！圖鑑暫時儲存失敗，請再試一次。',
    card: selectedCard,
    draw_log_id: drawLogId,
    is_new: true,
    remaining_stock: null,
    saved_to_inventory: Boolean(saved),
    drawn_now: true
  };
}
