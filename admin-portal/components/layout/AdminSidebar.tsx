'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/auth.store';
import { useEffect, useState } from 'react';
import api from '@/lib/api';

const NAV_ITEMS = [
  { href: '/dashboard',     label: 'Dashboard',            icon: '📊' },
  { href: '/workers',       label: 'Người lao động',       icon: '👷' },
  { href: '/employers',     label: 'Nhà tuyển dụng',       icon: '🏢' },
  { href: '/job-requests',  label: 'Yêu cầu tuyển dụng',  icon: '📋' },
  { href: '/submissions',   label: 'Ghép việc',            icon: '🔗' },
  { href: '/activity-logs', label: 'Nhật ký hoạt động',   icon: '📝' },
];

export default function AdminSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { logout, user } = useAuthStore();
  const [pendingCount, setPendingCount] = useState(0);
  const [showNotif, setShowNotif] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);

  useEffect(() => {
    fetchPendingCounts();
    const interval = setInterval(fetchPendingCounts, 60000); // poll mỗi 1 phút
    return () => clearInterval(interval);
  }, []);

  const fetchPendingCounts = async () => {
    try {
      const [workersRes, employersRes, submissionsRes] = await Promise.all([
        api.get('/workers'),
        api.get('/employers'),
        api.get('/submissions'),
      ]);

      const workers = workersRes.data as any[];
      const employers = employersRes.data as any[];
      const submissions = submissionsRes.data as any[];

      const pendingWorkers = workers.filter(w => w.status === 'pending').length;
      const pendingEmployers = employers.filter(e => e.status === 'pending').length;
      const pendingSubmissions = submissions.filter(s => s.status === 'sent').length;

      const total = pendingWorkers + pendingEmployers + pendingSubmissions;
      setPendingCount(total);

      // Tạo danh sách thông báo cho admin
      const notifs: any[] = [];
      if (pendingWorkers > 0) notifs.push({
        id: 'w', icon: '👷', title: `${pendingWorkers} người lao động chờ duyệt`, href: '/workers?status=pending',
      });
      if (pendingEmployers > 0) notifs.push({
        id: 'e', icon: '🏢', title: `${pendingEmployers} nhà tuyển dụng chờ duyệt`, href: '/employers?status=pending',
      });
      if (pendingSubmissions > 0) notifs.push({
        id: 's', icon: '🔗', title: `${pendingSubmissions} ghép việc chờ xử lý`, href: '/submissions?status=sent',
      });
      setNotifications(notifs);
    } catch {}
  };

  const handleLogout = async () => {
    try { await api.post('/auth/logout'); } catch {}
    logout();
    router.push('/dang-nhap');
  };

  return (
    <aside className="w-60 h-screen bg-slate-900 text-white flex flex-col fixed left-0 top-0 z-30">
      {/* Logo + chuông thông báo (chuông nằm chồng ở góc phải trên của logo) */}
      <div className="relative px-4 py-5 border-b border-slate-700">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/img/logo-sm1.png"
          alt="Logo Business Hub"
          className="block w-full h-auto"
        />

        {/* Bell notification */}
        <div className="absolute top-3 right-3 z-10">
          <button
            onClick={() => setShowNotif(!showNotif)}
            className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-slate-800 transition-colors relative"
            aria-label="Thông báo"
          >
            <span className="text-base">🔔</span>
            {pendingCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full text-[10px] font-bold flex items-center justify-center">
                {pendingCount > 9 ? '9+' : pendingCount}
              </span>
            )}
          </button>

          {/* Dropdown thông báo — nằm gọn trong sidebar */}
          {showNotif && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setShowNotif(false)} />
              <div className="absolute right-0 top-10 w-55 bg-white rounded-2xl shadow-xl border border-slate-100 z-50 overflow-hidden text-left">
                <div className="px-4 py-3 border-b border-slate-100">
                  <p className="font-bold text-slate-800 text-sm">Cần xử lý</p>
                </div>
                {notifications.length === 0 ? (
                  <div className="flex items-center gap-2 px-4 py-6 text-slate-400 text-sm">
                    <span className="w-4 flex justify-center shrink-0">✅</span>
                    <span>Không có việc cần xử lý</span>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-50">
                    {notifications.map(n => (
                      <Link
                        key={n.id}
                        href={n.href}
                        onClick={() => setShowNotif(false)}
                        className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50 transition-colors"
                      >
                        <span className="text-lg">{n.icon}</span>
                        <p className="text-sm text-slate-700 font-medium">{n.title}</p>
                      </Link>
                    ))}
                  </div>
                )}
                <div className="px-4 py-2 border-t border-slate-100">
                  <button
                    onClick={() => { fetchPendingCounts(); setShowNotif(false); }}
                    className="flex items-center gap-2 text-xs text-blue-600 hover:underline"
                  >
                    <span className="w-4 flex justify-center shrink-0">🔄</span>
                    <span>Làm mới</span>
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 min-h-0 overflow-y-auto px-3 py-4 flex flex-col gap-1">
        {NAV_ITEMS.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                isActive ? 'bg-blue-600 text-white' : 'text-slate-400 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <span className="text-base">{item.icon}</span>
              {item.label}
              {/* Badge số lượng pending trên nav item */}
              {item.href === '/workers' && pendingCount > 0 && notifications.find(n => n.id === 'w') && (
                <span className="ml-auto bg-amber-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                  {notifications.find(n => n.id === 'w')?.title.split(' ')[0]}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* User + Logout */}
      <div className="px-4 py-4 border-t border-slate-700">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-8 h-8 rounded-full bg-slate-600 flex items-center justify-center text-sm font-bold uppercase">
            {user?.email?.[0] ?? 'A'}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold truncate">{user?.email ?? 'Admin'}</p>
            <p className="text-xs text-slate-400">Quản trị viên</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-sm text-slate-400 hover:bg-slate-800 hover:text-red-400 transition-all"
        >
          <span>🚪</span> Đăng xuất
        </button>
      </div>
    </aside>
  );
}
