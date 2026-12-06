'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import AdminSidebar from '@/components/layout/AdminSidebar';
import { useAuthStore } from '@/store/auth.store';

const INACTIVE_TIMEOUT = 15 * 60 * 1000; // 15 phút

export default function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { isAuthenticated, initialize, logout } = useAuthStore();
  const [checking, setChecking] = useState(true);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Reset timer mỗi khi user có hoạt động
  const resetTimer = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      // 15 phút không hoạt động → logout
      logout();
      router.replace('/dang-nhap');
    }, INACTIVE_TIMEOUT);
  };

  useEffect(() => {
    // Kiểm tra auth khi load trang
    const check = async () => {
      await initialize();
      const auth = useAuthStore.getState().isAuthenticated;
      if (!auth) {
        router.replace('/dang-nhap');
      }
      setChecking(false);
    };
    check();
  }, []);

  useEffect(() => {
    if (!isAuthenticated) return;

    // Bắt đầu timer ngay khi đã xác thực
    resetTimer();

    // Lắng nghe hoạt động của user
    const events = ['mousedown', 'mousemove', 'keydown', 'scroll', 'touchstart', 'click'];
    events.forEach((event) => window.addEventListener(event, resetTimer));

    return () => {
      // Cleanup khi unmount
      if (timerRef.current) clearTimeout(timerRef.current);
      events.forEach((event) => window.removeEventListener(event, resetTimer));
    };
  }, [isAuthenticated]);

  if (checking) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <svg className="animate-spin h-6 w-6 text-slate-400" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
        </svg>
      </div>
    );
  }

  if (!isAuthenticated) return null;

  return (
    <div className="flex min-h-screen bg-slate-50">
      <AdminSidebar />
      <main className="flex-1 ml-60">{children}</main>
    </div>
  );
}