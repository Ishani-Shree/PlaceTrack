// In dev: Vite proxies /api → http://localhost:8000 (no CORS needed)
// In prod: PHP serves both the React build and the API from the same origin
const BASE = '/api';

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data as T;
}

export const api = {
  login: (email: string, password: string) =>
    request('/login.php', { method: 'POST', body: JSON.stringify({ email, password }) }),

  register: (firstName: string, lastName: string, email: string, password: string) =>
    request('/register.php', { method: 'POST', body: JSON.stringify({ firstName, lastName, email, password }) }),

  // Students
  getStudents: () => request<any[]>('/students.php'),
  getStudent: (id: string) => request<any>(`/students.php?id=${id}`),
  createStudent: (data: any) =>
    request<any>('/students.php', { method: 'POST', body: JSON.stringify(data) }),
  updateStudent: (id: string, data: any) =>
    request<any>(`/students.php?id=${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteStudent: (id: string) =>
    request<any>(`/students.php?id=${id}`, { method: 'DELETE' }),

  // Companies
  getCompanies: () => request<any[]>('/companies.php'),
  getCompany: (id: string) => request<any>(`/companies.php?id=${id}`),
  createCompany: (data: any) =>
    request<any>('/companies.php', { method: 'POST', body: JSON.stringify(data) }),
  updateCompany: (id: string, data: any) =>
    request<any>(`/companies.php?id=${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteCompany: (id: string) =>
    request<any>(`/companies.php?id=${id}`, { method: 'DELETE' }),

  // Jobs / Events
  getEvents: () => request<any[]>('/jobs.php'),
  getEvent: (id: string) => request<any>(`/jobs.php?id=${id}`),
  createEvent: (data: any) =>
    request<any>('/jobs.php', { method: 'POST', body: JSON.stringify(data) }),
  updateEvent: (id: string, data: any) =>
    request<any>(`/jobs.php?id=${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteEvent: (id: string) =>
    request<any>(`/jobs.php?id=${id}`, { method: 'DELETE' }),

  // Applications
  getApplications: () => request<any[]>('/applications.php'),
  getApplicationsByStudent: (studentId: string) =>
    request<any[]>(`/applications.php?student_id=${studentId}`),
  createApplication: (data: any) =>
    request<any>('/applications.php', { method: 'POST', body: JSON.stringify(data) }),
  updateApplication: (id: string, data: any) =>
    request<any>(`/applications.php?id=${id}`, { method: 'PUT', body: JSON.stringify(data) }),

  // Dashboard
  getDashboard: () => request<any>('/dashboard.php'),

  // Extended profile
  getStudentProfile: (id: string) => request<any>('/profile.php?id=' + id),
  updateStudentProfile: (id: string, data: any) => request<any>('/profile.php?id=' + id, { method: 'PUT', body: JSON.stringify(data) }),

  // Eligibility
  checkEligibility: (studentId: string) => request<any[]>('/eligibility.php?student_id=' + studentId),

  // Drives
  getDrives: () => request<any[]>('/drives.php'),
  getDrive: (id: string) => request<any>('/drives.php?id=' + id),
  createDrive: (data: any) => request<any>('/drives.php', { method: 'POST', body: JSON.stringify(data) }),
  updateDrive: (id: string, data: any) => request<any>('/drives.php?id=' + id, { method: 'PUT', body: JSON.stringify(data) }),
  deleteDrive: (id: string) => request<any>('/drives.php?id=' + id, { method: 'DELETE' }),

  // Notices
  getNotices: () => request<any[]>('/notices.php'),
  createNotice: (data: any) => request<any>('/notices.php', { method: 'POST', body: JSON.stringify(data) }),
  updateNotice: (id: string, data: any) => request<any>('/notices.php?id=' + id, { method: 'PUT', body: JSON.stringify(data) }),
  deleteNotice: (id: string) => request<any>('/notices.php?id=' + id, { method: 'DELETE' }),

  // Offers
  getOffers: () => request<any[]>('/offers.php'),
  getOffersByStudent: (studentId: string) => request<any[]>('/offers.php?student_id=' + studentId),
  createOffer: (data: any) => request<any>('/offers.php', { method: 'POST', body: JSON.stringify(data) }),
  updateOffer: (id: string, data: any) => request<any>('/offers.php?id=' + id, { method: 'PUT', body: JSON.stringify(data) }),

  // Analytics
  getAnalytics: () => request<any>('/analytics.php'),

  // AI Resume Analysis
  analyzeResume: (file: File): Promise<any> => {
    const form = new FormData();
    form.append('resume', file);
    return fetch('/api/resume_analyze.php', {
      method: 'POST',
      credentials: 'include',
      body: form,
    }).then(async r => {
      const data = await r.json();
      if (!r.ok || data.error) throw new Error(data.error || 'Analysis failed');
      return data;
    });
  },
};
