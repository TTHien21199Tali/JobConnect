'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { useAuthStore } from '@/store/auth.store';
import api from '@/lib/api';
import { LayoutDashboard, Building2, Briefcase, LogOut, KeyRound, Menu, X } from 'lucide-react';

interface Employer {
  companyName: string;
  logoUrl?: string;
  status: string;
}

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Tổng quan', icon: LayoutDashboard, exact: true },
  { href: '/dashboard/ho-so', label: 'Hồ sơ doanh nghiệp', icon: Building2, exact: false },
  { href: '/dashboard/tuyen-dung', label: 'Quản lý tuyển dụng', icon: Briefcase, exact: false },
  { href: '/dashboard/doi-mat-khau', label: 'Đổi mật khẩu', icon: KeyRound, exact: false },
];

const SIDEBAR_W = 256;

function CompanyNamePopup({ name }: { name: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div
      className="relative flex-1 min-w-0"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <p className="text-sm font-bold text-gray-800 truncate cursor-default">
        {name || '...'}
      </p>
      <p className="text-xs text-gray-400">Nhà tuyển dụng</p>
      {open && (
        <div
          className="absolute top-full mt-1 z-50 bg-white border border-gray-200 rounded-xl shadow-lg px-4 py-2.5 min-w-[180px]"
          style={{ left: '-60px' }}
          onMouseEnter={() => setOpen(true)}
          onMouseLeave={() => setOpen(false)}
        >
          <p className="text-xs text-gray-400 mb-0.5">Tên công ty</p>
          <p className="text-sm font-semibold text-gray-800">{name}</p>
        </div>
      )}
    </div>
  );
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { logout } = useAuthStore();
  const [employer, setEmployer] = useState<Employer | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  useEffect(() => {
    api.get('/employers/me')
      .then(r => setEmployer(r.data))
      .catch(() => router.push('/ho-so-doanh-nghiep'));
  }, []);

  useEffect(() => { setDrawerOpen(false); }, [pathname]);

  const handleLogout = () => { logout(); router.push('/dang-nhap'); };

  const isActive = (href: string, exact: boolean) =>
    exact ? pathname === href : pathname.startsWith(href);

  const currentLabel = NAV_ITEMS.find(i => isActive(i.href, i.exact))?.label || 'Dashboard';

  const SidebarContent = () => (
    <>
      <div className="p-5 border-b border-gray-100">
        <div className="flex items-center gap-3">
          {employer?.logoUrl ? (
            <img src={employer.logoUrl} alt="Logo" className="w-10 h-10 rounded-xl object-cover shadow shrink-0" />
          ) : (
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white text-lg font-bold shadow shrink-0">
              {employer?.companyName?.[0]?.toUpperCase() || '?'}
            </div>
          )}
          <CompanyNamePopup name={employer?.companyName || ''} />
        </div>
      </div>
      <nav className="flex-1 p-3 flex flex-col gap-1">
        {NAV_ITEMS.map(item => {
          const active = isActive(item.href, item.exact);
          return (
            <Link key={item.href} href={item.href}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all
                ${active ? 'bg-blue-600 text-white shadow-sm' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-800'}`}>
              <item.icon size={18} />
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="p-3 border-t border-gray-100">
        <button onClick={handleLogout}
          className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-gray-600 hover:bg-red-50 hover:text-red-600 transition-all w-full">
          <LogOut size={18} /> Đăng xuất
        </button>
      </div>
    </>
  );

  return (
    <>
      {/* DESKTOP SIDEBAR */}
      {!isMobile && (
        <aside className="flex flex-col fixed top-16 left-0 bottom-0 bg-white border-r border-gray-200 z-30"
          style={{ width: SIDEBAR_W }}>
          <SidebarContent />
        </aside>
      )}

      {/* MOBILE — thanh dưới header */}
      {isMobile && (
        <div className="fixed top-16 left-0 right-0 z-30 bg-white border-b border-gray-100 h-9 flex items-center px-3 gap-2">
          <button onClick={() => setDrawerOpen(true)} className="p-1 rounded-lg hover:bg-gray-100 text-gray-600">
            <Menu size={18} />
          </button>
          <span className="text-sm font-medium text-gray-700">{currentLabel}</span>
        </div>
      )}

      {/* MOBILE DRAWER */}
      {isMobile && drawerOpen && (
        <>
          <div className="fixed inset-0 z-40 bg-black/40" onClick={() => setDrawerOpen(false)} />
          <aside className="fixed top-0 left-0 bottom-0 z-50 bg-white shadow-xl flex flex-col"
            style={{ width: SIDEBAR_W }}>
            <div className="flex items-center justify-between px-5 h-16 border-b border-gray-100 shrink-0">
              <span className="font-bold text-blue-600">Kết Nối Việc</span>
              <button onClick={() => setDrawerOpen(false)} className="p-1.5 rounded-lg hover:bg-gray-100">
                <X size={20} />
              </button>
            </div>
            <SidebarContent />
          </aside>
        </>
      )}

      {/* CONTENT */}
      <main
        style={{ marginLeft: isMobile ? 0 : SIDEBAR_W, paddingTop: isMobile ? 36 : 0 }}
        className="min-h-screen bg-gray-50">
        {children}
      </main>
    </>
  );
}