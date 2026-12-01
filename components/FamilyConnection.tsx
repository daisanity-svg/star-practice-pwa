'use client';
import {useEffect,useState,type ReactNode} from 'react';
import {usePathname} from 'next/navigation';
import {cloudOwner,cloudAction,mirrorHome} from '@/lib/game/family-cloud';

export function FamilyConnection({children}:{children:ReactNode}){
  const path=usePathname();
  const [ready,setReady]=useState(false),[error,setError]=useState(false),[retry,setRetry]=useState(0);
  useEffect(()=>{
    let live=true;
    async function refresh(){
      try{if(cloudOwner()){const home=await cloudAction('home');if(live)mirrorHome(home);}
        if(live){setReady(true);setError(false);}
      }catch{if(live){setReady(false);setError(true);}}
    }
    void refresh();window.addEventListener('focus',refresh);
    return()=>{live=false;window.removeEventListener('focus',refresh);};
  },[path,retry]);
  if(ready || (error&&path.startsWith('/parent/')))return children;
  return <main className="family-shell"><p>{error?'暫時無法同步家庭遊戲。':'正在打開小光獸的家…'}</p>{error&&<><button onClick={()=>setRetry(n=>n+1)}>重新連線</button> <a href="/parent/dashboard">家長手帳</a></>}</main>;
}
