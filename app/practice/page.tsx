import { PhoneFrame } from '@/components/PhoneFrame';
import { PracticeRunner } from '@/components/PracticeRunner';
import { CompanionBar } from '@/components/CompanionBar';
import { KidBottomNav } from '@/components/KidBottomNav';
import { getTodayQuestions, demoGeneratedQuestions } from '@/lib/data/learning';
export const dynamic = 'force-dynamic';

export default async function PracticePage({ searchParams }: { searchParams: Promise<{ mode?: string }> }) {
  const device = (await searchParams).mode === 'device';
  const questions = device ? demoGeneratedQuestions : await getTodayQuestions();

  const questLabel = questions.length ? '找朋友任務' : '今天練習';

  return (
    <PhoneFrame>
      <CompanionBar title={`每日練習・${questLabel}`} backHref="/" backLabel="地圖" rightLabel={`${questions.length || 0} 題`} />
      <PracticeRunner questions={questions} />
      <KidBottomNav />
    </PhoneFrame>
  );
}
