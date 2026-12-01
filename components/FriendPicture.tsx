import type { PictureId } from '@/lib/game/picture-friends';

const art = {
  milk: <><path fill="#71b9db" d="M27 25l9-11h28l8 13v52H27z"/><path fill="white" d="M27 28l9-11 8 11v51H27z"/><path fill="#e8f8fc" d="M44 28h28v51H44z"/><path fill="#4caccf" d="M44 39h28v26H44z"/><path fill="white" d="M58 43c-2 5-7 9-7 13a7 7 0 0014 0c0-4-5-9-7-13z"/></>,
  dog: <><path fill="#9d6744" d="M29 28Q15 19 11 45t19 4m36-21q16-9 19 17T65 49"/><ellipse fill="#e8b279" cx="48" cy="48" rx="27" ry="29"/><circle fill="#d39663" cx="60" cy="41" r="10" stroke="none"/><path fill="#fff1d6" d="M31 59q17-18 34 0-2 16-17 15T31 59z"/><path fill="#54392f" d="m43 54 11 0-5 7z"/><path d="M35 44h1m22 0h1M48 60v4q-6 6-9 0m9 0q6 6 9 0"/></>,
  tiger: <><g fill="#eca346"><circle cx="27" cy="26" r="12"/><circle cx="69" cy="26" r="12"/><ellipse cx="48" cy="48" rx="31" ry="29"/></g><path fill="#493e38" d="m38 21 6 12 3-13m6 0 2 13 7-11M18 43l15 5-15 1m60-6-15 5 15 1"/><path fill="#fff2d4" d="M28 59q19-16 40 0-6 15-20 15T28 59z"/><path d="M34 45h2m23 0h2m-18 9h10l-5 5zM48 60v5m-19-8-10-2m11 6-11 1m47-5 10-2m-11 6 11 1"/></>,
  apple: <><path fill="#f6695b" d="M48 31c-24-17-43 6-32 30 8 21 18 23 32 17 14 6 26 2 33-20 7-23-12-42-33-27z"/><path d="M48 32q-1-13 5-20"/><path fill="#71ae67" d="M50 25q14-17 26-13-5 15-26 13z"/><path stroke="white" d="M24 48q0-6 5-10"/></>,
  ball: <><circle fill="#f5bb4b" cx="48" cy="48" r="32"/><path fill="#ef806a" d="M25 26q35 2 51 38l-9 9Q56 43 20 35z"/><path fill="#68b9bf" d="M17 55q23 11 51-32l6 7Q52 72 20 64z"/></>,
  fish: <><path fill="#e98553" d="m63 47 19-16v34L63 52z"/><path fill="#f8b951" d="M13 48q20-35 49-14 15 14 0 27-27 22-49-13z"/><path fill="#e77751" d="m43 47 13-6-5 15z"/><circle cx="28" cy="44" r="3" fill="#344650"/></>,
  sun: <><g stroke="#dd9433" strokeWidth="5"><path d="M48 8v9m0 62v9M8 48h9m62 0h9M19 19l7 7m44 44 7 7M19 77l7-7m44-44 7-7"/></g><circle fill="#ffca4e" cx="48" cy="48" r="23"/><path d="M39 46h1m16 0h1m-15 9q6 5 12-1"/></>,
  moon: <><path fill="#f7cd6b" d="M59 15A34 34 0 1069 76c-27 0-37-37-10-61z"/><path fill="#edb355" d="m72 21 2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/></>,
  cake: <><path fill="#efb178" d="M16 47h64v28H16z"/><path fill="#f39fae" d="M16 57h64v7H16z"/><path fill="#fff8de" d="m16 47 37-20 27 20v6q-6 9-12 1-7 9-13 0-6 9-13 0-6 9-13 0-7 9-13 0z"/><circle fill="#eb6766" cx="53" cy="28" r="7"/></>,
  car: <><path fill="#6aaff0" d="m16 48 9-20h32l15 19 9 2v16H12V52z"/><path fill="#e7f5ff" d="m30 33-6 13h17V33zm18 0v13h15L54 33z"/><g fill="#536170"><circle cx="28" cy="65" r="9"/><circle cx="66" cy="65" r="9"/></g></>,
  leaf: <><path fill="#7cbd74" d="M21 70Q13 31 77 17q1 54-46 55z"/><path d="m16 80 46-46m-25 25-2-13m14 2 13 1"/></>,
  flower: <><path d="M48 45v36" stroke="#539861"/><path fill="#86bd73" d="M48 72q-20 0-25-15 20 1 25 15z"/><g fill="#f397a7"><circle cx="48" cy="22" r="11"/><circle cx="63" cy="32" r="11"/><circle cx="59" cy="47" r="11"/><circle cx="38" cy="47" r="11"/><circle cx="33" cy="32" r="11"/></g><circle fill="#ffd05c" cx="48" cy="35" r="10"/></>,
};
export function FriendPicture({ id }: { id: PictureId }) {
  return <svg viewBox="0 0 96 96" aria-hidden="true" fill="none" stroke="#47514d" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round">{art[id]}</svg>;
}
export function ListenIcon() {
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3zM15 8q4 4 0 8m3-11q7 7 0 14"/></svg>;
}
