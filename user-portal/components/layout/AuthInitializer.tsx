'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/auth.store';

const INACTIVE_TIMEOUT = 60 * 60 * 1000;

export default function AuthInitializer() {
  const initialize = useAuthStore(state => state.initialize);
  const { isAuthenticated, logout, user } = useAuthStore();
  const router = useRouter();
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const eventSourceRef = useRef<EventSource | null>(null);

  useEffect(() => {
    initialize();
  }, []);

  // Kết nối SSE
  useEffect(() => {
    if (!isAuthenticated || !user) {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
        eventSourceRef.current = null;
      }
      return;
    }
    if (user.role !== 'worker' && user.role !== 'employer') return;

    const token = localStorage.getItem('access_token');
    if (!token) return;

    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';
    const es = new EventSource(`${apiUrl}/notifications/stream?token=${token}`);
    eventSourceRef.current = es;

    es.onmessage = (event) => {
      try {
        const notification = JSON.parse(event.data);
        window.dispatchEvent(new CustomEvent('new-notification', { detail: notification }));
      } catch {}
    };

    es.onerror = () => {
      // EventSource tự reconnect, không cần xử lý thêm
    };

    return () => {
      es.close();
      eventSourceRef.current = null;
    };
  }, [isAuthenticated, user]);

  // Inactive timeout — giữ nguyên
  useEffect(() => {
    if (!isAuthenticated || !user) return;
    if (user.role !== 'worker' && user.role !== 'employer') return;

    const resetTimer = () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        logout();
        router.replace('/dang-nhap?reason=session_expired');
      }, INACTIVE_TIMEOUT);
    };

    resetTimer();
    const events = ['mousedown', 'mousemove', 'keydown', 'scroll', 'touchstart', 'click'];
    events.forEach(e => window.addEventListener(e, resetTimer));
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      events.forEach(e => window.removeEventListener(e, resetTimer));
    };
  }, [isAuthenticated, user]);

  return null;
}