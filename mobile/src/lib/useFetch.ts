import { useCallback, useEffect, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { api } from './api';

export function useFetch<T>(path: string | null, { refetchOnFocus = false } = {}) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(!!path);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (mode: 'initial' | 'refresh' | 'silent' = 'initial') => {
    if (!path) return;
    if (mode === 'refresh') setRefreshing(true); else if (mode === 'initial') setLoading(true);
    try { setData(await api<T>(path)); setError(null); } catch (e: any) { setError(e.message); }
    finally { setLoading(false); setRefreshing(false); }
  }, [path]);

  useEffect(() => { load(); }, [load]);
  useFocusEffect(useCallback(() => { if (refetchOnFocus) load('silent'); }, [refetchOnFocus, load]));
  return { data, setData, error, loading, refreshing, reload: () => load('initial'), refresh: () => load('refresh'), silent: () => load('silent') };
}
