'use client';

import { useAuthStore } from '@/store/auth.store';
import { useEffect, useState } from 'react';

const ADS = [
  { id: 1, bg: 'from-blue-500 to-blue-700', emoji: '🏭', title: 'Tuyển gấp', sub: 'Công nhân may\n500 người' },
  { id: 2, bg: 'from-green-500 to-green-700', emoji: '🚛', title: 'Lái xe tải', sub: 'Lương 15-20tr\nBao ăn ở' },
  { id: 3, bg: 'from-orange-400 to-orange-600', emoji: '🔧', title: 'Thợ hàn', sub: 'KCN Bình Chánh\nLương cao' },
  { id: 4, bg: 'from-purple-500 to-purple-700', emoji: '🏗️', title: 'Phụ hồ', sub: 'TP.HCM\n300.000đ/ngày' },
  { id: 5, bg: 'from-red-500 to-red-700', emoji: '👷', title: 'Bảo vệ', sub: 'Ca ngày ca đêm\nTuyển gấp' },
  { id: 6, bg: 'from-teal-500 to-teal-700', emoji: '🍱', title: 'Phụ bếp', sub: 'Nhà hàng 5 sao\nLương 8tr' },
];

function AdSlider({ ads }: { ads: typeof ADS }) {
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrent(prev => (prev + 1) % ads.length);
    }, 3000);
    return () => clearInterval(timer);
  }, [ads.length]);

  const ad = ads[current];

  return (
    <div className="w-full flex flex-col gap-2">
      {/* Main slide */}
      <div className={`bg-gradient-to-b ${ad.bg} rounded-2xl p-4 text-white text-center cursor-pointer hover:opacity-90 transition-all shadow-md`}
        style={{ minHeight: 140 }}>
        <div className="text-4xl mb-2">{ad.emoji}</div>
        <p className="font-bold text-sm leading-tight">{ad.title}</p>
        <p className="text-xs mt-1 opacity-90 whitespace-pre-line">{ad.sub}</p>
        <div className="mt-3 bg-white/20 rounded-lg px-3 py-1 text-xs font-semibold">
          Xem ngay →
        </div>
      </div>

      {/* Dots */}
      <div className="flex justify-center gap-1">
        {ads.map((_, i) => (
          <button key={i} onClick={() => setCurrent(i)}
            className={`w-1.5 h-1.5 rounded-full transition-all ${i === current ? 'bg-blue-500 w-3' : 'bg-gray-300'}`} />
        ))}
      </div>

      {/* Mini ads */}
      <div className="flex flex-col gap-2 mt-1">
        {ads.filter((_, i) => i !== current).slice(0, 2).map(a => (
          <div key={a.id}
            className={`bg-gradient-to-r ${a.bg} rounded-xl p-3 text-white cursor-pointer hover:opacity-90 transition-all flex items-center gap-2`}>
            <span className="text-xl">{a.emoji}</span>
            <div>
              <p className="font-semibold text-xs">{a.title}</p>
              <p className="text-[10px] opacity-80">{a.sub.split('\n')[0]}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function WorkerAdLayout({ children }: { children: React.ReactNode }) {
  const { user } = useAuthStore();
  const isWorker = user?.role === 'worker';

  // Chia ads cho 2 bên
  const leftAds = ADS.slice(0, 3);
  const rightAds = ADS.slice(3, 6);

  if (!isWorker) {
    return <>{children}</>;
  }

  return (
    <div className="max-w-[1400px] mx-auto px-2">
      <div className="flex gap-4 items-start">

        {/* Left ad — ẩn trên mobile/tablet */}
        <aside className="hidden xl:block w-44 shrink-0 sticky top-20 pt-4">
          <p className="text-[10px] text-gray-400 text-center mb-2 uppercase tracking-wide">Quảng cáo</p>
          <AdSlider ads={leftAds} />
        </aside>

        {/* Main content */}
        <div className="flex-1 min-w-0">
          {children}
        </div>

        {/* Right ad — ẩn trên mobile/tablet */}
        <aside className="hidden xl:block w-44 shrink-0 sticky top-20 pt-4">
          <p className="text-[10px] text-gray-400 text-center mb-2 uppercase tracking-wide">Quảng cáo</p>
          <AdSlider ads={rightAds} />
        </aside>

      </div>
    </div>
  );
}