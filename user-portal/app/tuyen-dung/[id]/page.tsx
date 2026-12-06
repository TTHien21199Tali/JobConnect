'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Badge from '@/components/ui/Badge';
import { formatCurrency, formatDate } from '@/lib/utils';
import api from '@/lib/api';
import { ArrowLeft } from 'lucide-react';

interface JobDetail {
  id: string;
  jobTitle: string;
  salaryMin?: number;
  salaryMax?: number;
  quantity?: number;
  description?: string;
  requirements?: string;
  workLocation?: string;
  experienceLevelId?: number;
  experienceLevel?: { label: string };
  provinceId?: number;
  province?: { name: string };
  districtId?: number;
  district?: { name: string };
  status: string;
  createdAt: string;
  employer?: {
    companyName?: string;
    contactPhone?: string;
    address?: string;
    logoUrl?: string;
  };
}

interface JobStats {
  total: number;
  sent: number;
  reviewing: number;
  interviewing: number;
  hired: number;
  rejected: number;
  ended: number;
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
    id: string;
    fullName: string;
    phone?: string;
    email?: string;
    avatarUrl?: string;
    desired_positions?: string[];
    experienceLevel?: { label: string };
  };
}

export default function JobDetailPage() {
  const { id } = useParams();
  const router = useRouter();

  const [job, setJob] = useState<JobDetail | null>(null);
  const [stats, setStats] = useState<JobStats | null>(null);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [provinces, setProvinces] = useState<any[]>([]);
  const [districts, setDistricts] = useState<any[]>([]);
  const [experienceLevels, setExperienceLevels] = useState<any[]>([]);

  const [form, setForm] = useState({
    jobTitle: '',
    salaryMin: '',
    salaryMax: '',
    quantity: '1',
    description: '',
    requirements: '',
    workLocation: '',
    experienceLevelId: '',
    provinceId: '',
    districtId: '',
  });

  useEffect(() => {
    fetchJob();
    fetchReferenceData();
    fetchStats();
    fetchSubmissions();
  }, []);

  const fetchReferenceData = async () => {
    try {
      const [expRes, provRes] = await Promise.all([
        api.get('/reference/experience-levels'),
        api.get('/reference/provinces'),
      ]);
      setExperienceLevels(expRes.data);
      setProvinces(provRes.data);
    } catch {}
  };

  const fetchDistricts = async (provinceId: string) => {
    if (!provinceId) { setDistricts([]); return; }
    try {
      const res = await api.get(`/reference/districts/${provinceId}`);
      setDistricts(res.data);
    } catch {}
  };

  const fetchJob = async () => {
    try {
      const r = await api.get(`/job-requests/${id}`);
      setJob(r.data);
      const data = r.data;
      setForm({
        jobTitle: data.jobTitle || '',
        salaryMin: data.salaryMin?.toString() || '',
        salaryMax: data.salaryMax?.toString() || '',
        quantity: data.quantity?.toString() || '1',
        description: data.description || '',
        requirements: data.requirements || '',
        workLocation: data.workLocation || '',
        experienceLevelId: data.experienceLevelId?.toString() || '',
        provinceId: data.provinceId?.toString() || '',
        districtId: data.districtId?.toString() || '',
      });
      if (data.provinceId) fetchDistricts(data.provinceId.toString());
    } catch {
      router.push('/tuyen-dung');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const r = await api.get(`/submissions/stats/${id}`);
      setStats(r.data);
    } catch {}
  };

  const fetchSubmissions = async () => {
    try {
      const r = await api.get(`/submissions/my-workers?jobRequestId=${id}`);
      setSubmissions(r.data);
    } catch {}
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(''); setSuccess('');
    try {
      setIsSaving(true);
      await api.put(`/job-requests/${id}`, {
        jobTitle: form.jobTitle,
        salaryMin: form.salaryMin ? Number(form.salaryMin) : undefined,
        salaryMax: form.salaryMax ? Number(form.salaryMax) : undefined,
        quantity: form.quantity ? Number(form.quantity) : 1,
        description: form.description || undefined,
        requirements: form.requirements || undefined,
        workLocation: form.workLocation || undefined,
        experienceLevelId: form.experienceLevelId ? Number(form.experienceLevelId) : undefined,
        provinceId: form.provinceId ? Number(form.provinceId) : undefined,
        districtId: form.districtId ? Number(form.districtId) : undefined,
      });
      setSuccess('Cập nhật thành công!');
      setIsEditing(false);
      fetchJob();
    } catch (err: any) {
      const msg = err.response?.data?.message;
      setError(Array.isArray(msg) ? msg[0] : msg || 'Có lỗi xảy ra');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm('Bạn có chắc muốn xóa tin tuyển dụng này không?')) return;
    setError(''); setSuccess('');
    try {
      await api.delete(`/job-requests/${id}`);
      router.push('/tuyen-dung');
    } catch {
      setError('Xóa thất bại, vui lòng thử lại');
    }
  };

  const handleUpdateSubmission = async (submissionId: string, status: string, extra?: any) => {
    setError(''); setSuccess('');
    try {
      await api.patch(`/submissions/${submissionId}/status`, { status, ...extra });
      setSuccess('Cập nhật trạng thái thành công!');
      fetchSubmissions();
      fetchStats();
    } catch (err: any) {
      const msg = err.response?.data?.message;
      setError(Array.isArray(msg) ? msg[0] : msg || 'Có lỗi xảy ra');
    }
  };

  const inputClass = "w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 text-sm";
  const labelClass = "text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-1";
  const selectClass = "w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 text-sm";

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

      {/* Sticky topbar */}
      <div className="sticky top-16 z-40 bg-gray-50 pt-4 pb-3 flex items-center gap-3">
        <button onClick={() => router.push('/tuyen-dung')}
          className="flex items-center gap-1.5 text-gray-500 hover:text-gray-700 text-sm font-medium">
          <ArrowLeft size={16} /> Quay lại
        </button>
        <div className="flex-1">
          {success && <p className="text-green-700 text-sm">✅ {success}</p>}
          {error && <p className="text-red-600 text-sm">⚠️ {error}</p>}
        </div>
        {!isEditing && (
          <div className="flex items-center gap-2 shrink-0">
            <button onClick={handleDelete}
              className="flex items-center gap-1.5 px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-100 transition-colors">
              🗑️ Xóa
            </button>
            <button onClick={() => setIsEditing(true)}
              className="flex items-center gap-1.5 px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-100 transition-colors">
              ✏️ Chỉnh sửa
            </button>
          </div>
        )}
      </div>

      {/* Header: thông tin công ty — sticky */}
      <div className="sticky top-28 z-30 bg-white rounded-t-2xl shadow-sm border border-gray-200 border-b-0 overflow-hidden">
        <div className="flex gap-0">
          <div className="w-44 shrink-0 bg-gray-50 flex flex-col items-center justify-center p-6 border-r border-gray-100">
            {job?.employer?.logoUrl ? (
              <img src={job.employer.logoUrl} alt="Logo"
                className="w-20 h-20 rounded-2xl object-cover shadow border-4 border-white" />
            ) : (
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white text-3xl font-bold shadow">
                {job?.employer?.companyName?.[0]?.toUpperCase() || '?'}
              </div>
            )}
            <Badge status={job?.status || ''} className="mt-3" />
          </div>
          <div className="flex-1 p-6 flex flex-col justify-center">
            <h1 className="text-xl font-extrabold text-gray-900 uppercase tracking-tight">
              {job?.employer?.companyName || '—'}
            </h1>
            <p className="text-blue-600 font-semibold text-sm mt-1">{job?.jobTitle}</p>
            <div className="mt-3 flex flex-col gap-1.5">
              {job?.employer?.contactPhone && (
                <InfoLine label="Số điện thoại" value={job.employer.contactPhone} />
              )}
              {job?.employer?.address && (
                <InfoLine label="Địa chỉ" value={job.employer.address} />
              )}
              <InfoLine label="Ngày đăng" value={formatDate(job?.createdAt || '')} />
            </div>
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="bg-white rounded-b-2xl shadow-sm border border-gray-200 border-t-0 overflow-hidden">
        {isEditing ? (
          <form onSubmit={handleSave}>
            <div className="p-6 flex flex-col gap-5">
              <FormSection title="THÔNG TIN TUYỂN DỤNG">
                <div className="flex flex-col gap-3">
                  <div>
                    <label className={labelClass}>Vị trí tuyển dụng *</label>
                    <input className={inputClass} value={form.jobTitle}
                      onChange={e => setForm({ ...form, jobTitle: e.target.value })} required />
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className={labelClass}>Lương tối thiểu (VNĐ)</label>
                      <input className={inputClass} type="number" value={form.salaryMin}
                        onChange={e => setForm({ ...form, salaryMin: e.target.value })} />
                    </div>
                    <div>
                      <label className={labelClass}>Lương tối đa (VNĐ)</label>
                      <input className={inputClass} type="number" value={form.salaryMax}
                        onChange={e => setForm({ ...form, salaryMax: e.target.value })} />
                    </div>
                    <div>
                      <label className={labelClass}>Số lượng tuyển</label>
                      <input className={inputClass} type="number" min="1" value={form.quantity}
                        onChange={e => setForm({ ...form, quantity: e.target.value })} />
                    </div>
                  </div>
                </div>
              </FormSection>

              <FormSection title="NỘI DUNG">
                <div className="flex flex-col gap-3">
                  <div>
                    <label className={labelClass}>Mô tả công việc</label>
                    <textarea className={`${inputClass} resize-none`} rows={4}
                      value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
                  </div>
                  <div>
                    <label className={labelClass}>Yêu cầu công việc</label>
                    <textarea className={`${inputClass} resize-none`} rows={4}
                      value={form.requirements} onChange={e => setForm({ ...form, requirements: e.target.value })} />
                  </div>
                </div>
              </FormSection>

              <FormSection title="ĐỊA ĐIỂM & KINH NGHIỆM">
                <div className="flex flex-col gap-3">
                  <div>
                    <label className={labelClass}>Địa chỉ làm việc</label>
                    <input className={inputClass} value={form.workLocation}
                      onChange={e => setForm({ ...form, workLocation: e.target.value })} />
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className={labelClass}>Kinh nghiệm</label>
                      <select className={selectClass} value={form.experienceLevelId}
                        onChange={e => setForm({ ...form, experienceLevelId: e.target.value })}>
                        <option value="">-- Chọn --</option>
                        {experienceLevels.map(exp => <option key={exp.id} value={exp.id}>{exp.label}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className={labelClass}>Tỉnh/Thành phố</label>
                      <select className={selectClass} value={form.provinceId}
                        onChange={e => { setForm({ ...form, provinceId: e.target.value, districtId: '' }); fetchDistricts(e.target.value); }}>
                        <option value="">-- Chọn --</option>
                        {provinces.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className={labelClass}>Quận/Huyện</label>
                      <select className={selectClass} value={form.districtId}
                        onChange={e => setForm({ ...form, districtId: e.target.value })}
                        disabled={!form.provinceId}>
                        <option value="">-- Chọn --</option>
                        {districts.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                      </select>
                    </div>
                  </div>
                </div>
              </FormSection>
            </div>
            <div className="px-6 pb-6 flex gap-3">
              <button type="submit" disabled={isSaving}
                className="flex-1 py-2.5 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 disabled:opacity-60 transition-colors text-sm">
                {isSaving ? 'Đang lưu...' : 'Lưu thay đổi'}
              </button>
              <button type="button" onClick={() => setIsEditing(false)}
                className="px-5 py-2.5 border border-gray-300 text-gray-600 font-medium rounded-lg hover:bg-gray-50 transition-colors text-sm">
                Hủy
              </button>
            </div>
          </form>
        ) : (
          <div className="p-6 flex flex-col gap-6">

            {/* Thống kê */}
            {stats && (
              <ViewSection title="THỐNG KÊ TUYỂN DỤNG">
                <div className="grid grid-cols-4 gap-3">
                  <StatBox label="Cần tuyển" value={job?.quantity || 0} color="blue" />
                  <StatBox label="Đã tuyển" value={stats.hired} color="green" />
                  <StatBox label="Đang PV" value={stats.interviewing} color="yellow" />
                  <StatBox label="Còn lại" value={Math.max(0, (job?.quantity || 0) - stats.hired)} color="gray" />
                </div>
              </ViewSection>
            )}

            {/* Thông tin tuyển dụng */}
            <ViewSection title="THÔNG TIN TUYỂN DỤNG">
              <InfoRow label="Vị trí" value={job?.jobTitle || '—'} />
              <InfoRow label="Số lượng" value={job?.quantity ? `${job.quantity} người` : '—'} />
              <InfoRow
                label="Mức lương"
                value={
                  job?.salaryMin && job?.salaryMax
                    ? `${formatCurrency(job.salaryMin)} — ${formatCurrency(job.salaryMax)}`
                    : job?.salaryMin ? `Từ ${formatCurrency(job.salaryMin)}`
                    : job?.salaryMax ? `Đến ${formatCurrency(job.salaryMax)}`
                    : 'Thỏa thuận'
                }
                highlight
              />
              {job?.experienceLevel && <InfoRow label="Kinh nghiệm" value={job.experienceLevel.label} />}
            </ViewSection>

            {(job?.description || job?.requirements) && (
              <ViewSection title="NỘI DUNG">
                {job?.description && <InfoRow label="Mô tả" value={job.description} />}
                {job?.requirements && <InfoRow label="Yêu cầu" value={job.requirements} />}
              </ViewSection>
            )}

            {(job?.workLocation || job?.province) && (
              <ViewSection title="ĐỊA ĐIỂM">
                {job?.workLocation && <InfoRow label="Địa chỉ làm việc" value={job.workLocation} />}
                {job?.province && <InfoRow label="Tỉnh/Thành phố" value={job.province.name} />}
                {job?.district && <InfoRow label="Quận/Huyện" value={job.district.name} />}
              </ViewSection>
            )}

            {/* Danh sách ứng viên */}
            {submissions.length > 0 && (
              <ViewSection title="DANH SÁCH ỨNG VIÊN">
                <div className="flex flex-col gap-3 mt-1">
                  {submissions.map(sub => (
                    <div key={sub.id} className="border border-gray-200 rounded-xl p-4">
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <div className="flex items-center gap-3">
                          {sub.worker?.avatarUrl ? (
                            <img src={sub.worker.avatarUrl} alt=""
                              className="w-10 h-10 rounded-full object-cover" />
                          ) : (
                            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white text-sm font-bold">
                              {sub.worker?.fullName?.[0]?.toUpperCase() || '?'}
                            </div>
                          )}
                          <div>
                            <p className="text-sm font-semibold text-gray-800">{sub.worker?.fullName}</p>
                            {sub.worker?.phone && <p className="text-xs text-gray-400">{sub.worker.phone}</p>}
                            {sub.worker?.experienceLevel && (
                              <p className="text-xs text-gray-400">{sub.worker.experienceLevel.label}</p>
                            )}
                          </div>
                        </div>
                        <span className={`text-xs font-semibold px-2 py-1 rounded-full ${statusLabel[sub.status]?.color || 'bg-gray-100 text-gray-600'}`}>
                          {statusLabel[sub.status]?.label || sub.status}
                        </span>
                      </div>

                      {/* Thông tin phỏng vấn nếu có */}
                      {sub.status === 'interviewing' && sub.interviewDate && (
                        <div className="bg-blue-50 rounded-lg px-3 py-2 mb-3 text-xs text-blue-700">
                          📅 Phỏng vấn: {new Date(sub.interviewDate).toLocaleString('vi-VN')}
                          {sub.interviewLocation && ` — ${sub.interviewLocation}`}
                        </div>
                      )}

                      {/* Lý do từ chối nếu có */}
                      {sub.status === 'rejected' && sub.rejectionReason && (
                        <div className="bg-red-50 rounded-lg px-3 py-2 mb-3 text-xs text-red-600">
                          ❌ Lý do: {sub.rejectionReason}
                        </div>
                      )}

                      {/* Các nút hành động theo trạng thái */}
                      <SubmissionActions
                        submission={sub}
                        onUpdate={handleUpdateSubmission}
                      />
                    </div>
                  ))}
                </div>
              </ViewSection>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/* ── Submission Actions ── */
function SubmissionActions({ submission, onUpdate }: {
  submission: Submission;
  onUpdate: (id: string, status: string, extra?: any) => void;
}) {
  const [showInterviewForm, setShowInterviewForm] = useState(false);
  const [showRejectForm, setShowRejectForm] = useState(false);
  const [interviewDate, setInterviewDate] = useState('');
  const [interviewLocation, setInterviewLocation] = useState('');
  const [interviewNote, setInterviewNote] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');

  const inputClass = "w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-blue-500";

  if (submission.status === 'hired' || submission.status === 'ended') return null;

  return (
    <div className="flex flex-col gap-2">
      {/* Nút hành động */}
      <div className="flex flex-wrap gap-2">
        {submission.status === 'sent' && (
          <button onClick={() => onUpdate(submission.id, 'reviewing')}
            className="px-3 py-1.5 bg-yellow-50 text-yellow-700 border border-yellow-200 rounded-lg text-xs font-medium hover:bg-yellow-100 transition-colors">
            👀 Đang xem xét
          </button>
        )}
        {(submission.status === 'sent' || submission.status === 'reviewing') && (
          <button onClick={() => { setShowInterviewForm(true); setShowRejectForm(false); }}
            className="px-3 py-1.5 bg-blue-50 text-blue-700 border border-blue-200 rounded-lg text-xs font-medium hover:bg-blue-100 transition-colors">
            📅 Mời phỏng vấn
          </button>
        )}
        {submission.status === 'interviewing' && (
          <button onClick={() => onUpdate(submission.id, 'hired')}
            className="px-3 py-1.5 bg-green-50 text-green-700 border border-green-200 rounded-lg text-xs font-medium hover:bg-green-100 transition-colors">
            ✅ Nhận vào làm
          </button>
        )}
        {submission.status !== 'rejected' && (
          <button onClick={() => { setShowRejectForm(true); setShowInterviewForm(false); }}
            className="px-3 py-1.5 bg-red-50 text-red-600 border border-red-200 rounded-lg text-xs font-medium hover:bg-red-100 transition-colors">
            ❌ Từ chối
          </button>
        )}
      </div>

      {/* Form đặt lịch phỏng vấn */}
      {showInterviewForm && (
        <div className="bg-blue-50 rounded-xl p-3 flex flex-col gap-2 mt-1">
          <p className="text-xs font-semibold text-blue-700">Đặt lịch phỏng vấn</p>
          <input type="datetime-local" className={inputClass}
            value={interviewDate} onChange={e => setInterviewDate(e.target.value)} />
          <input type="text" placeholder="Địa điểm phỏng vấn" className={inputClass}
            value={interviewLocation} onChange={e => setInterviewLocation(e.target.value)} />
          <textarea placeholder="Ghi chú (nếu có)" className={`${inputClass} resize-none`} rows={2}
            value={interviewNote} onChange={e => setInterviewNote(e.target.value)} />
          <div className="flex gap-2">
            <button
              onClick={() => {
                if (!interviewDate) return;
                onUpdate(submission.id, 'interviewing', {
                  interviewDate,
                  interviewLocation: interviewLocation || undefined,
                  interviewNote: interviewNote || undefined,
                });
                setShowInterviewForm(false);
              }}
              className="flex-1 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-semibold hover:bg-blue-700">
              Xác nhận
            </button>
            <button onClick={() => setShowInterviewForm(false)}
              className="px-3 py-1.5 border border-gray-300 text-gray-600 rounded-lg text-xs hover:bg-gray-50">
              Hủy
            </button>
          </div>
        </div>
      )}

      {/* Form từ chối */}
      {showRejectForm && (
        <div className="bg-red-50 rounded-xl p-3 flex flex-col gap-2 mt-1">
          <p className="text-xs font-semibold text-red-600">Lý do từ chối</p>
          <textarea placeholder="Nhập lý do từ chối..." className={`${inputClass} resize-none`} rows={2}
            value={rejectionReason} onChange={e => setRejectionReason(e.target.value)} />
          <div className="flex gap-2">
            <button
              onClick={() => {
                onUpdate(submission.id, 'rejected', { rejectionReason: rejectionReason || undefined });
                setShowRejectForm(false);
              }}
              className="flex-1 py-1.5 bg-red-600 text-white rounded-lg text-xs font-semibold hover:bg-red-700">
              Xác nhận từ chối
            </button>
            <button onClick={() => setShowRejectForm(false)}
              className="px-3 py-1.5 border border-gray-300 text-gray-600 rounded-lg text-xs hover:bg-gray-50">
              Hủy
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Helper components ── */

function StatBox({ label, value, color }: { label: string; value: number; color: string }) {
  const colorMap: Record<string, string> = {
    blue: 'bg-blue-50 text-blue-700',
    green: 'bg-green-50 text-green-700',
    yellow: 'bg-yellow-50 text-yellow-700',
    gray: 'bg-gray-50 text-gray-600',
  };
  return (
    <div className={`rounded-xl p-3 text-center ${colorMap[color]}`}>
      <p className="text-2xl font-bold">{value}</p>
      <p className="text-xs mt-0.5">{label}</p>
    </div>
  );
}

function InfoLine({ label, value }: { label: string; value: string }) {
  return (
    <p className="text-sm text-gray-700">
      <span className="text-gray-400">{label}: </span>
      {value}
    </p>
  );
}

function FormSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="text-xs font-bold text-gray-700 uppercase tracking-widest mb-3 pb-1.5 border-b border-gray-200">
        {title}
      </h3>
      {children}
    </div>
  );
}

function ViewSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="text-xs font-bold text-gray-700 uppercase tracking-widest mb-3 pb-1.5 border-b border-gray-200">
        {title}
      </h3>
      <div className="flex flex-col gap-2 mt-2">
        {children}
      </div>
    </div>
  );
}

function InfoRow({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className="flex items-start gap-2">
      <span className="text-sm text-gray-400 min-w-[140px] shrink-0">{label}</span>
      <span className={`text-sm whitespace-pre-wrap ${highlight ? 'font-semibold text-blue-600' : 'text-gray-900'}`}>
        {value}
      </span>
    </div>
  );
}