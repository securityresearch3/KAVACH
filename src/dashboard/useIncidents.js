import { useCallback, useEffect, useState } from 'react';
import { loadIncidents } from '../data/repository.js';

// Loads incidents once, and again whenever `refresh()` is called.
// The dashboard only ever talks to this hook, never to a source directly.
export function useIncidents() {
  const [state, setState] = useState({ loading: true, incidents: [], sources: [], updatedAt: null, error: null });

  const refresh = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const { incidents, sources } = await loadIncidents({ sinceDays: 60 });
      setState({ loading: false, incidents, sources, updatedAt: new Date(), error: null });
    } catch (e) {
      setState((s) => ({ ...s, loading: false, error: String(e?.message || e) }));
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { ...state, refresh };
}
