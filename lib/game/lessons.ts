import type { GeneratedQuestion } from '@/lib/types';
import { BOPOMOFO_KEYWORDS, ENGLISH_KEYWORDS } from '@/lib/services/question-validator';
import type { Difficulty } from './family';
export type Lesson = { id:string; questions:GeneratedQuestion[]; settings:Difficulty; index:number; mistakes:string[]; traced:number; selected:string|null; missed:boolean };
export const LESSON_KEY='star-family-lesson';
function shuffled<T>(items:T[]) {
  const copy=[...items];
  for(let i=copy.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [copy[i],copy[j]]=[copy[j],copy[i]]; }
  return copy;
}
export function newLesson(settings:Difficulty):Lesson {
  const id=crypto.randomUUID();
  const used=new Set<string>();
  const questions=Array.from({length:5},(_,i)=>{
    const en=settings.subject==='english' || (settings.subject==='mixed' && i%2===1);
    const bank=en?ENGLISH_KEYWORDS:BOPOMOFO_KEYWORDS;
    const symbols=Object.keys(bank);
    const symbol=shuffled(symbols.filter(s=>!used.has(s)))[0]; used.add(symbol);
    const word=shuffled(bank[symbol])[0];
    const trace=i===3;
    const adjacent=symbols.filter(s=>s!==symbol).sort((a,b)=>Math.abs(symbols.indexOf(a)-symbols.indexOf(symbol))-Math.abs(symbols.indexOf(b)-symbols.indexOf(symbol)));
    const alternatives=settings.similar?adjacent:shuffled(adjacent);
    return {id:id+'-'+i,order_index:i+1,learning_item_id:symbol,practice_mode:trace?'tracing':i===2?'listening':'choice',
      question_text:trace?'沿著淡色筆畫描一描 '+symbol:'「'+word+'」的開頭是哪一個？',
      options:trace?[symbol]:shuffled([symbol,...alternatives.slice(0,settings.choices-1)]),correct_answer:[symbol],
      learning_item:{id:symbol,content:symbol,display_text:word,type:en?'english_uppercase' as const:'bopomofo_initial' as const},
      memory_hook:{id:symbol,keyword:word,sentence:word+' 的開頭是 '+symbol}};
  });
  return {id,questions,settings,index:0,mistakes:[],traced:0,selected:null,missed:false};
}
export function say(text:string,lang='zh-TW',done?:()=>void){
  if (!window.speechSynthesis){done?.();return;}
  window.speechSynthesis.cancel();
  const voice=new SpeechSynthesisUtterance(text); voice.lang=lang;voice.rate=.78;
  let finished=false;
  const settle=()=>{if(!finished){finished=true;done?.();}};
  voice.onend=settle;voice.onerror=settle;window.speechSynthesis.speak(voice);
}
