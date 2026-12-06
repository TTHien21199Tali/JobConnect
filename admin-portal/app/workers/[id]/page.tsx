'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import ProtectedLayout from '@/components/layout/ProtectedLayout';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import api from '@/lib/api';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

function formatDate(s: string) { return new Date(s).toLocaleDateString('vi-VN'); }
function formatDateTime(s: string) {
  return new Date(s).toLocaleString('vi-VN', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}
function formatCurrency(n?: number) { if (!n) return '—'; return n.toLocaleString('vi-VN') + 'đ'; }
function getImageUrl(path?: string) {
  if (!path) return null;
  if (path.startsWith('http')) return path;
  return `${API_URL}/uploads/${path.replace(/^\/?(uploads\/)?/, '')}`;
}

const STATUS_CONFIG: Record<string, { label: string; color: string; icon: string }> = {
  sent:         { label: 'Đã giới thiệu',   color: 'bg-purple-100 text-purple-700', icon: '📨' },
  reviewing:    { label: 'Đang xem xét',    color: 'bg-blue-100 text-blue-700',    icon: '👀' },
  interviewing: { label: 'Phỏng vấn',       color: 'bg-indigo-100 text-indigo-700',icon: '📅' },
  hired:        { label: 'Được nhận',       color: 'bg-emerald-100 text-emerald-700', icon: '🎉' },
  rejected:     { label: 'Từ chối',         color: 'bg-red-100 text-red-600',      icon: '❌' },
  ended:        { label: 'Kết thúc',        color: 'bg-slate-100 text-slate-600',  icon: '📋' },
};

export default function WorkerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [worker, setWorker] = useState<any>(null);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');

  useEffect(() => { fetchData(); }, [id]);

  const fetchData = async () => {
    try {
      setIsLoading(true);
      const [workerRes, subsRes] = await Promise.all([
        api.get(`/workers/${id}`),
        api.get(`/submissions/worker/${id}`),
      ]);
      setWorker(workerRes.data);
      setSubmissions(subsRes.data);
    } finally {
      setIsLoading(false);
    }
  };

  const handleStatusChange = async (status: 'approved' | 'rejected') => {
    await api.patch(`/workers/${id}/status`, { status });
    fetchData();
  };

  const stats = {
    total: submissions.length,
    hired: submissions.filter(s => s.status === 'hired').length,
    rejected: submissions.filter(s => s.status === 'rejected').length,
    processing: submissions.filter(s => ['sent','reviewing','interviewing'].includes(s.status)).length,
    ended: submissions.filter(s => s.status === 'ended').length,
    successRate: submissions.length > 0
      ? Math.round((submissions.filter(s => s.status === 'hired').length / submissions.length) * 100)
      : 0,
  };

  const TABS = [
    { key: 'all', label: 'Tất cả', count: stats.total },
    { key: 'processing', label: 'Đang xử lý', count: stats.processing },
    { key: 'hired', label: 'Được nhận', count: stats.hired },
    { key: 'rejected', label: 'Từ chối', count: stats.rejected },
    { key: 'ended', label: 'Kết thúc', count: stats.ended },
  ];

  const filtered = submissions.filter(s => {
    if (activeTab === 'all') return true;
    if (activeTab === 'processing') return ['sent','reviewing','interviewing'].includes(s.status);
    return s.status === activeTab;
  });

  if (isLoading) return (
    <ProtectedLayout>
      <div className="flex justify-center items-center min-h-screen">
        <svg className="animate-spin h-8 w-8 text-slate-400" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
        </svg>
      </div>
    </ProtectedLayout>
  );

  if (!worker) return (
    <ProtectedLayout>
      <div className="p-8 text-center text-slate-400">Không tìm thấy worker</div>
    </ProtectedLayout>
  );

  return (
    <ProtectedLayout>
      <div className="p-4 md:p-8 max-w-5xl">

        {/* Back */}
        <button onClick={() => router.back()}
          className="flex items-center gap-2 text-slate-500 hover:text-slate-700 text-sm mb-6 transition-colors">
          ← Quay lại
        </button>

        {/* Worker profile card */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 mb-6">
          <div className="flex items-start gap-5">
            {/* Avatar */}
            <div className="w-20 h-20 rounded-full bg-blue-100 flex items-center justify-center text-3xl font-bold text-blue-600 overflow-hidden shrink-0">
              {getImageUrl(worker.avatarUrl)
                ? <img src={getImageUrl(worker.avatarUrl)!} className="w-full h-full object-cover" alt=""
                    onError={e => { (e.target as HTMLImageElement).style.display='none'; }} />
                : worker.fullName?.[0]?.toUpperCase() ?? '?'}
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-3 mb-1">
                <h1 className="text-xl font-bold text-slate-800">{worker.fullName}</h1>
                <Badge status={worker.status} />
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mt-3 text-sm">
                {[
                  { label: 'SĐT', value: worker.phone },
                  { label: 'Email', value: worker.email },
                  { label: 'Giới tính', value: worker.gender },
                  { label: 'Ngày sinh', value: worker.dateOfBirth ? formatDate(worker.dateOfBirth) : null },
                  { label: 'Tỉnh/TP', value: worker.desiredProvince?.name },
                  { label: 'Kinh nghiệm', value: worker.experienceLevel?.name },
                  { label: 'Lương mong muốn', value: (worker.desiredSalaryMin || worker.desiredSalaryMax)
                    ? `${formatCurrency(worker.desiredSalaryMin)} – ${formatCurrency(worker.desiredSalaryMax)}`
                    : null },
                  { label: 'Đăng ký', value: formatDate(worker.createdAt) },
                ].filter(x => x.value).map(({ label, value }) => (
                  <div key={label}>
                    <p className="text-slate-400 text-xs">{label}</p>
                    <p className="font-medium text-slate-700">{value}</p>
                  </div>
                ))}
              </div>

              {worker.desired_positions?.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-3">
                  {worker.desired_positions.map((p: string) => (
                    <span key={p} className="px-2.5 py-1 bg-blue-50 text-blue-700 text-xs rounded-full font-medium">{p}</span>
                  ))}
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="flex flex-col gap-2 shrink-0">
              {worker.status === 'pending' && (
                <>
                  <Button variant="success" size="sm" onClick={() => handleStatusChange('approved')}>✓ Duyệt</Button>
                  <Button variant="danger" size="sm" onClick={() => handleStatusChange('rejected')}>✕ Từ chối</Button>
                </>
              )}
              {worker.status === 'approved' && (
                <Button variant="danger" size="sm" onClick={() => handleStatusChange('rejected')}>Thu hồi</Button>
              )}
              {worker.status === 'rejected' && (
                <Button variant="success" size="sm" onClick={() => handleStatusChange('approved')}>Duyệt lại</Button>
              )}
              {worker.cvUrl && (
                <a href={getImageUrl(worker.cvUrl) ?? '#'} target="_blank" rel="noopener noreferrer">
                  <Button variant="outline" size="sm" className="w-full">📎 Xem CV</Button>
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Thống kê lịch sử */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
          {[
            { label: 'Tổng giới thiệu', value: stats.total, color: 'text-slate-700' },
            { label: 'Đang xử lý', value: stats.processing, color: 'text-blue-600' },
            { label: 'Được nhận', value: stats.hired, color: 'text-emerald-600' },
            { label: 'Từ chối', value: stats.rejected, color: 'text-red-500' },
            { label: 'Tỷ lệ thành công', value: `${stats.successRate}%`, color: 'text-purple-600' },
          ].map(item => (
            <div key={item.label} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 text-center">
              <p className={`text-2xl font-black ${item.color}`}>{item.value}</p>
              <p className="text-xs text-slate-400 mt-1">{item.label}</p>
            </div>
          ))}
        </div>

        {/* Lịch sử submissions */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100">
            <h2 className="font-bold text-slate-800">Lịch sử giới thiệu</h2>
          </div>

          {/* Tabs */}
          <div className="flex gap-1 p-3 border-b border-slate-100 overflow-x-auto">
            {TABS.map(tab => (
              <button key={tab.key} onClick={() => setActiveTab(tab.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 ${
                  activeTab === tab.key ? 'bg-slate-800 text-white' : 'text-slate-500 hover:bg-slate-100'
                }`}>
                {tab.label}
                {tab.count > 0 && (
                  <span className={`px-1.5 py-0.5 rounded-full text-xs font-bold ${
                    activeTab === tab.key ? 'bg-white/20' : 'bg-slate-200'
                  }`}>{tab.count}</span>
                )}
              </button>
            ))}
          </div>

          {filtered.length === 0 ? (
            <div className="text-center py-12 text-slate-400">
              <p className="text-2xl mb-2">📋</p>
              <p className="text-sm">Chưa có lịch sử nào</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-50">
              {filtered.map(sub => {
                const config = STATUS_CONFIG[sub.status] ?? { label: sub.status, color: 'bg-slate-100 text-slate-600', icon: '📝' };
                return (
                  <div key={sub.id} className="px-6 py-4 hover:bg-slate-50 transition-colors">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        {/* Công ty + vị trí */}
                        <div className="flex items-center gap-3 mb-2">
                          <div className="w-8 h-8 rounded-xl bg-purple-100 flex items-center justify-center overflow-hidden shrink-0">
                            {getImageUrl(sub.jobRequest?.employer?.logoUrl)
                              ? <img src={getImageUrl(sub.jobRequest.employer.logoUrl)!} className="w-full h-full object-cover" alt="" />
                              : <span className="text-sm">🏢</span>}
                          </div>
                          <div>
                            <p className="font-semibold text-slate-800 text-sm">
                              {sub.jobRequest?.jobTitle ?? '—'}
                            </p>
                            <p className="text-xs text-slate-500">
                              {sub.jobRequest?.employer?.companyName ?? '—'}
                            </p>
                          </div>
                        </div>

                        {/* Chi tiết theo trạng thái */}
                        {sub.status === 'interviewing' && sub.interviewDate && (
                          <div className="bg-indigo-50 rounded-xl px-3 py-2 mt-2 text-xs text-indigo-700">
                            📅 Phỏng vấn: {formatDateTime(sub.interviewDate)}
                            {sub.interviewLocation && ` — ${sub.interviewLocation}`}
                          </div>
                        )}
                        {sub.status === 'hired' && sub.hiredAt && (
                          <div className="bg-emerald-50 rounded-xl px-3 py-2 mt-2 text-xs text-emerald-700">
                            🎉 Được nhận từ: {formatDate(sub.hiredAt)}
                          </div>
                        )}
                        {sub.status === 'rejected' && sub.rejectionReason && (
                          <div className="bg-red-50 rounded-xl px-3 py-2 mt-2 text-xs text-red-600">
                            Lý do từ chối: {sub.rejectionReason}
                          </div>
                        )}
                        {sub.status === 'ended' && (
                          <div className="bg-slate-50 rounded-xl px-3 py-2 mt-2 text-xs text-slate-600">
                            {sub.endedAt && `Kết thúc: ${formatDate(sub.endedAt)}`}
                            {sub.endedReason && ` — ${sub.endedReason}`}
                          </div>
                        )}

                        <p className="text-xs text-slate-400 mt-2">
                          Giới thiệu: {formatDate(sub.createdAt)}
                        </p>
                      </div>

                      {/* Badge trạng thái */}
                      <span className={`text-xs font-semibold px-2.5 py-1 rounded-full shrink-0 ${config.color}`}>
                        {config.icon} {config.label}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </ProtectedLayout>
  );
}