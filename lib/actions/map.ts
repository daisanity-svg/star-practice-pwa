export const STORAGE_KEY = 'star-map-progress';
export const NODE_COUNT = 10;
export const BOSS_NODES = new Set([2, 5, 8]);

export type MapProgress = {
  current: number;
  completed: number[];
  bossHp: Record<number, number>;
};

export function readMap(raw: string | null): MapProgress {
  const empty = { current: 0, completed: [], bossHp: {} };
  if (!raw) return empty;
  try {
    const parsed = JSON.parse(raw);
    const completed = [...new Set<number>((Array.isArray(parsed.completed) ? parsed.completed : [])
      .filter((i: number) => Number.isInteger(i) && i >= 0 && i < NODE_COUNT))];
    let current = 0;
    while (current < NODE_COUNT && completed.includes(current)) current++;
    return { current, completed, bossHp: parsed.bossHp ?? {} };
  } catch { return empty; }
}

export function completeAdventureNode(index: number) {
  const progress = readMap(window.localStorage.getItem(STORAGE_KEY));
  if (index !== progress.current || index >= NODE_COUNT) return false;
  progress.completed.push(index);
  const next = readMap(JSON.stringify(progress));
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  window.dispatchEvent(new Event('star-progress'));
  return true;
}
