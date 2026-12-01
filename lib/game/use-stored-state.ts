'use client';

import { useSyncExternalStore } from 'react';

function subscribe(notify: () => void) {
  window.addEventListener('storage', notify);
  window.addEventListener('star-progress', notify);
  return () => {
    window.removeEventListener('storage', notify);
    window.removeEventListener('star-progress', notify);
  };
}

export function useStoredValue(key: string) {
  return useSyncExternalStore(subscribe, () => {
    try { return window.localStorage.getItem(key); } catch { return null; }
  }, () => null);
}
