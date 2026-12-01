'use client';

import { useEffect, useState } from 'react';
import { cloudOwner, changeGame } from '@/lib/game/family-cloud';
import { STAGES, stageTime, difficulty, DIFFICULTY_KEY } from '@/lib/game/family';
import { useStoredValue } from '@/lib/game/use-stored-state';
import { completeAdventureNode } from '@/lib/actions/map';
import { pictureFriends, type PictureId } from '@/lib/game/picture-friends';
import { say } from '@/lib/game/lessons';
import { ForestChallenge } from './ForestChallenge';
import { FriendPicture, ListenIcon } from './FriendPicture';

export function AdventureMatch({ index, onLeave }: { index: number; onLeave: () => void }) {
  const seconds = stageTime(index, difficulty(useStoredValue(DIFFICULTY_KEY)));
  const friends = pictureFriends(index);
  const [step, setStep] = useState(0);
  const [choice, setChoice] = useState<PictureId | null>(null);
  const [challenge, setChallenge] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const target = friends[step];
  const correct = choice === target.id;
  // Keep the pictures in place as the child moves on to the next sound.
  const options = [...friends.slice(1), friends[0]];
  useEffect(() => () => window.speechSynthesis?.cancel(), []);

  async function finish() {
    if (saving) return;
    setSaving(true);
    try {
      if (cloudOwner()) await changeGame('stop', { index, receipt: 'forest-stop-' + index });
      else completeAdventureNode(index);
      onLeave();
    } catch { setError('進度還沒存好。'); setSaving(false); }
  }

  function next() {
    if (step + 1 === friends.length) {
      if (index === 9) void finish(); else setChallenge(true);
    } else {
      const upcoming = friends[step + 1];
      setStep(step + 1);
      setChoice(null);
      say(upcoming.word, upcoming.lang);
    }
  }

  if (challenge) return <><ForestChallenge word={friends[0].word} picture={friends[0].id}
    symbol={friends[0].symbol} options={options.map(f => f.symbol)} seconds={seconds} onWin={finish}/>
    {error && <button className="leaf-btn" disabled={saving} onClick={()=>void finish()}>{error} 再試一次</button>}</>;

  return <section className="practice-question-card picture-match">
    <header><h1>第 {index + 1} 關・{STAGES[index]}</h1><span>{step + 1} / {friends.length}</span></header>
    <div className="picture-cue">
      <span className="cue-symbol">{target.symbol}</span>
      <div><h2>找一找，哪張圖是{target.word}？</h2>
        <button className="listen-friend" onClick={() => say(target.word, target.lang)}><ListenIcon/>聽一聽</button></div>
      {(step === 0 || (choice && !correct)) && <span className="cue-example"><FriendPicture id={target.id}/></span>}
    </div>
    <div className="friend-options">{options.map(f =>
      <button key={f.id} aria-label={f.word} disabled={correct} className={f.id === choice ? (correct ? 'matched' : 'try-again') : ''}
        onClick={() => { setChoice(f.id); say(f.word, f.lang); }}>
        <FriendPicture id={f.id}/><span>{f.word}</span>
      </button>)}</div>
    <p role="status">{correct ? '找到了！' : choice ? '再聽一次，看看小圖。' : '聽聲音，點一下圖片。'}</p>
    {correct && <button className="practice-next-btn" onClick={next} disabled={saving}>
      {step+1 < friends.length ? '找下一個' : index===9 ? '點亮星光樹' : '和夥伴一起過關'}</button>}
    {error && <p role="alert">{error}</p>}
    <button className="practice-listen-btn" onClick={onLeave}>回到冒險地圖</button>
  </section>;
}
