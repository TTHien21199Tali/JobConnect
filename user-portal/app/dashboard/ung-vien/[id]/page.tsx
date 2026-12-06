'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import Badge from '@/components/ui/Badge';
import { formatCurrency } from '@/lib/utils';
import api from '@/lib/api';
import { ArrowLeft } from 'lucide-react';

interface Worker {
  id: string;
  fullName: string;
  phone?: string;
  email?: string;
  dateOfBirth?: string;
  gender?: string;
  address?: string;
  avatarUrl?: string;
  cvUrl?: string;
  status: string;
  desired_positions?: string[];
  experienceLevel?: { label: string };
  experienceDescription?: string;
  desiredSalaryMin?: number;
  desiredSalaryMax?: number;
  desiredProvince?: { name: string };
  desiredDistrict?: { name: string };
  desiredWorkZone?: { name: string };
  desiredRadius?: number;
}

export default function ViewWorkerPage() {
  const { id } = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const submissionId = searchParams.get('submissionId');

  const [worker, setWorker] = useState<Worker | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Submission actions
  const [submission, setSubmission] = useState<any>(null);
  const [showInterviewForm, setShowInterviewForm] = useState(false);
  const [showRejectForm, setShowRejectForm] = useState(false);
  const [interviewDate, setInterviewDate] = useState('');
  const [interviewLocation, setInterviewLocation] = useState('');
  const [interviewNote, setInterviewNote] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');

  useEffect(() => {
    fetchWorker();
    if (submissionId) fetchSubmission();
  }, []);

  const fetchWorker = async () => {
    try {
      const r = await api.get(`/workers/${id}`);
      setWorker(r.data);
    } catch {
      router.push('/dashboard');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchSubmission = async () => {
    try {
      const r = await api.get(`/submissions/${submissionId}`);
      setSubmission(r.data);
    } catch {}
  };

  const handleUpdateSubmission = async (status: string, extra?: any) => {
    if (!submissionId) return;
    setError(''); setSuccess('');
    try {
      await api.patch(`/submissions/${submissionId}/status`, { status, ...extra });
      setSuccess('Cập nhật thành công!');
      fetchSubmission();
    } catch (err: any) {
      const msg = err.response?.data?.message;
      setError(Array.isArray(msg) ? msg[0] : msg || 'Có lỗi xảy ra');
    }
  };

  const inputClass = "w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 text-sm";

  const statusLabel: Record<string, { label: string; color: string }> = {
    sent: { label: 'Chờ xem xét', color: 'bg-gray-100 text-gray-600' },
    reviewing: { label: 'Đang xem xét', color: 'bg-yellow-100 text-yellow-700' },
    interviewing: { label: 'Đang phỏng vấn', color: 'bg-blue-100 text-blue-700' },
    hired: { label: 'Đã nhận', color: 'bg-green-100 text-green-700' },
    rejected: { label: 'Từ chối', color: 'bg-red-100 text-red-600' },
    ended: { label: 'Kết thúc', color: 'bg-gray-100 text-gray-500' },
  };

  if (isLoading) return (
    <div className="flex justify-center items-center min-h-screen">
      <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-600 border-t-transparent"></div>
    </div>
  );

  return (
    <div className="max-w-3xl mx-auto px-4 pb-8">

      {/* Topbar */}
      <div className="sticky top-16 z-40 bg-gray-50 pt-4 pb-3 flex items-center gap-3">
        <button onClick={() => router.push('/dashboard?tab=candidates')}
          className="flex items-center gap-1.5 text-gray-500 hover:text-gray-700 text-sm font-medium">
          <ArrowLeft size={16} /> Quay lại
        </button>
        <div className="flex-1">
          {success && <p className="text-green-700 text-sm">✅ {success}</p>}
          {error && <p className="text-red-600 text-sm">⚠️ {error}</p>}
        </div>
        {submission && (
          <span className={`text-xs font-semibold px-3 py-1.5 rounded-full ${statusLabel[submission.status]?.color}`}>
            {statusLabel[submission.status]?.label}
          </span>
        )}
      </div>

      {/* CV Header sticky */}
      <div className="sticky top-28 z-30 bg-white rounded-t-2xl shadow-sm border border-gray-200 border-b-0 overflow-hidden">
        <div className="flex gap-0">
          <div className="w-44 shrink-0 bg-gray-50 flex flex-col items-center justify-center p-6 border-r border-gray-100">
            {worker?.avatarUrl ? (
              <img src={worker.avatarUrl} alt=""
                className="w-28 h-28 rounded-full object-cover border-4 border-white shadow" />
            ) : (
              <div className="w-28 h-28 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white text-4xl font-bold shadow border-4 border-white">
                {worker?.fullName?.[0]?.toUpperCase() || '?'}
              </div>
            )}
            <Badge status={worker?.status || ''} className="mt-3" />
          </div>

          <div className="flex-1 p-6 flex flex-col justify-center">
            <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight uppercase">
              {worker?.fullName || '—'}
            </h1>
            {worker?.desired_positions && worker.desired_positions.length > 0 && (
              <p className="text-blue-600 font-semibold mt-1 text-sm">
                {worker.desired_positions.join(' • ')}
              </p>
            )}
            <div className="mt-3 flex flex-col gap-1.5">
              {worker?.dateOfBirth && (
                <InfoLine label="Ngày sinh" value={new Date(worker.dateOfBirth).toLocaleDateString('vi-VN')} />
              )}
              {worker?.gender && <InfoLine label="Giới tính" value={worker.gender} />}
              {worker?.email && <InfoLine label="Email" value={worker.email} />}
              {worker?.phone && <InfoLine label="Số điện thoại" value={worker.phone} />}
              {worker?.address && <InfoLine label="Địa chỉ" value={worker.address} />}
            </div>
          </div>
        </div>
      </div>

      {/* CV Body */}
      <div className="bg-white rounded-b-2xl shadow-sm border border-gray-200 border-t-0 overflow-hidden">
        <div className="p-6 flex flex-col gap-6">

          {/* Actions submission */}
          {submission && !['hired', 'rejected', 'ended'].includes(submission.status) && (
            <div className="bg-gray-50 rounded-xl p-4 flex flex-col gap-3">
              <p className="text-xs font-bold text-gray-700 uppercase tracking-wide">Thao tác tuyển dụng</p>
              <div className="flex flex-wrap gap-2">
                {submission.status === 'sent' && (
                  <button onClick={() => handleUpdateSubmission('reviewing')}
                    className="px-3 py-1.5 bg-yellow-50 text-yellow-700 border border-yellow-200 rounded-lg text-xs font-medium hover:bg-yellow-100">
                    👀 Đang xem xét
                  </button>
                )}
                {(submission.status === 'sent' || submission.status === 'reviewing') && (
                  <button onClick={() => { setShowInterviewForm(true); setShowRejectForm(false); }}
                    className="px-3 py-1.5 bg-blue-50 text-blue-700 border border-blue-200 rounded-lg text-xs font-medium hover:bg-blue-100">
                    📅 Mời phỏng vấn
                  </button>
                )}
                {submission.status === 'interviewing' && (
                  <button onClick={() => handleUpdateSubmission('hired')}
                    className="px-3 py-1.5 bg-green-50 text-green-700 border border-green-200 rounded-lg text-xs font-medium hover:bg-green-100">
                    ✅ Nhận vào làm
                  </button>
                )}
                <button onClick={() => { setShowRejectForm(true); setShowInterviewForm(false); }}
                  className="px-3 py-1.5 bg-red-50 text-red-600 border border-red-200 rounded-lg text-xs font-medium hover:bg-red-100">
                  ❌ Từ chối
                </button>
              </div>

              {showInterviewForm && (
                <div className="bg-blue-50 rounded-xl p-3 flex flex-col gap-2">
                  <p className="text-xs font-semibold text-blue-700">Đặt lịch phỏng vấn</p>
                  <input type="datetime-local" className={inputClass}
                    value={interviewDate} onChange={e => setInterviewDate(e.target.value)} />
                  <input type="text" placeholder="Địa điểm" className={inputClass}
                    value={interviewLocation} onChange={e => setInterviewLocation(e.target.value)} />
                  <textarea placeholder="Ghi chú" className={`${inputClass} resize-none`} rows={2}
                    value={interviewNote} onChange={e => setInterviewNote(e.target.value)} />
                  <div className="flex gap-2">
                    <button onClick={() => {
                      if (!interviewDate) return;
                      handleUpdateSubmission('interviewing', { interviewDate, interviewLocation: interviewLocation || undefined, interviewNote: interviewNote || undefined });
                      setShowInterviewForm(false);
                    }} className="flex-1 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-semibold">Xác nhận</button>
                    <button onClick={() => setShowInterviewForm(false)}
                      className="px-3 py-1.5 border border-gray-300 text-gray-600 rounded-lg text-xs">Hủy</button>
                  </div>
                </div>
              )}

              {showRejectForm && (
                <div className="bg-red-50 rounded-xl p-3 flex flex-col gap-2">
                  <p className="text-xs font-semibold text-red-600">Lý do từ chối</p>
                  <textarea placeholder="Nhập lý do..." className={`${inputClass} resize-none`} rows={2}
                    value={rejectionReason} onChange={e => setRejectionReason(e.target.value)} />
                  <div className="flex gap-2">
                    <button onClick={() => {
                      handleUpdateSubmission('rejected', { rejectionReason: rejectionReason || undefined });
                      setShowRejectForm(false);
                    }} className="flex-1 py-1.5 bg-red-600 text-white rounded-lg text-xs font-semibold">Xác nhận</button>
                    <button onClick={() => setShowRejectForm(false)}
                      className="px-3 py-1.5 border border-gray-300 text-gray-600 rounded-lg text-xs">Hủy</button>
                  </div>
                </div>
              )}
            </div>
          )}

          {(worker?.experienceLevel || worker?.experienceDescription) && (
            <ViewSection title="KINH NGHIỆM LÀM VIỆC">
              {worker.experienceLevel && <InfoRow label="Số năm kinh nghiệm" value={worker.experienceLevel.label} />}
              {worker.experienceDescription && <InfoRow label="Mô tả" value={worker.experienceDescription} />}
            </ViewSection>
          )}

          {worker?.desiredProvince && (
            <ViewSection title="KHU VỰC LÀM VIỆC MONG MUỐN">
              <InfoRow label="Tỉnh/Thành phố" value={worker.desiredProvince.name} />
              {worker.desiredDistrict && <InfoRow label="Quận/Huyện" value={worker.desiredDistrict.name} />}
              {worker.desiredWorkZone && <InfoRow label="Khu công nghiệp" value={worker.desiredWorkZone.name} />}
              {worker.desiredRadius && <InfoRow label="Bán kính" value={`${worker.desiredRadius} km`} />}
            </ViewSection>
          )}

          {(worker?.desiredSalaryMin || worker?.desiredSalaryMax) && (
            <ViewSection title="MỨC LƯƠNG MONG MUỐN">
              {worker.desiredSalaryMin && <InfoRow label="Tối thiểu" value={formatCurrency(worker.desiredSalaryMin)} highlight />}
              {worker.desiredSalaryMax && <InfoRow label="Tối đa" value={formatCurrency(worker.desiredSalaryMax)} highlight />}
            </ViewSection>
          )}

          {worker?.cvUrl && (
            <ViewSection title="HỒ SƠ CV">
              <a href={worker.cvUrl} target="_blank" rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-blue-600 hover:underline text-sm font-medium">
                📎 Xem CV
              </a>
            </ViewSection>
          )}
        </div>
      </div>
    </div>
  );
}

function InfoLine({ label, value }: { label: string; value: string }) {
  return (
    <p className="text-sm text-gray-700">
      <span className="text-gray-400">{label}: </span>{value}
    </p>
  );
}

function ViewSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="text-xs font-bold text-gray-700 uppercase tracking-widest mb-3 pb-1.5 border-b border-gray-200">{title}</h3>
      <div className="flex flex-col gap-2 mt-2">{children}</div>
    </div>
  );
}

function InfoRow({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className="flex items-start gap-2">
      <span className="text-sm text-gray-400 min-w-[140px] shrink-0">{label}</span>
      <span className={`text-sm whitespace-pre-wrap ${highlight ? 'font-semibold text-blue-600' : 'text-gray-900'}`}>{value}</span>
    </div>
  );
}