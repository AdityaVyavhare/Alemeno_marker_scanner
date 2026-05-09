import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from 'react';

export type MarkerImage = {
  id: string;
  capturedAt: number;
  score: number;
  base64Png: string;
};

type MarkerContextValue = {
  markers: MarkerImage[];
  addMarker: (m: Omit<MarkerImage, 'id' | 'capturedAt'>) => void;
  reset: () => void;
};

const MarkerContext = createContext<MarkerContextValue | null>(null);

function makeId() {
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function MarkerProvider({children}: {children: React.ReactNode}) {
  const [markers, setMarkers] = useState<MarkerImage[]>([]);

  const addMarker = useCallback((m: Omit<MarkerImage, 'id' | 'capturedAt'>) => {
    setMarkers(prev => {
      if (prev.length >= 20) {
        return prev;
      }

      const now = Date.now();
      const last = prev[prev.length - 1];
      // Simple dedupe: avoid spamming multiple captures from the same steady frame.
      if (last && now - last.capturedAt < 250) {
        return prev;
      }

      return [...prev, {id: makeId(), capturedAt: now, ...m}];
    });
  }, []);

  const reset = useCallback(() => setMarkers([]), []);

  const value = useMemo(
    () => ({markers, addMarker, reset}),
    [markers, addMarker, reset],
  );
  return (
    <MarkerContext.Provider value={value}>{children}</MarkerContext.Provider>
  );
}

export function useMarkers() {
  const ctx = useContext(MarkerContext);
  if (!ctx) {
    throw new Error('useMarkers must be used within MarkerProvider');
  }
  return ctx;
}
