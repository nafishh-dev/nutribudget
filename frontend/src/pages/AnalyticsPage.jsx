import { useCallback, useEffect, useMemo, useState } from 'react';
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
  formatRupiah,
  getLocalDateString,
} from '../utils/format';

import { WeeklyProteinSummaryCard } from '../components/WeeklyProteinSummaryCard';

const PERIOD_OPTIONS = [
  { value: 7, label: '7 Hari' },
  { value: 14, label: '14 Hari' },
  { value: 30, label: '30 Hari' },
];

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
  const [savingWeight, setSavingWeight] = useState(false);

  const fetchData = useCallback(
    () =>
      Promise.resolve()
        .then(() =>
          Promise.all([
            api.get('/analytics/summary', { params: { days } }),
            api.get('/weight-logs'),
          ])
        )
        .then(([summaryRes, weightRes]) => {
          setSummary(summaryRes.data);
          setWeightLogs(weightRes.data);
        })
        .catch(() => {
          setError('Gagal memuat data analitik.');
        })
        .finally(() => {
          setLoading(false);
        }),
    [days]
  );

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSaveWeight = async (e) => {
    e.preventDefault();
    setSavingWeight(true);
    setError('');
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
      setError(err.response?.data?.message || 'Gagal menyimpan catatan berat badan.');
    } finally {
      setSavingWeight(false);
    }
  };

  const summaryMetrics = useMemo(
    () => ({
      totalCost: Number(summary?.total_cost ?? 0),
      averageDailyCost: Number(summary?.avg_daily_cost ?? 0),
      averageDailyCalories: Number(summary?.avg_daily_calories ?? 0),
      averageCostPerProtein:
        summary?.avg_cost_per_protein == null
          ? null
          : Number(summary.avg_cost_per_protein),
    }),
    [summary]
  );

  const chartTrends = useMemo(
    () =>
      (summary?.daily_trends || []).map((item) => ({
        ...item,
        label: formatDateShort(item.date),
      })),
    [summary?.daily_trends]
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
          <p className="text-xs text-[#52525B]">Rata-rata Cost / g Protein</p>
          <p className="mt-1 text-lg sm:text-xl font-mono-num font-semibold text-[#EA580C]">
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
              Pengeluaran Harian vs Target Budget
            </h2>
            <span className="text-[11px] font-mono-num text-[#71717A]">IDR</span>
          </div>
          <div className="h-60 w-full">
            {loading ? (
              <div className="h-full bg-[#FFFFFF] rounded-[4px] animate-pulse" />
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
                      name === 'total_cost' ? 'Pengeluaran' : 'Target Budget',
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
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={chartTrends}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E4E4E7" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#71717A' }} />
                  <YAxis yAxisId="left" tick={{ fontSize: 11, fill: '#c25e1a' }} />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    tick={{ fontSize: 11, fill: '#EA580C' }}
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
              <Scale className="w-4 h-4 text-[#EA580C]" />
              <span>Progres Berat Badan</span>
            </h2>
            <p className="text-xs font-mono-num text-[#71717A]">
              Saat ini:{' '}
              <strong className="text-[#09090B]">
                {user?.current_weight ? `${formatNumber(user.current_weight, 1)} kg` : '—'}
              </strong>{' '}
              · Target:{' '}
              <strong className="text-[#EA580C]">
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
                onChange={(e) => setWeightForm((p) => ({ ...p, logged_date: e.target.value }))}
                className="nb-input font-mono-num text-xs"
              />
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
                onChange={(e) => setWeightForm((p) => ({ ...p, weight_kg: e.target.value }))}
                placeholder="69.5"
                className="nb-input font-mono-num font-semibold"
              />
            </div>
            <div>
              <label htmlFor="wl-note" className="block text-xs font-medium text-[#52525B] mb-1">
                Catatan (opsional)
              </label>
              <input
                id="wl-note"
                type="text"
                value={weightForm.note}
                onChange={(e) => setWeightForm((p) => ({ ...p, note: e.target.value }))}
                placeholder="Pagi sebelum makan"
                className="nb-input"
              />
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
              <Award className="w-4 h-4 text-[#EA580C]" />
              <span>Top 5 Sumber Protein Hemat</span>
            </h2>
            <p className="text-[11px] text-[#71717A] mt-0.5">Gram protein per Rp 1.000</p>
          </div>

          <ol className="divide-y divide-[#E4E4E7]">
            {(summary?.top_protein_foods || []).map((food, idx) => (
              <li key={food.id} className="px-4 py-2.5 flex items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`h-6 w-6 rounded-[3px] text-[11px] font-mono-num font-semibold flex items-center justify-center shrink-0 ${
                      idx === 0
                        ? 'bg-[#EA580C] text-white'
                        : 'bg-[#FFFFFF] border border-[#E4E4E7] text-[#09090B]'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[13px] font-medium text-[#09090B] truncate">{food.name}</p>
                    <p className="text-[11px] font-mono-num text-[#71717A]">
                      {formatNumber(food.protein, 1)}g P · {formatRupiah(food.price)}
                    </p>
                  </div>
                </div>
                <span className="text-xs font-mono-num font-semibold text-[#EA580C] shrink-0">
                  {formatNumber(food.protein_per_1k, 1)}g/1rb
                </span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}
