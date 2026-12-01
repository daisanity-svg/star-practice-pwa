import { getTaipeiTodayString } from '@/lib/utils/timezone';
import type { ChildCardInventoryItem, RewardCard, RewardDrawResult } from '@/lib/types';

const PREFIX = 'star-device-card:';
export const DEVICE_PRACTICE = 'star-device-practice-day';
const names = ['紅色小車', '月亮小兔', '森林小熊', '星光列車', '彩虹小魚', '太陽飛機', '花園蝴蝶'];
const pictures = ['🚗', '🐇', '🐻', '🚂', '🐠', '✈️', '🦋'];

function deviceCard(index: number): RewardCard {
  return { id: 'device-' + index, name: names[index], rarity: 'common', description: pictures[index] };
}

export function finishDevicePractice() {
  const day = getTaipeiTodayString();
  localStorage.setItem(DEVICE_PRACTICE, day);
  return 'device-' + day;
}

export function getDeviceInventory(): ChildCardInventoryItem[] {
  const rows: ChildCardInventoryItem[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key?.startsWith(PREFIX)) continue;
    const index = Number(localStorage.getItem(key));
    if (!Number.isInteger(index) || !names[index]) continue;
    rows.push({ id: key, card: deviceCard(index), quantity: 1, obtained_at: key.slice(PREFIX.length) + 'T12:00:00+08:00' });
  }
  return rows.sort((a, b) => b.obtained_at.localeCompare(a.obtained_at));
}

export function deviceReward(draw: boolean): RewardDrawResult | null {
  const day = getTaipeiTodayString();
  const key = PREFIX + day;
  const previous = localStorage.getItem(key);
  if (previous === null && localStorage.getItem(DEVICE_PRACTICE) !== day) {
    return { ok: false, message: '先完成今天的五題練習，再來找新朋友。' };
  }
  if (previous === null && !draw) return null;
  let index = Number(previous);
  if (previous === null) {
    const owned = new Set(getDeviceInventory().map(row => row.card?.id));
    const available = names.map((_, i) => i).filter(i => !owned.has('device-' + i));
    if (!available.length) return { ok: false, message: '本機的七位朋友都已經收集到了！' };
    const seed = Number(day.replaceAll('-', ''));
    index = available[seed % available.length];
    localStorage.setItem(key, String(index));
  }
  return { ok: true, card: deviceCard(index), message: '已收到這台裝置的收納包。', drawn_now: previous === null, saved_to_inventory: true };
}
