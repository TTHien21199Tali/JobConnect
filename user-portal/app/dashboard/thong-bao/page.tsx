'use client';

import { useState, useEffect } from 'react';
import { useAuthStore } from '@/store/auth.store';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { Bell, Check, CheckCheck, Trash2 } from 'lucide-react';

interface Notification {
  id: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
  type?: string;
  jobRequestId?: string;
  submissionId?: string;
  workerId?: string;
}

function formatDateTime(s: string) {
  return new Date(s).toLocaleString('vi-VN', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

/** Map type thông báo → URL điều hướng */
function resolveNotificationUrl(
  notif: Notification,
  role: 'employer' | 'worker' | 'admin'
): string | null {
  const { type, jobRequestId, submissionId, workerId } = notif;

  if (role === 'employer') {
    if (!jobRequestId) return '/dashboard/tuyen-dung';

    // Employer click vào thông báo liên quan ứng viên đang phỏng vấn
    if (type === 'submission_interviewing')
      return `/dashboard/tuyen-dung/${jobRequestId}?tab=interviewing`;

    // Ứng viên mới nộp đơn
    if (type === 'submission_sent' || type === 'new_application')
      return `/dashboard/tuyen-dung/${jobRequestId}?tab=pending`;

    // Ứng viên đã xử lý xong
    if (type === 'submission_hired' || type === 'submission_rejected' || type === 'submission_ended')
      return `/dashboard/tuyen-dung/${jobRequestId}?tab=done`;

    // Xem hồ sơ cụ thể 1 ứng viên
    if (type === 'view_worker' && workerId)
      return `/dashboard/tuyen-dung/${jobRequestId}/ung-vien/${workerId}${submissionId ? `?submissionId=${submissionId}` : ''}`;

    // Fallback: mở chi tiết tin
    return `/dashboard/tuyen-dung/${jobRequestId}`;
  }

  if (role === 'worker') {
    if (type === 'submission_sent' || type === 'submission_reviewing')
      return `/viec-lam-cua-toi`;

    if (type === 'submission_interviewing')
      return `/viec-lam-cua-toi?tab=processing`;

    if (type === 'submission_hired')
      return `/viec-lam-cua-toi?tab=hired`;  // 👈 đổi từ 'done' thành 'hired'

    if (type === 'submission_rejected' || type === 'submission_ended')
      return `/viec-lam-cua-toi?tab=done`;

    return '/viec-lam-cua-toi';
  }

  return null;
}

export default function ThongBaoPage() {
  const { isAuthenticated, isInitialized, user } = useAuthStore();
  const router = useRouter();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  // Lắng nghe SSE event để cập nhật danh sách realtime
  useEffect(() => {
    const handleNewNotification = (e: CustomEvent) => {
      const notification = e.detail;
      setNotifications(prev => [notification, ...prev]);
    };
    window.addEventListener('new-notification', handleNewNotification as EventListener);
    return () => window.removeEventListener('new-notification', handleNewNotification as EventListener);
  }, []);
  
  useEffect(() => {
    if (isInitialized && !isAuthenticated) {
      router.push('/dang-nhap');
      return;
    }
    if (isAuthenticated) fetchNotifications();
  }, [isAuthenticated, isInitialized]);

  const fetchNotifications = async () => {
    try {
      setIsLoading(true);
      const res = await api.get('/notifications');
      setNotifications(res.data);
    } catch {}
    finally { setIsLoading(false); }
  };

  const markAsRead = async (id: string) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications(prev =>
        prev.map(n => n.id === id ? { ...n, isRead: true } : n)
      );
    } catch {}
  };

  const markAllAsRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
    } catch {}
  };

  const deleteNotification = async (id: string) => {
    try {
      await api.delete(`/notifications/${id}`);
      setNotifications(prev => prev.filter(n => n.id !== id));
    } catch {}
  };

  /** Click vào card thông báo: đánh dấu đọc + điều hướng */
  const handleClickNotification = async (notif: Notification) => {
    // Đánh dấu đã đọc nếu chưa
    if (!notif.isRead) await markAsRead(notif.id);

    const role = user?.role as 'employer' | 'worker' | 'admin';
    const url = resolveNotificationUrl(notif, role);
    if (url) router.push(url);
  };

  const filtered = filter === 'unread'
    ? notifications.filter(n => !n.isRead)
    : notifications;

  const unreadCount = notifications.filter(n => !n.isRead).length;

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <Bell size={24} className="text-blue-600" />
            Thông báo
            {unreadCount > 0 && (
              <span className="bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
                {unreadCount} chưa đọc
              </span>
            )}
          </h1>
        </div>
        {unreadCount > 0 && (
          <button
            onClick={markAllAsRead}
            className="flex items-center gap-1.5 text-sm text-blue-600 hover:text-blue-700 font-medium"
          >
            <CheckCheck size={16} />
            Đánh dấu tất cả đã đọc
          </button>
        )}
      </div>

      {/* Filter tabs */}
      <div className="flex gap-1 mb-5 bg-gray-100 p-1 rounded-xl w-fit">
        <button
          onClick={() => setFilter('all')}
          className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition-all ${
            filter === 'all' ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          Tất cả ({notifications.length})
        </button>
        <button
          onClick={() => setFilter('unread')}
          className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition-all ${
            filter === 'unread' ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          Chưa đọc ({unreadCount})
        </button>
      </div>

      {/* List */}
      {isLoading ? (
        <div className="flex justify-center py-16">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <Bell size={48} className="mx-auto mb-4 opacity-30" />
          <p className="font-medium">
            {filter === 'unread' ? 'Không có thông báo chưa đọc' : 'Chưa có thông báo nào'}
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {filtered.map(notif => {
            const role = user?.role as 'employer' | 'worker' | 'admin';
            const isClickable = !!resolveNotificationUrl(notif, role);

            return (
              <div
                key={notif.id}
                onClick={() => isClickable && handleClickNotification(notif)}
                className={`relative bg-white rounded-2xl border p-4 transition-all
                  ${notif.isRead ? 'border-gray-100' : 'border-blue-200 bg-blue-50/30'}
                  ${isClickable ? 'cursor-pointer hover:shadow-md hover:border-blue-300 active:scale-[0.99]' : ''}
                `}
              >
                {/* Chấm chưa đọc */}
                {!notif.isRead && (
                  <div className="absolute top-4 right-4 w-2.5 h-2.5 bg-blue-500 rounded-full" />
                )}

                <div className="pr-6">
                  <p className={`font-semibold text-sm ${notif.isRead ? 'text-gray-700' : 'text-gray-900'}`}>
                    {notif.title}
                  </p>
                  <p className="text-sm text-gray-500 mt-1 leading-relaxed">
                    {notif.message}
                  </p>
                  <p className="text-xs text-gray-400 mt-2">
                    {formatDateTime(notif.createdAt)}
                  </p>
                </div>

                {/* Actions — stopPropagation để không trigger click card */}
                <div
                  className="flex items-center mt-3 pt-3 border-t border-gray-100"
                  onClick={e => e.stopPropagation()}
                >
                  {isClickable && (
                    <button
                      onClick={() => handleClickNotification(notif)}
                      className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-700 font-semibold"
                    >
                      → Xem chi tiết
                    </button>
                  )}

                  <div className="flex items-center gap-3 ml-auto">
                    {!notif.isRead && (
                      <button
                        onClick={() => markAsRead(notif.id)}
                        className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-700 font-medium"
                      >
                        <Check size={14} />
                        Đánh dấu đã đọc
                      </button>
                    )}
                    <button
                      onClick={() => deleteNotification(notif.id)}
                      className="flex items-center gap-1 text-xs text-red-400 hover:text-red-500 font-medium"
                    >
                      <Trash2 size={14} />
                      Xóa
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}