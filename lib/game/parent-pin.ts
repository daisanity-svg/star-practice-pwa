const KEY='star-family-parent-pin';
const LIMIT='star-family-pin-attempts';
export function hasPin(){return !!localStorage.getItem(KEY);}
async function digest(pin:string,salt:Uint8Array<ArrayBuffer>){
  const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(pin),'PBKDF2',false,['deriveBits']);
  const bits=await crypto.subtle.deriveBits({name:'PBKDF2',salt,iterations:160000,hash:'SHA-256'},key,256);
  return Array.from(new Uint8Array(bits)).join('.');
}
export async function unlockParent(pin:string,confirm:string){
  if(!/^\d{6}$/.test(pin)) throw Error('請輸入六位數字的家長密碼。');
  const raw=localStorage.getItem(KEY);
  if (!raw) {
    if(pin!==confirm) throw Error('兩次輸入的密碼不同。');
    const salt=crypto.getRandomValues(new Uint8Array(16));
    localStorage.setItem(KEY,JSON.stringify({salt:[...salt],hash:await digest(pin,salt)}));
    return;
  }
  const attempts=JSON.parse(localStorage.getItem(LIMIT)||'{"count":0,"until":0}');
  if(attempts.until>Date.now()) throw Error('請稍候一分鐘再試。');
  const entry=JSON.parse(raw);
  if(await digest(pin,new Uint8Array(entry.salt))!==entry.hash){
    const count=(attempts.until?0:attempts.count)+1;
    localStorage.setItem(LIMIT,JSON.stringify({count,until:count>=5?Date.now()+60000:0}));
    throw Error('密碼不符，請再試一次。');
  }
  localStorage.removeItem(LIMIT);
}
