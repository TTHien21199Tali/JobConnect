'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Badge from '@/components/ui/Badge';
import { formatCurrency, formatDate } from '@/lib/utils';
import api from '@/lib/api';
import { ArrowLeft, ChevronDown, ChevronUp, Eye, Clock, Lock } from 'lucide-react';

interface JobDetail {
  id: string;
  jobTitle: string;
  salaryMin?: number;
  salaryMax?: number;
  quantity?: number;
  description?: string;
  requirements?: string;
  workLocation?: string;
  experienceLevel?: { label: string };
  province?: { name: string };
  district?: { name: string };
  status: string;
  createdAt: string;
  employer?: { companyName?: string; contactPhone?: string; address?: string; logoUrl?: string };
}

interface JobStats {
  total: number; sent: number; reviewing: number;
  interviewing: number; hired: number; rejected: number; ended: number;
}

interface Submission {
  id: string;
  status: string;
  createdAt: string;
  rejectionReason?: string;
  interviewDate?: string;
  interviewLocation?: string;
  interviewNote?: string;
  worker?: {
    id: string; fullName: string; phone?: string; email?: string;
    avatarUrl?: string; desired_positions?: string[];
    experienceLevel?: { label: string };
  };
}

const statusLabel: Record<string, { label: string; color: string }> = {
  sent: { label: 'Chờ xem xét', color: 'bg-gray-100 text-gray-600' },
  reviewing: { label: 'Đang xem xét', color: 'bg-yellow-100 text-yellow-700' },
  interviewing: { label: 'Đang phỏng vấn', color: 'bg-blue-100 text-blue-700' },
  hired: { label: 'Đã nhận', color: 'bg-green-100 text-green-700' },
  rejected: { label: 'Từ chối', color: 'bg-red-100 text-red-600' },
  ended: { label: 'Kết thúc', color: 'bg-gray-100 text-gray-500' },
};

const CANDIDATE_TABS = [
  { id: 'pending', label: 'Chờ xem xét', statuses: ['sent', 'reviewing'] },
  { id: 'interviewing', label: 'Đang phỏng vấn', statuses: ['interviewing'] },
  { id: 'done', label: 'Đã xử lý', statuses: ['hired', 'rejected', 'ended'] },
];

export default function DashboardJobDetailPage() {
  const { id } = useParams();
  const router = useRouter();

  const [job, setJob] = useState<JobDetail | null>(null);
  const [stats, setStats] = useState<JobStats | null>(null);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [candidateTab, setCandidateTab] = useState('pending');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isMobile, setIsMobile] = useState(false);
  const [showJobInfo, setShowJobInfo] = useState(false);

  const [actionId, setActionId] = useState<string | null>(null);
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

  useEffect(() => { fetchAll(); }, []);

  const fetchAll = async () => {
    try {
      const [jobRes, statsRes, subRes] = await Promise.all([
        api.get(`/job-requests/${id}`),
        api.get(`/submissions/stats/${id}`),
        api.get(`/submissions/my-workers?jobRequestId=${id}`),
      ]);
      setJob(jobRes.data);
      setStats(statsRes.data);
      setSubmissions(subRes.data);
    } catch {
      router.push('/dashboard/tuyen-dung');
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateSubmission = async (subId: string, status: string, extra?: any) => {
    setError(''); setSuccess('');
    try {
      await api.patch(`/submissions/${subId}/status`, { status, ...extra });
      setSuccess('Cập nhật thành công!');
      setActionId(null);
      setShowInterviewForm(false);
      setShowRejectForm(false);
      setInterviewDate(''); setInterviewLocation(''); setInterviewNote(''); setRejectionReason('');
      fetchAll();
    } catch (err: any) {
      const msg = err.response?.data?.message;
      setError(Array.isArray(msg) ? msg[0] : msg || 'Có lỗi xảy ra');
    }
  };

  const handleCloseJob = async () => {
    if (!confirm('Đóng tin tuyển dụng này?')) return;
    try {
      await api.patch(`/job-requests/${id}/close`);
      setSuccess('Đã đóng tin!');
      fetchAll();
    } catch { setError('Đóng tin thất bại'); }
  };

  const inputClass = "w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 text-sm";

  const filteredSubmissions = submissions.filter(s => {
    const tab = CANDIDATE_TABS.find(t => t.id === candidateTab);
    return tab?.statuses.includes(s.status);
  });

  if (isLoading) return (
    <div className="flex justify-center items-center h-96">
      <div className="animate-spin rounded-full h-10 w-10 border-4 border-blue-600 border-t-transparent" />
    </div>
  );

  // ─── CANDIDATE CARD (dùng chung mobile & desktop) ────────────────────────────
  const CandidateCard = ({ sub, compact = false }: { sub: Submission; compact?: boolean }) => (
    <div className={`bg-white rounded-2xl border border-gray-200 shadow-sm ${compact ? 'p-4' : 'p-5'}`}>
      <div className="flex items-start gap-3">
        <div className="shrink-0">
          {sub.worker?.avatarUrl ? (
            <img src={sub.worker.avatarUrl} alt=""
              className={`${compact ? 'w-12 h-12' : 'w-14 h-14'} rounded-full object-cover border-2 border-white shadow`} />
          ) : (
            <div className={`${compact ? 'w-12 h-12 text-lg' : 'w-14 h-14 text-xl'} rounded-full bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white font-bold shadow`}>
              {sub.worker?.fullName?.[0]?.toUpperCase() || '?'}
            </div>
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className={`${compact ? 'text-sm' : 'text-base'} font-bold text-gray-800 truncate`}>{sub.worker?.fullName}</h3>
              {sub.worker?.desired_positions && sub.worker.desired_positions.length > 0 && (
                <p className="text-xs text-blue-600 font-medium truncate">{sub.worker.desired_positions.join(' • ')}</p>
              )}
              {sub.worker?.experienceLevel && (
                <p className="text-xs text-gray-400 mt-0.5">{sub.worker.experienceLevel.label}</p>
              )}
            </div>
            <span className={`text-xs font-semibold px-2 py-1 rounded-full shrink-0 ${statusLabel[sub.status]?.color}`}>
              {statusLabel[sub.status]?.label}
            </span>
          </div>

          {sub.status === 'interviewing' && sub.interviewDate && (
            <div className="mt-2 bg-blue-50 rounded-lg px-3 py-2 text-xs text-blue-700">
              📅 {new Date(sub.interviewDate).toLocaleString('vi-VN')}
              {sub.interviewLocation && ` — ${sub.interviewLocation}`}
            </div>
          )}
          {sub.status === 'rejected' && sub.rejectionReason && (
            <div className="mt-2 bg-red-50 rounded-lg px-3 py-2 text-xs text-red-600">
              ❌ {sub.rejectionReason}
            </div>
          )}

          <div className="flex flex-wrap gap-2 mt-3">
            <button
              onClick={() => router.push(`/dashboard/tuyen-dung/${id}/ung-vien/${sub.worker?.id}?submissionId=${sub.id}&from=tester`)}
              className="px-3 py-1.5 bg-gray-50 text-gray-700 border border-gray-200 rounded-lg text-xs font-medium hover:bg-gray-100">
              👤 Xem hồ sơ
            </button>
            {sub.status === 'sent' && (
              <button onClick={() => handleUpdateSubmission(sub.id, 'reviewing')}
                className="px-3 py-1.5 bg-yellow-50 text-yellow-700 border border-yellow-200 rounded-lg text-xs font-medium hover:bg-yellow-100">
                👀 Xem xét
              </button>
            )}
            {(sub.status === 'sent' || sub.status === 'reviewing') && (
              <button onClick={() => { setActionId(sub.id); setShowInterviewForm(true); setShowRejectForm(false); }}
                className="px-3 py-1.5 bg-blue-50 text-blue-700 border border-blue-200 rounded-lg text-xs font-medium hover:bg-blue-100">
                📅 Mời Phỏng Vấn
              </button>
            )}
            {sub.status === 'interviewing' && (
              <button onClick={() => handleUpdateSubmission(sub.id, 'hired')}
                className="px-3 py-1.5 bg-green-50 text-green-700 border border-green-200 rounded-lg text-xs font-medium hover:bg-green-100">
                ✅ Nhận
              </button>
            )}
            {!['hired', 'rejected', 'ended'].includes(sub.status) && (
              <button onClick={() => { setActionId(sub.id); setShowRejectForm(true); setShowInterviewForm(false); }}
                className="px-3 py-1.5 bg-red-50 text-red-600 border border-red-200 rounded-lg text-xs font-medium hover:bg-red-100">
                ❌ Từ chối
              </button>
            )}
          </div>

          {actionId === sub.id && showInterviewForm && (
            <div className="mt-3 bg-blue-50 rounded-xl p-3 flex flex-col gap-2">
              <p className="text-xs font-semibold text-blue-700">Đặt lịch phỏng vấn</p>
              <input type="datetime-local" className={inputClass} value={interviewDate} onChange={e => setInterviewDate(e.target.value)} />
              <input type="text" placeholder="Địa điểm" className={inputClass} value={interviewLocation} onChange={e => setInterviewLocation(e.target.value)} />
              <textarea placeholder="Ghi chú" className={`${inputClass} resize-none`} rows={2} value={interviewNote} onChange={e => setInterviewNote(e.target.value)} />
              <div className="flex gap-2">
                <button onClick={() => { if (!interviewDate) return; handleUpdateSubmission(sub.id, 'interviewing', { interviewDate, interviewLocation: interviewLocation || undefined, interviewNote: interviewNote || undefined }); }}
                  className="flex-1 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-semibold">Xác nhận</button>
                <button onClick={() => { setShowInterviewForm(false); setActionId(null); }}
                  className="px-3 py-1.5 border border-gray-300 text-gray-600 rounded-lg text-xs">Hủy</button>
              </div>
            </div>
          )}
          {actionId === sub.id && showRejectForm && (
            <div className="mt-3 bg-red-50 rounded-xl p-3 flex flex-col gap-2">
              <p className="text-xs font-semibold text-red-600">Lý do từ chối</p>
              <textarea placeholder="Nhập lý do..." className={`${inputClass} resize-none`} rows={2} value={rejectionReason} onChange={e => setRejectionReason(e.target.value)} />
              <div className="flex gap-2">
                <button onClick={() => handleUpdateSubmission(sub.id, 'rejected', { rejectionReason: rejectionReason || undefined })}
                  className="flex-1 py-1.5 bg-red-600 text-white rounded-lg text-xs font-semibold">Xác nhận</button>
                <button onClick={() => { setShowRejectForm(false); setActionId(null); }}
                  className="px-3 py-1.5 border border-gray-300 text-gray-600 rounded-lg text-xs">Hủy</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  // ─── MOBILE LAYOUT ───────────────────────────────────────────────────────────
  if (isMobile) {
    return (
      <div className="flex flex-col bg-gray-50 min-h-screen">

        {/* Header */}
        <div className="bg-white border-b border-gray-100 px-4 py-3 flex items-center gap-3">
          <button onClick={() => router.push('/dashboard/tuyen-dung')}
            className="flex items-center gap-1 text-gray-500 text-sm font-medium">
            <ArrowLeft size={16} /> Quay lại
          </button>
          <div className="flex-1" />
          {(job?.status === 'open' || job?.status === 'pending') && (
            <button onClick={handleCloseJob}
              className="px-3 py-1.5 border border-gray-200 rounded-lg text-xs font-medium text-gray-600 flex items-center gap-1">
              <Lock size={13} /> Đóng tin
            </button>
          )}
          <button onClick={() => router.push(`/dashboard/tuyen-dung/${id}/chinh-sua`)}
            className="px-3 py-1.5 border border-gray-200 rounded-lg text-xs font-medium text-gray-600 flex items-center gap-1">
            <Eye size={13} /> Xem chi tiết
          </button>
        </div>

        {success && <div className="mx-4 mt-3 px-3 py-2 bg-green-50 text-green-700 rounded-xl text-sm">✅ {success}</div>}
        {error && <div className="mx-4 mt-3 px-3 py-2 bg-red-50 text-red-600 rounded-xl text-sm">⚠️ {error}</div>}

        {/* Job info card (collapsible) */}
        <div className="mx-4 mt-4 bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
          <button onClick={() => setShowJobInfo(!showJobInfo)}
            className="w-full flex items-center gap-3 p-4">
            {job?.employer?.logoUrl ? (
              <img src={job.employer.logoUrl} alt="" className="w-10 h-10 rounded-xl object-cover shadow shrink-0" />
            ) : (
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white font-bold shadow shrink-0">
                {job?.jobTitle?.[0]?.toUpperCase()}
              </div>
            )}
            <div className="flex-1 min-w-0 text-left">
              <p className="text-sm font-bold text-gray-800 truncate">{job?.jobTitle}</p>
              <div className="mt-0.5"><Badge status={job?.status || ''} /></div>
            </div>
            {showJobInfo ? <ChevronUp size={16} className="text-gray-400 shrink-0" /> : <ChevronDown size={16} className="text-gray-400 shrink-0" />}
          </button>

          {showJobInfo && (
            <div className="px-4 pb-4 border-t border-gray-100 pt-3 flex flex-col gap-2 text-sm">
              {(job?.salaryMin || job?.salaryMax) && (
                <MobileInfoRow label="Mức lương" value={
                  job.salaryMin && job.salaryMax
                    ? `${formatCurrency(job.salaryMin)} — ${formatCurrency(job.salaryMax)}`
                    : job.salaryMin ? `Từ ${formatCurrency(job.salaryMin)}` : `Đến ${formatCurrency(job.salaryMax!)}`
                } highlight />
              )}
              {job?.quantity && <MobileInfoRow label="Số lượng" value={`${job.quantity} người`} />}
              {job?.experienceLevel && <MobileInfoRow label="Kinh nghiệm" value={job.experienceLevel.label} />}
              {job?.workLocation && <MobileInfoRow label="Địa chỉ" value={job.workLocation} />}
              {job?.province && <MobileInfoRow label="Khu vực" value={[job.district?.name, job.province.name].filter(Boolean).join(', ')} />}
              <MobileInfoRow label="Ngày đăng" value={formatDate(job?.createdAt || '')} />
              {job?.description && (
                <div className="pt-2 border-t border-gray-100">
                  <p className="text-xs text-gray-400 mb-1">Mô tả</p>
                  <p className="text-sm text-gray-700 whitespace-pre-wrap">{job.description}</p>
                </div>
              )}
              {job?.requirements && (
                <div className="pt-2 border-t border-gray-100">
                  <p className="text-xs text-gray-400 mb-1">Yêu cầu</p>
                  <p className="text-sm text-gray-700 whitespace-pre-wrap">{job.requirements}</p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Stats */}
        {stats && (
          <div className="mx-4 mt-3 grid grid-cols-4 gap-2">
            {[
              { label: 'Cần tuyển', value: job?.quantity || 0, color: 'bg-blue-50 text-blue-700' },
              { label: 'Đã tuyển', value: stats.hired, color: 'bg-green-50 text-green-700' },
              { label: 'Đang phỏng vấn', value: stats.interviewing, color: 'bg-yellow-50 text-yellow-700' },
              { label: 'Còn lại', value: Math.max(0, (job?.quantity || 0) - stats.hired), color: 'bg-purple-50 text-purple-700' },
            ].map(s => (
              <div key={s.label} className={`rounded-xl p-2.5 text-center ${s.color}`}>
                <p className="text-xl font-bold">{s.value}</p>
                <p className="text-xs mt-0.5 leading-tight">{s.label}</p>
              </div>
            ))}
          </div>
        )}

        {/* Candidate tabs */}
        <div className="mx-4 mt-3 flex gap-1 bg-white border border-gray-200 rounded-xl p-1">
          {CANDIDATE_TABS.map(tab => {
            const count = submissions.filter(s => tab.statuses.includes(s.status)).length;
            return (
              <button key={tab.id} onClick={() => setCandidateTab(tab.id)}
                className={`flex-1 py-2 rounded-lg text-xs font-medium transition-all flex items-center justify-center gap-1
                  ${candidateTab === tab.id ? 'bg-blue-600 text-white' : 'text-gray-600 hover:bg-gray-50'}`}>
                {tab.label}
                {count > 0 && (
                  <span className={`text-xs px-1 py-0.5 rounded-full font-bold
                    ${candidateTab === tab.id ? 'bg-white/20 text-white' : 'bg-blue-100 text-blue-600'}`}>
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Candidate list */}
        <div className="mx-4 mt-3 mb-6 flex flex-col gap-3">
          {filteredSubmissions.length === 0 ? (
            <div className="bg-white rounded-2xl border border-gray-200 p-10 text-center">
              <p className="text-3xl mb-2">📭</p>
              <p className="text-gray-400 text-sm">Chưa có ứng viên nào</p>
            </div>
          ) : (
            filteredSubmissions.map(sub => <CandidateCard key={sub.id} sub={sub} compact />)
          )}
        </div>
      </div>
    );
  }

  // ─── DESKTOP LAYOUT ──────────────────────────────────────────────────────────
  return (
    <div className="p-8">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => router.push('/dashboard/tuyen-dung')}
          className="flex items-center gap-1.5 text-gray-500 hover:text-gray-700 text-sm font-medium">
          <ArrowLeft size={16} /> Quay lại
        </button>
        <div className="flex-1">
          {success && <p className="text-green-700 text-sm">✅ {success}</p>}
          {error && <p className="text-red-600 text-sm">⚠️ {error}</p>}
        </div>
        <div className="flex items-center gap-2">
          {(job?.status === 'open' || job?.status === 'pending') && (
            <button onClick={handleCloseJob}
              className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-100 transition-colors">
              <Lock size={15} /> Đóng tin
            </button>
          )}
          <button onClick={() => router.push(`/dashboard/tuyen-dung/${id}/chinh-sua`)}
            className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-100 transition-colors">
            <Eye size={15} /> Xem chi tiết
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-6 items-start">
        <div className="flex flex-col gap-4">
          {stats && (
            <div className="grid grid-cols-4 gap-3">
              {[
                { label: 'Cần tuyển', value: job?.quantity || 0, color: 'bg-blue-50 text-blue-700' },
                { label: 'Đã tuyển', value: stats.hired, color: 'bg-green-50 text-green-700' },
                { label: 'Đang phỏng vấn', value: stats.interviewing, color: 'bg-yellow-50 text-yellow-700' },
                { label: 'Còn lại', value: Math.max(0, (job?.quantity || 0) - stats.hired), color: 'bg-purple-50 text-purple-700' },
              ].map(s => (
                <div key={s.label} className={`rounded-2xl p-4 text-center ${s.color}`}>
                  <p className="text-3xl font-bold">{s.value}</p>
                  <p className="text-xs mt-1">{s.label}</p>
                </div>
              ))}
            </div>
          )}

          <div className="flex gap-1 bg-white border border-gray-200 rounded-xl p-1">
            {CANDIDATE_TABS.map(tab => {
              const count = submissions.filter(s => tab.statuses.includes(s.status)).length;
              return (
                <button key={tab.id} onClick={() => setCandidateTab(tab.id)}
                  className={`flex-1 py-2.5 rounded-lg text-sm font-medium transition-all flex items-center justify-center gap-1.5
                    ${candidateTab === tab.id ? 'bg-blue-600 text-white' : 'text-gray-600 hover:bg-gray-50'}`}>
                  {tab.label}
                  {count > 0 && (
                    <span className={`text-xs px-1.5 py-0.5 rounded-full font-bold
                      ${candidateTab === tab.id ? 'bg-white/20 text-white' : 'bg-blue-100 text-blue-600'}`}>
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {filteredSubmissions.length === 0 ? (
            <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center">
              <p className="text-3xl mb-2">📭</p>
              <p className="text-gray-400 text-sm">Chưa có ứng viên nào</p>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {filteredSubmissions.map(sub => <CandidateCard key={sub.id} sub={sub} />)}
            </div>
          )}
        </div>

        {/* Cột phải: Thông tin tin tuyển dụng */}
        <div className="sticky top-24">
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="p-5 border-b border-gray-100">
              <div className="flex items-start gap-3">
                {job?.employer?.logoUrl ? (
                  <img src={job.employer.logoUrl} alt="" className="w-12 h-12 rounded-xl object-cover shadow shrink-0" />
                ) : (
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white text-lg font-bold shadow shrink-0">
                    {job?.jobTitle?.[0]?.toUpperCase()}
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <h2 className="text-base font-bold text-gray-800 truncate">{job?.jobTitle}</h2>
                  <Badge status={job?.status || ''} />
                  <div className="flex items-center gap-1 text-gray-400 text-xs mt-1">
                    <Clock size={11} /><span>{formatDate(job?.createdAt || '')}</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="p-4 flex flex-col gap-2 text-sm divide-y divide-gray-100">
              <div className="pb-3 flex flex-col gap-2">
                {(job?.salaryMin || job?.salaryMax) && (
                  <InfoRow label="Mức lương" value={
                    job.salaryMin && job.salaryMax
                      ? `${formatCurrency(job.salaryMin)} — ${formatCurrency(job.salaryMax)}`
                      : job.salaryMin ? `Từ ${formatCurrency(job.salaryMin)}` : `Đến ${formatCurrency(job.salaryMax!)}`
                  } highlight />
                )}
                {job?.quantity && <InfoRow label="Số lượng" value={`${job.quantity} người`} />}
                {job?.experienceLevel && <InfoRow label="Kinh nghiệm" value={job.experienceLevel.label} />}
                {job?.workLocation && <InfoRow label="Địa chỉ" value={job.workLocation} />}
                {job?.province && <InfoRow label="Khu vực" value={[job.district?.name, job.province.name].filter(Boolean).join(', ')} />}
                
              </div>
              {job?.description && (
                <div className="pt-3">
                  <p className="text-xs text-gray-400 mb-1">Mô tả</p>
                  <p className="text-sm text-gray-700 whitespace-pre-wrap">{job.description}</p>
                </div>
              )}
              {job?.requirements && (
                <div className="pt-3">
                  <p className="text-xs text-gray-400 mb-1">Yêu cầu</p>
                  <p className="text-sm text-gray-700 whitespace-pre-wrap">{job.requirements}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function MobileInfoRow({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className="flex items-start gap-2">
      <span className="text-xs text-gray-400 min-w-[80px] shrink-0">{label}</span>
      <span className={`text-sm ${highlight ? 'font-semibold text-blue-600' : 'text-gray-800'}`}>{value}</span>
    </div>
  );
}

function InfoRow({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className="flex items-start gap-2">
      <span className="text-xs text-gray-400 min-w-[90px] shrink-0">{label}</span>
      <span className={`text-sm ${highlight ? 'font-semibold text-blue-600' : 'text-gray-800'}`}>{value}</span>
    </div>
  );
}