import { getTaipeiTodayString } from '@/lib/utils/timezone';

export const GAME_STATE_KEY = 'star-game-v5-state';

export type PetMood = 'happy' | 'curious' | 'sleepy' | 'excited';

export type GameState = {
  stateVersion: number;
  practiceReceipts: string[];
  stars: number;
  energy: number;
  growthLevel: number;
  intimacyLevel: number;
  intimacyPoints: number;
  petMood: PetMood;
  todayPracticeCount: number;
  bossWins: number;
  unlockedWorlds: string[];
  lastPracticeDate: string | null;
  lastDrawDate: string | null;
  feedCount: number;
  playCount: number;
};

export const DEFAULT_GAME_STATE: GameState = {
  stateVersion: 6,
  practiceReceipts: [],
  stars: 0,
  energy: 0,
  growthLevel: 1,
  intimacyLevel: 1,
  intimacyPoints: 0,
  petMood: 'happy',
  todayPracticeCount: 0,
  bossWins: 0,
  unlockedWorlds: ['forest'],
  lastPracticeDate: null,
  lastDrawDate: null,
  feedCount: 0,
  playCount: 0,
};

export function getNextGrowthNeed(level: number): number {
  return [2,3,5][level-1] ?? 10;
}

export function petStage(level: number) {
  const tier=level<=3?0:level<=8?1:level<=15?2:3;
  const step=level-[0,3,8,15][tier];
  const name=['小光蛋','幼光獸','小光獸','大光獸'][tier];
  return {tier,step,name,label:name+'・第 '+step+' 階'};
}
export function creditQuestion(id:string,final:boolean) {
  const state=loadGameState();
  if(state.practiceReceipts.includes(id)) return;
  const day=getTaipeiTodayString();
  const updated={...state,energy:state.energy+1,practiceReceipts:[...state.practiceReceipts.slice(-200),id]};
  if(final){updated.stars+=2;updated.lastPracticeDate=day;updated.todayPracticeCount=state.todayPracticeCount+1;updated.petMood='happy';}
  saveGameState(updated);
}
export function getNextIntimacyNeed(level: number): number {
  return 10;
}

export function migrateGameState(raw: unknown): GameState {
  try {
    const parsed = (typeof raw === 'string' ? JSON.parse(raw) : raw) as Partial<GameState>;
    if (!parsed || (parsed.stateVersion !== 5 && parsed.stateVersion !== 6)) {
      return { ...DEFAULT_GAME_STATE };
    }
    let level=Math.max(1,Math.min(25,parsed.growthLevel??1));
    let feeds=parsed.feedCount??0;
    if(parsed.stateVersion===5){
      feeds+=(level-1)*10;level=1;
      while(level<25 && feeds>=getNextGrowthNeed(level)){feeds-=getNextGrowthNeed(level);level++;}
    }
    return {
      ...DEFAULT_GAME_STATE,
      ...parsed,
      stateVersion:6, growthLevel:level,
      todayPracticeCount: parsed.lastPracticeDate===getTaipeiTodayString()?parsed.todayPracticeCount??0:0,
      feedCount: level===25?0:feeds,
      playCount: parsed.playCount ?? 0,
    };
  } catch {
    return { ...DEFAULT_GAME_STATE };
  }
}

export function loadGameState(): GameState {
  if (typeof window === 'undefined') return DEFAULT_GAME_STATE;
  try {
    const raw = window.localStorage.getItem(GAME_STATE_KEY);
    if (!raw) return DEFAULT_GAME_STATE;
    return migrateGameState(raw);
  } catch {
    return DEFAULT_GAME_STATE;
  }
}

export function saveGameState(state: GameState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(GAME_STATE_KEY, JSON.stringify({ ...state, stateVersion: 6 }));
    window.dispatchEvent(new Event('star-progress'));
  } catch {
    // ignore
  }
}

export function addStars(amount: number): GameState {
  const state = loadGameState();
  const updated = { ...state, stars: Math.max(0, state.stars + amount) };
  saveGameState(updated);
  return updated;
}

export function addEnergy(amount: number): GameState {
  const state = loadGameState();
  const updated = { ...state, energy: Math.max(0, state.energy + amount) };
  saveGameState(updated);
  return updated;
}

export function consumeEnergy(amount: number): GameState {
  const state = loadGameState();
  const updated = { ...state, energy: Math.max(0, state.energy - amount) };
  saveGameState(updated);
  return updated;
}

export function addIntimacyPoints(amount: number): GameState {
  const state = loadGameState();
  let newPoints = state.intimacyPoints + amount;
  let newLevel = state.intimacyLevel;
  while (newPoints >= getNextIntimacyNeed(newLevel)) {
    newPoints -= getNextIntimacyNeed(newLevel);
    newLevel += 1;
  }
  const updated = { ...state, intimacyPoints: newPoints, intimacyLevel: newLevel };
  saveGameState(updated);
  return updated;
}

export function setPetMood(mood: PetMood): GameState {
  const state = loadGameState();
  const updated = { ...state, petMood: mood };
  saveGameState(updated);
  return updated;
}

export function addBossWin(): GameState {
  const state = loadGameState();
  const updated = { ...state, bossWins: state.bossWins + 1 };
  saveGameState(updated);
  return updated;
}

export function unlockWorld(worldId: string): GameState {
  const state = loadGameState();
  if (state.unlockedWorlds.includes(worldId)) return state;
  const updated = { ...state, unlockedWorlds: [...state.unlockedWorlds, worldId] };
  saveGameState(updated);
  return updated;
}

export function incrementPracticeCount(): GameState {
  const state = loadGameState();
  const today = getTaipeiTodayString();
  const updated =
    state.lastPracticeDate === today
      ? { ...state, todayPracticeCount: state.todayPracticeCount + 1 }
      : {
          ...state,
          todayPracticeCount: 1,
          lastPracticeDate: today,
        };
  saveGameState(updated);
  return updated;
}

export function tryGrowPet(): GameState {
  const state = loadGameState();
  const need = getNextGrowthNeed(state.growthLevel);
  if (state.energy < need) return state;
  const updated = {
    ...state,
    growthLevel: state.growthLevel + 1,
    energy: state.energy - need,
  };
  saveGameState(updated);
  return updated;
}

export function feedPet(): GameState {
  const state = loadGameState();
  if (state.energy < 2 || state.growthLevel >= 25) return state;
  const newFeedCount = state.feedCount + 1;
  let newGrowthLevel = state.growthLevel;
  let remaining = newFeedCount;
  if (newFeedCount >= getNextGrowthNeed(newGrowthLevel)) {
    newGrowthLevel += 1;
    remaining = newFeedCount - getNextGrowthNeed(newGrowthLevel - 1);
  }
  const updated = {
    ...state,
    energy: state.energy - 2,
    feedCount: remaining,
    growthLevel: newGrowthLevel,
  };
  saveGameState(updated);
  return updated;
}

export function playWithPet(): GameState {
  const state = loadGameState();
  if (state.stars < 1) return state;
  const newPlayCount = state.playCount + 1;
  let newIntimacyLevel = state.intimacyLevel;
  let remaining = newPlayCount;
  if (newPlayCount >= getNextIntimacyNeed(newIntimacyLevel)) {
    newIntimacyLevel += 1;
    remaining = newPlayCount - getNextIntimacyNeed(newIntimacyLevel - 1);
  }
  const updated = {
    ...state,
    stars: state.stars - 1,
    playCount: remaining,
    intimacyLevel: newIntimacyLevel,
  };
  saveGameState(updated);
  return updated;
}

export function recordDraw(): GameState {
  const state = loadGameState();
  const updated = { ...state, lastDrawDate: getTaipeiTodayString() };
  saveGameState(updated);
  return updated;
}

export function canDrawToday(state: GameState): boolean {
  if (!state.lastDrawDate) return true;
  const today = getTaipeiTodayString();
  return state.lastDrawDate !== today;
}

export function resetGameState(): GameState {
  saveGameState(DEFAULT_GAME_STATE);
  return DEFAULT_GAME_STATE;
}
