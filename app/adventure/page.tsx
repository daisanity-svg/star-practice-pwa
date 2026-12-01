'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { Route } from 'next';
import { PhoneFrame } from '@/components/PhoneFrame';
import { KidBottomNav } from '@/components/KidBottomNav';
import { CompanionBar } from '@/components/CompanionBar';
import { KidButton } from '@/components/KidButton';
import { NODE_COUNT, BOSS_NODES, STORAGE_KEY, readMap, type MapProgress } from '@/lib/actions/map';
import { useStoredValue } from '@/lib/game/use-stored-state';
import { pictureFriends } from '@/lib/game/picture-friends';
import { say } from '@/lib/game/lessons';
import { AdventureMatch } from '@/components/AdventureMatch';

import { STAGES } from '@/lib/game/family';

function isBoss(index: number) {
  return BOSS_NODES.has(index);
}

type NodeStatus = 'locked' | 'active' | 'done' | 'boss';

function getNodeStatus(index: number, progress: MapProgress): NodeStatus {
  if (progress.completed.includes(index)) return 'done';
  if (progress.current === index) return isBoss(index) ? 'boss' : 'active';
  if (progress.current > index) return 'done';
  return 'locked';
}

export default function AdventurePage() {
  const progress = readMap(useStoredValue(STORAGE_KEY));
  const [playing, setPlaying] = useState<number | null>(null);

  const nodes = Array.from({ length: NODE_COUNT }, (_, i) => i);

  return (
    <PhoneFrame>
      <CompanionBar title="冒險地圖" backHref="/" backLabel="首頁" rightLabel={`${progress.completed.length} / ${NODE_COUNT}`} />
      {playing !== null && (playing === progress.current || progress.completed.includes(playing)) ? <AdventureMatch key={playing} index={playing} onLeave={() => setPlaying(null)} /> : <section className="adventure-stage">
        <div className="adventure-header">
          <h1 className="adventure-title">冒險地圖</h1>
          <p className="adventure-sub">跟小光獸走進森林，一起找朋友、修橋、點亮星光樹。</p>
        </div>

        <div className="adventure-route">
          <div className="adventure-route-line" aria-hidden="true" />
          <div className="adventure-nodes">
            {nodes.map((index) => {
              const status = getNodeStatus(index, progress);
              const isCurrent = progress.current === index;
              const isBossNode = isBoss(index);
              const bossHref = `/boss?nodeIndex=${index}` as Route;

              return (
                <div key={index} className={`adventure-node ${status}`}>
                  <div className="adventure-node-pin">
                    {status === 'done' ? (
                      <span className="adventure-node-check" aria-hidden="true" />
                    ) : (
                      <span className="adventure-node-num">{index + 1}</span>
                    )}
                  </div>
                  <div className="adventure-node-info">
                    <span className="adventure-node-label">
                      {STAGES[index]}
                      {isBossNode ? <span className="boss-crown-icon" aria-hidden="true" /> : ''}
                    </span>
                    <span className="adventure-node-status">
                      {status === 'done'
                        ? '已完成'
                        : status === 'boss'
                          ? '守護者等著你'
                          : status === 'active'
                            ? '目前關卡'
                            : '未解鎖'}
                    </span>
                  </div>
                  {isCurrent || status === 'done' ? (
                    <div className="adventure-node-cta">
                      {isBossNode ? (
                        <Link href={bossHref} className="kid-cta adventure-cta">
                          找守護者
                        </Link>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            const first = pictureFriends(index)[0];
                            say(first.word, first.lang);
                            setPlaying(index);
                          }}
                          className="kid-cta adventure-cta"
                        >
                          前往第 {index + 1} 關
                        </button>
                      )}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>

        <div className="adventure-footer">
          {progress.current === NODE_COUNT && <p>星光樹亮起來了！ <Link href="/boss?nodeIndex=9" className="leaf-btn">再玩星光挑戰</Link></p>}
          <KidButton href="/" tone="white">
            回首頁
          </KidButton>
        </div>
      </section>}
      <KidBottomNav />
    </PhoneFrame>
  );
}
