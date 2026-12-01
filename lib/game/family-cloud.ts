import { familyClient } from './family-client';
import type { FamilyCard, FamilyView } from './family';
import { getTaipeiTodayString } from '@/lib/utils/timezone';

const MODE = 'star-family-owner';
const deviceKeys = ['star-game-v5-state','star-map-progress','star-family-difficulty','star-family-lesson'];
export function cloudOwner() { return typeof window !== 'undefined' && localStorage.getItem(MODE) || ''; }
export function activateFamily(owner:string) {
  if (!cloudOwner()) for(const key of deviceKeys) {
    const value=localStorage.getItem(key);
    if(value !== null)localStorage.setItem('device-backup:'+key,value);
    else localStorage.removeItem('device-backup:'+key);
  }
  if(cloudOwner()!==owner) for(const key of deviceKeys)localStorage.removeItem(key);
  localStorage.setItem(MODE,owner);
}
export async function leaveFamily() {
  const {error}=await familyClient.auth.signOut({scope:'local'});if(error)throw error;
  for(const key of deviceKeys){
    const value=localStorage.getItem('device-backup:'+key);
    if(value===null)localStorage.removeItem(key);else localStorage.setItem(key,value);
    localStorage.removeItem('device-backup:'+key);
  }
  localStorage.removeItem(MODE);
}
export type CloudHome = {owner:string;difficulty:object;game:object;stops:number;next_card:string|null;favorite:string|null};
export async function cloudAction<T=CloudHome>(op:string,payload:object={}):Promise<T>{
  const {data,error}=await familyClient.rpc('star_family_action',{op,payload});
  if(error)throw Error(error.message);
  return data as T;
}
export function mirrorHome(home:CloudHome){
  if(home.owner!==cloudOwner())throw Error('請重新登入家庭帳號。');
  localStorage.setItem(deviceKeys[0],JSON.stringify(home.game));
  localStorage.setItem(deviceKeys[1],JSON.stringify({completed:Array.from({length:home.stops},(_,i)=>i)}));
  localStorage.setItem(deviceKeys[2],JSON.stringify(home.difficulty));
  window.dispatchEvent(new Event('star-progress'));
}
export async function changeGame(op:string,payload:object){
  const home=await cloudAction(op,payload);mirrorHome(home);
}
type CardRow={id:string;name:string;series:string;active:boolean;created:string;obtained:string|null};
export async function cloudView():Promise<FamilyView>{
  const home=await cloudAction('home');
  const today=getTaipeiTodayString();
  const [cards,rounds]=await Promise.all([
    familyClient.from('star_cards').select('id,name,series,active,created,obtained').eq('owner',home.owner).order('created',{ascending:false}),
    familyClient.from('star_rounds').select('id,hints,traces').eq('owner',home.owner).eq('day',today)
  ]);
  if(cards.error||rounds.error)throw Error(cards.error?.message||rounds.error?.message);
  const rows=(cards.data??[]) as CardRow[];
  return {cards:rows.map(c=>({...c,created:Date.parse(c.created),obtained:c.obtained??undefined,image:home.owner+'/'+c.id})),
    today:{date:today,rounds:rounds.data!.map(r=>r.id),hints:rounds.data!.flatMap(r=>r.hints),traces:rounds.data!.reduce((v,r)=>v+r.traces,0),card:rows.find(c=>c.obtained===today)?.id},
    next:home.next_card??undefined,favorite:home.favorite??undefined};
}
export async function uploadCloudCards(cards:FamilyCard[]){
  const bucket=familyClient.storage.from('star-family-cards');
  for(const card of cards){
    if(typeof card.image==='string')throw Error('請重新選擇原圖。');
    const path=cloudOwner()+'/'+card.id;
    const {error}=await bucket.upload(path,card.image,{contentType:card.image.type,upsert:false});
    if(error && !('statusCode' in error && Number(error.statusCode)===409) && !/already exists/i.test(error.message))throw Error(error.message);
  }
  await cloudAction('upload',{cards:cards.map(({id,name,series})=>({id,name,series}))});
}
