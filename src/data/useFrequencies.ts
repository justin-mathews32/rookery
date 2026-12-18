import { useEffect, useState } from 'react';
import type { FrequencyData } from './types';
import { loadFrequencies } from './library';

/** null while loading or when no popularity data has been generated. */
export function useFrequencies(): FrequencyData | null {
  const [data, setData] = useState<FrequencyData | null>(null);
  useEffect(() => {
    let alive = true;
    loadFrequencies().then((d) => alive && setData(d));
    return () => {
      alive = false;
    };
  }, []);
  return data;
}
