import { useCallback, useEffect, useState } from 'react';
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
import { useAuth } from '../context/AuthContext';
import {
  formatDateShort,
  formatNumber,
  formatRupiah,
  getLocalDateString,
} from '../utils/format';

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

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [summaryRes, weightRes] = await Promise.all([
        api.get('/analytics/summary', { params: { days } }),
        api.get('/weight-logs'),
      ]);
      setSummary(summaryRes.data);
      setWeightLogs(weightRes.data);
    } catch {
      setError('Gagal memuat data analitik.');
    } finally {
      setLoading(false);
    }
  }, [days]);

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

  const chartTrends = (summary?.daily_trends || []).map((item) => ({
    ...item,
    label: formatDateShort(item.date),
  }));

  const weightChartData = weightLogs.map((w) => ({
    ...w,
    label: formatDateShort(w.logged_date),
  }));

  return (
    <div className="space-y-4">
      {/* Header & Period */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#141614]">
            Analitik &amp; Progres Berat
          </h1>
          <p className="text-xs text-[#6e746e] mt-0.5">
            Tren pengeluaran, asupan makro, dan perkembangan berat badan.
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          {PERIOD_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setDays(opt.value)}
              className={`min-h-[38px] px-3.5 rounded-[4px] border text-xs font-medium transition-colors cursor-pointer ${
                days === opt.value
                  ? 'bg-[#141614] text-white border-[#141614]'
                  : 'bg-white text-[#474c47] border-[#dad7ce] hover:bg-[#efede7]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="px-3.5 py-2.5 rounded-[4px] bg-[#fef2f2] border border-[#fecaca] text-xs font-medium text-[#b91c1c]">
          {error}
        </div>
      )}

      {/* Summary KPI Strip */}
      <div className="nb-panel grid grid-cols-2 lg:grid-cols-4 divide-x divide-y lg:divide-y-0 divide-[#dad7ce]">
        <div className="px-4 py-3">
          <p className="text-xs text-[#474c47]">Total Pengeluaran ({days}h)</p>
          <p className="mt-1 text-lg sm:text-xl font-mono-num font-semibold text-[#141614]">
            {formatRupiah(summary?.total_cost)}
          </p>
        </div>
        <div className="px-4 py-3">
          <p className="text-xs text-[#474c47]">Rata-rata Biaya / Hari</p>
          <p className="mt-1 text-lg sm:text-xl font-mono-num font-semibold text-[#141614]">
            {formatRupiah(summary?.avg_daily_cost)}
          </p>
        </div>
        <div className="px-4 py-3">
          <p className="text-xs text-[#474c47]">Rata-rata Kalori / Hari</p>
          <p className="mt-1 text-lg sm:text-xl font-mono-num font-semibold text-[#141614]">
            {formatNumber(summary?.avg_daily_calories, 0)}{' '}
            <span className="text-xs font-normal text-[#6e746e]">kkal</span>
          </p>
        </div>
        <div className="px-4 py-3">
          <p className="text-xs text-[#474c47]">Rata-rata Cost / g Protein</p>
          <p className="mt-1 text-lg sm:text-xl font-mono-num font-semibold text-[#136f4a]">
            {summary?.avg_cost_per_protein ? formatRupiah(summary.avg_cost_per_protein) : '—'}
          </p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="nb-panel p-4">
          <div className="flex items-baseline justify-between mb-3">
            <h2 className="text-sm font-semibold text-[#141614]">
              Pengeluaran Harian vs Target Budget
            </h2>
            <span className="text-[11px] font-mono-num text-[#6e746e]">IDR</span>
          </div>
          <div className="h-60 w-full">
            {loading ? (
              <div className="h-full bg-[#f5f4f0] rounded-[4px] animate-pulse" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={chartTrends}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#dad7ce" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#6e746e' }} />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#6e746e' }}
                    tickFormatter={(v) => `${Math.round(v / 1000)}rb`}
                  />
                  <Tooltip
                    formatter={(val, name) => [
                      formatRupiah(val),
                      name === 'total_cost' ? 'Pengeluaran' : 'Target Budget',
                    ]}
                  />
                  <Bar dataKey="total_cost" fill="#136f4a" radius={[2, 2, 0, 0]} />
                  <Line
                    type="monotone"
                    dataKey="target_budget"
                    stroke="#b91c1c"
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
            <h2 className="text-sm font-semibold text-[#141614]">Tren Kalori &amp; Protein</h2>
            <span className="text-[11px] font-mono-num text-[#6e746e]">kkal / g</span>
          </div>
          <div className="h-60 w-full">
            {loading ? (
              <div className="h-full bg-[#f5f4f0] rounded-[4px] animate-pulse" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={chartTrends}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#dad7ce" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#6e746e' }} />
                  <YAxis yAxisId="left" tick={{ fontSize: 11, fill: '#c25e1a' }} />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    tick={{ fontSize: 11, fill: '#136f4a' }}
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
                    stroke="#136f4a"
                    strokeWidth={2}
                    dot={{ r: 2.5, fill: '#136f4a' }}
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
            <h2 className="text-sm font-semibold text-[#141614] flex items-center gap-1.5">
              <Scale className="w-4 h-4 text-[#136f4a]" />
              <span>Progres Berat Badan</span>
            </h2>
            <p className="text-xs font-mono-num text-[#6e746e]">
              Saat ini:{' '}
              <strong className="text-[#141614]">
                {user?.current_weight ? `${formatNumber(user.current_weight, 1)} kg` : '—'}
              </strong>{' '}
              · Target:{' '}
              <strong className="text-[#136f4a]">
                {user?.target_weight ? `${formatNumber(user.target_weight, 1)} kg` : '—'}
              </strong>
            </p>
          </div>

          <div className="h-52 w-full">
            {weightChartData.length === 0 ? (
              <div className="h-full rounded-[4px] bg-[#f5f4f0] border border-dashed border-[#dad7ce] flex items-center justify-center text-xs text-[#6e746e]">
                Belum ada catatan berat badan. Catat timbangan pertama Anda di bawah.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={weightChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#dad7ce" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#6e746e' }} />
                  <YAxis
                    domain={['auto', 'auto']}
                    tick={{ fontSize: 11, fill: '#6e746e' }}
                    unit=" kg"
                  />
                  <Tooltip formatter={(val) => [`${formatNumber(val, 1)} kg`, 'Berat']} />
                  {user?.target_weight && (
                    <ReferenceLine
                      y={Number(user.target_weight)}
                      stroke="#136f4a"
                      strokeDasharray="4 4"
                      label={{
                        value: `Target ${user.target_weight} kg`,
                        position: 'insideTopRight',
                        fill: '#136f4a',
                        fontSize: 11,
                      }}
                    />
                  )}
                  <Line
                    type="monotone"
                    dataKey="weight_kg"
                    stroke="#141614"
                    strokeWidth={2}
                    dot={{ r: 3, fill: '#141614' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>

          <form
            onSubmit={handleSaveWeight}
            className="pt-3 border-t border-[#dad7ce] grid grid-cols-1 sm:grid-cols-4 gap-2.5 items-end"
          >
            <div>
              <label htmlFor="wl-date" className="block text-xs font-medium text-[#474c47] mb-1">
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
              <label htmlFor="wl-kg" className="block text-xs font-medium text-[#474c47] mb-1">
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
              <label htmlFor="wl-note" className="block text-xs font-medium text-[#474c47] mb-1">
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
          <div className="px-4 py-3 border-b border-[#dad7ce] bg-[#efede7]/60">
            <h2 className="text-sm font-semibold text-[#141614] flex items-center gap-1.5">
              <Award className="w-4 h-4 text-[#136f4a]" />
              <span>Top 5 Sumber Protein Hemat</span>
            </h2>
            <p className="text-[11px] text-[#6e746e] mt-0.5">Gram protein per Rp 1.000</p>
          </div>

          <ol className="divide-y divide-[#dad7ce]">
            {(summary?.top_protein_foods || []).map((food, idx) => (
              <li key={food.id} className="px-4 py-2.5 flex items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`h-6 w-6 rounded-[3px] text-[11px] font-mono-num font-semibold flex items-center justify-center shrink-0 ${
                      idx === 0
                        ? 'bg-[#136f4a] text-white'
                        : 'bg-[#f5f4f0] border border-[#dad7ce] text-[#141614]'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[13px] font-medium text-[#141614] truncate">{food.name}</p>
                    <p className="text-[11px] font-mono-num text-[#6e746e]">
                      {formatNumber(food.protein, 1)}g P · {formatRupiah(food.price)}
                    </p>
                  </div>
                </div>
                <span className="text-xs font-mono-num font-semibold text-[#136f4a] shrink-0">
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
