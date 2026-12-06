'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { formatDate } from '@/lib/utils';
import api from '@/lib/api';
import { Briefcase, Clock, Calendar, CheckCircle, ChevronRight } from 'lucide-react';

interface Stats { totalJobs: number; pendingReview: number; interviewing: number; hired: number; }
interface Submission {
  id: string; status: string; createdAt: string;
  worker?: { id: string; fullName: string; avatarUrl?: string; desired_positions?: string[] };
  jobRequest?: { id: string; jobTitle: string };
}

const statusLabel: Record<string, { label: string; color: string }> = {
  sent: { label: 'Chờ xem xét', color: 'bg-gray-100 text-gray-600' },
  reviewing: { label: 'Đang xem xét', color: 'bg-yellow-100 text-yellow-700' },
  interviewing: { label: 'Đang phỏng vấn', color: 'bg-blue-100 text-blue-700' },
  hired: { label: 'Đã nhận', color: 'bg-green-100 text-green-700' },
  rejected: { label: 'Từ chối', color: 'bg-red-100 text-red-600' },
  ended: { label: 'Kết thúc', color: 'bg-gray-100 text-gray-500' },
};

export default function DashboardOverviewPage() {
  const router = useRouter();
  const [stats, setStats] = useState<Stats>({ totalJobs: 0, pendingReview: 0, interviewing: 0, hired: 0 });
  const [urgentSubmissions, setUrgentSubmissions] = useState<Submission[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    try {
      const [jobRes, subRes] = await Promise.all([
        api.get('/job-requests/my'),
        api.get('/submissions/my-workers'),
      ]);
      const jobs = jobRes.data;
      const subs: Submission[] = subRes.data;
      setStats({
        totalJobs: jobs.filter((j: any) => j.status === 'open').length,
        pendingReview: subs.filter(s => ['sent', 'reviewing'].includes(s.status)).length,
        interviewing: subs.filter(s => s.status === 'interviewing').length,
        hired: subs.filter(s => s.status === 'hired').length,
      });
      setUrgentSubmissions(subs.filter(s => ['sent', 'reviewing'].includes(s.status)).slice(0, 5));
    } catch {}
    finally { setIsLoading(false); }
  };

  const STAT_CARDS = [
    { label: 'Tin đang tuyển', value: stats.totalJobs, icon: Briefcase, iconClass: 'text-blue-600 bg-blue-200', cardBg: 'bg-blue-50 border-blue-100' },
    { label: 'Chờ xem xét', value: stats.pendingReview, icon: Clock, iconClass: 'text-yellow-600 bg-yellow-200', cardBg: 'bg-yellow-50 border-yellow-100' },
    { label: 'Đang phỏng vấn', value: stats.interviewing, icon: Calendar, iconClass: 'text-purple-600 bg-purple-200', cardBg: 'bg-purple-50 border-purple-100' },
    { label: 'Đã tuyển được', value: stats.hired, icon: CheckCircle, iconClass: 'text-green-600 bg-green-200', cardBg: 'bg-green-50 border-green-100' },
  ];

  if (isLoading) return (
    <div className="flex justify-center items-center h-96">
      <div className="animate-spin rounded-full h-10 w-10 border-4 border-blue-600 border-t-transparent" />
    </div>
  );

  return (
    <div className="p-4 sm:p-8">
      <div className="mb-6">
        <h1 className="text-xl sm:text-2xl font-bold text-gray-800">Tổng quan</h1>
        <p className="text-gray-500 text-sm mt-1">Quản lý tuyển dụng của bạn</p>
      </div>

      {/* Thống kê */}
      <div className="grid gap-3 mb-6" style={{ gridTemplateColumns: isMobile ? 'repeat(2, 1fr)' : 'repeat(4, 1fr)' }}>
        {STAT_CARDS.map(card => (
          <div key={card.label} onClick={() => router.push('/dashboard/tuyen-dung')}
            className={`rounded-2xl border cursor-pointer hover:shadow-md transition-all ${card.cardBg}`}
            style={{ padding: '16px' }}>
            <card.icon size={24} className={card.iconClass.split(' ')[0]} style={{ marginBottom: 12 }} />
            <p style={{ fontSize: 28, fontWeight: 700, color: '#1f2937', marginBottom: 4 }}>{card.value}</p>
            <p style={{ fontSize: 14, fontWeight: 500, color: '#4b5563' }}>{card.label}</p>
          </div>
        ))}
      </div>

      {/* Ứng viên cần xử lý */}
      {urgentSubmissions.length > 0 ? (
        <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
          <div className="px-4 sm:px-6 py-4 border-b border-gray-100 flex items-center justify-between">
            <h2 className="text-base font-bold text-gray-800">⚡ Ứng viên cần xử lý</h2>
            <button onClick={() => router.push('/dashboard/tuyen-dung')}
              className="text-sm text-blue-600 hover:underline font-medium">Xem tất cả →</button>
          </div>
          <div className="divide-y divide-gray-100">
            {urgentSubmissions.map(sub => (
              <div key={sub.id}
                className="flex items-center gap-3 px-4 sm:px-6 py-3 hover:bg-gray-50 cursor-pointer transition-colors"
                onClick={() => router.push(`/dashboard/tuyen-dung/${sub.jobRequest?.id}`)}>
                {sub.worker?.avatarUrl ? (
                  <img src={sub.worker.avatarUrl} alt="" className="w-10 h-10 rounded-full object-cover shrink-0" />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white text-sm font-bold shrink-0">
                    {sub.worker?.fullName?.[0]?.toUpperCase() || '?'}
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-gray-800 truncate">{sub.worker?.fullName}</p>
                  <p className="text-xs text-gray-400 truncate">📌 {sub.jobRequest?.jobTitle}</p>
                </div>
                <span className={`text-xs font-semibold px-2 py-1 rounded-full shrink-0 ${statusLabel[sub.status]?.color}`}>
                  {statusLabel[sub.status]?.label}
                </span>
                <ChevronRight size={16} className="text-gray-400 shrink-0" />
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center">
          <p className="text-4xl mb-3">✅</p>
          <p className="text-gray-500 font-medium">Không có ứng viên nào cần xử lý</p>
          <p className="text-gray-400 text-sm mt-1">Mọi thứ đã được cập nhật!</p>
        </div>
      )}
    </div>
  );
}