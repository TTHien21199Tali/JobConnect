'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import Badge from '@/components/ui/Badge';
import { formatCurrency } from '@/lib/utils';
import api from '@/lib/api';
import { ArrowLeft } from 'lucide-react';

interface Worker {
  id: string; fullName: string; phone?: string; email?: string;
  dateOfBirth?: string; gender?: string; address?: string;
  avatarUrl?: string; cvUrl?: string; status: string;
  desired_positions?: string[];
  experienceLevel?: { label: string };
  experienceDescription?: string;
  desiredSalaryMin?: number; desiredSalaryMax?: number;
  desiredProvince?: { name: string }; desiredDistrict?: { name: string };
  desiredWorkZone?: { name: string }; desiredRadius?: number;
}

const statusLabel: Record<string, { label: string; color: string }> = {
  sent: { label: 'Chờ xem xét', color: 'bg-gray-100 text-gray-600' },
  reviewing: { label: 'Đang xem xét', color: 'bg-yellow-100 text-yellow-700' },
  interviewing: { label: 'Đang phỏng vấn', color: 'bg-blue-100 text-blue-700' },
  hired: { label: 'Đã nhận', color: 'bg-green-100 text-green-700' },
  rejected: { label: 'Từ chối', color: 'bg-red-100 text-red-600' },
  ended: { label: 'Kết thúc', color: 'bg-gray-100 text-gray-500' },
};

// Desktop: label value dạng "Label: Value" liền nhau
function InfoLine({ label, value }: { label: string; value: string }) {
  return (
    <p className="text-sm text-gray-700">
      <span className="text-gray-400">{label}: </span>{value}
    </p>
  );
}

// Desktop body & Mobile: label cột trái, value cột phải
function InfoRow({ label, value, highlight, mobile }: { label: string; value: string; highlight?: boolean; mobile?: boolean }) {
  return (
    <div className="flex items-start gap-2">
      <span className={`text-sm text-gray-400 shrink-0 ${mobile ? 'min-w-[90px]' : 'min-w-[140px]'}`}>{label}</span>
      <span className={`text-sm whitespace-pre-wrap ${highlight ? 'font-semibold text-blue-600' : 'text-gray-900'}`}>{value}</span>
    </div>
  );
}

// Mô tả dài — label trên, value dưới
function DescRow({ label, value, mobile }: { label: string; value: string; mobile?: boolean }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-sm text-gray-400">{label}</span>
      <span className="text-sm text-gray-900 whitespace-pre-wrap leading-relaxed">{value}</span>
    </div>
  );
}

// Section tiêu đề + border
function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="text-xs font-bold text-gray-700 uppercase tracking-widest mb-3 pb-1.5 border-b border-gray-200">{title}</h3>
      <div className="flex flex-col gap-2 mt-1">{children}</div>
    </div>
  );
}

export default function ViewWorkerPage() {
  const { id, workerId } = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const submissionId = searchParams.get('submissionId');
  const fromTester = searchParams.get('from') === 'tester';

  const [worker, setWorker] = useState<Worker | null>(null);
  const [submission, setSubmission] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showInterviewForm, setShowInterviewForm] = useState(false);
  const [showRejectForm, setShowRejectForm] = useState(false);
  const [interviewDate, setInterviewDate] = useState('');
  const [interviewLocation, setInterviewLocation] = useState('');
  const [interviewNote, setInterviewNote] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  useEffect(() => { fetchWorker(); }, []);

  const fetchWorker = async () => {
    try {
      if (submissionId) {
        const r = await api.get(`/submissions/${submissionId}`);
        setWorker(r.data.worker);
        setSubmission(r.data);
      } else {
        const r = await api.get(`/workers/${workerId}`);
        setWorker(r.data);
      }
    } catch { router.push(`/dashboard/tuyen-dung/${id}/chinh-sua`); }
    finally { setIsLoading(false); }
  };

  const refreshSubmission = async () => {
    if (!submissionId) return;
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
      setShowInterviewForm(false);
      setShowRejectForm(false);
      setInterviewDate(''); setInterviewLocation(''); setInterviewNote(''); setRejectionReason('');
      refreshSubmission();
    } catch (err: any) {
      const msg = err.response?.data?.message;
      setError(Array.isArray(msg) ? msg[0] : msg || 'Có lỗi xảy ra');
    }
  };

  const inputClass = "w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 text-sm";

  if (isLoading) return (
    <div className="flex justify-center items-center h-96">
      <div className="animate-spin rounded-full h-10 w-10 border-4 border-blue-600 border-t-transparent" />
    </div>
  );

  // Hàm render (không phải component) để input không bị mất focus khi gõ
  const renderActionBlock = () => (
    submission && !['hired', 'rejected', 'ended'].includes(submission.status) ? (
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
            <input type="datetime-local" className={inputClass} value={interviewDate} onChange={e => setInterviewDate(e.target.value)} />
            <input type="text" placeholder="Địa điểm" className={inputClass} value={interviewLocation} onChange={e => setInterviewLocation(e.target.value)} />
            <textarea placeholder="Ghi chú" className={`${inputClass} resize-none`} rows={2} value={interviewNote} onChange={e => setInterviewNote(e.target.value)} />
            <div className="flex gap-2">
              <button onClick={() => { if (!interviewDate) return; handleUpdateSubmission('interviewing', { interviewDate, interviewLocation: interviewLocation || undefined, interviewNote: interviewNote || undefined }); }}
                className="flex-1 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-semibold">Xác nhận</button>
              <button onClick={() => setShowInterviewForm(false)} className="px-3 py-1.5 border border-gray-300 text-gray-600 rounded-lg text-xs">Hủy</button>
            </div>
          </div>
        )}
        {showRejectForm && (
          <div className="bg-red-50 rounded-xl p-3 flex flex-col gap-2">
            <p className="text-xs font-semibold text-red-600">Lý do từ chối</p>
            <textarea placeholder="Nhập lý do..." className={`${inputClass} resize-none`} rows={2} value={rejectionReason} onChange={e => setRejectionReason(e.target.value)} />
            <div className="flex gap-2">
              <button onClick={() => handleUpdateSubmission('rejected', { rejectionReason: rejectionReason || undefined })}
                className="flex-1 py-1.5 bg-red-600 text-white rounded-lg text-xs font-semibold">Xác nhận</button>
              <button onClick={() => setShowRejectForm(false)} className="px-3 py-1.5 border border-gray-300 text-gray-600 rounded-lg text-xs">Hủy</button>
            </div>
          </div>
        )}
      </div>
    ) : null
  );

  // ─── MOBILE ───────────────────────────────────────────────────────────────────
  if (isMobile) {
    return (
      <div className="flex flex-col bg-gray-50 min-h-screen">
        <div className="bg-white border-b border-gray-100 px-4 py-3 flex items-center gap-3">
          <button onClick={() => fromTester ? router.push(`/dashboard/tuyen-dung/${id}`) : router.push(`/dashboard/tuyen-dung/${id}/chinh-sua`)}
            className="flex items-center gap-1 text-gray-500 text-sm font-medium">
            <ArrowLeft size={16} /> Quay lại
          </button>
          <div className="flex-1" />
          {submission && (
            <span className={`text-xs font-semibold px-3 py-1.5 rounded-full ${statusLabel[submission.status]?.color}`}>
              {statusLabel[submission.status]?.label}
            </span>
          )}
        </div>

        {success && <div className="mx-4 mt-3 px-3 py-2 bg-green-50 text-green-700 rounded-xl text-sm">✅ {success}</div>}
        {error && <div className="mx-4 mt-3 px-3 py-2 bg-red-50 text-red-600 rounded-xl text-sm">⚠️ {error}</div>}

        {/* Header */}
        <div className="mx-4 mt-4 bg-white rounded-t-2xl border border-gray-200 border-b-0 shadow-sm overflow-hidden">
          <div className="flex items-center gap-4 p-4 border-b border-gray-100">
            {worker?.avatarUrl ? (
              <img src={worker.avatarUrl} alt="" className="w-20 h-20 rounded-full object-cover border-4 border-white shadow shrink-0" />
            ) : (
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white text-3xl font-bold shadow border-4 border-white shrink-0">
                {worker?.fullName?.[0]?.toUpperCase() || '?'}
              </div>
            )}
            <div className="flex-1 min-w-0">
              <h1 className="text-base font-extrabold text-gray-900 uppercase leading-tight">{worker?.fullName}</h1>
              {worker?.desired_positions && worker.desired_positions.length > 0 && (
                <p className="text-blue-600 font-semibold text-sm mt-0.5">{worker.desired_positions.join(' • ')}</p>
              )}
              <div className="mt-1"><Badge status={worker?.status || ''} /></div>
            </div>
          </div>
          <div className="p-4">
            <Section title="THÔNG TIN CÁ NHÂN">
              {worker?.dateOfBirth && <InfoRow mobile label="Ngày sinh" value={new Date(worker.dateOfBirth).toLocaleDateString('vi-VN')} />}
              {worker?.gender && <InfoRow mobile label="Giới tính" value={worker.gender} />}
              {worker?.email && <InfoRow mobile label="Email" value={worker.email} />}
              {worker?.phone && <InfoRow mobile label="Số điện thoại" value={worker.phone} />}
              {worker?.address && <InfoRow mobile label="Địa chỉ" value={worker.address} />}
            </Section>
          </div>
        </div>

        {/* Body */}
        <div className="mx-4 bg-white rounded-b-2xl border border-gray-200 border-t-0 shadow-sm overflow-hidden mb-6">
          <div className="p-4 flex flex-col gap-5">
            {(worker?.experienceLevel || worker?.experienceDescription) && (
              <Section title="KINH NGHIỆM LÀM VIỆC">
                {worker?.experienceLevel && <InfoRow mobile label="Số năm" value={worker.experienceLevel.label} />}
                {worker?.experienceDescription && <DescRow mobile label="Mô tả" value={worker.experienceDescription} />}
              </Section>
            )}
            {worker?.desiredProvince && (
              <Section title="KHU VỰC MONG MUỐN">
                <InfoRow mobile label="Tỉnh/Thành phố" value={worker.desiredProvince.name} />
                {worker.desiredDistrict && <InfoRow mobile label="Quận/Huyện" value={worker.desiredDistrict.name} />}
                {worker.desiredWorkZone && <InfoRow mobile label="Khu công nghiệp" value={worker.desiredWorkZone.name} />}
                {worker.desiredRadius && <InfoRow mobile label="Bán kính" value={`${worker.desiredRadius} km`} />}
              </Section>
            )}
            {(worker?.desiredSalaryMin || worker?.desiredSalaryMax) && (
              <Section title="MỨC LƯƠNG MONG MUỐN">
                {worker?.desiredSalaryMin && <InfoRow mobile label="Lương tối thiểu" value={formatCurrency(worker.desiredSalaryMin)} highlight />}
                {worker?.desiredSalaryMax && <InfoRow mobile label="Lương tối đa" value={formatCurrency(worker.desiredSalaryMax)} highlight />}
              </Section>
            )}
            {worker?.cvUrl && (
              <Section title="HỒ SƠ CV">
                <a href={worker.cvUrl} target="_blank" rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-blue-600 hover:underline text-sm font-medium">
                  📎 Xem CV
                </a>
              </Section>
            )}
            {renderActionBlock()}
          </div>
        </div>
      </div>
    );
  }

  // ─── DESKTOP ──────────────────────────────────────────────────────────────────
  return (
    <div className="p-8 max-w-3xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => fromTester ? router.push(`/dashboard/tuyen-dung/${id}`) : router.push(`/dashboard/tuyen-dung/${id}/chinh-sua`)}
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

      {/* CV Header — avatar trái w-44, thông tin phải dạng InfoLine */}
      <div className="bg-white rounded-t-2xl shadow-sm border border-gray-200 border-b-0 overflow-hidden">
        <div className="flex">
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
            <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight uppercase">{worker?.fullName || '—'}</h1>
            {worker?.desired_positions && worker.desired_positions.length > 0 && (
              <p className="text-blue-600 font-semibold mt-1 text-sm">{worker.desired_positions.join(' • ')}</p>
            )}
            <div className="mt-3 flex flex-col gap-1.5">
              {worker?.dateOfBirth && <InfoLine label="Ngày sinh" value={new Date(worker.dateOfBirth).toLocaleDateString('vi-VN')} />}
              {worker?.gender && <InfoLine label="Giới tính" value={worker.gender} />}
              {worker?.email && <InfoLine label="Email" value={worker.email} />}
              {worker?.phone && <InfoLine label="Số điện thoại" value={worker.phone} />}
              {worker?.address && <InfoLine label="Địa chỉ" value={worker.address} />}
            </div>
          </div>
        </div>
      </div>

      {/* CV Body — dùng InfoRow với min-w-[140px] */}
      <div className="bg-white rounded-b-2xl shadow-sm border border-gray-200 border-t-0 overflow-hidden">
        <div className="p-6 flex flex-col gap-6">
          {(worker?.experienceLevel || worker?.experienceDescription) && (
            <Section title="KINH NGHIỆM LÀM VIỆC">
              {worker?.experienceLevel && <InfoRow label="Số năm kinh nghiệm" value={worker.experienceLevel.label} />}
              {worker?.experienceDescription && <DescRow label="Mô tả" value={worker.experienceDescription} />}
            </Section>
          )}
          {worker?.desiredProvince && (
            <Section title="KHU VỰC LÀM VIỆC MONG MUỐN">
              <InfoRow label="Tỉnh/Thành phố" value={worker.desiredProvince.name} />
              {worker.desiredDistrict && <InfoRow label="Quận/Huyện" value={worker.desiredDistrict.name} />}
              {worker.desiredWorkZone && <InfoRow label="Khu công nghiệp" value={worker.desiredWorkZone.name} />}
              {worker.desiredRadius && <InfoRow label="Bán kính" value={`${worker.desiredRadius} km`} />}
            </Section>
          )}
          {(worker?.desiredSalaryMin || worker?.desiredSalaryMax) && (
            <Section title="MỨC LƯƠNG MONG MUỐN">
              {worker?.desiredSalaryMin && <InfoRow label="Lương tối thiểu" value={formatCurrency(worker.desiredSalaryMin)} highlight />}
              {worker?.desiredSalaryMax && <InfoRow label="Lương tối đa" value={formatCurrency(worker.desiredSalaryMax)} highlight />}
            </Section>
          )}
          {worker?.cvUrl && (
            <Section title="HỒ SƠ CV">
              <a href={worker.cvUrl} target="_blank" rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-blue-600 hover:underline text-sm font-medium">
                📎 Xem CV
              </a>
            </Section>
          )}
          {renderActionBlock()}
        </div>
      </div>
    </div>
  );
}
