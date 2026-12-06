'use client';

import Link from 'next/link';
import { useAuthStore } from '@/store/auth.store';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { Bell, LogOut, User, KeyRound, Menu, X, Briefcase, Pencil, Trash2, ChevronRight } from 'lucide-react';
import Button from '../ui/Button';
import { useEffect, useState } from 'react';
import api from '@/lib/api';

const EMPLOYER_BREADCRUMBS: { match: RegExp; crumbs: { label: string; href?: string; dynamic?: boolean; jobHref?: boolean; chinhSuaHref?: boolean }[] }[] = [
  {
    match: /^\/dashboard$/,
    crumbs: [{ label: 'Tổng quan' }],
  },
  // /tuyen-dung (app/tuyen-dung/page.tsx)
  // Tổng quan > Quản lý tuyển dụng > Đăng tuyển mới
  {
    match: /^\/tuyen-dung\/?$/,
    crumbs: [
      { label: 'Tổng quan', href: '/dashboard' },
      { label: 'Quản lý tuyển dụng', href: '/dashboard/tuyen-dung' },
      { label: 'Đăng tuyển mới' },
    ],
  },
  {
    match: /^\/dashboard\/ho-so$/,
    crumbs: [
      { label: 'Tổng quan', href: '/dashboard' },
      { label: 'Hồ sơ doanh nghiệp' },
    ],
  },
  {
    match: /^\/dashboard\/thong-bao$/,
    crumbs: [
      { label: 'Tổng quan', href: '/dashboard' },
      { label: 'Thông báo' },
    ],
  },
  {
    match: /^\/dashboard\/tuyen-dung$/,
    crumbs: [
      { label: 'Tổng quan', href: '/dashboard' },
      { label: 'Quản lý tuyển dụng' },
    ],
  },
  // /dashboard/tuyen-dung/[id]/ung-vien/[workerId]
  // Tổng quan > Quản lý tuyển dụng > Tester > Xem chi tiết tin > Hồ sơ ứng viên
  {
    match: /^\/dashboard\/tuyen-dung\/[^/]+\/ung-vien\/[^/]+$/,
    crumbs: [
      { label: 'Tổng quan', href: '/dashboard' },
      { label: 'Quản lý tuyển dụng', href: '/dashboard/tuyen-dung' },
      { label: '', dynamic: true, jobHref: true },
      { label: 'Xem chi tiết tin', chinhSuaHref: true },
      { label: 'Hồ sơ ứng viên' },
    ],
  },
  // /dashboard/tuyen-dung/[id]/chinh-sua
  // Tổng quan > Quản lý tuyển dụng > Tester > Xem chi tiết tin
  // Khi isEditing=true: Tổng quan > Quản lý tuyển dụng > Tester > Xem chi tiết tin > Chỉnh sửa
  {
    match: /^\/dashboard\/tuyen-dung\/[^/]+\/chinh-sua$/,
    crumbs: [
      { label: 'Tổng quan', href: '/dashboard' },
      { label: 'Quản lý tuyển dụng', href: '/dashboard/tuyen-dung' },
      { label: '', dynamic: true, jobHref: true },
      { label: 'Xem chi tiết tin', chinhSuaHref: true },
    ],
  },
  // /dashboard/tuyen-dung/[id]
  // Tổng quan > Quản lý tuyển dụng > Tester
  {
    match: /^\/dashboard\/tuyen-dung\/[^/]+$/,
    crumbs: [
      { label: 'Tổng quan', href: '/dashboard' },
      { label: 'Quản lý tuyển dụng', href: '/dashboard/tuyen-dung' },
      { label: '', dynamic: true },
    ],
  },
  {
    match: /^\/dashboard\/doi-mat-khau$/,
    crumbs: [
      { label: 'Tổng quan', href: '/dashboard' },
      { label: 'Đổi mật khẩu' },
    ],
  },
];

const WORKER_BREADCRUMBS: { match: RegExp; crumbs: { label: string; href?: string }[] }[] = [
  { match: /^\/ho-so$/, crumbs: [{ label: 'Hồ sơ' }] },
  { match: /^\/doi-mat-khau$/, crumbs: [{ label: 'Đổi mật khẩu' }] },
  { match: /^\/viec-lam-cua-toi$/, crumbs: [{ label: 'Việc làm của tôi' }] },
  { match: /^\/thong-bao$/, crumbs: [{ label: 'Thông báo' }] },
  {
    match: /^\/tuyen-dung\/[^/]+$/,
    crumbs: [
      { label: 'Tìm việc', href: '/tuyen-dung' },
      { label: 'Chi tiết việc làm' },
    ],
  },
  { match: /^\/tuyen-dung$/, crumbs: [{ label: 'Tìm việc' }] },
];

function Breadcrumb({ pathname, role }: { pathname: string; role: string }) {
  const [jobTitle, setJobTitle] = useState<string>('');
  const searchParams = useSearchParams();
  const isEditing = searchParams.get('edit') === 'true';
  const fromTester = searchParams.get('from') === 'tester';

  useEffect(() => {
    const match = pathname.match(/^\/dashboard\/tuyen-dung\/([^/]+)/);
    if (match) {
      api.get(`/job-requests/${match[1]}`)
        .then(r => setJobTitle(r.data.jobTitle || ''))
        .catch(() => {});
    } else {
      setJobTitle('');
    }
  }, [pathname]);

  const list = role === 'employer' ? EMPLOYER_BREADCRUMBS : WORKER_BREADCRUMBS;
  const config = list.find(b => b.match.test(pathname));
  if (!config) return null;

  const jobIdMatch = pathname.match(/^\/dashboard\/tuyen-dung\/([^/]+)/);
  const jobId = jobIdMatch ? jobIdMatch[1] : '';

  // Khi isEditing=true trong trang chinh-sua: thêm crumb "Chỉnh sửa" vào cuối
  // Lúc này "Xem chi tiết tin" không còn là cuối nữa → sẽ có link
  const crumbs = [...config.crumbs];
  if (pathname.match(/^\/dashboard\/tuyen-dung\/[^/]+\/chinh-sua$/) && isEditing) {
    crumbs.push({ label: 'Chỉnh sửa' });
  }
  // Nếu vào từ trang Tester thì bỏ crumb "Xem chi tiết tin"
  if (pathname.match(/^\/dashboard\/tuyen-dung\/[^/]+\/ung-vien\/[^/]+$/) && fromTester) {
    const idx = crumbs.findIndex(c => c.label === 'Xem chi tiết tin');
    if (idx !== -1) crumbs.splice(idx, 1);
  }

  return (
    <nav className="flex items-center gap-1 text-sm">
      {crumbs.map((crumb, i) => {
        const isLast = i === crumbs.length - 1;
        const label = crumb.dynamic ? (jobTitle || '...') : crumb.label;

        let href = crumb.href;
        if (crumb.jobHref && jobId) {
          href = `/dashboard/tuyen-dung/${jobId}`;
        }
        if (crumb.chinhSuaHref && jobId) {
          href = `/dashboard/tuyen-dung/${jobId}/chinh-sua`;
        }

        return (
          <span key={i} className="flex items-center gap-1">
            {i > 0 && <ChevronRight size={14} className="text-gray-400" />}
            {href && !isLast ? (
              <Link href={href} className="text-gray-400 hover:text-blue-600 transition-colors">
                {label}
              </Link>
            ) : (
              <span className="text-gray-700 font-medium">{label}</span>
            )}
          </span>
        );
      })}
    </nav>
  );
}

function EmployerAvatar({ employer, userInfo, onLogout }: {
  employer: { companyName: string; logoUrl?: string } | null;
  userInfo: { email?: string; phone?: string } | null;
  onLogout: () => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative ml-1">
      <button onClick={() => setOpen(prev => !prev)}
        className="w-9 h-9 aspect-square rounded-xl overflow-hidden border-2 border-gray-200 hover:border-blue-400 transition-colors shrink-0 focus:outline-none">
        {employer?.logoUrl ? (
          <img src={employer.logoUrl} alt="logo"
            style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center' }} />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white text-sm font-bold">
            {employer?.companyName?.[0]?.toUpperCase() || <User size={14} />}
          </div>
        )}
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-full mt-2 z-50 bg-white border border-gray-200 rounded-xl shadow-lg py-2 min-w-[200px]">
            <div className="px-4 py-2 border-b border-gray-100">
              <p className="text-xs text-gray-400 mb-0.5">Tài khoản</p>
              <p className="text-sm font-semibold text-gray-800 truncate">
                {userInfo?.email || userInfo?.phone || 'Không có thông tin'}
              </p>
            </div>
            <button onClick={() => { setOpen(false); onLogout(); }}
              className="flex items-center gap-2 px-4 py-2.5 text-sm text-gray-600 hover:bg-red-50 hover:text-red-600 w-full text-left transition-colors">
              <LogOut size={14} /> Đăng xuất
            </button>
          </div>
        </>
      )}
    </div>
  );
}

export default function Header() {
  const { user, isAuthenticated, logout } = useAuthStore();
  const router = useRouter();
  const pathname = usePathname();
  const [unreadCount, setUnreadCount] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [employer, setEmployer] = useState<{ companyName: string; logoUrl?: string } | null>(null);
  const isHoSoPage = pathname === '/ho-so';
  const isDashboard = pathname?.startsWith('/dashboard');
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  useEffect(() => {
    if (!isAuthenticated) return;
    fetchUnreadCount();
    const interval = setInterval(fetchUnreadCount, 30000);
    return () => clearInterval(interval);
  }, [isAuthenticated]);

  useEffect(() => {
    if (user?.role === 'employer') {
      api.get('/employers/me').then(r => setEmployer(r.data)).catch(() => {});
    }
  }, [user]);

  useEffect(() => { setMenuOpen(false); }, [pathname]);

  const fetchUnreadCount = async () => {
    try {
      const res = await api.get('/notifications');
      const unread = (res.data as any[]).filter(n => !n.isRead).length;
      setUnreadCount(unread);
    } catch {}
  };

  const handleLogout = () => { logout(); router.push('/dang-nhap'); setMenuOpen(false); };
  const handleMobileEdit = () => { window.dispatchEvent(new CustomEvent('ho-so:edit')); setMenuOpen(false); };
  const handleMobileDelete = () => { window.dispatchEvent(new CustomEvent('ho-so:delete')); setMenuOpen(false); };

  const showBreadcrumb = !isMobile && isAuthenticated &&
    (user?.role === 'employer' || user?.role === 'worker');

  return (
    <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
      <div className="w-full px-6 h-20 flex items-center justify-between gap-4">
        

        <Link href="/" className="shrink-0 h-full flex items-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/img/logo-badge1.png" alt="Logo Business Hub" className="h-full w-auto object-contain" />
        </Link>

        {showBreadcrumb && (
          <div className="flex items-center flex-1">
            <Breadcrumb pathname={pathname} role={user?.role || ''} />
          </div>
        )}

        {!isMobile && (
          <div className="flex items-center gap-1 shrink-0">
            {isAuthenticated ? (
              <>
                <Link href={user?.role === 'employer' ? '/dashboard/thong-bao' : '/thong-bao'}
                  className="relative p-2 text-gray-600 hover:text-blue-600 rounded-lg hover:bg-gray-50">
                  <Bell size={20} />
                  {unreadCount > 0 && (
                    <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </Link>
                {user?.role === 'worker' && (
                  <>
                    <Link href="/ho-so" className="flex items-center gap-1.5 px-3 py-2 text-gray-700 hover:text-blue-600 hover:bg-gray-50 rounded-lg text-sm font-medium">
                      <User size={16} /> Hồ sơ
                    </Link>
                    <Link href="/doi-mat-khau" className="flex items-center gap-1.5 px-3 py-2 text-gray-700 hover:text-blue-600 hover:bg-gray-50 rounded-lg text-sm font-medium">
                      <KeyRound size={16} /> Đổi mật khẩu
                    </Link>
                    <Link href="/viec-lam-cua-toi" className="flex items-center gap-1.5 px-3 py-2 text-gray-700 hover:text-blue-600 hover:bg-gray-50 rounded-lg text-sm font-medium">
                      <Briefcase size={16} /> Việc làm của tôi
                    </Link>
                  </>
                )}
                {user?.role === 'employer' && (
                  <EmployerAvatar employer={employer}
                    userInfo={{ email: user.email, phone: user.phone }}
                    onLogout={handleLogout} />
                )}
                {user?.role !== 'employer' && (
                  <button onClick={handleLogout}
                    className="flex items-center gap-1.5 px-3 py-2 ml-1 border border-gray-200 rounded-lg text-sm font-medium text-gray-600 hover:bg-red-50 hover:text-red-600 hover:border-red-200 transition-colors">
                    <LogOut size={16} /> Đăng xuất
                  </button>
                )}
              </>
            ) : (
              <>
                <Link href="/dang-nhap"><Button variant="outline" size="sm">Đăng nhập</Button></Link>
                <Link href="/dang-ky"><Button size="sm">Đăng ký</Button></Link>
              </>
            )}
          </div>
        )}

        {isMobile && (
          <div className="flex items-center gap-1 shrink-0">
            {isAuthenticated && (
              <Link href={user?.role === 'employer' ? '/dashboard/thong-bao' : '/thong-bao'}
                className="relative p-2 text-gray-600">
                <Bell size={22} />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </Link>
            )}
            {!isDashboard && (
              <button onClick={() => setMenuOpen(!menuOpen)} className="p-2 text-gray-600 hover:bg-gray-50 rounded-lg">
                {menuOpen ? <X size={24} /> : <Menu size={24} />}
              </button>
            )}
          </div>
        )}
      </div>

      {isMobile && !isDashboard && menuOpen && (
        <div className="bg-white border-t border-gray-100 shadow-lg">
          <div className="flex flex-col py-2">
            {isAuthenticated ? (
              <>
                {user?.role === 'worker' && (
                  <>
                    <Link href="/ho-so" onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-3 px-5 py-3 text-sm text-gray-700 hover:bg-gray-50 font-medium">
                      <User size={16} className="text-gray-400" /> Hồ sơ
                    </Link>
                    {isHoSoPage && (
                      <>
                        <button onClick={handleMobileEdit}
                          className="flex items-center gap-3 px-5 py-3 text-sm text-gray-700 hover:bg-gray-50 font-medium w-full text-left">
                          <Pencil size={16} className="text-gray-400" /> Chỉnh sửa hồ sơ
                        </button>
                        <button onClick={handleMobileDelete}
                          className="flex items-center gap-3 px-5 py-3 text-sm text-gray-700 hover:bg-gray-50 font-medium w-full text-left">
                          <Trash2 size={16} className="text-gray-400" /> Xóa hồ sơ
                        </button>
                      </>
                    )}
                    <Link href="/viec-lam-cua-toi" onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-3 px-5 py-3 text-sm text-gray-700 hover:bg-gray-50 font-medium">
                      <Briefcase size={16} className="text-gray-400" /> Việc làm của tôi
                    </Link>
                    <Link href="/doi-mat-khau" onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-3 px-5 py-3 text-sm text-gray-700 hover:bg-gray-50 font-medium">
                      <KeyRound size={16} className="text-gray-400" /> Đổi mật khẩu
                    </Link>
                  </>
                )}
                {user?.role === 'employer' && (
                  <Link href="/dashboard/tuyen-dung" onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-3 px-5 py-3 text-sm text-gray-700 hover:bg-gray-50 font-medium">
                    🏢 Quản lý tuyển dụng
                  </Link>
                )}
                <div className="border-t border-gray-100 mt-2 pt-2">
                  <button onClick={handleLogout}
                    className="flex items-center gap-3 px-5 py-3 text-sm text-gray-600 hover:bg-red-50 hover:text-red-600 font-medium w-full">
                    <LogOut size={16} /> Đăng xuất
                  </button>
                </div>
              </>
            ) : (
              <div className="flex flex-col gap-2 px-4 py-3">
                <Link href="/dang-nhap" onClick={() => setMenuOpen(false)}>
                  <Button variant="outline" size="sm" className="w-full">Đăng nhập</Button>
                </Link>
                <Link href="/dang-ky" onClick={() => setMenuOpen(false)}>
                  <Button size="sm" className="w-full">Đăng ký</Button>
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
