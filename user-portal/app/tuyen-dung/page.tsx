'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Badge from '@/components/ui/Badge';
import { formatCurrency, formatDate } from '@/lib/utils';
import api from '@/lib/api';
import { ChevronRight, Clock, Plus, X } from 'lucide-react';

interface JobRequest {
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

function JobQuickView({ job, stats, onClose, onClose2Detail, onCloseJob }: {
  job: JobRequest;
  stats: JobStats | null;
  onClose: () => void;
  onClose2Detail: () => void;
  onCloseJob: () => void;
}) {
  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden flex flex-col" style={{ maxHeight: 'calc(100vh - 160px)' }}>
      <div className="p-5 border-b border-gray-100 flex-shrink-0">
        <div className="flex items-start gap-3">
          {job.employer?.logoUrl ? (
            <img src={job.employer.logoUrl} alt="Logo"
              className="w-12 h-12 rounded-xl object-cover shadow shrink-0" />
          ) : (
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white text-xl font-bold shadow shrink-0">
              {job.employer?.companyName?.[0]?.toUpperCase() || '?'}
            </div>
          )}
          <div className="flex-1 min-w-0">
            {job.employer?.companyName && (
              <p className="text-xs text-gray-500 mb-0.5">{job.employer.companyName}</p>
            )}
            <h2 className="text-base font-bold text-gray-800 leading-snug">{job.jobTitle}</h2>
            <div className="mt-1 flex items-center gap-2">
              <Badge status={job.status} />
              <span className="text-xs text-gray-400">{formatDate(job.createdAt)}</span>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-gray-100 transition-colors shrink-0">
            <X size={16} />
          </button>
        </div>
      </div>

      <div className="overflow-y-auto flex-1 divide-y divide-gray-100">
        {stats && (
          <div className="p-4">
            <p className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-3">Thống kê tuyển dụng</p>
            <div className="grid grid-cols-2 gap-2">
              <StatBox label="Cần tuyển" value={job.quantity || 0} color="blue" />
              <StatBox label="Đã tuyển" value={stats.hired} color="green" />
              <StatBox label="Đang phỏng vấn" value={stats.interviewing} color="yellow" />
              <StatBox label="Còn lại" value={Math.max(0, (job.quantity || 0) - stats.hired)} color="gray" />
            </div>
          </div>
        )}

        <div className="p-4 flex flex-col gap-2">
          {(job.salaryMin || job.salaryMax) && (
            <InfoRow label="Mức lương" value={
              job.salaryMin && job.salaryMax
                ? `${formatCurrency(job.salaryMin)} — ${formatCurrency(job.salaryMax)}`
                : job.salaryMin ? `Từ ${formatCurrency(job.salaryMin)}` : `Đến ${formatCurrency(job.salaryMax!)}`
            } highlight />
          )}
          {job.quantity && <InfoRow label="Số lượng" value={`${job.quantity} người`} />}
          {job.experienceLevel && <InfoRow label="Kinh nghiệm" value={job.experienceLevel.label} />}
          {job.workLocation && <InfoRow label="Địa chỉ làm việc" value={job.workLocation} />}
          {job.province && <InfoRow label="Khu vực" value={[job.district?.name, job.province.name].filter(Boolean).join(', ')} />}
          {job.employer?.contactPhone && <InfoRow label="Liên hệ" value={job.employer.contactPhone} />}
        </div>

        {job.description && (
          <div className="p-4">
            <p className="text-xs text-gray-400 mb-1">Mô tả công việc</p>
            <p className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed">{job.description}</p>
          </div>
        )}

        {job.requirements && (
          <div className="p-4">
            <p className="text-xs text-gray-400 mb-1">Yêu cầu</p>
            <p className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed">{job.requirements}</p>
          </div>
        )}

        <div className="p-4 flex flex-col gap-2">
          <button onClick={onClose2Detail}
            className="w-full py-2.5 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 transition-colors text-sm">
            ✏️ Chỉnh sửa tin
          </button>
          {(job.status === 'open' || job.status === 'pending') && (
            <button onClick={onCloseJob}
              className="w-full py-2.5 border border-gray-300 text-gray-600 font-medium rounded-lg hover:bg-gray-50 transition-colors text-sm">
              🔒 Đóng tin tuyển dụng
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function StatBox({ label, value, color }: { label: string; value: number; color: string }) {
  const colorMap: Record<string, string> = {
    blue: 'bg-blue-50 text-blue-700',
    green: 'bg-green-50 text-green-700',
    yellow: 'bg-yellow-50 text-yellow-700',
    gray: 'bg-gray-50 text-gray-600',
  };
  return (
    <div className={`rounded-xl p-3 ${colorMap[color]}`}>
      <p className="text-2xl font-bold">{value}</p>
      <p className="text-xs mt-0.5">{label}</p>
    </div>
  );
}

function InfoRow({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className="flex items-start gap-2">
      <span className="text-xs text-gray-400 min-w-[110px] shrink-0">{label}</span>
      <span className={`text-sm ${highlight ? 'font-semibold text-blue-600' : 'text-gray-800'}`}>{value}</span>
    </div>
  );
}

// Quy nhãn kinh nghiệm thành [số năm tối thiểu, số năm tối đa] để sắp xếp
function getExpRank(label: string): [number, number] {
  const text = label.normalize('NFC').toLowerCase();
  if (text.includes('không yêu cầu'.normalize('NFC'))) return [-1, -1];

  const [min = 99, max = min] = (text.match(/\d+/g) || []).map(Number);
  if (text.includes('dưới'.normalize('NFC'))) return [0, min];
  if (text.includes('trên'.normalize('NFC'))) return [min + 0.5, 99];
  if (text.includes('trở lên'.normalize('NFC'))) return [min, 99];
  return [min, max];
}

export default function TuyenDungPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [jobs, setJobs] = useState<JobRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [selectedJob, setSelectedJob] = useState<JobRequest | null>(null);
  const [selectedStats, setSelectedStats] = useState<JobStats | null>(null);

  const [provinces, setProvinces] = useState<any[]>([]);
  const [districts, setDistricts] = useState<any[]>([]);
  const [experienceLevels, setExperienceLevels] = useState<any[]>([]);

  const emptyForm = {
    jobTitle: '', salaryMin: '', salaryMax: '', quantity: '1',
    description: '', requirements: '', workLocation: '',
    experienceLevelId: '', provinceId: '', districtId: '',
  };
  const [form, setForm] = useState(emptyForm);

  // Kinh nghiệm tăng dần; chưa chọn thì mặc định "Không yêu cầu kinh nghiệm"
  const sortedExpLevels = [...experienceLevels].sort((a, b) => {
    const [minA, maxA] = getExpRank(a.label);
    const [minB, maxB] = getExpRank(b.label);
    return minA - minB || maxA - maxB;
  });
  const noExpId = sortedExpLevels.find(exp => getExpRank(exp.label)[0] === -1)?.id;
  const selectedExpId = form.experienceLevelId || String(noExpId ?? '');

  // Tự động mở form nếu có query param ?showForm=true
  useEffect(() => {
    if (searchParams.get('showForm') === 'true') {
      setShowForm(true);
    }
  }, []);

  useEffect(() => {
    fetchJobs();
    fetchReferenceData();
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

  const fetchJobs = async () => {
    try {
      try {
        await api.get('/employers/me');
      } catch (err: any) {
        if (err.response?.status === 404) {
          router.push('/ho-so-doanh-nghiep');
          return;
        }
      }
      const r = await api.get('/job-requests/my');
      setJobs(r.data);
    } catch {
      setJobs([]);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchStats = async (jobId: string) => {
    try {
      const r = await api.get(`/submissions/stats/${jobId}`);
      setSelectedStats(r.data);
    } catch {
      setSelectedStats(null);
    }
  };

  const handleSelectJob = (job: JobRequest) => {
    setSelectedJob(job);
    fetchStats(job.id);
  };

  const handleCloseJob = async () => {
    if (!selectedJob) return;
    if (!confirm('Bạn có chắc muốn đóng tin tuyển dụng này không?')) return;
    try {
      await api.patch(`/job-requests/${selectedJob.id}/close`);
      setSuccess('Đã đóng tin tuyển dụng!');
      setSelectedJob(null);
      fetchJobs();
    } catch {
      setError('Đóng tin thất bại, vui lòng thử lại');
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(''); setSuccess('');
    try {
      setIsSaving(true);
      await api.post('/job-requests', {
        jobTitle: form.jobTitle,
        salaryMin: form.salaryMin ? Number(form.salaryMin) : undefined,
        salaryMax: form.salaryMax ? Number(form.salaryMax) : undefined,
        quantity: form.quantity ? Number(form.quantity) : 1,
        description: form.description || undefined,
        requirements: form.requirements || undefined,
        workLocation: form.workLocation || undefined,
        experienceLevelId: selectedExpId ? Number(selectedExpId) : undefined,
        provinceId: form.provinceId ? Number(form.provinceId) : undefined,
        districtId: form.districtId ? Number(form.districtId) : undefined,
      });
      setSuccess('Đăng tuyển thành công!');
      setForm(emptyForm);
      setShowForm(false);
      fetchJobs();
    } catch (err: any) {
      const msg = err.response?.data?.message;
      setError(Array.isArray(msg) ? msg[0] : msg || 'Có lỗi xảy ra');
    } finally {
      setIsSaving(false);
    }
  };

  const inputClass = "w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 text-sm";
  const labelClass = "text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-1";
  const selectClass = "w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 text-sm";

  return (
    <div className="max-w-6xl mx-auto px-4 pb-8">

      <div className="sticky top-16 z-40 bg-gray-50 pt-4 pb-3 flex items-center justify-between gap-3">
        <div className="flex-1">
          {success && <p className="text-green-700 text-sm">✅ {success}</p>}
          {error && <p className="text-red-600 text-sm">⚠️ {error}</p>}
        </div>
        {!showForm && (
          <button
            onClick={() => { setShowForm(true); setSuccess(''); setError(''); }}
            className="shrink-0 flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
          >
            <Plus size={16} /> Đăng tuyển mới
          </button>
        )}
      </div>

      {showForm && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden mb-4">
          <div className="px-6 pt-5 pb-2 border-b border-gray-100">
            <h2 className="text-base font-bold text-gray-900 uppercase tracking-wide">TẠO TIN TUYỂN DỤNG MỚI</h2>
          </div>
          <form onSubmit={handleCreate}>
            <div className="p-6 flex flex-col gap-5">
              <div>
                <label className="text-xs font-semibold text-gray-900 uppercase tracking-wide block mb-1">Vị trí tuyển dụng *</label>
                <input className={inputClass} placeholder="Ví dụ: Tuyển công nhân bốc vác"
                  value={form.jobTitle} onChange={e => setForm({ ...form, jobTitle: e.target.value })} required />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-semibold text-gray-900 uppercase tracking-wide block mb-1">Lương tối thiểu (VNĐ)</label>
                  <input className={inputClass} type="number" placeholder="5000000"
                    value={form.salaryMin} onChange={e => setForm({ ...form, salaryMin: e.target.value })} />
                  {form.salaryMin && <p className="text-xs text-blue-600 mt-1">{formatCurrency(Number(form.salaryMin))}</p>}
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-900 uppercase tracking-wide block mb-1">Lương tối đa (VNĐ)</label>
                  <input className={inputClass} type="number" placeholder="8000000"
                    value={form.salaryMax} onChange={e => setForm({ ...form, salaryMax: e.target.value })} />
                  {form.salaryMax && <p className="text-xs text-blue-600 mt-1">{formatCurrency(Number(form.salaryMax))}</p>}
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-900 uppercase tracking-wide block mb-1">Số lượng tuyển</label>
                  <input className={inputClass} type="number" min="1" placeholder="1"
                    value={form.quantity} onChange={e => setForm({ ...form, quantity: e.target.value })} />
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-900 uppercase tracking-wide block mb-1">Mô tả công việc</label>
                <textarea className={`${inputClass} resize-none`} rows={3}
                  placeholder="Mô tả chi tiết công việc..."
                  value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-900 uppercase tracking-wide block mb-1">Yêu cầu công việc</label>
                <textarea className={`${inputClass} resize-none`} rows={3}
                  placeholder="Yêu cầu về kinh nghiệm, kỹ năng..."
                  value={form.requirements} onChange={e => setForm({ ...form, requirements: e.target.value })} />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-900 uppercase tracking-wide block mb-1">Địa chỉ làm việc</label>
                <input className={inputClass} placeholder="123 Nguyễn Văn A, Quận 6, TP.HCM"
                  value={form.workLocation} onChange={e => setForm({ ...form, workLocation: e.target.value })} />
              </div>
              <div>
                <div>
                  <label className="text-xs font-semibold text-gray-900 uppercase tracking-wide block mb-1">Kinh nghiệm</label>
                  <select className={selectClass} value={selectedExpId}
                    onChange={e => setForm({ ...form, experienceLevelId: e.target.value })}>
                    {sortedExpLevels.map(exp => <option key={exp.id} value={exp.id}>{exp.label}</option>)}
                  </select>
                </div>
              </div>

            </div>
            <div className="px-6 pb-6 flex gap-3">
              <button type="submit" disabled={isSaving}
                className="flex-1 py-2.5 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 disabled:opacity-60 transition-colors text-sm">
                {isSaving ? 'Đang đăng...' : 'Đăng tuyển'}
              </button>
              <button type="button" onClick={() => { setShowForm(false); setForm(emptyForm); setError(''); }}
                className="px-5 py-2.5 border border-gray-300 text-gray-600 font-medium rounded-lg hover:bg-gray-50 transition-colors text-sm">
                Hủy
              </button>
            </div>
          </form>
        </div>
      )}

      {isLoading ? (
        <div className="flex justify-center py-16">
          <div className="animate-spin rounded-full h-10 w-10 border-4 border-blue-600 border-t-transparent"></div>
        </div>
      ) : jobs.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-200 p-16 text-center">
          <p className="text-4xl mb-3">📋</p>
          <p className="text-gray-500 font-medium">Chưa có tin tuyển dụng nào</p>
          <p className="text-gray-400 text-sm mt-1">Nhấn "Đăng tuyển mới" để bắt đầu</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-4 items-start">
          <div className="flex flex-col gap-3">
            {jobs.map(job => (
              <div key={job.id}
                onClick={() => handleSelectJob(job)}
                className={`bg-white rounded-2xl border-2 p-5 cursor-pointer transition-all hover:shadow-sm
                  ${selectedJob?.id === job.id ? 'border-blue-500 shadow-md shadow-blue-100' : 'border-gray-200 hover:border-blue-200'}`}>
                <div className="flex items-start gap-4">
                  {job.employer?.logoUrl ? (
                    <img src={job.employer.logoUrl} alt="Logo"
                      className="w-12 h-12 rounded-xl object-cover shadow shrink-0" />
                  ) : (
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white text-lg font-bold shadow shrink-0">
                      {job.employer?.companyName?.[0]?.toUpperCase() || '?'}
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <h2 className="text-base font-bold text-gray-800 mb-1 truncate">{job.jobTitle}</h2>
                    <div className="flex flex-wrap items-center gap-3 text-sm text-gray-500 mb-2">
                      {(job.salaryMin || job.salaryMax) && (
                        <span className="text-blue-600 font-semibold">
                          💰 {job.salaryMin && job.salaryMax
                            ? `${formatCurrency(job.salaryMin)} — ${formatCurrency(job.salaryMax)}`
                            : job.salaryMin ? `Từ ${formatCurrency(job.salaryMin)}` : `Đến ${formatCurrency(job.salaryMax!)}`}
                        </span>
                      )}
                      {job.quantity && <span>👥 {job.quantity} người</span>}
                      {job.province && <span>📍 {job.province.name}</span>}
                    </div>
                    <div className="flex items-center gap-1 text-gray-400 text-xs">
                      <Clock size={12} /><span>{formatDate(job.createdAt)}</span>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-2 shrink-0">
                    <Badge status={job.status} />
                    <span
                      onClick={e => { e.stopPropagation(); router.push(`/tuyen-dung/${job.id}`); }}
                      className="flex items-center gap-1 text-xs font-semibold text-blue-600 cursor-pointer hover:underline">
                      Xem chi tiết <ChevronRight size={14} />
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="hidden lg:block sticky top-28">
            {selectedJob ? (
              <JobQuickView
                job={selectedJob}
                stats={selectedStats}
                onClose={() => { setSelectedJob(null); setSelectedStats(null); }}
                onClose2Detail={() => router.push(`/tuyen-dung/${selectedJob.id}`)}
                onCloseJob={handleCloseJob}
              />
            ) : (
              <div className="bg-white rounded-2xl border border-gray-200 p-10 text-center">
                <p className="text-3xl mb-2">👆</p>
                <p className="text-gray-400 text-sm">Chọn một tin để xem nhanh</p>
              </div>
            )}
          </div>
        </div>
      )}

      {selectedJob && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => { setSelectedJob(null); setSelectedStats(null); }} />
          <div className="absolute bottom-0 left-0 right-0 bg-white rounded-t-2xl max-h-[85vh] overflow-y-auto">
            <div className="w-10 h-1 bg-gray-300 rounded-full mx-auto mt-3 mb-2" />
            <JobQuickView
              job={selectedJob}
              stats={selectedStats}
              onClose={() => { setSelectedJob(null); setSelectedStats(null); }}
              onClose2Detail={() => router.push(`/tuyen-dung/${selectedJob.id}`)}
              onCloseJob={handleCloseJob}
            />
          </div>
        </div>
      )}
    </div>
  );
}
