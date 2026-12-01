'use client';

import { useRef, useState, type PointerEvent } from 'react';

export function TracingPad({ symbol, onDone, done }: { symbol: string; onDone: () => void; done: boolean }) {
  const [strokes, setStrokes] = useState<string[]>([]);
  const [hasStroke, setHasStroke] = useState(false);
  const pointer = useRef<number | null>(null);
  const covered=useRef(new Set<string>());
  function point(event: PointerEvent<SVGSVGElement>) {
    const svg = event.currentTarget;
    const position = svg.createSVGPoint();
    position.x = event.clientX;
    position.y = event.clientY;
    const local = position.matrixTransform(svg.getScreenCTM()!.inverse());
    return [local.x, local.y].join(' ');
  }
  function clearPad() {
    covered.current.clear();
    setStrokes([]);
    setHasStroke(false);
  }
  function finishTouch(event: PointerEvent<HTMLButtonElement>, action: () => void) {
    if (event.pointerType !== 'touch') return;
    const hit = document.elementFromPoint(event.clientX, event.clientY);
    if (hit && event.currentTarget.contains(hit)) action();
  }
  return <div className="practice-question-card lesson-tracing">
    <svg viewBox="0 0 300 180" preserveAspectRatio="xMidYMid meet" className="trace-pad" aria-label={'用手指描寫 ' + symbol}
      onPointerDown={e => {
        if (done || pointer.current !== null) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        pointer.current = e.pointerId;
        const p = point(e);
        setStrokes(previous => [...previous, 'M' + p]);
      }}
      onPointerMove={e => {
        if (done || pointer.current !== e.pointerId) return;
        const p = point(e);
        setStrokes(previous => [...previous.slice(0, -1), previous[previous.length - 1] + ' L' + p]);
        const [x,y]=p.split(' ').map(Number);
        if(x>=98 && x<=202 && y>=43 && y<=139){
          covered.current.add(Math.floor(x/14)+'-'+Math.floor(y/14));
          if(covered.current.size>=3) setHasStroke(true);
        }
      }}
      onPointerUp={() => { pointer.current = null; }} onPointerCancel={() => { pointer.current = null; }}>
      <text x="150" y="137" textAnchor="middle" fontSize="137" fill="#a6bdd3">{symbol}</text>
      {strokes.map((d, i) => <path key={i} d={d} fill="none" stroke="#315ec6" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />)}
    </svg>
    <div className="trace-actions">
      <button type="button" className="practice-listen-btn" disabled={done || !strokes.length}
        onPointerUp={e => finishTouch(e, clearPad)} onClick={clearPad}>重新描寫</button>
      <button type="button" className="practice-listen-btn" disabled={done || !hasStroke} onPointerUp={e => finishTouch(e, onDone)} onClick={onDone}>描好了</button>
    </div>
  </div>;
}
