'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import ProtectedLayout from '@/components/layout/ProtectedLayout';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import api from '@/lib/api';
import { Employer } from '@/types';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

function formatDate(s: string) { return new Date(s).toLocaleDateString('vi-VN'); }

function getImageUrl(path?: string): string | null {
  if (!path) return null;
  if (path.startsWith('http')) return path;
  const cleaned = path.replace(/^\/?(uploads\/)?/, '');
  return `${API_URL}/uploads/${cleaned}`;
}

function EmployersContent() {
  const searchParams = useSearchParams();
  const [employers, setEmployers] = useState<Employer[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState(searchParams.get('status') ?? 'all');
  const [search, setSearch] = useState('');

  useEffect(() => { fetchEmployers(); }, []);

  const fetchEmployers = async () => {
    try { setIsLoading(true); const res = await api.get('/employers'); setEmployers(res.data); }
    finally { setIsLoading(false); }
  };

  const handleStatusChange = async (id: string, status: 'approved' | 'rejected') => {
    await api.patch(`/employers/${id}/status`, { status });
    await fetchEmployers();
  };

  const filtered = employers.filter(e => {
    const matchStatus = filterStatus === 'all' || e.status === filterStatus;
    const matchSearch = !search ||
      e.companyName?.toLowerCase().includes(search.toLowerCase()) ||
      e.contactPhone?.includes(search) ||
      e.user?.email?.toLowerCase().includes(search.toLowerCase());
    return matchStatus && matchSearch;
  });

  const counts = {
    all: employers.length,
    pending: employers.filter(e => e.status === 'pending').length,
    approved: employers.filter(e => e.status === 'approved').length,
    rejected: employers.filter(e => e.status === 'rejected').length,
  };

  const TABS = [
    { key: 'all', label: 'Tất cả', count: counts.all },
    { key: 'pending', label: 'Chờ duyệt', count: counts.pending },
    { key: 'approved', label: 'Đã duyệt', count: counts.approved },
    { key: 'rejected', label: 'Từ chối', count: counts.rejected },
  ];

  return (
    <div className="p-4 md:p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800">Nhà tuyển dụng</h1>
        <p className="text-slate-500 text-sm mt-1">Quản lý và duyệt hồ sơ doanh nghiệp</p>
      </div>

      <div className="flex gap-1 mb-5 bg-slate-100 p-1 rounded-xl overflow-x-auto w-fit max-w-full">
        {TABS.map(tab => (
          <button key={tab.key} onClick={() => setFilterStatus(tab.key)}
            className={`px-3 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap flex items-center gap-1.5 ${
              filterStatus === tab.key ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'
            }`}>
            {tab.label}
            <span className={`rounded-full px-1.5 py-0.5 font-bold text-xs ${
              filterStatus === tab.key ? 'bg-slate-100' : 'bg-slate-200'
            }`}>{tab.count}</span>
          </button>
        ))}
      </div>

      <div className="mb-5">
        <input type="text" placeholder="Tìm tên công ty, email, SĐT..."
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
          <p className="text-3xl mb-3">🏢</p>
          <p>Không có hồ sơ nào</p>
        </div>
      ) : (
        <>
          {/* Mobile: Cards */}
          <div className="flex flex-col gap-3 md:hidden">
            {filtered.map(employer => {
              const logoUrl = getImageUrl((employer as any).logoUrl);
              return (
                <div key={employer.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 rounded-xl bg-purple-100 flex items-center justify-center overflow-hidden shrink-0">
                      {logoUrl
                        ? <img src={logoUrl} alt="" className="w-full h-full object-cover"
                            onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                        : <span>🏢</span>}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-slate-800 text-sm truncate">{employer.companyName ?? '—'}</p>
                      <p className="text-xs text-slate-400">{employer.user?.email ?? '—'}</p>
                    </div>
                    <Badge status={employer.status} />
                  </div>
                  <div className="flex gap-2">
                    <Link href={`/employers/${employer.id}`}
                      className="flex-1 py-2 text-xs font-medium text-slate-600 border border-slate-200 rounded-xl hover:bg-slate-50 text-center">
                      Chi tiết
                    </Link>
                    {employer.status === 'pending' && (
                      <>
                        <button onClick={() => handleStatusChange(employer.id, 'approved')}
                          className="flex-1 py-2 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl hover:bg-emerald-100">
                          Duyệt
                        </button>
                        <button onClick={() => handleStatusChange(employer.id, 'rejected')}
                          className="flex-1 py-2 text-xs font-medium text-red-600 bg-red-50 border border-red-200 rounded-xl hover:bg-red-100">
                          Từ chối
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop: Table */}
          <div className="hidden md:block bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[650px]">
                <thead>
                  <tr className="border-b border-slate-100">
                    {['Công ty', 'Email', 'SĐT', 'Ngày đăng ký', 'Trạng thái', ''].map(h => (
                      <th key={h} className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {filtered.map(employer => {
                    const logoUrl = getImageUrl((employer as any).logoUrl);
                    return (
                      <tr key={employer.id} className="hover:bg-slate-50 transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-xl bg-purple-100 flex items-center justify-center overflow-hidden shrink-0">
                              {logoUrl
                                ? <img src={logoUrl} alt="" className="w-full h-full object-cover"
                                    onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                                : <span className="text-sm">🏢</span>}
                            </div>
                            <span className="font-medium text-slate-800 text-sm">{employer.companyName ?? '—'}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-600">{employer.user?.email ?? '—'}</td>
                        <td className="px-6 py-4 text-sm text-slate-600">{employer.contactPhone ?? '—'}</td>
                        <td className="px-6 py-4 text-sm text-slate-500">{formatDate(employer.createdAt)}</td>
                        <td className="px-6 py-4"><Badge status={employer.status} /></td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <Link href={`/employers/${employer.id}`}
                              className="px-3 py-1.5 text-xs font-medium text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50">
                              Chi tiết
                            </Link>
                            {employer.status === 'pending' && (
                              <>
                                <button onClick={() => handleStatusChange(employer.id, 'approved')}
                                  className="px-3 py-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100">
                                  Duyệt
                                </button>
                                <button onClick={() => handleStatusChange(employer.id, 'rejected')}
                                  className="px-3 py-1.5 text-xs font-medium text-red-600 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100">
                                  Từ chối
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default function EmployersPage() {
  return (
    <ProtectedLayout>
      <Suspense>
        <EmployersContent />
      </Suspense>
    </ProtectedLayout>
  );
}