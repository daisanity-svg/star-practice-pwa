'use client';
import { useEffect,useState } from 'react';
import Link from 'next/link';
import { familyView,claimCard,setCardChoice,type FamilyView,type FamilyCard } from '@/lib/game/family';
import { CardPhoto } from './CardPhoto';
import { say } from '@/lib/game/lessons';
import { getDeviceInventory } from '@/lib/game/device-rewards';
import type { ChildCardInventoryItem } from '@/lib/types';

export function FamilyBook({reward=false}:{reward?:boolean}){
  const [view,setView]=useState<FamilyView|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false);
  const [selected,setSelected]=useState<FamilyCard|null>(null),[page,setPage]=useState(0),[series,setSeries]=useState('全部');
  const [legacy,setLegacy]=useState<ChildCardInventoryItem[]>([]);
  useEffect(()=>{let active=true;familyView().then(v=>{if(active){setView(v);try{setLegacy(getDeviceInventory());}catch{}}}).catch(()=>setError('無法讀取收納包。'));return()=>{active=false;};},[]);
  if(!view)return <p className="paper">{error||'翻開收藏冊…'}</p>;
  const owned=view.cards.filter(c=>c.obtained).sort((a,b)=>b.obtained!.localeCompare(a.obtained!));
  const current=owned.find(c=>c.id===view.today.card);
  const filtered=owned.filter(c=>series==='全部'||c.series===series);
  const ready=view.today.rounds.length>0 && view.cards.some(c=>!c.obtained&&c.active);
  if(reward)return <section className="paper centered"><h1>{current?'今天收到的朋友':ready?'有一張卡片等著你':'小光獸在家等你'}</h1>
    {current?<><CardPhoto card={current} retryable/><h2>{current.name}</h2><Link className="sun-btn" href="/collection">翻開收納包</Link></>:
    ready?<button className="sun-btn" disabled={busy} onClick={async()=>{setBusy(true);try{await claimCard();setView(await familyView());}catch(e){setError(e instanceof Error?e.message:'請重試');}finally{setBusy(false);}}}>打開小禮物</button>:
    <><p>{view.today.rounds.length?'今天的練習已記下，現在可以回家照顧夥伴。':'一起完成五題練習吧。'}</p>
    <Link className="leaf-btn" href={view.today.rounds.length?'/pet':'/practice'}>{view.today.rounds.length?'回家照顧夥伴':'一起練習'}</Link></>}<p role="alert">{error}</p></section>;
  return <section className="paper book"><h1>我的收藏冊</h1>
    {selected?<><button onClick={()=>setSelected(null)}>← 回到卡冊</button><CardPhoto card={selected} retryable/><h2>{selected.name}</h2><p>{selected.series} · {selected.obtained}</p>
    <button onClick={()=>say(selected.name)}>聽卡名</button> <button onClick={async()=>{try{await setCardChoice('favorite',selected.id);setView(await familyView());setError('小光獸把這張卡放在家裡了。');}catch{setError('還沒存好，請再試一次。');}}}>擺在小光獸的家</button></>:
    <>{!owned.length?<p>收到的卡片會一張一張放進這裡。</p>:<>
    <label>系列<select value={series} onChange={e=>{setSeries(e.target.value);setPage(0);}}>{['全部',...new Set(owned.map(c=>c.series))].map(s=><option key={s}>{s}</option>)}</select></label>
    <div className="book-grid">{filtered.slice(page*4,page*4+4).map(c=><button key={c.id} onClick={()=>setSelected(c)}><CardPhoto card={c}/><strong>{c.name}</strong></button>)}</div>
    <div className="book-pages"><button disabled={!page} onClick={()=>setPage(page-1)}>上一頁</button><span>{page+1} / {Math.ceil(filtered.length/4)}</span><button disabled={(page+1)*4>=filtered.length} onClick={()=>setPage(page+1)}>下一頁</button></div></>}
    {!!legacy.length && <details><summary>舊版本機收藏（{legacy.length} 張）</summary>{legacy.map(r=><p key={r.id}>{r.card?.name} · {r.obtained_at.slice(0,10)}</p>)}</details>}</>}
    <p role="status">{error}</p></section>;
}
