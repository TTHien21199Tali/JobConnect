'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import ProtectedLayout from '@/components/layout/ProtectedLayout';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import api from '@/lib/api';
import { Submission, Worker, JobRequest } from '@/types';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

function formatDate(s: string) {
  return new Date(s).toLocaleDateString('vi-VN');
}
function formatCurrency(n?: number) {
  if (!n) return '—';
  return n.toLocaleString('vi-VN') + 'đ';
}
function getImageUrl(path?: string): string | null {
  if (!path) return null;
  if (path.startsWith('http')) return path;
  return `${API_URL}/uploads/${path.replace(/^\/?(uploads\/)?/, '')}`;
}

// ========== TIỆN ÍCH TÌM KIẾM (bỏ dấu tiếng Việt + gần đúng) ==========
// "Nhân viên lái xe" -> "nhan vien lai xe"
function fold(s: string): string {
  return (s ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}
function normalizeQuery(s: string): string {
  return fold(s).replace(/\s+/g, ' ').trim();
}

// Khoảng cách Levenshtein (số ký tự phải sửa để 2 chuỗi giống nhau)
function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(
        prev[j] + 1,
        cur[j - 1] + 1,
        prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
    prev = cur;
  }
  return prev[b.length];
}

// Cho phép gõ sai 1–2 ký tự: "tesrer" vẫn ra "tester", "quan ly du leu" vẫn ra "quản lý dữ liệu"
function fuzzyWordMatch(token: string, words: string[]): boolean {
  if (token.length < 3) return false;
  const maxDist = token.length <= 4 ? 1 : 2;
  return words.some(w =>
    levenshtein(token, w) <= maxDist ||
    (w.length > token.length && levenshtein(token, w.slice(0, token.length)) <= maxDist - (token.length <= 4 ? 0 : 1))
  );
}

type IndexedJob = {
  job: any;
  title: string;
  company: string;
  all: string;
  words: string[];
};

function buildJobIndex(jobs: any[]): IndexedJob[] {
  return jobs.map(job => {
    const title = fold(job.jobTitle ?? '');
    const company = fold(job.employer?.companyName ?? '');
    const extra = fold([
      job.province?.name,
      job.district?.name,
      job.salaryMin ? String(job.salaryMin) : '',
      job.salaryMax ? String(job.salaryMax) : '',
      job.salaryMin ? formatCurrency(job.salaryMin) : '',
      job.salaryMax ? formatCurrency(job.salaryMax) : '',
    ].filter(Boolean).join(' '));
    const all = `${title} ${company} ${extra}`;
    const words = Array.from(new Set(all.split(/[^a-z0-9]+/).filter(Boolean)));
    return { job, title, company, all, words };
  });
}

function scoreJob(item: IndexedJob, q: string, tokens: string[]): number {
  let score = 0;
  // Khớp cả cụm
  if (item.title === q) score += 120;
  else if (item.title.startsWith(q)) score += 100;
  else if (item.title.includes(q)) score += 80;
  else if (item.company.includes(q)) score += 50;
  else if (item.all.includes(q)) score += 40;

  // Khớp từng từ
  let matched = 0;
  for (const t of tokens) {
    if (item.title.includes(t)) { score += 15; matched++; }
    else if (item.all.includes(t)) { score += 8; matched++; }
    else if (fuzzyWordMatch(t, item.words)) { score += 4; matched++; }
  }
  if (score === 0 || matched < Math.ceil(tokens.length / 2)) return 0;
  return score + (matched / tokens.length) * 20;
}

function searchJobs(index: IndexedJob[], query: string): any[] {
  const q = normalizeQuery(query);
  if (!q) return index.map(i => i.job);
  const tokens = q.split(' ');
  return index
    .map(item => ({ item, score: scoreJob(item, q, tokens) }))
    .filter(r => r.score > 0)
    .sort((a, b) => b.score - a.score || a.item.title.localeCompare(b.item.title))
    .map(r => r.item.job);
}

// Tô đậm phần chữ khớp từ khóa (không phân biệt dấu)
function Highlight({ text, query }: { text: string; query: string }) {
  const q = normalizeQuery(query);
  // Gõ 1 ký tự: chỉ tô phần đầu tên; từ 2 ký tự trở lên mới tô từng từ
  const tokens = q.length < 2 ? [] : q.split(' ').filter(t => t.length >= 2);
  if (!text || tokens.length === 0) return <>{text}</>;
  const folded = text.split('').map(c => fold(c)).join('');
  if (folded.length !== text.length) return <>{text}</>;

  const marks = new Array(text.length).fill(false);
  for (const t of tokens) {
    let from = 0;
    while (true) {
      const idx = folded.indexOf(t, from);
      if (idx === -1) break;
      for (let k = idx; k < idx + t.length; k++) marks[k] = true;
      from = idx + t.length;
    }
  }
  const parts: { s: string; m: boolean }[] = [];
  for (let i = 0; i < text.length; i++) {
    const last = parts[parts.length - 1];
    if (last && last.m === marks[i]) last.s += text[i];
    else parts.push({ s: text[i], m: marks[i] });
  }
  return (
    <>
      {parts.map((p, i) =>
        p.m ? <mark key={i} className="bg-yellow-100 text-inherit rounded px-0.5">{p.s}</mark> : <span key={i}>{p.s}</span>
      )}
    </>
  );
}

// ========== Ô CHỌN VỊ TRÍ CÓ TÌM KIẾM ==========
const MAX_JOB_RESULTS = 50;

function jobSalaryText(j: any) {
  return (j.salaryMin || j.salaryMax) ? `${formatCurrency(j.salaryMin)}–${formatCurrency(j.salaryMax)}` : '';
}

function JobSearchSelect({ jobs, value, onChange }: {
  jobs: any[];
  value: any | null;
  onChange: (job: any | null) => void;
}) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const index = useMemo(() => buildJobIndex(jobs), [jobs]);
  const results = useMemo(() => searchJobs(index, query), [index, query]);
  const visible = results.slice(0, MAX_JOB_RESULTS);

  useEffect(() => { setActiveIndex(0); }, [query]);

  // Đóng khi bấm ra ngoài
  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
        setQuery('');
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  // Cuộn tới dòng đang chọn bằng bàn phím
  useEffect(() => {
    if (!open) return;
    const el = listRef.current?.querySelector<HTMLElement>(`[data-index="${activeIndex}"]`);
    el?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, open]);

  const select = (job: any) => {
    onChange(job);
    setQuery('');
    setOpen(false);
    inputRef.current?.blur();
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open && (e.key === 'ArrowDown' || e.key === 'Enter')) {
      e.preventDefault();
      setOpen(true);
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex(i => Math.min(i + 1, visible.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex(i => Math.max(i - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (visible[activeIndex]) select(visible[activeIndex]);
    } else if (e.key === 'Escape') {
      e.stopPropagation();
      setOpen(false);
      setQuery('');
    }
  };

  const selectedLabel = value
    ? `${value.jobTitle} — ${value.employer?.companyName ?? 'Không rõ'}`
    : '';

  return (
    <div ref={wrapperRef} className="relative">
      <div className={`flex items-center w-full rounded-xl border-2 bg-white transition-colors ${
        open ? 'border-blue-400' : 'border-slate-200'
      }`}>
        <span className="pl-3 text-slate-400 text-sm">🔍</span>
        <input
          ref={inputRef}
          type="text"
          value={open ? query : selectedLabel}
          placeholder={value ? selectedLabel : 'Tìm vị trí, công ty, mức lương...'}
          onFocus={() => { setOpen(true); setQuery(''); }}
          onChange={e => { setQuery(e.target.value); setOpen(true); }}
          onKeyDown={onKeyDown}
          className="flex-1 min-w-0 px-3 py-2.5 bg-transparent text-sm text-slate-700 placeholder-slate-400 focus:outline-none truncate"
        />
        {value && !open && (
          <button type="button" title="Bỏ chọn"
            onClick={() => { onChange(null); setQuery(''); inputRef.current?.focus(); }}
            className="px-2 text-slate-400 hover:text-slate-600">✕</button>
        )}
        <button type="button" tabIndex={-1}
          onClick={() => { if (open) { setOpen(false); setQuery(''); } else inputRef.current?.focus(); }}
          className="pr-3 pl-1 text-slate-400 hover:text-slate-600 text-xs">
          {open ? '▲' : '▼'}
        </button>
      </div>

      {open && (
        <div className="mt-1 bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden">
          <div ref={listRef} className="max-h-[min(26rem,50vh)] overflow-y-auto py-1">
            {visible.length === 0 ? (
              <p className="text-sm text-slate-400 text-center py-4 px-3">
                Không tìm thấy vị trí phù hợp với “{query}”
              </p>
            ) : visible.map((j, i) => {
              const isSelected = value?.id === j.id;
              const isActive = i === activeIndex;
              const salary = jobSalaryText(j);
              return (
                <div key={j.id} data-index={i}
                  onMouseDown={e => e.preventDefault()}
                  onClick={() => select(j)}
                  onMouseEnter={() => setActiveIndex(i)}
                  className={`px-4 py-2.5 cursor-pointer ${
                    isActive ? 'bg-blue-50' : ''
                  } ${isSelected ? 'border-l-4 border-blue-500' : 'border-l-4 border-transparent'}`}>
                  <p className="text-sm font-semibold text-slate-800">
                    <Highlight text={j.jobTitle ?? ''} query={query} />
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    <Highlight text={j.employer?.companyName ?? 'Không rõ'} query={query} />
                    {salary && <span className="text-slate-400"> • {salary}</span>}
                  </p>
                </div>
              );
            })}
          </div>
          <div className="px-4 py-2 border-t border-slate-100 text-xs text-slate-400 flex justify-between">
            <span>
              {query
                ? `${results.length} kết quả`
                : `${jobs.length} vị trí đang mở`}
              {results.length > MAX_JOB_RESULTS && ` — hiển thị ${MAX_JOB_RESULTS}, gõ thêm để thu hẹp`}
            </span>
            <span className="hidden sm:inline">↑↓ chọn • Enter xác nhận</span>
          </div>
        </div>
      )}
    </div>
  );
}

// ========== THUẬT TOÁN MATCHING ==========
function calcMatchScore(worker: any, job: any): number {
  let score = 0;
  let maxScore = 0;

  maxScore += 40;
  if (worker.desired_positions?.length && job.jobTitle) {
    const jobTitleLower = job.jobTitle.toLowerCase();
    const matched = worker.desired_positions.some((pos: string) =>
      pos.toLowerCase().includes(jobTitleLower) ||
      jobTitleLower.includes(pos.toLowerCase())
    );
    if (matched) score += 40;
  }

  maxScore += 25;
  if (worker.desiredSalaryMin && worker.desiredSalaryMax && job.salaryMin && job.salaryMax) {
    const workerMid = (worker.desiredSalaryMin + worker.desiredSalaryMax) / 2;
    const jobMid = (job.salaryMin + job.salaryMax) / 2;
    const diff = Math.abs(workerMid - jobMid) / jobMid;
    if (diff <= 0.1) score += 25;
    else if (diff <= 0.2) score += 15;
    else if (diff <= 0.3) score += 8;
  }

  maxScore += 20;
  if (worker.desiredProvinceId && job.provinceId) {
    if (worker.desiredProvinceId === job.provinceId) {
      score += 20;
      if (worker.desiredDistrictId && job.districtId &&
          worker.desiredDistrictId === job.districtId) score += 5;
    }
  }

  maxScore += 15;
  if (worker.experienceLevelId && job.experienceLevelId) {
    if (worker.experienceLevelId === job.experienceLevelId) score += 15;
    else if (Math.abs(worker.experienceLevelId - job.experienceLevelId) === 1) score += 8;
  }

  const percent = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0;
  return Math.min(percent + (score > 0 ? 5 : 0), 100);
}

function MatchScoreBadge({ score }: { score: number }) {
  const color = score >= 70 ? 'bg-emerald-100 text-emerald-700 border-emerald-200'
    : score >= 40 ? 'bg-amber-100 text-amber-700 border-amber-200'
    : 'bg-slate-100 text-slate-500 border-slate-200';
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold border ${color}`}>
      {score}% phù hợp
    </span>
  );
}

// ========== MODAL TẠO SUBMISSION ==========
function CreateSubmissionModal({ onClose, onCreated }: {
  onClose: () => void; onCreated: () => void;
}) {
  const [workers, setWorkers] = useState<any[]>([]);
  const [jobs, setJobs] = useState<any[]>([]);
  const [allSubmissions, setAllSubmissions] = useState<any[]>([]);
  const [selectedJob, setSelectedJob] = useState<any | null>(null);
  const [selectedWorker, setSelectedWorker] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isFetching, setIsFetching] = useState(true);
  const [error, setError] = useState('');
  const [searchWorker, setSearchWorker] = useState('');
  const [tab, setTab] = useState<'suggest' | 'all'>('suggest');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [workersRes, jobsRes, subsRes] = await Promise.all([
          api.get('/workers').then(r => r.data),
          api.get('/job-requests').then(r => r.data),
          api.get('/submissions').then(r => r.data),
        ]);
        setWorkers((workersRes as any[]).filter(w => w.status === 'approved'));
        setJobs((jobsRes as any[]).filter(j => j.status === 'open'));
        setAllSubmissions(subsRes as any[]);
      } finally {
        setIsFetching(false);
      }
    };
    fetchData();
  }, []);

  const rankedWorkers = useMemo(() => {
    if (!selectedJob) return [];

    // Tìm tất cả job của employer này
    const employerJobIds = jobs
      .filter(j => j.employer?.id === selectedJob.employer?.id ||
                   j.employerId === selectedJob.employerId)
      .map(j => j.id);

    // Worker đã được giới thiệu cho employer này và chưa kết thúc/từ chối
    const alreadyIntroducedWorkerIds = new Set(
      allSubmissions
        .filter(s =>
          employerJobIds.includes(s.jobRequestId) &&
          s.status !== 'rejected' &&
          s.status !== 'ended'
        )
        .map(s => s.workerId)
    );

    // Worker đã được giới thiệu cho đúng job này
    const alreadyForThisJob = new Set(
      allSubmissions
        .filter(s => s.jobRequestId === selectedJob.id && s.status !== 'rejected' && s.status !== 'ended')
        .map(s => s.workerId)
    );

    return workers
      .map(w => ({
        ...w,
        score: calcMatchScore(w, selectedJob),
        alreadyForThisJob: alreadyForThisJob.has(w.id),
        alreadyForEmployer: alreadyIntroducedWorkerIds.has(w.id) && !alreadyForThisJob.has(w.id),
      }))
      .sort((a, b) => {
        // Đã giới thiệu cho đúng job → xuống cuối nhất
        if (a.alreadyForThisJob && !b.alreadyForThisJob) return 1;
        if (!a.alreadyForThisJob && b.alreadyForThisJob) return -1;
        // Đã giới thiệu cho employer khác job → xuống gần cuối
        if (a.alreadyForEmployer && !b.alreadyForEmployer) return 1;
        if (!a.alreadyForEmployer && b.alreadyForEmployer) return -1;
        // Còn lại sort theo score
        return b.score - a.score;
      });
  }, [selectedJob, workers, allSubmissions, jobs]);

  const suggestedWorkers = rankedWorkers.filter(w =>
    w.score >= 40 && !w.alreadyForThisJob
  );

  // Tìm ứng viên cũng không phân biệt dấu
  const workerQuery = normalizeQuery(searchWorker);
  const displayWorkers = (tab === 'suggest' ? suggestedWorkers : rankedWorkers)
    .filter(w => !workerQuery ||
      fold(w.fullName ?? '').includes(workerQuery) ||
      w.phone?.includes(searchWorker.trim())
    );

  const handleCreate = async () => {
    if (!selectedWorker || !selectedJob) {
      setError('Vui lòng chọn job và ứng viên');
      return;
    }
    // Kiểm tra đã giới thiệu cho job này chưa
    const worker = rankedWorkers.find(w => w.id === selectedWorker);
    if (worker?.alreadyForThisJob) {
      setError('Ứng viên này đã được giới thiệu cho vị trí này rồi!');
      return;
    }
    try {
      setIsLoading(true);
      setError('');
      await api.post('/submissions', {
        workerId: selectedWorker,
        jobRequestId: selectedJob.id,
      });
      onCreated();
      onClose();
    } catch (err: any) {
      const msg = err.response?.data?.message;
      setError(Array.isArray(msg) ? msg[0] : msg || 'Có lỗi xảy ra');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col" onClick={e => e.stopPropagation()}>
        <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-800">Giới thiệu ứng viên</h2>
            <p className="text-slate-400 text-xs mt-0.5">Hệ thống gợi ý ứng viên phù hợp và tránh trùng lặp</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 text-xl">✕</button>
        </div>

        <div className="p-6 flex flex-col gap-5 overflow-y-auto flex-1">
          {isFetching ? (
            <div className="flex justify-center py-8">
              <svg className="animate-spin h-6 w-6 text-slate-400" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
              </svg>
            </div>
          ) : (
            <>
              {/* Bước 1: Chọn Job */}
              <div>
                <label className="text-sm font-semibold text-slate-700 mb-2 block">
                  Bước 1 — Chọn vị trí tuyển dụng
                  <span className="text-slate-400 font-normal ml-1">({jobs.length} đang mở)</span>
                </label>
                <JobSearchSelect
                  jobs={jobs}
                  value={selectedJob}
                  onChange={job => {
                    setSelectedJob(job);
                    setSelectedWorker('');
                  }}
                />
              </div>

              {/* Bước 2: Chọn Worker */}
              {selectedJob && (
                <div>
                  <label className="text-sm font-semibold text-slate-700 mb-2 block">
                    Bước 2 — Chọn ứng viên
                  </label>

                  <div className="flex gap-1 mb-3 bg-slate-100 p-1 rounded-xl w-fit">
                    <button onClick={() => setTab('suggest')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${tab === 'suggest' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500'}`}>
                      ⭐ Gợi ý ({suggestedWorkers.length})
                    </button>
                    <button onClick={() => setTab('all')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${tab === 'all' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500'}`}>
                      Tất cả ({workers.length})
                    </button>
                  </div>

                  <input type="text" placeholder="Tìm tên, SĐT..."
                    value={searchWorker} onChange={e => setSearchWorker(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm text-slate-800 mb-3 focus:outline-none focus:border-slate-400" />

                  <div className="flex flex-col gap-2 max-h-64 overflow-y-auto pr-1">
                    {displayWorkers.length === 0 ? (
                      <p className="text-sm text-slate-400 text-center py-4">
                        {tab === 'suggest' ? 'Không có ứng viên phù hợp — thử xem tất cả' : 'Không tìm thấy ứng viên'}
                      </p>
                    ) : displayWorkers.map((w: any) => (
                      <label key={w.id}
                        className={`flex items-center gap-3 p-3 rounded-xl border-2 cursor-pointer transition-all ${
                          selectedWorker === w.id ? 'border-blue-500 bg-blue-50'
                          : w.alreadyForThisJob ? 'border-red-100 bg-red-50 opacity-60'
                          : w.alreadyForEmployer ? 'border-amber-100 bg-amber-50'
                          : 'border-slate-100 hover:border-slate-300'
                        }`}>
                        <input type="radio" name="worker" value={w.id}
                          checked={selectedWorker === w.id}
                          onChange={() => !w.alreadyForThisJob && setSelectedWorker(w.id)}
                          disabled={w.alreadyForThisJob}
                          className="hidden" />
                        <div className="w-9 h-9 rounded-full bg-blue-100 flex items-center justify-center text-sm font-bold text-blue-600 shrink-0 overflow-hidden">
                          {getImageUrl(w.avatarUrl)
                            ? <img src={getImageUrl(w.avatarUrl)!} className="w-full h-full object-cover" alt=""
                                onError={e => { (e.target as HTMLImageElement).style.display='none'; }} />
                            : w.fullName?.[0] ?? '?'}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-sm text-slate-800">{w.fullName}</p>
                          <p className="text-xs text-slate-400">
                            {w.phone} • {w.desired_positions?.slice(0,2).join(', ') ?? 'Chưa có vị trí'}
                          </p>
                          {(w.desiredSalaryMin || w.desiredSalaryMax) && (
                            <p className="text-xs text-slate-400">
                              Lương: {formatCurrency(w.desiredSalaryMin)} – {formatCurrency(w.desiredSalaryMax)}
                            </p>
                          )}
                        </div>
                        <div className="flex flex-col items-end gap-1">
                          <MatchScoreBadge score={w.score ?? 0} />
                          {w.alreadyForThisJob && (
                            <span className="text-xs bg-red-100 text-red-600 border border-red-200 px-2 py-0.5 rounded-full font-medium">
                              Đã giới thiệu job này
                            </span>
                          )}
                          {w.alreadyForEmployer && (
                            <span className="text-xs bg-amber-100 text-amber-700 border border-amber-200 px-2 py-0.5 rounded-full font-medium">
                              ⚠️ Đã giới thiệu công ty này
                            </span>
                          )}
                        </div>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {error && (
                <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-red-600 text-sm">
                  ⚠️ {error}
                </div>
              )}
            </>
          )}
        </div>

        <div className="px-6 py-4 border-t border-slate-100 flex gap-3">
          <Button variant="primary" className="flex-1" isLoading={isLoading}
            onClick={handleCreate} disabled={!selectedWorker || !selectedJob}>
            🔗 Xác nhận giới thiệu
          </Button>
          <Button variant="outline" onClick={onClose}>Hủy</Button>
        </div>
      </div>
    </div>
  );
}

// ========== MODAL CẬP NHẬT TRẠNG THÁI ==========
function UpdateStatusModal({ submission, onClose, onUpdated }: {
  submission: Submission; onClose: () => void; onUpdated: () => void;
}) {
  const [status, setStatus] = useState(submission.status);
  const [interviewDate, setInterviewDate] = useState('');
  const [interviewLocation, setInterviewLocation] = useState('');
  const [interviewNote, setInterviewNote] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [endedReason, setEndedReason] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const NEXT_STATUSES: Record<string, { value: string; label: string; color: string }[]> = {
    sent: [
      { value: 'reviewing', label: '👀 Đang xem xét', color: 'border-blue-200 bg-blue-50 text-blue-700' },
      { value: 'rejected', label: '❌ Từ chối', color: 'border-red-200 bg-red-50 text-red-700' },
    ],
    reviewing: [
      { value: 'interviewing', label: '📅 Mời phỏng vấn', color: 'border-purple-200 bg-purple-50 text-purple-700' },
      { value: 'rejected', label: '❌ Từ chối', color: 'border-red-200 bg-red-50 text-red-700' },
    ],
    interviewing: [
      { value: 'hired', label: '🎉 Nhận vào làm', color: 'border-emerald-200 bg-emerald-50 text-emerald-700' },
      { value: 'rejected', label: '❌ Từ chối', color: 'border-red-200 bg-red-50 text-red-700' },
    ],
    hired: [
      { value: 'ended', label: '📋 Kết thúc hợp đồng', color: 'border-slate-200 bg-slate-50 text-slate-700' },
    ],
  };

  const nextStatuses = NEXT_STATUSES[submission.status] ?? [];

  const handleUpdate = async () => {
    try {
      setIsLoading(true);
      setError('');
      const payload: any = { status };
      if (status === 'interviewing') {
        if (!interviewDate) { setError('Vui lòng nhập ngày phỏng vấn'); setIsLoading(false); return; }
        payload.interviewDate = interviewDate;
        payload.interviewLocation = interviewLocation;
        payload.interviewNote = interviewNote;
      }
      if (status === 'rejected') payload.rejectionReason = rejectionReason;
      if (status === 'ended') payload.endedReason = endedReason;

      await api.patch(`/submissions/${submission.id}/status`, payload);
      onUpdated();
      onClose();
    } catch (err: any) {
      const msg = err.response?.data?.message;
      setError(Array.isArray(msg) ? msg[0] : msg || 'Có lỗi xảy ra');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md" onClick={e => e.stopPropagation()}>
        <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-800">Cập nhật trạng thái</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 text-xl">✕</button>
        </div>

        <div className="p-6 flex flex-col gap-4">
          <div className="bg-slate-50 rounded-xl p-4">
            <p className="text-sm font-semibold text-slate-800">{submission.worker?.fullName}</p>
            <p className="text-xs text-slate-500 mt-0.5">
              → {submission.jobRequest?.jobTitle} tại {submission.jobRequest?.employer?.companyName}
            </p>
            <div className="mt-2"><Badge status={submission.status} /></div>
          </div>

          {nextStatuses.length > 0 ? (
            <div>
              <p className="text-sm font-semibold text-slate-700 mb-2">Chuyển sang:</p>
              <div className="flex flex-col gap-2">
                {nextStatuses.map(s => (
                  <label key={s.value}
                    className={`flex items-center gap-3 p-3 rounded-xl border-2 cursor-pointer transition-all ${
                      status === s.value ? s.color : 'border-slate-100 hover:border-slate-200'
                    }`}>
                    <input type="radio" name="status" value={s.value}
                      checked={status === s.value} onChange={() => setStatus(s.value as any)} className="hidden" />
                    <span className="text-sm font-semibold">{s.label}</span>
                  </label>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-sm text-slate-400 text-center py-2">Không có trạng thái tiếp theo</p>
          )}

          {status === 'interviewing' && (
            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-slate-600">Ngày phỏng vấn *</label>
                <input type="datetime-local" value={interviewDate} onChange={e => setInterviewDate(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-200 text-sm text-slate-800 focus:outline-none focus:border-blue-400" />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-slate-600">Địa điểm</label>
                <input type="text" placeholder="Địa chỉ phỏng vấn..." value={interviewLocation}
                  onChange={e => setInterviewLocation(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-200 text-sm text-slate-800 focus:outline-none focus:border-blue-400" />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-slate-600">Ghi chú cho ứng viên</label>
                <textarea rows={2} placeholder="Mang theo hồ sơ, đến trước 15 phút..."
                  value={interviewNote} onChange={e => setInterviewNote(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-200 text-sm text-slate-800 focus:outline-none focus:border-blue-400 resize-none" />
              </div>
            </div>
          )}

          {status === 'rejected' && (
            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-slate-600">Lý do từ chối</label>
              <textarea rows={2} placeholder="Không phù hợp kinh nghiệm..."
                value={rejectionReason} onChange={e => setRejectionReason(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 text-sm text-slate-800 focus:outline-none focus:border-blue-400 resize-none" />
            </div>
          )}

          {status === 'ended' && (
            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-slate-600">Lý do kết thúc</label>
              <textarea rows={2} placeholder="Hết hợp đồng, nghỉ việc..."
                value={endedReason} onChange={e => setEndedReason(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 text-sm text-slate-800 focus:outline-none focus:border-blue-400 resize-none" />
            </div>
          )}

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-red-600 text-sm">⚠️ {error}</div>
          )}

          <div className="flex gap-3 pt-1">
            <Button variant="primary" className="flex-1" isLoading={isLoading}
              onClick={handleUpdate} disabled={nextStatuses.length === 0}>
              Xác nhận
            </Button>
            <Button variant="outline" onClick={onClose}>Hủy</Button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ========== MAIN PAGE ==========
export default function SubmissionsPage() {
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('all');
  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [selectedSubmission, setSelectedSubmission] = useState<Submission | null>(null);

  useEffect(() => {
    fetchSubmissions();
    const interval = setInterval(() => fetchSubmissions(true), 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchSubmissions = async (silent = false) => {
    try {
      if (!silent) setIsLoading(true);
      const res = await api.get('/submissions');
      setSubmissions(res.data);
    } finally {
      setIsLoading(false);
    }
  };

  const filtered = submissions.filter(s => {
    const matchStatus = filterStatus === 'all' || s.status === filterStatus;
    const matchSearch = !search ||
      s.worker?.fullName?.toLowerCase().includes(search.toLowerCase()) ||
      s.jobRequest?.jobTitle?.toLowerCase().includes(search.toLowerCase()) ||
      s.jobRequest?.employer?.companyName?.toLowerCase().includes(search.toLowerCase());
    return matchStatus && matchSearch;
  });

  const counts = {
    all: submissions.length,
    sent: submissions.filter(s => s.status === 'sent').length,
    reviewing: submissions.filter(s => s.status === 'reviewing').length,
    interviewing: submissions.filter(s => s.status === 'interviewing').length,
    hired: submissions.filter(s => s.status === 'hired').length,
    rejected: submissions.filter(s => s.status === 'rejected').length,
    ended: submissions.filter(s => s.status === 'ended').length,
  };

  const TABS = [
    { key: 'all', label: 'Tất cả', count: counts.all },
    { key: 'sent', label: '📨 Đã giới thiệu', count: counts.sent },
    { key: 'reviewing', label: '👀 Đang xem', count: counts.reviewing },
    { key: 'interviewing', label: '📅 Phỏng vấn', count: counts.interviewing },
    { key: 'hired', label: '🎉 Đã nhận', count: counts.hired },
    { key: 'rejected', label: '❌ Từ chối', count: counts.rejected },
    { key: 'ended', label: '📋 Kết thúc', count: counts.ended },
  ];

  return (
    <ProtectedLayout>
      <div className="p-4 md:p-8">
        <div className="flex items-start justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Ghép việc</h1>
            <p className="text-slate-500 text-sm mt-1">Hệ thống tự động gợi ý ứng viên phù hợp cho từng vị trí</p>
          </div>
          <Button onClick={() => setShowCreate(true)}>+ Giới thiệu ứng viên</Button>
        </div>

        <div className="flex gap-1 mb-5 bg-slate-100 p-1 rounded-xl overflow-x-auto">
          {TABS.map(tab => (
            <button key={tab.key} onClick={() => setFilterStatus(tab.key)}
              className={`px-3 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap flex items-center gap-1.5 ${
                filterStatus === tab.key ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'
              }`}>
              {tab.label}
              <span className={`rounded-full px-1.5 py-0.5 font-bold text-xs ${
                filterStatus === tab.key ? 'bg-slate-100' : 'bg-slate-200'
              }`}>{tab.count}</span>
            </button>
          ))}
        </div>

        <div className="mb-5">
          <input type="text" placeholder="Tìm ứng viên, vị trí, công ty..."
            value={search} onChange={e => setSearch(e.target.value)}
            className="w-full max-w-sm px-4 py-2.5 rounded-xl border-2 border-slate-200 bg-white text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-slate-400 transition-colors" />
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          {isLoading ? (
            <div className="flex justify-center py-16">
              <svg className="animate-spin h-7 w-7 text-slate-400" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
              </svg>
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-16 text-slate-400">
              <p className="text-3xl mb-3">🔗</p>
              <p>Chưa có ghép việc nào</p>
              <button onClick={() => setShowCreate(true)} className="mt-3 text-blue-600 text-sm hover:underline">
                Giới thiệu ứng viên đầu tiên →
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px]">
                <thead>
                  <tr className="border-b border-slate-100">
                    {['Ứng viên', 'Vị trí', 'Công ty', 'Ngày giới thiệu', 'Trạng thái', ''].map(h => (
                      <th key={h} className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {filtered.map(sub => (
                    <tr key={sub.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-sm font-bold text-blue-600 overflow-hidden shrink-0">
                            {getImageUrl((sub.worker as any)?.avatarUrl)
                              ? <img src={getImageUrl((sub.worker as any)?.avatarUrl)!}
                                  className="w-full h-full object-cover" alt=""
                                  onError={e => { (e.target as HTMLImageElement).style.display='none'; }} />
                              : sub.worker?.fullName?.[0] ?? '?'}
                          </div>
                          <div>
                            <p className="font-medium text-slate-800 text-sm">{sub.worker?.fullName ?? '—'}</p>
                            <p className="text-xs text-slate-400">{(sub.worker as any)?.phone ?? ''}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-700 font-medium">{sub.jobRequest?.jobTitle ?? '—'}</td>
                      <td className="px-6 py-4 text-sm text-slate-600">{sub.jobRequest?.employer?.companyName ?? '—'}</td>
                      <td className="px-6 py-4 text-sm text-slate-500">{formatDate(sub.createdAt)}</td>
                      <td className="px-6 py-4"><Badge status={sub.status} /></td>
                      <td className="px-6 py-4">
                        <button onClick={() => setSelectedSubmission(sub)}
                          className="px-3 py-1.5 text-xs font-medium text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors">
                          Cập nhật
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {showCreate && (
        <CreateSubmissionModal onClose={() => setShowCreate(false)} onCreated={fetchSubmissions} />
      )}
      {selectedSubmission && (
        <UpdateStatusModal
          submission={selectedSubmission}
          onClose={() => setSelectedSubmission(null)}
          onUpdated={fetchSubmissions}
        />
      )}
    </ProtectedLayout>
  );
}
