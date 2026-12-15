import { useEffect, useState } from 'react';
import { loadRepertoire, type Repertoire } from './library';

export function useRepertoire(): { data: Repertoire | null; error: string | null } {
  const [data, setData] = useState<Repertoire | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    loadRepertoire()
      .then((d) => alive && setData(d))
      .catch((e: unknown) => alive && setError(e instanceof Error ? e.message : String(e)));
    return () => {
      alive = false;
    };
  }, []);
  return { data, error };
}
