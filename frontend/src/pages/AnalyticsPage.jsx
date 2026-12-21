import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Award, Scale } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/useAuth';
import {
  formatDateShort,
  formatNumber,
  formatProteinPer10k,
  formatRupiah,
  getLocalDateString,
} from '../utils/format';

import { WeeklyProteinSummaryCard } from '../components/WeeklyProteinSummaryCard';

const PERIOD_OPTIONS = [
  { value: 7, label: '7 Hari' },
  { value: 14, label: '14 Hari' },
  { value: 30, label: '30 Hari' },
];

const WEIGHT_FIELDS = ['logged_date', 'weight_kg', 'note'];

const toFiniteNumber = (value) => {
  const num = Number(value);
  return Number.isFinite(num) ? num : 0;
};

export default function AnalyticsPage() {
  const { user, setUser } = useAuth();
  const [days, setDays] = useState(7);
  const [summary, setSummary] = useState(null);
  const [weightLogs, setWeightLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [weightForm, setWeightForm] = useState({
    logged_date: getLocalDateString(0),
    weight_kg: user?.current_weight ? String(user.current_weight) : '',
    note: '',
  });
  const [weightErrors, setWeightErrors] = useState({});
  const [savingWeight, setSavingWeight] = useState(false);
  const fetchDataRequestIdRef = useRef(0);

  const fetchData = useCallback(
    (signal) => {
      const requestId = ++fetchDataRequestIdRef.current;
      return Promise.resolve()
        .then(() =>
          Promise.all([
            api.get('/analytics/summary', { params: { days }, signal }),
            api.get('/weight-logs', { signal }),
          ])
        )
        .then(([summaryRes, weightRes]) => {
          if (signal?.aborted || requestId !== fetchDataRequestIdRef.current) return;
          setSummary(summaryRes.data);
          setWeightLogs(weightRes.data);
        })
        .catch((err) => {
          if (
            err?.code === 'ERR_CANCELED' ||
            err?.name === 'CanceledError' ||
            signal?.aborted ||
            requestId !== fetchDataRequestIdRef.current
          ) {
            return;
          }
          setError('Gagal memuat data analitik.');
        })
        .finally(() => {
          if (!signal?.aborted && requestId === fetchDataRequestIdRef.current) {
            setLoading(false);
          }
        });
    },
    [days]
  );

  useEffect(() => {
    const controller = new AbortController();
    fetchData(controller.signal);
    return () => {
      controller.abort();
    };
  }, [fetchData]);

  const handleWeightFieldChange = (field, value) => {
    setWeightForm((prev) => ({ ...prev, [field]: value }));
    setWeightErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleSaveWeight = async (e) => {
    e.preventDefault();
    setSavingWeight(true);
    setError('');
    setWeightErrors({});
    try {
      const { data } = await api.post('/weight-logs', {
        logged_date: weightForm.logged_date,
        weight_kg: Number(weightForm.weight_kg),
        note: weightForm.note.trim() || null,
      });
      setUser((prev) => (prev ? { ...prev, current_weight: data.current_weight } : prev));
      setWeightForm((prev) => ({ ...prev, note: '' }));
      const weightRes = await api.get('/weight-logs');
      setWeightLogs(weightRes.data);
    } catch (err) {
      const data = err.response?.data;
      const apiErrors =
        err.response?.status === 422 && data?.errors && typeof data.errors === 'object'
          ? data.errors
          : null;
      if (apiErrors && Object.keys(apiErrors).length > 0) {
        setWeightErrors(apiErrors);
        const hasMappedError = WEIGHT_FIELDS.some((field) => apiErrors[field]?.length > 0);
        if (!hasMappedError) {
          setError(data?.message || 'Gagal menyimpan catatan berat badan.');
        }
      } else {
        setError(data?.message || 'Gagal menyimpan catatan berat badan.');
      }
    } finally {
      setSavingWeight(false);
    }
  };

  const summaryMetrics = useMemo(
    () => ({
      totalCost: toFiniteNumber(summary?.total_cost),
      averageDailyCost: toFiniteNumber(summary?.avg_daily_cost),
      averageDailyCalories: toFiniteNumber(summary?.avg_daily_calories),
      averageCostPerProtein:
        summary?.avg_cost_per_protein != null &&
        Number.isFinite(Number(summary.avg_cost_per_protein)) &&
        Number(summary.avg_cost_per_protein) > 0
          ? Number(summary.avg_cost_per_protein)
          : null,
    }),
    [summary]
  );

  const chartTrends = useMemo(
    () =>
      Array.isArray(summary?.daily_trends)
        ? summary.daily_trends.map((item) => ({
            ...item,
            total_cost: toFiniteNumber(item.total_cost),
            target_budget: toFiniteNumber(item.target_budget),
            total_calories: toFiniteNumber(item.total_calories),
            total_protein: toFiniteNumber(item.total_protein),
            label: formatDateShort(item.date),
          }))
        : [],
    [summary]
  );

  const hasTrendData =
    chartTrends.length > 0 &&
    (summary?.logged_days == null || Number(summary.logged_days) > 0) &&
    chartTrends.some(
      (item) => item.total_cost > 0 || item.total_calories > 0 || item.total_protein > 0
    );

  const topProteinFoods = useMemo(
    () => (Array.isArray(summary?.top_protein_foods) ? summary.top_protein_foods : []),
    [summary]
  );

  const weightChartData = useMemo(
    () =>
      weightLogs.map((w) => ({
        ...w,
        label: formatDateShort(w.logged_date),
      })),
    [weightLogs]
  );

  return (
    <div className="space-y-4">
      {/* Header & Period */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#09090B]">
            Analitik &amp; Progres Berat
          </h1>
          <p className="text-xs text-[#71717A] mt-0.5">
            Tren pengeluaran, asupan makro, dan perkembangan berat badan.
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          {PERIOD_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => {
                if (opt.value === days) return;
                setLoading(true);
                setError('');
                setDays(opt.value);
              }}
              className={`min-h-[38px] px-3.5 rounded-[4px] border text-xs font-medium transition-colors cursor-pointer ${
                days === opt.value
                  ? 'bg-[#09090B] text-white border-[#09090B]'
                  : 'bg-white text-[#52525B] border-[#E4E4E7] hover:bg-[#F4F4F5]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="px-3.5 py-2.5 rounded-[4px] bg-[#FEF2F2] border border-[#fecaca] text-xs font-medium text-[#DC2626]">
          {error}
        </div>
      )}
      {/* Weekly Protein Summary Card */}
      <WeeklyProteinSummaryCard />



      {/* Summary KPI Strip */}
      <div className="nb-panel grid grid-cols-2 lg:grid-cols-4 divide-x divide-y lg:divide-y-0 divide-[#E4E4E7]">
        <div className="px-4 py-3">
          <p className="text-xs text-[#52525B]">Total Pengeluaran ({days}h)</p>
          <p className="mt-1 text-lg sm:text-xl font-mono-num font-semibold text-[#09090B]">
            {formatRupiah(summaryMetrics.totalCost)}
          </p>
        </div>
        <div className="px-4 py-3">
          <p className="text-xs text-[#52525B]">Rata-rata Biaya / Hari</p>
          <p className="mt-1 text-lg sm:text-xl font-mono-num font-semibold text-[#09090B]">
            {formatRupiah(summaryMetrics.averageDailyCost)}
          </p>
        </div>
        <div className="px-4 py-3">
          <p className="text-xs text-[#52525B]">Rata-rata Kalori / Hari</p>
          <p className="mt-1 text-lg sm:text-xl font-mono-num font-semibold text-[#09090B]">
            {formatNumber(summaryMetrics.averageDailyCalories, 0)}{' '}
            <span className="text-xs font-normal text-[#71717A]">kkal</span>
          </p>
        </div>
        <div className="px-4 py-3">
          <p className="text-xs text-[#52525B]">
            Info tambahan · rata-rata biaya tiap 1 g protein
          </p>
          <p className="mt-1 text-base font-mono-num font-semibold text-[#C2410C]">
            {summaryMetrics.averageCostPerProtein
              ? formatRupiah(summaryMetrics.averageCostPerProtein)
              : '—'}
          </p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="nb-panel p-4">
          <div className="flex items-baseline justify-between mb-3">
            <h2 className="text-sm font-semibold text-[#09090B]">
              Pengeluaran harian vs target anggaran
            </h2>
            <span className="text-[11px] font-mono-num text-[#71717A]">Rp</span>
          </div>
          <div className="h-60 w-full">
            {loading ? (
              <div className="h-full bg-[#FFFFFF] rounded-[4px] animate-pulse" />
            ) : !hasTrendData ? (
              <div className="h-full rounded-[4px] bg-[#FFFFFF] border border-dashed border-[#E4E4E7] flex items-center justify-center text-xs text-[#71717A]">
                Belum ada data pengeluaran untuk periode ini.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={chartTrends}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E4E4E7" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#71717A' }} />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#71717A' }}
                    tickFormatter={(v) => `${Math.round(v / 1000)}rb`}
                  />
                  <Tooltip
                    formatter={(val, name) => [
                      formatRupiah(val),
                      name === 'total_cost' ? 'Pengeluaran' : 'Target anggaran',
                    ]}
                  />
                  <Bar dataKey="total_cost" fill="#EA580C" radius={[2, 2, 0, 0]} />
                  <Line
                    type="monotone"
                    dataKey="target_budget"
                    stroke="#DC2626"
                    strokeWidth={1.75}
                    strokeDasharray="4 4"
                    dot={false}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="nb-panel p-4">
          <div className="flex items-baseline justify-between mb-3">
            <h2 className="text-sm font-semibold text-[#09090B]">Tren Kalori &amp; Protein</h2>
            <span className="text-[11px] font-mono-num text-[#71717A]">kkal / g</span>
          </div>
          <div className="h-60 w-full">
            {loading ? (
              <div className="h-full bg-[#FFFFFF] rounded-[4px] animate-pulse" />
            ) : !hasTrendData ? (
              <div className="h-full rounded-[4px] bg-[#FFFFFF] border border-dashed border-[#E4E4E7] flex items-center justify-center text-xs text-[#71717A]">
                Belum ada data kalori dan protein untuk periode ini.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={chartTrends}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E4E4E7" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#71717A' }} />
                  <YAxis
                    yAxisId="left"
                    tick={{ fontSize: 11, fill: '#c25e1a' }}
                    label={{
                      value: 'Kalori (kkal)',
                      angle: -90,
                      position: 'insideLeft',
                      fill: '#52525B',
                      fontSize: 10,
                    }}
                  />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    tick={{ fontSize: 11, fill: '#C2410C' }}
                    label={{
                      value: 'Protein (g)',
                      angle: 90,
                      position: 'insideRight',
                      fill: '#52525B',
                      fontSize: 10,
                    }}
                  />
                  <Tooltip
                    formatter={(val, name) => [
                      name === 'total_calories'
                        ? `${formatNumber(val, 0)} kkal`
                        : `${formatNumber(val, 1)} g`,
                      name === 'total_calories' ? 'Kalori' : 'Protein',
                    ]}
                  />
                  <Bar
                    yAxisId="left"
                    dataKey="total_calories"
                    fill="#eed6c4"
                    radius={[2, 2, 0, 0]}
                  />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="total_protein"
                    stroke="#EA580C"
                    strokeWidth={2}
                    dot={{ r: 2.5, fill: '#EA580C' }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Weight Tracking + Top 5 Leaderboard */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 nb-panel p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-[#09090B] flex items-center gap-1.5">
              <Scale className="w-4 h-4 text-[#C2410C]" />
              <span>Progres Berat Badan</span>
            </h2>
            <p className="text-xs font-mono-num text-[#71717A]">
              Saat ini:{' '}
              <strong className="text-[#09090B]">
                {user?.current_weight ? `${formatNumber(user.current_weight, 1)} kg` : '—'}
              </strong>{' '}
              · Target:{' '}
              <strong className="text-[#C2410C]">
                {user?.target_weight ? `${formatNumber(user.target_weight, 1)} kg` : '—'}
              </strong>
            </p>
          </div>

          <div className="h-52 w-full">
            {weightChartData.length === 0 ? (
              <div className="h-full rounded-[4px] bg-[#FFFFFF] border border-dashed border-[#E4E4E7] flex items-center justify-center text-xs text-[#71717A]">
                Belum ada catatan berat badan. Catat timbangan pertama Anda di bawah.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={weightChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E4E4E7" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#71717A' }} />
                  <YAxis
                    domain={['auto', 'auto']}
                    tick={{ fontSize: 11, fill: '#71717A' }}
                    unit=" kg"
                  />
                  <Tooltip formatter={(val) => [`${formatNumber(val, 1)} kg`, 'Berat']} />
                  {user?.target_weight && (
                    <ReferenceLine
                      y={Number(user.target_weight)}
                      stroke="#EA580C"
                      strokeDasharray="4 4"
                      label={{
                        value: `Target ${user.target_weight} kg`,
                        position: 'insideTopRight',
                        fill: '#EA580C',
                        fontSize: 11,
                      }}
                    />
                  )}
                  <Line
                    type="monotone"
                    dataKey="weight_kg"
                    stroke="#09090B"
                    strokeWidth={2}
                    dot={{ r: 3, fill: '#09090B' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>

          <form
            onSubmit={handleSaveWeight}
            className="pt-3 border-t border-[#E4E4E7] grid grid-cols-1 sm:grid-cols-4 gap-2.5 items-end"
          >
            <div>
              <label htmlFor="wl-date" className="block text-xs font-medium text-[#52525B] mb-1">
                Tanggal
              </label>
              <input
                id="wl-date"
                type="date"
                required
                value={weightForm.logged_date}
                onChange={(e) => handleWeightFieldChange('logged_date', e.target.value)}
                className="nb-input font-mono-num text-xs"
              />
              {weightErrors.logged_date?.[0] && (
                <p className="mt-1 text-xs text-[#DC2626]">{weightErrors.logged_date[0]}</p>
              )}
            </div>
            <div>
              <label htmlFor="wl-kg" className="block text-xs font-medium text-[#52525B] mb-1">
                Berat (kg)
              </label>
              <input
                id="wl-kg"
                type="number"
                step="0.1"
                min="20"
                max="400"
                required
                value={weightForm.weight_kg}
                onChange={(e) => handleWeightFieldChange('weight_kg', e.target.value)}
                placeholder="69.5"
                className="nb-input font-mono-num font-semibold"
              />
              {weightErrors.weight_kg?.[0] && (
                <p className="mt-1 text-xs text-[#DC2626]">{weightErrors.weight_kg[0]}</p>
              )}
            </div>
            <div>
              <label htmlFor="wl-note" className="block text-xs font-medium text-[#52525B] mb-1">
                Catatan (opsional)
              </label>
              <input
                id="wl-note"
                type="text"
                value={weightForm.note}
                onChange={(e) => handleWeightFieldChange('note', e.target.value)}
                placeholder="Pagi sebelum makan"
                className="nb-input"
              />
              {weightErrors.note?.[0] && (
                <p className="mt-1 text-xs text-[#DC2626]">{weightErrors.note[0]}</p>
              )}
            </div>
            <button type="submit" disabled={savingWeight} className="nb-btn-primary">
              {savingWeight ? 'Menyimpan...' : 'Catat Berat'}
            </button>
          </form>
        </div>

        {/* Top 5 Protein Leaderboard */}
        <div className="nb-panel overflow-hidden flex flex-col">
          <div className="px-4 py-3 border-b border-[#E4E4E7] bg-[#F4F4F5]/60">
            <h2 className="text-sm font-semibold text-[#09090B] flex items-center gap-1.5">
              <Award className="w-4 h-4 text-[#C2410C]" />
              <span>5 Sumber Protein Hemat</span>
            </h2>
            <p className="text-[11px] text-[#71717A] mt-0.5">
              g protein per Rp 10.000 · makin besar, makin hemat
            </p>
          </div>

          {topProteinFoods.length === 0 ? (
            <div className="flex-1 min-h-32 rounded-[4px] bg-[#FFFFFF] flex items-center justify-center px-4 text-center text-xs text-[#71717A]">
              Belum ada data bahan makanan untuk peringkat protein.
            </div>
          ) : (
            <ol className="divide-y divide-[#E4E4E7]">
              {topProteinFoods.map((food, idx) => (
              <li key={food.id} className="px-4 py-2.5 flex items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`h-6 w-6 rounded-[3px] text-[11px] font-mono-num font-semibold flex items-center justify-center shrink-0 ${
                      idx === 0
                        ? 'bg-[#C2410C] text-white'
                        : 'bg-[#FFFFFF] border border-[#E4E4E7] text-[#09090B]'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[13px] font-medium text-[#09090B] truncate">{food.name}</p>
                    <p className="text-[11px] font-mono-num text-[#71717A]">
                      {formatNumber(toFiniteNumber(food.protein), 1)}g P ·{' '}
                      {formatRupiah(toFiniteNumber(food.price))}
                    </p>
                  </div>
                </div>
                <span className="text-xs font-mono-num font-semibold text-[#C2410C] shrink-0">
                  {formatProteinPer10k(food.protein_per_1k * 10)} g protein / Rp 10.000
                </span>
              </li>
              ))}
            </ol>
          )}
        </div>
      </div>
    </div>
  );
}
