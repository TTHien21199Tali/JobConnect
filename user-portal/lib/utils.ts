import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

// Kết hợp class Tailwind
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Format tiền VNĐ
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
  }).format(amount);
}

// Format ngày giờ
export function formatDate(date: string): string {
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date(date));
}

// Format trạng thái sang tiếng Việt
export function formatStatus(status: string): string {
  const statusMap: Record<string, string> = {
    pending: 'Chờ duyệt',
    approved: 'Đã duyệt',
    rejected: 'Từ chối',
    open: 'Đang mở',
    closed: 'Đã đóng',
    sent: 'Đã gửi',
    accepted: 'Chấp nhận',
  };
  return statusMap[status] || status;
}

// Màu badge theo trạng thái
export function getStatusColor(status: string): string {
  const colorMap: Record<string, string> = {
    pending:  'bg-yellow-100 text-yellow-800',
    approved: 'bg-green-100  text-green-800',
    rejected: 'bg-red-100    text-red-800',
    open:     'bg-blue-100   text-blue-800',
    closed:   'bg-gray-100   text-gray-800',
    sent:     'bg-blue-100   text-blue-800',
    accepted: 'bg-green-100  text-green-800',
  };
  return colorMap[status] || 'bg-gray-100 text-gray-800';
}

// Tìm kiếm gần đúng
export function removeAccents(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}