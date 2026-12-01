import { PracticeRunner } from '@/components/PracticeRunner';
import { PhoneFrame } from '@/components/PhoneFrame';
import { CompanionBar } from '@/components/CompanionBar';
export default function PracticePage(){return <PhoneFrame><CompanionBar title="練習小徑" backHref="/" backLabel="回家"/><PracticeRunner/></PhoneFrame>;}
