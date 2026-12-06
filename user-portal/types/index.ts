export interface User {
  id: string;
  email?: string;
  phone?: string;
  role: 'worker' | 'employer' | 'admin';
  isActive: boolean;
  emailVerified: boolean;
}

export interface Worker {
  id: string;
  userId: string;
  fullName: string;
  phone?: string;
  skills?: string[];
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  updatedAt: string;
}

export interface Employer {
  id: string;
  userId: string;
  companyName: string;
  contactPhone?: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
}

export interface JobRequest {
  id: string;
  employerId: string;
  jobTitle: string;
  salaryMin?: number;
  salaryMax?: number;
  status: 'open' | 'closed';
  createdAt: string;
}

export interface Submission {
  id: string;
  workerId: string;
  jobRequestId: string;
  status: 'sent' | 'accepted' | 'rejected';
  createdAt: string;
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
  // --- Thêm mới ---
  type?: string;          // vd: 'submission_interviewing' | 'submission_hired' | 'submission_rejected' | 'job_approved' ...
  jobRequestId?: string;  // để navigate đến đúng tin
  submissionId?: string;  // để navigate đến đúng ứng viên
  workerId?: string;      // dùng cho employer xem hồ sơ
}

export interface AuthResponse {
  access_token: string;
  refresh_token: string;
}

