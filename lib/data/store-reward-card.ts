import { supabase } from '@/lib/supabase';

export async function storeRewardCard(childId: string, cardId: string, packId: string | null, recordId: string | null) {
  if (!supabase) return false;
  const { error } = await supabase.from('child_card_inventory').upsert({
    child_id: childId,
    card_id: cardId,
    quantity: 1,
    obtained_from_pack_id: packId,
    obtained_from_practice_record_id: recordId
  }, { onConflict: 'child_id,card_id', ignoreDuplicates: true });
  return !error;
}
