'use client';

import Link from 'next/link';
import { useAuthStore } from '@/store/auth.store';
import { useRouter } from 'next/navigation';
import { Bell, LogOut, User } from 'lucide-react';
import Button from '../ui/Button';

export default function Header() {
  const { user, isAuthenticated, logout } = useAuthStore();
  const router = useRouter();

  const handleLogout = () => {
    logout();
    router.push('/dang-nhap');
  };

  return (
    <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">

        {/* Logo */}
        <Link href="/" className="flex items-center gap-2">
          <span className="text-2xl font-bold text-blue-600">
            Kết Nối Việc
          </span>
        </Link>

        {/* Navigation */}
        <nav className="hidden md:flex items-center gap-6">
          <Link href="/viec-lam" className="text-gray-600 hover:text-blue-600 font-medium">
            Việc làm
          </Link>
          {user?.role === 'employer' && (
            <Link href="/tuyen-dung" className="text-gray-600 hover:text-blue-600 font-medium">
              Tuyển dụng
            </Link>
          )}
        </nav>

        {/* Right side */}
        <div className="flex items-center gap-3">
          {isAuthenticated ? (
            <>
              {/* Thông báo */}
              <Link href="/thong-bao" className="relative p-2 text-gray-600 hover:text-blue-600">
                <Bell size={24} />
              </Link>

              {/* Hồ sơ */}
              <Link href="/ho-so" className="flex items-center gap-2 text-gray-700 hover:text-blue-600">
                <User size={20} />
                <span className="font-medium hidden md:block">
                  {user?.role === 'worker' ? 'Hồ sơ' : 'Doanh nghiệp'}
                </span>
              </Link>

              {/* Đăng xuất */}
              <Button
                variant="outline"
                size="sm"
                onClick={handleLogout}
                className="flex items-center gap-1"
              >
                <LogOut size={16} />
                <span className="hidden md:block">Đăng xuất</span>
              </Button>
            </>
          ) : (
            <>
              <Link href="/dang-nhap">
                <Button variant="outline" size="sm">Đăng nhập</Button>
              </Link>
              <Link href="/dang-ky">
                <Button size="sm">Đăng ký</Button>
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}