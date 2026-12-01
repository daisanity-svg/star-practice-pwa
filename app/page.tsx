'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { KidBottomNav } from '@/components/KidBottomNav';
import { PhoneFrame } from '@/components/PhoneFrame';
import { CompanionBar } from '@/components/CompanionBar';
import { PetAvatar } from '@/components/PetAvatar';
import { getCollectionSummary } from '@/lib/data/rewards';
import { getDeviceInventory } from '@/lib/game/device-rewards';
import { readMap, STORAGE_KEY, NODE_COUNT } from '@/lib/actions/map';
import { migrateGameState, GAME_STATE_KEY } from '@/lib/game/state';
import { useStoredValue } from '@/lib/game/use-stored-state';

export default function HomePage() {
  const [collections, setCollections] = useState<Awaited<ReturnType<typeof getCollectionSummary>>>([]);
  const progress = readMap(useStoredValue(STORAGE_KEY));
  const gameState = migrateGameState(useStoredValue(GAME_STATE_KEY));

  useEffect(() => {
    let cancelled = false;
    getCollectionSummary().then((items) => {
      if (cancelled) return;
      let owned = 0;
      try { owned = getDeviceInventory().length; } catch {}
      setCollections([...items, { id: 'device', name: '本機朋友', owned, total: 7 }]);
    });
    return () => { cancelled = true; };
  }, []);

  const ownedTotal = collections.reduce((sum, item) => sum + item.owned, 0);
  const progressPercent = Math.round(progress.completed.length / NODE_COUNT * 100);

  return (
    <PhoneFrame>
      <CompanionBar title="今天出發" rightLabel={`${ownedTotal} 位朋友`} />
      <div className="kid-game-root">
        <div className="kid-sky" aria-hidden="true" />
        <div className="kid-cloud-1" aria-hidden="true" />
        <div className="kid-cloud-2" aria-hidden="true" />
        <div className="kid-cloud-3" aria-hidden="true" />

        <div className="kid-ground" aria-hidden="true" />
        <div className="kid-hill-1" aria-hidden="true" />
        <div className="kid-hill-2" aria-hidden="true" />

        <div className="kid-game-content">
          <section className="kid-hero">
            <div className="kid-status-row">
              <span className="kid-status-pill">小光獸 Lv.{gameState.growthLevel}</span>
              <span className="kid-status-pill">{ownedTotal} 位朋友</span>
            </div>
            <div className="flex justify-center">
              <PetAvatar growthLevel={gameState.growthLevel} />
            </div>
            <h1 className="kid-hero-title">今天出發<br />找星星朋友</h1>
            <p className="kid-hero-sub">完成 5 個小任務，打開今日卡包</p>
            <div className="kid-hero-decor" aria-hidden="true">
              <span className="kid-star-badge" />
              <span className="kid-message-note">!</span>
            </div>
            <Link href="/practice" className="kid-cta">
              <span className="kid-cta-label">開始今天的練習</span>
            </Link>
          </section>

          <section className="kid-map">
            <h2 className="kid-map-title">我的冒險地圖</h2>
            <p className="kid-map-sub">已完成 {progress.completed.length} / {NODE_COUNT} 關</p>
            <Link href="/adventure" className="kid-reward-cta">去冒險地圖</Link>
          </section>

          <section className="kid-collect">
            <div className="kid-collect-header">
              <h3 className="kid-collect-title">我的星星圖鑑</h3>
              <Link href="/collection" className="kid-collect-link">
                查看
              </Link>
            </div>
            <div className="kid-collect-row">
              <div className="kid-collect-icon" aria-hidden="true" />
              <div className="kid-collect-body">
                <div className="kid-collect-label">冒險地圖完成度</div>
                <div className="kid-collect-track">
                  <div
                    className="kid-collect-fill"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              </div>
              <span className="kid-collect-percent">{progressPercent}%</span>
            </div>
            <p className="kid-collect-sub">已找到 {ownedTotal} 位朋友</p>
          </section>
        </div>

        <KidBottomNav />
      </div>
    </PhoneFrame>
  );
}
