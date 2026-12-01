'use client';
import { useEffect,useState } from 'react';
import Link from 'next/link';
import { PetAvatar } from '@/components/PetAvatar';
import { CardPhoto } from '@/components/CardPhoto';
import { useStoredValue } from '@/lib/game/use-stored-state';
import { GAME_STATE_KEY,migrateGameState,petStage } from '@/lib/game/state';
import { familyView,type FamilyView } from '@/lib/game/family';
import { STORAGE_KEY,readMap } from '@/lib/actions/map';

export default function Home(){
  const game=migrateGameState(useStoredValue(GAME_STATE_KEY)),stage=petStage(game.growthLevel);
  const map=readMap(useStoredValue(STORAGE_KEY));
  const [mood,setMood]=useState(0),[view,setView]=useState<FamilyView|null>(null);
  useEffect(()=>{let active=true;const refresh=()=>{familyView().then(v=>{if(active)setView(v);}).catch(()=>{});};refresh();window.addEventListener('focus',refresh);return()=>{active=false;window.removeEventListener('focus',refresh);};},[]);
  const favorite=view?.cards.find(c=>c.id===view.favorite);
  const eligible=view && view.today.rounds.length>0 && !view.today.card && view.cards.some(c=>c.active&&!c.obtained);
  return <main className="forest-home"><header><strong>星星練習</strong><Link href="/parent/dashboard">家長手帳</Link></header>
    <section className="home-clearing"><div className="glow-orb"/><div className="hill far"/><div className="hill near"/>
    <div className="home-title"><p>小光獸的家</p><h1>{stage.name}</h1><span>第 {stage.step} 階 · 親密度 {game.intimacyLevel}</span></div>
    <button aria-label="摸摸小光獸" className="home-pet" onClick={()=>setMood(m=>m+1)}><span key={mood} className={mood?'pet-hop':''}><PetAvatar growthLevel={game.growthLevel}/></span></button>
    <p className="pet-caption" aria-live="polite">{mood?['牠開心地回應你了。','牠輕輕搖了兩下。','小光獸想和你一起出門。'][mood%3]:'摸摸看，牠在等你。'}</p></section>
    <div className="home-actions"><Link className="sun-btn" href="/practice">一起練習</Link><Link className="leaf-btn" href="/adventure">出門冒險</Link></div>
    {eligible&&<Link className="gift-link" href="/reward">你的卡片到了　打開禮物 →</Link>}
    <section className="home-shelf"><Link href="/pet"><strong>照顧夥伴</strong><span>{game.energy} 能量 · {game.stars} 星星幣</span></Link><Link href="/collection"><strong>我的收納包</strong><span>{view?.cards.filter(c=>c.obtained).length??0} 張收藏</span></Link></section>
    <p className="home-foot">森林足跡　{map.completed.length} / 10 關</p>
    {favorite&&<Link href="/collection" className="favorite-card"><CardPhoto card={favorite}/><span>小窩裡的珍藏 · {favorite.name}</span></Link>}</main>;
}
