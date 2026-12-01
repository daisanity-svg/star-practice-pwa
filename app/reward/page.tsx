import { FamilyBook } from '@/components/FamilyBook';
import { PhoneFrame } from '@/components/PhoneFrame';
import { CompanionBar } from '@/components/CompanionBar';
export default function Page(){return <PhoneFrame><CompanionBar title="今日禮物" backHref="/" backLabel="回家"/><FamilyBook reward/></PhoneFrame>;}
