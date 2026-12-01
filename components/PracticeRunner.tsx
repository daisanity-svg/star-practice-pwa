'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { TracingPad } from './TracingPad';
import { finishDevicePractice } from '@/lib/game/device-rewards';
import type { Route } from 'next';
import Link from 'next/link';
import { completePracticeSession } from '@/lib/actions/practice';
import type { GeneratedQuestion, SubmittedPracticeAnswer } from '@/lib/types';
import { KidButton } from '@/components/KidButton';
import {
  addStars,
  addEnergy,
  setPetMood,
  incrementPracticeCount,
} from '@/lib/game/state';

type PracticeRunnerProps = {
  questions: GeneratedQuestion[];
};

type CompletionStats = {
  total: number;
  correct: number;
  wrong: number;
};

function isTracingQuestion(question: GeneratedQuestion) {
  return question.practice_mode === 'tracing' || question.practice_mode === 'intro';
}

function isAnswerCorrect(question: GeneratedQuestion, selected: string) {
  return question.correct_answer.includes(selected);
}

function questionTheme(question: GeneratedQuestion) {
  if (question.practice_mode === 'listening') return 'listening';
  if (question.practice_mode === 'tracing') return 'tracing';
  if (question.practice_mode === 'intro') return 'intro';
  return 'choice';
}

function shortModeLabel(question: GeneratedQuestion) {
  if (question.practice_mode === 'listening') return '聽聲音找朋友';
  if (question.practice_mode === 'tracing') return '認識新朋友';
  if (question.practice_mode === 'intro') return '認識新朋友';
  return '找出正確朋友';
}

function displayQuestionText(question: GeneratedQuestion) {
  if (!isTracingQuestion(question)) return question.question_text;
  const friend = question.memory_hook?.keyword ?? question.learning_item?.display_text ?? question.learning_item?.content ?? question.correct_answer[0] ?? '這個朋友';
  return `認識這個朋友：${friend}`;
}

function encouragement(question: GeneratedQuestion) {
  const keyword = question.memory_hook?.keyword ?? question.learning_item?.display_text ?? '這個字';
  const target = question.learning_item?.content ?? question.correct_answer[0] ?? '';
  return `${keyword} 的朋友是 ${target}`;
}

export function PracticeRunner({ questions }: PracticeRunnerProps) {
  const deviceMode = questions[0]?.child_id === 'demo-child';
  const [firstMistake, setFirstMistake] = useState<string | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [answers, setAnswers] = useState<SubmittedPracticeAnswer[]>([]);
  const [questionStartedAt, setQuestionStartedAt] = useState(() => Date.now());
  const [completionMessage, setCompletionMessage] = useState<string | null>(null);
  const [completionStats, setCompletionStats] = useState<CompletionStats | null>(null);
  const [practiceRecordId, setPracticeRecordId] = useState<string | null>(null);
  const [completionError, setCompletionError] = useState<string | null>(null);
  const [isCompleting, setIsCompleting] = useState(false);
  const completionStartedRef = useRef(false);
  const ctaRef = useRef<HTMLButtonElement | null>(null);
  const [isPending, startTransition] = useTransition();

  const current = questions[currentIndex];
  const answeredCurrent = selectedAnswer !== null;
  const currentIsCorrect = current && selectedAnswer ? isAnswerCorrect(current, selectedAnswer) : false;
  const progressPercent = questions.length > 0 ? Math.round(((currentIndex + (selectedAnswer ? 1 : 0)) / questions.length) * 100) : 0;
  const modeClass = current ? `theme-${questionTheme(current)}` : '';

  useEffect(() => {
    if (!selectedAnswer) return;
    ctaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [selectedAnswer]);

  const perfect = Boolean(practiceRecordId && completionStats && completionStats.total === completionStats.correct);
  useEffect(() => {
    if (!perfect) return;
    void import('canvas-confetti').then(({ default: celebrate }) => celebrate({
      disableForReducedMotion: true,
      particleCount: 80,
      spread: 70,
      origin: { y: 0.8 },
      colors: ['#ffd95a', '#ffb800', '#ffffff', '#2387f7']
    }));
  }, [perfect]);

  function speakQuestion() {
    if (!current || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const utterance = new SpeechSynthesisUtterance(displayQuestionText(current));
    utterance.lang = current.learning_item?.type?.includes('english') ? 'en-US' : 'zh-TW';
    utterance.rate = 0.78;
    utterance.pitch = 1.08;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  }

  function buildAnswer(selected: string, forcedCorrect?: boolean): SubmittedPracticeAnswer {
    const isCorrect = forcedCorrect ?? isAnswerCorrect(current, selected);

    return {
      child_id: current.child_id,
      daily_learning_plan_id: current.daily_learning_plan_id,
      generated_question_id: current.id,
      learning_item_id: current.learning_item_id ?? current.learning_item?.id ?? null,
      memory_hook_id: current.memory_hook_id ?? current.memory_hook?.id ?? null,
      practice_mode: current.practice_mode,
      selected_answer: selected,
      correct_answer: current.correct_answer,
      is_correct: isCorrect,
      score: isCorrect ? 100 : 0,
      time_spent_seconds: Math.max(1, Math.round((Date.now() - questionStartedAt) / 1000)),
      mistake_type: isCorrect ? null : 'wrong_choice'
    };
  }

  function handleSelect(option: string) {
    if (currentIsCorrect || practiceRecordId || isCompleting || completionStartedRef.current) return;
    if (!isAnswerCorrect(current, option) && !firstMistake) setFirstMistake(option);
    setSelectedAnswer(option);
  }

  function handleTracingDone() {
    if (answeredCurrent || practiceRecordId || isCompleting || completionStartedRef.current) return;
    setSelectedAnswer(current.correct_answer[0] ?? current.learning_item?.content ?? 'done');
  }

  function goNext() {
    if (!selectedAnswer || isCompleting || completionStartedRef.current) return;

    const answer = buildAnswer(firstMistake ?? selectedAnswer, firstMistake ? false : isTracingQuestion(current) ? true : undefined);
    const nextAnswers = [...answers, answer];

    // V5: 每完成一題 +1 能量


    if (currentIndex < questions.length - 1) {
      addEnergy(1);
      setAnswers(nextAnswers);
      setFirstMistake(null);
      setSelectedAnswer(null);
      setCurrentIndex((value) => value + 1);
      setQuestionStartedAt(Date.now());
      return;
    }

    completionStartedRef.current = true;
    setIsCompleting(true);
    setCompletionError(null);
    const correct = nextAnswers.filter((item) => item.is_correct).length;
    const wrong = nextAnswers.length - correct;
    setCompletionStats({ total: nextAnswers.length, correct, wrong });

    startTransition(async () => {
      try {
        const result = deviceMode ? { ok: true, practice_record_id: finishDevicePractice(), message: '本機練習已儲存。' } : await completePracticeSession(nextAnswers);
        setCompletionMessage(result.message);
        if (result.ok && result.practice_record_id) {
          setPracticeRecordId(result.practice_record_id);
          try {
            // V5: 每完成一輪練習 +2 星星幣
            addEnergy(1);
            addStars(2);
            incrementPracticeCount();
            setPetMood('happy');
          } catch {
            // Game state is best-effort; ignore storage errors.
          }
        } else {
          completionStartedRef.current = false;
          setCompletionError(result.message || '練習完成資料儲存失敗，請再試一次。');
          setIsCompleting(false);
        }
      } catch {
        completionStartedRef.current = false;
        setIsCompleting(false);
        setCompletionError('這次練習還沒存好，請再按一次。');
      }
    });
  }

  if (!questions.length) {
    return (
      <section className="practice-empty-card">
        <div className="practice-orb" aria-hidden="true" />
        <p className="practice-chip">今天休息一下</p>
        <h1 className="practice-title">今天完成囉</h1>
        <p className="practice-subtitle">明天會有新的字母朋友。</p>
        <div className="practice-actions">
          <KidButton href="/reward" tone="sky">看今日獎勵</KidButton>
          <KidButton href="/parent/dashboard" tone="white">家長後台</KidButton>
        </div>
      </section>
    );
  }

  if (practiceRecordId) {
    const rewardHref = `/reward?practice_record_id=${practiceRecordId}` as Route;
    const correct = completionStats?.correct ?? 0;
    const total = completionStats?.total ?? questions.length;
    const allCorrect = correct === total && total > 0;

    return (
      <section className="practice-empty-card practice-complete-card" style={{ paddingBottom: 'max(24px, calc(env(safe-area-inset-bottom) + 20px))' }}>
        <div className="practice-orb practice-orb-success" aria-hidden="true" />
        <p className="practice-chip practice-chip-success">完成任務</p>
        <h1 className="practice-title kid-pop-in" style={{ fontSize: allCorrect ? '36px' : '30px' }}>
          {allCorrect ? '太棒了！全對！' : '小光獸覺得你超棒！'}
        </h1>
        <p className="practice-subtitle">
          你答對了 {correct} / {total} 題，得到了 2 星星幣和 {total} 能量。
        </p>
        {allCorrect && (
          <div className="practice-all-correct-badge mt-4 flex items-center justify-center gap-2 rounded-full bg-[#ffd95a] px-4 py-2 text-base font-black text-[#471f04] kid-pop-in">
            <span className="text-2xl">🏆</span>
            <span>全對獎勵！</span>
          </div>
        )}
        <p className="practice-subtitle" style={{ marginTop: 6 }}>
          小光獸想帶著這些能量，繼續前往下一個小徑冒險。
        </p>
        {completionMessage ? <p className="practice-note">{completionMessage}</p> : null}
        <div className="practice-complete-actions">
          <Link href={rewardHref} className="practice-complete-primary">
            領取今天獎勵
          </Link>
          <Link href="/" className="practice-complete-secondary">
            回首頁地圖
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className={`practice-stage ${modeClass}`}>
      <div className="practice-mission-card">
        <div className="practice-mission-header">
          <div>
            <p className="practice-mission-label">{deviceMode ? '本機練習・進度存於此裝置' : '找朋友任務'}</p>
            <h2 className="practice-mission-title">{shortModeLabel(current)}</h2>
          </div>
          <div className="practice-level-badge">第 {currentIndex + 1} 題</div>
        </div>
        <div className="practice-progress-track">
          <div className="practice-progress-fill" style={{ width: `${progressPercent}%` }} />
        </div>
        <div className="practice-progress-steps">
          {Array.from({ length: questions.length }).map((_, index) => (
            <span key={index} className={`practice-step ${index <= currentIndex ? 'is-reached' : ''}`}>
              {index + 1}
            </span>
          ))}
        </div>
      </div>

      <div className="practice-question-card">
        <p className="practice-question-label">今天的字母朋友</p>
        <h1 className="practice-question-text">{current.question_text}</h1>
        <p className="practice-question-hint">{current.memory_hook?.sentence ?? '聽一聽，再找出正確的朋友'}</p>
        <button type="button" onClick={speakQuestion} className="practice-listen-btn" aria-label="播放題目聲音">
          再聽一次
        </button>
      </div>

      {isTracingQuestion(current) ? (
        <TracingPad key={current.id} symbol={current.learning_item?.content ?? current.correct_answer[0]} done={answeredCurrent} onDone={handleTracingDone} />
      ) : (
        <div className="practice-options-grid">
          {current.options.map((option) => {
            const isSelected = selectedAnswer === option;
            const correct = isAnswerCorrect(current, option);
            const showState = answeredCurrent && (isSelected || correct);
            return (
              <button
                key={option}
                type="button"
                onClick={() => handleSelect(option)}
                className={`practice-option ${showState && correct ? 'is-correct' : ''} ${showState && isSelected && !correct ? 'is-wrong' : ''}`}
              >
                <span className="practice-option-text">{option}</span>
              </button>
            );
          })}
        </div>
      )}

      {completionError ? (
        <div className="practice-error-card">
          <p className="practice-error-title">儲存失敗</p>
          <p className="practice-error-body">{completionError}</p>
        </div>
      ) : null}

      {answeredCurrent ? (
        <div className={`practice-feedback ${isTracingQuestion(current) || currentIsCorrect ? 'is-ok' : 'is-retry'}`}>
          <p className="practice-feedback-title">{isTracingQuestion(current) || currentIsCorrect ? '太棒了！找到朋友了' : '沒關係，再找一次朋友吧'}</p>
          <p className="practice-feedback-body">
            {isTracingQuestion(current) || currentIsCorrect ? encouragement(current) : `${encouragement(current)}，我們再試一次，小光獸陪你`}
          </p>
        </div>
      ) : null}

      {answeredCurrent && (currentIsCorrect || isTracingQuestion(current)) ? (
        <div className={`practice-next-wrap`}>
          <button
            ref={ctaRef}
            type="button"
            onClick={goNext}
            disabled={!selectedAnswer || isPending || isCompleting}
            className="practice-next-btn"
          >
            {isCompleting || isPending ? '練習完成，準備打開小禮物...' : currentIndex === questions.length - 1 ? '完成練習，去拿獎勵' : '下一題'}
          </button>
        </div>
      ) : null}
    </section>
  );
}
