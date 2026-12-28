import axios from 'axios';
import { showNoCredits } from '../stores/noCreditsStore';
import type { Attempt, CreditPack, LedgerEntry, Payment } from '../types';

/** Dev: Vite proxy → `/api`. Mobile/production: `VITE_API_BASE_URL` = API host without path, e.g. `https://api.example.com` */
function apiBaseURL(): string {
  const raw = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim();
  const base = raw?.replace(/\/$/, '') ?? '';
  if (base) return `${base}/api`;
  return '/api';
}

const api = axios.create({
  baseURL: apiBaseURL(),
  timeout: 30000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('fly_edu_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      const url = String(err.config?.url || '');
      // Do not force-redirect on auth endpoints, otherwise login/google-login
      // failures look like an infinite reload loop on /login.
      if (url.includes('/auth/login') || url.includes('/auth/register') || url.includes('/auth/google')) {
        return Promise.reject(err);
      }
      // Clear both the raw token AND the Zustand persist store.
      // Without clearing 'fly-edu-auth', Zustand rehydrates the old token on
      // the next page load → ProtectedRoute lets the user in → 401 again → infinite loop.
      localStorage.removeItem('fly_edu_token');
      localStorage.removeItem('fly-edu-auth');
      window.location.href = '/login';
    }
    if (err.response?.status === 402) showNoCredits();
    return Promise.reject(err);
  },
);

// ── Auth ──────────────────────────────────────────────────────────────────
export const authApi = {
  register: (data: { email: string; fullName: string; password: string }) =>
    api.post('/auth/register', data).then((r) => r.data),
  login: (data: { email: string; password: string }) =>
    api.post('/auth/login', data).then((r) => r.data),
  googleLogin: (data: { idToken: string }) =>
    api.post('/auth/google', data).then((r) => r.data),
  getMe: () => api.get('/auth/me').then((r) => r.data),
};

// ── Users ─────────────────────────────────────────────────────────────────
/** Message to show for a failed request. The backend answers in Vietnamese. */
export function errorText(err: unknown, fallback = 'Có lỗi xảy ra. Vui lòng thử lại.'): string {
  if (!axios.isAxiosError(err)) return fallback;
  if (!err.response) return 'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.';
  const m = err.response.data?.message;
  return (Array.isArray(m) ? m.join('. ') : m) || fallback;
}

export const errorCode = (err: unknown): string | undefined => (axios.isAxiosError(err) ? err.response?.data?.code : undefined);

export const usersApi = {
  getStats: () => api.get('/users/stats').then((r) => r.data),
  getProfile: () => api.get('/users/profile').then((r) => r.data),
  updateProfile: (data: { fullName?: string }) =>
    api.patch('/users/profile', data).then((r) => r.data),
  getLeaderboard: () => api.get('/users/leaderboard').then((r) => r.data),
  deleteAccount: () => api.delete('/users/profile').then((r) => r.data),
};

// ── Questions ─────────────────────────────────────────────────────────────
export const questionsApi = {
  list: (params: Record<string, any>) =>
    api.get('/questions', { params }).then((r) => r.data),
  /** Random one question matching type/skill (same filters as list). */
  random: (params: { type?: string; skill?: string; level?: string }) =>
    api.get('/questions/random', { params }).then((r) => r.data),
  getOne: (id: string) => api.get(`/questions/${id}`).then((r) => r.data),
  getByIds: (ids: string[]) =>
    ids.length
      ? api.get('/questions/by-ids', { params: { ids: ids.join(',') } }).then((r) => r.data)
      : Promise.resolve([]),
  getSkillProgress: (skill: string) =>
    api.get(`/questions/skill/${skill}/progress`).then((r) => r.data),
  getAdjacent: (code: string, direction: 'prev' | 'next', type: string) =>
    api.get(`/questions/${code}/adjacent`, { params: { direction, type } }).then((r) => r.data),
};

// ── Attempts ──────────────────────────────────────────────────────────────
export const attemptsApi = {
  submitSpeaking: async (questionId: string, audioBlob: Blob, duration?: number, mockAttemptId?: string): Promise<Attempt> => {
    const form = new FormData();
    form.append('audio', audioBlob, 'recording.webm');
    form.append('questionId', questionId);
    if (duration) form.append('duration', String(duration));
    if (mockAttemptId) form.append('mockAttemptId', mockAttemptId);

    // Capacitor fix: convert Blob to base64 and append as text
    const base64 = await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const dataUrl = reader.result as string;
        resolve(dataUrl.split(',')[1] || '');
      };
      reader.readAsDataURL(audioBlob);
    });
    if (base64) {
      form.append('audioBase64', base64);
    }

    return api.post('/attempts/speaking', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then((r) => r.data);
  },
  submitText: (data: { questionId: string; textAnswer?: string; selectedAnswers?: any; duration?: number }): Promise<Attempt> =>
    api.post('/attempts/text', data).then((r) => r.data),
  pollScore: (id: string): Promise<Attempt> => api.get(`/attempts/${id}/score`).then((r) => r.data),
  rescore: (id: string): Promise<Attempt> => api.post(`/attempts/${id}/score`).then((r) => r.data),
  getByQuestion: (questionId: string): Promise<Attempt[]> =>
    api.get(`/attempts/question/${questionId}`).then((r) => r.data),
};

// ── Mock Tests ────────────────────────────────────────────────────────────
export const mockTestApi = {
  list: () => api.get('/mock-tests').then((r) => r.data),
  getHistory: () => api.get('/mock-tests/history').then((r) => r.data),
  getAttempt: (attemptId: string) =>
    api.get(`/mock-tests/attempts/${attemptId}`).then((r) => r.data),
  startAttempt: (id: string) => api.post(`/mock-tests/${id}/start`).then((r) => r.data),
  saveProgress: (attemptId: string, data: any) =>
    api.patch(`/mock-tests/attempts/${attemptId}/progress`, data).then((r) => r.data),
  submitAttempt: (attemptId: string, progress?: { answers: Record<string, unknown>; currentQuestionIndex: number; timeRemainingSeconds: number }) =>
    api.post(`/mock-tests/attempts/${attemptId}/submit`, progress).then((r) => r.data),
  /** Scores the items that are still waiting for credits. */
  scoreWaiting: (attemptId: string): Promise<{ started: number; waiting: number }> =>
    api.post(`/mock-tests/attempts/${attemptId}/score`).then((r) => r.data),
};

// ── Payments ──────────────────────────────────────────────────────────────
export const paymentsApi = {
  credits: (): Promise<{ credits: number; unlimited: boolean }> => api.get('/payments/credits').then((r) => r.data),
  history: (): Promise<LedgerEntry[]> => api.get('/payments/credits/history').then((r) => r.data),
  shop: (): Promise<{ bank: { name: string; account: string; holder: string } | null; packs: CreditPack[] }> =>
    api.get('/payments/shop').then((r) => r.data),
  mine: (): Promise<Payment[]> => api.get('/payments/my').then((r) => r.data),
  order: (packId: string): Promise<Payment> => api.post('/payments', { packId }).then((r) => r.data),
  cancel: (id: string) => api.post(`/payments/${id}/cancel`).then((r) => r.data),
};

// ── Dictionary ────────────────────────────────────────────────────────────
export interface DictionaryEntry {
  word: string;
  phonetic?: string;
  meanings: { partOfSpeech: string; definitions: { definition: string; example?: string }[] }[];
}

export const dictionaryApi = {
  lookup: (word: string): Promise<DictionaryEntry> =>
    api.get(`/dictionary/${encodeURIComponent(word)}`).then((r) => r.data),
};

export default api;
