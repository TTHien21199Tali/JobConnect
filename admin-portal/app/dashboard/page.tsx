'use client';

import { useState, useEffect } from 'react';
import ProtectedLayout from '@/components/layout/ProtectedLayout';
import api from '@/lib/api';
import Link from 'next/link';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

function formatDate(s: string) {
  return new Date(s).toLocaleString('vi-VN', {
    day: '2-digit', month: '2-digit',
    hour: '2-digit', minute: '2-digit',
  });
}

function StatCard({ label, value, sub, color }: {
  label: string; value: number | string; sub?: string; color: string;
}) {
  return (
    <div className={`rounded-2xl p-5 border ${color}`}>
      <p className="text-sm font-medium opacity-75">{label}</p>
      <p className="text-3xl font-black mt-1">{value}</p>
      {sub && <p className="text-xs opacity-60 mt-1">{sub}</p>}
    </div>
  );
}

export default function DashboardPage() {
  const [isLoading, setIsLoading] = useState(true);
  const [isFirstLoad, setIsFirstLoad] = useState(true);
  const [workers, setWorkers] = useState<any[]>([]);
  const [employers, setEmployers] = useState<any[]>([]);
  const [jobs, setJobs] = useState<any[]>([]);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'employer' | 'worker'>('employer');

  useEffect(() => {
    fetchAll();
    const interval = setInterval(() => fetchAll(true), 30000);
    return () => clearInterval(interval);
  }, []);
  
  const fetchAll = async (silent = false) => {
    try {
      if (!silent) setIsLoading(true);
      const [w, e, j, s] = await Promise.all([
        api.get('/workers').then(r => r.data),
        api.get('/employers').then(r => r.data),
        api.get('/job-requests').then(r => r.data),
        api.get('/submissions').then(r => r.data),
      ]);
      setWorkers(w); setEmployers(e); setJobs(j); setSubmissions(s);
    } finally {
      setIsLoading(false);
      setIsFirstLoad(false);
    }
  };

  // Tính toán thống kê
  const stats = {
    totalWorkers: workers.length,
    pendingWorkers: workers.filter(w => w.status === 'pending').length,
    approvedWorkers: workers.filter(w => w.status === 'approved').length,
    workingWorkers: workers.filter(w => w.status === 'working').length,

    totalEmployers: employers.length,
    pendingEmployers: employers.filter(e => e.status === 'pending').length,
    approvedEmployers: employers.filter(e => e.status === 'approved').length,

    totalJobs: jobs.length,
    openJobs: jobs.filter(j => j.status === 'open').length,

    totalSubmissions: submissions.length,
    sentSubmissions: submissions.filter(s => s.status === 'sent').length,
    reviewingSubmissions: submissions.filter(s => s.status === 'reviewing').length,
    interviewingSubmissions: submissions.filter(s => s.status === 'interviewing').length,
    hiredSubmissions: submissions.filter(s => s.status === 'hired').length,
    rejectedSubmissions: submissions.filter(s => s.status === 'rejected').length,
    endedSubmissions: submissions.filter(s => s.status === 'ended').length,

    successRate: submissions.length > 0
      ? Math.round((submissions.filter(s => s.status === 'hired').length / submissions.length) * 100)
      : 0,
  };

  // Thống kê theo employer
  const employerStats = employers
    .filter(e => e.status === 'approved')
    .map(e => {
      const empJobs = jobs.filter(j => j.employerId === e.id);
      const empJobIds = empJobs.map(j => j.id);
      const empSubs = submissions.filter(s => empJobIds.includes(s.jobRequestId));
      return {
        ...e,
        totalIntroduced: empSubs.length,
        interviewing: empSubs.filter(s => s.status === 'interviewing').length,
        hired: empSubs.filter(s => s.status === 'hired').length,
        rejected: empSubs.filter(s => s.status === 'rejected').length,
        openJobs: empJobs.filter(j => j.status === 'open').length,
      };
    })
    .sort((a, b) => b.totalIntroduced - a.totalIntroduced);

  // Thống kê theo worker
  const workerStats = workers
    .filter(w => w.status === 'approved' || w.status === 'working')
    .map(w => {
      const wSubs = submissions.filter(s => s.workerId === w.id);
      return {
        ...w,
        totalIntroduced: wSubs.length,
        interviewing: wSubs.filter(s => s.status === 'interviewing').length,
        hired: wSubs.filter(s => s.status === 'hired').length,
        rejected: wSubs.filter(s => s.status === 'rejected').length,
        latestStatus: wSubs[0]?.status ?? null,
      };
    })
    .sort((a, b) => b.totalIntroduced - a.totalIntroduced);

  // Cần xử lý ngay
  const urgent = [
    ...workers.filter(w => w.status === 'pending').map(w => ({
      type: 'worker', label: `Worker chờ duyệt: ${w.fullName}`, href: '/workers?status=pending', time: w.createdAt,
    })),
    ...employers.filter(e => e.status === 'pending').map(e => ({
      type: 'employer', label: `Employer chờ duyệt: ${e.companyName}`, href: '/employers?status=pending', time: e.createdAt,
    })),
    ...submissions.filter(s => s.status === 'sent').map(s => ({
      type: 'submission', label: `Chờ xử lý: ${s.worker?.fullName} → ${s.jobRequest?.employer?.companyName}`, href: '/submissions?status=sent', time: s.createdAt,
    })),
  ].sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime()).slice(0, 8);

  if (isLoading) {
    return (
      <ProtectedLayout>
        <div className="flex items-center justify-center min-h-screen">
          <svg className="animate-spin h-8 w-8 text-slate-400" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
          </svg>
        </div>
      </ProtectedLayout>
    );
  }

  return (
    <ProtectedLayout>
      <div className="p-4 md:p-8 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Dashboard</h1>
          <p className="text-slate-500 text-sm mt-1">Tổng quan hoạt động hệ thống Kết Nối Việc Làm</p>
        </div>

        {/* Stat cards tổng quan */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard label="Người lao động" value={stats.totalWorkers}
            sub={`${stats.pendingWorkers} chờ duyệt • ${stats.workingWorkers} đang làm việc`}
            color="bg-blue-50 border-blue-100 text-blue-900" />
          <StatCard label="Nhà tuyển dụng" value={stats.totalEmployers}
            sub={`${stats.pendingEmployers} chờ duyệt • ${stats.approvedEmployers} đã duyệt`}
            color="bg-purple-50 border-purple-100 text-purple-900" />
          <StatCard label="Vị trí tuyển dụng" value={stats.totalJobs}
            sub={`${stats.openJobs} đang mở`}
            color="bg-orange-50 border-orange-100 text-orange-900" />
          <StatCard label="Tỷ lệ thành công" value={`${stats.successRate}%`}
            sub={`${stats.hiredSubmissions}/${stats.totalSubmissions} được nhận`}
            color="bg-emerald-50 border-emerald-100 text-emerald-900" />
        </div>

        {/* Funnel ghép việc */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
          <h2 className="font-bold text-slate-800 mb-4">📊 Phễu ghép việc</h2>
          <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
            {[
              { label: 'Đã giới thiệu', value: stats.sentSubmissions, color: 'bg-purple-100 text-purple-700', href: '/submissions?status=sent' },
              { label: 'Đang xem xét', value: stats.reviewingSubmissions, color: 'bg-blue-100 text-blue-700', href: '/submissions?status=reviewing' },
              { label: 'Phỏng vấn', value: stats.interviewingSubmissions, color: 'bg-indigo-100 text-indigo-700', href: '/submissions?status=interviewing' },
              { label: 'Được nhận', value: stats.hiredSubmissions, color: 'bg-emerald-100 text-emerald-700', href: '/submissions?status=hired' },
              { label: 'Từ chối', value: stats.rejectedSubmissions, color: 'bg-red-100 text-red-700', href: '/submissions?status=rejected' },
              { label: 'Kết thúc', value: stats.endedSubmissions, color: 'bg-slate-100 text-slate-600', href: '/submissions?status=ended' },
            ].map(item => (
              <Link key={item.label} href={item.href}
                className={`${item.color} rounded-xl p-3 text-center hover:opacity-80 transition-opacity`}>
                <p className="text-2xl font-black">{item.value}</p>
                <p className="text-xs font-medium mt-1">{item.label}</p>
              </Link>
            ))}
          </div>
        </div>

        {/* Cần xử lý ngay */}
        {urgent.length > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5">
            <h2 className="font-bold text-amber-800 mb-3">⚡ Cần xử lý ngay ({urgent.length})</h2>
            <div className="flex flex-col gap-2">
              {urgent.map((item, i) => (
                <Link key={i} href={item.href}
                  className="flex items-center justify-between bg-white rounded-xl px-4 py-2.5 hover:bg-amber-50 transition-colors border border-amber-100">
                  <div className="flex items-center gap-2">
                    <span>{item.type === 'worker' ? '👷' : item.type === 'employer' ? '🏢' : '🔗'}</span>
                    <span className="text-sm text-slate-700">{item.label}</span>
                  </div>
                  <span className="text-xs text-slate-400 whitespace-nowrap ml-4">{formatDate(item.time)}</span>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Bảng chi tiết theo Employer / Worker */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="font-bold text-slate-800">📋 Chi tiết theo</h2>
            <div className="flex gap-1 bg-slate-100 p-1 rounded-xl">
              <button onClick={() => setActiveTab('employer')}
                className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition-all ${activeTab === 'employer' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500'}`}>
                Nhà tuyển dụng
              </button>
              <button onClick={() => setActiveTab('worker')}
                className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition-all ${activeTab === 'worker' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500'}`}>
                Ứng viên
              </button>
            </div>
          </div>

          {activeTab === 'employer' ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px]">
                <thead>
                  <tr className="border-b border-slate-100">
                    {['Công ty', 'Job đang mở', 'Đã giới thiệu', 'Phỏng vấn', 'Được nhận', 'Từ chối'].map(h => (
                      <th key={h} className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {employerStats.length === 0 ? (
                    <tr><td colSpan={6} className="text-center py-8 text-slate-400">Chưa có dữ liệu</td></tr>
                  ) : employerStats.map(e => (
                    <tr key={e.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-xl bg-purple-100 flex items-center justify-center overflow-hidden shrink-0">
                            {e.logoUrl
                              ? <img src={`${API_URL}${e.logoUrl}`} alt="" className="w-full h-full object-cover" onError={ev => { (ev.target as HTMLImageElement).style.display='none'; }} />
                              : <span className="text-sm">🏢</span>}
                          </div>
                          <span className="font-medium text-slate-800 text-sm">{e.companyName}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-600">{e.openJobs}</td>
                      <td className="px-6 py-4">
                        <span className="font-bold text-purple-700">{e.totalIntroduced}</span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="font-bold text-indigo-700">{e.interviewing}</span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="font-bold text-emerald-700">{e.hired}</span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="font-bold text-red-600">{e.rejected}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px]">
                <thead>
                  <tr className="border-b border-slate-100">
                    {['Ứng viên', 'Trạng thái', 'Đã giới thiệu', 'Phỏng vấn', 'Được nhận', 'Từ chối'].map(h => (
                      <th key={h} className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {workerStats.length === 0 ? (
                    <tr><td colSpan={6} className="text-center py-8 text-slate-400">Chưa có dữ liệu</td></tr>
                  ) : workerStats.map(w => (
                    <tr key={w.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center overflow-hidden shrink-0">
                            {w.avatarUrl
                              ? <img src={`${API_URL}${w.avatarUrl}`} alt="" className="w-full h-full object-cover" onError={ev => { (ev.target as HTMLImageElement).style.display='none'; }} />
                              : <span className="text-sm font-bold text-blue-600">{w.fullName?.[0]}</span>}
                          </div>
                          <div>
                            <p className="font-medium text-slate-800 text-sm">{w.fullName}</p>
                            <p className="text-xs text-slate-400">{w.phone}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border ${
                          w.status === 'working' ? 'bg-blue-100 text-blue-700 border-blue-200' :
                          w.status === 'approved' ? 'bg-emerald-100 text-emerald-700 border-emerald-200' :
                          'bg-slate-100 text-slate-600 border-slate-200'
                        }`}>
                          {w.status === 'working' ? 'Đang làm việc' : w.status === 'approved' ? 'Sẵn sàng' : w.status}
                        </span>
                      </td>
                      <td className="px-6 py-4"><span className="font-bold text-purple-700">{w.totalIntroduced}</span></td>
                      <td className="px-6 py-4"><span className="font-bold text-indigo-700">{w.interviewing}</span></td>
                      <td className="px-6 py-4"><span className="font-bold text-emerald-700">{w.hired}</span></td>
                      <td className="px-6 py-4"><span className="font-bold text-red-600">{w.rejected}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </ProtectedLayout>
  );
}