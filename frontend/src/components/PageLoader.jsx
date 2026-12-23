import { useEffect, useState } from 'react';

const LOADING_TIPS = [
  'Server sedang bangun dan menyiapkan data Anda...',
  'Tips: telur dan tempe termasuk sumber protein paling hemat.',
  'Tips: catat makan segera agar anggaran harian tetap akurat.',
  'Tips: bandingkan harga per porsi protein di katalog makanan.',
];

export default function PageLoader({
  delayMs = 0,
  fullScreen = true,
  label = 'Memuat NutriBudget',
}) {
  const [visible, setVisible] = useState(delayMs <= 0);
  const [tipIndex, setTipIndex] = useState(-1);
  const [showReload, setShowReload] = useState(false);

  useEffect(() => {
    if (delayMs <= 0) return undefined;
    const timer = setTimeout(() => setVisible(true), delayMs);
    return () => clearTimeout(timer);
  }, [delayMs]);

  useEffect(() => {
    if (!visible) return undefined;

    let rotateTimer;
    const tipTimer = setTimeout(() => {
      setTipIndex(0);
      rotateTimer = setInterval(() => {
        setTipIndex((prev) => (prev + 1) % LOADING_TIPS.length);
      }, 4000);
    }, 3500);

    const reloadTimer = setTimeout(() => {
      setShowReload(true);
    }, 12000);

    return () => {
      clearTimeout(tipTimer);
      clearTimeout(reloadTimer);
      if (rotateTimer) clearInterval(rotateTimer);
    };
  }, [visible]);

  if (!visible) return null;

  return (
    <div
      className={`flex flex-col items-center justify-center bg-[#FFFFFF] px-6 ${
        fullScreen ? 'min-h-[100dvh]' : 'min-h-[40vh]'
      }`}
      role="status"
      aria-live="polite"
      aria-label={tipIndex >= 0 ? LOADING_TIPS[tipIndex] : label}
    >
      <div className="relative flex flex-col items-center">
        <div
          className="flex h-10 w-10 items-center justify-center rounded-[6px] bg-[#09090B] text-[14px] font-semibold leading-none tracking-[-0.02em] text-[#FFFFFF]"
          aria-hidden="true"
        >
          NB
        </div>
        <p className="mt-3 text-[15px] font-semibold leading-[1.4] tracking-[-0.025em] text-[#09090B]">
          NutriBudget
        </p>
        <div
          className="mt-4 h-[2px] w-[140px] overflow-hidden rounded-full bg-[#E4E4E7]"
          aria-hidden="true"
        >
          <div className="nb-loader-bar h-full w-[45%] rounded-full bg-[#09090B]" />
        </div>

        <span className="sr-only">{label}</span>

        {(tipIndex >= 0 || showReload) && (
          <div className="absolute left-1/2 top-full mt-4 flex w-[calc(100vw-48px)] max-w-[300px] -translate-x-1/2 flex-col items-center text-center">
            {tipIndex >= 0 && (
              <p className="text-[12px] leading-relaxed text-[#71717A]">
                {LOADING_TIPS[tipIndex]}
              </p>
            )}
            {showReload && (
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="mt-3 inline-flex min-h-[36px] cursor-pointer items-center justify-center rounded-[4px] border border-[#E4E4E7] bg-[#F4F4F5] px-3.5 text-[12px] font-medium text-[#09090B] transition-colors hover:bg-[#E4E4E7]"
              >
                Muat ulang halaman
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
