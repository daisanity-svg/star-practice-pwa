'use client';

import { useRef, useState } from 'react';
import { BOPOMOFO_KEYWORDS, ENGLISH_KEYWORDS } from '@/lib/services/question-validator';
import { completeAdventureNode } from '@/lib/actions/map';

export function AdventureMatch({ index, onLeave }: { index: number; onLeave: () => void }) {
  const letters = Object.entries(ENGLISH_KEYWORDS);
  const sounds = Object.entries(BOPOMOFO_KEYWORDS);
  const pairs = [sounds[index * 2 % sounds.length], letters[index], sounds[(index * 2 + 1) % sounds.length]];
  const [selected, setSelected] = useState<string | null>(null);
  const [matched, setMatched] = useState<string[]>([]);
  const [hint, setHint] = useState('選左邊的符號，再點或拖到右邊的朋友。');
  const pointer = useRef<string | null>(null);

  function match(symbol: string | null, target: string) {
    if (!symbol || matched.includes(symbol)) return;
    if (symbol !== target) {
      setHint('再看看，哪個朋友的開頭跟它一樣？');
      return;
    }
    const next = [...matched, symbol];
    setMatched(next);
    setSelected(null);
    setHint(next.length === pairs.length ? '三對朋友都找到了！' : '找到一對！再找下一對。');
  }

  function finish() {
    try { completeAdventureNode(index); onLeave(); }
    catch { setHint('這台裝置暫時無法儲存進度，請再試一次。'); }
  }

  return <section className="practice-question-card">
    <h1 className="practice-question-text">第 {index + 1} 關・配對找朋友</h1>
    <p className="practice-question-hint" aria-live="polite">{hint}</p>
    <div className="match-board">
      <div>{pairs.map(([symbol]) => <button type="button" key={symbol} disabled={matched.includes(symbol)}
        className="practice-option match-source" aria-pressed={selected === symbol}
        onPointerDown={e => { pointer.current = symbol; e.currentTarget.setPointerCapture(e.pointerId); setSelected(symbol); }}
        onPointerCancel={() => { pointer.current = null; }}
        onPointerUp={e => {
          const target = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-friend]');
          if (target?.dataset.friend) match(pointer.current, target.dataset.friend);
          pointer.current = null;
        }}
        onClick={() => { if (!matched.includes(symbol)) setSelected(symbol); }}>{symbol}</button>)}</div>
      <div>{[pairs[1], pairs[2], pairs[0]].map(([symbol, words]) => <button type="button"
        className="practice-option" key={symbol} data-friend={symbol} disabled={matched.includes(symbol)}
        onClick={() => match(selected, symbol)}>{words[index % words.length]}</button>)}</div>
    </div>
    {matched.length === pairs.length && <button className="practice-next-btn" onClick={finish}>完成這一關</button>}
    <button className="practice-listen-btn" onClick={onLeave}>回到冒險地圖</button>
  </section>;
}
