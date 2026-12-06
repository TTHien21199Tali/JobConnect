'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import ProtectedLayout from '@/components/layout/ProtectedLayout';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import api from '@/lib/api';
import { Worker } from '@/types';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

function formatDate(s: string) { return new Date(s).toLocaleDateString('vi-VN'); }
function formatCurrency(n?: number) { if (!n) return '—'; return n.toLocaleString('vi-VN') + 'đ'; }

function getImageUrl(path?: string): string | null {
  if (!path) return null;
  if (path.startsWith('http')) return path;
  const cleaned = path.replace(/^\/?(uploads\/)?/, '');
  return `${API_URL}/uploads/${cleaned}`;
}

function Avatar({ url, name, size = 'md' }: {
  url?: string; name?: string; size?: 'sm' | 'md' | 'lg'
}) {
  const fullUrl = getImageUrl(url);
  const sizeClass = size === 'sm' ? 'w-8 h-8 text-xs' : size === 'lg' ? 'w-16 h-16 text-2xl' : 'w-10 h-10 text-sm';
  return (
    <div className={`${sizeClass} rounded-full bg-blue-100 flex items-center justify-center font-bold text-blue-600 overflow-hidden shrink-0`}>
      {fullUrl ? (
        <img src={fullUrl} alt={name} className="w-full h-full object-cover"
          onError={e => {
            (e.target as HTMLImageElement).style.display = 'none';
            (e.target as HTMLImageElement).parentElement!.innerHTML = name?.[0]?.toUpperCase() ?? '?';
          }} />
      ) : (name?.[0]?.toUpperCase() ?? '?')}
    </div>
  );
}

function WorkersContent() {
  const searchParams = useSearchParams();
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState(searchParams.get('status') ?? 'all');
  const [search, setSearch] = useState('');

  useEffect(() => { fetchWorkers(); }, []);

  const fetchWorkers = async () => {
    try { setIsLoading(true); const res = await api.get('/workers'); setWorkers(res.data); }
    finally { setIsLoading(false); }
  };

  const handleStatusChange = async (id: string, status: 'approved' | 'rejected') => {
    await api.patch(`/workers/${id}/status`, { status });
    await fetchWorkers();
  };

  const filtered = workers.filter(w => {
    const matchStatus = filterStatus === 'all' || w.status === filterStatus;
    const matchSearch = !search ||
      w.fullName?.toLowerCase().includes(search.toLowerCase()) ||
      w.phone?.includes(search) ||
      w.email?.toLowerCase().includes(search.toLowerCase());
    return matchStatus && matchSearch;
  });

  const counts = {
    all: workers.length,
    pending: workers.filter(w => w.status === 'pending').length,
    approved: workers.filter(w => w.status === 'approved').length,
    working: workers.filter(w => w.status === 'working').length,
    rejected: workers.filter(w => w.status === 'rejected').length,
  };

  const TABS = [
    { key: 'all', label: 'Tất cả', count: counts.all },
    { key: 'pending', label: 'Chờ duyệt', count: counts.pending },
    { key: 'approved', label: 'Đã duyệt', count: counts.approved },
    { key: 'working', label: 'Đang làm việc', count: counts.working },
    { key: 'rejected', label: 'Từ chối', count: counts.rejected },
  ];

  return (
    <div className="p-4 md:p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800">Người lao động</h1>
        <p className="text-slate-500 text-sm mt-1">Quản lý và duyệt hồ sơ người lao động</p>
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
        <input type="text" placeholder="Tìm tên, SĐT, email..."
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
          <p className="text-3xl mb-3">👷</p>
          <p>Không có hồ sơ nào</p>
        </div>
      ) : (
        <>
          {/* Mobile: Cards */}
          <div className="flex flex-col gap-3 md:hidden">
            {filtered.map(worker => (
              <div key={worker.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4">
                <div className="flex items-center gap-3 mb-3">
                  <Avatar url={(worker as any).avatarUrl} name={worker.fullName} />
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-slate-800 text-sm truncate">{worker.fullName}</p>
                    <p className="text-xs text-slate-400">{worker.phone ?? '—'}</p>
                  </div>
                  <Badge status={worker.status} />
                </div>
                <div className="flex gap-2">
                  <Link href={`/workers/${worker.id}`}
                    className="flex-1 py-2 text-xs font-medium text-slate-600 border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors text-center">
                    Chi tiết
                  </Link>
                  {worker.status === 'pending' && (
                    <>
                      <button onClick={() => handleStatusChange(worker.id, 'approved')}
                        className="flex-1 py-2 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl hover:bg-emerald-100 transition-colors">
                        Duyệt
                      </button>
                      <button onClick={() => handleStatusChange(worker.id, 'rejected')}
                        className="flex-1 py-2 text-xs font-medium text-red-600 bg-red-50 border border-red-200 rounded-xl hover:bg-red-100 transition-colors">
                        Từ chối
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Desktop: Table */}
          <div className="hidden md:block bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px]">
                <thead>
                  <tr className="border-b border-slate-100">
                    {['Họ tên', 'SĐT', 'Vị trí mong muốn', 'Ngày đăng ký', 'Trạng thái', ''].map(h => (
                      <th key={h} className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {filtered.map(worker => (
                    <tr key={worker.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <Avatar url={(worker as any).avatarUrl} name={worker.fullName} />
                          <span className="font-medium text-slate-800 text-sm">{worker.fullName}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-600">{worker.phone ?? '—'}</td>
                      <td className="px-6 py-4">
                        <div className="flex gap-1 flex-wrap">
                          {((worker as any).desired_positions ?? []).slice(0, 2).map((s: string) => (
                            <span key={s} className="px-2 py-0.5 bg-blue-50 text-blue-600 text-xs rounded-full">{s}</span>
                          ))}
                          {((worker as any).desired_positions?.length ?? 0) > 2 && (
                            <span className="px-2 py-0.5 bg-slate-100 text-slate-500 text-xs rounded-full">
                              +{(worker as any).desired_positions.length - 2}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-500">{formatDate(worker.createdAt)}</td>
                      <td className="px-6 py-4"><Badge status={worker.status} /></td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <Link href={`/workers/${worker.id}`}
                            className="px-3 py-1.5 text-xs font-medium text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors">
                            Chi tiết
                          </Link>
                          {worker.status === 'pending' && (
                            <>
                              <button onClick={() => handleStatusChange(worker.id, 'approved')}
                                className="px-3 py-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 transition-colors">
                                Duyệt
                              </button>
                              <button onClick={() => handleStatusChange(worker.id, 'rejected')}
                                className="px-3 py-1.5 text-xs font-medium text-red-600 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 transition-colors">
                                Từ chối
                              </button>
                            </>
                          )}
                        </div>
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
  );
}

export default function WorkersPage() {
  return (
    <ProtectedLayout>
      <Suspense>
        <WorkersContent />
      </Suspense>
    </ProtectedLayout>
  );
}