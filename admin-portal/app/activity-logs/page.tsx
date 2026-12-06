'use client';

import { useState, useEffect } from 'react';
import ProtectedLayout from '@/components/layout/ProtectedLayout';
import api from '@/lib/api';

function formatDateTime(s: string) {
  return new Date(s).toLocaleString('vi-VN', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

const ACTION_MAP: Record<string, { label: string; icon: string; color: string }> = {
  create_submission:          { label: 'Giới thiệu ứng viên',     icon: '🔗', color: 'text-purple-600' },
  update_submission_reviewing:{ label: 'Chuyển sang xem xét',     icon: '👀', color: 'text-blue-600' },
  update_submission_interviewing: { label: 'Mời phỏng vấn',       icon: '📅', color: 'text-indigo-600' },
  update_submission_hired:    { label: 'Xác nhận được nhận',      icon: '🎉', color: 'text-emerald-600' },
  update_submission_rejected: { label: 'Từ chối ứng viên',        icon: '❌', color: 'text-red-600' },
  update_submission_ended:    { label: 'Kết thúc hợp đồng',       icon: '📋', color: 'text-slate-600' },
  login:                      { label: 'Đăng nhập',               icon: '🔑', color: 'text-slate-600' },
  logout:                     { label: 'Đăng xuất',               icon: '🚪', color: 'text-slate-500' },
};

const PAGE_SIZE = 20;

export default function ActivityLogsPage() {
  const [logs, setLogs] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterAction, setFilterAction] = useState('all');
  const [page, setPage] = useState(1);

  useEffect(() => { fetchLogs(); }, []);

  const fetchLogs = async () => {
    try {
      setIsLoading(true);
      const res = await api.get('/activity-logs');
      setLogs(res.data);
    } catch {
      setLogs([]);
    } finally {
      setIsLoading(false);
    }
  };

  const ACTION_FILTERS = [
    { key: 'all', label: 'Tất cả' },
    { key: 'submission', label: 'Ghép việc' },
    { key: 'login', label: 'Đăng nhập' },
  ];

  const filtered = logs.filter(log => {
    const matchSearch = !search ||
      log.action?.toLowerCase().includes(search.toLowerCase()) ||
      log.user?.email?.toLowerCase().includes(search.toLowerCase());
    const matchAction = filterAction === 'all' ||
      (filterAction === 'submission' && log.action?.includes('submission')) ||
      (filterAction === 'login' && log.action?.includes('login'));
    return matchSearch && matchAction;
  });

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <ProtectedLayout>
      <div className="p-4 md:p-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-800">Nhật ký hoạt động</h1>
          <p className="text-slate-500 text-sm mt-1">Lịch sử toàn bộ thao tác trong hệ thống</p>
        </div>

        {/* Filter + Search */}
        <div className="flex flex-wrap gap-3 mb-5">
          <div className="flex gap-1 bg-slate-100 p-1 rounded-xl">
            {ACTION_FILTERS.map(f => (
              <button key={f.key} onClick={() => { setFilterAction(f.key); setPage(1); }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  filterAction === f.key ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                }`}>
                {f.label}
              </button>
            ))}
          </div>
          <input type="text" placeholder="Tìm theo email, hành động..."
            value={search} onChange={e => { setSearch(e.target.value); setPage(1); }}
            className="px-4 py-2 rounded-xl border-2 border-slate-200 bg-white text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-slate-400 transition-colors" />
          <span className="flex items-center text-sm text-slate-400">{filtered.length} bản ghi</span>
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          {isLoading ? (
            <div className="flex justify-center py-16">
              <svg className="animate-spin h-7 w-7 text-slate-400" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
              </svg>
            </div>
          ) : paginated.length === 0 ? (
            <div className="text-center py-16 text-slate-400">
              <p className="text-3xl mb-3">📝</p>
              <p>{search || filterAction !== 'all' ? 'Không tìm thấy bản ghi phù hợp' : 'Chưa có nhật ký nào — hãy thực hiện một số thao tác!'}</p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[600px]">
                  <thead>
                    <tr className="border-b border-slate-100">
                      {['Thời gian', 'Người thực hiện', 'Hành động', 'Đối tượng'].map(h => (
                        <th key={h} className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {paginated.map((log, i) => {
                      const actionInfo = ACTION_MAP[log.action] ?? { label: log.action, icon: '📝', color: 'text-slate-600' };
                      return (
                        <tr key={log.id ?? i} className="hover:bg-slate-50 transition-colors">
                          <td className="px-6 py-3 text-xs text-slate-400 whitespace-nowrap">
                            {formatDateTime(log.createdAt)}
                          </td>
                          <td className="px-6 py-3">
                            <div className="flex items-center gap-2">
                              <div className="w-6 h-6 rounded-full bg-slate-200 flex items-center justify-center text-xs font-bold text-slate-600">
                                {log.user?.email?.[0]?.toUpperCase() ?? 'S'}
                              </div>
                              <span className="text-xs text-slate-700">{log.user?.email ?? 'System'}</span>
                            </div>
                          </td>
                          <td className="px-6 py-3">
                            <div className="flex items-center gap-2">
                              <span>{actionInfo.icon}</span>
                              <span className={`text-xs font-semibold ${actionInfo.color}`}>{actionInfo.label}</span>
                            </div>
                          </td>
                          <td className="px-6 py-3 text-xs text-slate-500 font-mono">
                            {log.entity && log.entityId
                              ? `${log.entity} #${log.entityId.slice(0, 8)}...`
                              : '—'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {totalPages > 1 && (
                <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-between">
                  <p className="text-sm text-slate-400">Trang {page} / {totalPages}</p>
                  <div className="flex gap-2">
                    <button disabled={page <= 1} onClick={() => setPage(p => p - 1)}
                      className="px-3 py-1.5 text-sm border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors">
                      ← Trước
                    </button>
                    <button disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}
                      className="px-3 py-1.5 text-sm border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors">
                      Tiếp →
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </ProtectedLayout>
  );
}