'use client';

import { useEffect, useRef, useState } from 'react';
import { say } from '@/lib/game/lessons';

import { FriendPicture } from './FriendPicture';
import type { PictureId } from '@/lib/game/picture-friends';
export function ForestChallenge({ word, symbol, options, seconds, onWin, picture }: {
  picture?: PictureId; word: string; symbol: string; options: string[]; seconds: number; onWin: () => void;
}) {
  const [phase, setPhase] = useState<'ready'|'voice'|'answer'|'retry'>('ready');
  const [remaining, setRemaining] = useState(seconds);
  const [retries, setRetries] = useState(0);
  const alive = useRef(true);
  const answered = useRef(false);
  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; window.speechSynthesis?.cancel(); };
  }, []);
  useEffect(() => {
    if (phase !== 'answer' || !seconds) return;
    const deadline = Date.now() + seconds * 1000;
    const timer = window.setInterval(() => {
      const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setRemaining(left);
      if (!left && !answered.current) {
        answered.current = true;
        setRetries(n => n + 1);
        setPhase('retry');
      }
    }, 120);
    return () => window.clearInterval(timer);
  }, [phase, seconds]);

  function listen() {
    answered.current = false;
    setRemaining(seconds);
    setPhase('voice');
    say(word, /^[A-Z]/i.test(word) ? 'en-US' : 'zh-TW', () => {
      if (alive.current) setPhase(p => p === 'voice' ? 'answer' : p);
    });
  }
  return <div className="paper centered">{picture && <div className="challenge-picture"><FriendPicture id={picture}/></div>}<h2>「{word}」的開頭是哪一個？</h2>
    {phase === 'answer' ? <>
      <p>{seconds ? '剩下 ' + remaining + ' 秒' : '慢慢選，不限時'}</p>
      <div className="practice-options-grid">{options.map(option => <button key={option} className="practice-option" onClick={() => {
        if (answered.current) return;
        answered.current = true;
        if (option === symbol) onWin();
        else { setRetries(n => n + 1); setPhase('retry'); }
      }}>{option}</button>)}</div></> :
      phase === 'voice' ? <button className="leaf-btn" onClick={() => { window.speechSynthesis?.cancel(); setPhase('answer'); }}>略過語音，開始作答</button> :
      <>{phase === 'retry' && <p>{retries >= 2 ? '小光獸指給你看：' + symbol : '小光獸陪你再聽一次。'}</p>}
      <button className="sun-btn" onClick={listen}>{phase === 'retry' ? '再試一次' : '聽題目'}</button></>}
  </div>;
}
