export type ApiDetectedEvent = {
  id: string;
  measure: number;
  beat: number;
  midiNote?: number | null;
  solfaDegree?: string | null;
  durationBeats: number;
  confidence?: number | null;
};

export type ApiAnalysisJob = {
  id: string;
  status: string;
  progress: number;
  errorCode?: string | null;
};

export type ApiProject = {
  id: string;
  title: string;
  status: string;
  sourceDurationMs?: number | null;
  tonic?: string | null;
  keySignature?: string | null;
  tempoBpm?: number | null;
  timeSignature?: string | null;
  updatedAt: string;
  createdAt: string;
  events?: ApiDetectedEvent[];
  analysisJobs?: ApiAnalysisJob[];
};

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://127.0.0.1:4000/api';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  headers.set('x-user-id', '00000000-0000-0000-0000-000000000001');
  if (!(init?.body instanceof FormData)) headers.set('Content-Type', 'application/json');
  const response = await fetch(`${API_URL}${path}`, { ...init, headers });
  if (!response.ok) throw new Error((await response.text()) || `API error ${response.status}`);
  return response.json() as Promise<T>;
}

export const solfaApi = {
  listProjects: () => request<ApiProject[]>('/projects'),
  createProject: (title: string) => request<ApiProject>('/projects', { method: 'POST', body: JSON.stringify({ title }) }),
  uploadAudio: async (projectId: string, file: File, durationMs?: number) => {
    const form = new FormData(); form.append('file', file);
    if (durationMs !== undefined) form.append('durationMs', String(durationMs));
    return request<ApiProject>(`/projects/${projectId}/audio`, { method: 'POST', body: form });
  },
  startAnalysis: (projectId: string) => request<{ id: string }>(`/projects/${projectId}/analysis`, { method: 'POST' }),
  getAnalysis: (projectId: string) => request<{ status: string; progress: number } | null>(`/projects/${projectId}/analysis`),
  getProject: (projectId: string) => request<ApiProject>(`/projects/${projectId}`),
  updateMusicSettings: (projectId: string, values: { tonic: string; keySignature: string; tempoBpm: number; timeSignature: string }) => request<ApiProject>(`/projects/${projectId}/music-settings`, { method: 'PATCH', body: JSON.stringify(values) }),
};
