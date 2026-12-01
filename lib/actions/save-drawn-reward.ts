'use server';

import { revalidatePath } from 'next/cache';
import { storeRewardCard } from '@/lib/data/store-reward-card';
import { supabase } from '@/lib/supabase';
import type { RewardCard, SaveRewardResult } from '@/lib/types';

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

export async function saveDrawnRewardToInventory(formData?: FormData): Promise<SaveRewardResult> {
  try {
    const client = supabase;
    if (!client) {
      return {
        ok: true,
        message: '測試卡已儲存到收納包。',
        card: demoCard,
        is_new: true,
        saved_to_inventory: true,
        demo: true
      };
    }

    const drawLogId = formData?.get('draw_log_id')?.toString() || null;
    if (!drawLogId) {
      return { ok: false, message: '找不到抽卡紀錄，請重新打開卡包。' };
    }

    const { data, error } = await client
      .from('reward_draw_logs')
      .select(
        `
        id,
        child_id,
        reward_pack_id,
        card_id,
        practice_record_id,
        cards:cards(
          id,
          name,
          card_no,
          rarity,
          source_image_url,
          rendered_card_image_url,
          description,
          series:card_series(id, name),
          category:card_categories(id, name)
        )
      `
      )
      .eq('id', drawLogId)
      .maybeSingle();

    if (error || !data?.id) {
      return { ok: false, message: '找不到這次抽到的卡，請重新抽一次。' };
    }

    const row = data as unknown as DrawLogRow;
    if (!await storeRewardCard(row.child_id, row.card_id, row.reward_pack_id, row.practice_record_id)) {
      return { ok: false, message: '儲存到圖鑑失敗，請再試一次。' };
    }

    try { revalidatePath('/collection'); } catch (e) { console.error('[saveDrawnRewardToInventory] revalidatePath /collection failed', e); }
    try { revalidatePath('/'); } catch (e) { console.error('[saveDrawnRewardToInventory] revalidatePath / failed', e); }
    try { revalidatePath('/parent/dashboard'); } catch (e) { console.error('[saveDrawnRewardToInventory] revalidatePath /parent/dashboard failed', e); }

    return {
      ok: true,
      message: '已儲存到收納包！之後可以隨時回來看。',
      card: row.cards ?? undefined,

      saved_to_inventory: true
    };
  } catch (error) {
    console.error('[saveDrawnRewardToInventory] 未預期錯誤', error);
    return { ok: false, message: '儲存到圖鑑時發生未預期錯誤，請再試一次。' };
  }
}
