'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Badge from '@/components/ui/Badge';
import { formatCurrency, formatDate } from '@/lib/utils';
import api from '@/lib/api';
import { Briefcase, Clock, Calendar, CheckCircle, XCircle } from 'lucide-react';

interface Submission {
  id: string;
  status: string;
  createdAt: string;
  rejectionReason?: string;
  interviewDate?: string;
  interviewLocation?: string;
  interviewNote?: string;
  hiredAt?: string;
  endedAt?: string;
  endedReason?: string;
  jobRequest?: {
    id: string;
    jobTitle: string;
    salaryMin?: number;
    salaryMax?: number;
    workLocation?: string;
    quantity?: number;
    employer?: {
      companyName?: string;
      contactPhone?: string;
      address?: string;
      logoUrl?: string;
    };
  };
}

const STATUS_LABEL: Record<string, { label: string; color: string; icon: string }> = {
  sent: { label: 'Chờ xem xét', color: 'bg-gray-100 text-gray-600', icon: '📨' },
  reviewing: { label: 'Đang xem xét', color: 'bg-yellow-100 text-yellow-700', icon: '👀' },
  interviewing: { label: 'Được mời phỏng vấn', color: 'bg-blue-100 text-blue-700', icon: '📅' },
  hired: { label: 'Được nhận vào làm', color: 'bg-green-100 text-green-700', icon: '🎉' },
  rejected: { label: 'Không phù hợp', color: 'bg-red-100 text-red-600', icon: '😔' },
  ended: { label: 'Kết thúc hợp đồng', color: 'bg-gray-100 text-gray-500', icon: '📋' },
};

const TABS = [
  { id: 'processing', label: 'Đang xử lý', statuses: ['sent', 'reviewing', 'interviewing'] },
  { id: 'hired', label: 'Đã nhận', statuses: ['hired'] },
  { id: 'done', label: 'Đã xử lý', statuses: ['rejected', 'ended'] },
];

export default function ViecLamCuaToiPage() {
  const router = useRouter();
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const searchParams = useSearchParams();
  const [activeTab, setActiveTab] = useState(
    () => searchParams.get('tab') ?? 'processing'
  );

  useEffect(() => {
    fetchSubmissions();
  }, []);

  const fetchSubmissions = async () => {
    try {
      const r = await api.get('/submissions/my-jobs');
      setSubmissions(r.data);
    } catch {
      setSubmissions([]);
    } finally {
      setIsLoading(false);
    }
  };

  const filteredSubmissions = submissions.filter(s => {
    const tab = TABS.find(t => t.id === activeTab);
    return tab?.statuses.includes(s.status);
  });

  const stats = {
    processing: submissions.filter(s => ['sent', 'reviewing', 'interviewing'].includes(s.status)).length,
    hired: submissions.filter(s => s.status === 'hired').length,
    done: submissions.filter(s => ['rejected', 'ended'].includes(s.status)).length,
  };

  if (isLoading) return (
    <div className="flex justify-center items-center min-h-screen">
      <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-600 border-t-transparent" />
    </div>
  );

  return (
    <div className="max-w-3xl mx-auto px-4 pb-8">

      {/* Sticky topbar */}
      <div className="sticky top-16 z-40 bg-gray-50 pt-4 pb-3">
        <h1 className="text-xl font-bold text-gray-800">Việc làm của tôi</h1>
        <p className="text-sm text-gray-500 mt-0.5">Theo dõi trạng thái hồ sơ được giới thiệu</p>
      </div>

      {/* Thống kê */}
      <div className="grid grid-cols-3 gap-3 mb-5">
        {[
          { label: 'Đang xử lý', value: stats.processing, icon: Clock, color: 'text-blue-600 bg-blue-50', tab: 'processing' },
          { label: 'Đã được nhận', value: stats.hired, icon: CheckCircle, color: 'text-green-600 bg-green-50', tab: 'hired' },
          { label: 'Đã xử lý', value: stats.done, icon: XCircle, color: 'text-gray-600 bg-gray-50', tab: 'done' },
        ].map(item => (
          <button key={item.tab} onClick={() => setActiveTab(item.tab)}
            className={`bg-white rounded-2xl border-2 p-4 text-left transition-all hover:shadow-sm
              ${activeTab === item.tab ? 'border-blue-500 shadow-md shadow-blue-100' : 'border-gray-200 hover:border-blue-200'}`}>
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center mb-2 ${item.color}`}>
              <item.icon size={18} />
            </div>
            <p className="text-2xl font-bold text-gray-800">{item.value}</p>
            <p className="text-xs text-gray-500 mt-0.5 leading-tight">{item.label}</p>
          </button>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-white border border-gray-200 rounded-xl p-1 mb-4">
        {TABS.map(tab => {
          const count = submissions.filter(s => tab.statuses.includes(s.status)).length;
          return (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)}
              className={`flex-1 py-2.5 rounded-lg text-sm font-medium transition-all flex items-center justify-center gap-1.5
                ${activeTab === tab.id ? 'bg-blue-600 text-white' : 'text-gray-600 hover:bg-gray-50'}`}>
              {tab.label}
              {count > 0 && (
                <span className={`text-xs px-1.5 py-0.5 rounded-full font-bold
                  ${activeTab === tab.id ? 'bg-white/20 text-white' : 'bg-blue-100 text-blue-600'}`}>
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Danh sách */}
      {filteredSubmissions.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-200 p-16 text-center">
          <p className="text-4xl mb-3">
            {activeTab === 'processing' ? '⏳' : activeTab === 'hired' ? '🎉' : '📋'}
          </p>
          <p className="text-gray-500 font-medium">
            {activeTab === 'processing' ? 'Chưa có hồ sơ đang xử lý'
              : activeTab === 'hired' ? 'Chưa có công việc nào'
              : 'Chưa có hồ sơ nào đã xử lý'}
          </p>
          {activeTab === 'processing' && (
            <p className="text-gray-400 text-sm mt-1">Admin sẽ giới thiệu bạn đến nhà tuyển dụng phù hợp</p>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {filteredSubmissions.map(sub => (
            <div key={sub.id} className="bg-white rounded-2xl border border-gray-200 shadow-sm p-4 sm:p-5">

              {/* Header card */}
              <div className="flex items-start gap-3 mb-3">
                {sub.jobRequest?.employer?.logoUrl ? (
                  <img src={sub.jobRequest.employer.logoUrl} alt=""
                    className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl object-cover shadow shrink-0" />
                ) : (
                  <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white text-xl font-bold shadow shrink-0">
                    {sub.jobRequest?.employer?.companyName?.[0]?.toUpperCase() || '?'}
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-bold text-gray-800">
                      {sub.jobRequest?.jobTitle || '—'}
                    </h3>
                  </div>
                  <p className="text-sm text-gray-500 mt-0.5">
                    {sub.jobRequest?.employer?.companyName || '—'}
                  </p>
                  {sub.jobRequest?.employer?.address && (
                    <p className="text-xs text-gray-400 mt-0.5">
                      📍 {sub.jobRequest.employer.address}
                    </p>
                  )}
                  {/* Badge status nằm dưới thông tin, không đè */}
                  <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full mt-2 ${STATUS_LABEL[sub.status]?.color}`}>
                    {STATUS_LABEL[sub.status]?.icon} {STATUS_LABEL[sub.status]?.label}
                  </span>
                </div>
              </div>

              {/* Mức lương */}
              {(sub.jobRequest?.salaryMin || sub.jobRequest?.salaryMax) && (
                <div className="flex items-center gap-1.5 text-blue-600 font-semibold text-sm mb-3 bg-blue-50 px-3 py-1.5 rounded-lg w-fit">
                  💰 {sub.jobRequest.salaryMin && sub.jobRequest.salaryMax
                    ? `${formatCurrency(sub.jobRequest.salaryMin)} — ${formatCurrency(sub.jobRequest.salaryMax)}`
                    : sub.jobRequest.salaryMin
                    ? `Từ ${formatCurrency(sub.jobRequest.salaryMin)}`
                    : `Đến ${formatCurrency(sub.jobRequest.salaryMax!)}`}
                </div>
              )}

              {/* Thông tin phỏng vấn */}
              {sub.status === 'interviewing' && sub.interviewDate && (
                <div className="bg-blue-50 rounded-xl p-4 mb-3">
                  <p className="text-xs font-bold text-blue-700 uppercase tracking-wide mb-2">📅 Lịch phỏng vấn</p>
                  <div className="flex flex-col gap-1.5">
                    <p className="text-sm text-blue-800 font-semibold">
                      {new Date(sub.interviewDate).toLocaleString('vi-VN', {
                        weekday: 'long', year: 'numeric', month: 'long',
                        day: 'numeric', hour: '2-digit', minute: '2-digit'
                      })}
                    </p>
                    {sub.interviewLocation && (
                      <p className="text-sm text-blue-700">📍 {sub.interviewLocation}</p>
                    )}
                    {sub.interviewNote && (
                      <p className="text-sm text-blue-600 italic">💬 {sub.interviewNote}</p>
                    )}
                  </div>
                </div>
              )}

              {/* Thông tin được nhận */}
              {sub.status === 'hired' && (
                <div className="bg-green-50 rounded-xl p-4 mb-3">
                  <p className="text-xs font-bold text-green-700 uppercase tracking-wide mb-1">🎉 Được nhận vào làm</p>
                  {sub.hiredAt && (
                    <p className="text-sm text-green-700">
                      Từ ngày: {new Date(sub.hiredAt).toLocaleDateString('vi-VN')}
                    </p>
                  )}
                  {sub.jobRequest?.employer?.contactPhone && (
                    <p className="text-sm text-green-700 mt-1">
                      📞 Liên hệ: {sub.jobRequest.employer.contactPhone}
                    </p>
                  )}
                </div>
              )}

              {/* Lý do từ chối */}
              {sub.status === 'rejected' && (
                <div className="bg-red-50 rounded-xl p-4 mb-3">
                  <p className="text-xs font-bold text-red-600 uppercase tracking-wide mb-1">😔 Không phù hợp lần này</p>
                  {sub.rejectionReason ? (
                    <p className="text-sm text-red-600">Lý do: {sub.rejectionReason}</p>
                  ) : (
                    <p className="text-sm text-red-500">Nhà tuyển dụng không để lại lý do cụ thể.</p>
                  )}
                </div>
              )}

              {/* Kết thúc hợp đồng */}
              {sub.status === 'ended' && (
                <div className="bg-gray-50 rounded-xl p-4 mb-3">
                  <p className="text-xs font-bold text-gray-600 uppercase tracking-wide mb-1">📋 Kết thúc hợp đồng</p>
                  {sub.endedAt && (
                    <p className="text-sm text-gray-600">
                      Ngày kết thúc: {new Date(sub.endedAt).toLocaleDateString('vi-VN')}
                    </p>
                  )}
                  {sub.endedReason && (
                    <p className="text-sm text-gray-500 mt-1">Lý do: {sub.endedReason}</p>
                  )}
                </div>
              )}

              {/* Footer */}
              <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                <p className="text-xs text-gray-400">
                  Được giới thiệu: {formatDate(sub.createdAt)}
                </p>
                {sub.jobRequest?.workLocation && (
                  <p className="text-xs text-gray-400 truncate max-w-[150px] sm:max-w-[200px]">
                    🏢 {sub.jobRequest.workLocation}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}