'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { PhoneFrame } from '@/components/PhoneFrame';
import { KidBottomNav } from '@/components/KidBottomNav';
import { CompanionBar } from '@/components/CompanionBar';
import { difficulty, DIFFICULTY_KEY, stageTime } from '@/lib/game/family';
import { useStoredValue } from '@/lib/game/use-stored-state';
import { BOSS_NODES, readMap, STORAGE_KEY } from '@/lib/actions/map';
import Link from 'next/link';
import { BossBattle } from '@/components/BossBattle';

function BossContent() {
  const searchParams = useSearchParams();
  const nodeIndex = Number(searchParams.get('nodeIndex') ?? '2');
  const progress = readMap(useStoredValue(STORAGE_KEY));
  const settings = difficulty(useStoredValue(DIFFICULTY_KEY));
  const bonus = nodeIndex === 9 && progress.completed.includes(9);
  const allowed = bonus || (BOSS_NODES.has(nodeIndex) && (progress.current === nodeIndex || progress.completed.includes(nodeIndex)));
  const seconds = bonus ? (settings.timer === 'off' ? 0 : 5) : stageTime(nodeIndex, settings);

  return (
    <PhoneFrame>
      <CompanionBar title="森林守護者" backHref="/adventure" backLabel="地圖" rightLabel={seconds ? seconds + ' 秒' : '不限時'} />
      {allowed ? <BossBattle key={nodeIndex + "-" + seconds} nodeIndex={nodeIndex} seconds={seconds}/> : <Link href="/adventure" className="leaf-btn">回地圖找小光獸</Link>}
      <KidBottomNav />
    </PhoneFrame>
  );
}

export default function BossPage() {
  return (
    <Suspense fallback={<div>...</div>}>
      <BossContent />
    </Suspense>
  );
}
