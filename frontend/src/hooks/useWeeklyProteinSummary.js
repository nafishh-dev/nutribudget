import { useCallback, useEffect, useState } from 'react';
import api from '../api/client';

export function useWeeklyProteinSummary(endDate = null) {
  const [result, setResult] = useState({
    key: `${endDate || 'latest'}`,
    data: null,
    loading: true,
    error: '',
  });

  const requestKey = `${endDate || 'latest'}`;

  const fetchSummary = useCallback(async (targetEndDate = null, signal = null) => {
    const currentKey = `${targetEndDate || 'latest'}`;
    setResult((prev) => ({ ...prev, loading: true, error: '' }));
    try {
      const { data } = await api.get('/analytics/weekly-protein-summary', {
        params: targetEndDate ? { end_date: targetEndDate } : undefined,
        signal,
      });
      setResult({
        key: currentKey,
        data: data.data || null,
        loading: false,
        error: '',
      });
    } catch (err) {
      if (err.name === 'CanceledError' || err.code === 'ERR_CANCELED') {
        return;
      }
      setResult({
        key: currentKey,
        data: null,
        loading: false,
        error: err.response?.data?.message || 'Gagal memuat ringkasan protein mingguan.',
      });
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetchSummary(endDate, controller.signal);
    return () => {
      controller.abort();
    };
  }, [endDate, fetchSummary]);

  return {
    data: result.loading ? null : result.data,
    loading: result.key !== requestKey || result.loading,
    error: result.error,
    refetch: () => fetchSummary(endDate),
  };
}
