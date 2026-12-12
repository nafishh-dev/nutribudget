import { useCallback, useEffect, useState } from 'react';
import api from '../api/client';

export function useWeeklyProteinSummary(endDate = null, refreshTrigger = 0) {
  const [manualRefreshTrigger, setManualRefreshTrigger] = useState(0);
  const [result, setResult] = useState({
    key: `${endDate || 'latest'}:${refreshTrigger}:${manualRefreshTrigger}`,
    data: null,
    loading: true,
    error: '',
  });

  const requestKey = `${endDate || 'latest'}:${refreshTrigger}:${manualRefreshTrigger}`;

  const fetchSummary = useCallback(
    (
      targetEndDate = null,
      signal = null,
      targetRefreshTrigger = 0,
      targetManualRefreshTrigger = 0
    ) => {
      const currentKey = `${targetEndDate || 'latest'}:${targetRefreshTrigger}:${targetManualRefreshTrigger}`;
      return Promise.resolve()
        .then(() =>
          api.get('/analytics/weekly-protein-summary', {
            params: targetEndDate ? { end_date: targetEndDate } : undefined,
            signal,
          })
        )
        .then(({ data }) => {
          setResult({
            key: currentKey,
            data: data.data || null,
            loading: false,
            error: '',
          });
        })
        .catch((err) => {
          if (err.name === 'CanceledError' || err.code === 'ERR_CANCELED') {
            return;
          }
          setResult({
            key: currentKey,
            data: null,
            loading: false,
            error: err.response?.data?.message || 'Gagal memuat ringkasan protein mingguan.',
          });
        });
    },
    []
  );

  useEffect(() => {
    const controller = new AbortController();
    fetchSummary(endDate, controller.signal, refreshTrigger, manualRefreshTrigger);
    return () => {
      controller.abort();
    };
  }, [endDate, fetchSummary, manualRefreshTrigger, refreshTrigger]);

  return {
    data: result.loading ? null : result.data,
    loading: result.key !== requestKey || result.loading,
    error: result.error,
    refetch: () => setManualRefreshTrigger((current) => current + 1),
  };
}
