'use client';

import { useState } from 'react';
import Link from 'next/link';
import { completeAdventureNode, BOSS_NODES } from '@/lib/actions/map';
import { addStars, addBossWin } from '@/lib/game/state';
import { STAGES } from '@/lib/game/family';
import { BOPOMOFO_KEYWORDS, ENGLISH_KEYWORDS } from '@/lib/services/question-validator';
import { cloudOwner,changeGame } from '@/lib/game/family-cloud';
import { ForestChallenge } from './ForestChallenge';

export function BossBattle({ nodeIndex, seconds }: { nodeIndex: number; seconds: number }) {
  const [index, setIndex] = useState(0);
  const [error,setError]=useState('');
  const entries = Object.entries((index + nodeIndex) % 2 ? ENGLISH_KEYWORDS : BOPOMOFO_KEYWORDS);
  const start = (nodeIndex + index * 3) % entries.length;
  const [symbol,words] = entries[start];
  const count = nodeIndex === 2 ? 2 : 3;
  const options = Array.from({length:count},(_,i)=>entries[(start + i) % entries.length][0]);
  const turn = (nodeIndex + index) % count;
  const shuffled = [...options.slice(turn), ...options.slice(0,turn)];
  return <section className="boss-stage"><h1 className="boss-title">{nodeIndex===9?'星光挑戰':STAGES[nodeIndex]}</h1>
    <div className="paper centered"><strong>{index===3?'守護者讓出了道路！':'點亮守護者的三盞燈'}</strong>
    <progress aria-label="守護者剩餘體力" max={3} value={3-index}/><p>守護者體力 {3-index} / 3</p></div>
    {index < 3 ? <ForestChallenge key={index} word={words[0]} symbol={symbol} options={shuffled} seconds={seconds} onWin={async()=>{
      try{
      if(index===2 && BOSS_NODES.has(nodeIndex)){
        if(cloudOwner())await changeGame('stop',{index:nodeIndex,receipt:'forest-stop-'+nodeIndex});
        else if(completeAdventureNode(nodeIndex)){addStars(2);addBossWin();}
      }
      setIndex(index+1);
      }catch{setError('無法儲存，請回地圖後重試。');}
    }}/> : <Link className="sun-btn" href="/adventure">回到冒險地圖</Link>}
  <p role="alert">{error}</p></section>;
}
