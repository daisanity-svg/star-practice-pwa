'use client';
import { useEffect, useState } from 'react';
import { familyClient } from '@/lib/game/family-client';
import { readCardImage } from '@/lib/game/card-image';
import type { FamilyCard } from '@/lib/game/family';

type Source = FamilyCard['image'];
type Photo = { image: Source; src?: string };

export function CardPhoto({ card, retryable = false }: {
  card: Pick<FamilyCard, 'image' | 'name'>; retryable?: boolean;
}) {
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [attempt, setAttempt] = useState(0);
  const image = card.image;
  useEffect(() => {
    let active = true;
    let fallbackUrl: string | undefined;
    async function load() {
      if (typeof image === 'string' && /^data:image\/(?:png|jpeg|webp);base64,/i.test(image)) {
        if (active) setPhoto({ image, src:image });
        return;
      }
      const bucket = familyClient.storage.from('star-family-cards');
      let bytes: Blob;
      if (typeof image === 'string') {
        const { data, error } = await bucket.download(image);
        if (error || !data) throw Error('無法下載卡圖');
        bytes = data;
      } else bytes = image;
      if (!active) return;
      let src: string;
      try {
        src = await readCardImage(bytes);
        const preview = new Image();
        preview.src = src;
        await preview.decode();
      } catch {
        if (!active) return;
        fallbackUrl = URL.createObjectURL(bytes);
        src = fallbackUrl;
      }
      if (active) setPhoto({ image, src });
    }
    load().catch(() => { if (active) setPhoto({ image }); });
    return () => { active = false; if (fallbackUrl) URL.revokeObjectURL(fallbackUrl); };
  }, [image, attempt]);

  if (!photo || photo.image !== image) return <span role="status">正在打開卡圖…</span>;
  if (!photo.src) return <span role="status">卡圖暫時無法顯示。{retryable && <button type="button" onClick={() => {
    setPhoto(null);
    setAttempt(n => n + 1);
  }}>重新載入卡圖</button>}</span>;
  return <img className="family-photo" src={photo.src} alt={card.name} onError={() => setPhoto({ image })}/>;
}
