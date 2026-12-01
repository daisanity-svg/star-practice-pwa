'use client';
import { useCallback,useEffect,useRef,useState } from 'react';
import Link from 'next/link';
import { LESSON_KEY,newLesson,say,type Lesson } from '@/lib/game/lessons';
import { difficulty,DIFFICULTY_KEY,familyView,recordRound } from '@/lib/game/family';
import { creditQuestion,GAME_STATE_KEY,migrateGameState } from '@/lib/game/state';
import { useStoredValue } from '@/lib/game/use-stored-state';
import { PetAvatar } from './PetAvatar';
import { cloudOwner,changeGame } from '@/lib/game/family-cloud';
import { TracingPad } from './TracingPad';

export function PracticeRunner(){
  const [round,setRound]=useState<Lesson|null>(null),[finished,setFinished]=useState(false);
  const [cardReady,setCardReady]=useState(false),[error,setError]=useState(''),[busy,setBusy]=useState(false);
  const guard=useRef(false);
  const game=migrateGameState(useStoredValue(GAME_STATE_KEY));
  function save(r:Lesson){localStorage.setItem(LESSON_KEY,JSON.stringify(r));setRound(r);}
  const begin=useCallback(()=>{save(newLesson(difficulty(localStorage.getItem(DIFFICULTY_KEY))));setFinished(false);setCardReady(false);},[]);
  useEffect(()=>{const frame=requestAnimationFrame(()=>{
    try{const raw=localStorage.getItem(LESSON_KEY);const r=raw?JSON.parse(raw) as Lesson:null;
      if(r?.questions?.length===5 && r.index>=0 && r.index<5)setRound(r);else begin();}
    catch{setError('請允許瀏覽器儲存遊戲進度，再重新整理。');}
  });return()=>cancelAnimationFrame(frame);},[begin]);
  if(!round)return <section className="paper">{error||'小光獸正在準備題目…'}</section>;
  const q=round.questions[round.index],target=q.correct_answer[0],trace=q.practice_mode==='tracing';
  const correct=round.selected===target;
  function choose(value:string){
    if(!round||correct||busy)return;
    save({...round,selected:value,missed:round.missed||value!==target});
  }
  async function advance(){
    if(!round||!correct||guard.current)return;
    guard.current=true;setBusy(true);setError('');
    try{
      const final=round.index===4;
      const mistakes=round.missed?[...round.mistakes,q.memory_hook?.keyword??target]:round.mistakes;
      const traced=round.traced+(trace?1:0);
      if(final)await recordRound(round.id,mistakes,traced);
      if(cloudOwner())await changeGame('credit',{receipt:q.id,final});else creditQuestion(q.id,final);
      if(final){
        const v=await familyView();
        setCardReady(!v.today.card && v.cards.some(c=>c.active&&!c.obtained));
        localStorage.removeItem(LESSON_KEY);setFinished(true);
      }else save({...round,index:round.index+1,selected:null,missed:false,mistakes,traced});
    }catch{setError('進度還沒存好，請再按一次。');}finally{guard.current=false;setBusy(false);}
  }
  if(finished)return <section className="paper centered"><div className="pet-portrait"><PetAvatar growthLevel={game.growthLevel}/></div><h1>今天又一起走了一段！</h1>
    <p>完成五個任務 · 5 能量 · 2 星星幣</p>{cardReady&&<Link className="sun-btn" href="/reward">打開今天的卡片</Link>}
    <Link href="/pet" className="leaf-btn">回家餵小光獸</Link><button className="soft-btn" onClick={begin}>再玩一輪</button></section>;
  return <section className="lesson-play">
    <div className="lesson-body">
      <div className="lesson-line">
        <PetAvatar growthLevel={game.growthLevel}/>
        <strong>一起找朋友</strong>
        <span>第 {round.index+1} / 5 題</span>
      </div>
      <div className="practice-question-card lesson-prompt">
        <h1 className="practice-question-text">{q.question_text}</h1>
        {round.settings.repeat && <button className="practice-listen-btn" onClick={()=>say(q.memory_hook?.keyword??target,q.learning_item?.type.includes('english')?'en-US':'zh-TW')}>再聽一次</button>}
        {round.missed && round.settings.hint && <p aria-live="polite">{q.memory_hook?.sentence}</p>}
      </div>
      {trace
        ? <TracingPad key={q.id} symbol={target} done={correct} onDone={()=>choose(target)}/>
        : <div className="practice-options-grid">{q.options.map(v=>
          <button key={v} className={'practice-option '+(round.selected===v?(correct?'is-correct':'is-wrong'):'')} onClick={()=>choose(v)}>{v}</button>
        )}</div>}
    </div>
    <footer className="lesson-footer">
      <p className="feedback-line" role="status">{round.selected && (correct?'找到朋友了！':'再試一次，小光獸陪你。')}</p>
      {error && <p role="alert">{error}</p>}
      <button className="practice-next-btn" disabled={!correct||busy} onClick={()=>void advance()}>{round.index===4?'完成這一輪':'下一題'}</button>
    </footer>
  </section>;
}
