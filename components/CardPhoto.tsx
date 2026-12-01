'use client';
import { useEffect,useState } from 'react';
import { familyClient } from '@/lib/game/family-client';
import type { FamilyCard } from '@/lib/game/family';

export function CardPhoto({card}:{card:Pick<FamilyCard,'image'|'name'>}) {
  const [src,setSrc]=useState('');
  useEffect(()=>{
    if(typeof card.image==='string'){
      let live=true;
      void familyClient.storage.from('star-family-cards').createSignedUrl(card.image,3600).then(({data})=>{if(live)setSrc(data?.signedUrl??'');});
      return ()=>{live=false;};
    }
    const url=URL.createObjectURL(card.image);
    const frame=requestAnimationFrame(()=>setSrc(url));
    return ()=>{cancelAnimationFrame(frame);URL.revokeObjectURL(url);};
  },[card.image]);
  return src ? <img className="family-photo" src={src} alt={card.name}/> : null;
}
