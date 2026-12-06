'use client';

import { useState, useEffect } from 'react';
import ProtectedLayout from '@/components/layout/ProtectedLayout';
import Badge from '@/components/ui/Badge';
import api from '@/lib/api';
import { JobRequest } from '@/types';

function formatDate(s: string) { return new Date(s).toLocaleDateString('vi-VN'); }
function formatCurrency(n?: number) { if (!n) return '—'; return n.toLocaleString('vi-VN') + 'đ'; }

export default function JobRequestsPage() {
  const [jobs, setJobs] = useState<JobRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('all');
  const [search, setSearch] = useState('');
  const [togglingId, setTogglingId] = useState<string | null>(null);

  useEffect(() => { fetchJobs(); }, []);

  const fetchJobs = async () => {
    try { setIsLoading(true); const res = await api.get('/job-requests'); setJobs(res.data); }
    finally { setIsLoading(false); }
  };

  const toggleStatus = async (job: JobRequest) => {
    try {
      setTogglingId(job.id);
      const newStatus = job.status === 'open' ? 'closed' : 'open';
      await api.patch(`/job-requests/${job.id}/status`, { status: newStatus });
      await fetchJobs();
    } catch (err: any) {
      alert(err.response?.data?.message ?? 'Có lỗi xảy ra');
    } finally {
      setTogglingId(null);
    }
  };

  const filtered = jobs.filter(j => {
    const matchStatus = filterStatus === 'all' || j.status === filterStatus;
    const matchSearch = !search ||
      j.jobTitle?.toLowerCase().includes(search.toLowerCase()) ||
      j.employer?.companyName?.toLowerCase().includes(search.toLowerCase());
    return matchStatus && matchSearch;
  });

  const counts = {
    all: jobs.length,
    open: jobs.filter(j => j.status === 'open').length,
    closed: jobs.filter(j => j.status === 'closed').length,
  };

  const TABS = [
    { key: 'all', label: 'Tất cả', count: counts.all },
    { key: 'open', label: 'Đang mở', count: counts.open },
    { key: 'closed', label: 'Đã đóng', count: counts.closed },
  ];

  return (
    <ProtectedLayout>
      <div className="p-4 md:p-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-800">Yêu cầu tuyển dụng</h1>
          <p className="text-slate-500 text-sm mt-1">Quản lý các vị trí tuyển dụng</p>
        </div>

        <div className="flex gap-1 mb-5 bg-slate-100 p-1 rounded-xl overflow-x-auto w-fit max-w-full">
          {TABS.map(tab => (
            <button key={tab.key} onClick={() => setFilterStatus(tab.key)}
              className={`px-3 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap flex items-center gap-1.5 ${filterStatus === tab.key ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
              {tab.label}
              <span className={`rounded-full px-1.5 py-0.5 font-bold text-xs ${filterStatus === tab.key ? 'bg-slate-100' : 'bg-slate-200'}`}>{tab.count}</span>
            </button>
          ))}
        </div>

        <div className="mb-5">
          <input type="text" placeholder="Tìm tên vị trí, tên công ty..."
            value={search} onChange={e => setSearch(e.target.value)}
            className="w-full max-w-sm px-4 py-2.5 rounded-xl border-2 border-slate-200 bg-white text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-slate-400 transition-colors" />
        </div>

        {isLoading ? (
          <div className="flex justify-center py-16">
            <svg className="animate-spin h-7 w-7 text-slate-400" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
            </svg>
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16 text-slate-400 bg-white rounded-2xl border border-slate-100">
            <p className="text-3xl mb-3">📋</p>
            <p>Không có yêu cầu tuyển dụng nào</p>
          </div>
        ) : (
          <>
            {/* Mobile: Cards */}
            <div className="flex flex-col gap-3 md:hidden">
              {filtered.map(job => (
                <div key={job.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-slate-800 text-sm">{job.jobTitle ?? '—'}</p>
                      <p className="text-xs text-slate-400 mt-0.5">{job.employer?.companyName ?? '—'}</p>
                    </div>
                    <Badge status={job.status} />
                  </div>
                  <p className="text-xs text-slate-500 mb-3">
                    Lương: {(job.salaryMin || job.salaryMax) ? `${formatCurrency(job.salaryMin)} – ${formatCurrency(job.salaryMax)}` : '—'}
                    {' '}• {formatDate(job.createdAt)}
                  </p>
                  <button
                    onClick={() => toggleStatus(job)}
                    disabled={togglingId === job.id}
                    className={`w-full py-2 text-xs font-medium rounded-xl border transition-colors disabled:opacity-50 ${
                      job.status === 'open'
                        ? 'text-slate-600 border-slate-200 hover:bg-slate-50'
                        : 'text-blue-600 bg-blue-50 border-blue-200 hover:bg-blue-100'
                    }`}>
                    {togglingId === job.id ? 'Đang xử lý...' : job.status === 'open' ? 'Đóng job' : 'Mở lại'}
                  </button>
                </div>
              ))}
            </div>

            {/* Desktop: Table */}
            <div className="hidden md:block bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[650px]">
                  <thead>
                    <tr className="border-b border-slate-100">
                      {['Vị trí', 'Công ty', 'Mức lương', 'Số lượng', 'Ngày tạo', 'Trạng thái', ''].map(h => (
                        <th key={h} className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {filtered.map(job => (
                      <tr key={job.id} className="hover:bg-slate-50 transition-colors">
                        <td className="px-6 py-4 font-medium text-slate-800 text-sm">{job.jobTitle ?? '—'}</td>
                        <td className="px-6 py-4 text-sm text-slate-600">{job.employer?.companyName ?? '—'}</td>
                        <td className="px-6 py-4 text-sm text-slate-600">
                          {(job.salaryMin || job.salaryMax) ? `${formatCurrency(job.salaryMin)} – ${formatCurrency(job.salaryMax)}` : '—'}
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-600">{(job as any).quantity ?? 1}</td>
                        <td className="px-6 py-4 text-sm text-slate-500">{formatDate(job.createdAt)}</td>
                        <td className="px-6 py-4"><Badge status={job.status} /></td>
                        <td className="px-6 py-4">
                          <button
                            onClick={() => toggleStatus(job)}
                            disabled={togglingId === job.id}
                            className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors disabled:opacity-50 ${
                              job.status === 'open'
                                ? 'text-slate-600 border-slate-200 hover:bg-slate-50'
                                : 'text-blue-600 bg-blue-50 border-blue-200 hover:bg-blue-100'
                            }`}>
                            {togglingId === job.id ? '...' : job.status === 'open' ? 'Đóng job' : 'Mở lại'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </ProtectedLayout>
  );
}