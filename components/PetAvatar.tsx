'use client';
import { useId } from 'react';
import { petStage } from '@/lib/game/state';

export function PetAvatar({growthLevel=1}:{growthLevel?:number}){
  const {tier,step,label}=petStage(growthLevel);
  const id=useId().replace(/:/g,'');
  const coat=['#ffe19b','#ffda94','#f4ba6a','#efa653'][tier];
  return <span className="companion-bar-avatar"><svg viewBox="0 0 120 108" role="img" aria-label={label}>
    <defs><radialGradient id={id} cx=".32" cy=".25" r=".83"><stop stopColor="#fff3c3"/><stop offset=".6" stopColor={coat}/><stop offset="1" stopColor="#dc9a54"/></radialGradient></defs>
    <ellipse cx="61" cy="99" rx={tier?37:28} ry="5" fill="#444d47" opacity=".14"/>
    {tier>0 && <g fill={coat} stroke="#996b43" strokeWidth="2.5" strokeLinejoin="round">
      <path d={tier>=2?'M78 76 Q107 83 109 48 Q120 83 91 88Z':'M79 80 Q97 74 94 66 Q113 86 85 89Z'}/>
      <path d="M36 47Q22 30 29 16Q46 20 51 39 M68 39Q75 19 91 15Q97 31 84 48"/>
      {tier===3 && <path d="M30 47 15 51 24 61 13 72 31 77 21 89 45 91H79L99 88 93 78 106 72 98 60 104 53 87 46" fill="#bf8248"/>}
      <ellipse cx="43" cy="93" rx="12" ry="6"/><ellipse cx="76" cy="93" rx="12" ry="6"/>
    </g>}
    <path d={tier===0?'M60 13C40 13 23 52 26 71C27 89 41 97 60 97C81 97 96 85 94 65C92 43 78 13 60 13Z':'M60 31C33 30 23 49 25 69C27 88 43 96 61 96C84 96 97 84 96 65C95 45 81 31 60 31Z'} fill={'url(#'+id+')'} stroke="#966a44" strokeWidth="2.8"/>
    <path d="M60 39l3.5 6 6.5 1-5 4.5 1.2 6.5-6.2-3.1-6.2 3.1 1.2-6.5-5-4.5 6.5-1z" fill="#fff9db"/>
    {tier===0 && step===3 && <path d="m28 59 13 4 7-8 7 6" fill="none" stroke="#ae7546" strokeWidth="2.4"/>}
    <g fill="#48332f"><ellipse cx="45" cy="65" rx="3.2" ry="4"/><ellipse cx="76" cy="65" rx="3.2" ry="4"/></g>
    <g fill="#e99989" opacity=".7"><ellipse cx="38" cy="73" rx="5" ry="2.3"/><ellipse cx="82" cy="73" rx="5" ry="2.3"/></g>
    <path d="M54 74q6 6 12-1" stroke="#694638" strokeWidth="2.5" fill="none" strokeLinecap="round"/>
    {Array.from({length:step},(_,i)=><circle key={i} cx={43+i*3.8} cy={85+Math.sin(i*.7)*2} r="1.6" fill="#fff6ce"/>)}
  </svg></span>;
}
