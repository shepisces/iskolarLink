import {
  normalizeNotification,
  sortNotificationsByNewest,
} from './notifications';

const rawApiBase = import.meta.env.VITE_API_BASE_URL?.toString().trim() ?? '';
const API_BASE = rawApiBase
  ? rawApiBase.replace(/\/$/, '')
  : import.meta.env.DEV
    ? '/api'
    : 'http://localhost:8002/api';

export const API_UNREACHABLE_MESSAGE =
  'Unable to connect to the Laravel API. Make sure php artisan serve --port=8002 is running.';

export const TOKEN_KEY = 'iskolarlink_api_token';
export const USER_ID_KEY = 'iskolarlink_user_id';

export function getApiToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setApiSession(token: string, userId: string): void {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_ID_KEY, userId);
}

export function clearApiSession(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_ID_KEY);
}

export function notifyAuthChanged(): void {
  window.dispatchEvent(new Event('iskolarlink:auth-changed'));
}

function isNetworkError(err: unknown): boolean {
  return (
    err instanceof TypeError ||
    (err instanceof Error &&
      /failed to fetch|networkerror|load failed/i.test(err.message))
  );
}

export function getApiErrorMessage(err: unknown): string {
  if (isNetworkError(err)) {
    return API_UNREACHABLE_MESSAGE;
  }
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return 'Something went wrong. Please try again.';
}

async function jsonFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getApiToken();
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...init,
      credentials: 'omit',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(init?.headers || {}),
      },
    });
  } catch (err) {
    if (isNetworkError(err)) {
      throw new Error(API_UNREACHABLE_MESSAGE);
    }
    throw err;
  }

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    let msg =
      (data && (data.error || data.message)) ||
      `Request failed (${res.status})`;
    if (data?.errors && typeof data.errors === 'object') {
      const firstFieldError = Object.values(data.errors)
        .flat()
        .find((entry) => typeof entry === 'string' && entry.trim() !== '');
      if (firstFieldError) {
        msg = firstFieldError;
      }
    }
    throw new Error(msg);
  }
  return data as T;
}

export type ApiUser = {
  id: string;
  name: string;
  email: string;
  role: 'student' | 'admin';
  avatar?: string | null;
  profile?: any;
};

export type ApiScholarship = {
  id: string;
  title: string;
  description: string;
  deadline: string;
  slots: number;
  benefits: string[];
  criteria: Record<string, any>;
  status: 'Active' | 'Closed' | 'Draft';
};

export type ApiApplication = {
  id: string;
  studentId: string;
  scholarshipId: string;
  status: 'Pending' | 'Under Review' | 'Screened' | 'Approved' | 'Rejected';
  submissionDate: string;
  timeline: any[];
  documents: any[];
  answers: Record<string, string>;
  rubricScore?: any;
  grantDisbursement?: any;
  grantTransactions?: any[];
};

export type ApiStudentApplicationHistory = {
  applicationId: string;
  studentId: string;
  scholarshipId: string;
  scholarshipTitle: string;
  programType: string;
  status: string;
  submissionDate: string | null;
  archivedAt: string;
  archivedReason: string;
};

export type ApiScholarshipHistoryApplicant = {
  applicationId: string;
  studentId: string;
  name: string;
  email: string;
  status: string;
  submissionDate: string | null;
};

export type ApiScholarshipHistory = {
  id: string;
  scholarshipId: string;
  title: string;
  programType: string;
  endedAt: string;
  endedBy: string;
  totalApplicants: number;
  grantedApplicants: number;
  applicants: ApiScholarshipHistoryApplicant[];
};

export type ApiAnnouncement = {
  id: string;
  title: string;
  content: string;
  date: string;
  authorId: string;
  targetAudience: string;
  category?: 'general' | 'grant-release';
  grantReleaseDate?: string | null;
};

export type ApiNotification = {
  id: string;
  userId: string;
  title: string;
  message: string;
  read: boolean;
  date: string;
  createdAt?: string;
  link?: string | null;
};

export type ApiNotifyStats = {
  notifications?: number;
  emailsSent?: number;
  emailsFailed?: number;
  emailsQueued?: boolean;
};

type AuthLoginResponse = {
  ok: boolean;
  user: ApiUser;
  token?: string;
  access_token?: string;
};

export async function apiLogin(
  email: string,
  password: string
): Promise<ApiUser> {
  const r = await jsonFetch<AuthLoginResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  const authToken = r.token ?? r.access_token;
  if (!authToken) {
    throw new Error('Login succeeded but no API token was returned.');
  }
  setApiSession(authToken, r.user.id);
  notifyAuthChanged();
  return r.user;
}

export async function apiRegister(
  name: string,
  email: string,
  password: string
): Promise<ApiUser> {
  const r = await jsonFetch<AuthLoginResponse>('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ name, email, password }),
  });
  const authToken = r.token ?? r.access_token;
  if (!authToken) {
    throw new Error('Registration succeeded but no API token was returned.');
  }
  setApiSession(authToken, r.user.id);
  notifyAuthChanged();
  return r.user;
}

export async function apiLogout(): Promise<void> {
  try {
    await jsonFetch<{ ok: boolean }>('/auth/logout', { method: 'POST' });
  } catch {
    // Clear local session even if server logout fails.
  } finally {
    clearApiSession();
    notifyAuthChanged();
  }
}

export async function apiMe(): Promise<ApiUser> {
  const r = await jsonFetch<{ ok: boolean; user: ApiUser }>('/auth/me');
  return r.user;
}

export async function apiGetUser(id: string): Promise<ApiUser> {
  const r = await jsonFetch<{ ok: boolean; user: ApiUser }>(
    `/users/show?id=${encodeURIComponent(id)}`
  );
  return r.user;
}

export async function apiListUsers(): Promise<ApiUser[]> {
  const r = await jsonFetch<{ ok: boolean; users: ApiUser[] }>('/users');
  return r.users;
}

export async function apiUpdateUser(
  id: string,
  updates: {
    name?: string;
    avatar?: string | null;
    profile?: any;
  }
): Promise<ApiUser> {
  const r = await jsonFetch<{ ok: boolean; user: ApiUser }>('/users/update', {
    method: 'POST',
    body: JSON.stringify({ id, ...updates }),
  });
  return r.user;
}

export async function apiListScholarships(): Promise<ApiScholarship[]> {
  const r = await jsonFetch<{ ok: boolean; scholarships: ApiScholarship[] }>(
    '/scholarships'
  );
  return r.scholarships;
}

export async function apiListActiveScholarships(): Promise<ApiScholarship[]> {
  const r = await jsonFetch<{ ok: boolean; scholarships: ApiScholarship[] }>(
    '/scholarships/active'
  );
  return r.scholarships;
}

export async function apiCreateScholarship(
  scholarship: Omit<ApiScholarship, 'id'>
): Promise<ApiScholarship> {
  const r = await jsonFetch<{ ok: boolean; scholarship: ApiScholarship }>(
    '/scholarships',
    {
      method: 'POST',
      body: JSON.stringify(scholarship),
    }
  );
  return r.scholarship;
}

export async function apiUpdateScholarship(
  id: string,
  updates: Partial<Omit<ApiScholarship, 'id'>>
): Promise<ApiScholarship> {
  const r = await jsonFetch<{ ok: boolean; scholarship: ApiScholarship }>(
    '/scholarships/update',
    {
      method: 'POST',
      body: JSON.stringify({ id, ...updates }),
    }
  );
  return r.scholarship;
}

export async function apiDeleteScholarship(
  id: string,
  adminId?: string
): Promise<void> {
  await jsonFetch<{ ok: boolean }>('/scholarships/delete', {
    method: 'POST',
    body: JSON.stringify({ id, adminId }),
  });
}

export async function apiListScholarshipHistory(): Promise<ApiScholarshipHistory[]> {
  const r = await jsonFetch<{ ok: boolean; history: ApiScholarshipHistory[] }>(
    '/scholarships/history'
  );
  return r.history;
}

export async function apiListApplications(): Promise<ApiApplication[]> {
  const r = await jsonFetch<{ ok: boolean; applications: ApiApplication[] }>(
    '/applications'
  );
  return r.applications;
}

export async function apiListStudentApplicationHistory(
  studentId: string
): Promise<ApiStudentApplicationHistory[]> {
  const r = await jsonFetch<{
    ok: boolean;
    history: ApiStudentApplicationHistory[];
  }>(`/applications/history?studentId=${encodeURIComponent(studentId)}`);
  return r.history;
}

export async function apiCreateApplication(payload: {
  studentId: string;
  scholarshipId: string;
  documents: any[];
  answers: Record<string, string>;
}): Promise<ApiApplication> {
  const r = await jsonFetch<{ ok: boolean; application: ApiApplication }>(
    '/applications',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
  return r.application;
}

export async function apiUpdateApplicationStatus(payload: {
  id: string;
  status: ApiApplication['status'];
  note?: string;
  author?: string;
  rubric?: any;
}): Promise<ApiApplication> {
  const r = await jsonFetch<{ ok: boolean; application: ApiApplication }>(
    '/applications/status',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
  return r.application;
}

export async function apiListAnnouncements(): Promise<ApiAnnouncement[]> {
  const r = await jsonFetch<{ ok: boolean; announcements: ApiAnnouncement[] }>(
    `/announcements?_=${Date.now()}`,
    {
      headers: {
        'Cache-Control': 'no-cache',
        Pragma: 'no-cache',
      },
    }
  );
  return r.announcements;
}

export async function apiCreateAnnouncement(
  payload: Omit<ApiAnnouncement, 'id' | 'date'>
): Promise<{
  announcement: ApiAnnouncement;
  notify?: ApiNotifyStats;
  message?: string;
}> {
  const r = await jsonFetch<{
    ok: boolean;
    message?: string;
    announcement: ApiAnnouncement;
    notify?: ApiNotifyStats;
  }>('/announcements', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return {
    announcement: r.announcement,
    notify: r.notify,
    message: r.message,
  };
}

export async function apiUpdateAnnouncement(payload: {
  id: string;
  title: string;
  content: string;
  targetAudience: string;
  category?: 'general' | 'grant-release';
  grantReleaseDate?: string | null;
}): Promise<ApiAnnouncement> {
  const r = await jsonFetch<{ ok: boolean; announcement: ApiAnnouncement }>(
    '/announcements/update',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
  return r.announcement;
}

export async function apiDeleteAnnouncement(id: string): Promise<void> {
  await jsonFetch<{ ok: boolean }>('/announcements/delete', {
    method: 'POST',
    body: JSON.stringify({ id }),
  });
}

export async function apiListNotifications(): Promise<ApiNotification[]> {
  const r = await jsonFetch<{ ok: boolean; notifications: ApiNotification[] }>(
    `/notifications?_=${Date.now()}`,
    {
      headers: {
        'Cache-Control': 'no-cache',
        Pragma: 'no-cache',
      },
    }
  );
  const list = Array.isArray(r.notifications) ? r.notifications : [];
  return sortNotificationsByNewest(list.map(normalizeNotification));
}

export async function apiCreateNotification(
  payload: Omit<ApiNotification, 'id' | 'date' | 'read'>
): Promise<ApiNotification> {
  const r = await jsonFetch<{ ok: boolean; notification: ApiNotification }>(
    '/notifications',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
  return normalizeNotification(r.notification);
}

export async function apiMarkNotificationRead(id: string): Promise<void> {
  await jsonFetch<{ ok: boolean }>('/notifications/mark-read', {
    method: 'POST',
    body: JSON.stringify({ id }),
  });
}

export type ChatGroqMessage = {
  role: 'system' | 'user' | 'assistant';
  content: string;
};

export async function apiChatGroq(messages: ChatGroqMessage[]): Promise<string> {
  const r = await jsonFetch<{ ok: boolean; message: string }>('/chat/groq', {
    method: 'POST',
    body: JSON.stringify({ messages }),
  });
  return r.message;
}
