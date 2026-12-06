'use client';

interface BadgeProps {
  status: string;
  className?: string;
}

const statusMap: Record<string, { label: string; className: string }> = {
  // Worker/Employer status
  pending:          { label: 'Chờ duyệt',       className: 'bg-amber-100 text-amber-700 border border-amber-200' },
  approved:         { label: 'Đã duyệt',         className: 'bg-emerald-100 text-emerald-700 border border-emerald-200' },
  rejected:         { label: 'Từ chối',          className: 'bg-red-100 text-red-700 border border-red-200' },
  working:          { label: 'Đang làm việc',    className: 'bg-blue-100 text-blue-700 border border-blue-200' },
  // Job status
  open:             { label: 'Đang mở',          className: 'bg-blue-100 text-blue-700 border border-blue-200' },
  closed:           { label: 'Đã đóng',          className: 'bg-slate-100 text-slate-600 border border-slate-200' },
  // Submission status
  sent:             { label: 'Đã giới thiệu',    className: 'bg-purple-100 text-purple-700 border border-purple-200' },
  reviewing:        { label: 'Đang xem xét',     className: 'bg-blue-100 text-blue-700 border border-blue-200' },
  interviewing:     { label: 'Phỏng vấn',        className: 'bg-indigo-100 text-indigo-700 border border-indigo-200' },
  hired:            { label: 'Đã nhận',          className: 'bg-emerald-100 text-emerald-700 border border-emerald-200' },
  ended:            { label: 'Kết thúc',         className: 'bg-slate-100 text-slate-600 border border-slate-200' },
};

export default function Badge({ status, className = '' }: BadgeProps) {
  const config = statusMap[status] ?? { label: status, className: 'bg-slate-100 text-slate-600 border border-slate-200' };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${config.className} ${className}`}>
      {config.label}
    </span>
  );
}