'use client';
import { useState } from 'react';
import { familyClient } from '@/lib/game/family-client';
import { activateFamily,cloudOwner,cloudAction,mirrorHome,leaveFamily } from '@/lib/game/family-cloud';

export function FamilyAccount(){
  const [email,setEmail]=useState(''),[password,setPassword]=useState(''),[message,setMessage]=useState(''),[busy,setBusy]=useState(false);
  async function submit(signUp:boolean){
    setBusy(true);setMessage('');
    try{
      const auth=familyClient.auth;
      const credentials={email:email.trim(),password};
      const result=signUp?await auth.signUp({...credentials,options:{emailRedirectTo:location.origin+'/parent/dashboard'}}):await auth.signInWithPassword(credentials);
      if(result.error)throw result.error;
      if(!result.data.session){setMessage('請先到信箱驗證，再回家長手帳登入。');return;}
      const home=await cloudAction('home');activateFamily(home.owner);mirrorHome(home);location.reload();
    }catch(e){setMessage(e instanceof Error?e.message:'無法連線，請重試。');}finally{setBusy(false);}
  }
  return <details className="paper"><summary><strong>{cloudOwner()?'家庭帳號已連線':'手機、平板共用家庭帳號'}</strong></summary>
    {cloudOwner()?<><p>本機已連上家庭卡冊。其他裝置登入同一帳號即可共用。</p>
    <button disabled={busy} onClick={async()=>{setBusy(true);try{await leaveFamily();location.reload();}catch{setBusy(false);setMessage('登出失敗，請再試。');}}}>登出並回本機遊戲</button></>:
    <form onSubmit={e=>{e.preventDefault();void submit(false);}}><p>第一次請先建立帳號，完成信箱驗證後再登入、上傳卡片。登入後使用家庭的進度與卡冊，本機收藏另外保留。</p>
    <label>家庭電子信箱<input type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)}/></label>
    <label>帳號密碼<input type="password" autoComplete="current-password" minLength={8} required value={password} onChange={e=>setPassword(e.target.value)}/></label>
    <button className="sun-btn" disabled={busy}>登入家庭帳號</button> <button type="button" disabled={busy||!email||password.length<8} onClick={()=>void submit(true)}>建立家庭帳號</button></form>}
    <p role="status">{message}</p></details>;
}
