'use client';
import { useEffect,useState } from 'react';
import Link from 'next/link';
import { hasPin,unlockParent } from '@/lib/game/parent-pin';
import { addFamilyCards,DEFAULT_DIFFICULTY,DIFFICULTY_KEY,difficulty,familyView,setCardChoice,restoreLocalPhoto,stageTime,STAGES,toggleFamilyCard,type Difficulty,type FamilyCard,type FamilyView } from '@/lib/game/family';
import { loadGameState,petStage } from '@/lib/game/state';
import { readMap,STORAGE_KEY } from '@/lib/actions/map';
import { FamilyAccount } from './FamilyAccount';
import { cloudOwner,changeGame } from '@/lib/game/family-cloud';
import { importCardPhoto } from '@/lib/game/card-image';
import { CardPhoto } from './CardPhoto';

export function FamilyParent(){
  const [open,setOpen]=useState(false),[exists,setExists]=useState<boolean|null>(null);
  const [pin,setPin]=useState(''),[confirm,setConfirm]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false);
  useEffect(()=>{const f=requestAnimationFrame(()=>setExists(hasPin()));let hiddenAt=0;const hide=()=>{if(document.hidden){hiddenAt=Date.now();}else if(hiddenAt && Date.now()-hiddenAt>300000){setOpen(false);setPin('');setConfirm('');}};document.addEventListener('visibilitychange',hide);return()=>{cancelAnimationFrame(f);document.removeEventListener('visibilitychange',hide);};},[]);
  return <main className="family-shell"><Link className="back-home" href="/">← 回小光獸的家</Link>
    <h1>家長手帳</h1>
    {open ? <ParentDesk lock={()=>setOpen(false)}/> : exists!==null && <form className="paper" onSubmit={async e=>{
      e.preventDefault();if(busy)return;setBusy(true);
      try{await unlockParent(pin,confirm);setExists(true);setOpen(true);setPin('');setConfirm('');setError('');}
      catch(e){setError(e instanceof Error?e.message:'無法開啟設定');}finally{setBusy(false);}
    }}><h2>{exists?'家長解鎖':'設定這支手機的家長密碼'}</h2>
    <p>{exists?'解鎖後可調整難度、上傳或指定下一張卡。':'先設定六位數密碼，再為孩子準備第一張卡。卡片和進度儲存在這個瀏覽器。'}</p>
    <label>六位數家長密碼<input required type="password" inputMode="numeric" autoComplete={exists?'current-password':'new-password'} maxLength={6} value={pin} onChange={e=>setPin(e.target.value)}/></label>
    {!exists && <label>再次確認密碼<input required type="password" inputMode="numeric" maxLength={6} value={confirm} onChange={e=>setConfirm(e.target.value)}/></label>}
    <button className="sun-btn" disabled={busy}>{exists?'進入家長後台':'建立密碼並進入'}</button>
    <p role="alert">{error}</p></form>}</main>;
}
function ParentDesk({lock}:{lock:()=>void}){
  const [view,setView]=useState<FamilyView|null>(null),[tab,setTab]=useState('cards');
  const [prefs,setPrefs]=useState<Difficulty>(DEFAULT_DIFFICULTY),[node,setNode]=useState(2);
  const [drafts,setDrafts]=useState<FamilyCard[]>([]),[series,setSeries]=useState('我的收藏');
  const [busy,setBusy]=useState(false),[message,setMessage]=useState('');
  async function refresh(){setView(await familyView());}
  useEffect(()=>{void familyView().then(setView).catch(()=>setMessage('無法讀取本機資料。'));const f=requestAnimationFrame(()=>setPrefs(difficulty(localStorage.getItem(DIFFICULTY_KEY))));return()=>cancelAnimationFrame(f);},[]);
  async function run(task:()=>Promise<unknown>,success:string){
    if(busy)return;setBusy(true);setMessage('');
    try{await task();await refresh();setMessage(success);}
    catch(e){setMessage(e instanceof Error?e.message:'儲存失敗，請再試一次。');}finally{setBusy(false);}
  }
  const owned = view?.cards.filter(c => c.obtained) ?? [];
  const [repairId,setRepairId] = useState('');
  const pending=view?.cards.filter(c=>!c.obtained)??[];
  return <><FamilyAccount/><div className="paper status-summary">{view && <>
    <strong>今日完成 {view.today.rounds.length} 輪 · {view.today.card?'已領卡':'尚未領卡'}</strong>
    <p>待領 {pending.filter(c=>c.active).length} 張　收藏 {view.cards.filter(c=>c.obtained).length} 張</p>
    <p>{petStage(loadGameState().growthLevel).label} · 冒險完成 {readMap(localStorage.getItem(STORAGE_KEY)).completed.length} / 10 關</p>
    <p>需要提示或重試：{[...new Set(view.today.hints)].join('、')||'無'}　描寫：{view.today.traces} 次</p>
    {view.today.card && <p>今天收到：{view.cards.find(c=>c.id===view.today.card)?.name}</p>}</>}</div>
    <div className="tabs">{[['cards','上傳卡片'],['settings','調整難度']].map(([id,name])=><button key={id} aria-pressed={tab===id} onClick={()=>{setTab(id);setMessage('');}}>{name}</button>)}</div>
    {tab==='cards'?<><section className="paper"><h2>準備收藏卡</h2>
    <label>系列名稱<input value={series} onChange={e=>setSeries(e.target.value)}/></label>
    <label>選擇圖片（可多張）<input type="file" accept="image/png,image/jpeg,image/webp" multiple onChange={async e=>{
      const files=Array.from(e.target.files??[]);e.target.value='';setMessage('');
      if(files.some(f=>!['image/png','image/jpeg','image/webp'].includes(f.type)||f.size>12*1024*1024)){setMessage('請選擇 12 MB 以內的 JPG、PNG 或 WebP 圖片。');return;}
      try {
        const additions = await Promise.all(files.map(async file => {
          const baseName = file.name.replace(/\.[^.]+$/, '');
          const automatic = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(baseName) || /^(?:IMG|DSC)[_-]?\d+$/i.test(baseName);
          return {id:crypto.randomUUID(), name:automatic?'':baseName, series, image:await importCardPhoto(file), active:true, created:Date.now()};
        }));
        setDrafts(old=>[...old,...additions]);
      } catch { setMessage('無法讀取其中一張照片，請重新選擇 JPG、PNG 或 WebP 原圖。'); }
    }}/></label>
    {drafts.map((c,i)=><div className="card-edit" key={c.id}><CardPhoto card={c}/><label>卡名<input required placeholder="請輸入孩子認得的卡名" value={c.name} onChange={e=>setDrafts(old=>old.map((v,j)=>i===j?{...v,name:e.target.value}:v))}/></label><button onClick={()=>setDrafts(old=>old.filter(v=>v.id!==c.id))}>移除</button></div>)}
    <button disabled={busy||!drafts.length||drafts.some(c=>!c.name.trim())} className="sun-btn" onClick={()=>void run(async()=>{await addFamilyCards(drafts.map(c=>({...c,name:c.name.trim(),series:series.trim()||'我的收藏'})));setDrafts([]);},'已放進待領區。')}>加入待領區</button></section>
    {!cloudOwner() && owned.length > 0 && <details className="paper"><summary>修復已收藏的卡圖</summary>
      <label>選擇收藏卡<select value={repairId || owned[0].id} onChange={e=>setRepairId(e.target.value)}>
        {owned.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
      <label>補上這張卡的原圖<input type="file" disabled={busy} accept="image/png,image/jpeg,image/webp" onChange={e=>{
        const file=e.target.files?.[0];e.target.value='';
        if(!file)return;
        const id=repairId || owned[0].id;
        void run(async()=>{
          if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>12*1024*1024)throw Error('請選擇 12 MB 以內的 JPG、PNG 或 WebP 圖片。');
          await restoreLocalPhoto(id,await importCardPhoto(file));
        },'已更新原卡圖，領取日期與收藏保留。');
      }}/></label></details>}
    <section className="paper"><h2>待領卡片</h2>{!pending.length && <p>先選一張孩子喜歡的圖片。</p>}{pending.map(c=><div className="card-edit" key={c.id}><CardPhoto card={c}/><div><strong>{c.name}</strong><p>{view?.next===c.id?'下一張先給這張':c.active?'可以領取':'已暫停'}</p><button disabled={busy||!c.active} onClick={()=>void run(()=>setCardChoice('next',c.id),'已指定。')}>指定下一張</button><button disabled={busy} onClick={()=>void run(()=>toggleFamilyCard(c.id),'已更新。')}>{c.active?'暫停':'啟用'}</button></div></div>)}</section></>:<section className="paper"><h2>練習及冒險難度</h2>
    <label>練習內容<select value={prefs.subject} onChange={e=>setPrefs({...prefs,subject:e.target.value as Difficulty['subject']})}><option value="mixed">注音和英文</option><option value="zhuyin">注音</option><option value="english">英文</option></select></label>
    <label>選項數<select value={prefs.choices} onChange={e=>setPrefs({...prefs,choices:+e.target.value})}>{[2,3,4].map(n=><option key={n}>{n}</option>)}</select></label>
    {(['hint','repeat','similar'] as const).map((key,i)=><label className="check-row" key={key}><input type="checkbox" checked={prefs[key]} onChange={e=>setPrefs({...prefs,[key]:e.target.checked})}/>{['顯示提示','允許重聽','加入相似的選項'][i]}</label>)}
    <label>冒險計時<select value={prefs.timer} onChange={e=>setPrefs({...prefs,timer:e.target.value as Difficulty['timer']})}><option value="route">跟隨路線難度</option><option value="ten">固定十秒</option><option value="off">關閉計時</option></select></label>
    <label>個別關卡<select value={node} onChange={e=>setNode(+e.target.value)}>{STAGES.map((n,i)=><option key={n} value={i}>第 {i+1} 關・{n}</option>)}</select></label>
    <label>此關秒數<select disabled={prefs.timer==='off'} value={prefs.overrides[node]??-1} onChange={e=>{const overrides={...prefs.overrides};if(+e.target.value<0)delete overrides[node];else overrides[node]=+e.target.value;setPrefs({...prefs,overrides});}}>{[-1,0,5,6,7,8,9,10,15,20].map(n=><option key={n} value={n}>{n===-1?'使用預設':n===0?'不限時':n+' 秒'}</option>)}</select></label>
    <p className="preview-note">預覽：{prefs.subject==='english'?'Apple 的開頭是哪一個？':'爸爸的開頭是哪一個？'}（{prefs.choices} 選 1）<br/>{STAGES[node]}：{stageTime(node,prefs)?stageTime(node,prefs)+' 秒':'不限時'}</p>
    <button className="sun-btn" disabled={busy} onClick={()=>void run(async()=>{if(cloudOwner())await changeGame('difficulty',prefs);else localStorage.setItem(DIFFICULTY_KEY,JSON.stringify(prefs));},'已儲存。下一輪練習、下次進關套用。')}>儲存難度</button> <button onClick={()=>setPrefs({...DEFAULT_DIFFICULTY})}>還原建議值</button></section>}
    <p role="status" className="family-message">{message}</p><button onClick={lock}>鎖定家長手帳</button></>;
}
