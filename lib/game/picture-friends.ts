const friends = {
  milk: ['ㄋ','牛奶'], dog: ['D','Dog'], tiger: ['ㄌ','老虎'],
  apple: ['A','Apple'], ball: ['ㄑ','球'], fish: ['ㄩ','魚'],
  sun: ['ㄊ','太陽'], moon: ['M','Moon'], cake: ['ㄉ','蛋糕'],
  car: ['C','Car'], leaf: ['L','Leaf'], flower: ['ㄏ','花'],
} as const;
export type PictureId = keyof typeof friends;
export function friend(id: PictureId) {
  const [symbol, word] = friends[id];
  return { id, symbol, word, lang: /^[A-Z]/.test(symbol) ? 'en-US' : 'zh-TW' };
}
const stops: PictureId[][] = [
  ['milk','apple'], ['dog','ball'], [], ['milk','dog','tiger'], ['fish','sun','car'],
  [], ['cake','moon','flower'], ['leaf','fish','ball'], [], ['tiger','apple','sun'],
];
export function pictureFriends(index: number) {
  return stops[index].map(friend);
}
