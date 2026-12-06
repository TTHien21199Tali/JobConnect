'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import ProtectedLayout from '@/components/layout/ProtectedLayout';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import api from '@/lib/api';
import Link from 'next/link';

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
  sent:         { label: 'Đã giới thiệu',  color: 'bg-purple-100 text-purple-700',  icon: '📨' },
  reviewing:    { label: 'Đang xem xét',   color: 'bg-blue-100 text-blue-700',      icon: '👀' },
  interviewing: { label: 'Phỏng vấn',      color: 'bg-indigo-100 text-indigo-700',  icon: '📅' },
  hired:        { label: 'Được nhận',      color: 'bg-emerald-100 text-emerald-700',icon: '🎉' },
  rejected:     { label: 'Từ chối',        color: 'bg-red-100 text-red-600',        icon: '❌' },
  ended:        { label: 'Kết thúc',       color: 'bg-slate-100 text-slate-600',    icon: '📋' },
};

export default function EmployerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [employer, setEmployer] = useState<any>(null);
  const [jobs, setJobs] = useState<any[]>([]);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');
  const [selectedJobId, setSelectedJobId] = useState<string>('all');

  useEffect(() => { fetchData(); }, [id]);

  const fetchData = async () => {
    try {
      setIsLoading(true);
      const [employerRes, allJobsRes, allSubsRes] = await Promise.all([
        api.get(`/employers/${id}`),
        api.get('/job-requests'),
        api.get('/submissions'),
      ]);

      const employer = employerRes.data;
      setEmployer(employer);

      const empJobs = (allJobsRes.data as any[]).filter(j => j.employerId === id);
      setJobs(empJobs);

      const empJobIds = empJobs.map(j => j.id);
      const empSubs = (allSubsRes.data as any[]).filter(s => empJobIds.includes(s.jobRequestId));
      setSubmissions(empSubs);
    } finally {
      setIsLoading(false);
    }
  };

  const handleStatusChange = async (status: 'approved' | 'rejected') => {
    await api.patch(`/employers/${id}/status`, { status });
    fetchData();
  };

  // Thống kê
  const stats = {
    totalJobs: jobs.length,
    openJobs: jobs.filter(j => j.status === 'open').length,
    totalIntroduced: submissions.length,
    interviewing: submissions.filter(s => s.status === 'interviewing').length,
    hired: submissions.filter(s => s.status === 'hired').length,
    rejected: submissions.filter(s => s.status === 'rejected').length,
    successRate: submissions.length > 0
      ? Math.round((submissions.filter(s => s.status === 'hired').length / submissions.length) * 100)
      : 0,
  };

  // Filter submissions
  const filteredSubs = submissions.filter(s => {
    const matchJob = selectedJobId === 'all' || s.jobRequestId === selectedJobId;
    const matchStatus = activeTab === 'all' ||
      (activeTab === 'processing' && ['sent','reviewing','interviewing'].includes(s.status)) ||
      s.status === activeTab;
    return matchJob && matchStatus;
  });

  const STATUS_TABS = [
    { key: 'all', label: 'Tất cả', count: submissions.length },
    { key: 'processing', label: 'Đang xử lý', count: submissions.filter(s => ['sent','reviewing','interviewing'].includes(s.status)).length },
    { key: 'hired', label: 'Được nhận', count: stats.hired },
    { key: 'rejected', label: 'Từ chối', count: stats.rejected },
    { key: 'ended', label: 'Kết thúc', count: submissions.filter(s => s.status === 'ended').length },
  ];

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

  if (!employer) return (
    <ProtectedLayout>
      <div className="p-8 text-center text-slate-400">Không tìm thấy nhà tuyển dụng</div>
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

        {/* Employer profile card */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 mb-6">
          <div className="flex items-start gap-5">
            {/* Logo */}
            <div className="w-20 h-20 rounded-2xl bg-purple-100 flex items-center justify-center overflow-hidden shrink-0">
              {getImageUrl(employer.logoUrl)
                ? <img src={getImageUrl(employer.logoUrl)!} className="w-full h-full object-cover" alt=""
                    onError={e => { (e.target as HTMLImageElement).style.display='none'; }} />
                : <span className="text-3xl">🏢</span>}
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-xl font-bold text-slate-800">{employer.companyName}</h1>
                <Badge status={employer.status} />
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm mt-3">
                {[
                  { label: 'Email', value: employer.user?.email },
                  { label: 'SĐT', value: employer.contactPhone },
                  { label: 'Địa chỉ', value: employer.address },
                  { label: 'Đăng ký', value: formatDate(employer.createdAt) },
                ].filter(x => x.value).map(({ label, value }) => (
                  <div key={label}>
                    <p className="text-slate-400 text-xs">{label}</p>
                    <p className="font-medium text-slate-700">{value}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col gap-2 shrink-0">
              {employer.status === 'pending' && (
                <>
                  <Button variant="success" size="sm" onClick={() => handleStatusChange('approved')}>✓ Duyệt</Button>
                  <Button variant="danger" size="sm" onClick={() => handleStatusChange('rejected')}>✕ Từ chối</Button>
                </>
              )}
              {employer.status === 'approved' && (
                <Button variant="danger" size="sm" onClick={() => handleStatusChange('rejected')}>Thu hồi</Button>
              )}
              {employer.status === 'rejected' && (
                <Button variant="success" size="sm" onClick={() => handleStatusChange('approved')}>Duyệt lại</Button>
              )}
            </div>
          </div>
        </div>

        {/* Thống kê */}
        <div className="grid grid-cols-3 md:grid-cols-6 gap-3 mb-6">
          {[
            { label: 'Tổng job', value: stats.totalJobs, color: 'text-slate-700' },
            { label: 'Đang mở', value: stats.openJobs, color: 'text-blue-600' },
            { label: 'Đã giới thiệu', value: stats.totalIntroduced, color: 'text-purple-600' },
            { label: 'Phỏng vấn', value: stats.interviewing, color: 'text-indigo-600' },
            { label: 'Được nhận', value: stats.hired, color: 'text-emerald-600' },
            { label: 'Tỷ lệ thành công', value: `${stats.successRate}%`, color: 'text-amber-600' },
          ].map(item => (
            <div key={item.label} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 text-center">
              <p className={`text-2xl font-black ${item.color}`}>{item.value}</p>
              <p className="text-xs text-slate-400 mt-1">{item.label}</p>
            </div>
          ))}
        </div>

        {/* Danh sách job */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden mb-6">
          <div className="px-6 py-4 border-b border-slate-100">
            <h2 className="font-bold text-slate-800">Tin tuyển dụng ({jobs.length})</h2>
          </div>
          {jobs.length === 0 ? (
            <div className="text-center py-8 text-slate-400 text-sm">Chưa có tin tuyển dụng nào</div>
          ) : (
            <div className="divide-y divide-slate-50">
              {jobs.map(job => {
                const jobSubs = submissions.filter(s => s.jobRequestId === job.id);
                return (
                  <div key={job.id} className="px-6 py-4 flex items-center justify-between hover:bg-slate-50 transition-colors">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-slate-800 text-sm">{job.jobTitle}</p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {(job.salaryMin || job.salaryMax) && `${formatCurrency(job.salaryMin)} – ${formatCurrency(job.salaryMax)} • `}
                        Đăng: {formatDate(job.createdAt)}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right text-xs text-slate-500">
                        <span className="font-semibold text-purple-600">{jobSubs.length}</span> giới thiệu •{' '}
                        <span className="font-semibold text-emerald-600">{jobSubs.filter(s => s.status === 'hired').length}</span> nhận
                      </div>
                      <Badge status={job.status} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Lịch sử ứng viên */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between flex-wrap gap-3">
            <h2 className="font-bold text-slate-800">Lịch sử ứng viên được giới thiệu</h2>

            {/* Filter theo job */}
            <select
              value={selectedJobId}
              onChange={e => setSelectedJobId(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-slate-200 text-sm text-slate-700 focus:outline-none focus:border-slate-400"
            >
              <option value="all">Tất cả vị trí</option>
              {jobs.map(j => (
                <option key={j.id} value={j.id}>{j.jobTitle}</option>
              ))}
            </select>
          </div>

          {/* Status tabs */}
          <div className="flex gap-1 p-3 border-b border-slate-100 overflow-x-auto">
            {STATUS_TABS.map(tab => (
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

          {filteredSubs.length === 0 ? (
            <div className="text-center py-12 text-slate-400">
              <p className="text-2xl mb-2">👥</p>
              <p className="text-sm">Chưa có ứng viên nào</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-50">
              {filteredSubs.map(sub => {
                const config = STATUS_CONFIG[sub.status] ?? { label: sub.status, color: 'bg-slate-100 text-slate-600', icon: '📝' };
                return (
                  <div key={sub.id} className="px-6 py-4 hover:bg-slate-50 transition-colors">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-3 flex-1 min-w-0">
                        {/* Worker avatar */}
                        <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-sm font-bold text-blue-600 overflow-hidden shrink-0">
                          {getImageUrl(sub.worker?.avatarUrl)
                            ? <img src={getImageUrl(sub.worker.avatarUrl)!} className="w-full h-full object-cover" alt="" />
                            : sub.worker?.fullName?.[0] ?? '?'}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <Link href={`/workers/${sub.worker?.id}`}
                              className="font-semibold text-slate-800 text-sm hover:text-blue-600 transition-colors">
                              {sub.worker?.fullName ?? '—'}
                            </Link>
                            <span className="text-xs text-slate-400">→ {sub.jobRequest?.jobTitle}</span>
                          </div>
                          <p className="text-xs text-slate-400 mt-0.5">{sub.worker?.phone}</p>

                          {sub.status === 'interviewing' && sub.interviewDate && (
                            <div className="bg-indigo-50 rounded-lg px-3 py-1.5 mt-2 text-xs text-indigo-700">
                              📅 {formatDateTime(sub.interviewDate)}
                              {sub.interviewLocation && ` — ${sub.interviewLocation}`}
                            </div>
                          )}
                          {sub.status === 'rejected' && sub.rejectionReason && (
                            <div className="bg-red-50 rounded-lg px-3 py-1.5 mt-2 text-xs text-red-600">
                              Lý do: {sub.rejectionReason}
                            </div>
                          )}
                          {sub.status === 'hired' && sub.hiredAt && (
                            <div className="bg-emerald-50 rounded-lg px-3 py-1.5 mt-2 text-xs text-emerald-700">
                              🎉 Nhận từ: {formatDate(sub.hiredAt)}
                            </div>
                          )}

                          <p className="text-xs text-slate-400 mt-2">
                            Giới thiệu: {formatDate(sub.createdAt)}
                          </p>
                        </div>
                      </div>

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