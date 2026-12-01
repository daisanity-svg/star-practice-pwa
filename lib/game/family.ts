import { readCardImage } from './card-image';
import { cloudOwner,cloudAction,cloudView,uploadCloudCards } from './family-cloud';
import { getTaipeiTodayString } from '@/lib/utils/timezone';

export type Difficulty = {
  subject: 'mixed' | 'english' | 'zhuyin';
  choices: number;
  hint: boolean;
  similar: boolean;
  repeat: boolean;
  timer: 'route' | 'ten' | 'off';
  overrides: Record<number, number>;
};
export const DEFAULT_DIFFICULTY: Difficulty = {
  subject: 'mixed', choices: 3, hint: true, similar: false, repeat: true, timer: 'route', overrides: {}
};
export const DIFFICULTY_KEY = 'star-family-difficulty';
export function difficulty(raw: string | null): Difficulty {
  try { return { ...DEFAULT_DIFFICULTY, ...JSON.parse(raw || '{}') }; } catch { return DEFAULT_DIFFICULTY; }
}
export function stageTime(index: number, settings: Difficulty) {
  if (settings.timer === 'off') return 0;
  return settings.overrides[index] ?? (settings.timer === 'ten' ? 10 : [10,10,10,9,9,8,8,7,6,0][index] ?? 10);
}
export const STAGES = ['晨光小徑','溪邊腳印','森林守門員','小木橋','花田岔路','樹洞守衛','螢火山洞','月光石階','山頂守護者','星光樹'];
export type FamilyCard = { id: string; name: string; series: string; image: Blob | string; active: boolean; created: number; obtained?: string };
export type Day = { date: string; rounds: string[]; hints: string[]; traces: number; card?: string };
export type FamilyView = { cards: FamilyCard[]; today: Day; next?: string; favorite?: string };
type Choice = { key: string; value: string };
const dayKey = () => getTaipeiTodayString();
const freshDay = (date: string): Day => ({date, rounds: [], hints: [], traces: 0});
let opening: Promise<IDBDatabase> | undefined;
function database() {
  if (!opening) opening = new Promise<IDBDatabase>((resolve,reject) => {
    const request = indexedDB.open('star-family-home', 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      db.createObjectStore('cards',{keyPath:'id'});
      db.createObjectStore('days',{keyPath:'date'});
      db.createObjectStore('prefs',{keyPath:'key'});
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => { opening = undefined; reject(request.error); };
  });
  return opening;
}
function get<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve,reject) => { req.onsuccess=()=>resolve(req.result); req.onerror=()=>reject(req.error); });
}
async function transaction<T>(mode: IDBTransactionMode, work: (tx: IDBTransaction)=>Promise<T>) {
  const db = await database();
  const tx = db.transaction(['cards','days','prefs'],mode);
  const finished = new Promise<void>((resolve,reject) => {
    tx.oncomplete = () => resolve(); tx.onabort = () => reject(tx.error ?? Error('儲存中斷'));
  });
  try { const [value] = await Promise.all([work(tx),finished]); return value; }
  catch (error) { try { tx.abort(); } catch {} throw error; }
}
// Only the claimed card matching the reported photo filename and date is renamed.
async function correctLocalCardName(cards: FamilyCard[]) {
  const candidates = cards.filter(c => c.obtained === '2026-12-01' && /^[a-f0-9-]{36}$/i.test(c.name));
  for (const card of candidates) {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(card.name.toUpperCase()));
    const fingerprint = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2,'0')).join('');
    if (fingerprint !== 'be68877b3f6ed817037c1badb95cb821c840a46ee88ffd7973ee92f83658fb75') continue;
    await transaction('readwrite', async tx => {
      const store = tx.objectStore('cards');
      const current: FamilyCard | undefined = await get(store.get(card.id));
      if (current?.name === card.name && current.obtained === card.obtained) {
        await get(tx.objectStore('prefs').put({key:'card-name:'+card.id,value:'Tobot P'}));
        card.name = 'Tobot P';
      } else if (current) card.name = current.name;
    });
  }
}
export function familyView() {
  if(cloudOwner())return cloudView();
  const date = dayKey();
  return transaction('readonly',async tx => {
    const cards: FamilyCard[] = await get(tx.objectStore('cards').getAll());
    const day: Day = await get(tx.objectStore('days').get(date)) ?? freshDay(date);
    const prefs: Choice[] = await get(tx.objectStore('prefs').getAll());
    const names = new Map(prefs.map(p => [p.key, p.value]));
    for (const card of cards) card.name = names.get('card-name:'+card.id) ?? card.name;
    return {cards: cards.sort((a,b)=>b.created-a.created),today:day,
      next:prefs.find(p=>p.key==='next')?.value, favorite:prefs.find(p=>p.key==='favorite')?.value};
  }).then(async view => { await correctLocalCardName(view.cards); return view; });
}
export async function addFamilyCards(cards: FamilyCard[]) {
  if(cloudOwner())return uploadCloudCards(cards);
  const stored = await Promise.all(cards.map(async card => ({
    ...card, image: typeof card.image === 'string' ? card.image : await readCardImage(card.image)
  })));
  return transaction('readwrite',async tx => { for(const card of stored) await get(tx.objectStore('cards').add(card)); });
}
export async function restoreLocalPhoto(id: string, original: Blob) {
  const image = await readCardImage(original);
  return transaction('readwrite', async tx => {
    const cards = tx.objectStore('cards');
    const card: FamilyCard | undefined = await get(cards.get(id));
    if (!card?.obtained) throw Error('請先選一張已收藏的卡。');
    await get(cards.put({...card,image}));
  });
}
export function setCardChoice(key: 'next'|'favorite',id:string) {
  if(cloudOwner())return cloudAction(key,{id});
  return transaction('readwrite',async tx => {
    const card: FamilyCard | undefined = await get(tx.objectStore('cards').get(id));
    if (!card || (key==='next' ? !card.active || card.obtained : !card.obtained)) throw Error('卡片狀態已變更');
    await get(tx.objectStore('prefs').put({key,value:id}));
  });
}
export function toggleFamilyCard(id:string) {
  if(cloudOwner())return cloudAction('toggle',{id});
  return transaction('readwrite',async tx => {
    const store = tx.objectStore('cards');
    const card: FamilyCard | undefined = await get(store.get(id));
    if (!card || card.obtained) return;
    await get(store.put({...card, active:!card.active}));
    const prefs=tx.objectStore('prefs');
    if ((await get(prefs.get('next')))?.value===id) await get(prefs.delete('next'));
  });
}
export function recordRound(id:string,hints:string[],traces:number) {
  if(cloudOwner())return cloudAction('round',{id,hints,traces});
  const date=dayKey();
  return transaction('readwrite',async tx => {
    const store=tx.objectStore('days');
    const previous: Day[] = await get(store.getAll());
    const completed=previous.find(d=>d.rounds.includes(id));
    if (completed) return completed.date;
    const day=previous.find(d=>d.date===date) ?? freshDay(date);
    day.rounds.push(id); day.hints.push(...hints); day.traces+=traces;
    await get(store.put(day)); return date;
  });
}
export function claimCard() {
  if(cloudOwner())return cloudAction<string>('claim');
  const date=dayKey();
  return transaction('readwrite',async tx => {
    const days=tx.objectStore('days'), cards=tx.objectStore('cards'), prefs=tx.objectStore('prefs');
    const day: Day | undefined=await get(days.get(date));
    if (!day?.rounds.length) throw Error('先陪小光獸完成一輪練習。');
    if (day.card) return day.card;
    const eligible=(await get<FamilyCard[]>(cards.getAll())).filter(c=>c.active && !c.obtained);
    if (!eligible.length) throw Error('今天的練習已記下，補卡後就能領。');
    const next=await get(prefs.get('next'));
    const card=eligible.find(c=>c.id===next?.value) ?? eligible[Math.floor(Math.random()*eligible.length)];
    await get(cards.put({...card,obtained:date}));
    await get(days.put({...day,card:card.id}));
    if (card.id===next?.value) await get(prefs.delete('next'));
    return card.id;
  });
}
